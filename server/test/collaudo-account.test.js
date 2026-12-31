// (31/12) COLLAUDO OSTILE di account, prova, limiti, sessioni, copia online, eliminazione.
// (31/12 sera) I buchi corretti hanno il nome 'CHIUSO:' e ora provano che il buco NON c'è più. 'RESTA:' = non si può chiudere del tutto.
// Ogni prova PASSA descrivendo il comportamento di OGGI. Dove c'è scritto "// BUCO:" il comportamento di oggi è un problema.
// Niente internet: Google e l'assistente sono finti.
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import server, { oggi } from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

const CLIENTE = 'la-nostra-app.apps.googleusercontent.com';
let env, chiave, pubblica, versoGoogle, versoAI, usoFinto, attesaAI;
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
async function foglio(dati = {}) {
  const corpo = b64({ alg: 'RS256', kid: dati._kid || 'chiave-1', typ: 'JWT' }) + '.' + b64({ iss: 'https://accounts.google.com', aud: CLIENTE, sub: '1', email: 'a@gmail.com',
    email_verified: true, given_name: 'A', exp: Math.floor(Date.now() / 1000) + 600, ...dati });
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chiave, new TextEncoder().encode(corpo));
  return corpo + '.' + Buffer.from(firma).toString('base64url');
}
const chiedi = (strada, corpo, gettone, metodo = 'POST', intest = {}) => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}), ...intest }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const riga = (sql, ...v) => env.DB._db.prepare(sql).get(...v);
const fai = (sql, ...v) => env.DB._db.prepare(sql).run(...v);
// Entra con Google una persona (sub = il suo numero su Google). dispositivo undefined = non mandato.
async function entra(sub, dispositivo) {
  const r = await chiedi('/account/google', { credenziale: await foglio({ sub: String(sub), email: 'p' + sub + '@gmail.com' }), ...(dispositivo === undefined ? {} : { dispositivo }) });
  const d = await r.json();
  const u = riga('SELECT * FROM utenti WHERE google = ?', String(sub));
  return { gettone: d.gettone, nuovo: d.nuovo, id: u.id, chi: 'u:' + u.id, stato: r.status };
}
const utente = p => riga('SELECT * FROM utenti WHERE id = ?', p.id);
const parla = (p, tipo = 'frase', corpo = {}) => chiedi('/v1/messages', { model: 'claude-haiku-5-5', max_tokens: 100, messages: [{ role: 'user', content: 'x' }], ...corpo }, p.gettone, 'POST', { 'X-Tipo': tipo });
const copia = (p, corpo) => chiedi('/account/copia', { dati: 'DATI', lavori: 1, clienti: 1, cose: 2, dispositivo: 'tel-di-prova-1', ...corpo }, p.gettone);
const SEGUITO = { messages: [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'a', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'ok' }] }] };
const ieri = () => new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
const fraGiorni = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

beforeAll(async () => {
  const a = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  chiave = a.privateKey;
  pubblica = { ...(await crypto.subtle.exportKey('jwk', a.publicKey)), kid: 'chiave-1', use: 'sig' };
});
beforeEach(() => {
  versoGoogle = 0; versoAI = []; usoFinto = { input_tokens: 1000, output_tokens: 100 }; attesaAI = null;
  env = { DB: fintoD1(), SALE: 'sale-di-prova', GOOGLE_CLIENT_ID: CLIENTE, ANTHROPIC_KEY: 'finta' };
  globalThis.fetch = vi.fn(async (url, opz) => {
    if (String(url).includes('googleapis.com')) { versoGoogle++; return new Response(JSON.stringify({ keys: [pubblica] }), { status: 200 }); }
    const corpo = JSON.parse(opz.body); versoAI.push(corpo);
    if (attesaAI) await attesaAI;
    // come l'assistente vero: max_tokens sotto 1 è una richiesta sbagliata
    if (!(corpo.max_tokens >= 1)) return new Response(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error' } }), { status: 400 });
    return new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: usoFinto }), { status: 200 });
  });
});

