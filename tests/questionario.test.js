// Questionario prezzi (3/12): dati nuovi, conti della prova, frasi per l'assistente, blocco del Profilo.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });

describe('lavori dal Profilo', () => {
  it('quelli che sono già tra i 12 si riconoscono, gli altri restano a parte', () => {
    const r = run(`qDalProfilo()`);
    expect(r.dentro).toEqual(expect.arrayContaining(['erba', 'arbusti', 'siepi', 'irrigaz', 'foglie']));
    expect(r.fuori).toEqual(expect.arrayContaining(['Vigneto', 'Manutenzione verde']));
  });
  it('il vigneto si conta a viti, con il suo esempio', () => {
    const d = run(`qDef('p-vigneto', 'Vigneto')`);
    expect(d.misura).toBe('pezzo');
    expect(d.scena).toContain('viti');
  });
});

describe('dati vecchi', () => {
  it('tengono tariffa, minimo e note', () => {
    const d = run(`prevDatiV2({ 'tariffa-ora': 45, minimo: 90, extra: 'non salgo sulle scale', 'erba-ok': 30 })`);
    expect(d.v).toBe(2);
    expect(d.ora).toBe(45);
    expect(d.minimo).toBe(90);
    expect(d.note).toBe('non salgo sulle scale');
    expect(d.lavori.erba.prezzo).toBe(90);   // 30 € per 100 m² → 90 € per 300 m²
  });
  it('quelli nuovi restano come sono', () => {
    expect(run(`(() => { const d = qVuoto(); return prevDatiV2(d) === d; })()`)).toBe(true);
  });
});

describe('conti della prova', () => {
  const base = `(() => { const d = qVuoto(); d.ora = 40; d.minimo = 60; d.arrotonda = 5; d.scomodo.pendenza = 50; d.scarti = { si: true, euro: 35 };
    d.scelti = ['erba']; d.lavori.erba = { nome: 'Taglio erba', unita: 'm2', q: 300, prezzo: 75 }; return d; })()`;
  it('in proporzione alla misura', () => {
    expect(run(`prevCalcolaEsempio(${base}, 'erba', { qta: 600 })`).totale).toBe(150);
  });
  it('scomodo e scarti si aggiungono', () => {
    const r = run(`prevCalcolaEsempio(${base}, 'erba', { qta: 600, difficile: 'pendenza', carichi: 1 })`);
    expect(r.totale).toBe(150 + 75 + 35);
    expect(r.righe.map(x => x[0])).toEqual(['Lavoro', 'In pendenza +50%', '1 carico di scarti']);
  });
  it('mai sotto il minimo', () => {
    expect(run(`prevCalcolaEsempio(${base}, 'erba', { qta: 50 })`).totale).toBe(60);
  });
  it('cifra fissa non cambia con la quantità', () => {
    expect(run(`(() => { const d = ${base}; d.lavori.erba = { nome: 'x', unita: 'corpo', q: 1, prezzo: 120 }; return prevCalcolaEsempio(d, 'erba', { qta: 5 }).totale; })()`)).toBe(120);
  });
  it('tre prove con i lavori scelti', () => {
    const p = run(`(() => { const d = ${base}; d.scelti.push('siepi', 'piantare'); d.lavori.siepi = qLavoroNuovo(d, 'siepi'); d.lavori.piantare = qLavoroNuovo(d, 'piantare'); return qProve(d); })()`);
    expect(p).toHaveLength(3);
    expect(p[0].titolo).toContain('in pendenza');
    p.forEach(x => expect(x.totale).toBeGreaterThanOrEqual(60));
  });
});

describe('frasi per l\'assistente', () => {
  it('scrive i prezzi in chiaro, non come numeri senza nome', () => {
    const t = run(`(() => { const d = qVuoto(); d.scelti = ['erba', 'tuo-muretti']; d.lavori.erba = { nome: 'Taglio erba', unita: 'm2', q: 300, prezzo: 75 };
      d.lavori['tuo-muretti'] = { nome: 'Muretti a secco', unita: 'ora', q: 1, prezzo: 42, tuo: true }; return prevDatiTesto(d); })()`);
    expect(t).toContain("Tariffa oraria: 38 €");
    expect(t).toContain('Taglio erba: 75 € per 300 m² (0,25 € al m²)');
    expect(t).toContain("Muretti a secco: 42 € all'ora");
    expect(t).toContain('+50%');
    expect(t).toContain('35 € a carico di furgone');
    expect(t).not.toContain('{');
  });
  it('la prima volta può fare una domanda, la seconda no', () => {
    expect(run(`promptPreventivo(false)`)).toContain('"domanda":{"testo"');
    expect(run(`promptPreventivo(true)`)).toContain('Non fare domande');
  });
});

