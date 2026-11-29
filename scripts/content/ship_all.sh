#!/usr/bin/env bash
# Выкладка (t22: миграции 0007_t22 + 0008_t22_indexes, контент t22_samples.sql — только «Пример», is_sample=1):
#   тесты → сборка → выгрузка прода (только чтение) и сухой прогон записей → миграции → контент
#   → деплой воркера → сброс версии кэша → проверка API → push → ожидание GitHub Pages.
# Запуск (после 00:00 UTC, когда сброшен дневной лимит записи D1):  bash scripts/content/ship_all.sh
# Токены только из окружения: Cloudflare — $CLOUDFLARE_API_TOKEN или $GH_TOKEN, GitHub — $GITHUB_PUSH_TOKEN.
# Токены не печатаются и никуда не сохраняются (set -x не используется).
# Переменные: SKIP_DRYRUN=1 — пропустить сухой прогон (не рекомендуется); DRY=1 — остановиться после сухого прогона;
#   CONTENT="a.sql b.sql" — файлы контента из scripts/content (по умолчанию t25_matches.sql; t18/t19/t22 уже на проде).
CONTENT="${CONTENT:-t25_matches.sql}"
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
API="https://aged-fog-8d3d.nickase4.workers.dev"
SITE="https://nickasee23.github.io/educational-website"
REPO="Nickasee23/educational-website"
ACC="b423525e0352e9ca5f7b4213113861f3"
DUMPDIR="$ROOT/../dryrun"
T="${CLOUDFLARE_API_TOKEN:-${GH_TOKEN:-}}"
[ -n "$T" ] || { echo "Нет токена Cloudflare (CLOUDFLARE_API_TOKEN / GH_TOKEN)"; exit 1; }
[ -n "${GITHUB_PUSH_TOKEN:-}" ] || { echo "Нет GITHUB_PUSH_TOKEN"; exit 1; }
w() { CLOUDFLARE_API_TOKEN="$T" CLOUDFLARE_ACCOUNT_ID="$ACC" npx wrangler "$@"; }
step() { printf '\n=== %s ===\n' "$*"; }

cd "$ROOT"
[ -z "$(git status --porcelain -- worker web scripts)" ] || { echo "Есть незакоммиченные изменения — сначала коммит"; exit 1; }

step "1. Тесты и сборка"
(cd worker && npm test --silent)
(cd web && npm run build >/dev/null) && echo "сборка ok"
ASSET="$(grep -o 'assets/index-[A-Za-z0-9_-]*\.js' web/dist/index.html | head -1)"

step "2. Квота записи D1 и сухой прогон"
cd worker
# лимит бесплатного тарифа считается за сутки UTC (сброс в 00:00 UTC): берём записанное с начала текущих суток UTC
d1_today() {
  local q='{"query":"query($a:String!,$d:Date!,$db:String!){viewer{accounts(filter:{accountTag:$a}){d1AnalyticsAdaptiveGroups(limit:1000,filter:{date_geq:$d,date_leq:$d,databaseId:$db}){sum{rowsWritten}}}}}","variables":{"a":"'"$ACC"'","d":"'"$(date -u +%Y-%m-%d)"'","db":"af0f98b2-7537-4b6e-8ba4-04fa86d7c265"}}'
  curl -s -H "Authorization: Bearer $T" -H 'Content-Type: application/json' -d "$q" https://api.cloudflare.com/client/v4/graphql \
    | python3 -c 'import json,sys; g=json.load(sys.stdin)["data"]["viewer"]["accounts"][0]["d1AnalyticsAdaptiveGroups"]; print(sum(x["sum"]["rowsWritten"] for x in g))' 2>/dev/null
}
USED="$(d1_today || true)"
if [ -n "$USED" ]; then echo "записано D1 с 00:00 UTC: $USED из 100000"; BUDGET=$(( 90000 - USED )); else echo "статистика записи не получена — бюджет 50000"; BUDGET=50000; fi
[ "$BUDGET" -gt 50000 ] && BUDGET=50000
if [ "${SKIP_DRYRUN:-}" != 1 ]; then
  mkdir -p "$DUMPDIR" && chmod 700 "$DUMPDIR"
  DUMP="$DUMPDIR/prod-$(date +%Y%m%d-%H%M).sql"
  w d1 export uchebny-centr --remote --output "$DUMP" >/dev/null && chmod 600 "$DUMP"   # только чтение; в выгрузке данные пользователей — вне репозитория
  FILES=(); for f in $CONTENT; do FILES+=("../scripts/content/$f"); done
  python3 ../scripts/dryrun-writes.py --dump "$DUMP" --budget "$BUDGET" "${FILES[@]}" \
    || { echo "СТОП: ожидаемая запись больше бюджета ($BUDGET строк). Дождитесь сброса лимита в 00:00 UTC."; exit 1; }
fi
[ "${DRY:-}" = 1 ] && { echo "DRY=1 — дальше не идём"; exit 0; }

step "3. Миграции (удалённо)"
w d1 migrations apply uchebny-centr --remote

step "4. Контент ($CONTENT; пишутся только изменения)"
for f in $CONTENT; do w d1 execute uchebny-centr --remote --file="../scripts/content/$f" --yes; done

step "5. Деплой воркера"
w deploy
# новая версия кэша контента (1 запись KV): иначе edge-кэш отдаст старые списки
w kv key put cv "ship$(date +%s)" --binding KV --remote >/dev/null && echo "версия кэша обновлена"

step "6. Проверка API"
for i in 1 2 3 4 5 6; do code="$(curl -s -o /dev/null -w '%{http_code}' "$API/api/settings")"; [ "$code" = 200 ] && break; sleep 5; done
echo "GET /api/settings → $code"; [ "$code" = 200 ] || { echo "API не отвечает — push не выполняем"; exit 1; }
for pth in /api/metro/review /api/football/x/matches /api/home/search?q=test /api/metro/tests; do
  code="$(curl -s -o /dev/null -w '%{http_code}' "$API$pth")"; echo "GET $pth без входа → $code (ожидается 401)"
done

step "7. Push в GitHub"
cd "$ROOT"
SHA="$(git rev-parse HEAD)"
git -c http.extraheader="Authorization: Basic $(printf 'x-access-token:%s' "$GITHUB_PUSH_TOKEN" | base64 -w0)" push https://github.com/$REPO.git main

step "8. Ожидание GitHub Pages"
gh_api() { curl -s -H "Authorization: Bearer $GITHUB_PUSH_TOKEN" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/$REPO/$1"; }
for i in $(seq 1 60); do
  st="$(gh_api "actions/workflows/pages.yml/runs?head_sha=$SHA&per_page=1" | python3 -c 'import json,sys; r=(json.load(sys.stdin).get("workflow_runs") or [{}])[0]; print(r.get("status","none"), r.get("conclusion") or "")' 2>/dev/null || echo "? ")"
  echo "[$i] Pages: $st"
  case "$st" in "completed success") break ;; completed*) echo "Сборка Pages не удалась: $st"; exit 1 ;; esac
  sleep 15
done
for i in $(seq 1 20); do
  if curl -s "$SITE/?nocache=$(date +%s)" | grep -q "$ASSET"; then echo "Сайт отдаёт новую сборку ($ASSET)"; break; fi
  sleep 15
done
echo; echo "Готово: $SHA"
