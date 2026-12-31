// Il piccolo server dell'assistente (10/12): tetti, conteggi, pannello. Niente internet, niente soldi.
// (24/12 notte) Niente più codici: chi parla è entrato con l'account e si fa riconoscere dal gettone.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import server, { costoDollari, oggi } from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

let env, chiamate, mandate, marco, luca;
const BASE = 'https://server.prova';
const chiedi = (strada, { metodo = 'POST', corpo, intest = {} } = {}) =>
  server.fetch(new Request(BASE + strada, { method: metodo, headers: { 'Content-Type': 'application/json', ...intest }, body: corpo ? JSON.stringify(corpo) : undefined }), env);
// Entra una persona (con l'email di prova) e restituisce { gettone, chi: "u:<id>" }
const entra = async (email, dispositivo) => {
  await chiedi('/account/codice', { corpo: { email } });
  const d = await (await chiedi('/account/entra', { corpo: { email, codice: mandate.at(-1).codice, dispositivo } })).json();
  return { gettone: d.gettone, chi: 'u:' + env.DB._db.prepare('SELECT id FROM utenti WHERE email = ?').get(email).id };
};
const conGettone = p => (p ? { Authorization: 'Bearer ' + p.gettone } : {});
const parla = (tipo = 'frase', corpo = {}, chi = marco) =>
  chiedi('/v1/messages', { corpo: { model: 'claude-haiku-5-5', max_tokens: 100, messages: [{ role: 'user', content: 'x' }], ...corpo }, intest: { 'X-Dispositivo': 'tel', 'X-Tipo': tipo, ...conGettone(chi) } });
const pannello = (strada, corpo) => chiedi('/pannello/api/' + strada, { metodo: corpo ? 'POST' : 'GET', corpo, intest: { Authorization: 'Bearer password-di-prova' } });
const riga = sql => env.DB._db.prepare(sql).get();

beforeEach(async () => {
  _rifaiTabelle(); mandate = [];
  env = { DB: fintoD1(), SALE: 'sale-di-prova', ANTHROPIC_KEY: 'finta', PASSWORD_PANNELLO: 'password-di-prova', FRASI_GIORNO: '3', PREVENTIVI_MESE: '1', TETTO_MESE_EURO: '30',
    MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); } };
  marco = await entra('marco@esempio.it', 'tel-1');
  luca = await entra('luca@esempio.it', 'tel-2');
  chiamate = [];
  globalThis.fetch = vi.fn(async (url, opz) => {
    chiamate.push({ url, opz, corpo: JSON.parse(opz.body) });
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'nuovo_lavoro', input: {} }, { type: 'tool_use', name: 'pagamento', input: {} }],
      stop_reason: 'tool_use', usage: { input_tokens: 1000, output_tokens: 100 } }), { status: 200 });
  });
});

