// (30/12) I difetti piccoli del server (revisione del 24/12, punti 8, 10, 11, 13, 14, 15 e 18): scadenza a fine mese,
// "Togli" un pagamento, sessioni che scadono, password del pannello, pulizia e indici, giorno di Roma, sveglie.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';
import server, { _rifaiTabelle, suonaSveglie } from '../src/index.js';
import { piuMesiIso } from '../src/admin.js';
import { fintoD1 } from './finto-d1.js';

let env, mandate;
const PW = 'password-di-prova';
const chiedi = (strada, corpo, gettone, metodo = 'POST', altre = {}) => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}), ...altre }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const pannello = async (strada, corpo, pw = PW, rete) => { const r = await chiedi('/pannello/api/admin/' + strada, corpo, pw, corpo ? 'POST' : 'GET', rete ? { 'CF-Connecting-IP': rete } : {}); return { stato: r.status, d: await r.json().catch(() => ({})) }; };
const sql = (q, ...v) => env.DB._db.prepare(q).run(...v);
const riga = (q, ...v) => env.DB._db.prepare(q).get(...v);
const righe = (q, ...v) => env.DB._db.prepare(q).all(...v);
const entra = async (email = 'marco@esempio.it', dispositivo = 'tel-1') => {
  await chiedi('/account/codice', { email });
  return (await (await chiedi('/account/entra', { email, codice: mandate.at(-1).codice, dispositivo })).json()).gettone;
};
const utente = () => riga('SELECT * FROM utenti');
const tra = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const adesso = giorno => vi.useFakeTimers({ toFake: ['Date'], now: new Date(giorno) });   // solo l'orologio: le attese restano vere

beforeEach(() => {
  _rifaiTabelle(); mandate = [];
  env = { DB: fintoD1(), SALE: 'sale-di-prova', PASSWORD_PANNELLO: PW, SBAGLI_PANNELLO: '10', SVEGLIE_MINUTO: '200', MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); } };
});
afterEach(() => { vi.useRealTimers(); });

describe('scadenza a fine mese', () => {
  it('ci si ferma all\'ultimo giorno del mese giusto', () => {
    expect(piuMesiIso('2027-01-31', 1)).toBe('2027-02-28');
    expect(piuMesiIso('2028-01-31', 1)).toBe('2028-02-29');   // anno bisestile
    expect(piuMesiIso('2028-02-29', 12)).toBe('2029-02-28');
    expect(piuMesiIso('2027-03-31', 1)).toBe('2027-04-30');
    expect(piuMesiIso('2027-08-31', 1)).toBe('2027-09-30');
    expect(piuMesiIso('2027-01-15', 1)).toBe('2027-02-15');   // un giorno qualsiasi non cambia
    expect(piuMesiIso('2027-11-30', 3)).toBe('2028-02-29');
    expect(piuMesiIso('2027-12-31', 12)).toBe('2028-12-31');
  });
  it('pagamento di 1 mese segnato il 31 gennaio: Pro fino a fine febbraio, non al 3 marzo', async () => {
    adesso('2027-01-31T10:00:00Z');
    await entra();
    const r = await pannello('pagamento', { utente: utente().id, importo: 10, mesi: 1 });
    expect(r.d.fino).toBe('2027-02-28');
    expect(utente().pro_fino).toBe('2027-02-28');
  });
});

