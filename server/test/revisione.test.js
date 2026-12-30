// (28/12) Revisione del 24/12, blocco "server": prova gratis una volta sola (A3), tetti che reggono alle richieste insieme,
// attrezzi a pagamento buttati, tetto delle prove separato (A4), email cambiata dal pannello, indici.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import server, { _rifaiTabelle } from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

const CLIENTE = 'la-nostra-app.apps.googleusercontent.com', PW = 'password-di-prova';
let env, chiave, pubblica, mandati, attesa;
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
async function foglio(dati = {}) {
  const corpo = b64({ alg: 'RS256', kid: 'chiave-1', typ: 'JWT' }) + '.' + b64({ iss: 'https://accounts.google.com', aud: CLIENTE, sub: '12345', email: 'marco@gmail.com',
    email_verified: true, given_name: 'Marco', exp: Math.floor(Date.now() / 1000) + 600, ...dati });
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chiave, new TextEncoder().encode(corpo));
  return corpo + '.' + Buffer.from(firma).toString('base64url');
}
const chiedi = (strada, corpo, gettone, metodo = 'POST', altre = {}) => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}), ...altre }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const riga = (q, ...v) => env.DB._db.prepare(q).get(...v);
const sql = (q, ...v) => env.DB._db.prepare(q).run(...v);
const entra = async (dati = {}) => (await chiedi('/account/google', { credenziale: await foglio(dati), dispositivo: 'tel-1' })).json();
const parla = (g, corpo = {}, tipo = 'frase') => chiedi('/v1/messages', { model: 'claude-haiku-5-5', messages: [{ role: 'user', content: 'ciao' }], ...corpo }, g, 'POST', { 'X-Dispositivo': 'tel-1', 'X-Tipo': tipo });
const tra = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

beforeAll(async () => {
  const a = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  chiave = a.privateKey; pubblica = { ...(await crypto.subtle.exportKey('jwk', a.publicKey)), kid: 'chiave-1', use: 'sig' };
});
beforeEach(() => {
  mandati = []; attesa = 0; _rifaiTabelle();
  env = { DB: fintoD1(), SALE: 'sale-di-prova', GOOGLE_CLIENT_ID: CLIENTE, ANTHROPIC_KEY: 'finta', PASSWORD_PANNELLO: PW };
  globalThis.fetch = vi.fn(async (url, opz) => {
    if (!String(url).includes('anthropic')) return new Response(JSON.stringify({ keys: [pubblica] }), { status: 200 });
    mandati.push(JSON.parse(opz.body));
    if (attesa) await new Promise(r => setTimeout(r, attesa));
    return new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 1000, output_tokens: 100 } }), { status: 200 });
  });
});

describe('La prova gratis si fa una volta sola (A3)', () => {
  it('prova finita, elimino l’account e rientro: la prova resta finita e la spesa del mese resta contata', async () => {
    const a = await entra();
    expect((await parla(a.gettone)).status).toBe(200);
    const spesa = riga('SELECT SUM(costo_usd) AS s FROM uso').s;
    expect(spesa).toBeGreaterThan(0);
    sql('UPDATE utenti SET prova_fino = ?', tra(-3)); sql('UPDATE uso SET frasi = 5');   // (30/12) gratis: 5 frasi al giorno, già dette
    expect((await (await parla(a.gettone)).json()).motivo).toBe('frasi_gratis');
    expect((await chiedi('/account/elimina', {}, a.gettone)).status).toBe(200);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(0);
    expect(riga('SELECT impronta, prova_fino FROM passati')).toMatchObject({ prova_fino: tra(-3) });
    expect(JSON.stringify(riga('SELECT * FROM passati'))).not.toContain('marco');     // niente email, niente nome
    const b = await entra();
    expect(b.nuovo).toBe(true);
    expect(riga('SELECT prova_fino FROM utenti').prova_fino).toBe(tra(-3));
    expect((await (await parla(b.gettone)).json()).motivo).toBe('frasi_gratis');   // le frasi di oggi sono tornate a suo nome: non ne ha di nuove
    expect(riga("SELECT SUM(costo_usd) AS s FROM uso WHERE codice LIKE 'u:%'").s).toBeCloseTo(spesa, 9);   // tornata a suo nome
    expect(riga('SELECT COUNT(*) AS n FROM passati').n).toBe(0);
  });
  it('chi aveva pagato e si elimina per sbaglio, rientrando è ancora Pro', async () => {
    const a = await entra();
    sql("UPDATE utenti SET piano = 'pro', pro_fino = ?", tra(20));
    await chiedi('/account/elimina', {}, a.gettone);
    const b = await entra();
    expect((await (await chiedi('/account/io', null, b.gettone, 'GET')).json()).piano).toMatchObject({ tipo: 'pro', fino: tra(20) });
  });
  it('un account Google mai visto parte con la prova piena', async () => {
    await entra({ sub: '999', email: 'luca@gmail.com' });
    expect(riga('SELECT prova_fino FROM utenti').prova_fino).toBe(tra(30));
  });
  it('eliminato dal pannello: anche lì la prova non riparte', async () => {
    await entra(); sql('UPDATE utenti SET prova_fino = ?', tra(-1));
    const id = riga('SELECT id FROM utenti').id;
    expect((await chiedi('/pannello/api/admin/elimina', { id }, PW)).status).toBe(200);
    await entra();
    expect(riga('SELECT prova_fino FROM utenti').prova_fino).toBe(tra(-1));
  });
});

