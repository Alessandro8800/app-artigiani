// Test della ricerca dei lavori per id e dello "Scarta" dal calendario.
// Usano l'app vera (public/js/) tramite l'ambiente di prova condiviso (tests/ambiente.js).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

function imposta(lavori = []) {
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; spese.length = 0;`);
}
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: '2026-03-10', ora: '', dove: '', cosa: 'Potatura', fatto: false, prezzo: 100, memo: '', tipo: 'Privato', durata: 2, ...campi });
const idRimasti = () => run(`lavori.map(l => l.id)`);

beforeEach(() => {
  imposta();
});

describe('ricerca del lavoro per id', () => {
  it('trova il lavoro giusto anche dopo che un lavoro precedente è stato tolto', () => {
    imposta([lav({ id: 1, nome: 'A' }), lav({ id: 2, nome: 'B' }), lav({ id: 3, nome: 'C' })]);
    // tolgo il lavoro 2: ora il lavoro 3 è in posizione 1, non 2
    run(`lavori.splice(1, 1)`);
    expect(run(`lavoroDaId(3).nome`)).toBe('C');
    expect(run(`lavoroDaId(1).nome`)).toBe('A');
  });

  it('un id che non esiste dà null', () => {
    imposta([lav({ id: 1 })]);
    expect(run(`lavoroDaId(99)`)).toBeNull();
  });
});

describe('Togliere un lavoro', () => {
  it('toglie solo il lavoro scelto', () => {
    imposta([lav({ id: 1 }), lav({ id: 2 }), lav({ id: 3 })]);
    run(`(l => l && lavoroRimuovi(l))(lavoroDaId(2))`);
    expect(idRimasti()).toEqual([1, 3]);
  });

  it('un id che non esiste non cambia nulla', () => {
    imposta([lav({ id: 1 }), lav({ id: 2 })]);
    run(`(l => l && lavoroRimuovi(l))(lavoroDaId(99))`);
    expect(idRimasti()).toEqual([1, 2]);
  });

  it('dopo lo scarto, gli altri lavori restano trovabili per id', () => {
    imposta([lav({ id: 1, nome: 'A' }), lav({ id: 2, nome: 'B' }), lav({ id: 3, nome: 'C' })]);
    run(`(l => l && lavoroRimuovi(l))(lavoroDaId(1))`);
    expect(run(`lavoroDaId(3).nome`)).toBe('C');
    expect(run(`lavoroDaId(2).nome`)).toBe('B');
  });
});

describe('modifiche e cancellazioni senza cambiare gli id', () => {
  it('togliere i lavori ripetuti non cambia gli id dei lavori rimasti', () => {
    imposta([
      lav({ id: 5, nome: 'Rossi', ripetuto: true, fatto: false, data: '2999-03-10' }),   // (1/1) una volta futura: quelle passate non si tolgono più in silenzio
      lav({ id: 7, nome: 'Rossi', ripetuto: false, fatto: false }),
      lav({ id: 8, nome: 'Rossi', ripetuto: true, fatto: false }),                        // rimasta indietro (10/03/2026): resta
    ]);
    run(`togliRipetuti('Rossi')`);
    expect(idRimasti()).toEqual([7, 8]);
  });

  it('un pagamento legato al lavoro 7 resta collegato al lavoro 7 dopo una cancellazione', () => {
    imposta([lav({ id: 6, nome: 'A', prezzo: 50, fatto: true }), lav({ id: 7, nome: 'A', prezzo: 80, fatto: true })]);
    run(`pagamenti.push({ nome: 'A', importo: 80, data: '2026-03-20', lavoro: 7 }); (l => l && lavoroRimuovi(l))(lavoroDaId(6))`);
    expect(run(`conto('A').saldati.map(l => l.id)`)).toEqual([7]);
  });

  it('lavoroAggiorna cambia solo i campi indicati', () => {
    imposta([lav({ id: 1, prezzo: 100, cosa: 'Potatura' })]);
    run(`lavoroAggiorna(lavoroDaId(1), { prezzo: 120 })`);
    expect(run(`lavoroDaId(1).prezzo`)).toBe(120);
    expect(run(`lavoroDaId(1).cosa`)).toBe('Potatura');
  });

  it('lavoroReinserisci rimette il lavoro nella stessa posizione con lo stesso id', () => {
    imposta([lav({ id: 1 }), lav({ id: 2 }), lav({ id: 3 })]);
    const tolto = run(`lavoroDaId(2)`);
    run(`lavoroRimuovi(lavoroDaId(2))`);
    run(`lavoroReinserisci(${JSON.stringify(tolto)}, 1)`);
    expect(idRimasti()).toEqual([1, 2, 3]);
  });
});

describe('eliminare un cliente', () => {
  it('toglie solo i lavori di quel cliente e lascia gli id degli altri', () => {
    imposta([lav({ id: 1, nome: 'A' }), lav({ id: 2, nome: 'B' }), lav({ id: 3, nome: 'A' }), lav({ id: 4, nome: 'C' })]);
    run(`schedaNome = 'A'; eliminaCliente()`);
    expect(idRimasti()).toEqual([2, 4]);
  });
});
