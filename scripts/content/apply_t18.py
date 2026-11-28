#!/usr/bin/env python3
"""Генерирует SQL контентной доработки t18 (применять к remote ПОСЛЕ миграции 0005).
Вход: content/metro/memos/e2_memos.json, content/metro/ticket_material.json, summaries_t18/*.md.
Выход: scripts/content/t18_content.sql. Идемпотентно (повторный прогон не дублирует)."""
import json, os, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
CONTENT = os.path.join(HERE, '..', '..', '..', 'content', 'metro')
NOW = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')
def q(v):
    if v is None: return 'NULL'
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"
out = ['-- t18: контент. Сгенерировано apply_t18.py ' + NOW]

# 1. Мусорные автосгенерированные вопросы — снять с публикации (история попыток сохраняется)
J = "instr(json_extract(v.body,'$.text'),{})=1"
pref = ['Какое утверждение соответствует', 'В каком разделе документа', 'Отметьте всё, что относится', 'Какое число указано',
        'Что соответствует понятию «-', 'Что соответствует понятию «•', 'Что соответствует понятию «–']
out.append("UPDATE questions SET status='unpublished' WHERE id IN (SELECT q.id FROM questions q JOIN question_versions v ON v.id=q.current_version_id "
           "WHERE q.status='published' AND q.section='metro' AND (" + ' OR '.join(J.format(q(p)) for p in pref) + '));')

# 2. Футбол: вопрос-схема №22 без автопроверки снимаем, добавляем автопроверяемый пример
out.append("UPDATE questions SET status='unpublished' WHERE id=22 AND section='football' AND status!='unpublished';")
body = {"text": "Пример: зритель с билетом на другой сектор просит пропустить его через ваш вход. Что делать?",
        "options": ["Вежливо объяснить, к какому входу идти, или позвать супервайзера", "Пропустить, раз билет есть", "Отказать без объяснений"], "correct": 0}
out.append("INSERT INTO questions (section, topic, difficulty, status, is_sample, ext_key) SELECT 'football','Пример','easy','published',1,'t18-fb-sample' "
           "WHERE NOT EXISTS (SELECT 1 FROM questions WHERE ext_key='t18-fb-sample');")
out.append("INSERT INTO question_versions (question_id, version, type, body, max_points, source_ref) SELECT id,1,'single'," + q(json.dumps(body, ensure_ascii=False)) +
           ",1,'Пример' FROM questions WHERE ext_key='t18-fb-sample' AND NOT EXISTS (SELECT 1 FROM question_versions v WHERE v.question_id=questions.id);")
out.append("UPDATE questions SET current_version_id=(SELECT id FROM question_versions WHERE question_id=questions.id AND version=1) WHERE ext_key='t18-fb-sample' AND current_version_id IS NULL;")

# 3. Памятки: общие шаблонные «Памятка: X» (6–38) снимаем, Э2 — ситуации из таблиц инструкции
out.append("UPDATE memos SET status='unpublished' WHERE id BETWEEN 6 AND 38 AND instr(title,'Памятка: ')=1 AND status!='unpublished';")
# памятки Э2 — upsert по стабильному ключу ext_key (миграция 0006): пишутся только новые и изменившиеся
E2 = json.load(open(os.path.join(CONTENT, 'memos', 'e2_memos.json')))
keys = []
for m in E2:
    k = f"E2:{m['sort']}"; keys.append(k)
    out.append('INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES (' +
               ','.join(q(x) for x in [k, m['title'], m['equipment'], m['text'], 90, m['source_ref'], m['status'], m['chapter'], m['topic'], m['sign'], m['edition'], m['sort'], NOW]) + ') '
               'ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, '
               'status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at '
               'WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id '
               'OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic '
               'OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;')
assert len(set(keys)) == len(keys), 'sort памяток Э2 должен быть уникальным'
out.append(f"DELETE FROM memos WHERE instr(ext_key,'E2:')=1 AND ext_key NOT IN ({','.join(q(k) for k in keys)});")

# 4. Конспекты (связный структурированный текст вместо выдержек)
for doc, fn in [(90, 'E2.md'), (459, 'PNEV.md')]:
    txt = open(os.path.join(HERE, 'summaries_t18', fn)).read()
    out.append(f"INSERT INTO doc_materials (document_id, kind, content, status, ai_generated, updated_at) VALUES ({doc},'summary',{q(txt)},'published',0,{q(NOW)}) "
               "ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status='published', ai_generated=0, updated_at=excluded.updated_at "
               "WHERE doc_materials.content IS NOT excluded.content OR doc_materials.status IS NOT 'published';")

