// Copia dei dati (7/12): il promemoria settimanale compare solo quando serve.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; speseRicorrenti.length = 0; ultimaCopia = ''; Object.keys(AVVISI_NASCOSTI).forEach(k => delete AVVISI_NASCOSTI[k]);`);
});
const treLavori = () => run(`for (let i = 1; i <= 3; i++) lavori.push({ id: i, nome: 'Rossi', data: tra(i), cosa: 'Taglio', prezzo: 50 })`);
const avvisoCopia = () => run(`calcolaAvvisi().find(a => a.gruppo === 'Copia dei dati')`);

describe('Il promemoria della copia', () => {
  it('con meno di 3 lavori non serve ancora', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(1), prezzo: 50 })`);
    expect(run('copiaDaFare()')).toBe(null);
    expect(avvisoCopia()).toBeUndefined();
  });
  it('con dei lavori e nessuna copia: "non l\'hai ancora mai fatta"', () => {
    treLavori();
    expect(run('copiaDaFare()')).toEqual({ giorni: null });
    expect(avvisoCopia().sotto).toContain('mai fatta');
    expect(avvisoCopia().azioni[0].etichetta).toBe('Salva copia');
  });
  it('copia di 3 giorni fa: niente promemoria; di 8 giorni fa: sì', () => {
    treLavori();
    run(`ultimaCopia = tra(-3)`);
    expect(avvisoCopia()).toBeUndefined();
    run(`ultimaCopia = tra(-8)`);
    expect(avvisoCopia().sotto).toContain('8 giorni fa');
  });
  it('nascosto con la X resta via, e torna con una copia nuova che invecchia', () => {
    treLavori();
    run(`ultimaCopia = tra(-8); nascondiAvviso(calcolaAvvisi().find(a => a.gruppo === 'Copia dei dati'))`);
    expect(avvisoCopia()).toBeUndefined();
    run(`ultimaCopia = tra(-9)`);   // un'altra copia (chiave diversa): l'avviso torna
    expect(avvisoCopia()).toBeDefined();
  });
});
