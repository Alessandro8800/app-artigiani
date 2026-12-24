// (24/12) Gli account: entrare con l'email e un codice di 6 cifre. Niente internet: database finto, email finta.
import { describe, it, expect, beforeEach } from 'vitest';
import server from '../src/index.js';
import { seiCifre, pulisciEmail, emailValida } from '../src/account.js';
import { fintoD1 } from './finto-d1.js';

let env, mandate;
const chiedi = (strada, corpo, gettone, metodo = 'POST') => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}) }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const riga = sql => env.DB._db.prepare(sql).get();
const entra = async (email = 'marco@esempio.it', dispositivo = 'tel-1') => {
  await chiedi('/account/codice', { email });
  return (await chiedi('/account/entra', { email, codice: mandate.at(-1).codice, dispositivo })).json();
};

beforeEach(() => {
  mandate = [];
  env = { DB: fintoD1(), SALE: 'sale-di-prova', MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); } };
});

describe('account con email e codice', () => {
  it('le email si puliscono e si controllano', () => {
    expect(pulisciEmail('  Marco@Esempio.IT ')).toBe('marco@esempio.it');
    expect(emailValida('marco@esempio.it')).toBe(true);
    expect(emailValida('marco@')).toBe(false);
    expect(emailValida('marco esempio.it')).toBe(false);
  });
  it('il codice ha sempre sei cifre', () => {
    for (let i = 0; i < 200; i++) expect(seiCifre()).toMatch(/^\d{6}$/);
  });
  it('chiedo il codice: parte l\'email, e nel database non c\'è il codice in chiaro', async () => {
    const r = await chiedi('/account/codice', { email: ' Marco@Esempio.it ' });
    expect(r.status).toBe(200);
    const corpo = await r.json();
    expect(corpo).toMatchObject({ ok: true, vale_minuti: 10 });
    expect(corpo.codice_di_prova).toBeUndefined();
    expect(mandate).toHaveLength(1);
    expect(mandate[0].email).toBe('marco@esempio.it');
    expect(JSON.stringify(env.DB._db.prepare('SELECT * FROM codici_email').all())).not.toContain(mandate[0].codice);
  });
  it('col codice giusto entro: nasce l\'utente e ricevo un gettone che il server riconosce', async () => {
    const e = await entra();
    expect(e).toMatchObject({ ok: true, nuovo: true, utente: { email: 'marco@esempio.it', piano: 'gratis' } });
    expect(e.gettone.length).toBeGreaterThan(30);
    expect(JSON.stringify(env.DB._db.prepare('SELECT * FROM sessioni').all())).not.toContain(e.gettone);
    const io = await chiedi('/account/io', null, e.gettone, 'GET');
    expect(io.status).toBe(200);
    expect((await io.json()).utente.email).toBe('marco@esempio.it');
  });
  it('la seconda volta non nasce un altro utente', async () => {
    await entra();
    const e = await entra();
    expect(e.nuovo).toBe(false);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(1);
  });
  it('un codice vale una volta sola', async () => {
    await chiedi('/account/codice', { email: 'marco@esempio.it' });
    const codice = mandate[0].codice;
    expect((await chiedi('/account/entra', { email: 'marco@esempio.it', codice })).status).toBe(200);
    expect((await chiedi('/account/entra', { email: 'marco@esempio.it', codice })).status).toBe(401);
  });
  it('codice sbagliato: no; dopo 5 sbagli il codice è bruciato anche se poi è giusto', async () => {
    await chiedi('/account/codice', { email: 'marco@esempio.it' });
    const giusto = mandate[0].codice, sbagliato = giusto === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) expect((await chiedi('/account/entra', { email: 'marco@esempio.it', codice: sbagliato })).status).toBe(401);
    const r = await chiedi('/account/entra', { email: 'marco@esempio.it', codice: giusto });
    expect(r.status).toBe(401);
    expect((await r.json()).motivo).toBe('codice_scaduto');
  });
  it('il codice di un\'email non apre un\'altra email', async () => {
    await chiedi('/account/codice', { email: 'marco@esempio.it' });
    await chiedi('/account/codice', { email: 'altro@esempio.it' });
    expect((await chiedi('/account/entra', { email: 'altro@esempio.it', codice: mandate[0].codice === mandate[1].codice ? 'x' : mandate[0].codice })).status).toBe(401);
  });
  it('dopo 10 minuti il codice è scaduto', async () => {
    await chiedi('/account/codice', { email: 'marco@esempio.it' });
    env.DB._db.exec(`UPDATE codici_email SET scade = ${Date.now() - 1000}`);
    const r = await chiedi('/account/entra', { email: 'marco@esempio.it', codice: mandate[0].codice });
    expect((await r.json()).motivo).toBe('codice_scaduto');
  });
  it('non più di 5 codici in un\'ora per la stessa email', async () => {
    for (let i = 0; i < 5; i++) expect((await chiedi('/account/codice', { email: 'marco@esempio.it' })).status).toBe(200);
    const r = await chiedi('/account/codice', { email: 'marco@esempio.it' });
    expect(r.status).toBe(429);
    expect(mandate).toHaveLength(5);
  });
  it('un telefono per volta: entrando dal secondo, il primo esce', async () => {
    const primo = await entra('marco@esempio.it', 'tel-1');
    const secondo = await entra('marco@esempio.it', 'tel-2');
    expect((await chiedi('/account/io', null, primo.gettone, 'GET')).status).toBe(401);
    expect((await chiedi('/account/io', null, secondo.gettone, 'GET')).status).toBe(200);
  });
  it('Esci: il gettone non vale più', async () => {
    const e = await entra();
    expect((await chiedi('/account/esci', {}, e.gettone)).status).toBe(200);
    expect((await chiedi('/account/io', null, e.gettone, 'GET')).status).toBe(401);
  });
  it('senza gettone, o con uno inventato: non sei entrato', async () => {
    expect((await chiedi('/account/io', null, null, 'GET')).status).toBe(401);
    expect((await chiedi('/account/io', null, 'inventato', 'GET')).status).toBe(401);
  });
  it('email scritta male: no, e non parte niente', async () => {
    expect((await chiedi('/account/codice', { email: 'marco' })).status).toBe(400);
    expect(mandate).toHaveLength(0);
  });
  it('senza un servizio per le email il server lo dice, e non salva codici', async () => {
    delete env.MANDA_EMAIL;
    const r = await chiedi('/account/codice', { email: 'marco@esempio.it' });
    expect(r.status).toBe(503);
    expect((await r.json()).motivo).toBe('email_non_pronta');
    expect(riga('SELECT COUNT(*) AS n FROM codici_email').n).toBe(0);
  });
  it('EMAIL_FINTA (solo prove sul computer): il codice torna nella risposta', async () => {
    delete env.MANDA_EMAIL; env.EMAIL_FINTA = '1';
    const c = await (await chiedi('/account/codice', { email: 'marco@esempio.it' })).json();
    expect(c.codice_di_prova).toMatch(/^\d{6}$/);
    expect((await chiedi('/account/entra', { email: 'marco@esempio.it', codice: c.codice_di_prova })).status).toBe(200);
  });
  it('il server dell\'assistente di prima funziona ancora', async () => {
    env.DB._db.exec(`INSERT INTO codici (codice, nome, creato) VALUES ('PANDA42', 'Mario', '2026-12-01')`);
    const r = await chiedi('/attiva', { codice: 'panda42', dispositivo: 'tel-1' });
    expect(r.status).toBe(200);
  });
});