describe('PROVA: può ripartire?', () => {
  it('a posto: stesso Google, esce e rientra (anche da un altro telefono) → stessa fine prova', async () => {
    const a = await entra(1, 'telefono-uno-aaaa'), fine = utente(a).prova_fino;
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    const b = await entra(1, 'telefono-due-bbbb');
    expect(b.nuovo).toBe(false);
    expect(utente(b).prova_fino).toBe(ieri());
    expect(fine > oggi()).toBe(true);
  });
  it('a posto: elimina e rientra → la prova finita resta finita, e i conti dell\'assistente tornano', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    await parla(a);
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    expect((await chiedi('/account/elimina', {}, a.gettone)).status).toBe(200);
    expect((await chiedi('/account/io', null, a.gettone, 'GET')).status).toBe(401);   // il gettone vecchio è morto
    const b = await entra(1, 'telefono-nuovo-cccc');
    expect(b.nuovo).toBe(true);
    expect(utente(b).prova_fino).toBe(ieri());
    expect(riga('SELECT frasi FROM uso WHERE codice = ?', b.chi).frasi).toBe(1);
    expect((await parla(b)).status).toBe(403);
  });
  it('a posto: Google nuovo sullo STESSO telefono (stesso nome) → prende la fine prova del primo', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE passati SET prova_fino = ?', ieri());
    const b = await entra(2, 'telefono-uno-aaaa');
    expect(utente(b).prova_fino).toBe(ieri());
    expect((await parla(b)).status).toBe(403);
    expect(a.nuovo).toBe(true);
  });

  // BUCO: il "telefono" è solo una scritta che manda l'app. Senza scritta (o con una nuova: basta cancellare i dati del sito,
  // una finestra in incognito, un altro browser) un Google nuovo ha 30 giorni nuovi. Prova infinita = un Gmail nuovo al mese.
  it('RESTA: Google nuovo SENZA nome del telefono (o con un nome inventato) → prova nuova di 30 giorni', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id); fai('UPDATE passati SET prova_fino = ?', ieri());
    const b = await entra(2);                       // niente dispositivo
    const c = await entra(3, 'inventato-' + Math.random());   // dispositivo a caso
    const d = await entra(4, 'corto');              // meno di 8 lettere: non conta
    for (const p of [b, c, d]) { expect(utente(p).prova_fino > fraGiorni(27)).toBe(true); expect((await parla(p)).status).toBe(200); }
  });
  it('CHIUSO (freno): dalla stessa rete nascono al massimo 5 account nuovi all\'ora; chi esiste già entra sempre', async () => {
    for (let i = 1; i <= 5; i++) expect((await entra(i)).stato).toBe(200);
    const r = await chiedi('/account/google', { credenziale: await foglio({ sub: '6', email: 'p6@gmail.com' }) });
    expect(r.status).toBe(429); expect((await r.json()).motivo).toBe('troppe_iscrizioni');
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(5);
    expect((await entra(1)).stato).toBe(200);
  });

  // BUCO: i conti (5 frasi al giorno, 2 preventivi al mese) stanno sull'account. Durante i 30 giorni, sullo stesso telefono,
  // ogni Google in più porta altre 5 frasi al giorno e altri 2 preventivi: la fine prova è la stessa ma i limiti si moltiplicano.
  it('CHIUSO: stesso telefono, due Google durante la prova → le 5 frasi e i 2 preventivi sono del telefono, non a testa', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    for (let i = 0; i < 5; i++) expect((await parla(a)).status).toBe(200);
    expect((await parla(a)).status).toBe(403);
    const b = await entra(2, 'telefono-uno-aaaa');
    expect(utente(b).prova_fino).toBe(utente(a).prova_fino);
    const r = await parla(b); expect(r.status).toBe(403); expect((await r.json()).motivo).toBe('frasi_gratis');
    expect(riga('SELECT COALESCE(SUM(frasi), 0) AS n FROM uso WHERE codice = ?', b.chi).n).toBe(0);   // la frase rifiutata non resta contata
    for (let i = 0; i < 2; i++) expect((await parla(b, 'preventivo', { model: 'claude-sonnet-5-5' })).status).toBe(200);
    const c = await entra(3, 'telefono-uno-aaaa');
    expect((await parla(c, 'preventivo', { model: 'claude-sonnet-5-5' })).status).toBe(403);
    // un altro telefono non c'entra
    const d = await entra(4, 'telefono-due-bbbb'); expect((await parla(d)).status).toBe(200);
  });

  // BUCO (piccolo): se il telefono non riesce a usare la sua memoria l'app manda sempre "senza-memoria" (05c-chiamate-assistente.js).
  // Per il server sono tutti lo stesso telefono: il secondo che arriva così eredita la prova (magari già finita) del primo.
  it('CHIUSO: due persone diverse col nome "senza-memoria" → ognuna ha la sua prova', async () => {
    await entra(1, 'senza-memoria');
    fai('UPDATE passati SET prova_fino = ?', ieri());
    const b = await entra(2, 'senza-memoria');
    expect(utente(b).prova_fino > fraGiorni(27)).toBe(true);
  });
});

