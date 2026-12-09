// Test dei tempi degli avvisi (regole in design/VOCABOLARIO.md, sezione 23 "Attese e tempi").
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('(9/12) quanto resta un avviso', () => {
  it('con Annulla: da 5 a 10 secondi, più lungo se il testo è lungo', () => {
    expect(run(`durataAvviso('Fatto', true)`)).toBe(5000);
    expect(run(`durataAvviso('x'.repeat(200), true)`)).toBe(10000);
    expect(run(`durataAvviso('x'.repeat(40), true) > durataAvviso('x'.repeat(20), true)`)).toBe(true);
  });
  it('senza tasti: da 2,5 a 6 secondi', () => {
    expect(run(`durataAvviso('Ok', false)`)).toBe(2500);
    expect(run(`durataAvviso('x'.repeat(200), false)`)).toBe(6000);
  });
});
