// (20/12, prova prove/piano-mese approvata) Il piano del mese: i conti li fa l'app, la risposta dell'assistente si controlla, uno al mese.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0;
       delete datiAttivita.piani; ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' }; _pianoInCorso = false;`);
});
const K = () => run('chiaveMese(tra(0))');
const KP = () => run('meseSpostato(chiaveMese(tra(0)), -1)');
// lavori fatti nel mese scorso (per poter fare il piano di questo mese)
const fattiMeseScorso = n => run(`for (let i = 0; i < ${n}; i++) lavori.push({ id: 500 + i, fatto: true, nome: 'Rossi', cosa: 'Taglio', prezzo: 50, data: meseSpostato(chiaveMese(tra(0)), -1) + '-1' + i });`);
const RISPOSTA = JSON.stringify({ titolo: 'Dicembre: ti mancano **4 lavori**.', come: { bene: 'a', consiglio: 'b', occhio: 'c' },
  fai: [{ testo: 'Scrivi a Rossi', cliente: 'Rossi', messaggio: 'Buongiorno!' }, { testo: 'Chiama Pinco', cliente: 'Pinco Inventato', messaggio: null }, { testo: 'tre' }, { testo: 'quattro' }], sapevi: 'x' });

describe('I mesi', () => {
  it('chiave, mese prima e dopo, fine del mese', () => {
    expect(run(`[meseSpostato('2027-01', -1), meseSpostato('2026-12', 1), fineDi('2027-02'), fineDi('2028-02')]`)).toEqual(['2026-12', '2027-01', '2027-02-28', '2028-02-29']);
  });
});

describe('Entra, Esce, Resta', () => {
  it('lavori segnati nel mese + quello che ti devono, meno i costi fissi', () => {
    run(`lavori.push({ id: 1, fatto: false, nome: 'Rossi', cosa: 'Taglio', prezzo: 100, data: chiaveMese(tra(0)) + '-28' },
                     { id: 2, fatto: false, nome: 'Verdi', cosa: 'Potatura', prezzo: 300, data: meseSpostato(chiaveMese(tra(0)), 1) + '-05' },
                     { id: 3, fatto: true, nome: 'Bianchi', cosa: 'Taglio', prezzo: 80, data: tra(-40) });
         speseRicorrenti.push({ id: 1, nome: 'Furgone', tipo: 'Furgone', importo: 300, ogniMesi: 1, prossima: tra(5) });`);
    const C = run(`contiPiano(chiaveMese(tra(0)))`);
    expect(C).toMatchObject({ nLavori: 1, lavoriEuro: 100, devono: 80, entra: 180, esce: 300, resta: -120 });
  });
});

describe('La risposta dell\'assistente', () => {
  it('al massimo 3 cose; un cliente che non esiste si toglie; il messaggio vuoto non c\'è', () => {
    fattiMeseScorso(1);
    const P = run(`leggiPiano(${JSON.stringify('Ecco: ' + RISPOSTA)})`);
    expect(P.fai).toHaveLength(3);
    expect(P.fai[0]).toEqual({ testo: 'Scrivi a Rossi', cliente: 'Rossi', messaggio: 'Buongiorno!' });
    expect(P.fai[1]).toEqual({ testo: 'Chiama Pinco' });
  });
  it('senza titolo o senza cose da fare non è un piano', () => {
    expect(() => run(`leggiPiano('{"titolo": "", "fai": []}')`)).toThrow();
  });
  it('il grassetto passa, il resto è protetto', () => {
    expect(run(`grassetto('**4 lavori** <script>')`)).toBe('<b>4 lavori</b> &lt;script&gt;');
  });
});

describe('Uno al mese', () => {
  it('si fa solo con abbastanza lavori nel mese chiuso', () => {
    fattiMeseScorso(2);
    expect(run(`pianoPossibile(chiaveMese(tra(0)))`)).toBe(false);
    fattiMeseScorso(3);
    expect(run(`pianoPossibile(chiaveMese(tra(0)))`)).toBe(true);
  });
  it('fatto una volta, la seconda non chiama più l\'assistente', async () => {
    fattiMeseScorso(4);
    run(`globalThis._chiamate = 0; chiamaClaude = async () => { _chiamate++; return ${JSON.stringify(RISPOSTA)}; };`);
    await run(`faiPiano(chiaveMese(tra(0)))`);
    await run(`faiPiano(chiaveMese(tra(0)))`);
    expect(run('_chiamate')).toBe(1);
    const P = run(`pianiMese()[chiaveMese(tra(0))]`);
    expect(P.fatto).toBe(run('tra(0)'));
    expect(P.fatti).toEqual([false, false, false]);
    expect(P.conti).toHaveProperty('resta');
  });
  it('senza assistente niente piano e niente carta', async () => {
    fattiMeseScorso(4);
    run(`ACCOUNT = null; globalThis._chiamate = 0; chiamaClaude = async () => { _chiamate++; return ''; };`);
    await run(`faiPiano(chiaveMese(tra(0)))`);
    expect(run('_chiamate')).toBe(0);
    expect(run(`rqPiano(reportMese(0))`)).toBe('');
  });
});

describe('Cosa legge l\'assistente', () => {
  it('le note dei lavori e il piano di prima con cosa hai fatto', () => {
    run(`lavori.push({ id: 9, fatto: true, nome: 'Rossi', cosa: 'Taglio', prezzo: 50, data: meseSpostato(chiaveMese(tra(0)), -1) + '-10', note: 'terreno duro' });
         datiAttivita.piani = { [meseSpostato(chiaveMese(tra(0)), -1)]: { titolo: 't', fai: [{ testo: 'uno' }, { testo: 'due' }], fatti: [true, false] } };`);
    const D = run(`datiPerPiano(chiaveMese(tra(0)))`);
    expect(D.lavoriMeseChiuso[0].nota).toBe('terreno duro');
    expect(D.pianoMesePrima).toEqual([{ cosa: 'uno', fatta: true }, { cosa: 'due', fatta: false }]);
    expect(D.contiMeseCheInizia).toHaveProperty('entra');
  });
});
