// (24/12) Entra con Google: il server controlla il foglio firmato. Niente internet: chiavi finte fatte qui.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import server from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

const CLIENTE = 'la-nostra-app.apps.googleusercontent.com';
let env, chiave, pubblica, altra, googleSu = true;
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
async function foglio(dati = {}, { con = chiave, kid = 'chiave-1', alg = 'RS256' } = {}) {
  const corpo = b64({ alg, kid, typ: 'JWT' }) + '.' + b64({ iss: 'https://accounts.google.com', aud: CLIENTE, sub: '12345', email: 'Marco@gmail.com',
    email_verified: true, given_name: 'Marco', exp: Math.floor(Date.now() / 1000) + 600, ...dati });
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', con, new TextEncoder().encode(corpo));
  return corpo + '.' + Buffer.from(firma).toString('base64url');
}
const chiedi = (strada, corpo, gettone, metodo = 'POST') => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}) }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const riga = sql => env.DB._db.prepare(sql).get();

beforeAll(async () => {
  const fai = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const a = await fai(), b = await fai();
  chiave = a.privateKey; altra = b.privateKey;
  pubblica = { ...(await crypto.subtle.exportKey('jwk', a.publicKey)), kid: 'chiave-1', use: 'sig' };
});
beforeEach(() => {
  googleSu = true;
  env = { DB: fintoD1(), SALE: 'sale-di-prova', GOOGLE_CLIENT_ID: CLIENTE };
  globalThis.fetch = vi.fn(async () => googleSu ? new Response(JSON.stringify({ keys: [pubblica] }), { status: 200 }) : new Response('', { status: 500 }));
});

describe('entra con Google', () => {
  it('foglio buono: nasce l\'utente, senza nessun codice, e il gettone funziona', async () => {
    const r = await chiedi('/account/google', { credenziale: await foglio(), dispositivo: 'tel-1' });
    expect(r.status).toBe(200);
    const e = await r.json();
    expect(e).toMatchObject({ ok: true, nuovo: true, utente: { email: 'marco@gmail.com', nome: 'Marco', piano: 'gratis' } });
    expect(riga('SELECT google FROM utenti').google).toBe('12345');
    expect((await chiedi('/account/io', null, e.gettone, 'GET')).status).toBe(200);
  });
  it('la seconda volta è lo stesso utente, anche se ha cambiato email su Google', async () => {
    await chiedi('/account/google', { credenziale: await foglio() });
    const e = await (await chiedi('/account/google', { credenziale: await foglio({ email: 'nuova@gmail.com' }) })).json();
    expect(e.nuovo).toBe(false);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(1);
  });
  it('un telefono per volta anche con Google', async () => {
    const a = await (await chiedi('/account/google', { credenziale: await foglio(), dispositivo: 'tel-1' })).json();
    const b = await (await chiedi('/account/google', { credenziale: await foglio(), dispositivo: 'tel-2' })).json();
    expect((await chiedi('/account/io', null, a.gettone, 'GET')).status).toBe(401);
    expect((await chiedi('/account/io', null, b.gettone, 'GET')).status).toBe(200);
  });
  const rifiuta = async (nome, fai) => it('rifiuta: ' + nome, async () => {
    const r = await chiedi('/account/google', { credenziale: await fai() });
    expect(r.status).toBe(401);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(0);
  });
  rifiuta('firmato da qualcun altro', () => foglio({}, { con: altra }));
  rifiuta('fatto per un\'altra app', () => foglio({ aud: 'un-altra-app.apps.googleusercontent.com' }));
  rifiuta('non viene da Google', () => foglio({ iss: 'https://finto.esempio' }));
  rifiuta('scaduto', () => foglio({ exp: Math.floor(Date.now() / 1000) - 10 }));
  rifiuta('email non verificata', () => foglio({ email_verified: false }));
  rifiuta('chiave sconosciuta', () => foglio({}, { kid: 'mai-vista' }));
  rifiuta('senza firma (alg none)', async () => (await foglio({}, { alg: 'none' })).split('.').slice(0, 2).join('.') + '.');
  rifiuta('dati cambiati dopo la firma', async () => { const p = (await foglio()).split('.'); p[1] = b64({ ...JSON.parse(Buffer.from(p[1], 'base64url')), email: 'ladro@gmail.com' }); return p.join('.'); });
  rifiuta('una scritta a caso', async () => 'ciao');
  it('senza la targhetta dell\'app sul server non entra nessuno', async () => {
    delete env.GOOGLE_CLIENT_ID;
    expect((await chiedi('/account/google', { credenziale: await foglio() })).status).toBe(401);
  });
});

describe('Parla senza codice: basta essere entrati', () => {
  const parla = gettone => server.fetch(new Request('https://server.prova/v1/messages', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Codice': '', 'X-Dispositivo': 'tel-1', 'X-Tipo': 'frase', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}) },
    body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 100, messages: [{ role: 'user', content: 'x' }] }) }), env);
  beforeEach(() => {
    env.ANTHROPIC_KEY = 'finta';
    globalThis.fetch = vi.fn(async url => String(url).includes('googleapis') ? new Response(JSON.stringify({ keys: [pubblica] }), { status: 200 })
      : new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 100 } }), { status: 200 }));
  });
  it('chi è entrato con Google parla subito, e la sua spesa è contata a suo nome', async () => {
    const e = await (await chiedi('/account/google', { credenziale: await foglio(), dispositivo: 'tel-1' })).json();
    const r = await parla(e.gettone);
    expect(r.status).toBe(200);
    const uso = riga('SELECT codice, frasi, costo_usd FROM uso');
    expect(uso.codice).toMatch(/^u:/);
    expect(uso.frasi).toBe(1);
    expect(uso.costo_usd).toBeGreaterThan(0);
  });
  it('gettone inventato o scaduto: no, e dice di entrare di nuovo', async () => {
    const r = await parla('inventato');
    expect(r.status).toBe(401);
    expect((await r.json()).motivo).toBe('non_entrato');
  });
  it('senza gettone e senza codice: no', async () => {
    expect((await parla()).status).toBe(401);
  });
});
