// (10/12/2026) Il piccolo server dell'assistente (Cloudflare Worker + database D1).
// Scelte del titolare in prove/server-assistente.html e prove/statistiche-assistente.html:
//  - la chiave Anthropic sta QUI (segreto ANTHROPIC_KEY), mai nei telefoni né nel codice;
//  - (24/12 notte) niente più codici: chi usa l'assistente è entrato con Google e si fa riconoscere dal gettone
//    (Authorization: Bearer …). Nelle tabelle la colonna si chiama ancora "codice": dentro c'è "u:<id dell'utente>";
//  - tetto di frasi al giorno, preventivi al mese ed euro al mese per persona + tetto in euro al mese per tutti;
//  - conta (mai frasi, nomi o cifre): frasi, preventivi, cosa chiede, Annulla, Da confermare, tempi, errori, costo.
// La paginetta del titolare (pubblico/index.html) legge i conteggi da /pannello/api con la sua password.
//
// Strade:
//   POST /v1/messages     corpo come quello di Anthropic       → controlla, passa all'assistente, conta
//        intestazioni: Authorization (il gettone), X-Dispositivo, X-Tipo (frase | giro | preventivo | altro)
//   POST /conta           { annullate, conferme }              → i tocchi su Annulla e le cose in "Da confermare"
//   POST /misure          { versione, passi, tocchi, errori, frasi }   → (16/12) per migliorare l'app
//   POST /segnala         { testo, versione }                  → (16/12) "Segnala un problema"
//   POST /sveglie         { endpoint, dispositivo, quando: [ms] }   → le ore in cui svegliare il telefono (notifiche)
//   (ogni minuto, cron)   suonaSveglie: manda la sveglia vuota a chi deve suonare
//   GET  /pannello/api/dati?da=AAAA-MM-GG                 → tutto per la paginetta (password)
//   POST /pannello/api/frase { codice, id, sistemata }     → (16/12) frase sbagliata segnata "sistemata"
//   GET/POST /pannello/api/admin/…                         → (24/12) il pannello nuovo: persone, piani, pagamenti, numeri (src/admin.js)
//   POST /pannello/api/segnalazione { id, stato }          → (16/12) segnalazione risolta (o di nuovo aperta)

// Prezzi in dollari per milione di token (entrata, uscita): gli stessi di PREZZI_AI nell'app
export const PREZZI = { 'claude-haiku-5-5': [0.10, 0.50], 'claude-sonnet-5-5': [2, 10] };
const MODELLO_PREVENTIVI = 'claude-sonnet-5-5';
const MAX_TOKENS = 8000;
// (21/12) Passano solo i campi che usa l'app, e una richiesta non può essere enorme (Haiku sopra 100.000 token costa 5 volte)
const CAMPI_RICHIESTA = ['model', 'max_tokens', 'system', 'messages', 'tools', 'thinking', 'output_config', 'cache_control'];
const MAX_CARATTERI = 200000;
// (1/1, controllo generale) Quante chiamate fa al massimo l'app per UNA frase (GIRI_MASSIMI in public/js/23-attrezzi.js)
const GIRI_MASSIMI = 6;
// (1/1) Quanto può essere grande il corpo di una richiesta, in byte, strada per strada: si guarda PRIMA di aprirlo (prima il server
// leggeva e apriva qualsiasi cosa fino ai 100 MB di Cloudflare). Le strade non scritte qui: 20.000.
const CORPO_MAX = { '/v1/messages': 1000000, '/account/copia': 2000000, '/stripe/avviso': 2000000, '/misure': 300000, '/sveglie': 50000 };
const CORPO_MAX_ALTRE = 20000, CORPO_MAX_PANNELLO = 100000;
// Legge il corpo fermandosi al tetto (anche se chi chiama non dice quanto è lungo, o dice il falso). null = troppo grande.
async function conTetto(request, max) {
  if (Number(request.headers.get('Content-Length')) > max) return null;
  if (!request.body) return request;
  const lettore = request.body.getReader(), pezzi = []; let n = 0;
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { try { await lettore.cancel(); } catch (e) { /* niente */ } return null; }
    pezzi.push(value);
  }
  const tutto = new Uint8Array(n); let a = 0;
  for (const p of pezzi) { tutto.set(p, a); a += p.byteLength; }
  return new Request(request.url, { method: request.method, headers: request.headers, body: tutto });
}

import { account, utenteDi, preparaAccount, pianoDi, impostazioniAdmin, GRATIS, oggi, improntaTelefono, leggiCorpo, versioneCorta } from './account.js';
export { versioneCorta };
import { avvisoStripe, pagamento } from './stripe.js';
import { admin } from './admin.js';
const numero = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const limiti = env => ({
  frasiGiorno: numero(env.FRASI_GIORNO, 400),   // (30/12) solo sicurezza: il tetto vero del Pro è al mese (4.500)
  chiamateGiorno: numero(env.CHIAMATE_GIORNO, 600),   // giri con l'AI: tetto di sicurezza (una frase ne fa 1-2)
  preventiviMese: numero(env.PREVENTIVI_MESE, 200),   // (28/12) chiamate: 100 preventivi completi (domanda + stima)
  tettoMeseEuro: numero(env.TETTO_MESE_EURO, 30),     // per tutti insieme
  tettoPersonaEuro: numero(env.TETTO_PERSONA_EURO, 5),   // (21/12) per ognuno, al mese: uno che esagera non ferma gli altri
  // (28/12) Chi prova (o è nel gratis) ha tetti suoi, più bassi: così le prove non possono mai spegnere Parla a chi paga
  tettoPersonaProvaEuro: numero(env.TETTO_PERSONA_PROVA_EURO, 2),
  tettoProveEuro: numero(env.TETTO_PROVE_EURO, 10),     // tutte le prove insieme, al mese
  euroPerDollaro: numero(env.EURO_PER_DOLLARO, 0.86),
  tentativiOra: numero(env.TENTATIVI_ORA, 10),   // tentativi sbagliati di entrare, per telefono
  // (30/12) le sveglie: quante richieste a /sveglie l'ora dallo stesso indirizzo di rete (un telefono ne fa una quando cambiano
  // i suoi promemoria), e quante sveglie partono al massimo a ogni minuto
  sveglieOra: numero(env.SVEGLIE_ORA, 60),
  sveglieTelefoniOra: numero(env.SVEGLIE_TELEFONI_ORA, 5),   // (1/1) telefoni NUOVI l'ora dalla stessa rete
  sveglieRigheMax: numero(env.SVEGLIE_RIGHE_MAX, 150000),   // (1/1) ore scritte in tutto: oltre, niente telefoni nuovi
  sveglieMinuto: Math.max(1, numero(env.SVEGLIE_MINUTO, 45)),   // piano gratuito di Cloudflare: 50 chiamate esterne per giro. Col piano a pagamento si alza (SVEGLIE_MINUTO = 200)
});

// Il giorno in Italia (AAAA-MM-GG): sta in account.js, così lo usano tutti i pezzi del server
export { oggi };
const ora = () => new Date().toISOString();

// Quanto costa una risposta, in dollari (la cache costa meno: lettura 0,1×, scrittura 1,25×)
export function costoDollari(usage, modello) {
  const [pe, pu] = PREZZI[modello] || PREZZI['claude-haiku-5-5'];
  const u = usage || {};
  const ent = (+u.input_tokens || 0) * pe + (+u.cache_creation_input_tokens || 0) * pe * 1.25 + (+u.cache_read_input_tokens || 0) * pe * 0.1;
  return (ent + (+u.output_tokens || 0) * pu) / 1e6;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Codice, X-Dispositivo, X-Tipo',   // X-Codice: lo mandano ancora (vuoto) le app non aggiornate
  'Access-Control-Max-Age': '86400',
};
const json = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });
// Un no detto chiaro: l'app legge "motivo" e mostra la frase giusta
const no = (stato, motivo, messaggio) => json({ type: 'error', motivo, error: { type: motivo, message: messaggio } }, stato);

