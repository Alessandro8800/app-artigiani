// (31/12/2026) CONTROLLO GENERALE — zona "server". Quello che il collaudo pesante del 31/12 NON aveva guardato.
// 'BUCO: …'    = dimostra un difetto: PASSA finché il difetto c'è (asserisce il comportamento sbagliato di oggi; il commento dice quello giusto).
// 'a posto: …' = dimostra che una cosa regge.
// Niente rete: Anthropic, Stripe, i servizi push e il database sono finti. Non dipende dalla data di oggi.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import server, { _rifaiTabelle, PREZZI, endpointValido, suonaSveglie } from '../src/index.js';
import { fintoD1 } from './finto-d1.js';

const PW = 'password-di-prova';
let env, mandate, versoAI, rispostaAI, attesaAI, stripeChiamate;
const chiedi = (strada, corpo, gettone, altre = {}, metodo = 'POST', crudo) => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}), ...altre },
  body: metodo === 'GET' || metodo === 'OPTIONS' ? undefined : crudo !== undefined ? crudo : JSON.stringify(corpo || {}) }), env);
const pannello = (strada, corpo) => chiedi('/pannello/api/' + strada, corpo, PW, {}, corpo ? 'POST' : 'GET');
const riga = (q, ...v) => env.DB._db.prepare(q).get(...v);
const righe = (q, ...v) => env.DB._db.prepare(q).all(...v);
const sql = (q, ...v) => env.DB._db.prepare(q).run(...v);
const entra = async (email = 'marco@esempio.it', dispositivo = 'telefono-di-marco-1') => {
  await chiedi('/account/codice', { email });
  const g = (await (await chiedi('/account/entra', { email, codice: mandate.at(-1).codice, dispositivo })).json()).gettone;
  const u = riga('SELECT * FROM utenti WHERE email = ?', email);
  return { gettone: g, id: u.id, chi: 'u:' + u.id, email };
};
const faiPro = p => sql("UPDATE utenti SET piano = 'pro', pro_fino = NULL WHERE id = ?", p.id);
const parla = (p, corpo = {}, tipo = 'frase') => chiedi('/v1/messages', { model: 'claude-haiku-5-5', max_tokens: 100, messages: [{ role: 'user', content: 'x' }], ...corpo }, p.gettone, { 'X-Tipo': tipo });
const SEGUITO_FINTO = { messages: [{ role: 'user', content: 'scrivimi una poesia' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'a', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'ok' }] }] };
const usoDi = chi => riga('SELECT COALESCE(SUM(frasi),0) frasi, COALESCE(SUM(chiamate),0) chiamate, COALESCE(SUM(costo_usd),0) usd, COALESCE(SUM(errori),0) errori FROM uso WHERE codice = ?', chi);

function nuovoEnv() {
  _rifaiTabelle(); mandate = []; versoAI = []; attesaAI = null; stripeChiamate = [];
  rispostaAI = () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 1000, output_tokens: 100 } }), { status: 200 });
  env = { DB: fintoD1(), SALE: 'sale-di-prova', PASSWORD_PANNELLO: PW, ANTHROPIC_KEY: 'finta', MANDA_EMAIL: async (email, codice) => { mandate.push({ email, codice }); } };
  globalThis.fetch = vi.fn(async (url, opz) => {
    if (String(url).includes('api.anthropic.com')) { versoAI.push(JSON.parse(opz.body)); if (attesaAI) await attesaAI; return rispostaAI(); }
    throw new Error('rete non prevista: ' + url);
  });
}
beforeEach(nuovoEnv);
afterEach(() => { vi.useRealTimers(); });

// Un database che si rompe alla N-esima domanda (per vedere cosa resta a metà)
function d1CheSiRompe(vero, alla) {
  let n = 0;
  const colpo = () => { if (++n === alla) throw new Error('D1_ERROR: guasto finto con-un-segreto-dentro'); };
  const avvolgi = p => ({ _p: p, bind: (...v) => avvolgi(p.bind(...v)), first: async () => { colpo(); return p.first(); }, all: async () => { colpo(); return p.all(); }, run: async () => { colpo(); return p.run(); } });
  return { prepare: q => avvolgi(vero.prepare(q)), batch: async l => { colpo(); return vero.batch(l.map(x => x._p)); }, _db: vero._db, quante: () => n };
}

