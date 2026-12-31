// CONTROLLO GENERALE del 31/12/2026 — zona "soldi e conti".
// Ogni cifra è rifatta A MANO su un archivio piccolo (il conto è scritto nel commento) e confrontata al centesimo
// con quello che calcola l'app (i veri file di public/js/, caricati da tests/ambiente.js).
// "BUCO: …"   = dimostra un difetto: PASSA finché il difetto c'è (il commento dice quale sarebbe il comportamento giusto).
// "a posto: …" = dimostra che una cosa tiene.
// Oggi, in tutte le prove, è lunedì 15 marzo 2027 (dove serve un altro giorno si cambia e si rimette).
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

const J = x => JSON.stringify(x);
const testo = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const oggi = (a, m, g) => run(`OGGI.setFullYear(${a}, ${m - 1}, ${g})`);
const OGGI_PROVA = () => oggi(2027, 3, 15);

beforeAll(() => { avviaAmbiente(); run('globalThis._oggiVero = OGGI.getTime()'); OGGI_PROVA(); });
afterAll(() => { run('OGGI.setTime(_oggiVero)'); });

function pulisci() {
  OGGI_PROVA();
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; DIPENDENTI.length = 0; preventivi.length = 0;
    for (const k of Object.keys(extra)) delete extra[k];
    datiAttivita.fisco = null; datiAttivita.iva = [0]; tasse = 0; costoOrario = 30; kTipo = 'mese'; kSpost = 0; GUIDA.dal = '2026-01-01';`);
}
beforeEach(pulisci);
const metti = ({ L = [], P = [], S = [], R = [], D = [] }) => run(`lavori.push(...${J(L)}); pagamenti.push(...${J(P)}); spese.push(...${J(S)}); speseRicorrenti.push(...${J(R)}); DIPENDENTI.push(...${J(D)});`);
// i conti di un periodo, senza l'elenco dei lavori
const conti = (da, a) => { const k = run(`contiDi('${da}', '${a}')`); return { ...k, fatti: k.fatti.length }; };
const contoDi = nome => run(`(() => { const k = conto(${J(nome)}); return { dovuto: k.dovuto, giorni: k.giorni, inPiu: k.inPiu, acconti: k.acconti, scadenza: k.scadenza ? iso(k.scadenza) : null,
  daPagare: k.daPagare.map(l => [l.id, l.resta]), saldati: k.saldati.map(l => [l.id, l.pagatoIl]) }; })()`);

// ======================= L'ARCHIVIO DI PROVA =======================
// 5 clienti (uno eliminato), 8 lavori, 6 pagamenti, 9 spese, 3 costi fissi, un collaboratore a ore (Nick, 15 €/h),
// un dipendente (Marco: 1.200 € di stipendio + 400 € di tasse = 1.600 € al mese, paga il 27).
const ARCHIVIO = {
  L: [
    // dicembre 2026: 4 ore con Nick (4 × 15 = 60 €) + terra 33,33 € → costi 93,33 €
    { id: 1, nome: 'Rossi', data: '2026-12-10', cosa: 'Potatura', fatto: true, prezzo: 300, tipo: 'Privato', ora: '08:00', fine: '12:00', costi: { generale: null, voci: [{ tipo: 'Terra', importo: 33.33 }, { tipo: 'Personale', chi: 'Nick', ore: 4, oreMano: false, tariffa: 15 }] } },
    { id: 2, nome: 'Rossi', data: '2027-01-20', cosa: 'Taglio erba', fatto: true, prezzo: 80.5, tipo: 'Privato', oreVere: 2 },
    // tre giorni col cronometro: 6 + 6 + 4 = 16 ore; costi 150 €
    { id: 3, nome: 'Bianchi', data: '2027-02-10', date: ['2027-02-10', '2027-02-11', '2027-02-12'], cosa: 'Taglio siepe', fatto: true, prezzo: 1200, tipo: 'Privato', sessioni: [{ data: '2027-02-10', ore: 6 }, { data: '2027-02-11', ore: 6 }, { data: '2027-02-12', ore: 4 }], costi: { generale: 150, voci: [] } },
    { id: 4, nome: 'Condominio Aurora', data: '2027-02-26', cosa: 'Taglio erba', fatto: true, prezzo: 450, tipo: 'Condominio' },
    { id: 5, nome: 'Verdi', data: '2027-03-05', cosa: 'Potatura', fatto: true, prezzo: 99.99, tipo: 'Privato', oreVere: 3, costi: { generale: null, voci: [{ tipo: 'Piante', importo: 0.1 }, { tipo: 'Concime', importo: 0.2 }] } },
    { id: 6, nome: 'Verdi', data: '2027-03-20', cosa: 'Potatura', fatto: false, prezzo: 500, tipo: 'Privato' },   // da fare, con 200 € di acconto
    { id: 7, nome: 'Cliente eliminato #1', data: '2027-01-15', cosa: 'Taglio erba', fatto: true, prezzo: 250, tipo: 'Privato', eliminato: true },
    { id: 8, nome: 'Rossi', data: '2027-03-10', cosa: 'Taglio erba', fatto: true, prezzo: null, tipo: 'Privato', oreVere: 1 },   // fatto, senza prezzo
  ],
  P: [
    { nome: 'Rossi', importo: 100, data: '2026-12-31', lavoro: 1 },   // l'ultimo giorno del 2026
    { nome: 'Rossi', importo: 200, data: '2027-01-01' },              // il primo del 2027: finisce di pagare il lavoro di dicembre
    { nome: 'Bianchi', importo: 600, data: '2027-02-28', lavoro: 3 },
    { nome: 'Verdi', importo: 200, data: '2027-03-01', lavoro: 6 },   // acconto per un lavoro da fare
    { nome: 'Cliente eliminato #1', importo: 250, data: '2027-01-31' },
    { nome: 'Verdi', importo: 50, data: '2027-03-06' },
  ],
  S: [
    { id: 1, tipo: 'Carburante', importo: 60.1, data: '2027-03-02', modo: 'una' },
    { id: 2, tipo: 'Attrezzi nuovi', importo: 10.5, data: '2027-02-15', modo: 'una' },
    { id: 3, tipo: 'Mezzi', importo: 600, data: '2027-01-31', modo: 'una', nota: 'Assicurazione', fisso: 'A' },   // costo fisso ogni 12 mesi, pagato
    { id: 4, tipo: 'Ufficio', importo: 25, data: '2027-01-05', modo: 'una', nota: 'Telefono', fisso: 'T' },       // ogni mese, pagato 3 volte
    { id: 5, tipo: 'Ufficio', importo: 25, data: '2027-02-05', modo: 'una', nota: 'Telefono', fisso: 'T' },
    { id: 6, tipo: 'Ufficio', importo: 25, data: '2027-03-05', modo: 'una', nota: 'Telefono', fisso: 'T' },
    { id: 7, tipo: 'Ufficio', importo: 300, data: '2027-02-01', modo: 'una', nota: 'Commercialista', fisso: 'C' },   // ogni 3 mesi, pagato 1 volta
    { id: 8, tipo: 'Stipendi', importo: 1600, data: '2027-01-27', modo: 'una', nota: 'Stipendio Marco', fisso: 'stipendio:Marco' },
    { id: 9, tipo: 'Stipendi', importo: 1600, data: '2027-02-27', modo: 'una', nota: 'Stipendio Marco', fisso: 'stipendio:Marco' },
  ],
  R: [
    { id: 'A', nome: 'Assicurazione', importo: 600, frequenza: 'annuale', ogniMesi: 12, prossima: '2028-01-31', categoria: 'Mezzi' },
    { id: 'T', nome: 'Telefono', importo: 25, frequenza: 'mensile', ogniMesi: 1, prossima: '2027-04-05', categoria: 'Ufficio' },
    { id: 'C', nome: 'Commercialista', importo: 300, frequenza: 'trimestrale', ogniMesi: 3, prossima: '2027-05-01', categoria: 'Ufficio' },
  ],
  D: [{ nome: 'Nick', tipo: 'ore', tariffa: 15 }, { nome: 'Marco', tipo: 'dip', stipendio: 1200, tasse: 400, giornoPaga: 27 }],
};

describe('archivio di prova: ogni cifra rifatta a mano', () => {
  beforeEach(() => { metti(ARCHIVIO); run('allineaStipendi()'); });

  it('a posto: marzo 2027 (fino al 15): guadagno, spese, incassato, ore, euro all’ora', () => {
    // Lavori fatti a marzo: Verdi 99,99 + Rossi senza prezzo (0) = 99,99
    // Costi dei lavori: piante 0,10 + concime 0,20 = 0,30
    // Spese dell'attività: carburante 60,10 + telefono 25 = 85,10
    // Guadagno: 99,99 − 0,30 − 85,10 = 14,59          Incassato a marzo: 200 (acconto) + 50 = 250
    // Ore: 3 + 1 = 4          Ogni ora: 14,59 / 4 = 3,65 → 4 €
    const k = conti('2027-03-01', '2027-03-15');
    expect(k).toMatchObject({ fatti: 2, ricavi: 99.99, costi: 0.3, speseAtt: 85.1, utile: 14.59, incassato: 250, ore: 4, oreFatti: 4, utileConOre: 14.59, senzaOre: 0 });
    expect(testo(run(`htmlFatti(contiDi('2027-03-01', '2027-03-15'))`))).toBe('2 lavori fatti 4 h di lavoro 4 € ogni ora i');
  });

  it('a posto: febbraio, gennaio e dicembre 2026', () => {
    // FEBBRAIO: lavori 1.200 + 450 = 1.650; costi 150; spese 10,50 + 25 + 300 + 1.600 = 1.935,50 → 1.650 − 150 − 1.935,50 = −435,50
    expect(conti('2027-02-01', '2027-02-28')).toMatchObject({ fatti: 2, ricavi: 1650, costi: 150, speseAtt: 1935.5, utile: -435.5, incassato: 600, ore: 16, senzaOre: 1 });
    // GENNAIO: lavori 80,50 + 250 (cliente eliminato: i soldi presi restano) = 330,50; spese 600 + 25 + 1.600 = 2.225 → −1.894,50; incassato 200 + 250
    expect(conti('2027-01-01', '2027-01-31')).toMatchObject({ fatti: 2, ricavi: 330.5, costi: 0, speseAtt: 2225, utile: -1894.5, incassato: 450, ore: 2 });
    // DICEMBRE 2026: lavoro 300; costi 33,33 + 4 h × 15 € = 93,33 → 206,67; incassato solo i 100 del 31/12
    expect(conti('2026-12-01', '2026-12-31')).toMatchObject({ fatti: 1, ricavi: 300, costi: 93.33, speseAtt: 0, utile: 206.67, incassato: 100, ore: 4, mediaPagamento: 22 });
  });

  it('a posto: l’anno 2027 fino a oggi', () => {
    // Lavori: 80,50 + 1.200 + 450 + 99,99 + 250 + 0 = 2.080,49          Costi dei lavori: 150 + 0,30 = 150,30
    // Spese: 60,10 + 10,50 + 600 + 75 + 300 + 3.200 = 4.245,60          Guadagno: 2.080,49 − 150,30 − 4.245,60 = −2.315,41
    // Incassato: 200 + 600 + 200 + 250 + 50 = 1.300 (i 100 € del 31/12 NON ci sono)          Ore: 2 + 16 + 3 + 1 = 22
    // Ogni ora: lavori con le ore = 80,50 + (1.200 − 150) + (99,99 − 0,30) + 0 = 1.230,19; la loro parte di spese = 4.245,60 × 1.380,49 / 2.080,49 = 2.817,13
    //           → (1.230,19 − 2.817,13) / 22 = −72,13 → −72 €
    const k = conti('2027-01-01', '2027-03-15');
    expect(k).toMatchObject({ fatti: 6, ricavi: 2080.49, costi: 150.3, speseAtt: 4245.6, utile: -2315.41, incassato: 1300, ore: 22, oreFatti: 22, senzaOre: 2, utileConOre: -1586.94 });
    expect(Math.round(k.utileConOre / k.oreFatti)).toBe(-72);
  });

  it('a posto: quanto deve ogni cliente ("Ti devono") e da quanti giorni', () => {
    // Rossi: potatura 300 − 100 (31/12) − 200 (1/1) = pagata il 1° gennaio; taglio erba 80,50 da pagare dal 20/1 = 54 giorni; il lavoro senza prezzo non conta
    expect(contoDi('Rossi')).toEqual({ dovuto: 80.5, giorni: 54, inPiu: 0, acconti: {}, scadenza: null, daPagare: [[2, 80.5]], saldati: [[1, '2027-01-01']] });
    // Bianchi: 1.200 − 600 = 600 dal 10/2 = 33 giorni
    expect(contoDi('Bianchi')).toMatchObject({ dovuto: 600, giorni: 33, daPagare: [[3, 600]] });
    // Condominio: 450, ma paga a giugno e dicembre: in ritardo solo dopo il 30 giugno
    expect(contoDi('Condominio Aurora')).toMatchObject({ dovuto: 450, giorni: 0, scadenza: '2027-06-30' });
    // Verdi: 99,99 − 50 = 49,99 da 10 giorni; i 200 € sono un acconto per il lavoro del 20 marzo, messi da parte
    expect(contoDi('Verdi')).toMatchObject({ dovuto: 49.99, giorni: 10, inPiu: 0, acconti: { 6: 200 }, daPagare: [[5, 49.99]] });
    expect(contoDi('Cliente eliminato #1')).toMatchObject({ dovuto: 0, saldati: [[7, '2027-01-31']] });
  });

  it('a posto: "Ti devono" è la stessa cifra in Conti, Clienti, avvisi, Report, Piano del mese e notifica di fine mese', () => {
    // 80,50 + 600 + 450 + 49,99 = 1.180,49 (4 clienti; il cliente eliminato non c'è)
    const tot = 1180.49;
    expect(run(`arrotonda(clientiConosciuti().map(c => conto(c.nome).dovuto).filter(v => v > 0).reduce((t, v) => t + v, 0))`)).toBe(tot);   // Conti e Clienti
    expect(run(`clientiConosciuti().map(c => conto(c.nome).dovuto).filter(v => v > 0).length`)).toBe(4);
    expect(run(`soldiFermi().tot`)).toBe(tot);                       // Report
    expect(run(`contiPiano('2027-03').devono`)).toBe(tot);           // Piano del mese
    expect(run(`notificaMese('2027-03-01').corpo`)).toContain('Ti devono ancora 1.180,49 € (3 clienti in ritardo)');   // Rossi 54, Bianchi 33, Verdi 10 giorni
    // negli avvisi: solo chi è oltre i 7 giorni, con la stessa cifra della scheda
    expect(run(`calcolaAvvisi().filter(a => a.gruppo === 'Chi deve pagare').map(a => a.titolo).sort()`)).toEqual(['Bianchi · 600 €', 'Rossi · 80,50 €', 'Verdi · 49,99 €']);
    // Report, soldi fermi per età: fino a 1 mese Verdi 49,99 + Condominio 450 = 499,99; da 1 a 2 mesi Rossi 80,50 + Bianchi 600 = 680,50
    expect(run(`soldiFermi().fasce.map(f => [f.euro, f.clienti])`)).toEqual([[499.99, 2], [680.5, 2], [0, 0], [0, 0]]);
  });

  it('a posto: le spese nelle tre tendine tornano con la casella "Spese" (marzo e anno)', () => {
    // MARZO: lavori 0,30 · attività 60,10 · costi fissi 25 → 85,40
    expect(run(`(() => { const s = speseInTre('2027-03-01', '2027-03-15'); return [s.totLav, s.totAtt, s.totFis, euro(s.tutte), s.lav.length, s.att.length, s.fis.length]; })()`)).toEqual([0.3, 60.1, 25, '85,40 €', 2, 1, 1]);
    // ANNO: lavori 150,30 · attività 60,10 + 10,50 = 70,60 · costi fissi 600 + 75 + 300 + 3.200 = 4.175 → 4.395,90
    expect(run(`(() => { const s = speseInTre('2027-01-01', '2027-03-15'); return [s.totLav, s.totAtt, s.totFis, euro(s.tutte)]; })()`)).toEqual([150.3, 70.6, 4175, '4.395,90 €']);
    // la casella in alto (spese dell'attività + costi dei lavori) dice lo stesso
    expect(run(`(() => { const k = contiDi('2027-01-01', '2027-03-15'); return euro(arrotonda(k.speseAtt + k.costi)); })()`)).toBe('4.395,90 €');
    // il collaboratore del lavoro di dicembre sta tra le spese dei lavori: 4 h × 15 € = 60 €
    expect(run(`speseInTre('2026-12-01', '2026-12-31').lav.map(x => [x.nome, x.v])`)).toEqual([['Terra', 33.33], ['Nick · collaboratore', 60]]);
  });

  it('a posto: tasse del forfettario (5% e 15%), per cassa: il 31/12 sta nel 2026, il 1° gennaio nel 2027', () => {
    // 2027 incassato 1.300 → 1.300 × 67% = 871 → 15% = 130,65 → 131 € · 5% = 43,55 → 44 €
    // 2026 incassato 100 → 67 → 15% = 10,05 → 10 € · 5% = 3,35 → 3 €
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: false }`);
    expect(run(`[tasseAnno(2027).inc, tasseAnno(2027).tot, tasseAnno(2026).inc, tasseAnno(2026).tot]`)).toEqual([1300, 131, 100, 10]);
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: true }`);
    expect(run(`[tasseAnno(2027).tot, tasseAnno(2026).tot]`)).toEqual([44, 3]);
    // il lavoro di dicembre pagato a gennaio: guadagno a dicembre 2026 (206,67 €), tasse nel 2027 (dove sono arrivati i 200 €)
    expect(run(`incassatoTra('2026-12-31', '2026-12-31')`)).toBe(100);
    expect(run(`incassatoTra('2027-01-01', '2027-01-01')`)).toBe(200);
  });

  it('a posto: Piano del mese di marzo: Entra, Esce, Resta', () => {
    // Entra: lavoro da fare 500 − 200 di acconto già preso = 300, più 1.180,49 che devono = 1.480,49
    // Esce (costi fissi al mese): 600/12 + 25 + 300/3 + 1.600 = 50 + 25 + 100 + 1.600 = 1.775          Resta: 1.480,49 − 1.775 = −294,51
    expect(run(`contiPiano('2027-03')`)).toEqual({ nLavori: 1, lavoriEuro: 300, devono: 1180.49, entra: 1480.49, esce: 1775, resta: -294.51 });
    expect(run(`fissiAlMese()`)).toBe(1775);
    expect(testo(run(`pianoFatto('2027-03', { titolo: 'x', come: {}, fai: [], fatto: '2027-03-01' })`))).toContain('Entra 1.480,49 € 1 lavoro segnato + 1.180,49 € che ti devono Esce 1.775 € costi fissi Resta -294,51 €');
  });

  it('a posto: Report di marzo ("Di ogni 100 €") e Report dell’anno', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: true }`);
    // Su 99,99 € di lavori: spese dei lavori 0,30 (0 su 100) · attività 60,10 (60) · costi fissi 25 (25)
    // · tasse: la stessa quota dei Conti (44 € su 1.300 incassati nell'anno) → 99,99 × 44 / 1.300 = 3,38 € (3) → a te 99,99 − 88,78 = 11,21 (12 su 100)
    // (corretto l'1/1: prima il Report usava la percentuale già arrotondata, 3% = 3,00 €)
    expect(run(`centoEuro(reportMese(0))`)).toEqual({ ricavi: 99.99, parti: [{ k: 'lavori', euro: 0.3, su100: 0 }, { k: 'attivita', euro: 60.1, su100: 60 }, { k: 'fissi', euro: 25, su100: 25 }, { k: 'tasse', euro: 3.38, su100: 3 }], te: 11.21, teSu100: 12 });
    // L'anno: guadagno −2.315,41 − tasse 44 = −2.359,41; mese per mese −1.894,50 / −435,50 / 14,59
    const A = run(`reportAnno(2027)`);
    expect(A.numeri).toMatchObject({ lavori: 6, clienti: 5, nuovi: 4, ore: 22, giornate: 3, giorni: 6, ricavi: 2080.49, perTe: -2359.41 });
    expect(A.mesi.slice(0, 3).map(m => m.utile)).toEqual([-1894.5, -435.5, 14.59]);
    // record: Bianchi 1.200 €; all'ora (1.200 − 150) / 16 = 65,6 → 66 €; la spesa più alta: uno stipendio da 1.600 €
    expect(A.record).toMatchObject({ cliente: { nome: 'Bianchi', euro: 1200 }, clienteOra: { nome: 'Bianchi', ora: 66 }, giorno: { data: '2027-02-10', euro: 1200 }, spesa: { euro: 1600 }, tipo: { nome: 'Taglio erba', n: 4 } });
  });

  it('a posto: la notifica di fine mese dice le stesse cifre dei Conti di febbraio', () => {
    const n = run(`notificaMese('2027-03-01')`);
    expect(n.titolo).toBe('Febbraio: in perdita di 435,50 €');
    expect(n.corpo).toContain('2 lavori per 1.650 €, spese 2.085,50 €.');   // 1.935,50 + 150
  });

  it('a posto: lo stipendio non si conta due volte e il dipendente scelto nel lavoro non diventa un costo del lavoro', () => {
    // Marco (dipendente) scelto in "Con chi?": va solo in conChi, i Costi del lavoro non cambiano
    run(`(() => { const l = lavori.find(x => x.id === 2); l.costi = { generale: null, voci: [] }; l.conChi = scegliConChi(l, l.costi.voci, 'Marco'); })()`);
    expect(run(`[lavori.find(x => x.id === 2).conChi, costiDi(lavori.find(x => x.id === 2))]`)).toEqual([['Marco'], null]);
    // un solo costo fisso per lo stipendio, da 1.600 €; richiamare l'allineamento non ne crea altri
    run('allineaStipendi(); allineaStipendi()');
    expect(run(`speseRicorrenti.filter(eStipendio).map(r => [r.id, r.importo, r.prossima])`)).toEqual([['stipendio:Marco', 1600, '2027-03-27']]);
  });
});

