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
      for (const id of DIECI_COSE) if (!ok(id)) out.push('10 cose -> ' + id);
      return out;
    })()`);
    expect(rotti).toEqual([]);
  });
  it('(7/12) le 10 cose sono 10, e ogni capitolo sta in un argomento solo di "Tutto il resto"', () => {
    expect(run(`DIECI_COSE.length`)).toBe(10);
    expect(run(`MANUALE.filter(c => ARGOMENTI_MANUALE.filter(g => g.cap.includes(c.id)).length !== 1).map(c => c.id)`)).toEqual([]);
    expect(run(`ARGOMENTI_MANUALE.flatMap(g => g.cap).filter(id => !MANUALE.some(c => c.id === id))`)).toEqual([]);
    expect(run(`Object.keys(DISEGNO_ART).filter(id => !artManuale(id) || !DISEGNI_MANUALE[DISEGNO_ART[id]])`)).toEqual([]);
  });
  it('(7/12) l\'articolo diviso in parti non perde niente: ogni titolo diventa una parte, una sola aperta', () => {
    const r = run(`(() => {
      const a = artManuale('parla-come').a, h = partiArticolo(a.c);
      return { titoli: (a.c.match(/<h2[ >]/g) || []).length, parti: (h.match(/<details class="mn-parte"/g) || []).length,
        aperte: (h.match(/ open>/g) || []).length, testo: testoSemplice(h).length >= testoSemplice(a.c).length };
    })()`);
    expect(r.parti).toBe(r.titoli);
    expect(r.aperte).toBe(1);
    expect(r.testo).toBe(true);
  });
  it('(7/12) si apre, va avanti e torna indietro (anche col gesto del telefono)', () => {
    run(`apriManuale()`);
    const cima = () => run(`_mnPila[_mnPila.length - 1]`);
    expect(cima()).toEqual({ v: 'indice' });
    run(`vaiManuale({ v: 'arg', id: 'a-soldi' }); vaiManuale({ v: 'art', id: 'pag-parte' })`);
    expect(cima()).toEqual({ v: 'art', id: 'pag-parte' });
    expect(run(`manualeTornaIndietro()`)).toBe(true);
    expect(cima()).toEqual({ v: 'arg', id: 'a-soldi' });
    run(`manualeTornaIndietro()`);
    expect(run(`manualeTornaIndietro()`)).toBe(false);   // dalla prima pagina il telefono chiude la guida
    run(`chiudiManuale()`);
  });
  it('la ricerca trova l\'articolo giusto, anche senza accenti', () => {
    expect(run(`cercaManuale('acconto')[0].a.id`)).toBe('pag-parte');
    expect(run(`cercaManuale('sposta').some(r => r.a.id === 'lav-sposta')`)).toBe(true);
    expect(run(`cercaManuale('pdf')[0].a.id`)).toMatch(/prev-pdf|pb-pdf/);
    expect(run(`cercaManuale('attivita').slice(0, 3).map(r => r.a.id)`)).toContain('imp-attivita');
    expect(run(`cercaManuale('zzzz').length`)).toBe(0);
  });
});
