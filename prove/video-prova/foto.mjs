// Rifà le schermate dell'app in alta definizione (3 volte i punti), per la pagina di presentazione e per i video.
// Serve `npm run dev` acceso. Uso: node prove/video-prova/foto.mjs [colore] [cartella]
// colore: verde (di base), arancio, blu, viola, grafite. Senza cartella va nella pagina di presentazione.
import { chromium } from 'playwright';
const BASE = 'http://127.0.0.9:5174/', COLORE = process.argv[2] || 'verde', DOVE = process.argv[3] || 'prove/pagina-presentazione/img/';
import('fs').then(fs => fs.mkdirSync(DOVE, { recursive: true }));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 410, height: 842 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome' });
const p = await ctx.newPage();
const apri = async () => { await p.goto(BASE, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => typeof tutto === 'function'); await p.waitForTimeout(1500); };
const foto = async nome => { await p.screenshot({ path: DOVE + nome + '.jpg', type: 'jpeg', quality: 88 }); console.log('fatta', nome); };
const vai = n => p.evaluate(n => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === n).click(), n);
const mic = t => p.evaluate(t => { const b = document.getElementById('mic-box'); b.hidden = !t; if (t) document.getElementById('mic-box-testo').textContent = t; }, t);
const avviso = async (testo, tasto) => { await p.evaluate(([testo, tasto]) => avvisa(testo, { etichetta: tasto, fai() {} }), [testo, tasto]); await p.waitForTimeout(1000); };

await apri();
// il verde dell'app (uno dei colori che si scelgono in Impostazioni): sta meglio nella pagina, che e' verde
await p.evaluate(async accento => { localStorage.setItem('aspetto', JSON.stringify({ tema: 'dark', accento, accentoMio: null, testo: 'normale', vibrazione: true })); await caricaDatiDemo(); }, COLORE);
await apri();
await foto('calendario');
await mic('Domani alle 9 taglio prato da Rossi, 80 euro'); await p.waitForTimeout(500); await foto('ascolto'); await mic('');
await avviso('Rossi Marco: taglio prato mar 22 alle 9 · 80 €', 'Annulla'); await foto('fatto');

await apri(); await avviso('Rossi Marco · Via Roma 12', 'Portami lì'); await foto('portami');

await apri();
await p.evaluate(() => avviaCronometro('Rossi Marco', '', true)); await p.waitForTimeout(13000);
await p.evaluate(() => document.querySelector('.crono-riga.acceso')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(600);
await foto('giornata');
await p.evaluate(() => { try { fermaCronometro(); } catch (e) {} });

await apri(); await vai('Clienti'); await p.waitForTimeout(1200); await foto('clienti');
await mic('Rossi mi ha pagato 200 euro'); await p.waitForTimeout(500); await foto('ascolto-pagato'); await mic('');
await p.evaluate(() => registraPagamento('Rossi Marco', 200));
await apri(); await vai('Clienti'); await p.waitForTimeout(1200);
await avviso('Rossi Marco: 200 € pagati', 'Annulla'); await foto('pagato');

await apri(); await vai('Conti'); await p.waitForTimeout(1200);
await p.evaluate(() => [...document.querySelectorAll('button')].find(x => x.offsetParent && /prima/i.test(x.getAttribute('aria-label') || ''))?.click());
await p.waitForTimeout(9000); await foto('conti');
await browser.close();
