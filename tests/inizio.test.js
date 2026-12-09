// (9/12) Per iniziare in due passi: prima i clienti, poi i pagamenti da incassare (niente clienti doppi).
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('Per iniziare', () => {
  it('un nome già presente (anche scritto al contrario) non crea un secondo cliente', () => {
    const r = run(`(() => {
      const pl = lavori.splice(0, Infinity);
      lavori.push({ id: 1, nome: 'Mario Rossi', data: tra(-3), fatto: true, prezzo: 50 });
      presiRubrica = []; daIncassare = {};
      const n = prendiClienteInizio('rossi mario', '333 1');
      const conta = clientiConosciuti().filter(c => c.nome === 'Mario Rossi').length;
      lavori.splice(0, Infinity, ...pl); delete extra['Mario Rossi'];
      return [n, conta];
    })()`);
    expect(r).toEqual(['Mario Rossi', 1]);
  });
  it('da incassare: un lavoro "Da prima dell\'app" per chi ha la cifra, nessuno per chi non la ha', () => {
    const r = run(`(() => {
      const pl = lavori.splice(0, Infinity);
      presiRubrica = []; prendiClienteInizio('Luca Bianchi'); prendiClienteInizio('Anna Verdi');
      daIncassare = { 'Luca Bianchi': { importo: '250', da: 'mesi' }, 'Anna Verdi': { importo: '', da: 'poco' } };
      const n = salvaIncassiInizio();
      const fatti = lavori.map(l => [l.nome, l.prezzo, l.iniziale, l.data === tra(-60)]);
      lavori.splice(0, Infinity, ...pl); delete extra['Luca Bianchi']; delete extra['Anna Verdi'];
      return [n, fatti];
    })()`);
    expect(r).toEqual([1, [['Luca Bianchi', 250, true, true]]]);
  });
});
