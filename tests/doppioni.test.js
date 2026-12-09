// (9/12) Doppioni riuniti (prove/doppioni.html): spesa B, nota A.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('Nuovo: spesa della ditta e costo di un lavoro', () => {
  it('due voci con due nomi, niente più finestra "Nuova spesa" del Nuovo', () => {
    expect(run(`INBOX_AGGIUNGI.spesa.nome`)).toBe("Spesa dell'attività");
    expect(run(`INBOX_AGGIUNGI.costo.nome`)).toBe('Costo di un lavoro');
    expect(run(`typeof apriNuovaSpesa`)).toBe('undefined');
  });
  it('i lavori per il costo: i più vicini a oggi in cima, senza promemoria', () => {
    const ids = run(`(() => {
      const prima = lavori.splice(0, Infinity);
      lavori.push({ id: 1, nome: 'A', data: tra(-10) }, { id: 2, nome: 'B', data: tra(-1) }, { id: 3, nome: 'C', data: tra(3) }, { id: 4, nome: 'Promemoria', data: tra(0), memo: true });
      const r = lavoriPerCosto().map(l => l.id);
      lavori.splice(0, Infinity, ...prima);
      return r;
    })()`);
    expect(ids).toEqual([2, 3, 1]);
  });
});

describe('Nota: una sola finestra', () => {
  it('di partenza "Solo nota"; dalla scheda di un giorno "A un giorno"', () => {
    expect(run(`(apriNuovaNota(), _nn.modo)`)).toBe('nota');
    expect(run(`(apriNuovaNota(tra(2)), _nn.modo)`)).toBe('giorno');
  });
  it('il vecchio modulo delle Note e le "note da sistemare" non ci sono più', () => {
    expect(run(`typeof aggiungiNota`)).toBe('undefined');
    expect(run(`typeof apriNota`)).toBe('undefined');
    expect(run(`typeof sistemaNota`)).toBe('undefined');
  });
});
