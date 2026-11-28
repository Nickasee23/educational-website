// Счётчик запросов к D1 на один HTTP-запрос: заголовки X-D1-Queries (операторов) и X-D1-Trips (обращений к базе).
// Нужен, чтобы видеть, сколько стоит каждая страница (лимит бесплатного тарифа — 50 запросов на вызов воркера).
class Stmt {
  constructor(real, st) { this.real = real; this.st = st; }
  bind(...a) { return new Stmt(this.real.bind(...a), this.st); }
  first(...x) { this.st.q++; this.st.t++; return this.real.first(...x); }
  all(...x) { this.st.q++; this.st.t++; return this.real.all(...x); }
  run(...x) { this.st.q++; this.st.t++; return this.real.run(...x); }
  raw(...x) { this.st.q++; this.st.t++; return this.real.raw(...x); }
}
export function countingDb(db, st) {
  return {
    prepare: (sql) => new Stmt(db.prepare(sql), st),
    batch: (stmts) => { st.q += stmts.length; st.t++; return db.batch(stmts.map((s) => s.real || s)); },
    exec: (...a) => { st.q++; st.t++; return db.exec(...a); },
    withSession: (...a) => db.withSession?.(...a),
  };
}
export async function dbStatMiddleware(c, next) {
  const st = { q: 0, t: 0 };
  c.env = { ...c.env, DB: countingDb(c.env.DB, st) };
  await next();
  c.res.headers.set('X-D1-Queries', String(st.q));
  c.res.headers.set('X-D1-Trips', String(st.t));
}
