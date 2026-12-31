// (24/12) Gli account di Dimmelo: si entra con l'email e un codice di 6 cifre. Niente password.
// Scelte del titolare (HANDOFF, "Account: scelte fatte"): un telefono per volta; il codice vale 10 minuti.
// Qui NON ci sono i dati dei lavori: solo chi sei e su quale telefono sei entrato.
// Il server non tiene né i codici né i gettoni in chiaro: solo la loro impronta (SHA-256 con il sale).

import { disdiciStripe, chiudiStripe } from './stripe.js';
const CODICE_VALE_MIN = 10;      // minuti
const CODICI_PER_ORA = 5;        // quanti codici si possono chiedere per la stessa email in un'ora
const SBAGLI_PER_CODICE = 5;     // dopo 5 cifre sbagliate il codice si brucia: va richiesto
const SESSIONE_GIORNI = 90;      // (30/12) un telefono che non si fa vedere da 90 giorni deve rientrare

// Il giorno in Italia (AAAA-MM-GG), anche se il server sta altrove. Lo usano tutti i pezzi del server (index.js, admin.js, qui):
// prima il piano si calcolava col giorno di Londra, e tra mezzanotte e le 2 restava quello del giorno prima.
export const oggi = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

const TABELLE = [
  `CREATE TABLE IF NOT EXISTS utenti (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, nome TEXT NOT NULL DEFAULT '',
    creato TEXT, ultimo_accesso TEXT,
    google TEXT,                       -- l'identificativo di Google, quando ci sarà "Entra con Google"
    codice TEXT,                       -- non si usa più (era il codice dell'assistente di prima)
    piano TEXT NOT NULL DEFAULT 'gratis'
  )`,
  `CREATE TABLE IF NOT EXISTS codici_email (
    email TEXT PRIMARY KEY, impronta TEXT NOT NULL, scade INTEGER NOT NULL,
    sbagli INTEGER NOT NULL DEFAULT 0, ora TEXT NOT NULL, mandati INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS sessioni (
    impronta TEXT PRIMARY KEY, utente TEXT NOT NULL, dispositivo TEXT NOT NULL DEFAULT '',
    creata TEXT, ultimo_uso TEXT
  )`,
  // (24/12) La copia online dei dati: una riga per persona con l'ultima copia, e una con quella di prima (per sicurezza).
  // "dati" è il testo che manda il telefono (la stessa copia di "Copia dei dati", compressa). Il server non lo apre.
  `CREATE TABLE IF NOT EXISTS copie (
    utente TEXT NOT NULL, quale TEXT NOT NULL,        -- quale: ultima | prima | altra (quella dell'altro telefono, messa da parte 30 giorni)
    dati TEXT NOT NULL, lavori INTEGER NOT NULL DEFAULT 0, clienti INTEGER NOT NULL DEFAULT 0,
    quando TEXT, dispositivo TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (utente, quale)
  )`,
  // (24/12) Il pannello nuovo: le impostazioni dei piani, i pagamenti degli abbonamenti e la storia di ogni persona
  `CREATE TABLE IF NOT EXISTS impostazioni_admin (chiave TEXT PRIMARY KEY, valore TEXT)`,
  `CREATE TABLE IF NOT EXISTS pagamenti_abb (
    id INTEGER PRIMARY KEY AUTOINCREMENT, utente TEXT NOT NULL, quando TEXT NOT NULL,
    importo REAL NOT NULL DEFAULT 0, mesi INTEGER NOT NULL DEFAULT 1, fino TEXT,
    fonte TEXT NOT NULL DEFAULT 'manuale',           -- manuale | stripe (quando ci sarà)
    nota TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS storia (
    id INTEGER PRIMARY KEY AUTOINCREMENT, utente TEXT NOT NULL, quando TEXT NOT NULL,
    cosa TEXT NOT NULL,                              -- iscritto | entrato | piano | pagamento | bloccato | sbloccato | uscito | nota
    dettaglio TEXT NOT NULL DEFAULT ''
  )`,
  // (28/12) Chi elimina l'account e rientra non ricomincia la prova: resta solo un'impronta (niente email, niente nome)
  // con la fine della prova e l'eventuale Pro già pagato. Al rientro si riusa e si cancella.
  `CREATE TABLE IF NOT EXISTS passati (impronta TEXT PRIMARY KEY, prova_fino TEXT, piano TEXT, pro_fino TEXT, quando TEXT)`,
  // (30/12) Indici: senza, per trovare le sessioni, la storia e i pagamenti di una persona il server rileggeva tutta la tabella
  'CREATE INDEX IF NOT EXISTS sessioni_utente ON sessioni (utente)',
  'CREATE INDEX IF NOT EXISTS utenti_google ON utenti (google)',
  'CREATE INDEX IF NOT EXISTS storia_utente ON storia (utente)',
  'CREATE INDEX IF NOT EXISTS pagamenti_abb_utente ON pagamenti_abb (utente)',
];
// Le colonne in più della persona: il server le aggiunge da solo ai database già creati
const COLONNE_UTENTI = ['dati_impronta TEXT', 'attivita TEXT', 'telefono TEXT', 'citta TEXT', 'versione TEXT', 'piattaforma TEXT', 'installata INTEGER', 'passi TEXT',
  'visto TEXT', "stato TEXT NOT NULL DEFAULT 'attivo'", 'prova_fino TEXT', 'pro_fino TEXT', 'pro_dal TEXT', "note TEXT NOT NULL DEFAULT ''", 'frasi_mese INTEGER', 'origine TEXT', 'fissi TEXT',
  'disdetto TEXT',
  'stripe_cliente TEXT', 'stripe_abbonamento TEXT'];   // (30/12) Stripe: chi è su Stripe e quale abbonamento ha (src/stripe.js)   // (25/12) quando ha disdetto dall'app (data e ora): resta Pro fino a pro_fino, poi gratis. Un pagamento nuovo lo toglie.