describe('PROVA legata ai DATI (seme)', () => {
  it('a posto: copia → Google nuovo e telefono nuovo → rimette gli stessi dati → la prova NON riparte', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    await copia(a, { seme: 'semesemeseme1234' });
    const b = await entra(2, 'telefono-due-bbbb');
    expect((await parla(b)).status).toBe(200);
    await copia(b, { seme: 'semesemeseme1234', dispositivo: 'telefono-due-bbbb' });
    expect(utente(b).prova_fino).toBe(ieri());
    expect((await parla(b)).status).toBe(403);
  });
  it('a posto: non si può SABOTARE la prova di un altro col suo seme: vale la data di chi l\'ha portato per primo', async () => {
    const vittima = await entra(1, 'telefono-uno-aaaa'), fine = utente(vittima).prova_fino;
    await copia(vittima, { seme: 'seme-della-vittima' });
    const furbo = await entra(2, 'telefono-due-bbbb');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), furbo.id);   // il furbo ha la prova finita
    await copia(furbo, { seme: 'seme-della-vittima', dispositivo: 'telefono-due-bbbb' });
    await copia(vittima, { seme: 'seme-della-vittima' });
    expect(utente(vittima).prova_fino).toBe(fine);
    expect((await parla(vittima)).status).toBe(200);
  });
  // BUCO (stretto): se il furbo conosce il seme PRIMA che la vittima faccia la sua prima copia online (per esempio le ha passato lui
  // un file di copia "con i lavori già pronti"), la vittima eredita la prova finita del furbo alla prima copia.
  it('BUCO: seme registrato prima da uno con la prova finita → chi lo porta dopo perde la prova alla prima copia', async () => {
    const furbo = await entra(2, 'telefono-due-bbbb');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), furbo.id);
    await copia(furbo, { seme: 'seme-regalato-1234', dispositivo: 'telefono-due-bbbb' });
    const vittima = await entra(1, 'telefono-uno-aaaa');
    await copia(vittima, { seme: 'seme-regalato-1234' });
    expect(utente(vittima).prova_fino).toBe(ieri());
  });
  // BUCO: il seme lo manda l'app solo dentro POST /account/copia. Chi manda la copia senza seme, con un seme corto o con uno
  // nuovo ogni volta (richiesta fatta a mano, non serve toccare il file) tiene la prova nuova. Limite simile a quello già noto del file.
  it('BUCO: copia senza seme / seme corto / seme lunghissimo diverso → nessun legame, la prova resta nuova', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    await copia(a, { seme: 'semesemeseme1234' });
    const b = await entra(2, 'telefono-due-bbbb'), fine = utente(b).prova_fino;
    expect((await copia(b, { dispositivo: 'telefono-due-bbbb' })).status).toBe(200);
    expect((await copia(b, { seme: 'corto', dispositivo: 'telefono-due-bbbb' })).status).toBe(200);
    expect((await copia(b, { seme: { a: 1 }, dispositivo: 'telefono-due-bbbb' })).status).toBe(200);
    expect((await copia(b, { seme: 'z'.repeat(5000), dispositivo: 'telefono-due-bbbb' })).status).toBe(200);
    expect(utente(b).prova_fino).toBe(fine);
  });
  it('a posto: una prova allungata dal titolare non viene riaccorciata dalle copie dopo', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    await copia(a, { seme: 'semesemeseme1234' });
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', fraGiorni(90), a.id);
    await copia(a, { seme: 'semesemeseme1234' });
    expect(utente(a).prova_fino).toBe(fraGiorni(90));
  });
});

