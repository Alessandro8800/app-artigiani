// Il controllo dei conti del 19/12 (il commercialista): ogni conto con un esempio fatto a mano.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0;
       delete datiAttivita.fisco; tasse = 0; MS = periodo('mese', -1);`);
});
const giorno = g => run(`MS.da.slice(0, 8) + '${String(g).padStart(2, '0')}'`);

describe('G1 — spese nate da "Pagata"', () => {
  it('la spesa di un costo fisso pagato si ritrova col suo numero e tiene il nome', () => {
    run(`speseRicorrenti.push({ id: 'a1', nome: 'Assicurazione furgone', importo: 350, frequenza: 'annuale', prossima: tra(0), categoria: 'Mezzi' })`);
    run(`calcolaAvvisi().find(a => a.titolo === 'Assicurazione furgone').azioni[0].fai()`);
    const sp = run(`spese[spese.length - 1]`);
    expect(typeof sp.id).toBe('number');
    expect(sp.nota).toBe('Assicurazione furgone');
    expect(sp.data).toBe(run('tra(0)'));   // nel giorno della scadenza (qui: oggi)
    expect(run(`!!spese.find(x => x.id === +String(spese[spese.length - 1].id))`)).toBe(true);
  });
});

describe('G2 — ogni mese dal 31', () => {
  it('un lavoro ogni mese dal 31 gennaio cade a fine febbraio, non il 3 marzo', () => {
    // (2026: il 28 febbraio è sabato; se cade di domenica passa al lunedì, come sempre)
    expect([1, 2, 3].map(k => run(`iso(volta('2026-01-31', 'mese', ${k}))`)))
      .toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
  });
  it('ogni anno dal 29 febbraio: 28 febbraio', () => {
    expect(run(`iso(volta('2028-02-29', 'anno', 1))`)).toBe('2029-02-28');
  });
  it('costo fisso mensile del 31: dopo Pagata il 28 febbraio, poi di nuovo il 31 marzo', () => {
    run(`speseRicorrenti.push({ id: 'm', nome: 'Telefono', importo: 20, frequenza: 'mensile', prossima: '2027-01-31' })`);
    run(`avanzaRicorrente('m')`);
    expect(run(`speseRicorrenti[0].prossima`)).toBe('2027-02-28');
    run(`avanzaRicorrente('m')`);
    expect(run(`speseRicorrenti[0].prossima`)).toBe('2027-03-31');
  });
  it('"Per 1 mese" dal 31 gennaio finisce il 28 febbraio', () => {
    expect(run(`scelteFinoA('2027-01-31').find(s => s[0] === '1m')[2]`)).toBe('2027-02-28');
  });
});

describe('G3 / M1 — niente costi stimati (19/12, titolare)', () => {
  const quattroLavori = () => {
    for (let i = 1; i <= 3; i++) run(`lavori.push({ id: ${i}, nome: 'A', data: '${giorno(i)}', fatto: true, prezzo: 100, cosa: 'x', costi: { generale: 25, voci: [] } })`);
    run(`lavori.push({ id: 4, nome: 'A', data: '${giorno(5)}', fatto: true, prezzo: 400, cosa: 'x', oreVere: 4 })`);
  };
  it('il guadagno toglie solo i costi segnati: 700 − 75 = 625 €', () => {
    quattroLavori();
    expect(run(`contiDi(MS.da, MS.a)`).utile).toBe(625);
  });
  it('"ogni ora" usa lo stesso guadagno: il lavoro da 400 € senza costi in 4 ore = 100 €', () => {
    quattroLavori();
    const k = run(`contiDi(MS.da, MS.a)`);
    expect(Math.round(k.utileConOre / k.oreFatti)).toBe(100);
  });
});

describe('M2 — stesse cifre in Conti e Clienti', () => {
  it('Da incassare tiene i centesimi: 60,50 + 40,25 = 100,75 €', () => {
    run(`lavori.push({ id: 1, nome: 'A', data: tra(-3), fatto: true, prezzo: 60.5 }, { id: 2, nome: 'B', data: tra(-3), fatto: true, prezzo: 40.25 })`);
    const tot = run(`arrotonda(clientiConosciuti().map(c => conto(c.nome).dovuto).reduce((t, v) => t + v, 0))`);
    expect(run(`euro(${tot})`)).toBe('100,75 €');
    // e disegnaConti deve usare arrotonda, non Math.round (da controllare nella pagina: npm run percorsi)
  });
});

describe('M4 / M5 — tasse ordinario', () => {
  it('una spesa con data futura non abbassa le tasse di oggi', () => {
    const y = run('OGGI.getFullYear()');
    run(`datiAttivita.fisco = { regime: 'ordinario', conIva: false, inps: { gestione: 'artigiani' } }; pagamenti.push({ nome: 'X', importo: 30000, data: tra(-1) })`);
    const prima = run(`tasseAnno(${y}).tot`);
    run(`spese.push({ id: 1, tipo: 'Attrezzi', importo: 6000, data: tra(5) > '${y}-12-31' ? '${y}-12-31' : tra(5), modo: 'una' })`);
    expect(run(`tasseAnno(${y}).tot`)).toBe(prima);
  });
  it('i costi dei lavori (materiali, collaboratori) si tolgono dal reddito', () => {
    run(`datiAttivita.fisco = { regime: 'ordinario', conIva: false, inps: { gestione: 'artigiani' } };
         pagamenti.push({ nome: 'X', importo: 30000, data: '2025-06-01' })`);
    const senza = run(`tasseAnno(2025).tot`);
    run(`lavori.push({ id: 1, nome: 'X', data: '2025-06-01', fatto: true, prezzo: 30000, costi: { generale: 5000, voci: [] } })`);
    expect(run(`tasseAnno(2025).tot`)).toBeLessThan(senza);
  });
  it('detrazione sul reddito prima dei contributi: 40.000 € con IVA → detrazione di 391 €', () => {
    expect(Math.round(run(`detrazioneAutonomi(32787)`))).toBe(391);
  });
});

describe('M6 — IVA di base del preventivo', () => {
  it('con 10% e 22% scelti, una voce nuova parte dal 22%', () => {
    run(`datiAttivita.iva = [10, 22]`);
    expect(run(`ivaBreakdown([{ descrizione: 'Potatura', importo: 1000 }], datiAttivita.iva)[0].perc`)).toBe(22);
  });
});

describe('Piccoli', () => {
  it('P2: la rata INPS dopo il 16 maggio è il 20 agosto', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', inps: { modo: 'rate', fisso: 4521.36 } }; allineaInpsCostoFisso(); speseRicorrenti[0].prossima = '2027-05-16'`);
    run(`avanzaRicorrente('inps-fisso')`);
    expect(run(`speseRicorrenti[0].prossima`)).toBe('2027-08-20');
  });
  it('P3: una spesa mensile del 31 non conta prima del 31', () => {
    run(`spese.push({ id: 1, tipo: 'Tel', importo: 20, data: '2026-01-31', modo: 'mese' })`);
    expect(run(`spesaNel(spese[0], '2026-01-28', '2026-01-30')`)).toBe(0);
    expect(run(`spesaNel(spese[0], '2026-02-01', '2026-02-28')`)).toBe(20);
  });
  it('P6: un acconto per un lavoro da fare non è "dato in più"', () => {
    run(`lavori.push({ id: 1, nome: 'A', data: tra(-3), fatto: true, prezzo: 100 }, { id: 2, nome: 'A', data: tra(10), fatto: false, prezzo: 300 });
         pagamenti.push({ nome: 'A', importo: 100, data: tra(-1) }, { nome: 'A', importo: 50, data: tra(0), lavoro: 2 })`);
    const k = run(`conto('A')`);
    expect(k.dovuto).toBe(0);
    expect(k.acconti[2]).toBe(50);
    expect(k.inPiu).toBe(0);
  });
});