// ======================= TASSE =======================
describe('tasse: ordinario a scaglioni, anno in corso stimato, tetto del forfettario', () => {
  it('a posto: ordinario, anno chiuso, senza IVA', () => {
    // incassato 30.000 − spese 5.000 − costi dei lavori 1.000 = reddito 24.000
    // IRPEF 24.000 × 23% = 5.520; detrazione 500 + 765 × (28.000 − 24.000) / 22.500 = 636 → 4.884; addizionali 24.000 × 2,5% = 600 → 5.484 €
    run(`pagamenti.push({ nome: 'X', importo: 30000, data: '2026-06-10' }); spese.push({ id: 1, tipo: 'Altro', importo: 5000, data: '2026-05-01', modo: 'una' });
      lavori.push({ id: 1, nome: 'X', data: '2026-06-01', fatto: true, prezzo: 30000, costi: { generale: 1000, voci: [] } }); datiAttivita.fisco = { regime: 'ordinario' };`);
    expect(run(`tasseAnno(2026)`)).toMatchObject({ tot: 5484, tasse: 5484, iva: 0, scalino: '23%', perc: 18 });
    // "Non lo so": la più alta tra forfettario 15% (30.000 × 67% × 15% = 3.015) e ordinario (5.484)
    run(`datiAttivita.fisco = { regime: 'nonso' }`);
    expect(run(`tasseAnno(2026).tot`)).toBe(5484);
  });
  it('a posto: ordinario con IVA al 22% nei prezzi', () => {
    // IVA: 30.000 × 22 / 122 = 5.409,84 → 5.410; reddito 30.000 − 5.410 − 6.000 = 18.590
    // IRPEF 18.590 × 23% = 4.275,70; detrazione 500 + 765 × 9.410 / 22.500 = 819,94 → 3.455,76; addizionali 464,75 → 3.920,51 → 3.921; in tutto 9.331 €
    run(`pagamenti.push({ nome: 'X', importo: 30000, data: '2026-06-10' }); spese.push({ id: 1, tipo: 'Altro', importo: 5000, data: '2026-05-01', modo: 'una' });
      lavori.push({ id: 1, nome: 'X', data: '2026-06-01', fatto: true, prezzo: 30000, costi: { generale: 1000, voci: [] } }); datiAttivita.fisco = { regime: 'ordinario' }; datiAttivita.iva = [22];`);
    expect(run(`tasseAnno(2026)`)).toMatchObject({ tot: 9331, tasse: 3921, iva: 5410 });
  });
  it('a posto: ordinario, anno in corso: lo scalino si guarda sull’anno intero stimato', () => {
    // oggi 15 marzo = 74 giorni dell'anno; incassati 10.000 → anno stimato 10.000 × 365/74 = 49.324,32 (scalino del 33%)
    // IRPEF 28.000 × 23% + 21.324,32 × 33% = 13.477,03; detrazione 500 × (50.000 − 49.324,32) / 22.000 = 15,36 → 13.461,67
    // addizionali 1.233,11 → 14.694,78 sull'anno; la parte già incassata: × 74/365 = 2.979 €
    run(`pagamenti.push({ nome: 'X', importo: 10000, data: '2027-02-10' }); datiAttivita.fisco = { regime: 'ordinario' };`);
    expect(run(`tasseAnno(2027)`)).toMatchObject({ tot: 2979, scalino: '33%' });
  });
  it('a posto: forfettario, il tetto di 85.000 e di 100.000 €', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: false }; pagamenti.push({ nome: 'X', importo: 70000, data: '2027-02-10' })`);
    expect(run(`avvisoTetto(tasseAnno(2027).inc)`)).toBe('');                                   // fino a 70.000 niente avviso
    run(`pagamenti[0].importo = 85000`);
    expect(run(`tasseAnno(2027).tot`)).toBe(8543);                                              // 85.000 × 67% × 15% = 8.542,50 → 8.543
    expect(run(`avvisoTetto(tasseAnno(2027).inc)`)).toContain('Sopra 85.000 € esci dal forfettario');
    run(`pagamenti[0].importo = 85001`);
    expect(run(`avvisoTetto(tasseAnno(2027).inc)`)).toContain("dall'anno prossimo esci dal forfettario");
    run(`pagamenti[0].importo = 100001`);
    expect(run(`avvisoTetto(tasseAnno(2027).inc)`)).toContain('si esce subito dal forfettario');
    // (chiuso l'1/1, era un sospetto) appena sopra il tetto la cifra non si arrotonda in giù: mai "Hai incassato 85.000 €: sopra 85.000 €…"
    expect(run(`avvisoTetto(85000.01)`)).toContain('Hai incassato 85.001 €');
    expect(run(`avvisoTetto(100000.4)`)).toContain('Hai incassato 100.001 €');
  });
  it('CHIUSO: le tasse del Report sono quelle dei Conti (forfettario 5%: 670 € in tutti e due)', () => {
    // Un solo lavoro da 20.000 €, pagato: i Conti dicono "Tasse del 2027 circa 670 €" (20.000 × 67% × 5%).
    // Il Report ("Di ogni 100 € che fai") diceva "Tasse (circa) 600 €": usava la percentuale già arrotondata (3% invece di 3,35%).
    // Dall'1/1 usa la quota vera di tasseAnno (tasse / incassato): la stessa cifra nei due posti.
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: true }; lavori.push({ id: 1, nome: 'X', data: '2027-03-02', fatto: true, prezzo: 20000 }); pagamenti.push({ nome: 'X', importo: 20000, data: '2027-03-03' })`);
    expect(run(`tasseAnno(2027).tot`)).toBe(670);
    expect(run(`reportMese(0).tasse`)).toBe(670);
    expect(testo(run(`rqCento(reportMese(0))`))).toContain('Tasse (circa) 670 €');
    expect(testo(run(`htmlTasse(periodo('mese', 0))`))).toContain('circa 670 €');
    // a gennaio, senza ancora incassi: forfettario 5% = 3,35% di quello che fai (non 3%)
    run(`pagamenti.length = 0`);
    expect(run(`reportMese(0).tasse`)).toBe(670);
  });
});