describe('LIMITI della prova e soldi di API', () => {
  it('a posto: prova finita → 403 prova_finita per frasi, giri e preventivi, e l\'assistente non viene chiamato', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    for (const [t, c] of [['frase', {}], ['giro', {}], ['altro', {}], ['preventivo', { model: 'claude-sonnet-5-5' }]]) {
      const r = await parla(a, t, c); expect(r.status).toBe(403); expect((await r.json()).motivo).toBe('prova_finita');
    }
    expect(versoAI.length).toBe(0);
  });
  it('a posto: l\'ultimo giorno di prova vale ancora, il giorno dopo no', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', oggi(), a.id);
    expect((await parla(a)).status).toBe(200);
  });
  it('a posto: 20 frasi mandate INSIEME in prova → non ne passano più di 5; 10 preventivi insieme → non più di 2', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    const r = await Promise.all(Array.from({ length: 20 }, () => parla(a)));
    expect(r.filter(x => x.status === 200).length).toBeLessThanOrEqual(5);
    const p = await Promise.all(Array.from({ length: 10 }, () => parla(a, 'preventivo', { model: 'claude-sonnet-5-5' })));
    expect(p.filter(x => x.status === 200).length).toBeLessThanOrEqual(2);
    expect(riga('SELECT frasi, preventivi FROM uso WHERE codice = ?', a.chi).frasi).toBeLessThanOrEqual(5);
  });

  // BUCO: "frase" lo decide l'intestazione X-Tipo, che manda il telefono. Chi non scrive "frase" non consuma le 5 frasi:
  // in prova passano 30 chiamate al giorno (GRATIS.frasi_giorno * 6), ognuna grande fino a 200.000 caratteri.
  it('CHIUSO: in prova, cambiare X-Tipo non serve: passano 5 frasi, non 30', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    let passate = 0;
    for (let i = 0; i < 40; i++) if ((await parla(a, 'giro')).status === 200) passate++;
    expect(passate).toBe(5);
    expect(riga('SELECT frasi, chiamate FROM uso WHERE codice = ?', a.chi)).toMatchObject({ frasi: 5, chiamate: 5 });
    // il seguito VERO di una frase (porta il risultato di un attrezzo) non è una frase nuova
    const b = await entra(2, 'telefono-due-bbbb');
    expect((await parla(b)).status).toBe(200); expect((await parla(b, 'giro', SEGUITO)).status).toBe(200);
    expect(riga('SELECT frasi, chiamate FROM uso WHERE codice = ?', b.chi)).toMatchObject({ frasi: 1, chiamate: 2 });
  });
  // BUCO: lo stesso per il Pro: le 4.500 frasi al mese si contano solo se X-Tipo è "frase". Senza, il tetto del mese non esiste
  // (restano il tetto di sicurezza al giorno e quello in euro).
  it('CHIUSO: Pro con 2 frasi al mese: finite le frasi, con X-Tipo "giro" NON continua', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai("UPDATE utenti SET piano = 'pro', pro_fino = ?, frasi_mese = 2 WHERE id = ?", fraGiorni(20), a.id);
    expect((await parla(a)).status).toBe(200); expect((await parla(a)).status).toBe(200);
    expect((await parla(a)).status).toBe(429);
    for (let i = 0; i < 3; i++) expect((await parla(a, 'giro')).status).toBe(429);
  });

  // BUCO (ALTO): max_tokens negativo. Il server fa Math.min(max_tokens, 8000) ma non mette un minimo: con -1e300 la "spesa stimata"
  // è un numero negativo enorme. Sommato e poi tolto dalla riga di oggi, per come sono fatti i numeri con la virgola,
  // CANCELLA tutta la spesa già segnata oggi per quella persona. Una richiesta così a fine giornata e il tetto in euro
  // (2 € in prova, 5 € Pro) non scatta mai, e la sua spesa sparisce anche dal tetto di tutti (30 €) e da quello delle prove (10 €).
  it('CHIUSO: una richiesta con max_tokens = -1e300 non tocca la spesa di oggi: il tetto in euro resta', async () => {
    env.TETTO_PERSONA_PROVA_EURO = '0.01';
    usoFinto = { input_tokens: 200000, output_tokens: 8000 };   // 0,024 $ a chiamata
    const a = await entra(1, 'telefono-uno-aaaa');
    expect((await parla(a, 'giro')).status).toBe(200);
    const spesa = riga('SELECT costo_usd FROM uso WHERE codice = ?', a.chi).costo_usd; expect(spesa).toBeGreaterThan(0.02);
    const fermo = await parla(a, 'giro'); expect(fermo.status).toBe(429); expect((await fermo.json()).motivo).toBe('tetto_persona');
    for (const m of [-1e300, -1, 0, 0.2, 'x', null]) expect((await parla(a, 'giro', { max_tokens: m })).status).toBe(429);   // fermo come prima
    expect(riga('SELECT costo_usd FROM uso WHERE codice = ?', a.chi).costo_usd).toBeCloseTo(spesa, 9);
    expect(versoAI.every(c => c.max_tokens >= 1 && Number.isInteger(c.max_tokens))).toBe(true);
  });
  // BUCO: e mentre quella richiesta è in volo, la somma di TUTTI è negativa: anche gli altri passano sopra il tetto di tutti.
  it('CHIUSO: una richiesta negativa in volo non abbassa la somma di tutti: il tetto di tutti (TETTO_MESE_EURO) ferma', async () => {
    env.TETTO_MESE_EURO = '0.01'; env.TETTO_PROVE_EURO = '0.01';
    usoFinto = { input_tokens: 200000, output_tokens: 8000 };
    const a = await entra(1, 'telefono-uno-aaaa'), b = await entra(2, 'telefono-due-bbbb');
    expect((await parla(a, 'giro')).status).toBe(200);
    expect((await parla(b, 'giro')).status).toBe(429);   // tetto di tutti raggiunto
    let via; attesaAI = new Promise(r => { via = r; });
    const lenta = parla(a, 'giro', { max_tokens: -1e300 });
    await new Promise(r => setTimeout(r, 30));
    attesaAI = null;
    expect((await parla(b, 'giro')).status).toBe(429);   // fermo: la somma di tutti non scende
    via(); await lenta;
  });
  it('a posto (confronto): senza trucchi il tetto in euro della persona ferma, e una richiesta rifiutata non lascia spesa', async () => {
    env.TETTO_PERSONA_PROVA_EURO = '0.01';
    usoFinto = { input_tokens: 200000, output_tokens: 8000 };
    const a = await entra(1, 'telefono-uno-aaaa');
    await parla(a, 'giro');
    const prima = riga('SELECT costo_usd, chiamate FROM uso WHERE codice = ?', a.chi);
    for (let i = 0; i < 5; i++) expect((await parla(a, 'giro')).status).toBe(429);
    expect(riga('SELECT costo_usd, chiamate FROM uso WHERE codice = ?', a.chi)).toMatchObject({ chiamate: prima.chiamate });
    expect(riga('SELECT costo_usd FROM uso WHERE codice = ?', a.chi).costo_usd).toBeCloseTo(prima.costo_usd, 9);
  });

  // BUCO: il tetto di tutte le prove (10 € al mese) si riempie con pochi account finti (ognuno fino a 2 €, e ogni Google nuovo
  // senza nome del telefono è una prova nuova): a quel punto l'assistente è spento per TUTTI quelli in prova, fino a fine mese.
  it('BUCO: due account di prova del furbo riempiono il tetto delle prove → un nuovo iscritto onesto trova l\'assistente spento', async () => {
    env.TETTO_PERSONA_PROVA_EURO = '0.03'; env.TETTO_PROVE_EURO = '0.04';
    usoFinto = { input_tokens: 200000, output_tokens: 8000 };   // 0,024 $ = 0,0206 €
    const f1 = await entra(1), f2 = await entra(2);
    expect((await parla(f1, 'giro')).status).toBe(200);
    expect((await parla(f2, 'giro')).status).toBe(200);
    const onesto = await entra(3, 'telefono-onesto-1');
    const r = await parla(onesto); expect(r.status).toBe(429); expect((await r.json()).motivo).toBe('tetto');
    // chi paga non è toccato: questo è voluto
    fai("UPDATE utenti SET piano = 'pro', pro_fino = ? WHERE id = ?", fraGiorni(20), onesto.id);
    expect((await parla(onesto)).status).toBe(200);
  });
  it('a posto: passano solo i campi e gli attrezzi dell\'app; il modello sconosciuto diventa quello piccolo; max_tokens al massimo 8000', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    await parla(a, 'frase', { model: 'claude-opus-9', max_tokens: 999999, stream: true, mcp_servers: [{}], tools: [{ type: 'web_search_20250305', name: 'web_search' }, { name: 'x', input_schema: {} }] });
    expect(versoAI[0]).toMatchObject({ model: 'claude-haiku-5-5', max_tokens: 8000 });
    expect(versoAI[0].stream).toBeUndefined(); expect(versoAI[0].mcp_servers).toBeUndefined(); expect(versoAI[0].tools.length).toBe(1);
    const grande = await parla(a, 'frase', { system: 'x'.repeat(200001) }); expect(grande.status).toBe(413);
  });
});

