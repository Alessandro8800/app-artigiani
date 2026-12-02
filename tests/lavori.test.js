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

describe('Scarta un lavoro', () => {
  it('toglie solo il lavoro scelto', () => {
    imposta([lav({ id: 1 }), lav({ id: 2 }), lav({ id: 3 })]);
    run(`scartaLavoro(2)`);
    expect(idRimasti()).toEqual([1, 3]);
  });

  it('un id che non esiste non cambia nulla', () => {
    imposta([lav({ id: 1 }), lav({ id: 2 })]);
    run(`scartaLavoro(99)`);
    expect(idRimasti()).toEqual([1, 2]);
  });

  it('dopo lo scarto, gli altri lavori restano trovabili per id', () => {
    imposta([lav({ id: 1, nome: 'A' }), lav({ id: 2, nome: 'B' }), lav({ id: 3, nome: 'C' })]);
    run(`scartaLavoro(1)`);
    expect(run(`lavoroDaId(3).nome`)).toBe('C');
    expect(run(`lavoroDaId(2).nome`)).toBe('B');
  });
});