describe('"Togli" un pagamento', () => {
  const paga = async (mesi = 12, importo = 99) => { await pannello('pagamento', { utente: utente().id, importo, mesi }); return riga('SELECT * FROM pagamenti_abb ORDER BY id DESC'); };
  const storia = () => righe('SELECT cosa, dettaglio FROM storia ORDER BY id').filter(s => s.dettaglio.startsWith('Tolto'));
  it('segnato per sbaglio a chi era in prova: torna in prova, e in Storia resta scritto', async () => {
    await entra();
    const prova = utente().prova_fino, p = await paga(12, 99);
    expect(utente()).toMatchObject({ piano: 'pro', pro_fino: p.fino });
    const r = await pannello('togli-pagamento', { id: p.id });
    expect(r.d).toMatchObject({ ok: true, cambiata: true, piano: 'prova', pro_fino: null });
    expect(utente()).toMatchObject({ piano: 'prova', pro_fino: null, pro_dal: null, prova_fino: prova });
    expect(riga('SELECT COUNT(*) n FROM pagamenti_abb').n).toBe(0);
    expect(storia()).toEqual([{ cosa: 'pagamento', dettaglio: 'Tolto il pagamento di 12 mesi (99,00 €): non è più Pro' }]);
    expect((await pannello('utenti')).d.utenti[0].piano).toBe('prova');
  });
  it('tolto l\'ultimo di due: la scadenza torna quella del pagamento di prima', async () => {
    await entra();
    const uno = await paga(1, 10), due = await paga(12, 99);
    expect(utente().pro_fino).toBe(due.fino);
    await pannello('togli-pagamento', { id: due.id });
    expect(utente()).toMatchObject({ piano: 'pro', pro_fino: uno.fino });
    expect(storia()[0].dettaglio).toBe(`Tolto il pagamento di 12 mesi (99,00 €): torna Pro fino al ${uno.fino.split('-').reverse().join('/')}`);
  });
  it('chi era Pro senza scadenza (messo a mano) ci torna, con la sua disdetta di prima', async () => {
    await entra();
    await pannello('utente', { id: utente().id, piano: 'pro' });
    const dal = utente().pro_dal, p = await paga(1, 10);
    await pannello('togli-pagamento', { id: p.id });
    expect(utente()).toMatchObject({ piano: 'pro', pro_fino: null, pro_dal: dal });
    expect(storia()[0].dettaglio).toContain('torna Pro senza scadenza');
  });
  it('se dopo c\'è un altro pagamento, o la data è stata cambiata a mano, la scadenza non si tocca (e la Storia lo dice)', async () => {
    await entra();
    const uno = await paga(1, 10), due = await paga(1, 10);
    const r = await pannello('togli-pagamento', { id: uno.id });
    expect(r.d).toEqual({ ok: true, cambiata: false });
    expect(utente()).toMatchObject({ piano: 'pro', pro_fino: due.fino });
    expect(storia()[0].dettaglio).toContain('la scadenza del Pro non è cambiata');
    await pannello('utente', { id: utente().id, pro_fino: '2030-01-01' });
    await pannello('togli-pagamento', { id: due.id });
    expect(utente()).toMatchObject({ piano: 'pro', pro_fino: '2030-01-01' });
    expect(storia().length).toBe(2);
  });
  it('i pagamenti segnati prima di oggi (senza il ricordo di com\'era): scadenza del pagamento di prima, o prova', async () => {
    await entra();
    const uno = await paga(1, 10), due = await paga(3, 30);
    sql('UPDATE pagamenti_abb SET prima = NULL');
    await pannello('togli-pagamento', { id: due.id });
    expect(utente()).toMatchObject({ piano: 'pro', pro_fino: uno.fino });
    await pannello('togli-pagamento', { id: uno.id });
    expect(utente()).toMatchObject({ piano: 'prova', pro_fino: null });
  });
  it('un pagamento che non c\'è: non succede niente', async () => {
    await entra();
    expect((await pannello('togli-pagamento', { id: 999 })).d).toEqual({ ok: true });
    expect(storia().length).toBe(0);
  });
  it('un database già pubblicato, senza la colonna nuova: se la aggiunge da solo e i pagamenti di prima restano', async () => {
    const db = fintoD1();
    db._db.exec(`CREATE TABLE pagamenti_abb (id INTEGER PRIMARY KEY AUTOINCREMENT, utente TEXT NOT NULL, quando TEXT NOT NULL, importo REAL NOT NULL DEFAULT 0, mesi INTEGER NOT NULL DEFAULT 1, fino TEXT, fonte TEXT NOT NULL DEFAULT 'manuale', nota TEXT NOT NULL DEFAULT '');
      INSERT INTO pagamenti_abb (utente, quando, importo, mesi, fino) VALUES ('vecchio', '2026-12-20T10:00:00Z', 10, 1, '2027-01-20')`);
    env.DB = db;
    await entra();
    expect(righe('PRAGMA table_info(pagamenti_abb)').map(c => c.name)).toContain('prima');
    expect(riga('SELECT * FROM pagamenti_abb')).toMatchObject({ utente: 'vecchio', fino: '2027-01-20', prima: null });
    const p = await paga(1, 10);
    expect(JSON.parse(p.prima)).toMatchObject({ piano: 'prova', pro_fino: null });
  });
});