// ---------- Tentativi sbagliati: chi tira a indovinare viene fermato per un'ora (lo usa src/account.js) ----------
async function impronta(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'locale';
  const dati = new TextEncoder().encode((env.SALE || 'dettalo') + ip);
  const h = await crypto.subtle.digest('SHA-256', dati);
  return [...new Uint8Array(h)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}
const oraTonda = () => new Date().toISOString().slice(0, 13);
async function troppiTentativi(db, chi, env) {
  const r = await db.prepare('SELECT n FROM tentativi WHERE chi = ? AND ora = ?').bind(chi, oraTonda()).first();
  return !!r && r.n >= limiti(env).tentativiOra;
}
// Segna e dice a quanti si è arrivati in quest'ora (in un colpo solo: richieste mandate insieme non si scavalcano)
async function segnaTentativo(db, chi) {
  const r = await db.prepare('INSERT INTO tentativi (chi, ora, n) VALUES (?, ?, 1) ON CONFLICT (chi, ora) DO UPDATE SET n = n + 1 RETURNING n').bind(chi, oraTonda()).first();
  return r ? r.n : 1;
}

// ---------- Chi sta chiamando? Lo dice il gettone dell'account. I suoi conteggi stanno sotto "u:<id>". ----------
async function chiChiama(request, env) {
  await preparaAccount(env.DB);
  const u = request.headers.get('Authorization') ? await utenteDi(request, env) : null;
  if (!u) return { errore: no(401, 'non_entrato', 'Devi entrare di nuovo') };
  return { utente: u, chi: 'u:' + u.id };
}

// ---------- Conteggi ----------
const CAMPI_USO = ['frasi', 'chiamate', 'preventivi', 'annullate', 'conferme', 'errori', 'ms', 'token_in', 'token_out', 'costo_usd', 'costo_prev_usd', 'costo_prova_usd'];

// (16/12) Il database già pubblicato non ha le colonne e le tabelle nuove: le aggiunge il server da solo, una volta.
// "ALTER TABLE ADD COLUMN" su una colonna che c'è già dà errore: va bene, vuol dire che è già a posto.
const COLONNE_NUOVE = [
  ['uso', 'costo_prev_usd REAL NOT NULL DEFAULT 0'],
  ['uso', 'costo_prova_usd REAL NOT NULL DEFAULT 0'],   // (28/12) la parte spesa da chi non è Pro
];
// (28/12) Senza questi due indici il server rileggeva tutta la tabella: le sveglie ogni minuto, l'uso a ogni frase
const INDICI = ['CREATE INDEX IF NOT EXISTS uso_giorno ON uso (giorno)', 'CREATE INDEX IF NOT EXISTS sveglie_quando ON sveglie (quando)'];
const TABELLE_NUOVE = [
  // (31/12, collaudo) il registro di quello che si fa dal pannello: quando, cosa, da quale rete (impronta), su chi
  `CREATE TABLE IF NOT EXISTS registro_pannello (id INTEGER PRIMARY KEY AUTOINCREMENT, quando TEXT NOT NULL, strada TEXT NOT NULL, rete TEXT, dettaglio TEXT)`,
  `CREATE TABLE IF NOT EXISTS frasi (codice TEXT NOT NULL, id TEXT NOT NULL, giorno TEXT NOT NULL, quando TEXT, testo TEXT NOT NULL DEFAULT '', capito TEXT NOT NULL DEFAULT '', esito TEXT NOT NULL DEFAULT '', sistemata INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (codice, id))`,
  `CREATE TABLE IF NOT EXISTS tocchi (codice TEXT NOT NULL, giorno TEXT NOT NULL, evento TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (codice, giorno, evento))`,
  `CREATE TABLE IF NOT EXISTS errori_app (codice TEXT NOT NULL, giorno TEXT NOT NULL, messaggio TEXT NOT NULL, versione TEXT, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (codice, giorno, messaggio))`,
  `CREATE TABLE IF NOT EXISTS segnalazioni (id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL, quando TEXT NOT NULL, testo TEXT NOT NULL, versione TEXT, stato TEXT NOT NULL DEFAULT 'nuova')`,
];
let _tabellePronte = null;
export function preparaTabelle(db) {
  if (!_tabellePronte) _tabellePronte = (async () => {
    for (const sql of TABELLE_NUOVE) await db.prepare(sql).run();
    for (const [t, col] of COLONNE_NUOVE) { try { await db.prepare(`ALTER TABLE ${t} ADD COLUMN ${col}`).run(); } catch (e) { /* c'è già */ } }
    for (const sql of INDICI) { try { await db.prepare(sql).run(); } catch (e) { /* la tabella non c'è ancora */ } }
  })().catch(e => { _tabellePronte = null; throw e; });
  return _tabellePronte;
}
export const _rifaiTabelle = () => { _tabellePronte = null; };   // per le prove (un database nuovo ogni volta)
async function aggiungiUso(db, codice, giorno, piu) {
  const campi = CAMPI_USO.filter(c => piu[c]);
  if (!campi.length) return;
  await db.prepare(`INSERT INTO uso (codice, giorno, ${campi.join(', ')}) VALUES (?, ?, ${campi.map(() => '?').join(', ')})
    ON CONFLICT (codice, giorno) DO UPDATE SET ${campi.map(c => `${c} = ${c} + excluded.${c}`).join(', ')}`)
    .bind(codice, giorno, ...campi.map(c => piu[c])).run();
}
async function aggiungiAzioni(db, codice, giorno, nomi) {
  const conta = {};
  nomi.forEach(n => { const k = String(n).replace(/[^a-z_]/g, '').slice(0, 40); if (k) conta[k] = (conta[k] || 0) + 1; });
  for (const [azione, n] of Object.entries(conta)) {
    await db.prepare('INSERT INTO azioni (codice, giorno, azione, n) VALUES (?, ?, ?, ?) ON CONFLICT (codice, giorno, azione) DO UPDATE SET n = n + excluded.n')
      .bind(codice, giorno, azione, n).run();
  }
}

// (1/1, controllo generale) Nei messaggi passano SOLO i pezzi che manda l'app: testo, attrezzo usato (tool_use), risultato di un attrezzo
// (tool_result, con dentro solo testo). Immagini, documenti e tutto il resto NO: si possono passare "per indirizzo" (poche lettere per noi,
// centinaia di migliaia di token per Anthropic) e la spesa stimata sui caratteri non li vedeva: il tetto in euro si sfondava.
// Ogni pezzo si RIFÀ coi soli campi conosciuti. La memoria (cache) solo quella corta: quella da un'ora costa il doppio.
const memoria = b => (b.cache_control && typeof b.cache_control === 'object' ? { cache_control: { type: 'ephemeral' } } : {});
const pezzoTesto = b => ({ type: 'text', text: b.text, ...memoria(b) });
// un testo, o un elenco di pezzi di solo testo; null = c'è dentro altro
function soloTesto(c) {
  if (typeof c === 'string') return c;
  if (!Array.isArray(c)) return null;
  const out = [];
  for (const b of c) { if (!b || b.type !== 'text' || typeof b.text !== 'string') return null; out.push(pezzoTesto(b)); }
  return out;
}
export function pulisciMessaggi(lista) {
  const out = [];
  for (const m of lista) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return null;
    if (typeof m.content === 'string') { out.push({ role: m.role, content: m.content }); continue; }
    if (!Array.isArray(m.content)) return null;
    const pezzi = [];
    for (const b of m.content) {
      if (!b || typeof b !== 'object') return null;
      if (b.type === 'text' && typeof b.text === 'string') pezzi.push(pezzoTesto(b));
      else if (b.type === 'tool_use' && m.role === 'assistant' && typeof b.id === 'string' && typeof b.name === 'string')
        pezzi.push({ type: 'tool_use', id: b.id, name: b.name, input: b.input && typeof b.input === 'object' && !Array.isArray(b.input) ? b.input : {} });
      else if (b.type === 'tool_result' && m.role === 'user' && typeof b.tool_use_id === 'string') {
        const c = b.content == null ? '' : soloTesto(b.content);
        if (c == null) return null;
        pezzi.push({ type: 'tool_result', tool_use_id: b.tool_use_id, content: c, ...(b.is_error ? { is_error: true } : {}), ...memoria(b) });
      } else return null;
    }
    out.push({ role: m.role, content: pezzi });
  }
  return out;
}

