// (24/12) Gli account di Dimmelo: si entra con l'email e un codice di 6 cifre. Niente password.
// Scelte del titolare (HANDOFF, "Account: scelte fatte"): un telefono per volta; il codice vale 10 minuti.
// Qui NON ci sono i dati dei lavori: solo chi sei e su quale telefono sei entrato.
// Il server non tiene né i codici né i gettoni in chiaro: solo la loro impronta (SHA-256 con il sale).

const CODICE_VALE_MIN = 10;      // minuti
const CODICI_PER_ORA = 5;        // quanti codici si possono chiedere per la stessa email in un'ora
const SBAGLI_PER_CODICE = 5;     // dopo 5 cifre sbagliate il codice si brucia: va richiesto

const TABELLE = [
  `CREATE TABLE IF NOT EXISTS utenti (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, nome TEXT NOT NULL DEFAULT '',
    creato TEXT, ultimo_accesso TEXT,
    google TEXT,                       -- l'identificativo di Google, quando ci sarà "Entra con Google"
    codice TEXT,                       -- il vecchio codice dell'assistente, per chi ce l'aveva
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
];
const pronte = new WeakSet();
export async function preparaAccount(db) {
  if (pronte.has(db)) return;
  for (const sql of TABELLE) await db.prepare(sql).run();
  pronte.add(db);
}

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

// chi: l'utente della richiesta (dal gettone "Authorization: Bearer …"), o null
export async function utenteDi(request, env) {
  const m = /^Bearer\s+(\S+)$/.exec(request.headers.get('Authorization') || '');
  if (!m) return null;
  const s = await env.DB.prepare('SELECT s.impronta, u.* FROM sessioni s JOIN utenti u ON u.id = s.utente WHERE s.impronta = ?').bind(await sha(env, m[1])).first();
  return s || null;
}

// Le strade /account/… . aiuti = { json, no, impronta, troppiTentativi, segnaTentativo } di index.js
export async function account(request, env, url, aiuti) {
  const { json, no } = aiuti, db = env.DB, strada = url.pathname.replace('/account/', '');
  await preparaAccount(db);

  if (request.method === 'GET' && strada === 'io') {
    const u = await utenteDi(request, env);
    if (!u) return no(401, 'non_entrato', 'Devi entrare');
    await db.prepare('UPDATE sessioni SET ultimo_uso = ? WHERE impronta = ?').bind(adesso(), u.impronta).run();
    return json({ ok: true, utente: { email: u.email, nome: u.nome, piano: u.piano } });
  }
  if (request.method !== 'POST') return no(404, 'strada', 'Strada sconosciuta');
  const corpo = await request.json().catch(() => ({}));

  if (strada === 'esci') {
    const u = await utenteDi(request, env);
    if (u) await db.prepare('DELETE FROM sessioni WHERE impronta = ?').bind(u.impronta).run();
    return json({ ok: true });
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
    } else await db.prepare('UPDATE utenti SET ultimo_accesso = ? WHERE id = ?').bind(adesso(), u.id).run();
    // Un telefono per volta: entrando da qui, gli altri telefoni escono
    await db.prepare('DELETE FROM sessioni WHERE utente = ?').bind(u.id).run();
    const gettone = gettoneNuovo();
    await db.prepare('INSERT INTO sessioni (impronta, utente, dispositivo, creata, ultimo_uso) VALUES (?, ?, ?, ?, ?)')
      .bind(await sha(env, gettone), u.id, String(corpo.dispositivo || '').slice(0, 80), adesso(), adesso()).run();
    return json({ ok: true, gettone, nuovo, utente: { email: u.email, nome: u.nome, piano: u.piano } });
  }
  return no(404, 'strada', 'Strada sconosciuta');
}