# 5. Оборудование документов и видео
M5 = [189, 318, 346, 175, 517, 459, 473, 332, 648, 290, 457, 523]
M6 = [17, 34, 38, 360, 53, 61, 63, 51, 31, 491, 16, 286, 638, 272, 304, 362, 493, 540]
BOTH = [90, 566, 104, 456, 2]
for eq, ids in [('81-717.5М', M5), ('81-717.6', M6), ('81-717.5М, 81-717.6', BOTH)]:
    out.append(f"UPDATE documents SET equipment={q(eq)} WHERE id IN ({','.join(map(str, ids))}) AND equipment IS NOT {q(eq)};")
V_MECH = [20, 21, 22, 38, 45, 51, 59, 60, 66, 70]; V_EL = [18, 61, 67, 69, 71, 72]
V_PN = [17, 19] + list(range(23, 38)) + [39, 40, 41, 42, 43, 44, 46, 47, 48, 49, 50, 52, 53, 54, 55, 56, 57, 58, 62, 63, 64, 65, 68] + list(range(73, 84))
V_EM = list(range(3, 17))
sub = {'Воздухораспределитель': list(range(23, 38)) + [73, 77, 78, 79], 'Кран машиниста 013': [46, 47, 48, 49, 50],
       'Двери (ДВР)': [39, 40, 41, 42, 43], 'Редуктор 348': [65, 80, 81], 'Напорная пневматика': [17, 53, 55, 62, 64, 74, 75, 76, 82],
       'Авторежим': [54, 63]}
for s, ids in sub.items(): out.append(f"UPDATE videos SET subtopic={q(s)} WHERE section='metro' AND id IN ({','.join(map(str, ids))}) AND subtopic IS NOT {q(s)};")
out.append(f"UPDATE videos SET equipment='81-717.5М' WHERE section='metro' AND id IN ({','.join(map(str, V_MECH + V_EL + V_PN))}) AND (equipment IS NULL OR equipment='');")
out.append("UPDATE videos SET equipment='81-717.6' WHERE section='metro' AND id=2 AND (equipment IS NULL OR equipment='');")

# 6. Дерево тем, привязки, связи
T = [  # id, parent, title, description, docs, videos, missing
 (1, None, 'Нормативные документы', 'ПТЭ, ИДП, ИСИ, ИФИ — основа правил движения и сигнализации.', [203, 261, 217, 503], [], None),
 (2, None, 'Действия при неисправностях', 'Инструкции Э1–Э4, технические бюллетени, памятки-ситуации Э2 и учебные «аварийные игры».', [76, 90, 120, 130, 104, 554, 566, 456, 455], V_EM, None),
 (21, 2, 'Местные инструкции (фотокопии)', 'Фотокопии местных инструкций и распоряжений.', [527, 524, 530, 525, 522, 531, 536, 521, 539, 538, 535, 537], [], None),
 (3, None, 'Вагоны 81-717.5М/714.5М', 'Устройство и работа оборудования вагонов серии 81-717.5М.', [], [], None),
 (31, 3, 'Электрическое оборудование', None, [189, 318, 346, 175, 517], V_EL, None),
 (32, 3, 'Пневматическое оборудование', 'Магистрали, напорная и тормозная пневматика, кран машиниста 013, воздухораспределитель, двери.', [459, 473, 332, 648], V_PN,
  'Procrun — в папке «Пневматика» архива не найден (есть: Конспект Пневматика, Метод. 5М Пневмо 2019, Нормы регулировки ВР). Нужен исходный файл от владельца.'),
 (33, 3, 'Механическое оборудование', None, [290], V_MECH, None),
 (34, 3, 'Общее устройство (фото)', None, [457, 523], [], None),
 (4, None, 'Вагоны 81-717.6/714.6', 'Особенности вагонов серии 81-717.6: БАРС-С, БУПТ, БУ ЦИК, двери.', [], [2], None),
 (41, 4, 'БАРС-С', None, [17], [], None), (42, 4, 'БУПТ', None, [34, 38, 360], [45], None),
 (43, 4, 'Двери', None, [53, 61, 63, 51], [], None), (44, 4, 'БУ ЦИК', None, [31, 491, 16, 286, 638], [], None),
 (45, 4, 'Общее', None, [272, 304, 362, 493, 540], [], None),
 (5, None, 'АЛС-АРС', None, [2, 17], [], None),
 (6, None, 'Охрана труда и электробезопасность', None, [450, 451, 46, 247, 412, 425, 395, 374, 389, 458, 144, 526], [], None),
 (7, None, 'Пожарная безопасность', None, [231, 454, 242, 487, 452, 453, 534], [], None),
 (8, None, 'ТРА станций', 'Техническо-распорядительные акты станций и депо.', [568, 596, 582, 624, 610], [], None),
 (9, None, 'Кадровые документы и режим', None, [528, 529, 532, 533], [], None),
 (10, None, 'Подготовка к экзамену', 'Билеты и ответы к ним.', [1], [], None),
]
for i, (tid, par, title, desc, docs, vids, miss) in enumerate(T):
    out.append(f"INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES ({tid},'metro',{q(par)},{q(title)},{q(desc)},{q(miss)},{i}) "
               "ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort "
               "WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description "
               "OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;")
    for d in docs: out.append(f"INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES ({tid},'document',{d});")
    for v in vids: out.append(f"INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES ({tid},'video',{v});")
