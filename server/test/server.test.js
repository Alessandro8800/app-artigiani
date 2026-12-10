// Il piccolo server dell'assistente (10/12): codici, tetti, conteggi, paginetta. Niente internet, niente soldi.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import server, { costoDollari, codiceNuovo, pulisciCodice, oggi } from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

let env, chiamate;
const BASE = 'https://server.prova';
const chiedi = (strada, { metodo = 'POST', corpo, intest = {} } = {}) =>
  server.fetch(new Request(BASE + strada, { method: metodo, headers: { 'Content-Type': 'application/json', ...intest }, body: corpo ? JSON.stringify(corpo) : undefined }), env);
const parla = (tipo = 'frase', corpo = {}, codice = 'PANDA42', disp = 'tel-1') =>
  chiedi('/v1/messages', { corpo: { model: 'claude-haiku-5-5', max_tokens: 100, messages: [{ role: 'user', content: 'x' }], ...corpo }, intest: { 'X-Codice': codice, 'X-Dispositivo': disp, 'X-Tipo': tipo } });
const pannello = (strada, corpo) => chiedi('/pannello/api/' + strada, { metodo: corpo ? 'POST' : 'GET', corpo, intest: { Authorization: 'Bearer password-di-prova' } });
const riga = sql => env.DB._db.prepare(sql).get();

beforeEach(() => {
  env = { DB: fintoD1(), ANTHROPIC_KEY: 'finta', PASSWORD_PANNELLO: 'password-di-prova', FRASI_GIORNO: '3', PREVENTIVI_MESE: '1', TETTO_MESE_EURO: '30' };
  env.DB._db.exec(`INSERT INTO codici (codice, nome, creato) VALUES ('PANDA42', 'Mario', '2026-12-01'), ('GUFO17', '', '2026-12-01')`);
  chiamate = [];
  globalThis.fetch = vi.fn(async (url, opz) => {
    chiamate.push({ url, opz, corpo: JSON.parse(opz.body) });
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'nuovo_lavoro', input: {} }, { type: 'tool_use', name: 'pagamento', input: {} }],
      stop_reason: 'tool_use', usage: { input_tokens: 1000, output_tokens: 100 } }), { status: 200 });
  });
});

describe('codici', () => {
  it('si scrive come capita: spazi, minuscole, trattini', () => {
    expect(pulisciCodice(' panda-42 ')).toBe('PANDA42');
  });
  it('attiva un codice libero sul telefono e poi lo riconosce', async () => {
    const r = await chiedi('/attiva', { corpo: { codice: 'panda42', dispositivo: 'tel-1' } });
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, nome: 'Mario' });
    expect(riga(`SELECT stato, dispositivo FROM codici WHERE codice='PANDA42'`)).toMatchObject({ stato: 'attivo', dispositivo: 'tel-1' });
    expect((await parla()).status).toBe(200);
  });
  it('codice sbagliato: no, e dopo troppi tentativi blocca', async () => {
    for (let i = 0; i < 10; i++) expect((await chiedi('/attiva', { corpo: { codice: 'NIENTE' + i, dispositivo: 't' } })).status).toBe(401);
    const r = await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 't' } });
    expect(r.status).toBe(429);
  });
  it('su un altro telefono: il primo si spegne e si conta il cambio', async () => {
    await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1' } });
    await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 'tel-2' } });
    const r = await parla('frase', {}, 'PANDA42', 'tel-1');
    expect(r.status).toBe(401);
    expect((await r.json()).motivo).toBe('altro_telefono');
    expect(riga(`SELECT cambi_telefono FROM codici WHERE codice='PANDA42'`).cambi_telefono).toBe(1);
  });
  it('spento: non parla più, riacceso sì', async () => {
    await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1' } });
    await pannello('cambia', { codice: 'PANDA42', stato: 'spento' });
    expect((await (await parla()).json()).motivo).toBe('spento');
    await pannello('cambia', { codice: 'PANDA42', stato: 'acceso' });
    expect((await parla()).status).toBe(200);
  });
  it('codici nuovi: parola + due cifre, mai doppioni, niente attrezzi da giardino', () => {
    const c = codiceNuovo(new Set());
    expect(c).toMatch(/^[A-Z]+\d{2}$/);
    expect(c).not.toMatch(/RASTRELLO|BADILE|FORBICE|CARRIOLA|LAMPIONE/);
    let n = 0; expect(codiceNuovo(new Set(['PANDA10']), () => (n++ === 0 ? 0 : 0.5))).not.toBe('PANDA10');
  });
});

