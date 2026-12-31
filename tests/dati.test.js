// Test del livello dati per pagamenti e spese (public/js/dati/02-pagamenti-e-spese.js).
// Usano l'app vera tramite l'ambiente di prova condiviso (tests/ambiente.js).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

function imposta(lavori = [], pagamenti = [], spese = []) {
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; pagamenti.push(...${JSON.stringify(pagamenti)}); spese.length = 0; spese.push(...${JSON.stringify(spese)});`);
}
beforeEach(() => {
  run(`for (const k of Object.keys(extra)) delete extra[k];`);
  imposta();
});

describe('pagamenti', () => {
  it('togliere un pagamento lascia stare gli altri', () => {
    // (1/1) prima qui si provava pagamentiRimuoviDi, che l'app non chiamava mai (tolta col controllo generale):
    // dal 28/12 eliminare un cliente NON toglie i suoi pagamenti (restano nei Conti sotto "Cliente eliminato #N")
    imposta([], [{ nome: 'A', importo: 10, data: '2026-03-01' }, { nome: 'B', importo: 20, data: '2026-03-02' }]);
    run(`pagamentoRimuovi(pagamenti[0])`);
    expect(run(`pagamenti.map(p => p.nome)`)).toEqual(['B']);
  });

  it('rinominare un cliente aggiorna i suoi pagamenti', () => {
    imposta([], [{ nome: 'A', importo: 10, data: '2026-03-01' }]);
    run(`pagamentiRinominaCliente('A', 'Nuovo')`);
    expect(run(`pagamenti.map(p => p.nome)`)).toEqual(['Nuovo']);
  });
});

describe('spese', () => {
  it('togliere una spesa e rimetterla torna nella stessa posizione', () => {
    imposta([], [], [{ id: 1, tipo: 'Carburante', importo: 10 }, { id: 2, tipo: 'Telefono', importo: 20 }, { id: 3, tipo: 'Altro', importo: 30 }]);
    const s = run(`spese[1]`);
    run(`spesaRimuovi(spese[1])`);
    run(`spesaReinserisci(${JSON.stringify(s)}, 1)`);
    expect(run(`spese.map(x => x.id)`)).toEqual([1, 2, 3]);
  });

  it('cambiare il tipo di una voce di spesa si vede solo su quella voce', () => {
    imposta([], [], [{ id: 1, tipo: 'Carburante', importo: 10 }, { id: 2, tipo: 'Telefono', importo: 20 }]);
    run(`spesaAggiorna(spese[0], { importo: 99 })`);
    expect(run(`spese.map(x => x.importo)`)).toEqual([99, 20]);
  });

  it('rinominare un tipo di spesa cambia tutte le voci con quel tipo', () => {
    imposta([], [], [{ id: 1, tipo: 'Carburante', importo: 10 }, { id: 2, tipo: 'Telefono', importo: 20 }, { id: 3, tipo: 'Carburante', importo: 5 }]);
    run(`speseRinominaTipo('Carburante', 'Gasolio')`);
    expect(run(`spese.map(x => x.tipo)`)).toEqual(['Gasolio', 'Telefono', 'Gasolio']);
  });
});