describe('ACCOUNT BLOCCATO', () => {
  it('a posto: bloccato → l\'assistente è fermo, anche rientrando con Google', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai("UPDATE utenti SET stato = 'bloccato' WHERE id = ?", a.id);
    expect((await parla(a)).status).toBe(403);
    const b = await entra(1, 'telefono-uno-aaaa');
    expect((await parla(b)).status).toBe(403);
  });
  // BUCO: "Elimina account" ricorda la fine della prova ma NON il blocco. Chi è stato fermato dal titolare elimina l'account,
  // rientra con lo stesso Google ed è di nuovo attivo (in prova se la prova non era finita, o Pro se aveva pagato).
  it('CHIUSO: bloccato → Elimina account → rientra con lo stesso Google → è ancora bloccato', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai("UPDATE utenti SET stato = 'bloccato' WHERE id = ?", a.id);
    expect((await parla(a)).status).toBe(403);
    expect((await chiedi('/account/elimina', {}, a.gettone)).status).toBe(200);
    const b = await entra(1, 'telefono-uno-aaaa');
    expect(utente(b).stato).toBe('bloccato');
    expect((await parla(b)).status).toBe(403);
  });
  // BUCO (piccolo): un bloccato (e uno con la prova finita) continua a poter scrivere sul server: copia online, misure, segnalazioni.
  it('BUCO: bloccato → può ancora salvare la copia online e mandare segnalazioni', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai("UPDATE utenti SET stato = 'bloccato' WHERE id = ?", a.id);
    expect((await copia(a)).status).toBe(200);
    expect((await chiedi('/segnala', { testo: 'ciao' }, a.gettone)).status).toBe(200);
  });
});

