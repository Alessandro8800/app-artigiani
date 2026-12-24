// Prove "da telefono vero" (12/12): tasto indietro, app chiusa a metà, senza internet, aggiornamento da una versione vecchia.
// Uso:
//   parte A (indietro, app chiusa):     npm run dev acceso, poi   node prove/giro/telefono.mjs
//   parte B (offline, aggiornamento):   node prove/giro/telefono.mjs --nuova <cartella build di oggi> [--vecchia <cartella build vecchia>]
//     (la build vecchia: git worktree add <cartella> <commit> ; npx vite build --outDir ...)
// Indirizzi di prova 127.0.0.5 (dev) e 127.0.0.8 (build), MAI localhost.
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DEV = 'http://127.0.0.5:5173/';
const NUOVA = arg('--nuova'), VECCHIA = arg('--vecchia');
const browser = await chromium.launch();
let falliti = 0; const note = [];
const ok = (cond, msg) => { console.log(`  ${cond ? '✓' : '✗'} ${msg}`); if (!cond) falliti++; };
const nota = msg => { console.log(`  · ${msg}`); note.push(msg); };

async function apri(ctx, url) {
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(e.message));
  p.on('dialog', d => d.accept().catch(() => {}));
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tutto === 'function' && typeof ARCHIVIO === 'object' && ARCHIVIO.pronto(), null, { timeout: 20000 });
  await p.evaluate(() => { try { saltaGuida(); } catch (e) {} try { GUIDA.vista = true; inizioChiuso = true; } catch (e) {} });
  await p.waitForTimeout(300);
  return p;
}
const nuovoCtx = () => browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome' });
const visibile = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.offsetParent !== null; }, sel);
const vistaAttiva = p => p.evaluate(() => ['calendario', 'clienti', 'conti', 'preventivi', 'impostazioni', 'profilo'].find(v => { const e = document.getElementById('vista-' + v); return e && !e.hidden; }));
const indietro = async p => { await p.goBack({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400); };

if (!NUOVA) {
  // ===== A1. Il tasto indietro di Android =====
  console.log('\nA. Il tasto indietro');
  const ctx = await nuovoCtx();
  await ctx.route('**/*', r => new URL(r.request().url()).host === '127.0.0.5:5173' ? r.continue() : r.abort());
  const p = await apri(ctx, DEV);
  await p.evaluate(() => { lavori.push({ id: 1, nome: 'Prova Rossi', cosa: 'siepe', data: tra(0), fatto: false, prezzo: 80 }); tutto(); dbSalva(); });
  // Clienti → indietro → Calendario
  await p.click('.barra button[data-vista="clienti"]'); await p.waitForTimeout(400);
  await indietro(p);
  ok(await vistaAttiva(p) === 'calendario' && p.url().startsWith(DEV), `da Clienti, indietro torna al Calendario (sei su: ${await vistaAttiva(p)})`);
  // Scheda cliente → indietro → Clienti (non fuori dall'app)
  await p.click('.barra button[data-vista="clienti"]'); await p.waitForTimeout(400);
  await p.evaluate(() => apriScheda('Prova Rossi')); await p.waitForTimeout(500);
  await indietro(p);
  ok(!(await visibile(p, '#scheda')) && await vistaAttiva(p) === 'clienti', `dalla scheda del cliente, indietro torna a Clienti (sei su: ${await vistaAttiva(p)})`);
  await indietro(p);
  ok(await vistaAttiva(p) === 'calendario', 'ancora indietro: Calendario');
  // Nuovo → Nuovo lavoro: indietro chiude solo il foglio in cima
  await p.click('#ai-nuovo'); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Nuovo lavoro' }).first().click(); await p.waitForTimeout(500);
  await p.fill('#f-nome', 'Bianchi'); await p.fill('#f-cosa', 'potatura');
  await indietro(p);
  const dopo = await p.evaluate(() => ({ foglio: !document.getElementById('foglio')?.closest('.foglio-sfondo')?.hidden, url: location.href, tutto: typeof tutto }));
  ok(dopo.tutto === 'function' && dopo.url.startsWith(DEV), 'indietro col foglio del lavoro aperto: si resta nell\'app');
  ok(!dopo.foglio, 'il foglio del nuovo lavoro si chiude');
  // Si riapre: c'è ancora quello che avevo scritto?
  await p.click('#ai-nuovo'); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Nuovo lavoro' }).first().click(); await p.waitForTimeout(500);
  const ripreso = await p.inputValue('#f-nome').catch(() => '');
  ok(ripreso === 'Bianchi', `dopo indietro, riaprendo "Nuovo lavoro" ritrovi quello che avevi scritto (${ripreso || 'vuoto'})`);
  p.ripreso = ripreso;
  await p.click('#f-chiudi').catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(400);
  // Lavoro aperto → indietro
  await p.evaluate(() => apriLavoro(1)); await p.waitForTimeout(500);
  await indietro(p);
  ok(await vistaAttiva(p) === 'calendario' && p.url().startsWith(DEV) && !(await p.evaluate(() => [...document.querySelectorAll('.foglio-sfondo')].some(e => !e.hidden))), 'dal lavoro aperto, indietro lo chiude e resta il calendario');
  // Impostazioni → indietro
  await p.evaluate(() => document.querySelector('[aria-label="Impostazioni"]')?.click()); await p.waitForTimeout(500);
  await indietro(p);
  ok(await vistaAttiva(p) === 'calendario' && p.url().startsWith(DEV), `dalle Impostazioni, indietro torna al Calendario (sei su: ${await vistaAttiva(p)})`);
  // 10 volte apri/chiudi col tasto e indietro: la cronologia non si incastra
  for (let i = 0; i < 5; i++) { await p.click('.barra button[data-vista="conti"]'); await p.waitForTimeout(150); await p.click('.barra button[data-vista="calendario"]'); await p.waitForTimeout(150); }
  await p.click('.barra button[data-vista="clienti"]'); await p.waitForTimeout(300);
  await indietro(p);
  ok(await vistaAttiva(p) === 'calendario' && p.url().startsWith(DEV), 'dopo tanti cambi di pagina, indietro funziona ancora');
  ok(p.errori.length === 0, `nessun errore ${p.errori.length ? '— ' + p.errori[0] : ''}`);
  await ctx.close();

  // ===== A2. L'app chiusa a metà =====
  console.log('\nA. App chiusa a metà (come quando Android la chiude da sola)');
  const c2 = await nuovoCtx();
  await c2.route('**/*', r => new URL(r.request().url()).host === '127.0.0.5:5173' ? r.continue() : r.abort());
  let q = await apri(c2, DEV);
  await q.evaluate(() => { lavori.push({ id: 1, nome: 'Prova Rossi', cosa: 'siepe', data: tra(0), fatto: false, prezzo: 80 }); tutto(); dbSalva(); });
  await q.waitForTimeout(300);
  // cronometro acceso col tasto della carta, poi l'app viene chiusa di colpo
  await q.locator('.lavoro[data-id="1"] .ca-play').first().click(); await q.waitForTimeout(400);
  const inizio = await q.evaluate(() => cronometro && cronometro.inizio);
  ok(!!inizio, 'cronometro acceso col tasto Inizia');
  // pagamento appena segnato, poi chiusura di colpo
  await q.evaluate(() => { lavori[0].fatto = true; pagamenti.push({ nome: 'Prova Rossi', importo: 30, data: tra(0) }); dbSalva(); });
  await q.waitForTimeout(100);
  await q.close();   // chiusa di colpo, senza salutare
  q = await apri(c2, DEV);
  const r2 = await q.evaluate(() => ({ crono: cronometro && cronometro.inizio, nome: cronometro && cronometro.nome, pag: pagamenti.length, dovuto: conto('Prova Rossi').dovuto, testo: document.getElementById('agenda')?.innerText || '' }));
  ok(r2.crono === inizio, `riaperta: il cronometro è ancora acceso, con la stessa ora di partenza (${r2.nome || 'spento'})`);
  ok(r2.pag === 1 && Math.abs(r2.dovuto - 50) < 0.01, `riaperta: il pagamento c'è e Rossi deve ancora ${r2.dovuto} € (attesi 50)`);
  // nuovo lavoro scritto a metà e app chiusa prima di Salva
  await q.click('#ai-nuovo'); await q.waitForTimeout(400);
  await q.getByRole('button', { name: 'Nuovo lavoro' }).first().click(); await q.waitForTimeout(500);
  await q.fill('#f-nome', 'Verdi'); await q.fill('#f-cosa', 'taglio prato');
  await q.close();
  q = await apri(c2, DEV);
  const r3 = await q.evaluate(() => ({ lavori: lavori.map(l => l.nome) }));
  ok(!r3.lavori.includes('Verdi') || r3.lavori.filter(n => n === 'Verdi').length === 1, 'un lavoro scritto a metà non diventa un lavoro rotto o doppio');
  await q.click('#ai-nuovo'); await q.waitForTimeout(400);
  await q.getByRole('button', { name: 'Nuovo lavoro' }).first().click(); await q.waitForTimeout(500);
  const bozza = await q.inputValue('#f-nome').catch(() => '');
  ok(bozza === 'Verdi', `lavoro scritto a metà e app chiusa: riaprendo ritrovi il nome (${bozza || 'vuoto'})`);
  await q.click('#f-bozza-svuota'); await q.waitForTimeout(300);
  ok(await q.inputValue('#f-nome') === '', 'Svuota: il foglio torna vuoto');
  await q.fill('#f-nome', 'Gialli'); await q.click('#f-salva'); await q.waitForTimeout(800);
  await q.click('#ai-nuovo'); await q.waitForTimeout(400);
  await q.getByRole('button', { name: 'Nuovo lavoro' }).first().click(); await q.waitForTimeout(500);
  ok(await q.inputValue('#f-nome') === '', 'dopo Salva il foglio nuovo parte vuoto');
  ok(q.errori.length === 0, `nessun errore ${q.errori.length ? '— ' + q.errori[0] : ''}`);
  await c2.close();
} else {
  // ===== B. Con l'app vera (build, con il service worker): aggiornamento e senza internet =====
  let radice = VECCHIA || NUOVA;
  const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain' };
  const server = http.createServer((req, res) => {
    let f = path.join(radice, decodeURIComponent(req.url.split('?')[0]));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(4180, '127.0.0.8', r));
  const URL_APP = 'http://127.0.0.8:4180/';
  const ctx = await nuovoCtx();
  let cdnOk = !!VECCHIA;   // la versione del 7/12 prendeva Dexie da cdnjs
  await ctx.route('**/*', r => { const h = new URL(r.request().url()).host; return h === '127.0.0.8:4180' || (cdnOk && h === 'cdnjs.cloudflare.com') ? r.continue() : r.abort(); });
  let p = await apri(ctx, URL_APP);
  const foto = () => ({ lavori: lavori.length, nomi: lavori.map(l => l.nome).sort().join('|'), soldi: Math.round(lavori.reduce((s, l) => s + (+l.prezzo || 0), 0) * 100), pag: pagamenti.length, pagati: Math.round(pagamenti.reduce((s, x) => s + (+x.importo || 0), 0) * 100), spese: spese.length, note: (typeof noteRapide !== 'undefined' ? noteRapide.length : 0), prev: (typeof preventivi !== 'undefined' ? preventivi.length : 0), crono: !!cronometro });
  if (VECCHIA) {
    console.log('\nB. Aggiornamento dalla versione vecchia a quella nuova');
    await p.evaluate(async () => {
      await caricaDatiDemo();
      lavori.push({ id: 9999, nome: "D'Angelo 🌳", cosa: 'siepe', data: tra(0), fatto: false, prezzo: 80.5 });
      pagamenti.push({ nome: "D'Angelo 🌳", importo: 20.25, data: tra(0) });
      tutto(); dbSalva();
    });
    await p.waitForTimeout(500);
    await p.locator(`.lavoro[data-id="9999"] .ca-play`).first().click().catch(() => {});
    await p.waitForTimeout(800);
    const prima = await p.evaluate(foto);
    console.log(`  (versione vecchia: ${prima.lavori} lavori, ${prima.pag} pagamenti, ${prima.spese} spese, ${prima.note} note, ${prima.prev} preventivi, cronometro ${prima.crono ? 'acceso' : 'spento'})`);
    const swVecchio = await p.evaluate(async () => { const r = await navigator.serviceWorker?.getRegistration(); return !!(r && (r.active || r.installing || r.waiting)); });
    ok(swVecchio, 'la versione vecchia è installata come app (service worker attivo)');
    // Pubblichiamo la versione nuova: il telefono la scopre alla prossima apertura
    radice = NUOVA;
    await p.close();
    p = await apri(ctx, URL_APP);
    await p.waitForTimeout(4000);   // il service worker nuovo si installa e ricarica la pagina
    p = ctx.pages().at(-1);
    await p.waitForFunction(() => typeof tutto === 'function' && ARCHIVIO.pronto(), null, { timeout: 20000 });
    // la versione nuova ha file che quella del 7/12 non aveva (23-attrezzi.js); al massimo serve un'altra apertura
    const eNuova = () => p.evaluate(() => !!document.querySelector('script[src*="23-attrezzi"]'));
    let aperture = 1;
    while (!(await eNuova()) && aperture < 3) { await p.reload(); await p.waitForFunction(() => typeof tutto === 'function' && ARCHIVIO.pronto(), null, { timeout: 20000 }); await p.waitForTimeout(2000); aperture++; }
    ok(await eNuova(), `dopo la pubblicazione il telefono usa la versione nuova (alla ${aperture}ª apertura)`);
    const dopo = await p.evaluate(foto);
    ok(dopo.lavori === prima.lavori && dopo.nomi === prima.nomi, `lavori uguali dopo l'aggiornamento (${dopo.lavori})`);
    ok(dopo.soldi === prima.soldi && dopo.pag === prima.pag && dopo.pagati === prima.pagati, `prezzi e pagamenti uguali al centesimo (${dopo.pag} pagamenti)`);
    ok(dopo.spese === prima.spese && dopo.note === prima.note && dopo.prev === prima.prev, `spese, note e preventivi uguali (${dopo.spese}, ${dopo.note}, ${dopo.prev})`);
    ok(dopo.crono === prima.crono, `il cronometro acceso prima dell'aggiornamento è ancora ${prima.crono ? 'acceso' : 'spento'}`);
    for (const v of ['clienti', 'conti', 'preventivi', 'calendario']) await p.click(`.barra button[data-vista="${v}"]`).catch(() => {});
    const schermo = await p.evaluate(() => document.body.innerText);
    ok(!/NaN|undefined|\[object Object\]/.test(schermo), 'dopo l\'aggiornamento nessuna scritta rotta (NaN, undefined)');
    ok(p.errori.length === 0, `nessun errore dopo l'aggiornamento ${p.errori.length ? '— ' + p.errori.slice(0, 2).join(' | ') : ''}`);
  }
  // ===== Senza internet =====
  cdnOk = false;
  console.log('\nB. Senza internet (modalità aereo)');
  await p.waitForFunction(async () => { const r = await navigator.serviceWorker?.getRegistration(); return !!(r && r.active); }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const primaOff = await p.evaluate(foto);
  await ctx.setOffline(true);
  await p.close();
  let aperta = true;
  try { p = await apri(ctx, URL_APP); } catch (e) { aperta = false; }
  ok(aperta, 'senza internet l\'app si apre lo stesso');
  if (aperta) {
    const off = await p.evaluate(foto);
    ok(off.lavori === primaOff.lavori, `senza internet ci sono tutti i dati (${off.lavori} lavori)`);
    // pagine e guida
    for (const v of ['clienti', 'conti', 'preventivi', 'calendario']) await p.click(`.barra button[data-vista="${v}"]`).catch(() => {});
    const icone = await p.evaluate(() => [...document.images].filter(i => i.offsetParent && !i.complete || (i.offsetParent && i.naturalWidth === 0)).map(i => i.src.split('/').pop()));
    ok(icone.length === 0, `senza internet nessuna immagine rotta ${icone.length ? '— ' + icone.join(', ') : ''}`);
    // Parla senza internet: scrivo una frase all'assistente
    const assistente = await p.evaluate(() => typeof assistenteAttivo === 'function' && assistenteAttivo());
    await p.evaluate(() => { ACCOUNT = { gettone: 'PROVA', email: 'prova@assistente.finto' }; localStorage.setItem('server-assistente', 'http://assistente.finto'); });
    await p.evaluate(() => { const i = document.getElementById('ai-testo-input'); i.value = 'domani siepe da Neri 70 euro'; inviaTestoAI(); });
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => ({ avviso: document.querySelector('.avviso, #avviso, .toast')?.innerText || '', salvata: JSON.stringify({ noteRapide: typeof noteRapide !== 'undefined' ? noteRapide : [], inbox: typeof INBOX_ESEMPI !== 'undefined' ? INBOX_ESEMPI : {}, lavori }).includes('Neri'), chiave: !document.getElementById('chiave-pop')?.hidden }));
    {
      ok(r.salvata, 'Parla senza internet: la frase non si perde (finisce in Conferme o nelle note)');
      nota(`Parla senza internet, messaggio in basso: "${r.avviso.replace(/\s+/g, ' ').slice(0, 120)}"`);
    }
    ok(p.errori.filter(e => !/fetch|network|Failed/i.test(e)).length === 0, `senza internet nessun errore del programma ${p.errori.length ? '— ' + p.errori[0] : ''}`);
  }
  await ctx.close(); server.close();
}
await browser.close();
console.log(falliti ? `\n${falliti} prove NON passate` : '\nTutte le prove passate');
if (note.length) console.log('Da guardare:\n' + note.map(n => ' - ' + n).join('\n'));
process.exit(falliti ? 1 : 0);
