// Menu rapido (6/12) e clienti con più numeri di telefono.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.splice(0, Infinity); pagamenti.splice(0, Infinity); for (const k of Object.keys(extra)) delete extra[k]; soglie.arancio = 7; soglie.rosso = 21`);
});

describe('più numeri di telefono', () => {
  it('si separano: il primo serve a Chiama e WhatsApp', () => {
    expect(run(`telefoniDi('333 1234567\\n0438 123456')`)).toEqual(['333 1234567', '0438 123456']);
    expect(run(`primoTel('333 1234567\\n0438 123456')`)).toBe('333 1234567');
    expect(run(`cifreTel('+39 333 1234567\\n0438 123456')`)).toBe('+393331234567');
    expect(run(`telefoniDi('')`)).toEqual([]);
  });
  it('il sollecito negli avvisi non unisce i due numeri', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-10), fatto: true, prezzo: 100 }); prendiExtra('Rossi').tel = '333 1234567\\n0438 123456'; prendiExtra('Rossi').registrato = true`);
    // arancione: il sollecito su WhatsApp va al primo numero
    expect(run(`calcolaAvvisi().find(a => a.gruppo === 'Non ti hanno pagato').azioni[0].link`)).toMatch(/^https:\/\/wa\.me\/393331234567\?/);
    // rosso: la telefonata va al primo numero
    run(`lavori[0].data = tra(-30)`);
    expect(run(`calcolaAvvisi().find(a => a.gruppo === 'Non ti hanno pagato').azioni[0].link`)).toBe('tel:3331234567');
  });
});

describe('menu rapido', () => {
  it('cliente con numero e indirizzo: Chiama, WhatsApp, Portami lì, Apri la scheda, Nuovo lavoro', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(2), fatto: false, prezzo: 60, dove: 'Via Roma 12' }); prendiExtra('Rossi').tel = '333 1234567'`);
    expect(run(`vociMenuRapido('Rossi').map(v => v.t)`)).toEqual(['Chiama', 'WhatsApp', 'Portami lì', 'Apri la scheda', 'Nuovo lavoro']);
  });
  it('dalla carta del lavoro c\'è anche Apri il lavoro', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(2), fatto: false, prezzo: 60, dove: 'Via Roma 12' }); prendiExtra('Rossi').tel = '333 1234567'`);
    expect(run(`vociMenuRapido('Rossi', lavori[0]).map(v => v.t)`)).toContain('Apri il lavoro');
  });
  it('senza numero: per prima cosa "Aggiungi il numero"; senza indirizzo niente Portami lì', () => {
    run(`lavori.push({ id: 1, nome: 'Bianchi', data: tra(2), fatto: false, prezzo: 60 })`);
    const voci = run(`vociMenuRapido('Bianchi').map(v => v.t)`);
    expect(voci[0]).toBe('Aggiungi il numero');
    expect(voci).not.toContain('Chiama');
    expect(voci).not.toContain('Portami lì');
  });
});
