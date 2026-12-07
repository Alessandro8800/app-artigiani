// Guida della prima volta (5/12): quando si chiede il permesso delle notifiche, cosa resta salvato.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`GUIDA.vista = false; GUIDA.notifiche = ''; GUIDA.microfono = false; NOTIFICHE.mattina.attiva = true;
    globalThis.Notification = { permission: 'default' }`);
});

describe('permesso delle notifiche', () => {
  it('si chiede al primo lavoro per domani', () => {
    expect(run(`vaChiestoPermesso({ nome: 'Rossi', data: tra(1), prezzo: 60 })`)).toBe(true);
  });
  it('non per un lavoro di oggi o di dopodomani, né per un promemoria', () => {
    expect(run(`vaChiestoPermesso({ nome: 'Rossi', data: tra(0) })`)).toBe(false);
    expect(run(`vaChiestoPermesso({ nome: 'Rossi', data: tra(2) })`)).toBe(false);
    expect(run(`vaChiestoPermesso({ nome: 'Chiamare', data: tra(1), memo: true })`)).toBe(false);
  });
  it('una volta sola, e non se il telefono ha già deciso o la mattina è spenta', () => {
    run(`GUIDA.notifiche = 'chiesto'`);
    expect(run(`vaChiestoPermesso({ nome: 'Rossi', data: tra(1) })`)).toBe(false);
    run(`GUIDA.notifiche = ''; Notification.permission = 'denied'`);
    expect(run(`vaChiestoPermesso({ nome: 'Rossi', data: tra(1) })`)).toBe(false);
    run(`Notification.permission = 'default'; NOTIFICHE.mattina.attiva = false`);
    expect(run(`vaChiestoPermesso({ nome: 'Rossi', data: tra(1) })`)).toBe(false);
  });
});

describe('scelte di base', () => {
  it('il meteo parte spento e non chiede niente a internet', async () => {
    expect(run(`meteoAcceso`)).toBe(false);
    await run(`caricaMeteo()`);
    expect(run(`meteoStato`)).toBe('spento');
  });
  it('il lavoro d\'esempio della guida non lascia un cliente "Esempio" nei dati', () => {
    run(`mettiEsempio()`);
    expect(run(`'Esempio · Rossi' in extra`)).toBe(false);
  });
});
