// Apre il pannello in locale con persone FINTE, per guardarlo senza toccare il server vero.
//   node --experimental-sqlite server/test/prova-pannello.mjs   →   http://127.0.0.9:5180   (password: prova-prova)
import http from 'node:http';
import fs from 'node:fs';
import server from '../src/index.js';
import { preparaAccount } from '../src/account.js';
import { fintoD1 } from './finto-d1.js';

const env = { DB: fintoD1(), SALE: 'sale', PASSWORD_PANNELLO: 'prova-prova', MANDA_EMAIL: async () => {} };
await server.fetch(new Request('http://x/pannello/api/dati', { headers: { Authorization: 'Bearer prova-prova' } }), env);   // crea le tabelle
await preparaAccount(env.DB);
const db = env.DB._db, g = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
const NOMI = ['Marco Zanin', 'Luca Favaro', 'Giulia Moretti', 'Paolo Bressan', 'Andrea Tonon', 'Stefano Vian', 'Elena Pavan', 'Davide Corso', 'Matteo Biasi', 'Sara De Luca', 'Nicola Furlan', 'Fabio Marin', 'Simone Rizzo', 'Chiara Bortolin'];
const CITTA = ['Treviso', 'Padova', 'Vicenza', 'Verona', 'Udine', 'Mestre', 'Belluno'];
NOMI.forEach((nome, i) => {
  const id = 'u' + i, eta = Math.floor(caso() * 70) + 1, creato = g(-eta) + 'T09:00:00.000Z', pro = i % 4 === 0, fermo = i % 5 === 3;
  db.prepare(`INSERT INTO utenti (id, email, nome, google, creato, ultimo_accesso, piano, attivita, telefono, citta, versione, piattaforma, installata, passi, visto, stato, prova_fino, pro_fino, pro_dal, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'attivo', ?, ?, ?, ?)`).run(id, nome.toLowerCase().replace(/ /g, '.') + '@gmail.com', nome, 'g' + i, creato, creato, pro ? 'pro' : 'prova',
    'Giardini ' + nome.split(' ')[1], '34' + String(70000000 + Math.floor(caso() * 9999999)), CITTA[i % CITTA.length], g(-(i % 3)) + ' 10:30', i % 3 ? 'Android · Chrome' : 'iPhone · Safari', i % 3 ? 1 : 0,
    JSON.stringify({ entrato: true, clienti: i % 2 === 0, lavoro: true, frase: !fermo, fatto: i % 3 !== 1, pagamento: i % 4 === 0, copia: true }), g(fermo ? -20 : -(i % 4)) + 'T17:12:00.000Z', g(30 - eta), pro ? g(20 - i) : null, pro ? g(-10) : null, i === 2 ? 'Conosciuta alla fiera di Padova' : '');
  db.prepare("INSERT INTO copie (utente, quale, dati, lavori, clienti, quando, dispositivo) VALUES (?, 'ultima', 'gz:x', ?, ?, ?, 'tel')").run(id, 20 + Math.floor(caso() * 400), 5 + Math.floor(caso() * 60), g(-(i % 4)) + 'T17:10:00.000Z');
  db.prepare("INSERT INTO storia (utente, quando, cosa, dettaglio) VALUES (?, ?, 'iscritto', 'con Google')").run(id, creato);
  if (pro) db.prepare("INSERT INTO pagamenti_abb (utente, quando, importo, mesi, fino, nota) VALUES (?, ?, 10, 1, ?, 'bonifico')").run(id, g(-10) + 'T10:00:00.000Z', g(20 - i));
  for (let k = 0; k < Math.min(eta, 60); k++) {
    if (fermo && k < 20) continue; if (caso() < 0.35) continue;
    const frasi = Math.floor(caso() * 14);
    db.prepare('INSERT INTO uso (codice, giorno, frasi, chiamate, costo_usd, preventivi) VALUES (?, ?, ?, ?, ?, ?)').run('u:' + id, g(-k), frasi, frasi * 2, frasi * 0.0009, caso() < 0.1 ? 1 : 0);
    for (const ev of ['apertura', 'fatto', 'lavoro_nuovo', 'pagamento', 'vista:conti', 'vista:clienti', 'spesa', 'cronometro']) if (caso() < 0.6) db.prepare('INSERT INTO tocchi (codice, giorno, evento, n) VALUES (?, ?, ?, ?)').run('u:' + id, g(-k), ev, 1 + Math.floor(caso() * 6));
  }
});
db.prepare("INSERT INTO segnalazioni (codice, quando, testo, versione, stato) VALUES ('u:u1', ?, 'Il tasto Fatto a volte non risponde al primo tocco', ?, 'nuova')").run(g(-1) + 'T08:00:00.000Z', g(-1) + ' 10:30');

http.createServer(async (rq, rs) => {
  const url = new URL(rq.url, 'http://127.0.0.9:5180');
  if (url.pathname.startsWith('/pannello/api/')) {
    const corpo = await new Promise(r => { let t = ''; rq.on('data', c => t += c); rq.on('end', () => r(t)); });
    const r = await server.fetch(new Request(url, { method: rq.method, headers: rq.headers, body: rq.method === 'POST' ? corpo : undefined }), env);
    rs.writeHead(r.status, Object.fromEntries(r.headers)); return rs.end(Buffer.from(await r.arrayBuffer()));
  }
  const f = new URL('../pubblico/' + (url.pathname === '/' ? 'index.html' : url.pathname.slice(1).replace(/[^\w.-]/g, '')), import.meta.url);
  let pagina = null; try { pagina = fs.readFileSync(f); } catch (e) { /* non c'è */ }
  if (!pagina) { rs.writeHead(404); return rs.end('no'); }
  rs.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); rs.end(pagina);
}).listen(5180, '127.0.0.9', () => console.log('Pannello di prova: http://127.0.0.9:5180  (password: prova-prova)'));