describe('I tetti reggono alle richieste mandate insieme (A4)', () => {
  it('trenta frasi nello stesso momento, tetto di 3 al giorno: ne passano 3', async () => {
    env.FRASI_GIORNO = '3'; env.CHIAMATE_GIORNO = '3'; attesa = 20;
    const a = await entra();
    const stati = (await Promise.all(Array.from({ length: 30 }, () => parla(a.gettone)))).map(r => r.status);
    expect(stati.filter(s => s === 200).length).toBe(3);
    expect(mandati.length).toBe(3);
    expect(riga('SELECT frasi, chiamate FROM uso')).toMatchObject({ frasi: 3, chiamate: 3 });
  });
  it('dopo le risposte, la spesa segnata è quella vera, non la stima', async () => {
    const a = await entra();
    await parla(a.gettone);
    expect(riga('SELECT costo_usd, costo_prova_usd, frasi FROM uso')).toMatchObject({ frasi: 1 });
    expect(riga('SELECT costo_usd FROM uso').costo_usd).toBeCloseTo((1000 * 0.10 + 100 * 0.50) / 1e6, 9);
    expect(riga('SELECT costo_prova_usd FROM uso').costo_prova_usd).toBeCloseTo((1000 * 0.10 + 100 * 0.50) / 1e6, 9);
  });
  it('una richiesta fermata da un tetto non lascia niente segnato', async () => {
    env.FRASI_GIORNO = '1'; env.CHIAMATE_GIORNO = '1';
    const a = await entra();
    await parla(a.gettone);
    const prima = riga('SELECT frasi, chiamate, costo_usd FROM uso');
    expect((await parla(a.gettone)).status).toBe(429);
    const dopo = riga('SELECT frasi, chiamate, costo_usd FROM uso');
    expect(dopo.frasi).toBe(prima.frasi); expect(dopo.chiamate).toBe(prima.chiamate); expect(dopo.costo_usd).toBeCloseTo(prima.costo_usd, 9);
  });
  it('gli attrezzi che Anthropic fa pagare a parte non passano; quelli dell’app sì', async () => {
    const a = await entra();
    await parla(a.gettone, { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 50 }, { type: 'code_execution_20250522', name: 'code_execution' },
      { name: 'nuovo_lavoro', description: 'x', input_schema: { type: 'object', properties: {} } }] });
    expect(mandati[0].tools.map(t => t.name)).toEqual(['nuovo_lavoro']);
    await parla(a.gettone, { tools: [{ type: 'web_search_20250305', name: 'web_search' }] });
    expect('tools' in mandati[1]).toBe(false);
  });
  it('le prove hanno un tetto loro: finito quello, chi prova si ferma e chi paga continua', async () => {
    env.TETTO_PROVE_EURO = '1'; env.TETTO_MESE_EURO = '30';
    const prova = await entra(), pro = await entra({ sub: '777', email: 'paga@gmail.com' });
    sql("UPDATE utenti SET piano = 'pro', pro_fino = ? WHERE google = '777'", tra(20));
    sql("INSERT INTO uso (codice, giorno, costo_usd, costo_prova_usd) VALUES ('u:altro-in-prova', ?, 2, 2)", new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }));
    const r = await parla(prova.gettone);
    expect(r.status).toBe(429); expect((await r.json()).motivo).toBe('tetto');
    expect((await parla(pro.gettone)).status).toBe(200);
  });
  it('chi prova ha un tetto a testa più basso di chi paga', async () => {
    env.TETTO_PERSONA_PROVA_EURO = '1'; env.TETTO_PERSONA_EURO = '5'; env.TETTO_PROVE_EURO = '100';
    const a = await entra(), id = riga('SELECT id FROM utenti').id;
    sql('INSERT INTO uso (codice, giorno, costo_usd) VALUES (?, ?, 2)', 'u:' + id, new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }));
    expect((await (await parla(a.gettone)).json()).motivo).toBe('tetto_persona');
    sql("UPDATE utenti SET piano = 'pro', pro_fino = ?", tra(20));
    expect((await parla(a.gettone)).status).toBe(200);
  });
});

describe('Email cambiata dal pannello', () => {
  it('chi entra con il Google di quella email NON prende l’account dell’altro', async () => {
    const a = await entra();
    const idA = riga('SELECT id FROM utenti').id;
    await chiedi('/account/copia', { dati: 'clienti-di-A', lavori: 3, dispositivo: 'tel-1' }, a.gettone);
    expect((await chiedi('/pannello/api/admin/utente', { id: idA, email: 'ufficio@gmail.com' }, PW)).status).toBe(200);
    const b = await entra({ sub: '555', email: 'ufficio@gmail.com' });
    expect(b.nuovo).toBe(true);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(2);
    expect(await (await chiedi('/account/copia', null, b.gettone, 'GET')).text()).not.toContain('clienti-di-A');   // non vede la copia di A
    expect(await (await chiedi('/account/copia', null, a.gettone, 'GET')).text()).toContain('clienti-di-A');
    const a2 = await entra();
    expect(a2.nuovo).toBe(false);
    expect(riga('SELECT id FROM utenti WHERE google = ?', '12345').id).toBe(idA);
  });
});

describe('Indici', () => {
  it('le due letture che giravano su tutta la tabella ora usano un indice', async () => {
    await entra(); await chiedi('/account/esci', {});   // un POST: il server prepara tabelle e indici
    const piano = q => env.DB._db.prepare('EXPLAIN QUERY PLAN ' + q).all().map(r => r.detail).join(' | ');
    expect(piano("SELECT SUM(costo_usd) FROM uso WHERE giorno >= '2026-12-01'")).toContain('uso_giorno');
    expect(piano('SELECT DISTINCT endpoint FROM sveglie WHERE quando <= 5 AND quando > 1')).toContain('sveglie_quando');
  });
});