// ---------- POST /v1/messages: il cuore ----------
async function messaggi(request, env) {
  const db = env.DB, L = limiti(env);
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;

  let corpo, lunghezza = 0;
  try {
    const testo = await request.text();
    if (testo.length > MAX_CARATTERI) return no(413, 'troppo_grande', 'Richiesta troppo grande');
    // (1/1) la stima si fa sui BYTE, non sulle lettere: una lettera cinese o una faccina sono 3-4 byte e almeno un token intero
    lunghezza = new TextEncoder().encode(testo).length;
    const letto = JSON.parse(testo);
    if (!letto || typeof letto !== 'object' || !Array.isArray(letto.messages)) return no(400, 'corpo', 'Richiesta non leggibile');
    corpo = Object.fromEntries(CAMPI_RICHIESTA.filter(k => k in letto).map(k => [k, letto[k]]));
  } catch (e) { return no(400, 'corpo', 'Richiesta non leggibile'); }
  // (1/1) solo testo e attrezzi nei messaggi e nelle istruzioni (vedi pulisciMessaggi)
  corpo.messages = pulisciMessaggi(corpo.messages);
  if (!corpo.messages) return no(400, 'corpo', 'Richiesta non leggibile');
  if (corpo.system == null) delete corpo.system;
  if ('system' in corpo) { corpo.system = soloTesto(corpo.system); if (corpo.system == null) return no(400, 'corpo', 'Richiesta non leggibile'); }
  if ('cache_control' in corpo) corpo.cache_control = { type: 'ephemeral' };
  const modello = corpo.model in PREZZI ? corpo.model : 'claude-haiku-5-5';
  corpo.model = modello;
  // (31/12, collaudo) mai sotto 1: un numero negativo dava una spesa stimata negativa, che CANCELLAVA la spesa segnata (e i tetti in euro non scattavano più)
  corpo.max_tokens = Math.max(1, Math.min(Math.round(numero(corpo.max_tokens, 1200)) || 1200, MAX_TOKENS));
  // (28/12) Passano solo gli attrezzi dell'app (quelli con il loro schema). Quelli che Anthropic esegue e fa pagare a parte
  // (ricerche sul web, calcoli) il server non li vede e nessun tetto li fermerebbe: l'app non li usa, quindi si buttano.
  if ('tools' in corpo) {
    corpo.tools = (Array.isArray(corpo.tools) ? corpo.tools : []).filter(t => t && typeof t === 'object' && t.input_schema && (t.type == null || t.type === 'custom'));
    if (!corpo.tools.length) delete corpo.tools;
  }
  const preventivo = modello === MODELLO_PREVENTIVI;
  const tipo = String(request.headers.get('X-Tipo') || 'altro');
  // (31/12, collaudo) Cos'è una "frase" lo decide il server, non il telefono: ogni richiesta che NON è il seguito di una frase
  // (cioè che non riporta il risultato di un attrezzo). Prima bastava cambiare X-Tipo per non farsi contare.
  // (1/1, controllo generale) Non basta un tool_result in fondo (si inventa): è un seguito solo se il messaggio PRIMA è dell'assistente e ha
  // usato proprio quegli attrezzi (stesso id), e se la conversazione non ha più giri di quanti ne fa l'app per una frase.
  // Più sotto, a chiamata segnata: i seguiti di oggi non possono essere più di quelli che le frasi di oggi permettono.
  const ultimo = corpo.messages[corpo.messages.length - 1], penultimo = corpo.messages[corpo.messages.length - 2];
  const risultati = ultimo && ultimo.role === 'user' && Array.isArray(ultimo.content) ? ultimo.content.filter(x => x.type === 'tool_result') : [];
  const usati_prima = new Set(penultimo && penultimo.role === 'assistant' && Array.isArray(penultimo.content) ? penultimo.content.filter(x => x.type === 'tool_use').map(x => x.id) : []);
  const seguito = risultati.length > 0 && risultati.every(r => usati_prima.has(r.tool_use_id)) && corpo.messages.filter(m => m.role === 'assistant').length < GIRI_MASSIMI;
  let frase = !preventivo && (tipo === 'frase' || !seguito);

  // I tetti: oggi, questo mese per lui, questo mese per tutti
  const giorno = oggi(), mese = giorno.slice(0, 7) + '-01';
  // (24/12) Ogni account ha un piano: Prova (gratis, a tempo) oppure Pro. Finita la prova, Parla si ferma
  // (l'app a mano e la copia online continuano). Il titolare allunga la prova o mette Pro dal pannello.
  // (24/12 sera) Il gratis dopo la prova: passano 2 preventivi al mese e (30/12) 5 frasi al giorno (GRATIS).
  // Il conto si fa qui e non sul telefono, così non si aggira.
  let gratis = false, pro = false, tettoFrasi = null;
  {
    const imp = await impostazioniAdmin(db), p = pianoDi(c.utente, giorno, imp.giorni_prova || 30);
    if (p.tipo === 'bloccato') return no(403, 'bloccato', 'Account fermato');
    // (31/12, il titolare) Solo Prova e Pro. La prova ha i limiti dal primo giorno (GRATIS); finita la prova l'assistente è fermo.
    if (p.tipo === 'finita') return no(403, 'prova_finita', 'Prova finita');
    gratis = p.tipo === 'prova'; pro = p.tipo === 'pro';
    tettoFrasi = c.utente.frasi_mese != null ? c.utente.frasi_mese : (pro ? imp.frasi_mese_pro : imp.frasi_mese_prova);
  }
  // (28/12) PRIMA si segna la chiamata (con una spesa stimata per eccesso), POI si guardano i tetti: i conti che si leggono
  // contengono già questa richiesta e tutte quelle partite insieme. Prima si guardava, si aspettava l'assistente e solo dopo
  // si scriveva: trenta richieste mandate nello stesso momento vedevano tutte "zero" e passavano tutte.
  const [pe, pu] = PREZZI[modello];
  const stima = (lunghezza / 3 * pe + corpo.max_tokens * pu) / 1e6;
  const messo = { chiamate: 1, frasi: frase ? 1 : 0, preventivi: preventivo ? 1 : 0, costo_usd: stima, costo_prova_usd: pro ? 0 : stima };
  await aggiungiUso(db, codice, giorno, messo);
  let messoTel = false, telefono = null;
  // (1/1, controllo generale) Da qui in poi, se una domanda al database sbaglia, quello che è stato segnato si toglie (vedi il catch più sotto):
  // prima restavano contate la frase e la spesa di una chiamata mai fatta.
  try {
  // (1/1) Un "seguito" vale solo se oggi c'è una frase che lo regge: al massimo GIRI_MASSIMI chiamate per frase (i preventivi non c'entrano).
  // Il conto si legge DOPO aver segnato: richieste mandate insieme si vedono tra loro. Un seguito di troppo conta come una frase.
  if (!frase && !preventivo) {
    const o = await db.prepare('SELECT frasi, chiamate, preventivi FROM uso WHERE codice = ? AND giorno = ?').bind(codice, giorno).first() || { frasi: 0, chiamate: 0, preventivi: 0 };
    if (o.chiamate - o.preventivi > o.frasi * GIRI_MASSIMI) { await aggiungiUso(db, codice, giorno, { frasi: 1 }); frase = true; messo.frasi = 1; }
  }
  // (31/12, collaudo) In prova frasi e preventivi si contano anche sul TELEFONO: due Google sullo stesso telefono non hanno 5 frasi a testa
  const imprTel = gratis ? await improntaTelefono(env, c.utente.sessione_dispositivo)   /* il telefono con cui è ENTRATO, non un'intestazione che si può togliere */ : null; telefono = imprTel ? 't:' + imprTel.slice(0, 24) : null;
  if (telefono && (messo.frasi || messo.preventivi)) { await aggiungiUso(db, telefono, giorno, { frasi: messo.frasi, preventivi: messo.preventivi }); messoTel = true; }
  const togli = async (resta = {}, tieniChiamata = false) => { if (messoTel) await aggiungiUso(db, telefono, giorno, { frasi: -messo.frasi, preventivi: -messo.preventivi }); return togliSuo(resta, tieniChiamata); };
  const togliSuo = (resta = {}, tieniChiamata = false) => aggiungiUso(db, codice, giorno, { chiamate: tieniChiamata ? 0 : -1, frasi: -messo.frasi, preventivi: -messo.preventivi, costo_usd: -stima, costo_prova_usd: -messo.costo_prova_usd, ...resta });
  const fermo = async (stato, motivo, testo) => { await togli(); return no(stato, motivo, testo); };
  if (frase && tettoFrasi != null) {
    const f = await db.prepare('SELECT COALESCE(SUM(frasi), 0) AS n FROM uso WHERE codice = ? AND giorno >= ?').bind(codice, mese).first();
    if (f.n > tettoFrasi) return fermo(429, 'limite_mese', 'Frasi del mese finite');
  }
  // I tetti di sicurezza al giorno e al mese, uguali per tutti (quelli del piano sono qui sopra)
  const frasiGiorno = L.frasiGiorno, preventiviMese = L.preventiviMese;
  const chiamateGiorno = Math.max(L.chiamateGiorno, frasiGiorno * 4);
  const usoOggi = await db.prepare('SELECT frasi, chiamate FROM uso WHERE codice = ? AND giorno = ?').bind(codice, giorno).first() || { frasi: 0, chiamate: 0 };
  // (30/12, scelta del titolare) Piano gratis: 5 frasi al giorno (prima Parla era fermo del tutto). Il conto è qui, non sul telefono.
  const telOggi = telefono ? await db.prepare('SELECT frasi FROM uso WHERE codice = ? AND giorno = ?').bind(telefono, giorno).first() || { frasi: 0 } : { frasi: 0 };
  if (gratis && !preventivo && (usoOggi.frasi > GRATIS.frasi_giorno || telOggi.frasi > GRATIS.frasi_giorno || usoOggi.chiamate > GRATIS.frasi_giorno * 6)) return fermo(403, 'frasi_gratis', 'Frasi gratis di oggi finite');
  if (frase && usoOggi.frasi > frasiGiorno) return fermo(429, 'limite_giorno', 'Frasi di oggi finite');
  if (usoOggi.chiamate > chiamateGiorno) return fermo(429, 'limite_giorno', 'Frasi di oggi finite');
  if (preventivo) {
    const p = await db.prepare('SELECT COALESCE(SUM(preventivi), 0) AS n FROM uso WHERE codice = ? AND giorno >= ?').bind(codice, mese).first();
    const pt = telefono ? await db.prepare('SELECT COALESCE(SUM(preventivi), 0) AS n FROM uso WHERE codice = ? AND giorno >= ?').bind(telefono, mese).first() : { n: 0 };
    if (gratis && (p.n > GRATIS.preventivi_mese || pt.n > GRATIS.preventivi_mese)) return fermo(403, 'preventivi_gratis', 'Preventivi gratis del mese finiti');
    if (p.n > preventiviMese) return fermo(429, 'limite_preventivi', 'Preventivi del mese finiti');
  }
  const suo = await db.prepare('SELECT COALESCE(SUM(costo_usd), 0) AS usd FROM uso WHERE codice = ? AND giorno >= ?').bind(codice, mese).first();
  const tettoSuo = pro ? L.tettoPersonaEuro : Math.min(L.tettoPersonaEuro, L.tettoPersonaProvaEuro);
  if ((suo.usd - stima) * L.euroPerDollaro >= tettoSuo) return fermo(429, 'tetto_persona', 'Assistente del mese finito');
  const tutti = await db.prepare('SELECT COALESCE(SUM(costo_usd), 0) AS usd, COALESCE(SUM(costo_prova_usd), 0) AS prove FROM uso WHERE giorno >= ?').bind(mese).first();
  if ((tutti.usd - stima) * L.euroPerDollaro >= L.tettoMeseEuro) return fermo(429, 'tetto', 'Assistente del mese finito per tutti');
  if (!pro && (tutti.prove - stima) * L.euroPerDollaro >= L.tettoProveEuro) return fermo(429, 'tetto', 'Assistente del mese finito per chi prova');

  // Passa la richiesta all'assistente con la chiave che sta solo qui
  const inizio = Date.now();
  let resp, risposta;
  try {
    resp = await chiamaAnthropic(env, corpo);
    risposta = await resp.text();
  } catch (e) {
    await togli({ errori: 1 });
    return no(502, 'rete', 'Il servizio AI non risponde');
  }
  const ms = Date.now() - inizio;
  if (!resp.ok) {
    // (1/1) Se è Anthropic che non ce la fa (500, 529 "sono pieno") la chiamata non resta nel conto dei giri: in prova 30 errori suoi
    // chiudevano Parla per tutto il giorno con "frasi gratis finite". Una richiesta rifiutata perché scritta male (4xx) invece resta contata.
    await togli({ errori: 1, ms }, resp.status < 500);
    return new Response(risposta, { status: resp.status, headers: { 'Content-Type': 'application/json', ...CORS } });
  }
  // (1/1) L'assistente ha risposto (e si paga): la risposta arriva al telefono anche se qui sotto il database sbaglia. Prima tornava "errore",
  // il telefono riprovava e si pagava due volte. Se non si riesce a scrivere la spesa vera, resta quella stimata (che è per eccesso).
  try {
    let dati = {};
    try { dati = JSON.parse(risposta); } catch (e) { /* niente */ }
    const u = dati.usage || {};
    const costo = costoDollari(u, modello);
    await aggiungiUso(db, codice, giorno, {   // la chiamata è già segnata: qui la spesa stimata diventa quella vera
      ms,
      token_in: (+u.input_tokens || 0) + (+u.cache_creation_input_tokens || 0) + (+u.cache_read_input_tokens || 0),
      token_out: +u.output_tokens || 0, costo_usd: costo - stima, costo_prova_usd: pro ? 0 : costo - stima, costo_prev_usd: preventivo ? costo : 0,
    });
    // Cosa chiede: i nomi degli attrezzi usati (nuovo_lavoro, pagamento...), mai il contenuto
    const usati = (Array.isArray(dati.content) ? dati.content : []).filter(b => b && b.type === 'tool_use').map(b => b.name);
    if (preventivo) usati.push('preventivo');
    await aggiungiAzioni(db, codice, giorno, usati);
  } catch (e) { console.error('conti dopo la risposta', e && e.message || e); }
  return new Response(risposta, { status: 200, headers: { 'Content-Type': 'application/json', ...CORS } });
  } catch (e) {
    // un guasto del database a metà dei controlli: via la frase e la spesa stimata, poi l'errore pulito di sempre
    try { if (messoTel) await aggiungiUso(db, telefono, giorno, { frasi: -messo.frasi, preventivi: -messo.preventivi }); } catch (x) { /* pazienza */ }
    try { await aggiungiUso(db, codice, giorno, { chiamate: -1, frasi: -messo.frasi, preventivi: -messo.preventivi, costo_usd: -stima, costo_prova_usd: -messo.costo_prova_usd }); } catch (x) { /* pazienza */ }
    throw e;
  }
}

