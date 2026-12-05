// Сборка версии расписания (ТЗ-2, стр. 6–7, 11): станционные минуты официального сайта + справочник секунд (карточка М6).
// Минуты не исправляются автоматически; спорные строки сохраняются с пометкой и попадают в отчёт сверки.
// node build.mjs > schedule_v1.json
import { readFileSync } from 'node:fs';
import { STATIONS, SECONDS, ARRIVE } from '../../../web/src/lib/schedule-core.js';
const src = JSON.parse(readFileSync(new URL('./weekend_official_2026-12-05.json', import.meta.url), 'utf8'));
const byName = Object.fromEntries(STATIONS.map((s) => [s.name, s.id]));
const days = { weekend: { I: {}, II: {} } };
const report = { generated: new Date().toISOString(), source: 'https://metro-ektb.ru/podrobnye-grafiki-po-stanciyam/ (страницы «grafik_12», получены 05.12.2026)', rows: [], totals: {} };
for (const [k, mins] of Object.entries(src)) {
  const [name, dir] = k.split('|'); const id = byName[name]; const tr = dir === 'bot' ? 'I' : 'II';
  days.weekend[tr][id] = mins.map((m) => m * 60 + SECONDS[tr][id]);
}
// Сверка по цепочке: каждое отправление должно иметь продолжение на соседней станции (окно 1–6 мин). Без продолжения/предшественника — «спорная».
const disputed = [];
for (const tr of ['I', 'II']) {
  const order = tr === 'I' ? STATIONS.map((s) => s.id) : STATIONS.map((s) => s.id).reverse();
  const list = order.filter((id) => days.weekend[tr][id]);
  for (let i = 0; i < list.length; i++) {
    const cur = days.weekend[tr][list[i]], prev = i ? days.weekend[tr][list[i - 1]] : null, next = i < list.length - 1 ? days.weekend[tr][list[i + 1]] : null;
    let matched = 0, disp = 0;
    for (const t of cur) {
      const okPrev = !prev || prev.some((p) => t - p >= 60 && t - p <= 360);
      const okNext = !next || next.some((n) => n - t >= 60 && n - t <= 360);
      if (okPrev && okNext) matched++; else { disp++; disputed.push({ day: 'weekend', track: tr, station: list[i], sec: t, why: !okPrev ? 'нет отправления на предыдущей станции' : 'нет отправления на следующей станции' }); }
    }
    report.rows.push({ day: 'weekend', track: tr, station: list[i], source: cur.length, matched, excluded: 0, disputed: disp });
  }
}
report.totals = report.rows.reduce((a, r) => ({ source: a.source + r.source, matched: a.matched + r.matched, disputed: a.disputed + r.disputed, excluded: 0 }), { source: 0, matched: 0, disputed: 0 });
report.coverage = { weekend: 'все 9 станций, оба пути — официальные станционные таблицы', weekday: 'Нет подтверждённых данных: на официальном сайте опубликованы только таблицы выходного дня; ГПД рабочего дня ещё не сверен' };
report.notes = ['Секунды — по справочнику «станция + путь» (карточка маршрута М6).', 'Прибытие на конечную не считается отправлением.', 'Номера маршрутов, обороты и депо — по ГПД не сверены: «Нет подтверждённых данных».'];
const data = { v: 1, tz: 'Asia/Yekaterinburg', stations: STATIONS, seconds: SECONDS, arrive: ARRIVE, days, disputed, status: { weekend: 'reconciled', weekday: 'no_data' } };
process.stdout.write(JSON.stringify({ data, report }));
