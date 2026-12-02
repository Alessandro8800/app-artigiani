// Test dei calcoli dei soldi dell'app (conti, costi, prezzi, IVA, preventivi).
// Per farli girare, l'app viene caricata in un ambiente finto (senza schermo né telefono).
// Le funzioni testate sono quelle vere dentro public/js/: se cambiano, questi test se ne accorgono.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// ---------- ambiente finto ----------
function elementoFinto() {
  const f = function () {};
  const p = new Proxy(f, {
    get: (t, k) => {
      if (typeof k === 'symbol') return undefined;
      if (k === 'toString' || k === 'valueOf') return () => '';
      if (k === 'then') return undefined;
      return p;
    },
    set: () => true,
    apply: () => p,
  });
  return p;
}
const documentoFinto = {
  getElementById: () => elementoFinto(),
  querySelector: () => elementoFinto(),
  querySelectorAll: () => [],
  createElement: () => elementoFinto(),
  addEventListener() {},
  removeEventListener() {},
  body: elementoFinto(),
  documentElement: elementoFinto(),
  lastModified: '',
};
const cartella = path.join(process.cwd(), 'public', 'js');
const file = fs.readdirSync(cartella).filter(f => f.endsWith('.js')).sort();
const codice = file.map(f => fs.readFileSync(path.join(cartella, f), 'utf8')).join('\n');

let ctx;
const run = (expr) => vm.runInContext(expr, ctx);

