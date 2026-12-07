// Elenchi che si allungano (6/12): una regola sola in tutta l'app.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
const righe = n => `Array.from({ length: ${n} }, (_, i) => '<div class="r">' + i + '</div>')`;

describe('3 righe + Mostra altri / Mostra meno', () => {
  it('fino a 4 righe si vede tutto (nascondere una riga sola non ha senso)', () => {
    expect(run(`elencoEspandibile('t3', ${righe(3)})`)).not.toContain('data-esp');
    expect(run(`elencoEspandibile('t4', ${righe(4)})`)).not.toContain('data-esp');
  });
  it('con 9 righe: 3 visibili, 6 nascoste, "Mostra altri 6"', () => {
    const h = run(`elencoEspandibile('t9', ${righe(9)})`);
    expect(h).toContain('Mostra altri 6');
    expect(h.split('<div class="esp-oltre" hidden>')[0].match(/class="r"/g).length).toBe(3);
    expect(h.split('<div class="esp-oltre" hidden>')[1].match(/class="r"/g).length).toBe(6);
  });
  it('un elenco aperto resta aperto quando la pagina si ridisegna', () => {
    run(`_elenchiAperti.add('aperto')`);
    const h = run(`elencoEspandibile('aperto', ${righe(9)})`);
    expect(h).toContain('Mostra meno');
    expect(h).not.toContain('esp-oltre" hidden');
  });
  it('per i bottoncini: "+N" e "Meno"', () => {
    expect(run(`elencoEspandibile('chip', ${righe(7)}, { chip: true })`)).toContain('>+4<');
  });
});
