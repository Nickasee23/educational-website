#!/usr/bin/env bash
# Полный сброс локальной БД/хранилища + миграции + seed (для разработки)
set -e
cd "$(dirname "$0")/../worker"
rm -rf .wrangler/state
npx wrangler d1 migrations apply DB --local
cd ..
node scripts/seed.mjs --local "$@"
