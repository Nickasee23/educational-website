#!/usr/bin/env python3
"""Сборка библиотеки иконок сайта (~200 шт.) из Tabler Icons (MIT, https://tabler.io/icons).
Запуск: python3 scripts/icons/build_icons.py /path/to/tabler/package/icons/outline > web/src/lib/icons-lib.js
Каждой иконке даны русское название, синонимы для поиска и категория."""
import os, re, sys, json
SRC = sys.argv[1]
L = """
Транспорт и город|train:поезд,электричка,состав;train-metro? ;bus:автобус;bus-stop:остановка;tram? ;car:машина,автомобиль;truck:грузовик;bike:велосипед;scooter:самокат;plane:самолёт;ship:корабль;anchor:якорь;road:дорога,путь;route:маршрут,линия;map:карта,схема;map-pin:метка,место,точка сбора;map-2:схема,план;compass:компас,направление;building:здание,офис;building-skyscraper:небоскрёб,город;building-bridge:мост;building-factory:завод,депо;home:дом,главная;traffic-lights:светофор,сигнал;signal-4g? ;elevator:лифт;escalator:эскалатор;stairs:лестница;parking:парковка;gas-station:заправка;steering-wheel:руль,управление;engine:двигатель,мотор;gauge:манометр,давление,прибор;wheel:колесо;rail? ;walk:пешком,пешеход;run:бег;ticket:билет,проезд;door-exit:выход;door-enter:вход;arrows-split:развилка,стрелка
Футбол, хоккей, стадион|ball-football:мяч,футбол;ball-basketball:баскетбол;ball-volleyball:волейбол;play-football:игрок,футболист;play-handball:гандбол;ice-skating:коньки,хоккей,лёд;trophy:кубок,трофей,победа;medal:медаль,награда;award:награда,приз;whistle? ;shirt-sport:форма,футболка;stretching:разминка;scoreboard:табло,счёт;flag:флаг;flag-2:флажок;soccer-field:поле,разметка;building-stadium:стадион,арена;armchair:трибуна,кресло;ticket? ;users-group:команда,группа;user-shield:охрана,стюард;helmet:каска,шлем;tournament:турнир,сетка;target-arrow:цель,задача;stopwatch:секундомер,время
Документы и обучение|book:книга,учебник;book-2:книга;books:библиотека,книги;notebook:тетрадь,конспект;file:файл,документ;file-text:текст,документ;file-certificate:сертификат;file-description:описание;files:файлы;folder:папка;folders:папки;clipboard:планшет;clipboard-list:список,чек-лист;clipboard-check:проверено;checklist:чек-лист,список дел;school:обучение,школа;certificate:удостоверение,сертификат;license:лицензия;notes:заметки;note:заметка,памятка;pencil:карандаш,редактировать;writing:письмо,писать;bookmark:закладка;bookmarks:закладки;presentation:презентация,урок;chalkboard? ;microscope:исследование;bulb:идея,подсказка;brain:мозг,знания;language:язык;abc:азбука,буквы;highlight:выделить,маркер;quote:цитата
Тесты и проверка|checkbox:галочка,ответ;square-check:выбор;circle-check:верно,правильно;circle-x:неверно,ошибка;list-check:тест,вопросы;list-numbers:нумерованный список;question-mark:вопрос;help:помощь,справка;help-circle:вопрос,справка;progress-check:прогресс;report:отчёт;report-analytics:аналитика,результаты;chart-bar:диаграмма,статистика;chart-pie:круговая диаграмма;chart-line:график;percentage:процент;target:мишень;award? ;rosette:знак,розетка;sort-ascending:сортировка;arrows-shuffle:перемешать,случайно;repeat:повтор,повторение;refresh:обновить
Календарь, смены, время|calendar:календарь,дата;calendar-event:событие;calendar-time:смена,расписание;calendar-week:неделя;calendar-month:месяц;calendar-stats:табель;calendar-check:выходной,отмечено;clock:часы,время;clock-hour-4:смена,часы;alarm:будильник,подъём;hourglass:песочные часы,ожидание;history:история;moon:ночь,ночная смена;sun:день,солнце;sunrise:утро;sunset:вечер;coffee:перерыв,кофе;tools-kitchen-2:обед,питание;bed:отдых,сон;briefcase:работа,портфель;timeline:хронология,план;timeline-event:этап
Зарплата и деньги|cash:деньги,наличные;coin:монета;coins:монеты;wallet:кошелёк;receipt:чек,расчётный листок;receipt-2:квитанция;calculator:калькулятор,расчёт;currency-rubel:рубль,зарплата;report-money:начисления;pig-money:копилка,накопления;credit-card:карта;building-bank:банк;moneybag:премия,мешок денег;discount:скидка,процент;scale:весы,баланс;math:формула,математика;math-function:функция,формула;sum:сумма,итог;divide:деление;plus-minus:плюс минус
Видео, медиа, новости|video:видео;movie:фильм,кино;player-play:воспроизвести;player-pause:пауза;camera:камера,фото;photo:фотография,изображение;photo-search:поиск фото;slideshow:слайды;music:музыка;microphone:микрофон;speakerphone:громкоговоритель,объявление;volume:звук;news:новости,газета;rss:лента,rss;broadcast:трансляция;device-tv:телевизор;headphones:наушники;brand-youtube:youtube;brand-telegram:телеграм,telegram;brand-vk:вконтакте,vk;share:поделиться;link:ссылка;qrcode:qr-код
Погода|cloud:облако,облачно;cloud-rain:дождь;cloud-snow:снег;cloud-storm:гроза;snowflake:снежинка,мороз;wind:ветер;temperature:температура,градусник;droplet:капля,влажность;umbrella:зонт;sun-high:жара;haze:туман;rainbow:радуга
Люди и профили|user:пользователь,человек;users:люди,пользователи;user-circle:профиль,аккаунт;user-check:подтверждён;user-plus:добавить человека;user-star:лучший,звезда;id:удостоверение,пропуск;id-badge:бейдж;id-badge-2:бейдж,пропуск;address-book:контакты;phone:телефон;mail:почта,email;message:сообщение;messages:чат,переписка;message-circle:диалог;heart-handshake:волонтёр,помощь;hand-stop:стоп;mood-smile:улыбка;cake:день рождения,торт;gift:подарок;confetti:праздник,конфетти;baby-carriage:дети,семья;man:мужчина;woman:женщина;friends:друзья,семья
Управление и безопасность|settings:настройки;adjustments:регулировки;tool:инструмент;tools:инструменты;wrench:ключ,ремонт;hammer:молоток;bolt:электричество,ток;plug:вилка,питание;battery:аккумулятор,батарея;cpu:процессор;server:сервер;database:база данных;lock:замок,закрыто;lock-open:открыто;key:ключ,доступ;shield:защита;shield-check:безопасность;fire-extinguisher:огнетушитель,пожар;flame:огонь,пожар;first-aid-kit:аптечка,медицина;emergency-bed:носилки;alert-triangle:внимание,опасность;bell:уведомление,колокольчик;eye:просмотр,видимость;eye-off:скрыто;search:поиск;filter:фильтр;layout-grid:плитки,сетка;layout-list:список;sitemap:структура,дерево;hierarchy:иерархия;stack-2:слои;world:мир,сайт;star:звезда,избранное;heart:сердце,нравится;leaf:лист,весна;tree:дерево;christmas-tree:ёлка,новый год;pumpkin-scary:тыква,хэллоуин;flower:цветок
"""
out, seen, missing = [], set(), []
for line in L.strip().splitlines():
    cat, rest = line.split('|', 1)
    for part in rest.split(';'):
        part = part.strip()
        if not part or part.endswith('?'): continue
        name, words = part.split(':', 1)
        words = [w.strip() for w in words.split(',') if w.strip()]
        fn = os.path.join(SRC, name + '.svg')
        if name in seen: continue
        if not os.path.exists(fn): missing.append(name); continue
        seen.add(name)
        svg = open(fn).read()
        inner = re.sub(r'\s+', ' ', svg.split('>', 1)[1].rsplit('</svg>', 1)[0])
        inner = re.sub(r'<path stroke="none" d="M0 0h24v24H0z" fill="none"/>', '', inner).replace(' />', '/>').strip()
        out.append({'id': name, 'ru': words[0], 'syn': words[1:], 'cat': cat, 'svg': inner})
print('// Сгенерировано scripts/icons/build_icons.py из Tabler Icons (MIT). Не править вручную.')
print('export const ICON_LIB = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';')
print('export const ICON_CATS = ' + json.dumps(sorted({x["cat"] for x in out}, key=lambda c: [l.split("|")[0] for l in L.strip().splitlines()].index(c)), ensure_ascii=False) + ';')
sys.stderr.write(f'icons: {len(out)}, missing: {missing}\n')
