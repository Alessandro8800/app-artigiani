// (10/12/2026) Il piccolo server dell'assistente (Cloudflare Worker + database D1).
// Scelte del titolare in prove/server-assistente.html e prove/statistiche-assistente.html:
//  - la chiave Anthropic sta QUI (segreto ANTHROPIC_KEY), mai nei telefoni né nel codice;
//  - ogni persona ha un CODICE (es. PANDA42) che scrive una volta in Impostazioni;
//  - tetto di frasi al giorno, preventivi al mese ed euro al mese per persona + tetto in euro al mese per tutti;
//  - conta (mai frasi, nomi o cifre): frasi, preventivi, cosa chiede, Annulla, Da confermare, tempi, errori, costo.
// La paginetta del titolare (pubblico/index.html) legge i conteggi da /pannello/api con la sua password.
//
// Strade:
//   POST /attiva          { codice, dispositivo }            → accende il codice su questo telefono
//   POST /v1/messages     corpo come quello di Anthropic       → controlla, passa all'assistente, conta
//        intestazioni: X-Codice, X-Dispositivo, X-Tipo (frase | giro | preventivo | altro)
//   POST /conta           { codice, dispositivo, annullate, conferme }   → i tocchi su Annulla e le cose in "Da confermare"
//   POST /misure          { codice, dispositivo, versione, passi, tocchi, errori, frasi }   → (16/12) per migliorare l'app
//   POST /segnala         { codice, dispositivo, testo, versione }   → (16/12) "Segnala un problema"
//   POST /sveglie         { endpoint, dispositivo, quando: [ms] }   → le ore in cui svegliare il telefono (notifiche)
//   (ogni minuto, cron)   suonaSveglie: manda la sveglia vuota a chi deve suonare
//   GET  /pannello/api/dati?da=AAAA-MM-GG                 → tutto per la paginetta (password)
//   POST /pannello/api/crea   { quanti }                   → codici nuovi (vecchio: ora si parte dalla persona)
//   POST /pannello/api/cambia { codice, nome?, stato? }    → cambia nome, spegni, riaccendi
//   POST /pannello/api/persona { codice?, nome, mestiere, telefono, note, frasiGiorno, preventiviMese, frasiOk }
//                                                          → (16/12) nuova persona (con il suo codice) o cambia i suoi dati
//   POST /pannello/api/cancella { codice }                 → (16/12) toglie un codice mai usato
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

// Parole per i codici: animali e dolci (si dettano al telefono senza sbagliare, niente accenti)
export const PAROLE = ['PANDA', 'GUFO', 'POLPO', 'KOALA', 'PINGUINO', 'LAMA', 'CANGURO', 'TUCANO', 'RICCIO', 'CRICETO',
  'BRADIPO', 'LONTRA', 'MARMOTTA', 'TRICHECO', 'PAPERA', 'GIRAFFA', 'ZEBRA', 'CAMALEONTE', 'FENICOTTERO', 'ORSETTO',
  'TIRAMISU', 'CANNOLO', 'ARANCINO', 'PANDORO', 'BOMBOLONE', 'MERINGA', 'POLPETTA', 'FRITTELLA', 'CIAMBELLA',
  'BISCOTTO', 'PIADINA', 'CROSTATA', 'SUPPLI', 'BIGNE', 'CASSATA', 'SFOGLIATELLA', 'PANETTONE', 'GELATO', 'BABA', 'STRUDEL'];

import { account, utenteDi, preparaAccount, pianoDi, impostazioniAdmin, GRATIS } from './account.js';
import { admin } from './admin.js';
const numero = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const limiti = env => ({
  frasiGiorno: numero(env.FRASI_GIORNO, 150),
  chiamateGiorno: numero(env.CHIAMATE_GIORNO, 600),   // giri con l'AI: tetto di sicurezza (una frase ne fa 1-2)
  preventiviMese: numero(env.PREVENTIVI_MESE, 10),
  tettoMeseEuro: numero(env.TETTO_MESE_EURO, 30),     // per tutti insieme
  tettoPersonaEuro: numero(env.TETTO_PERSONA_EURO, 5),   // (21/12) per ognuno, al mese: uno che esagera non ferma gli altri
  euroPerDollaro: numero(env.EURO_PER_DOLLARO, 0.86),
  tentativiOra: numero(env.TENTATIVI_ORA, 10),
});

