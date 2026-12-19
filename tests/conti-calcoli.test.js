// Conti per tutti (6/12): stima delle tasse, traguardo del mese, numeri del report avanzato.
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

// (19/12 sera, il titolare) Tasse semplici: niente INPS, INAIL, acconti e scadenze; il regime sta in La tua attività
describe('Le tasse', () => {
  it('chi aveva la vecchia percentuale viene portato al regime giusto', () => {
    run('tasse = 15');
    expect(run('fiscoAttivo()')).toMatchObject({ regime: 'forfettario', nuovo: false });
    run('tasse = 5');
    expect(run('fiscoAttivo()')).toMatchObject({ regime: 'forfettario', nuovo: true });
    run('tasse = 26');
    expect(run('fiscoAttivo()')).toMatchObject({ regime: 'ordinario' });
    expect(run('fiscoImpostato()')).toBe(true);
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

describe('Le tasse sull\'anno e il tetto (19/12 sera)', () => {
  // Conti fatti a mano: forfettario = incassato × 67% × 15% (o 5%); ordinario = IRPEF 23/33/43% meno la detrazione, più 2,5% di addizionali
  it('forfettario 15% e 5%: solo le tasse, senza INPS', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 30000, data: '2025-06-01' })`);
    fisco({ regime: 'forfettario', nuovo: false });
    expect(run('tasseAnno(2025)')).toMatchObject({ inc: 30000, tasse: 3015, iva: 0, tot: 3015, scalino: '15%' });
    expect(run('tasseAnno(2025).perc')).toBe(10);
    fisco({ regime: 'forfettario', nuovo: true });
    expect(run('tasseAnno(2025)')).toMatchObject({ tasse: 1005, tot: 1005, scalino: '5%' });
  });
  it('ordinario: IRPEF a scaglioni, lo scalino, e l\'IVA dei preventivi che non è tua', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 40000, data: '2025-06-01' }); datiAttivita.iva = [0]`);
    fisco({ regime: 'ordinario' });
    expect(run('tasseAnno(2025)')).toMatchObject({ iva: 0, tasse: 11173, tot: 11173, scalino: '33%' });
    run('datiAttivita.iva = [22]');
    expect(run('tasseAnno(2025)')).toMatchObject({ iva: 7213, tasse: 8448, tot: 15661, scalino: '33%' });
    run('datiAttivita.iva = [0]');
  });
  it('la detrazione e l’IRPEF a scaglioni', () => {
    expect(run('detrazioneAutonomi(20000)')).toBe(772);
    expect(run('detrazioneAutonomi(5000)')).toBe(1265);
    expect(run('detrazioneAutonomi(15000)')).toBeCloseTo(500 + 765 * 13000 / 22500 + 50);
    expect(run('detrazioneAutonomi(60000)')).toBe(0);
    expect(run('irpefLorda(60000)')).toBe(28000 * 0.23 + 22000 * 0.33 + 10000 * 0.43);
    expect([run('scalinoIrpef(10000)'), run('scalinoIrpef(30000)'), run('scalinoIrpef(80000)')]).toEqual([23, 33, 43]);
  });
  it('non lo so: tiene la cifra più alta', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 30000, data: '2025-06-01' }); datiAttivita.iva = [0]`);
    fisco({ regime: 'forfettario' }); const fo = run('tasseAnno(2025).tot');
    fisco({ regime: 'ordinario' }); const or = run('tasseAnno(2025).tot');
    fisco({ regime: 'nonso' });
    expect(run('tasseAnno(2025).tot')).toBe(Math.max(fo, or));
  });
  it('il tetto del forfettario: niente sotto 70.000, avviso sopra, "subito" sopra 100.000', () => {
    fisco({ regime: 'forfettario' });
    expect(run('avvisoTetto(50000)')).toBe('');
    expect(run('avvisoTetto(79000)')).toMatch(/85\.000/);
    expect(run('avvisoTetto(90000)')).toMatch(/anno prossimo/);
    expect(run('avvisoTetto(120000)')).toMatch(/subito/);
    fisco({ regime: 'ordinario' });
    expect(run('avvisoTetto(120000)')).toBe('');
  });
  it('vecchie risposte su INPS e INAIL nei dati: non contano più', () => {
    run(`pagamenti.push({ nome: 'Rossi', importo: 30000, data: '2025-06-01' })`);
    fisco({ regime: 'forfettario', nuovo: false, inail: 480, incassatoScorso: 90000, inps: { fisso: 4521.36, modo: 'rate' } });
    expect(run('tasseAnno(2025).tot')).toBe(3015);
    expect(run('avvisoTetto(1000)')).toBe('');
  });
});

describe('Il regime in La tua attività (19/12 sera)', () => {
  it('le spese in tre parti: dei lavori, dell’attività, costi fissi pagati (19/12 sera)', () => {
    run(`lavori.push({ id: 7, fatto: true, nome: 'Rossi', data: '2025-03-10', prezzo: 300, costi: { generale: null, voci: [{ tipo: 'Terra', importo: 40, libero: true }, { tipo: 'Personale', chi: 'Luca', ore: 2, tariffa: 20 }, { tipo: 'Personale', chi: 'Ugo', ore: null, tariffa: 20 }] } });
         spese.push({ id: 1, tipo: 'Carburante', importo: 60, data: '2025-03-05', modo: 'una' }, { id: 2, tipo: 'Altro', importo: 30, data: '2025-03-20', modo: 'una', nota: 'Telefono', fisso: 'r1' })`);
    const S = run(`speseInTre('2025-03-01', '2025-03-31')`);
    expect([S.totLav, S.totAtt, S.totFis, S.tutte, S.n]).toEqual([80, 60, 30, 170, 4]);
    expect(S.lav.map(x => x.nome)).toEqual(['Terra', 'Luca · collaboratore']);
  });
  it('regime non scelto: Non scelto; forfettario col 5 o 15%', () => {
    expect(run('valoreRegime()')).toBe('Non scelto');
    fisco({ regime: 'forfettario', nuovo: true });
    expect(run('valoreRegime()')).toBe('Forfettario · 5%');
    fisco({ regime: 'ordinario' });
    expect(run('valoreRegime()')).toBe('Ordinario');
  });
  it('il regime comanda l’IVA dei preventivi', () => {
    run('datiAttivita.iva = [22]; datiAttivita.ivaScelta = false;');
    run(`salvaFisco(F => { F.regime = 'forfettario'; ivaDalRegime('forfettario'); })`);
    expect(run('datiAttivita.iva')).toEqual([0]);
    expect(run('datiAttivita.ivaScelta')).toBe(true);
    run(`salvaFisco(F => { F.regime = 'ordinario'; ivaDalRegime('ordinario'); })`);
    expect(run('datiAttivita.iva')).toEqual([22]);
    run('datiAttivita.iva = [10]');
    run(`salvaFisco(F => { F.regime = 'ordinario'; ivaDalRegime('ordinario'); })`);
    expect(run('datiAttivita.iva')).toEqual([10]);   // nell'ordinario non si tocca l'IVA già scelta
  });
  it('forfettario: preventivi senza IVA e bollo da 2 € sopra 77,47 €', () => {
    fisco({ regime: 'forfettario' }); run('datiAttivita.iva = [22]');
    const voci = n => JSON.stringify([{ descrizione: 'Taglio', importo: n, iva: 22 }]);
    expect(run(`ivaBreakdown(${voci(100)}, [22])`)).toEqual([]);
    expect(run(`bolloDi(${voci(100)}, [22])`)).toBe(2);
    expect(run(`bolloDi(${voci(77.47)}, [0])`)).toBe(0);
    expect(run(`totPrev({ totale: 100, voci: ${voci(100)}, iva: [0] })`)).toBe(102);
    fisco({ regime: 'ordinario' });
    expect(run(`bolloDi(${voci(100)}, [0])`)).toBe(0);
    expect(run(`totPrev({ totale: 100, voci: ${voci(100)}, iva: [22] })`)).toBe(122);
    run('datiAttivita.iva = [0]');
  });
  it('nel Profilo non ci sono più Tasse e contributi, INPS e INAIL', () => {
    expect(run('GRUPPI_PROFILO.map(g => g[0])')).not.toContain('Tasse e contributi');
    expect(run(`vociDelProfilo().some(v => /^fisco/.test(v.id))`)).toBe(false);
  });
});
