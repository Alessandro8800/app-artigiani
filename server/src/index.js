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

import { account, utenteDi, preparaAccount, pianoDi, impostazioniAdmin, GRATIS, oggi, improntaTelefono } from './account.js';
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

// ---------- POST /v1/messages: il cuore ----------
async function messaggi(request, env) {
  const db = env.DB, L = limiti(env);
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;

  let corpo, lunghezza = 0;
  try {
    const testo = await request.text();
    lunghezza = testo.length;
    if (testo.length > MAX_CARATTERI) return no(413, 'troppo_grande', 'Richiesta troppo grande');
    const letto = JSON.parse(testo);
    if (!letto || typeof letto !== 'object' || !Array.isArray(letto.messages)) return no(400, 'corpo', 'Richiesta non leggibile');
    corpo = Object.fromEntries(CAMPI_RICHIESTA.filter(k => k in letto).map(k => [k, letto[k]]));
  } catch (e) { return no(400, 'corpo', 'Richiesta non leggibile'); }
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
  const ultimo = corpo.messages[corpo.messages.length - 1];
  const seguito = !!ultimo && ultimo.role === 'user' && Array.isArray(ultimo.content) && ultimo.content.some(x => x && x.type === 'tool_result');
  const frase = !preventivo && (tipo === 'frase' || !seguito);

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
  // (31/12, collaudo) In prova frasi e preventivi si contano anche sul TELEFONO: due Google sullo stesso telefono non hanno 5 frasi a testa
  const imprTel = gratis ? await improntaTelefono(env, c.utente.sessione_dispositivo)   /* il telefono con cui è ENTRATO, non un'intestazione che si può togliere */ : null, telefono = imprTel ? 't:' + imprTel.slice(0, 24) : null;
  if (telefono && (messo.frasi || messo.preventivi)) await aggiungiUso(db, telefono, giorno, { frasi: messo.frasi, preventivi: messo.preventivi });
  const togli = async (resta = {}, tieniChiamata = false) => { if (telefono && (messo.frasi || messo.preventivi)) await aggiungiUso(db, telefono, giorno, { frasi: -messo.frasi, preventivi: -messo.preventivi }); return togliSuo(resta, tieniChiamata); };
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
    await togli({ errori: 1, ms }, true);
    return new Response(risposta, { status: resp.status, headers: { 'Content-Type': 'application/json', ...CORS } });
  }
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
  return new Response(risposta, { status: 200, headers: { 'Content-Type': 'application/json', ...CORS } });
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
  const corpo = await request.json().catch(() => ({}));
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
const giornoValido = g => /^\d{4}-\d{2}-\d{2}$/.test(g || '');
async function misure(request, env) {
  const db = env.DB;
  const corpo = await request.json().catch(() => ({}));
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;
  // (31/12, collaudo) un tetto: prima si poteva riempire il database a raffica
  if (await segnaTentativo(db, 'm:' + codice) > 30) return no(429, 'troppe', 'Troppe richieste: riprova tra un’ora');
  const g = oggi(), daQui = piuGiorni(g, -30), lista = [];
  // (versione e primi passi li manda già /account/profilo, sulla riga dell'utente)
  // Tocchi: { giorno: { evento: n } }, solo gli ultimi 30 giorni
  let quanti = 0;
  for (const [giorno, eventi] of Object.entries(corpo.tocchi && typeof corpo.tocchi === 'object' ? corpo.tocchi : {})) {
    if (!giornoValido(giorno) || giorno < daQui || giorno > g || !eventi || typeof eventi !== 'object') continue;
    for (const [evento, n] of Object.entries(eventi)) {
      const e = String(evento).toLowerCase().replace(/[^a-z0-9_:-]/g, '').slice(0, 50);
      if (!e || ++quanti > 400) continue;
      lista.push(db.prepare('INSERT INTO tocchi (codice, giorno, evento, n) VALUES (?, ?, ?, ?) ON CONFLICT (codice, giorno, evento) DO UPDATE SET n = excluded.n')
        .bind(codice, giorno, e, Math.max(0, Math.min(100000, Math.round(numero(n, 0))))));
    }
  }
  // Errori dell'app: [{ giorno, messaggio, n }]
  for (const er of (Array.isArray(corpo.errori) ? corpo.errori : []).slice(0, 30)) {
    if (!er || !giornoValido(er.giorno) || er.giorno < daQui) continue;
    const m = testoCorto(er.messaggio, 160); if (!m) continue;
    lista.push(db.prepare('INSERT INTO errori_app (codice, giorno, messaggio, versione, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT (codice, giorno, messaggio) DO UPDATE SET n = excluded.n, versione = excluded.versione')
      .bind(codice, er.giorno, m, testoCorto(corpo.versione, 30) || null, Math.max(1, Math.min(10000, Math.round(numero(er.n, 1))))));
  }
  // Frasi: [{ id, quando, testo, capito, esito }] — il "sistemata" del titolare non si tocca
  for (const f of (Array.isArray(corpo.frasi) ? corpo.frasi : []).slice(0, 60)) {
    const id = testoCorto(f && f.id, 40), testo = testoCorto(f && f.testo, 500);
    if (!id || !testo) continue;
    const quando = new Date(numero(f.quando, Date.now()));
    const giorno = oggi(isNaN(quando) ? new Date() : quando);
    if (giorno < piuGiorni(g, -GIORNI_FRASI)) continue;
    const esito = ESITI.includes(f.esito) ? f.esito : '';
    lista.push(db.prepare(`INSERT INTO frasi (codice, id, giorno, quando, testo, capito, esito) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (codice, id) DO UPDATE SET capito = excluded.capito, esito = excluded.esito`)
      .bind(codice, id, giorno, isNaN(quando) ? ora() : quando.toISOString(), testo, testoCorto(f.capito, 500), esito));
  }
  // Le frasi più vecchie di 60 giorni si cancellano da sole
  lista.push(db.prepare('DELETE FROM frasi WHERE giorno < ?').bind(piuGiorni(g, -GIORNI_FRASI)));
  // (30/12) e anche i tentativi (password, codici, sveglie) più vecchi di un giorno: valgono un'ora, poi non servono più
  lista.push(db.prepare('DELETE FROM tentativi WHERE ora < ?').bind(new Date(Date.now() - 864e5).toISOString().slice(0, 13)));
  await db.batch(lista);
  return json({ ok: true });
}
export function piuGiorni(g, n) { const d = new Date(g + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// ---------- (16/12) POST /segnala: "Segnala un problema" arriva nella paginetta (al massimo 20 al giorno) ----------
async function segnala(request, env) {
  const db = env.DB;
  const corpo = await request.json().catch(() => ({}));
  const c = await chiChiama(request, env);
  if (c.errore) return c.errore;
  const codice = c.chi;
  const testo = String(corpo.testo || '').trim().slice(0, 4000);
  if (!testo) return no(400, 'vuota', 'Scrivi cosa non va');
  const n = await db.prepare('SELECT COUNT(*) AS n FROM segnalazioni WHERE codice = ? AND quando >= ?').bind(codice, oggi() + 'T00:00:00').first();
  if (n && n.n >= 20) return no(429, 'troppe', 'Troppe segnalazioni oggi');
  await db.prepare('INSERT INTO segnalazioni (codice, quando, testo, versione) VALUES (?, ?, ?, ?)').bind(codice, ora(), testo, testoCorto(corpo.versione, 30) || null).run();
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
    let c = {}; try { c = await request.clone().json(); } catch (e) { /* niente */ }
    await scriviRegistro(db, strada, rete, CAMPI_REGISTRO.filter(k => c && c[k] != null && c[k] !== '').map(k => k + '=' + String(c[k]).slice(0, 40)).join(' · '));
  }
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
    const corpo = await request.json().catch(() => ({}));
    await db.prepare('UPDATE frasi SET sistemata = ? WHERE codice = ? AND id = ?').bind(corpo.sistemata ? 1 : 0, testoCorto(corpo.codice, 40), testoCorto(corpo.id, 40)).run();
    return json({ ok: true });
  }
  if (request.method === 'POST' && strada === 'segnalazione') {
    const corpo = await request.json().catch(() => ({}));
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
const SERVIZI_PUSH = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;
// (28/12) Le notifiche non si fermano più dopo una settimana senza aprire l'app: il telefono manda le ore di 3 mesi.
const MAX_SVEGLIE = 600, GIORNI_AVANTI = 93;
export const endpointValido = e => typeof e === 'string' && e.length < 1000 && SERVIZI_PUSH.test(e);

// POST /sveglie { endpoint, dispositivo, quando: [ms, ...] } → sostituisce le sveglie future di quel telefono
async function sveglie(request, env) {
  const db = env.DB;
  const corpo = await request.json().catch(() => ({}));
  if (!endpointValido(corpo.endpoint)) return no(400, 'endpoint', 'Indirizzo push non valido');
  // (30/12) Questa strada non chiede di essere entrati: chi ne manda a raffica riempirebbe la coda delle sveglie vere.
  // Un limite largo per indirizzo di rete (un telefono ne manda una quando cambiano i suoi promemoria; se viene fermato riprova da solo).
  if (await segnaTentativo(db, 's:' + await impronta(request, env)) > limiti(env).sveglieOra) return no(429, 'troppe', 'Troppe richieste: riprova tra un’ora');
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
  let mandate = 0, basta = false;
  for (let i = 0; i < dovute.length && !basta; i += GRUPPO_SVEGLIE) {
    const fatte = [], sparite = [];
    await Promise.all(dovute.slice(i, i + GRUPPO_SVEGLIE).map(async endpoint => {
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: await firma(endpoint), TTL: '1800', Urgency: 'high', 'Content-Length': '0' } });
        if (r.status === 404 || r.status === 410) { sparite.push(endpoint); return; }   // il telefono non c'è più (app tolta, permesso tolto)
        if (r.ok) mandate++;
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