out.append("DELETE FROM topic_items WHERE topic_id=2 AND kind='memo' AND item_id NOT IN (SELECT id FROM memos WHERE instr(ext_key,'E2:')=1);")
out.append("INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) SELECT 2,'memo',id FROM memos WHERE instr(ext_key,'E2:')=1;")
out.append("INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) SELECT 10,'ticket',id FROM tickets;")
R = [('document', 90, 'document', 104, 'Э2 и вопросы Э2.6'), ('document', 90, 'document', 566, 'Технический бюллетень к Э2'),
     ('document', 76, 'document', 554, 'Технический бюллетень к Э1'), ('document', 2, 'document', 17, 'АЛС-АРС и БАРС-С'),
     ('document', 459, 'document', 332, 'Конспект и методичка по пневматике'), ('document', 473, 'document', 459, 'Печатная версия конспекта'),
     ('document', 459, 'document', 648, 'Нормы регулировки ВР'), ('document', 247, 'document', 144, 'Охрана труда и электробезопасность'),
     ('document', 487, 'document', 231, 'Действия при пожаре и АСОТП «Игла»'), ('document', 242, 'document', 231, 'Выписка из руководства «Игла»'),
     ('document', 34, 'document', 38, 'БУПТ: описание и РЭ'), ('document', 31, 'document', 491, 'БУ ЦИК и его ПО'),
     ('document', 360, 'video', 45, 'Зубчатая муфта: документ и видео'), ('document', 272, 'document', 362, 'Конспект 81-717.6 и отличия серии'),
     ('document', 459, 'video', 56, 'Общая схема пневматики'), ('document', 459, 'video', 50, 'Кран машиниста 013')]
for a, ai, b, bi, note in R:
    out.append(f"INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ({q(a)},{ai},{q(b)},{bi},{q(note)});")

# 7. Материал к вопросам билетов (автоподбор, помечен auto:true; эталонные ответы — за владельцем)
for t in json.load(open(os.path.join(CONTENT, 'ticket_material.json'))):
    out.append("UPDATE question_versions SET body=json_set(body,'$.material',json(" + q(json.dumps(t['material'], ensure_ascii=False)) +
               f")) WHERE id=(SELECT current_version_id FROM questions WHERE id={int(t['id'])}) AND json_extract(body,'$.material') IS NULL;")

# 8. Демо-учётки (volunteer.demo, supervisor.demo) — удалить так же, как DELETE /api/admin/users/:id
for uid, login in [(3, 'volunteer.demo'), (4, 'supervisor.demo')]:
    cond = f"(SELECT id FROM users WHERE id={uid} AND login={q(login)} AND is_owner=0)"
    out.append(f"DELETE FROM media WHERE section='avatar' AND created_by IN {cond};")
    out.append(f"UPDATE media SET created_by=NULL WHERE created_by IN {cond};")
    out.append(f"UPDATE attempt_items SET reviewed_by=NULL WHERE reviewed_by IN {cond};")
    out.append(f"INSERT INTO audit_log (user_id, action, details) SELECT NULL,'user.delete',{q(json.dumps({'id': uid, 'login': login, 'at': NOW, 'by': 't18 cleanup'}))} WHERE EXISTS {cond};")
    out.append(f"DELETE FROM users WHERE id={uid} AND login={q(login)} AND is_owner=0;")

open(os.path.join(HERE, 't18_content.sql'), 'w').write('\n'.join(out) + '\n')
print(len(out), 'statements')
