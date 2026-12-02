// Test del salvataggio diviso per argomento (public/js/05-salvataggio-e-note-rapide.js).
// Finge il database e controlla quali chiavi scrive ogni funzione.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

// Chiavi che l'app ha sempre usato: non devono cambiare (altrimenti i dati salvati non si ritrovano)
const CHIAVI_ATTESE = ['lavori','extra','lavoriStelle','daSistemare','cronometro','pagamenti','spese','speseStelle','speseRicorrenti','noteRapide','_nrId','inbox','storico','preventivi','prevContatore','prevDati','inizioChiuso','zona','datiAttivita','sollecito','impostazioniLavoro'];

// Fa finta che il database sia pronto e registra le chiavi di ogni scrittura
function conDbFinto(funzione) {
  return JSON.parse(run(`(() => {
    const scritture = [];
    _dexie = { stato: { bulkPut: (righe) => scritture.push(righe.map(r => r.chiave)) } };
    _dbPronto = true;
    ${funzione};
    return JSON.stringify(scritture);
  })()`));
}

beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0;`);
});

describe('salvataggio diviso per argomento', () => {
  it('dbSalva scrive tutte le 21 chiavi di sempre, una volta ciascuna', () => {
    const gruppi = conDbFinto('dbSalva()');
    const tutte = gruppi.flat();
    expect([...tutte].sort()).toEqual([...CHIAVI_ATTESE].sort());
  });

  it('dbSalvaSoldi scrive solo pagamenti, spese e ricorrenti', () => {
    const [primo] = conDbFinto('dbSalvaSoldi()');
    expect(primo.sort()).toEqual(['pagamenti','spese','speseStelle','speseRicorrenti'].sort());
  });

  it('dbSalvaNote scrive solo le note rapide', () => {
    const [primo] = conDbFinto('dbSalvaNote()');
    expect(primo).toEqual(['noteRapide','_nrId']);
  });

  it('senza database pronto non scrive niente e non si blocca', () => {
    run(`_dexie = null; _dbPronto = false`);
    expect(() => run(`dbSalvaLavori(); dbSalvaSoldi(); dbSalva()`)).not.toThrow();
  });
});
