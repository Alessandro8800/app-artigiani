// Test dei lavori rimasti indietro, dei pagamenti in ritardo e degli avvisi in home.
// Usano l'app vera (public/js/) tramite l'ambiente di prova condiviso (tests/ambiente.js).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

// Lavori e pagamenti puliti prima di ogni test
function imposta(lavori = [], pagamenti = []) {
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; pagamenti.push(...${JSON.stringify(pagamenti)}); spese.length = 0; speseRicorrenti.length = 0;`);
}
beforeEach(() => {
  run(`for (const k of Object.keys(extra)) delete extra[k];`);
  imposta();
});

// Data N giorni fa / fra N giorni, come le scrive l'app (AAAA-MM-GG)
const fa = (n) => run(`tra(${-n})`);
const fra = (n) => run(`tra(${n})`);
// Un lavoro di un cliente, con prezzo e fatto di default
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: fa(20), ora: '', dove: '', cosa: 'Potatura', fatto: true, prezzo: 100, memo: '', tipo: 'Privato', durata: 2, ...campi });
const pag = (importo, data, campi = {}) => ({ nome: 'Rossi', importo, data, ...campi });

// Gli avvisi in forma semplice: gruppo, titolo, se sono urgenti (alto), testo sotto
const avvisi = () => JSON.parse(run(`JSON.stringify(calcolaAvvisi().map(a => ({ gruppo: a.gruppo, titolo: a.titolo, alto: !!a.alto, sotto: a.sotto || '' })))`));
const gruppo = (nome) => avvisi().filter(a => a.gruppo === nome);

describe('lavori rimasti indietro', () => {
  const indietro = () => run(`rimastiIndietro().map(l => l.id)`);

  it('un lavoro di giorni passati non segnato come fatto è rimasto indietro', () => {
    imposta([lav({ id: 1, fatto: false, data: fa(3), prezzo: null })]);
    expect(indietro()).toEqual([1]);
  });

  it('un lavoro di oggi non è ancora indietro', () => {
    imposta([lav({ id: 1, fatto: false, data: fa(0), prezzo: null })]);
    expect(indietro()).toEqual([]);
  });

  it('un lavoro futuro non è indietro', () => {
    imposta([lav({ id: 1, fatto: false, data: fra(2), prezzo: null })]);
    expect(indietro()).toEqual([]);
  });

  it('un lavoro già segnato come fatto non è indietro', () => {
    imposta([lav({ id: 1, fatto: true, data: fa(3) })]);
    expect(indietro()).toEqual([]);
  });

  it('un lavoro "iniziale" (esempio della prima configurazione) non conta', () => {
    imposta([lav({ id: 1, fatto: false, data: fa(3), prezzo: null, iniziale: true })]);
    expect(indietro()).toEqual([]);
  });

  it('i lavori indietro sono in ordine di data, il più vecchio prima', () => {
    imposta([
      lav({ id: 1, fatto: false, data: fa(3), prezzo: null }),
      lav({ id: 2, fatto: false, data: fa(10), prezzo: null }),
    ]);
    expect(indietro()).toEqual([2, 1]);
  });
});

describe('avvisi: lavori fatti senza prezzo', () => {
  it('un lavoro fatto senza prezzo genera l\'avviso "Senza prezzo"', () => {
    imposta([lav({ prezzo: null })]);
    expect(gruppo('Senza prezzo').length).toBe(1);
  });

  it('un lavoro fatto con prezzo non genera l\'avviso', () => {
    imposta([lav({ prezzo: 100 })]);
    expect(gruppo('Senza prezzo')).toEqual([]);
  });
});

describe('avvisi: clienti che non pagano', () => {
  it('chi deve da 10 giorni: avviso arancione, non urgente', () => {
    imposta([lav({ prezzo: 100, data: fa(10) })]);
    const a = gruppo('Non ti hanno pagato');
    expect(a.length).toBe(1);
    expect(a[0].alto).toBe(false);
    expect(a[0].sotto).toContain('da 10 giorni');
  });

  it('chi deve da 30 giorni: avviso rosso, urgente', () => {
    imposta([lav({ prezzo: 100, data: fa(30) })]);
    const a = gruppo('Non ti hanno pagato');
    expect(a.length).toBe(1);
    expect(a[0].alto).toBe(true);
  });

  it('ritardo sotto la soglia arancione (3 giorni): nessun avviso', () => {
    imposta([lav({ prezzo: 100, data: fa(3) })]);
    expect(gruppo('Non ti hanno pagato')).toEqual([]);
  });

  it('cliente pagato per intero: nessun avviso, anche se il lavoro è vecchio', () => {
    imposta([lav({ prezzo: 100, data: fa(30) })], [pag(100, fa(25))]);
    expect(gruppo('Non ti hanno pagato')).toEqual([]);
  });

  it('condominio con lavoro di 30 giorni fa: non è in ritardo prima della scadenza di giugno/dicembre', () => {
    imposta([lav({ prezzo: 100, data: fa(30), tipo: 'Condominio' })]);
    const scad = run(`iso(conto('Rossi').scadenza)`);
    if (scad >= fa(0)) expect(gruppo('Non ti hanno pagato')).toEqual([]);
  });

  it('calendario: per un condominio il giorno rosso viene dopo la scadenza, non dopo il lavoro', () => {
    imposta([lav({ prezzo: 100, data: fa(30), tipo: 'Condominio' })]);
    const scad = run(`iso(conto('Rossi').scadenza)`);
    const rosso = run(`giornoRossoDi('Rossi')`);
    expect(rosso > scad).toBe(true);
    expect(run(`Object.keys(pagamentiRossiPerGiorno())`)).toEqual([rosso]);
  });

  it('calendario: per un privato il giorno rosso resta lavoro + soglia rossa + 1', () => {
    imposta([lav({ prezzo: 100, data: fa(30), tipo: 'Privato' })]);
    expect(run(`giornoRossoDi('Rossi')`)).toBe(run(`(() => { const d = daIso(${JSON.stringify(fa(30))}); d.setDate(d.getDate() + soglie.rosso + 1); return iso(d); })()`));
  });

  it('(4/12) i ritardi si vedono sempre nell app: l interruttore non c è più', () => {
    imposta([lav({ prezzo: 100, data: fa(30) })]);
    expect(gruppo('Non ti hanno pagato').length).toBe(1);
  });
});

describe('avvisi: spese ricorrenti', () => {
  const ricorrente = (prossima) => run(`speseRicorrenti.push({ id: 'r1', nome: 'Assicurazione', importo: 50, prossima: ${JSON.stringify(prossima)}, categoria: 'Altro' })`);

  it('una spesa ricorrente scaduta da 2 giorni è urgente', () => {
    imposta();
    ricorrente(fa(2));
    const a = gruppo('Costi fissi');
    expect(a.length).toBe(1);
    expect(a[0].alto).toBe(true);
    expect(a[0].sotto).toContain('Scaduta');
  });

  it('una spesa ricorrente che scade oggi lo dice', () => {
    imposta();
    ricorrente(fa(0));
    expect(gruppo('Costi fissi')[0].sotto).toContain('Scade oggi');
  });

  it('una spesa ricorrente tra 45 giorni non genera avviso', () => {
    imposta();
    ricorrente(fra(45));
    expect(gruppo('Costi fissi')).toEqual([]);
  });

  // (16/12, scelta del titolare) l'anticipo dipende da ogni quanto si paga
  const conFrequenza = (prossima, frequenza) => run(`speseRicorrenti.push({ id: 'r2', nome: 'Rata', importo: 400, frequenza: ${JSON.stringify(frequenza)}, prossima: ${JSON.stringify(prossima)}, categoria: 'Altro' })`);
  it('mensile: avvisa da 3 giorni prima, non da 10', () => {
    imposta(); conFrequenza(fra(10), 'mensile');
    expect(gruppo('Costi fissi')).toEqual([]);
    imposta(); conFrequenza(fra(3), 'mensile');
    expect(gruppo('Costi fissi').length).toBe(1);
  });
  it('ogni 3 mesi: da 7 giorni prima', () => {
    imposta(); conFrequenza(fra(8), 'trimestrale');
    expect(gruppo('Costi fissi')).toEqual([]);
    imposta(); conFrequenza(fra(7), 'trimestrale');
    expect(gruppo('Costi fissi').length).toBe(1);
  });
  it('annuale: da 15 giorni prima', () => {
    imposta(); conFrequenza(fra(16), 'annuale');
    expect(gruppo('Costi fissi')).toEqual([]);
    imposta(); conFrequenza(fra(15), 'annuale');
    expect(gruppo('Costi fissi').length).toBe(1);
  });
});