// La vera chiamata. Senza chiave e con PROVA=1 (solo sul computer) risponde una risposta finta: niente soldi spesi.
async function chiamaAnthropic(env, corpo) {
  if (!env.ANTHROPIC_KEY && env.PROVA === '1') {
    return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Risposta di prova (server senza chiave)' }], stop_reason: 'end_turn',
      usage: { input_tokens: 2000, output_tokens: 60 } }), { status: 200 });
  }
  if (!env.ANTHROPIC_KEY) return new Response(JSON.stringify({ type: 'error', error: { type: 'senza_chiave', message: 'Manca la chiave sul server' } }), { status: 500 });
  return fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(corpo),
  });
}

// ---------- POST /conta: Annulla e "Da confermare" (li sa solo il telefono) ----------
async function conta(request, env) {
  const corpo = await leggiCorpo(request);
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;
  const n = v => Math.max(0, Math.min(20, Math.round(numero(v, 0))));
  await aggiungiUso(env.DB, codice, oggi(), { annullate: n(corpo.annullate), conferme: n(corpo.conferme) });
  return json({ ok: true });
}

// ---------- (16/12) POST /misure: per migliorare l'app ----------
// L'app manda (al massimo qualche volta al giorno): versione, primi passi, tocchi per giorno, errori, e — solo se
// l'interruttore "Aiutami a migliorare l'assistente" è acceso — le frasi con com'è andata.
// Tocchi ed errori sono il TOTALE del giorno: rimandarli non conta doppio. Le frasi si aggiornano per id.
const GIORNI_FRASI = 60;
const ESITI = ['fatta', 'annullata', 'da_confermare', 'confermata', 'scartata', 'risposta', 'non_capita', 'errore'];
const testoCorto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// (1/1, controllo generale) Un giorno VERO (niente 9999-99-99 né 30 febbraio: rompevano il pannello) e non oltre domani
// (domani sì: l'orologio di un telefono può essere un po' avanti).
export const giornoValido = g => { if (typeof g !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(g)) return false; const d = new Date(g + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === g && g <= piuGiorni(oggi(), 1); };
// (1/1) Quante righe può scrivere UNA persona (tocchi ed errori: negli ultimi 30 giorni; frasi: in tutto, durano 60 giorni): oltre, le righe che ci sono si aggiornano ma non se ne aggiungono (prima 15.000 l'ora, per sempre)
const RIGHE_TOCCHI = 3000, RIGHE_ERRORI = 500, RIGHE_FRASI = 9000, GIORNI_ERRORI = 90;
async function misure(request, env) {
  const db = env.DB;
  const corpo = await leggiCorpo(request);
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;
  // (31/12, collaudo) un tetto: prima si poteva riempire il database a raffica
  if (await segnaTentativo(db, 'm:' + codice) > 30) return no(429, 'troppe', 'Troppe richieste: riprova tra un’ora');
  const g = oggi(), daQui = piuGiorni(g, -30), lista = [];
  const ha = await db.prepare('SELECT (SELECT COUNT(*) FROM tocchi WHERE codice = ?1 AND giorno >= ?2) AS tocchi, (SELECT COUNT(*) FROM errori_app WHERE codice = ?1 AND giorno >= ?2) AS errori, (SELECT COUNT(*) FROM frasi WHERE codice = ?1) AS frasi').bind(codice, daQui).first() || { tocchi: 0, errori: 0, frasi: 0 };
  const versione = versioneCorta(corpo.versione) || null;
  // (versione e primi passi li manda già /account/profilo, sulla riga dell'utente)
  // Tocchi: { giorno: { evento: n } }, solo gli ultimi 30 giorni
  let quanti = 0;
  for (const [giorno, eventi] of Object.entries(corpo.tocchi && typeof corpo.tocchi === 'object' ? corpo.tocchi : {})) {
    if (!giornoValido(giorno) || giorno < daQui || giorno > g || !eventi || typeof eventi !== 'object') continue;
    for (const [evento, n] of Object.entries(eventi)) {
      const e = String(evento).toLowerCase().replace(/[^a-z0-9_:-]/g, '').slice(0, 50);
      if (!e || ++quanti > 400) continue;
      const quante = Math.max(0, Math.min(100000, Math.round(numero(n, 0))));
      lista.push(ha.tocchi + quanti > RIGHE_TOCCHI ? db.prepare('UPDATE tocchi SET n = ?4 WHERE codice = ?1 AND giorno = ?2 AND evento = ?3').bind(codice, giorno, e, quante)
        : db.prepare('INSERT INTO tocchi (codice, giorno, evento, n) VALUES (?, ?, ?, ?) ON CONFLICT (codice, giorno, evento) DO UPDATE SET n = excluded.n').bind(codice, giorno, e, quante));
    }
  }
  // Errori dell'app: [{ giorno, messaggio, n }]
  let nErr = 0;
  for (const er of (Array.isArray(corpo.errori) ? corpo.errori : []).slice(0, 30)) {
    if (!er || !giornoValido(er.giorno) || er.giorno < daQui) continue;
    const m = testoCorto(er.messaggio, 160); if (!m) continue;
    const volte = Math.max(1, Math.min(10000, Math.round(numero(er.n, 1))));
    lista.push(ha.errori + ++nErr > RIGHE_ERRORI ? db.prepare('UPDATE errori_app SET n = ?4, versione = ?5 WHERE codice = ?1 AND giorno = ?2 AND messaggio = ?3').bind(codice, er.giorno, m, volte, versione)
      : db.prepare('INSERT INTO errori_app (codice, giorno, messaggio, versione, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT (codice, giorno, messaggio) DO UPDATE SET n = excluded.n, versione = excluded.versione').bind(codice, er.giorno, m, versione, volte));
  }
  // Frasi: [{ id, quando, testo, capito, esito }] — il "sistemata" del titolare non si tocca
  let nFrasi = 0;
  for (const f of (Array.isArray(corpo.frasi) ? corpo.frasi : []).slice(0, 60)) {
    const id = testoCorto(f && f.id, 40), testo = testoCorto(f && f.testo, 500);
    if (!id || !testo) continue;
    const quando = new Date(numero(f.quando, Date.now()));
    const giorno = oggi(isNaN(quando) ? new Date() : quando);
    // (1/1) una frase non può essere di dopodomani: quelle "del 2099" non venivano mai cancellate
    if (giorno < piuGiorni(g, -GIORNI_FRASI) || giorno > piuGiorni(g, 1)) continue;
    const esito = ESITI.includes(f.esito) ? f.esito : '';
    lista.push(ha.frasi + ++nFrasi > RIGHE_FRASI ? db.prepare('UPDATE frasi SET capito = ?3, esito = ?4 WHERE codice = ?1 AND id = ?2').bind(codice, id, testoCorto(f.capito, 500), esito)
      : db.prepare(`INSERT INTO frasi (codice, id, giorno, quando, testo, capito, esito) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (codice, id) DO UPDATE SET capito = excluded.capito, esito = excluded.esito`)
      .bind(codice, id, giorno, isNaN(quando) ? ora() : quando.toISOString(), testo, testoCorto(f.capito, 500), esito));
  }
  // Le frasi più vecchie di 60 giorni si cancellano da sole (1/1: anche quelle con una data nel futuro, rimaste da prima)
  lista.push(db.prepare('DELETE FROM frasi WHERE giorno < ? OR giorno > ?').bind(piuGiorni(g, -GIORNI_FRASI), piuGiorni(g, 1)));
  // (1/1) e gli errori dell'app più vecchi di 90 giorni (prima restavano per sempre), o con un giorno che non esiste / nel futuro
  lista.push(db.prepare('DELETE FROM errori_app WHERE giorno < ? OR giorno > ?').bind(piuGiorni(g, -GIORNI_ERRORI), piuGiorni(g, 1)));
  // (30/12) e anche i tentativi (password, codici, sveglie) più vecchi di un giorno: valgono un'ora, poi non servono più
  lista.push(db.prepare('DELETE FROM tentativi WHERE ora < ?').bind(new Date(Date.now() - 864e5).toISOString().slice(0, 13)));
  await db.batch(lista);
  return json({ ok: true });
}
export function piuGiorni(g, n) { const d = new Date(g + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// ---------- (16/12) POST /segnala: "Segnala un problema" arriva nella paginetta (al massimo 20 al giorno) ----------
async function segnala(request, env) {
  const db = env.DB;
  const corpo = await leggiCorpo(request);
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;
  const testo = String(corpo.testo || '').trim().slice(0, 4000);
  if (!testo) return no(400, 'vuota', 'Scrivi cosa non va');
  // (1/1) le ultime 24 ore: prima si confrontava il giorno di Roma con l'ora di Londra, e tra mezzanotte e l'una (le due d'estate) il tetto non valeva
  const n = await db.prepare('SELECT COUNT(*) AS n FROM segnalazioni WHERE codice = ? AND quando >= ?').bind(codice, new Date(Date.now() - 864e5).toISOString()).first();
  if (n && n.n >= 20) return no(429, 'troppe', 'Troppe segnalazioni oggi');
  await db.prepare('INSERT INTO segnalazioni (codice, quando, testo, versione) VALUES (?, ?, ?, ?)').bind(codice, ora(), testo, versioneCorta(corpo.versione) || null).run();
  return json({ ok: true });
}

// ---------- La paginetta del titolare ----------
function passwordGiusta(request, env) {
  const vera = String(env.PASSWORD_PANNELLO || '');
  const data = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (vera.length < 8 || data.length !== vera.length) return false;
  let diff = 0;
  for (let i = 0; i < vera.length; i++) diff |= vera.charCodeAt(i) ^ data.charCodeAt(i);
  return diff === 0;
}
// (30/12) Dopo 10 password sbagliate in un'ora dallo stesso indirizzo di rete il pannello non risponde più fino all'ora dopo
// (nemmeno alla password giusta: sennò chi tira a indovinare continuerebbe). Prima c'era solo l'attesa qui sotto, e le
// richieste mandate insieme non si aspettano tra loro. Ogni richiesta si segna PRIMA di guardare la password, così anche
// cento mandate nello stesso momento vengono contate; se la password è giusta il segno si toglie: non è uno sbaglio.
const SBAGLI_PANNELLO = 40;   // richieste sbagliate in un'ora (il pannello ne manda 4 insieme)
// (31/12, collaudo) Il conto vero è sulle password DIVERSE provate: 10 in un'ora per rete. Prima chi tirava a indovinare ne provava 40
// (una richiesta per password). La stessa password sbagliata mandata 4 volte insieme dal pannello conta una.
const PASSWORD_DIVERSE = 10;
const corta = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
const CAMPI_REGISTRO = ['id', 'utente', 'piano', 'stato', 'pro_fino', 'prova_fino', 'importo', 'mesi', 'giorni_prova', 'prezzo_mese', 'prezzo_anno', 'frasi_mese_prova', 'frasi_mese_pro'];
const scriviRegistro = (db, strada, rete, dettaglio) => db.prepare('INSERT INTO registro_pannello (quando, strada, rete, dettaglio) VALUES (?, ?, ?, ?)').bind(new Date().toISOString(), String(strada).slice(0, 40), rete, String(dettaglio || '').slice(0, 300)).run().catch(() => {});
async function pannello(request, env, url) {
  const db = env.DB, L = limiti(env), rete = await impronta(request, env), chi = 'p:' + rete;
  const diverse = async () => ((await db.prepare('SELECT COUNT(*) AS n FROM tentativi WHERE chi LIKE ? AND ora = ?').bind('q:' + rete + ':%', oraTonda()).first()) || { n: 0 }).n;
  const basta = () => no(429, 'troppi_tentativi', 'Troppe password sbagliate: riprova tra un’ora');
  if (await segnaTentativo(db, chi) > numero(env.SBAGLI_PANNELLO, SBAGLI_PANNELLO) || await diverse() >= PASSWORD_DIVERSE) return basta();
  if (!passwordGiusta(request, env)) {
    const data = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (await segnaTentativo(db, 'q:' + rete + ':' + await corta((env.SALE || '') + data)) === 1) await scriviRegistro(db, 'password sbagliata', rete, '');
    const quante = await diverse();
    await new Promise(r => setTimeout(r, 400));   // chi prova password a caso va piano
    return quante > PASSWORD_DIVERSE ? basta() : no(401, 'password', 'Password sbagliata');
  }
  await db.prepare('UPDATE tentativi SET n = n - 1 WHERE chi = ? AND ora = ? AND n > 0').bind(chi, oraTonda()).run();
  const strada = url.pathname.replace('/pannello/api/', '');
  // Ogni cosa FATTA dal pannello resta scritta (i valori no: solo su chi e che cosa)
  if (request.method === 'POST') {
    const c = await leggiCorpo(request.clone());
    await scriviRegistro(db, strada, rete, CAMPI_REGISTRO.filter(k => c && c[k] != null && c[k] !== '').map(k => k + '=' + String(c[k]).slice(0, 40)).join(' · '));
  }
  // (1/1) e anche lo scarico dell'elenco con tutte le email (è la prima cosa che farebbe chi ruba la password)
  if (request.method === 'GET' && strada === 'admin/csv') await scriviRegistro(db, strada, rete, 'scaricato l’elenco delle persone');
  if (request.method === 'GET' && strada === 'registro') return json({ righe: (await db.prepare('SELECT quando, strada, rete, dettaglio FROM registro_pannello ORDER BY id DESC LIMIT 200').all()).results });
  if (strada.startsWith('admin/')) return admin(request, env, url, strada.slice(6), { json, no, oggi, L });
  if (request.method === 'GET' && strada === 'dati') {
    const da = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('da') || '') ? url.searchParams.get('da') : oggi().slice(0, 7) + '-01';
    const [uso, azioni, frasi, tocchi, errori, segnalazioni] = await Promise.all([
      db.prepare('SELECT * FROM uso WHERE giorno >= ? ORDER BY giorno').bind(da).all(),
      db.prepare('SELECT * FROM azioni WHERE giorno >= ?').bind(da).all(),
      db.prepare('SELECT * FROM frasi WHERE giorno >= ? ORDER BY quando DESC LIMIT 2000').bind(piuGiorni(oggi(), -GIORNI_FRASI)).all(),
      db.prepare('SELECT * FROM tocchi WHERE giorno >= ?').bind(da).all(),
      db.prepare('SELECT * FROM errori_app WHERE giorno >= ? ORDER BY giorno DESC').bind(da).all(),
      db.prepare(`SELECT * FROM segnalazioni WHERE stato = 'nuova' OR quando >= ? ORDER BY quando DESC LIMIT 200`).bind(piuGiorni(oggi(), -60)).all(),
    ]);
    // (24/12) Chi è entrato con Google: chi è, da quando, e com'è messa la sua copia online (mai i dati dentro la copia)
    await preparaAccount(db);
    const iscritti = await db.prepare(`SELECT u.id, u.email, u.nome, u.creato, u.ultimo_accesso, u.piano, c.quando AS copia_quando, c.lavori AS copia_lavori, c.clienti AS copia_clienti
      FROM utenti u LEFT JOIN copie c ON c.utente = u.id AND c.quale = 'ultima' ORDER BY u.creato DESC LIMIT 2000`).all();
    return json({ oggi: oggi(), da, limiti: L, iscritti: iscritti.results, uso: uso.results, azioni: azioni.results,
      frasi: frasi.results, tocchi: tocchi.results, errori: errori.results, segnalazioni: segnalazioni.results });
  }
  if (request.method === 'POST' && strada === 'frase') {
    const corpo = await leggiCorpo(request);
    await db.prepare('UPDATE frasi SET sistemata = ? WHERE codice = ? AND id = ?').bind(corpo.sistemata ? 1 : 0, testoCorto(corpo.codice, 40), testoCorto(corpo.id, 40)).run();
    return json({ ok: true });
  }
  if (request.method === 'POST' && strada === 'segnalazione') {
    const corpo = await leggiCorpo(request);
    await db.prepare('UPDATE segnalazioni SET stato = ? WHERE id = ?').bind(corpo.stato === 'risolta' ? 'risolta' : 'nuova', Math.round(numero(corpo.id, 0))).run();
    return json({ ok: true });
  }
  return no(404, 'strada', 'Strada sconosciuta');
}

// ======== NOTIFICHE AD APP CHIUSA: le sveglie (10/12, scelta B di prove/notifiche-come-i-grandi.html) ========
// Il telefono manda l'indirizzo del suo servizio push e le ORE in cui deve suonare (solo numeri).
// Ogni minuto (cron) il server manda una sveglia VUOTA a chi deve suonare: il telefono si sveglia e mostra
// le notifiche che si era già scritto da solo (public/sw-notifiche.js → mostraQuelleDovute).
// Solo i servizi push veri (niente indirizzi a caso: il server non deve chiamare chiunque)
// (1/1) di Google solo fcm.googleapis.com (prima passava tutto googleapis.com: il server chiamava anche indirizzi che non sono telefoni)
const SERVIZI_PUSH = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;
// (28/12) Le notifiche non si fermano più dopo una settimana senza aprire l'app: il telefono manda le ore di 3 mesi.
// (1/1, controllo generale) Questa strada non chiede l'account: da una rete sola si scrivevano 36.000 righe l'ora (60 richieste × 600 ore,
// ognuna con un indirizzo di 1.000 lettere). Ora:
//  - le ore per telefono restano 600 (un telefono vero ne manda 2-6 al giorno per 90 giorni: 200-540);
//  - l'indirizzo push al massimo 600 lettere (quelli veri sono 150-450);
//  - al massimo 5 telefoni NUOVI (mai visti) l'ora dalla stessa rete (SVEGLIE_TELEFONI_ORA): un telefono già conosciuto non viene mai fermato;
//  - in tutto al massimo 150.000 ore scritte (SVEGLIE_RIGHE_MAX, circa 300 telefoni veri): oltre, i telefoni nuovi aspettano e nei registri
//    resta una riga. Meglio qualche notifica in meno che il database pieno (a database pieno l'assistente si ferma per tutti).
const MAX_SVEGLIE = 600, GIORNI_AVANTI = 93, MAX_INDIRIZZO_PUSH = 600;
export const endpointValido = e => typeof e === 'string' && e.length <= MAX_INDIRIZZO_PUSH && SERVIZI_PUSH.test(e);

// POST /sveglie { endpoint, dispositivo, quando: [ms, ...] } → sostituisce le sveglie future di quel telefono
async function sveglie(request, env) {
  const db = env.DB;
  const corpo = await leggiCorpo(request);
  if (!endpointValido(corpo.endpoint)) return no(400, 'endpoint', 'Indirizzo push non valido');
  // (30/12) Questa strada non chiede di essere entrati: chi ne manda a raffica riempirebbe la coda delle sveglie vere.
  // Un limite largo per indirizzo di rete (un telefono ne manda una quando cambiano i suoi promemoria; se viene fermato riprova da solo).
  const rete = await impronta(request, env);
  if (await segnaTentativo(db, 's:' + rete) > limiti(env).sveglieOra) return no(429, 'troppe', 'Troppe richieste: riprova tra un’ora');
  // (1/1) i telefoni nuovi (mai visti) si contano per rete: ognuno una volta sola nell'ora, anche se manda più richieste
  if (!await db.prepare('SELECT 1 AS c FROM iscritti WHERE endpoint = ?').bind(corpo.endpoint).first()) {
    await segnaTentativo(db, 'sn:' + rete + ':' + await corta(corpo.endpoint));
    const nuovi = (await db.prepare('SELECT COUNT(*) AS n FROM tentativi WHERE chi LIKE ? AND ora = ?').bind('sn:' + rete + ':%', oraTonda()).first() || { n: 0 }).n;
    if (nuovi > limiti(env).sveglieTelefoniOra) return no(429, 'troppe', 'Troppe richieste: riprova tra un’ora');
    if ((await db.prepare('SELECT COUNT(*) AS n FROM sveglie').first() || { n: 0 }).n >= limiti(env).sveglieRigheMax) { console.error('sveglie: tabella piena, telefono nuovo rifiutato'); return no(429, 'troppe', 'Troppe richieste: riprova tra un’ora'); }
  }
  const adesso = Date.now();
  const quando = [...new Set((Array.isArray(corpo.quando) ? corpo.quando : []).map(Number)
    .filter(q => Number.isFinite(q) && q > adesso - 60000 && q < adesso + GIORNI_AVANTI * 864e5).map(q => Math.round(q / 1000) * 1000))]
    .sort((a, b) => a - b).slice(0, MAX_SVEGLIE);
  // Si toccano solo le ore cambiate: via quelle che non ci sono più, dentro quelle nuove (a pezzi di 200 in una riga sola).
  // Le ore sono numeri già controllati qui sopra: si possono scrivere dentro la domanda.
  const lista = [db.prepare(quando.length ? `DELETE FROM sveglie WHERE endpoint = ? AND quando NOT IN (${quando.join(',')})` : 'DELETE FROM sveglie WHERE endpoint = ?').bind(corpo.endpoint)];
  if (quando.length) {
    lista.push(db.prepare('INSERT INTO iscritti (endpoint, dispositivo, aggiornato) VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET dispositivo = excluded.dispositivo, aggiornato = excluded.aggiornato')
      .bind(corpo.endpoint, String(corpo.dispositivo || '').slice(0, 64), ora()));
    for (let i = 0; i < quando.length; i += 200)
      lista.push(db.prepare(`INSERT OR IGNORE INTO sveglie (endpoint, quando) VALUES ${quando.slice(i, i + 200).map(q => `(?1, ${q})`).join(',')}`).bind(corpo.endpoint));
  } else lista.push(db.prepare('DELETE FROM iscritti WHERE endpoint = ?').bind(corpo.endpoint));
  await db.batch(lista);
  return json({ ok: true, sveglie: quando.length });
}

// La "firma" VAPID: dice al servizio push che la sveglia viene da noi (chiave privata = segreto VAPID_JWK)
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlTesto = s => b64url(new TextEncoder().encode(s));
let _chiaveVapid = null, _chiaveDi = '';
async function firmaVapid(env, endpoint) {
  // (30/12) si tiene la chiave "in arrivo", non quella arrivata: due firme chieste insieme aspettano la stessa
  if (_chiaveDi !== env.VAPID_JWK) { _chiaveDi = env.VAPID_JWK; _chiaveVapid = crypto.subtle.importKey('jwk', { ...JSON.parse(env.VAPID_JWK), key_ops: ['sign'], ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); }
  const aud = new URL(endpoint).origin;
  const testa = b64urlTesto(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const dati = b64urlTesto(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_CONTATTO || 'https://alessandro8800.github.io/app-artigiani/' }));
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await _chiaveVapid, new TextEncoder().encode(`${testa}.${dati}`));
  return `vapid t=${testa}.${dati}.${b64url(firma)}, k=${env.VAPID_PUBBLICA}`;
}
// Ogni minuto: chi deve suonare adesso riceve la sveglia (vuota). Le sveglie vecchie si buttano.
// (30/12) Partono a gruppi, insieme (prima una alla volta, al massimo 40 al minuto: con 1.000 promemoria alle 8:00 ci volevano
// 25 minuti, e dopo 30 si buttano). Adesso fino a 200 al minuto (SVEGLIE_MINUTO), prima quelle che aspettano da più tempo.
// Un Worker tiene aperte 6 connessioni insieme, e ha un numero massimo di chiamate per giro (50 col piano gratuito di
// Cloudflare): se ci si arriva ci si ferma lì, e le sveglie non partite restano per il minuto dopo.
const GRUPPO_SVEGLIE = 6;
export async function suonaSveglie(env, adesso = Date.now()) {
  const db = env.DB, segni = l => l.map(() => '?').join(',');
  const dovute = (await db.prepare('SELECT endpoint FROM sveglie WHERE quando <= ? AND quando > ? GROUP BY endpoint ORDER BY MIN(quando) LIMIT ?')
    .bind(adesso, adesso - 30 * 60000, limiti(env).sveglieMinuto).all()).results.map(r => r.endpoint);
  // la firma vale per tutto il servizio push (Google, Apple…), non per il singolo telefono: se ne fa una per servizio, non una per sveglia
  const firme = new Map();
  const firma = endpoint => { const o = new URL(endpoint).origin; if (!firme.has(o)) firme.set(o, firmaVapid(env, endpoint)); return firme.get(o); };
  let mandate = 0, basta = false, rifiutate = 0;
  for (let i = 0; i < dovute.length && !basta; i += GRUPPO_SVEGLIE) {
    const fatte = [], sparite = [];
    await Promise.all(dovute.slice(i, i + GRUPPO_SVEGLIE).map(async endpoint => {
      if (!SERVIZI_PUSH.test(endpoint)) { sparite.push(endpoint); return; }   // (1/1) un indirizzo scritto prima delle regole di oggi (non è un servizio push): non si chiama, si butta
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: await firma(endpoint), TTL: '1800', Urgency: 'high', 'Content-Length': '0' } });
        if (r.status === 404 || r.status === 410) { sparite.push(endpoint); return; }   // il telefono non c'è più (app tolta, permesso tolto)
        if (r.ok) mandate++;
        else if (r.status === 401 || r.status === 403) rifiutate++;
      } catch (e) {
        if (/subrequest/i.test(String(e && e.message))) { basta = true; return; }   // finite le chiamate di questo giro: resta per il prossimo
        /* altrimenti non si riprova: la sveglia è passata; il telefono la recupera quando si apre */
      }
      fatte.push(endpoint);
    }));
    const lista = [];
    if (fatte.length) lista.push(db.prepare(`DELETE FROM sveglie WHERE quando <= ? AND endpoint IN (${segni(fatte)})`).bind(adesso, ...fatte));
    if (sparite.length) lista.push(db.prepare(`DELETE FROM sveglie WHERE endpoint IN (${segni(sparite)})`).bind(...sparite), db.prepare(`DELETE FROM iscritti WHERE endpoint IN (${segni(sparite)})`).bind(...sparite));
    if (lista.length) await db.batch(lista);
  }
  await db.prepare('DELETE FROM sveglie WHERE quando <= ?').bind(adesso - 30 * 60000).run();
  // (1/1) prima sparivano in silenzio: se il servizio push dice "non ti conosco" (chiave VAPID sbagliata) resta almeno una riga nei registri
  if (rifiutate) console.error('sveglie rifiutate dal servizio push (401/403: chiave VAPID?):', rifiutate);
  return mandate;
}