// ======================= ARROTONDAMENTI E CIFRE SCRITTE =======================
describe('arrotondamenti e cifre scritte a mano', () => {
  it('a posto: 0,1 + 0,2, 33,33 × 3 e cento pagamenti da 1 centesimo', () => {
    // tre lavori da 33,33 = 99,99; costi 0,1 + 0,2 = 0,30 (non 0,30000000000000004)
    metti({ L: [1, 2, 3].map(i => ({ id: i, nome: 'A', data: '2027-03-0' + i, fatto: true, prezzo: 33.33, costi: { generale: 0.1, voci: [{ tipo: 'Terra', importo: 0.2 }] } })) });
    expect(conti('2027-03-01', '2027-03-15')).toMatchObject({ ricavi: 99.99, costi: 0.9, utile: 99.09 });
    expect(contoDi('A').dovuto).toBe(99.99);
    // 100 pagamenti da 0,01 € = 1,00 € esatto: restano 98,99
    run(`for (let i = 0; i < 100; i++) pagamenti.push({ nome: 'A', importo: 0.01, data: '2027-03-10' })`);
    expect(contoDi('A').dovuto).toBe(98.99);
    expect(run(`incassatoTra('2027-03-01', '2027-03-31')`)).toBe(1);
    expect(run(`contiDi('2027-03-01', '2027-03-15').incassato`)).toBe(1);
    // paga i 98,99 che restano: zero tondo, niente "in più" e niente "-0"
    run(`registraPagamento('A', 98.99)`);
    expect(contoDi('A')).toMatchObject({ dovuto: 0, inPiu: 0, daPagare: [] });
  });
  it('a posto: leggiPrezzo con le cifre scritte in tutti i modi', () => {
    const leggi = t => run(`leggiPrezzo(${J(t)})`);
    expect(leggi('1.200')).toBe(1200);        // il punto con tre cifre sono le migliaia
    expect(leggi('1.200,50')).toBe(1200.5);
    expect(leggi('1200.5')).toBe(1200.5);
    expect(leggi('12,5')).toBe(12.5);
    expect(leggi(' 12 €')).toBe(12);
    expect(leggi('1.000.000')).toBe(1000000);
    expect(leggi('0')).toBe(0);
    expect(leggi('')).toBe(null);
    for (const sbagliata of ['1,200', '-5', '1e5', 'abc', '1000001', '99999999999999999999', '0,001', '12,345', '1,2,3', '12..5', 'Infinity', 'NaN']) expect(Number.isNaN(leggi(sbagliata)), sbagliata).toBe(true);
  });
  it('a posto: un pagamento a zero, negativo o scritto male non entra mai', () => {
    metti({ L: [{ id: 1, nome: 'A', data: '2027-03-01', fatto: true, prezzo: 100 }] });
    for (const v of [0, -5, 'abc', NaN, null, 2000000]) run(`registraPagamento('A', ${typeof v === 'string' ? J(v) : String(v)})`);
    expect(run(`pagamenti.length`)).toBe(0);
    run(`registraPagamento('A', 33.335)`);   // tre decimali: si salva al centesimo
    expect(run(`pagamenti[0].importo`)).toBe(33.34);
  });
  it('a posto: pagato più del dovuto: il di più resta come credito e copre il lavoro dopo', () => {
    // deve 100, dà 150 → 0 da pagare, 50 "in più". Poi un lavoro da 80: deve 30. Incassato sempre 150.
    metti({ L: [{ id: 1, nome: 'A', data: '2027-03-01', fatto: true, prezzo: 100 }] });
    run(`registraPagamento('A', 150)`);
    expect(contoDi('A')).toMatchObject({ dovuto: 0, inPiu: 50 });
    run(`lavori.push({ id: 2, nome: 'A', data: '2027-03-12', fatto: true, prezzo: 80 })`);
    expect(contoDi('A')).toMatchObject({ dovuto: 30, inPiu: 0, daPagare: [[2, 30]] });
    expect(run(`incassatoTra('2027-03-01', '2027-03-31')`)).toBe(150);
  });
  it('a posto: acconto, poi il prezzo scende sotto l’acconto: niente debito negativo, il resto è "in più"', () => {
    metti({ L: [{ id: 1, nome: 'A', data: '2027-03-20', fatto: false, prezzo: 300 }], P: [{ nome: 'A', importo: 200, data: '2027-03-01', lavoro: 1 }] });
    expect(contoDi('A')).toMatchObject({ dovuto: 0, acconti: { 1: 200 }, inPiu: 0 });
    run(`lavori[0].prezzo = 150`);
    expect(run(`contiPiano('2027-03').lavoriEuro`)).toBe(0);   // 150 − 200 → 0, non −50
    run(`lavori[0].fatto = true; lavori[0].data = '2027-03-14'`);
    expect(contoDi('A')).toMatchObject({ dovuto: 0, inPiu: 50, saldati: [[1, '2027-03-01']] });
    // lavoro fatto a prezzo zero, o senza prezzo: non deve niente e l'acconto resta tutto "in più"
    run(`lavori[0].prezzo = 0`);
    expect(contoDi('A')).toMatchObject({ dovuto: 0, inPiu: 200 });
    run(`lavori[0].prezzo = null`);
    expect(contoDi('A')).toMatchObject({ dovuto: 0, inPiu: 200 });
    expect(run(`calcolaAvvisi().filter(a => a.gruppo === 'Senza prezzo').length`)).toBe(1);   // e l'app lo ricorda
  });
});