describe('DATI DEGLI ALTRI, sessioni, Google', () => {
  it('a posto: ognuno legge e scrive solo la SUA copia; senza gettone niente', async () => {
    const a = await entra(1, 'telefono-uno-aaaa'), b = await entra(2, 'telefono-due-bbbb');
    await copia(a, { dati: 'SEGRETO-DI-A' });
    expect((await (await chiedi('/account/copia', null, b.gettone, 'GET')).json()).copia).toBe(null);
    // provare a indicare un altro utente nel corpo o nell'indirizzo non serve a niente
    await chiedi('/account/copia?utente=' + a.id, { dati: 'ROVINATO', utente: a.id, id: a.id, lavori: 1, dispositivo: 'telefono-due-bbbb', forza: true }, b.gettone);
    expect((await (await chiedi('/account/copia?utente=' + a.id, null, a.gettone, 'GET')).json()).copia.dati).toBe('SEGRETO-DI-A');
    expect((await chiedi('/account/copia', null, null, 'GET')).status).toBe(401);
    expect((await chiedi('/account/copia', { dati: 'x' })).status).toBe(401);
    expect((await chiedi('/account/elimina', {})).status).toBe(401);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(2);
  });
  it('a posto: elimina toglie solo il proprio account', async () => {
    const a = await entra(1, 'telefono-uno-aaaa'), b = await entra(2, 'telefono-due-bbbb');
    await copia(b, { dispositivo: 'telefono-due-bbbb' });
    await chiedi('/account/elimina', { id: b.id, utente: b.id }, a.gettone);
    expect(utente(b)).toBeTruthy(); expect(utente(a)).toBeUndefined();
    expect(riga('SELECT COUNT(*) AS n FROM copie WHERE utente = ?', b.id).n).toBe(1);
  });
  it('a posto: il gettone muore con Esci, con una nuova entrata e dopo 90 giorni fermo; sul server c\'è solo la sua impronta', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    expect(riga('SELECT impronta FROM sessioni').impronta).not.toContain(a.gettone);
    await chiedi('/account/esci', {}, a.gettone);
    expect((await chiedi('/account/io', null, a.gettone, 'GET')).status).toBe(401);
    const b = await entra(1, 'telefono-uno-aaaa'), c = await entra(1, 'telefono-due-bbbb');
    expect((await parla(b)).status).toBe(401);
    fai('UPDATE sessioni SET ultimo_uso = ?', new Date(Date.now() - 91 * 864e5).toISOString());
    expect((await parla(c)).status).toBe(401);
    for (const g of ['', 'x', ' ', "' OR 1=1 --", 'null']) expect((await chiedi('/account/io', null, g || undefined, 'GET', g ? {} : { Authorization: 'Bearer ' })).status).toBe(401);
  });
  // BUCO (piccolo): una sessione usata almeno una volta ogni 90 giorni non scade MAI: un gettone copiato vale finché il padrone
  // non rientra con Google (o non tocca Esci). Non c'è una durata massima.
  it('CHIUSO: gettone creato due anni fa, anche se usato ieri → non vale più (si rientra con Google)', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE sessioni SET creata = ?, ultimo_uso = ?', new Date(Date.now() - 730 * 864e5).toISOString(), new Date(Date.now() - 864e5).toISOString());
    expect((await chiedi('/account/io', null, a.gettone, 'GET')).status).toBe(401);
    expect(riga('SELECT COUNT(*) AS n FROM sessioni').n).toBe(0);
  });
  it('a posto: Google → rifiuta aud a elenco, iss sbagliato, email_verified "false", foglio senza sub', async () => {
    const no = async d => expect((await chiedi('/account/google', { credenziale: await foglio(d) })).status).toBe(401);
    await no({ aud: [CLIENTE, 'altra'] }); await no({ iss: 'accounts.google.com.finto.it' }); await no({ email_verified: 'false' });
    await no({ sub: '' }); await no({ exp: 'mai' }); await no({ exp: undefined });
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(0);
  });
  it('a posto: stessa email ma numero Google diverso NON prende l\'account dell\'altro', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    const r = await chiedi('/account/google', { credenziale: await foglio({ sub: '999', email: 'p1@gmail.com' }) });
    expect((await r.json()).nuovo).toBe(true);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(2);
    expect(riga("SELECT id FROM utenti WHERE google = '999'").id).not.toBe(a.id);
  });
  // BUCO (piccolo): /account/google non ha nessun freno. Ogni foglio con una chiave sconosciuta fa riscaricare le chiavi di Google
  // (una chiamata esterna a richiesta), senza limite per indirizzo di rete.
  it('CHIUSO: 5 fogli con chiave sconosciuta → una sola chiamata in più a Google', async () => {
    await entra(1); const prima = versoGoogle;
    for (let i = 0; i < 5; i++) expect((await chiedi('/account/google', { credenziale: await foglio({ _kid: 'boh-' + i }) })).status).toBe(401);
    expect(versoGoogle - prima).toBe(1);
  });
  it('a posto: l\'entrata con email e codice è spenta se il server non ha un servizio email (com\'è oggi in wrangler.toml)', async () => {
    expect((await chiedi('/account/codice', { email: 'x@esempio.it' })).status).toBe(503);
    expect((await chiedi('/account/entra', { email: 'x@esempio.it', codice: '123456' })).status).toBe(401);
    expect(riga('SELECT COUNT(*) AS n FROM utenti').n).toBe(0);
  });
});

