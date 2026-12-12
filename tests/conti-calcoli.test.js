// Conti per tutti (6/12): stima di tasse e INPS, traguardo del mese, numeri del report avanzato.
// Si usa il mese scorso, così i test non dipendono dal giorno del mese in cui girano.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0;
       delete datiAttivita.fisco; tasse = 0; quotaCache = null; MS = periodo('mese', -1);`);
});
// un giorno del mese scorso (1-28), un giorno di N mesi fa
const giorno = g => `MS.da.slice(0, 8) + '${String(g).padStart(2, '0')}'`;
const mesiFa = (n, g = 10) => `iso(new Date(OGGI.getFullYear(), OGGI.getMonth() - ${n}, ${g}))`;
const paga = (importo, data) => run(`pagamenti.push({ nome: 'Rossi', importo: ${importo}, data: ${data} })`);
const lavoro = (o) => run(`lavori.push({ id: lavori.length + 1, fatto: true, durata: 2, nome: 'Rossi', cosa: 'Taglio', ...${JSON.stringify(o)} }); quotaCache = null;`);
const fisco = f => run(`datiAttivita.fisco = ${JSON.stringify(f)}`);
const stima = () => run('stimaTasse(MS.da, MS.a)');

describe('Tasse e INPS', () => {
  it('senza risposte: il 25% dei soldi arrivati', () => {
    paga(1000, giorno(10));
    expect(stima()).toMatchObject({ tot: 250, base: 1000, perc: 25 });
    expect(run('fiscoImpostato()')).toBe(false);
  });
  it('"Non lo so": sempre il 25%, anche se prima avevi scelto un\'altra percentuale', () => {
    paga(1000, giorno(10)); fisco({ regime: 'nonso', perc: 40 });
    expect(stima().tot).toBe(250);
  });
  it('ordinario: la percentuale scelta', () => {
    paga(1000, giorno(10)); fisco({ regime: 'ordinario', perc: 30 });
    expect(stima().tot).toBe(300);
  });
  it('forfettario nuovo: 5% sul 67% degli incassi (la quota fissa INPS a rate non si conta qui)', () => {
    paga(1000, giorno(10)); fisco({ regime: 'forfettario', nuovo: true, coeff: 67 });
    expect(stima().tot).toBe(34);   // 1000 × 0,67 × 0,05 = 33,5
  });
  it('forfettario 15% con la quota fissa da mettere da parte: si aggiunge un dodicesimo al mese', () => {
    paga(1000, giorno(10)); fisco({ regime: 'forfettario', nuovo: false, coeff: 67, inps: { modo: 'accantona', fisso: 4521.36 } });
    expect(stima().tot).toBe(477);  // 100,5 di tasse + 376,78 di INPS fisso
  });
  it('sopra il reddito minimo INPS si aggiunge il 24%, e con lo sconto il 35% in meno', () => {
    // se il mese scorso è gennaio, "prima nell'anno" non c'è: il test usa un pagamento grosso nello stesso mese
    paga(30000, giorno(2)); paga(1000, giorno(10));
    fisco({ regime: 'forfettario', nuovo: false, coeff: 67 });
    const s = stima();
    const variabile = Math.round((31000 * 0.67 - 18808) * 0.24);
    expect(s.tot).toBe(Math.round(31000 * 0.67 * 0.15 + (31000 * 0.67 - 18808) * 0.24));
    expect(s.pezzi.find(p => p[0].startsWith('INPS sopra'))[1]).toBe(variabile);
    fisco({ regime: 'forfettario', nuovo: false, coeff: 67, inps: { riduzione: true } });
    expect(stima().pezzi.find(p => p[0].startsWith('INPS sopra'))[1]).toBe(Math.round((31000 * 0.67 - 18808) * 0.24 * 0.65));
  });
  it('chi aveva la vecchia percentuale viene portato alle domande nuove', () => {
    run('tasse = 15');
    expect(run('fiscoAttivo()')).toMatchObject({ regime: 'forfettario', nuovo: false });
    run('tasse = 5');
    expect(run('fiscoAttivo()')).toMatchObject({ regime: 'forfettario', nuovo: true });
    run('tasse = 26');
    expect(run('fiscoAttivo()')).toMatchObject({ regime: 'ordinario', perc: 26 });
    expect(run('fiscoImpostato()')).toBe(true);
  });
  it('la quota fissa INPS "a rate" diventa un costo fisso trimestrale, e sparisce se cambi idea', () => {
    fisco({ regime: 'forfettario', inps: { modo: 'rate', fisso: 4521.36 } });
    run('allineaInpsCostoFisso()');
    expect(run(`speseRicorrenti.find(r => r.id === 'inps-fisso')`)).toMatchObject({ importo: 1130.34, frequenza: 'trimestrale' });
    expect(run(`['05-16','08-20','11-16','02-16'].includes(speseRicorrenti[0].prossima.slice(5))`)).toBe(true);
    fisco({ regime: 'forfettario', inps: { modo: 'accantona', fisso: 4521.36 } });
    run('allineaInpsCostoFisso()');
    expect(run('speseRicorrenti.length')).toBe(0);
  });
});

describe('Il traguardo del mese', () => {
  it('lo stesso mese dell\'anno scorso, se avevi lavorato', () => {
    lavoro({ data: run(mesiFa(12)), prezzo: 500 });
    lavoro({ data: run(mesiFa(1)), prezzo: 300 });
    const t = run('traguardoDi(0)');
    expect(t.valore).toBe(500);
    expect(t.nome).toMatch(/\d{4}$/);   // l'anno scorso: con l'anno nel nome
    expect(t.record.valore).toBe(500);
  });
  it('se no, il mese prima', () => {
    lavoro({ data: run(mesiFa(1)), prezzo: 300 });
    lavoro({ data: run(mesiFa(3)), prezzo: 800 });
    const t = run('traguardoDi(0)');
    expect(t.valore).toBe(300);
    expect(t.record.valore).toBe(800);
    expect(t.media).toBe(550);
  });
});

describe('Il report avanzato', () => {
  it('lavori e clienti in euro all\'ora; senza ore vere i numeri sono "circa"', () => {
    lavoro({ data: run(giorno(3)), prezzo: 200, cosa: 'Potatura', nome: 'Bianchi' });
    lavoro({ data: run(giorno(5)), prezzo: 200, cosa: 'potatura', nome: 'Bianchi' });
    lavoro({ data: run(giorno(6)), prezzo: 100, cosa: 'Taglio prato', nome: 'Verdi', durata: 1 });
    lavoro({ data: run(giorno(8)), prezzo: 100, cosa: 'Taglio prato', nome: 'Verdi', durata: 1 });
    const R = run('numeriReport(MS.da, MS.a)');
    expect(R.circa).toBe(true);
    expect(R.lavoriOra.map(x => x.nome).sort()).toEqual(['Potatura', 'Taglio prato']);   // "potatura" e "Potatura" sono lo stesso lavoro
    expect(R.lavoriOra.find(x => x.nome === 'Potatura')).toMatchObject({ ora: 100, n: 2 });   // 400 € in 4 ore
    expect(R.clientiOra.map(x => x.nome)).toEqual(expect.arrayContaining(['Bianchi', 'Verdi']));
  });
  it('con le ore vere non è più "circa", e chi rende poco viene fuori', () => {
    lavoro({ data: run(giorno(3)), prezzo: 300, nome: 'Bianchi', oreVere: 3 });
    lavoro({ data: run(giorno(4)), prezzo: 300, nome: 'Bianchi', oreVere: 3 });
    lavoro({ data: run(giorno(5)), prezzo: 60, nome: 'Palazzi', oreVere: 6 });
    const R = run('numeriReport(MS.da, MS.a)');
    expect(R.circa).toBe(false);
    expect(R.clientiOra[0]).toMatchObject({ nome: 'Bianchi', ora: 100 });
    expect(R.poco.map(x => x.nome)).toEqual(['Palazzi']);
  });
  it('preventivi: sì, no e in attesa', () => {
    run(`preventivi.push({ stato: 'inviato', inviatoIl: ${giorno(3)}, esito: 'accettato' },
                         { stato: 'inviato', inviatoIl: ${giorno(4)}, esito: 'rifiutato' },
                         { stato: 'inviato', inviatoIl: ${giorno(5)} },
                         { stato: 'bozza', data: ${giorno(6)} })`);
    expect(run('numeriReport(MS.da, MS.a).prev')).toMatchObject({ tot: 3, si: 1, no: 1, attesa: 1 });
  });
  it('una spesa salita molto rispetto al mese prima', () => {
    run(`spese.push({ id: 1, tipo: 'Carburante', importo: 230, data: ${giorno(10)}, modo: 'una' },
                    { id: 2, tipo: 'Carburante', importo: 60, data: ${mesiFa(2)}, modo: 'una' })`);
    const R = run('numeriReport(MS.da, MS.a)');
    expect(R.salita).toMatchObject({ tipo: 'Carburante', ora: 230 });
  });
});

describe('Preventivi: Accettato / Rifiutato', () => {
  it('si segna la risposta e si può togliere', () => {
    run(`preventivi.push({ id: 77, stato: 'inviato', voci: [], totale: 0 })`);
    run(`segnaEsitoPrev(77, 'accettato')`);
    expect(run('preventivi[0]')).toMatchObject({ esito: 'accettato' });
    run(`segnaEsitoPrev(77, null)`);
    expect(run('preventivi[0].esito')).toBeUndefined();
  });
});

describe('Tasse e INPS sull\'anno, scadenze, tetto (12/12)', () => {
  const anno = () => run('OGGI.getFullYear()');
  it('forfettario 15%: tasse sul 67% + quota fissa per i mesi passati', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 24300, data: OGGI.getFullYear() + '-01-15' })`);
    fisco({ regime: 'forfettario', nuovo: false, coeff: 67, inps: { fisso: 4800 } });
    const s = run(`tasseAnno(OGGI.getFullYear())`), mesi = run('OGGI.getMonth() + 1');
    expect(s.inc).toBe(24300);
    expect(s.tot).toBe(Math.round(24300 * 0.67 * 0.15) + Math.round(4800 * mesi / 12));
    expect(s.perc).toBe(Math.round(s.tot / 24300 * 100));
  });
  it('anno passato: la quota fissa intera; ordinario: la percentuale scelta', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 10000, data: (OGGI.getFullYear() - 1) + '-05-10' })`);
    fisco({ regime: 'forfettario', nuovo: true, coeff: 67, inps: { fisso: 4800 } });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).tot`)).toBe(Math.round(10000 * 0.67 * 0.05) + 4800);
    fisco({ regime: 'ordinario', perc: 30 });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).tot`)).toBe(3000);
  });
  it('le scadenze: in ordine, da oggi in poi, mai di sabato o domenica, rate INPS da un quarto', () => {
    fisco({ regime: 'forfettario', inps: { fisso: 4800 } });
    const sc = run(`scadenzeFisco('2027-01-10', 8)`);
    expect(sc.map(x => x.data)).toEqual([...sc.map(x => x.data)].sort());
    expect(sc[0]).toMatchObject({ data: '2027-02-16', cosa: 'INPS, 4ª rata', importo: 1200 });
    expect(sc.some(x => x.cosa === 'Tasse del 2026' && x.data === '2027-06-30')).toBe(true);
    for (const x of sc) expect([0, 6]).not.toContain(new Date(x.data + 'T12:00:00').getDay());
    expect(run(`scadenzeFisco('2026-05-16', 1)[0].data`)).toBe('2026-05-18');   // il 16/5/2026 è sabato
  });
  it('il tetto del forfettario: niente sotto 70.000, avviso sopra, "subito" sopra 100.000', () => {
    fisco({ regime: 'forfettario' });
    expect(run('avvisoTetto(50000)')).toBe('');
    expect(run('avvisoTetto(79000)')).toMatch(/85\.000/);
    expect(run('avvisoTetto(90000)')).toMatch(/anno prossimo/);
    expect(run('avvisoTetto(120000)')).toMatch(/subito/);
    fisco({ regime: 'ordinario', perc: 30 });
    expect(run('avvisoTetto(120000)')).toBe('');
  });
});
