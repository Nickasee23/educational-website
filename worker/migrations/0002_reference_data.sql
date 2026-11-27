-- Справочники: роли, права, позиции, настройки оформления по умолчанию
INSERT INTO roles (section, code, title, system) VALUES
 ('admin','owner','Главный администратор',1),
 ('admin','admin','Администратор',1),
 ('metro','direction_admin','Администратор направления',1),
 ('metro','instructor','Машинист-инструктор',1),
 ('metro','management','Руководство',1),
 ('metro','driver','Машинист',1),
 ('metro','trainee','Стажёр',1),
 ('metro','depot_duty','Дежурный по депо',1),
 ('football','volunteer','Волонтёр',1),
 ('football','teamlead','Тимлидер',1),
 ('football','supervisor','Супервайзер',1),
 ('football','manager','Руководитель',1),
 ('football','admin','Администратор футбола',1);

-- Права (владелец получает всё через is_owner, но роль owner тоже несёт '*')
INSERT INTO role_permissions (role_id, perm) SELECT id, '*' FROM roles WHERE section='admin' AND code='owner';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'admin.users' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'admin.design' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'admin.media' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.edit' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.publish' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.results' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.review' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.view' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.edit' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.publish' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.assign' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.results' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.review' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'reports.export' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'ai.use' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.edit' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.publish' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.results' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.review' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'reports.export' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'ai.use' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'admin.media' FROM roles WHERE section='metro' AND code='direction_admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='metro' AND code='instructor';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.results' FROM roles WHERE section='metro' AND code='instructor';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.review' FROM roles WHERE section='metro' AND code='instructor';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='metro' AND code='management';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.results' FROM roles WHERE section='metro' AND code='management';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'reports.export' FROM roles WHERE section='metro' AND code='management';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='metro' AND code='driver';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='metro' AND code='trainee';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'metro.view' FROM roles WHERE section='metro' AND code='depot_duty';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.view' FROM roles WHERE section='football' AND code='volunteer';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.view' FROM roles WHERE section='football' AND code='teamlead';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.view' FROM roles WHERE section='football' AND code='supervisor';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.scoped_results' FROM roles WHERE section='football' AND code='supervisor';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.scoped_review' FROM roles WHERE section='football' AND code='supervisor';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.view' FROM roles WHERE section='football' AND code='manager';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.results' FROM roles WHERE section='football' AND code='manager';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'reports.export' FROM roles WHERE section='football' AND code='manager';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.view' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.edit' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.publish' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.assign' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.results' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.review' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'reports.export' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'ai.use' FROM roles WHERE section='football' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'admin.media' FROM roles WHERE section='football' AND code='admin';

INSERT INTO positions (title, sort) VALUES
 ('1 Gate',1),('3 Gate',2),('5 Gate',3),('Last Mile',4),('Фан-зона',5),
 ('Трибуна А',6),('Трибуна С',7),('Штаб',8),('СМИ',9),('Детская комната',10);

-- Оформление: каждое изображение — слот, который меняется в админке (значение = media_id или null)
INSERT INTO settings (key, value) VALUES
 ('site', '{"title":"Учебный центр","subtitle":"Екатеринбургский метрополитен · Екатеринбург Арена","accent":"#0a5bd8","header_bg":"#0b1f3a","timezone":"Asia/Yekaterinburg"}'),
 ('images', '{"login_bg":null,"home_bg":null,"metro_bg":null,"metro_bg_mobile":null,"football_bg":null,"football_bg_mobile":null,"admin_bg":null,"logo":null}'),
 ('tiles', '{"home":[{"id":"metro","title":"Метрополитен","icon":"train","image":null,"visible":true},{"id":"football","title":"Футбол","icon":"ball","image":null,"visible":true},{"id":"admin","title":"Администрирование","icon":"gear","image":null,"visible":true}],"metro":[{"id":"library","title":"Инструкции","icon":"book","image":null,"visible":true},{"id":"testing","title":"Тестирование","icon":"check","image":null,"visible":true},{"id":"tickets","title":"Билеты к экзамену","icon":"ticket","image":null,"visible":true},{"id":"videos","title":"Видеотека","icon":"play","image":null,"visible":true},{"id":"memos","title":"Памятки","icon":"note","image":null,"visible":true}],"football":[{"id":"info","title":"Информация","icon":"info","image":null,"visible":true},{"id":"lessons","title":"Обучение","icon":"book","image":null,"visible":true},{"id":"videos","title":"Видеотека","icon":"play","image":null,"visible":true},{"id":"tests","title":"Тестирование","icon":"check","image":null,"visible":true},{"id":"faq","title":"Вопросы и ответы","icon":"chat","image":null,"visible":true},{"id":"results","title":"Результаты позиции","icon":"chart","image":null,"visible":true}]}'),
 ('email', '{"provider":"console","from":"Учебный центр <no-reply@example.com>"}');
