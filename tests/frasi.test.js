// Test della lettura delle date nelle frasi (BUG-19 del controllo: "prossima settimana").
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('date nelle frasi', () => {
  it('"prossima settimana" dà una data, non niente', () => {
    const data = run(`parsaDataOra('prossima settimana').data`);
    expect(data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it('"tra 3 giorni" dà una data', () => {
    expect(run(`parsaDataOra('tra 3 giorni').data`)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