// Il giorno in Italia (AAAA-MM-GG), anche se il server sta altrove
export const oggi = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const ora = () => new Date().toISOString();

export const pulisciCodice = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);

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
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Codice, X-Dispositivo, X-Tipo',
  'Access-Control-Max-Age': '86400',
};
const json = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });
// Un no detto chiaro: l'app legge "motivo" e mostra la frase giusta
const no = (stato, motivo, messaggio) => json({ type: 'error', motivo, error: { type: motivo, message: messaggio } }, stato);

// ---------- Tentativi sbagliati: chi tira a indovinare i codici viene fermato per un'ora ----------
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
async function segnaTentativo(db, chi) {
  await db.prepare('INSERT INTO tentativi (chi, ora, n) VALUES (?, ?, 1) ON CONFLICT (chi, ora) DO UPDATE SET n = n + 1').bind(chi, oraTonda()).run();
}

// ---------- Il codice: c'è, è acceso, è su questo telefono? ----------
async function controllaCodice(request, env, codice, dispositivo) {
  const db = env.DB;
  // (24/12) Chi è entrato con l'account non ha un codice: lo riconosco dal gettone. I suoi conteggi stanno sotto "u:<id>".
  if (!codice && request.headers.get('Authorization')) {
    await preparaAccount(db);
    const u = await utenteDi(request, env);
    if (!u) return { errore: no(401, 'non_entrato', 'Devi entrare di nuovo') };
    return { utente: u, riga: { codice: 'u:' + u.id, nome: u.nome || u.email, stato: 'attivo', dispositivo, frasi_giorno: null, preventivi_mese: null, frasi_ok: 0 } };
  }
  const chi = await impronta(request, env);
  if (await troppiTentativi(db, chi, env)) return { errore: no(429, 'troppi_tentativi', 'Troppi codici sbagliati: riprova tra un\'ora') };
  const riga = codice ? await db.prepare('SELECT * FROM codici WHERE codice = ?').bind(codice).first() : null;
  if (!riga || riga.stato === 'libero') { await segnaTentativo(db, chi); return { errore: no(401, 'codice_sbagliato', 'Codice non valido') }; }
  if (riga.stato === 'spento') return { errore: no(403, 'spento', 'Questo codice è stato spento') };
  if (riga.dispositivo !== dispositivo) return { errore: no(401, 'altro_telefono', 'Il codice è stato attivato su un altro telefono') };
  return { riga };
}

// ---------- POST /attiva ----------
async function attiva(request, env) {
  const db = env.DB;
  const corpo = await request.json().catch(() => ({}));
  const codice = pulisciCodice(corpo.codice), dispositivo = String(corpo.dispositivo || '').slice(0, 64);
  if (!dispositivo) return no(400, 'senza_dispositivo', 'Manca il telefono');
  const chi = await impronta(request, env);
  if (await troppiTentativi(db, chi, env)) return no(429, 'troppi_tentativi', 'Troppi codici sbagliati: riprova tra un\'ora');
  const riga = codice ? await db.prepare('SELECT * FROM codici WHERE codice = ?').bind(codice).first() : null;
  if (!riga) { await segnaTentativo(db, chi); return no(401, 'codice_sbagliato', 'Codice non valido'); }
  if (riga.stato === 'spento') return no(403, 'spento', 'Questo codice è stato spento');
  if (riga.dispositivo === dispositivo) return json({ ok: true, nome: riga.nome || '' });
  // Primo telefono, o un telefono nuovo: il vecchio smette di funzionare (e nella paginetta si vede)
  const cambio = riga.stato === 'attivo' && riga.dispositivo ? 1 : 0;
  await db.prepare(`UPDATE codici SET stato = 'attivo', dispositivo = ?, attivato = COALESCE(attivato, ?), cambi_telefono = cambi_telefono + ? WHERE codice = ?`)
    .bind(dispositivo, ora(), cambio, codice).run();
  return json({ ok: true, nome: riga.nome || '' });
}

// ---------- Conteggi ----------
const CAMPI_USO = ['frasi', 'chiamate', 'preventivi', 'annullate', 'conferme', 'errori', 'ms', 'token_in', 'token_out', 'costo_usd', 'costo_prev_usd'];

