// (24/12) La copia online dei dati e "Elimina account". Database finto, niente internet.
import { describe, it, expect, beforeEach } from 'vitest';
import server from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

let env, mandate;
const chiedi = (strada, corpo, gettone, metodo = 'POST') => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}) }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const riga = sql => env.DB._db.prepare(sql).get();
const entra = async (email = 'marco@esempio.it', dispositivo = 'tel-1') => {
  await chiedi('/account/codice', { email });
  return (await (await chiedi('/account/entra', { email, codice: mandate.at(-1).codice, dispositivo })).json()).gettone;
};
const copia = async g => (await (await chiedi('/account/copia', null, g, 'GET')).json()).copia;

beforeEach(() => {
  mandate = [];
  env = { DB: fintoD1(), SALE: 'sale-di-prova', MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); } };
});

describe('copia online', () => {
  it('senza essere entrati: no', async () => {
    expect((await chiedi('/account/copia', { dati: 'x' })).status).toBe(401);
    expect((await chiedi('/account/copia', null, null, 'GET')).status).toBe(401);
  });
  it('all\'inizio non c\'è nessuna copia', async () => {
    expect(await copia(await entra())).toBeNull();
  });
  it('salvo e ritrovo: i dati tornano uguali, con quanti lavori e clienti', async () => {
    const g = await entra();
    expect((await chiedi('/account/copia', { dati: 'gz:AAAA', lavori: 264, clienti: 31, dispositivo: 'tel-1' }, g)).status).toBe(200);
    expect(await copia(g)).toMatchObject({ dati: 'gz:AAAA', lavori: 264, clienti: 31, dispositivo: 'tel-1' });
    const info = (await (await chiedi('/account/copia?solo=info', null, g, 'GET')).json()).copia;
    expect(info.lavori).toBe(264);
    expect(info.dati).toBeUndefined();
  });
  it('la copia di prima resta da parte (una sola)', async () => {
    const g = await entra();
    for (const d of ['uno', 'due', 'tre']) await chiedi('/account/copia', { dati: d, lavori: 1, dispositivo: 'tel-1' }, g);
    expect(riga("SELECT dati FROM copie WHERE quale = 'ultima'").dati).toBe('tre');
    expect(riga("SELECT dati FROM copie WHERE quale = 'prima'").dati).toBe('due');
    expect(riga('SELECT COUNT(*) AS n FROM copie').n).toBe(2);
  });
  it('un telefono vuoto non copre una copia piena', async () => {
    const g = await entra();
    await chiedi('/account/copia', { dati: 'piena', lavori: 264, clienti: 31, dispositivo: 'tel-1' }, g);
    const r = await chiedi('/account/copia', { dati: 'vuota', lavori: 0, clienti: 0, dispositivo: 'tel-1' }, g);
    expect(r.status).toBe(409);
    expect((await r.json()).motivo).toBe('telefono_vuoto');
    expect((await copia(g)).dati).toBe('piena');
  });
  it('un telefono nuovo non copre la copia dell\'altro, finché la persona non ha scelto', async () => {
    const g1 = await entra('marco@esempio.it', 'tel-1');
    await chiedi('/account/copia', { dati: 'del-vecchio', lavori: 264, dispositivo: 'tel-1' }, g1);
    const g2 = await entra('marco@esempio.it', 'tel-2');
    const r = await chiedi('/account/copia', { dati: 'del-nuovo', lavori: 3, dispositivo: 'tel-2' }, g2);
    expect(r.status).toBe(409);
    expect((await r.json()).motivo).toBe('altro_telefono');
    expect((await copia(g2)).dati).toBe('del-vecchio');
    expect((await chiedi('/account/copia', { dati: 'del-nuovo', lavori: 3, dispositivo: 'tel-2', forza: true }, g2)).status).toBe(200);
    expect((await copia(g2)).dati).toBe('del-nuovo');
    // (28/12) la copia dell'altro telefono resta da parte davvero: anche dopo altri salvataggi, e si può riprendere
    expect(riga("SELECT dati FROM copie WHERE quale = 'altra'").dati).toBe('del-vecchio');
    for (const d of ['nuovo-2', 'nuovo-3', 'nuovo-4']) await chiedi('/account/copia', { dati: d, lavori: 4, dispositivo: 'tel-2' }, g2);
    expect(riga("SELECT dati FROM copie WHERE quale = 'altra'").dati).toBe('del-vecchio');
    const altra = (await (await chiedi('/account/copia?quale=altra', null, g2, 'GET')).json()).copia;
    expect(altra).toMatchObject({ dati: 'del-vecchio', lavori: 264 });
    // passati 30 giorni non c'è più
    env.DB._db.prepare("UPDATE copie SET messa = '2020-01-01T00:00:00.000Z' WHERE quale = 'altra'").run();
    expect((await (await chiedi('/account/copia?quale=altra', null, g2, 'GET')).json()).copia).toBeNull();
    await chiedi('/account/copia', { dati: 'nuovo-5', lavori: 4, dispositivo: 'tel-2' }, g2);
    expect(riga("SELECT COUNT(*) AS n FROM copie WHERE quale = 'altra'").n).toBe(0);
  });
  it('un telefono vuoto non copre la copia nemmeno con "forza" (28/12)', async () => {
    const g = await entra();
    await chiedi('/account/copia', { dati: 'solo-clienti-e-preventivi', lavori: 0, clienti: 0, cose: 12, dispositivo: 'tel-1' }, g);
    const g2 = await entra('marco@esempio.it', 'tel-2');
    const r = await chiedi('/account/copia', { dati: 'vuota', lavori: 0, clienti: 0, cose: 0, dispositivo: 'tel-2', forza: true }, g2);
    expect(r.status).toBe(409);
    expect((await r.json()).motivo).toBe('telefono_vuoto');
    expect((await copia(g2)).dati).toBe('solo-clienti-e-preventivi');
    expect((await (await chiedi('/account/copia?solo=info', null, g2, 'GET')).json()).copia.cose).toBe(12);
  });
  it('una copia vecchia, senza il conto delle cose, si considera piena (28/12)', async () => {
    const g = await entra();
    await chiedi('/account/copia', { dati: 'vecchia', lavori: 0, clienti: 0, dispositivo: 'tel-1' }, g);
    env.DB._db.prepare('UPDATE copie SET cose = NULL').run();
    expect((await chiedi('/account/copia', { dati: 'vuota', cose: 0, dispositivo: 'tel-1' }, g)).status).toBe(409);
    expect((await chiedi('/account/copia', { dati: 'con-una-nota', cose: 1, dispositivo: 'tel-1' }, g)).status).toBe(200);
  });
  it('ognuno vede solo la sua copia', async () => {
    const a = await entra('marco@esempio.it'), b = await entra('luca@esempio.it');
    await chiedi('/account/copia', { dati: 'di-marco', lavori: 5, dispositivo: 'tel-1' }, a);
    expect(await copia(b)).toBeNull();
  });
  it('copia troppo grande o senza dati: no', async () => {
    const g = await entra();
    expect((await chiedi('/account/copia', { dati: 'x'.repeat(1500001) }, g)).status).toBe(413);
    expect((await chiedi('/account/copia', { lavori: 3 }, g)).status).toBe(400);
  });
  it('Elimina account: spariscono utente, copie, sessione e conteggi', async () => {
    const g = await entra(), altro = await entra('luca@esempio.it');
    await chiedi('/account/copia', { dati: 'x', lavori: 1, dispositivo: 'tel-1' }, g);
    await chiedi('/account/copia', { dati: 'di-luca', lavori: 1, dispositivo: 'tel-1' }, altro);
    const id = riga("SELECT id FROM utenti WHERE email = 'marco@esempio.it'").id;
    env.DB._db.exec(`INSERT INTO uso (codice, giorno, frasi) VALUES ('u:${id}', '2026-12-24', 4)`);
    expect((await chiedi('/account/elimina', {}, g)).status).toBe(200);
    expect(riga("SELECT COUNT(*) AS n FROM utenti WHERE email = 'marco@esempio.it'").n).toBe(0);
    expect(riga(`SELECT COUNT(*) AS n FROM copie WHERE utente = '${id}'`).n).toBe(0);
    expect(riga(`SELECT COUNT(*) AS n FROM uso WHERE codice = 'u:${id}'`).n).toBe(0);
    // (28/12) la spesa resta contata, su una riga senza nome: sennò eliminare e rientrare azzerava il tetto
    expect(riga("SELECT COUNT(*) AS n FROM uso WHERE codice LIKE 'x:%'").n).toBe(1);
    expect((await chiedi('/account/io', null, g, 'GET')).status).toBe(401);
    expect((await copia(altro)).dati).toBe('di-luca');
  });
});

describe('la paginetta vede gli iscritti', () => {
  it('chi è entrato compare con la sua copia, ma senza i dati dentro', async () => {
    env.PASSWORD_PANNELLO = 'password-di-prova';
    const g = await entra();
    await chiedi('/account/copia', { dati: 'segreto-dei-clienti', lavori: 264, clienti: 31, dispositivo: 'tel-1' }, g);
    const r = await server.fetch(new Request('https://server.prova/pannello/api/dati', { headers: { Authorization: 'Bearer password-di-prova' } }), env);
    expect(r.status).toBe(200);
    const testo = await r.text(), d = JSON.parse(testo);
    expect(d.iscritti).toHaveLength(1);
    expect(d.iscritti[0]).toMatchObject({ email: 'marco@esempio.it', copia_lavori: 264, copia_clienti: 31, piano: 'prova' });
    expect(testo).not.toContain('segreto-dei-clienti');
  });
  it('senza password la paginetta non dà niente', async () => {
    env.PASSWORD_PANNELLO = 'password-di-prova';
    const r = await server.fetch(new Request('https://server.prova/pannello/api/dati'), env);
    expect(r.status).toBe(401);
  });
});
