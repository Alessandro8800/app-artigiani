// Foto delle schermate (19/12): fotografa ogni schermata dell'app, in chiaro e in scuro, sempre con gli stessi dati
// e lo stesso giorno, così due foto della stessa schermata vengono identiche finché non cambia niente.
//
// Uso (serve l'app accesa, MAI su localhost):
//   node prove/giro/foto.mjs --giuste     salva le "foto giuste" in prove/giro/foto-giuste/
//   node prove/giro/foto.mjs              rifà le foto in prove/giro/foto-nuove/ e dice quali schermate sono cambiate
// Indirizzo: GIRO_URL (di solito http://127.0.0.9:5174/). Ogni foto parte da un browser vuoto: i dati veri non si toccano.
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { datiFinti } from './dati-finti.mjs';

const BASE = process.env.GIRO_URL || 'http://127.0.0.5:5173/';
const GIUSTE = process.argv.includes('--giuste');
const CART_GIUSTE = path.resolve('prove/giro/foto-giuste');
const CARTELLA = GIUSTE ? CART_GIUSTE : path.resolve('prove/giro/foto-nuove');
const OGGI = new Date('2026-12-14T09:00:00+01:00');   // un lunedì fisso
const dati = datiFinti(OGGI);
const SOLO = process.argv.find(a => a.startsWith('--solo='))?.slice(7);

// Le schermate: nome e cosa fare nella pagina per arrivarci (parte sempre dal calendario appena aperto)
const SCHERMATE = [
  ['01-calendario', ''],
  ['02-calendario-giorno', `apriGiornoPanel(lavori.find(l => !l.fatto && !l.memo).data)`],
  ['03-nuovo-lavoro', `apriFoglio()`],
  ['04-lavoro-da-fare', `apriLavoro(lavori.find(l => !l.fatto && !l.memo).id)`],
  ['05-lavoro-fatto', `apriLavoro(lavori.find(l => l.fatto && !l.memo).id)`],
  ['06-avvisi', `apriAvvisi()`],
  ['07-note', `apriNoteRapide()`],
  ['08-nuova-nota', `apriNuovaNota()`],
  ['09-nuovo-pagamento', `apriNuovoPagamento()`],
  ['10-clienti', `document.querySelector('.barra button[data-vista="clienti"]').click()`],
  ['11-scheda-cliente', `apriScheda('Rossi Mario')`],
  ['12-modifica-cliente', `apriModifica('Rossi Mario')`],
  ['13-nuovo-cliente', `apriNuovoCliente()`],
  ['14-conti', `document.querySelector('.barra button[data-vista="conti"]').click()`],
  ['15-conti-spese', `document.querySelector('.barra button[data-vista="conti"]').click(); document.querySelector('[data-kt="attivita"]').click()`],
  ['16-nuova-spesa', `apriSpesa()`],
  ['17-report', `document.querySelector('.barra button[data-vista="conti"]').click(); apriReport()`],
  ['18-preventivi', `document.querySelector('.barra button[data-vista="preventivi"]').click()`],
  ['19-preventivo', `document.querySelector('.barra button[data-vista="preventivi"]').click(); apriPrevIntero(1)`],
  ['20-preventivo-nuovo', `document.querySelector('.barra button[data-vista="preventivi"]').click(); apriPrevForm()`],
  ['21-profilo', `apriProfilo()`],
  ['22-profilo-regime', `apriProfilo(); apriPaginaProfilo('dati-attivita'); setTimeout(() => [...document.querySelectorAll('h3, .p-domanda, label, span')].find(e => e.offsetParent && e.textContent.trim().startsWith('Regime')).scrollIntoView({ block: 'start' }), 300)`],
  ['23-impostazioni', `apriImpostazioni()`],
  ['24-impostazioni-colore', `apriImpostazioni(); [...document.querySelectorAll('.pr-riga')].find(b => /Colore/.test(b.textContent)).click()`],
  ['25-guida', `apriManuale()`],
  ['26-per-iniziare', `apriInizio()`],
];
const TEMI = ['dark', 'light'];
const FERMA = `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; } #apertura { display: none !important; } .imp-versione { visibility: hidden !important; }`;   // la versione cambia a ogni avvio

// con --solo si rifanno solo quelle schermate: le altre foto restano (prima si cancellavano tutte)
if (SOLO) { fs.mkdirSync(CARTELLA, { recursive: true }); for (const f of fs.readdirSync(CARTELLA)) if (f.includes(SOLO)) fs.rmSync(path.join(CARTELLA, f)); }
else { fs.rmSync(CARTELLA, { recursive: true, force: true }); fs.mkdirSync(CARTELLA, { recursive: true }); }
const browser = await chromium.launch();
const problemi = [];