describe('dati del Profilo per i preventivi', () => {
  it('senza dati mancano tutti', () => {
    expect(run(`prevProfiloMancante()`)).toEqual(['nome', 'piva', 'telefono', 'indirizzo', 'regime']);
  });
  it('con tutto compilato non manca niente, anche con IVA "nessuna" scelta', () => {
    run(`Object.assign(datiAttivita, { nome: 'Verde Rossi', piva: '01234567890', telefono: '333 1234567', indirizzo: 'Via Roma 1, Conegliano', iva: [0], ivaScelta: true, fisco: { regime: 'forfettario' } })`);
    expect(run(`prevProfiloMancante()`)).toEqual([]);
  });
  it('(19/12) col regime "Non lo so" i preventivi non partono', () => {
    run(`datiAttivita.fisco = { regime: 'nonso' }`);
    expect(run(`prevProfiloMancante()`)).toEqual(['regime']);
    run(`datiAttivita.fisco = { regime: 'ordinario' }`);
    expect(run(`prevProfiloMancante()`)).toEqual([]);
  });
});

describe('impara dalle stime corrette', () => {
  it('con le ore nella descrizione impara il prezzo all\'ora', () => {
    const v = run(`prevVoceDaImparare('Sistemazione muretto a secco, circa 6 ore', 300)`);
    expect(v).toEqual({ nome: 'Sistemazione muretto a secco', unita: 'ora', prezzo: 50 });
  });
  it('senza ore impara la cifra fissa', () => {
    expect(run(`prevVoceDaImparare('pulizia gronde', 80)`)).toEqual({ nome: 'Pulizia gronde', unita: 'corpo', prezzo: 80 });
  });
});

describe('(9/12) cosa fa alzare il prezzo', () => {
  it('ogni situazione ha il suo aumento, e chi aveva già risposto li riceve', () => {
    expect(run(`Object.keys(qVuoto().scomodo)`)).toEqual(['pendenza', 'accesso', 'altezza', 'trascurato', 'ostacoli', 'urgente', 'cliente']);
    expect(run(`(() => { const d = qVuoto(); delete d.scomodo; return prevDatiV2(d).scomodo.pendenza; })()`)).toBe(20);
    expect(run(`(() => { _q = qVuoto(); const p = qPassi(); _q = null; return p.includes('scomodo') && !p.includes('difficile'); })()`)).toBe(true);
  });
  it("l'assistente legge gli aumenti; il cliente impegnativo non si scrive mai nel preventivo", () => {
    const t = run(`(() => { const d = qVuoto(); d.scomodo.ostacoli = 0; return prevDatiTesto(d); })()`);
    expect(t).toContain('terreno in pendenza +20%');
    expect(t).not.toContain('tanti ostacoli');
    expect(t).toContain('Cliente impegnativo: +20%');
    expect(t).toContain('non scriverlo MAI');
    const nessuno = run(`(() => { const d = qVuoto(); Object.keys(d.scomodo).forEach(k => d.scomodo[k] = 0); return prevDatiTesto(d); })()`);
    expect(nessuno).toContain('non aumenta il prezzo');
    expect(nessuno).not.toContain('Cliente impegnativo');
  });
  it('il cliente segnato come impegnativo entra nelle istruzioni del suo preventivo', () => {
    const t = run(`(() => { prevDati = qVuoto(); extra['Ferrari'] = { ...(extra['Ferrari'] || {}), impegnativo: true }; _prevBozzaCliente = 'Ferrari';
      const si = promptPreventivo(); _prevBozzaCliente = 'Bianchi'; const no = promptPreventivo(); delete extra['Ferrari'].impegnativo; _prevBozzaCliente = ''; prevDati = null; return [si, no]; })()`);
    expect(t[0]).toContain('(Ferrari) è segnato come impegnativo');
    expect(t[1]).not.toContain('è segnato come impegnativo');
  });
});

describe('(9/12) le correzioni ai preventivi', () => {
  it('ricorda le cifre cambiate, le più recenti prima, e le passa all\'assistente', () => {
    const r = run(`(() => { const prima = preventivi.slice(); preventivi.length = 0;
      preventivi.push({ id: 1, voci: [{ descrizione: 'Taglio prato 500 m²', importo: 110, proposto: 90 }, { descrizione: 'Smaltimento', importo: 35, proposto: 35 }] });
      preventivi.push({ id: 2, voci: [{ descrizione: 'Siepe 30 m', importo: 150, proposto: 180 }, { descrizione: 'Voce mia', importo: 20 }] });
      const c = prevCorrezioni(); const p = promptPreventivo(); preventivi.length = 0; preventivi.push(...prima); return [c, p]; })()`);
    expect(r[0]).toEqual([{ descrizione: 'Siepe 30 m', proposto: 180, messo: 150 }, { descrizione: 'Taglio prato 500 m²', proposto: 90, messo: 110 }]);
    expect(r[1]).toContain('"Taglio prato 500 m²": avevi messo 90 €, lui ha messo 110 €');
  });
});
