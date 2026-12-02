// Test del blocco anti-doppio-salvataggio del foglio lavoro.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('foglio lavoro: Salva', () => {
  it('ogni apertura del foglio riabilita Salva, anche dopo un salvataggio precedente', () => {
    run(`salvando = true`);
    run(`mostraFoglio()`);
    expect(run(`salvando`)).toBe(false);
  });
});
