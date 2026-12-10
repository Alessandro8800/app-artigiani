// Un finto database D1 (lo stesso SQLite di Cloudflare) per provare il server sul computer, senza internet
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function fintoD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const prep = (sql, valori = []) => ({
    bind: (...v) => prep(sql, v),
    first: async () => db.prepare(sql).get(...valori) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...valori) }),
    run: async () => { db.prepare(sql).run(...valori); return { success: true }; },
  });
  return { prepare: sql => prep(sql), batch: async lista => { for (const p of lista) await p.run(); }, _db: db };
}
