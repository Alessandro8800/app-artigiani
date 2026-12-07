// Colore dell'app (7/12): 5 colori pronti + "Altro", un colore scelto da lui
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('Colore dell\'app', () => {
  it('5 colori pronti, senza Terracotta e Ottanio', () => {
    expect(run(`Object.values(ACCENTI).map(a => a[0])`)).toEqual(['Arancio', 'Foglia', 'Mare', 'Lavanda', 'Grafite']);
  });
  it('"Altro": dal colore scelto tiene tinta e vivacità, la luce la decide l\'app', () => {
    expect(run(`accentoDaHex('#ff0000')`)).toEqual([0, 100, 30]);
    expect(run(`accentoDaHex('#ff8000')`)).toEqual([30, 100, 40]); // arancione: un po' più chiaro, se no diventa marrone
    expect(run(`accentoDaHex('#808080')`)).toEqual([0, 0, 30]);
  });
  it('il colore scelto si rivede uguale nel selettore', () => {
    expect(run(`hslInHex(0, 100, 50)`)).toBe('#ff0000');
    expect(run(`hslInHex(120, 100, 25)`)).toBe('#008000');
  });
  it('con "Altro" l\'app usa il colore scelto', () => {
    run(`accento = 'mio'; accentoMio = [324, 78, 30]; applicaAccento()`);
    expect(run(`nomeAccento()`)).toBe('Altro');
    run(`accento = 'arancio'; accentoMio = null; applicaAccento()`);
  });
});