describe('COPIA ONLINE e spazio sul server', () => {
  it('a posto: copia troppo grande 413, vuota 400, telefono vuoto non copre, altro telefono chiede conferma', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    expect((await copia(a, { dati: 'x'.repeat(1500001) })).status).toBe(413);
    expect((await copia(a, { dati: '' })).status).toBe(400);
    expect((await copia(a, { dati: { a: 1 } })).status).toBe(400);
    expect((await copia(a)).status).toBe(200);
    expect((await copia(a, { lavori: 0, clienti: 0, cose: 0, forza: true })).status).toBe(409);
    expect((await copia(a, { dispositivo: 'un-altro-telefono' })).status).toBe(409);
    expect((await copia(a, { lavori: -5, clienti: 'abc', cose: 1 })).status).toBe(200);
  });
  // BUCO (piccolo): a prova finita la copia online si può ancora SCRIVERE (la regola "non cambia più niente" la fa solo il telefono).
  it('BUCO: prova finita → POST /account/copia passa ancora (il server resta un magazzino gratis)', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    expect((await copia(a, { dati: 'NUOVI' })).status).toBe(200);
    expect((await (await chiedi('/account/copia', null, a.gettone, 'GET')).json()).copia.dati).toBe('NUOVI');   // leggere è voluto
  });
  // BUCO: /misure non ha un tetto al giorno: ogni richiesta aggiunge fino a 60 frasi (500 lettere l'una) e 400 righe di tocchi,
  // con identificativi inventati. Anche da bloccato o a prova finita. Si riempie il database (D1 ha un limite di spazio).
  it('CHIUSO: /misure a raffica → dopo 30 richieste in un\'ora il server dice basta', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    fai('UPDATE utenti SET prova_fino = ? WHERE id = ?', ieri(), a.id);
    for (let g = 0; g < 5; g++) {
      const frasi = Array.from({ length: 60 }, (_, i) => ({ id: 'f' + g + '-' + i, quando: Date.now(), testo: 'x'.repeat(500), capito: 'y'.repeat(500), esito: 'fatta' }));
      expect((await chiedi('/misure', { frasi }, a.gettone)).status).toBe(200);
    }
    expect(riga('SELECT COUNT(*) AS n FROM frasi WHERE codice = ?', a.chi).n).toBe(300);
    for (let g = 0; g < 25; g++) expect((await chiedi('/misure', {}, a.gettone)).status).toBe(200);
    expect((await chiedi('/misure', {}, a.gettone)).status).toBe(429);
  });
  it('a posto: le segnalazioni hanno il tetto di 20 al giorno', async () => {
    const a = await entra(1, 'telefono-uno-aaaa');
    for (let i = 0; i < 20; i++) expect((await chiedi('/segnala', { testo: 'ciao' }, a.gettone)).status).toBe(200);
    expect((await chiedi('/segnala', { testo: 'ciao' }, a.gettone)).status).toBe(429);
  });
});
