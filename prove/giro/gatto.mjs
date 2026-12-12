// Il "gatto sulla tastiera" (12/12): migliaia di tocchi a caso, scritte a caso, tasto indietro, ricarica.
// Annota ogni errore del programma con gli ultimi passi che lo hanno causato, e alla fine controlla che i dati siano sani.
// Uso: npm run dev acceso, poi   node prove/giro/gatto.mjs [minuti=10] [semi=3]
// Indirizzo di prova 127.0.0.5 (MAI localhost). Niente internet: l'assistente e i siti esterni sono bloccati.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = process.env.GIRO_URL || 'http://127.0.0.5:5173/';
const MINUTI = +(process.argv[2] || 10), SEMI = +(process.argv[3] || 3);
const CARTELLA = 'prove/giro/risultati-gatto';
fs.mkdirSync(CARTELLA, { recursive: true });
const SCRITTE = ['', 'Rossi', "D'Angelo", '80', '80,50', '1.200', '0', '-5', 'abc', '99999999', '🌳', '"<b>x</b>"', 'a'.repeat(300), '12/13/2026', '  ', 'domani alle 9 siepe da Bianchi 100 euro'];

const browser = await chromium.launch();
const trovati = new Map();   // messaggio → { volte, passi, seme }

for (let seme = 1; seme <= SEMI; seme++) {
  let s = seme * 9973; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const scegli = a => a[Math.floor(caso() * a.length)];
  const ctx = await browser.newContext({ viewport: scegli([{ width: 360, height: 740 }, { width: 393, height: 852 }, { width: 412, height: 915 }]), isMobile: true, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome', acceptDownloads: false });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return u.host === new URL(BASE).host ? r.continue() : r.abort(); });
  const p = await ctx.newPage();
  const passi = [];
  const annota = (msg, tipo) => {
    const k = tipo + ': ' + String(msg).split('\n')[0].slice(0, 200);
    if (/Failed to load resource|net::ERR|ERR_FAILED|ServiceWorker|Failed to fetch|unsupported MIME type/i.test(k)) return;   // internet staccato apposta
    const v = trovati.get(k);
    if (v) { v.volte++; return; }
    const n = trovati.size + 1;
    trovati.set(k, { volte: 1, seme, passi: passi.slice(-12), foto: `${CARTELLA}/errore-${n}.png` });
    p.screenshot({ path: `${CARTELLA}/errore-${n}.png` }).catch(() => {});
    console.log(`  ! ${k}`);
  };
  p.on('pageerror', e => annota(e.message + ' @ ' + (e.stack || '').split('\n')[1]?.trim(), 'errore'));
  p.on('console', m => { if (m.type() === 'error') annota(m.text(), 'console'); });
  p.on('dialog', d => (caso() < 0.5 ? d.accept() : d.dismiss()).catch(() => {}));
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tutto === 'function', null, { timeout: 20000 });
  if (seme > 1) await p.evaluate(async () => { try { await caricaDatiDemo(); } catch (e) {} }).catch(() => {});
  const fine = Date.now() + MINUTI * 60000 / SEMI;
  let tocchi = 0;
  console.log(`Seme ${seme}: ${MINUTI / SEMI} minuti`);
  while (Date.now() < fine) {
    try {
      if (p.url().split('#')[0].split('?')[0] !== BASE) { passi.push('torno all\'app'); await p.goto(BASE); await p.waitForTimeout(500); continue; }
      const r = caso();
      if (r < 0.03) { passi.push('indietro (Android)'); await p.goBack({ timeout: 2000 }).catch(() => {}); }
      else if (r < 0.04) { passi.push('ricarica l\'app'); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(600); }
      else if (r < 0.07) { passi.push('Esc'); await p.keyboard.press('Escape'); }
      else {
        // un elemento visibile a caso, che si possa toccare o scrivere
        const el = await p.evaluateHandle(n => {
          const tutti = [...document.querySelectorAll('button, a, input, textarea, select, summary, [role=button], [onclick], .lavoro, .g, label')]
            .filter(e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return false;
              const x = r.left + r.width / 2, y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t) || t.contains(e)); });
          return tutti.length ? tutti[Math.floor(n * tutti.length)] : null;
        }, caso());
        const info = await el.evaluate(e => e ? `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${(e.innerText || e.placeholder || e.value || e.getAttribute('aria-label') || '').trim().slice(0, 30)}"` : null).catch(() => null);
        if (!info) { await p.mouse.click(20 + caso() * 330, 60 + caso() * 680); passi.push('tocco a vuoto'); }
        else {
          const tag = await el.evaluate(e => e.tagName + (e.type ? ':' + e.type : ''));
          if (/^(INPUT:(text|search|number|tel|email|date|time|undefined)|TEXTAREA)/.test(tag) || tag === 'INPUT:') {
            const t = scegli(SCRITTE); passi.push(`scrive "${t.slice(0, 20)}" in ${info}`);
            await el.fill(t, { timeout: 1500 }).catch(() => {}); if (caso() < 0.4) await p.keyboard.press('Enter');
          } else if (caso() < 0.08) {
            passi.push(`tiene premuto ${info}`); const b = await el.boundingBox();
            if (b) { await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(1000); await p.mouse.up(); }
          } else { passi.push(`tocca ${info}`); await el.click({ timeout: 1500, force: caso() < 0.2 }).catch(() => {}); }
        }
        await el.dispose().catch(() => {});
      }
      tocchi++;
      await p.waitForTimeout(40 + caso() * 120);
      if (passi.length > 50) passi.splice(0, 25);
    } catch (e) {
      if (/Target closed|has been closed/.test(e.message)) break;
    }
  }
  // i dati alla fine sono sani?
  const salute = await p.evaluate(() => {
    const prob = [];
    if (!Array.isArray(lavori)) prob.push('lavori non è un elenco');
    for (const l of lavori) {
      if (!l || typeof l.nome !== 'string') prob.push('lavoro senza nome: ' + JSON.stringify(l).slice(0, 80));
      else if (!/^\d{4}-\d\d-\d\d$/.test(l.data || '')) prob.push(`lavoro di ${l.nome} con data strana: ${l.data}`);
      if (l && l.prezzo != null && !Number.isFinite(+l.prezzo)) prob.push(`lavoro di ${l.nome} con prezzo strano: ${l.prezzo}`);
    }
    for (const x of pagamenti) if (!Number.isFinite(+x.importo)) prob.push('pagamento con importo strano: ' + x.importo);
    for (const x of spese) if (!Number.isFinite(+x.importo)) prob.push('spesa con importo strana: ' + x.importo);
    const ids = lavori.map(l => l.id); if (new Set(ids).size !== ids.length) prob.push('due lavori con lo stesso numero');
    for (const n of new Set(lavori.map(l => l.nome))) { const k = conto(n); if (!Number.isFinite(k.dovuto)) prob.push(`conto di ${n} = ${k.dovuto}`); }
    if (/NaN|undefined|\[object Object\]/.test(document.body.innerText)) prob.push('a schermo si legge NaN/undefined/[object Object]: ' + (document.body.innerText.match(/.{0,30}(NaN|undefined|\[object Object\]).{0,30}/) || [''])[0]);
    return prob;
  }).catch(e => ['controllo finale non riuscito: ' + e.message]);
  salute.forEach(x => annota(x, 'dati'));
  console.log(`  ${tocchi} azioni, dati: ${salute.length ? salute.length + ' problemi' : 'sani'}`);
  await ctx.close();
}
await browser.close();
const elenco = [...trovati.entries()].map(([k, v]) => ({ problema: k, ...v }));
fs.writeFileSync(`${CARTELLA}/problemi.json`, JSON.stringify(elenco, null, 1));
console.log(`\nGatto finito: ${elenco.length} problemi diversi${elenco.length ? ` (dettagli in ${CARTELLA}/problemi.json)` : ''}`);
