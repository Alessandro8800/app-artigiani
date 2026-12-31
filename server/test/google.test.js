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
    headers: { 'Content-Type': 'application/json', 'X-Dispositivo': 'tel-1', 'X-Tipo': 'frase', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}) },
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

// (30/12) Una prova gratis per telefono: un account Google nuovo sullo stesso telefono non la fa ripartire
// (31/12) La prova segue i dati: copia, account Google nuovo, altro telefono, dati rimessi = la prova NON riparte
describe('la prova segue i dati', () => {
  const entraCome = async (sub, email, tel) => (await (await chiedi('/account/google', { credenziale: await foglio({ sub, email }), dispositivo: tel })).json()).gettone;
  const copia = (g, seme, tel) => chiedi('/account/copia', { dati: 'x', lavori: 3, clienti: 2, cose: 5, dispositivo: tel, seme }, g);
  const prova = sub => riga("SELECT prova_fino FROM utenti WHERE google = '" + sub + "'").prova_fino;
  it('stessi dati su un account nuovo e un telefono nuovo: la prova è quella di prima', async () => {
    const g1 = await entraCome('111', 'marco@gmail.com', 'telefono-uno-123');
    await copia(g1, 'seme-di-marco-0001', 'telefono-uno-123');
    env.DB._db.prepare("UPDATE passati SET prova_fino = '2026-02-01'").run();   // la prima prova è finita da mesi
    const g2 = await entraCome('222', 'furbo@gmail.com', 'telefono-due-456');
    await copia(g2, 'seme-nuovo-9999999', 'telefono-due-456');                   // telefono vuoto: archivio nuovo, prova nuova
    const piena = prova('222');
    expect(piena > '2026-12-01').toBe(true);
    await copia(g2, 'seme-di-marco-0001', 'telefono-due-456');                   // ha rimesso la copia vecchia
    expect(prova('222')).toBe('2026-02-01');
    expect(riga("SELECT dettaglio FROM storia WHERE cosa = 'prova' ORDER BY id DESC").dettaglio).toContain('questi dati avevano già fatto la prova');
    expect(JSON.stringify(env.DB._db.prepare('SELECT * FROM passati').all())).not.toContain('seme-di-marco');   // solo l'impronta
  });
  it('una prova allungata dal pannello non viene riaccorciata alla copia dopo', async () => {
    const g1 = await entraCome('111', 'marco@gmail.com', 'telefono-uno-123');
    await copia(g1, 'seme-di-marco-0001', 'telefono-uno-123');
    env.DB._db.prepare("UPDATE utenti SET prova_fino = '2027-06-30'").run();
    await copia(g1, 'seme-di-marco-0001', 'telefono-uno-123');
    expect(prova('111')).toBe('2027-06-30');
  });
});

describe('una prova per telefono', () => {
  const prova = sub => riga("SELECT prova_fino FROM utenti WHERE google = '" + sub + "'").prova_fino;
  it('secondo account Google sullo stesso telefono: la prova è quella del primo, e resta scritto nella Storia', async () => {
    await chiedi('/account/google', { credenziale: await foglio(), dispositivo: 'telefono-di-marco-1' });
    env.DB._db.prepare("UPDATE passati SET prova_fino = '2026-01-05'").run();   // come se la prima prova fosse finita da un pezzo
    const r = await chiedi('/account/google', { credenziale: await foglio({ sub: '777', email: 'furbo@gmail.com' }), dispositivo: 'telefono-di-marco-1' });
    expect((await r.json()).nuovo).toBe(true);
    expect(prova('777')).toBe('2026-01-05');
    expect(riga("SELECT dettaglio FROM storia WHERE cosa = 'iscritto' ORDER BY id DESC").dettaglio).toContain('questo telefono aveva già fatto la prova');
  });
  it('su un altro telefono la prova parte normale; del telefono sul server resta solo l\'impronta', async () => {
    await chiedi('/account/google', { credenziale: await foglio(), dispositivo: 'telefono-di-marco-1' });
    await chiedi('/account/google', { credenziale: await foglio({ sub: '888', email: 'luca@gmail.com' }), dispositivo: 'telefono-di-luca-22' });
    expect(prova('888')).toBe(prova('12345'));
    expect(prova('888') > new Date().toISOString().slice(0, 10)).toBe(true);
    expect(riga('SELECT COUNT(*) AS n FROM passati').n).toBe(2);
    expect(riga("SELECT COUNT(*) AS n FROM passati WHERE impronta LIKE '%telefono%'").n).toBe(0);
  });
  it('senza nome del telefono (o troppo corto) non si ricorda niente', async () => {
    await chiedi('/account/google', { credenziale: await foglio() });
    await chiedi('/account/google', { credenziale: await foglio({ sub: '999', email: 'a@gmail.com' }), dispositivo: 'x' });
    expect(riga('SELECT COUNT(*) AS n FROM passati').n).toBe(0);
  });
});