// ======================= PERIODI =======================
describe('periodi: fine anno, cambio d’ora, 29 febbraio, costi fissi', () => {
  it('a posto: il mese col cambio d’ora (marzo e ottobre) ha i giorni giusti e i giorni di ritardo non sbagliano di uno', () => {
    oggi(2027, 3, 31);
    expect(run(`[periodo('mese', 0).da, periodo('mese', 0).a, periodo('mese', -1).a, periodo('mese', 7).a]`)).toEqual(['2027-03-01', '2027-03-31', '2027-02-28', '2027-10-31']);
    metti({ L: [{ id: 1, nome: 'A', data: '2027-03-01', fatto: true, prezzo: 10 }] });
    expect(contoDi('A').giorni).toBe(30);   // dal 1° al 31 marzo, col cambio d'ora del 28 in mezzo
    oggi(2027, 11, 1);
    expect(contoDi('A').giorni).toBe(245);  // 30 + 30 + 31 + 30 + 31 + 31 + 30 + 31 + 1
  });
  it('a posto: 29 febbraio 2028: il mese, l’anno e il confronto con l’anno prima', () => {
    oggi(2028, 2, 29);
    metti({ L: [{ id: 1, nome: 'A', data: '2028-02-29', fatto: true, prezzo: 100 }, { id: 2, nome: 'A', data: '2027-02-28', fatto: true, prezzo: 70 }, { id: 3, nome: 'A', data: '2027-03-01', fatto: true, prezzo: 999 }],
      P: [{ nome: 'A', importo: 100, data: '2028-02-29' }] });
    expect(run(`periodo('mese', 0).a`)).toBe('2028-02-29');
    expect(run(`contiDi(periodo('mese', 0).da, periodo('mese', 0).a).ricavi`)).toBe(100);
    const A = run(`reportAnno(2028)`);
    expect(A.numeri).toMatchObject({ lavori: 1, ricavi: 100, ricaviP: 70 });   // l'anno prima "fino allo stesso giorno": il 28/2 c'è, il 1° marzo no
    expect(run(`tasseAnno(2028).inc`)).toBe(100);
  });
  it('a posto: costo fisso nato il 31 e il 29 febbraio: "Pagata" lo porta al giorno giusto, e conta solo se pagato', () => {
    metti({ R: [{ id: 'M', nome: 'Rata', importo: 99.9, frequenza: 'mensile', ogniMesi: 1, prossima: '2027-01-31', categoria: 'Mezzi' },
      { id: 'B', nome: 'Bollo', importo: 120, frequenza: 'annuale', ogniMesi: 12, prossima: '2028-02-29', categoria: 'Mezzi' }] });
    // non pagato: nei Conti non c'è niente
    expect(run(`speseNel('2027-01-01', '2027-12-31')`)).toBe(0);
    const pagata = nome => run(`(() => { const a = calcolaAvvisi().find(a => a.titolo === ${J(nome)}); if (!a) return null; a.azioni[0].fai(); return speseRicorrenti.find(r => r.nome === ${J(nome)}).prossima; })()`);
    // la rata del 31 gennaio, pagata in ritardo il 15 marzo: conta il 31 gennaio; poi 28 febbraio (pagata anche quella), poi 31 marzo
    expect(pagata('Rata')).toBe('2027-02-28');
    expect(pagata('Rata')).toBe('2027-03-31');
    expect(pagata('Rata')).toBe(null);   // quella del 31 marzo non è ancora da pagare: un terzo tocco non la conta
    expect(run(`spese.map(s => [s.data, s.importo, s.fisso])`)).toEqual([['2027-01-31', 99.9, 'M'], ['2027-02-28', 99.9, 'M']]);
    expect(run(`[contiDi('2027-01-01', '2027-01-31').speseAtt, contiDi('2027-02-01', '2027-02-28').speseAtt, contiDi('2027-03-01', '2027-03-15').speseAtt]`)).toEqual([99.9, 99.9, 0]);
    // il bollo del 29 febbraio 2028: 28/2/2029, 28/2/2030, 28/2/2031 e di nuovo 29/2/2032
    const date = [];
    for (const [a, g] of [[2028, 29], [2029, 28], [2030, 28], [2031, 28]]) { oggi(a, 2, g); date.push(pagata('Bollo')); }
    expect(date).toEqual(['2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29']);
  });
  it('a posto: lo stipendio: "Pagato" lo mette nel giorno di paga e passa al mese dopo (anche col 31)', () => {
    metti({ D: [{ nome: 'Marco', tipo: 'dip', stipendio: 1200, tasse: 400, giornoPaga: 31 }] });
    oggi(2027, 1, 31);
    run('allineaStipendi()');
    const pagato = () => run(`(() => { const a = calcolaAvvisi().find(a => a.titolo === 'Paga Marco'); if (!a) return null; a.azioni[0].fai(); return speseRicorrenti.find(eStipendio).prossima; })()`);
    expect(pagato()).toBe('2027-02-28');
    expect(pagato()).toBe(null);          // lo stesso giorno non si paga due volte
    oggi(2027, 2, 28);
    expect(pagato()).toBe('2027-03-31');
    expect(run(`spese.map(s => [s.data, s.importo, s.tipo])`)).toEqual([['2027-01-31', 1600, 'Stipendi'], ['2027-02-28', 1600, 'Stipendi']]);
  });
});