export const IMPOSTAZIONI_BASE = { giorni_prova: 30, prezzo_mese: 10, prezzo_anno: 99, frasi_mese_prova: null, frasi_mese_pro: 4500 };   // (30/12) Pro: 4.500 frasi al mese, come scritto sulla scheda
// (24/12) Finita la prova, il gratis ha dei limiti (scelta del titolare: "sennò nessuno paga"). I preventivi li ferma il server
// (in messaggi, index.js); i clienti li ferma il telefono, perché i dati stanno lì: il server li dice all'app e segnala in Analisi.
// (30/12, piano "Gratis e Pro fatti bene") L'unico elenco dei limiti del gratis: l'app li riceve da qui (pianoPerApp).
// Frasi e preventivi li conta il server (ci costano); clienti, lavori comuni e persone li conta il telefono.
export const GRATIS = { frasi_giorno: 5, preventivi_mese: 2, clienti: 25, comuni: 3, collaboratori: 1, dipendenti: 1 };
// Quello che l'app deve sapere del suo piano: com'è messa, i prezzi scritti nel pannello, i limiti del gratis
export const pianoPerApp = (u, imp) => {
  const p = pianoDi(u, oggi(), imp.giorni_prova || 30);
  return { piano: { ...p, disdetto: p.tipo === 'pro' && !!u.disdetto, stripe: !!u.stripe_cliente }, prezzi: { mese: imp.prezzo_mese, anno: imp.prezzo_anno }, gratis: GRATIS };
};
const COPIA_MAX = 1500000;   // caratteri: una riga del database ne regge 2 milioni
const ALTRA_GIORNI = 30;     // quanto resta da parte la copia dell'altro telefono
const pronte = new WeakSet();
export async function preparaAccount(db) {
  if (pronte.has(db)) return;
  for (const sql of TABELLE) await db.prepare(sql).run();
  const ci = new Set((await db.prepare('PRAGMA table_info(utenti)').all()).results.map(r => r.name));
  for (const c of COLONNE_UTENTI) if (!ci.has(c.split(' ')[0])) { try { await db.prepare('ALTER TABLE utenti ADD COLUMN ' + c).run(); } catch (e) { /* due richieste insieme: l'ha già aggiunta l'altra */ } }
  // (28/12) la copia dice anche quante altre cose ha dentro (note, preventivi, spese…) e da quando è da parte
  const cc = new Set((await db.prepare('PRAGMA table_info(copie)').all()).results.map(r => r.name));
  for (const c of ['cose INTEGER', 'messa TEXT']) if (!cc.has(c.split(' ')[0])) { try { await db.prepare('ALTER TABLE copie ADD COLUMN ' + c).run(); } catch (e) { /* c'è già */ } }
  // (30/12) il pagamento ricorda com'era il piano un attimo prima (piano, scadenza, Pro dal, disdetta): serve a "Togli" nel pannello.
  // Due richieste insieme possono provarci tutte e due: la seconda trova la colonna già fatta, e va bene così.
  const cp = new Set((await db.prepare('PRAGMA table_info(pagamenti_abb)').all()).results.map(r => r.name));
  if (!cp.has('prima')) { try { await db.prepare('ALTER TABLE pagamenti_abb ADD COLUMN prima TEXT').run(); } catch (e) { /* c'è già */ } }
  pronte.add(db);
}

