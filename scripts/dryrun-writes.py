#!/usr/bin/env python3
"""Сухой прогон выкладки: сколько rows_written D1 она потратит на проде.

Берёт выгрузку прод-базы (wrangler d1 export DB --remote --output dump.sql — только чтение),
собирает из неё локальную SQLite, применяет ещё не применённые миграции и SQL-файлы контента
по порядку и считает записанные строки так, как их считает D1:
  каждая вставленная/удалённая/изменённая строка (в т. ч. UPDATE с теми же значениями) = 1
  + по 1 за каждый затронутый индекс (для UPDATE — индексы, содержащие изменяемые столбцы)
  + CREATE INDEX на существующей таблице = число её строк.
Прод не трогает. Использование:
  python3 scripts/dryrun-writes.py --dump ../dryrun/prod.sql [--migrations worker/migrations] file1.sql file2.sql ...
"""
import argparse, os, re, sqlite3, sys, tempfile

ap = argparse.ArgumentParser()
ap.add_argument('--dump', required=True)
ap.add_argument('--migrations', default=os.path.join(os.path.dirname(__file__), '..', 'worker', 'migrations'))
ap.add_argument('--limit', type=int, default=100000)
ap.add_argument('--keep-db')
ap.add_argument('--budget', type=int, help='допустимо записать строк (по умолчанию половина лимита)')
ap.add_argument('files', nargs='*')
a = ap.parse_args()

dbpath = a.keep_db or tempfile.mktemp(suffix='.sqlite')
if os.path.exists(dbpath): os.remove(dbpath)
con = sqlite3.connect(dbpath, isolation_level=None)
con.execute('PRAGMA foreign_keys=OFF')
con.executescript(open(a.dump, encoding='utf-8').read())
con.execute('PRAGMA foreign_keys=ON')  # как в D1

def statements(sql):
    buf = ''
    for line in sql.splitlines(keepends=True):
        if not buf and (line.strip() == '' or line.lstrip().startswith('--')): continue
        buf += line
        if sqlite3.complete_statement(buf):
            yield buf.strip(); buf = ''
    if buf.strip(): yield buf.strip()

def indexes(table):
    out = []
    for r in con.execute(f'PRAGMA index_list("{table}")').fetchall():
        cols = {x[2] for x in con.execute(f'PRAGMA index_info("{r[1]}")').fetchall()}
        out.append(cols)
    return out

ops = []
def auth(code, a1, a2, db, trig):
    if code in (sqlite3.SQLITE_INSERT, sqlite3.SQLITE_DELETE) and a1 and not a1.startswith('sqlite_'): ops.append((code, a1, None))
    elif code == sqlite3.SQLITE_UPDATE and a1 and not a1.startswith('sqlite_'): ops.append((code, a1, a2))
    elif code == sqlite3.SQLITE_CREATE_INDEX: ops.append((code, a2, a1))
    return sqlite3.SQLITE_OK

def run_file(path):
    total = 0; n = 0; worst = []
    for st in statements(open(path, encoding='utf-8').read()):
        ops.clear()
        con.set_authorizer(auth)
        before = con.total_changes
        try:
            con.execute(st)
        except sqlite3.Error as e:
            con.set_authorizer(None)
            print(f'  ОШИБКА в {os.path.basename(path)}: {e}\n    {st[:160]}'); sys.exit(2)
        con.set_authorizer(None)
        ch = con.total_changes - before
        w = 0
        ci = [o for o in ops if o[0] == sqlite3.SQLITE_CREATE_INDEX]
        if ci:
            for _, table, _ in ci: w += con.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
        elif ch:
            tables = {o[1] for o in ops}
            upd = {o[2] for o in ops if o[0] == sqlite3.SQLITE_UPDATE}
            kind = 'upd' if upd and not any(o[0] != sqlite3.SQLITE_UPDATE for o in ops) else 'ins'
            t = next(iter(tables)) if len(tables) == 1 else None
            if t:
                idx = indexes(t)
                k = sum(1 for cols in idx if (cols & upd)) if kind == 'upd' else len(idx)
            else: k = 1
            w = ch * (1 + k)
        total += w; n += 1
        if w: worst.append((w, st[:110].replace('\n', ' ')))
    worst.sort(reverse=True)
    return total, n, worst[:5]

applied = {r[0] for r in con.execute('SELECT name FROM d1_migrations').fetchall()} if con.execute("SELECT 1 FROM sqlite_master WHERE name='d1_migrations'").fetchone() else set()
plan = [os.path.join(a.migrations, f) for f in sorted(os.listdir(a.migrations)) if f.endswith('.sql') and f not in applied] + a.files
grand = 0
print(f'Прод-выгрузка: {os.path.basename(a.dump)}; уже применены миграции: {", ".join(sorted(applied)) or "—"}')
for p in plan:
    w, n, worst = run_file(p)
    if p.startswith(a.migrations): con.execute('INSERT INTO d1_migrations (name) VALUES (?)', (os.path.basename(p),))
    grand += w
    print(f'{os.path.basename(p):32s} операторов {n:5d}   rows_written ≈ {w:7d}')
    for ww, s in worst: print(f'      {ww:6d}  {s}')
print(f'ИТОГО rows_written ≈ {grand}  (лимит бесплатного тарифа {a.limit}/сутки, это {grand * 100 // a.limit}% лимита)')
# второй прогон тех же контент-файлов: должен писать ~0 (идемпотентность / запись только изменений)
if a.files:
    again = 0
    for p in a.files:
        w, _, worst = run_file(p); again += w
        for ww, s in worst: print(f'      повтор {os.path.basename(p)}: {ww:6d}  {s}')
    print(f'Повторный прогон контента: rows_written ≈ {again}  (должно быть около 0)')
print('База сухого прогона:', dbpath if a.keep_db else '(временная, удалена)')
if not a.keep_db: os.remove(dbpath)
budget = a.budget if a.budget is not None else a.limit // 2
print(f'DRYRUN_TOTAL={grand} BUDGET={budget}')
sys.exit(1 if grand > budget else 0)