// ======================= COLLABORATORE E ORE =======================
describe('collaboratore nel lavoro, ore del cronometro e a mano', () => {
  const conNick = () => { metti({ D: [{ nome: 'Nick', tipo: 'ore', tariffa: 15 }], L: [{ id: 1, nome: 'Rossi', data: '2027-03-10', ora: '08:00', fine: '12:00', fatto: true, prezzo: 300, cosa: 'Potatura' }] });
    run(`(() => { const l = lavori[0]; l.costi = { generale: null, voci: [] }; l.conChi = scegliConChi(l, l.costi.voci, 'Nick'); })()`); };
  it('a posto: il collaboratore costa ore × il suo prezzo di quel giorno; cambiare il prezzo dopo non tocca i lavori fatti; toglierlo toglie il costo', () => {
    conNick();
    expect(run(`costiDi(lavori[0])`)).toBe(60);               // 4 h × 15 €
    run(`DIPENDENTI[0].tariffa = 25; allineaPersonale(lavori[0])`);
    expect(run(`costiDi(lavori[0])`)).toBe(60);               // resta 15 € all'ora
    run(`lavori[0].fine = '14:00'; allineaPersonale(lavori[0])`);
    expect(run(`costiDi(lavori[0])`)).toBe(90);               // 6 h × 15 €: le ore seguono il lavoro (aprendo la scheda)
    run(`(() => { const l = lavori[0]; l.conChi = scegliConChi(l, l.costi.voci, 'Nick'); })()`);
    expect(run(`costiDi(lavori[0])`)).toBe(null);
  });
  it('CHIUSO: cambiata a voce l’ora di fine, il costo del collaboratore segue subito le ore nuove (e Annulla lo rimette)', async () => {
    // "Rossi dalle 8 alle 14" → il lavoro passa da 4 a 6 ore, ma Nick resta a 4 h × 15 = 60 € (dovrebbe essere 90 €).
    // Aprendo la scheda del lavoro (che riallinea) il costo diventa 90 €: i Conti cambiano "da soli" guardando un lavoro.
    // GIUSTO: cambia_lavoro (23-attrezzi.js) deve chiamare allineaPersonale(l) dopo aver cambiato l'orario.
    conNick();
    run(`var _copione = ${J([{ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'a', name: 'cambia_lavoro', input: { id_lavoro: '1', ora: '08:00', ora_fine: '14:00' } }] }, { stop_reason: 'end_turn', content: [{ type: 'text', text: '' }] }])};
      chiamaClaudeMessaggi = async () => _copione.shift() || { stop_reason: 'end_turn', content: [] }; var _esito = null; assistenteConAttrezzi('Rossi dalle 8 alle 14').then(x => { _esito = x; });`);
    for (let i = 0; i < 30 && !run('_esito'); i++) await new Promise(r => setTimeout(r, 0));
    expect(run(`[lavori[0].fine, oreDelLavoro(lavori[0])]`)).toEqual(['14:00', 6]);
    expect(run(`contiDi('2027-03-01', '2027-03-15').costi`)).toBe(90);     // (1/1) 6 h × 15 €, senza aprire la scheda
    run(`allineaPersonale(lavori[0])`);                                     // quello che fa la scheda del lavoro quando la apri: non cambia più niente
    expect(run(`contiDi('2027-03-01', '2027-03-15').costi`)).toBe(90);
    run(`[..._esito.annulla].reverse().forEach(f => f())`);                 // Annulla rimette orario e costo
    expect(run(`[lavori[0].fine, contiDi('2027-03-01', '2027-03-15').costi]`)).toEqual(['12:00', 60]);
  });
  it('CHIUSO: un collaboratore senza "Costo all’ora" nel Profilo non costa niente (niente 30 € inventati), e la riga dice che manca', () => {
    // La regola del titolare è "niente costi stimati". Qui Nick non ha il costo all'ora (casella lasciata vuota).
    metti({ D: [{ nome: 'Nick', tipo: 'ore' }], L: [{ id: 1, nome: 'Rossi', data: '2027-03-10', ora: '08:00', fine: '12:00', fatto: true, prezzo: 300 }] });
    run(`(() => { const l = lavori[0]; l.costi = { generale: null, voci: [] }; l.conChi = scegliConChi(l, l.costi.voci, 'Nick'); })()`);
    expect(run(`lavori[0].costi.voci[0].tariffa`)).toBe(0);
    expect(conti('2027-03-01', '2027-03-15')).toMatchObject({ costi: 0, utile: 300 });
    expect(run(`htmlVocePersonale(lavori[0].costi.voci[0], 0, 'lavoro')`)).toContain('manca il costo all’ora: mettilo nel Profilo');
    // chi il costo ce l'ha entra col suo
    run(`DIPENDENTI.push({ nome: 'Ugo', tipo: 'ore', tariffa: 20 }); scegliConChi(lavori[0], lavori[0].costi.voci, 'Ugo')`);
    expect(run(`lavori[0].costi.voci[1].tariffa`)).toBe(20);
  });
  it('a posto: ore del cronometro corrette a mano: vale il numero scritto, diviso sulle giornate (anche a cavallo di due mesi)', () => {
    // cronometro: 3 h il 27 febbraio + 2 h il 1° marzo = 5 h; corrette a mano a 4 h → febbraio 3 × 4/5 = 2,4 h, marzo 2 × 4/5 = 1,6 h
    metti({ L: [{ id: 1, nome: 'Z', data: '2027-02-27', fatto: true, prezzo: 500, oreVere: 4, sessioni: [{ data: '2027-02-27', ore: 3 }, { data: '2027-03-01', ore: 2 }] }] });
    expect(run(`[contiDi('2027-02-01', '2027-02-28').ore, contiDi('2027-03-01', '2027-03-15').ore, contiDi('2027-02-01', '2027-02-28').oreFatti]`)).toEqual([2.4, 1.6, 4]);
    // lavoro di 3 giorni con l'orario 8–12: 12 ore
    run(`lavori.length = 0; lavori.push({ id: 2, nome: 'Z', data: '2027-03-08', date: ['2027-03-08', '2027-03-09', '2027-03-10'], ora: '08:00', fine: '12:00', fatto: true, prezzo: 600 })`);
    expect(run(`[oreDelLavoro(lavori[0]), contiDi('2027-03-01', '2027-03-15').ore]`)).toEqual([12, 12]);
  });
  it('a posto: zero ore, zero euro, archivio vuoto: a schermo mai "NaN", "Infinity", "undefined"', () => {
    const pagine = () => run(`(() => { let t = ''; for (const [tp, s] of [['mese', 0], ['mese', -1], ['anno', 0], ['anno', -1]]) { kTipo = tp; kSpost = s; const p = periodo(tp, s), k = contiDi(p.da, p.a < tra(0) ? p.a : tra(0));
      t += htmlEroe(p, k) + htmlFatti(k) + htmlGrafico(p) + htmlTasse(p) + htmlSpese(p);
      if (tp === 'mese') { const M = reportMese(s); t += rqGuida(guidaReport(M)) + rqCento(M) + rqGuadagni(M) + rqSpendi(M) + rqPuntare(M) + rqOcchio(M); } }
      _rqAnno = 2027; t += rqAnno(); t += pianoFatto('2027-03', { titolo: 't', come: {}, fai: [], fatto: '2027-03-01' }); const n = notificaMese('2027-03-01'); if (n) t += n.titolo + n.corpo;
      kTipo = 'mese'; kSpost = 0; return t; })()`);
    const brutte = /NaN|Infinity|undefined|null/;
    expect(testo(pagine())).not.toMatch(brutte);                                                       // archivio vuoto
    for (const fisco of [null, { regime: 'forfettario', nuovo: true }, { regime: 'ordinario' }, { regime: 'nonso' }]) {
      pulisci(); run(`datiAttivita.fisco = ${J(fisco)}`);
      metti({ L: [{ id: 1, nome: 'A', data: '2027-03-02', fatto: true, prezzo: 0, oreVere: 0, cosa: 'Potatura' }, { id: 2, nome: 'A', data: '2027-03-03', fatto: true, prezzo: null, oreVere: 2, cosa: 'Potatura', costi: { generale: 0, voci: [{ tipo: 'Personale', chi: 'Nick', ore: null, tariffa: 15 }] } },
        { id: 3, nome: 'B', data: '2027-02-03', fatto: true, prezzo: 0.01, sessioni: [{ data: '2027-02-03', ore: 0 }], cosa: '' }, { id: 4, nome: 'B', data: '2026-03-03', fatto: true, prezzo: 50, oreVere: 0.5 }],
        P: [{ nome: 'B', importo: 0.01, data: '2027-02-04' }], S: [{ id: 1, tipo: 'Altro', importo: 0, data: '2027-03-01', modo: 'una' }, { id: 2, tipo: 'Altro', importo: 30, data: '2027-01-01', modo: 'divisa', mesi: 0 }],
        R: [{ id: 'T', nome: 'Telefono', importo: 25, prossima: '2027-04-05' }] });
      expect(testo(pagine())).not.toMatch(brutte);
    }
  });
  it('CHIUSO: con una piccola perdita i Conti scrivono "0 € ogni ora" (non più "-0 €")', () => {
    // lavoro da 100 € in 10 ore, 103 € di carburante: guadagno −3 €; −3 / 10 = −0,3 → arrotondato faceva "meno zero" e a schermo usciva "-0 €".
    // Dall'1/1 htmlFatti toglie il meno allo zero. (euro(-0) da sola dà ancora "-0 €": sta in 01-base-conti-e-clienti.js.)
    metti({ L: [{ id: 1, nome: 'X', data: '2027-03-10', fatto: true, prezzo: 100, oreVere: 10, cosa: 'Potatura' }], S: [{ id: 1, tipo: 'Carburante', importo: 103, data: '2027-03-05', modo: 'una' }] });
    expect(testo(run(`htmlFatti(contiDi('2027-03-01', '2027-03-15'))`))).toBe('1 lavoro fatto 10 h di lavoro 0 € ogni ora i');
  });
});

