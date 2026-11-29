import { api } from '../api.js';
import { useAsync, Icon } from '../ui.jsx';
const DIFF = { easy: 'Лёгкий', medium: 'Средний', hard: 'Сложный' };
export const durText = (d) => (d ? `${d.min} мин${d.rule === 'manual' ? ' (задано вручную)' : ' (вопросов = минут)'}` : '');
/** Каталог опубликованных тестов (в «Тестировании», на карточке документа или группы) */
export function TestCatalog({ docId, groupId, title = 'Тесты' }) {
  const r = useAsync(() => api(`/api/metro/tests${docId ? `?doc_id=${docId}` : groupId ? `?group_id=${groupId}` : ''}`), [docId, groupId]);
  const items = r.data?.items || [];
  if (!items.length) return null;
  return (<>
    <h3>{title}</h3>
    <div class="list">{items.map((t) => (
      <a class="list-item" key={t.id} href={`#/metro/test/${t.id}`}>
        <span class="grow"><b>{t.title}</b><br /><span class="muted small">{t.questions} вопр. · {durText(t.duration)} · порог {t.pass_pct}%{t.difficulty ? ` · ${DIFF[t.difficulty]}` : ''}</span></span>
        <Icon name="play" />
      </a>))}</div>
  </>);
}