// ---------- I piani: Prova (gratis, a tempo) oppure Pro ----------
export const piuGiorniIso = (giorno, n) => { const d = new Date(giorno + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export async function impostazioniAdmin(db) {
  const r = (await db.prepare('SELECT chiave, valore FROM impostazioni_admin').all()).results, imp = { ...IMPOSTAZIONI_BASE };
  for (const x of r) if (x.chiave in imp) imp[x.chiave] = x.valore === '' || x.valore == null ? IMPOSTAZIONI_BASE[x.chiave] : Number(x.valore);   // vuoto = il valore di base
  return imp;
}
// Com'è messa una persona oggi: { tipo: 'bloccato' | 'pro' | 'prova' | 'finita', fino, giorni (quanti ne restano) }
export function pianoDi(u, oggi, giorniProva = 30) {
  const restano = fino => fino ? Math.round((new Date(fino + 'T12:00:00Z') - new Date(oggi + 'T12:00:00Z')) / 86400000) : null;
  if (u.stato === 'bloccato') return { tipo: 'bloccato', fino: null, giorni: null };
  if (u.piano === 'pro' && (!u.pro_fino || u.pro_fino >= oggi)) return { tipo: 'pro', fino: u.pro_fino || null, giorni: restano(u.pro_fino) };
  const fine = u.prova_fino || piuGiorniIso(String(u.creato || oggi).slice(0, 10), giorniProva);
  return { tipo: fine >= oggi ? 'prova' : 'finita', fino: fine, giorni: restano(fine), eraPro: u.piano === 'pro' };
}
export async function segnaStoria(db, utente, cosa, dettaglio = '') {
  await db.prepare('INSERT INTO storia (utente, quando, cosa, dettaglio) VALUES (?, ?, ?, ?)').bind(utente, new Date().toISOString(), cosa, String(dettaglio).slice(0, 300)).run();
}
// Una persona nuova: parte la prova
async function nuovoUtente(db, id, come, passato = null, telefono = null) {
  const imp = await impostazioniAdmin(db), ora = new Date().toISOString();
  // (30/12) Una prova per telefono: un account Google nuovo su un telefono che la prova l'ha già fatta parte da dove era rimasta quella
  if (!passato && telefono) {
    await db.prepare("UPDATE utenti SET piano = 'prova', prova_fino = ?, visto = ? WHERE id = ?").bind(telefono.prova_fino || ora.slice(0, 10), ora, id).run();
    return segnaStoria(db, id, 'iscritto', come + ' (questo telefono aveva già fatto la prova: non riparte)');
  }
  if (passato) {
    await db.batch([
      db.prepare('UPDATE utenti SET piano = ?, prova_fino = ?, pro_fino = ?, visto = ?, stato = ? WHERE id = ?').bind(passato.piano === 'pro' || (passato.piano === 'bloccato' && passato.pro_fino) ? 'pro' : 'prova', passato.prova_fino || ora.slice(0, 10), passato.pro_fino || null, ora, passato.piano === 'bloccato' ? 'bloccato' : 'attivo', id),
      db.prepare('UPDATE OR REPLACE uso SET codice = ? WHERE codice = ?').bind('u:' + id, 'x:' + passato.impronta.slice(0, 24)),
      db.prepare('DELETE FROM passati WHERE impronta = ?').bind(passato.impronta),
    ]);
    return segnaStoria(db, id, 'iscritto', come + ' (era già passato di qui: la prova non riparte)');
  }
  await db.prepare("UPDATE utenti SET piano = 'prova', prova_fino = ?, visto = ? WHERE id = ?").bind(piuGiorniIso(ora.slice(0, 10), imp.giorni_prova || 30), ora, id).run();
  await segnaStoria(db, id, 'iscritto', come);
}
// (28/12) L'impronta di chi è passato: dall'identificativo di Google (o dall'email, per chi non l'ha)
const improntaPassato = (env, u) => sha(env, 'passato|' + (u.google || u.email || u.id));
// (30/12) e quella del telefono: dal suo nome a caso (dispositivoAssistente nell'app). Sul server resta solo l'impronta.
// (31/12, il titolare) La prova segue anche i DATI. Ogni archivio ha un codice a caso ("seme") che viaggia nella copia: chi salva la copia,
// fa un account Google nuovo e rimette i dati NON riparte coi 30 giorni. Sul server resta solo l'impronta del codice.
// Si guarda una volta sola per account e per archivio: così una prova allungata dal pannello non viene riaccorciata.
async function legaProvaAiDati(db, env, u, seme, giorniProva) {
  const s = String(seme || '').trim().slice(0, 80); if (s.length < 8) return;
  const impr = await sha(env, 'dati|' + s); if (u.dati_impronta === impr) return;
  const mia = u.prova_fino || piuGiorniIso(String(u.creato || adesso()).slice(0, 10), giorniProva);
  const gia = await db.prepare('SELECT prova_fino FROM passati WHERE impronta = ?').bind(impr).first();
  if (!gia) await db.prepare('INSERT OR REPLACE INTO passati (impronta, prova_fino, piano, pro_fino, quando) VALUES (?, ?, ?, ?, ?)').bind(impr, mia, 'prova', null, adesso()).run();
  else if (gia.prova_fino && gia.prova_fino < mia) {
    await db.prepare('UPDATE utenti SET prova_fino = ? WHERE id = ?').bind(gia.prova_fino, u.id).run();
    await segnaStoria(db, u.id, 'prova', 'questi dati avevano già fatto la prova: finisce il ' + gia.prova_fino);
  }
  await db.prepare('UPDATE utenti SET dati_impronta = ? WHERE id = ?').bind(impr, u.id).run();
}
// (31/12, collaudo) 'senza-memoria' è il nome che l'app dà a TUTTI i telefoni che non riescono a ricordarsene uno: non vale come telefono
export const improntaTelefono = (env, dispositivo) => { const d = String(dispositivo || '').trim().slice(0, 80); return d.length >= 8 && d !== 'senza-memoria' ? sha(env, 'telefono|' + d) : null; };
// Le righe da aggiungere a un'eliminazione: ricorda la fine della prova e sposta la spesa del mese su una riga senza nome
// (prima sparivano: bastava eliminare e rientrare per avere altri 30 giorni e il tetto di spesa a zero).
export async function ricordaPassato(env, db, u) {
  const imp = await impostazioniAdmin(db), impr = await improntaPassato(env, u);
  const fine = u.prova_fino || piuGiorniIso(String(u.creato || new Date().toISOString()).slice(0, 10), imp.giorni_prova || 30);
  return [
    db.prepare('INSERT OR REPLACE INTO passati (impronta, prova_fino, piano, pro_fino, quando) VALUES (?, ?, ?, ?, ?)').bind(impr, fine, u.stato === 'bloccato' ? 'bloccato' : u.piano === 'pro' ? 'pro' : 'prova', u.pro_fino || null, new Date().toISOString()),   // (31/12, collaudo) chi era bloccato resta bloccato
    db.prepare('UPDATE OR REPLACE uso SET codice = ? WHERE codice = ?').bind('x:' + impr.slice(0, 24), 'u:' + u.id),
  ];
}

// (1/1, controllo generale) Il corpo di una richiesta: sempre un oggetto. "null", un numero o un elenco sono JSON validi, ma poi
// leggere corpo.qualcosa faceva cadere la strada (errore 500 e una riga nei registri a ogni richiesta). Lo usano tutti i pezzi del server.
export const leggiCorpo = async request => { try { const c = await request.json(); return c && typeof c === 'object' && !Array.isArray(c) ? c : {}; } catch (e) { return {}; } };
// (1/1) La versione dell'app è "AAAA-MM-GG HH:MM": solo cifre, lettere, punti, trattini, barre, due punti e spazi, al massimo 20
export const versioneCorta = v => String(v ?? '').replace(/[^0-9A-Za-z.:\/\- ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
export const pulisciEmail = e => String(e || '').trim().toLowerCase().slice(0, 120);
export const emailValida = e => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e);
const adesso = () => new Date().toISOString();
const oraTonda = () => adesso().slice(0, 13);

async function sha(env, testo) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((env.SALE || 'dimmelo') + '|' + testo));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Sei cifre a caso, senza preferenze (niente resto di una divisione su un numero qualsiasi)
export function seiCifre() {
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= 4294000000);   // scarta la coda: così ogni cifra è ugualmente probabile
  return String(a[0] % 1000000).padStart(6, '0');
}
function gettoneNuovo() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Spedisce il codice. Il servizio che manda le email lo sceglie il titolare: finché non c'è, il server lo dice chiaro.
// EMAIL_FINTA = "1" serve SOLO per le prove sul computer: il codice torna nella risposta e non parte nessuna email.
async function mandaCodice(env, email, codice) {
  if (env.EMAIL_FINTA === '1') return { finta: true };
  if (typeof env.MANDA_EMAIL === 'function') { await env.MANDA_EMAIL(email, codice); return {}; }   // per i test
  return { manca: true };
}

// Un telefono per volta: entrando da qui, gli altri telefoni escono
async function apriSessione(env, u, dispositivo, nuovo) {
  const db = env.DB;
  await db.prepare('DELETE FROM sessioni WHERE utente = ?').bind(u.id).run();
  await segnaStoria(db, u.id, 'entrato', String(dispositivo || '').slice(0, 40));
  const gettone = gettoneNuovo();
  await db.prepare('INSERT INTO sessioni (impronta, utente, dispositivo, creata, ultimo_uso) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha(env, gettone), u.id, String(dispositivo || '').slice(0, 80), adesso(), adesso()).run();
  return { ok: true, gettone, nuovo, utente: { email: u.email, nome: u.nome, piano: u.piano } };
}

// ---------- Entra con Google (24/12): il telefono manda il "foglio" firmato da Google, il server controlla la firma ----------
// Si controlla: la firma (con le chiavi pubbliche di Google), che il foglio sia per la NOSTRA app (GOOGLE_CLIENT_ID),
// che venga da Google, che non sia scaduto e che l'email sia verificata.
let chiaviGoogle = null, chiaviFino = 0;
let chiaviRifatte = 0;   // (31/12, collaudo) "da capo" al massimo una volta al minuto: un foglio finto non ci fa richiamare Google ogni volta
async function chiaviDiGoogle(daCapo) {
  if (chiaviGoogle && ((!daCapo && Date.now() < chiaviFino) || (daCapo && Date.now() - chiaviRifatte < 60000))) return chiaviGoogle;
  if (daCapo) chiaviRifatte = Date.now();
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error('chiavi di Google non raggiungibili');
  chiaviGoogle = (await r.json()).keys || []; chiaviFino = Date.now() + 3600000;
  return chiaviGoogle;
}
const daB64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const leggiPezzo = s => JSON.parse(new TextDecoder().decode(daB64(s)));
// null = foglio non valido; lancia un errore se Google non risponde
export async function leggiGoogle(env, credenziale) {
  const pezzi = String(credenziale || '').split('.');
  if (pezzi.length !== 3 || !env.GOOGLE_CLIENT_ID) return null;
  let testa, dati, firma;
  try { testa = leggiPezzo(pezzi[0]); dati = leggiPezzo(pezzi[1]); firma = daB64(pezzi[2]); } catch { return null; }
  if (testa.alg !== 'RS256' || !testa.kid) return null;
  let jwk = (await chiaviDiGoogle()).find(k => k.kid === testa.kid);
  if (!jwk) jwk = (await chiaviDiGoogle(true)).find(k => k.kid === testa.kid);   // Google cambia le chiavi ogni tanto
  if (!jwk) return null;
  const chiave = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', chiave, firma, new TextEncoder().encode(pezzi[0] + '.' + pezzi[1]))) return null;
  if (dati.aud !== env.GOOGLE_CLIENT_ID) return null;
  if (dati.iss !== 'accounts.google.com' && dati.iss !== 'https://accounts.google.com') return null;
  if (!(Number(dati.exp) * 1000 > Date.now())) return null;
  if (!dati.sub || !dati.email || (dati.email_verified !== true && dati.email_verified !== 'true')) return null;
  return dati;
}

// chi: l'utente della richiesta (dal gettone "Authorization: Bearer …"), o null
export async function utenteDi(request, env) {
  const m = /^Bearer\s+(\S+)$/.exec(request.headers.get('Authorization') || '');
  if (!m) return null;
  const s = await env.DB.prepare('SELECT s.impronta, s.ultimo_uso AS sessione_usata, s.creata AS sessione_creata, s.dispositivo AS sessione_dispositivo, u.* FROM sessioni s JOIN utenti u ON u.id = s.utente WHERE s.impronta = ?').bind(await sha(env, m[1])).first();
  if (!s) return null;
  const ora = new Date().toISOString(), usata = s.sessione_usata;
  // (30/12) Le sessioni scadono: un gettone fermo da 90 giorni non vale più (telefono venduto senza uscire, gettone copiato).
  // Quelle di prima, senza la data dell'ultimo uso, non si buttano: contano come usate oggi.
  // (31/12, collaudo) e comunque non più di un anno dalla nascita, anche se usata ogni giorno
  if ((usata && usata < new Date(Date.now() - SESSIONE_GIORNI * 864e5).toISOString()) || (s.sessione_creata && s.sessione_creata < new Date(Date.now() - 365 * 864e5).toISOString())) { await env.DB.prepare('DELETE FROM sessioni WHERE impronta = ?').bind(s.impronta).run(); return null; }
  // L'ultimo uso si segna qui, per ogni strada, ma al massimo una volta al giorno
  if (!usata || usata.slice(0, 10) !== ora.slice(0, 10)) await env.DB.prepare('UPDATE sessioni SET ultimo_uso = ? WHERE impronta = ?').bind(ora, s.impronta).run();
  // "Visto l'ultima volta": si segna al massimo una volta ogni 5 minuti
  if (!s.visto || s.visto < new Date(Date.now() - 300000).toISOString()) { await env.DB.prepare('UPDATE utenti SET visto = ? WHERE id = ?').bind(ora, s.id).run(); s.visto = ora; }
  return s;
}

// Le strade /account/… . aiuti = { json, no, impronta, troppiTentativi, segnaTentativo } di index.js
export async function account(request, env, url, aiuti) {
  const { json, no } = aiuti, db = env.DB, strada = url.pathname.replace('/account/', '');
  await preparaAccount(db);

  if (request.method === 'GET' && strada === 'io') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    return json({ ok: true, utente: { email: u.email, nome: u.nome, piano: u.piano }, ...pianoPerApp(u, await impostazioniAdmin(db)) });
  }
  // (25/12) GET /account/abbonamento → il piano e i pagamenti fatti: è la voce "Abbonamento" delle Impostazioni
  if (request.method === 'GET' && strada === 'abbonamento') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    const pagamenti = (await db.prepare('SELECT quando, importo, mesi, fino FROM pagamenti_abb WHERE utente = ? ORDER BY quando DESC LIMIT 36').bind(u.id).all()).results;
    return json({ ok: true, ...pianoPerApp(u, await impostazioniAdmin(db)), pagamenti });
  }
  // GET /account/copia → c'è una copia online? Con ?solo=info non manda i dati, solo di quando è e quanto c'è dentro
  if (request.method === 'GET' && strada === 'copia') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    // (28/12) ?quale=altra: la copia dell'altro telefono, messa da parte quando la persona ha scelto "quelli di questo telefono"
    const quale = url.searchParams.get('quale') === 'altra' ? 'altra' : 'ultima';
    const c = await db.prepare('SELECT dati, lavori, clienti, cose, quando, dispositivo, messa FROM copie WHERE utente = ? AND quale = ?').bind(u.id, quale).first();
    if (!c || (quale === 'altra' && c.messa && c.messa < piuGiorniIso(adesso().slice(0, 10), -ALTRA_GIORNI))) return json({ ok: true, copia: null });
    const info = { lavori: c.lavori, clienti: c.clienti, cose: c.cose, quando: c.quando, dispositivo: c.dispositivo };
    return json({ ok: true, copia: url.searchParams.get('solo') === 'info' ? info : { ...info, dati: c.dati } });
  }
  if (request.method !== 'POST') return no(404, 'strada', 'Strada sconosciuta');
  const corpo = await leggiCorpo(request);

  // (25/12) POST /account/disdici e /account/riattiva: la persona ferma (o riprende) il suo abbonamento dall'app.
  // Disdire NON toglie niente subito: resta Pro fino alla data già pagata, poi passa al gratis da sola. Il titolare lo vede nel pannello.
  // QUANDO CI SARÀ STRIPE: qui va detto anche a Stripe di non rinnovare (cancel_at_period_end), e di riprendere con riattiva.
  if (strada === 'disdici' || strada === 'riattiva') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    const imp = await impostazioniAdmin(db), p = pianoDi(u, oggi(), imp.giorni_prova || 30), via = strada === 'disdici';
    if (p.tipo !== 'pro' || !p.fino) {
      // (31/12, collaudo) Non è più Pro ma su Stripe c'è ancora un abbonamento che riprova a incassare: disdire lo chiude
      if (via && u.stripe_cliente) {
        try { await chiudiStripe(env, u); } catch (e) { console.error('stripe chiudi', e && e.message || e); return no(502, 'stripe', 'Non ci sono riuscito: riprova tra poco'); }
        if (u.stripe_abbonamento) { await db.prepare('UPDATE utenti SET stripe_abbonamento = NULL WHERE id = ?').bind(u.id).run(); await segnaStoria(db, u.id, 'disdetta', 'Dall’app: chiuso l’abbonamento Stripe in ritardo'); return json({ ok: true, ...pianoPerApp(u, imp) }); }   // (1/1) la stessa forma delle altre risposte (prima: un piano dentro l'altro, prezzi vuoti)
      }
      return no(400, 'niente_da_disdire', 'Non c’è un abbonamento da disdire');
    }
    if (via !== !!u.disdetto) {
      // (30/12) Con Stripe la disdetta va detta anche a lui (non rinnovare): se non ci riesco non segno niente, sennò pagherebbe ancora
      try { await disdiciStripe(env, u, via); } catch (e) { console.error('stripe disdici', e && e.message || e); return no(502, 'stripe', 'Non ci sono riuscito: riprova tra poco'); }
      u.disdetto = via ? adesso() : null;
      await db.prepare('UPDATE utenti SET disdetto = ? WHERE id = ?').bind(u.disdetto, u.id).run();
      await segnaStoria(db, u.id, via ? 'disdetta' : 'riattivato', via ? `Dall’app: resta Pro fino al ${p.fino.split('-').reverse().join('/')}` : 'Dall’app: ha tolto la disdetta');
    }
    return json({ ok: true, ...pianoPerApp(u, imp) });
  }

  // POST /account/copia { dati, lavori, clienti, dispositivo, forza } → salva la copia; quella di prima resta da parte
  if (strada === 'copia') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    await legaProvaAiDati(db, env, u, corpo.seme, (await impostazioniAdmin(db)).giorni_prova || 30);
    const dati = typeof corpo.dati === 'string' ? corpo.dati : '';
    if (!dati) return no(400, 'copia_vuota', 'Copia senza dati');
    if (dati.length > COPIA_MAX) return no(413, 'copia_grande', 'La copia è troppo grande');
    const conta = v => Math.max(0, Math.round(+v) || 0);
    const lavori = conta(corpo.lavori), clienti = conta(corpo.clienti), cose = conta(corpo.cose);   // cose: tutto quello che c'è (note, preventivi, spese…)
    const dispositivo = String(corpo.dispositivo || '').slice(0, 80);
    const c = await db.prepare("SELECT lavori, clienti, cose, dispositivo FROM copie WHERE utente = ? AND quale = 'ultima'").bind(u.id).first();
    // (28/12) Un telefono vuoto non copre MAI una copia: nemmeno con "forza" (prima passava, e un telefono che non riusciva
    // a salvare copriva col vuoto i dati buoni). Una copia vecchia, senza il conto delle cose, si considera piena.
    if (c && lavori + clienti + cose === 0 && (c.cose == null || c.lavori + c.clienti + c.cose > 0)) return no(409, 'telefono_vuoto', 'Online c’è una copia con dei dati: non la copro con un telefono vuoto');
    // Un telefono nuovo non copre quella dell'altro senza che la persona abbia scelto
    const altro = !!(c && c.dispositivo && c.dispositivo !== dispositivo);
    if (altro && !corpo.forza) return no(409, 'altro_telefono', 'La copia online viene da un altro telefono');
    const ora = adesso(), scaduta = piuGiorniIso(ora.slice(0, 10), -ALTRA_GIORNI);
    await db.batch([
      db.prepare("DELETE FROM copie WHERE utente = ? AND quale = 'altra' AND messa < ?").bind(u.id, scaduta),
      // la copia dell'altro telefono non si butta: resta da parte 30 giorni, e l'app la può riprendere (prima spariva al salvataggio dopo)
      ...(altro ? [db.prepare("DELETE FROM copie WHERE utente = ? AND quale IN ('altra', 'prima')").bind(u.id), db.prepare("UPDATE copie SET quale = 'altra', messa = ? WHERE utente = ? AND quale = 'ultima'").bind(ora, u.id)]
        : [db.prepare("DELETE FROM copie WHERE utente = ? AND quale = 'prima'").bind(u.id), db.prepare("UPDATE copie SET quale = 'prima' WHERE utente = ? AND quale = 'ultima'").bind(u.id)]),
      db.prepare("INSERT INTO copie (utente, quale, dati, lavori, clienti, cose, quando, dispositivo) VALUES (?, 'ultima', ?, ?, ?, ?, ?, ?)").bind(u.id, dati, lavori, clienti, cose, ora, dispositivo),
    ]);
    return json({ ok: true, quando: adesso() });
  }
  // POST /account/profilo { attivita, telefono, citta, versione, piattaforma, installata, passi } → chi è, per il pannello.
  // Solo quello che la persona ha scritto nel suo Profilo e com'è il suo telefono. Mai i dati dei suoi clienti.
  if (strada === 'profilo') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    const c = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    // Quello che il titolare ha corretto a mano dal pannello non viene più coperto dal Profilo dell'app
    const fissi = new Set(String(u.fissi || '').split(',')), tiene = (k, v) => fissi.has(k) ? (u[k] || '') : v;
    await db.prepare('UPDATE utenti SET attivita = ?, telefono = ?, citta = ?, versione = ?, piattaforma = ?, installata = ?, passi = ? WHERE id = ?')
      .bind(tiene('attivita', c(corpo.attivita, 80)), tiene('telefono', c(corpo.telefono, 30)), tiene('citta', c(corpo.citta, 80)), versioneCorta(corpo.versione), c(corpo.piattaforma, 60), corpo.installata ? 1 : 0, c(JSON.stringify(corpo.passi || {}), 600), u.id).run();
    return json({ ok: true, ...pianoPerApp(u, await impostazioniAdmin(db)) });
  }
  // POST /account/elimina → via l'account e tutto quello che c'è online di questa persona (lo chiede la legge)
  if (strada === 'elimina') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    // (30/12) Prima si chiude l'abbonamento su Stripe: un account eliminato non deve continuare a pagare
    try { await chiudiStripe(env, u, true); } catch (e) { console.error('stripe chiudi', e && e.message || e); return no(502, 'stripe', 'Non riesco a fermare l’abbonamento: riprova tra poco'); }
    const chi = 'u:' + u.id, via = [
      ...await ricordaPassato(env, db, u),
      db.prepare('DELETE FROM copie WHERE utente = ?').bind(u.id), db.prepare('DELETE FROM sessioni WHERE utente = ?').bind(u.id),
      db.prepare('DELETE FROM utenti WHERE id = ?').bind(u.id),
      ...['uso', 'frasi', 'tocchi', 'errori_app', 'segnalazioni', 'azioni'].map(tab => db.prepare(`DELETE FROM ${tab} WHERE codice = ?`).bind(chi)),
      db.prepare('DELETE FROM storia WHERE utente = ?').bind(u.id), db.prepare('DELETE FROM pagamenti_abb WHERE utente = ?').bind(u.id),
    ];
    await db.batch(via);
    return json({ ok: true });
  }

  if (strada === 'esci') {
    const u = await utenteDi(request, env);
    if (u) await db.prepare('DELETE FROM sessioni WHERE impronta = ?').bind(u.impronta).run();
    return json({ ok: true });
  }

  // POST /account/google { credenziale, dispositivo } → il gettone. Nessun codice: Google ha già controllato chi sei.
  if (strada === 'google') {
    let g;
    try { g = await leggiGoogle(env, corpo.credenziale); } catch { return no(503, 'google_non_risponde', 'Non riesco a parlare con Google: riprova tra poco'); }
    if (!g) return no(401, 'google_non_valido', 'Non sono riuscito a riconoscerti con Google');
    const posta = pulisciEmail(g.email), nome = String(g.given_name || g.name || '').slice(0, 60);
    let u = await db.prepare('SELECT * FROM utenti WHERE google = ?').bind(String(g.sub)).first()
      // (28/12) per email solo chi non ha ancora un account Google attaccato: prima, se dal pannello si cambiava l'email di A
      // in quella di B, B entrando prendeva l'account di A (clienti, conti e piano).
      || await db.prepare('SELECT * FROM utenti WHERE email = ? AND google IS NULL').bind(posta).first();
    const nuovo = !u;
    if (nuovo) {
      // (31/12, collaudo) Un freno a chi rifà la prova con un Google nuovo dietro l'altro: poche iscrizioni NUOVE all'ora dalla stessa rete
      if (await aiuti.segnaTentativo(db, 'i:' + await aiuti.impronta(request, env)) > Number(env.ISCRIZIONI_ORA || 5)) return no(429, 'troppe_iscrizioni', 'Troppe iscrizioni nuove da questa rete: riprova tra un’ora');
      u = { id: crypto.randomUUID(), email: posta, nome, piano: 'gratis', google: String(g.sub) };
      // l'email può essere già scritta (a mano, dal pannello) sulla riga di un altro: allora questa prende un segno in fondo
      if (await db.prepare('SELECT 1 AS c FROM utenti WHERE email = ?').bind(posta).first()) u.email = (posta + ' #' + String(g.sub).slice(-6)).slice(0, 120);
      await db.prepare('INSERT INTO utenti (id, email, nome, google, creato, ultimo_accesso) VALUES (?, ?, ?, ?, ?, ?)').bind(u.id, u.email, nome, String(g.sub), adesso(), adesso()).run();
      const impr = await improntaPassato(env, u), passato = await db.prepare('SELECT * FROM passati WHERE impronta = ?').bind(impr).first();
      const imprTel = await improntaTelefono(env, corpo.dispositivo), telefono = imprTel ? await db.prepare('SELECT * FROM passati WHERE impronta = ?').bind(imprTel).first() : null;
      await nuovoUtente(db, u.id, 'con Google', passato ? { ...passato, impronta: impr } : null, telefono);
      if (imprTel && !telefono) {   // la prima prova fatta da questo telefono: si ricorda quando finisce
        const messo = await db.prepare('SELECT prova_fino FROM utenti WHERE id = ?').bind(u.id).first();
        await db.prepare('INSERT OR REPLACE INTO passati (impronta, prova_fino, piano, pro_fino, quando) VALUES (?, ?, ?, ?, ?)').bind(imprTel, messo && messo.prova_fino || adesso().slice(0, 10), 'prova', null, adesso()).run();
      }
    } else {
      if (!u.nome) u.nome = nome;
      await db.prepare('UPDATE utenti SET google = ?, nome = ?, ultimo_accesso = ? WHERE id = ?').bind(String(g.sub), u.nome, adesso(), u.id).run();
    }
    return json(await apriSessione(env, u, corpo.dispositivo, nuovo));
  }

  const email = pulisciEmail(corpo.email);
  if (!emailValida(email)) return no(400, 'email', 'Scrivi un indirizzo email valido');
  const chi = await aiuti.impronta(request, env);
  if (await aiuti.troppiTentativi(db, chi, env)) return no(429, 'troppi_tentativi', 'Troppi tentativi: riprova tra un’ora');

  // POST /account/codice { email } → manda il codice
  if (strada === 'codice') {
    const prima = await db.prepare('SELECT ora, mandati FROM codici_email WHERE email = ?').bind(email).first();
    const mandati = prima && prima.ora === oraTonda() ? prima.mandati : 0;
    if (mandati >= CODICI_PER_ORA) return no(429, 'troppi_codici', 'Hai chiesto troppi codici: riprova tra un’ora');
    const codice = seiCifre();
    const esito = await mandaCodice(env, email, codice);
    if (esito.manca) return no(503, 'email_non_pronta', 'Le email col codice non sono ancora attive');
    await db.prepare(`INSERT INTO codici_email (email, impronta, scade, sbagli, ora, mandati) VALUES (?, ?, ?, 0, ?, ?)
      ON CONFLICT (email) DO UPDATE SET impronta = excluded.impronta, scade = excluded.scade, sbagli = 0, ora = excluded.ora, mandati = excluded.mandati`)
      .bind(email, await sha(env, email + '|' + codice), Date.now() + CODICE_VALE_MIN * 60000, oraTonda(), mandati + 1).run();
    return json({ ok: true, vale_minuti: CODICE_VALE_MIN, ...(esito.finta ? { codice_di_prova: codice } : {}) });
  }

  // POST /account/entra { email, codice, dispositivo } → il gettone
  if (strada === 'entra') {
    const cifre = String(corpo.codice || '').replace(/\D/g, '');
    const riga = await db.prepare('SELECT * FROM codici_email WHERE email = ?').bind(email).first();
    const sbagliato = async (motivo, messaggio) => { await aiuti.segnaTentativo(db, chi); return no(401, motivo, messaggio); };
    if (!riga) return sbagliato('codice_sbagliato', 'Codice non valido');
    if (riga.scade < Date.now() || riga.sbagli >= SBAGLI_PER_CODICE) {
      await db.prepare('DELETE FROM codici_email WHERE email = ?').bind(email).run();
      return no(401, 'codice_scaduto', 'Il codice è scaduto: chiedine un altro');
    }
    if (cifre.length !== 6 || riga.impronta !== await sha(env, email + '|' + cifre)) {
      await db.prepare('UPDATE codici_email SET sbagli = sbagli + 1 WHERE email = ?').bind(email).run();
      return sbagliato('codice_sbagliato', 'Codice non valido');
    }
    await db.prepare('DELETE FROM codici_email WHERE email = ?').bind(email).run();   // un codice vale una volta sola
    let u = await db.prepare('SELECT * FROM utenti WHERE email = ?').bind(email).first();
    const nuovo = !u;
    if (nuovo) {
      u = { id: crypto.randomUUID(), email, nome: '', piano: 'gratis' };
      await db.prepare('INSERT INTO utenti (id, email, creato, ultimo_accesso) VALUES (?, ?, ?, ?)').bind(u.id, email, adesso(), adesso()).run();
      await nuovoUtente(db, u.id, 'con l’email');
    } else await db.prepare('UPDATE utenti SET ultimo_accesso = ? WHERE id = ?').bind(adesso(), u.id).run();
    return json(await apriSessione(env, u, corpo.dispositivo, nuovo));
  }
  return no(404, 'strada', 'Strada sconosciuta');
}