beforeAll(() => {
  ctx = {
    console: { log() {}, warn() {}, error() {}, info() {} },
    document: documentoFinto,
    navigator: { userAgent: 'test' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { hostname: 'test.local', href: 'http://test.local/' },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Dexie: class { constructor() {} },
    fetch: () => Promise.reject(new Error('rete spenta nei test')),
    history: { replaceState() {}, pushState() {} },
    screen: { width: 390, height: 844 },
    innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {},
    visualViewport: undefined,
    getComputedStyle: () => elementoFinto(),
    speechSynthesis: undefined,
    MutationObserver: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    ResizeObserver: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    IntersectionObserver: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    SpeechRecognition: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    webkitSpeechRecognition: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Image: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Audio: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    FileReader: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Worker: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    AudioContext: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    Blob: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
    URL: { createObjectURL: () => "", revokeObjectURL() {} },
    Notification: class { constructor() {} observe() {} unobserve() {} disconnect() {} addEventListener() {} removeEventListener() {} start() {} stop() {} abort() {} play() { return Promise.resolve(); } pause() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(codice, ctx, { filename: 'app-artigiani/public/js (concatenati)' });
});

// Prepara i dati di un test: lavori e pagamenti puliti
function imposta(lavori = [], pagamenti = []) {
  // lavori, pagamenti e spese sono costanti nell'app: si svuotano e si riempiono, non si riassegnano
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; pagamenti.push(...${JSON.stringify(pagamenti)}); spese.length = 0;`);
}
beforeEach(() => {
  run(`for (const k of Object.keys(extra)) delete extra[k];`);
  imposta();
});

// Lavoro fatto di un cliente, con prezzo
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: '2026-03-10', ora: '', dove: '', cosa: 'Potatura', fatto: true, prezzo: 100, memo: '', tipo: 'Privato', durata: 2, ...campi });
const pag = (importo, data, campi = {}) => ({ nome: 'Rossi', importo, data, ...campi });
// Data N giorni fa, come la scrive l'app (AAAA-MM-GG)
const fa = (n) => run(`tra(${-n})`);
// Il conto di un cliente, in forma semplice (le date diventano testo)
const conto = (nome = 'Rossi') => JSON.parse(run(`JSON.stringify(conto(${JSON.stringify(nome)}), function (k, v) { const orig = this[k]; if (orig instanceof Date) return [orig.getFullYear(), String(orig.getMonth() + 1).padStart(2, '0'), String(orig.getDate()).padStart(2, '0')].join('-'); return v; })`));

describe('conto: quanto deve un cliente', () => {
  it('nessun lavoro: non deve niente', () => {
    const c = conto();
    expect(c.dovuto).toBe(0);
    expect(c.daPagare).toEqual([]);
    expect(c.giorni).toBe(0);
  });

  it('un lavoro di 100 € senza pagamenti: deve 100 €', () => {
    imposta([lav({ prezzo: 100 })]);
    expect(conto().dovuto).toBe(100);
    expect(conto().daPagare.length).toBe(1);
  });

  it('un lavoro non ancora fatto non conta', () => {
    imposta([lav({ fatto: false })]);
    expect(conto().dovuto).toBe(0);
  });

  it('un lavoro fatto senza prezzo non conta', () => {
    imposta([lav({ prezzo: null })]);
    expect(conto().dovuto).toBe(0);
  });

  it('un acconto riduce quello che resta da pagare', () => {
    imposta([lav({ prezzo: 100 })], [pag(40, '2026-03-12')]);
    const c = conto();
    expect(c.dovuto).toBe(60);
    expect(c.daPagare[0].resta).toBe(60);
  });

  it('un pagamento più alto del dovuto non fa diventare il conto negativo', () => {
    imposta([lav({ prezzo: 100 })], [pag(150, '2026-03-12')]);
    const c = conto();
    expect(c.dovuto).toBe(0);
    expect(c.saldati.length).toBe(1);
  });

  it('un pagamento generico copre prima il lavoro più vecchio', () => {
    imposta(
      [lav({ id: 1, prezzo: 100, data: '2026-03-10' }), lav({ id: 2, prezzo: 50, data: '2026-04-10' })],
      [pag(120, '2026-05-01')]
    );
    const c = conto();
    expect(c.dovuto).toBe(30);
    expect(c.saldati.map(l => l.id)).toEqual([1]);
    expect(c.daPagare.map(l => [l.id, l.resta])).toEqual([[2, 30]]);
  });

  it('un pagamento legato a un lavoro preciso copre quel lavoro per primo', () => {
    imposta(
      [lav({ id: 1, prezzo: 100, data: '2026-03-10' }), lav({ id: 2, prezzo: 50, data: '2026-04-10' })],
      [pag(100, '2026-05-01', { lavoro: 2 })]
    );
    // 100 € pagati per il lavoro 2 (50 €): 50 € avanzano e vanno sul lavoro 1
    const c = conto();
    expect(c.saldati.map(l => l.id)).toEqual([2]);
    expect(c.dovuto).toBe(50);
  });

  it('il resto di un pagamento legato va agli altri lavori', () => {
    imposta(
      [lav({ id: 1, prezzo: 100, data: '2026-03-10' }), lav({ id: 2, prezzo: 50, data: '2026-04-10' })],
      [pag(70, '2026-05-01', { lavoro: 2 })]
    );
    // 50 € per il lavoro 2, 20 € sul lavoro 1
    expect(conto().dovuto).toBe(80);
  });

  it('i pagamenti di un cliente non coprono i lavori di un altro', () => {
    imposta(
      [lav({ id: 1, nome: 'Rossi', prezzo: 100 }), lav({ id: 2, nome: 'Bianchi', prezzo: 80, data: '2026-03-11' })],
      [pag(100, '2026-03-20', { nome: 'Bianchi' })]
    );
    expect(conto('Rossi').dovuto).toBe(100);
    expect(conto('Bianchi').dovuto).toBe(0);
  });

  it('i centesimi non fanno errori di arrotondamento (10,10 − 10,10 + 0,20)', () => {
    imposta([lav({ id: 1, prezzo: 10.1, data: '2026-03-10' }), lav({ id: 2, prezzo: 0.2, data: '2026-03-11' })], [pag(10.1, '2026-03-20')]);
    expect(conto().dovuto).toBe(0.2);
  });

  it('i giorni di ritardo contano dal lavoro più vecchio non pagato', () => {
    imposta([lav({ prezzo: 100, data: fa(10) })]);
    expect(conto().giorni).toBe(10);
  });

  it('la data di pagamento del lavoro è quella che l\'ha completato', () => {
    imposta([lav({ prezzo: 100, data: fa(20) })], [pag(60, fa(15)), pag(40, fa(5))]);
    const c = conto();
    expect(c.saldati[0].pagatoIl).toBe(fa(5));
  });

  it('cliente semestrale: la scadenza è il 30 giugno per un lavoro di marzo', () => {
    run(`extra['Rossi'] = { semestrale: true }`);
    imposta([lav({ prezzo: 100, data: '2026-03-10' })]);
    expect(conto().scadenza).toBe('2026-06-30');
  });

  it('cliente semestrale: un lavoro di luglio ha scadenza il 31 dicembre', () => {
    run(`extra['Rossi'] = { semestrale: true }`);
    imposta([lav({ prezzo: 100, data: '2026-07-10' })]);
    expect(conto().scadenza).toBe('2026-12-31');
  });

  it('cliente semestrale: i giorni di ritardo partono dalla scadenza, non dal lavoro', () => {
    run(`extra['Rossi'] = { semestrale: true }`);
    imposta([lav({ prezzo: 100, data: '2026-03-10' })]);
    const oggiData = new Date(run('OGGI.getTime()'));
    const scadenza = new Date(2026, 5, 30);
    const attesi = Math.max(0, Math.round((oggiData - scadenza) / 86400000));
    expect(conto().giorni).toBe(attesi);
  });
});

describe('costi e utile di un lavoro', () => {
  it('costi = costo generale + voci (importo fisso)', () => {
    const l = lav({ costi: { generale: 50, voci: [{ tipo: 'Materiale', importo: 20 }] } });
    expect(run(`costiDi(${JSON.stringify(l)})`)).toBe(70);
  });

  it('il personale vale ore × costo all\'ora', () => {
    const l = lav({ costi: { generale: 0, voci: [{ tipo: 'Personale', ore: 3, tariffa: 25 }] } });
    expect(run(`costiDi(${JSON.stringify(l)})`)).toBe(75);
  });

  it('se i costi non sono segnati, il risultato è null (non zero)', () => {
    expect(run(`costiDi(${JSON.stringify(lav({}))})`)).toBeNull();
  });

  it('utile = prezzo − costi', () => {
    const l = lav({ prezzo: 200, costi: { generale: 120, voci: [] } });
    expect(run(`utileDi(${JSON.stringify(l)})`)).toBe(80);
  });

  it('contiDi: ricavi e costi nel periodo, lavori fuori periodo esclusi', () => {
    imposta([
      lav({ id: 1, prezzo: 100, data: '2026-03-10', costi: { generale: 50, voci: [] } }),
      lav({ id: 2, prezzo: 200, data: '2026-03-15' }),
      lav({ id: 3, prezzo: 999, data: '2025-01-01' }),
    ]);
    const r = JSON.parse(run(`JSON.stringify(contiDi('2026-03-01', '2026-03-31'))`));
    expect(r.ricavi).toBe(300);
    // Il lavoro 2 non ha i costi segnati: l'app stima i suoi costi con la proporzione degli altri (50 su 100 = metà).
    // Quindi costi = 50 + 200 × 0,5 = 150.
    expect(r.costi).toBe(150);
  });
});

describe('lettura del prezzo scritto a mano', () => {
  const prezzo = (t) => run(`leggiPrezzo(${JSON.stringify(t)})`);
  it('capisce i modi comuni di scrivere un prezzo', () => {
    expect(prezzo('80')).toBe(80);
    expect(prezzo('80,50')).toBe(80.5);
    expect(prezzo('80.5')).toBe(80.5);
    expect(prezzo('€ 12')).toBe(12);
  });
  it('vuoto = nessun prezzo; testo non valido = NaN', () => {
    expect(prezzo('')).toBeNull();
    expect(prezzo('abc')).toBeNaN();
    expect(prezzo('12,345')).toBeNaN();
  });
  it('il punto delle migliaia non rovina il prezzo (1.200 = 1200, 1.200,50 = 1200,50)', () => {
    expect(prezzo('1.200')).toBe(1200);
    expect(prezzo('1.200,50')).toBe(1200.5);
    expect(prezzo('12.345')).toBe(12345);
  });
});

describe('preventivi: totali e IVA', () => {
  it('il totale somma le voci, le voci senza importo valgono 0', () => {
    const r = run(`prevTotale([{ importo: '100' }, { importo: 50.5 }, { importo: 'abc' }])`);
    expect(r).toBe(150.5);
  });

  it('IVA al 22%: imponibile e imposta', () => {
    run(`datiAttivita.iva = [22]`);
    const r = JSON.parse(run(`JSON.stringify(ivaBreakdown([{ importo: 100 }]))`));
    expect(r).toEqual([{ perc: 22, imponibile: 100, iva: 22 }]);
  });

  it('voci con aliquota diversa vanno in gruppi separati', () => {
    run(`datiAttivita.iva = [22]`);
    const r = JSON.parse(run(`JSON.stringify(ivaBreakdown([{ importo: 100 }, { importo: 50, iva: 10 }]))`));
    expect(r).toContainEqual({ perc: 22, imponibile: 100, iva: 22 });
    expect(r).toContainEqual({ perc: 10, imponibile: 50, iva: 5 });
    expect(r.length).toBe(2);
  });

  it('regime forfettario (IVA 0): nessuna riga di IVA', () => {
    run(`datiAttivita.iva = [0]`);
    expect(JSON.parse(run(`JSON.stringify(ivaBreakdown([{ importo: 100 }]))`))).toEqual([]);
  });
});
