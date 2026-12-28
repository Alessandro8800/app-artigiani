// (28/12) Revisione del 24/12, blocco "velocità e soldi": A2 (conto veloce), S1 (preventivo accettato con IVA),
// S3 (tasse dell'ordinario a inizio anno), S4 (Piano del mese: i numeri col nome giusto).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0; delete datiAttivita.fisco; tasse = 0;`);
});

describe('Il conto del cliente con tanti dati (A2)', () => {
  it('pagamento per un lavoro preciso, acconto e pagamento libero danno gli stessi conti di prima', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-30), fatto: true, prezzo: 100, cosa: 'Taglio' },
                     { id: 2, nome: 'Rossi', data: tra(-20), fatto: true, prezzo: 200, cosa: 'Siepe' },
                     { id: 3, nome: 'Rossi', data: tra(5), fatto: false, prezzo: 300, cosa: 'Potatura' });
         pagamenti.push({ nome: 'Rossi', importo: 200, data: tra(-10), lavoro: 2 }, { nome: 'Rossi', importo: 50, data: tra(-5), lavoro: 3 }, { nome: 'Rossi', importo: 30, data: tra(-1) });`);
    const K = run(`(() => { const k = conto('Rossi'); return { dovuto: k.dovuto, saldati: k.saldati.map(l => l.id), acconto: k.acconti[3] }; })()`);
    expect(K).toEqual({ dovuto: 70, saldati: [2], acconto: 50 });
  });
  it('due lavori con lo stesso numero: vale il primo, come prima', () => {
    run(`lavori.push({ id: 7, nome: 'Rossi', data: tra(3), fatto: false, prezzo: 100 }, { id: 7, nome: 'Rossi', data: tra(-3), fatto: true, prezzo: 100 });
         pagamenti.push({ nome: 'Rossi', importo: 40, data: tra(-1), lavoro: 7 });`);
    expect(run(`conto('Rossi').acconti[7]`)).toBe(40);
  });
  it('mille lavori e mille pagamenti: il conto di tutti i clienti sta sotto il mezzo secondo', () => {
    run(`for (let i = 1; i <= 1000; i++) { lavori.push({ id: i, nome: 'Cliente ' + (i % 40), data: tra(-i % 300), fatto: true, prezzo: 50 }); pagamenti.push({ nome: 'Cliente ' + (i % 40), importo: 50, data: tra(-i % 300), lavoro: i }); }`);
    const ms = run(`(() => { const t = Date.now(); giorniDiPagamento(); return Date.now() - t; })()`);
    expect(ms).toBeLessThan(500);
    expect(run(`conto('Cliente 3').dovuto`)).toBe(0);
  });
});

describe('Le tasse del regime ordinario a inizio anno (S3)', () => {
  it('il 10 febbraio con 3.000 € incassati non dice più "circa 0 €"', () => {
    run(`datiAttivita.fisco = { regime: 'ordinario' }; datiAttivita.iva = [0]; globalThis._oggiVero = OGGI.getTime(); OGGI.setFullYear(2027, 1, 10);
         pagamenti.push({ nome: 'Rossi', importo: 3000, data: '2027-01-20' });`);
    const T = run('tasseAnno(2027)');
    run('OGGI.setTime(_oggiVero)');
    expect(T.tasse).toBeGreaterThan(300);     // 3.000 € in 41 giorni sono circa 26.700 € l'anno: scalino del 23%
    expect(T.tasse).toBeLessThan(900);
    expect(T.scalino).toBe('23%');
  });
  it('un anno già chiuso si conta com’era', () => {
    run(`datiAttivita.fisco = { regime: 'ordinario' }; datiAttivita.iva = [0]; pagamenti.push({ nome: 'Rossi', importo: 40000, data: '2025-06-01' });`);
    expect(run('tasseAnno(2025)')).toMatchObject({ tasse: 11173, scalino: '33%' });
  });
});

describe('Il Piano del mese: i numeri che legge l’assistente (S4)', () => {
  it('incassato sono i soldi arrivati, le spese contano anche quelle dell’attività, il preventivo ha il nome del cliente', () => {
    run(`const M = periodo('mese', -1), g = M.da.slice(0, 8) + '10';
         lavori.push({ id: 1, nome: 'Rossi', data: g, fatto: true, prezzo: 1200, cosa: 'Taglio', costi: [{ cosa: 'Terra', importo: 200 }] });
         spese.push({ id: 1, data: g, importo: 100, cosa: 'Benzina', tipo: 'Carburante' });
         preventivi.push({ id: 1, clienteNome: 'Verdi', totale: 300, data: tra(-5), stato: 'inviato', voci: [{ descrizione: 'Siepe', importo: 300 }] });`);
    const D = run(`datiPerPiano(tra(0).slice(0, 7))`);
    const C = run(`(() => { const M = periodo('mese', -1); const c = contiDi(M.da, M.a); return { ricavi: c.ricavi, incassato: c.incassato, spese: arrotonda(c.costi + c.speseAtt), utile: c.utile }; })()`);
    expect(D.numeriMeseChiuso).toMatchObject({ lavoriFattiEuro: C.ricavi, incassato: 0, spese: C.spese, guadagno: C.utile });
    expect(D.numeriMeseChiuso.lavoriFattiEuro - D.numeriMeseChiuso.spese).toBe(D.numeriMeseChiuso.guadagno);
    expect(JSON.stringify(D)).toContain('"cliente":"Verdi"');
    expect(D.tariffaOraria).toBe(run('tariffaOraria()'));
  });
});
