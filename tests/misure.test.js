// (16/12) Per migliorare l'app (24-misure.js): tocchi contati, frasi solo con l'interruttore, esito della frase.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  run(`var _mem = {}; localStorage.getItem = k => k in _mem ? _mem[k] : null; localStorage.setItem = (k, v) => { _mem[k] = String(v); }; localStorage.removeItem = k => { delete _mem[k]; };`);
});
beforeEach(() => { run(`for (const k in _mem) delete _mem[k]; ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' }; lavori.length = 0;`); });
const tocchiDiOggi = () => run(`JSON.parse(localStorage.getItem('misure-tocchi'))[tra(0)]`);

describe('Tocchi', () => {
  it('conta per giorno, con un nome pulito', () => {
    run(`contaTocco('fatto'); contaTocco('fatto'); contaTocco('Guida:Lav Ripeti!')`);
    expect(tocchiDiOggi()).toEqual({ fatto: 2, 'guida:lavripeti': 1 });
  });
  it('segnare fatto un lavoro si conta da solo (la funzione è avvolta)', () => {
    run(`{ const l = { id: 1, nome: 'Rossi', data: tra(0), fatto: false }; lavoroAggiungi(l); lavoroSegnaFatto(l, true); }`);
    expect(tocchiDiOggi().fatto).toBe(1);
    expect(run(`lavori[0].fatto`)).toBe(true);
  });
  it('mentre lavora l\'assistente, i tocchi finiscono con ":voce"', () => {
    run(`_daVoce = 1; contaTocco('pagamento'); _daVoce = 0; contaTocco('pagamento')`);
    expect(tocchiDiOggi()).toMatchObject({ pagamento: 1, 'pagamento:voce': 1 });
  });
  it('i giorni più vecchi di 30 si buttano', () => {
    run(`localStorage.setItem('misure-tocchi', JSON.stringify({ '2020-01-01': { fatto: 3 } })); contaTocco('fatto')`);
    expect(Object.keys(run(`JSON.parse(localStorage.getItem('misure-tocchi'))`))).toEqual([run('tra(0)')]);
  });
});

describe('Frasi', () => {
  const frasi = () => run(`JSON.parse(localStorage.getItem('misure-frasi') || '[]')`);
  it('con l\'interruttore spento il testo non si tiene', () => {
    run(`{ const id = nuovaFrase('fatto il verde dai Bortolin'); esitoFrase(id, 'fatta', 'Bortolin: fatto'); }`);
    expect(frasi()).toEqual([]);
  });
  it('acceso: la frase e com\'è andata (anche dopo, confermata o scartata)', () => {
    run(`{ scegliAiutaFrasi(true); const id = nuovaFrase('la pinza mi ha dato 50'); esitoFrase(id, 'da_confermare', 'da confermare: pagamento'); esitoFrase(id, 'scartata'); }`);
    expect(frasi()[0]).toMatchObject({ testo: 'la pinza mi ha dato 50', capito: 'da confermare: pagamento', esito: 'scartata', manda: true });
  });
  it('se non ha mai scelto è spento; se lo accende e poi lo spegne, le frasi si buttano', () => {
    expect(run('aiutaFrasi()')).toBe(false);
    run(`scegliAiutaFrasi(true)`);
    expect(run('aiutaFrasi()')).toBe(true);
    run(`nuovaFrase('una frase'); scegliAiutaFrasi(false)`);
    expect(run('aiutaFrasi()')).toBe(false);
    expect(frasi()).toEqual([]);
  });
  it('chi non è entrato non tiene niente', () => {
    run(`ACCOUNT = null; scegliAiutaFrasi(true); nuovaFrase('ciao')`);
    expect(frasi()).toEqual([]);
  });
});

describe('Primi passi', () => {
  it('solo sì e no, calcolati dai dati', () => {
    run(`lavoroAggiungi({ id: 1, nome: 'Rossi', data: tra(0), fatto: true })`);
    expect(run('primiPassi()')).toMatchObject({ entrato: true, lavoro: true, fatto: true, pagamento: false });
  });
});
