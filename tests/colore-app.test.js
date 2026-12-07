// Colore dell'app (7/12): 5 colori pronti + "Altro", un colore scelto da lui
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('Colore dell\'app', () => {
  it('5 colori pronti, senza Terracotta e Ottanio', () => {
    expect(run(`Object.values(ACCENTI).map(a => a[0])`)).toEqual(['Arancio', 'Foglia', 'Mare', 'Lavanda', 'Grafite']);
  });
  it('"Altro": dal colore della tavolozza tiene tinta e vivacità; la luce resta tra 28 e 45', () => {
    expect(run(`accentoDaColore('hsl(320, 75%, 45%)')`)).toEqual([320, 75, 45]);
    expect(run(`accentoDaColore('hsl(120, 70%, 72%)')`)).toEqual([120, 70, 45]); // troppo chiaro: scritte bianche illeggibili
    expect(run(`accentoDaColore('hsl(10, 75%, 20%)')`)).toEqual([10, 75, 28]);
    expect(run(`accentoDaColore('#7b837d')`)).toEqual([135, 3, 45]); // i grigi del centro della tavolozza
  });
  it('con "Altro" l\'app usa il colore scelto', () => {
    run(`accento = 'mio'; accentoMio = [324, 78, 30]; applicaAccento()`);
    expect(run(`nomeAccento()`)).toBe('Altro');
    run(`accento = 'arancio'; accentoMio = null; applicaAccento()`);
  });
});
