// CONTROLLO GENERALE del 31/12/2026 — qualità dei test e del codice.
// "BUCO:" = dimostra un difetto e passa finché il difetto c'è. "a posto:" = dimostra che una cosa regge.
// Qui si finge il giorno di oggi DENTRO l'app (l'app prende la data dal telefono: `OGGI = new Date()` in 01-base-conti-e-clienti.js,
// quindi nei test "oggi" è il giorno vero in cui girano, non una data fissa come dice HANDOFF).
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';
import { avviaAmbiente, run } from './ambiente.js';

const creaVero = vm.createContext;
// Fa partire l'app come se il telefono segnasse quel giorno a quell'ora
function avviaIl(giorno, ora = '12:00') {
  const [a, m, g] = giorno.split('-').map(Number), [h, mi] = ora.split(':').map(Number);
  const quando = new Date(a, m - 1, g, h, mi, 0).getTime();
  vm.createContext = function (c, ...altro) {
    const r = creaVero.call(vm, c, ...altro);
    vm.runInContext(`(() => { const R = Date;
      class F extends R { constructor(...x) { if (x.length === 0) super(${quando}); else super(...x); } static now() { return ${quando}; } }
      globalThis.Date = F; })()`, r);
    return r;
  };
  try { avviaAmbiente(); } finally { vm.createContext = creaVero; }
}
afterEach(() => { vm.createContext = creaVero; });

describe('test che dipendevano dal giorno in cui girano (corretti l’1/1)', () => {
  it('CHIUSO: i tre test con la data sbagliata non usano più "ieri", una data scritta a mano o "11 ore e mezza fa"', () => {
    expect(fs.readFileSync('tests/report-nuovo.test.js', 'utf8')).toContain(`lavoro({ data: run(fa(0)), prezzo: 300 });`);
    expect(fs.readFileSync('tests/piano.test.js', 'utf8')).not.toContain(`'2027-01-24'`);
    expect(fs.readFileSync('tests/cronometro.test.js', 'utf8')).not.toContain('Date.now() - 11.5 * MS_ORA; controllaCronometro()');
  });
  it('a posto: il Report del mese ha i suoi numeri anche il 1° del mese, se i lavori sono di oggi', () => {
    for (const giorno of ['2027-01-01', '2027-02-02', '2027-06-15', '2028-02-29']) {
      avviaIl(giorno);
      run(`lavori.length = 0; spese.length = 0;`);
      run(`lavori.push({ id: 1, fatto: true, nome: 'Rossi', cosa: 'Taglio', data: tra(0), prezzo: 300 });`);
      expect(run('centoEuro(reportMese(0)).ricavi'), giorno).toBe(300);
    }
  });
  // Come rifare il controllo su tutti i test: far girare `npx vitest run` fingendo altri giorni (vedi HANDOFF, "Controllo generale").
});

describe('codice che non serve più', () => {
  const indice = fs.readFileSync('index.html', 'utf8');
  const file = [...indice.matchAll(/<script src="\.\/(js\/[^"]+)"><\/script>/g)].map(m => 'public/' + m[1]);
  const tutto = file.map(f => fs.readFileSync(f, 'utf8')).join('\n') + indice;
  const volte = nome => (tutto.match(new RegExp(`(?<![\\w$])${nome}(?![\\w$])`, 'g')) || []).length;
  it('CHIUSO (piccolo): le due funzioni che nessuno chiamava (pagamentiRimuoviDi, pagamentiRipristina) non ci sono più', () => {
    expect(volte('pagamentiRimuoviDi')).toBe(0);
    expect(volte('pagamentiRipristina')).toBe(0);
  });
  it('a posto: nessuna funzione definita due volte nei file dell’app (la seconda coprirebbe la prima)', () => {
    const nomi = {};
    for (const f of file) for (const m of fs.readFileSync(f, 'utf8').matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) (nomi[m[1]] = nomi[m[1]] || []).push(f);
    expect(Object.entries(nomi).filter(([, v]) => v.length > 1)).toEqual([]);
  });
});
