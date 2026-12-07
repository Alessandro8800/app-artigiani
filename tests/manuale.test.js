// Guida completa (5/12): nessun collegamento rotto, nessun articolo doppio, la ricerca trova le cose giuste.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });

describe('guida completa', () => {
  it('19 capitoli, ognuno con articoli, nessun id doppio', () => {
    expect(run(`MANUALE.length`)).toBe(19);
    expect(run(`MANUALE.every(c => c.art.length > 0)`)).toBe(true);
    expect(run(`(() => { const ids = MANUALE.flatMap(c => c.art.map(a => a.id)); return ids.length === new Set(ids).size; })()`)).toBe(true);
  });
  it('ogni "Vedi anche", ogni collegamento nel testo e ogni domanda veloce porta a un articolo che esiste', () => {
    const rotti = run(`(() => {
      const ok = id => !!artManuale(id), out = [];
      for (const c of MANUALE) for (const a of c.art) {
        for (const v of a.vedi || []) if (!ok(v)) out.push(a.id + ' -> ' + v);
        for (const m of a.c.matchAll(/data-art="([^"]+)"/g)) if (!ok(m[1])) out.push(a.id + ' link -> ' + m[1]);
      }
      for (const [id] of DOMANDE_TOP) if (!ok(id)) out.push('domanda -> ' + id);
      return out;
    })()`);
    expect(rotti).toEqual([]);
  });
  it('la ricerca trova l\'articolo giusto, anche senza accenti', () => {
    expect(run(`cercaManuale('acconto')[0].a.id`)).toBe('pag-parte');
    expect(run(`cercaManuale('sposta').some(r => r.a.id === 'lav-sposta')`)).toBe(true);
    expect(run(`cercaManuale('pdf')[0].a.id`)).toMatch(/prev-pdf|pb-pdf/);
    expect(run(`cercaManuale('attivita').slice(0, 3).map(r => r.a.id)`)).toContain('imp-attivita');
    expect(run(`cercaManuale('zzzz').length`)).toBe(0);
  });
});
