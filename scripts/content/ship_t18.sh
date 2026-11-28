#!/usr/bin/env bash
# Заменён на ship_all.sh (t18 + t19 одним заходом, с сухим прогоном записей D1).
exec bash "$(dirname "$0")/ship_all.sh" "$@"
