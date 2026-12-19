// (9/12) Costi del lavoro: i nomi dei costi rapidi e il personale.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('nomi dei costi', () => {
  it('più persone: ognuna con le sue ore', () => {
    expect(run(`costiDi({ costi: { generale: null, voci: [{ tipo: 'Personale', ore: 1, tariffa: 35 }, { tipo: 'Personale', ore: 2, tariffa: 35 }, { tipo: 'Benzina', importo: 8 }] } })`)).toBe(113);
  });
});