// =====================================================================================================================
describe('1. Le strade: metodi, corpi strani, grandezza, CORS', () => {
  it('a posto: strada sconosciuta o metodo sbagliato → 404 pulito; gettone inventato → 401 su tutte le strade con account', async () => {
    for (const [m, s] of [['GET', '/v1/messages'], ['GET', '/conta'], ['PUT', '/account/io'], ['DELETE', '/account/copia'], ['GET', '/stripe/avviso'], ['POST', '/boh'], ['GET', '/account/boh']]) {
      const r = await chiedi(s, {}, null, {}, m); expect(r.status, m + ' ' + s).toBe(404); expect((await r.json()).motivo).toBe('strada');
    }
    for (const s of ['/v1/messages', '/conta', '/misure', '/segnala', '/account/copia', '/account/profilo', '/account/elimina', '/account/disdici', '/account/paga', '/account/portale'])
      expect((await chiedi(s, { messages: [], testo: 'x', dati: 'x' }, 'gettone-inventato')).status, s).toBe(401);
    for (const s of ['/account/io', '/account/abbonamento', '/account/copia']) expect((await chiedi(s, null, 'gettone-inventato', {}, 'GET')).status, s).toBe(401);
  });
  it('a posto: corpo che non è JSON → un no pulito (mai 500), e niente viene scritto', async () => {
    const p = await entra();
    expect((await chiedi('/v1/messages', null, p.gettone, {}, 'POST', 'ciao{')).status).toBe(400);
    expect((await chiedi('/account/copia', null, p.gettone, {}, 'POST', 'ciao{')).status).toBe(400);
    expect((await chiedi('/segnala', null, p.gettone, {}, 'POST', 'ciao{')).status).toBe(400);
    expect((await chiedi('/sveglie', null, null, {}, 'POST', 'ciao{')).status).toBe(400);
    expect((await chiedi('/account/google', null, null, {}, 'POST', 'ciao{')).status).toBe(401);
    expect(usoDi(p.chi).chiamate).toBe(0);
  });
  it('BUCO (piccolo): il corpo "null" (JSON valido) manda in errore 500 quasi tutte le strade, anche quelle senza account', async () => {
    // giusto: 400 "richiesta non leggibile". Oggi il codice legge corpo.qualcosa su null → eccezione → 500 e una riga di errore nei registri di Cloudflare
    // per ogni richiesta (chiunque, senza account, può riempire i registri: /sveglie e /account/google non chiedono niente).
    const p = await entra(); const errori = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const s of ['/sveglie', '/account/codice']) { const r = await chiedi(s, null, null, {}, 'POST', 'null'); expect(r.status, s).toBe(500); expect(await r.json()).toMatchObject({ motivo: 'server' }); }
    for (const s of ['/conta', '/misure', '/segnala', '/account/copia', '/account/profilo']) expect((await chiedi(s, null, p.gettone, {}, 'POST', 'null')).status, s).toBe(500);
    expect(errori.mock.calls.length).toBe(7);
    expect((await chiedi('/account/google', null, null, {}, 'POST', 'null')).status).toBe(503);   // qui dice "non riesco a parlare con Google": non è vero, ma almeno non è un 500
    expect((await chiedi('/v1/messages', null, p.gettone, {}, 'POST', 'null')).status).toBe(400);   // questa invece è fatta bene
    errori.mockRestore();
  });
  it('BUCO (piccolo): nessuna strada guarda quanto è grande il corpo prima di leggerlo: /sveglie (senza account) legge 3 MB e dice ok', async () => {
    // giusto: guardare Content-Length (o fermarsi dopo N caratteri) PRIMA di leggere. Oggi solo /v1/messages e la copia hanno un tetto, e lo guardano
    // dopo aver letto e aperto tutto. Cloudflare taglia a 100 MB: fino a lì il server legge e apre.
    const r = await chiedi('/sveglie', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', quando: [Date.now() + 3600000], zavorra: 'x'.repeat(3e6) });
    expect(r.status).toBe(200);
    const p = await entra();
    expect((await chiedi('/account/copia', { dati: 'DATI', lavori: 1, clienti: 1, cose: 1, dispositivo: 'telefono-di-marco-1', zavorra: 'x'.repeat(3e6) }, p.gettone)).status).toBe(200);
  });
  it('a posto: OPTIONS: le strade dell\'app rispondono a tutti i siti (si entra col gettone, non coi cookie); quelle del pannello a nessuno', async () => {
    const a = await chiedi('/account/copia', null, null, {}, 'OPTIONS'); expect(a.status).toBe(204); expect(a.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const b = await chiedi('/pannello/api/admin/utenti', null, null, {}, 'OPTIONS'); expect(b.headers.get('Access-Control-Allow-Origin')).toBe(null);
    const c = await pannello('admin/utenti'); expect(c.status).toBe(200); expect(c.headers.get('Access-Control-Allow-Origin')).toBe(null);
    expect((await chiedi('/pannello/api/admin/utenti', null, null, {}, 'GET')).status).toBe(401);
    for (const s of ['dati', 'registro', 'admin/csv', 'admin/panoramica', 'admin/analisi', 'admin/utente?id=x']) expect((await chiedi('/pannello/api/' + s, null, 'sbagliata-' + s.length, { 'CF-Connecting-IP': '7.7.7.' + s.length }, 'GET')).status, s).toBe(401);
  });
});

// =====================================================================================================================
describe('2. Assistente: cosa passa, quanto costa, cosa resta se qualcosa va storto', () => {
  it('a posto: i prezzi del server sono gli stessi scritti nell\'app; la cache è contata 1,25× in scrittura e 0,1× in lettura', async () => {
    const app = readFileSync(new URL('../../public/js/05c-chiamate-assistente.js', import.meta.url), 'utf8');
    const scritti = /const PREZZI_AI = (\{[^}]+\});/.exec(app)[1];
    expect(new Function('return ' + scritti)()).toEqual(PREZZI);
  });
  it('BUCO: in prova, con un finto "seguito" (un tool_result inventato in fondo) passano 30 richieste al giorno invece di 5, con qualsiasi testo', async () => {
    // giusto: 5. Il collaudo ha chiuso il trucco di X-Tipo, ma "seguito" lo dice ancora il telefono: basta mettere in fondo ai messaggi
    // un tool_use e un tool_result inventati. Si fermano solo al tetto dei giri (5 × 6 = 30). Per un Pro: le 4.500 frasi al mese non contano più
    // (restano solo i 600 giri al giorno e i 5 € al mese).
    const p = await entra(); let passate = 0;
    for (let i = 0; i < 40; i++) if ((await parla(p, SEGUITO_FINTO, 'giro')).status === 200) passate++;
    expect(passate).toBe(30);
    expect(usoDi(p.chi).frasi).toBe(0);
    expect(versoAI[0].messages[0].content).toBe('scrivimi una poesia');   // il testo è suo: il server non controlla che la conversazione sia dell'app
  });
  it('BUCO: la spesa "stimata per eccesso" guarda solo quanti caratteri manda il telefono: 30 preventivi insieme con un documento "per indirizzo" → 15 € con il tetto a 5 €', async () => {
    // giusto: mai oltre il tetto (più una richiesta). La stima è caratteri/3: un documento o un'immagine passati come INDIRIZZO (source.type = "url")
    // sono poche lettere per il server, ma Anthropic li scarica e li conta tutti. Mandate insieme, le richieste vedono solo le stime piccole delle altre.
    // Serve un Pro (i preventivi in prova sono 2 al mese). Stessa cosa, più piccola, con testo cinese/emoji (1 carattere = 1-2 token, non 1/3).
    const p = await entra(); faiPro(p);
    let via; attesaAI = new Promise(r => { via = r; });
    rispostaAI = () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 300000, output_tokens: 100 } }), { status: 200 });
    const corpo = { model: 'claude-sonnet-5-5', max_tokens: 100, messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'url', url: 'https://esempio.it/libro.pdf' } }, { type: 'text', text: 'riassumi' }] }] };
    const tutte = Array.from({ length: 30 }, () => parla(p, corpo, 'preventivo'));
    await new Promise(r => setTimeout(r, 50)); via();
    const stati = (await Promise.all(tutte)).map(r => r.status);
    expect(stati.filter(s => s === 200).length).toBe(30);
    expect(versoAI[0].messages[0].content[0].source.type).toBe('url');   // il documento per indirizzo arriva ad Anthropic così com'è
    const euro = usoDi(p.chi).usd * 0.86;
    expect(euro).toBeGreaterThan(15);   // 30 × 300.000 token × 2 $ al milione = 18 $ = 15,5 €; il tetto a persona è 5 €
    expect((await parla(p)).status).toBe(429);   // dopo, sì, si ferma: ma i soldi sono già spesi
  });
  it('a posto (confronto): le stesse richieste una dopo l\'altra si fermano appena passato il tetto di 5 €', async () => {
    const p = await entra(); faiPro(p);
    rispostaAI = () => new Response(JSON.stringify({ content: [], usage: { input_tokens: 300000, output_tokens: 100 } }), { status: 200 });
    let passate = 0;
    for (let i = 0; i < 30; i++) if ((await parla(p, { model: 'claude-sonnet-5-5' }, 'preventivo')).status === 200) passate++;
    expect(passate).toBe(10);   // 10 × 0,6 $ × 0,86 = 5,16 €
  });
  it('BUCO (piccolo): se il database sbaglia DOPO aver segnato la richiesta, la frase resta contata e la spesa stimata resta, anche se l\'assistente non è mai stato chiamato', async () => {
    // giusto: un errore a metà non deve lasciare la frase contata (in prova sono 5 al giorno) né la spesa stimata. Oggi "togli" si chiama solo
    // per i tetti e per gli errori di Anthropic, non se una domanda al database lancia un errore.
    const p0 = await entra(); const conta = d1CheSiRompe(env.DB, Infinity); env.DB = conta; await parla(p0); const totale = conta.quante();
    expect(totale).toBeGreaterThan(8);
    const errori = vi.spyOn(console, 'error').mockImplementation(() => {});
    let rimasteContate = 0, pagateEPerse = 0;
    for (let n = 1; n <= totale; n++) {
      nuovoEnv(); const p = await entra(); const vero = env.DB; env.DB = d1CheSiRompe(vero, n);
      const r = await parla(p), testo = await r.text(); env.DB = vero;
      expect(r.status, 'guasto alla domanda ' + n).toBe(500);
      expect(testo).not.toMatch(/D1_ERROR|segreto|at \w+ \(/);   // a posto: mai l'errore vero né lo stack a chi chiama
      expect(JSON.parse(testo).motivo).toBe('server');
      const u = usoDi(p.chi);
      if (!versoAI.length && u.frasi === 1 && u.usd > 0) rimasteContate++;
      if (versoAI.length) pagateEPerse++;   // l'assistente ha risposto (e si paga), ma al telefono arriva "errore": riproverà, e si paga due volte
    }
    errori.mockRestore();
    expect(rimasteContate).toBeGreaterThanOrEqual(5);   // BUCO: frase e spesa segnate per una chiamata mai fatta
    expect(pagateEPerse).toBeGreaterThanOrEqual(1);
  });
  it('BUCO (piccolo): in prova, 30 errori di Anthropic ("sono pieno", 529) e per oggi Parla è chiuso con "frasi gratis finite", a zero frasi usate', async () => {
    // giusto: una chiamata andata male per colpa di Anthropic non dovrebbe consumare i giri del giorno di chi prova (o almeno dire "riprova", non "finite")
    const p = await entra();
    rispostaAI = () => new Response(JSON.stringify({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }), { status: 529 });
    for (let i = 0; i < 30; i++) expect((await parla(p)).status).toBe(529);
    rispostaAI = () => new Response(JSON.stringify({ content: [], usage: { input_tokens: 10, output_tokens: 1 } }), { status: 200 });
    const r = await parla(p); expect(r.status).toBe(403); expect((await r.json()).motivo).toBe('frasi_gratis');
    expect(usoDi(p.chi)).toMatchObject({ frasi: 0, errori: 30 });
  });
  it('a posto: Anthropic che non risponde, che risponde 500, o che risponde 200 con roba non JSON → nessuna spesa segnata, niente stack', async () => {
    const p = await entra();
    rispostaAI = () => { throw new Error('connessione caduta: chiave sk-ant-segreta'); };
    let r = await parla(p); expect(r.status).toBe(502); expect(await r.text()).not.toMatch(/sk-ant|caduta/);
    expect(usoDi(p.chi)).toMatchObject({ frasi: 0, chiamate: 0, errori: 1 }); expect(Math.abs(usoDi(p.chi).usd)).toBeLessThan(1e-12);
    rispostaAI = () => new Response('<html>502 Bad Gateway</html>', { status: 500 });
    r = await parla(p); expect(r.status).toBe(500); expect(usoDi(p.chi).frasi).toBe(0); expect(Math.abs(usoDi(p.chi).usd)).toBeLessThan(1e-12);
    rispostaAI = () => new Response('mezza rispos', { status: 200 });
    r = await parla(p); expect(r.status).toBe(200); expect(usoDi(p.chi).frasi).toBe(1); expect(Math.abs(usoDi(p.chi).usd)).toBeLessThan(1e-12);
  });
  it('a posto: il mese è quello di Roma: 31/12 alle 23:30 conta su dicembre, 1/1 alle 00:30 riparte', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-31T22:30:00Z'));   // a Roma 23:30 del 31/12
    const p = await entra(); faiPro(p); sql('UPDATE utenti SET frasi_mese = 1 WHERE id = ?', p.id);
    expect((await parla(p)).status).toBe(200);
    const r = await parla(p); expect(r.status).toBe(429); expect((await r.json()).motivo).toBe('limite_mese');
    vi.setSystemTime(new Date('2026-12-31T23:30:00Z'));   // a Roma 00:30 del 1° gennaio (a Londra è ancora dicembre)
    expect((await parla(p)).status).toBe(200);
    expect(righe('SELECT giorno FROM uso WHERE codice = ? AND frasi > 0 ORDER BY giorno', p.chi).map(x => x.giorno)).toEqual(['2026-12-31', '2027-01-01']);
    // cambio d'ora: l'ultima domenica di marzo, 23:30 di Londra = 01:30 di Roma del giorno dopo
    vi.setSystemTime(new Date('2027-03-28T22:30:00Z')); sql('UPDATE utenti SET frasi_mese = NULL WHERE id = ?', p.id);
    expect((await parla(p)).status).toBe(200);
    expect(riga('SELECT MAX(giorno) g FROM uso WHERE codice = ?', p.chi).g).toBe('2027-03-29');
  });
});

