-- t18: контент. Сгенерировано apply_t18.py 2026-11-28T16:13:53.000Z
UPDATE questions SET status='unpublished' WHERE id IN (SELECT q.id FROM questions q JOIN question_versions v ON v.id=q.current_version_id WHERE q.status='published' AND q.section='metro' AND (instr(json_extract(v.body,'$.text'),'Какое утверждение соответствует')=1 OR instr(json_extract(v.body,'$.text'),'В каком разделе документа')=1 OR instr(json_extract(v.body,'$.text'),'Отметьте всё, что относится')=1 OR instr(json_extract(v.body,'$.text'),'Какое число указано')=1 OR instr(json_extract(v.body,'$.text'),'Что соответствует понятию «-')=1 OR instr(json_extract(v.body,'$.text'),'Что соответствует понятию «•')=1 OR instr(json_extract(v.body,'$.text'),'Что соответствует понятию «–')=1));
UPDATE questions SET status='unpublished' WHERE id=22 AND section='football' AND status!='unpublished';
INSERT INTO questions (section, topic, difficulty, status, is_sample, ext_key) SELECT 'football','Пример','easy','published',1,'t18-fb-sample' WHERE NOT EXISTS (SELECT 1 FROM questions WHERE ext_key='t18-fb-sample');
INSERT INTO question_versions (question_id, version, type, body, max_points, source_ref) SELECT id,1,'single','{"text": "Пример: зритель с билетом на другой сектор просит пропустить его через ваш вход. Что делать?", "options": ["Вежливо объяснить, к какому входу идти, или позвать супервайзера", "Пропустить, раз билет есть", "Отказать без объяснений"], "correct": 0}',1,'Пример' FROM questions WHERE ext_key='t18-fb-sample' AND NOT EXISTS (SELECT 1 FROM question_versions v WHERE v.question_id=questions.id);
UPDATE questions SET current_version_id=(SELECT id FROM question_versions WHERE question_id=questions.id AND version=1) WHERE ext_key='t18-fb-sample' AND current_version_id IS NULL;
UPDATE memos SET status='unpublished' WHERE id BETWEEN 6 AND 38 AND instr(title,'Памятка: ')=1 AND status!='unpublished';
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:1','Обнаружена неисправность на составе: первые действия','Все серии','**Признак:** Любая неисправность подвижного состава в пути

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

3.При возникновении неисправности и определении ее характера на подвижном составе машинист обязан:

3.1. Немедленно доложить (по поездной радиосвязи, тоннельной связи) ДЦХ о характере неисправности и месте нахождения поезда (состава);

3.2. Соблюдая последовательность, приступить к устранению неисправности;

3.3. Сделать запись о неисправности в «Журнале технического состояния вагонов»;

3.4. По прибытию на линейный пункт сообщить дежурному машинисту-инструктору (далее -ТМИ) о неисправности.

3.5. При неисправности электрической схемы на «Ход» (не сбор схемы,) головного или хвостового вагона, машинист обязан затребовать у ДЦХ оборот состава по 3-му станционному пути станции «Проспект космонавтов» или по 4-му станционному пути станции «Ботаническая». При обороте состава на конечной станции принять меры для устранения неисправности. При невозможности устранить неисправность доложить ДЦХ, затребовать у ДЦХ снятие состава с линии.

В случае, если данная неисправность произошла при следовании поезда по второму главному пути линии метрополитена, после доклада по поездной радиосвязи (далее – ПРС) ДЦХ, допускается отправиться с первого главного пути станции «Проспект космонавтов» в сторону станции «Ботаническая» ещё на один круг.

3.6 **(Распор №18 от 06.02.2023)** В случае появления фона (помехи) на несущей частоте «1 канала» (2444 Гц) на линии метрополитена и на подвижном составе, машинист обязан определить каким цветом горит светодиод ПМ/ПД на радиостанции (красным или зеленым), после чего вызвать на состав машиниста-инструктора (до прихода машиниста-инструктора, ни каких действий по перезагрузке оборудования не принимать).

_Основание: Э2Е21Т (утв. 30.12.2021), п. 3._',90,'Э2Е21Т, п. 3','published','Глава 1. Общие положения','Общие положения','Любая неисправность подвижного состава в пути','утв. 30.12.2021',1,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:2','Потеря управления поездом','Все серии','**Признак:** Поезд не управляется из головной кабины

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

4. При потере управления поездом (составом), машинист обязан:

4.1. Применить резервное управление поездом;

4.2. Доложить ДЦХ о переходе на резервное управление, о предстоящей высадке пассажиров. Дать заявку ДЦХ на следование состава в электродепо;

4.3. На ближайшей станции произвести высадку пассажиров.

4.4. Вывод состава на РУ с пути оборота станции «Проспект Космонавтов» запрещается*.* По распоряжению ДЦХ, допускается вывод состава с пути оборота для перестановки его на свободный станционный путь.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 4._',90,'Э2Е21Т, п. 4','published','Глава 1. Общие положения','Общие положения','Поезд не управляется из головной кабины','утв. 30.12.2021',2,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:3','Переход на резервное управление (РУ)','Все серии','**Признак:** Требуется перейти на РУ

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

5. Порядок перехода на РУ:

5.1. Затормозить поезд (состав) полным служебным торможением;

5.2. Перекрыть кран ЭПВ, выключить тумблер (переключатель) АРС;

5.3. Перевести реверсивный вал в нулевое положение и извлечь реверсивную рукоятку из КВ (КРО);

5.4. Выключить ВУ (на вагонах 81-717.6–отключить SF-6). Проверить А-44 на вагонах 81-717.5М и SF-9 на вагонах 81-717.6 (должны быть включены);

5.5. Установить реверсивную рукоятку в КРУ (КРР). На вагонах 81-717.5М повернуть вал КРУ в положение, соответствующее режиму ведения поезда («Ход-1» или «Ход-2»). На вагонах 81-717.6 установить КРР в положение «Вперед»;

5.6. Включить тумблер (переключатель) АРС, подтвердить кнопками бдительности включение устройств АРС, открыть кран ЭПВ;

5.7. Убедиться в закрытии дверей поезда;

5.8. Отпустить пневматические тормоза;

5.9. Нажать кнопку "Резервный пуск" (на вагонах 81-717.6 – кнопку «Ход-1» или «Ход-2»).

5.10.Затребовать размен состава у ДЦХ, на ближайшей станции произвести высадку пассажиров.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 5._',90,'Э2Е21Т, п. 5','published','Глава 1. Общие положения','Резервное управление','Требуется перейти на РУ','утв. 30.12.2021',3,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:4','Отключение устройств АРС на вагонах 81-717.5М','81-717.5М/714.5М','**Признак:** Требуется отключить АРС (неисправность АЛС-АРС)

**Где применяется:** 81-717.5М/714.5М

**Порядок действий (текст инструкции):**

6. Порядок отключения устройств АРС на вагонах 81-717.5М:

6.1. Затормозить поезд (состав) ПСТ;

6.2. Перекрыть кран ЭПВ, выключить тумблерАРС;

6.3. Выключить РЦ АРС. По звуковому сигналу убедиться во включении УКОС;

6.4. Убедиться в закрытии дверей поезда;

6.5. Нажать педаль безопасности;

6.6. Отпустить пневматические тормоза, привести поезд (состав) в движение;

6.7Затребовать размен состава у ДЦХ, на ближайшей станции произвести высадку пассажиров.

**7.** Во всех случаях отключения устройств АРС на вагонах серии 81-717.5М и отсутствии звукового сигнала, информирующего о включении УКОС и готовности его к работе, проверить положение соответствующего автоматического выключателя в кабине управления. При неисправности УКОС, отключить его.

При достижении скорости более 30 км/ч и отсутствии предупредительных звуковых сигналов (серия из двух коротких звуковых сигналов), УКОС считать неисправным. Отключить неисправное УКОС.

Доложить ДЦХ об отключении УКОС, следовать со скоростью не более 20 км/ч.

_Основание: Э2Е21Т (утв. 30.12.2021), пп. 6–7._',90,'Э2Е21Т, пп. 6–7','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Требуется отключить АРС (неисправность АЛС-АРС)','утв. 30.12.2021',4,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:5','Отказ головного блока БАРС-С: переход на резервные блоки','81-717.6/714.6','**Признак:** Неисправен головной комплект БАРС-С

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

8. Порядок перехода на резервные блоки БАРС-С на вагонах 81-717.6

8.1. Переключения полукомплектов головных блоков БАРС (индикация «БАРС1»)

Переключение первого полукомплекта на второй полукомплект БАРС-С происходит автоматически.

В случае, если автоматический переход не осуществился, необходимо:

- остановить поезд;

- затормозить состав ПСТ, перекрыть кран ЭПВ;

- отключить переключатель «АРС» на 3-5 секунд;

- включить переключатель «АРС», нажать КБ;

- открыть кран ЭПВ;

- отпустить пневмотормоза, продолжить работу.

8.2. Переключения на резервный (хвостовой) комплект БАРС-С (АРС-Р)

- остановить поезд;

- затормозить состав ПСТ и перекрыть кран ЭПВ;

- отключить переключатель «АРС»;

-перевести КРО в положение «0»;

- отключить РЦ АРС, проверить SF-44;

- перевести КРО в положение «Вперед»;

- включить переключатель «АРС–Р», нажать КБ;

- открыть кран ЭПВ;

- затребовать размен состава у ДЦХ, следовать с пассажирами, с установленной скоростью до станции «Проспект Космонавтов» и далее в электродепо.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 8._',90,'Э2Е21Т, п. 8','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Неисправен головной комплект БАРС-С','утв. 30.12.2021',5,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:6','Неисправность ЭПВ: перевод БАРС-С в режим УОС','81-717.6/714.6','**Признак:** Неисправен ЭПВ

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

**9. Порядок отключения устройств АРС на вагонах 81-717.6** (**переход на режим КАХ)**

9.1 Порядок переключения БАРС-С в режим УОС при неисправности ЭПВ:

- остановить поезд;

- затормозить состав ПСТ;

- затребовать у ДЦХ включения автоблокировки;

- перекрыть кран ЭПВ, включить переключатель «УОС», нажать ПБ;

- следовать со скоростью допустимой устройствами УОС не более 35 км/ч;

- затребовать размен состава у ДЦХ;

- высадить пассажиров на ближайшей станции и следовать в депо (станцию с путевым развитием).

_Основание: Э2Е21Т (утв. 30.12.2021), п. 9.1._',90,'Э2Е21Т, п. 9.1','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Неисправен ЭПВ','утв. 30.12.2021',6,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:7','Отключение АРС при основном управлении (КАХ от КРО)','81-717.6/714.6','**Признак:** Требуется отключить АРС при управлении от КРО

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

9.2 Порядок отключения устройств АРС при основном управлении поездом (режим КАХ от КРО):

- затормозить состав ПСТ и перекрыть кран ЭПВ;

- затребовать у ДЦХ включения автоблокировки;

- отключить переключатели «АРС», «АЛС», «АРС-Р»;

- перевести КРО в положение «0»;

- отключить РЦ АРС;

- перевести КРО в положение «Вперед»;

- включить переключатель «УОС»;

- отпустить пневмотормоза;

- нажать ПБ, кнопку «КАХ», перевести КМ в «Ход-1»,

«Ход-2»;

- затребовать размен состава у ДЦХ;

- следовать со скоростью не более 20 км/ч, высадить пассажиров на ближайшей станции и следовать в депо (станцию с путевым развитием).

Электрическое торможение от КМ производится без нажатия кнопки «КАХ».

_Основание: Э2Е21Т (утв. 30.12.2021), п. 9.2._',90,'Э2Е21Т, п. 9.2','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Требуется отключить АРС при управлении от КРО','утв. 30.12.2021',7,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:8','Отключение АРС при резервном управлении (КАХ от КРР)','81-717.6/714.6','**Признак:** Требуется отключить АРС при управлении от КРР

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

9.3 Порядок отключения устройств АРС при резервном управлении поездом (режим КАХ от КРР):

- затормозить состав ПСТ и перекрыть кран ЭПВ;

- затребовать у ДЦХ включения автоблокировки;

- отключить переключатели «АРС», «АЛС», «АРС-Р»;

- перевести КРО в положение «0»;

- отключить РЦ АРС, откл. SF-6, проверить SF-9;

- перевести КРР в положение «Вперед»;

- включить УОС;

- отпустить пневмотормоза;

- нажать ПБ, кнопку «КАХ-Р», «Ход-1» или «Ход-2»;

- затребовать размен состава у ДЦХ;

- следовать со скоростью не более 20 км/ч, высадить пассажиров на ближайшей станции и следовать в депо (станцию с путевым развитием);

- остановку производить пневмотормозом.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 9.3._',90,'Э2Е21Т, п. 9.3','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Требуется отключить АРС при управлении от КРР','утв. 30.12.2021',8,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:9','Вывод состава с пути оборота с отключёнными АРС','Все серии','**Признак:** Состав на пути оборота, устройства АРС отключены

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**10.** Вывод состава с пути оборота с отключенными устройствами АРС **запрещается**.

По распоряжению ДЦХ, допускается вывод состава с пути оборота для перестановки его на свободный станционный путь или перегонки в электродепо, при включенных сигналах автоблокировки.

**11**. При неисправности УКОС, УОС, перегонка состава в депо производится локомотивной бригадой по сигналам автоблокировки со скоростью не более 35 км/час.

_Основание: Э2Е21Т (утв. 30.12.2021), пп. 10–11._',90,'Э2Е21Т, пп. 10–11','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Состав на пути оборота, устройства АРС отключены','утв. 30.12.2021',9,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:10','Нет показаний на цифровом индикаторе скорости','Все серии','**Признак:** Цифровой индикатор измерителя скорости не показывает

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**12**. **Распор. №80/Т от 05.08.2022г.** При отсутствии показаний на *цифровом индикаторе измерителя скорости (скоростемера)* или не понятном показании, в связи с его неисправностью, машинист обязан затребовать размен состава у ДЦХ. Следовать со скоростью, обеспечивающей безопасность движения.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 12._',90,'Э2Е21Т, п. 12','published','Глава 1. Общие положения','АЛС-АРС, БАРС','Цифровой индикатор измерителя скорости не показывает','утв. 30.12.2021',10,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:11','Наезд на препятствие (шум, стук, скрежет, толчки)','Все серии','**Признак:** Посторонний шум, стук, скрежет, толчки при движении

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**13**. **В случае наезда на препятствие (посторонний шум, стук, скрежет, толчки и т.д.) машинист обязан:**

13.1. Немедленно остановить поезд (состав);

13.2. Доложить об остановке и её причине ДЦХ, затребовать снятие напряжения с контактного рельса, далее действовать согласно пункту 16 данной инструкции;

13.3. Осмотреть подвижной состав, состояние пути и оборудования;

13.4. Выяснить возможность дальнейшего следования;

13.5. О результатах осмотра доложить ДЦХ, далее действовать по его указанию;

13.6. По окончании смены написать донесение.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 13._',90,'Э2Е21Т, п. 13','published','Глава 1. Общие положения','Вынужденная остановка','Посторонний шум, стук, скрежет, толчки при движении','утв. 30.12.2021',11,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:12','Выход из кабины при вынужденной остановке','Все серии','**Признак:** Нужно выйти из кабины для выявления и устранения неисправности

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

14.Порядок действий при выходе машиниста из кабины управления при вынужденной остановке поезда (состава) для выявления и устранения неисправности:

14.1. Доложить о выходе из кабины управления ДЦХ;

14.2. Привести в действие стояночный тормоз в кабине управления;

14.3. Проверить включенное положение А-11;

14.4. Затормозить поезд (состав) ПСТ, перекрыть разобщительный кран, открыть стоп-кран в кабине управления (за исключением случаев устранения не пополняемой утечки воздуха из ТМ);

14.5. Извлечь из КВ (КМ) и взять с собой реверсивную рукоятку (за исключением случая – «игра дверей»), необходимый инвентарь;

14.6. Запереть двери кабины;

14.7. Затормозить поезд (состав) стояночными тормозами, в зависимости от профиля пути.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 14._',90,'Э2Е21Т, п. 14','published','Глава 1. Общие положения','Вынужденная остановка','Нужно выйти из кабины для выявления и устранения неисправности','утв. 30.12.2021',12,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:13','Выход в тоннель для осмотра состава','Все серии','**Признак:** Нужен осмотр состава или работы в тоннеле

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**15. В случае необходимости выхода в тоннель для осмотра подвижного состава или производства работ по устранению неисправности на составе и др. машинист обязан затребовать снятие напряжения с контактного рельса.Исключение–сцепка и расцепка вспомогательного поездас неисправным.**

_Основание: Э2Е21Т (утв. 30.12.2021), п. 15._',90,'Э2Е21Т, п. 15','published','Глава 1. Общие положения','Вынужденная остановка','Нужен осмотр состава или работы в тоннеле','утв. 30.12.2021',13,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:14','Снятие напряжения с контактного рельса и установка ПЗ','Все серии','**Признак:** Работы на составе требуют снятия напряжения

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**16. В случаях, требующих снятия напряжения с контактного рельса для осмотра, производства работ на подвижном составе, извлечения человека из-под вагона и др. машинист обязан:**

16.1. Затребовать у ДЦХ (по поездной радиосвязи, поездной диспетчерской, тоннельной связи) снятие напряжения с контактного рельса, а при необходимости – экстренное снятие напряжения;

16.2. Затормозить головной вагон стояночным тормозом, проверить скатывание (за исключением случая наезда на человека), затормозить состав ПСТ;

16.3. Подготовить инвентарь и средства защиты, необходимые для производства работ;

16.4. Получить приказ о снятии напряжения с контактного рельса;

16.5. Повторить текст приказа о снятии напряжения и получить подтверждение правильности его приема;

16.6. Убедиться в отсутствии напряжения на составе (по киловольтметру, нажатием кнопки резервного МК);

16.7. Затормозить состав стояночными тормозами в зависимости от профиля пути;

16.8. **Установить ПЗ на контактный рельс, действуя следующим порядком:**

- надеть сигнальный жилет повышенной видимости, взять фонарь;

- надеть диэлектрические перчатки;

- установить зажим ПЗ на ходовой рельс и надежно закрепить его винтом;

- проверить отсутствие напряжения на контактном рельсе указателем напряжения;

- установить скобу ПЗ на контактный рельс и надежно закрепить ее вращением ручки;

- по ПРС доложить ДЦХ и энергодиспетчеру ЭЧЦ об установке ПЗ с указанием его номера и своей фамилии.

16.9. По окончании работы снять ПЗ в обратной последовательности (снять с контактного, а затем с ходового рельса).

16.10. По ПРС доложить ДЦХ и энергодиспетчеру ЭЧЦ о том, что ПЗ № (сообщить номер) снято, работы закончены, люди с пути удалены, затребовать по ПРС подачу напряжения на контактный рельс. С момента подачи заявки, контактный рельс считается под напряжением.

16.11. При задержке подачи напряжения на контактный рельс более 2-х минут, с момента подачи заявки, выяснить у ДЦХ причины задержки.

16.12. Если поезд (состав) остановился на станции так, что часть вагонов находится в тоннеле, машинист по ПРС при передаче требования на снятие напряжения с контактного рельса обязан сообщить об этом ДЦХ. Количество ПЗ и место их установки определяет ДЦХ.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 16._',90,'Э2Е21Т, п. 16','published','Глава 1. Общие положения','Снятие напряжения, ПЗ','Работы на составе требуют снятия напряжения','утв. 30.12.2021',14,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:15','Не работают фары головного вагона','Все серии','**Признак:** Фары головного вагона не горят

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**17**. При неработающих фарах на головном вагоне машинист **обязан з**атребовать от ДЦХ включение в тоннеле освещения на всем пути следования поезда. При невозможности восстановления работоспособности фар,затребовать у ДЦХ размен состава, следовать с пассажирами до конечной станции Проспект Космонавтов.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 17._',90,'Э2Е21Т, п. 17','published','Глава 1. Общие положения','Вынужденная остановка','Фары головного вагона не горят','утв. 30.12.2021',15,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:16','Экстренная остановка пневматическим тормозом (срывной клапан, ЭПК)','Все серии','**Признак:** Сработал срывной клапан автостопа или ЭПК

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**18**. В случаях экстренной остановки пневматическим тормозом (срабатывания срывного клапана автостопа, ЭПК или вентиля замещения №2 по всему составу), а также при подозрении на отсутствие скатывания, наличия ползунов (выбоин) необходимо: доложить ДЦХ, проверить накат, принять меры для проверки состояния колёсных пар в движении для чего по ПРС вызвать на состав машиниста-инструктора.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 18._',90,'Э2Е21Т, п. 18','published','Глава 1. Общие положения','Тормоза','Сработал срывной клапан автостопа или ЭПК','утв. 30.12.2021',16,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:17','Трогание поезда на подъёме без скатывания','Все серии','**Признак:** Поезд остановился на подъёме

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**21**. **После остановки поезда (состава) на подъеме, машинист обязан привести его в движение, не допуская скатывания назад, для чего необходимо:**

21.1. Затормозить поезд (состав) ПСТ;

21.2. Установить главную рукоятку КВ (КМ, КРУ) в положение "Ход-2";

21.3. Отпустить пневматические тормоза, установив ручку крана машиниста во второе положение;

21.4. После начала движения не допускать буксования колесных пар.

21.5. При управлении от КРР на вагонах 81-717.6 (при включенных устройствах АРС):

- установить ручку крана машиниста в 6-ое положение, затормозив состав ПСТ;

- нажать на кнопку «ХОД-1» или «ХОД-2» на пульте резервного управления;

- отпустить пневматические тормоза, установив ручку крана машиниста во 2-ое положение;

- после начала движения не допускать буксования колесных пар.

21.6. При управлении от КРР (при отключенных устройствах АРС):

- установить ручку крана машиниста в 6-е положение, затормозив состав ПСТ;

- нажать ПБ;

- одновременно нажать на кнопки «КАХ-Р» и «ХОД-2»;

- перевести ручку крана машиниста из 6-го положения во 2-е положение, после начала движения не допускать буксования колесных пар.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 21._',90,'Э2Е21Т, п. 21','published','Глава 1. Общие положения','Тормоза','Поезд остановился на подъёме','утв. 30.12.2021',17,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:18','Когда вызывать бригаду ПВС и вспомогательный поезд','Все серии','**Признак:** Сход, излом, невозможность извлечь человека и др.

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

22.Машинист обязан вызвать бригаду ПВС в следующих случаях:

22.1. Сход вагона, тележки, колесной пары с рельсов;

22.2. Излом частей или узлов оборудования вагонов, препятствующего дальнейшему движению;

22.3. При невозможности извлечения человека из-под вагона;

22.4. При попадании человека между вагоном и платформой станции и невозможности его извлечения;

22.5. При разрыве поезда;

22.6. Для транспортировки вагона на ложной тележке.

**23**.**Машинист обязан затребовать вспомогательный поезд:**

23.1. При невозможности восстановления управления поездом из головной кабины в течение 5 минут с момента остановки;

23.2. При отключении в поезде более половины пневматических тормозов;

23.3. При не пополняемой утечке воздуха из НМ головного или хвостового вагона и отключении стояночного тормоза на данном вагоне;

23.4. При разрыве поезда (состава) затребовать два вспомогательных поезда с разных направлений, принять меры, исключающие скатывание обеих частей поезда;

23.5. При потере машинистом способности управления поездом;

23.6. При неработающих МК и давлении воздуха в НМ, не обеспечивающем безопасность движения (менее 5.0 кгс/см²).

_Основание: Э2Е21Т (утв. 30.12.2021), пп. 22–23._',90,'Э2Е21Т, пп. 22–23','published','Глава 1. Общие положения','Вспомогательный поезд','Сход, излом, невозможность извлечь человека и др.','утв. 30.12.2021',18,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:19','Встреча и сцепление со вспомогательным поездом','Все серии','**Признак:** Затребован вспомогательный поезд

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

24. Если после затребования вспомогательного поезда (состава) причина вынужденной остановки будет устранена, машинист обязан доложить ДЦХ о готовности к дальнейшему движению. В этом случае ДЦХ может разрешить дальнейшее движение и отменить назначение вспомогательного поезда.

Запрещается приводить поезд в движение без разрешения ДЦХ.

25. После вызова вспомогательного поезда машинист обязан проверить исправность сигнальных красных огней головного вагона со стороны прибытия вспомогательного поезда.

26. После остановки вспомогательного поезда за 1.5-2 метра до неисправного, машинист неисправного поезда обязан открыть крышки ЭКК, сцентрировать автосцепки и дать указание машинисту вспомогательного поезда произвести сцепление поездов. Во время сцепления поездов, машинист обязан находиться у кабины управления неисправного поезда, со стороны противоположной контактному рельсу.

После сцепления, проверить пневматические тормоза соединённого состава в соответствии с инструкцией «По содержанию и применению электрических и автоматических пневматических тормозов на электроподвижном составе метрополитена».

На обоих составах отвести к лобовому стеклу боковые зеркала заднего вида со стороны дверей в кабины управления.

Ответственность за правильность сцепления возлагается на машиниста неисправного поезда.

При следовании в электродепо, машинист неисправного состава **обязан** затребовать по ПРС у ДЦХ маршрут следования соединенного поезда по 2 главному пути соединительной ветви и далее на 18 деповской путь.

При занятости 18 пути машинист останавливает поезд у ворот для демонтажа зеркал заднего вида между составами (ремонтным персоналом), после чего составы расставляются на свободные пути.

_Основание: Э2Е21Т (утв. 30.12.2021), пп. 24–26._',90,'Э2Е21Т, пп. 24–26','published','Глава 1. Общие положения','Вспомогательный поезд','Затребован вспомогательный поезд','утв. 30.12.2021',19,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:20','Движение соединённого поезда (управление не из головной кабины, подъём)','Все серии','**Признак:** Соединённый поезд, управление не из головной кабины

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

27. Перед началом движения поезда (состава, соединённого поезда), при управлении им не из головной кабины, машинист, находящийся в головном вагоне по ходу движения, обязан кратковременно открыть стоп-кран и убедиться в его исправности по прохождению через него воздуха.

28.Для начала движения соединённого поезда, находящегося на руководящем подъеме, при управлении из головной кабины первого по ходу движения поезда, машинистуразрешаетсяотключитьтумблер (переключатель) АЛС для исключения срабатывания ВЗ№1 от устройств АРС. При достижении скорости 5-10 км/ч машинист обязан включить тумблер (переключатель) АЛС

**29**.**Колесные пары.**

При выявлении ползунов (выбоин) на колесных парах, машинист **обязан** принять меры для прослушивания состава – вызвать по ПРС ТМИ (свободного машиниста), воспользоваться помощью маневрового машиниста на конечной станции.

При подозрении (на слух) на наличие ползунов (выбоин) выше 1 мм, состав должен следовать с ограниченной скоростью.

При наличии на подвижном составе колёсной пары с ползуном (выбоиной) по поверхности катания глубиной до 1,0 мм скорость движения не ограничивается.

При глубине выбоины (ползуна) от 1,0 до 2,5 мм скорость движения должна быть не более 35 км/час; от 2,5 до 4,0 мм - не более 15 км/час.

При глубине выбоины более 4,0 мм, поезд должен следовать на ближайшую станцию с путевым развитием со скоростью не более 10 км/час, с высадкой пассажиров на ближайшей станции. При перегонке состава в депо, колёсная пара должна транспортироваться на ложной тележке со скоростью не более 10 км/ч.

_Основание: Э2Е21Т (утв. 30.12.2021), пп. 27–28._',90,'Э2Е21Т, пп. 27–28','published','Глава 1. Общие положения','Вспомогательный поезд','Соединённый поезд, управление не из головной кабины','утв. 30.12.2021',20,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:21','Движение после отжатия башмаков токоприёмников','Все серии','**Признак:** Неисправность устранена отжатием башмаков

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

30. После устранения неисправности на подвижном составе, путём отжатия башмаков токоприёмников, следовать до ближайшей станции с путевым развитием или в депо, со скоростью не более 35 км/ч, высадив пассажиров на ближайшей станции.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 30._',90,'Э2Е21Т, п. 30','published','Глава 1. Общие положения','Снятие напряжения, ПЗ','Неисправность устранена отжатием башмаков','утв. 30.12.2021',21,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:22','Когда высаживать пассажиров на ближайшей станции','Все серии','**Признак:** Отключены АРС, автостоп, нет контроля дверей и др.

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

**31**. **Случаи, при которых пассажиры высаживаются на ближайшей станции:**

31.1. При отключении устройств АРС;

31.2. При отключении автостопного устройства головного вагона;

31.3. При потере управления дверями поезда или вагона, "игре" дверей;

31.4. При отсутствии контроля дверей;

31.5. При заклинивании дверной створки вагона в открытом состоянии;

31.6. При отключении электрической схемы на «Ход» на двух вагонах и более;

31.7. При отжатии башмаков токоприёмников;

31.8. При возгорании вагона;

31.9. При самоходе поезда или вагона;

31.10. При потере контактов в ЭКК (включение лампы ЭКК), повлекшей за собой нарушение цепей управления поездом;

31.11. При отключении ДИП на всём составе, при его неисправности;

31.12. При не пополняемой утечке воздуха ТМ или НМ;

31.13. При отключении пневматических тормозов одного и более вагонов;

31.14. При заклинивании колёсной пары, признаках волочения частей механического оборудования;

31.15. При следовании вспомогательного поезда. При следовании соединенным поездом пассажиры высаживаются из обоих поездов;

31.16 После перехода на резервное управление поездом;

31.17. В случаях, когда создаётся угроза безопасности движения и пассажиров.

31.18 При получении информации от ДЦХ о «Тревога-2»

_Основание: Э2Е21Т (утв. 30.12.2021), п. 31._',90,'Э2Е21Т, п. 31','published','Глава 1. Общие положения','Пассажиры','Отключены АРС, автостоп, нет контроля дверей и др.','утв. 30.12.2021',22,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:23','Когда запрещено восстанавливать РП и БВ','Все серии','**Признак:** Сработала защита РП/БВ

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

32.Случаи, при которых машинисту запрещается восстанавливать РП, БВ:

32.1. Срабатывание РП (БВ) при постановке ГРКВ (ГРКМ) в положение «Ход-1»;

32.2. Срабатывание РП (БВ) с отключением А-54 (SF-6);

32.3. Срабатывание РП (БВ) со снятием напряжения с контактного рельса;

32.4. Срабатывание РП (БВ) при следовании в ходовом режиме на автоматической характеристике тяговых двигателей;

32.5. После повторного срабатывания защиты;

32.6. Вводящему и выводящему машинистам при обороте состава.

33.После срабатывания защиты, для исключения случайного её восстановления, машинист обязан отключить на неисправном вагоне А-18 (SF-18).

_Основание: Э2Е21Т (утв. 30.12.2021), пп. 32–33, 40._',90,'Э2Е21Т, пп. 32–33, 40','published','Глава 1. Общие положения','Защиты РП, БВ','Сработала защита РП/БВ','утв. 30.12.2021',23,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:24','Загорелись бортовые зелёные лампы','Все серии','**Признак:** На вагоне горят бортовые зелёные лампы

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

36. Случаи, при которых на вагоне загораются бортовые зеленые лампы:

36.1. При сработке одной из защит: РП 1-3, РП 2-4, РЗ-1, РЗ-3, РПЛ (дифференциальная защита);

36.2. При сработке быстродействующего выключателя (БВ);

36.3. При передаче управления из кабины в кабину (не развернулся реверсор на вагоне, проверить А4 (SF-4), А5 (SF-5)).

_Основание: Э2Е21Т (утв. 30.12.2021), п. 36._',90,'Э2Е21Т, п. 36','published','Глава 1. Общие положения','Защиты РП, БВ','На вагоне горят бортовые зелёные лампы','утв. 30.12.2021',24,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:25','Не разворачивается реверсор','Все серии','**Признак:** Реверсор вагона не разворачивается

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

37. В случае не разворота реверсора на вагоне машинисту необходимо:

- на стоянке перевести реверсивный вал контроллера машиниста из положения «Вперед» в положение «Назад» с последующим переводом в положение «Вперед», если зеленая бортовая лампа погасла, то реверсор на вагоне развернулся (продолжить работу, сделать соответствующую запись в «Журнале технического состояния вагонов»), если зеленая бортовая лампа не погасла, то передачу управления осуществлять только после перевода реверсивного вала контроллера машиниста из положения «Вперед» в положение «Назад» с последующим переводом в положение «0», если зеленая бортовая лампа продолжает гореть, по ПРС вызвать на состав ТМИ и сделать соответствующую запись в «Журнале технического состояния вагонов».

_Основание: Э2Е21Т (утв. 30.12.2021), п. 37._',90,'Э2Е21Т, п. 37','published','Глава 1. Общие положения','Цепи управления','Реверсор вагона не разворачивается','утв. 30.12.2021',25,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:26','Ручной перевод реверсивного вала КВ (КМ)','81-717.5М / 81-717.6','**Признак:** Нужно перевести реверсивный вал вручную

**Где применяется:** 81-717.5М / 81-717.6

**Порядок действий (текст инструкции):**

38.При необходимости перевода реверсивного вала контроллера водителя в кабине управления на вагонах серии 81-717.5М в нужное положение («Вперед», «0», «Назад»), когда реверсивная рукоятка не вставляется в контроллер водителя, машинисту необходимо:

- отключить автоматические выключатели А53 и ВУ;

- снять крышку КВ (контроллера водителя);

- вставить реверсивную рукоятку в паз реверсивного вала и, делая упор в изоляционную планку, повернуть вал в необходимое положение «Вперед», «0», «Назад»;

- закрыть крышку КВ (контроллера водителя);

- включить автоматические выключатели А53 и ВУ;

- привести кабину управления в рабочее состояние, продолжить движение.

38.1. При необходимости перевода реверсивного вала контроллера машиниста в кабине управления на вагонах серии 81-717.6 в нужное положение («Вперед», «0», «Назад»), когда реверсивная рукоятка не вставляется в контроллер машиниста, машинисту необходимо:

- снять крышку КМ (открутить барашки контроллера машиниста);

- вручную перевести вал в необходимое положение «Вперед», «0», «Назад»;

- закрыть крышку КМ (контроллера машиниста);

- привести кабину управления в рабочее состояние, продолжить движение.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 38._',90,'Э2Е21Т, п. 38','published','Глава 1. Общие положения','Цепи управления','Нужно перевести реверсивный вал вручную','утв. 30.12.2021',26,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:27','Падение пассажира с платформы на путь','Все серии','**Признак:** Пассажир упал на путь станции

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

39. Действия машиниста при падении пассажира с платформы на путь станции.

При падении пассажира с платформы на путь станции машинист **обязан** немедленно принять меры к остановке поезда, применить экстренное торможение, подать оповестительный сигнал.

После остановки поезда доложить ДЦХ о падении пассажира на путь и **затребовать** экстренное снятие напряжения с контактного рельса, указав:

- номер маршрута, номера головных вагонов, наименование станции, пути;

- количество вагонов, находящихся в пределах пассажирской платформы;

- место (предполагаемое место) нахождения упавшего пассажира;

- свою фамилию.

Сделать объявление пассажирам по громкоговорящему оповещению о задержке движения по форме: «Уважаемые пассажиры! По техническим причинам движение поезда задерживается».

Далее машинист обязан действовать согласно имеющейся оперативнойинформации.

**39.1.В случае остановки поезда перед торцом пассажирской платформой станции** (упавший пассажир находился на пути станции перед поездом):

39.1.1. Машинист действует по указанию ДЦХ, приказ на снятие напряжения с контактного рельса получает дежурный по станции, ДСП устанавливает ПЗ в установленном местеи организует эвакуацию упавшего пассажира;

39.1.2. Далее состав продолжает работу на линии.

**39.2.В случае остановки поезда (части поезда) на пути станции, после применения экстренного торможения, до упавшего на путь пассажира**(контакта подвижного состава с пассажиром не произошло):

39.2.1. Привести кабину в нерабочее состояние, затормозить головной вагон стояночным тормозом;

39.2.2. Выйти из кабины управления и дать необходимые указания упавшему пассажиру, предупредить об опасности поражения электрическим током;

39.2.3.Подготовить и проверить ПЗ, диэлектрические перчатки, указатель напряжения. Получить приказ на снятие напряжения с контактного рельса. Спуститься на путь и установить ПЗ по указанию ДЦХ.

Пройти в кабину управления и доложить ДЦХ и ЭЧЦ об установке ПЗ, указав номер ПЗ и место его установки, свою фамилию;

39.2.4. Доложить ДЦХ о покидании кабины управления для вывода пассажира с пути станции.

Произвести вывод пассажира через торцевую калитку станции или передать его дежурной по станции, работникам полиции;

39.2.5. После вывода пассажира с пути на платформу станции, снять ПЗ. Овыводе пассажира и снятии ПЗ сообщить ДЦХ и ЭЧЦ, затребовать подачу напряжения на контактный рельс, указав номер снятого ПЗ и о том, что люди от контактного рельса удалены;

39.2.6. Далее состав продолжает работуналинии.

**39.3. В случае остановки поезда (части поезда) на пути станции, после применения экстренного торможения. Произошел контакт подвижного состава с пассажиром, либо упавший пассажир находится под вагоном поезда:**

39.3.1. Привести кабину в нерабочее состояние, затормозить головной вагон стояночным тормозом;

39.3.2.Открыть двери головного вагона и произвести высадку пассажиров. Открыть торцевые двери вагонов от пульта управления машиниста (при наличии данной функции) и сделать объявление пассажирам: «Уважаемые пассажиры. Выход на станцию будет производиться через торцевые двери вагонов. Торцевые двери вагонов открыты, прошу перейти в головной вагон». Проконтролировать выход пассажиров. При отсутствии функции управления замками торцевых дверей с пульта машиниста, открыть торцевые двери самостоятельно или доверить открытие дверей работнику станции (в зависимости от сложившейся оперативной обстановки);

39.3.3. Подготовить и проверить ПЗ, диэлектрические перчатки, указатель напряжения. Получить приказна снятие напряжения с контактного рельса. Спуститься на путь и установить ПЗ по указанию ДЦХ. Определить возможность и способ извлечения,упавшего пассажира. Об установке ПЗ сообщить ДЦХ и ЭЧЦ, указав номер ПЗ, место его установки и свою фамилию. Доложить ДЦХ о месте нахождения пассажира;

39.3.4.Выполнить все возможные действия с применением технических средств (специальной тележки), с другими работниками станции по извлечению упавшего пассажира;

39.3.5. При выполнении действий по извлечению упавшего пассажира из-под вагона, необходимо визуально оценить его состояние. При нахождении человека в неестественной позе или с другими внешними признаками перелома позвоночника, перелома костей грудной клетки (которые могут привести к повреждениям внутренних органов и артерий), перемещать его допускается по указанию врача скорой помощи. При сильных кровотечениях необходимо срочно наложить жгут или применить марлевую повязку;

39.3.6.При невозможности извлечения пассажира с пути на платформу станции (из-за физического состояния пострадавшего, указаний медицинских работников, необходимость работы с оборудованием вагона и др.) сообщить ДЦХ и затребовать бригаду АВР.

До извлечения пассажира с пути на платформу станции, передвижение состава **запрещается**;

39.3.7. После извлечения пассажира с пути на платформу станции, машинист **обязан** произвести осмотр подвагонного оборудования, которое имело возможный контакт с упавшим пассажиром. Осмотр производится со стороны противоположной контактному рельсу;

39.3.8. После осмотра подвагонного оборудования снять ПЗ. Об извлечении пассажира и снятии ПЗ сообщить ДЦХ и ЭЧЦ, затребовать подачу напряжения на контактный рельс, указав номер снятого ПЗ и о том, что люди от контактного рельса удалены;

39.3.9. При необходимости осмотра пути и контактного рельса в месте падения пассажира произвести продвижение состава с уменьшенной скоростью по сигналам руководителя работ (мастера АВР). После остановки состава, затребовать у ДЦХ снятие напряжения с контактного рельса. После получения приказа на снятие напряжения, установить ПЗ (установленным порядком). После осмотра пути, по указанию руководителя работ (мастера АВР), снять ПЗ установленным порядком и затребовать у ДЦХ подачу напряжения;

39.3.10. Дать заявку ДЦХ на следование состава в электродепо с пассажирами до конечной станции. В случае извлечения пассажира с пути с привлечением бригады АВР, следование поезда в электродепо производится без пассажиров.

_Основание: Э2Е21Т (утв. 30.12.2021), п. 39._',90,'Э2Е21Т, п. 39','published','Глава 1. Общие положения','Пассажиры','Пассажир упал на путь станции','утв. 30.12.2021',27,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:28','Стояночные тормоза: сколько вагонов затормозить','Все серии','**Признак:** Поезд оставлен на уклоне

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

41. Количество вагонов, заторможенных стояночными тормозами, при котором не должно происходить самопроизвольное скатывание поезда.

| Количество вагонов в поезде | Количество вагонов, заторможенных стояночными тормозами при уклоне |     |     |     |     |     |
|-----------------------------|--------------------------------------------------------------------|-----|-----|-----|-----|-----|
|                             | 10‰                                                                | 20‰ | 30‰ | 40‰ | 50‰ | 60‰ |
| 4                           | 1                                                                  | 2   | 3   | 4   | 4   | 4   |
| 5                           | 1                                                                  | 2   | 3   | 4   | 5   | 5   |

_Основание: Э2Е21Т (утв. 30.12.2021), п. 41._',90,'Э2Е21Т, п. 41','published','Глава 1. Общие положения','Тормоза','Поезд оставлен на уклоне','утв. 30.12.2021',28,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:29','Неисправность в цепях РУ (вагоны 81-717.5М)','81-717.5М/714.5М','**Признак:** При переходе на РУ не работает МК / не собирается схема

**Где применяется:** 81-717.5М/714.5М

**Порядок действий (текст инструкции):**

9. Действия машиниста при возникновении неисправности в цепях РУ

В случае,если при переходе на резервное управление поездом (составом), мотор-компрессором, дверями, схемы не работают, машинист **обязан:**

9.1. Проверить положение автоматических выключателей А-44, А-17;

9.2. Нажатием кнопки КРМК убедиться в исправности предохранителя П11 (при наличии). При необходимости заменить его (воспользоваться предохранителем БВ);

9.3. Восстановить РП (БВ) (1-2 секунды воздействия на кнопку «Возврат РП»), для чего необходимо включить ВУ. После восстановления защиты выключить ВУ;

9.4. Если неисправность не устранена - проверить А-14, А-39 и А-18 на первых двух вагонах;

9.5 В случае, если неисправность не устранена и видимых причин неисправности нет – отключить А-25 на головном вагоне, проверить схему на «Ход». Если схема собирается, отключить А-25 на всем составе.

9.6 При невозможности устранить неисправность – затребовать у ДЦХ вспомогательный поезд.

Примечание: в связи с особенностью схемы вагонов серии 81-717/714.5, 81-717/714.5М, при управлении от КРУ и исправности одного вагона (4-5 вагонный состав), следование не возможно. При необходимости следования при исправности одного вагона, необходимо отключить А-4 на головном вагоне.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, п. 9._',90,'Э2Е21Т, гл. 2, п. 9','published','Глава 2. Вагоны 81-717.5М','Резервное управление','При переходе на РУ не работает МК / не собирается схема','утв. 30.12.2021',29,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:30','Неисправность в цепях АЛС-АРС (вагоны 81-717.5М)','81-717.5М/714.5М','**Признак:** Сигнальное показание «ОЧ», неисправность АЛС-АРС

**Где применяется:** 81-717.5М/714.5М

**Порядок действий (текст инструкции):**

10. Действия машиниста при возникновении неисправности в цепях АЛС-АРС.

10.1. Признаками неисправности в цепях поездных устройств АЛС-АРС, при которых невозможно дальнейшее движение поезда под контролем устройств АРС, являются:

-отсутствие сигнального показания на указателе АЛС;

-отсутствие питания ЭПВ;

-постоянно сигнализирующая лампа «ЛКВД»;

- наличие давления в ТЦ от ВЗ №1 или ВЗ №2 на всем поезде (не отпуск тормозов);

При неисправности кнопок бдительности машинист обязан воспользоваться педалью бдительности.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, п. 10._',90,'Э2Е21Т, гл. 2, п. 10','published','Глава 2. Вагоны 81-717.5М','АЛС-АРС, БАРС','Сигнальное показание «ОЧ», неисправность АЛС-АРС','утв. 30.12.2021',30,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:31','Отключение неисправного воздухораспределителя (ВР)','Все серии','**Признак:** Вагон не отпускает / не тормозит из-за ВР

**Где применяется:** Все серии

**Порядок действий (текст инструкции):**

11.Порядок отключения неисправного ВР

11.1. Из салона вагона - перекрыть кран ВРН, потянуть за тросик выпускного клапана. По манометру вагона убедиться, что воздух из тормозных цилиндров вышел.

11.2. Снаружи вагона:

11.2.1. С левой стороны вагона перекрыть кран ВРН. Для ускорения отпуска тормозов потянуть за тросик выпускного клапана. По давлению в ТЦ или по наличию зазора между колодками и колесом убедиться в отпуске тормозов.

11.2.2. С правой стороны вагона перекрыть краны «ТЦ», «ОТЦ». По наличию зазора между колодками и колесом убедиться в отпуске тормозов.

11.2.3. В случае, если после перекрытия кранов ТЦ, ОТЦ давление в ТЦ не снижается:

- на неисправном вагоне несколько раз включить и выключить стояночный тормоз. Если неисправность не устранилась:

- включить стояночный тормоз;

- после снятия напряжения с контактного рельса установленным порядком, вывернуть оттормаживающий винт до упора.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, п. 11._',90,'Э2Е21Т, гл. 2, п. 11','published','Глава 2. Вагоны 81-717.5М','Тормоза','Вагон не отпускает / не тормозит из-за ВР','утв. 30.12.2021',31,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:32','Неисправность в цепях АЛС-АРС (вагоны 81-717.6)','81-717.6/714.6','**Признак:** Сигнальное показание «ОЧ», неисправность АЛС-АРС

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

10. Действия машиниста при возникновении неисправности в цепях АЛС-АРС

10.1. Признаками неисправности в цепях поездных устройств АЛС-АРС, при которых невозможно дальнейшее движение поезда под контролем АРС, являются: отсутствие сигнального показания на указателе АЛС, отсутствие питания ЭПВ, сигнализирующая лампа «ЛКВД», наличие давления в ТЦ от ВЗ№1 или ВЗ№2 на всем поезде (не отпуск тормозов). При неисправности кнопок бдительности машинист обязан воспользоваться педалью бдительности.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, п. 10._',90,'Э2Е21Т, гл. 3, п. 10','published','Глава 3. Вагоны 81-717.6','АЛС-АРС, БАРС','Сигнальное показание «ОЧ», неисправность АЛС-АРС','утв. 30.12.2021',32,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:33','Неисправность в цепях РУ (вагоны 81-717.6)','81-717.6/714.6','**Признак:** Неисправность при управлении от КРР

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

12. Действия машиниста при возникновении неисправности в цепях РУ

В случае, если при переходе на резервное управление поездом (составом), мотор-компрессором, дверями, схемы не работают, машинист обязан:

12.1. Проверить положение автоматических выключателей (отключить–включить) SF-9, SF-17;

12.2. При невозможности устранить неисправность – затребовать у ДЦХ вспомогательный поезд.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, п. 12._',90,'Э2Е21Т, гл. 3, п. 12','published','Глава 3. Вагоны 81-717.6','Резервное управление','Неисправность при управлении от КРР','утв. 30.12.2021',33,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:34','Отключение неисправного БУПТ','81-717.6/714.6','**Признак:** Неисправен блок управления пневмотормозом

**Где применяется:** 81-717.6/714.6

**Порядок действий (текст инструкции):**

13. Порядок отключения не исправного БУПТ

13.1. С левой стороны вагона перекрыть кран ВРН. По давлению в ТЦ или по наличию зазора между колодками и колесом убедиться в отпуске тормозов.

13.2. С правой стороны вагона перекрыть краны «ТЦ-1», «ТЦ-2». По наличию зазора между колодками и колесом убедиться в отпуске тормозов.

**Примечание:Расшифровка сокращений БУ ЦИК на вагоне:-** Вент – отключена вентиляция;

- Uс – отсутствие напряжения контактного рельса;

- РП – сработало реле перегрузки;

- ДВ – не закрыты двери (дверь);

- СС – сбор схемы;

- СТ – давление в тормозных цилиндрах;

- Ртц – отсутствие давления в тормозных цилиндрах;

- Д1…Д8 – дверь;

- БВ – сработал быстродействующий выключатель.

**Екатеринбургское муниципальное унитарное предприятие**

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, п. 13._',90,'Э2Е21Т, гл. 3, п. 13','published','Глава 3. Вагоны 81-717.6','Тормоза','Неисправен блок управления пневмотормозом','утв. 30.12.2021',34,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:35','Признаки открытого разобщительного крана в хвостовом или промежуточном вагоне','Все серии','**Признак → причина**

| Признак | Причина |
|---|---|
| После торможения от КрМ в головном вагоне повышенный шум (шипение) КрМ и полный или частичный отпуск тормозов | Ручка КрМ в промежуточном или хвостовом вагоне находится в 1-м или 2-м положении |
| После отпуска тормозов 1-м положением КрМ и перевода ручки во 2-е положение тормоза вновь срабатывают на торможение | Ручка КрМ в промежуточном или хвостовом вагоне находится в тормозном положении |

_Основание: Э2Е21Т (утв. 30.12.2021), п. 42._',90,'Э2Е21Т, п. 42','published','Глава 1. Общие положения','Тормоза','Шипение КрМ, самопроизвольный отпуск или повторное срабатывание тормозов','утв. 30.12.2021',35,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:36','При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении)','81-717.5М/714.5М','**Признак:** При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении)

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Наблюдать вдоль поезда за возможным появлением вспышки или дыма при повторной подаче напряжения (через 5-7 сек.)
2. Доложить ДЦХ об отсутствии напряжения
3. По возможности, определить неисправный вагон
4. По возможности, на выбеге проследовать на станцию
5. Остановку поезда на станции производить пневматическим тормозом.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.1._',90,'Э2Е21Т, гл. 2, табл., п. 1.1','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении)','утв. 30.12.2021',36,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:37','Поезд проследовал на станцию – напряжение с контактного рельса не снялось','81-717.5М/714.5М','**Признак:** Поезд проследовал на станцию – напряжение с контактного рельса не снялось

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ о состоянии состава, продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.1.1._',90,'Э2Е21Т, гл. 2, табл., п. 1.1.1','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Поезд проследовал на станцию – напряжение с контактного рельса не снялось','утв. 30.12.2021',37,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:38','Поезд остановился на перегоне (станции), напряжение не подается','81-717.5М/714.5М','**Признак:** Поезд остановился на перегоне (станции), напряжение не подается

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ об остановке поезда с указанием причины и места остановки
2. Затормозить состав, затребовать снятие напряжения с контактного рельса
3. Сделать объявление пассажирам об остановке по техническим причинам (при остановке на станции, открыть двери поезда)
4. Установленным порядком, установить ПЗ
5. Осмотреть состав и отжать башмаки токоприемников на всем поезде
6. Снять ПЗ, доложить ДЦХ и ЭЧЦ о результатах осмотра и отжатии башмаков, дать заявку на подачу напряжения.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.1.2._',90,'Э2Е21Т, гл. 2, табл., п. 1.1.2','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Поезд остановился на перегоне (станции), напряжение не подается','утв. 30.12.2021',38,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:39','При подаче, напряжение с контактного рельса не снимается','81-717.5М/714.5М','**Признак:** При подаче, напряжение с контактного рельса не снимается

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении) → Поезд остановился на перегоне (станции), напряжение не подается

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.1, п. 1.1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Дать заявку ДЦХ на оказание помощи вспомогательным поездом в правильном направлении
2. Пройти в хвостовую кабину управления для встречи вспомогательного поезда
3. Произвести сцепление со вспомогательным поездом
4. Следовать соединенным поездом до ближайшей станции с путевым развитием или далее в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.1.2.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 1.1.2.1','draft','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','При подаче, напряжение с контактного рельса не снимается','утв. 30.12.2021',39,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:40','При подаче, напряжение вновь снимается (уведомление от ДЦХ)','81-717.5М/714.5М','**Признак:** При подаче, напряжение вновь снимается (уведомление от ДЦХ)

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКВ в «0» положении) → Поезд остановился на перегоне (станции), напряжение не подается

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.1, п. 1.1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Затребовать снятие напряжения с контактного рельса
2. Установить ПЗ. По указанию ДЦХ организовать эвакуацию пассажиров из поезда на станцию
3. Сделать объявление пассажирам о предстоящей эвакуации
4. Вывод пассажиров в тоннель произвести через боковые двери головного или хвостового вагона (в зависимости от направления эвакуации), со стороны противоположной контактному рельсу
5. Дать необходимые указания пассажирам о мерах безопасности при движении по путям
6. Об окончании высадки пассажиров из поезда сообщить ДЦХ и действовать по его указанию.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.1.2.2._',90,'Э2Е21Т, гл. 2, табл., п. 1.1.2.2','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','При подаче, напряжение вновь снимается (уведомление от ДЦХ)','утв. 30.12.2021',40,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:41','Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на…','81-717.5М/714.5М','**Признак:** Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Немедленно перевести ГРКВ в нулевое положение и наблюдать за возможным появлением вспышки или дыма при подаче напряжения
2. Если снимается напряжение при нулевом положении ГРКВ – действовать согласно п.1.1
3. Если напряжение не снимается при нулевом положении ГРКВ – перевести ГРКВ в положение «Ход-1»
4. Если напряжение не снимается продолжить работу
5. Доложить ДЦХ.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.2._',90,'Э2Е21Т, гл. 2, табл., п. 1.2','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике','утв. 30.12.2021',41,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:42','Снялось напряжение с контактного рельса в момент включения т: Сработала защита на вагоне (РП, БВ)','81-717.5М/714.5М','**Признак:** Сработала защита на вагоне (РП, БВ)

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ, защиту на неисправном вагоне не восстанавливать
2. При обороте состава отключить А-18 и А-1, А-6, А-20, А-30.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 1.2.1','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Сработала защита на вагоне (РП, БВ)','утв. 30.12.2021',42,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:43','Защита на вагоне не сработала (поезд движется)','81-717.5М/714.5М','**Признак:** Защита на вагоне не сработала (поезд движется)

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Для определения неисправного вагона собрать схему в «Тормоз-1» и если потребуется в «Тормоз-2» (при въезде на станцию или следовании под уклон, для создания достаточного тормозного тока) до срабатывания РП
2. Далее действовать согласно п.1.2.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.2.2._',90,'Э2Е21Т, гл. 2, табл., п. 1.2.2','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Защита на вагоне не сработала (поезд движется)','утв. 30.12.2021',43,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:44','Снимается напряжение, вагон не определён, защита на вагоне не в сработала','81-717.5М/714.5М','**Признак:** Снимается напряжение, вагон не определён, защита на вагоне не в сработала

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После повторной подачи напряжения перевести ГРКВ «Ход-1»
2. Если напряжение снимается – отключить цепи управления головного вагона (А-1, А-6, А-20, А-З0) и перевести ГРКВ в «Ход-1». Если напряжение вновь снимается – включить цепи управления головного вагона и отключить на двух следующих вагонах и т.д. Для остановки состава пользоваться пневмотормозом.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.2.3._',90,'Э2Е21Т, гл. 2, табл., п. 1.2.3','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Снимается напряжение, вагон не определён, защита на вагоне не в сработала','утв. 30.12.2021',44,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:45','Снимается напряжение с контактного рельса: Снялось напряжение в момент разгона','81-717.5М/714.5М','**Признак:** Снялось напряжение в момент разгона

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Немедленно перевести ГРКВ в нулевое положение и наблюдать за возможным появлением вспышки или дыма при подаче напряжения
2. Если снимается напряжение при нулевом положении
3. ГРКВ – действовать согласно п.1.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 1.3','draft','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Снялось напряжение в момент разгона','утв. 30.12.2021',45,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:46','Снялось напряжение в момент разгона: Сработала защита на вагоне','81-717.5М/714.5М','**Признак:** Сработала защита на вагоне

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение в момент разгона

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Действовать согласно п.1.2.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.3.1._',90,'Э2Е21Т, гл. 2, табл., п. 1.3.1','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Сработала защита на вагоне','утв. 30.12.2021',46,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:47','Снялось напряжение в момент разгона: Защита на вагоне не сработала','81-717.5М/714.5М','**Признак:** Защита на вагоне не сработала

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение в момент разгона

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После повторной подачи напряжения поставить ГРКВ в «Ход-1» и далее (если напряжение не снялось) с выдержкой по позициям. По возможности следовать на станцию. Наблюдать за составом
2. Если вновь снимается напряжение, на ближайшей станции высадить пассажиров из поезда и следовать в депо
3. Если напряжение не снимается – продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.3.2._',90,'Э2Е21Т, гл. 2, табл., п. 1.3.2','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Защита на вагоне не сработала','утв. 30.12.2021',47,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:48','Снялось напряжение при скорости более 30 км/ч, ГРКВ в положении «Ход-3»','81-717.5М/714.5М','**Признак:** Снялось напряжение при скорости более 30 км/ч, ГРКВ в положении «Ход-3»

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Немедленно перевести ГРКВ в нулевое положение и наблюдать за возможным появлением вспышки или дыма при подаче напряжения
2. Если снимается напряжение при нулевом положении ГРКВ – действовать согласно п.1.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.4._',90,'Э2Е21Т, гл. 2, табл., п. 1.4','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Снялось напряжение при скорости более 30 км/ч, ГРКВ в положении «Ход-3»','утв. 30.12.2021',48,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:49','Снялось напряжение при скорости более 30 км/ч, ГРКВ в положе: Сработала защита на вагоне','81-717.5М/714.5М','**Признак:** Сработала защита на вагоне

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение при скорости более 30 км/ч, ГРКВ в положении «Ход-3»

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Действовать согласно п. 1.2.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.4.1._',90,'Э2Е21Т, гл. 2, табл., п. 1.4.1','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Сработала защита на вагоне','утв. 30.12.2021',49,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:50','Снялось напряжение при скорости более 30 км/ч, ГРКВ в положе: Защита на вагоне не сработала','81-717.5М/714.5М','**Признак:** Защита на вагоне не сработала

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение при скорости более 30 км/ч, ГРКВ в положении «Ход-3»

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 1.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Если при повторном включении «Ход-3» напряжение не снимается – продолжить работу
2. Если при повторном включении «Ход-3» снялось напряжение - «Ход-3» не применять, убедиться в отсутствии возгорания.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 1.4.2._',90,'Э2Е21Т, гл. 2, табл., п. 1.4.2','published','Глава 2. Вагоны 81-717.5М','Снимается напряжение с контактного рельса','Защита на вагоне не сработала','утв. 30.12.2021',50,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:51','Потеряно управление поездом из головной кабины (поезд не идет)','81-717.5М/714.5М','**Признак:** Потеряно управление поездом из головной кабины (поезд не идет)

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. При потере управления составом и отсутствии видимых признаков неисправности, необходимо: затормозить состав ПСТ, перекрыть кран ЭПВ, отключить тумблер «АРС», перевести реверсивный вал КВ в положение «0», отключить и вновь включить переключатель АКБ. Проверить включение АВ в кабине управления, вновь включить управление, перевести реверсивный вал КВ в положение «Вперёд».Проверить схему на ход.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2._',90,'Э2Е21Т, гл. 2, табл., п. 2','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Потеряно управление поездом из головной кабины (поезд не идет)','утв. 30.12.2021',51,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:52','Отсутствует напряжение на 10м проводе (нет показания вольтметра 75 вольт, красная лампа РП не горит)','81-717.5М/714.5М','**Признак:** Отсутствует напряжение на 10м проводе (нет показания вольтметра 75 вольт, красная лампа РП не горит)

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Проверить А-56, если выключен – восстановить. На ближайшей станции восстановить А-56 на всех вагонах. Если А-56 включен (или не восстанавливается) - применить РУ.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.1._',90,'Э2Е21Т, гл. 2, табл., п. 2.1','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Отсутствует напряжение на 10м проводе (нет показания вольтметра 75 вольт, красная лампа РП не горит)','утв. 30.12.2021',52,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:53','Красная лампа РП не горит (есть напряжение на 10м проводе)','81-717.5М/714.5М','**Признак:** Красная лампа РП не горит (есть напряжение на 10м проводе)

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Переключить А-54, ВУ применить РУ, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.2._',90,'Э2Е21Т, гл. 2, табл., п. 2.2','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Красная лампа РП не горит (есть напряжение на 10м проводе)','утв. 30.12.2021',53,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:54','Потеряно управление поездом из головной кабины (поезд не иде: Красная лампа РП горит полным накалом','81-717.5М/714.5М','**Признак:** Красная лампа РП горит полным накалом

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перевести ГРКВ в нулевое положение. Проверить: показания сигнализации контроля дверей и сигнальных ламп устройств АРС (ЛКВД, частот), открытие крана ЭПВ, давление в НМ и ТМ, положение ручки КрМ и кранов двойной тяги, отсутствие воздуха в ТЦ. Убедиться в наличии высокого напряжения, нажатием проверить кнопку УАВА, нажать кнопку «Возврат РП»,
2. распломбировать и включить тумблеры «ВАХ» и «АВУ». Проверить схему на «ХОД». Если схема не собирается – применить РУ, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 2.3','draft','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Красная лампа РП горит полным накалом','утв. 30.12.2021',54,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:55','Красная лампа РП горит полным накалом: Отсутствует высокое напряжение','81-717.5М/714.5М','**Признак:** Отсутствует высокое напряжение

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ, выяснить причину отсутствия напряжения.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.1._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.1','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Отсутствует высокое напряжение','утв. 30.12.2021',55,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:56','Красная лампа РП горит полным накалом: Нет контроля дверей','81-717.5М/714.5М','**Признак:** Нет контроля дверей

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По лампам дверной сигнализации вагонов убедиться в закрытии дверей поезда.
2. Действовать согласно пункту 6.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.2._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.2','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Нет контроля дверей','утв. 30.12.2021',56,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:57','В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норме)','81-717.5М/714.5М','**Признак:** В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норме)

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Выполнить 1-2 торможения 7 положением КрМ с отпуском в 1 положении
2. Если неисправность не устранилась, отключить ВЗ №2 автоматическим выключателем А-41
3. Если неисправность не устранилась, отключить ВЗ №2 тумблером ОВТ. При отключении ОВТ включить тумблер «ВАХ».

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.3._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.3','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норме)','утв. 30.12.2021',57,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:58','В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норм: Тормоз от ВЗ №2 отключен','81-717.5М/714.5М','**Признак:** Тормоз от ВЗ №2 отключен

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом → В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норме)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3, п. 2.3.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Следовать с пассажирами до конечной станции дать заявку на следование в депо. Учитывать особенность работы системы АЛС-АРС.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.3.1._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.3.1','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Тормоз от ВЗ №2 отключен','утв. 30.12.2021',58,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:59','В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норм: Тормоз от ВЗ №2 не отключен','81-717.5М/714.5М','**Признак:** Тормоз от ВЗ №2 не отключен

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом → В ТЦ состава давление воздуха ПСТ (в НМ и ТМ давление в норме)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3, п. 2.3.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить на головном вагоне А-8 и А-52 (одновременно), проконтролировать отпуск тормозов
2. Отключить А-8 и А-52 на всех вагонах. Следовать с пассажирами до конечной станции дать заявку на следование в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.3.2._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.3.2','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Тормоз от ВЗ №2 не отключен','утв. 30.12.2021',59,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:60','Красная лампа РП горит полным накалом: Не отпускают ВЗ№1 по всему составу','81-717.5М/714.5М','**Признак:** Не отпускают ВЗ№1 по всему составу

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Обратить внимание на лампу «АВУ».

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.4._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.4','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Не отпускают ВЗ№1 по всему составу','утв. 30.12.2021',60,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:61','Не отпускают ВЗ№1 по всему поезду, схема на «Ход» не собирается. При заряженной ТМ горит лампа «АВУ»','81-717.5М/714.5М','**Признак:** Не отпускают ВЗ№1 по всему поезду, схема на «Ход» не собирается. При заряженной ТМ горит лампа «АВУ»

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом → Не отпускают ВЗ№1 по всему составу

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3, п. 2.3.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Разрядить экстренным темпом и вновь зарядить ТМ. Если лампа «АВУ» не погасла, отключить А-11 в головной кабине управления (для сбора схемы на Ход, включить тумблер АВУ). Следовать с пассажирами до конечной станции и далее в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.4.1._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.4.1','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Не отпускают ВЗ№1 по всему поезду, схема на «Ход» не собирается. При заряженной ТМ горит лампа «АВУ»','утв. 30.12.2021',61,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:62','Лампа «АВУ» не горит, тормоз от ВЗ №1 не отпустил, схема на «Ход» собирается','81-717.5М/714.5М','**Признак:** Лампа «АВУ» не горит, тормоз от ВЗ №1 не отпустил, схема на «Ход» собирается

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом → Не отпускают ВЗ№1 по всему составу

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3, п. 2.3.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Произвести перезагрузку цепей управления и устройств АРС
2. Если неисправность не устранилась, отключить А-72 на всех вагонах.Следовать в депо. Учитывать отсутствие противоскатывания (при остановках, ГРКМ установить в «Тормоз-2» или затормозить состав от КрМ)

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.4.2._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.4.2','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Лампа «АВУ» не горит, тормоз от ВЗ №1 не отпустил, схема на «Ход» собирается','утв. 30.12.2021',62,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:63','Красная лампа РП горит полным накалом: Горят красная и зелёные лампы РП','81-717.5М/714.5М','**Признак:** Горят красная и зелёные лампы РП

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перевести ГРКВ в нулевое положение, восстановить РП
2. После смены кабин управления не развернулся реверсор: 2-3 раза переключить реверсивный вал КВ в положение «Вперед» - «Назад». Если неисправность не
3. устранилась применить РУ.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.5._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 2.3.5','draft','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Горят красная и зелёные лампы РП','утв. 30.12.2021',63,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:64','При постановке ГРКВ в «Ход» на пульте горят лампы ЛВД и ЛСТ (лампы ЛСН и РП могут сигнализировать в…','81-717.5М/714.5М','**Признак:** При постановке ГРКВ в «Ход» на пульте горят лампы ЛВД и ЛСТ (лампы ЛСН и РП могут сигнализировать в штатном режиме)

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить А-6 на всех вагонах
2. В случае, если данная неисправность произошла при обороте состава по станции «Ботаническая» - отключить ВУ в задней кабине управления. Если лампа ЛСТ хвостового вагона не погасла - отключить А-6 на всех вагонах
3. Следовать до конечной станции с пассажирами, далее в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.6._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.6','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','При постановке ГРКВ в «Ход» на пульте горят лампы ЛВД и ЛСТ (лампы ЛСН и РП могут сигнализировать в штатном режиме)','утв. 30.12.2021',64,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:65','При включении ТЭД загораются зеленые лампы РП на всем составе','81-717.5М/714.5М','**Признак:** При включении ТЭД загораются зеленые лампы РП на всем составе

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Проверить состояние кнопки "Сигнализация неисправности", отключить А-73, восстановить РП
2. Если управление поездом не восстановилось, применить РУ. ВУ не отключать, разгон состава производить при нажатой кнопке «Возврат РП», следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.7._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.7','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','При включении ТЭД загораются зеленые лампы РП на всем составе','утв. 30.12.2021',65,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:66','При нажатии на кнопку «Возврат РП» зеленые лампы не гаснут','81-717.5М/714.5М','**Признак:** При нажатии на кнопку «Возврат РП» зеленые лампы не гаснут

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет) → Красная лампа РП горит полным накалом

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2, п. 2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Проверить ВУ, А-54, А-74, «0»-положение ГРКВ
2. При невозможности восстановить РП, затребовать вспомогательный поезд.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.3.8._',90,'Э2Е21Т, гл. 2, табл., п. 2.3.8','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','При нажатии на кнопку «Возврат РП» зеленые лампы не гаснут','утв. 30.12.2021',66,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:67','Поезд идёт только в положении ГРКВ в «Ход-1»','81-717.5М/714.5М','**Признак:** Поезд идёт только в положении ГРКВ в «Ход-1»

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Применить РУ, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.4._',90,'Э2Е21Т, гл. 2, табл., п. 2.4','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','Поезд идёт только в положении ГРКВ в «Ход-1»','утв. 30.12.2021',67,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:68','ГРКВ не переводится из тормозного положения в нулевое','81-717.5М/714.5М','**Признак:** ГРКВ не переводится из тормозного положения в нулевое

**Ситуация:** Потеряно управление поездом из головной кабины (поезд не идет)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перевести ГРКВ, нажав отверткой или другими подручными средствами на штангу в рукоятке КВ, или отвернуть крышку рукоятки и принудительно вывести стопор из зацепления. При невозможности перевода рукоятки КВ, затребовать вспомогательный поезд
2. Отключить устройства АРС, выключить ВУ, А-41, А-48 (или ОВТ).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 2.5._',90,'Э2Е21Т, гл. 2, табл., п. 2.5','published','Глава 2. Вагоны 81-717.5М','Потеряно управление поездом из головной кабины (поезд не идет)','ГРКВ не переводится из тормозного положения в нулевое','утв. 30.12.2021',68,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:69','Отключается РП (БВ) при автоматическом пуске тяговых двигателей (при разгоне ПС)','81-717.5М/714.5М','**Признак:** Отключается РП (БВ) при автоматическом пуске тяговых двигателей (при разгоне ПС)

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Наблюдать вдоль поезда, определить неисправный вагон. При отсутствии признаков, свидетельствующих о снижении безопасности движения, восстановить РП, БВ.Для остановки состава применить ручное торможение, имея запас тормозного пути. При отправлении со станции проверить накат, применить ручной пуск
2. При повторном срабатывании, РП не восстанавливать, отключить А-1, А-6, А-20, А-30 и А-18 (при обороте состава).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.1._',90,'Э2Е21Т, гл. 2, табл., п. 3.1','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','Отключается РП (БВ) при автоматическом пуске тяговых двигателей (при разгоне ПС)','утв. 30.12.2021',69,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:70','Неисправности в электрических цепях одного вагона: Отключается РП (БВ) при торможении','81-717.5М/714.5М','**Признак:** Отключается РП (БВ) при торможении

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Определить неисправный вагон. При отсутствии признаков, свидетельствующих о снижении безопасности движения, восстановить РП. Для остановки применить
2. ручное торможение, имея запас тормозного пути. При отправлении со станции проверить накат, применить ручной пуск
3. Если РП вновь отключилось – РП не восстанавливать. Отключить А-1, А-6, А-20, А-30 и А-18 (при обороте состава).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 3.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','Отключается РП (БВ) при торможении','утв. 30.12.2021',70,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:71','Отключается РП (БВ): - в момент постановки КВ в положение «Ход-1»; - при работе ТЭД на автоматической…','81-717.5М/714.5М','**Признак:** Отключается РП (БВ): - в момент постановки КВ в положение «Ход-1»; - при работе ТЭД на автоматической характеристике; - с отключением А-54; - со снятием высокого напряжения с контактного рельса

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. РП (БВ) не восстанавливать. При отправлении со станции проверить накат
2. Отключить А-1, А-6, А-20, А-30 и А-18 (при обороте состава)
3. При отключении РП (БВ) со снятием напряжения с контактного рельса, действовать согласно п. 1.2.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.3._',90,'Э2Е21Т, гл. 2, табл., п. 3.3','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','Отключается РП (БВ): - в момент постановки КВ в положение «Ход-1»; - при работе ТЭД на автоматической характеристике; - с отключением А-54; - со снятием высокого напряжения с контактного рельса','утв. 30.12.2021',71,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:72','При следовании поезда с включёнными ТЭД периодически загорается вполнакала красная лампа РП','81-717.5М/714.5М','**Признак:** При следовании поезда с включёнными ТЭД периодически загорается вполнакала красная лампа РП

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Определить и зафиксировать неисправный вагон при помощи кнопки КСН
2. На неисправном вагоне отключить А-30.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.4._',90,'Э2Е21Т, гл. 2, табл., п. 3.4','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','При следовании поезда с включёнными ТЭД периодически загорается вполнакала красная лампа РП','утв. 30.12.2021',72,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:73','При включении схемы на «Ход-1» красная лампа РП горит вполнакала','81-717.5М/714.5М','**Признак:** При включении схемы на «Ход-1» красная лампа РП горит вполнакала

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Проверить работу схемы на «Тормоз», определить неисправный вагон нажатием кнопки КСН. Проверить (переключить) автоматы А-1, А-5 (А-4), А-20, А-30, а также А-28 и А-53 (будет отсутствовать освещение салона).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.5._',90,'Э2Е21Т, гл. 2, табл., п. 3.5','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','При включении схемы на «Ход-1» красная лампа РП горит вполнакала','утв. 30.12.2021',73,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:74','Красная лампа РП горит вполнакала, наката нет, горит лампа пневмотормоза вагона','81-717.5М/714.5М','**Признак:** Красная лампа РП горит вполнакала, наката нет, горит лампа пневмотормоза вагона

**Ситуация:** Неисправности в электрических цепях одного вагона → При включении схемы на «Ход-1» красная лампа РП горит вполнакала

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 3.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Определить неисправный вагон по горящим бортовым зеленым лампам РП, лампам пневмотормоза
2. Действовать согласно п. 7.9.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.5.1._',90,'Э2Е21Т, гл. 2, табл., п. 3.5.1','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','Красная лампа РП горит вполнакала, наката нет, горит лампа пневмотормоза вагона','утв. 30.12.2021',74,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:75','При включении схемы на «Тормоз» красная лампа РП горит вполнакала','81-717.5М/714.5М','**Признак:** При включении схемы на «Тормоз» красная лампа РП горит вполнакала

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Определить неисправный вагон кнопкой КСН
2. Проверить, восстановить А-6, А-5 (А-4), А-20, А-30, А-28 на неисправном вагоне.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.6._',90,'Э2Е21Т, гл. 2, табл., п. 3.6','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','При включении схемы на «Тормоз» красная лампа РП горит вполнакала','утв. 30.12.2021',75,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:76','При не сборе схемы на «Ход» и «Тормоз» «0» или','81-717.5М/714.5М','**Признак:** При не сборе схемы на «Ход» и «Тормоз» «0» или

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Определить неисправный вагон кнопкой КСН
2. Распломбировать тумблер «Аварийный ход РК». При положении главной рукоятки КВ, включить его на 1- 2 секунды, отключить. Если неисправность устранилась не сбор схемы на «Ход» происходит на промежуточном вагоне – продолжить работу. Неисправность не устранилась. Следовать с пассажирами до конечной станции дать заявку на следование в депо. После доклада по ПРС ДЦХ допускается, отправиться с первого главного пути станции «Проспект космонавтов» в сторону станции «Ботаническая» ещё на один круг.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.7._',90,'Э2Е21Т, гл. 2, табл., п. 3.7','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','При не сборе схемы на «Ход» и «Тормоз» «0» или','утв. 30.12.2021',76,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:77','На головном вагоне срабатывает автоматический выключатель А-30','81-717.5М/714.5М','**Признак:** На головном вагоне срабатывает автоматический выключатель А-30

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. На неисправном вагоне на стоянке восстановить А-30 после выдержки времени 10-15 секунд, после чего
2. воспользоваться тумблером «Аварийный ход РК». Если автоматический выключатель не срабатывает и схема вагона на «Ход» собирается – продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.8._',90,'Э2Е21Т, гл. 2, табл., п. 3.8','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','На головном вагоне срабатывает автоматический выключатель А-30','утв. 30.12.2021',77,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:78','Автоматический выключатель А-30 сработал повторно','81-717.5М/714.5М','**Признак:** Автоматический выключатель А-30 сработал повторно

**Ситуация:** Неисправности в электрических цепях одного вагона → На головном вагоне срабатывает автоматический выключатель А-30

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 3.8 (см. соседние памятки этой группы).

**Действия машиниста:**

1. На неисправном вагоне на стоянке восстановить А-30 после выдержки времени 10-15 секунд, после чего воспользоваться тумблером «Аварийный ход РК» и отключить автоматический выключатель А-2. Если автоматический выключатель не срабатывает и схема вагона на «Ход» собирается – продолжить работу; - Если нет возможности восстановить А-30 (постоянно срабатывает) - Следовать с пассажирами до конечной станции дать заявку на следование в депо

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.8.1._',90,'Э2Е21Т, гл. 2, табл., п. 3.8.1','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','Автоматический выключатель А-30 сработал повторно','утв. 30.12.2021',78,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:79','При передаче управления из кабины в кабину, не развернулся реверсор на вагоне, горят зеленые бортовые лампы','81-717.5М/714.5М','**Признак:** При передаче управления из кабины в кабину, не развернулся реверсор на вагоне, горят зеленые бортовые лампы

**Ситуация:** Неисправности в электрических цепях одного вагона

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. В задней кабине управления перевести реверсивный вал контроллера машиниста в положение «Назад» с последующим переводом в положение «0». Если зеленая бортовая лампа погасла (реверсор на вагоне развернулся), продолжить работу. Сделать соответствующую запись в журнале «Технического состояния вагонов»
2. Если зеленая бортовая лампа не погасла, проверить на вагоне А4, А5.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 3.9._',90,'Э2Е21Т, гл. 2, табл., п. 3.9','published','Глава 2. Вагоны 81-717.5М','Неисправности в электрических цепях одного вагона','При передаче управления из кабины в кабину, не развернулся реверсор на вагоне, горят зеленые бортовые лампы','утв. 30.12.2021',79,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:80','При переводе ГРКВ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)','81-717.5М/714.5М','**Признак:** При переводе ГРКВ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)

**Ситуация:** Самопроизвольное движение поезда (самоход)

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Отключить ВУ или А-54. Остановку поезда производить пневматическим тормозом. Если самопроизвольное движение (самоход) не прекратилось, применить ПСТ (АВУ или АВТ разберёт схему)
2. Произвести высадку пассажиров из поезда, следовать в депо. Управлять ТЭД с помощью ВУ.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 4.1._',90,'Э2Е21Т, гл. 2, табл., п. 4.1','published','Глава 2. Вагоны 81-717.5М','Самопроизвольное движение поезда (самоход)','При переводе ГРКВ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)','утв. 30.12.2021',80,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:81','ГРКВ не переводится из ходового положения в нулевое','81-717.5М/714.5М','**Признак:** ГРКВ не переводится из ходового положения в нулевое

**Ситуация:** Самопроизвольное движение поезда (самоход) → При переводе ГРКВ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 4.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить ВУ или А-54. Для остановки поезда применить пневматический тормоз
2. Произвести высадку пассажиров из поезда, следовать в депо. Наполнить ТЦ 0,5Атм. Распломбировать и включить тумблер ВАД. Управлять ТЭД с помощью ВУ.
3. Перевести ГРКВ в нулевое положение. Остановку поезда производить пневмотормозом. На ближайшей станции произвести высадку пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 4.1.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 4.1.1','draft','Глава 2. Вагоны 81-717.5М','Самопроизвольное движение поезда (самоход)','ГРКВ не переводится из ходового положения в нулевое','утв. 30.12.2021',81,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:82','После перевода ГРКВ в нулевое положение, отключения ВУ и применения ПСТ, ТЭД продолжают работать - самоход…','81-717.5М/714.5М','**Признак:** После перевода ГРКВ в нулевое положение, отключения ВУ и применения ПСТ, ТЭД продолжают работать - самоход одного вагона

**Ситуация:** Самопроизвольное движение поезда (самоход)

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Для остановки поезда применить ПСТ (при необходимости - экстренное торможение)
2. После остановки затормозить состав 7 положением КрМ, включить стояночный тормоз головного вагона, открыть стоп-кран.
3. Затребовать у ДЦХ снятия напряжения с контактного рельса. Доложить о необходимости выхода из кабины управления для определения неисправного вагона. Пройти в неисправный вагон и отключить АКБ для отключения БВ (определить неисправный вагон по
4. гудению ТЭД, дыму, запаху гари). Отключить на вагоне А-18, А-1, А-6, А-20, А-30.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 4.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 4.2','draft','Глава 2. Вагоны 81-717.5М','Самопроизвольное движение поезда (самоход)','После перевода ГРКВ в нулевое положение, отключения ВУ и применения ПСТ, ТЭД продолжают работать - самоход одного вагона','утв. 30.12.2021',82,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:83','После отключения АКБ на неисправном вагоне, ТЭД не прекратили работу','81-717.5М/714.5М','**Признак:** После отключения АКБ на неисправном вагоне, ТЭД не прекратили работу

**Ситуация:** Самопроизвольное движение поезда (самоход) → После перевода ГРКВ в нулевое положение, отключения ВУ и применения ПСТ, ТЭД продолжают работать - самоход одного вагона

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 4.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После снятия напряжения и установки ПЗ, отключить на неисправном вагоне ГВ
2. Снять ПЗ установленным порядком, дать заявку на подачу высокого напряжения
3. Высадить пассажиров из поезда на ближайшей станции и дать заявку ДЦХ на размен состава.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 4.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 4.2.1','published','Глава 2. Вагоны 81-717.5М','Самопроизвольное движение поезда (самоход)','После отключения АКБ на неисправном вагоне, ТЭД не прекратили работу','утв. 30.12.2021',83,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:84','Неисправности вспомогательных электрических цепей: Не работают МК в поезде','81-717.5М/714.5М','**Признак:** Не работают МК в поезде

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Отключить и включить тумблер ВМК. При неисправности тумблера ВМК включить его в хвостовом вагоне
2. Проверить А-10 в головном вагоне, если отключился, включить. Если компрессоры не включились - применить резервное управление МК. Если МК не работают на резервном управлении, проверить А-44 и П11 (если предусмотрены) на головном вагоне, А-23 на промежуточных вагонах
3. При невозможности использования резервного управления МК высадить пассажиров из поезда на станции
4. При давлении воздуха в НМ не менее 5 кгс/см2, следовать на ближайшую станцию с путевым развитием, где освободить главный путь. Пользоваться электротормозом
5. При давлении воздуха в НМ менее 5 кгс/см² вызвать вспомогательный поезд. После сцепления соединить НМ и ТМ обоих составов. Следовать в депо или станцию с путевым развитием.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.1._',90,'Э2Е21Т, гл. 2, табл., п. 5.1','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Не работают МК в поезде','утв. 30.12.2021',84,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:85','Неисправности вспомогательных электрических цепей: Непрерывно работают МК в поезде','81-717.5М/714.5М','**Признак:** Непрерывно работают МК в поезде

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Отключить тумблер ВМК, А-10 головного вагона
2. Если работа МК продолжается, проверить выключенное положение автоматических выключателей А-10 на промежуточных вагонах.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.2._',90,'Э2Е21Т, гл. 2, табл., п. 5.2','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Непрерывно работают МК в поезде','утв. 30.12.2021',85,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:86','МК отключились, предохранительный клапан не сработал','81-717.5М/714.5М','**Признак:** МК отключились, предохранительный клапан не сработал

**Ситуация:** Неисправности вспомогательных электрических цепей → Непрерывно работают МК в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 5.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Продолжить работу. Поддерживать давление в НМ в пределах зарядного, регулируя его включением и выключением тумблера ВМК.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 5.2.1','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','МК отключились, предохранительный клапан не сработал','утв. 30.12.2021',86,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:87','МК отключились, предохранительный клапан успел сработать','81-717.5М/714.5М','**Признак:** МК отключились, предохранительный клапан успел сработать

**Ситуация:** Неисправности вспомогательных электрических цепей → Непрерывно работают МК в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 5.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Включить МК при снижении давления воздуха в НМ до 5 кгс/см2. Продолжить работу. Не допускать повышения давления воздуха выше установленных норм
2. При повторном срабатывании предохранительного клапана следовать в депо
3. Если предохранительный клапан не закрылся и утечка воздуха из НМ продолжается, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.2.2._',90,'Э2Е21Т, гл. 2, табл., п. 5.2.2','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','МК отключились, предохранительный клапан успел сработать','утв. 30.12.2021',87,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:88','Непрерывно работают МК в поезде: МК не отключились','81-717.5М/714.5М','**Признак:** МК не отключились

**Ситуация:** Неисправности вспомогательных электрических цепей → Непрерывно работают МК в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 5.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Следовать в депо или на станцию с путевым развитием с работающими МК. Отключить А-22 на головном вагоне для снижения производительности МК.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.2.3._',90,'Э2Е21Т, гл. 2, табл., п. 5.2.3','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','МК не отключились','утв. 30.12.2021',88,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:89','Непрерывно работает МК на одном вагоне МК','81-717.5М/714.5М','**Признак:** Непрерывно работает МК на одном вагоне МК

**Ситуация:** Неисправности вспомогательных электрических цепей → Непрерывно работают МК в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 5.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. На вагоне отключить А-22. Если МК продолжает работать, отключить и вновь включить А-53 (ВБ). Если продолжает работать, отключить А-53 и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.2.4._',90,'Э2Е21Т, гл. 2, табл., п. 5.2.4','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Непрерывно работает МК на одном вагоне МК','утв. 30.12.2021',89,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:90','Неисправности вспомогательных электрических цепей: Не включаются ДИП в поезде','81-717.5М/714.5М','**Признак:** Не включаются ДИП в поезде

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Убедиться в наличии высокого напряжения, проверить включение А-45 и АКБ в кабине управления
2. Если ДИП не включаются, переключить тумблер включения ДИП(«Блок питания») в противоположное положение. Так же переключить его в другой кабине управления, проверив включение А-45 и АКБ (пакетный переключатель) в кабине управления, в которой тумблер включения ДИП включен в положение «вверх»
3. Если ДИП не включаются – высадить пассажиров из поезда и следовать в депо или ближайшую станцию с путевым развитием.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.3._',90,'Э2Е21Т, гл. 2, табл., п. 5.3','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Не включаются ДИП в поезде','утв. 30.12.2021',90,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:91','Неисправности вспомогательных электрических цепей: Не работает освещение в поезде','81-717.5М/714.5М','**Признак:** Не работает освещение в поезде

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. При работающем ДИП, переключить (проверить) тумблер ВОС и А-27 (при необходимости в обеих кабинах управления)
2. Если неисправность не устранилась, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.4._',90,'Э2Е21Т, гл. 2, табл., п. 5.4','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Не работает освещение в поезде','утв. 30.12.2021',91,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:92','Неисправности вспомогательных электрических цепей: Не включается ДИП на одном вагоне','81-717.5М/714.5М','**Признак:** Не включается ДИП на одном вагоне

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Проверить на вагоне А-53, А-51.
2. Определить неисправный вагон, восстановить защиту

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.5._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 5.5','draft','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Не включается ДИП на одном вагоне','утв. 30.12.2021',92,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:93','Неисправности вспомогательных электрических цепей: Отключилась защита ДИП','81-717.5М/714.5М','**Признак:** Отключилась защита ДИП

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. При повторном отключении, защиту ДИП не восстанавливать, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.6._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 5.6','draft','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Отключилась защита ДИП','утв. 30.12.2021',93,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:94','Неисправности вспомогательных электрических цепей: Не работает освещение в одном вагоне','81-717.5М/714.5М','**Признак:** Не работает освещение в одном вагоне

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. При работающем ДИП на неисправном вагоне проверить А-50, А-65, А-15
2. Если неисправность не устранилась, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 5.7._',90,'Э2Е21Т, гл. 2, табл., п. 5.7','published','Глава 2. Вагоны 81-717.5М','Неисправности вспомогательных электрических цепей','Не работает освещение в одном вагоне','утв. 30.12.2021',94,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:95','Неисправности управления или контроля дверей: Не закрылись двери в поезде','81-717.5М/714.5М','**Признак:** Не закрылись двери в поезде

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Отключить и вновь включить ВУД-2 и ВУД-1
2. Обратить внимание на подсветку кнопок открытия дверей
3. Проверить положение А-21.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.1._',90,'Э2Е21Т, гл. 2, табл., п. 6.1','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Не закрылись двери в поезде','утв. 30.12.2021',95,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:96','А-21 включен, имеется подсветка кнопок открытия дверей (обрыв в проводе 16)','81-717.5М/714.5М','**Признак:** А-21 включен, имеется подсветка кнопок открытия дверей (обрыв в проводе 16)

**Ситуация:** Неисправности управления или контроля дверей → Не закрылись двери в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Высадить пассажиров из поезда. Закрыть двери от КРЗД и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.1.1._',90,'Э2Е21Т, гл. 2, табл., п. 6.1.1','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 включен, имеется подсветка кнопок открытия дверей (обрыв в проводе 16)','утв. 30.12.2021',96,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:97','А-21 включен, нет подсветки кнопок открытия дверей','81-717.5М/714.5М','**Признак:** А-21 включен, нет подсветки кнопок открытия дверей

**Ситуация:** Неисправности управления или контроля дверей → Не закрылись двери в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Переключить 2-3 раза реверсивный вал КВ и А-21
2. Если управление не восстановилось, перейти на управление от КРУ, проверив А-44, А-17, открыть кран
3. ЭПВ. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.1.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.1.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 включен, нет подсветки кнопок открытия дверей','утв. 30.12.2021',97,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:98','А-21 отключается (не восстанавливается) при отключенном ВУД','81-717.5М/714.5М','**Признак:** А-21 отключается (не восстанавливается) при отключенном ВУД

**Ситуация:** Неисправности управления или контроля дверей → Не закрылись двери в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перейти на управление от КРУ, закрыть двери. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.1.3._',90,'Э2Е21Т, гл. 2, табл., п. 6.1.3','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 отключается (не восстанавливается) при отключенном ВУД','утв. 30.12.2021',98,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:99','А-21 отключился при включенном (при включении) ВУД (К.З. в 16 проводе)','81-717.5М/714.5М','**Признак:** А-21 отключился при включенном (при включении) ВУД (К.З. в 16 проводе)

**Ситуация:** Неисправности управления или контроля дверей → Не закрылись двери в поезде

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По прибытию на станцию, отключить ВУД, восстановить А-21
2. Высадить пассажиров из поезда, закрыть двери от КРЗД и следовать в депо.
3. Высадить пассажиров из поезда
4. Закрыть двери из хвостовой кабины управления, при этом ВУД 2 на пульте управления головной кабины должен быть в отключенном состоянии. Если двери не закрылись, закрыть вручную при помощи вентилей ДВР
5. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.1.4._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.1.4','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 отключился при включенном (при включении) ВУД (К.З. в 16 проводе)','утв. 30.12.2021',99,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:100','При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)','81-717.5М/714.5М','**Признак:** При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Нажать на кнопку открытия дверей в течение 2-3 сек., обратив внимание на подсветку кнопок
2. Нажать на дублирующую кнопку открытия левых дверей, на кнопку на пульте помощника машиниста
3. Проверить положение тумблера ВПД, 2-3 раза переключить его
4. Проверить положение А-21.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.2._',90,'Э2Е21Т, гл. 2, табл., п. 6.2','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)','утв. 30.12.2021',100,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:101','А-21 включен (не выбит), имеется подсветка кнопок открытия дверей (обрыв в проводе 31)','81-717.5М/714.5М','**Признак:** А-21 включен (не выбит), имеется подсветка кнопок открытия дверей (обрыв в проводе 31)

**Ситуация:** Неисправности управления или контроля дверей → При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Пройти через торцевые двери вагонов, открыть двери вручную при помощи кранов отключения дверей
2. Высадить пассажиров из поезда. Закрыть двери и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 6.2.1','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 включен (не выбит), имеется подсветка кнопок открытия дверей (обрыв в проводе 31)','утв. 30.12.2021',101,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:102','А-21 включен (не выбит), нет подсветки кнопок открытия дверей ЭПК;','81-717.5М/714.5М','**Признак:** А-21 включен (не выбит), нет подсветки кнопок открытия дверей ЭПК;

**Ситуация:** Неисправности управления или контроля дверей → При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Переключить 2-3 раза реверсивный вал КВ и А-21. Если управление не восстановилось, перейти на управление от КРУ, проверив А-44, А-17, открыть кран
2. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.2.2._',90,'Э2Е21Т, гл. 2, табл., п. 6.2.2','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 включен (не выбит), нет подсветки кнопок открытия дверей ЭПК;','утв. 30.12.2021',102,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:103','При нажатии на кнопку открытия дверей, двери в поезде не отк: А-21 отключен (выбит)','81-717.5М/714.5М','**Признак:** А-21 отключен (выбит)

**Ситуация:** Неисправности управления или контроля дверей → При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Включить А-21
2. Если А-21 вновь отключился, перейти на управление от КРУ. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.2.3._',90,'Э2Е21Т, гл. 2, табл., п. 6.2.3','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 отключен (выбит)','утв. 30.12.2021',103,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:104','А-21 отключается при нажатии на кнопку открытия дверей (К.З. в проводе 31)','81-717.5М/714.5М','**Признак:** А-21 отключается при нажатии на кнопку открытия дверей (К.З. в проводе 31)

**Ситуация:** Неисправности управления или контроля дверей → При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Пройти через торцевые двери вагонов, открыть двери вручную при помощи кранов отключения дверей
2. Высадить пассажиров из поезда. Закрыть двери и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.2.4._',90,'Э2Е21Т, гл. 2, табл., п. 6.2.4','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','А-21 отключается при нажатии на кнопку открытия дверей (К.З. в проводе 31)','утв. 30.12.2021',104,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:105','При нажатии на кнопку открытия дверей, двери в поезде не отк: Двери от КРУ не открылись','81-717.5М/714.5М','**Признак:** Двери от КРУ не открылись

**Ситуация:** Неисправности управления или контроля дверей → При нажатии на кнопку открытия дверей, двери в поезде не открылись (ВУД отключен)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Пройти через торцевые двери вагонов, открыть двери вручную при помощи кранов отключения дверей
2. Высадить пассажиров из поезда, закрыть двери и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.2.5._',90,'Э2Е21Т, гл. 2, табл., п. 6.2.5','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Двери от КРУ не открылись','утв. 30.12.2021',105,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:106','При нажатии на кнопку открытия дверей - двери пытаются открыться и вновь закрываются','81-717.5М/714.5М','**Признак:** При нажатии на кнопку открытия дверей - двери пытаются открыться и вновь закрываются

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Проверить положение выключателя ВУД-2 на пульте управления машиниста. При неисправности ВУД-2, выключить ВУД-1 (со стороны помощника машиниста),
2. открыть двери. Работать до замены состава
3. Если двери не открываются, нажать кнопку открытия дверей и отключить А-21, высадить пассажиров из поезда. Включить А-21, закрыть двери. Следовать в депо
4. Если на одном из вагонов двери не открылись, высадку пассажиров произвести вручную.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.3._',90,'Э2Е21Т, гл. 2, табл., п. 6.3','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','При нажатии на кнопку открытия дверей - двери пытаются открыться и вновь закрываются','утв. 30.12.2021',106,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:107','После закрытия, двери в поезде пытаются открыться «игра дверей»','81-717.5М/714.5М','**Признак:** После закрытия, двери в поезде пытаются открыться «игра дверей»

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Проверить состояние кнопок открытия дверей со стороны платформы. Убедиться визуально, с какой стороны происходит «игра» дверей и действовать согласно п. 6.5.1, 6.5.2.
2. До полной остановки поезда на станции предпринимать какие-либо действия по устранению

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.4._',90,'Э2Е21Т, гл. 2, табл., п. 6.4','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','После закрытия, двери в поезде пытаются открыться «игра дверей»','утв. 30.12.2021',107,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:108','При следовании поезда по перегону периодически включается лампа дверной сигнализации (ЛСД)','81-717.5М/714.5М','**Признак:** При следовании поезда по перегону периодически включается лампа дверной сигнализации (ЛСД)

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. неисправности – запрещается
2. Следовать до станции. Сделать объявление пассажирам: «Внимание. Просьба отойти от раздвижных дверей в связи с их неисправностью». Доложить ДЦХ о предстоящей высадке пассажиров
3. По бортовым лампам определить неисправность вагона или поезда. На станции визуально определить, с какой стороны пытаются открыться двери.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.5._',90,'Э2Е21Т, гл. 2, табл., п. 6.5','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','При следовании поезда по перегону периодически включается лампа дверной сигнализации (ЛСД)','утв. 30.12.2021',108,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:109','Двери пытаются открыться со стороны платформы (в поезде, вагоне)','81-717.5М/714.5М','**Признак:** Двери пытаются открыться со стороны платформы (в поезде, вагоне)

**Ситуация:** Неисправности управления или контроля дверей → При следовании поезда по перегону периодически включается лампа дверной сигнализации (ЛСД)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Высадить пассажиров из поезда, отключив ВУД. После высадки пассажиров, закрыть двери, включить тумблер «ВАД» и следовать в депо.
2. Предупредить пассажиров о предстоящей высадке
3. ВУД не отключать. Не вынимая из КВ реверсивную рукоятку, оставить её в положении «Вперёд», выключить ВУ
4. Привести в действие стояночный тормоз в кабине управления, затормозить поезд (состав) ПСТ, перекрыть краны двойной тяги (разобщительный кран)
5. Доложить о выходе из кабины управления поездному диспетчеру
6. Запереть двери кабины
7. Проходя по вагонам через торцевые двери, открыть краны выключения дверей во всех вагонах, высадить пассажиров из поезда. Закрыть краны выключения дверей
8. При неисправности вагона, отключить на вагоне А-31, А-32, А-12
9. Включить тумблер «ВАД» и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.5.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.5.1','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Двери пытаются открыться со стороны платформы (в поезде, вагоне)','утв. 30.12.2021',109,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:110','Двери пытаются открыться со стороны, противоположной платформе (в поезде, вагоне)','81-717.5М/714.5М','**Признак:** Двери пытаются открыться со стороны, противоположной платформе (в поезде, вагоне)

**Ситуация:** Неисправности управления или контроля дверей → При следовании поезда по перегону периодически включается лампа дверной сигнализации (ЛСД)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Нажать 2-3 раза КРЗД. Если неисправность не устранилась действовать согласно п. 6.5.1, 6.5.2.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.5.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.5.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Двери пытаются открыться со стороны, противоположной платформе (в поезде, вагоне)','утв. 30.12.2021',110,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:111','После пользования КРЗД мигает лампа дверной сигнализации (двери пытаются открыться)','81-717.5М/714.5М','**Признак:** После пользования КРЗД мигает лампа дверной сигнализации (двери пытаются открыться)

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Повторно нажать на 2-3 секунды кнопку открытия дверей
2. Если двери не открылись, в неисправном вагоне проверить положение крана выключения дверей

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.6._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.6','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','После пользования КРЗД мигает лампа дверной сигнализации (двери пытаются открыться)','утв. 30.12.2021',111,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:112','Неисправности управления или контроля дверей: Не открываются двери в одном вагоне','81-717.5М/714.5М','**Признак:** Не открываются двери в одном вагоне

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Открыть кран выключения дверей, открыть двери вручную для высадки и посадки пассажиров
2. Проверить в неисправном вагоне А-31 и А-32, ДВР и его разобщительные краны
3. Если неисправность устранить не возможно (неисправность не обнаружена), высадить пассажиров из вагона, закрыть кран выключения дверей
4. Высадить пассажиров из поезда и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.7._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.7','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Не открываются двери в одном вагоне','утв. 30.12.2021',112,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:113','Неисправности управления или контроля дверей: Не закрываются двери в одном вагоне','81-717.5М/714.5М','**Признак:** Не закрываются двери в одном вагоне

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Открыть и вновь закрыть двери
2. Если двери не закрылись, проверить в неисправном вагоне А-16, положение кранов выключения дверей, ДВР и его разобщительный кран
3. Если открыт кран выключения дверей - выяснить у пассажиров причину открытия крана
4. Устранить причину неисправности
5. Если невозможно определить и устранить причину неисправности - высадить пассажиров из вагона, закрыть двери при помощи вентилей ДВР, отключить А-31, А-32
6. Если от вентилей ДВР двери не закрываются, закрыть разобщительный кран к ДВР и выпустить (стравить) воздух при помощи вентилей ДВР, закрыть двери вручную, закрыть на замок трехгранным ключом
7. Высадить пассажиров из поезда и следовать в депо.
8. Открыть и вновь закрыть двери
9. Обратить внимание на белые бортовые лампы поезда.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.8._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.8','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Не закрываются двери в одном вагоне','утв. 30.12.2021',113,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:114','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет…','81-717.5М/714.5М','**Признак:** После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Доложить ДЦХ об отсутствии контроля дверей и выходе из кабины управления для осмотра неисправного вагона
2. Покинуть кабину управления, дойти до неисправного вагона, убедиться в закрытом положении раздвижных дверей путём прохода вдоль неисправного вагона со стороны платформы с визуальным осмотром каждого дверного проёма
3. Если раздвижные двери со стороны платформы закрыты, а белая бортовая лампа сигнализации дверей продолжает гореть, доложить ДЦХ о высадке пассажиров и дальнейшем следовании в электродепо
4. Открыть раздвижные двери и высадить пассажиров из поезда
5. Закрыть двери, включить «ВАД», следовать в электродепо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.9._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.9','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)','утв. 30.12.2021',114,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:115','После закрытия дверей «ЛСД» указывает на их открытое положение, белые бортовые лампы не сигнализируют…','81-717.5М/714.5М','**Признак:** После закрытия дверей «ЛСД» указывает на их открытое положение, белые бортовые лампы не сигнализируют (погашены)

**Ситуация:** Неисправности управления или контроля дверей → После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.9 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ о неисправности
2. Убедиться в закрытом положении дверей на всех вагонах, при необходимости выйти на платформу станции (в случае, если на одном из вагонов двери открыты, действовать по п.6.8)
3. Открыть двери и обратить внимание на белые бортовые лампы.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.9.2._',90,'Э2Е21Т, гл. 2, табл., п. 6.9.2','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','После закрытия дверей «ЛСД» указывает на их открытое положение, белые бортовые лампы не сигнализируют (погашены)','утв. 30.12.2021',115,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:116','При открытом положении дверей, белая бортовая лампа на одном из вагонов не сигнализирует (погашена)','81-717.5М/714.5М','**Признак:** При открытом положении дверей, белая бортовая лампа на одном из вагонов не сигнализирует (погашена)

**Ситуация:** Неисправности управления или контроля дверей → После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей) → После закрытия дверей «ЛСД» указывает на их открытое положение, белые бортовые лампы не сигнализируют (погашены)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.9, п. 6.9.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ о выходе из кабины управления для осмотра неисправного вагона
2. На неисправном вагоне проверить А-13, выключить - включить АКБ
3. Если А-13 отключен (выбит) – включить
4. Если А-13 включен или отключен (выбит) и не восстанавливается - доложить ДЦХ о высадке пассажиров и дальнейшем следовании в электродепо
5. Высадить пассажиров из поезда, закрыть двери, включить тумблер «ВАД», следовать в электродепо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.9.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 6.9.2.1','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','При открытом положении дверей, белая бортовая лампа на одном из вагонов не сигнализирует (погашена)','утв. 30.12.2021',116,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:117','«ЛСД» указывает на открытое положение дверей, белые бортовые лампы сигнализируют в штатном режиме','81-717.5М/714.5М','**Признак:** «ЛСД» указывает на открытое положение дверей, белые бортовые лампы сигнализируют в штатном режиме

**Ситуация:** Неисправности управления или контроля дверей → После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.9 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Переключить 2-3 раза реверсивный вал КВ
2. Если неисправность не устранилась, включить ВАД
3. Доложить ДЦХ о высадке пассажиров и дальнейшем следовании в электродепо.
4. Примечание: В случае, если при обороте состава, после смены кабины управления и закрытия дверей поезда, отсутствует сигнализация дверей (ЛСД), при этом белые бортовые лампы погашены – необходимо проверить в хвостовой кабине чёткую фиксацию реверсивного вала КВ (при необходимости, КРУ) в «0» положении».

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.9.3._',90,'Э2Е21Т, гл. 2, табл., п. 6.9.3','published','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','«ЛСД» указывает на открытое положение дверей, белые бортовые лампы сигнализируют в штатном режиме','утв. 30.12.2021',117,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:118','Нарушение сигнализации контроля дверей при следовании по перегону Изм. Распор.№110/Т от 31.10.2022','81-717.5М/714.5М','**Признак:** Нарушение сигнализации контроля дверей при следовании по перегону Изм. Распор.№110/Т от 31.10.2022

**Ситуация:** Неисправности управления или контроля дверей → После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 6.9 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Обратить внимание на бортовые лампы
2. Следовать до станции (при необходимости включить ВАД). Сделать объявление пассажирам: «Внимание. Просьба отойти от раздвижных дверей в связи с их неисправностью». Доложить ДЦХ
3. После прибытия на станцию действовать согласно п.6.9. Если неисправность не устранена, высадить пассажиров из поезда на данной станции и следовать в депо.
4. При повторяющихся кратковременных нарушениях сигнализации контроля дверей на линии, затребовать у ДЦХ размен состава с резервом из депо, до размена состава следовать с пассажирами. При необходимости включить «ВАД».
5. При повторяющихся кратковременных нарушениях сигнализации контроля дверей (при выходе состава на линию) на парковых путях и путях соединительной ветви, затребовать у ДЦХ размен состава с резервом из депо. При необходимости включить «ВАД».
6. Попытаться расклинить раздвижные двери. Если дверь расклинить удалось – доложить ДЦХ, продолжить работу. При повторении случая – закрыть дверь на

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.9.4._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.9.4','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','Нарушение сигнализации контроля дверей при следовании по перегону Изм. Распор.№110/Т от 31.10.2022','утв. 30.12.2021',118,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:119','На вагоне не закрывается или не открывается один проём (механическое заклинивание дверей)','81-717.5М/714.5М','**Признак:** На вагоне не закрывается или не открывается один проём (механическое заклинивание дверей)

**Ситуация:** Неисправности управления или контроля дверей

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. трехгранный ключ, доложить ДЦХ, затребовать размен
2. состава и следовать в депо
3. Если дверь расклинить не удалось (дверь в открытом
4. положении) - высадить пассажиров из поезда. Закрыть
5. двери в поезде, включить ВАД. Доложить ДЦХ, затребовать размен состава и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 6.10._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 6.10','draft','Глава 2. Вагоны 81-717.5М','Неисправности управления или контроля дверей','На вагоне не закрывается или не открывается один проём (механическое заклинивание дверей)','утв. 30.12.2021',119,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:120','Неисправности пневматического оборудования','81-717.5М/714.5М','**Признак:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Перекрыть разобщительный кран, открыть разобщительный кран в (краны двойной тяги) другом вагоне. Затребовать включение сигналов автоблокировки, отключить устройства АРС. При необходимости для остановки поезда применять стоп-кран. Следовать в депо, высадить пассажиров на ближайшей станции.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Неисправности пневматического оборудования','утв. 30.12.2021',120,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:121','Пополняемая утечка воздуха из НМ, сработал предохранительный клапан','81-717.5М/714.5М','**Признак:** Пополняемая утечка воздуха из НМ, сработал предохранительный клапан

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить ВМК и включить его при давлении воздуха в НМ - 5 кгс/см2. Если утечка воздуха прекратилась, а предохранительный клапан закрылся - продолжить работу
2. При повторном срабатывании предохранительного клапана следовать в депо, не допуская повышения давления в НМ более 7 кгс/см2.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.2._',90,'Э2Е21Т, гл. 2, табл., п. 7.2','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Пополняемая утечка воздуха из НМ, сработал предохранительный клапан','утв. 30.12.2021',121,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:122','Неисправности пневматического оборудования: Не пополняемая утечка воздуха из НМ','81-717.5М/714.5М','**Признак:** Не пополняемая утечка воздуха из НМ

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Остановить поезд на благоприятном участке пути. МК не выключать. Затормозить состав ПСТ и стояночным тормозом. Перекрыть разобщительный кран
2. Определить место утечки воздуха по манометрам НМ и на слух, перекрывая поочерёдно между вагонами пары концевых кранов НМ
3. После перекрытия пары концевых кранов НМ, сравнивать давление НМ на соседних вагонах (частях состава). Если давление воздуха НМ в одной из частей состава будет повышаться, значит в этой части состава напорная магистраль исправна
4. Если после перекрытия пары концевых кранов НМ утечка воздуха прекратилась и давление в НМ повышается в обеих частях поезда – неисправен соединительный рукав.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.3._',90,'Э2Е21Т, гл. 2, табл., п. 7.3','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Не пополняемая утечка воздуха из НМ','утв. 30.12.2021',122,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:123','При осмотре обнаружена неисправность рукава НМ','81-717.5М/714.5М','**Признак:** При осмотре обнаружена неисправность рукава НМ

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть концевые краны неисправной пары рукавов
2. Сравнить разность показаний манометров НМ в обеих частях поезда. Поддерживать давление в НМ не более 7 кгс/см2
3. С установленной скоростью следовать в депо с высадкой и посадкой пассажиров на станциях.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.3.1._',90,'Э2Е21Т, гл. 2, табл., п. 7.3.1','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','При осмотре обнаружена неисправность рукава НМ','утв. 30.12.2021',123,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:124','Обнаружена неисправность воздухопровода НМ вагона','81-717.5М/714.5М','**Признак:** Обнаружена неисправность воздухопровода НМ вагона

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть кран ЗР. По манометру определить место утечки воздуха (до крана ЗР или после). Если после перекрытия крана ЗР давление в НМ увеличится – утечка воздуха происходила после крана ЗР.
2. Открыть закрытые концевые краны НМ между вагонами
3. Отключить на неисправном вагоне А-1, А-6, А-20,

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.3.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.3.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Обнаружена неисправность воздухопровода НМ вагона','утв. 30.12.2021',124,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:125','Обнаружена утечка воздуха после крана ЗР','81-717.5М/714.5М','**Признак:** Обнаружена утечка воздуха после крана ЗР

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ → Обнаружена неисправность воздухопровода НМ вагона

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.3, п. 7.3.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. А-30
2. Отключить устройства АРС и затребовать включение сигнальных огней светофоров автоблокировки
3. На ближайшей станции высадить пассажиров и следовать в депо или до станции с путевым развитием.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.3.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 7.3.2.1','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Обнаружена утечка воздуха после крана ЗР','утв. 30.12.2021',125,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:126','Обнаружена неисправность воздухопровода НМ вагона: Обнаружена утечка воздуха до крана ЗР','81-717.5М/714.5М','**Признак:** Обнаружена утечка воздуха до крана ЗР

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ → Обнаружена неисправность воздухопровода НМ вагона

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.3, п. 7.3.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть кран стояночного тормоза, если утечка прекратилась – действовать по п.7.9.3.3
2. Если утечка воздуха не прекратилась - закрыть пары концевых кранов НМ между неисправным и смежными с ним вагонами
3. Отключить А-22 на данном вагоне
4. Отключить А-1, А-6, А-20, А-30
5. Затребовать у ДЦХ снятие напряжения с контактного рельса. После снятия напряжения установить ПЗ
6. Курбелем выкрутить оттормаживающий винт стояночного тормоза, соблюдая требования ОТ
7. Потребовать от пассажиров, чтобы они отошли от раздвижных дверей и предупредить о возможном самопроизвольном их открытии (при небольшой загрузке вагонов перевести пассажиров в исправный вагон)
8. Снять ПЗ и затребовать подачу напряжения
9. Затребовать у ДЦХ включения автоблокировки и следовать до ближайшей станции, где высадить пассажиров из поезда и следовать в депо или до станции с путевым развитием
10. Давление в НМ поезда поддерживать с помощью тумблера ВМК.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.3.2.2._',90,'Э2Е21Т, гл. 2, табл., п. 7.3.2.2','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Обнаружена утечка воздуха до крана ЗР','утв. 30.12.2021',126,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:127','Обнаружена утечка воздуха до крана ЗР головного или хвостового вагона','81-717.5М/714.5М','**Признак:** Обнаружена утечка воздуха до крана ЗР головного или хвостового вагона

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ → Обнаружена неисправность воздухопровода НМ вагона

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.3, п. 7.3.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Вызвать вспомогательный поезд со стороны неисправного вагона
2. Действовать аналогично п.7.3.2.2. Следовать с вспомогательным поездом
3. Давление воздуха в НМ поддерживать с помощью тумблера ВМК.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.3.2.3._',90,'Э2Е21Т, гл. 2, табл., п. 7.3.2.3','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Обнаружена утечка воздуха до крана ЗР головного или хвостового вагона','утв. 30.12.2021',127,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:128','Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022','81-717.5М/714.5М','**Признак:** Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Остановить поезд ПСТ, зарядить ТМ
2. В случае, если утечка воздуха прекратилась, падение давления воздуха в ТМ произошло по причине срабатывания срывного клапана автостопного устройства (неисправность клапана, нарушение регулировки скобы клапана автостопа), замкнуть контакты УАВА, доложить ДЦХ и продолжить движение. При обороте состава проверить контакты УАВА в хвостовой кабине.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4._',90,'Э2Е21Т, гл. 2, табл., п. 7.4','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022','утв. 30.12.2021',128,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:129','При зарядке ТМ утечка воздуха продолжается (шум воздуха под кабиной управления)','81-717.5М/714.5М','**Признак:** При зарядке ТМ утечка воздуха продолжается (шум воздуха под кабиной управления)

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перекрыть кран ЭПВ, отключить систему АЛС-АРС
2. Если утечка воздуха прекратилась - включить систему АЛС–АРС, открыть кран ЭПВ и продолжить движение.
3. При неисправности устройств АЛС-АРС, действовать согласно п. 10.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4.1._',90,'Э2Е21Т, гл. 2, табл., п. 7.4.1','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','При зарядке ТМ утечка воздуха продолжается (шум воздуха под кабиной управления)','утв. 30.12.2021',129,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:130','После перекрытия крана ЭПВ утечка воздуха продолжается (шум воздуха под кабиной управления)','81-717.5М/714.5М','**Признак:** После перекрытия крана ЭПВ утечка воздуха продолжается (шум воздуха под кабиной управления)

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Признаки утечки воздуха через клапан автостопного устройства, шум воздуха под кабиной управления, отключение контактов УАВА
2. Отключить УАВА, доложить ДЦХ, следовать в депо со скоростью не более 35км/ч. Высадить пассажиров на ближайшей станции.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4.2._',90,'Э2Е21Т, гл. 2, табл., п. 7.4.2','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','После перекрытия крана ЭПВ утечка воздуха продолжается (шум воздуха под кабиной управления)','утв. 30.12.2021',130,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:131','При зарядке ТМ утечка воздуха продолжается (неисправен воздухопровод ТМ вагона)','81-717.5М/714.5М','**Признак:** При зарядке ТМ утечка воздуха продолжается (неисправен воздухопровод ТМ вагона)

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Затормозить состав ПСТ, закрыть разобщительный кран
2. Включить (затормозить) стояночные тормоза на вагонах в зависимости от профиля пути
3. Открыть разобщительный кран
4. Ручку КрМ поставить в 1-ое положение, МК не выключать. Передвигаясь от кабины управления по вагонам, поочерёдно между вагонами перекрывать попарно концевые краны ТМ (затем вновь открывать)
5. Если после перекрытия концевых кранов ТМ утечка воздуха прекратилась и давление в ТЦ вагона (со стороны кабины управления) снизилось – воздухопровод от КрМ головной кабины управления до места перекрытия концевых кранов исправен; Примечание: в ТЦ останется давление воздуха от ВЗ№1 отАВУ хвостового вагона.
6. Если после перекрытия концевых кранов ТМ утечка воздуха не прекратилась и давление в ТЦ вагона (со стороны кабины управления) не снижается – воздухопровод данного вагона неисправен.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4.3._',90,'Э2Е21Т, гл. 2, табл., п. 7.4.3','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','При зарядке ТМ утечка воздуха продолжается (неисправен воздухопровод ТМ вагона)','утв. 30.12.2021',131,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:132','Самопроизвольное падение давления воздуха в ТМ (торможение п: Неисправный вагон установлен','81-717.5М/714.5М','**Признак:** Неисправный вагон установлен

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть концевые краны ТМ на вагонах, смежных с неисправным (отсечь неисправный вагон)
2. На данном вагоне отключить ВР, установленным порядком. Проконтролировать отпуск тормозов вагона
3. Пройти в хвостовую кабину, закрыть кран ЭПВ, открыть разобщительный кран, ручку КрМ поставить во 2-е положение (возможно в промежуточном вагоне) для отпуска тормозов хвостовой части поезда
4. При неисправности ТМ головного или хвостового вагонов - отключить А-11 на неисправном вагоне
5. Пройти в головную кабину управления, произвести ПСТ, закрыть разобщительный кран. Произвести отпуск стояночных тормозов на составе (начиная с хвостовой части).Доложить ДЦХ о готовности к движению.
6. Пройти в хвостовую кабину, отключить УАВА и А-11
7. Если утечка воздуха прекратилась дать заявку ДЦХ на следование состава в электродепо

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4.4._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.4.4','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Неисправный вагон установлен','утв. 30.12.2021',132,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:133','Самопроизвольное падение давления воздуха в ТМ (торможение п: Неисправенх востовой вагон','81-717.5М/714.5М','**Признак:** Неисправенх востовой вагон

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Продолжить движение со скоростью не более 35км/ч, высадить пассажиров на ближайшей станции.
2. Если утечка не прекратилась, вновь закрыть концевые краны ТМ, отключить ВР на данном вагоне. Проконтролировать отпуск тормозов вагона
3. Пройти в головную кабину управления, произвести ПСТ, закрыть разобщительный кран. Произвести отпуск стояночных тормозов на составе (начиная с хвостовой части). Доложить ДЦХ о готовности к движению.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4.5._',90,'Э2Е21Т, гл. 2, табл., п. 7.4.5','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Неисправенх востовой вагон','утв. 30.12.2021',133,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:134','Неисправен 3-ий вагон 4-х вагонного состава (при следовании по 1-му главному пути)','81-717.5М/714.5М','**Признак:** Неисправен 3-ий вагон 4-х вагонного состава (при следовании по 1-му главному пути)

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. При обороте состава на конечной станции, после смены кабины управления необходимо определить место утечки воздуха из ТМ – неисправна магистраль вагона или соединительные рукава между вторым и третьим вагоном. Для определения места утечки воздуха требуется: затормозить головной вагон (по ходу дальнейшего следования) стояночным тормозом, открыть разобщительный кран и зарядить ТМ. Открыть концевые краны ТМ между первым и вторым вагоном по ходу дальнейшего следования
2. При отсутствии утечки воздуха из ТМ вспомогательный поезд не потребуется (наличие 50% тормозов, при управлении из головного вагона).
3. При наличии утечки воздуха из ТМ, перекрыть концевые краны ТМ между первым и вторым вагоном. Затребовать вспомогательный поезд с головы состава для перегонки состава в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.4.6._',90,'Э2Е21Т, гл. 2, табл., п. 7.4.6','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Неисправен 3-ий вагон 4-х вагонного состава (при следовании по 1-му главному пути)','утв. 30.12.2021',134,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:135','Порядок следования состава при неисправности в поезде (составе) ТМ или ВР','81-717.5М/714.5М','**Признак:** Порядок следования состава при неисправности в поезде (составе) ТМ или ВР

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. При наличии в поезде не менее половины действующих пневматических тормозов, при управлении всеми действующими тормозами из головной кабины, затребовать у ДЦХ включения автоблокировки и следовать со скоростью не более 35 км/ч, под контролем УКОС (при неисправности УКОС – 20 км/ч)
2. На ближайшей станции высадить пассажиров, следовать в депо или ближайшуюстанцию с путевым развитием
3. При наличии в поезде менее половины действующих тормозов или невозможности управления тормозами из головной кабины, вызвать вспомогательный поезд со стороны головной части неисправного поезда.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.5._',90,'Э2Е21Т, гл. 2, табл., п. 7.5','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Порядок следования состава при неисправности в поезде (составе) ТМ или ВР','утв. 30.12.2021',135,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:136','Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и…','81-717.5М/714.5М','**Признак:** Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ(разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в вагонах; ─ Сигнализация лампой ЭКК

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Затребовать у ДЦХ два вспомогательных поезда с обеих сторон, первый – со стороны неправильного направления (с головы поезда)
2. Затребовать выезд бригады ПВС
3. Затормозить стояночными тормозами головную часть
4. поезда и сделать объявление пассажирам о задержке движения по техническим причинам
5. Перекрыть краны НМ и ТМ на расцепленных вагонах
6. Затормозить стояночными тормозами хвостовую часть поезда и сделать объявление пассажирам о задержке движения по техническим причинам
7. Осмотреть место разрыва поезда
8. После осмотра немедленно доложить ДЦХ о состоянии автосцепок и электрического оборудования, согласовать порядок дальнейшего следования.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.6._',90,'Э2Е21Т, гл. 2, табл., п. 7.6','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ(разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в вагонах; ─ Сигнализация лампой ЭКК','утв. 30.12.2021',136,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:137','Произошёл саморасцеп или разрыв частей замка автосцепки (препятствий для дальнейшего движения нет)','81-717.5М/714.5М','**Признак:** Произошёл саморасцеп или разрыв частей замка автосцепки (препятствий для дальнейшего движения нет)

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ(разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в вагонах; ─ Сигнализация лампой ЭКК

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ об отмене вызова бригады ПВС
2. Встретить вспомогательный поезд со стороны неправильного направления, произвести с ним сцепление головной части, соединить ТМ и НМ
3. Объявить пассажирам головной части поезда о порядке дальнейшего следования, отключить АкБ. Доложить машинисту вспомогательного поезда о готовности к отправлению и выйти в тоннель
4. Встретить вспомогательный поезд со стороны правильного направления, произвести с ним сцепление хвостовой части
5. После сцепления, следовать со скоростью не более 20км/ч на ближайшую станцию, где высадить пассажиров и отключить АкБ на вагонах неисправной части. Далее, по указанию ДЦХ следовать на ближайшую станцию с путевым развитием, на которой возможно размещение соединённого поезда, или в депо
6. При следовании, машинист неисправного поезда обязан находиться в головном вагоне соединённого поезда и в случае необходимости принять меры к остановке поезда стоп-краном.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.6.1._',90,'Э2Е21Т, гл. 2, табл., п. 7.6.1','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Произошёл саморасцеп или разрыв частей замка автосцепки (препятствий для дальнейшего движения нет)','утв. 30.12.2021',137,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:138','Произошел разрыв автосцепки (имеется препятствие для дальнейшего движения)','81-717.5М/714.5М','**Признак:** Произошел разрыв автосцепки (имеется препятствие для дальнейшего движения)

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ(разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в вагонах; ─ Сигнализация лампой ЭКК

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Если машинист не может закрепить детали автосцепки от падения на путь или произошло падение на путь частей автосцепки и не возможно их удаление (в вагон или за габарит подвижного состава), машинист немедленно докладывает ДЦХ о необходимости работы бригады ПВС. Согласовывает с ДЦХ дальнейшие действия и, при необходимости, производит вывод пассажиров из вагонов и тоннеля, отключает АкБ на вагонах неисправного состава
2. Если нет препятствия для движения головной части поезда, машинист производит сцепление этой части со вспомогательным поездом (со стороны неправильного направления) для вывода на станцию до прибытия бригады ПВС
3. После прибытия бригады ПВС и устранения препятствия для дальнейшего движения, действовать согласно п.7.6.1.
4. Движение соединённого поезда запрещается до

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.6.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.6.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Произошел разрыв автосцепки (имеется препятствие для дальнейшего движения)','утв. 30.12.2021',138,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:139','Произошло самопроизвольное экстренное торможение поезда с од: Повреждён концевой кран НМ','81-717.5М/714.5М','**Признак:** Повреждён концевой кран НМ

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ(разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в вагонах; ─ Сигнализация лампой ЭКК

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. устранения неисправности бригадой ПВС
2. Отключение (выкручивание) стояночного тормоза запрещается
3. Во всех случаях сцепления вспомогательного поезда с неисправным, электроконтактные коробки не включаются.
4. На станции произвести разрядку ТМ экстренным темпом, зарядить ТМ 2-м положение крана машиниста
5. Если неисправность не устранилась, затребовать у ДЦХ снятие состава с линии.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.6.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.6.3','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Повреждён концевой кран НМ','утв. 30.12.2021',139,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:140','Завышение или занижение давления в ТМ от крана машиниста','81-717.5М/714.5М','**Признак:** Завышение или занижение давления в ТМ от крана машиниста

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Действовать по п.7.9.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.7._',90,'Э2Е21Т, гл. 2, табл., п. 7.7','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Завышение или занижение давления в ТМ от крана машиниста','утв. 30.12.2021',140,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:141','В ТЦ одного вагона давление воздуха от вентиля замещения ВЗ №1 (0.9-1.9атм)','81-717.5М/714.5М','**Признак:** В ТЦ одного вагона давление воздуха от вентиля замещения ВЗ №1 (0.9-1.9атм)

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Определить неисправный вагон по бортовым лампам пневмотормоза. Путем перевода ручки КрМ в 1-е положение произвести отпуск тормоза.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.8._',90,'Э2Е21Т, гл. 2, табл., п. 7.8','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','В ТЦ одного вагона давление воздуха от вентиля замещения ВЗ №1 (0.9-1.9атм)','утв. 30.12.2021',141,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:142','Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне','81-717.5М/714.5М','**Признак:** Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.9._',90,'Э2Е21Т, гл. 2, табл., п. 7.9','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне','утв. 30.12.2021',142,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:143','Произошло самопроизвольное торможение (не отпуск тормоза) на: Тормоз отпустил','81-717.5М/714.5М','**Признак:** Тормоз отпустил

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.9 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После остановки на станции произвести ПСТ с выдержкой времени с последующим отпуском 2-м положением ручки КрМ. При отправлении со станции убедиться в отпуске тормозов. Если неисправность не устранилась – на пути оборота выпустить воздух из рабочей камеры ВР на неисправном вагоне, потянув за тросик выпускного клапана ВР, и убедиться в отсутствии давления воздуха в ТЦ по манометру, продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.9.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.9.1','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Тормоз отпустил','утв. 30.12.2021',143,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:144','Тормоз не отпустил, имеется сопротивление движению поезда','81-717.5М/714.5М','**Признак:** Тормоз не отпустил, имеется сопротивление движению поезда

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.9 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Остановить поезд, доложить ДЦХ, выполнить 1-2 торможения экстренным темпом с выдержкой ручки КрМ в 5 положении 2-3 секунды с последующим отпуском 1 положением, проверить накат.
2. Продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.9.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.9.3','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Тормоз не отпустил, имеется сопротивление движению поезда','утв. 30.12.2021',144,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:145','Тормоз не отпустил, имеется сопротивление движению поезда: Накат есть, тормоз отпусти','81-717.5М/714.5М','**Признак:** Накат есть, тормоз отпусти

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне → Тормоз не отпустил, имеется сопротивление движению поезда

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.9, п. 7.9.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Сообщить ДЦХ о неисправности вагона, затормозить л состав. Включить стояночный тормоз (в соответствии с профилем пути). На неисправном вагоне выпустить воздух из рабочей камеры ВР, потянув за тросик выпускного клапана и убедиться в отсутствии давления воздуха в ТЦ по манометру или тормозным колодкам (при ПСТ включен ВЗ-1 от АКБ, при необходимости отключить А-72 на данном вагоне). После устранения неисправности, продолжить работу. Перед отправлением поезда проверить накат
2. При невозможности устранения неисправности

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.9.3.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.9.3.1','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Накат есть, тормоз отпусти','утв. 30.12.2021',145,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:146','Тормоз не отпустил, имеется сопротивление движению поезда: Наката нет, тормоз не отпустил','81-717.5М/714.5М','**Признак:** Наката нет, тормоз не отпустил

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне → Тормоз не отпустил, имеется сопротивление движению поезда

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.9, п. 7.9.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. (давление воздуха в ТЦ) или повторном возникновении неисправности, отключить ВР на неисправном вагоне и убедиться в отсутствии давления воздуха в ТЦ. Затребовать включение сигналов автоблокировки (ЭПВ не включится). На ближайшей станции высадить пассажиров из поезда и дать заявку ДЦХ на снятие состава с линии. Перед отправлением поезда проверить накат.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.9.3.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 7.9.3.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','Наката нет, тормоз не отпустил','утв. 30.12.2021',146,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:147','После отключения ВР, в давление воздуха НМ (неисправность уплотнителей стояночного тормоза)','81-717.5М/714.5М','**Признак:** После отключения ВР, в давление воздуха НМ (неисправность уплотнителей стояночного тормоза)

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне → Тормоз не отпустил, имеется сопротивление движению поезда

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 7, п. 7.9, п. 7.9.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перекрыть кран стояночного тормоза. Включить ВР. Затребовать у ДЦХ снятия напряжения с контактного рельса. Выкрутить оттормаживающий винт стояночного ТЦ тормоза. Следовать в депо (допускается с пассажирами).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 7.9.3.3._',90,'Э2Е21Т, гл. 2, табл., п. 7.9.3.3','published','Глава 2. Вагоны 81-717.5М','Неисправности пневматического оборудования','После отключения ВР, в давление воздуха НМ (неисправность уплотнителей стояночного тормоза)','утв. 30.12.2021',147,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:148','Неисправности механического оборудования','81-717.5М/714.5М','**Признак:** Неисправности механического оборудования

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. Обратить внимание на показание сигнальных ламп пневмотормоза в кабине управления и на бортах вагонов
2. Наблюдать вдоль поезда за возможным искрением из- под колёсных пар.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 8','draft','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','Неисправности механического оборудования','утв. 30.12.2021',148,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:149','На выбеге заметно снижается скорость движения','81-717.5М/714.5М','**Признак:** На выбеге заметно снижается скорость движения

**Ситуация:** Неисправности механического оборудования

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 8 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По бортовым лампам пневмотормоза определить неисправный вагон
2. Действовать согласно п. 7.9.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 8.1','draft','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','На выбеге заметно снижается скорость движения','утв. 30.12.2021',149,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:150','На выбеге заметно снижается скорость движения: Горят сигнальные лампы пневмотормоза','81-717.5М/714.5М','**Признак:** Горят сигнальные лампы пневмотормоза

**Ситуация:** Неисправности механического оборудования → На выбеге заметно снижается скорость движения

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 8, п. 8.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Остановить состав, проверить скатывание
2. При отсутствии скатывания, затормозить состав стояночным тормозом в зависимости от уклона
3. Затребовать у ДЦХ снятие высокого напряжения, включение освещения в тоннеле
4. Осмотреть состав, обращая внимание на возможное повреждение механического оборудования, повышенный нагрев колёсных пар, подшипников, тягового двигателя.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8.1.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 8.1.1','draft','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','Горят сигнальные лампы пневмотормоза','утв. 30.12.2021',150,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:151','Сигнальные лампы пневмотормоза не горят: Неисправный вагон не определён','81-717.5М/714.5М','**Признак:** Неисправный вагон не определён

**Ситуация:** Неисправности механического оборудования → На выбеге заметно снижается скорость движения → Сигнальные лампы пневмотормоза не горят

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 8, п. 8.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Если неисправный вагон определить не удаётся – следовать далее с пониженной скоростью (скорость определяет машинист) и наблюдать за составом. При наличии искрения из-под колёсных пар действовать согласно п. 8.1.3.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8.1.2.1._',90,'Э2Е21Т, гл. 2, табл., п. 8.1.2.1','published','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','Неисправный вагон не определён','утв. 30.12.2021',151,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:152','При осмотре обнаружена неисправность ТРП, механического оборудования','81-717.5М/714.5М','**Признак:** При осмотре обнаружена неисправность ТРП, механического оборудования

**Ситуация:** Неисправности механического оборудования → На выбеге заметно снижается скорость движения → Сигнальные лампы пневмотормоза не горят

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 8, п. 8.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. При неисправности ТРП отключить ВР и проверить зазор между колодками и колесом
2. Следовать со скоростью, обеспечивающей безопасность движения. На ближайшей станции высадить пассажиров и следовать в депо (до ближайшей станции с путевым развитием). При появлении искрения под колёсными парами, снизить скорость до10км/ч, по стрелкам – до 5 км/ч (отключить тумблер «АЛС»)
3. Вызвать ТМИ для прослушивания и осмотра состава
4. В случае, если дальнейшее следование невозможно из-
5. за поломки механического оборудования, схода ПС, вызвать бригаду ПВС
6. По указанию ДЦХ организовать вывод пассажиров на станцию.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8.1.2.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 8.1.2.2','draft','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','При осмотре обнаружена неисправность ТРП, механического оборудования','утв. 30.12.2021',152,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:153','Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)','81-717.5М/714.5М','**Признак:** Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)

**Ситуация:** Неисправности механического оборудования → На выбеге заметно снижается скорость движения

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 8, п. 8.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По искрению определить неисправный вагон
2. Остановить состав, затормозить состав стояночным тормозом в зависимости от уклона, затребовать у ДЦХ снятие высокого напряжения,включения освещения в тоннеле. Осмотреть вагон, обращая внимание на нагрев колёсных пар, тягового двигателя, на следы трения на рельсах.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8.1.3._',90,'Э2Е21Т, гл. 2, табл., п. 8.1.3','published','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)','утв. 30.12.2021',153,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:154','Наблюдается искрение из-под колёсных пар (на выбеге снижаетс: Произошло заклинивание колёсной пары','81-717.5М/714.5М','**Признак:** Произошло заклинивание колёсной пары

**Ситуация:** Неисправности механического оборудования → На выбеге заметно снижается скорость движения → Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)

**Вагоны:** 81-717.5М/714.5М

**Сначала:** выполните действия п. 8, п. 8.1, п. 8.1.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По возможности, установить причину заклинивания колесной пары
2. На неисправном вагоне отключить автоматические выключатели А1, А6, А20, А30, А18
3. Отключить устройства АЛС-АРС
4. Следовать с заклиненной колёсной парой до ближайшей станции с путевым развитием со скоростью не более 10 км/ч
5. При расклинивании колесной пары и появлении чрезмерных ударов, снизить скорость до 5 км/ч
6. На ближайшей станции высадить пассажиров из поезда, вызвать на состав ТМИ
7. На станции с путевым развитием следовать по стрелочным переводам с особой бдительностью со скоростью не более 5 км/ч
8. При возникновении угрозы схода подвижного состава движение запрещается, требуется вызов бригады ПВС. Транспортировка данного вагона в депо производится на вспомогательной тележке со скоростью не более 10км/ч.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 8.1.3.1._',90,'Э2Е21Т, гл. 2, табл., п. 8.1.3.1','published','Глава 2. Вагоны 81-717.5М','Неисправности механического оборудования','Произошло заклинивание колёсной пары','утв. 30.12.2021',154,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:155','При включении тумблера АРС не горит указатель АЛС, не звенит звонок, невозможно запитать ЭПВ','81-717.5М/714.5М','**Признак:** При включении тумблера АРС не горит указатель АЛС, не звенит звонок, невозможно запитать ЭПВ

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. проверить положение А-56, А-42, А-48. При необходимости, восстановить. При повторном срабатывании применить РУ под контролем АРС.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 10.3 (АЛС-АРС)._',90,'Э2Е21Т, гл. 2, табл., п. 10.3 (АЛС-АРС)','published','Глава 2. Вагоны 81-717.5М','Неисправности в цепях АЛС-АРС','При включении тумблера АРС не горит указатель АЛС, не звенит звонок, невозможно запитать ЭПВ','утв. 30.12.2021',155,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:156','При стоянке на станции и переводе ГРКВ в положение «0», гаснет ЛКТ, срабатывает ЭПВ','81-717.5М/714.5М','**Признак:** При стоянке на станции и переводе ГРКВ в положение «0», гаснет ЛКТ, срабатывает ЭПВ

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. проверить положение ГРКВ.
2. отключить систему АЛС-АРС.
3. установить ГРКВ в положение «Тормоз–2», либо затормозить состав пневмотормозом.
4. включить систему АЛС-АРС, открыть кран ЭПВ.
5. после закрытия дверей перевести главную рукоятку в положение «Ход–2», кран машиниста в II положение.
6. на следующих станциях ГРКВ оставлять в положении «Тормоз–2». После закрытия дверей ГРКВ переводить из положения «Тормоз–2» в «Ход–2».
7. при обороте состава проверить А-72 на всех
8. вагонах.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 10.4 (АЛС-АРС)._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 2, табл., п. 10.4 (АЛС-АРС)','draft','Глава 2. Вагоны 81-717.5М','Неисправности в цепях АЛС-АРС','При стоянке на станции и переводе ГРКВ в положение «0», гаснет ЛКТ, срабатывает ЭПВ','утв. 30.12.2021',156,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:157','После перезагрузки системы поездных устройств АЛС-АРС, согласно п.10.2. (сбой в работе системы АЛС-АРС),…','81-717.5М/714.5М','**Признак:** После перезагрузки системы поездных устройств АЛС-АРС, согласно п.10.2. (сбой в работе системы АЛС-АРС), не удаётся запитать ЭПВ

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. перекрыть кран ЭПВ, отключить тумблер «АРС»
2. перевести ГРКВ в положение «Тормоз-2»
3. включить тумблер «АРС», кратковременным нажатием на кнопки бдительности, подтвердить бдительность. Обратить внимание на лампы ЛКТ, ЛСТ, ЛКВД
4. зарядить ТМ до зарядного давления
5. открыть кран к ЭПВ. При не запитывании ЭПВ – отключить систему АЛС- АРС, затребовать у ДЦХ включение сигнальных огней светофоров автоблокировки и снятие состава с линии, высадить пассажиров на ближайшей станции.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 10.5 (АЛС-АРС)._',90,'Э2Е21Т, гл. 2, табл., п. 10.5 (АЛС-АРС)','published','Глава 2. Вагоны 81-717.5М','Неисправности в цепях АЛС-АРС','После перезагрузки системы поездных устройств АЛС-АРС, согласно п.10.2. (сбой в работе системы АЛС-АРС), не удаётся запитать ЭПВ','утв. 30.12.2021',157,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:158','При включении устройств АЛС-АРС и подтверждении бдительности, после перезагрузки поездных устройств…','81-717.5М/714.5М','**Признак:** При включении устройств АЛС-АРС и подтверждении бдительности, после перезагрузки поездных устройств АЛС-АРС согласно п.10.2, лампа «ЛКВД» продолжает сигнализировать

**Вагоны:** 81-717.5М/714.5М

**Действия машиниста:**

1. - произвести повторную перезагрузку устройств АЛС- АРС с выдержкой времени в отключенном состоянии не менее 10 секунд; - если лампа «ЛКВД» продолжает сигнализировать, затребовать у ДЦХ включение сигнальных огней светофоров автоблокировки и снятия состава с линии. Отключить устройства АЛС-АРС, высадить пассажиров на ближайшей станции. ».

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 2, табл., п. 10.6 (АЛС-АРС)._',90,'Э2Е21Т, гл. 2, табл., п. 10.6 (АЛС-АРС)','published','Глава 2. Вагоны 81-717.5М','Неисправности в цепях АЛС-АРС','При включении устройств АЛС-АРС и подтверждении бдительности, после перезагрузки поездных устройств АЛС-АРС согласно п.10.2, лампа «ЛКВД» продолжает сигнализировать','утв. 30.12.2021',158,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:159','При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении)','81-717.6/714.6','**Признак:** При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении)

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Наблюдать вдоль поезда за возможным появлением вспышки или дыма при повторной подаче напряжения (через 5-7 сек.)
2. Доложить ДЦХ об отсутствии напряжения
3. По возможности, определить неисправный вагон
4. По возможности, на выбеге проследовать на станцию
5. Остановку поезда на станции производить пневматическим тормозом. На станции открыть двери для высадки пассажиров.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.1._',90,'Э2Е21Т, гл. 3, табл., п. 1.1','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении)','утв. 30.12.2021',159,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:160','Напряжение на контактный рельс не подается','81-717.6/714.6','**Признак:** Напряжение на контактный рельс не подается

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Остановить поезд на благоприятном профиле пути (если нет возможности проследовать на станцию)
2. Отключить тумблер «Освещение салона», ИП и МК
3. При отсутствии напряжения на контактном рельсе, переключить ВТР в положение 1
4. Доложить ДЦХ об отжатии башмаков токоприемников поезда.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.1.1._',90,'Э2Е21Т, гл. 3, табл., п. 1.1.1','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Напряжение на контактный рельс не подается','утв. 30.12.2021',160,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:161','При 1 положении ВТР напряжение не снимается (отжаты все токоприемники состава)','81-717.6/714.6','**Признак:** При 1 положении ВТР напряжение не снимается (отжаты все токоприемники состава)

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Переключить ВТР в положение 2
2. В случае, если при 2 положении ВТР напряжение не снимается, включить ИП, МК и тумблер «Освещение

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.1.2._',90,'Э2Е21Т, гл. 3, табл., п. 1.1.2','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','При 1 положении ВТР напряжение не снимается (отжаты все токоприемники состава)','утв. 30.12.2021',161,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:162','При 2 положении ВТР происходит снятие напряжения (отжаты токоприемники вагонов следующих управлением вперед)','81-717.6/714.6','**Признак:** При 2 положении ВТР происходит снятие напряжения (отжаты токоприемники вагонов следующих управлением вперед)

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении) → При 1 положении ВТР напряжение не снимается (отжаты все токоприемники состава)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.1, п. 1.1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. салона»
2. Доложить ДЦХ, следовать на станционный путь ближайшей станции с путевым развитием со скоростью не более 35км/ч, на ближайшей станции высадить пассажиров.
3. При отсутствии напряжения на контактном рельсе переключить ВТР в положение 3 (отжимаются токоприемники вагонов следующих управлением назад)
4. В случае, если при 3 положении ВТР напряжение не снимается, включить ИП, МК и тумблер «Освещение салона»
5. Доложить ДЦХ, следовать на станционный путь ближайшей станции с путевым развитием со скоростью не более 35км/ч, на ближайшей станции высадить пассажиров.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.1.2.1._',90,'Э2Е21Т, гл. 3, табл., п. 1.1.2.1','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','При 2 положении ВТР происходит снятие напряжения (отжаты токоприемники вагонов следующих управлением вперед)','утв. 30.12.2021',162,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:163','При 1 положении ВТР происходит снятие напряжения (место неисправности не определено, либо не исправен ВТР)','81-717.6/714.6','**Признак:** При 1 положении ВТР происходит снятие напряжения (место неисправности не определено, либо не исправен ВТР)

**Ситуация:** Снимается напряжение с контактного рельса → При следовании поезда на выбеге или стоянке (ГРКМ в «0» положении)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Затребовать у ДЦХ снятие напряжение с контактного рельса, установленным порядком установить ПЗ
2. Установить ВТР в положение 1. Произвести осмотр состава и отжатие не отжатых токоприемников вручную. Зафиксировать токоприемники с помощью фиксаторов
3. Доложить ДЦХ о готовности к подаче напряжения
4. При успешной подаче напряжения, затребовать вспомогательный поезд
5. В случае, если происходит снятие напряжения при отжатых токоприемниках, затребовать снятие напряжения, установленным порядком установить ПЗ и организовать вывод пассажиров на станцию
6. Доложить ДЦХ о полном выводе пассажиров. Далее действовать по указаниям ДЦХ (ожидать ремонтную бригаду).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.1.4._',90,'Э2Е21Т, гл. 3, табл., п. 1.1.4','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','При 1 положении ВТР происходит снятие напряжения (место неисправности не определено, либо не исправен ВТР)','утв. 30.12.2021',163,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:164','Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на…','81-717.6/714.6','**Признак:** Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Немедленно перевести ГРКМ в нулевое положение и наблюдать за возможным появлением вспышки или дыма при подаче напряжения
2. В случае снятия напряжение при нулевом положении ГРКМ – действовать согласно п.1.1
3. Если напряжение не снимается при нулевом положении ГРКМ – перевести ГРКМ в положение «Ход-1»
4. Если напряжение не снимается продолжить работу. Обратить внимание на зеленые бортовые лампы
5. Доложить ДЦХ.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.2._',90,'Э2Е21Т, гл. 3, табл., п. 1.2','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике','утв. 30.12.2021',164,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:165','Снялось напряжение с контактного рельса в момент включения т: Сработала защита на вагоне (РП, БВ)','81-717.6/714.6','**Признак:** Сработала защита на вагоне (РП, БВ)

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ, защиту на неисправном вагоне не восстанавливать.
2. При обороте состава отключить на неисправном вагоне SF-14, SF-30, SF-17, SF-81 иSF-18.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.2.1._',90,'Э2Е21Т, гл. 3, табл., п. 1.2.1','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Сработала защита на вагоне (РП, БВ)','утв. 30.12.2021',165,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:166','Защита на вагоне не сработала (поезд движется)','81-717.6/714.6','**Признак:** Защита на вагоне не сработала (поезд движется)

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Для определения неисправного вагона собрать схему на «Тормоз-1» и если потребуется на «Тормоз-3» для создания достаточного тормозного тока до срабатывания
2. РП (собирать схему на «Тормоз» следует при въезде на станцию или следования на спуск)
3. Далее действовать согласно п.1.2.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.2.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 1.2.2','draft','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Защита на вагоне не сработала (поезд движется)','утв. 30.12.2021',166,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:167','Снимается напряжение, вагон не определён, защита на вагоне не на сработала','81-717.6/714.6','**Признак:** Снимается напряжение, вагон не определён, защита на вагоне не на сработала

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение с контактного рельса в момент включения тяговых двигателей или при движении на автоматической характеристике

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После повторной подачи напряжения перевести ГРКМ «Ход-1»
2. Если напряжение снимается – отключить цепи управления на первых двух вагонах: SF-14, SF-17 и SF-30
3. Если напряжение снимается вновь, отключить на 3 и 4 вагонах - SF-14, SF-17 и SF-30; - следовать в ближайший тупик. Высадить пассажиров из поезда на ближайшей станции. Для остановки состава пользоваться пневмотормозом.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.2.3._',90,'Э2Е21Т, гл. 3, табл., п. 1.2.3','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Снимается напряжение, вагон не определён, защита на вагоне не на сработала','утв. 30.12.2021',167,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:168','Снимается напряжение с контактного рельса: Снялось напряжение в момент разгона','81-717.6/714.6','**Признак:** Снялось напряжение в момент разгона

**Ситуация:** Снимается напряжение с контактного рельса

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Немедленно перевести ГРКМ в нулевое положение и наблюдать за возможным появлением вспышки или дыма при подаче напряжения
2. Если снимается напряжение при нулевом положении ГРКВ – действовать согласно п.1.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.3._',90,'Э2Е21Т, гл. 3, табл., п. 1.3','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Снялось напряжение в момент разгона','утв. 30.12.2021',168,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:169','Снялось напряжение в момент разгона: Сработала защита на вагоне','81-717.6/714.6','**Признак:** Сработала защита на вагоне

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение в момент разгона

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Действовать согласно п.1.2.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.3.1._',90,'Э2Е21Т, гл. 3, табл., п. 1.3.1','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Сработала защита на вагоне','утв. 30.12.2021',169,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:170','Снялось напряжение в момент разгона: Защита на вагоне не сработала','81-717.6/714.6','**Признак:** Защита на вагоне не сработала

**Ситуация:** Снимается напряжение с контактного рельса → Снялось напряжение в момент разгона

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 1.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После повторной подачи напряжения поставить ГРКМ в «Ход-1» и далее (если напряжение не снялось) с выдержкой по позициям. По возможности следовать на станцию. Наблюдать за составом
2. Если вновь снимается напряжение, на ближайшей станции высадить пассажиров из поезда и следовать в депо
3. Если напряжение не снимается – продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 1.3.2._',90,'Э2Е21Т, гл. 3, табл., п. 1.3.2','published','Глава 3. Вагоны 81-717.6','Снимается напряжение с контактного рельса','Защита на вагоне не сработала','утв. 30.12.2021',170,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:171','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин','81-717.6/714.6','**Признак:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. При потере управления составом и отсутствии ых признаков неисправности, необходимо: мозить состав ПСТ, перекрыть кран ЭПВ, чить тумблер «АРС», перевести реверсивный вал положение «0». Проверить включение АВ в е управления. Вновь включить управление.
2. Проверить напряжение на 10 проводе по вольтметру
3. Проверить контроль дверей по лампам «ЛСД».

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2._',90,'Э2Е21Т, гл. 3, табл., п. 2','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин','утв. 30.12.2021',171,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:172','Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят: Нет напряжения на 10 проводе','81-717.6/714.6','**Признак:** Нет напряжения на 10 проводе

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Проверить и переключить SF-56, SF-5, SF-6
2. Перейти на РУ (проверить SF-9 в кабине управления
3. Следовать в депо или ближайший тупик.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.1.1._',90,'Э2Е21Т, гл. 3, табл., п. 2.1.1','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Нет напряжения на 10 проводе','утв. 30.12.2021',172,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:173','Низкое напряжение на 10 проводе, зеленая лампа ИП не горит','81-717.6/714.6','**Признак:** Низкое напряжение на 10 проводе, зеленая лампа ИП не горит

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Проверить включение тумблера ИП, ВБ, SF-7 (в кабине)
2. Проверить включение тумблера ИП, ВБ, SF-7 в хвостовой кабине
3. Отключить систему БАРС (при необходимости), перейти на управление от КАХ при КРО или КРР (заказать автоблокировку)
4. Следовать в ближайший тупик.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.1.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 2.1.2','draft','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Низкое напряжение на 10 проводе, зеленая лампа ИП не горит','утв. 30.12.2021',173,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:174','Срабатывает SF-6 при постановке КМ в Ход-1','81-717.6/714.6','**Признак:** Срабатывает SF-6 при постановке КМ в Ход-1

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перейти на управление от КРР (проверить SF-9 в кабине управления).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.1.3._',90,'Э2Е21Т, гл. 3, табл., п. 2.1.3','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Срабатывает SF-6 при постановке КМ в Ход-1','утв. 30.12.2021',174,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:175','СрабатываетSF-6 при постановке реверсивной рукоятки в положение «Вперед»','81-717.6/714.6','**Признак:** СрабатываетSF-6 при постановке реверсивной рукоятки в положение «Вперед»

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. В хвостовой кабине проконтролировать КРО в положении «0» (контроль по лампе «0-КР»)
2. Включить SF-6 в головной кабине.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.1.4._',90,'Э2Е21Т, гл. 3, табл., п. 2.1.4','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','СрабатываетSF-6 при постановке реверсивной рукоятки в положение «Вперед»','утв. 30.12.2021',175,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:176','При постановке реверсивной рукоятки в положение «Вперед» вновь срабатывает SF-6','81-717.6/714.6','**Признак:** При постановке реверсивной рукоятки в положение «Вперед» вновь срабатывает SF-6

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят → СрабатываетSF-6 при постановке реверсивной рукоятки в положение «Вперед»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.1.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перейти на управление от КРР (проверить SF-9 в кабине).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.1.4.1._',90,'Э2Е21Т, гл. 3, табл., п. 2.1.4.1','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','При постановке реверсивной рукоятки в положение «Вперед» вновь срабатывает SF-6','утв. 30.12.2021',176,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:177','В хвостовой кабине вал КРО не устанавливается в положение В «0», «0 - КР» не горит','81-717.6/714.6','**Признак:** В хвостовой кабине вал КРО не устанавливается в положение В «0», «0 - КР» не горит

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, лампы «ЛСН» и «Откл. БВ» не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. В хвостовой кабине отключить SF-6 и SF-9. случае, если устройства БАРС головной кабины не включаются -в хвостовой кабине отключить SF-86, SF-87, SF-43, SF-44, SF-45, SF-60 и SF-61.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.1.5._',90,'Э2Е21Т, гл. 3, табл., п. 2.1.5','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','В хвостовой кабине вал КРО не устанавливается в положение В «0», «0 - КР» не горит','утв. 30.12.2021',177,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:178','Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»','81-717.6/714.6','**Признак:** Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перевести ГРКМ в «0» положение. Проверить: показание сигнализации контроля дверей по «ЛСД», сигнальных ламп устройств АРС (показания АЛС, «ЛКВД», «БАРС 1,2», лампы «ЛВД», «ЛСТ» и «АВУ», давление в НМ и ТМ, положение разобщительного крана, отсутствие давления воздуха в ТЦ, убедиться в наличии высокого напряжения, проконтролировать лампу «РОТ1», «УАВА, проверить кран ЭПВ, проконтролировать бортовые зеленые лампы, нажать кн. "Вкл. БВ–Возврат защиты".
2. Произвести перезагрузку цепей управления и устройств АРС с выдержкой времени в отключенном состоянии.
3. В случае, если от основного контроллера машиниста (КРО) управление не возможно, перейти на управление от КРР, проверить SF-9. Проверить наличие контроля дверей по горящим лампам «ЛСД» и «БКЦУр». Доложить ДЦХ, на ближайшей станции произвести высадку пассажиров.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2._',90,'Э2Е21Т, гл. 3, табл., п. 2.2','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»','утв. 30.12.2021',178,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:179','Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»: Отсутствует высокое напряжение','81-717.6/714.6','**Признак:** Отсутствует высокое напряжение

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ, выяснить причину.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.1._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.1','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Отсутствует высокое напряжение','утв. 30.12.2021',179,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:180','Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»: Нет контроля дверей','81-717.6/714.6','**Признак:** Нет контроля дверей

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Убедиться в закрытии дверей поезда
2. Действовать по п.6.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.2._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.2','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Нет контроля дверей','утв. 30.12.2021',180,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:181','В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2','81-717.6/714.6','**Признак:** В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Выполнить 1-2 торможения экстренным темпом
2. Если тормоз не отпустил, произвести перезагрузку цепей управления и АРС.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.3._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.3','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2','утв. 30.12.2021',181,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:182','В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2: После перезагрузки ВЗ№2 не отпускают','81-717.6/714.6','**Признак:** После перезагрузки ВЗ№2 не отпускают

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить SF-40 (в кабине управления)
2. При отпуске тормозов от ВЗ№2 следовать с пассажирами до конечной станции и далее в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.3.1._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.3.1','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','После перезагрузки ВЗ№2 не отпускают','утв. 30.12.2021',182,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:183','После отключения SF-40 ВЗ№2 не отпускают','81-717.6/714.6','**Признак:** После отключения SF-40 ВЗ№2 не отпускают

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить тумблер «ВОВТ»
2. Произошел отпуск тормозов от ВЗ№2 - включить ВАХ. Следовать с пассажирами до конечной станции и далее в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.3.2._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.3.2','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','После отключения SF-40 ВЗ№2 не отпускают','утв. 30.12.2021',183,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:184','После отключения SF-40 и ВОВТ ВЗ№2 не отпускают','81-717.6/714.6','**Признак:** После отключения SF-40 и ВОВТ ВЗ№2 не отпускают

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → В ТЦ давление воздуха ПСТ. На составе не отпускают ВЗ№2

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить одновременно SF-52 и SF-29 на каждом вагоне
2. Следовать с пассажирами до конечной станции и далее в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.3.3._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.3.3','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','После отключения SF-40 и ВОВТ ВЗ№2 не отпускают','утв. 30.12.2021',184,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:185','Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»: Не отпускают ВЗ№1 по всему составу','81-717.6/714.6','**Признак:** Не отпускают ВЗ№1 по всему составу

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Обратить внимание на лампу «АВУ».

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.4._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.4','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Не отпускают ВЗ№1 по всему составу','утв. 30.12.2021',185,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:186','Не отпускают ВЗ№1 по всему составу, схема на «Ход» не собирается. При заряженной ТМ горит лампа «АВУ» (при…','81-717.6/714.6','**Признак:** Не отпускают ВЗ№1 по всему составу, схема на «Ход» не собирается. При заряженной ТМ горит лампа «АВУ» (при постановке ГРКМ в «Ход-1» горят в лампы «ЛСН», «УАВА» и «СОТ1»)

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → Не отпускают ВЗ№1 по всему составу

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Разрядить экстренным темпом и вновь зарядить ТМ.
2. В случае, если лампа «АВУ» не погасла, включить переключатель «АВУ» в головной кабине управления.
3. Следовать с пассажирами до конечной станции и далее депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.4.1._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.4.1','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Не отпускают ВЗ№1 по всему составу, схема на «Ход» не собирается. При заряженной ТМ горит лампа «АВУ» (при постановке ГРКМ в «Ход-1» горят в лампы «ЛСН», «УАВА» и «СОТ1»)','утв. 30.12.2021',186,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:187','Лампа «АВУ» не горит, тормоз от ВЗ №1 не отпустил, схема на «Ход» собирается','81-717.6/714.6','**Признак:** Лампа «АВУ» не горит, тормоз от ВЗ №1 не отпустил, схема на «Ход» собирается

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → Не отпускают ВЗ№1 по всему составу

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Произвести перезагрузку цепей управления и устройств АРС
2. Если неисправность не устранилась, отключить А-72 на всех вагонах.
3. Следовать с пассажирами до конечной станции и далее в депо. Учитывать отсутствие противоскатывания (при остановках ГРКМ установить в «Тормоз-3» или затормозить состав от КрМ).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.4.2._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.4.2','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Лампа «АВУ» не горит, тормоз от ВЗ №1 не отпустил, схема на «Ход» собирается','утв. 30.12.2021',187,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:188','При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»','81-717.6/714.6','**Признак:** При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перевести ГРКМ в «0» положение.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.5._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.5','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»','утв. 30.12.2021',188,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:189','При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и: Лампа «ЛСТ» не погасла','81-717.6/714.6','**Признак:** Лампа «ЛСТ» не погасла

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить SF-6 (в кабине управления)
2. Перейти на управление от КРР (проверить SF-9).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.5.1._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.5.1','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','Лампа «ЛСТ» не погасла','утв. 30.12.2021',189,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:190','После отключения SF-6 в кабине управления, лампа «ЛСТ» не погасла','81-717.6/714.6','**Признак:** После отключения SF-6 в кабине управления, лампа «ЛСТ» не погасла

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить SF-6 в хвостовой кабине, проконтролировать лампу «ЛСТ»
2. Лампа «ЛСТ» погасла – следовать в депо на основном управлении.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.5.2._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.5.2','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','После отключения SF-6 в кабине управления, лампа «ЛСТ» не погасла','утв. 30.12.2021',190,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:191','После отключения SF-6 в обеих кабинах управления, лампа «ЛСТ» не погасла','81-717.6/714.6','**Признак:** После отключения SF-6 в обеих кабинах управления, лампа «ЛСТ» не погасла

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить на всех вагонах SF-14
2. Следовать в депо на РУ.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.5.3._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.5.3','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','После отключения SF-6 в обеих кабинах управления, лампа «ЛСТ» не погасла','утв. 30.12.2021',191,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:192','После отключения SF-14 на всех вагонах, схема от РУ не собирается','81-717.6/714.6','**Признак:** После отключения SF-14 на всех вагонах, схема от РУ не собирается

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ» → При постановке ГРКМ в ходовое положение, горят лампы «ЛВД» и «ЛСТ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2, п. 2.2.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Затребовать у ДЦХ вспомогательный поезд.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.5.4._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.5.4','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','После отключения SF-14 на всех вагонах, схема от РУ не собирается','утв. 30.12.2021',192,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:193','При включенных устройствах АЛС-АРС и включенном ЭПВ, при постановке ГРКМ в «Ход», схема не собирается, при…','81-717.6/714.6','**Признак:** При включенных устройствах АЛС-АРС и включенном ЭПВ, при постановке ГРКМ в «Ход», схема не собирается, при этом сигнализируют лампы«СОТ1» или «РОТ1»

**Ситуация:** Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю КРО в кабин → Поезд не идет, на пульте горят лампы «ЛСН» и «Откл. БВ»

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 2, п. 2.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Произвести перезагрузку устройств АЛС-АРС установленным порядком
2. Если неисправность не устранилась, перейти на управление от КРР (проверить SF-9).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 2.2.6._',90,'Э2Е21Т, гл. 3, табл., п. 2.2.6','published','Глава 3. Вагоны 81-717.6','Потеряно управление поездом из головной кабины(поезд не видим идет) затор отклю ','При включенных устройствах АЛС-АРС и включенном ЭПВ, при постановке ГРКМ в «Ход», схема не собирается, при этом сигнализируют лампы«СОТ1» или «РОТ1»','утв. 30.12.2021',193,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:194','Отключилось БВ (Защита) при автоматическом пуске (разгоне) тяговых двигателей','81-717.6/714.6','**Признак:** Отключилось БВ (Защита) при автоматическом пуске (разгоне) тяговых двигателей

**Ситуация:** Неисправность электрических цепей одного вагона

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Наблюдать вдоль поезда, определить неисправный вагон. При отсутствии признаков, свидетельствующих о снижении безопасности движения, восстановить БВ не ранее чем через 2 минуты (1-2сек.). Для остановки состава применить ручное торможение, имея запас тормозного пути. При отправлении со станции проверить накат, применить ручной пуск.
2. При повторном срабатывании БВ (защиту) не восстанавливать, отключить на вагоне SF-14, SF-17, SF-30, SF-81, SF-18 (при обороте состава).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.1._',90,'Э2Е21Т, гл. 3, табл., п. 3.1','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','Отключилось БВ (Защита) при автоматическом пуске (разгоне) тяговых двигателей','утв. 30.12.2021',194,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:195','Отключилось БВ (Защита) при автоматическом торможении','81-717.6/714.6','**Признак:** Отключилось БВ (Защита) при автоматическом торможении

**Ситуация:** Неисправность электрических цепей одного вагона

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Наблюдать вдоль поезда за возможным появлением искрения, дыма
2. На станции проверить накат
3. Восстановить БВ (защиту) не ранее чем через 2 минуты (1-2сек.)
4. Применить ручноеторможение. При нормальной работе на следующей станции применить автоматическоеторможение
5. При повторном отключении БВ защиту не восстанавливать, отключить на вагоне SF-14, SF-17, SF-30, SF-81, SF-18 (при обороте состава).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.2._',90,'Э2Е21Т, гл. 3, табл., п. 3.2','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','Отключилось БВ (Защита) при автоматическом торможении','утв. 30.12.2021',195,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:196','Отключилось БВ при включении «Ход-1», при работе тяговых двигателей на автоматической характеристике или с…','81-717.6/714.6','**Признак:** Отключилось БВ при включении «Ход-1», при работе тяговых двигателей на автоматической характеристике или с одновременным отключением SF-6

**Ситуация:** Неисправность электрических цепей одного вагона

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Доложить поездному диспетчеру
2. Наблюдать за вагоном на предмет дыма, запаха гари. Защиту не восстанавливать. При обороте отключить на вагоне автоматические выключатели SF-14, SF-17, SF-30, SF-81 и SF-18
3. При отправлении проверить накат.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.3._',90,'Э2Е21Т, гл. 3, табл., п. 3.3','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','Отключилось БВ при включении «Ход-1», при работе тяговых двигателей на автоматической характеристике или с одновременным отключением SF-6','утв. 30.12.2021',196,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:197','Отключилось БВ с одновременным снятием напряжения с контактного рельса','81-717.6/714.6','**Признак:** Отключилось БВ с одновременным снятием напряжения с контактного рельса

**Ситуация:** Неисправность электрических цепей одного вагона

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. БВ не восстанавливать
2. Наблюдать вдоль поезда за отсутствием признаков снижающих безопасность движения (искрение, задымление и т.д.)
3. Доложить ДЦХ об отключении защиты вагона со снятием напряжения с контактного рельса
4. Наблюдать за вагоном на предмет запаха гари, дыма, при обороте отключить на вагоне автоматические выключатели SF-14, SF-17, SF-30, SF-81 и SF-18
5. При отправлении проверить накат.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.4._',90,'Э2Е21Т, гл. 3, табл., п. 3.4','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','Отключилось БВ с одновременным снятием напряжения с контактного рельса','утв. 30.12.2021',197,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:198','После включения тяговых двигателей на «Ход» ЛСН продолжает гореть','81-717.6/714.6','**Признак:** После включения тяговых двигателей на «Ход» ЛСН продолжает гореть

**Ситуация:** Неисправность электрических цепей одного вагона

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. При скорости 10-12 км/ч перевести рукоятку КМ в положение «ВЫБЕГ». Проверить накат и показание лампы пневмотормоза. Перевести главную рукоятку КМ в положение «Тормоз-1». Проверить сигнальное показание ЛСН.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.5._',90,'Э2Е21Т, гл. 3, табл., п. 3.5','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','После включения тяговых двигателей на «Ход» ЛСН продолжает гореть','утв. 30.12.2021',198,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:199','ЛСН продолжает гореть. Накат есть. Лампа пневмотормоза не горит','81-717.6/714.6','**Признак:** ЛСН продолжает гореть. Накат есть. Лампа пневмотормоза не горит

**Ситуация:** Неисправность электрических цепей одного вагона → После включения тяговых двигателей на «Ход» ЛСН продолжает гореть

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 3.5 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Определить неисправный вагон кнопкой «Проверка схемы». В салоне вагона проверить положение автоматов защиты SF-14, SF-30 и SF-81. При включенных положениях автоматов защиты, отключить неисправный вагон отключением SF-14, SF-30 и SF-81.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.5.1._',90,'Э2Е21Т, гл. 3, табл., п. 3.5.1','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','ЛСН продолжает гореть. Накат есть. Лампа пневмотормоза не горит','утв. 30.12.2021',199,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:200','После включения тяговых двигателей на «Тормоз» ЛСН продолжает гореть','81-717.6/714.6','**Признак:** После включения тяговых двигателей на «Тормоз» ЛСН продолжает гореть

**Ситуация:** Неисправность электрических цепей одного вагона

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Определить неисправный вагон кнопкой «Проверка схемы». В салоне вагона проверить положение автоматов защиты SF-14, SF-30 и SF-81. При включенных положениях автоматов защиты отключить неисправный вагон отключением SF-14, SF-30 и SF-81.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 3.6._',90,'Э2Е21Т, гл. 3, табл., п. 3.6','published','Глава 3. Вагоны 81-717.6','Неисправность электрических цепей одного вагона','После включения тяговых двигателей на «Тормоз» ЛСН продолжает гореть','утв. 30.12.2021',200,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:201','При переводе ГРКМ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)','81-717.6/714.6','**Признак:** При переводе ГРКМ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)

**Ситуация:** Самопроизвольное движение поезда (самоход)

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Отключить SF-6. Остановку поезда производить пневматическим тормозом. Если самопроизвольное движение (самоход) не прекратилось, применить ПСТ (АВУ или АВТ разберёт схему)
2. Произвести высадку пассажиров из поезда, следовать в депо. Управлять ТЭД с помощью SF-6 .

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 4.1._',90,'Э2Е21Т, гл. 3, табл., п. 4.1','published','Глава 3. Вагоны 81-717.6','Самопроизвольное движение поезда (самоход)','При переводе ГРКМ в нулевое положение, ТЭД продолжают работать, горит лампа ЛВД (самоход поезда)','утв. 30.12.2021',201,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:202','После перевода ГРКМ в нулевое положение, отключения SF-6 и применения ПСТ, ТЭД продолжают работать -…','81-717.6/714.6','**Признак:** После перевода ГРКМ в нулевое положение, отключения SF-6 и применения ПСТ, ТЭД продолжают работать - самоход одного вагона

**Ситуация:** Самопроизвольное движение поезда (самоход)

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Для остановки поезда применить ПСТ (при необходимости - экстренное торможение)
2. После остановки затормозить состав 7 положением КрМ, включить стояночный тормоз головного вагона, открыть стоп-кран.
3. Затребовать у ДЦХ снятия напряжения с контактного рельса. Доложить о необходимости выхода из кабины управления для определения неисправного вагона. Пройти в неисправный вагон и отключить АкБ для отключения БВ (определить неисправный вагон по гудению ТЭД, дыму, запаху гари). Отключить на вагоне автоматы защиты SF-81 (питание БВ), SF-14, SF-17 и SF-30
4. Высадить пассажиров из поезда и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 4.2._',90,'Э2Е21Т, гл. 3, табл., п. 4.2','published','Глава 3. Вагоны 81-717.6','Самопроизвольное движение поезда (самоход)','После перевода ГРКМ в нулевое положение, отключения SF-6 и применения ПСТ, ТЭД продолжают работать - самоход одного вагона','утв. 30.12.2021',202,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:203','После отключения АкБ на неисправном вагоне, ТЭД не прекратили работу','81-717.6/714.6','**Признак:** После отключения АкБ на неисправном вагоне, ТЭД не прекратили работу

**Ситуация:** Самопроизвольное движение поезда (самоход) → После перевода ГРКМ в нулевое положение, отключения SF-6 и применения ПСТ, ТЭД продолжают работать - самоход одного вагона

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 4.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. После снятия напряжения и установки ПЗ, отключить на неисправном вагоне ГВ
2. Высадить пассажиров из поезда и следовать в депо

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 4.2.1._',90,'Э2Е21Т, гл. 3, табл., п. 4.2.1','published','Глава 3. Вагоны 81-717.6','Самопроизвольное движение поезда (самоход)','После отключения АкБ на неисправном вагоне, ТЭД не прекратили работу','утв. 30.12.2021',203,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:204','При электрическом торможении возникает ходовой режим','81-717.6/714.6','**Признак:** При электрическом торможении возникает ходовой режим

**Ситуация:** Самопроизвольное движение поезда (самоход)

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Перевести ГРКМ в положение «0». Остановку производить пневмотормозом
2. На ближайшей станции высадить пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 4.3._',90,'Э2Е21Т, гл. 3, табл., п. 4.3','published','Глава 3. Вагоны 81-717.6','Самопроизвольное движение поезда (самоход)','При электрическом торможении возникает ходовой режим','утв. 30.12.2021',204,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:205','Неисправности управления раздвижными дверьми: Не открываются двери в поезде','81-717.6/714.6','**Признак:** Не открываются двери в поезде

**Ситуация:** Неисправности управления раздвижными дверьми

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Проверить кнопки выбора дверей - нажать или отжать соответствующую кнопку, проконтролировать подсветку кнопок
2. Проверить напряжение на 10 проводе
3. Отключить кнопку «Закрытие дверей»
4. Проверить SF-8 (в кабине), переключить его
5. Отключить тумблер «Блокировка реле скорости»(на задней стенке кабины)
6. Если двери не открываются, открыть двери от КРР, проверив SF-44 (в кабине)
7. Высадить пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.1._',90,'Э2Е21Т, гл. 3, табл., п. 5.1','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Не открываются двери в поезде','утв. 30.12.2021',205,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:206','Не открываются двери в поезде: Двери от КРР не открылись','81-717.6/714.6','**Признак:** Двери от КРР не открылись

**Ситуация:** Неисправности управления раздвижными дверьми → Не открываются двери в поезде

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 5.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Открыть двери вручную, отключив аварийные выключатели (после высадки пассажиров, аварийные выключатели включить)
2. Высадить пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.1.1._',90,'Э2Е21Т, гл. 3, табл., п. 5.1.1','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Двери от КРР не открылись','утв. 30.12.2021',206,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:207','Неисправности управления раздвижными дверьми: Не открываются двери в одном вагоне','81-717.6/714.6','**Признак:** Не открываются двери в одном вагоне

**Ситуация:** Неисправности управления раздвижными дверьми

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. По не горящей белой бортовой лампе или по БУ ЦИК определить неисправный вагон
2. На неисправном вагоне проверить SF-31, SF-32,SF-1, 2, 3.
3. Открыть вручную двери, отключив аварийные выключатели(после высадки пассажиров, аварийные выключатели включить)
4. Высадить пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.2._',90,'Э2Е21Т, гл. 3, табл., п. 5.2','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Не открываются двери в одном вагоне','утв. 30.12.2021',207,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:208','Неисправности управления раздвижными дверьми: Не закрываются двери в поезде','81-717.6/714.6','**Признак:** Не закрываются двери в поезде

**Ситуация:** Неисправности управления раздвижными дверьми

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Проверить SF-8 (в кабине), проконтролировать подсветку кнопок
2. Закрыть двери от КРР, проверить SF-44 (в кабине)
3. Высадить пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.3._',90,'Э2Е21Т, гл. 3, табл., п. 5.3','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Не закрываются двери в поезде','утв. 30.12.2021',208,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:209','Не закрываются двери в поезде: Двери от КРР не закрылись','81-717.6/714.6','**Признак:** Двери от КРР не закрылись

**Ситуация:** Неисправности управления раздвижными дверьми → Не закрываются двери в поезде

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 5.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Высадить пассажиров из поезда, закрыть дверивручную, отключив аварийные выключатели (после высадки пассажиров, аварийные выключатели включить). Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.3.1._',90,'Э2Е21Т, гл. 3, табл., п. 5.3.1','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Двери от КРР не закрылись','утв. 30.12.2021',209,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:210','Неисправности управления раздвижными дверьми: Не закрываются двери в одном вагоне','81-717.6/714.6','**Признак:** Не закрываются двери в одном вагоне

**Ситуация:** Неисправности управления раздвижными дверьми

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. По белой бортовой лампе или по БУ ЦИК определить неисправный вагон (для перехода в режим «Вагон» на БУ ЦИК, нажать кнопку напротив индикации «ДВ», по дисплею определить неисправную дверь, для выхода на режим «Состав» нажать «*»)
2. На неисправном вагоне проверить SF-16,SF-1, 2, 3 и аварийный выключатель
3. Если SF-16, SF-1, 2, 3 и аварийные выключатели включены -высадить пассажиров из поезда, закрыть двери, отключив аварийные выключатели(после высадки пассажиров, аварийные выключатели включить)
4. Отключить SF-3 (в отсеке ПРС на головном вагоне или под сиденьем на промежуточном вагоне)
5. Отключить SF-31, SF-32
6. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.4._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 5.4','draft','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Не закрываются двери в одном вагоне','утв. 30.12.2021',210,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:211','На вагоне не закрывается или не открывается один проём (механическое заклинивание дверей)','81-717.6/714.6','**Признак:** На вагоне не закрывается или не открывается один проём (механическое заклинивание дверей)

**Ситуация:** Неисправности управления раздвижными дверьми

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Отключить и вновь включить SF-1, 2, 3.
2. Попытаться расклинить раздвижные двери. Если дверь расклинить удалось – доложить ДЦХ, продолжить работу. При повторении случая – доложить ДЦХ, затребовать размен состава и следовать в депо
3. Если дверь расклинить не удалось (дверь в открытом положении) - высадить пассажиров из поезда. Закрыть двери в поезде, включить кнопку «Блокировка контроля дверей». Доложить ДЦХ, затребовать размен состава и следовать в депо
4. Если дверь расклинить не удалось и дверь в закрытом положении (есть контроль дверей) - доложить ДЦХ, затребовать размен состава и следовать в депо с пассажирами до конечной станции.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.5._',90,'Э2Е21Т, гл. 3, табл., п. 5.5','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','На вагоне не закрывается или не открывается один проём (механическое заклинивание дверей)','утв. 30.12.2021',211,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:212','Неисправность кнопок открытия и закрытия дверей: Залипла кнопка открытия дверей','81-717.6/714.6','**Признак:** Залипла кнопка открытия дверей

**Ситуация:** Неисправности управления раздвижными дверьми → Неисправность кнопок открытия и закрытия дверей

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Проверить кнопку открытия дверей, нажать 2-3 раза на кнопку
2. Доложить ДЦХ о неисправности управления дверьми и высадить пассажиров из поезда
3. Для закрытия дверей отжать кнопку «Выбор дверей», нажать кнопку «Закрытие дверей»
4. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.6.1._',90,'Э2Е21Т, гл. 3, табл., п. 5.6.1','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Залипла кнопка открытия дверей','утв. 30.12.2021',212,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:213','Неисправность кнопок открытия и закрытия дверей: Залипла кнопка закрытия дверей','81-717.6/714.6','**Признак:** Залипла кнопка закрытия дверей

**Ситуация:** Неисправности управления раздвижными дверьми → Неисправность кнопок открытия и закрытия дверей

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Перейти на РУ
2. Высадить пассажиров из поезда, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 5.6.2._',90,'Э2Е21Т, гл. 3, табл., п. 5.6.2','published','Глава 3. Вагоны 81-717.6','Неисправности управления раздвижными дверьми','Залипла кнопка закрытия дверей','утв. 30.12.2021',213,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:214','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет…','81-717.6/714.6','**Признак:** После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Открыть и вновь закрыть двери
2. Обратить внимание на белые бортовые лампы поезда.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 6._',90,'Э2Е21Т, гл. 3, табл., п. 6','published','Глава 3. Вагоны 81-717.6','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на откры','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)','утв. 30.12.2021',214,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:215','После закрытия дверей на одном вагоне горит белая бортовая лампа, при этом все двери вагона закрыты','81-717.6/714.6','**Признак:** После закрытия дверей на одном вагоне горит белая бортовая лампа, при этом все двери вагона закрыты

**Ситуация:** После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ об отсутствии контроля дверей и выходе из кабины управления для осмотра неисправного вагона
2. Визуально убедиться в закрытом положении раздвижных дверей неисправного вагона со стороны платформы
3. Если раздвижные двери со стороны платформы закрыты, а белая бортовая лампа сигнализации дверей продолжает гореть, доложить ДЦХ о высадке пассажиров и дальнейшем следовании в электродепо
4. Открыть раздвижные двери и высадить пассажиров из поезда
5. Закрыть двери, нажать кнопку«Блокировка контроля дверей», следовать в депо
6. Неисправную блокировку определяют по БУ ЦИК,
7. нажав кнопку порядкового номера вагона.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 6.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 6.1','draft','Глава 3. Вагоны 81-717.6','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на откры','После закрытия дверей на одном вагоне горит белая бортовая лампа, при этом все двери вагона закрыты','утв. 30.12.2021',215,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:216','При открытом положении дверей, белая бортовая лампа на одном из вагонов не сигнализирует (погашена)','81-717.6/714.6','**Признак:** При открытом положении дверей, белая бортовая лампа на одном из вагонов не сигнализирует (погашена)

**Ситуация:** После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ о выходе из кабины управления для осмотра неисправного вагона
2. На неисправном вагоне проверить SF-13, выключить - включить АкБ (при отключенном SF-13 БУ ЦИК сигнализирует об открытии всех дверей вагона – Д1, Д2 … Д8)
3. Если SF-13 отключен (выбит) – включить
4. Если SF-13 включен или отключен (выбит) и не восстанавливается - доложить ДЦХ о высадке пассажиров и дальнейшем следовании в электродепо
5. Высадить пассажиров из поезда, закрыть двери, нажать кнопку «Блокировка контроля дверей», следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 6.2._',90,'Э2Е21Т, гл. 3, табл., п. 6.2','published','Глава 3. Вагоны 81-717.6','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на откры','При открытом положении дверей, белая бортовая лампа на одном из вагонов не сигнализирует (погашена)','утв. 30.12.2021',216,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:217','Лампа ЛСД не горит, бортовая вагонная сигнализация поезда работает в штатном режиме (или не работает на…','81-717.6/714.6','**Признак:** Лампа ЛСД не горит, бортовая вагонная сигнализация поезда работает в штатном режиме (или не работает на всем составе)

**Ситуация:** После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Проверить положение SF-4 (питание через два параллельно включенныхSF-4 обеих кабин)
2. Если SF-4включен (или выбит и не восстанавливается), высадить пассажиров из поезда
3. Нажать кнопку «Блокировка контроля дверей»
4. Следовать в депо.
5. Обратить внимание на бортовые лампы
6. Следовать до станции (при необходимости включить «Блокировку контроля дверей»). Сделать объявление пассажирам: «Внимание. Просьба отойти от раздвижных дверей в связи с их неисправностью». Доложить ДЦХ
7. После прибытия на станцию действовать согласно п.6.
8. Если неисправность не устранена, высадить пассажиров из поезда на данной станции и следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 6.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 6.3','draft','Глава 3. Вагоны 81-717.6','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на откры','Лампа ЛСД не горит, бортовая вагонная сигнализация поезда работает в штатном режиме (или не работает на всем составе)','утв. 30.12.2021',217,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:218','После открытия дверей в питан поезде на пульте машиниста продолжают гореть лампы ЛСД и на одном из вагонов…','81-717.6/714.6','**Признак:** После открытия дверей в питан поезде на пульте машиниста продолжают гореть лампы ЛСД и на одном из вагонов не горят свето бортовые белые лампы открытия дверей или при открытии раздвижных дверей на вагоне распол открылись двери через одну (1-3 или 2-4)

**Ситуация:** После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на открытое положение дверей (нет контроля дверей)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. На неисправном вагоне необходимо проверить цепь ия БУДС (блока управления дверьми салона)
2. В салоне вагона открыть последнее сидение слева где находится БУДС и проверить на нем индикацию диодов
3. При отсутствии индикации проверить надежность фиксации 3х технологических перемычек, оженных за спинкой этого же сидения (нажать на перемычку до щелчка)
4. Если штатная работа дверей восстановилась, продолжить работу
5. Если штатная работа дверей не восстановилась, дать заявку ДЦХ на следование в электродепо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 6.5._',90,'Э2Е21Т, гл. 3, табл., п. 6.5','published','Глава 3. Вагоны 81-717.6','После закрытия дверей поезда лампа дверной сигнализации (ЛСД) указывает на откры','После открытия дверей в питан поезде на пульте машиниста продолжают гореть лампы ЛСД и на одном из вагонов не горят свето бортовые белые лампы открытия дверей или при открытии раздвижных дверей на вагоне распол открылись двери через одну (1-3 или 2-4)','утв. 30.12.2021',218,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:219','Неисправности вспомогательных электрических цепей: Не работают МК во всем поезде','81-717.6/714.6','**Признак:** Не работают МК во всем поезде

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Переключить тумблер МК
2. Проверить SF-7 (в кабине)
3. Регулировку давления в НМ производить нажатием кнопку «КРМК».
4. Отключить тумблер МК, перейти на ручное управление МК
5. Проверить SF-7 на промежуточном вагоне (должен быть отключен).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 7.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 7.1','draft','Глава 3. Вагоны 81-717.6','Неисправности вспомогательных электрических цепей','Не работают МК во всем поезде','утв. 30.12.2021',219,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:220','Неисправности вспомогательных электрических цепей: Непрерывно работает МК на одном вагоне','81-717.6/714.6','**Признак:** Непрерывно работает МК на одном вагоне

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Отключить на вагоне SF-22 и SF-23
2. Продолжить работу.
3. Отключить на вагоне SF-38 (КВЦ)
4. Следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 7.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 7.3','draft','Глава 3. Вагоны 81-717.6','Неисправности вспомогательных электрических цепей','Непрерывно работает МК на одном вагоне','утв. 30.12.2021',220,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:221','После отключения SF-22 и SF-23, МК вагона продолжают работать','81-717.6/714.6','**Признак:** После отключения SF-22 и SF-23, МК вагона продолжают работать

**Ситуация:** Неисправности вспомогательных электрических цепей → Непрерывно работает МК на одном вагоне

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 7.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Убедиться в наличии высокого напряжения, проверить включение SF-7
2. Если ДИП не включаются – высадить пассажиров из поезда и следовать в депо или ближайший пункт с путевым развитием.
3. Проверить на вагоне SF-51,SF-15.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 7.3.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 7.3.1','draft','Глава 3. Вагоны 81-717.6','Неисправности вспомогательных электрических цепей','После отключения SF-22 и SF-23, МК вагона продолжают работать','утв. 30.12.2021',221,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:222','Неисправности вспомогательных электрических цепей: Не включается ДИП на одном вагоне','81-717.6/714.6','**Признак:** Не включается ДИП на одном вагоне

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Проверить на вагоне SF-50, SF-53, SF-65, SF-24
2. При полном отсутствии освещения, следовать в депо (при наличии достаточного аварийного освещения допускается работа состава до его замены).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 7.5._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 7.5','draft','Глава 3. Вагоны 81-717.6','Неисправности вспомогательных электрических цепей','Не включается ДИП на одном вагоне','утв. 30.12.2021',222,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:223','Неисправности вспомогательных электрических цепей: Отключилась защита ДИП','81-717.6/714.6','**Признак:** Отключилась защита ДИП

**Ситуация:** Неисправности вспомогательных электрических цепей

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Определить неисправный вагон, восстановить защиту
2. При повторном отключении, защиту ДИП не восстанавливать, следовать в депо.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 7.7._',90,'Э2Е21Т, гл. 3, табл., п. 7.7','published','Глава 3. Вагоны 81-717.6','Неисправности вспомогательных электрических цепей','Отключилась защита ДИП','утв. 30.12.2021',223,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:224','Обнаружена неисправность КрМ (происходит торможение состава)','81-717.6/714.6','**Признак:** Обнаружена неисправность КрМ (происходит торможение состава)

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Перекрыть разобщительный кран, открыть разобщительный кран (краны двойной тяги) в другом вагоне. Затребовать включение сигналов автоблокировки, отключить устройства АРС. При необходимости для остановки поезда применять стоп-кран. Следовать в депо, высадить пассажиров на ближайшей станции.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.1._',90,'Э2Е21Т, гл. 3, табл., п. 8.1','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Обнаружена неисправность КрМ (происходит торможение состава)','утв. 30.12.2021',224,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:225','Пополняемая утечка воздуха из НМ, сработал предохранительный клапан','81-717.6/714.6','**Признак:** Пополняемая утечка воздуха из НМ, сработал предохранительный клапан

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. После остановки на станции, отключить МК и включить его при давлении воздуха в НМ - 5 кгс/см 2. Если утечка воздуха прекратилась, а предохранительный клапан закрылся - продолжить работу
2. При повторном срабатывании предохранительного клапана следовать в депо, не допуская повышения давления в НМ более 7 кгс/см2.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.2._',90,'Э2Е21Т, гл. 3, табл., п. 8.2','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Пополняемая утечка воздуха из НМ, сработал предохранительный клапан','утв. 30.12.2021',225,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:226','Неисправности пневматического оборудования: Не пополняемая утечка воздуха из НМ','81-717.6/714.6','**Признак:** Не пополняемая утечка воздуха из НМ

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Остановить поезд на благоприятном участке пути. МК не выключать. Затормозить состав ПСТ и стояночным тормозом. Перекрытьразобщительный кран
2. Определить место утечки воздуха по манометрам НМ и на слух, перекрывая поочерёдно между вагонами пары концевых кранов НМ
3. После перекрытия пары концевых кранов НМ, сравнивать давление НМ на соседних вагонах (частях состава). Если давление воздуха НМ в одной из частей состава будет повышаться, значит в этой части состава напорная магистраль исправна
4. Если после перекрытия пары концевых кранов НМ утечка воздуха прекратилась и давление в НМ
5. повышается в обеих частях поезда – неисправен соединительный рукав.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.3','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Не пополняемая утечка воздуха из НМ','утв. 30.12.2021',226,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:227','При осмотре обнаружена неисправность рукава НМ','81-717.6/714.6','**Признак:** При осмотре обнаружена неисправность рукава НМ

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть концевые краны неисправной пары рукавов
2. Сравнить разность показаний манометров НМ в обеих частях поезда. Поддерживать давление в НМ не более 7 кгс/см2
3. С установленной скоростью следовать в депо с высадкой и посадкой пассажиров на станциях.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.3.1._',90,'Э2Е21Т, гл. 3, табл., п. 8.3.1','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','При осмотре обнаружена неисправность рукава НМ','утв. 30.12.2021',227,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:228','Обнаружена неисправность воздухопровода НМ','81-717.6/714.6','**Признак:** Обнаружена неисправность воздухопровода НМ

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть кран ЗР. По манометру определить место утечки воздуха (до крана ЗР или после). Если после перекрытия крана ЗР давление в НМ увеличится - утечка после крана ЗР.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.3.2._',90,'Э2Е21Т, гл. 3, табл., п. 8.3.2','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Обнаружена неисправность воздухопровода НМ','утв. 30.12.2021',228,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:229','Обнаружена утечка воздуха после крана ЗР','81-717.6/714.6','**Признак:** Обнаружена утечка воздуха после крана ЗР

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ → Обнаружена неисправность воздухопровода НМ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.3, п. 8.3.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Открыть закрытые концевые краны НМ между вагонами
2. Отключить на неисправном вагоне SF-14, SF-17, SF-81
3. Дать заявку ДЦХ на снятие состава с линии
4. Затребовать включение сигналов автоблокировки
5. Следовать в депо под контролем АРС в режиме УОС (перекрыть кран ЭПВ, включить УОС, нажать ПБ) со скоростью не более 35км/ч (при неисправности УОС – 20 км/ч).
6. На ближайшей станции, высадить пассажиров из поезда

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.3.2.1._',90,'Э2Е21Т, гл. 3, табл., п. 8.3.2.1','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Обнаружена утечка воздуха после крана ЗР','утв. 30.12.2021',229,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:230','Обнаружена неисправность воздухопровода НМ: Обнаружена утечка воздуха до крана ЗР','81-717.6/714.6','**Признак:** Обнаружена утечка воздуха до крана ЗР

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ → Обнаружена неисправность воздухопровода НМ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.3, п. 8.3.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть кран стояночного тормоза, если утечка прекратилась – действовать по п.8.7.3.3. Если утечка воздуха не устранилась, продолжить поиск неисправности
2. Закрыть пары концевых кранов НМ между неисправным и смежными с ним вагонами
3. Отключить SF -22 на данном вагоне
4. Отключить на вагоне SF-14, SF-17, SF-81
5. Затребовать у ДЦХ снятие напряжения с контактного рельса. После снятия напряжения установить ПЗ
6. Выкрутить оттормаживающий винт стояночного тормоза, соблюдая требования ОТ
7. Снять ПЗ и затребовать подачу напряжения
8. Дать заявку ДЦХ на снятие состава с линии
9. Затребовать у ДЦХ включения сигналов автоблокировки
10. Следовать в депо под контролем АРС в режиме УОС (перекрыть кран ЭПВ, включить УОС, нажать ПБ) со скоростью не более 35км/ч (при неисправности УОС – 20 км/ч).
11. На ближайшей станции, высадить пассажиров из поезда
12. Давление в НМ поезда поддерживать с помощью тумблера МК.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.3.2.2._',90,'Э2Е21Т, гл. 3, табл., п. 8.3.2.2','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Обнаружена утечка воздуха до крана ЗР','утв. 30.12.2021',230,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:231','Обнаружена утечка воздуха до крана ЗР головного или хвостового вагона','81-717.6/714.6','**Признак:** Обнаружена утечка воздуха до крана ЗР головного или хвостового вагона

**Ситуация:** Неисправности пневматического оборудования → Не пополняемая утечка воздуха из НМ → Обнаружена неисправность воздухопровода НМ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.3, п. 8.3.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Вызвать вспомогательный поезд со стороны неисправного вагона
2. Действовать аналогично п.8.3.2.2. Следовать с вспомогательным поездом
3. Давление воздуха в НМ поддерживать с помощью тумблера МК.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.3.2.3._',90,'Э2Е21Т, гл. 3, табл., п. 8.3.2.3','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Обнаружена утечка воздуха до крана ЗР головного или хвостового вагона','утв. 30.12.2021',231,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:232','Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022','81-717.6/714.6','**Признак:** Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Остановить поезд ПСТ, зарядить ТМ
2. В случае, если утечка воздуха прекратилась, падение давления воздуха в ТМ произошло по причине срабатывания срывного клапана автостопного устройства (неисправность клапана, нарушение регулировки скобы клапана автостопа), замкнуть контакты УАВА, доложить ДЦХ и продолжить движение. При обороте состава проверить контакты УАВА в хвостовой кабине.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4._',90,'Э2Е21Т, гл. 3, табл., п. 8.4','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022','утв. 30.12.2021',232,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:233','При зарядке ТМ утечка воздуха продолжается (шум воздуха под кабиной управления)','81-717.6/714.6','**Признак:** При зарядке ТМ утечка воздуха продолжается (шум воздуха под кабиной управления)

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перекрыть кран ЭПВ, отключить устройства АЛС- АРС
2. Если утечка воздуха прекратилась - включить систему АЛС–АРС, открыть кран ЭПВ и продолжить движение
3. При неисправности устройств АЛС-АРС, действовать согласно п. 10.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.1._',90,'Э2Е21Т, гл. 3, табл., п. 8.4.1','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','При зарядке ТМ утечка воздуха продолжается (шум воздуха под кабиной управления)','утв. 30.12.2021',233,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:234','После перекрытия крана ЭПВ утечка воздуха продолжается (шум воздуха под кабиной управления) Изм. Распор.…','81-717.6/714.6','**Признак:** После перекрытия крана ЭПВ утечка воздуха продолжается (шум воздуха под кабиной управления) Изм. Распор. №91/Т от 31.08.2022

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. - Имеются признаки утечки воздуха через клапан автостопного устройства: шум воздуха под кабиной управления, отключение контактов УАВА
2. Отключить УАВА, доложить ДЦХ, следовать в депо со скоростью не более 35км/ч. Высадить пассажиров на ближайшей станции.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.2._',90,'Э2Е21Т, гл. 3, табл., п. 8.4.2','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','После перекрытия крана ЭПВ утечка воздуха продолжается (шум воздуха под кабиной управления) Изм. Распор. №91/Т от 31.08.2022','утв. 30.12.2021',234,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:235','При зарядке ТМ утечка воздуха продолжается (неисправен воздухопровод ТМ вагона)','81-717.6/714.6','**Признак:** При зарядке ТМ утечка воздуха продолжается (неисправен воздухопровод ТМ вагона)

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Затормозить состав ПСТ, закрыть разобщительный кран
2. Включить (затормозить) стояночные тормоза на вагонах в зависимости от профиля пути
3. В кабине управления головного вагона открыть разобщительный кран
4. Ручку КрМ поставить в 1-ое положение, МК не выключать.
5. Передвигаясь от кабины управления по вагонам, поочерёдно между вагонами перекрывать попарно концевые краны ТМ (затем вновь открывать)
6. Если после перекрытия концевых кранов ТМ утечка воздуха прекратилась и давление в ТЦ вагона (со стороны кабины управления) снизилось – воздухопровод от КрМ головной кабины управления до места перекрытия концевых кранов исправен. Примечание: в ТЦ останется давление воздуха от ВЗ№1 от АВУ хвостового вагона.
7. Если после перекрытия концевых кранов ТМ утечка воздуха не прекратилась и давление в ТЦ вагона (со стороны кабины управления) не снижается –
8. воздухопровод данного вагона неисправен.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.4.3','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','При зарядке ТМ утечка воздуха продолжается (неисправен воздухопровод ТМ вагона)','утв. 30.12.2021',235,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:236','Самопроизвольное падение давления воздуха в ТМ (торможение п: Неисправный вагон установлен','81-717.6/714.6','**Признак:** Неисправный вагон установлен

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Закрыть концевые краны ТМ на вагонах, смежных с неисправным (высечь неисправный вагон)
2. На данном вагоне перекрыть кран ВРН или краны ТЦ1 и ТЦ2, установленным порядком. Проконтролировать отпуск тормозов вагона
3. Пройти в хвостовую кабину, закрыть кран ЭПВ, открыть разобщительный кран, ручку КрМ установить во 2-е положение (возможно в промежуточном вагоне)для отпуска тормозов хвостовой части поезда
4. Пройти в головную кабину управления, произвести ПСТ, закрыть разобщительный кран. Произвести отпуск стояночных тормозов на составе (начиная с хвостовой части)
5. При неисправности ТМ головного или хвостового вагона, отключить АВУ на неисправном вагоне

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.4._',90,'Э2Е21Т, гл. 3, табл., п. 8.4.4','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Неисправный вагон установлен','утв. 30.12.2021',236,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:237','Самопроизвольное падение давления воздуха в ТМ (торможение п: Неисправен хвостовой вагон','81-717.6/714.6','**Признак:** Неисправен хвостовой вагон

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Пройти в хвостовую кабину, отключить УАВА и переключатель «АВУ»
2. Если утечка воздуха прекратилась дать заявку ДЦХ на следование состава в электродепо
3. Продолжить движение со скоростью не более 35км/ч, высадить пассажиров на ближайшей станции.
4. При наличии утечки воздуха из ТМ, вновь закрыть концевые краны ТМ, отключить БУПТ на данном вагоне (ВРН или ТЦ1, ТЦ2). Проконтролировать отпуск тормозов вагона
5. Пройти в головную кабину управления, произвести ПСТ, закрыть разобщительный кран. Произвести отпуск стояночных тормозов на составе (начиная с хвостовой части). Доложить ДЦХ о готовности к движению.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.5._',90,'Э2Е21Т, гл. 3, табл., п. 8.4.5','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Неисправен хвостовой вагон','утв. 30.12.2021',237,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:238','Неисправен 3-ий вагон 4-х вагонного состава, при следовании по I-му главному пути','81-717.6/714.6','**Признак:** Неисправен 3-ий вагон 4-х вагонного состава, при следовании по I-му главному пути

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. При обороте состава на конечной станции, после смены кабины управления необходимо определить место утечки воздуха из ТМ – неисправна магистраль вагона или соединительные рукава между вторым и третьим вагоном. Для определения места утечки воздуха требуется: затормозить головной вагон (по ходу дальнейшего следования) стояночным тормозом, открыть разобщительный кран и зарядить ТМ. Открыть концевые краны ТМ между первым и вторым вагоном по ходу дальнейшего следования
2. При отсутствии утечки воздуха из ТМ вспомогательный поезд не потребуется (наличие 50% тормозов, при управлении из головного вагона).
3. При наличии утечки воздуха из ТМ, перекрыть концевые краны ТМ между первым и вторым вагоном. Затребовать вспомогательный поезд с головы состава для перегонки состава в депо.
4. Закрыть стоп-кран.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.6._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.4.6','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Неисправен 3-ий вагон 4-х вагонного состава, при следовании по I-му главному пути','утв. 30.12.2021',238,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:239','Самопроизвольное падение давления воздуха в ТМ (торможение п: Обнаружен открытый стоп- кран','81-717.6/714.6','**Признак:** Обнаружен открытый стоп- кран

**Ситуация:** Неисправности пневматического оборудования → Самопроизвольное падение давления воздуха в ТМ (торможение поезда) Изм. Распор. №91/Т от 31.08.2022

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.4 (см. соседние памятки этой группы).

**Действия машиниста:**

1. При наличии в поезде не менее половины действующих пневматических тормозов, при управлении всеми действующими тормозами из головной кабины,следовать под контролем АРС в режиме УОС (перекрыть кран ЭПВ, включить УОС, нажать ПБ) при включенных сигналах автоблокировки со скоростью не более 35км/ч (при неисправности УОС – 20 км/ч).На ближайшей станции высадить пассажиров из поезда и дать заявку ДЦХ на снятие состава с линии
2. При наличии в поезде менее половины действующих тормозов или невозможности управления тормозами из головной кабины, вызвать вспомогательный поезд со стороны головной части неисправного поезда.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.4.7._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.4.7','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Обнаружен открытый стоп- кран','утв. 30.12.2021',239,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:240','Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и…','81-717.6/714.6','**Признак:** Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ (разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в ─ вагонах

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Затребовать у ДЦХ два вспомогательных поезда с обеих сторон, первый – со стороны неправильного направления (с головы поезда)
2. Затребовать выезд бригады ПВС
3. Затормозить стояночными тормозами головную часть поезда и сделать объявление пассажирам о задержке движения по техническим причинам
4. Перекрыть краны НМ и ТМ на расцепленных вагонах
5. Затормозить стояночными тормозами хвостовую часть поезда и сделать объявление пассажирам о задержке движения по техническим причинам; Осмотреть место разрыва поезда
6. После осмотра немедленно доложить ДЦХ о состоянии автосцепок и электрического оборудования, согласовать порядок дальнейшего следования.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.6._',90,'Э2Е21Т, гл. 3, табл., п. 8.6','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ (разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в ─ вагонах','утв. 30.12.2021',240,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:241','Произошёл саморасцеп или разрыв частей замка автосцепки (препятствий для дальнейшего движения нет)','81-717.6/714.6','**Признак:** Произошёл саморасцеп или разрыв частей замка автосцепки (препятствий для дальнейшего движения нет)

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ (разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в ─ вагонах

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Доложить ДЦХ об отмене вызова бригады ПВС
2. Встретить вспомогательный поезд со стороны неправильного направления, произвести с ним сцепление головной части, соединить ТМ и НМ
3. Объявить пассажирам головной части поезда о порядке дальнейшего следования, отключить АкБ. Доложить машинисту вспомогательного поезда о готовности к отправлению и выйти в тоннель
4. Встретить вспомогательный поезд со стороны правильного направления, произвести с ним сцепление хвостовой части
5. После сцепления, следовать со скоростью не более 20км/ч на ближайшую станцию, где высадить пассажиров и отключить АкБ на вагонах неисправной части. Далее, по указанию ДЦХ следовать на ближайшую станцию с путевым развитием, на которой возможно размещение соединённого поезда, или в депо
6. При следовании, машинист неисправного поезда обязан находиться в головном вагоне соединённого поезда и в случае необходимости принять меры к остановке поезда стоп-краном.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.6.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.6.1','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Произошёл саморасцеп или разрыв частей замка автосцепки (препятствий для дальнейшего движения нет)','утв. 30.12.2021',241,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:242','Произошел разрыв автосцепки (имеется препятствие для дальнейшего движения)','81-717.6/714.6','**Признак:** Произошел разрыв автосцепки (имеется препятствие для дальнейшего движения)

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ (разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в ─ вагонах

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Если машинист не может закрепить детали автосцепки от падения на путь или произошло падение на путь частей автосцепки и не возможно их удаление (в вагон или за габарит подвижного состава), машинист немедленно докладывает ДЦХ о необходимости бригады ПВС. Согласовывает с ДЦХ дальнейшие действия и, при необходимости, производит вывод пассажиров из вагонов и тоннеля, отключает АкБна вагонах неисправного состава
2. Если нет препятствия для движения головной части поезда, машинист производит сцепление этой части со вспомогательным поездом (со стороны неправильного направления) для вывода на станцию до прибытия бригады ПВС
3. После прибытия бригады ПВС и устранения препятствия для дальнейшего движения, действовать согласно п.8.6.1.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.6.2._',90,'Э2Е21Т, гл. 3, табл., п. 8.6.2','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Произошел разрыв автосцепки (имеется препятствие для дальнейшего движения)','утв. 30.12.2021',242,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:243','Произошло самопроизвольное экстренное торможение поезда с од: Повреждён концевой кран НМ','81-717.6/714.6','**Признак:** Повреждён концевой кран НМ

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное экстренное торможение поезда с одновременным падением давления воздуха в НМ и ТМ (разрыв поезда) Признаки разрыва поезда: ─ Одновременное снижение давления воздуха в ТМ и НМ; ─ Отключение освещения в ─ вагонах

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.6 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Движение соединённого поезда запрещается до устранения неисправности бригадой ПВС
2. Отключение (выкручивание) стояночного тормоза запрещается
3. Во всех случаях сцепления вспомогательного поезда с неисправным, электроконтактные коробки не включаются.
4. Определить неисправный вагон по бортовым лампам пневмотормоза. Путем перевода ручки КрМ в 1-е положение произвести отпуск тормоза.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.6.3._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.6.3','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Повреждён концевой кран НМ','утв. 30.12.2021',243,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:244','Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне','81-717.6/714.6','**Признак:** Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Продолжить работу.
2. После остановки на станции произвести ПСТ с выдержкой времени с последующим отпуском 1-м положением ручки КрМ. При отправлении со станции убедиться в отпуске тормозов, проверить накат. Если лампа пневмотормоза горит, но накат есть, вызвать на состав ТМИ для проверки отсутствия давления воздуха в по манометру, продолжить работу.
3. Остановить поезд, доложить ДЦХ, выполнить 1-2 торможения экстренным темпом с выдержкой ручки КрМ в 7-ом положении 2-3 секунды с последующим отпуском 1-ым положением, проверить накат.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.7._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.7','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне','утв. 30.12.2021',244,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:245','Тормоз не отпустил, имеется сопротивление движению поезда','81-717.6/714.6','**Признак:** Тормоз не отпустил, имеется сопротивление движению поезда

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.7 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Продолжить работу.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.7.3._',90,'Э2Е21Т, гл. 3, табл., п. 8.7.3','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Тормоз не отпустил, имеется сопротивление движению поезда','утв. 30.12.2021',245,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:246','Тормоз не отпустил, имеется сопротивление движению поезда: Накат есть, тормоз отпустил','81-717.6/714.6','**Признак:** Накат есть, тормоз отпустил

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне → Тормоз не отпустил, имеется сопротивление движению поезда

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.7, п. 8.7.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Сообщить ДЦХ о неисправности вагона, затормозить состав
2. На неисправном вагоне перекрыть кран ВРН или ТЦ1, ТЦ2
3. В кабине управления перекрыть кран ЭПВ, включить УОС, нажать ПБ
4. Затребовать у ДЦХ включения сигналов автоблокировки
5. Следовать под контролем АРС в режиме УОС со скоростью не более 35 км/ч. На ближайшей станции высадить пассажиров из поезда и дать заявку ДЦХ на снятие состава с линии.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.7.3.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.7.3.1','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Накат есть, тормоз отпустил','утв. 30.12.2021',246,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:247','Тормоз не отпустил, имеется сопротивление движению поезда: Наката нет, тормоз не отпустил','81-717.6/714.6','**Признак:** Наката нет, тормоз не отпустил

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне → Тормоз не отпустил, имеется сопротивление движению поезда

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.7, п. 8.7.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перекрыть кран стояночного тормоза. Включить ВР. Затребовать у ДЦХ снятия напряжения с контактного рельса. Выкрутить шток цилиндров стояночного тормоза. Следовать в депо (допускается с пассажирами).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.7.3.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.7.3.2','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','Наката нет, тормоз не отпустил','утв. 30.12.2021',247,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:248','После отключения ВР, в ТЦ давление воздуха НМ (неисправность уплотнителей стояночного тормоза)','81-717.6/714.6','**Признак:** После отключения ВР, в ТЦ давление воздуха НМ (неисправность уплотнителей стояночного тормоза)

**Ситуация:** Неисправности пневматического оборудования → Произошло самопроизвольное торможение (не отпуск тормоза) на одном вагоне → Тормоз не отпустил, имеется сопротивление движению поезда

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 8.7, п. 8.7.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Действовать по п.8.7.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.7.3.3._',90,'Э2Е21Т, гл. 3, табл., п. 8.7.3.3','published','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','После отключения ВР, в ТЦ давление воздуха НМ (неисправность уплотнителей стояночного тормоза)','утв. 30.12.2021',248,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:249','В ТЦ одного вагона давление воздуха от вентиля замещения ВЗ №1 (0.9-1.9атм)','81-717.6/714.6','**Признак:** В ТЦ одного вагона давление воздуха от вентиля замещения ВЗ №1 (0.9-1.9атм)

**Ситуация:** Неисправности пневматического оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Обратить внимание на показание сигнальных ламп пневмотормоза в кабине управления и на бортах вагонов
2. Наблюдать вдоль поезда за возможным искрением из- колёсных пар.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 8.8._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 8.8','draft','Глава 3. Вагоны 81-717.6','Неисправности пневматического оборудования','В ТЦ одного вагона давление воздуха от вентиля замещения ВЗ №1 (0.9-1.9атм)','утв. 30.12.2021',249,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:250','На выбеге заметно снижается скорость движения','81-717.6/714.6','**Признак:** На выбеге заметно снижается скорость движения

**Ситуация:** Неисправности механического под оборудования

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. По бортовым лампам пневмотормоза определить неисправный вагон
2. Действовать согласно п. 8.7.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1._',90,'Э2Е21Т, гл. 3, табл., п. 9.1','published','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','На выбеге заметно снижается скорость движения','утв. 30.12.2021',250,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:251','На выбеге заметно снижается скорость движения: Горят сигнальные лампы пневмотормоза','81-717.6/714.6','**Признак:** Горят сигнальные лампы пневмотормоза

**Ситуация:** Неисправности механического под оборудования → На выбеге заметно снижается скорость движения

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 9.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Остановить состав, проверить скатывание
2. При отсутствии скатывания, затормозить состав стояночным тормозом в зависимости от уклона
3. Затребовать у ДЦХ включение освещения в тоннеле
4. Осмотреть состав, обращая внимание на возможное повреждение механического оборудования, повышенный нагрев колёсных пар, подшипников, тягового двигателя.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1.1._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 9.1.1','draft','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','Горят сигнальные лампы пневмотормоза','утв. 30.12.2021',251,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:252','На выбеге заметно снижается скорость движения: Сигнальные лампы пневмотормоза не горят','81-717.6/714.6','**Признак:** Сигнальные лампы пневмотормоза не горят

**Ситуация:** Неисправности механического под оборудования → На выбеге заметно снижается скорость движения

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 9.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Если неисправный вагон определить не удаётся – следовать далее с пониженной скоростью (скорость определяет машинист) и наблюдать за составом. При наличии искрения из-под колёсных пар действовать согласно п. 9.1.3.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1.2._

> ⚠ Черновик: при разборе таблицы оригинала соответствие действий этому признаку определено неоднозначно. Сверьте с оригиналом и опубликуйте.',90,'Э2Е21Т, гл. 3, табл., п. 9.1.2','draft','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','Сигнальные лампы пневмотормоза не горят','утв. 30.12.2021',252,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:253','Сигнальные лампы пневмотормоза не горят: Неисправный вагон не определён','81-717.6/714.6','**Признак:** Неисправный вагон не определён

**Ситуация:** Неисправности механического под оборудования → На выбеге заметно снижается скорость движения → Сигнальные лампы пневмотормоза не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 9.1, п. 9.1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. При неисправности ТРП отключить БУПТ и проверить зазор между колодками и колесом
2. Следовать со скоростью, обеспечивающей безопасность движения. На ближайшей станции высадить пассажиров и следовать в депо (до ближайшей

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1.2.1._',90,'Э2Е21Т, гл. 3, табл., п. 9.1.2.1','published','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','Неисправный вагон не определён','утв. 30.12.2021',253,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:254','При осмотре обнаружена неисправность ТРП, механического оборудования','81-717.6/714.6','**Признак:** При осмотре обнаружена неисправность ТРП, механического оборудования

**Ситуация:** Неисправности механического под оборудования → На выбеге заметно снижается скорость движения → Сигнальные лампы пневмотормоза не горят

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 9.1, п. 9.1.2 (см. соседние памятки этой группы).

**Действия машиниста:**

1. станции с путевым развитием). При появлении искрения под колёсными парами, снизить скорость до10км/ч, по стрелкам – до 5 км/ч (отключить тумблер «АЛС»)
2. Вызвать ТМИ для прослушивания и осмотра состава
3. В случае, если дальнейшее следование невозможно из- за поломки механического оборудования, схода ПС, вызвать бригаду ПВС
4. По указанию ДЦХ организовать вывод пассажиров на станцию.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1.2.2._',90,'Э2Е21Т, гл. 3, табл., п. 9.1.2.2','published','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','При осмотре обнаружена неисправность ТРП, механического оборудования','утв. 30.12.2021',254,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:255','Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)','81-717.6/714.6','**Признак:** Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)

**Ситуация:** Неисправности механического под оборудования → На выбеге заметно снижается скорость движения

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 9.1 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По искрению определить неисправный вагон
2. Остановить состав, затормозить состав стояночным тормозом в зависимости от уклона, затребовать у ДЦХ включения освещения в тоннеле. Осмотреть вагон, обращая внимание на нагрев колёсных пар, тягового двигателя, на следы трения на рельсах.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1.3._',90,'Э2Е21Т, гл. 3, табл., п. 9.1.3','published','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)','утв. 30.12.2021',255,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:256','Наблюдается искрение из-под колёсных пар (на выбеге снижаетс: Произошло заклинивание колёсной пары','81-717.6/714.6','**Признак:** Произошло заклинивание колёсной пары

**Ситуация:** Неисправности механического под оборудования → На выбеге заметно снижается скорость движения → Наблюдается искрение из-под колёсных пар (на выбеге снижается скорость движения)

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 9.1, п. 9.1.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. По возможности, установить причину заклинивания колесной пары
2. На неисправном вагоне отключить SF-14,SF-17, SF-81
3. Отключить устройства АЛС-АРС
4. Следовать с заклиненной колёсной парой до ближайшей станции с путевым развитием со скоростью не более 10 км/ч
5. При расклинивании колесной пары и появлении чрезмерных ударов, снизить скорость до 5 км/ч
6. На ближайшей станции высадить пассажиров из поезда, вызвать на состав ТМИ
7. На станции с путевым развитием следовать по стрелочным переводам с особой бдительностью со скоростью не более 5 км/ч
8. При возникновении угрозы схода подвижного состава движение запрещается, требуется вызов бригады ПВС. Транспортировка данного вагона в депо производится на вспомогательной тележке со скоростью не более 10км/ч.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 9.1.3.1._',90,'Э2Е21Т, гл. 3, табл., п. 9.1.3.1','published','Глава 3. Вагоны 81-717.6','Неисправности механического под оборудования','Произошло заклинивание колёсной пары','утв. 30.12.2021',256,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:257','Нет сигнальных показаний АЛС, отключается ЭПВ','81-717.6/714.6','**Признак:** Нет сигнальных показаний АЛС, отключается ЭПВ

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. ПроверитьSF-45, SF-86, SF-87, SF-43, SF-44, SF-69, SF-61, РЦ-АРС, тумблеры АРС, АЛС, АРС-Р, наличие напряжения на 10 проводе.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.3 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.3 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','Нет сигнальных показаний АЛС, отключается ЭПВ','утв. 30.12.2021',257,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:258','Автоматические выключатели (SF) включены','81-717.6/714.6','**Признак:** Автоматические выключатели (SF) включены

**Ситуация:** Нет сигнальных показаний АЛС, отключается ЭПВ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 10.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Включить 2-й (другой) полукомплект БАРС-С. При необходимости, перейти на хвостовые блоки БАРС-С (АРС-Р).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.3.1 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.3.1 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','Автоматические выключатели (SF) включены','утв. 30.12.2021',258,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:259','После включения АРС-Р сигнальные показания АЛС отсутствуют, ЭПВ не запитывается','81-717.6/714.6','**Признак:** После включения АРС-Р сигнальные показания АЛС отсутствуют, ЭПВ не запитывается

**Ситуация:** Нет сигнальных показаний АЛС, отключается ЭПВ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 10.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Перейти на управление от КРР.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.3.2 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.3.2 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','После включения АРС-Р сигнальные показания АЛС отсутствуют, ЭПВ не запитывается','утв. 30.12.2021',259,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:260','После перехода на управление от КРР сигнальные показания АЛС отсутствуют, ЭПВ не запитывается','81-717.6/714.6','**Признак:** После перехода на управление от КРР сигнальные показания АЛС отсутствуют, ЭПВ не запитывается

**Ситуация:** Нет сигнальных показаний АЛС, отключается ЭПВ

**Вагоны:** 81-717.6/714.6

**Сначала:** выполните действия п. 10.3 (см. соседние памятки этой группы).

**Действия машиниста:**

1. Отключить неисправные устройства АРС (следовать при включении КАХ).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.3.3 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.3.3 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','После перехода на управление от КРР сигнальные показания АЛС отсутствуют, ЭПВ не запитывается','утв. 30.12.2021',260,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:261','На стоянке гаснет лампа «ЛКТ», теряет питание ЭПВ','81-717.6/714.6','**Признак:** На стоянке гаснет лампа «ЛКТ», теряет питание ЭПВ

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Определить вагон, на котором гаснет желтая бортовая лампа
2. Установить ГРКМ из положения «Тормоз-3» или произвести ступень торможения КрМ
3. Перезапитать ЭПВ с выдержкой 10 секунд
4. На следующей станции при отправлении, ГРКМ из положения «Тормоз-3» сразу переводить в «Ход-2»
5. При обороте состава на данном вагоне проверить SF-72 и SF-29.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.4 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.4 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','На стоянке гаснет лампа «ЛКТ», теряет питание ЭПВ','утв. 30.12.2021',261,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:262','ЭПВ не запитывается(не зависимо от сигнализации лампы «ЛКТ»)','81-717.6/714.6','**Признак:** ЭПВ не запитывается(не зависимо от сигнализации лампы «ЛКТ»)

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Произвести перезагрузку устройств АРС с выдержкой времени не менее 15 секунд.
2. Если ЭПВ не запитался, затребовать включения сигналов автоблокировки и снятия состава с линии
3. Перекрыть кран ЭПВ, включить УОС, нажать ПБ
4. Следовать под контролем АРС, со скоростью не более 35 км/ч
5. Высадить пассажиров на ближайшей станции и следовать в электродепо (станцию с путевым развитием).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.5 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.5 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','ЭПВ не запитывается(не зависимо от сигнализации лампы «ЛКТ»)','утв. 30.12.2021',262,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:263','Нет сигнальных показаний на скоростемере (сбой сигнальных показаний)','81-717.6/714.6','**Признак:** Нет сигнальных показаний на скоростемере (сбой сигнальных показаний)

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Проверить SF-46 и SF-47
2. Переключить АРС и АЛС с выдержкой не менее 50 секунд
3. Следовать со скоростью, обеспечивающей безопасность движения
4. При необходимости, перейти на АРС-Р.

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.6 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.6 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','Нет сигнальных показаний на скоростемере (сбой сигнальных показаний)','утв. 30.12.2021',263,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:264','Постоянно горит лампа «ЛКВД» Изм. Распор.№62/Т от 19.07.2023','81-717.6/714.6','**Признак:** Постоянно горит лампа «ЛКВД» Изм. Распор.№62/Т от 19.07.2023

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. Проверить правильность включения переключателя дешифратора в положении 1/5
2. Произвести перезагрузку цепей управления и устройств АЛС-АРС
3. При необходимости, перейти на хвостовой комплект БАРС-С(АРС-Р).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.7 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.7 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','Постоянно горит лампа «ЛКВД» Изм. Распор.№62/Т от 19.07.2023','утв. 30.12.2021',264,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
INSERT INTO memos (ext_key, title, equipment, text, doc_id, source_ref, status, chapter, topic, sign, edition, sort, updated_at) VALUES ('E2:265','Горит лампа «АРС1»и «АРС2»','81-717.6/714.6','**Признак:** Горит лампа «АРС1»и «АРС2»

**Вагоны:** 81-717.6/714.6

**Действия машиниста:**

1. При необходимости, перейти на хвостовой комплект БАРС-С(АРС-Р).

_Основание: Э2Е21Т (утв. 30.12.2021), гл. 3, табл., п. 10.8 (АЛС-АРС)._',90,'Э2Е21Т, гл. 3, табл., п. 10.8 (АЛС-АРС)','published','Глава 3. Вагоны 81-717.6','Неисправности в цепях АЛС-АРС','Горит лампа «АРС1»и «АРС2»','утв. 30.12.2021',265,'2026-11-28T16:13:53.000Z') ON CONFLICT(ext_key) DO UPDATE SET title=excluded.title, equipment=excluded.equipment, text=excluded.text, doc_id=excluded.doc_id, source_ref=excluded.source_ref, status=excluded.status, chapter=excluded.chapter, topic=excluded.topic, sign=excluded.sign, edition=excluded.edition, sort=excluded.sort, updated_at=excluded.updated_at WHERE memos.title IS NOT excluded.title OR memos.equipment IS NOT excluded.equipment OR memos.text IS NOT excluded.text OR memos.doc_id IS NOT excluded.doc_id OR memos.source_ref IS NOT excluded.source_ref OR memos.status IS NOT excluded.status OR memos.chapter IS NOT excluded.chapter OR memos.topic IS NOT excluded.topic OR memos.sign IS NOT excluded.sign OR memos.edition IS NOT excluded.edition OR memos.sort IS NOT excluded.sort;
DELETE FROM memos WHERE instr(ext_key,'E2:')=1 AND ext_key NOT IN ('E2:1','E2:2','E2:3','E2:4','E2:5','E2:6','E2:7','E2:8','E2:9','E2:10','E2:11','E2:12','E2:13','E2:14','E2:15','E2:16','E2:17','E2:18','E2:19','E2:20','E2:21','E2:22','E2:23','E2:24','E2:25','E2:26','E2:27','E2:28','E2:29','E2:30','E2:31','E2:32','E2:33','E2:34','E2:35','E2:36','E2:37','E2:38','E2:39','E2:40','E2:41','E2:42','E2:43','E2:44','E2:45','E2:46','E2:47','E2:48','E2:49','E2:50','E2:51','E2:52','E2:53','E2:54','E2:55','E2:56','E2:57','E2:58','E2:59','E2:60','E2:61','E2:62','E2:63','E2:64','E2:65','E2:66','E2:67','E2:68','E2:69','E2:70','E2:71','E2:72','E2:73','E2:74','E2:75','E2:76','E2:77','E2:78','E2:79','E2:80','E2:81','E2:82','E2:83','E2:84','E2:85','E2:86','E2:87','E2:88','E2:89','E2:90','E2:91','E2:92','E2:93','E2:94','E2:95','E2:96','E2:97','E2:98','E2:99','E2:100','E2:101','E2:102','E2:103','E2:104','E2:105','E2:106','E2:107','E2:108','E2:109','E2:110','E2:111','E2:112','E2:113','E2:114','E2:115','E2:116','E2:117','E2:118','E2:119','E2:120','E2:121','E2:122','E2:123','E2:124','E2:125','E2:126','E2:127','E2:128','E2:129','E2:130','E2:131','E2:132','E2:133','E2:134','E2:135','E2:136','E2:137','E2:138','E2:139','E2:140','E2:141','E2:142','E2:143','E2:144','E2:145','E2:146','E2:147','E2:148','E2:149','E2:150','E2:151','E2:152','E2:153','E2:154','E2:155','E2:156','E2:157','E2:158','E2:159','E2:160','E2:161','E2:162','E2:163','E2:164','E2:165','E2:166','E2:167','E2:168','E2:169','E2:170','E2:171','E2:172','E2:173','E2:174','E2:175','E2:176','E2:177','E2:178','E2:179','E2:180','E2:181','E2:182','E2:183','E2:184','E2:185','E2:186','E2:187','E2:188','E2:189','E2:190','E2:191','E2:192','E2:193','E2:194','E2:195','E2:196','E2:197','E2:198','E2:199','E2:200','E2:201','E2:202','E2:203','E2:204','E2:205','E2:206','E2:207','E2:208','E2:209','E2:210','E2:211','E2:212','E2:213','E2:214','E2:215','E2:216','E2:217','E2:218','E2:219','E2:220','E2:221','E2:222','E2:223','E2:224','E2:225','E2:226','E2:227','E2:228','E2:229','E2:230','E2:231','E2:232','E2:233','E2:234','E2:235','E2:236','E2:237','E2:238','E2:239','E2:240','E2:241','E2:242','E2:243','E2:244','E2:245','E2:246','E2:247','E2:248','E2:249','E2:250','E2:251','E2:252','E2:253','E2:254','E2:255','E2:256','E2:257','E2:258','E2:259','E2:260','E2:261','E2:262','E2:263','E2:264','E2:265');
INSERT INTO doc_materials (document_id, kind, content, status, ai_generated, updated_at) VALUES (90,'summary','# Э2Е21Т — действия машиниста при неисправностях подвижного состава

**Источник:** Инструкция «О порядке действий машиниста электропоезда при возникновении неисправностей на подвижном составе» Э2Е21Т, утв. 30.12.2021 (введена с 01.03.2022 вместо Э2Е16Т). Полный текст — во вкладке «Лекция», ситуации по признакам — в разделе «Памятки».

**Зачем нужна тема.** Инструкция отвечает на вопрос «что делать машинисту, если в пути отказало оборудование». Главный принцип: быстро устранить неисправность или вывести поезд, но не ценой безопасности движения и охраны труда. Для каждой неисправности инструкция задаёт признак, по которому её распознают, и строгую последовательность действий.

## Как устроена инструкция

- **Глава 1. Общие положения** — правила, общие для всех серий: что считается неисправностью, первые действия, переход на резервное управление (РУ), отключение АРС, выход из кабины и в тоннель, снятие напряжения и установка переносного заземления (ПЗ), вызов ПВС и вспомогательного поезда, высадка пассажиров, запреты на восстановление защит.
- **Глава 2** — таблица «неисправность и её признаки → порядок действий» для вагонов **81-717.5М/714.5М**.
- **Глава 3** — такая же таблица для вагонов **81-717.6/714.6** (БАРС-С, БУПТ, ВТР, SF-автоматы вместо А-автоматов).
- Отдельные пункты в конце глав 2 и 3: неисправности в цепях РУ и АЛС-АРС, отключение неисправного воздухораспределителя (ВР) и БУПТ.

## Общий порядок при неисправности

1. **Доложить ДЦХ** о характере неисправности и месте поезда — это всегда первый шаг (п. 3.1).
2. Устранять неисправность **в установленной последовательности**, не пропуская проверок (п. 3.2).
3. Если до станции доехать нельзя — остановиться по возможности на **благоприятном профиле пути** (п. 2.3).
4. Сделать запись в «Журнале технического состояния вагонов» и сообщить ТМИ на линейном пункте (пп. 3.3–3.4, 34).

Поезд с неисправностями, угрожающими безопасности движения, эксплуатировать **запрещено** (п. 2).

## Типовые ситуации и что в них важно

- **Потеря управления** (п. 4) и **переход на РУ** (п. 5): сначала затормозить поезд ПСТ, затем действовать по пунктам перехода. После перехода на РУ пассажиров высаживают на ближайшей станции (п. 31.16).
- **Отключение АРС**: порядок зависит от серии — 81-717.5М (пп. 6–7) или 81-717.6 с БАРС-С: резервные блоки (п. 8), режим УОС при неисправности ЭПВ (п. 9.1), режим КАХ от КРО или КРР (пп. 9.2–9.3). С отключёнными АРС вывод состава с пути оборота запрещён; исключение — перестановка на свободный путь по распоряжению ДЦХ (п. 10).
- **Наезд на препятствие** (п. 13): немедленно остановить поезд, доложить, затребовать снятие напряжения, осмотреть состав и путь, далее — по указанию ДЦХ.
- **Работы под составом или в тоннеле** (пп. 14–16): выходить только после доклада ДЦХ; снятие напряжения — по приказу, с повторением текста, проверкой отсутствия напряжения и установкой ПЗ в строгом порядке (жилет, диэлектрические перчатки, зажим на ходовой рельс, проверка указателем, скоба на контактный рельс, доклад).
- **Вспомогательный поезд** (пп. 22–28): кого вызывать (ПВС — при сходе, изломе, невозможности извлечь человека), как встретить вспомогательный поезд, сцепиться и вести соединённый поезд.
- **Высадка пассажиров на ближайшей станции** (п. 31) обязательна, в частности, при отключении АРС или автостопа, потере контроля дверей, отжатии башмаков токоприёмников, возгорании, самоходе, неустранимой утечке воздуха ТМ/НМ, отключении тормозов вагона.
- **Защиты РП и БВ** (пп. 32–33, 40): перечень случаев, когда восстанавливать защиту запрещено (в т. ч. при «Ход-1», со снятием напряжения, после повторного срабатывания); восстановление — не ранее чем через 2 минуты.
- **Падение пассажира на путь** (п. 39) и **закрепление поезда стояночными тормозами** по таблице уклонов (п. 41).

## Как читать таблицы глав 2 и 3

Признаки сгруппированы по системам: снятие напряжения с контактного рельса, потеря управления, цепи одного вагона, самоход, двери, вспомогательные цепи, пневматическое оборудование. Внутри группы — уточняющие признаки (например, «сработала защита» / «защита не сработала»). Действия выполняются **сверху вниз**; ссылки «действовать согласно п. …» ведут на другую строку той же таблицы.

## Главное запомнить

- Сначала доклад ДЦХ, затем действия по порядку инструкции.
- Порядок для 81-717.5М и 81-717.6 различается — проверяйте серию вагона.
- Любые работы с выходом на путь — только при снятом напряжении и установленном ПЗ.
- Сомнение в безопасности — пассажиров высадить, защиту не восстанавливать, следовать по указанию ДЦХ.
','published',0,'2026-11-28T16:13:53.000Z') ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status='published', ai_generated=0, updated_at=excluded.updated_at WHERE doc_materials.content IS NOT excluded.content OR doc_materials.status IS NOT 'published';
INSERT INTO doc_materials (document_id, kind, content, status, ai_generated, updated_at) VALUES (459,'summary','# Пневматическое оборудование вагонов 81-717.5/714.5

**Источник:** «Конспект: пневматическое оборудование вагонов 81-717.5/714.5» (папка «Пневматика» архива). Связанные материалы: «Метод. Пневмо 5М» (2019), «Нормы регулировки воздухораспределителя», видео раздела «Пневматическое оборудование». Полный текст с рисунками — во вкладке «Лекция».

> Источник «Procrun», упомянутый владельцем, в папке «Пневматика» архива не найден. Он помечен для уточнения и не заменён похожим документом.

**Зачем нужна тема.** Сжатый воздух на вагоне служит для торможения, работы дверей, привода силовых аппаратов и вспомогательных устройств. Машинист должен понимать, откуда берётся воздух, по каким магистралям он идёт, какие приборы им управляют и по каким признакам распознаётся неисправность.

## Из чего состоит пневматика вагона

Оборудование объединено в **пневматики** — группы приборов по назначению:

- **напорная** — производит сжатый воздух, охлаждает и очищает его от примесей, масла и влаги, накапливает и хранит;
- **тормозная** — все виды пневматического торможения и отпуска (командный орган — кран машиниста, исполнительный — воздухораспределитель, авторежим);
- **автостопная** — экстренное торможение с отключением тяги при проезде запрещающего сигнала;
- **дверная** — работа раздвижных дверей (ДВР, пневмодроссели, дверные цилиндры);
- **управления** — питание пневмоприводов силовых аппаратов;
- **вспомогательная** — звуковой сигнал, стеклоочистители, манометры.

## Пять воздушных магистралей

| Магистраль | Назначение | Рабочее давление |
|---|---|---|
| Напорная (НМ) | питает все остальные магистрали, объём около 420 л | 6,3–8,2 ат |
| Тормозная (ТМ) | управляет тормозом: от темпа и глубины разрядки зависит вид торможения | 4,8–5,2 ат (кран № 013) |
| Дверная (ДМ) | работа дверных цилиндров | 3,4–3,6 ат |
| Управления (МУ) | пневмоприводы ЛК, реверсора, ПКГ | 5,0–5,2 ат |
| Тормозных цилиндров (МТЦ) | создаёт тормозную силу | от 0 до 4,0 ат (ПСТ или экстренное торможение при полной загрузке) |

## Как связаны приборы: путь воздуха

1. **Мотор-компрессор ЭК-4Б** сжимает воздух и нагнетает его в главный резервуар.
2. Воздух проходит **фильтр, змеевик** (охлаждение) и **маслоотделитель**.
3. **Обратный клапан** не даёт воздуху уйти из главного резервуара после остановки компрессора.
4. **Главный резервуар (300 л)** питает потребителей, пока компрессор не работает. **Запасной резервуар** сохраняет воздух для тормозных цилиндров и магистрали управления при разрыве напорной магистрали.
5. **Регулятор давления АК-11Б** включает и отключает компрессор, удерживая в НМ 6,3–8,2 ат. **Предохранительный клапан Э-216** выпускает воздух при росте давления выше 9,0–9,2 ат (например, если неисправен регулятор и компрессор не останавливается).
6. Через **кран машиниста** и **воздухораспределитель** воздух идёт в тормозные цилиндры. **Тормозной цилиндр** превращает давление в силу нажатия колодок, **блок-тормоз** передаёт её на колесо.

## Кран машиниста усл. № 013

Командный прибор тормоза. Обеспечивает служебный темп разрядки ТМ около 0,3 ат/с (ступенчатое и полное служебное торможение), экстренный темп 0,8–1 ат/с, ступенчатый и ускоренный отпуск. В диктовке билетов он встречался как «0-13»; на промежуточных вагонах установлен кран № 013-1.

## Признаки неисправностей

- **Компрессор не отключается, давление НМ растёт** — неисправен регулятор давления; срабатывает предохранительный клапан.
- **Красная и чёрная стрелки двухстрелочного манометра НМ и ТМ совпадают, служебное торможение не действует** — в неуправляемой кабине ручка крана оставлена в 1-м положении при открытых кранах двойной тяги.
- **Тугой ход или нет фиксации ручки крана, утечка по стержню или в атмосферу** — неисправности самого крана машиниста.
- **Нет отпуска или торможения одного вагона** — проверяется воздухораспределитель; порядок отключения неисправного ВР — в Э2Е21Т (гл. 2, п. 11).

## Главное запомнить

- НМ питает всё, ТМ управляет тормозом, МТЦ создаёт тормозную силу.
- Давление в НМ держит регулятор АК-11Б, защищает от превышения клапан Э-216.
- Главный резервуар — запас воздуха для всех потребителей, запасной — для тормоза и управления при аварии НМ.
- Признаки по манометру помогают отличить неисправность прибора от ошибки положения крана в другой кабине.
','published',0,'2026-11-28T16:13:53.000Z') ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status='published', ai_generated=0, updated_at=excluded.updated_at WHERE doc_materials.content IS NOT excluded.content OR doc_materials.status IS NOT 'published';
UPDATE documents SET equipment='81-717.5М' WHERE id IN (189,318,346,175,517,459,473,332,648,290,457,523) AND equipment IS NOT '81-717.5М';
UPDATE documents SET equipment='81-717.6' WHERE id IN (17,34,38,360,53,61,63,51,31,491,16,286,638,272,304,362,493,540) AND equipment IS NOT '81-717.6';
UPDATE documents SET equipment='81-717.5М, 81-717.6' WHERE id IN (90,566,104,456,2) AND equipment IS NOT '81-717.5М, 81-717.6';
UPDATE videos SET subtopic='Воздухораспределитель' WHERE section='metro' AND id IN (23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,73,77,78,79) AND subtopic IS NOT 'Воздухораспределитель';
UPDATE videos SET subtopic='Кран машиниста 013' WHERE section='metro' AND id IN (46,47,48,49,50) AND subtopic IS NOT 'Кран машиниста 013';
UPDATE videos SET subtopic='Двери (ДВР)' WHERE section='metro' AND id IN (39,40,41,42,43) AND subtopic IS NOT 'Двери (ДВР)';
UPDATE videos SET subtopic='Редуктор 348' WHERE section='metro' AND id IN (65,80,81) AND subtopic IS NOT 'Редуктор 348';
UPDATE videos SET subtopic='Напорная пневматика' WHERE section='metro' AND id IN (17,53,55,62,64,74,75,76,82) AND subtopic IS NOT 'Напорная пневматика';
UPDATE videos SET subtopic='Авторежим' WHERE section='metro' AND id IN (54,63) AND subtopic IS NOT 'Авторежим';
UPDATE videos SET equipment='81-717.5М' WHERE section='metro' AND id IN (20,21,22,38,45,51,59,60,66,70,18,61,67,69,71,72,17,19,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,39,40,41,42,43,44,46,47,48,49,50,52,53,54,55,56,57,58,62,63,64,65,68,73,74,75,76,77,78,79,80,81,82,83) AND (equipment IS NULL OR equipment='');
UPDATE videos SET equipment='81-717.6' WHERE section='metro' AND id=2 AND (equipment IS NULL OR equipment='');
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (1,'metro',NULL,'Нормативные документы','ПТЭ, ИДП, ИСИ, ИФИ — основа правил движения и сигнализации.',NULL,0) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (1,'document',203);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (1,'document',261);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (1,'document',217);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (1,'document',503);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (2,'metro',NULL,'Действия при неисправностях','Инструкции Э1–Э4, технические бюллетени, памятки-ситуации Э2 и учебные «аварийные игры».',NULL,1) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',76);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',90);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',120);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',130);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',104);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',554);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',566);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',456);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'document',455);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',3);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',4);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',5);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',6);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',7);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',8);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',9);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',10);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',11);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',12);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',13);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',14);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',15);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (2,'video',16);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (21,'metro',2,'Местные инструкции (фотокопии)','Фотокопии местных инструкций и распоряжений.',NULL,2) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',527);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',524);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',530);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',525);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',522);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',531);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',536);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',521);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',539);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',538);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',535);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (21,'document',537);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (3,'metro',NULL,'Вагоны 81-717.5М/714.5М','Устройство и работа оборудования вагонов серии 81-717.5М.',NULL,3) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (31,'metro',3,'Электрическое оборудование',NULL,NULL,4) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'document',189);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'document',318);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'document',346);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'document',175);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'document',517);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'video',18);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'video',61);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'video',67);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'video',69);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'video',71);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (31,'video',72);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (32,'metro',3,'Пневматическое оборудование','Магистрали, напорная и тормозная пневматика, кран машиниста 013, воздухораспределитель, двери.','Procrun — в папке «Пневматика» архива не найден (есть: Конспект Пневматика, Метод. 5М Пневмо 2019, Нормы регулировки ВР). Нужен исходный файл от владельца.',5) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'document',459);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'document',473);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'document',332);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'document',648);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',17);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',19);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',23);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',24);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',25);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',26);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',27);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',28);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',29);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',30);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',31);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',32);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',33);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',34);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',35);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',36);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',37);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',39);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',40);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',41);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',42);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',43);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',44);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',46);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',47);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',48);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',49);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',50);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',52);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',53);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',54);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',55);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',56);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',57);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',58);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',62);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',63);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',64);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',65);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',68);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',73);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',74);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',75);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',76);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',77);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',78);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',79);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',80);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',81);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',82);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (32,'video',83);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (33,'metro',3,'Механическое оборудование',NULL,NULL,6) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'document',290);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',20);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',21);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',22);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',38);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',45);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',51);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',59);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',60);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',66);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (33,'video',70);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (34,'metro',3,'Общее устройство (фото)',NULL,NULL,7) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (34,'document',457);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (34,'document',523);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (4,'metro',NULL,'Вагоны 81-717.6/714.6','Особенности вагонов серии 81-717.6: БАРС-С, БУПТ, БУ ЦИК, двери.',NULL,8) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (4,'video',2);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (41,'metro',4,'БАРС-С',NULL,NULL,9) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (41,'document',17);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (42,'metro',4,'БУПТ',NULL,NULL,10) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (42,'document',34);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (42,'document',38);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (42,'document',360);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (42,'video',45);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (43,'metro',4,'Двери',NULL,NULL,11) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (43,'document',53);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (43,'document',61);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (43,'document',63);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (43,'document',51);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (44,'metro',4,'БУ ЦИК',NULL,NULL,12) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (44,'document',31);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (44,'document',491);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (44,'document',16);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (44,'document',286);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (44,'document',638);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (45,'metro',4,'Общее',NULL,NULL,13) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (45,'document',272);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (45,'document',304);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (45,'document',362);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (45,'document',493);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (45,'document',540);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (5,'metro',NULL,'АЛС-АРС',NULL,NULL,14) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (5,'document',2);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (5,'document',17);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (6,'metro',NULL,'Охрана труда и электробезопасность',NULL,NULL,15) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',450);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',451);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',46);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',247);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',412);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',425);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',395);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',374);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',389);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',458);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',144);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (6,'document',526);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (7,'metro',NULL,'Пожарная безопасность',NULL,NULL,16) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',231);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',454);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',242);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',487);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',452);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',453);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (7,'document',534);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (8,'metro',NULL,'ТРА станций','Техническо-распорядительные акты станций и депо.',NULL,17) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (8,'document',568);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (8,'document',596);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (8,'document',582);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (8,'document',624);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (8,'document',610);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (9,'metro',NULL,'Кадровые документы и режим',NULL,NULL,18) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (9,'document',528);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (9,'document',529);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (9,'document',532);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (9,'document',533);
INSERT INTO topics (id, section, parent_id, title, description, missing_sources, sort) VALUES (10,'metro',NULL,'Подготовка к экзамену','Билеты и ответы к ним.',NULL,19) ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, title=excluded.title, description=excluded.description, missing_sources=excluded.missing_sources, sort=excluded.sort WHERE topics.parent_id IS NOT excluded.parent_id OR topics.title IS NOT excluded.title OR topics.description IS NOT excluded.description OR topics.missing_sources IS NOT excluded.missing_sources OR topics.sort IS NOT excluded.sort;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) VALUES (10,'document',1);
DELETE FROM topic_items WHERE topic_id=2 AND kind='memo' AND item_id NOT IN (SELECT id FROM memos WHERE instr(ext_key,'E2:')=1);
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) SELECT 2,'memo',id FROM memos WHERE instr(ext_key,'E2:')=1;
INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) SELECT 10,'ticket',id FROM tickets;
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',90,'document',104,'Э2 и вопросы Э2.6');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',90,'document',566,'Технический бюллетень к Э2');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',76,'document',554,'Технический бюллетень к Э1');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',2,'document',17,'АЛС-АРС и БАРС-С');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',459,'document',332,'Конспект и методичка по пневматике');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',473,'document',459,'Печатная версия конспекта');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',459,'document',648,'Нормы регулировки ВР');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',247,'document',144,'Охрана труда и электробезопасность');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',487,'document',231,'Действия при пожаре и АСОТП «Игла»');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',242,'document',231,'Выписка из руководства «Игла»');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',34,'document',38,'БУПТ: описание и РЭ');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',31,'document',491,'БУ ЦИК и его ПО');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',360,'video',45,'Зубчатая муфта: документ и видео');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',272,'document',362,'Конспект 81-717.6 и отличия серии');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',459,'video',56,'Общая схема пневматики');
INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES ('document',459,'video',50,'Кран машиниста 013');
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "ГЛАВА 1. Общие обязанности работников метрополитена", "anchor": "глава-1-общие-обязанности-работников-метрополитена", "excerpt": "1.1. Работники метрополитена должны обеспечивать:\n\n- выполнение заданных объемов перевозок пассажиров при обеспечении безопасности движения;\n\n- эффективное использование технических средств.\n\n1.2. Каждый работник, связанный с движением поездов, несет по кругу своих должностных обязанностей личную ответственность за обеспечение безопасности движения и выполнение Инструкции по функционированию объектов инфраструктуры Екатеринбургского метрополитена.\n\nКонтроль за соблюдением настоящей Инструкции работниками метрополитена возлагается на руководителей соответствующих подразделений. …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4351) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 1. Сигналы", "anchor": "глава-1-сигналы", "excerpt": "1.1. Сигналы подразделяются на видимые и звуковые.\n\n1.2. Видимые сигналы выражаются цветом, формой, положением и числом сигнальных показаний, цифрами и буквами.\n\nДля подачи видимых сигналов служат сигнальные средства: светофоры, указатели АЛС (автоматической локомотивной сигнализации), щиты, фонари, ручные диски, диски, флаги, сигнальные указатели и сигнальные знаки.\n\nВидимые сигналы по времени их применения подразделяются на:\n\n- дневные, подаваемые в светлое время суток; для подачи таких сигналов служат щиты, диски, флаги; …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4353) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "Глава 1. ОБЩИЕ ПОЛОЖЕНИЯ", "anchor": "глава-1-общие-положения", "excerpt": "2.2. При возникновении неисправности на составе, выходящем на линию или необходимости выдачи резервного состава на линию (в этом случае резервный машинист получает у ДДЭ реверсивную рукоятку, фонарь и ключи для открытия торцевых дверей вагонов (без подписи в «Журнале дежурного по электродепо»)), резервный машинист, по указанию дежурного по электродепо, совместно с маневровым машинистом **немедленно** готовят резервный состав к выходу из электродепо:\n\n- маневровый машинист, с правой стороны состава (по выходу состава из электродепо) снимает передвижные электрические кабели (удочки) с вагонов, с одновременным снятием защитных ограждений токоприемников. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4355) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "1 общие требования", "anchor": "1-общие-требования", "excerpt": "1.5 Запрещается выпускать из электродепо электроподвижной состав, у которого имеется хотя бы одна из следующих неисправностей:\n\n- отключен тормозной воздухораспределитель или неисправен авторежим;\n\n- неисправность концевого или разобщительного крана;\n\n- неисправность крана машиниста;\n\n- неисправность стоп-крана;\n\n- неисправность УАВА или срывного клапана;\n\n- неисправность ЭПК;\n\n- неисправность системы безопасности АВУ-045 или ПВУ-2;\n\n- неисправность тормозного цилиндра или блок-тормоза;\n\n- неисправность соединительного рукава;\n\n- неисправность трубопровода или воздушного резервуара;\n\n- неисправность крана экстренного торможения; …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4356) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 582, "title": "1.3 Границы станции:", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути соединительной ветви - выходной светофор Е1М.\n\nПо II главному пути соединительной ветви - выходной светофор Е2 М.", "how": "clause", "doc_code": "ТРА Депо", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4357) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Комбинированная автосцепка", "anchor": "комбинированная-автосцепка", "excerpt": "![](img/answers_039.jpg)\n\n##### Рис. Автосцепка\n\nКаждый вагон оборудован двумя комплектами комбинированной автосцепки, которые осуществляют механическую сцепку вагонов, соединение воздушных магистралей и электрических цепей вагонов.На вагонах всех модификаций применяется комбинированная автосцепка жесткого типа.\n\nПри вписывании в кривые автосцепка способна перемещаться в горизонтальной плоскости (поперек пути) до 22º (по 11º в каждую сторону), а в вертикальной плоскости до 2,5º. Конструкция автосцепки обеспечивает возможность поворота ее в горизонтальной плоскости на угол до 13º.\n\nДопускается сцеп при несоосности головок по вертикали не более 30 мм. Составные элементы автосцепки: …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4359) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "7.8 Работа схемы управления в тормозном режиме.", "anchor": "7-8-работа-схемы-управления-в-тормозном-режиме", "excerpt": "", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4360) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "1. при нахождении поезда на станции:", "anchor": "1-при-нахождении-поезда-на-станции", "excerpt": "1.1. открыть двери вагонов для высадки пассажиров;\n\n1.2. сделать объявление пассажирам: «Пассажиров прошу выйти из вагонов и покинуть станцию»;\n\n1.3. доложить поездному диспетчеру;\n\n1.4. затребовать снятие напряжения с контактного рельса;\n\n1.5. привести кабину управления в нерабочее состояние, затормозить головной вагон стояночным тормозом;\n\n1.6. при условии отсутствия угрозы жизни и здоровью принять меры по тушению пожара в начальной стадии первичными средствами пожаротушения.", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4361) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Контактный рельс", "anchor": "контактный-рельс", "excerpt": "3.19. Контактный рельс должен обеспечивать бесперебойный токосъем при установленных скоростях движения в любых атмосферных условиях.\n\n3.20. Возвышение рабочей поверхности контактного рельса над уровнем головок ходовых рельсов должно быть 160 мм.\n\nДля конструкций пути с виброзащитным основанием возвышение рабочей поверхности контактного рельса над уровнем головок ходовых рельсов, а также расстояние до внутренней грани головки ближайшего ходового рельса устанавливается *управлением метрополитена*.\n\nРасстояние от оси контактного рельса до внутренней грани головки ближайшего ходового рельса должно быть 690 мм. …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4362) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "ГЛАВА 1. Движение электроподвижного состава", "anchor": "глава-1-движение-электроподвижного-состава", "excerpt": "1.1. Движение поездов на линии производится:\n\n- – при выключенной автоблокировке –– по показаниям указателя АЛС и показаниям светофоров полуавтоматического действия, отключенные светофоры автоматического действия проследуются безостановочно по показаниям указателя АЛС;\n\n- – при включенной автоблокировке –– по показаниям указателя АЛС, показаниям светофоров полуавтоматического и автоматического действия.\n\n1.2. При показании на указателе АЛС «0» машинист обязан:\n\n- остановить подвижной состав;\n\n- если в течение 30 секунд стоянки показание указателя АЛС не изменится на разрешающее — сообщить поездному диспетчеру; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4363) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 2. Постоянные сигналы", "anchor": "глава-2-постоянные-сигналы", "excerpt": "**Главное в разделе:**\n\n- — входные, разрешающие или запрещающие поезду следовать с перегона на станцию; (п. 2.2)\n- — выходные, разрешающие или запрещающие поезду отправиться со станции на перегон; (п. 2.2)\n- — проходные, разрешающие или запрещающие поезду проследовать с одного блок-участка на другой; (п. 2.2)\n- — маневровые, разрешающие или запрещающие выполнение маневров; (п. 2.2)\n- Допускается применение указателей других конструктивных исполнений. (п. 2.6)\n- — цифровое показание — «Разрешается движение со скоростью, не превышающей указанную сигнальным показанием»; (п. 2.7)\n\n2.1. Постоянные сигналы подаются светофорами и указателями АЛС в кабинах управления электроподвижным составом.", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4364) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "2. порядок действий машиниста электропоезда при приемке подвижного состава без подачи высокого напряжения", "anchor": "2-порядок-действий-машиниста-электропоезда-при-приемке-подви", "excerpt": "**Главное в разделе:**\n\n- Выходит, из кабины управления хвостового вагона и следует через торцевые двери по салонам вагонов в кабину управления головного вагона. (п. 3)\n- - положение АВ в вагонах серии 81-717.5М(в промежуточных вагонах должны быть отключены А10, А54, остальные включены); (п. 4)\n- - положение АВ в вагонах серии 81-717.6 (в промежуточных вагонах должны быть отключены SF-7 и SF-54, остальные включены); (п. 4)\n- - на вагоне серии 81-717.6 необходимо активировать БУ-ЦИК, нажатием на кнопку «УСТАНОВКА В НАЧАЛО». (п. 2) …", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4365) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "3.При возникновении неисправности и определении ее характера на подвижном составе машинист обязан:", "anchor": "3-при-возникновении-неисправности-и-определении-ее-характера", "excerpt": "3.1. Немедленно доложить (по поездной радиосвязи, тоннельной связи) ДЦХ о характере неисправности и месте нахождения поезда (состава);\n\n3.2. Соблюдая последовательность, приступить к устранению неисправности;\n\n3.3. Сделать запись о неисправности в «Журнале технического состояния вагонов»;\n\n3.4. По прибытию на линейный пункт сообщить дежурному машинисту-инструктору (далее -ТМИ) о неисправности.\n\n3.5. При неисправности электрической схемы на «Ход» (не сбор схемы,) головного или хвостового вагона, машинист обязан затребовать у ДЦХ оборот состава по 3-му станционному пути станции «Проспект космонавтов» или по 4-му станционному пути станции «Ботаническая». …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4366) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "1 общие требования", "anchor": "1-общие-требования", "excerpt": "2.1 Опробование автоматических пневматических тормозов производится **с** целью проверки обеспечения поезда исправно действующими тормозами, полного включения воздушной магистрали в тормоз­ную сеть поезда, прохождения воздуха по всей длине тормозной магистрали.\n\n2.2 Опробование автоматических пневматических тормозов производится ремонтным персоналом в электродепо, машинистами электропоездов в электродепо и на линии.\n\n2.3 Для проверки исправности действия автоматических тормозов на электроподвижном составе установлено три вида опробования**:** полное, сокращённое и в движении. …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4367) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 610, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "**Со стороны станции “Уралмаш”**\n\nПо четному пути - входной светофор КС108.\n\nПо нечетному пути - выходной светофор 101.\n\n**Со стороны станции “Электродепо Калиновское”**\n\nПо четному пути - входной светофор КС4.\n\nПо нечетному пути - входной светофор КС3.", "how": "clause", "doc_code": "ТРА Проспект Космонавтов", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4368) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 318, "title": "26. Расположение электрооборудования под кузовом вагона", "anchor": "26-расположение-электрооборудования-под-кузовом-вагона", "excerpt": "![](img/met_app_061.jpg)\n\n**1** — Ящик с БВ\n\n**2** — ЭКГ-39 (групповой реостатный контроллер)\n\n**3** — ПКГ-761 (групповой переключатель положений ПСП-ПМТ)\n\n**4** — ПР-772 (электропневматический реверсор)\n\n**5** — Ящик ЛК-761 (линейные контакторы)\n\n**6** — ИШ-15 (индуктивный шунт)\n\n**7** — Ящик с контакторами ЯК-37 (КШ-1, КШ-2, КСБ-1, КСБ-2, КПП, ТР1, РРП2)\n\n**8** — РТ-300 (тиристорный регулятор)\n\n**9** — Ящик с реле ЯР-27 (РР, РД, РВ-3, РТ-2, КО, РКТТ, РВО)\n\n**10** — ДИП\n\n**11** — Ящик с сопротивлениями БОР-4 (демпферные сопротивления)\n\n**12** — Ящик с предохранителями ЯП-57 (ГП, предохранитель вспомогательных цепей)\n\n**13** — ГВ-10Ж …", "how": "kw", "doc_code": "Метод. Аппараты 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4369) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 459, "title": "Предохранительный клапан", "anchor": "предохранительный-клапан", "excerpt": "Предохранительный клапан типа Э-216 предназначен для выпуска избыточного воздуха в случае повышения давления в напорной магистрали свыше 9,0 ÷ 9,2 *АТ*. Это может происходить из-за неисправности регулятора давления, в том случае если мотор-компрессор работает без остановки.\n\n![](img/pnev_015.png)\n\nПредохранительный клапан устанавливается после главного резервуара на отводе от трубопровода напорной магистрали.", "how": "kw", "doc_code": "Конспект Пневматика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4371) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "5. при вынужденной остановке на перегоне и невозможности продолжать движение:", "anchor": "5-при-вынужденной-остановке-на-перегоне-и-невозможности-прод", "excerpt": "5.1. доложить поездному диспетчеру с указанием № маршрута, пути, пикета, номера вагона, фамилии машиниста;\n\n5.2. затребовать снятие напряжения с контактного рельса и включение освещения в тоннеле;\n\n5.3. дать объявление: «Внимание! Внимание! Говорит машинист поезда! Поезд дальше не пойдет, соблюдайте спокойствие, не выходите из вагонов, в тоннеле высокое напряжение. Выход из вагонов будет после снятия напряжения»;\n\n5.4. затормозить состав экстренным торможением, оставив рукоятку крана машиниста в пятом положении, головной вагон — стояночным тормозом;\n\n5.5. получить указание от поездного диспетчера о направлении эвакуации;\n\n5.6. …", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4372) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Сигналы", "anchor": "сигналы", "excerpt": "6.1. Сигналы служат для обеспечения безопасности движения, а также для четкой организации движения поездов и маневровой работы. Сигнал является приказом и подлежит безусловному выполнению.\n\n6.2. В сигнализации, связанной с движением поездов, применяются следующие основные сигнальные цвета:\n\n- зеленый, разрешающий движение с установленной скоростью;\n\n- желтый, разрешающий движение и требующий уменьшение скорости;\n\n- синий, разрешающий движение, не превышая скорости, допускаемой сигнальным показанием указателя АЛС;\n\n- красный, требующий остановки.\n\nВ сигнализации при маневровой работе применяются следующие сигнальные цвета:\n\n- лунно-белый, разрешающий маневровые передвижения; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4373) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "ГЛАВА 1. Движение электроподвижного состава", "anchor": "глава-1-движение-электроподвижного-состава", "excerpt": "1.3. На линиях, где основным средством сигнализации при движении поездов является АЛС-АРС и оборудованных устройствами ограничения скорости при неисправности поездных устройств АЛС-АРС машинист обязан:\n\n- остановить подвижной состав;\n\n- доложить о неисправности поездному диспетчеру;\n\n- дать заявку на включение автоблокировки;\n\n- дать заявку на следование в электродепо;\n\n- – отключить поездные устройства АЛС-АРС электроподвижного состава;\n\n- после получения уведомления от поездного диспетчера о включении автоблокировки продолжить движение до первого попутного включенного светофора с разрешающим показанием со скоростью не более 20 км/ч; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4374) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Пригласительный сигнал", "anchor": "пригласительный-сигнал", "excerpt": "2.9. Пригласительный сигнал — один лунно-белый мигающий огонь — разрешает поезду после остановки проследовать светофор с запрещающим показанием (красный огонь, погасшие огни, непонятное показание) со скоростью не более 20 км/ч до появления разрешающего показания на указателе АЛС, а поезду при неисправных или отключенных устройствах АЛС-АРС – до следующего светофора.\n\nПри маневрах пригласительный сигнал разрешает проследовать светофор с запрещающим показанием со скоростью не более 20 км/ч до следующего светофора или до конца маневрового маршрута, определяемого *техническо-распорядительным актом* станции.\n\n2.10. …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4375) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "6. Порядок отключения устройств АРС на вагонах 81-717.5М:", "anchor": "6-порядок-отключения-устройств-арс-на-вагонах-81-717-5м", "excerpt": "6.1. Затормозить поезд (состав) ПСТ;\n\n6.2. Перекрыть кран ЭПВ, выключить тумблерАРС;\n\n6.3. Выключить РЦ АРС. По звуковому сигналу убедиться во включении УКОС;\n\n6.4. Убедиться в закрытии дверей поезда;\n\n6.5. Нажать педаль безопасности;\n\n6.6. Отпустить пневматические тормоза, привести поезд (состав) в движение;\n\n6.7Затребовать размен состава у ДЦХ, на ближайшей станции произвести высадку пассажиров.\n\n**7.** Во всех случаях отключения устройств АРС на вагонах серии 81-717.5М и отсутствии звукового сигнала, информирующего о включении УКОС и готовности его к работе, проверить положение соответствующего автоматического выключателя в кабине управления. При неисправности УКОС, отключить его. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4377) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "1 общие требования", "anchor": "1-общие-требования", "excerpt": "2.7 При сцеплении неисправного поезда со вспомогательным, сокращённое опробование тормозов соединённого поезда производится из соседних кабин управления соединённых состав:\n\n- машинист неисправного поезда (состава) открывает исправные концевые краны тормозной и напорной магистрали;\n\n- машинист вспомогательного поезда открывает краны двойной тяги (разобщительный кран) и заряжает тормозную магистраль соединённого поезда. На неисправном составе краны двойной тяги не открываются;\n\n- машинист вспомогательного поезда производит полное служебное торможение и отпуск по сигналу машиниста неисправного состава, находящегося в кабине управления своего состава; …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4378) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 610, "title": "1.8 Сведения о светофорах в границах станции", "anchor": "1-8-сведения-о-светофорах-в-границах-станции", "excerpt": "| № светофора | № пути, пикет | Расположение светофора (слева или справа по ходу) | Способ управления | Назначение светофора | Обору-дован авто-стопом |\n|---|---|---|---|---|---|\n| 1 | 2 | 3 | 4 | 5 | 6 |\n| КС108 | II главный ПК 146+47 | справа | полуавтом. | входной | Нет |\n| ОП | II главный ПК 146-47 | справа | постоянно горящий красный | сигнал опасности | Нет |\n| КС110 | II главный ПК 149+10 | справа | полуавтом. | маневровый | Нет |\n| Е | 2 станционный ПК 149+84 | слева | полуавтом. | маневровый | Нет |\n| 101 | I главный ПК 147+85 | справа | автоматич. | выходной | Нет |\n| Д | I главный ПК 149+10 | слева | полуавтом. | маневровый | Нет | …", "how": "clause", "doc_code": "ТРА Проспект Космонавтов", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4379) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "8.1.1 Работа источника питания ДИП", "anchor": "8-1-1-работа-источника-питания-дип", "excerpt": "Источник питания ДИП является статическим инвертором преобразующим напряжение контактной сети 750 В в постоянное стабилизированное напряжение 80 В. От блока ДИП напряжением 80 В питаются низковольтные вспомогательные цепи и цепи управления, осуществляется подзаряд аккумуляторной батареи, подается питание 80 В на включение ламп освещения салона.\n\nИсточник питания ДИП подключается к контактному рельсу электромагнитным контактором КИ.\n\nИсточники питания ДИП на составе управляются тумблером ВБП, расположенном в первом блоке пульта управления. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4380) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 290, "title": "Передаточное число рычажно-тормозной передачи", "anchor": "передаточное-число-рычажно-тормозной-передачи", "excerpt": "Рычажно-тормозная передача характеризуется передаточным числом, которое показывает, во сколько раз суммарное нажатие тормозных колодок узла больше усилия  на штоке тормозного цилиндра или во сколько раз  выход штока тормозного цилиндра больше среднего зазора между одной колодкой и колесом. Передаточное число зависит от соотношения длин плеч рычагов, составляющих рычажно-тормозную передачу. На вагонах метрополитена передаточное число одного узла (от тормозного цилиндра к двум колодкам) составляет 6,56. Согласно существующим нормам выход штоков тормозных цилиндров должен быть 50 - 55 мм, но не более 65 мм в эксплуатации. Следовательно, зазор между колодкой и колесом в первом случае составит …", "how": "kw", "doc_code": "Конспект Механика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4381) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Кран машиниста усл.№ 013", "anchor": "кран-машиниста-усл-013", "excerpt": "Предназначен для управления пневматическими тормозами путем изменения давления воздуха в ТМ.\n\n**Кран машиниста усл. №013**\n\nКран машиниста усл. №013 применяется на поездах метрополитена, начиная с модели 81-717. Разработан в 1980-х годах. По принципу действия он относится к прямодействующим приборам, а по конструкции к клапанно-диафрагменным.\n\n**Устройство.** Кран 013 устанавливается в головном вагоне и состоит из крана управления, разобщительного устройства и реле давления. Кроме того на головные вагоны установлен электро-пневматический вентиль АРС и разобщительный 3-х ходовой кран. На промежуточные вагоны установлены краны № 013-1, которые состоят из крана управления и реле давления. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true, "note": "«0-13» из диктовки — это кран машиниста усл. № 013 (на промежуточных вагонах — кран № 013-1); название сверено с конспектом пневматики."}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4382) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "5. действия машиниста электропоезда при срабатывании системы «игла» на пожар при работе на линии", "anchor": "5-действия-машиниста-электропоезда-при-срабатывании-системы-", "excerpt": "**Главное в разделе:**\n\n- При сообщении АСОТП «Игла» о пожаре в контролируемом отсеке машинист ОБЯЗАН: (п. 5.3)\n- - после остановки поезда на станции немедленно открыть двери вагонов для высадки пассажиров; (п. 5.3)\n- При автоматическом тушении пожара АСОТП «Игла» (сработал огнетушитель в контролируемом отсеке), машинист ОБЯЗАН: (п. 5.3.1)\n- При отсутствии признаков пожара (срабатывание огнетушителя в отсеке не происходило, отсутствуют дым, запах гари или нагретого металла, огонь, тление и т.п.) машинист ОБЯЗАН: (п. 5.3.2)\n- - дальнейшее следование поезда допускается с пассажирами до станции «Проспект Космонавтов», далее в депо. (п. 5.3.2) …", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4383) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Автоматическая локомотивная сигнализация с автоматическим регулированием скорости (алс-арс)", "anchor": "автоматическая-локомотивная-сигнализация-с-автоматическим-ре", "excerpt": "6.12. Автоматическая локомотивная сигнализация с автоматическим регулированием скорости должна обеспечивать:\n\n- передачу в рельсовые цепи и на поездные устройства сигнальных команд о предельно допускаемой скорости движения в зависимости от занятости или свободности впереди лежащих участков пути, готовности или неготовности маршрута;\n\n- сигнальное показание в кабине управления подвижным составом о предельно допускаемой скорости или запрещающее движение и требующее остановки;\n\n- непрерывный контроль за соблюдением допускаемой скорости и автоматическое торможение при превышении подвижным составом этой скорости; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4384) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "ГЛАВА 1. Движение электроподвижного состава", "anchor": "глава-1-движение-электроподвижного-состава", "excerpt": "1.6. Следование поезда с неисправными или отключенными устройствами АЛС-АРС допускается:\n\n- – при включенных огнях светофоров автоматического действия со скоростью не более 35 км/ч под контролем устройства ограничения скорости, а при неисправности устройства ограничения скорости со скоростью не более 20 км/ч;\n\n- – при включенных огнях светофоров автоматического действия со скоростью не более 35 км/ч под управлением локомотивной бригадой.\n\n1.7. При включенной автоблокировке и запрещающем показании (один красный огонь, погасшие огни, непонятное показание) светофора автоматического действия машинист обязан:\n\n- остановить подвижной состав; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4385) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Светофоры ограждения", "anchor": "светофоры-ограждения", "excerpt": "2.11. Светофоры ограждения, устанавливаются перед металлоконструкциями в правильном и в неправильном направлении.\n\nСветофоры ограждения, устанавливаемые перед металлоконструкциями в правильном направлении подают сигнал:\n\n- один красный огонь — «Стой! Запрещается проезжать сигнал» (рис 2.16). Нормально сигнальные огни таких светофоров не горят и в этом положении светофоры сигнального значения не имеют.\n\nСветофоры ограждения, устанавливаемые перед металлоконструкциями в неправильном направлении подают сигналы:\n\n- один желтый огонь — «Разрешается движение, металлоконструкция находится в исправном состоянии» (рис 2.17);\n\n- один красный огонь — «Стой! Запрещается проезжать сигнал» (рис 2.18). …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4386) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "6.обязанности машиниста при выезде из электродепо", "anchor": "6-обязанности-машиниста-при-выезде-из-электродепо", "excerpt": "1.  Перед выездом из электродепо, машинист обязан убедиться в том, что передвижные кабели с токоприемников сняты, за исключением вагона, которым выводится состав, трап и ограждения токоприемников находятся вне габарита ЭПС, на рельсах нет посторонних предметов, рукав воздушной деповской магистрали отсоединен от напорной магистрали головного вагона.\n\nМашинист закрывает двери в кабину управления на замок. Приводит кабину управления в рабочее состояние (тумблеры «Блок питания» (ИП), «Освещение салона» и «МК» не включает). Открывает форточку в кабине управления. Закрывает раздвижные двери состава.\n\n2. …", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4387) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "8.1. Переключения полукомплектов головных блоков БАРС (индикация «БАРС1»)", "anchor": "8-1-переключения-полукомплектов-головных-блоков-барс-индикац", "excerpt": "Переключение первого полукомплекта на второй полукомплект БАРС-С происходит автоматически.\n\nВ случае, если автоматический переход не осуществился, необходимо:\n\n- остановить поезд;\n\n- затормозить состав ПСТ, перекрыть кран ЭПВ;\n\n- отключить переключатель «АРС» на 3-5 секунд;\n\n- включить переключатель «АРС», нажать КБ;\n\n- открыть кран ЭПВ;\n\n- отпустить пневмотормоза, продолжить работу.", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4388) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "3 опробование автотормозов в движении", "anchor": "3-опробование-автотормозов-в-движении", "excerpt": "3.1 Опробование автотормозов в движении производится машинистом в следующих случаях:\n\n- после выезда из электродепо на линию;\n\n- после выезда из отстоя на линии;\n\n- перед заходом в электродепо с линии;\n\n- после сцепления со вспомогательным поездом,\n\n- после начала движения при управлении не из головной кабины;\n\n- после стоянки 20 минут и более.\n\n3.2 Порядок опробования автотормозов в движении.\n\n3.2.1 Опробование автотормозов производится из обеих кабин управления следующим порядком:\n\n- скорость перед началом торможения должна быть не менее 50 км/ч; …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4389) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 610, "title": "2.5 Порядок приема и отправления поездов (составов), следующих в неправильном направлении или с закрытого пути перегона", "anchor": "2-5-порядок-приема-и-отправления-поездов-составов-следующих-", "excerpt": "**2.5.2 Порядок отправления электропоезда (состава), следующего в неправильном направлении или на закрытый путь перегона**\n\nОтправление электропоезда **со II главного пути в неправильном направлении** допускается по приказу поездного диспетчера с закрытием соответствующего участка II главного пути.\n\nДо получения приказа поездного диспетчера на отправление электропоезда *дежурный станционного поста централизации* ***(распоряжение от 17.08.2015 №83)*** обязан:\n\n- установить сигнал остановки в торце пассажирской платформы со стороны светофора КС110, …", "how": "clause", "doc_code": "ТРА Проспект Космонавтов", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4390) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Резервная схема управления", "anchor": "резервная-схема-управления", "excerpt": "Схемой резервного управления вагоном или электропоездом следует пользоваться во всех случаях потери управления из головной кабины от контроллера машиниста, при потере управления дверьми на нормальной схеме, но при этом следует убедиться:\n\n1. во включенном положении автоматика А54 и ВУ;\n\n2. во включенном состоянии контактов УАВА;\n\n3. в отсутствии воздуха в ТЦ;\n\n4. в наличии высокого напряжения;\n\n5. в закрытом положении дверей;\n\n6. во включенном состоянии АРС;\n\n7. в наличии низкого напряжения (по вольтметру).\n\nЕсли все семь условий выполняются, а электрические цепи не работают, следует перейти на резервное управление. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4391) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Пневмопривод электроконтактной коробки (экк)", "anchor": "пневмопривод-электроконтактной-коробки-экк", "excerpt": "Пневмопривод электроконтактной коробки предназначен для соединения низковольтных электрических цепей смежных вагонов после их сцепления. Он установлен на номерных вагонах, размещается на автосцепках и питается сжатым воздухом НМ.\n\n![](img/answers_009.png)\n\nПневмопривод состоит из следующих      элементов: 2-х ходовой разобщительный кран;\n\n- 4-х ходовой кран управления пневмоцилиндром;\n\n- две резинотканевые трубки; пневмоцилиндр с поршнем и штоком.\n\nУправление работой пневмопривода ЭКК осуществляет 4-х ходовой кран, при условии открытого 2-х ходового крана на трубопроводе, соединяющем 4-х ходовой кран ЭКК с НМ …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4393) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Сигналы", "anchor": "сигналы", "excerpt": "6.1. Сигналы служат для обеспечения безопасности движения, а также для четкой организации движения поездов и маневровой работы. Сигнал является приказом и подлежит безусловному выполнению.\n\n6.2. В сигнализации, связанной с движением поездов, применяются следующие основные сигнальные цвета:\n\n- зеленый, разрешающий движение с установленной скоростью;\n\n- желтый, разрешающий движение и требующий уменьшение скорости;\n\n- синий, разрешающий движение, не превышая скорости, допускаемой сигнальным показанием указателя АЛС;\n\n- красный, требующий остановки.\n\nВ сигнализации при маневровой работе применяются следующие сигнальные цвета:\n\n- лунно-белый, разрешающий маневровые передвижения; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4395) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "ГЛАВА 1. Движение электроподвижного состава", "anchor": "глава-1-движение-электроподвижного-состава", "excerpt": "1.3. На линиях, где основным средством сигнализации при движении поездов является АЛС-АРС и оборудованных устройствами ограничения скорости при неисправности поездных устройств АЛС-АРС машинист обязан:\n\n- остановить подвижной состав;\n\n- доложить о неисправности поездному диспетчеру;\n\n- дать заявку на включение автоблокировки;\n\n- дать заявку на следование в электродепо;\n\n- – отключить поездные устройства АЛС-АРС электроподвижного состава;\n\n- после получения уведомления от поездного диспетчера о включении автоблокировки продолжить движение до первого попутного включенного светофора с разрешающим показанием со скоростью не более 20 км/ч; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4396) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Пригласительный сигнал", "anchor": "пригласительный-сигнал", "excerpt": "2.9. Пригласительный сигнал — один лунно-белый мигающий огонь — разрешает поезду после остановки проследовать светофор с запрещающим показанием (красный огонь, погасшие огни, непонятное показание) со скоростью не более 20 км/ч до появления разрешающего показания на указателе АЛС, а поезду при неисправных или отключенных устройствах АЛС-АРС – до следующего светофора.\n\nПри маневрах пригласительный сигнал разрешает проследовать светофор с запрещающим показанием со скоростью не более 20 км/ч до следующего светофора или до конца маневрового маршрута, определяемого *техническо-распорядительным актом* станции.\n\n2.10. …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4397) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "6. Порядок отключения устройств АРС на вагонах 81-717.5М:", "anchor": "6-порядок-отключения-устройств-арс-на-вагонах-81-717-5м", "excerpt": "6.1. Затормозить поезд (состав) ПСТ;\n\n6.2. Перекрыть кран ЭПВ, выключить тумблерАРС;\n\n6.3. Выключить РЦ АРС. По звуковому сигналу убедиться во включении УКОС;\n\n6.4. Убедиться в закрытии дверей поезда;\n\n6.5. Нажать педаль безопасности;\n\n6.6. Отпустить пневматические тормоза, привести поезд (состав) в движение;\n\n6.7Затребовать размен состава у ДЦХ, на ближайшей станции произвести высадку пассажиров.\n\n**7.** Во всех случаях отключения устройств АРС на вагонах серии 81-717.5М и отсутствии звукового сигнала, информирующего о включении УКОС и готовности его к работе, проверить положение соответствующего автоматического выключателя в кабине управления. При неисправности УКОС, отключить его. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4399) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "1 общие требования", "anchor": "1-общие-требования", "excerpt": "2.7 При сцеплении неисправного поезда со вспомогательным, сокращённое опробование тормозов соединённого поезда производится из соседних кабин управления соединённых состав:\n\n- машинист неисправного поезда (состава) открывает исправные концевые краны тормозной и напорной магистрали;\n\n- машинист вспомогательного поезда открывает краны двойной тяги (разобщительный кран) и заряжает тормозную магистраль соединённого поезда. На неисправном составе краны двойной тяги не открываются;\n\n- машинист вспомогательного поезда производит полное служебное торможение и отпуск по сигналу машиниста неисправного состава, находящегося в кабине управления своего состава; …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4400) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 610, "title": "1.8 Сведения о светофорах в границах станции", "anchor": "1-8-сведения-о-светофорах-в-границах-станции", "excerpt": "| № светофора | № пути, пикет | Расположение светофора (слева или справа по ходу) | Способ управления | Назначение светофора | Обору-дован авто-стопом |\n|---|---|---|---|---|---|\n| 1 | 2 | 3 | 4 | 5 | 6 |\n| КС108 | II главный ПК 146+47 | справа | полуавтом. | входной | Нет |\n| ОП | II главный ПК 146-47 | справа | постоянно горящий красный | сигнал опасности | Нет |\n| КС110 | II главный ПК 149+10 | справа | полуавтом. | маневровый | Нет |\n| Е | 2 станционный ПК 149+84 | слева | полуавтом. | маневровый | Нет |\n| 101 | I главный ПК 147+85 | справа | автоматич. | выходной | Нет |\n| Д | I главный ПК 149+10 | слева | полуавтом. | маневровый | Нет | …", "how": "clause", "doc_code": "ТРА Проспект Космонавтов", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4401) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "8.1.1 Работа источника питания ДИП", "anchor": "8-1-1-работа-источника-питания-дип", "excerpt": "Источник питания ДИП является статическим инвертором преобразующим напряжение контактной сети 750 В в постоянное стабилизированное напряжение 80 В. От блока ДИП напряжением 80 В питаются низковольтные вспомогательные цепи и цепи управления, осуществляется подзаряд аккумуляторной батареи, подается питание 80 В на включение ламп освещения салона.\n\nИсточник питания ДИП подключается к контактному рельсу электромагнитным контактором КИ.\n\nИсточники питания ДИП на составе управляются тумблером ВБП, расположенном в первом блоке пульта управления. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4402) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 290, "title": "Передаточное число рычажно-тормозной передачи", "anchor": "передаточное-число-рычажно-тормозной-передачи", "excerpt": "Рычажно-тормозная передача характеризуется передаточным числом, которое показывает, во сколько раз суммарное нажатие тормозных колодок узла больше усилия  на штоке тормозного цилиндра или во сколько раз  выход штока тормозного цилиндра больше среднего зазора между одной колодкой и колесом. Передаточное число зависит от соотношения длин плеч рычагов, составляющих рычажно-тормозную передачу. На вагонах метрополитена передаточное число одного узла (от тормозного цилиндра к двум колодкам) составляет 6,56. Согласно существующим нормам выход штоков тормозных цилиндров должен быть 50 - 55 мм, но не более 65 мм в эксплуатации. Следовательно, зазор между колодкой и колесом в первом случае составит …", "how": "kw", "doc_code": "Конспект Механика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4403) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Кран машиниста усл.№ 013", "anchor": "кран-машиниста-усл-013", "excerpt": "Предназначен для управления пневматическими тормозами путем изменения давления воздуха в ТМ.\n\n**Кран машиниста усл. №013**\n\nКран машиниста усл. №013 применяется на поездах метрополитена, начиная с модели 81-717. Разработан в 1980-х годах. По принципу действия он относится к прямодействующим приборам, а по конструкции к клапанно-диафрагменным.\n\n**Устройство.** Кран 013 устанавливается в головном вагоне и состоит из крана управления, разобщительного устройства и реле давления. Кроме того на головные вагоны установлен электро-пневматический вентиль АРС и разобщительный 3-х ходовой кран. На промежуточные вагоны установлены краны № 013-1, которые состоят из крана управления и реле давления. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true, "note": "«0-13» из диктовки — это кран машиниста усл. № 013 (на промежуточных вагонах — кран № 013-1); название сверено с конспектом пневматики."}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4404) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "5. действия машиниста электропоезда при срабатывании системы «игла» на пожар при работе на линии", "anchor": "5-действия-машиниста-электропоезда-при-срабатывании-системы-", "excerpt": "**Главное в разделе:**\n\n- При сообщении АСОТП «Игла» о пожаре в контролируемом отсеке машинист ОБЯЗАН: (п. 5.3)\n- - после остановки поезда на станции немедленно открыть двери вагонов для высадки пассажиров; (п. 5.3)\n- При автоматическом тушении пожара АСОТП «Игла» (сработал огнетушитель в контролируемом отсеке), машинист ОБЯЗАН: (п. 5.3.1)\n- При отсутствии признаков пожара (срабатывание огнетушителя в отсеке не происходило, отсутствуют дым, запах гари или нагретого металла, огонь, тление и т.п.) машинист ОБЯЗАН: (п. 5.3.2)\n- - дальнейшее следование поезда допускается с пассажирами до станции «Проспект Космонавтов», далее в депо. (п. 5.3.2) …", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4405) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "ГЛАВА 12. Колесные пары подвижного состава", "anchor": "глава-12-колесные-пары-подвижного-состава", "excerpt": "12.1. Требования к колесным парам электроподвижного состава устанавливаются *управлением метрополитена*.\n\n12.2. Запрещается выпускать в эксплуатацию электроподвижной состав при наличии хотя бы одного из следующих износов и повреждений колесных пар:\n\n- трещина или электроподжег в любой части оси колесной пары;\n\n- равномерный прокат по кругу катания для цельнокатанных колесных пар более 5 мм, а также с разницей проката колес одной колесной пары более 2 мм;\n\n- неравномерный прокат колес по кругу катания для колесных пар с установленными срывными клапанами — более 0,5 мм, для остальных колесных пар — более 0,7 мм; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4406) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Прием и отправление поездов", "anchor": "прием-и-отправление-поездов", "excerpt": "1.20. Прием поезда на станционный путь, частично занятый в пределах пассажирской платформы (кроме случая приема вспомогательного поезда) производится в следующем порядке:\n\n- – о приеме поезда машиниста предупреждает поездной диспетчер или по его указанию — дежурный по станции (дежурный поста централизации) на предшествующей станции;\n\n- – машинист обязан остановить поезд у начала пассажирской платформы и подать сигнал остановки;\n\n- – от начала пассажирской платформы поезд следует по сигналу дежурного по станции со скоростью не более 10 км/ч.", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4407) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Ограждение мест препятствий для движения подвижного состава и мест производства работ на перегонах", "anchor": "ограждение-мест-препятствий-для-движения-подвижного-состава-", "excerpt": "3.3. Всякое препятствие для движения подвижного состава на перегоне должно быть ограждено переносными сигналами остановки независимо от того, ожидается подвижной состав или нет. Места работ на перегонах, требующие остановки подвижного состава, ограждаются так же, как и препятствия.\n\nПрепятствия на перегоне ограждаются с обеих сторон на расстоянии не менее 50 м от границ ограждаемого участка переносными сигналами остановки (рис. 3.12).\n\nНа кривых участках пути радиусом 300 м и менее препятствие ограждается с обеих сторон на расстоянии не менее 75 м от границ ограждаемого участка (рис. 3.13).\n\nМесто препятствия\n\nНе менее 50\n\nНе менее 50\n\nРис. 3.12\n\nМесто препятствия\n\nНе менее 75\n\nНе менее 75 …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4408) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "7.2 обязанности машиниста во время стоянки поезда", "anchor": "7-2-обязанности-машиниста-во-время-стоянки-поезда", "excerpt": "", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4409) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "14.Порядок действий при выходе машиниста из кабины управления при вынужденной остановке поезда (состава) для выявления и устранения неисправности:", "anchor": "14-порядок-действий-при-выходе-машиниста-из-кабины-управлени", "excerpt": "**16. В случаях, требующих снятия напряжения с контактного рельса для осмотра, производства работ на подвижном составе, извлечения человека из-под вагона и др. машинист обязан:**\n\n16.1. Затребовать у ДЦХ (по поездной радиосвязи, поездной диспетчерской, тоннельной связи) снятие напряжения с контактного рельса, а при необходимости – экстренное снятие напряжения;\n\n16.2. Затормозить головной вагон стояночным тормозом, проверить скатывание (за исключением случая наезда на человека), затормозить состав ПСТ;\n\n16.3. Подготовить инвентарь и средства защиты, необходимые для производства работ;\n\n16.4. Получить приказ о снятии напряжения с контактного рельса; …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4410) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "8.4 Цепь управления и сигнализации положения дверей", "anchor": "8-4-цепь-управления-и-сигнализации-положения-дверей", "excerpt": "Чтобы управлять дверями необходимо реверсивный вал КВ установить в положение «Вперед» или «Назад», замыкается кулачковый элемент провода «Д» и на кнопки управления дверями питание поступает по цепи: 10-й провод, А21, провод «Д», КЭ провода «Д», провод «Д1», кнопки управления дверями.\n\nСхема управления и сигнализации положения дверей изображена на рис.149,150.\n\nВыключатель переключения дверей «ВПД» имеет две пары контактов и при его переключении питание подается к кнопкам открытия левых или правых дверей. В эти кнопки, установленные в 5-м и 7-м блоках пульта управления, вмонтированы лампочки. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4411) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 624, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути - светофор ПЛ69,\n\n- знак «Граница станции», установленный на ПК 70+46,\n\nПо II главному пути - светофор ПЛ54,\n\n- светофор 60М.", "how": "clause", "doc_code": "ТРА Площадь 1905 года", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4412) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "7.4 Возврат РК на 1-ю позицию", "anchor": "7-4-возврат-рк-на-1-ю-позицию", "excerpt": "При разборе схемы линейными контакторами вал РК автоматически, минуя контроллер машиниста, возвращается на 1-ю позицию с любой промежуточной. Для этого на каждом вагоне предусмотрено питание реле СР1 и РВ1 непосредственно от аккумуляторной батареи данного вагона по цепи:\n\n+Б, А30, ВБ, провод 10А, ЛК3, РК2-18, ЛК4, провод 2Е, параллельно катушки реле СР1, РВ1, РРП, «земля».\n\nРеле СР1 замкнет свой контакт в цепи питания обмотки якоря СДРК, реле РВ1- в цепи обмотки возбуждения СДРК (см. рис.131).\n\nВал РК начнет вращение к 1-й позиции по кратчайшему пути. Если РК находился между 2-й и 10-й позицией, то реле РР не включается и РК будет вращаться к 1-й позиции в обратном направлении. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4413) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 290, "title": "Подвешивание тягового двигателя", "anchor": "подвешивание-тягового-двигателя", "excerpt": "На вагонах метрополитена применяется опорно-рамная схема подвески тягового двигателя. Тяговый двигатель не имеет опоры на ось колесной пары, а целиком прикреплен к раме тележки и полностью подрессорен вместе с ней на надбуксовом подвешивании.\n\nНа вагонах первых выпусков (А,Б и Г) применялась опорно-осевая схема подвески тягового двигателя. При такой схеме подвески двигатель одним концом опирается на раму тележки через траверсные пружины, а другим концом через опорно-осевые подшипники на ось колесной пары. Двигатель в этом случае испытывает все жесткие неподрессоренные удары, приходящиеся на колесную пару.", "how": "kw", "doc_code": "Конспект Механика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4414) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Редуктор 348", "anchor": "редуктор-348", "excerpt": "Предназначен для понижения давления НМ до рабочего магистрального и поддержания этого давления в рабочих установленных нормах.\n\nЧерез редуктор питаются:\n\n- Магистраль управления с рабочим давлением 5,0 - 5,2 АТ;\n\n- Дверная магистраль с рабочим давлением 3,4 - 3,6 АТ.\n\nРегулировка редуктора осуществляется изменением усилия регулировочной пружины на возбудительную диафрагму с помощью регулировочного стакана. После регулировки на корпусе редуктора белой краской наносится норма регулировки редуктора 3,5 - для дверной магистрали, 5,0 - для магистрали управления или ТМ.", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4415) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "5. действия машиниста электропоезда при срабатывании системы «игла» на пожар при работе на линии", "anchor": "5-действия-машиниста-электропоезда-при-срабатывании-системы-", "excerpt": "**Главное в разделе:**\n\n- При сообщении АСОТП «Игла» о пожаре в контролируемом отсеке машинист ОБЯЗАН: (п. 5.3)\n- - после остановки поезда на станции немедленно открыть двери вагонов для высадки пассажиров; (п. 5.3)\n- При автоматическом тушении пожара АСОТП «Игла» (сработал огнетушитель в контролируемом отсеке), машинист ОБЯЗАН: (п. 5.3.1)\n- При отсутствии признаков пожара (срабатывание огнетушителя в отсеке не происходило, отсутствуют дым, запах гари или нагретого металла, огонь, тление и т.п.) машинист ОБЯЗАН: (п. 5.3.2)\n- - дальнейшее следование поезда допускается с пассажирами до станции «Проспект Космонавтов», далее в депо. (п. 5.3.2) …", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4416) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Порядок технического обслуживания и ремонта электроподвижного состава", "anchor": "порядок-технического-обслуживания-и-ремонта-электроподвижног", "excerpt": "14.4. Устройства электрической защиты, воздушные резервуары, манометры, и пневматические приборы на электроподвижном составе должны подвергаться освидетельствованию или ревизии в установленные сроки.\n\nДолжны быть опломбированы приборы безопасности:\n\n- манометры;\n\n- предохранительные клапаны;\n\n- универсальный автоматический выключатель автостопа (УАВА);\n\n- «ДКПТ», «СОТ», «АВУ-45», тумблеры (переключатели) «АВУ». Кроме того, на вагонах серии 81-717.6 переключатели «УОС», «КАХ», «КАХР», дешифратор в положении «1/5», УППС в положении «Откл»;\n\n- разъединители цепей АРС (РЦ АРС);\n\n- все блоки в стативе АРС;\n\n- все блоки поездной радиосвязи.\n\n14.5. …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4417) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение первых поездов и маневровых составов", "anchor": "движение-первых-поездов-и-маневровых-составов", "excerpt": "1.21. Графиком движения поездов для пропуска первого поезда по линии (после ночного окна) должно быть предусмотрено увеличение времени хода на 2-3 минуты. При проходе первого поезда в тоннеле должно быть включено рабочее и аварийное освещение.\n\n1.22. При ведении первого (после ночного окна) поезда машинист обязан подавать оповестительные сигналы согласно установленным знакам и перед стрелочными переводами, следовать с особой бдительностью и готовностью остановить поезд, если встретится препятствие для дальнейшего движения.\n\n1.23. На первые пять поездов машинистам должны выдаваться письменные предупреждения после выполнения следующих работ: …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4418) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 4. Ручные сигналы", "anchor": "глава-4-ручные-сигналы", "excerpt": "4.1. Ручными сигналами передаются следующие приказы и указания:\n\nа) красным развернутым флагом или красным огнем ручного фонаря — «Стой!» (рис. 4.1 — 4.3).\n\nПри отсутствии красного флага (ручного фонаря с красным огнем) сигналы остановки подаются:\n\n- движением по кругу желтого флага, руки или какого-либо предмета (рис. 4.4 и 4.5);\n\n- движением по кругу фонаря с огнем любого цвета (рис. 4.6);\n\nб) желтым развернутым флагом или желтым огнем ручного фонаря — «Разрешается движение с уменьшенной скоростью, указанной в предупреждении или в приказе (распоряжении) по метрополитену, а при отсутствии предупреждения –– со скоростью не более 20 км/ч» (рис. 4.7 — 4.9). …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4419) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "7.3 обязанности машиниста при ведении поезда", "anchor": "7-3-обязанности-машиниста-при-ведении-поезда", "excerpt": "", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4420) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "3.При возникновении неисправности и определении ее характера на подвижном составе машинист обязан:", "anchor": "3-при-возникновении-неисправности-и-определении-ее-характера", "excerpt": "3.1. Немедленно доложить (по поездной радиосвязи, тоннельной связи) ДЦХ о характере неисправности и месте нахождения поезда (состава);\n\n3.2. Соблюдая последовательность, приступить к устранению неисправности;\n\n3.3. Сделать запись о неисправности в «Журнале технического состояния вагонов»;\n\n3.4. По прибытию на линейный пункт сообщить дежурному машинисту-инструктору (далее -ТМИ) о неисправности.\n\n3.5. При неисправности электрической схемы на «Ход» (не сбор схемы,) головного или хвостового вагона, машинист обязан затребовать у ДЦХ оборот состава по 3-му станционному пути станции «Проспект космонавтов» или по 4-му станционному пути станции «Ботаническая». …", "how": "kw", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4421) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 130, "title": "На деповских и парковых путях", "anchor": "на-деповских-и-парковых-путях", "excerpt": "1.  Формирование составов, сцепка и расцепка вагонов, маневровые передвижения производятся под руководством ДДЭ.\n\n2.  Перед производством маневровых передвижений ДДЭ обязан:\n\n- ознакомить с заданием на маневровую работу машинистов и других причастных работников, уточнив их особенности (маршрут передвижений, количество вагонов и др,);\n\n- дать указание машинисту на подготовку состава (вагонов) к маневровым передвижениям.\n\n3. …", "how": "kw", "doc_code": "Э4Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4422) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 596, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути - входной светофор Г59 ,\n\n- знак «граница станции», установленный на ПК 59+94.\n\nПо II главному пути – светофор Г48,\n\n- светофор 50.", "how": "clause", "doc_code": "ТРА Геологическая", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4423) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "6.4 Переключение групп двигателей с последовательного соединения на параллельное", "anchor": "6-4-переключение-групп-двигателей-с-последовательного-соедин", "excerpt": "Наиболее простым способом перехода групп двигателей с последовательного соединения на параллельное является переход по схеме моста. Как видно из схемы (рис.120.а), четыре тяговых двигателя включены последовательно. Применяется два соединения двигателей: последовательное всех четырех и параллельное- две ветви по два двигателя в каждой. Пусковые цепи состоят из двух групп резисторов Р3-Р13 и Р23-Р17, контакторов РК, переключающих секции резисторов, линейных контакторов ЛК1-ЛК5, переходных контакторов ПП2, ПП3. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4424) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 290, "title": "Подвешивание тягового двигателя", "anchor": "подвешивание-тягового-двигателя", "excerpt": "На вагонах метрополитена применяется опорно-рамная схема подвески тягового двигателя. Тяговый двигатель не имеет опоры на ось колесной пары, а целиком прикреплен к раме тележки и полностью подрессорен вместе с ней на надбуксовом подвешивании.\n\nНа вагонах первых выпусков (А,Б и Г) применялась опорно-осевая схема подвески тягового двигателя. При такой схеме подвески двигатель одним концом опирается на раму тележки через траверсные пружины, а другим концом через опорно-осевые подшипники на ось колесной пары. Двигатель в этом случае испытывает все жесткие неподрессоренные удары, приходящиеся на колесную пару.", "how": "kw", "doc_code": "Конспект Механика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4425) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Тормозной воздухораспределитель", "anchor": "тормозной-воздухораспределитель", "excerpt": "Предназначен для надежного обеспечения всех видов пневматического торможения и отпуска тормоза, а также для замещения электродинамического тормоза пневматическим с помощью вентилей замещения № 1 и 2.\n\nНадежное обеспечения пневматического торможения обеспечивается искусственным увеличением объема рабочей камеры под магистральной диафрагмой с помощью 7-ми литровой рабочей камеры камерной части.\n\n![](img/answers_020.png)\n\nРаботает совместно с электропневматическим авторежимом.  Установлен под вагоном и крепится к специальному кронштейну, расположенному на раме кузова, при помощи четырех болтов крепления, в районе второй тележки. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4426) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "3. действия машиниста электропоезда при неисправности", "anchor": "3-действия-машиниста-электропоезда-при-неисправности", "excerpt": "**Главное в разделе:**\n\n- При появлении на блоке ЦБКИ индикации о неисправности (индикатор желтого цвета) АСОТП «Игла-М.5К-Т» с СКТБ, машинист обязан проконтролировать информацию на экране ЦБКИ.\n- При отсутствии резервного состава, допускается работа с пассажирами до снятия состава с линии. (п. 3.1.1)\n- При смене машинистов по станции Чкаловская и наличии на ЦБКИ индикации (желтого цвета) «НЕИСПР.», машинист, принявший управление поездом, обязан произвести контрольную проверку работы системы нажатием на кнопку №4 ЦБКИ, продолжить работу». (п. 3.1.2)", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4427) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Порядок технического обслуживания и ремонта электроподвижного состава", "anchor": "порядок-технического-обслуживания-и-ремонта-электроподвижног", "excerpt": "14.7. Запрещается эксплуатировать электроподвижной состав после схода с рельсов или столкновения до осмотра и признания его годным к эксплуатации, а также электроподвижной состав, у которого имеется хотя бы одна из следующих неисправностей:\n\n- неисправность пневматических, электрических, стояночных или ручных тормозов;\n\n- неисправность автосцепных устройств;\n\n- неисправность сигнальных приборов, скоростемера;\n\n- неисправность автостопного устройства;\n\n- неисправность поездных устройств АЛС-АРС;\n\n- неисправность устройств поездной радиосвязи, громкоговорящего оповещения, экстренной связи «пассажир-машинист»;\n\n- трещина или излом в раме тележки и других деталях подвагонного оборудования; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4428) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение поездов в неправильном направлении", "anchor": "движение-поездов-в-неправильном-направлении", "excerpt": "1.25. Для движения поезда в неправильном направлении (в том числе для возвращения поезда с перегона на станцию) путь участка, на котором производится движение в неправильном направлении, закрывается для движения всех поездов, кроме того, который следует в неправильном направлении. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4429) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Маршрутные указатели", "anchor": "маршрутные-указатели", "excerpt": "5.1. В тех случаях, когда необходимо указать путь приема или направление следования подвижного состава, применяются маршрутные световые указатели белого цвета (буквенные, цифровые, а также буквенные в сочетании с цифрами).\n\nМаршрутные указатели должны включаться и при открытом пригласительном сигнале.\n\nМаршрутные указатели устанавливаются в тоннелях в головке светофора или рядом с ней (рис. 5.1), на парковых путях под основной головкой светофора (рис. 5.2).\n\nДопускается работа маршрутных указателей в мигающем режиме.\n\n![](img/isi_047.jpg)\n\nРис. 5.1\n\n![](img/isi_048.png)\n\nРис. 5.2", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4430) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "7.4 обязанности машиниста при въезде", "anchor": "7-4-обязанности-машиниста-при-въезде", "excerpt": "", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4431) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "22.Машинист обязан вызвать бригаду ПВС в следующих случаях:", "anchor": "22-машинист-обязан-вызвать-бригаду-пвс-в-следующих-случаях", "excerpt": "22.1. Сход вагона, тележки, колесной пары с рельсов;\n\n22.2. Излом частей или узлов оборудования вагонов, препятствующего дальнейшему движению;\n\n22.3. При невозможности извлечения человека из-под вагона;\n\n22.4. При попадании человека между вагоном и платформой станции и невозможности его извлечения;\n\n22.5. При разрыве поезда;\n\n22.6. Для транспортировки вагона на ложной тележке.\n\n**23**.**Машинист обязан затребовать вспомогательный поезд:**\n\n23.1. При невозможности восстановления управления поездом из головной кабины в течение 5 минут с момента остановки;\n\n23.2. При отключении в поезде более половины пневматических тормозов;\n\n23.3. …", "how": "kw", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4432) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "1 общие требования", "anchor": "1-общие-требования", "excerpt": "2.7 При сцеплении неисправного поезда со вспомогательным, сокращённое опробование тормозов соединённого поезда производится из соседних кабин управления соединённых состав:\n\n- машинист неисправного поезда (состава) открывает исправные концевые краны тормозной и напорной магистрали;\n\n- машинист вспомогательного поезда открывает краны двойной тяги (разобщительный кран) и заряжает тормозную магистраль соединённого поезда. На неисправном составе краны двойной тяги не открываются;\n\n- машинист вспомогательного поезда производит полное служебное торможение и отпуск по сигналу машиниста неисправного состава, находящегося в кабине управления своего состава; …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4433) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 582, "title": "1.3 Границы станции:", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути соединительной ветви - выходной светофор Е1М.\n\nПо II главному пути соединительной ветви - выходной светофор Е2 М.", "how": "clause", "doc_code": "ТРА Депо", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4434) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 2, "title": "7. пое3дные устройства арс.", "anchor": "7-пое3дные-устройства-арс", "excerpt": "К поездным устройствам относится аппаратура АРС и оборудование, установленное на вагоне.\n\nПоездные устройства АРС предназначены для приема, расшифровки сигналов, получаемых с пути, включения сигнализации на пульте управления, автоматического снижения скорости поезда или полной его остановки. Осуществляет контроль деятельности машиниста и предупреждает скатывание поезда.", "how": "kw", "doc_code": "Конспект АРС-АЛС", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4435) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 290, "title": "Передаточное число рычажно-тормозной передачи", "anchor": "передаточное-число-рычажно-тормозной-передачи", "excerpt": "Рычажно-тормозная передача характеризуется передаточным числом, которое показывает, во сколько раз суммарное нажатие тормозных колодок узла больше усилия  на штоке тормозного цилиндра или во сколько раз  выход штока тормозного цилиндра больше среднего зазора между одной колодкой и колесом. Передаточное число зависит от соотношения длин плеч рычагов, составляющих рычажно-тормозную передачу. На вагонах метрополитена передаточное число одного узла (от тормозного цилиндра к двум колодкам) составляет 6,56. Согласно существующим нормам выход штоков тормозных цилиндров должен быть 50 - 55 мм, но не более 65 мм в эксплуатации. Следовательно, зазор между колодкой и колесом в первом случае составит …", "how": "kw", "doc_code": "Конспект Механика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4436) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 332, "title": "Виды отпуска тормоза", "anchor": "виды-отпуска-тормоза", "excerpt": "1.  Полный отпуск тормоза – зарядка ТМ до 5.1-5.3 атм.\n\n2.  Ступенчатый отпуск тормоза – зарядка ТМ с давления больше, которое было, но менее 5 атм.\n\n3.", "how": "kw", "doc_code": "Метод. Пневмо 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4437) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "8. приемка подвижного состава и асотп “игла” перед выходом на линию", "anchor": "8-приемка-подвижного-состава-и-асотп-игла-перед-выходом-на-л", "excerpt": "8.1. Приемка подвижного состава машинистом поезда производится согласно Инструкция «По обслуживанию электропоездов метрополитена машинистом (в одно лицо)», с учетом оборудования состава АСОТП «ИГЛА». После включения АкБ всех вагонов машинист обязан проконтролировать исправность АСОТП «ИГЛА» по показаниям панели блока ЦБКИ при включении АкБ головного вагона.\n\nПри необходимости, контрольная проверка работы системы осуществляется нажатием на кнопку № 4 ЦБКИ. На дисплее отображается количество подсоединенных вагонов, дата и время, после чего ЦБКИ переходит в дежурный режим.", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4438) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "ГЛАВА 16. Раздельные пункты", "anchor": "глава-16-раздельные-пункты", "excerpt": "16.2. Границами станции являются:\n\n- выходной светофор автоматического действия, расположенный у торца пассажирской платформы;\n\n- сигнальный знак «Граница станции», установленный у торца пассажирской платформы;\n\n- входной светофор полуавтоматического действия;\n\n- выходной светофор полуавтоматического действия, а при наличии за ним стрелочных переводов — сигнальный знак «Граница станции», установленный на расстоянии не более 120 м от центра последнего выходного стрелочного перевода или от маневрового светофора, ограждающего последний выходной стрелочный перевод со стороны перегона.\n\nГраницы станции должны быть указаны в *техническо-распорядительном акте* станции.\n\n16.3. …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4439) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Двухстороннее движение", "anchor": "двухстороннее-движение", "excerpt": "1.38. Переход на двухстороннее движение по одному из путей двухпутного участка производится по приказу поездного диспетчера с закрытием пути участка, на котором будет происходить двухстороннее движение.\n\nЕсли путь приема в неправильном направлении на конечную станцию участка с двухсторонним движением со стороны правильного направления не огражден входным светофором полуавтоматического действия, то путь перегона, прилегающий к пути приема со стороны правильного направления, должен быть закрыт для движения всех поездов; при наличии входного светофора полуавтоматического действия путь перегона не закрывается, но этот светофор должен быть закрыт до передачи приказа поездного диспетчера. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4440) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Постоянные сигнальные знаки", "anchor": "постоянные-сигнальные-знаки", "excerpt": "5.5. Знаки «Предельный столбик» и «Предельная рейка» указывают место, далее которого на пути нельзя устанавливать подвижной состав в направлении стрелочного перевода или глухого пересечения (рис. 5.8 и 5.9).\n\nЗнак «Предельный столбик» устанавливается на парковых путях посередине междупутья, в месте, где расстояние между осями сходящихся путей:\n\n- не предназначенных для обращения подвижного состава железных дорог Российской Федерации — 3400 мм;\n\n- предназначенных для обращения подвижного состава железных дорог Российской Федерации — 4100 мм.\n\nЗнак «Предельная рейка» устанавливается в междупутье в тоннелях, где расстояние между осями сходящихся путей — 3400 мм.\n\n5.6. …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4441) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "8.1 Обязанности поездного машиниста", "anchor": "8-1-обязанности-поездного-машиниста", "excerpt": "1.  После остановки поезда на станции оборота поездной машинист открывает двери поезда, устанавливает главную рукоятку контроллера машиниста в положение \"Тормоз-2\" (\"Тормоз-3\" для вагонов 81-717.6), встает со своего рабочего места и ведет наблюдение за высадкой пассажиров по станционному зеркалу (при отсутствии маневрового машиниста действует в соответствии с требованиями пункта 11.4).\n\nПолучает от маневрового машиниста реверсивную рукоятку, забирает расписание и информирует его о техническом состоянии состава.Выходит, на платформу и стоит у открытой двери, контролируя действия маневрового машиниста (принявшего управление). …", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4442) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "3 опробование автотормозов в движении", "anchor": "3-опробование-автотормозов-в-движении", "excerpt": "3.2.7 Перед заходом состава с линии в электродепо, опробование автотормозов производится на соединительной ветви (I или II главный путь). Местом начала опробования служит середина пикета 02 (пикетажное значение места начала - ПК 01+50). Скорость перед началом торможения должна быть не менее 25 км/ч. Производится ступень торможения снижением давления в уравнительном резервуаре на 0,8-1,0 кгс/см2 (для крана машиниста усл.№ 013 переводом ручки крана в IV положение). Скорость должна снизиться не менее чем на 10 км/ч на расстоянии не более 50 метров. …", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4444) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 624, "title": "3.3. Маневровые передвижения на занятые пути станции", "anchor": "3-3-маневровые-передвижения-на-занятые-пути-станции", "excerpt": "Маневровые передвижения на занятый путь станции производятся с разрешения поездного диспетчера по пригласительному сигналу со скоростью не более 20 км/час, а при его неисправности или отсутствии:\n\n- по устному распоряжению поездного диспетчера, переданному по поездной радиосвязи или по тоннельной связи;\n\n- по устному распоряжению дежурного станционного поста централизации, переданному машинисту (под контролем поездного диспетчера) по тоннельной связи или поездной радиосвязи;\n\n- по ручному (звуковому) сигналу дежурного станционного поста централизации.\n\nО маневровом передвижении на занятый путь предупреждаются локомотивные бригады обоих составов: …", "how": "kw", "doc_code": "ТРА Площадь 1905 года", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4445) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "2.22 Контроллер резервного управления КВ-68А. Выключатель батареи ВБ-13Б", "anchor": "2-22-контроллер-резервного-управления-кв-68а-выключатель-бат", "excerpt": "Контроллер резервного управления КВ-68А предназначен для резервного управления тяговыми двигателями и аппаратами при переходе на резервное управление. Общий вид КВ-68А представлен на рис.82, электромонтажная схема на рис.84.\n\nВыключатель батареи ВБ-13Б предназначен для включения и отключения аккумуляторной батареи на вагоне. Общий вид ВБ-13Б представлен на рис.83, электромонтажная схема на рис.85.\n\nЭти аппараты созданы на базе пакетно-кулачковых переключателей типа ПКП-25. Они состоят из прессованных пакетов, в которых расположены изоляционные кулачки, ролики и контактные мостики с контактами, имеющими двойной разрыв. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4446) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Срывной клапан", "anchor": "срывной-клапан", "excerpt": "Предназначен для экстренной разрядки ТМ при проезде запрещающего показания светофора или инерционной скобы автостопа со скоростью выше установленной. Срывной клапан установлен на правой буксе 1-й колесной пары головного вагона. Габарит скобы срывного клапана 53-55 мм. Это расстояние от нижней точки скобы срывного клапана до уровня головок рельсов.\n\nСрывной клапан состоит из корпуса и соединенной с ним четырьмя болтами через резиновое уплотнение крышки. В корпусе установлен эксцентрик, жестко связанный со скобой. Вертикальное положение скобы обеспечивается усилением нажимного стакана и 2-х нажимных пружин на эксцентрике. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4447) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Общие требования", "anchor": "общие-требования-3", "excerpt": "17.21. При производстве маневров машинисты (локомотивные бригады) обязаны:\n\n- обеспечить безопасность производства маневров;\n\n- точно и своевременно выполнять сигналы и распоряжения руководителя маневров;\n\n- знать границы маневровых маршрутов;\n\n- внимательно следить за сигналами, правильностью положения стрелок, свободностью пути и отсутствием людей по маршруту следования.\n\n17.22. О маневрах на занятый путь машинист должен быть предупрежден.", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4450) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение вспомогательных поездов", "anchor": "движение-вспомогательных-поездов", "excerpt": "1.59. Вспомогательный поезд назначает поездной диспетчер на основании требования, полученного от машиниста неисправного поезда.\n\n1.60. После затребования вспомогательного поезда машинист не имеет права приводить поезд в движение до прибытия вспомогательного поезда или до получения указания поездного диспетчера о порядке дальнейшего движения.\n\n1.61. Назначается вспомогательный поезд в неправильном направлении только со станции. Допускается назначение вспомогательного поезда в неправильном направлении с перегона, если он следует без пассажиров. Путь участка закрывается по приказу поездного диспетчера, который передается:\n\n- станциям, ограничивающим закрываемый путь участка; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4451) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Маневровые светофоры", "anchor": "маневровые-светофоры", "excerpt": "6.1. На линиях, где основным средством сигнализации при движении подвижного состава является АЛС-АРС и оборудованных автоматической блокировкой без автостопов и защитных участков, маневровыми светофорами при включенной автоблокировке подаются сигналы:\n\n- один лунно-белый огонь — «Разрешается производить маневры» (рис. 6.1);\n\n- один красный огонь — «Стой! Запрещается проезжать сигнал» (рис. 6.2).\n\nПри отключенной автоблокировке маневровыми светофорами подаются сигналы:\n\n- один синий огонь — «Разрешается производить маневры по показаниям указателя АЛС» (рис. 6.3);\n\n- один красный огонь — «Стой! Запрещается проезжать сигнал» (рис. 6.2). …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4452) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "8.2 Обязанности машиниста", "anchor": "8-2-обязанности-машиниста", "excerpt": "**вводящего состав на путь оборота**\n\n1.  После остановки поезда на пути прибытия, вводящий машинист (при наличии) входит в кабину управления, передает поездному машинисту реверсивную рукоятку. После выхода поездного машиниста на платформу, вводящий машинист открывает дверь в салон вагона. По сигналу (поднятая вверх рука ладонью вперед) машиниста, выводящего состав с пути оборота и находящегося в хвостовом вагоне, закрывает двери в поезде. После закрытия дверей,вводящий машиниствыходит в салон и убеждается в отсутствии пассажиров и посторонних предметов в вагонах поезда,заходит в кабину управления.\n\n2. …", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4453) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "39. Действия машиниста при падении пассажира с платформы на путь станции.", "anchor": "39-действия-машиниста-при-падении-пассажира-с-платформы-на-п", "excerpt": "**Главное в разделе:**\n\n- При падении пассажира с платформы на путь станции машинист обязан немедленно принять меры к остановке поезда, применить экстренное торможение, подать оповестительный сигнал.\n- Далее машинист обязан действовать согласно имеющейся оперативнойинформации.\n- При выполнении действий по извлечению упавшего пассажира из-под вагона, необходимо визуально оценить его состояние. (п. 39.3.5)\n- При нахождении человека в неестественной позе или с другими внешними признаками перелома позвоночника, перелома костей грудной клетки (которые могут привести к повреждениям внутренних органов и артерий), перемещать его допускается по указанию врача скорой помощи. (п. 39.3.5) …", "how": "kw", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4454) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 120, "title": "3 опробование автотормозов в движении", "anchor": "3-опробование-автотормозов-в-движении", "excerpt": "3.2.9 В случае, если эффективность торможения поезда не соответствует установленной норме, применяется электрическое торможение до полной остановки. Дальнейшее движение осуществляется со скоростью не более 20 км/ч, до станции с путевым развитием, где неисправный состав выводится с главного пути для последующей перегонки в электродепо. Пассажиры должны быть высажены из поезда на ближайшей станции.", "how": "clause", "doc_code": "Э3Е19Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4455) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 582, "title": "2.5 Порядок приема и отправления поездов (составов), следующих в неправильном направлении или с закрытого пути перегона", "anchor": "2-5-порядок-приема-и-отправления-поездов-составов-следующих-", "excerpt": "**2.5.2 Порядок отправления электропоезда (состава), следующего в неправильном направлении или на закрытый путь перегона**\n\nПравом на занятие закрытой соединительной ветви служит выданная машинисту копия приказа поездного диспетчера.\n\nОтправление состава осуществляется:\n\n- по разрешающему показанию сигналов светофоров Е1М, Е2М,\n\n- при неисправности устройств СЦБ - порядком, установленным пунктом 2.1 настоящего ТРА.\n\n**2.5.3 Порядок приема хозяйственного поезда, следующих в неправильном направлении или с закрытого перегона**\n\nПрием хозяйственного поезда с закрытой соединительной ветви осуществляется:\n\n- по разрешающему показанию сигналов светофоров Ч1, Ч2, …", "how": "clause", "doc_code": "ТРА Депо", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4456) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Схема резервного управления «ход 1»", "anchor": "схема-резервного-управления-ход-1", "excerpt": "При повороте вала КРУ в «Ход 1» размыкаются контакты в проводах **15 - Д8** и замыкаются в проводах **Б3 - 7В**, **33Ю/2 – Б4**, **1 - земля**, **5 – земля**, **20 - земля**, **Б15 - Ф7**, **Б15 - Д1**.\n\nВ результате поездные провода **1, 5, 20** через контакты КРУ заземляются, а провода **Д1, Ф7, 28** и **Б4** ставятся под напряжение по следующей цепи:\n\n**+Б → ПА (2х20А) → П11 → А44 → Б3** → замкнутые контакты КРУ в проводах **Б3 – 7В** и далее к тумблеру АРС. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4457) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 290, "title": "Блок тормоз", "anchor": "блок-тормоз", "excerpt": "Блок-тормоз устанавливается на номерных вагонах и дополнительно к функциям тормозного цилиндра обеспечивает автоматическое торможение колесных пар при падении давления в напорной магистрали. Блок-тормоз устанавливается на месте первого левого и последнего правого тормозного цилиндра. Он представляет собой пневмопружинный прибор с пружинным аккумулятором энергии. В блок-тормозе в едином корпусе совмещены тормозной цилиндр и стояночный тормоз. Блок-тормоз состоит из корпуса сварной конструкции, изготовленного из труб с приварными фланцами  и плитой для крепления его на раме тележки и бонками с резьбовыми отверстиями для присоединения трубопроводов.\n\nКорпус разделен на две камеры: …", "how": "kw", "doc_code": "Конспект Механика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4459) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "1. при нахождении поезда на станции:", "anchor": "1-при-нахождении-поезда-на-станции", "excerpt": "1.1. открыть двери вагонов для высадки пассажиров;\n\n1.2. сделать объявление пассажирам: «Пассажиров прошу выйти из вагонов и покинуть станцию»;\n\n1.3. доложить поездному диспетчеру;\n\n1.4. затребовать снятие напряжения с контактного рельса;\n\n1.5. привести кабину управления в нерабочее состояние, затормозить головной вагон стояночным тормозом;\n\n1.6. при условии отсутствия угрозы жизни и здоровью принять меры по тушению пожара в начальной стадии первичными средствами пожаротушения.", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4460) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "ГЛАВА 17. Организация технической работы станции", "anchor": "глава-17-организация-технической-работы-станции", "excerpt": "**Главное в разделе:**\n\n- Техническо-распорядительный акт станции и приложения к нему должны пересоставляться или исправляться при переустройстве путевого развития станции, устройств СЦБ, связи, а также при изменении порядка приема, отправления поездов или производства маневровой работы. (п. 17.2)\n- Стрелки разрешается переводить: (п. 17.4)\n- — при необходимости ограждения мест препятствий или производства работ на путях станций; (п. 17.4) …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4461) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение вспомогательных поездов", "anchor": "движение-вспомогательных-поездов", "excerpt": "1.77. Машинист поезда, следующего за неисправным, получив приказ поездного диспетчера об оказании помощи впереди остановившемуся поезду, обязан:\n\n- остановить свой поезд на расстоянии не менее 25 м от него, а на подъеме более 0,030 — не менее 50 м, затормозить поезд полным служебным торможением и подать звуковой сигнал остановки;\n\n- открыть стоп-кран, затормозить головной вагон стояночным (ручным) тормозом;\n\n- если поезд обслуживается локомотивной бригадой, оставить помощника машиниста в кабине управления;\n\n- подойти к неисправному поезду и определить местонахождение машиниста, выяснить у него характер неисправности, что сделано для ее устранения, и оказать необходимую помощь. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4462) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Ручные и звуковые сигналы при маневрах", "anchor": "ручные-и-звуковые-сигналы-при-маневрах", "excerpt": "6.5. При маневрах подаются ручные и звуковые сигналы:\n\n- движение над головой развернутого желтого флага, ручного диска, ручного фонаря с прозрачно-белым огнем или один длинный звук — «Разрешается движение в направлении подаваемого сигнала» (рис. 6.7 и 6.8);\n\n- движение у ног развернутого желтого флага, ручного диска, ручного фонаря с прозрачно-белым огнем или два длинных звука — «Разрешается движение от подаваемого сигнала» (рис. 6.9 и 6.10);\n\n- медленные движения вверх и вниз развернутого желтого флага, ручного диска, ручного фонаря с прозрачно-белым огнем или два коротких звука — «Тише» (рис. 6.11 и 6.12); …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4463) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "8.3 Обязанности машиниста", "anchor": "8-3-обязанности-машиниста", "excerpt": "**выводящего состав с пути оборота**\n\n1.  Машинист, выводящий состав с пути оборота на путь отправления, находясь на платформе, прослушивает прибывающий поезд. После остановки поезда и открытия дверей, входит в четвёртую дверь хвостового вагона и проверяет высадку пассажиров, отсутствие посторонних предметов,а также наличии огнетушителей и противопожарных полотен в последних двух вагонах. После окончания высадки пассажиров, машинист поднимает вверх руку ладонью в сторону головного вагона. Это означает для вводящего машиниста, что пассажиры высажены, разрешается закрыть двери состава. …", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4464) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "32.Случаи, при которых машинисту запрещается восстанавливать РП, БВ:", "anchor": "32-случаи-при-которых-машинисту-запрещается-восстанавливать-", "excerpt": "32.1. Срабатывание РП (БВ) при постановке ГРКВ (ГРКМ)в положение «Ход-1»;\n\n32.2. Срабатывание РП (БВ) с отключением А-54 (SF-6);\n\n32.3. Срабатывание РП (БВ) со снятием напряжения с контактного рельса;\n\n32.4. Срабатывание РП (БВ) при следовании в ходовом режиме на автоматической характеристике тяговых двигателей;\n\n32.5. После повторного срабатывания защиты;\n\n32.6. Вводящему и выводящему машинистам при обороте состава.\n\n33.После срабатывания защиты, для исключения случайного её восстановления, машинист обязан отключить на неисправном вагоне А-18 (SF-18).\n\n34. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4465) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 130, "title": "6. обязанности машиниста и ддэ при производстве маневровых передвижений на 1-м пути электродепо", "anchor": "6-обязанности-машиниста-и-ддэ-при-производстве-маневровых-пе", "excerpt": "**Главное в разделе:**\n\n- При перестановке состава на 1-й путь электродепо для обдувки, мойки состава, машинист обязан проверить работу принудительной вентиляции салонов вагонов. (п. 1)\n- - включить вентиляцию первой группы, при этом должна включиться лампа «ЛКВ»; (п. 2)\n- - включить вентиляцию второй группы (обе группы), при этом лампа «ЛКВ» должна погаснуть; (п. 2)\n- - обе группы вентиляции должны быть включены в течение 1 минуты (не менее) для продувки системы, после чего вентиляция выключается; (п. 2)\n- Машинист, производивший проверку, обязан сделать запись о результатах проверки в «Журнал технического состояния вагонов». (п. 2) …", "how": "kw", "doc_code": "Э4Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4466) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 624, "title": "3.3. Маневровые передвижения на занятые пути станции", "anchor": "3-3-маневровые-передвижения-на-занятые-пути-станции", "excerpt": "Маневровые передвижения на занятый путь станции производятся с разрешения поездного диспетчера по пригласительному сигналу со скоростью не более 20 км/час, а при его неисправности или отсутствии:\n\n- по устному распоряжению поездного диспетчера, переданному по поездной радиосвязи или по тоннельной связи;\n\n- по устному распоряжению дежурного станционного поста централизации, переданному машинисту (под контролем поездного диспетчера) по тоннельной связи или поездной радиосвязи;\n\n- по ручному (звуковому) сигналу дежурного станционного поста централизации.\n\nО маневровом передвижении на занятый путь предупреждаются локомотивные бригады обоих составов: …", "how": "kw", "doc_code": "ТРА Площадь 1905 года", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4467) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Электрические цепи тормозных режимов", "anchor": "электрические-цепи-тормозных-режимов", "excerpt": "ТЭД постоянного тока обладают признаком обратимости. Так, если пропускать ток одновременно через обмотку якоря и обмотки главных полюсов, то ТЭД работают в двигательном режиме, преобразуя электрическую энергию в механическую, приложенную на вал якоря в виде вращающего момента, который затем через зубчатую передачу передается на колесные пары и далее на тележки и кузов.\n\nЕсли возбудить главные полюсы ТЭД и принудительно вращать в магнитном поле якорь, замкнув его электрическую цепь на нагрузку, то ТЭД будут работать в генераторном режиме, преобразуя механическую энергию в электрическую, приложенную к валу якоря двигателя в виде тормозного момента. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4468) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Втоматический выключатель управления (аву - 045)", "anchor": "втоматический-выключатель-управления-аву-045", "excerpt": "**Предназначен для контроля за давлением в тормозной магистрали.** Срабатывает при понижении давления в ТМ до 2,7 - 2,9 атм., разбирает схему ходового режима и подает питание на катушки ВЗ№1 (при любой скорости). При повышении давления в ТМ до 3,5 -3,7 атм. АВУ- 045 отключается, снимая питание с ВЗ№1 и замыкая контакты в цепи ходового режима (в цепи Р 1-5).\n\n![](img/answers_033.png)\n\n1.  **Клапан атмосферный**\n\n2.  **Корпус**\n\n3.  **Диафрагма**\n\n4.  **Пружина регулировочная**\n\n5.  **Контрольная пломба**\n\n6.  **Регулировочный винт с контргайкой**\n\n7.  **Поршень с резиновой манжетой**\n\n8.  **Пружина поршня**\n\n9.  **Крышка выключателя**\n\n10. **Выключатель ВПК-2010**\n\n11. **Контактные клеммы** …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4469) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Ударно-тяговый аппарат", "anchor": "ударно-тяговый-аппарат", "excerpt": "![](img/answers_036.jpg)\n\n##### Рис. Ударно-тяговый аппарат.\n\nУдарно-тяговый аппарат служит амортизатором для смягчения ударов при сцеплении и упругого соединения вагонов, поглощает продольные ударные усилия, возникающие при неодновременном пуске или торможении вагонов в составе.\n\nСоставные элементы ударно-тягового аппарата:\n\n- хомут\n\n- водило\n\n- две циллиндрические пружины и\n\n- две направляющие втулки для пружин и\n\n- корончатая гайка для крепления водила\n\n- шплинт\n\n- промежуточная шайба\n\n- направляющая втулка водила\n\n- стакан\n\nХомут прямоугольной формы отлит из стали. Концевые части его выполнены в виде втулок с отверстиями, через которые проходит водило. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4470) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "4. при следовании по перегону:", "anchor": "4-при-следовании-по-перегону", "excerpt": "4.1. доложить поездному диспетчеру;\n\n4.2. принять меры к быстрейшему выводу поезда на станцию;\n\n4.3. сделать объявление пассажирам: «Внимание! Внимание! Говорит машинист поезда! Используйте огнетушитель, он в торце вагона на стене. Соблюдайте спокойствие, через минуту будем на станции»;\n\n4.4. при наличии второго работника (машиниста электропоезда или машиниста-инструктора), направить его к горящему вагону для перевода пассажиров из горящего вагона в не горящий вагон, а при условии отсутствия угрозы жизни и здоровью для принятия мер по тушению пожара в начальной стадии первичными средствами пожаротушения;\n\n4.5. на станции действовать согласно п. 1.", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4471) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Средства сигнализации при движении электропоездов", "anchor": "средства-сигнализации-при-движении-электропоездов", "excerpt": "18.13. Скорость движения поезда (состава) не более 20 км/ч должна сохраняться в течение 30 секунд:\n\n- после смены показания указателя АЛС «ОЧ» на разрешающее показание (на случаи кратковременных сбоев в работе АЛС это требование не распространяется);\n\n- поездом (составом), не оборудованным устройствами АЛС-АРС, или с неисправными устройствами АЛС-АРС, за светофором с разрешающим показанием после проследования предшествующего светофора с запрещающим показанием (один красный огонь, погасшие огни, непонятное показание).\n\n18.14. При неисправности поездных устройств АЛС-АРС на электроподвижном составе пассажиры из поезда должны быть высажены на ближайшей станции.\n\n18.15. …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4472) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение поездов при снижении видимости или затоплении пути", "anchor": "движение-поездов-при-снижении-видимости-или-затоплении-пути", "excerpt": "1.80. При снижении видимости пути или сигналов светофоров, машинист обязан вести поезд со скоростью, обеспечивающей остановку поезда в случае возникновения препятствия.\n\nО плохой видимости и снижении скорости следования машинист должен сообщить поездному диспетчеру. При следовании по участку с ограниченной видимостью машинист обязан периодически подавать оповестительный сигнал.\n\n1.81. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4473) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 7. Сигналы, применяемые для обозначения подвижного состава", "anchor": "глава-7-сигналы-применяемые-для-обозначения-подвижного-соста", "excerpt": "7.1. Голова электроподвижного состава при движении обозначается прозрачно-белыми огнями фонарей (рис. 7.1) в торцевой части кузова.\n\nПри выполнении маневровых передвижений на деповских путях, а также на парковых путях в светлое время суток голова электроподвижного состава может не обозначаться.\n\nГолова хозяйственного поезда при движении в правильном направлении, при выполнении маневровых передвижений, при движении по пути соединительной ветви обозначается двумя прозрачно-белыми огнями фонарей и прожектора (при его наличии) (рис. 7.2).\n\n![](img/isi_082.png)\n\n![](img/isi_083.png)\n\n| Рис. 7.1 | Рис. 7.2 |\n|----------|----------| …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4474) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "8.4 обязанности поездного машиниста при обороте состава", "anchor": "8-4-обязанности-поездного-машиниста-при-обороте-состава", "excerpt": "", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4475) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "39. Действия машиниста при падении пассажира с платформы на путь станции.", "anchor": "39-действия-машиниста-при-падении-пассажира-с-платформы-на-п", "excerpt": "**Главное в разделе:**\n\n- При падении пассажира с платформы на путь станции машинист обязан немедленно принять меры к остановке поезда, применить экстренное торможение, подать оповестительный сигнал.\n- Далее машинист обязан действовать согласно имеющейся оперативнойинформации.\n- При выполнении действий по извлечению упавшего пассажира из-под вагона, необходимо визуально оценить его состояние. (п. 39.3.5)\n- При нахождении человека в неестественной позе или с другими внешними признаками перелома позвоночника, перелома костей грудной клетки (которые могут привести к повреждениям внутренних органов и артерий), перемещать его допускается по указанию врача скорой помощи. (п. 39.3.5) …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4476) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 130, "title": "4. обязанности ддэ и машиниста при выезде из депо и следовании по парковым путям", "anchor": "4-обязанности-ддэ-и-машиниста-при-выезде-из-депо-и-следовани", "excerpt": "**Главное в разделе:**\n\n- Называет показание сигнала вслух, повторяет вслух сигнал ДДЭ, подает звуковой сигнал и приводит состав в движение первым положением рукоятки контроллера («Ход-1»), проверяет накат, следует со скоростью не более 5км/ч до места остановки, обозначенного линией на коробе контактного рельса, подает оповестительный сигнал в створе ворот. (п. 3)\n- При отсутствии линии на коробе контактного рельса - следует до выхода 1-го токоприемника 2-го вагона за створ ворот. (п. 3) …", "how": "kw", "doc_code": "Э4Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4477) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 610, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "**Со стороны станции “Уралмаш”**\n\nПо четному пути - входной светофор КС108.\n\nПо нечетному пути - выходной светофор 101.\n\n**Со стороны станции “Электродепо Калиновское”**\n\nПо четному пути - входной светофор КС4.\n\nПо нечетному пути - входной светофор КС3.", "how": "clause", "doc_code": "ТРА Проспект Космонавтов", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4478) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "2.23.2 Панель с реле ПР-143", "anchor": "2-23-2-панель-с-реле-пр-143", "excerpt": "Общий вид панели ПР-143 представлен на рис.87.\n\nНа панели установлены реле и контакторы:\n\n| Р1-5- тип КПД110Е К6- тип ТКПМ121 | РВТ- тип РЭВ811Т РПБ- тип РЭВ813Т |\n|---|---|\n\n![](img/elek_088.jpg)\n\nРис.87 Панель ПР-143\n\n**Контактор Р1-5**\n\nКонтактор Р1-5 предназначен для замыкания цепи 1-го поездного провода при работе схемы в ходовом режиме.\n\nКатушка контактора включена в цепь 33-го провода и получает питание при сборе схемы на Ход. Замыкающий контакт Р1-5 включен в цепь 1-го провода, через который получает питание 1-й поездной провод для включения линейных контакторов.\n\n**Контактор 6-го провод К6** …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4479) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "2.24 Автоматический выключатель торможения АВТ-325", "anchor": "2-24-автоматический-выключатель-торможения-авт-325", "excerpt": "Автоматический выключатель торможения АВТ-325 предназначен для исключения одновременного срабатывания реостатного и пневматического торможения при давлении воздуха в ТЦ выше определенного значения и исключения повреждения по указанной причине колесных пар. Выключатель служит для разрыва электрической цепи управления тяговых двигателей (контакты АВТ включены в цепь 1-го провода)\n\nОбщий вид АВТ-325 представлен на рис.90.\n\nПри заполнении ТЦ сжатый воздух одновременно поступает в штуцер (9) АВТ и действует на резиновую диафрагму (7), которая прогибаясь, действует на плунжер (4). …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4480) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Сцепной механизм", "anchor": "сцепной-механизм", "excerpt": "Механизм сцепления состоит из следующих элементов:\n\n- замок\n\n- серьга\n\n- валик\n\n- возвратная пружина\n\n- расцепной трос с рукояткой\n\nЗамок представляет собой равноплечий рычаг дискообразной формы. К плечу рычага, где расположено отверстие, присоединяют серьгу. В плече имеется вырез, в который заходит серьга другой автосцепки при сцеплении вагонов. Центральная часть диска отлита в виде втулки. Вокруг втулки расположена канавка, в которой просверлены отверстия.\n\nПерпендикулярно линии расположения отверстий под валики на замке отлит специальный отросток к которому присоединяют расцепной трос с рукояткой и тягу блокировочного рычага электроконтактной коробки. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4481) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "2.1. Назначение АСОТП «Игла»", "anchor": "2-1-назначение-асотп-игла", "excerpt": "АСОТП «Игла» предназначена для автоматического обнаружения пожара и пожароопасных ситуаций в защищаемых отсеках вагонов поезда, оповещения о текущей ситуации машиниста, автоматического или ручного запуска средств пожаротушения в защищаемых отсеках и оповещения машиниста о результатах тушения с использованием ЦБКИ, независимо от направления движения поезда.\n\nАСОТП «Игла» включает в себя:\n\n- датчики, контролирующие температуру в охраняемом отсеке (пожарные извещатели – далее ПИ);\n\n- локальных блоков контроля (ЛБК), обрабатывающих информацию, поступающую от датчиков пожарной сигнализации и датчиков, контролирующих срабатывание огнетушителей. …", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4482) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Прием и отправление поездов", "anchor": "прием-и-отправление-поездов", "excerpt": "18.23. При обнаружении на отправляющемся поезде неисправности или препятствия, угрожающих безопасности движения или жизни людей, дежурный по станции обязан подать сигнал остановки этому поезду, после чего сообщить о случае поездному диспетчеру.\n\nПри обнаружении погасших огней, обозначающих хвост поезда, дежурный по станции обязан предупредить об этом машиниста сзади идущего поезда и сообщить поездному диспетчеру, который ставит в известность машиниста о погасании сигналов на его поезде. Машинист обязан принять меры к устранению неисправности, а в случае невозможности сделать это — дать заявку на следование в пункт технического обслуживания или в электродепо.", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4483) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение поездов при снижении видимости или затоплении пути", "anchor": "движение-поездов-при-снижении-видимости-или-затоплении-пути", "excerpt": "1.87. Машинист поезда, получив предупреждение о наличии воды на путях или лично обнаружив ее, обязан при затоплении пути на уровне от подошвы до головки рельса вести поезд со скоростью не более 35 км/ч. Об уровне затопления пути машинист сообщает поездному диспетчеру.\n\nПри следовании поезда по затопленному пути машинист должен обращать особое внимание на состояние пути, а в случае обнаружения толчков, просадок пути и других неисправностей, угрожающих безопасности движения поездов, немедленно сообщить об этом поездному диспетчеру. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4484) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 8. Сигналы, применяемые для обозначения съемных подвижных единиц", "anchor": "глава-8-сигналы-применяемые-для-обозначения-съемных-подвижны", "excerpt": "8.1. Съемные подвижные единицы при нахождении на пути должны иметь:\n\n- в тоннелях – видимый спереди и сзади красный (красный мигающий) огонь фонаря, укрепленного на шесте на высоте 1,8 метра от уровня головки рельса;\n\n- на парковых путях – прямоугольный щит красного цвета с обеих сторон, развернутый красный флаг или видимый спереди и сзади красный (красный мигающий) огонь фонаря; высота установки щита, флага или фонаря – 1,8 метра от уровня головки рельса.", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4485) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "8.5 действия машинистов в случае", "anchor": "8-5-действия-машинистов-в-случае", "excerpt": "", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4486) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 2, "title": "18.5. выв0д состава с пути оборота.", "anchor": "18-5-выв0д-состава-с-пути-оборота", "excerpt": "Машинист, выводящий состав на путь отправления, получив сигнал о передаче управления, при разрешающем показании светофора, приводит кабину в рабочее положение, включает устройства АРС, открывает краны двойной тяги, отпускает пневматические тормоза, фиксирует ручку крана машиниста в поездное положение; на указателе АЛС должно гореть показание “40”.\n\nОтменяет торможение от устройств АРС нажатием на кнопку КБ (В.№2 отпускает, остается В.№1), гаснут лампы ЛКВД, ЛСТ, ЛхРК, отменяется звонок. После чего приводит состав в движение переводом главной ручки КВ в положение “ХОД—1” (В. №1 отпускает), а у специального знака — в положение “ХОД—2”. …", "how": "kw", "doc_code": "Конспект АРС-АЛС", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4488) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 568, "title": "3.4 Маневровые передвижения в границах станции по маршрутам, не предусмотренным таблицей взаимозависимости стрелок, сигналов и маршрутов", "anchor": "3-4-маневровые-передвижения-в-границах-станции-по-маршрутам-", "excerpt": "Маневровых маршрутов, не предусмотренных таблицей взаимозависимости, нет.\n\nМаневровые передвижения за сигнал «ОП» не предусмотрены.", "how": "kw", "doc_code": "ТРА Ботаническая", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4489) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "2.23.1 Панель с реле ПР-144", "anchor": "2-23-1-панель-с-реле-пр-144", "excerpt": "Общий вид панели ПР-144 представлен на рис.86.\n\nНа панели установлены реле и контакторы:\n\n| К25- тип КПД110Е Рп8- тип РЭВ811Т | КД- тип РЭВ811Т РПО- тип КПД110Е |\n|---|---|\n\n![](img/elek_087.jpg)\n\nРис.86 Панель ПР-144\n\n**Контактор К25**\n\nКонтактор К25 предназначен для размыкания цепи 25-го поездного провода при торможении от АРС.\n\nКатушка контактора получает питание при сборе схемы на тормоз через устройство АРС по проводу 33Ж. Замыкающий контакт К25 включен в цепь 25-го провода, через который получает питание 25-й поездной провод, подготавливая работу схемы в режиме ручного реостатного торможения. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4490) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Принцип работы", "anchor": "принцип-работы", "excerpt": "В блоке управления наполнение тормозных цилиндров и выпуск воздуха из них осуществляется с помощью реле давления (РД), применяемому в паре с краном 013. К питательному клапану реле давления подключен сжатый воздух из ЗР. В управляющую полость реле давления сжатый воздух поступает через: воздухораспределитель, вентиль замещения №1 и вентиль замещения №2.\n\nМаксимальное давление в тормозных цилиндрах регулируется авторежимом (в зависимости от загрузки вагона давление в ТЦ 2,5 – 4.0 кгс/см²).\n\nСжатый воздух из ЗР регулируется авторежимом автоматически и подается через воздухораспределитель или вентили замещения в управляющую полость реле давления, которая отвечает за наполнение ТЦ. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4492) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "Асотп «игла» на линии", "anchor": "асотп-игла-на-линии", "excerpt": "**Распор. 154Т**\n\n«3.1. При появлении на блоке ЦБКИ индикации о неисправности (индикатор желтого цвета) АСОТП «Игла-М.5К-Т» с СКТБ, машинист обязан проконтролировать информацию на экране ЦБКИ.\n\nПри переходе ЦБКИ в рабочий режим (отсутствует индикация на экране) контрольная проверка работы системы производится нажатием на кнопку № 4 ЦБКИ.\n\n3.1.1. …", "how": "kw", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4493) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Порядок движения поездов", "anchor": "порядок-движения-поездов", "excerpt": "18.25. Скорость движения электропоездов должна быть:\n\n**не более 35 км/ч:**\n\n- на линии, где основным средством сигнализации при движении поездов является АЛС-АРС, при следовании поезда с отключенными устройствами АЛС-АРС под контролем устройств ограничения скорости по сигналам автоблокировки;\n\n- на линии, где основным средством сигнализации при движении поездов является АЛС-АРС, при следовании поезда без пассажиров с отключенными устройствами АЛС-АРС и устройствами ограничения скорости (при управлении локомотивной бригадой по сигналам автоблокировки); …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4494) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Порядок действий при обнаружении людей на путях в период движения поездов", "anchor": "порядок-действий-при-обнаружении-людей-на-путях-в-период-дви", "excerpt": "1.91. В случае обнаружения в тоннеле людей, не подающих сигнал «Внимание люди!» при приближении поезда, машинист, подав оповестительный сигнал, обязан:\n\n- если человек (группа людей) находится в габарите подвижного состава, принять меры к немедленной остановке поезда и далее действовать в зависимости от сложившихся обстоятельств;\n\n- если человек (группа людей) находится вне габарита подвижного состава и нет возможности остановить поезд перед ним (ними), максимально снизить скорость и проследовать на станцию (при наличии возможности — остановить поезд и вывезти людей на станцию);\n\n- об обнаружении людей в тоннеле и принятых мерах сообщить поездному диспетчеру; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4495) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 9. Звуковые сигналы", "anchor": "глава-9-звуковые-сигналы", "excerpt": "9.2. Оповестительный сигнал один длинный свисток подвижного состава подается:\n\n- при проследовании платформы станции без остановки;\n\n- при нахождении пассажиров у края платформы за линией ограничения;\n\n- в случае нахождения людей в тоннеле;\n\n- при приближении к сигнальному знаку «С» хозяйственного поезда, первого электропоезда, каждого электропоезда при включенном освещении тоннеля;\n\n- при приближении хозяйственного поезда к находящимся на пути людям, съемным подвижным единицам;\n\n- в других случаях, установленных *управлением метрополитена*. …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4496) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "9. постановка состава в ночной или длительный", "anchor": "9-постановка-состава-в-ночной-или-длительный", "excerpt": "", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4497) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 596, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути - входной светофор Г59 ,\n\n- знак «граница станции», установленный на ПК 59+94.\n\nПо II главному пути – светофор Г48,\n\n- светофор 50.", "how": "clause", "doc_code": "ТРА Геологическая", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4500) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Резервная схема управления", "anchor": "резервная-схема-управления", "excerpt": "Схемой резервного управления вагоном или электропоездом следует пользоваться во всех случаях потери управления из головной кабины от контроллера машиниста, при потере управления дверьми на нормальной схеме, но при этом следует убедиться:\n\n1. во включенном положении автоматика А54 и ВУ;\n\n2. во включенном состоянии контактов УАВА;\n\n3. в отсутствии воздуха в ТЦ;\n\n4. в наличии высокого напряжения;\n\n5. в закрытом положении дверей;\n\n6. во включенном состоянии АРС;\n\n7. в наличии низкого напряжения (по вольтметру).\n\nЕсли все семь условий выполняются, а электрические цепи не работают, следует перейти на резервное управление. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4501) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Схема резервного управления «ход 1»", "anchor": "схема-резервного-управления-ход-1", "excerpt": "При повороте вала КРУ в «Ход 1» размыкаются контакты в проводах **15 - Д8** и замыкаются в проводах **Б3 - 7В**, **33Ю/2 – Б4**, **1 - земля**, **5 – земля**, **20 - земля**, **Б15 - Ф7**, **Б15 - Д1**.\n\nВ результате поездные провода **1, 5, 20** через контакты КРУ заземляются, а провода **Д1, Ф7, 28** и **Б4** ставятся под напряжение по следующей цепи:\n\n**+Б → ПА (2х20А) → П11 → А44 → Б3** → замкнутые контакты КРУ в проводах **Б3 – 7В** и далее к тумблеру АРС. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4503) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "8. приемка подвижного состава и асотп “игла” перед выходом на линию", "anchor": "8-приемка-подвижного-состава-и-асотп-игла-перед-выходом-на-л", "excerpt": "8.1. Приемка подвижного состава машинистом поезда производится согласно Инструкция «По обслуживанию электропоездов метрополитена машинистом (в одно лицо)», с учетом оборудования состава АСОТП «ИГЛА». После включения АкБ всех вагонов машинист обязан проконтролировать исправность АСОТП «ИГЛА» по показаниям панели блока ЦБКИ при включении АкБ головного вагона.\n\nПри необходимости, контрольная проверка работы системы осуществляется нажатием на кнопку № 4 ЦБКИ. На дисплее отображается количество подсоединенных вагонов, дата и время, после чего ЦБКИ переходит в дежурный режим.", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4504) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Порядок движения поездов", "anchor": "порядок-движения-поездов", "excerpt": "18.25. Скорость движения электропоездов должна быть:\n\n**не более 35 км/ч:**\n\n- на линии, где основным средством сигнализации при движении поездов является АЛС-АРС, при следовании поезда с отключенными устройствами АЛС-АРС под контролем устройств ограничения скорости по сигналам автоблокировки;\n\n- на линии, где основным средством сигнализации при движении поездов является АЛС-АРС, при следовании поезда без пассажиров с отключенными устройствами АЛС-АРС и устройствами ограничения скорости (при управлении локомотивной бригадой по сигналам автоблокировки); …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4505) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Движение поездов при неисправности основных средств сигнализации", "anchor": "движение-поездов-при-неисправности-основных-средств-сигнализ", "excerpt": "1.97. На линии, где АЛС-АРС является основным средством сигнализации при движении поездов, при неисправности двух и более смежных рельсовых цепей движение поездов осуществляется следующим образом:\n\n- поездной диспетчер передает на все поезда устное предупреждение о неисправности путевых устройств АЛС-АРС;\n\n- после получения предупреждения каждый машинист останавливает поезд на первой неисправной по ходу движения рельсовой цепи, докладывает об остановке и показании указателя АЛС поездному диспетчеру и, после получения подтверждения, следует со скоростью не более 20 км/ч до появления разрешающего показания на указателе АЛС; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4506) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 10. Сигналы тревоги", "anchor": "глава-10-сигналы-тревоги", "excerpt": "10.1. Сигналы тревоги подаются гудками силовых установок, сиренами, свистками подвижного состава, рожками.\n\n10.2. Сигнал «Общая тревога» подается группами из одного длинного и трех коротких звуков\n\n**— ••• — ••• — •••**\n\nв следующих случаях:\n\n- при обнаружении на пути или в тоннеле препятствия или неисправности, угрожающей безопасности движения;\n\n- при необходимости снять напряжение с контактного рельса;\n\n- при крушении поезда и в других случаях, когда требуется помощь;\n\n- при потере подвижным составом тормозного эффекта, если создается угроза наезда на препятствие или людей.\n\nСигнал подается при необходимости каждым работником метрополитена.\n\n10.3. …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4507) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "При заезде в электродепо и сдаче состава", "anchor": "при-заезде-в-электродепо-и-сдаче-состава", "excerpt": "1.  После остановки поезда на конечной станции машинист открывает двери поезда, переводит рукоятку контроллера в положение «Тормоз-2» или «Тормоз-3» (вагоны 81-717.6) в зависимости от серии подвижного состава и убеждается в том, что состав заторможен. Передаёт информацию для пассажиров по радиооповещению (включением радиоинформатора или голосом по радиооповещению): «Посадки нет, поезд следует в депо. Посторонним, просьба, освободить вагоны». Встаёт со своего рабочего места и наблюдает за высадкой пассажиров по станционному и поездному зеркалам.\n\n2.  После высадки пассажиров и обращения к машинисту работника СТБ с информацией об окончании проверки документов, закрывает двери поезда. …", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4508) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "10. Действия машиниста при возникновении неисправности в цепях АЛС-АРС.", "anchor": "10-действия-машиниста-при-возникновении-неисправности-в-цепя", "excerpt": "10.1. Признаками неисправности в цепях поездных устройств АЛС-АРС, при которых невозможно дальнейшее движение поезда под контролем устройств АРС, являются:\n\n-отсутствие сигнального показания на указателе АЛС;\n\n-отсутствие питания ЭПВ;\n\n-постоянно сигнализирующая лампа «ЛКВД»;\n\n- наличие давления в ТЦ от ВЗ №1 или ВЗ №2 на всем поезде (не отпуск тормозов);\n\nПри неисправности кнопок бдительности машинист обязан воспользоваться педалью бдительности.\n\n10.2. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4509) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 582, "title": "1.3 Границы станции:", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути соединительной ветви - выходной светофор Е1М.\n\nПо II главному пути соединительной ветви - выходной светофор Е2 М.", "how": "clause", "doc_code": "ТРА Депо", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4511) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "8.4 Цепь управления и сигнализации положения дверей", "anchor": "8-4-цепь-управления-и-сигнализации-положения-дверей", "excerpt": "Чтобы управлять дверями необходимо реверсивный вал КВ установить в положение «Вперед» или «Назад», замыкается кулачковый элемент провода «Д» и на кнопки управления дверями питание поступает по цепи: 10-й провод, А21, провод «Д», КЭ провода «Д», провод «Д1», кнопки управления дверями.\n\nСхема управления и сигнализации положения дверей изображена на рис.149,150.\n\nВыключатель переключения дверей «ВПД» имеет две пары контактов и при его переключении питание подается к кнопкам открытия левых или правых дверей. В эти кнопки, установленные в 5-м и 7-м блоках пульта управления, вмонтированы лампочки. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4512) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Срывной клапан", "anchor": "срывной-клапан", "excerpt": "Предназначен для экстренной разрядки ТМ при проезде запрещающего показания светофора или инерционной скобы автостопа со скоростью выше установленной. Срывной клапан установлен на правой буксе 1-й колесной пары головного вагона. Габарит скобы срывного клапана 53-55 мм. Это расстояние от нижней точки скобы срывного клапана до уровня головок рельсов.\n\nСрывной клапан состоит из корпуса и соединенной с ним четырьмя болтами через резиновое уплотнение крышки. В корпусе установлен эксцентрик, жестко связанный со скобой. Вертикальное положение скобы обеспечивается усилением нажимного стакана и 2-х нажимных пружин на эксцентрике. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4514) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Принцип работы", "anchor": "принцип-работы", "excerpt": "В блоке управления наполнение тормозных цилиндров и выпуск воздуха из них осуществляется с помощью реле давления (РД), применяемому в паре с краном 013. К питательному клапану реле давления подключен сжатый воздух из ЗР. В управляющую полость реле давления сжатый воздух поступает через: воздухораспределитель, вентиль замещения №1 и вентиль замещения №2.\n\nМаксимальное давление в тормозных цилиндрах регулируется авторежимом (в зависимости от загрузки вагона давление в ТЦ 2,5 – 4.0 кгс/см²).\n\nСжатый воздух из ЗР регулируется авторежимом автоматически и подается через воздухораспределитель или вентили замещения в управляющую полость реле давления, которая отвечает за наполнение ТЦ. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4515) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Общие требования", "anchor": "общие-требования-5", "excerpt": "18.34. При ведении поезда (состава) машинист, помощник машиниста обязаны:\n\n- обеспечить безопасное движение с точным соблюдением расписания следования поезда (для хозяйственных поездов — с точным соблюдением плана работ);\n\n- следить за свободностью пути, сигналами, сигнальными указателями и знаками, правильным положением стрелок по маршруту следования, за движением поездов и составов на смежных путях, принимая меры к остановке при угрозе безопасности движения или жизни людей; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4516) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Порядок действий при взрезе централизованной стрелки", "anchor": "порядок-действий-при-взрезе-централизованной-стрелки", "excerpt": "2.29. При приближении подвижного состава к стрелке, установленной не по маршруту следования, машинист должен принять меры к остановке, не допуская взреза стрелки.\n\nЕсли допущен взрез стрелки, машинист должен:\n\n- остановить подвижной состав и принять меры, исключающие его произвольный уход;\n\n- доложить поездному диспетчеру о взрезе стрелки, установленной не по маршруту следования;\n\n- – затребовать закрытие пути и снятие напряжения с контактного рельса.\n\nПосле требования машиниста поездной диспетчер обязан своим приказом закрыть станционный путь или путь перегона (участка). …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4517) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 12. Аварийно-оповестительный сигнал", "anchor": "глава-12-аварийно-оповестительный-сигнал", "excerpt": "12.1. Аварийно-оповестительный сигнал служит для вызова определенных категорий работников, находящихся в тоннеле.\n\n12.2. Аварийно-оповестительный сигнал на перегон подается дежурным по станции по указанию поездного диспетчера путем отключения и включения рабочего освещения (мигания) в течение 1 минуты.\n\nПо этому сигналу все руководители работ (осмотров) и работники, производящие работы (осмотры) в одно лицо, а также машинисты поездов, на которых отсутствует или неисправна поездная радиосвязь, должны немедленно связаться с поездным диспетчером по тоннельной связи.", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4518) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "2. порядок действий машиниста электропоезда при приемке подвижного состава без подачи высокого напряжения", "anchor": "2-порядок-действий-машиниста-электропоезда-при-приемке-подви", "excerpt": "**Главное в разделе:**\n\n- Выходит, из кабины управления хвостового вагона и следует через торцевые двери по салонам вагонов в кабину управления головного вагона. (п. 3)\n- - положение АВ в вагонах серии 81-717.5М(в промежуточных вагонах должны быть отключены А10, А54, остальные включены); (п. 4)\n- - положение АВ в вагонах серии 81-717.6 (в промежуточных вагонах должны быть отключены SF-7 и SF-54, остальные включены); (п. 4)\n- - на вагоне серии 81-717.6 необходимо активировать БУ-ЦИК, нажатием на кнопку «УСТАНОВКА В НАЧАЛО». (п. 2) …", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4519) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 624, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути - светофор ПЛ69,\n\n- знак «Граница станции», установленный на ПК 70+46,\n\nПо II главному пути - светофор ПЛ54,\n\n- светофор 60М.", "how": "clause", "doc_code": "ТРА Площадь 1905 года", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4522) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Цепь мотор – компрессора и его защита", "anchor": "цепь-мотор-компрессора-и-его-защита", "excerpt": "**Включение МК** осуществляется с помощью выключателя мотор-компрессора ВМК. При включении тумблера ВМК создается цепь на катушку контактора компрессора КК:\n\n**+АКБ** → **предохранители ПА1 (30А)→провод +Б → замкнутые контакты ВБ** → **провод Б12 →замк­нутые контакты ВБ** → **провод Б16 → А-56 →провод 10 → замкнутые контакты А-10** (управление МК) → **замкнутые контакты тумбле­ра ВМК →синхронизирующий провод 44 →контакты регулятора давления АК-11Б →провод 22 →кондуит → СК-1, СК-2, ЭКК → кондуит → провод 22 каждого вагона → замкнутые контакты А-22** → **диод** → **катушка КК, шунтиро­ванная резистором** → **размыкающие контакты ТРК** (тепловое реле мотор-компрессора) → «**земля»**. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4523) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 332, "title": "Торможение 1, 2, 3 ступенью км", "anchor": "торможение-1-2-3-ступенью-км", "excerpt": "Давление воздуха НМ подводится к АР и к питательному клапану РД. На выходе АР поддерживает давление в зависимости от загрузки вагона. Это давление подается к ВЗ№2, а к ВЗ№1 через ДД и к питательному клапану ВР.\n\nПри 1-й ступени торможения машинист при помощи КМ снижает давление в ТМ до 4,3 атм. При этом ОДР соединяет ТМ с камерой разрядки, обеспечивая ускоренное срабатывание тормозов. ВР реагирует на снижение давления в ТМ и устанавливает на своем выходе давление 0,7 атм. Это давление через КП подается в управляющую полость РД, которое, выполняя команду, наполняет ТЦ из НМ также до 0,7 атмосфер. Зависимость наполнения ТЦ от загрузки вагона при этом не обеспечивается. …", "how": "kw", "doc_code": "Метод. Пневмо 5М", "auto": true, "note": "«0-13» из диктовки — это кран машиниста усл. № 013 (на промежуточных вагонах — кран № 013-1); название сверено с конспектом пневматики."}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4525) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "1. при нахождении поезда на станции:", "anchor": "1-при-нахождении-поезда-на-станции", "excerpt": "1.1. открыть двери вагонов для высадки пассажиров;\n\n1.2. сделать объявление пассажирам: «Пассажиров прошу выйти из вагонов и покинуть станцию»;\n\n1.3. доложить поездному диспетчеру;\n\n1.4. затребовать снятие напряжения с контактного рельса;\n\n1.5. привести кабину управления в нерабочее состояние, затормозить головной вагон стояночным тормозом;\n\n1.6. при условии отсутствия угрозы жизни и здоровью принять меры по тушению пожара в начальной стадии первичными средствами пожаротушения.", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4526) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Общие требования", "anchor": "общие-требования-5", "excerpt": "18.37. Машинисту электропоезда запрещается допускать в кабину управления электропоездом (маневровым составом) лиц, не имеющих права проезда в кабине управления.\n\nПраво проезда в кабине управления электропоезда (маневрового состава) имеют следующие работники метрополитена:\n\n- директор метрополитена и его заместители;\n\n- работники аппарата по безопасности движения;\n\n- начальник службы подвижного состава и его заместители;\n\n- лица, проходящие стажировку на должность машиниста электропоезда (по списку, утвержденному начальником службы подвижного состава); …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4527) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Особенности производства маневров хозяйственных поездов на парковых и деповских путях", "anchor": "особенности-производства-маневров-хозяйственных-поездов-на-п", "excerpt": "6.70. Стоящий на парковых и деповских путях подвижной состав, с которым не производятся маневры, должен быть надежно закреплен от ухода тормозными башмаками, ручными или стояночными тормозами.\n\nМаневровые составы (отдельные или сцепленные между собой вагоны электроподвижного состава), с которыми не производятся маневры, при необходимости могут находиться на парковых путях в отстое, при этом они должны быть закреплены (заторможены) стояночными тормозами. Должны быть заторможены все исправные стояночные тормоза. О закреплении состава машинист оформляет запись в Журнале технического состояния вагонов. Ответственность за закрепление маневрового состава несет маневровый машинист. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4528) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 12. Аварийно-оповестительный сигнал", "anchor": "глава-12-аварийно-оповестительный-сигнал", "excerpt": "12.1. Аварийно-оповестительный сигнал служит для вызова определенных категорий работников, находящихся в тоннеле.\n\n12.2. Аварийно-оповестительный сигнал на перегон подается дежурным по станции по указанию поездного диспетчера путем отключения и включения рабочего освещения (мигания) в течение 1 минуты.\n\nПо этому сигналу все руководители работ (осмотров) и работники, производящие работы (осмотры) в одно лицо, а также машинисты поездов, на которых отсутствует или неисправна поездная радиосвязь, должны немедленно связаться с поездным диспетчером по тоннельной связи.", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4529) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "6.обязанности машиниста при выезде из электродепо", "anchor": "6-обязанности-машиниста-при-выезде-из-электродепо", "excerpt": "1.  Перед выездом из электродепо, машинист обязан убедиться в том, что передвижные кабели с токоприемников сняты, за исключением вагона, которым выводится состав, трап и ограждения токоприемников находятся вне габарита ЭПС, на рельсах нет посторонних предметов, рукав воздушной деповской магистрали отсоединен от напорной магистрали головного вагона.\n\nМашинист закрывает двери в кабину управления на замок. Приводит кабину управления в рабочее состояние (тумблеры «Блок питания» (ИП), «Освещение салона» и «МК» не включает). Открывает форточку в кабине управления. Закрывает раздвижные двери состава.\n\n2. …", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4530) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "5. Порядок перехода на РУ:", "anchor": "5-порядок-перехода-на-ру", "excerpt": "5.1. Затормозить поезд (состав) полным служебным торможением;\n\n5.2. Перекрыть кран ЭПВ, выключить тумблер (переключатель) АРС;\n\n5.3. Перевести реверсивный вал в нулевое положение и извлечь реверсивную рукоятку из КВ (КРО);\n\n5.4. Выключить ВУ (на вагонах 81-717.6–отключить SF-6). Проверить А-44 на вагонах 81-717.5М и SF-9 на вагонах 81-717.6 (должны быть включены);\n\n5.5. Установить реверсивную рукоятку в КРУ (КРР). На вагонах 81-717.5М повернуть вал КРУ в положение, соответствующее режиму ведения поезда («Ход-1» или «Ход-2»). На вагонах 81-717.6 установить КРР в положение «Вперед»;\n\n5.6. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4531) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 459, "title": "2. Электрическая (контактная)часть:", "anchor": "2-электрическая-контактная-часть", "excerpt": "**Главное в разделе:**\n\n- Перед началом проверки, зарядив ТМ до 5 ат., необходимо перекрыть концевые краны ТМ между первым и вторым вагоном.\n- После этого, при помощи крана машиниста, необходимо разрядить ТМ головного вагона до Давления 2.7 – 2.9 ат. и проконтролировать срабатывание АВУ-045 по загоранию лампы АВУ-045 на пульте управления.\n- При выявлении перекрытого крана ТМ, необходимо вновь открыть кран.\n- Если при следовании по составу неисправностей не выявлено, то необходимо в хвостовой кабине отключить тумблер АВУ-045. …", "how": "kw", "doc_code": "Конспект Пневматика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4532) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 610, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "**Со стороны станции “Уралмаш”**\n\nПо четному пути - входной светофор КС108.\n\nПо нечетному пути - выходной светофор 101.\n\n**Со стороны станции “Электродепо Калиновское”**\n\nПо четному пути - входной светофор КС4.\n\nПо нечетному пути - входной светофор КС3.", "how": "clause", "doc_code": "ТРА Проспект Космонавтов", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4533) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 304, "title": "2. Отличительные особенности вагонов серии 81-717/714.6", "anchor": "2-отличительные-особенности-вагонов-серии-81-717-714-6", "excerpt": "**Главное в разделе:**\n\n- Не допускается соединения ЭКК вагонов модели 81-717.6 /7 14.6 с вагонами других типов.\n- При работе должен находиться в положении «Откл.» (в положение «Вкл.» происходит отключение вентиля замещения №1, шунтирование контактов 1-го провода АВУ-045 и электрической части УАВА).\n- При нормальной работе должен находиться в положении «Откл.».\n- При нормальной работе должен находиться в положении «Откл.».\n- В нерабочей кабине управления должен быть обязательно выключен.\n- При работе должен быть всегда включен. …", "how": "kw", "doc_code": "Метод. 81-717.6", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4536) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Общие требования", "anchor": "общие-требования-5", "excerpt": "18.38. В пути следования машинисту запрещается:\n\n- превышать скорости, установленные настоящей Инструкцией, приказом *директора метрополитена*, сигналами и предупреждениями;\n\n- отвлекаться от управления поездом (составом), наблюдения за сигналами, свободностью и состоянием пути;\n\n- при работе с помощником машиниста приводить электропоезд (состав) в движение без его команды или сигнала;\n\n- отключать исправные устройства, обеспечивающие безопасность движения электропоезда (состава) (АЛС-АРС, УАВА и другие), без надобности пользоваться педалью (кнопкой) бдительности.", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4538) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "ГЛАВА 1. Движение электроподвижного состава", "anchor": "глава-1-движение-электроподвижного-состава", "excerpt": "1.1. Движение поездов на линии производится:\n\n- – при выключенной автоблокировке –– по показаниям указателя АЛС и показаниям светофоров полуавтоматического действия, отключенные светофоры автоматического действия проследуются безостановочно по показаниям указателя АЛС;\n\n- – при включенной автоблокировке –– по показаниям указателя АЛС, показаниям светофоров полуавтоматического и автоматического действия.\n\n1.2. При показании на указателе АЛС «0» машинист обязан:\n\n- остановить подвижной состав;\n\n- если в течение 30 секунд стоянки показание указателя АЛС не изменится на разрешающее — сообщить поездному диспетчеру; …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4539) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "4. действия машиниста при приемке состава", "anchor": "4-действия-машиниста-при-приемке-состава", "excerpt": "**Главное в разделе:**\n\n- При нахождении реверсивной рукоятки в контроллере машиниста в одном из рабочих положений \"Вперёд\" или \"Назад\" и запрещающем показании светофора машинист встает со своего рабочего места и ждет стоя открытия светофора. (п. 10)\n- Если реверсивная рукоятка вне контроллера машиниста и на светофоре запрещающее пока­зание, то за его показанием машинист может наблюдать сидя. (п. 10) …", "how": "kw", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4541) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 582, "title": "1.4 Виды и месторасположение связи, оповещения и сигнализации:", "anchor": "1-4-виды-и-месторасположение-связи-оповещения-и-сигнализации", "excerpt": "1.5 Сведения о путях:\n\n|  |  | Длина путей |  |  |  |  |  |  |  |\n|---|---|---|---|---|---|---|---|---|---|\n| № | Наименование пути и его назначение | Полная | Полезная | Налич. контак. рельса |  |  |  |  |  |\n|  |  | от | через стр. | до | м | от | до | м |  |\n| 1. | 2. | 3. | 4. | 5. | 6. | 7. | 8. | 9. | 10. |\n| I | главный | СвЧ1 | 1,3,7,9,13,17, | стр19 | 213 | - | - | - | да |\n| II | главный | СвЧ2 | 2,4,8, 10,14,16 | стр20 | 192 | - | - | - | да |\n| 1 | парковый | стр21 | 23 | свД1 | 84 | - | - | - | да |\n| 2 | парковый | стр23 | - | свД2 | 57 | - | - | - | да |\n| 3 | парковый | стр15 | 21,25 | свД3 | 150 | - | - | - | да |\n| 4 | парковый | стр25 | - | свД4 | 37 | - | - | - | да | …", "how": "clause", "doc_code": "ТРА Депо", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4544) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 189, "title": "Глава 1. Общие сведения о вагонах", "anchor": "глава-1-общие-сведения-о-вагонах", "excerpt": "Вагоны моделей 81-717.5М и 81-714.5М являются дальнейшей модификацией вагонов 81-717, 81-714. Их серийное производство освоено на Мытищинском машзаводе и на Ленинградском вагоностроительном заводе.\n\nВагон модели 81-717.5М имеет кабину управления и используется в качестве головного вагона; вагон модели 81-714.5М кабину управления не имеет и используется в качестве промежуточного вагона.\n\nУказанные вагоны предназначены для перевозок пассажиров на линиях метрополитена, построенных в соответствии со СНиП11-40-80 в составах, управляемых в «одно лицо» (машинист). С этой целью головные вагоны оборудованы аппаратурой АЛС-АРС. …", "how": "kw", "doc_code": "Конспект Электрика", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4545) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 231, "title": "5. действия машиниста электропоезда при срабатывании системы «игла» на пожар при работе на линии", "anchor": "5-действия-машиниста-электропоезда-при-срабатывании-системы-", "excerpt": "**Главное в разделе:**\n\n- При сообщении АСОТП «Игла» о пожаре в контролируемом отсеке машинист ОБЯЗАН: (п. 5.3)\n- - после остановки поезда на станции немедленно открыть двери вагонов для высадки пассажиров; (п. 5.3)\n- При автоматическом тушении пожара АСОТП «Игла» (сработал огнетушитель в контролируемом отсеке), машинист ОБЯЗАН: (п. 5.3.1)\n- При отсутствии признаков пожара (срабатывание огнетушителя в отсеке не происходило, отсутствуют дым, запах гари или нагретого металла, огонь, тление и т.п.) машинист ОБЯЗАН: (п. 5.3.2)\n- - дальнейшее следование поезда допускается с пассажирами до станции «Проспект Космонавтов», далее в депо. (п. 5.3.2) …", "how": "clause", "doc_code": "АСОТП Игла", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4548) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Особенности вождения поездов (составов)", "anchor": "особенности-вождения-поездов-составов", "excerpt": "18.45. Перегонка неисправного состава в электродепо должна производиться под руководством и в сопровождении должностных лиц. Перечень неисправностей, при которых подвижной состав требует сопровождения:\n\n- неисправность системы АЛС-АРС;\n\n- неисправности, при которых управление составом возможно только из хвостовой кабины;\n\n- неисправности, при которых колесная пара устанавливается на вспомогательную тележку;\n\n- неисправности, при которых отжимаются башмаки токоприемников;\n\n- после схода или столкновения подвижного состава.\n\nПеречень лиц, осуществляющих сопровождение подвижного состава при неисправностях:\n\n- заместитель начальника службы подвижного состава по эксплуатации; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4549) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Виды письменных предупреждений", "anchor": "виды-письменных-предупреждений", "excerpt": "4.1. Письменные предупреждения подразделяются на краткосрочные и длительные.\n\nКраткосрочные предупреждения выдаются:\n\n- на первые пять поездов (составов) после производства работ в период «ночного окна» (по перечню, установленному в п. 1.23 настоящей Инструкции);\n\n- при проведении плановых работ, а также в экстренных случаях в связи с производством непредвиденных работ для обеспечения особых условий следования поездов (составов).\n\nДлительные предупреждения устанавливаются в период производства предвиденных работ с большим объемом и в сложных условиях, а при необходимости и в иных случаях, на основании приказов, распоряжений или указаний по метрополитену.\n\n4.2. …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4550) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "ГЛАВА 11. Сигналы о подаче и снятии напряжения с контактного рельса", "anchor": "глава-11-сигналы-о-подаче-и-снятии-напряжения-с-контактного-", "excerpt": "11.3. Оповещение о предстоящей подаче напряжения на контактный рельс в электродепо производится дежурным по электродепо в следующем порядке:\n\n- оповещением по сети громкоговорящего оповещения словами — «Подаю напряжение на деповской путь № ...»;\n\n- включением звонковой сигнализации на деповском пути в течение 10 секунд.\n\nПри наличии напряжения на соответствующем деповском пути включаются красным мигающим огнем сигнальные лампы над путем, в канаве (при ее наличии) и на сигнальном пульте разъединителя.", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4551) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "9.1 Порядок переключения БАРС-С в режим УОС при неисправности ЭПВ:", "anchor": "9-1-порядок-переключения-барс-с-в-режим-уос-при-неисправност", "excerpt": "- остановить поезд;\n\n- затормозить состав ПСТ;\n\n- затребовать у ДЦХ включения автоблокировки;\n\n- перекрыть кран ЭПВ, включить переключатель «УОС», нажать ПБ;\n\n- следовать со скоростью допустимой устройствами УОС не более 35 км/ч;\n\n- затребовать размен состава у ДЦХ;\n\n- высадить пассажиров на ближайшей станции и следовать в депо (станцию с путевым развитием).", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4553) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 624, "title": "1.3 Границы станции", "anchor": "1-3-границы-станции", "excerpt": "По I главному пути - светофор ПЛ69,\n\n- знак «Граница станции», установленный на ПК 70+46,\n\nПо II главному пути - светофор ПЛ54,\n\n- светофор 60М.", "how": "clause", "doc_code": "ТРА Площадь 1905 года", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4555) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "1. при нахождении поезда на станции:", "anchor": "1-при-нахождении-поезда-на-станции", "excerpt": "1.1. открыть двери вагонов для высадки пассажиров;\n\n1.2. сделать объявление пассажирам: «Пассажиров прошу выйти из вагонов и покинуть станцию»;\n\n1.3. доложить поездному диспетчеру;\n\n1.4. затребовать снятие напряжения с контактного рельса;\n\n1.5. привести кабину управления в нерабочее состояние, затормозить головной вагон стояночным тормозом;\n\n1.6. при условии отсутствия угрозы жизни и здоровью принять меры по тушению пожара в начальной стадии первичными средствами пожаротушения.", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4559) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 217, "title": "Порядок действий при вынужденной остановке поезда (состава)", "anchor": "порядок-действий-при-вынужденной-остановке-поезда-состава", "excerpt": "18.46. При вынужденной остановке поезда машинист обязан:\n\n- остановить поезд по возможности на площадке и прямом участке пути, если не требуется экстренной остановки;\n\n- после остановки доложить об этом поездному диспетчеру и в зависимости от профиля пути затормозить поезд стояночными или ручными тормозами;\n\n- выяснить возможность дальнейшего следования;\n\n- принять меры к устранению возникшего препятствия для движения;\n\n- после устранения препятствия для движения доложить об этом поездному диспетчеру и продолжить следование поезда; …", "how": "clause", "doc_code": "ИФИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4560) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 203, "title": "Порядок действий при взрезе централизованной стрелки", "anchor": "порядок-действий-при-взрезе-централизованной-стрелки", "excerpt": "2.29. При приближении подвижного состава к стрелке, установленной не по маршруту следования, машинист должен принять меры к остановке, не допуская взреза стрелки.\n\nЕсли допущен взрез стрелки, машинист должен:\n\n- остановить подвижной состав и принять меры, исключающие его произвольный уход;\n\n- доложить поездному диспетчеру о взрезе стрелки, установленной не по маршруту следования;\n\n- – затребовать закрытие пути и снятие напряжения с контактного рельса.\n\nПосле требования машиниста поездной диспетчер обязан своим приказом закрыть станционный путь или путь перегона (участка). …", "how": "clause", "doc_code": "ИДП", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4561) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 261, "title": "Постоянные сигнальные знаки", "anchor": "постоянные-сигнальные-знаки", "excerpt": "5.5. Знаки «Предельный столбик» и «Предельная рейка» указывают место, далее которого на пути нельзя устанавливать подвижной состав в направлении стрелочного перевода или глухого пересечения (рис. 5.8 и 5.9).\n\nЗнак «Предельный столбик» устанавливается на парковых путях посередине междупутья, в месте, где расстояние между осями сходящихся путей:\n\n- не предназначенных для обращения подвижного состава железных дорог Российской Федерации — 3400 мм;\n\n- предназначенных для обращения подвижного состава железных дорог Российской Федерации — 4100 мм.\n\nЗнак «Предельная рейка» устанавливается в междупутье в тоннелях, где расстояние между осями сходящихся путей — 3400 мм.\n\n5.6. …", "how": "clause", "doc_code": "ИСИ", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4562) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 76, "title": "8.3 Обязанности машиниста", "anchor": "8-3-обязанности-машиниста", "excerpt": "**выводящего состав с пути оборота**\n\n1.  Машинист, выводящий состав с пути оборота на путь отправления, находясь на платформе, прослушивает прибывающий поезд. После остановки поезда и открытия дверей, входит в четвёртую дверь хвостового вагона и проверяет высадку пассажиров, отсутствие посторонних предметов,а также наличии огнетушителей и противопожарных полотен в последних двух вагонах. После окончания высадки пассажиров, машинист поднимает вверх руку ладонью в сторону головного вагона. Это означает для вводящего машиниста, что пассажиры высажены, разрешается закрыть двери состава. …", "how": "clause", "doc_code": "Э1Е22Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4563) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 90, "title": "5. Порядок перехода на РУ:", "anchor": "5-порядок-перехода-на-ру", "excerpt": "5.3. Перевести реверсивный вал в нулевое положение и извлечь реверсивную рукоятку из КВ (КРО);\n\n5.4. Выключить ВУ (на вагонах 81-717.6–отключить SF-6). Проверить А-44 на вагонах 81-717.5М и SF-9 на вагонах 81-717.6 (должны быть включены);\n\n5.5. Установить реверсивную рукоятку в КРУ (КРР). На вагонах 81-717.5М повернуть вал КРУ в положение, соответствующее режиму ведения поезда («Ход-1» или «Ход-2»). На вагонах 81-717.6 установить КРР в положение «Вперед»;\n\n5.6. Включить тумблер (переключатель) АРС, подтвердить кнопками бдительности включение устройств АРС, открыть кран ЭПВ;\n\n5.7. Убедиться в закрытии дверей поезда;\n\n5.8. Отпустить пневматические тормоза;\n\n5.9. …", "how": "clause", "doc_code": "Э2Е21Т", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4564) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 582, "title": "2 Прием и отправление поездов (составов):", "anchor": "2-прием-и-отправление-поездов-составов", "excerpt": "**2.1 Прием поезда (состава) на станцию или отправление поезда (состава) со станции при запрещающем показании (красный огонь, погасший огонь, непонятное показание) входного или выходного светофора**\n\n**Прием на станцию** при запрещающем показании (один красный, погасший огонь, непонятное показание) на входном светофоре Ч1 или Ч2 полуавтоматического действия допускается после остановки перед светофором:\n\n1. По пригласительному сигналу.\n\n2. При неисправности пригласительного сигнала:\n\n- по приказу поездного диспетчера, переданному поездным диспетчером машинисту по поездной радиосвязи, поездной диспетчерской или тоннельной связи, …", "how": "clause", "doc_code": "ТРА Депо", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4565) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 346, "title": "Резервная схема управления", "anchor": "резервная-схема-управления", "excerpt": "Схемой резервного управления вагоном или электропоездом следует пользоваться во всех случаях потери управления из головной кабины от контроллера машиниста, при потере управления дверьми на нормальной схеме, но при этом следует убедиться:\n\n1. во включенном положении автоматика А54 и ВУ;\n\n2. во включенном состоянии контактов УАВА;\n\n3. в отсутствии воздуха в ТЦ;\n\n4. в наличии высокого напряжения;\n\n5. в закрытом положении дверей;\n\n6. во включенном состоянии АРС;\n\n7. в наличии низкого напряжения (по вольтметру).\n\nЕсли все семь условий выполняются, а электрические цепи не работают, следует перейти на резервное управление. …", "how": "kw", "doc_code": "Метод. Схемы 5М", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4566) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Тормозной воздухораспределитель", "anchor": "тормозной-воздухораспределитель", "excerpt": "Предназначен для надежного обеспечения всех видов пневматического торможения и отпуска тормоза, а также для замещения электродинамического тормоза пневматическим с помощью вентилей замещения № 1 и 2.\n\nНадежное обеспечения пневматического торможения обеспечивается искусственным увеличением объема рабочей камеры под магистральной диафрагмой с помощью 7-ми литровой рабочей камеры камерной части.\n\n![](img/answers_020.png)\n\nРаботает совместно с электропневматическим авторежимом.  Установлен под вагоном и крепится к специальному кронштейну, расположенному на раме кузова, при помощи четырех болтов крепления, в районе второй тележки. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4567) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "3. главный разъединитель гв-10ж", "anchor": "3-главный-разъединитель-гв-10ж", "excerpt": "Предназначен для ручного отключения силовых цепей ТЭД от контактного рельса. Включение и отключение разъединителя производится реверсивной рукояткой контроллера машиниста, которая может быть вставлена и вынута только на фиксированном положении: «Вкл.» или «Выкл.»\n\nЯщик ГВ подвешивается к раме кузова вагона и не изолирован от кузова в целях обеспечения безопасности.\n\n![](img/answers_057.png)\n\n**Конструкция**\n\nГВ смонтирован в металлическом ящике с крышкой и упорным  замком. На асбоцементной доске задней стенки ящика монтируются верхний и нижний зажимы, к которым приклепывают и припаивают стойки. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4568) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 1, "title": "Кран машиниста усл.№ 013", "anchor": "кран-машиниста-усл-013", "excerpt": "Предназначен для управления пневматическими тормозами путем изменения давления воздуха в ТМ.\n\n**Кран машиниста усл. №013**\n\nКран машиниста усл. №013 применяется на поездах метрополитена, начиная с модели 81-717. Разработан в 1980-х годах. По принципу действия он относится к прямодействующим приборам, а по конструкции к клапанно-диафрагменным.\n\n**Устройство.** Кран 013 устанавливается в головном вагоне и состоит из крана управления, разобщительного устройства и реле давления. Кроме того на головные вагоны установлен электро-пневматический вентиль АРС и разобщительный 3-х ходовой кран. На промежуточные вагоны установлены краны № 013-1, которые состоят из крана управления и реле давления. …", "how": "kw", "doc_code": "Ответы к билетам", "auto": true, "note": "«0-13» из диктовки — это кран машиниста усл. № 013 (на промежуточных вагонах — кран № 013-1); название сверено с конспектом пневматики."}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4569) AND json_extract(body,'$.material') IS NULL;
UPDATE question_versions SET body=json_set(body,'$.material',json('{"doc_id": 487, "title": "1. при нахождении поезда на станции:", "anchor": "1-при-нахождении-поезда-на-станции", "excerpt": "1.1. открыть двери вагонов для высадки пассажиров;\n\n1.2. сделать объявление пассажирам: «Пассажиров прошу выйти из вагонов и покинуть станцию»;\n\n1.3. доложить поездному диспетчеру;\n\n1.4. затребовать снятие напряжения с контактного рельса;\n\n1.5. привести кабину управления в нерабочее состояние, затормозить головной вагон стояночным тормозом;\n\n1.6. при условии отсутствия угрозы жизни и здоровью принять меры по тушению пожара в начальной стадии первичными средствами пожаротушения.", "how": "clause", "doc_code": "Инструкция при пожаре (машинист)", "auto": true}')) WHERE id=(SELECT current_version_id FROM questions WHERE id=4570) AND json_extract(body,'$.material') IS NULL;
DELETE FROM media WHERE section='avatar' AND created_by IN (SELECT id FROM users WHERE id=3 AND login='volunteer.demo' AND is_owner=0);
UPDATE media SET created_by=NULL WHERE created_by IN (SELECT id FROM users WHERE id=3 AND login='volunteer.demo' AND is_owner=0);
UPDATE attempt_items SET reviewed_by=NULL WHERE reviewed_by IN (SELECT id FROM users WHERE id=3 AND login='volunteer.demo' AND is_owner=0);
INSERT INTO audit_log (user_id, action, details) SELECT NULL,'user.delete','{"id": 3, "login": "volunteer.demo", "at": "2026-11-28T16:13:53.000Z", "by": "t18 cleanup"}' WHERE EXISTS (SELECT id FROM users WHERE id=3 AND login='volunteer.demo' AND is_owner=0);
DELETE FROM users WHERE id=3 AND login='volunteer.demo' AND is_owner=0;
DELETE FROM media WHERE section='avatar' AND created_by IN (SELECT id FROM users WHERE id=4 AND login='supervisor.demo' AND is_owner=0);
UPDATE media SET created_by=NULL WHERE created_by IN (SELECT id FROM users WHERE id=4 AND login='supervisor.demo' AND is_owner=0);
UPDATE attempt_items SET reviewed_by=NULL WHERE reviewed_by IN (SELECT id FROM users WHERE id=4 AND login='supervisor.demo' AND is_owner=0);
INSERT INTO audit_log (user_id, action, details) SELECT NULL,'user.delete','{"id": 4, "login": "supervisor.demo", "at": "2026-11-28T16:13:53.000Z", "by": "t18 cleanup"}' WHERE EXISTS (SELECT id FROM users WHERE id=4 AND login='supervisor.demo' AND is_owner=0);
DELETE FROM users WHERE id=4 AND login='supervisor.demo' AND is_owner=0;
