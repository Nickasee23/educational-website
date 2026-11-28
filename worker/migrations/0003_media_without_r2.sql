-- Хранилище без R2: media.storage_key указывает, где лежит файл.
--   static:<путь>        — файл в сборке сайта на GitHub Pages (например static:static/m/ab12.jpg)
--   kv:<ключ>            — байты в Workers KV (загрузки из админки, до 25 МБ)
--   yadisk:<public_key>#<путь> — видео на публичном Яндекс Диске (воркер получает прямую ссылку)
ALTER TABLE media RENAME COLUMN r2_key TO storage_key;
