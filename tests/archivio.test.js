// Test del livello unico del database (public/js/dati/00-archivio.js).
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('archivio (database del telefono)', () => {
  it('espone tutte le funzioni che il resto dell\'app usa', () => {
    const tipi = JSON.parse(run(`JSON.stringify(['apri','aperto','pronto','segnaPronto','leggi','scrivi','cancellaTutto'].map(f => typeof ARCHIVIO[f]))`));
    expect(tipi.every(t => t === 'function')).toBe(true);
  });

  it('senza database aperto scrivere non dà errori', () => {
    expect(() => run(`ARCHIVIO.scrivi([{ chiave: 'prova', valore: '1' }])`)).not.toThrow();
  });
});
