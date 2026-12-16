// Dati salvati dalla versione di prima (fino al 15/12): i lavori avevano ora + durata, senza fine.
// (16/12) Al caricamento la Fine si riempie, ma non per i lavori fatti senza ore vere (non devono diventare ore nei Conti).
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
const fine = l => run(`(() => { const l = ${JSON.stringify(l)}; fineDaDurata(l); return l.fine || ''; })()`);

describe('la Fine dei lavori salvati con la durata', () => {
  it('lavoro da fare: inizio + durata', () => {
    expect(fine({ id: 1, data: '2026-12-20', ora: '09:00', durata: 3, fatto: false })).toBe('12:00');
  });
  it('lavoro fatto con le ore vere: sì', () => {
    expect(fine({ id: 2, data: '2026-12-10', ora: '08:00', durata: 4, fatto: true, oreVere: 4 })).toBe('12:00');
  });
  it('lavoro fatto senza ore vere: resta vuota (niente ore inventate)', () => {
    expect(fine({ id: 3, data: '2026-12-10', ora: '08:00', durata: 2, fatto: true })).toBe('');
  });
  it('una fine già scelta non si tocca; senza ora o senza durata niente', () => {
    expect(fine({ id: 4, data: '2026-12-20', ora: '09:00', fine: '10:30', durata: 3 })).toBe('10:30');
    expect(fine({ id: 5, data: '2026-12-20', ora: '', durata: 3 })).toBe('');
    expect(fine({ id: 6, data: '2026-12-20', ora: '09:00' })).toBe('');
  });
  it('oltre mezzanotte no', () => {
    expect(fine({ id: 7, data: '2026-12-20', ora: '22:00', durata: 4 })).toBe('');
  });
});
