// (9/12) Costi del lavoro: i nomi dei costi rapidi e il personale.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('nomi dei costi', () => {
  it('importi vecchi (50, 100…) al posto dei nomi: si usano i nomi di base', () => {
    expect(run(`(() => { const prima = COSTI_RAPIDI.slice(); COSTI_RAPIDI.splice(0, Infinity, 50, 80, '100'); const n = costiNomi(); COSTI_RAPIDI.splice(0, Infinity, ...prima); return n; })()`))
      .toEqual(['Terra', 'Piante', 'Concime', 'Attrezzature', 'Noleggio', 'Carburante', 'Smaltimento']);
    expect(run(`(() => { const prima = COSTI_RAPIDI.slice(); COSTI_RAPIDI.splice(0, Infinity, 'Sale', 50); const n = costiNomi(); COSTI_RAPIDI.splice(0, Infinity, ...prima); return n; })()`)).toEqual(['Sale']);
  });
  it('più persone: ognuna con le sue ore', () => {
    expect(run(`costiDi({ costi: { generale: null, voci: [{ tipo: 'Personale', ore: 1, tariffa: 35 }, { tipo: 'Personale', ore: 2, tariffa: 35 }, { tipo: 'Benzina', importo: 8 }] } })`)).toBe(113);
  });
});