describe('chi può parlare', () => {
  it('chi è entrato parla; senza gettone, o con uno inventato, no', async () => {
    expect((await parla()).status).toBe(200);
    const r = await parla('frase', {}, null);
    expect(r.status).toBe(401);
    expect((await r.json()).motivo).toBe('non_entrato');
    expect((await parla('frase', {}, { gettone: 'inventato' })).status).toBe(401);
    expect(chiamate.length).toBe(1);
  });
  it('i codici di prima non valgono più: né /attiva né X-Codice', async () => {
    expect((await chiedi('/attiva', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1' } })).status).toBe(404);
    const r = await chiedi('/v1/messages', { corpo: { messages: [{ role: 'user', content: 'x' }] }, intest: { 'X-Codice': 'PANDA42', 'X-Dispositivo': 'tel-1' } });
    expect(r.status).toBe(401);
    expect(chiamate.length).toBe(0);
  });
});

describe('assistente', () => {
  it('passa la richiesta con la chiave del server e conta frasi, costo, cosa chiede', async () => {
    const r = await parla();
    expect(r.status).toBe(200);
    expect(chiamate[0].opz.headers['x-api-key']).toBe('finta');
    const u = riga(`SELECT * FROM uso WHERE codice='${marco.chi}'`);
    expect(u).toMatchObject({ frasi: 1, chiamate: 1, preventivi: 0, token_in: 1000, token_out: 100, giorno: oggi() });
    expect(u.costo_usd).toBeCloseTo(costoDollari({ input_tokens: 1000, output_tokens: 100 }, 'claude-haiku-5-5'));
    expect(env.DB._db.prepare(`SELECT azione, n FROM azioni ORDER BY azione`).all()).toEqual([{ azione: 'nuovo_lavoro', n: 1 }, { azione: 'pagamento', n: 1 }]);
  });
  it('un secondo giro della stessa frase non conta come frase nuova', async () => {
    // il seguito di una frase si riconosce dal contenuto: riporta il risultato di un attrezzo
    await parla('frase'); await parla('giro', { messages: [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'a', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'ok' }] }] });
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
    env.DB._db.exec(`INSERT INTO uso (codice, giorno, costo_usd) VALUES ('${luca.chi}', '${oggi()}', 40)`);
    expect((await (await parla()).json()).motivo).toBe('tetto');
  });
  it('tetto in euro per persona: si ferma solo lui, gli altri parlano', async () => {
    env.DB._db.exec(`INSERT INTO uso (codice, giorno, costo_usd) VALUES ('${marco.chi}', '${oggi()}', 6)`);
    const r = await parla();
    expect(r.status).toBe(429);
    expect((await r.json()).motivo).toBe('tetto_persona');
    expect(chiamate.length).toBe(0);
    expect((await parla('frase', {}, luca)).status).toBe(200);
  });
  it('passano solo i campi che usa l\'app; una richiesta enorme o senza messaggi no', async () => {
    await parla('frase', { system: [{ type: 'text', text: 'regole', cache_control: { type: 'ephemeral' } }], metadata: { user_id: 'x' }, stream: true });
    expect(chiamate[0].corpo.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect('metadata' in chiamate[0].corpo || 'stream' in chiamate[0].corpo).toBe(false);
    const grande = await parla('frase', { system: 'x'.repeat(200001) });
    expect(grande.status).toBe(413);
    expect((await parla('frase', { messages: 'no' })).status).toBe(400);
    expect(chiamate.length).toBe(1);
  });
  it('la parte tenuta in memoria costa meno quando si rilegge', () => {
    const pieno = costoDollari({ input_tokens: 5000, output_tokens: 0 }, 'claude-haiku-5-5');
    expect(costoDollari({ input_tokens: 1000, cache_read_input_tokens: 4000, output_tokens: 0 }, 'claude-haiku-5-5')).toBeCloseTo(pieno * 0.28);
  });
  it('errore di Anthropic: passa l\'errore e lo conta', async () => {
    globalThis.fetch = vi.fn(async () => new Response('{"type":"error","error":{"message":"credit balance"}}', { status: 400 }));
    expect((await parla()).status).toBe(400);
    expect(riga(`SELECT errori FROM uso`).errori).toBe(1);
  });
  it('Annulla e Da confermare arrivano dal telefono', async () => {
    await chiedi('/conta', { corpo: { annullate: 1, conferme: 2 }, intest: conGettone(marco) });
    expect(riga(`SELECT annullate, conferme FROM uso`)).toMatchObject({ annullate: 1, conferme: 2 });
  });
});

describe('pannello', () => {
  it('senza password giusta non dice niente', async () => {
    const r = await chiedi('/pannello/api/dati', { metodo: 'GET', intest: { Authorization: 'Bearer sbagliata-123' } });
    expect(r.status).toBe(401);
  });
  it('dà iscritti, uso e azioni; di codici non ce n\'è più', async () => {
    await parla();
    const d = await (await pannello('dati')).json();
    expect(d.iscritti.length).toBe(2);
    expect('codici' in d).toBe(false);
    expect(d.uso[0]).toMatchObject({ codice: marco.chi, frasi: 1 });
    expect(d.azioni.length).toBe(2);
    for (const strada of ['crea', 'cambia', 'persona', 'cancella']) expect((await pannello(strada, { codice: 'PANDA42', nome: 'Mario' })).status).toBe(404);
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
  it('tre mesi di sveglie: entrano tutte, e mandarle di nuovo tocca solo quelle cambiate', async () => {
    const t = Math.round(Date.now() / 1000) * 1000 + 3600000;
    const ore = Array.from({ length: 450 }, (_, i) => t + i * 4 * 3600000);   // 75 giorni, 6 al giorno
    expect((await (await chiedi('/sveglie', { corpo: { endpoint: EP, dispositivo: 'tel', quando: ore } })).json()).sveglie).toBe(450);
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(450);
    await chiedi('/sveglie', { corpo: { endpoint: EP, quando: [...ore.slice(1), t + 1000] } });   // una via, una nuova
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(450);
    expect(riga('SELECT COUNT(*) n FROM sveglie WHERE quando = ' + t).n).toBe(0);
    expect(riga('SELECT COUNT(*) n FROM sveglie WHERE quando = ' + (t + 1000)).n).toBe(1);
    await chiedi('/sveglie', { corpo: { endpoint: EP, quando: [t + 100 * 864e5] } });   // oltre i tre mesi: non entra
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(0);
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

// (16/12) Costi divisi, misure per migliorare l'app, segnalazioni
import { preparaTabelle, _rifaiTabelle, piuGiorni } from '../src/index.js';
import { DatabaseSync } from 'node:sqlite';
describe('per migliorare l\'app', () => {
  const manda = (corpo, chi = marco) => chiedi('/misure', { corpo, intest: conGettone(chi) });

  it('un database vecchio riceve da solo le colonne e le tabelle nuove', async () => {
    const vecchio = new DatabaseSync(':memory:');
    vecchio.exec(`CREATE TABLE uso (codice TEXT NOT NULL, giorno TEXT NOT NULL, frasi INTEGER NOT NULL DEFAULT 0, costo_usd REAL NOT NULL DEFAULT 0, PRIMARY KEY (codice, giorno));`);
    const prep = (sql, v = []) => ({ bind: (...x) => prep(sql, x), run: async () => vecchio.prepare(sql).run(...v) });
    _rifaiTabelle();
    await preparaTabelle({ prepare: sql => prep(sql) });
    expect(vecchio.prepare(`PRAGMA table_info(uso)`).all().map(c => c.name)).toContain('costo_prev_usd');
    expect(vecchio.prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`).all().map(t => t.name)).toEqual(expect.arrayContaining(['frasi', 'tocchi', 'errori_app', 'segnalazioni']));
  });
  it('tocchi ed errori: il totale del giorno, rimandarlo non conta doppio', async () => {
    const g = oggi();
    await manda({ versione: '16/12', tocchi: { [g]: { fatto: 3, 'guida:lav-ripeti': 1 } }, errori: [{ giorno: g, messaggio: 'x is undefined', n: 2 }] });
    await manda({ versione: '16/12', tocchi: { [g]: { fatto: 5 } }, errori: [{ giorno: g, messaggio: 'x is undefined', n: 3 }] });
    expect(riga(`SELECT n FROM tocchi WHERE evento='fatto'`).n).toBe(5);
    expect(riga(`SELECT n FROM tocchi WHERE evento='guida:lav-ripeti'`).n).toBe(1);
    expect(riga(`SELECT n, codice FROM errori_app`)).toMatchObject({ n: 3, codice: marco.chi });
  });
  it('frasi: si aggiornano per id, il "sistemata" resta, quelle vecchie spariscono', async () => {
    await manda({ frasi: [{ id: 'f1', quando: Date.now(), testo: 'fatto il verde dai Bortolin', capito: 'Nuovo lavoro: Bortolin', esito: 'fatta' }] });
    await pannello('frase', { codice: marco.chi, id: 'f1', sistemata: true });
    await manda({ frasi: [{ id: 'f1', quando: Date.now(), testo: 'fatto il verde dai Bortolin', capito: 'Nuovo lavoro: Bortolin', esito: 'annullata' }] });
    expect(riga(`SELECT esito, sistemata FROM frasi WHERE id='f1'`)).toMatchObject({ esito: 'annullata', sistemata: 1 });
    env.DB._db.exec(`INSERT INTO frasi (codice, id, giorno, testo) VALUES ('${marco.chi}', 'vecchia', '${piuGiorni(oggi(), -61)}', 'x')`);
    await manda({});
    expect(riga(`SELECT COUNT(*) n FROM frasi`).n).toBe(1);
  });
  it('chi non è entrato non manda niente', async () => {
    expect((await manda({ tocchi: {} }, null)).status).toBe(401);
    expect((await chiedi('/misure', { corpo: { codice: 'PANDA42', dispositivo: 'tel-1', tocchi: {} } })).status).toBe(401);
  });
  it('segnalazioni: arrivano, si chiudono', async () => {
    await chiedi('/segnala', { corpo: { testo: 'Le ore di Martino non le trovo', versione: '16/12' }, intest: conGettone(marco) });
    let d = await (await pannello('dati')).json();
    expect(d.segnalazioni[0]).toMatchObject({ testo: 'Le ore di Martino non le trovo', stato: 'nuova', versione: '16/12', codice: marco.chi });
    await pannello('segnalazione', { id: d.segnalazioni[0].id, stato: 'risolta' });
    d = await (await pannello('dati')).json();
    expect(d.segnalazioni[0].stato).toBe('risolta');
  });
  it('il costo dei preventivi si tiene a parte', async () => {
    await parla('frase'); await parla('altro', { model: 'claude-sonnet-5-5' });
    const u = riga(`SELECT costo_usd, costo_prev_usd FROM uso`);
    expect(u.costo_prev_usd).toBeCloseTo(costoDollari({ input_tokens: 1000, output_tokens: 100 }, 'claude-sonnet-5-5'));
    expect(u.costo_usd).toBeGreaterThan(u.costo_prev_usd);
  });
});

// (16/12) Cloudflare accetta dal file del server solo funzioni e oggetti: un numero "esportato" lo fa partire male
import * as tutto from '../src/index.js';
it('il server esporta solo funzioni e oggetti (sennò Cloudflare non parte)', () => {
  for (const [k, v] of Object.entries(tutto)) expect([k, typeof v === 'function' || (typeof v === 'object' && v !== null)]).toEqual([k, true]);
});