describe('le sessioni scadono', () => {
  const io = g => chiedi('/account/io', null, g, 'GET');
  const giorniFa = n => new Date(Date.now() - n * 864e5).toISOString();
  it('ferma da più di 90 giorni: deve rientrare (e la sessione si butta); a 89 giorni vale ancora', async () => {
    const g = await entra();
    sql('UPDATE sessioni SET ultimo_uso = ?', giorniFa(89));
    expect((await io(g)).status).toBe(200);
    sql('UPDATE sessioni SET ultimo_uso = ?', giorniFa(91));
    const r = await io(g);
    expect(r.status).toBe(401);
    expect((await r.json()).motivo).toBe('non_entrato');
    expect(riga('SELECT COUNT(*) n FROM sessioni').n).toBe(0);
    expect((await chiedi('/account/copia', { dati: 'x', lavori: 1, clienti: 1, dispositivo: 'tel-1' }, g)).status).toBe(401);
  });
  it('le sessioni di prima, senza la data dell\'ultimo uso, non vengono buttate fuori: contano da oggi', async () => {
    const g = await entra();
    for (const vuoto of [null, '']) {
      sql('UPDATE sessioni SET ultimo_uso = ?', vuoto);
      expect((await io(g)).status).toBe(200);
      expect(riga('SELECT ultimo_uso FROM sessioni').ultimo_uso.slice(0, 10)).toBe(new Date().toISOString().slice(0, 10));
    }
  });
  it('l\'ultimo uso si segna da ogni strada, ma una volta sola al giorno', async () => {
    const g = await entra(), ieri = giorniFa(1);
    sql('UPDATE sessioni SET ultimo_uso = ?', ieri);
    await chiedi('/account/copia?solo=info', null, g, 'GET');   // non solo /account/io
    const primo = riga('SELECT ultimo_uso FROM sessioni').ultimo_uso;
    expect(primo > ieri).toBe(true);
    const stamattina = new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z';
    sql('UPDATE sessioni SET ultimo_uso = ?', stamattina);
    await io(g); await io(g);
    expect(riga('SELECT ultimo_uso FROM sessioni').ultimo_uso).toBe(stamattina);   // già segnato oggi: non si riscrive
  });
});

describe('password del pannello: dopo 10 sbagli in un\'ora ci si ferma', () => {
  it('10 sbagliate, poi nemmeno quella giusta passa; da un altro indirizzo di rete sì', async () => {
    const sbagli = await Promise.all(Array.from({ length: 10 }, (_, i) => pannello('utenti', null, 'sbagliata-numero-' + i, '1.1.1.1')));
    expect(sbagli.map(r => r.stato)).toEqual(Array(10).fill(401));
    const r = await pannello('utenti', null, PW, '1.1.1.1');
    expect(r.stato).toBe(429);
    expect(r.d.motivo).toBe('troppi_tentativi');
    expect((await pannello('utenti', null, PW, '2.2.2.2')).stato).toBe(200);
  });
  it('trenta sbagliate mandate insieme: solo le prime 10 vengono guardate', async () => {
    const stati = (await Promise.all(Array.from({ length: 30 }, () => pannello('utenti', null, 'sbagliata-di-sicuro', '3.3.3.3')))).map(r => r.stato);
    expect(stati.filter(s => s === 401).length).toBe(10);
    expect(stati.filter(s => s === 429).length).toBe(20);
  });
  it('gli accessi giusti non contano come sbagli', async () => {
    for (let i = 0; i < 25; i++) expect((await pannello('utenti', null, PW, '4.4.4.4')).stato).toBe(200);
    expect(riga("SELECT COALESCE(SUM(n), 0) n FROM tentativi WHERE chi LIKE 'p:%'").n).toBe(0);
    // 9 sbagli e poi quella giusta: passa ancora
    await Promise.all(Array.from({ length: 9 }, () => pannello('utenti', null, 'sbagliata-di-sicuro', '4.4.4.4')));
    expect((await pannello('utenti', null, PW, '4.4.4.4')).stato).toBe(200);
  });
  it('l\'ora dopo si riparte da zero', async () => {
    adesso('2027-03-10T10:05:00Z');
    await Promise.all(Array.from({ length: 12 }, () => pannello('utenti', null, 'sbagliata-di-sicuro', '5.5.5.5')));
    expect((await pannello('utenti', null, PW, '5.5.5.5')).stato).toBe(429);
    vi.setSystemTime(new Date('2027-03-10T11:00:30Z'));
    expect((await pannello('utenti', null, PW, '5.5.5.5')).stato).toBe(200);
  });
  it('i codici sbagliati per entrare nell\'app non chiudono il pannello (conti separati)', async () => {
    for (let i = 0; i < 12; i++) await chiedi('/account/entra', { email: 'marco@esempio.it', codice: '000000' });
    expect((await pannello('utenti')).stato).toBe(200);
  });
});

