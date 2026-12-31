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

describe('test che dipendono dal giorno in cui girano', () => {
  // Gli stessi passi di tests/report-nuovo.test.js › "le parti fanno sempre 100": due lavori di ieri e dell'altro ieri, Report di questo mese
  const comeIlTestDelReport = () => {
    run(`lavori.length = 0; spese.length = 0;`);
    run(`lavori.push({ id: 1, fatto: true, nome: 'Rossi', cosa: 'Taglio', data: tra(-1), prezzo: 300 });`);
    run(`lavori.push({ id: 2, fatto: true, nome: 'Rossi', cosa: 'Taglio', data: tra(-2), prezzo: 33.33 });`);
    return run('centoEuro(reportMese(0))');
  };
  it('a posto: a metà mese il Report di quel test ha i suoi numeri', () => {
    avviaIl('2027-06-15');
    expect(run('tra(0)')).toBe('2027-06-15');
    expect(comeIlTestDelReport()).not.toBe(null);
  });
  it('BUCO: il 1° del mese quel test non ha più dati (i lavori "di ieri" sono del mese prima): `npm test` fallisce il 1° e il 2 di OGNI mese, e GitHub quei giorni non pubblica', () => {
    // Giusto: i test non devono dipendere dal giorno. Rimedio: una data fissa nell'ambiente dei test (o lavori datati dentro il mese).
    avviaIl('2027-01-01');
    expect(comeIlTestDelReport()).toBe(null);   // il test vero qui fa `C.parti…` e si rompe
    avviaIl('2027-02-02');
    const C = comeIlTestDelReport();
    expect(C.ricavi).toBe(300);                 // il lavoro dell'altro ieri è rimasto a gennaio: il test vero aspetta 333,33
  });
  it('BUCO: tests/piano.test.js ha una data scritta a mano (2027-01-24): dal 25 al 31 gennaio 2027 fallisce', () => {
    // Giusto: la data del test va calcolata da oggi (tra(…)), non scritta.
    const t = fs.readFileSync('tests/piano.test.js', 'utf8');
    expect(t).toContain(`tra(0) <= '2027-01-24'`);
    avviaIl('2027-01-28');
    run(`ACCOUNT = { email: 'a@b.it', gettone: 'x' }; _pianoFinto = null;`);
    // 4 giorni dopo la scadenza l'app tiene Pro (7 giorni di margine senza campo): il test invece aspetta "Prova finita"
    expect(run(`tra(0) <= '2027-01-24'`)).toBe(false);
  });
  it('BUCO: tests/cronometro.test.js › "in pausa oggi" mette l’inizio a 11 ore e mezza prima di mezzogiorno: il giorno dell’ora legale (28/03/2027) cade su ieri e fallisce', () => {
    avviaIl('2027-03-28', '12:00');
    expect(run(`iso(new Date(Date.now() - 11.5 * 3600000))`)).toBe('2027-03-27');   // un giorno normale darebbe oggi alle 00:30
    avviaIl('2027-06-15', '12:00');
    expect(run(`iso(new Date(Date.now() - 11.5 * 3600000))`)).toBe('2027-06-15');
  });
});

describe('codice che non serve più', () => {
  const indice = fs.readFileSync('index.html', 'utf8');
  const file = [...indice.matchAll(/<script src="\.\/(js\/[^"]+)"><\/script>/g)].map(m => 'public/' + m[1]);
  const tutto = file.map(f => fs.readFileSync(f, 'utf8')).join('\n') + indice;
  const volte = nome => (tutto.match(new RegExp(`(?<![\\w$])${nome}(?![\\w$])`, 'g')) || []).length;
  it('BUCO (piccolo): due funzioni che nessuno chiama (pagamentiRimuoviDi, pagamentiRipristina)', () => {
    expect(volte('pagamentiRimuoviDi')).toBe(1);
    expect(volte('pagamentiRipristina')).toBe(1);
  });
  it('a posto: nessuna funzione definita due volte nei file dell’app (la seconda coprirebbe la prima)', () => {
    const nomi = {};
    for (const f of file) for (const m of fs.readFileSync(f, 'utf8').matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) (nomi[m[1]] = nomi[m[1]] || []).push(f);
    expect(Object.entries(nomi).filter(([, v]) => v.length > 1)).toEqual([]);
  });
});