async function fotografa(nome, codice, tema) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, colorScheme: tema, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return (u.host === new URL(BASE).host || /fonts\.(googleapis|gstatic)\.com/.test(u.host)) ? r.continue() : r.abort(); });
  await ctx.clock.install({ time: OGGI });
  const p = await ctx.newPage();
  const errori = [];
  p.on('pageerror', e => errori.push(e.message));
  p.on('dialog', d => d.dismiss().catch(() => {}));
  try {
    await p.goto(BASE, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof tutto === 'function' && typeof lavori === 'object', null, { timeout: 15000 });
    await p.evaluate(({ d, tema }) => {
      lavori.splice(0, Infinity, ...d.lavori); pagamenti.splice(0, Infinity, ...d.pagamenti); spese.splice(0, Infinity, ...d.spese);
      preventivi.splice(0, Infinity, ...d.preventivi); noteRapide.splice(0, Infinity, ...d.noteRapide);
      for (const k of Object.keys(extra)) delete extra[k]; Object.assign(extra, d.extra);
      if (!GUIDA.vista && typeof saltaGuida === 'function') { try { saltaGuida(); } catch (e) {} }
      GUIDA.vista = true; inizioChiuso = true;
      ['guida', 'guida-te', 'guida-notifiche', 'guida-home', 'guida-chrome'].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
      document.documentElement.dataset.theme = tema;
      tutto();
    }, { d: dati, tema });
    await p.addStyleTag({ content: FERMA });
    await p.waitForTimeout(300);
    if (codice) await p.evaluate(c => (0, eval)(c), codice);
    await p.waitForTimeout(900);
    await p.evaluate(async () => { const a = document.getElementById('avviso'); if (a) a.hidden = true; await document.fonts.ready; });
    await p.screenshot({ path: path.join(CARTELLA, `${nome}-${tema === 'dark' ? 'scuro' : 'chiaro'}.png`), fullPage: true });
  } catch (e) { problemi.push(`${nome} (${tema}): non si apre — ${e.message.split('\n')[0].slice(0, 140)}`); }
  for (const e of errori) problemi.push(`${nome} (${tema}): errore nel programma — ${e.slice(0, 140)}`);
  await ctx.close();
}

const lista = SCHERMATE.filter(([n]) => !SOLO || n.includes(SOLO));
const coda = lista.flatMap(([n, c]) => TEMI.map(t => [n, c, t]));
await Promise.all([0, 1, 2, 3].map(async () => { while (coda.length) await fotografa(...coda.shift()); }));
await browser.close();

console.log(`${GIUSTE ? 'Foto giuste salvate' : 'Foto nuove'}: ${fs.readdirSync(CARTELLA).length} in ${path.relative(process.cwd(), CARTELLA)}`);
if (problemi.length) console.log('Problemi:\n  ' + problemi.join('\n  '));

// Confronto con le foto giuste: punto per punto
if (!GIUSTE) {
  if (!fs.existsSync(CART_GIUSTE)) { console.log('Mancano le foto giuste: lancia prima con --giuste'); process.exit(1); }
  const cambiate = [];
  for (const f of fs.readdirSync(CARTELLA).filter(f => !SOLO || f.includes(SOLO)).sort()) {
    const g = path.join(CART_GIUSTE, f);
    if (!fs.existsSync(g)) { cambiate.push(`${f}: nuova (non c'era tra le giuste)`); continue; }
    const [a, b] = await Promise.all([sharp(g).raw().toBuffer({ resolveWithObject: true }), sharp(path.join(CARTELLA, f)).raw().toBuffer({ resolveWithObject: true })]);
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) { cambiate.push(`${f}: cambiata la misura (${a.info.height} → ${b.info.height} px di altezza)`); continue; }
    let diversi = 0; const c = a.info.channels;
    for (let i = 0; i < a.data.length; i += c) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) diversi++;
    // meno di 40 punti: bordi dei caratteri che cambiano da una volta all'altra (visto il 19/12 sulle Impostazioni), non una modifica vera
    if (diversi > 40) cambiate.push(`${f}: ${diversi} punti diversi`);
  }
  for (const f of fs.readdirSync(CART_GIUSTE)) if (!fs.existsSync(path.join(CARTELLA, f)) && (!SOLO || f.includes(SOLO))) cambiate.push(`${f}: manca (prima c'era)`);
  console.log(cambiate.length ? `Schermate CAMBIATE (${cambiate.length}):\n  ` + cambiate.join('\n  ') : 'Nessuna schermata cambiata: tutto uguale alle foto giuste.');
  process.exit(cambiate.length || problemi.length ? 1 : 0);
}