describe('pulizia e indici', () => {
  it('/misure butta i tentativi più vecchi di un giorno e (1/1) gli errori dell’app più vecchi di 90 giorni; tocchi, azioni, uso e storia restano', async () => {
    const g = await entra(), chi = 'u:' + utente().id, ora = n => new Date(Date.now() - n * 3600000).toISOString().slice(0, 13);
    sql('INSERT INTO tentativi (chi, ora, n) VALUES (?, ?, 5), (?, ?, 3), (?, ?, 1)', 'vecchio', ora(49), 'ieri', ora(25), 'adesso', ora(1));
    sql("INSERT INTO tocchi (codice, giorno, evento, n) VALUES (?, '2025-01-01', 'fatto', 4)", chi);
    sql("INSERT INTO azioni (codice, giorno, azione, n) VALUES (?, '2025-01-01', 'pagamento', 2)", chi);
    sql("INSERT INTO uso (codice, giorno, frasi) VALUES (?, '2025-01-01', 7)", chi);
    await chiedi('/misure', { errori: [] }, g);
    sql("INSERT INTO errori_app (codice, giorno, messaggio, n) VALUES (?, '2025-01-01', 'boh', 1)", chi);
    expect((await chiedi('/misure', {}, g)).status).toBe(200);
    expect(righe("SELECT chi FROM tentativi WHERE chi NOT LIKE 'm:%'").map(r => r.chi)).toEqual(['adesso']);   // 'm:' = il conta-richieste di /misure
    for (const t of ['tocchi', 'azioni', 'uso']) expect(riga(`SELECT COUNT(*) n FROM ${t} WHERE giorno = '2025-01-01'`).n).toBe(1);
    expect(riga("SELECT COUNT(*) n FROM errori_app WHERE giorno = '2025-01-01'").n).toBe(0);   // (1/1, controllo generale) prima restavano per sempre
    expect(riga('SELECT COUNT(*) n FROM storia').n).toBeGreaterThan(0);
  });
  it('gli indici nuovi ci sono e il database li usa (niente più lettura di tutta la tabella)', async () => {
    await entra();
    const piano = q => righe('EXPLAIN QUERY PLAN ' + q).map(r => r.detail).join(' | ');
    expect(piano("DELETE FROM sessioni WHERE utente = 'x'")).toContain('sessioni_utente');
    expect(piano("SELECT * FROM utenti WHERE google = 'x'")).toContain('utenti_google');
    expect(piano("SELECT quando, cosa FROM storia WHERE utente = 'x' ORDER BY id DESC LIMIT 200")).toContain('storia_utente');
    expect(piano("SELECT quando FROM pagamenti_abb WHERE utente = 'x' ORDER BY quando DESC LIMIT 36")).toContain('pagamenti_abb_utente');
    expect(piano('SELECT endpoint FROM sveglie WHERE quando <= 5 AND quando > 1 GROUP BY endpoint ORDER BY MIN(quando) LIMIT 200')).toContain('sveglie_quando');
  });
  it('un database già pieno: gli indici si aggiungono da soli e i dati restano', async () => {
    await entra();
    for (const i of ['sessioni_utente', 'utenti_google', 'storia_utente', 'pagamenti_abb_utente']) env.DB._db.exec('DROP INDEX ' + i);
    const pieno = env.DB._db, g2 = fintoD1();
    env.DB = { ...g2, prepare: sql => { const p = (s, v = []) => ({ bind: (...x) => p(s, x), first: async () => pieno.prepare(s).get(...v) ?? null, all: async () => ({ results: pieno.prepare(s).all(...v) }), run: async () => { pieno.prepare(s).run(...v); return { success: true }; } }); return p(sql); },
      batch: async l => { for (const x of l) await x.run(); }, _db: pieno };   // un "env.DB" nuovo sullo stesso database: come un server appena riavviato
    expect((await pannello('utenti')).d.utenti.length).toBe(1);
    expect(righe("SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'").map(r => r.name)).toEqual(expect.arrayContaining(['sessioni_utente', 'utenti_google', 'storia_utente', 'pagamenti_abb_utente']));
  });
});