// ======================= COERENZA TRA LE PAGINE =======================
describe('la stessa cosa detta in posti diversi', () => {
  it('CHIUSO: il Report non dice più "Incassa 450 €: sono fermi da più di 2 mesi" per un condominio che paga a giugno', () => {
    // Condominio (paga ogni 6 mesi: giugno e dicembre), lavoro dell'8 gennaio, oggi 15 marzo (66 giorni).
    // Clienti, scheda e avvisi: "paga a giugno", zero giorni di ritardo, nessun avviso. Il Report lo metteva tra i soldi fermi
    // ("Da sistemare") e come prima cosa da fare diceva di incassarli.
    // Dall'1/1 soldiFermi() conta i giorni dalla scadenza per chi paga a semestri (giorniFermo), come tutto il resto.
    metti({ L: [{ id: 1, nome: 'Condominio Aurora', tipo: 'Condominio', data: '2027-01-08', fatto: true, prezzo: 450, cosa: 'Taglio erba' }] });
    expect(contoDi('Condominio Aurora')).toMatchObject({ dovuto: 450, giorni: 0, scadenza: '2027-06-30' });
    expect(run(`etichettaRitardo(conto('Condominio Aurora')).testo`)).toBe('paga a giugno');
    expect(run(`calcolaAvvisi().filter(a => a.gruppo === 'Chi deve pagare').length`)).toBe(0);
    expect(run(`soldiFermi().oltre2`)).toBe(0);
    expect(run(`soldiFermi().fasce.map(f => f.euro)`)).toEqual([450, 0, 0, 0]);          // i 450 € ci sono, ma non sono "fermi da mesi"
    expect(run(`guidaReport(reportMese(0)).fai.map(f => f.t).join(' ')`)).not.toContain('Incassa');
    expect(testo(run(`rqOcchio(reportMese(0))`))).not.toContain('fermi da più di 2 mesi');
    // dopo la scadenza (30 giugno) i giorni si contano da lì: il 15 settembre sono 77 giorni → "da 2 a 6 mesi", come in Clienti
    oggi(2027, 9, 15);
    expect(contoDi('Condominio Aurora').giorni).toBe(77);
    expect(run(`soldiFermi().oltre2`)).toBe(450);
    // un lavoro fatto a luglio (scade il 31 dicembre) non è fermo, anche se quello di gennaio lo è
    run(`lavori.push({ id: 2, nome: 'Condominio Aurora', tipo: 'Condominio', data: '2027-07-10', fatto: true, prezzo: 200, cosa: 'Taglio erba' })`);
    expect(run(`soldiFermi().fasce.map(f => f.euro)`)).toEqual([200, 0, 450, 0]);
  });
  it('CHIUSO (scelta del titolare, 1/1): la riga sotto il guadagno dice "Lavori del mese … · soldi entrati …" (stessi numeri, nomi chiari)', () => {
    // Marzo dell'archivio: lavori fatti 99,99 €; entrati 250 € (200 € di acconto per un lavoro ancora da fare + 50 €).
    metti(ARCHIVIO);
    const t = testo(run(`htmlEroe(periodo('mese', 0), contiDi('2027-03-01', '2027-03-15'))`));
    expect(t).toContain('Lavori del mese 99,99 € meno le spese · soldi entrati 250 €');
    expect(t).not.toContain('già incassati');
  });
  it('CHIUSO: nella carta di un pagamento da confermare il debito è proposto al centesimo (49,99 €, non più 50 €)', () => {
    // Verdi deve 49,99 €. Nella carta "Pagamento" delle Conferme, scelto il cliente, la rotella proponeva Math.round(deve × 10) / 10 = 50 €:
    // confermando si segnavano 50 € (1 centesimo "in più"). Dall'1/1: arrotonda(deve × parte), al centesimo (pagaClienteScelto).
    metti(ARCHIVIO);
    const proposto = run(`(() => { let messo = null; const val = { value: '', dataset: { auto: '1' } };
      const rot = { _rot: { vaiA: v => { messo = v; } }, querySelector: () => val };
      const pannello = { dataset: {}, querySelector: s => s === '.rot' ? rot : null };
      pagaClienteScelto({ id: 'carta', value: 'Verdi', closest: () => pannello }); return messo; })()`);
    expect(proposto).toBe(49.99);
    run(`registraPagamento('Verdi', ${proposto})`);
    expect(contoDi('Verdi')).toMatchObject({ dovuto: 0, inPiu: 0 });
  });
  // CHIUSO (1/1, ultimi): la rinomina sposta LEI la riga dello stipendio (rinominaPersona, 10-voci-impostazioni.js), senza aspettare
  // che i Conti la ritrovino per costo e giorno di paga. Così regge anche quando la rete di sicurezza non basta:
  // nome e giorno di paga cambiati insieme (prima: riga buttata e rifatta dal mese dopo, lo stipendio di marzo perso).
  it('CHIUSO: la rinomina del dipendente porta con sé la riga dello stipendio, anche cambiando insieme il giorno di paga', () => {
    metti({ D: [{ nome: 'Marco', tipo: 'dip', stipendio: 1200, tasse: 400, giornoPaga: 10 }],
      R: [{ id: 'stipendio:Marco', nome: 'Stipendio Marco', chi: 'Marco', importo: 1600, netto: 1200, frequenza: 'mensile', prossima: '2027-03-10', categoria: 'Stipendi' }] });
    run(`rinominaPersona(DIPENDENTI[0], 'Marco R'); rinominaPersona(DIPENDENTI[0], 'Marco Rossi')`);   // il nome si salva a ogni tasto
    expect(run(`speseRicorrenti.map(r => [r.id, r.nome, r.chi, r.prossima])`)).toEqual([['stipendio:Marco Rossi', 'Stipendio Marco Rossi', 'Marco Rossi', '2027-03-10']]);
    run(`DIPENDENTI[0].giornoPaga = 12; allineaStipendi()`);
    expect(run(`speseRicorrenti.map(r => [r.id, r.importo, r.prossima])`)).toEqual([['stipendio:Marco Rossi', 1600, '2027-03-12']]);
    // un collaboratore a ore, o una persona nuova, non toccano i costi fissi; e non si ruba la riga di un omonimo
    run(`DIPENDENTI.push({ nome: '', tipo: 'ore', tariffa: 15, nuovo: true }); rinominaPersona(DIPENDENTI[1], 'Nick')`);
    expect(run(`[DIPENDENTI[1].nome, 'nuovo' in DIPENDENTI[1], speseRicorrenti.length]`)).toEqual(['Nick', false, 1]);
    run(`rinominaPersona(DIPENDENTI[1], 'Marco Rossi'); rinominaPersona(DIPENDENTI[1], 'Nick')`);
    expect(run(`speseRicorrenti.map(r => r.id)`)).toEqual(['stipendio:Marco Rossi']);
  });
  it('CHIUSO: rinominato un dipendente con lo stipendio ancora da segnare, quel mese di stipendio resta da pagare', () => {
    // Marco, paga il 10. Oggi 15 marzo, "Paga Marco · Era il 10 mar" è negli avvisi (non ancora toccato "Pagato").
    // Nel Profilo gli si cambia il nome (basta scrivere una lettera: il nome si salva a ogni tasto): prima il costo fisso "stipendio:Marco"
    // veniva tolto e rifatto come "stipendio:Marco Rossi" con la prossima paga il 10 APRILE, e i 1.600 € di marzo non entravano mai.
    // Dall'1/1 allineaStipendi riconosce la stessa persona (stesso costo, stesso giorno di paga) e gli cambia solo il nome.
    metti({ D: [{ nome: 'Marco', tipo: 'dip', stipendio: 1200, tasse: 400, giornoPaga: 10 }],
      R: [{ id: 'stipendio:Marco', nome: 'Stipendio Marco', chi: 'Marco', importo: 1600, netto: 1200, frequenza: 'mensile', prossima: '2027-03-10', categoria: 'Stipendi' }] });
    expect(run(`calcolaAvvisi().filter(a => a.gruppo === 'Costi fissi').map(a => a.titolo)`)).toEqual(['Paga Marco']);
    run(`DIPENDENTI[0].nome = 'Marco Rossi'`);
    expect(run(`calcolaAvvisi().filter(a => a.gruppo === 'Costi fissi').map(a => a.titolo)`)).toEqual(['Paga Marco Rossi']);
    expect(run(`speseRicorrenti.map(r => [r.id, r.nome, r.chi, r.prossima])`)).toEqual([['stipendio:Marco Rossi', 'Stipendio Marco Rossi', 'Marco Rossi', '2027-03-10']]);
    // "Pagato": i 1.600 € di marzo entrano nelle spese e la prossima paga è il 10 aprile
    run(`calcolaAvvisi().find(a => a.titolo === 'Paga Marco Rossi').azioni[0].fai()`);
    expect(run(`[spese.map(s => [s.data, s.importo]), speseRicorrenti[0].prossima]`)).toEqual([[['2027-03-10', 1600]], '2027-04-10']);
    // mentre si riscrive lo stipendio (casella vuota per un momento) il costo fisso aspetta, non si butta
    run(`spese.length = 0; speseRicorrenti[0].prossima = '2027-03-10'; delete DIPENDENTI[0].stipendio; delete DIPENDENTI[0].tasse; allineaStipendi()`);
    expect(run(`speseRicorrenti.map(r => [r.id, r.prossima])`)).toEqual([['stipendio:Marco Rossi', '2027-03-10']]);
    run(`DIPENDENTI[0].stipendio = 1300; DIPENDENTI[0].tasse = 400; allineaStipendi()`);
    expect(run(`speseRicorrenti.map(r => [r.id, r.importo, r.prossima])`)).toEqual([['stipendio:Marco Rossi', 1700, '2027-03-10']]);
    // tolta la persona, lo stipendio se ne va; una persona nuova parte dalla sua prossima paga (non eredita quella di un altro)
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Luca', tipo: 'dip', stipendio: 900, tasse: 300, giornoPaga: 10 }); allineaStipendi()`);
    expect(run(`speseRicorrenti.map(r => [r.id, r.importo, r.prossima])`)).toEqual([['stipendio:Luca', 1200, '2027-04-10']]);
  });
  // Legge quello che una funzione dell'app scrive a schermo in un elemento (nell'ambiente finto lo schermo non c'è)
  const leggiSchermo = (id, fai, campi = {}) => run(`(() => { const vecchio = document.getElementById, finto = vecchio('x'); let html = ''; const campi = ${J(campi)};
    const reg = new Proxy(function () {}, { get: (t, k) => k === 'innerHTML' ? html : finto[k], set: (t, k, v) => { if (k === 'innerHTML') html = v; return true; }, apply: () => finto });
    document.getElementById = i => i === ${J(id)} ? reg : campi[i] ? campi[i] : vecchio(i);
    try { ${fai} } finally { document.getElementById = vecchio; } return html; })()`);
  it('CHIUSO: la scheda non dice più "ha dato 150 € in più" quando i 150 € sono un acconto per un lavoro da fare', () => {
    // Neri: taglio erba 100 € pagato; potatura del 25 marzo (da fare, 400 €) con 150 € di acconto.
    // Il conto dice giusto: niente "in più", 150 € di acconto. In cima alla scheda si leggeva "Tutto pagato · ha dato 150 € in più",
    // e due righe sotto "acconto 150 €, restano 250 €". Dall'1/1 in cima si usa conto().inPiu.
    metti({ L: [{ id: 9, nome: 'Neri', data: '2027-03-08', cosa: 'Taglio erba', fatto: true, prezzo: 100 }, { id: 10, nome: 'Neri', data: '2027-03-25', cosa: 'Potatura', fatto: false, prezzo: 400 }],
      P: [{ nome: 'Neri', importo: 100, data: '2027-03-09' }, { nome: 'Neri', importo: 150, data: '2027-03-09', lavoro: 10 }] });
    expect(contoDi('Neri')).toMatchObject({ dovuto: 0, inPiu: 0, acconti: { 10: 150 } });
    const scheda = testo(leggiSchermo('s-corpo', `schedaNome = 'Neri'; schedaAperta = 'lav'; disegnaScheda();`));
    expect(scheda).toContain('Tutto pagato');
    expect(scheda).not.toContain('in più');
    expect(scheda).toContain('acconto 150 €, restano 250 €');
    // chi ha dato davvero di più (30 € oltre i lavori fatti) lo legge ancora
    run(`pagamenti.push({ nome: 'Neri', importo: 30, data: '2027-03-10' })`);
    expect(testo(leggiSchermo('s-corpo', `schedaNome = 'Neri'; schedaAperta = 'lav'; disegnaScheda();`))).toContain('Tutto pagato · ha dato 30 € in più');
  });
  it('CHIUSO: il pagamento dal "+" con una cifra molto più alta del dovuto (800 € da chi ne deve 100) chiede una volta prima di entrare', () => {
    // Dalla scheda del cliente "In parte" rifiuta ("È più di quanto deve"), a voce l'app chiede conferma sopra una volta e mezza il debito.
    // Dal "+" › Pagamento 800 al posto di 80 entrava dritto: "Ti devono" scendeva, l'incassato (e le tasse) salivano di 700 € finti.
    // Dall'1/1 (scelta del titolare) la stessa domanda della voce: "Rossi ti deve 100 €, non 800 €: se è giusto premi di nuovo Salva".
    metti({ L: [{ id: 1, nome: 'Rossi', data: '2027-03-10', fatto: true, prezzo: 100 }] });
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: false }`);
    const errore = { textContent: '', hidden: true };
    const salva = cifra => leggiSchermo('x-nessuno', `salvaNuovoPagamento();`, { 'np-cliente': { value: 'Rossi', dataset: {} }, 'np-importo': { value: String(cifra) }, 'np-errore': errore });
    run(`_npTroppoOk = ''`);
    salva(800);
    expect(run(`pagamenti.length`)).toBe(0);                                   // al primo tocco non entra
    expect(contoDi('Rossi')).toMatchObject({ dovuto: 100, inPiu: 0 });
    salva(80);                                                                 // corretta la cifra: entra subito, senza domande
    expect(run(`pagamenti.map(p => [p.nome, p.importo])`)).toEqual([['Rossi', 80]]);
    expect(run(`tasseAnno(2027).tot`)).toBe(8);                                // 80 × 67% × 15% = 8,04
    // se invece è giusto così, il secondo tocco con la stessa cifra la fa entrare (una domanda sola)
    run(`pagamenti.length = 0`);
    salva(800); salva(800);
    expect(run(`pagamenti.map(p => [p.nome, p.importo])`)).toEqual([['Rossi', 800]]);
    // poco più del dovuto (130 € su 100) non chiede niente: il resto vale come credito
    run(`pagamenti.length = 0`);
    salva(130);
    expect(contoDi('Rossi')).toMatchObject({ dovuto: 0, inPiu: 30 });
  });
  it('CHIUSO: le cifre dette a voce si arrotondano al centesimo: una spesa detta con i millesimi non fa più dire due totali diversi', async () => {
    // "ho speso 1,005 di gasolio" (cifra con tre decimali data dall'assistente) si salva così com'è. Con un costo fisso pagato da 25 €:
    // la casella "Spese" in alto dice 26,01 €, il titolo "Spese di marzo" poco sotto dice 26 €.
    // GIUSTO: arrotondare al centesimo quando la cifra entra (validaOperazione in 06-assistente-ai.js), come fa registraPagamento.
    metti({ L: [{ id: 1, nome: 'Rossi', data: '2027-03-10', fatto: true, prezzo: 100 }], S: [{ id: 1, tipo: 'Ufficio', importo: 25, data: '2027-03-05', modo: 'una', nota: 'Telefono', fisso: 'T' }] });
    run(`var _copione = ${J([{ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'a', name: 'costo', input: { importo: 1.005, testo: 'gasolio' } }] }, { stop_reason: 'end_turn', content: [{ type: 'text', text: '' }] }])};
      chiamaClaudeMessaggi = async () => _copione.shift() || { stop_reason: 'end_turn', content: [] }; var _esito = null; assistenteConAttrezzi('ho speso 1,005 di gasolio').then(x => { _esito = x; });`);
    for (let i = 0; i < 30 && !run('_esito'); i++) await new Promise(r => setTimeout(r, 0));
    const salvata = run(`spese[1].importo`);
    expect(salvata).toBe(run(`arrotonda(1.005)`));                          // (1/1) al centesimo appena entra (validaOperazione)
    expect(Math.round(salvata * 100)).toBeCloseTo(salvata * 100, 9);        // niente millesimi
    // le due cifre della stessa pagina ora sono uguali
    expect(run(`(() => { const k = contiDi('2027-03-01', '2027-03-15'); return euro(arrotonda(k.speseAtt + k.costi)); })()`)).toBe(run(`euro(speseInTre('2027-03-01', '2027-03-15').tutte)`));
    expect(run(`validaOperazione({ tipo: 'costo', importo: 12.345, testo: 'x' }, '').importo`)).toBe(12.35);
  });
  it('a posto: guadagno della scheda cliente = prezzo − costi, come nei Conti', () => {
    metti(ARCHIVIO);
    expect(run(`utileDi(lavori.find(l => l.id === 1))`)).toBe(206.67);    // 300 − 93,33: la stessa cifra del guadagno di dicembre
    expect(run(`utileDi(lavori.find(l => l.id === 8))`)).toBe(null);      // senza prezzo e senza costi: niente "guadagno" inventato
  });
});