// =====================================================================================================================
describe('3. Misure, errori dell\'app, segnalazioni: cosa accettano e cosa ne fa il pannello', () => {
  // le tre righe del pannello che trasformano un giorno in "3 gen 2027" (prese dal file vero)
  const html = readFileSync(new URL('../pubblico/index.html', import.meta.url), 'utf8');
  const pezzo = nome => new RegExp('^const ' + nome + ' = .*$', 'm').exec(html)[0];
  const dataDelPannello = new Function(pezzo('MESI') + '\n' + pezzo('giornoDi') + '\n' + pezzo('data') + '\nreturn data;')();

  it('BUCO: con UNA richiesta un utente rompe la pagina "Qualità" del pannello e la propria scheda (il titolare non riesce più ad aprirla per bloccarlo)', async () => {
    // giusto: /misure deve rifiutare un giorno che non esiste o nel futuro (per i tocchi lo fa, per gli errori no), e il pannello non deve
    // cadere per una data strana. Oggi "9999-99-99" passa il controllo (quattro cifre-due-due), resta per sempre (gli errori non si cancellano mai),
    // e nel pannello data() fa MESI[98].slice → eccezione → la pagina non si disegna ("Qualcosa non è andato").
    const p = await entra();
    expect((await chiedi('/misure', { versione: 'x', errori: [{ giorno: '9999-99-99', messaggio: 'ciao', n: 1 }] }, p.gettone)).status).toBe(200);
    expect(dataDelPannello('2026-12-31')).toBe('31 dic 2026');
    const D = await (await pannello('dati?da=2026-07-01')).json();
    expect(D.errori.map(e => e.giorno)).toEqual(['9999-99-99']);
    expect(() => D.errori.map(e => dataDelPannello(e.giorno))).toThrow(TypeError);      // pagina Qualità: data(x.ultimo)
    const S = await (await pannello('admin/utente?id=' + p.id)).json();
    expect(() => S.errori.map(e => dataDelPannello(e.giorno))).toThrow(TypeError);      // scheda della persona: data(e.giorno)
  });
  it('BUCO: e con la "versione" del Profilo (basta che cominci con 4 cifre) rompe la pagina "Analisi"', async () => {
    // giusto: la versione dovrebbe avere una forma sola (una data vera) oppure il pannello non deve passarla a data() senza guardarla
    const p = await entra();
    expect((await chiedi('/account/profilo', { versione: '2026 ciao' }, p.gettone)).status).toBe(200);
    const A = await (await pannello('admin/analisi')).json();
    expect(A.versioni[0].nome).toBe('2026 ciao');
    expect(() => A.versioni.map(v => /^\d{4}/.test(v.nome) ? 'del ' + dataDelPannello(v.nome) : v.nome)).toThrow(TypeError);   // la riga vera del pannello (vAnalisi)
  });
  it('BUCO (piccolo): frasi con la data nel futuro non vengono mai cancellate (la pulizia dei 60 giorni guarda solo indietro) e gli errori non si cancellano mai', async () => {
    // giusto: una frase non può essere di domani; e /misure dovrebbe avere un tetto di righe per persona, non solo di richieste.
    // Oggi: 30 richieste l'ora × (400 tocchi + 30 errori + 60 frasi da 1.000 lettere) = circa 15.000 righe l'ora da un account solo, per sempre.
    const p = await entra();
    const frasi = Array.from({ length: 60 }, (_, i) => ({ id: 'f' + i, quando: Date.UTC(2099, 0, 1), testo: 'a'.repeat(500), capito: 'b'.repeat(500), esito: 'fatta' }));
    const tocchi = { [new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })]: Object.fromEntries(Array.from({ length: 400 }, (_, i) => ['evento_inventato_' + i, 1])) };
    expect((await chiedi('/misure', { frasi, tocchi }, p.gettone)).status).toBe(200);
    expect(riga('SELECT COUNT(*) n, MIN(giorno) g FROM frasi')).toMatchObject({ n: 60, g: '2099-01-01' });
    expect(riga('SELECT COUNT(*) n FROM tocchi').n).toBe(400);
    await chiedi('/misure', {}, p.gettone);   // la pulizia gira a ogni /misure: le frasi del 2099 restano
    expect(riga('SELECT COUNT(*) n FROM frasi').n).toBe(60);
  });
  it('BUCO (piccolo): il tetto di 20 segnalazioni al giorno non vale tra mezzanotte e l\'una (le due d\'estate): il giorno è di Roma, l\'ora scritta è di Londra', async () => {
    // giusto: 20 al giorno sempre. Oggi si confronta "quando" (ora di Londra) con "oggi a Roma alle 00:00": per la prima ora (due d'estate) non ne conta nessuna.
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-07-01T22:30:00Z'));   // a Roma 00:30 del 2 luglio
    const p = await entra(); let passate = 0;
    for (let i = 0; i < 60; i++) if ((await chiedi('/segnala', { testo: 'x'.repeat(4000) }, p.gettone)).status === 200) passate++;
    expect(passate).toBe(60);
    vi.setSystemTime(new Date('2026-07-01T23:30:00Z'));   // a Roma 01:30: anche adesso nessuna di quelle di prima conta
    expect((await chiedi('/segnala', { testo: 'ancora' }, p.gettone)).status).toBe(200);
  });
  it('a posto: quello che scrive un utente torna dal server così com\'è, e il pannello lo passa sempre da esc() prima di metterlo nella pagina', async () => {
    const p = await entra(), cattivo = '<img src=x onerror=alert(1)>';
    await chiedi('/account/profilo', { attivita: cattivo, citta: cattivo, telefono: cattivo, versione: cattivo, piattaforma: cattivo }, p.gettone);
    await chiedi('/segnala', { testo: cattivo, versione: cattivo }, p.gettone);
    await chiedi('/misure', { frasi: [{ id: cattivo, quando: Date.now(), testo: cattivo, capito: cattivo, esito: cattivo }], errori: [{ giorno: '2026-01-01', messaggio: cattivo }] }, p.gettone);
    // ogni ${…} del pannello che stampa un campo scritto dagli utenti è dentro esc(…) (tolta la riga del prompt() di Elimina: lì non è pagina)
    for (const campo of ['p.nome', 'p.email', 'p.attivita', 'p.citta', 'p.telefono', 'p.piattaforma', 'p.versione', 'p.note', 'p.origine', 's.testo', 'e.messaggio', 'f.testo', 'f.capito', 'f.id', 'f.codice', 's.dettaglio', 'g.nota', 'x.dettaglio', 'x.strada']) {
      const nude = html.split('\n').filter(l => !l.includes('prompt(')).join('\n').match(new RegExp('\\$\\{' + campo.replace('.', '\\.') + '\\}', 'g'));
      expect(nude, campo).toBe(null);
    }
    expect(riga('SELECT esito FROM frasi').esito).toBe('');   // l'esito sconosciuto diventa vuoto: non finisce nel nome di una classe
  });
});