describe('assistente', () => {
  beforeEach(async () => { await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1' } }); });
  it('passa la richiesta con la chiave del server e conta frasi, costo, cosa chiede', async () => {
    const r = await parla();
    expect(r.status).toBe(200);
    expect(chiamate[0].opz.headers['x-api-key']).toBe('finta');
    const u = riga(`SELECT * FROM uso WHERE codice='PANDA42'`);
    expect(u).toMatchObject({ frasi: 1, chiamate: 1, preventivi: 0, token_in: 1000, token_out: 100, giorno: oggi() });
    expect(u.costo_usd).toBeCloseTo(costoDollari({ input_tokens: 1000, output_tokens: 100 }, 'claude-haiku-5-5'));
    expect(env.DB._db.prepare(`SELECT azione, n FROM azioni ORDER BY azione`).all()).toEqual([{ azione: 'nuovo_lavoro', n: 1 }, { azione: 'pagamento', n: 1 }]);
  });
  it('un secondo giro della stessa frase non conta come frase nuova', async () => {
    await parla('frase'); await parla('giro');
    expect(riga(`SELECT frasi, chiamate FROM uso`)).toMatchObject({ frasi: 1, chiamate: 2 });
  });
  it('frasi del giorno finite: si ferma senza chiamare l\'assistente', async () => {
    for (let i = 0; i < 3; i++) await parla();
    const r = await parla();
    expect(r.status).toBe(429);
    expect((await r.json()).motivo).toBe('limite_giorno');
    expect(chiamate.length).toBe(3);
  });
  it('preventivi: si riconoscono dal modello e hanno il loro tetto al mese', async () => {
    expect((await parla('altro', { model: 'claude-sonnet-5-5' })).status).toBe(200);
    expect(riga(`SELECT preventivi, frasi FROM uso`)).toMatchObject({ preventivi: 1, frasi: 0 });
    expect((await (await parla('altro', { model: 'claude-sonnet-5-5' })).json()).motivo).toBe('limite_preventivi');
  });
  it('modelli sconosciuti diventano Haiku, max_tokens ha un tetto', async () => {
    await parla('frase', { model: 'claude-opus-5-5', max_tokens: 99999 });
    expect(chiamate[0].corpo).toMatchObject({ model: 'claude-haiku-5-5', max_tokens: 8000 });
  });
  it('tetto in euro per tutti: quando è finito non parla nessuno', async () => {
    env.DB._db.exec(`INSERT INTO uso (codice, giorno, costo_usd) VALUES ('GUFO17', '${oggi()}', 40)`);
    expect((await (await parla()).json()).motivo).toBe('tetto');
  });
  it('errore di Anthropic: passa l\'errore e lo conta', async () => {
    globalThis.fetch = vi.fn(async () => new Response('{"type":"error","error":{"message":"credit balance"}}', { status: 400 }));
    expect((await parla()).status).toBe(400);
    expect(riga(`SELECT errori FROM uso`).errori).toBe(1);
  });
  it('Annulla e Da confermare arrivano dal telefono', async () => {
    await chiedi('/conta', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1', annullate: 1, conferme: 2 } });
    expect(riga(`SELECT annullate, conferme FROM uso`)).toMatchObject({ annullate: 1, conferme: 2 });
  });
});

describe('paginetta', () => {
  it('senza password giusta non dice niente', async () => {
    const r = await chiedi('/pannello/api/dati', { metodo: 'GET', intest: { Authorization: 'Bearer sbagliata-123' } });
    expect(r.status).toBe(401);
  });
  it('dà codici, uso e azioni; crea codici nuovi; cambia nome', async () => {
    await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1' } });
    await parla();
    const d = await (await pannello('dati')).json();
    expect(d.codici.length).toBe(2);
    expect(d.uso[0]).toMatchObject({ codice: 'PANDA42', frasi: 1 });
    expect(d.azioni.length).toBe(2);
    const n = await (await pannello('crea', { quanti: 5 })).json();
    expect(n.nuovi.length).toBe(5);
    await pannello('cambia', { codice: 'GUFO17', nome: 'Luca idraulico' });
    expect(riga(`SELECT nome FROM codici WHERE codice='GUFO17'`).nome).toBe('Luca idraulico');
  });
});

// (10/12) Notifiche ad app chiusa: il server tiene solo le ore e manda una sveglia vuota, firmata
import { suonaSveglie, endpointValido } from '../src/index.js';
import { generateKeyPairSync, createPublicKey, verify } from 'node:crypto';
describe('sveglie', () => {
  const EP = 'https://fcm.googleapis.com/fcm/send/abc123';
  let jwk, pubblica;
  beforeEach(() => {
    const k = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    jwk = k.privateKey.export({ format: 'jwk' });
    pubblica = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]).toString('base64url');
    env.VAPID_JWK = JSON.stringify(jwk); env.VAPID_PUBBLICA = pubblica;
  });
  it('accetta solo i servizi push veri', () => {
    expect(endpointValido(EP)).toBe(true);
    expect(endpointValido('https://web.push.apple.com/QGx')).toBe(true);
    expect(endpointValido('https://cattivo.example.com/x')).toBe(false);
    expect(endpointValido('http://fcm.googleapis.com/x')).toBe(false);
  });
  it('salva le ore future e sostituisce quelle di prima', async () => {
    const t = Date.now() + 3600000;
    await chiedi('/sveglie', { corpo: { endpoint: EP, dispositivo: 'tel', quando: [t, t, t + 60000, Date.now() - 864e5, 'boh'] } });
    expect(riga(`SELECT COUNT(*) n FROM sveglie`).n).toBe(2);
    await chiedi('/sveglie', { corpo: { endpoint: EP, quando: [t + 120000] } });
    expect(riga(`SELECT COUNT(*) n FROM sveglie`).n).toBe(1);
    await chiedi('/sveglie', { corpo: { endpoint: EP, quando: [] } });
    expect(riga(`SELECT COUNT(*) n FROM iscritti`).n).toBe(0);
    expect((await chiedi('/sveglie', { corpo: { endpoint: 'https://cattivo.example.com/x', quando: [t] } })).status).toBe(400);
  });
  it('all\'ora giusta manda la sveglia vuota con la firma giusta, poi la toglie', async () => {
    const t = Date.now() + 60000;
    await chiedi('/sveglie', { corpo: { endpoint: EP, quando: [t, t + 3600000] } });
    expect(await suonaSveglie(env, t - 1000)).toBe(0);            // non ancora
    expect(chiamate.length).toBe(0);
    globalThis.fetch = vi.fn(async (url, opz) => { chiamate.push({ url, opz }); return new Response('', { status: 201 }); });
    expect(await suonaSveglie(env, t + 1000)).toBe(1);
    expect(chiamate[0].url).toBe(EP);
    expect(chiamate[0].opz.headers['Content-Length']).toBe('0');
    const [, jwt, k] = chiamate[0].opz.headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/);
    expect(k).toBe(pubblica);
    const [a, b, firma] = jwt.split('.');
    expect(JSON.parse(Buffer.from(b, 'base64url'))).toMatchObject({ aud: 'https://fcm.googleapis.com' });
    const pub = createPublicKey({ key: { ...jwk, d: undefined }, format: 'jwk' });
    expect(verify('sha256', Buffer.from(`${a}.${b}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(firma, 'base64url'))).toBe(true);
    expect(riga(`SELECT COUNT(*) n FROM sveglie`).n).toBe(1);   // resta quella di dopo
  });
  it('telefono sparito (410): lo dimentica', async () => {
    const t = Date.now() + 60000;
    await chiedi('/sveglie', { corpo: { endpoint: EP, quando: [t, t + 3600000] } });
    globalThis.fetch = vi.fn(async () => new Response('', { status: 410 }));
    await suonaSveglie(env, t + 1000);
    expect(riga(`SELECT COUNT(*) n FROM sveglie`).n).toBe(0);
    expect(riga(`SELECT COUNT(*) n FROM iscritti`).n).toBe(0);
  });
});
