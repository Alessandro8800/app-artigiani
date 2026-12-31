// (31/12/2026) CONTROLLO GENERALE — zona "server". Quello che il collaudo pesante del 31/12 NON aveva guardato.
// (1/1/2027) I difetti corretti hanno il nome 'CHIUSO:' e ora provano il comportamento GIUSTO.
// 'BUCO: …'    = dimostra un difetto: PASSA finché il difetto c'è (asserisce il comportamento sbagliato di oggi; il commento dice quello giusto).
// 'a posto: …' = dimostra che una cosa regge.
// Niente rete: Anthropic, Stripe, i servizi push e il database sono finti. Non dipende dalla data di oggi.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import server, { _rifaiTabelle, PREZZI, endpointValido, suonaSveglie, pulisciMessaggi } from '../src/index.js';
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
  it('CHIUSO: un corpo "null", un numero o un elenco (JSON valido) vale come un corpo vuoto: mai più errore 500, niente righe nei registri', async () => {
    // prima: il codice leggeva corpo.qualcosa su null → eccezione → 500 e una riga di errore nei registri di Cloudflare per ogni richiesta
    const p = await entra(); const errori = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const crudo of ['null', '7', '[1,2]', '"ciao"']) {
      for (const [s, stato] of [['/sveglie', 400], ['/account/codice', 400], ['/account/google', 401]]) expect((await chiedi(s, null, null, {}, 'POST', crudo)).status, s + ' ' + crudo).toBe(stato);
      for (const [s, stato] of [['/conta', 200], ['/misure', 200], ['/segnala', 400], ['/account/copia', 400], ['/account/profilo', 200], ['/v1/messages', 400]]) expect((await chiedi(s, null, p.gettone, {}, 'POST', crudo)).status, s + ' ' + crudo).toBe(stato);
      expect((await chiedi('/pannello/api/admin/utente', null, PW, {}, 'POST', crudo)).status, 'pannello ' + crudo).toBe(404);   // "persona non trovata", non un 500
    }
    expect(errori).not.toHaveBeenCalled();
    errori.mockRestore();
  });
  it('CHIUSO: un corpo troppo grande si rifiuta (413) senza aprirlo, strada per strada; quelli veri passano', async () => {
    // prima: /sveglie (senza account) leggeva e apriva 3 MB e diceva ok. Ora ogni strada ha il suo tetto in byte, guardato mentre si legge.
    const ep = 'https://fcm.googleapis.com/fcm/send/abc';
    const r = await chiedi('/sveglie', { endpoint: ep, quando: [Date.now() + 3600000], zavorra: 'x'.repeat(3e6) });
    expect(r.status).toBe(413); expect((await r.json()).motivo).toBe('troppo_grande');
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(0);
    expect((await chiedi('/sveglie', { endpoint: ep, quando: [Date.now() + 3600000], zavorra: 'x'.repeat(60000) })).status).toBe(413);   // il tetto di /sveglie è 50.000
    expect((await chiedi('/sveglie', { endpoint: ep, quando: Array.from({ length: 1500 }, (_, i) => Date.now() + 3600000 + i * 60000) })).status).toBe(200);   // 1.500 ore (più di quelle vere) ci stanno
    const p = await entra();
    const copia = { lavori: 1, clienti: 1, cose: 1, dispositivo: 'telefono-di-marco-1' };
    expect((await chiedi('/account/copia', { ...copia, dati: 'DATI', zavorra: 'x'.repeat(3e6) }, p.gettone)).status).toBe(413);
    expect((await chiedi('/account/copia', { ...copia, dati: 'x'.repeat(1400000) }, p.gettone)).status).toBe(200);   // una copia vera, grande, passa
    expect((await chiedi('/segnala', { testo: 'x', zavorra: 'x'.repeat(30000) }, p.gettone)).status).toBe(413);
    expect((await chiedi('/misure', { zavorra: 'x'.repeat(250000) }, p.gettone)).status).toBe(200);
    expect((await chiedi('/misure', { zavorra: 'x'.repeat(350000) }, p.gettone)).status).toBe(413);
    expect((await parla(p, { messages: [{ role: 'user', content: 'x'.repeat(150000) }] })).status).toBe(200);   // l'assistente: fino a 200.000 lettere come prima
    const pan = await chiedi('/pannello/api/admin/utente', { id: p.id, note: 'x'.repeat(200000) }, PW);
    expect(pan.status).toBe(413); expect(pan.headers.get('Access-Control-Allow-Origin')).toBe(null);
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
  it('CHIUSO (con un limite che resta): un finto "seguito" (un tool_result inventato in fondo) non passa più GRATIS: ogni 6 chiamate ci vuole una frase contata', async () => {
    // prima: 30 richieste al giorno in prova con ZERO frasi contate (e per un Pro le 4.500 frasi al mese non contavano più).
    // Ora un seguito vale solo se (a) il messaggio prima è dell'assistente con lo stesso id di attrezzo, (b) la conversazione ha meno di 6 giri,
    // (c) oggi le chiamate non superano 6 per ogni frase contata: un seguito di troppo CONTA COME FRASE.
    // IL LIMITE CHE RESTA (senza tenere le conversazioni sul server non si toglie): chi inventa i seguiti arriva a 6 chiamate per frase, che è
    // il massimo che fa anche l'app vera (GIRI_MASSIMI). In prova quindi restano 30 chiamate al giorno, ma consumano tutte e 5 le frasi.
    const p = await entra(); let passate = 0;
    for (let i = 0; i < 40; i++) { if ((await parla(p, SEGUITO_FINTO, 'giro')).status === 200) passate++; if (i === 0) expect(usoDi(p.chi).frasi).toBe(1); }   // già il primo conta come frase
    expect(passate).toBe(30);
    expect(usoDi(p.chi).frasi).toBe(5);   // prima: 0
    const r = await parla(p); expect(r.status).toBe(403); expect((await r.json()).motivo).toBe('frasi_gratis');   // le frasi di oggi sono finite davvero
    // per un Pro: 4.500 frasi al mese valgono al massimo 27.000 chiamate, non più "quante ne vuole"
    const q = await entra('pro@esempio.it', 'telefono-del-pro-333'); faiPro(q);
    for (let i = 0; i < 13; i++) await parla(q, SEGUITO_FINTO, 'giro');
    expect(usoDi(q.chi)).toMatchObject({ chiamate: 13, frasi: 3 });
  });
  it('CHIUSO: il seguito VERO di una frase non conta come frase (fino a 6 chiamate per frase); la settima, un id che non torna o troppi giri sì', async () => {
    const p = await entra('luca@esempio.it', 'telefono-di-luca-22'); faiPro(p);
    expect((await parla(p)).status).toBe(200);
    for (let i = 0; i < 5; i++) expect((await parla(p, SEGUITO_FINTO, 'giro')).status).toBe(200);
    expect(usoDi(p.chi)).toMatchObject({ frasi: 1, chiamate: 6 });
    await parla(p, SEGUITO_FINTO, 'giro'); expect(usoDi(p.chi)).toMatchObject({ frasi: 2, chiamate: 7 });   // la settima chiamata: serve un'altra frase
    const m = SEGUITO_FINTO.messages;
    await parla(p, { messages: [m[0], m[1], { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'un-altro-id', content: 'ok' }] }] }, 'giro');
    expect(usoDi(p.chi).frasi).toBe(3);   // il risultato non è di un attrezzo usato nel messaggio prima
    await parla(p, { messages: [m[0], { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'ok' }] }] }, 'giro');
    expect(usoDi(p.chi).frasi).toBe(4);   // prima del risultato non c'è l'assistente
    await parla(p, { messages: [m[0], ...Array.from({ length: 6 }, () => [m[1], m[2]]).flat()] }, 'giro');
    expect(usoDi(p.chi).frasi).toBe(5);   // 6 giri già fatti: l'app non ne fa mai un settimo
    // i preventivi non "reggono" seguiti e non li consumano
    await parla(p, { model: 'claude-sonnet-5-5' }, 'preventivo'); await parla(p, { model: 'claude-sonnet-5-5' }, 'preventivo');
    await parla(p, SEGUITO_FINTO, 'giro'); expect(usoDi(p.chi).frasi).toBe(5);
  });
  it('CHIUSO: nei messaggi passano solo testo e attrezzi: documenti e immagini (anche "per indirizzo") sono rifiutati e non arrivano mai ad Anthropic', async () => {
    // prima: 30 preventivi insieme con un documento "per indirizzo" (poche lettere per il server, 300.000 token per Anthropic) → 15 € con il tetto a 5 €.
    const p = await entra(); faiPro(p);
    const doc = { type: 'document', source: { type: 'url', url: 'https://esempio.it/libro.pdf' } }, testo = { type: 'text', text: 'riassumi' };
    const cattivi = [
      { messages: [{ role: 'user', content: [doc, testo] }] },
      { messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'url', url: 'https://esempio.it/foto.png' } }, testo] }] },
      { messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } }] }] },
      { messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'file', file_id: 'file_1' } }] }] },
      { messages: [SEGUITO_FINTO.messages[0], SEGUITO_FINTO.messages[1], { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: [doc] }] }] },
      { messages: [{ role: 'user', content: 'ciao' }], system: [doc] },
      { messages: [{ role: 'user', content: [{ type: 'server_tool_use', id: 's1', name: 'web_search', input: {} }] }] },
      { messages: [{ role: 'user', content: [{ type: 'tool_use', id: 't1', name: 'a', input: {} }] }] },   // un attrezzo lo usa solo l'assistente
      { messages: [{ role: 'system', content: 'ciao' }] }, { messages: [{ role: 'user', content: 12 }] }, { messages: [null] },
    ];
    for (const [i, corpo] of cattivi.entries()) for (const modello of ['claude-sonnet-5-5', 'claude-haiku-5-5']) {
      const r = await parla(p, { model: modello, ...corpo }, 'preventivo'); expect(r.status, 'cattivo ' + i).toBe(400); expect((await r.json()).motivo).toBe('corpo');
    }
    expect(versoAI.length).toBe(0); expect(usoDi(p.chi)).toMatchObject({ chiamate: 0, frasi: 0, usd: 0 });
    // quello che manda l'app passa, rifatto coi soli campi conosciuti (la memoria solo quella corta: quella da un'ora costa il doppio)
    const buono = { system: [{ type: 'text', text: 'regole', cache_control: { type: 'ephemeral', ttl: '1h' } }, { type: 'text', text: 'dati' }], cache_control: { type: 'ephemeral', ttl: '1h' },
      messages: [{ role: 'user', content: 'sposta Rossi' }, { role: 'assistant', content: [{ type: 'text', text: 'ok', citations: null }, { type: 'tool_use', id: 't1', name: 'sposta', input: { a: 1 }, caller: { type: 'direct' } }] },
        { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '{"ok":true}', is_error: true, altro: 'x' }] }] };
    expect((await parla(p, buono)).status).toBe(200);
    expect(versoAI[0].system).toEqual([{ type: 'text', text: 'regole', cache_control: { type: 'ephemeral' } }, { type: 'text', text: 'dati' }]);
    expect(versoAI[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(versoAI[0].messages).toEqual([{ role: 'user', content: 'sposta Rossi' }, { role: 'assistant', content: [{ type: 'text', text: 'ok' }, { type: 'tool_use', id: 't1', name: 'sposta', input: { a: 1 } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '{"ok":true}', is_error: true }] }]);
    expect(pulisciMessaggi([{ role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: [{ type: 'text', text: 'ok' }] }] }])).toEqual([{ role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: [{ type: 'text', text: 'ok' }] }] }]);
  });
  it('CHIUSO: la spesa stimata si fa sui byte, non sulle lettere: con testo cinese o faccine (1 lettera = 1 token o più) la stima non è più un terzo del vero', async () => {
    const p = await entra(); faiPro(p);
    let via; attesaAI = new Promise(r => { via = r; });
    const inVolo = parla(p, { messages: [{ role: 'user', content: '漢'.repeat(30000) }] });
    await new Promise(r => setTimeout(r, 50));
    const stimata = usoDi(p.chi).usd; via(); await inVolo;
    expect(stimata).toBeGreaterThan(30000 * 0.10 / 1e6);   // almeno un token per lettera (prima: 30.000 / 3 = 10.000 token)
  });
  it('a posto (confronto): le stesse richieste una dopo l\'altra si fermano appena passato il tetto di 5 €', async () => {
    const p = await entra(); faiPro(p);
    rispostaAI = () => new Response(JSON.stringify({ content: [], usage: { input_tokens: 300000, output_tokens: 100 } }), { status: 200 });
    let passate = 0;
    for (let i = 0; i < 30; i++) if ((await parla(p, { model: 'claude-sonnet-5-5' }, 'preventivo')).status === 200) passate++;
    expect(passate).toBe(10);   // 10 × 0,6 $ × 0,86 = 5,16 €
  });
  it('CHIUSO: se il database sbaglia a metà dei controlli, la frase e la spesa stimata si tolgono; se sbaglia DOPO la risposta dell\'assistente, la risposta arriva lo stesso', async () => {
    // prima: restavano contate la frase (in prova sono 5 al giorno) e la spesa di una chiamata mai fatta; e una risposta già pagata tornava "errore"
    // (il telefono riprovava: pagata due volte). Il database si rompe a una domanda per volta, a tutte.
    const p0 = await entra(); const conta = d1CheSiRompe(env.DB, Infinity); env.DB = conta; await parla(p0); const totale = conta.quante();
    expect(totale).toBeGreaterThan(8);
    const errori = vi.spyOn(console, 'error').mockImplementation(() => {});
    let fermate = 0, arrivate = 0;
    for (let n = 1; n <= totale; n++) {
      nuovoEnv(); const p = await entra(); const vero = env.DB; env.DB = d1CheSiRompe(vero, n);
      const r = await parla(p), testo = await r.text(); env.DB = vero;
      expect(testo).not.toMatch(/D1_ERROR|segreto|at \w+ \(/);   // mai l'errore vero né lo stack a chi chiama
      const u = usoDi(p.chi), tel = riga("SELECT COALESCE(SUM(frasi),0) n FROM uso WHERE codice LIKE 't:%'").n;
      if (!versoAI.length) {   // l'assistente non è stato chiamato: errore pulito, e niente resta segnato
        expect(r.status, 'guasto alla domanda ' + n).toBe(500); expect(JSON.parse(testo).motivo).toBe('server');
        expect(u, 'guasto alla domanda ' + n).toMatchObject({ frasi: 0, chiamate: 0 }); expect(Math.abs(u.usd)).toBeLessThan(1e-12); expect(tel).toBe(0);
        fermate++;
      } else {                 // l'assistente ha risposto: la risposta arriva, la frase resta contata, la spesa (vera o stimata) pure
        expect(r.status, 'guasto alla domanda ' + n).toBe(200); expect(JSON.parse(testo).content[0].text).toBe('ok');
        expect(u.frasi).toBe(1); expect(u.usd).toBeGreaterThan(0);
        arrivate++;
      }
    }
    errori.mockRestore();
    expect(fermate).toBeGreaterThanOrEqual(5); expect(arrivate).toBeGreaterThanOrEqual(1);
  });
  it('CHIUSO: in prova, 30 errori di Anthropic ("sono pieno", 529) non chiudono più Parla: la chiamata andata male per colpa sua non resta nel conto', async () => {
    // prima: dopo 30 errori suoi, "frasi gratis di oggi finite" a zero frasi usate
    const p = await entra();
    rispostaAI = () => new Response(JSON.stringify({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }), { status: 529 });
    for (let i = 0; i < 30; i++) expect((await parla(p)).status).toBe(529);
    expect(usoDi(p.chi)).toMatchObject({ frasi: 0, chiamate: 0, errori: 30 });
    rispostaAI = () => new Response(JSON.stringify({ content: [], usage: { input_tokens: 10, output_tokens: 1 } }), { status: 200 });
    expect((await parla(p)).status).toBe(200);
    expect(usoDi(p.chi)).toMatchObject({ frasi: 1, chiamate: 1, errori: 30 });
    // una richiesta che Anthropic rifiuta perché scritta male (400) invece resta contata tra le chiamate, come prima
    rispostaAI = () => new Response(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'no' } }), { status: 400 });
    expect((await parla(p)).status).toBe(400); expect(usoDi(p.chi)).toMatchObject({ frasi: 1, chiamate: 2 });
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
  const dataCortaDelPannello = new Function(pezzo('giornoDi') + '\n' + pezzo('dataCorta') + '\nreturn dataCorta;')();
  const oggiRoma = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

  it('CHIUSO: /misure accetta solo giorni VERI e non oltre domani, e il pannello non cade più con una data strana (nemmeno se nel database ce n\'è già una)', async () => {
    // prima: "9999-99-99" passava, restava per sempre, e nel pannello data() faceva MESI[98].slice → la pagina Qualità e la scheda della persona non si aprivano più
    const p = await entra(), oggi = oggiRoma();
    expect((await chiedi('/misure', { versione: 'x', errori: [{ giorno: '9999-99-99', messaggio: 'a' }, { giorno: '2026-02-30', messaggio: 'b' }, { giorno: '2099-01-01', messaggio: 'c' },
      { giorno: 20261231, messaggio: 'd' }, { giorno: oggi, messaggio: 'vero', n: 1 }] }, p.gettone)).status).toBe(200);
    expect(righe('SELECT giorno, messaggio FROM errori_app')).toEqual([{ giorno: oggi, messaggio: 'vero' }]);
    // una riga strana rimasta nel database da prima: il pannello la mostra con un trattino, e la prossima /misure la butta
    sql("INSERT INTO errori_app (codice, giorno, messaggio, n) VALUES (?, '9999-99-99', 'vecchia', 1)", p.chi);
    const D = await (await pannello('dati?da=2026-07-01')).json();
    expect(D.errori.map(e => dataDelPannello(e.giorno))).toContain('—');
    const S = await (await pannello('admin/utente?id=' + p.id)).json();
    expect(S.errori.map(e => dataDelPannello(e.giorno))).toContain('—');
    expect(dataDelPannello('2026-12-31')).toBe('31 dic 2026'); expect(dataDelPannello('2026-12-31T10:00:00.000Z')).toBe('31 dic 2026'); expect(dataCortaDelPannello('2026-12-31')).toBe('31/12');
    for (const strano of ['9999-99-99', '2026-13-01', '2026-00-10', '2026-01-00', '2026 ciao', 'ciao', '', null, undefined, 12345, {}, [], '2026-1-1', '<b>']) {
      expect(dataDelPannello(strano), String(strano)).toBe('—'); expect(dataCortaDelPannello(strano), String(strano)).toBe('');
    }
    await chiedi('/misure', {}, p.gettone);
    expect(righe('SELECT giorno FROM errori_app').map(r => r.giorno)).toEqual([oggi]);
  });
  it('CHIUSO: la "versione" è corta e fatta solo di cifre, lettere, punti, trattini, barre, due punti e spazi; e la pagina "Analisi" non la passa più a data() senza guardarla', async () => {
    // prima: bastava che cominciasse con 4 cifre ("2026 ciao") e la pagina Analisi non si disegnava più
    const p = await entra();
    expect((await chiedi('/account/profilo', { versione: '2026 ciao' }, p.gettone)).status).toBe(200);
    const A = await (await pannello('admin/analisi')).json();
    expect(A.versioni[0].nome).toBe('2026 ciao');
    expect(dataDelPannello(A.versioni[0].nome)).toBe('—');   // non cade
    expect(html).toContain("nome: data(v.nome) !== '—' ? 'del ' + data(v.nome) : v.nome");   // la riga vera del pannello (vAnalisi): solo una data vera diventa "del …"
    expect(html).not.toContain("/^\\d{4}/.test(v.nome)");
    await chiedi('/account/profilo', { versione: '2026-12-31 14:05' }, p.gettone);   // quella vera dell'app passa intera
    expect(riga('SELECT versione FROM utenti WHERE id = ?', p.id).versione).toBe('2026-12-31 14:05');
    await chiedi('/account/profilo', { versione: '<img src=x onerror=alert(1)>' + 'x'.repeat(100) }, p.gettone);
    expect(riga('SELECT versione FROM utenti WHERE id = ?', p.id).versione).toBe('img srcx onerroraler');
    await chiedi('/segnala', { testo: 'ciao', versione: '<script>' }, p.gettone); await chiedi('/misure', { versione: '"; DROP', errori: [{ giorno: oggiRoma(), messaggio: 'e' }] }, p.gettone);
    expect(riga('SELECT versione FROM segnalazioni').versione).toBe('script'); expect(riga('SELECT versione FROM errori_app').versione).toBe('DROP');
  });
  it('CHIUSO: le frasi con la data nel futuro non entrano (e quelle rimaste si buttano), gli errori vecchi si cancellano dopo 90 giorni, e ogni persona ha un tetto di righe', async () => {
    // prima: una frase "del 2099" restava per sempre, gli errori non si cancellavano mai, e un account poteva scrivere 15.000 righe l'ora
    const p = await entra(), oggi = oggiRoma(), giorniFa = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const frasi = Array.from({ length: 60 }, (_, i) => ({ id: 'f' + i, quando: Date.UTC(2099, 0, 1), testo: 'a'.repeat(500), capito: 'b'.repeat(500), esito: 'fatta' }));
    const tocchi = { [oggi]: Object.fromEntries(Array.from({ length: 400 }, (_, i) => ['evento_inventato_' + i, 1])) };
    expect((await chiedi('/misure', { frasi: [{ id: 'vera', quando: Date.now(), testo: 'una frase di oggi' }, ...frasi.slice(1)], tocchi }, p.gettone)).status).toBe(200);
    expect(righe('SELECT id FROM frasi').map(r => r.id)).toEqual(['vera']);
    expect(riga('SELECT COUNT(*) n FROM tocchi').n).toBe(400);
    // righe rimaste da prima: una frase del 2099, un errore di 100 giorni fa (va via) e uno di 80 (resta)
    sql("INSERT INTO frasi (codice, id, giorno, quando, testo) VALUES (?, 'vecchia', '2099-01-01', '2099-01-01T10:00:00Z', 'x')", p.chi);
    sql('INSERT INTO errori_app (codice, giorno, messaggio, n) VALUES (?, ?, ?, 1), (?, ?, ?, 1)', p.chi, giorniFa(100), 'troppo vecchio', p.chi, giorniFa(80), 'ancora buono');
    // il tetto dei tocchi (3.000 righe negli ultimi 30 giorni): oltre, quelle che ci sono si aggiornano, di nuove non se ne aggiungono
    const mette = env.DB._db.prepare('INSERT INTO tocchi (codice, giorno, evento, n) VALUES (?, ?, ?, 1)');
    for (let i = 0; i < 2600; i++) mette.run(p.chi, oggi, 'riempitivo_' + i);
    expect((await chiedi('/misure', { tocchi: { [oggi]: { evento_inventato_0: 9, evento_nuovo: 5 } } }, p.gettone)).status).toBe(200);
    expect(riga('SELECT COUNT(*) n FROM tocchi').n).toBe(3000);
    expect(riga("SELECT n FROM tocchi WHERE evento = 'evento_inventato_0'").n).toBe(9);
    expect(righe('SELECT id FROM frasi').map(r => r.id)).toEqual(['vera']);
    expect(righe('SELECT messaggio FROM errori_app').map(r => r.messaggio)).toEqual(['ancora buono']);
    // il tetto degli errori (500 negli ultimi 30 giorni)
    const metteE = env.DB._db.prepare('INSERT INTO errori_app (codice, giorno, messaggio, n) VALUES (?, ?, ?, 1)');
    for (let i = 0; i < 500; i++) metteE.run(p.chi, oggi, 'errore ' + i);
    await chiedi('/misure', { errori: [{ giorno: oggi, messaggio: 'uno in più' }, { giorno: oggi, messaggio: 'errore 0', n: 7 }] }, p.gettone);
    expect(riga('SELECT COUNT(*) n FROM errori_app WHERE giorno = ?', oggi).n).toBe(500);
    expect(riga("SELECT n FROM errori_app WHERE messaggio = 'errore 0'").n).toBe(7);
  });
  it('CHIUSO: il tetto di 20 segnalazioni vale sempre (si contano le ultime 24 ore), anche tra mezzanotte e l\'una (le due d\'estate)', async () => {
    // prima: si confrontava "quando" (ora di Londra) con "oggi a Roma alle 00:00": nella prima ora (due d'estate) non ne contava nessuna → 60 su 60
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-07-01T22:30:00Z'));   // a Roma 00:30 del 2 luglio
    const p = await entra(); let passate = 0;
    for (let i = 0; i < 60; i++) if ((await chiedi('/segnala', { testo: 'x'.repeat(4000) }, p.gettone)).status === 200) passate++;
    expect(passate).toBe(20);
    vi.setSystemTime(new Date('2026-07-01T23:30:00Z'));   // a Roma 01:30
    expect((await chiedi('/segnala', { testo: 'ancora' }, p.gettone)).status).toBe(429);
    vi.setSystemTime(new Date('2026-07-02T22:31:00Z'));   // 24 ore dopo si può di nuovo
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
  const lungo = i => 'https://fcm.googleapis.com/fcm/send/' + String(i).padStart(6, '0') + 'x'.repeat(550);   // 592 lettere: il massimo è 600
  it('CHIUSO: senza account, da UNA rete sola, in un\'ora: al massimo 5 telefoni nuovi (3.000 righe, non 36.000); i telefoni già conosciuti non vengono fermati; c\'è un tetto in tutto', async () => {
    // prima: 60 richieste × 600 sveglie = 36.000 righe l'ora, ognuna con un indirizzo di 1.000 lettere (36 MB l'ora: database pieno in una notte)
    const base = Date.now() + 3600000, quando = Array.from({ length: 700 }, (_, i) => base + i * 60000), rete = { 'CF-Connecting-IP': '9.9.9.9' };
    const stati = []; for (let i = 0; i < 60; i++) stati.push((await chiedi('/sveglie', { endpoint: lungo(i), quando }, null, rete)).status);
    expect(stati.filter(x => x === 200).length).toBe(5); expect(stati.slice(5).every(x => x === 429)).toBe(true);
    const r = riga('SELECT COUNT(*) n, COUNT(DISTINCT endpoint) telefoni, MAX(length(endpoint)) lettere FROM sveglie');
    expect(r).toMatchObject({ n: 3000, telefoni: 5 }); expect(r.lettere).toBeLessThanOrEqual(600);
    expect(endpointValido('https://fcm.googleapis.com/fcm/send/' + 'x'.repeat(600))).toBe(false);   // indirizzo troppo lungo
    // lo stesso telefono nuovo che riprova non conta due volte, e un telefono già conosciuto aggiorna le sue ore anche a tetto raggiunto
    sql("DELETE FROM tentativi WHERE chi LIKE 's:%'");   // (il conto delle 60 richieste l'ora è un'altra cosa: qui si guarda solo quello dei telefoni nuovi)
    expect((await chiedi('/sveglie', { endpoint: lungo(0), quando: quando.slice(0, 3) }, null, rete)).status).toBe(200);
    expect((await chiedi('/sveglie', { endpoint: lungo(7), quando }, null, rete)).status).toBe(429);
    expect(riga('SELECT COUNT(*) n FROM sveglie WHERE endpoint = ?', lungo(0)).n).toBe(3);
    // da un'altra rete un telefono nuovo entra…
    expect((await chiedi('/sveglie', { endpoint: lungo(100), quando: quando.slice(0, 3) }, null, { 'CF-Connecting-IP': '8.8.8.8' })).status).toBe(200);
    // …finché le ore scritte in tutto non arrivano al tetto (qui abbassato): allora solo i telefoni già conosciuti
    const errori = vi.spyOn(console, 'error').mockImplementation(() => {});
    env.SVEGLIE_RIGHE_MAX = String(riga('SELECT COUNT(*) n FROM sveglie').n);
    expect((await chiedi('/sveglie', { endpoint: lungo(101), quando: quando.slice(0, 3) }, null, { 'CF-Connecting-IP': '8.8.8.8' })).status).toBe(429);
    expect((await chiedi('/sveglie', { endpoint: lungo(100), quando: quando.slice(0, 5) }, null, { 'CF-Connecting-IP': '8.8.8.8' })).status).toBe(200);
    expect(errori).toHaveBeenCalledTimes(1); errori.mockRestore();
  }, 60000);
  it('CHIUSO: come "servizio push" di Google vale solo fcm.googleapis.com; un indirizzo diverso rimasto nel database da prima non viene più chiamato e si butta', async () => {
    // prima: passava tutto googleapis.com ("storage.googleapis.com/…"): il server ci mandava una chiamata firmata a ogni ora scritta
    expect(endpointValido('https://storage.googleapis.com/secchio-di-chiunque/x')).toBe(false);
    expect(endpointValido('https://qualsiasi-cosa.googleapis.com/v1/x')).toBe(false);
    expect(endpointValido('https://fcm.googleapis.com/fcm/send/abc')).toBe(true); expect(endpointValido('https://jmt17.fcm.googleapis.com/x')).toBe(true);
    const jwk = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    env.VAPID_JWK = JSON.stringify(jwk); env.VAPID_PUBBLICA = 'chiave-pubblica';
    const t = Date.now(), vecchio = 'https://storage.googleapis.com/secchio-di-chiunque/x';
    expect((await chiedi('/sveglie', { endpoint: vecchio, quando: [t + 1000, t + 600000] })).status).toBe(400);
    await chiedi('/sveglie', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', quando: [t + 1000] });
    sql('INSERT INTO sveglie (endpoint, quando) VALUES (?, ?), (?, ?)', vecchio, t + 1000, vecchio, t + 600000);
    const chiamati = []; globalThis.fetch = vi.fn(async url => { chiamati.push(String(url)); return new Response('', { status: 201 }); });
    await suonaSveglie(env, t + 2000);
    expect(chiamati).toEqual(['https://fcm.googleapis.com/fcm/send/abc']);
    expect(riga('SELECT COUNT(*) n FROM sveglie').n).toBe(0);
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
  it('CHIUSO: "Disdici" di chi non è più Pro ma ha ancora l\'abbonamento su Stripe risponde con la stessa forma delle altre risposte (piano, prezzi, gratis)', async () => {
    // prima: pianoPerApp(u, p, imp) con un argomento di troppo → un piano dentro l'altro e i prezzi vuoti
    const p = await entra(); conStripe();
    sql("UPDATE utenti SET stripe_cliente = 'cus_1', stripe_abbonamento = 'sub_1' WHERE id = ?", p.id);
    const r = await chiedi('/account/disdici', {}, p.gettone), d = await r.json();
    expect(r.status).toBe(200);
    const giusta = await (await chiedi('/account/io', null, p.gettone, {}, 'GET')).json();
    expect(d.ok).toBe(true); expect(d.piano.tipo).toBe('prova'); expect(d.piano.piano).toBeUndefined();
    expect(d.prezzi).toEqual({ mese: 10, anno: 99 }); expect(d.gratis).toEqual(giusta.gratis); expect(d.piano).toEqual(giusta.piano);
    expect(riga('SELECT stripe_abbonamento a FROM utenti WHERE id = ?', p.id).a).toBe(null);
  });
  // DA DECIDERE col titolare (tocca Stripe vero e la privacy): vedi la nota del correttore, P8(a)
  it('CHIUSO (scelta del titolare, 1/1): "Elimina account" cancella anche il cliente su Stripe (dopo aver chiuso gli abbonamenti); sul server restano solo impronte', async () => {
    // giusto (lo chiede la legge, e lo dice la scritta "via tutto quello che c'è online di questa persona"): cancellare anche il cliente su Stripe
    // (DELETE customers/<id>; le ricevute Stripe le tiene lo stesso) oppure scriverlo chiaro nella pagina dei dati personali.
    const p = await entra('furbo.unico@esempio.it', 'telefono-di-marco-1'); conStripe();
    sql("UPDATE utenti SET stripe_cliente = 'cus_1', nome = 'NomeUnico' WHERE id = ?", p.id);
    await parla(p); await chiedi('/misure', { errori: [{ giorno: '2026-12-01', messaggio: 'e' }], frasi: [{ id: 'f', quando: Date.now(), testo: 't' }], tocchi: {} }, p.gettone);
    await chiedi('/segnala', { testo: 'ciao' }, p.gettone); await chiedi('/account/copia', { dati: 'DATI', lavori: 1, clienti: 1, cose: 1, dispositivo: 'telefono-di-marco-1', seme: 'seme-di-prova-123' }, p.gettone);
    await chiedi('/account/profilo', { attivita: 'giardiniere', citta: 'Cuneo' }, p.gettone);
    await pannello('admin/utente', { id: p.id, note: 'una nota' });
    expect((await chiedi('/account/elimina', {}, p.gettone)).status).toBe(200);
    expect(stripeChiamate.filter(c => c.startsWith('DELETE customers'))).toEqual(['DELETE customers/cus_1']);   // via anche nome ed email da Stripe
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
  it('CHIUSO: il registro del pannello segna anche lo scarico dell\'elenco di tutte le email (CSV); le pagine solo guardate no', async () => {
    // prima: chi scaricava il CSV non lasciava traccia (è la prima cosa che farebbe chi ruba la password)
    await entra();
    const r = await pannello('admin/csv'); expect(r.status).toBe(200); expect(await r.text()).toContain('marco@esempio.it');
    await pannello('admin/utenti'); await pannello('dati'); await pannello('registro');
    const reg = righe('SELECT strada, dettaglio FROM registro_pannello');
    expect(reg).toEqual([{ strada: 'admin/csv', dettaglio: 'scaricato l’elenco delle persone' }]);
    expect((await (await pannello('registro')).json()).righe[0].strada).toBe('admin/csv');
    expect((await chiedi('/pannello/api/admin/csv', null, 'password-sbagliata', {}, 'GET')).status).toBe(401);   // con la password sbagliata niente CSV (e resta scritto "password sbagliata")
  });
  it('a posto: la vecchia entrata con email e codice è chiusa sul server vero: senza EMAIL_FINTA (che non sta in wrangler.toml) nessun codice parte né torna', async () => {
    delete env.MANDA_EMAIL;   // MANDA_EMAIL è una funzione che esiste solo nei test: sul server vero non c'è
    const r = await chiedi('/account/codice', { email: 'marco@esempio.it' }), d = await r.json();
    expect(r.status).toBe(503); expect(d.motivo).toBe('email_non_pronta'); expect(JSON.stringify(d)).not.toMatch(/codice_di_prova|\d{6}/);
    expect(riga('SELECT COUNT(*) n FROM codici_email').n).toBe(0);
    for (const codice of ['000000', '123456', '']) expect((await chiedi('/account/entra', { email: 'marco@esempio.it', codice })).status).toBe(401);
    expect(riga('SELECT COUNT(*) n FROM utenti').n).toBe(0); expect(riga('SELECT COUNT(*) n FROM sessioni').n).toBe(0);
    const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
    expect(toml).not.toMatch(/EMAIL_FINTA|MANDA_EMAIL/);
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