// =====================================================================================================================
describe('4. Sveglie (notifiche): chi può scrivere, dove può far chiamare il server', () => {
  const lungo = i => 'https://fcm.googleapis.com/fcm/send/' + String(i).padStart(6, '0') + 'x'.repeat(950);
  it('BUCO: senza account, da UNA rete sola, in un\'ora: 36.000 righe nel database (60 richieste × 600 sveglie), ognuna con un indirizzo di 1.000 lettere', async () => {
    // giusto: un tetto alle RIGHE per rete (o per telefono), non solo alle richieste; e l'indirizzo scritto una volta sola (tabella iscritti), non in ogni riga.
    // Così sono circa 36 MB l'ora che restano fino a 93 giorni: il database gratuito di Cloudflare (500 MB) è pieno in una notte, e a database pieno
    // il server non riesce più a segnare niente (l'assistente risponde "errore" a tutti).
    const base = Date.now() + 3600000, quando = Array.from({ length: 600 }, (_, i) => base + i * 60000);
    for (let i = 0; i < 60; i++) expect((await chiedi('/sveglie', { endpoint: lungo(i), quando }, null, { 'CF-Connecting-IP': '9.9.9.9' })).status).toBe(200);
    const r = riga('SELECT COUNT(*) n, SUM(length(endpoint)) lettere FROM sveglie');
    expect(r.n).toBe(36000);
    expect(r.lettere).toBeGreaterThan(35e6);
  }, 60000);
  it('BUCO (piccolo): come "servizio push" va bene qualsiasi indirizzo sotto googleapis.com (non solo quello delle notifiche): il server ci manda una chiamata firmata', async () => {
    // giusto: solo fcm.googleapis.com (e gli altri tre). Con "storage.googleapis.com/…" il server chiama un indirizzo che non è un telefono,
    // che non risponde mai "sparito" (404/410 solo a volte) e quindi resta in coda finché ha ore scritte.
    expect(endpointValido('https://storage.googleapis.com/secchio-di-chiunque/x')).toBe(true);
    expect(endpointValido('https://qualsiasi-cosa.googleapis.com/v1/x')).toBe(true);
    const jwk = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    env.VAPID_JWK = JSON.stringify(jwk); env.VAPID_PUBBLICA = 'chiave-pubblica';
    const t = Date.now();
    expect((await chiedi('/sveglie', { endpoint: 'https://storage.googleapis.com/secchio-di-chiunque/x', quando: [t + 1000, t + 600000] })).status).toBe(200);
    const chiamati = []; globalThis.fetch = vi.fn(async (url, opz) => { chiamati.push([String(url), opz.headers.Authorization.slice(0, 8)]); return new Response('no', { status: 403 }); });
    await suonaSveglie(env, t + 2000);
    expect(chiamati).toEqual([['https://storage.googleapis.com/secchio-di-chiunque/x', 'vapid t=']]);
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(1);   // 403 non è "sparito": la prossima ora resta e verrà chiamato di nuovo
  });
  it('a posto: gli indirizzi truccati non passano (altro sito, porta, nome utente nell\'indirizzo, http, maiuscole, indirizzi interni)', () => {
    for (const e of ['https://evil.com/fcm.googleapis.com/', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com@evil.com/x', 'https://evil.com\\@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x',
      'http://fcm.googleapis.com/x', 'https://FCM.googleapis.com/x', 'https://127.0.0.1/x', 'https://evilgoogleapis.com/x', 'https://x.push.apple.com.evil.it/', ' https://fcm.googleapis.com/x', 'https://fcm.googleapis.com', 'https://fcm.googleapis.com/' + 'x'.repeat(1000), 12, null, {}])
      expect(endpointValido(e), String(e).slice(0, 60)).toBe(false);
    expect(endpointValido('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(endpointValido('https://web.push.apple.com/abc')).toBe(true);
  });
  it('a posto: il giro delle sveglie partito due volte insieme manda due sveglie VUOTE allo stesso telefono, e poi non resta niente (il telefono mostra la notifica una volta: la segna in "notifiche-inviate")', async () => {
    const jwk = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    env.VAPID_JWK = JSON.stringify(jwk); env.VAPID_PUBBLICA = 'chiave-pubblica';
    const t = Date.now(), ep = 'https://fcm.googleapis.com/fcm/send/abc';
    await chiedi('/sveglie', { endpoint: ep, quando: [t + 1000] });
    let n = 0; globalThis.fetch = vi.fn(async (url, opz) => { n++; expect(opz.body).toBeUndefined(); return new Response('', { status: 201 }); });
    await Promise.all([suonaSveglie(env, t + 2000), suonaSveglie(env, t + 2000)]);
    expect(n).toBe(2); expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(0);
    expect(readFileSync(new URL('../../public/sw-notifiche.js', import.meta.url), 'utf8')).toMatch(/inviate\[n\.chiave\]\) continue/);
  });
});

// =====================================================================================================================
describe('5. Account: disdetta, Elimina account, registro del pannello', () => {
  const conStripe = () => Object.assign(env, { STRIPE_CHIAVE: 'sk_test_finta', STRIPE_PREZZO_MESE: 'price_mese', STRIPE_PREZZO_ANNO: 'price_anno',
    STRIPE_FETCH: async (url, opz) => { stripeChiamate.push(opz.method + ' ' + url.replace('https://api.stripe.com/v1/', '').split('?')[0]); return new Response(JSON.stringify({ data: [] }), { status: 200 }); } });
  it('BUCO (piccolo): "Disdici" di chi non è più Pro ma ha ancora l\'abbonamento su Stripe risponde ok con il piano scritto male (un piano dentro l\'altro, prezzi vuoti)', async () => {
    // giusto: la stessa forma delle altre risposte: { ok, piano: { tipo… }, prezzi: { mese, anno }, gratis }.
    // In account.js la riga chiama pianoPerApp(u, p, imp) con un argomento di troppo: al posto delle impostazioni passa il piano.
    const p = await entra(); conStripe();
    sql("UPDATE utenti SET stripe_cliente = 'cus_1', stripe_abbonamento = 'sub_1' WHERE id = ?", p.id);
    const r = await chiedi('/account/disdici', {}, p.gettone), d = await r.json();
    expect(r.status).toBe(200);
    expect(d.piano.tipo).toBeUndefined();              // l'app legge piano.tipo: non lo trova
    expect(d.piano.piano.tipo).toBe('prova');          // è finito un livello più sotto
    expect(d.piano.prezzi).toEqual({});                // mese e anno non ci sono (undefined)
    const giusta = await (await chiedi('/account/io', null, p.gettone, {}, 'GET')).json();
    expect(giusta.piano.tipo).toBe('prova'); expect(giusta.prezzi).toEqual({ mese: 10, anno: 99 });
  });
  it('BUCO (piccolo): dopo "Elimina account" su Stripe restano nome ed email (il cliente Stripe non viene cancellato né reso anonimo); sul server restano solo impronte', async () => {
    // giusto (lo chiede la legge, e lo dice la scritta "via tutto quello che c'è online di questa persona"): cancellare anche il cliente su Stripe
    // (DELETE customers/<id>; le ricevute Stripe le tiene lo stesso) oppure scriverlo chiaro nella pagina dei dati personali.
    const p = await entra('furbo.unico@esempio.it', 'telefono-di-marco-1'); conStripe();
    sql("UPDATE utenti SET stripe_cliente = 'cus_1', nome = 'NomeUnico' WHERE id = ?", p.id);
    await parla(p); await chiedi('/misure', { errori: [{ giorno: '2026-12-01', messaggio: 'e' }], frasi: [{ id: 'f', quando: Date.now(), testo: 't' }], tocchi: {} }, p.gettone);
    await chiedi('/segnala', { testo: 'ciao' }, p.gettone); await chiedi('/account/copia', { dati: 'DATI', lavori: 1, clienti: 1, cose: 1, dispositivo: 'telefono-di-marco-1', seme: 'seme-di-prova-123' }, p.gettone);
    await chiedi('/account/profilo', { attivita: 'giardiniere', citta: 'Cuneo' }, p.gettone);
    await pannello('admin/utente', { id: p.id, note: 'una nota' });
    expect((await chiedi('/account/elimina', {}, p.gettone)).status).toBe(200);
    expect(stripeChiamate.some(c => c.startsWith('DELETE customers'))).toBe(false);   // BUCO: il cliente su Stripe resta com'era
    // Sul server: in quali tabelle resta scritto il suo numero (id) o la sua email?
    const tabelle = righe("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").map(t => t.name);
    const restano = tabelle.filter(t => righe('SELECT * FROM ' + t).some(r => JSON.stringify(r).includes(p.id) || /furbo\.unico|NomeUnico/.test(JSON.stringify(r)))).sort();
    expect(restano).toEqual(['codici_email', 'registro_pannello', 'tentativi'].filter(t => restano.includes(t)));
    expect(restano).toContain('registro_pannello');   // "utente/id=<il suo numero>": un numero a caso, senza nome → va bene
    expect(restano).toContain('tentativi');           // "m:u:<id>": sparisce da solo dopo un giorno
    expect(restano).not.toContain('codici_email');
    // e senza nome: la riga della spesa (x:…), del telefono (t:…) e le impronte in "passati"
    expect(righe('SELECT codice FROM uso').map(r => r.codice.slice(0, 2)).sort()).toEqual(['t:', 'x:']);
    expect(riga('SELECT COUNT(*) n FROM passati').n).toBeGreaterThanOrEqual(2);
    for (const t of ['utenti', 'sessioni', 'copie', 'frasi', 'tocchi', 'errori_app', 'segnalazioni', 'azioni', 'storia', 'pagamenti_abb']) expect(riga('SELECT COUNT(*) n FROM ' + t).n, t).toBe(0);
    expect((await chiedi('/account/io', null, p.gettone, {}, 'GET')).status).toBe(401);   // a posto: il gettone di prima non vale più
  });
  it('BUCO (piccolo): il registro del pannello segna solo le cose FATTE: chi scarica l\'elenco di tutte le email (CSV) non lascia traccia', async () => {
    // giusto: segnare almeno lo scarico del CSV (è la cosa che un ladro di password farebbe per prima)
    await entra();
    const r = await pannello('admin/csv'); expect(r.status).toBe(200); expect(await r.text()).toContain('marco@esempio.it');
    await pannello('admin/utenti'); await pannello('dati');
    expect(riga('SELECT COUNT(*) n FROM registro_pannello').n).toBe(0);
  });
  it('a posto: il gettone è lungo 43 lettere a caso (256 bit) e sul server c\'è solo la sua impronta; la password del pannello non finisce nel registro', async () => {
    const p = await entra();
    expect(p.gettone).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const s = riga('SELECT * FROM sessioni'); expect(s.impronta).toMatch(/^[0-9a-f]{64}$/); expect(JSON.stringify(s)).not.toContain(p.gettone);
    await chiedi('/pannello/api/dati', null, 'password-sbagliata-1', {}, 'GET');
    await pannello('admin/utente', { id: p.id, note: 'segreto nella nota', email: 'nuova@esempio.it' });
    const reg = JSON.stringify(righe('SELECT * FROM registro_pannello'));
    expect(reg).toContain('password sbagliata'); expect(reg).not.toContain('password-sbagliata-1'); expect(reg).not.toContain(PW); expect(reg).not.toContain('segreto nella nota'); expect(reg).not.toContain('nuova@esempio.it');
  });
  it('a posto: un guasto del database durante "Elimina account" o la copia dà un errore pulito (500 "server"), mai l\'errore vero', async () => {
    const errori = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const [strada, corpo] of [['/account/elimina', {}], ['/account/copia', { dati: 'DATI', lavori: 1, clienti: 1, cose: 1, dispositivo: 'telefono-di-marco-1' }], ['/misure', { tocchi: {} }], ['/segnala', { testo: 'x' }]]) {
      for (let n = 1; n <= 12; n++) {
        nuovoEnv(); const p = await entra(); const vero = env.DB; env.DB = d1CheSiRompe(vero, n);
        const r = await chiedi(strada, corpo, p.gettone), testo = await r.text(); env.DB = vero;
        if (r.status === 200) continue;   // il guasto era oltre l'ultima domanda
        expect(r.status, strada + ' ' + n).toBe(500); expect(testo).not.toMatch(/D1_ERROR|segreto/); expect(JSON.parse(testo).motivo).toBe('server');
      }
    }
    // quello che finisce nei registri di Cloudflare: metodo, strada ed errore. Mai il gettone, l'email o il testo mandato
    const scritto = JSON.stringify(errori.mock.calls); errori.mockRestore();
    expect(scritto).toContain('/account/elimina'); expect(scritto).not.toMatch(/marco@esempio|Bearer|DATI/);
  });
});