export default {
  async scheduled(evento, env, ctx) {
    if (env.VAPID_JWK && env.VAPID_PUBBLICA) ctx.waitUntil(suonaSveglie(env));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    // (31/12, collaudo) Il pannello lo legge solo la sua pagina (stesso indirizzo): alle sue strade niente permesso per gli altri siti
    const soloSuo = url.pathname.startsWith('/pannello/');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: soloSuo ? {} : CORS });
    // (1/1) un corpo troppo grande si rifiuta senza aprirlo
    if (request.method === 'POST') {
      try { request = await conTetto(request, CORPO_MAX[url.pathname] || (soloSuo ? CORPO_MAX_PANNELLO : CORPO_MAX_ALTRE)); } catch (e) { request = null; }
      if (!request) { const r = no(413, 'troppo_grande', 'Richiesta troppo grande'); if (!soloSuo) return r; const h = new Headers(r.headers); for (const k of Object.keys(CORS)) h.delete(k); return new Response(r.body, { status: 413, headers: h }); }
    }
    try {
      if (env.DB && (request.method === 'POST' || url.pathname.startsWith('/pannello/api/'))) await preparaTabelle(env.DB);
      if (request.method === 'POST' && url.pathname === '/misure') return await misure(request, env);
      if (request.method === 'POST' && url.pathname === '/segnala') return await segnala(request, env);
      if (request.method === 'POST' && url.pathname === '/v1/messages') return await messaggi(request, env);
      if (request.method === 'POST' && url.pathname === '/conta') return await conta(request, env);
      if (request.method === 'POST' && url.pathname === '/sveglie') return await sveglie(request, env);
      // (24/12) Gli account: entrare con Google (src/account.js)
      // (30/12) Stripe: la pagina di pagamento, la pagina con carta e ricevute, e gli avvisi di Stripe (src/stripe.js)
      if (env.DB && request.method === 'POST' && url.pathname === '/stripe/avviso') return await avvisoStripe(request, env, { json, no });
      if (env.DB && request.method === 'POST' && (url.pathname === '/account/paga' || url.pathname === '/account/portale')) return await pagamento(request, env, url.pathname.replace('/account/', ''), { json, no, segnaTentativo });
      if (env.DB && url.pathname.startsWith('/account/')) return await account(request, env, url, { json, no, impronta, troppiTentativi, segnaTentativo });
      if (url.pathname.startsWith('/pannello/api/')) { const r = await pannello(request, env, url), h = new Headers(r.headers); for (const k of Object.keys(CORS)) h.delete(k); return new Response(r.body, { status: r.status, headers: h }); }
      if (env.ASSETS) return env.ASSETS.fetch(request);   // la paginetta (pubblico/index.html)
      return no(404, 'strada', 'Strada sconosciuta');
    } catch (e) {
      console.error('errore', request.method, url.pathname, e && e.stack || e); return no(500, 'server', 'Errore del server');
    }
  },
};
