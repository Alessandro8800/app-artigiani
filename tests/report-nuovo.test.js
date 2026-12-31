// (20/12, prova prove/report-nuovo approvata) Il Report avanzato nuovo: le frasi senza AI, i soldi fermi, di ogni 100 €, il tuo anno.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0;
       delete datiAttivita.fisco; tasse = 0; delete GUIDA.dal;`);
});
const fa = g => `tra(-${g})`;
const lavoro = o => run(`lavori.push({ id: lavori.length + 1, fatto: true, nome: 'Rossi', cosa: 'Taglio', ...${JSON.stringify(o)} });`);
const lavoroIl = (g, o) => run(`lavori.push({ id: lavori.length + 1, fatto: true, nome: 'Rossi', cosa: 'Taglio', data: tra(-${g}), ...${JSON.stringify(o)} });`);

describe('Le parole', () => {
  it('"del 44%", "dell\'80%", "dell\'11%"', () => {
    expect(run('[44, 80, 8, 11, 18, 100].map(delPerc)')).toEqual(['del 44%', "dell'80%", "dell'8%", "dell'11%", 'del 18%', 'del 100%']);
  });
  it('il confronto col mese prima', () => {
    expect(run(`[{ ora: 180, prima: 125 }, { ora: 120, prima: 120 }, { ora: 100, prima: 0 }, { ora: 80, prima: 90 }].map(variazione)`)).toEqual(['+44%', 'uguale', 'nuova', '−11%']);
  });
});

describe('I soldi fermi', () => {
  it('per fascia contano clienti ed euro; più di 6 mesi a parte', () => {
    lavoroIl(10, { nome: 'Rossi', prezzo: 100 });
    lavoroIl(45, { nome: 'Verdi', prezzo: 200 });
    lavoroIl(90, { nome: 'Bianchi', prezzo: 300 });
    lavoroIl(200, { nome: 'Neri', prezzo: 50 });
    const F = run('soldiFermi()');
    expect(F.fasce.map(f => [f.clienti, f.euro])).toEqual([[1, 100], [1, 200], [1, 300], [1, 50]]);
    expect(F.oltre2).toBe(350);
    expect(F.tot).toBe(650);
  });
  it('i peggiori contano quanto e da quanto insieme', () => {
    lavoroIl(90, { nome: 'Poco ma vecchio', prezzo: 100 });   // 100 × 90 = 9.000
    lavoroIl(20, { nome: 'Tanto ma nuovo', prezzo: 400 });    // 400 × 20 = 8.000
    lavoroIl(5, { nome: 'Appena fatto', prezzo: 300 });       // 300 × 5 = 1.500
    expect(run('soldiFermi().peggiori.map(x => x.nome)')).toEqual(['Poco ma vecchio', 'Tanto ma nuovo', 'Appena fatto']);
  });
});

describe('Di ogni 100 € che fai', () => {
  it('le parti fanno sempre 100', () => {
    // (1/1) tutto datato OGGI: con "ieri" e "l'altro ieri" il test falliva il 1° e il 2 di ogni mese (quei giorni erano del mese prima)
    lavoro({ data: run(fa(0)), prezzo: 300 });
    lavoro({ data: run(fa(0)), prezzo: 33.33 });
    run(`spese.push({ id: 1, tipo: 'Carburante', nota: 'Gasolio', importo: 47, data: tra(0), modo: 'una' })`);
    const C = run('centoEuro(reportMese(0))');
    expect(C.parti.reduce((t, p) => t + p.su100, 0) + C.teSu100).toBe(100);
    expect(C.te).toBe(286.33);
  });
});

describe('La risposta in cima', () => {
  it('prima di tutto i soldi fermi da più di 2 mesi; al massimo 2 cose da fare', () => {
    lavoroIl(90, { nome: 'Bianchi', prezzo: 300 });
    lavoro({ data: run(fa(0)), prezzo: 100, nome: 'Verdi' });
    run(`for (let i = 0; i < 3; i++) preventivi.push({ id: i + 1, stato: 'inviato', inviatoIl: tra(-30) })`);
    const G = run('guidaReport(reportMese(0))');
    expect(G.fai).toHaveLength(2);
    expect(G.fai[0].t).toMatch(/Incassa 300 €/);
    expect(G.fai[1].t).toMatch(/3 preventivi/);
  });
  it('con le spese più alte dei lavori: in perdita', () => {
    lavoro({ data: run(fa(0)), prezzo: 100 });
    run(`spese.push({ id: 1, tipo: 'Attrezzi', nota: 'Tosaerba', importo: 500, data: tra(0), modo: 'una' })`);
    const G = run('guidaReport(reportMese(0))');
    expect(G.tono).toBe('male');
    expect(G.fai[0].t).toMatch(/superano i lavori di <b>400 €/);
  });
  it('senza lavori niente consigli inventati', () => {
    const G = run('guidaReport(reportMese(0))');
    expect(G.fai).toEqual([]);
  });
});

describe('Il tuo anno', () => {
  it('si apre un anno dopo la prima cosa segnata', () => {
    lavoroIl(200, { prezzo: 100 });
    expect(run('annoAperto()')).toBe(false);
    run('delete GUIDA.dal');
    lavoroIl(400, { prezzo: 100 });
    expect(run('annoAperto()')).toBe(true);
  });
  it('numeri e record sull\'anno vero', () => {
    const y = run('OGGI.getFullYear()') - 1;   // l'anno scorso: intero, i test non dipendono dal giorno
    const d = m => `${y}-${String(m).padStart(2, '0')}-10`;
    run(`lavori.push(
      { id: 1, fatto: true, nome: 'Rossi', cosa: 'Taglio prato', data: '${d(1)}', prezzo: 50 },
      { id: 2, fatto: true, nome: 'Rossi', cosa: 'Taglio prato', data: '${d(2)}', prezzo: 50 },
      { id: 3, fatto: true, nome: 'Rossi', cosa: 'Taglio prato', data: '${d(3)}', prezzo: 50 },
      { id: 4, fatto: true, nome: 'Hotel', cosa: 'Potatura', data: '${d(3)}', prezzo: 900 },
      { id: 5, fatto: true, nome: 'Hotel', cosa: 'Potatura', data: '${y - 1}-06-10', prezzo: 900 })`);
    const A = run(`reportAnno(${y})`);
    expect(A.numeri).toMatchObject({ lavori: 4, clienti: 2, nuovi: 1, ricavi: 1050 });
    expect(A.record.cliente).toEqual({ nome: 'Hotel', euro: 900 });
    expect(A.record.fedele).toEqual({ nome: 'Rossi', n: 3 });
    expect(A.record.tipo).toEqual({ nome: 'Taglio prato', n: 3 });
    expect(A.record.mese.i).toBe(2);   // marzo
    expect(A.confronto).toBe(false);   // l'anno prima ha troppi pochi lavori
  });
});

describe('Quando si apre il Report', () => {
  const fatti = (n, g) => run(`for (let i = 0; i < ${n}; i++) lavori.push({ id: 800 + i, fatto: true, nome: 'Rossi', cosa: 'Taglio', prezzo: 50, data: tra(-${g}) });`);
  it('dopo 20 lavori fatti e un mese di app', () => {
    fatti(19, 40);
    expect(run('reportAperto()')).toBe(false);
    fatti(1, 40);
    expect(run('reportAperto()')).toBe(true);
  });
  it('20 lavori in due settimane: si aspetta il mese, e si dice quando', () => {
    fatti(20, 14);
    expect(run('reportAperto()')).toBe(false);
    expect(run('reportDal()')).toBe(run('tra(16)'));
    expect(run('htmlTastoReport()')).toMatch(/Si apre il/);
  });
});