describe('il giorno è quello di Roma dappertutto', () => {
  it('mezz\'ora dopo mezzanotte (ora italiana) la prova scaduta ieri è finita anche per l\'app, non solo per Parla', async () => {
    adesso('2027-01-10T12:00:00Z');
    const g = await entra();
    sql("UPDATE utenti SET prova_fino = '2027-01-10'");
    expect((await (await chiedi('/account/io', null, g, 'GET')).json()).piano.tipo).toBe('prova');
    vi.setSystemTime(new Date('2027-01-10T23:30:00Z'));   // a Roma è già l'11 gennaio, 00:30
    expect((await (await chiedi('/account/io', null, g, 'GET')).json()).piano).toMatchObject({ tipo: 'finita', giorni: -1 });
    expect((await (await chiedi('/account/abbonamento', null, g, 'GET')).json()).piano.tipo).toBe('finita');
    // (30/12) nel gratis ci sono 5 frasi al giorno: con quelle di oggi (giorno di Roma) già dette, Parla dice di no
    sql("INSERT INTO uso (codice, giorno, frasi) SELECT 'u:' || id, '2027-01-11', 5 FROM utenti");
    expect((await chiedi('/v1/messages', { model: 'claude-haiku-5-5', messages: [{ role: 'user', content: 'ciao' }] }, g, 'POST', { 'X-Tipo': 'frase' })).status).toBe(403);
  });
  it('anche la disdetta guarda il giorno di Roma: il Pro scaduto ieri non si può più disdire', async () => {
    adesso('2027-07-10T22:30:00Z');   // d'estate: a Roma è l'11 luglio, 00:30
    const g = await entra();
    sql("UPDATE utenti SET piano = 'pro', pro_fino = '2027-07-10'");
    expect((await chiedi('/account/disdici', {}, g)).status).toBe(400);
    sql("UPDATE utenti SET pro_fino = '2027-07-11'");
    expect((await chiedi('/account/disdici', {}, g)).status).toBe(200);
  });
});

