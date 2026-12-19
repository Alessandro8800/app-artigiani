// Conti per tutti (6/12): stima di tasse e INPS, traguardo del mese, numeri del report avanzato.
// Si usa il mese scorso, così i test non dipendono dal giorno del mese in cui girano.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0;
       delete datiAttivita.fisco; tasse = 0; MS = periodo('mese', -1);`);
});
// un giorno del mese scorso (1-28), un giorno di N mesi fa
const giorno = g => `MS.da.slice(0, 8) + '${String(g).padStart(2, '0')}'`;
const mesiFa = (n, g = 10) => `iso(new Date(OGGI.getFullYear(), OGGI.getMonth() - ${n}, ${g}))`;
const paga = (importo, data) => run(`pagamenti.push({ nome: 'Rossi', importo: ${importo}, data: ${data} })`);
const lavoro = (o) => run(`lavori.push({ id: lavori.length + 1, fatto: true, durata: 2, nome: 'Rossi', cosa: 'Taglio', ...${JSON.stringify(o)} });`);
const fisco = f => run(`datiAttivita.fisco = ${JSON.stringify(f)}`);

describe('Tasse e INPS', () => {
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
  // (16/12) Le ore vengono da cronometro, "Ore fatte" o Fine − Inizio; i lavori senza ore non contano (prima valevano 2 ore finte)
  it('lavori e clienti in euro all\'ora: le ore dagli orari contano, i lavori senza ore no; se sono tanti, "circa"', () => {
    lavoro({ data: run(giorno(3)), prezzo: 200, cosa: 'Potatura', nome: 'Bianchi', ora: '08:00', fine: '10:00' });
    lavoro({ data: run(giorno(5)), prezzo: 200, cosa: 'potatura', nome: 'Bianchi', ora: '14:00', fine: '16:00' });
    lavoro({ data: run(giorno(6)), prezzo: 100, cosa: 'Taglio prato', nome: 'Verdi', durata: 1 });
    lavoro({ data: run(giorno(7)), prezzo: 100, cosa: 'Taglio prato', nome: 'Verdi', durata: 1 });
    lavoro({ data: run(giorno(8)), prezzo: 100, cosa: 'Taglio prato', nome: 'Verdi', durata: 1 });
    const R = run('numeriReport(MS.da, MS.a)');
    expect(R.circa).toBe(true);   // 2 lavori su 5 con le ore
    expect(R.lavoriOra.map(x => x.nome)).toEqual(['Potatura']);   // "potatura" e "Potatura" sono lo stesso lavoro; il prato non ha ore
    expect(R.lavoriOra[0]).toMatchObject({ ora: 100, n: 2 });   // 400 € in 4 ore
    expect(R.clientiOra.map(x => x.nome)).toEqual(['Bianchi']);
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
  it('forfettario 15%: i contributi INPS si tolgono prima di calcolare le tasse', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 24300, data: OGGI.getFullYear() + '-01-15' })`);
    fisco({ regime: 'forfettario', nuovo: false, coeff: 67, inps: { fisso: 4800 } });
    const s = run(`tasseAnno(OGGI.getFullYear())`), mesi = run('OGGI.getMonth() + 1');
    const fisso = Math.round(4800 * mesi / 12), tasse = Math.round((24300 * 0.67 - fisso) * 0.15);
    expect(s).toMatchObject({ inc: 24300, inps: fisso, tasse, tot: tasse + fisso });
    expect(s.percTasse + s.percInps).toBe(s.perc);
  });
  it('sopra il minimo INPS: 24% in più, 25% oltre 56.224 €, e lo sconto del 35%', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 100000, data: (OGGI.getFullYear() - 1) + '-05-10' })`);
    fisco({ regime: 'forfettario', nuovo: false, coeff: 67, inps: { fisso: 4521.36 } });
    const red = 67000, varia = Math.round(((56224 - 18808) * 24 + (red - 56224) * 25) / 100);
    const s = run(`tasseAnno(OGGI.getFullYear() - 1)`);
    expect(s.inps).toBe(4521 + varia);
    expect(s.tasse).toBe(Math.round((red - 4521 - varia) * 0.15));
    fisco({ regime: 'forfettario', nuovo: false, coeff: 67, inps: { fisso: 4521.36, riduzione: true } });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1)`).inps).toBe(4521 + Math.round(((56224 - 18808) * 24 + (red - 56224) * 25) / 100 * 0.65));
  });
  it('anno passato: la quota fissa intera; ordinario: la percentuale scelta', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 10000, data: (OGGI.getFullYear() - 1) + '-05-10' })`);
    fisco({ regime: 'forfettario', nuovo: true, coeff: 67, inps: { fisso: 4800 } });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).tot`)).toBe(Math.round((10000 * 0.67 - 4800) * 0.05) + 4800);
    fisco({ regime: 'ordinario', perc: 30, usaPerc: true });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).tot`)).toBe(3000);
  });
  // Conti fatti a mano (12/12) sulle regole 2026: IVA 22/122, INPS 4.521 + 24% sopra 18.808,
  // IRPEF 23% fino a 28.000 meno la detrazione 500 + 765 × (28.000 − reddito) / 22.500, addizionali 2,5%
  it('ordinario con IVA: 40.000 € incassati senza spese', () => {
    run('spese.length = 0');
    run(`pagamenti.push({ nome: 'Rossi', importo: 40000, data: (OGGI.getFullYear() - 1) + '-05-10' })`);
    fisco({ regime: 'ordinario', conIva: true });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1)`)).toMatchObject({ iva: 7213, inps: 4521 + 3355, tasse: 5961, tot: 7213 + 7876 + 5961 });   // (19/12) detrazione sul reddito prima dei contributi: +214 € di tasse
    fisco({ regime: 'ordinario', conIva: false });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).iva`)).toBe(0);
  });
  it('la detrazione e l’IRPEF a scaglioni', () => {
    expect(run('detrazioneAutonomi(20000)')).toBe(772);
    expect(run('detrazioneAutonomi(5000)')).toBe(1265);
    expect(run('detrazioneAutonomi(15000)')).toBeCloseTo(500 + 765 * 13000 / 22500 + 50);
    expect(run('detrazioneAutonomi(60000)')).toBe(0);
    expect(run('irpefLorda(60000)')).toBe(28000 * 0.23 + 22000 * 0.33 + 10000 * 0.43);
  });
  it('non lo so: tiene la cifra più alta; edilizia conta l’86%', () => {
    run('spese.length = 0');
    run(`pagamenti.push({ nome: 'Rossi', importo: 30000, data: (OGGI.getFullYear() - 1) + '-05-10' })`);
    fisco({ regime: 'forfettario', coeff: 67, inps: { fisso: 4521.36 } }); const fo = run(`tasseAnno(OGGI.getFullYear() - 1).tot`);
    fisco({ regime: 'ordinario', conIva: false }); const or = run(`tasseAnno(OGGI.getFullYear() - 1).tot`);
    fisco({ regime: 'nonso' });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).tot`)).toBe(Math.max(fo, or));
    fisco({ regime: 'forfettario', coeff: 86, inps: { fisso: 4521.36 } });
    expect(run(`tasseAnno(OGGI.getFullYear() - 1).tot`)).toBeGreaterThan(fo);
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

