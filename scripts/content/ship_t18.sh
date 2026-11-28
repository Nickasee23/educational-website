#!/usr/bin/env bash
# Выкладка t18 после сброса дневного лимита записи D1 (00:00 UTC). Токены берутся из окружения, нигде не сохраняются.
set -euo pipefail
cd "$(dirname "$0")/../../worker"
T="${CLOUDFLARE_API_TOKEN:-$GH_TOKEN}"
w() { CLOUDFLARE_API_TOKEN="$T" CLOUDFLARE_ACCOUNT_ID=b423525e0352e9ca5f7b4213113861f3 npx wrangler "$@"; }
npm test --silent
(cd ../web && npm run build >/dev/null)
w d1 migrations apply DB --remote
w d1 execute DB --remote --file=../scripts/content/t18_content.sql --yes
w deploy
cd .. && git -c http.extraheader="Authorization: Basic $(printf 'x-access-token:%s' "$GITHUB_PUSH_TOKEN" | base64 -w0)" push https://github.com/Nickasee23/educational-website.git main