describe('sveglie: limite per indirizzo di rete, e partono a gruppi', () => {
  const EP = n => 'https://fcm.googleapis.com/fcm/send/telefono-' + n;
  const manda = (n, rete) => chiedi('/sveglie', { endpoint: EP(n), dispositivo: 'tel', quando: [Date.now() + 3600000] }, null, 'POST', { 'CF-Connecting-IP': rete });
  beforeEach(() => {
    const jwk = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    env.VAPID_JWK = JSON.stringify(jwk);
    env.VAPID_PUBBLICA = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]).toString('base64url');
  });
  // tante sveglie dovute, scritte dritte nel database: "quando" cresce col numero, così si vede chi parte prima
  const riempi = (quante, t) => { for (let i = 0; i < quante; i++) sql('INSERT INTO sveglie (endpoint, quando) VALUES (?, ?)', i % 10 === 0 ? 'https://web.push.apple.com/telefono-' + i : EP(i), t - 600000 + i * 1000); };

  it('60 richieste in un\'ora passano, la 61ª no; da un altro indirizzo sì; le sveglie già scritte restano', async () => {
    for (let i = 0; i < 60; i++) expect((await manda(i % 3, '9.9.9.9')).status).toBe(200);
    const r = await manda(7, '9.9.9.9');
    expect(r.status).toBe(429);
    expect((await r.json()).motivo).toBe('troppe');
    expect(riga('SELECT COUNT(DISTINCT endpoint) n FROM sveglie').n).toBe(3);
    expect((await manda(7, '8.8.8.8')).status).toBe(200);
  });
  it('il limite si può cambiare (SVEGLIE_ORA), e gli indirizzi non validi non contano', async () => {
    env.SVEGLIE_ORA = '2';
    for (let i = 0; i < 5; i++) expect((await chiedi('/sveglie', { endpoint: 'https://cattivo.example.com/x', quando: [] }, null, 'POST', { 'CF-Connecting-IP': '7.7.7.7' })).status).toBe(400);
    expect((await manda(1, '7.7.7.7')).status).toBe(200);
    expect((await manda(1, '7.7.7.7')).status).toBe(200);
    expect((await manda(1, '7.7.7.7')).status).toBe(429);
  });
  it('250 da svegliare: ne partono 200 a gruppi (mai più di 6 insieme), prima le più vecchie; le altre 50 il minuto dopo', async () => {
    const t = Date.now();
    riempi(250, t);
    let aperte = 0, massimo = 0; const chiamate = [];
    globalThis.fetch = vi.fn(async (url, opz) => { chiamate.push({ url, firma: opz.headers.Authorization }); massimo = Math.max(massimo, ++aperte); await new Promise(r => setTimeout(r, 1)); aperte--; return new Response('', { status: 201 }); });
    expect(await suonaSveglie(env, t)).toBe(200);
    expect(chiamate.length).toBe(200);
    expect(massimo).toBeGreaterThan(1);
    expect(massimo).toBeLessThanOrEqual(6);
    expect(new Set(chiamate.map(c => c.url)).size).toBe(200);
    expect(chiamate.some(c => c.url === EP(249))).toBe(false);   // le ultime arrivate aspettano
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(50);
    // una firma per servizio push (Google, Apple), non una per telefono
    expect(new Set(chiamate.map(c => c.firma)).size).toBe(2);
    expect(await suonaSveglie(env, t + 60000)).toBe(50);
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(0);
  });
  it('il tetto al minuto si può cambiare (SVEGLIE_MINUTO)', async () => {
    const t = Date.now();
    riempi(30, t); env.SVEGLIE_MINUTO = '12';
    globalThis.fetch = vi.fn(async () => new Response('', { status: 201 }));
    expect(await suonaSveglie(env, t)).toBe(12);
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(18);
  });
  it('finite le chiamate che Cloudflare concede per un giro: ci si ferma, e quelle non partite restano per il minuto dopo', async () => {
    const t = Date.now();
    riempi(100, t);
    let n = 0;
    globalThis.fetch = vi.fn(async () => { if (++n > 50) throw new Error('Too many subrequests.'); return new Response('', { status: 201 }); });
    expect(await suonaSveglie(env, t)).toBe(50);
    expect(n).toBeLessThanOrEqual(54);   // si ferma al gruppo in cui è finita, non le prova tutte
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(50);
    globalThis.fetch = vi.fn(async () => new Response('', { status: 201 }));
    expect(await suonaSveglie(env, t + 60000)).toBe(50);
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(0);
  });
  it('in un gruppo: chi è sparito (410) si dimentica, chi dà errore non si riprova, gli altri vanno', async () => {
    const t = Date.now();
    for (const n of [1, 2, 3]) { sql('INSERT INTO sveglie (endpoint, quando) VALUES (?, ?), (?, ?)', EP(n), t - 1000, EP(n), t + 3600000); sql('INSERT INTO iscritti (endpoint) VALUES (?)', EP(n)); }
    globalThis.fetch = vi.fn(async url => { if (url === EP(2)) return new Response('', { status: 410 }); if (url === EP(3)) throw new Error('rete giù'); return new Response('', { status: 201 }); });
    expect(await suonaSveglie(env, t)).toBe(1);
    expect(righe('SELECT endpoint FROM sveglie ORDER BY endpoint').map(r => r.endpoint)).toEqual([EP(1), EP(3)]);   // restano solo quelle di dopo
    expect(righe('SELECT endpoint FROM iscritti ORDER BY endpoint').map(r => r.endpoint)).toEqual([EP(1), EP(3)]);
  });
});