describe('Calcoli giusti da tenere fermi', () => {
  it('forfettario 15%, 30.000 € incassati: tasse 2.290, INPS 4.521 + 310, totale 7.121', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: false, coeff: 67, inps: { gestione: 'artigiani', riduzione: false, fisso: 4521.36 } };
         pagamenti.push({ nome: 'X', importo: 30000, data: '2025-06-01' })`);
    expect(run(`tasseAnno(2025)`)).toMatchObject({ tasse: 2290, inps: 4831, tot: 7121 });
  });
  it('forfettario 5%: 763 € di tasse', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: true, coeff: 67, inps: { gestione: 'artigiani', fisso: 4521.36 } };
         pagamenti.push({ nome: 'X', importo: 30000, data: '2025-06-01' })`);
    expect(run(`tasseAnno(2025).tasse`)).toBe(763);
  });
  it('acconto: metà delle tasse dell’anno scorso (30.000 € → 1.145 € a giugno e a novembre)', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: false, coeff: 67, incassatoScorso: 30000, inps: { gestione: 'artigiani', fisso: 4521.36 } }`);
    expect(run(`accontoStimato()`)).toBe(1145);
  });
  it('cronometro al quarto d’ora: 7 → 15, 22 → 15, 23 → 30, 52 → 45, 53 → 60 minuti', () => {
    run(`arrotondaCrono = 15`);
    expect([7, 22, 23, 52, 53].map(m => Math.round(run(`arrotondaOre(${m} / 60)`) * 60))).toEqual([15, 15, 30, 45, 60]);
    run(`arrotondaCrono = 15`);
  });
  it('cronometro a cavallo di mezzanotte: tutte le ore nel giorno di inizio', () => {
    run(`lavori.push({ id: 9, nome: 'Notte', data: tra(-1), fatto: false, prezzo: 100 });
         const ieri = daIso(tra(-1)); ieri.setHours(22, 0, 0, 0);
         cronometro = { lavoroId: 9, nome: 'Notte', inizio: ieri.getTime(), pause: [], ultimoAccesso: Date.now() };
         arrotondaCrono = 15; fermaCronometro('fine', ieri.getTime() + 3 * 3600000, true, false)`);
    expect(run(`lavori.find(l => l.id === 9).sessioni`)).toEqual([{ data: run('tra(-1)'), ore: 3 }]);
  });
  it('preventivo: il numero riparte ogni anno', () => {
    const y = new Date().getFullYear();
    run(`preventivi.push({ id: 1, numero: '${y - 1}/007' }, { id: 2, numero: '${y}/004' })`);
    expect(run(`nuovoNumeroPrev()`)).toBe(`${y}/005`);
  });
  it('spesa divisa in mesi: 1.200 € in 24 mesi = 50 € al mese', () => {
    run(`spese.push({ id: 1, tipo: 'Tosaerba', importo: 1200, data: '2026-01-15', modo: 'divisa', mesi: 24 })`);
    expect(run(`spesaNel(spese[0], '2026-03-01', '2026-03-31')`)).toBe(50);
  });
});