// (16/12) Il database già pubblicato non ha le colonne e le tabelle nuove: le aggiunge il server da solo, una volta.
// "ALTER TABLE ADD COLUMN" su una colonna che c'è già dà errore: va bene, vuol dire che è già a posto.
const COLONNE_NUOVE = [
  ['codici', "mestiere TEXT NOT NULL DEFAULT ''"], ['codici', "telefono TEXT NOT NULL DEFAULT ''"], ['codici', "note TEXT NOT NULL DEFAULT ''"],
  ['codici', 'frasi_giorno INTEGER'], ['codici', 'preventivi_mese INTEGER'], ['codici', 'frasi_ok INTEGER NOT NULL DEFAULT 0'],
  ['codici', 'versione TEXT'], ['codici', 'passi TEXT'], ['codici', 'misure_il TEXT'],
  ['uso', 'costo_prev_usd REAL NOT NULL DEFAULT 0'],
];
const TABELLE_NUOVE = [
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
  let codice = pulisciCodice(request.headers.get('X-Codice'));
  const dispositivo = String(request.headers.get('X-Dispositivo') || '').slice(0, 64);
  const c = await controllaCodice(request, env, codice, dispositivo);
  if (c.riga) codice = c.riga.codice;
  if (c.errore) return c.errore;

  let corpo;
  try {
    const testo = await request.text();
    if (testo.length > MAX_CARATTERI) return no(413, 'troppo_grande', 'Richiesta troppo grande');
    const letto = JSON.parse(testo);
    if (!letto || typeof letto !== 'object' || !Array.isArray(letto.messages)) return no(400, 'corpo', 'Richiesta non leggibile');
    corpo = Object.fromEntries(CAMPI_RICHIESTA.filter(k => k in letto).map(k => [k, letto[k]]));
  } catch (e) { return no(400, 'corpo', 'Richiesta non leggibile'); }
  const modello = corpo.model in PREZZI ? corpo.model : 'claude-haiku-5-5';
  corpo.model = modello;
  corpo.max_tokens = Math.min(numero(corpo.max_tokens, 1200), MAX_TOKENS);
  const preventivo = modello === MODELLO_PREVENTIVI;
  const tipo = String(request.headers.get('X-Tipo') || 'altro');
  const frase = !preventivo && tipo === 'frase';

  // I tetti: oggi, questo mese per lui, questo mese per tutti
  const giorno = oggi(), mese = giorno.slice(0, 7) + '-01';
  // (24/12) Chi è entrato con l'account ha un piano: Prova (gratis, a tempo) oppure Pro. Finita la prova, Parla si ferma
  // (l'app a mano e la copia online continuano). Il titolare allunga la prova o mette Pro dal pannello.
  // (24/12 sera) Il gratis dopo la prova: Parla resta fermo, ma passano 2 preventivi al mese (GRATIS.preventivi_mese).
  // Il conto si fa qui e non sul telefono, così non si aggira.
  let gratis = false;
  if (c.utente) {
    const imp = await impostazioniAdmin(db), p = pianoDi(c.utente, giorno, imp.giorni_prova || 30);
    if (p.tipo === 'bloccato') return no(403, 'bloccato', 'Account fermato');
    if (p.tipo === 'finita' && !preventivo) return no(403, 'prova_finita', 'La prova è finita');
    gratis = p.tipo === 'finita';
    const tettoFrasi = c.utente.frasi_mese != null ? c.utente.frasi_mese : (p.tipo === 'pro' ? imp.frasi_mese_pro : imp.frasi_mese_prova);
    if (frase && tettoFrasi != null) {
      const f = await db.prepare('SELECT COALESCE(SUM(frasi), 0) AS n FROM uso WHERE codice = ? AND giorno >= ?').bind(codice, mese).first();
      if (f.n >= tettoFrasi) return no(429, 'limite_mese', 'Frasi del mese finite');
    }
  }
  // (16/12) Ognuno può avere i suoi limiti (scritti dal titolare); se non li ha, valgono quelli di tutti
  const frasiGiorno = c.riga.frasi_giorno != null ? c.riga.frasi_giorno : L.frasiGiorno;
  const preventiviMese = c.riga.preventivi_mese != null ? c.riga.preventivi_mese : L.preventiviMese;
  const chiamateGiorno = Math.max(L.chiamateGiorno, frasiGiorno * 4);
  const usoOggi = await db.prepare('SELECT frasi, chiamate FROM uso WHERE codice = ? AND giorno = ?').bind(codice, giorno).first() || { frasi: 0, chiamate: 0 };
  if (frase && usoOggi.frasi >= frasiGiorno) return no(429, 'limite_giorno', 'Frasi di oggi finite');
  if (usoOggi.chiamate >= chiamateGiorno) return no(429, 'limite_giorno', 'Frasi di oggi finite');
  if (preventivo) {
    const p = await db.prepare('SELECT COALESCE(SUM(preventivi), 0) AS n FROM uso WHERE codice = ? AND giorno >= ?').bind(codice, mese).first();
    if (gratis && p.n >= GRATIS.preventivi_mese) return no(403, 'preventivi_gratis', 'Preventivi gratis del mese finiti');
    if (p.n >= preventiviMese) return no(429, 'limite_preventivi', 'Preventivi del mese finiti');
  }
  const suo = await db.prepare('SELECT COALESCE(SUM(costo_usd), 0) AS usd FROM uso WHERE codice = ? AND giorno >= ?').bind(codice, mese).first();
  if (suo.usd * L.euroPerDollaro >= L.tettoPersonaEuro) return no(429, 'tetto_persona', 'Assistente del mese finito');
  const tutti = await db.prepare('SELECT COALESCE(SUM(costo_usd), 0) AS usd FROM uso WHERE giorno >= ?').bind(mese).first();
  if (tutti.usd * L.euroPerDollaro >= L.tettoMeseEuro) return no(429, 'tetto', 'Assistente del mese finito per tutti');

  // Passa la richiesta all'assistente con la chiave che sta solo qui
  const inizio = Date.now();
  let resp, risposta;
  try {
    resp = await chiamaAnthropic(env, corpo);
    risposta = await resp.text();
  } catch (e) {
    await aggiungiUso(db, codice, giorno, { errori: 1 });
    return no(502, 'rete', 'Il servizio AI non risponde');
  }
  const ms = Date.now() - inizio;
  await db.prepare('UPDATE codici SET ultimo_uso = ? WHERE codice = ?').bind(ora(), codice).run();
  if (!resp.ok) {
    await aggiungiUso(db, codice, giorno, { errori: 1, ms, chiamate: 1 });
    return new Response(risposta, { status: resp.status, headers: { 'Content-Type': 'application/json', ...CORS } });
  }
  let dati = {};
  try { dati = JSON.parse(risposta); } catch (e) { /* niente */ }
  const u = dati.usage || {};
  const costo = costoDollari(u, modello);
  await aggiungiUso(db, codice, giorno, {
    chiamate: 1, frasi: frase ? 1 : 0, preventivi: preventivo ? 1 : 0, ms,
    token_in: (+u.input_tokens || 0) + (+u.cache_creation_input_tokens || 0) + (+u.cache_read_input_tokens || 0),
    token_out: +u.output_tokens || 0, costo_usd: costo, costo_prev_usd: preventivo ? costo : 0,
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
  let codice = pulisciCodice(corpo.codice), dispositivo = String(corpo.dispositivo || '').slice(0, 64);
  const c = await controllaCodice(request, env, codice, dispositivo);
  if (c.riga) codice = c.riga.codice;
  if (c.errore) return c.errore;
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
  let codice = pulisciCodice(corpo.codice), dispositivo = String(corpo.dispositivo || '').slice(0, 64);
  const c = await controllaCodice(request, env, codice, dispositivo);
  if (c.riga) codice = c.riga.codice;
  if (c.errore) return c.errore;
  const g = oggi(), daQui = piuGiorni(g, -30), lista = [];
  // Versione e primi passi
  const passi = corpo.passi && typeof corpo.passi === 'object' ? Object.fromEntries(Object.entries(corpo.passi).slice(0, 20).map(([k, v]) => [testoCorto(k, 30), !!v])) : null;
  lista.push(db.prepare('UPDATE codici SET versione = ?, passi = COALESCE(?, passi), misure_il = ? WHERE codice = ?')
    .bind(testoCorto(corpo.versione, 30) || null, passi ? JSON.stringify(passi) : null, ora(), codice));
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
  await db.batch(lista);
  return json({ ok: true, frasiOk: !!c.riga.frasi_ok });
}
export function piuGiorni(g, n) { const d = new Date(g + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// ---------- (16/12) POST /segnala: "Segnala un problema" arriva nella paginetta (al massimo 20 al giorno) ----------
async function segnala(request, env) {
  const db = env.DB;
  const corpo = await request.json().catch(() => ({}));
  let codice = pulisciCodice(corpo.codice), dispositivo = String(corpo.dispositivo || '').slice(0, 64);
  const c = await controllaCodice(request, env, codice, dispositivo);
  if (c.riga) codice = c.riga.codice;
  if (c.errore) return c.errore;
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
export function codiceNuovo(esistenti, caso = Math.random) {
  for (let i = 0; i < 1000; i++) {
    const c = PAROLE[Math.floor(caso() * PAROLE.length)] + (10 + Math.floor(caso() * 90));
    if (!esistenti.has(c)) return c;
  }
  throw new Error('niente codici liberi');
}
async function pannello(request, env, url) {
  if (!passwordGiusta(request, env)) {
    await new Promise(r => setTimeout(r, 400));   // chi prova password a caso va piano
    return no(401, 'password', 'Password sbagliata');
  }
  const db = env.DB, L = limiti(env);
  const strada = url.pathname.replace('/pannello/api/', '');
  if (strada.startsWith('admin/')) return admin(request, env, url, strada.slice(6), { json, no, oggi, L });
  if (request.method === 'GET' && strada === 'dati') {
    const da = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('da') || '') ? url.searchParams.get('da') : oggi().slice(0, 7) + '-01';
    const [codici, uso, azioni, frasi, tocchi, errori, segnalazioni] = await Promise.all([
      db.prepare(`SELECT codice, nome, stato, creato, attivato, ultimo_uso, cambi_telefono, mestiere, telefono, note, frasi_giorno, preventivi_mese,
        frasi_ok, versione, passi, misure_il FROM codici ORDER BY creato, codice`).all(),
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
    return json({ oggi: oggi(), da, limiti: L, iscritti: iscritti.results, codici: codici.results, uso: uso.results, azioni: azioni.results,
      frasi: frasi.results, tocchi: tocchi.results, errori: errori.results, segnalazioni: segnalazioni.results });
  }
  // (16/12) Si parte dalla persona: "+ Aggiungi una persona" crea il suo codice; poi si cambiano i suoi dati
  if (request.method === 'POST' && strada === 'persona') {
    const corpo = await request.json().catch(() => ({}));
    const limite = v => v === '' || v == null ? null : Math.max(0, Math.min(10000, Math.round(numero(v, 0))));
    let codice = pulisciCodice(corpo.codice);
    if (!codice) {
      const nome = testoCorto(corpo.nome, 60);
      if (!nome) return no(400, 'senza_nome', 'Scrivi il nome');
      const esistenti = new Set((await db.prepare('SELECT codice FROM codici').all()).results.map(r => r.codice));
      codice = codiceNuovo(esistenti);
      await db.prepare('INSERT INTO codici (codice, nome, creato) VALUES (?, ?, ?)').bind(codice, nome, ora()).run();
    } else if (!(await db.prepare('SELECT codice FROM codici WHERE codice = ?').bind(codice).first())) return no(404, 'codice_sbagliato', 'Codice non trovato');
    const campi = [];
    if (typeof corpo.nome === 'string') campi.push(['nome', testoCorto(corpo.nome, 60)]);
    if (typeof corpo.mestiere === 'string') campi.push(['mestiere', testoCorto(corpo.mestiere, 60)]);
    if (typeof corpo.telefono === 'string') campi.push(['telefono', testoCorto(corpo.telefono, 30)]);
    if (typeof corpo.note === 'string') campi.push(['note', String(corpo.note).trim().slice(0, 1000)]);
    if ('frasiGiorno' in corpo) campi.push(['frasi_giorno', limite(corpo.frasiGiorno)]);
    if ('preventiviMese' in corpo) campi.push(['preventivi_mese', limite(corpo.preventiviMese)]);
    if ('frasiOk' in corpo) campi.push(['frasi_ok', corpo.frasiOk ? 1 : 0]);
    if (campi.length) await db.prepare(`UPDATE codici SET ${campi.map(([k]) => k + ' = ?').join(', ')} WHERE codice = ?`).bind(...campi.map(x => x[1]), codice).run();
    return json({ ok: true, codice });
  }
  // Un codice mai usato (nessun telefono) si può togliere
  if (request.method === 'POST' && strada === 'cancella') {
    const corpo = await request.json().catch(() => ({}));
    const codice = pulisciCodice(corpo.codice);
    const riga = await db.prepare('SELECT * FROM codici WHERE codice = ?').bind(codice).first();
    if (!riga) return no(404, 'codice_sbagliato', 'Codice non trovato');
    if (riga.dispositivo || riga.attivato) return no(409, 'usato', 'Questo codice è già stato usato: si può solo spegnere');
    await db.prepare('DELETE FROM codici WHERE codice = ?').bind(codice).run();
    return json({ ok: true });
  }
  if (request.method === 'POST' && strada === 'frase') {
    const corpo = await request.json().catch(() => ({}));
    await db.prepare('UPDATE frasi SET sistemata = ? WHERE codice = ? AND id = ?').bind(corpo.sistemata ? 1 : 0, pulisciCodice(corpo.codice), testoCorto(corpo.id, 40)).run();
    return json({ ok: true });
  }
  if (request.method === 'POST' && strada === 'segnalazione') {
    const corpo = await request.json().catch(() => ({}));
    await db.prepare('UPDATE segnalazioni SET stato = ? WHERE id = ?').bind(corpo.stato === 'risolta' ? 'risolta' : 'nuova', Math.round(numero(corpo.id, 0))).run();
    return json({ ok: true });
  }
  if (request.method === 'POST' && strada === 'crea') {
    const corpo = await request.json().catch(() => ({}));
    const quanti = Math.max(1, Math.min(50, Math.round(numero(corpo.quanti, 10))));
    const esistenti = new Set((await db.prepare('SELECT codice FROM codici').all()).results.map(r => r.codice));
    const nuovi = [];
    for (let i = 0; i < quanti; i++) { const c = codiceNuovo(esistenti); esistenti.add(c); nuovi.push(c); }
    const quando = ora();
    await db.batch(nuovi.map(c => db.prepare('INSERT INTO codici (codice, creato) VALUES (?, ?)').bind(c, quando)));
    return json({ ok: true, nuovi });
  }
  if (request.method === 'POST' && strada === 'cambia') {
    const corpo = await request.json().catch(() => ({}));
    const codice = pulisciCodice(corpo.codice);
    const riga = await db.prepare('SELECT * FROM codici WHERE codice = ?').bind(codice).first();
    if (!riga) return no(404, 'codice_sbagliato', 'Codice non trovato');
    if (typeof corpo.nome === 'string') await db.prepare('UPDATE codici SET nome = ? WHERE codice = ?').bind(corpo.nome.trim().slice(0, 60), codice).run();
    if (corpo.stato === 'spento') await db.prepare(`UPDATE codici SET stato = 'spento' WHERE codice = ?`).bind(codice).run();
    // Riaccendere: torna com'era (attivo se aveva già un telefono, altrimenti libero)
    if (corpo.stato === 'acceso') await db.prepare(`UPDATE codici SET stato = CASE WHEN dispositivo IS NULL THEN 'libero' ELSE 'attivo' END WHERE codice = ?`).bind(codice).run();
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
const MAX_SVEGLIE = 120, GIORNI_AVANTI = 9;
export const endpointValido = e => typeof e === 'string' && e.length < 1000 && SERVIZI_PUSH.test(e);

// POST /sveglie { endpoint, dispositivo, quando: [ms, ...] } → sostituisce le sveglie future di quel telefono
async function sveglie(request, env) {
  const db = env.DB;
  const corpo = await request.json().catch(() => ({}));
  if (!endpointValido(corpo.endpoint)) return no(400, 'endpoint', 'Indirizzo push non valido');
  const adesso = Date.now();
  const quando = [...new Set((Array.isArray(corpo.quando) ? corpo.quando : []).map(Number)
    .filter(q => Number.isFinite(q) && q > adesso - 60000 && q < adesso + GIORNI_AVANTI * 864e5).map(q => Math.round(q / 1000) * 1000))]
    .sort((a, b) => a - b).slice(0, MAX_SVEGLIE);
  const lista = [db.prepare('DELETE FROM sveglie WHERE endpoint = ?').bind(corpo.endpoint)];
  if (quando.length) {
    lista.push(db.prepare('INSERT INTO iscritti (endpoint, dispositivo, aggiornato) VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET dispositivo = excluded.dispositivo, aggiornato = excluded.aggiornato')
      .bind(corpo.endpoint, String(corpo.dispositivo || '').slice(0, 64), ora()));
    quando.forEach(q => lista.push(db.prepare('INSERT INTO sveglie (endpoint, quando) VALUES (?, ?)').bind(corpo.endpoint, q)));
  } else lista.push(db.prepare('DELETE FROM iscritti WHERE endpoint = ?').bind(corpo.endpoint));
  await db.batch(lista);
  return json({ ok: true, sveglie: quando.length });
}

// La "firma" VAPID: dice al servizio push che la sveglia viene da noi (chiave privata = segreto VAPID_JWK)
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlTesto = s => b64url(new TextEncoder().encode(s));
let _chiaveVapid = null, _chiaveDi = '';
async function firmaVapid(env, endpoint) {
  if (_chiaveDi !== env.VAPID_JWK) { _chiaveDi = env.VAPID_JWK; _chiaveVapid = await crypto.subtle.importKey('jwk', { ...JSON.parse(env.VAPID_JWK), key_ops: ['sign'], ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); }
  const aud = new URL(endpoint).origin;
  const testa = b64urlTesto(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const dati = b64urlTesto(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_CONTATTO || 'https://alessandro8800.github.io/app-artigiani/' }));
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, _chiaveVapid, new TextEncoder().encode(`${testa}.${dati}`));
  return `vapid t=${testa}.${dati}.${b64url(firma)}, k=${env.VAPID_PUBBLICA}`;
}
// Ogni minuto: chi deve suonare adesso riceve la sveglia (vuota). Le sveglie vecchie si buttano.
export async function suonaSveglie(env, adesso = Date.now()) {
  const db = env.DB;
  const dovute = (await db.prepare('SELECT DISTINCT endpoint FROM sveglie WHERE quando <= ? AND quando > ?').bind(adesso, adesso - 30 * 60000).all()).results;
  let mandate = 0;
  for (const { endpoint } of dovute.slice(0, 40)) {
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: await firmaVapid(env, endpoint), TTL: '1800', Urgency: 'high', 'Content-Length': '0' } });
      if (r.status === 404 || r.status === 410) {   // il telefono non c'è più (app tolta, permesso tolto)
        await db.batch([db.prepare('DELETE FROM sveglie WHERE endpoint = ?').bind(endpoint), db.prepare('DELETE FROM iscritti WHERE endpoint = ?').bind(endpoint)]);
        continue;
      }
      if (r.ok) mandate++;
    } catch (e) { /* riprova al prossimo giro? no: la sveglia è passata; il telefono la recupera quando si apre */ }
    await db.prepare('DELETE FROM sveglie WHERE endpoint = ? AND quando <= ?').bind(endpoint, adesso).run();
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
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      if (env.DB && (request.method === 'POST' || url.pathname.startsWith('/pannello/api/'))) await preparaTabelle(env.DB);
      if (request.method === 'POST' && url.pathname === '/attiva') return await attiva(request, env);
      if (request.method === 'POST' && url.pathname === '/misure') return await misure(request, env);
      if (request.method === 'POST' && url.pathname === '/segnala') return await segnala(request, env);
      if (request.method === 'POST' && url.pathname === '/v1/messages') return await messaggi(request, env);
      if (request.method === 'POST' && url.pathname === '/conta') return await conta(request, env);
      if (request.method === 'POST' && url.pathname === '/sveglie') return await sveglie(request, env);
      // (24/12) Gli account: entrare con l'email e un codice (src/account.js)
      if (env.DB && url.pathname.startsWith('/account/')) return await account(request, env, url, { json, no, impronta, troppiTentativi, segnaTentativo });
      if (url.pathname.startsWith('/pannello/api/')) return await pannello(request, env, url);
      if (env.ASSETS) return env.ASSETS.fetch(request);   // la paginetta (pubblico/index.html)
      return no(404, 'strada', 'Strada sconosciuta');
    } catch (e) {
      console.error('errore', request.method, url.pathname, e && e.stack || e); return no(500, 'server', 'Errore del server');
    }
  },
};