describe('Profilo › Tasse e contributi a righe (18/12)', () => {
  it('INAIL: nelle scadenze il 16 febbraio e tra i costi fissi ogni anno; a zero sparisce', () => {
    fisco({ regime: 'forfettario', inail: 480 });
    const sc = run(`scadenzeFisco('2027-01-10', 8)`);
    expect(sc.find(s => s.cosa === 'INAIL')).toMatchObject({ data: '2027-02-16', importo: 480 });
    run('allineaInailCostoFisso()');
    expect(run(`speseRicorrenti.find(r => r.id === 'inail')`)).toMatchObject({ importo: 480, frequenza: 'annuale' });
    expect(run(`speseRicorrenti.find(r => r.id === 'inail').prossima.slice(5)`)).toBe('02-16');
    fisco({ regime: 'forfettario', inail: 0 });
    run('allineaInailCostoFisso()');
    expect(run('speseRicorrenti.length')).toBe(0);
    expect(run(`scadenzeFisco('2027-01-10', 8).some(s => s.cosa === 'INAIL')`)).toBe(false);
  });
  it('INAIL in 4 rate: un quarto il 16/2, 16/5, 20/8 e 16/11, costo fisso ogni 3 mesi', () => {
    fisco({ regime: 'forfettario', inail: 480, inailModo: 'rate' });
    const sc = run(`scadenzeFisco('2027-01-10', 20)`).filter(s => s.cosa.startsWith('INAIL'));
    expect(sc.slice(0, 4).map(s => s.importo)).toEqual([120, 120, 120, 120]);
    expect(sc.slice(0, 4).map(s => s.cosa)).toEqual(['INAIL, 1ª rata', 'INAIL, 2ª rata', 'INAIL, 3ª rata', 'INAIL, 4ª rata']);
    run('allineaInailCostoFisso()');
    expect(run(`speseRicorrenti.find(r => r.id === 'inail')`)).toMatchObject({ importo: 120, frequenza: 'trimestrale' });
    fisco({ regime: 'forfettario', inail: 480, inailModo: 'tutto' });
    run('allineaInailCostoFisso()');
    expect(run(`speseRicorrenti.find(r => r.id === 'inail')`)).toMatchObject({ importo: 480, frequenza: 'annuale' });
    expect(run(`speseRicorrenti.find(r => r.id === 'inail').prossima.slice(5)`)).toBe('02-16');
  });
  it('tipi di spesa: di base Una volta, Telefono ogni mese; quello scelto resta', () => {
    run('delete datiAttivita.modiSpesa');
    expect(run(`modoTipoSpesa('Carburante')`)).toBe('una');
    expect(run(`modoTipoSpesa('Telefono')`)).toBe('mese');
    run(`modiSpesa()['Carburante'] = 'anno'`);
    expect(run(`modoTipoSpesa('Carburante')`)).toBe('anno');
    run('delete datiAttivita.modiSpesa');
  });
  it('regime non scelto: la riga dice Non lo so', () => {
    expect(run(`VOCE_FISCO.valore()`)).toBe('Non lo so');
  });
  it('incassato dell’anno scorso: stima dell’acconto (metà delle tasse) solo se c’è e nel forfettario', () => {
    fisco({ regime: 'forfettario', nuovo: false });
    expect(run('accontoStimato()')).toBe(null);
    fisco({ regime: 'forfettario', nuovo: false, incassatoScorso: 30000 });
    const atteso = run('Math.round(tasseForfettario(30000, fiscoAttivo(), 12).tasse / 2)');
    expect(atteso).toBeGreaterThan(0);
    expect(run('accontoStimato()')).toBe(atteso);
    const y = run('OGGI.getFullYear()');
    expect(run(`scadenzeFisco('${y}-01-01', 12).find(s => s.cosa === 'Tasse del ${y}').sotto`)).toContain('circa');
    fisco({ regime: 'ordinario', incassatoScorso: 30000 });
    expect(run('accontoStimato()')).toBe(null);
  });
  it('sopra 85.000 € l’anno scorso: avviso che non sei più nel forfettario', () => {
    fisco({ regime: 'forfettario', incassatoScorso: 90000 });
    expect(run('avvisoTetto(1000)')).toContain('non sei più nel forfettario');
    fisco({ regime: 'forfettario', incassatoScorso: 40000 });
    expect(run('avvisoTetto(1000)')).toBe('');
  });
  it('il regime comanda l’IVA dei preventivi', () => {
    run('datiAttivita.iva = [22]; datiAttivita.ivaScelta = false;');
    run(`salvaFisco(F => SCELTE_FISCO.regime(F, 'forfettario'))`);
    expect(run('datiAttivita.iva')).toEqual([0]);
    expect(run('datiAttivita.ivaScelta')).toBe(true);
    run(`salvaFisco(F => SCELTE_FISCO.regime(F, 'ordinario'))`);
    expect(run('datiAttivita.iva')).toEqual([22]);
    run('datiAttivita.iva = [10]');
    run(`salvaFisco(F => SCELTE_FISCO.regime(F, 'ordinario'))`);
    expect(run('datiAttivita.iva')).toEqual([10]);   // nell'ordinario non si tocca l'IVA già scelta
  });
  it('le righe del Profilo: Da quanto hai la partita IVA solo nel forfettario, i valori corti', () => {
    fisco({ regime: 'ordinario' });
    expect(run(`VOCI_FISCO.find(v => v.id === 'fisco-anni').nascosta()`)).toBe(true);
    fisco({ regime: 'forfettario', nuovo: true, inail: 0 });
    expect(run(`VOCI_FISCO.find(v => v.id === 'fisco-anni').nascosta()`)).toBe(false);
    expect(run(`VOCI_FISCO.map(v => v.valore())`)).toEqual(['Forfettario', 'Meno di 5 anni', 'Se vuoi', run(`euro(4521) + ' all’anno'`), 'Da scrivere']);
  });
});
