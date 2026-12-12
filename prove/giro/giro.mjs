// Giro dei telefoni (12/12): apre l'app come un telefono vero, passa per le schermate toccando i tasti
// e controlla da solo i difetti misurabili. Scrive un elenco corto in prove/giro/risultati/ (con le foto solo dei problemi).
//
// Uso:   node prove/giro/giro.mjs                 (tutti i telefoni, chiaro e scuro, testo normale e grande)
//        node prove/giro/giro.mjs --veloce        (un telefono solo, per provare il giro)
// Serve l'app accesa (npm run dev). Indirizzo di prova 127.0.0.5, MAI localhost (lì ci sono i dati veri del titolare).
// Ogni giro parte da un browser vuoto con dati finti: i dati veri non si toccano mai.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.GIRO_URL || 'http://127.0.0.5:5173/';
const CARTELLA = path.resolve(process.argv.includes('--leggibilita') ? 'prove/giro/risultati-leggibilita' : 'prove/giro/risultati');
const LEGGIBILITA = process.argv.includes('--leggibilita');   // (12/12) controllo leggibilità con axe: un telefono, chiaro e scuro, senza i menu
const VELOCE = process.argv.includes('--veloce') || LEGGIBILITA;
const AXE = LEGGIBILITA ? fs.readFileSync(path.resolve('node_modules/axe-core/axe.min.js'), 'utf8') : '';
// Le regole di axe che contano per noi, dette in italiano
const REGOLE_AXE = {
  'color-contrast': 'scritta poco leggibile (poco contrasto con lo sfondo)',
  'button-name': 'tasto senza nome (chi usa la lettura vocale non sa cosa fa)',
  'link-name': 'collegamento senza nome',
  'label': 'casella senza etichetta',
  'select-name': 'scelta senza etichetta',
  'image-alt': 'immagine senza descrizione',
  'aria-allowed-attr': 'attributo sbagliato per la lettura vocale',
  'aria-required-children': 'elenco o menu fatto male per la lettura vocale',
  'nested-interactive': 'tasto dentro un altro tasto',
  'target-size': 'tasto troppo piccolo o troppo vicino a un altro',
  'duplicate-id-aria': 'due elementi con lo stesso nome interno',
};

// Telefoni: piccolo Android, medio, Samsung/Pixel, grande, e uno molto stretto
const TELEFONI = VELOCE ? [{ nome: 'medio 393', w: 393, h: 852 }] : [
  { nome: 'stretto 320', w: 320, h: 640 },
  { nome: 'piccolo 360', w: 360, h: 740 },
  { nome: 'medio 393', w: 393, h: 852 },
  { nome: 'grande 412', w: 412, h: 915 },
];
const ASPETTI = LEGGIBILITA ? [{ tema: 'dark', testo: 'normale' }, { tema: 'light', testo: 'normale' }] : VELOCE ? [{ tema: 'dark', testo: 'normale' }] : [
  { tema: 'dark', testo: 'normale' }, { tema: 'light', testo: 'normale' }, { tema: 'dark', testo: 'grande' },
];
// Tasti che non si toccano: escono dall'app o cancellano tutto
const NON_TOCCARE = /elimina tutto|cancella tutto|svuota|azzera|ripristina|importa|carica una copia|esci|disinstalla|whatsapp|chiama|portami|navigatore|condividi|invia|scarica|segnala/i;

// ---------- Dati finti, apposta "scomodi": nomi lunghi, cifre grandi, tanti lavori lo stesso giorno ----------
function datiFinti() {
  const g = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const clienti = ['Rossi Mario', 'Condominio Villa Bianca dei Giardini Fioriti', 'Bianchi', 'Ferrari Giuseppe e Anna Maria', 'Ditta Neri Costruzioni S.r.l.', 'Gialli', 'Verdi Luca', 'Hotel Bellavista sul Lago'];
  const lavori = [];
  let id = 1;
  const cose = ['taglio prato', 'potatura siepe di lauro lungo tutto il confine nord', 'pulizia giardino', 'trattamento antiparassitario agli olivi', 'semina'];
  for (let i = -20; i <= 25; i++) {
    const quanti = i === 0 ? 4 : i === 3 ? 6 : (i % 3 === 0 ? 1 : 0);
    for (let k = 0; k < quanti; k++) {
      const nome = clienti[(i + 20 + k) % clienti.length];
      lavori.push({ id: id++, nome, data: g(i), ora: `${String(7 + k * 2).padStart(2, '0')}:${k % 2 ? '30' : '00'}`, fatto: i < 0, prezzo: [80, 1250, 45, 15500, 320][k % 5],
        cosa: cose[k % cose.length], dove: k % 2 ? 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto' : 'Via Roma 12' });
    }
  }
  lavori.push({ id: id++, nome: 'Comprare il concime per gli olivi al consorzio agrario', data: g(0), fatto: false, prezzo: 0, memo: true, cosa: 'dal consorzio' });
  lavori.push({ id: id++, nome: 'Chiamare il Belvedere', data: g(1), fatto: false, prezzo: 0, memo: true });
  const pagamenti = [{ nome: 'Rossi Mario', importo: 80, data: g(-15) }, { nome: 'Condominio Villa Bianca dei Giardini Fioriti', importo: 1000, data: g(-10) }];
  const extra = {};
  clienti.forEach((c, i) => { extra[c] = { tel: i % 2 ? '333 1234567' : '', dove: 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto', tipo: i === 4 ? 'Fabbrica' : undefined }; });
  const spese = [{ id: 1, tipo: 'Carburante', importo: 230, data: g(-3) }, { id: 2, tipo: 'Attrezzi', importo: 1890.5, data: g(-8), nota: 'decespugliatore nuovo con lama di ricambio' }];
  const preventivi = [{ id: 1, numero: 1, data: g(-2), clienteNome: 'Hotel Bellavista sul Lago', clienteIndirizzo: 'Lungolago 1', validita: 30, voci: [
    { descrizione: 'Taglio prato 500 m²', importo: 110 }, { descrizione: 'Potatura siepe di lauro lungo tutto il confine con smaltimento del verde', importo: 1350 }], note: '', totale: 1460, iva: 0, stato: 'inviato', inviatoIl: g(-2) }];
  const noteRapide = [{ id: 1, titolo: 'Ricordarsi il concime', testo: 'Comprare il concime per gli olivi e chiedere il prezzo del gasolio agricolo', fatta: false }];
  return { lavori, pagamenti, extra, spese, preventivi, noteRapide };
}

// ---------- I controlli, dentro la pagina ----------
const CONTROLLI = (inFondo) => {
  const W = innerWidth, H = innerHeight, problemi = [];
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity <= 0.05) return false;
    for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) { const qs = getComputedStyle(q); if (+qs.opacity <= 0.05) return false; if (/(hidden|clip|auto|scroll)/.test(qs.overflow)) { const qr = q.getBoundingClientRect(); if (r.bottom <= qr.top + 1 || r.top >= qr.bottom - 1 || r.right <= qr.left + 1 || r.left >= qr.right - 1) return false; } if (qs.position === 'fixed') break; } return true; };
  const nome = el => {
    const id = el.id ? '#' + el.id : '';
    const cl = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const t = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${id}${cl}${t ? ` "${t}"` : ''}`;
  };
  // ritagliato da un genitore che non fa uscire niente (scorrimento di lato voluto, come le strisce dei giorni)
  const ritagliato = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true; } return false; };
  // 1. la pagina scorre di lato
  if (document.documentElement.scrollWidth > W + 1) problemi.push({ tipo: 'scorre di lato', cosa: `pagina larga ${document.documentElement.scrollWidth}px su ${W}` });
  const tutti = [...document.body.querySelectorAll('*')].filter(el => !['SCRIPT', 'STYLE', 'svg', 'path', 'BR'].includes(el.tagName) && !(el instanceof SVGElement));
  for (const el of tutti) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    // 2. esce dallo schermo (a destra o a sinistra)
    if ((r.right > W + 1 || r.left < -1) && r.width < W * 3 && !ritagliato(el) && s.position !== 'fixed') problemi.push({ tipo: 'esce dallo schermo', cosa: nome(el), quanto: Math.round(Math.max(r.right - W, -r.left)) });
    // 3. scritta tagliata (senza i puntini) o coi puntini
    const haTesto = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (haTesto && el.scrollWidth > el.clientWidth + 1 && /(hidden|clip)/.test(s.overflowX)) problemi.push({ tipo: s.textOverflow === 'ellipsis' ? 'scritta coi puntini' : 'scritta tagliata', cosa: nome(el) });
    if (haTesto && parseFloat(s.fontSize) < 10) problemi.push({ tipo: 'scritta piccolissima', cosa: nome(el), quanto: parseFloat(s.fontSize) });
  }
  // 4. tasti coperti da qualcos'altro, o troppo piccoli per il dito
  const tasti = [...document.querySelectorAll('button, a[href], [role=button], input, select, textarea, [onclick]')].filter(el => vis(el) && !el.disabled);
  for (const el of tasti) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
    const cx = Math.min(Math.max(r.left + r.width / 2, 1), W - 1), cy = Math.min(Math.max(r.top + r.height / 2, 1), H - 1);
    const sopra = document.elementFromPoint(cx, cy);
    if (sopra && sopra !== el && !el.contains(sopra) && !sopra.contains(el)) {
      // Strato = il primo contenitore "fisso" (foglio, barra, finestra). Un foglio aperto sopra la pagina copre la pagina: è normale.
      // Conta solo se chi copre sta nello STESSO strato del tasto (difetto vero), oppure se è la barra in basso
      // quando la pagina è già in fondo (l'ultimo pezzo resta nascosto per sempre).
      const strato = x => { for (let q = x; q && q !== document.body; q = q.parentElement) { const ps = getComputedStyle(q).position; if (ps === 'fixed' || ps === 'sticky') return q; } return document.body; };
      const sa = strato(el), sb = strato(sopra);
      if (sa === sb) problemi.push({ tipo: 'tasto coperto', cosa: nome(el), da: nome(sopra) });
      else if (inFondo && sa === document.body && sb.closest && sb.closest('nav')) problemi.push({ tipo: 'tasto sotto la barra (in fondo)', cosa: nome(el), da: nome(sopra) });
    }
    // (12/12) conta anche la zona invisibile da toccare (::after/::before allargati attorno al tasto)
    let zw = r.width, zh = r.height;
    for (const ps of ['::after', '::before']) { const q = getComputedStyle(el, ps); if (q.content && q.content !== 'none' && q.position === 'absolute') { zw = Math.max(zw, r.width - (parseFloat(q.left) || 0) - (parseFloat(q.right) || 0)); zh = Math.max(zh, r.height - (parseFloat(q.top) || 0) - (parseFloat(q.bottom) || 0)); } }
    const piccolo = (zw < 32 || zh < 32) && !['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
    if (piccolo) problemi.push({ tipo: 'tasto piccolo', cosa: nome(el), quanto: `${Math.round(r.width)}×${Math.round(r.height)}` });
  }
  // 5. riquadri che si accavallano (fratelli, entrambi visibili e "pieni")
  const pieni = tutti.filter(el => { if (!vis(el)) return false; const s = getComputedStyle(el); return (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) > 0) && s.position !== 'fixed' && s.position !== 'absolute'; });
  for (const el of pieni) {
    const fr = [...(el.parentElement ? el.parentElement.children : [])].filter(x => x !== el && pieni.includes(x));
    const a = el.getBoundingClientRect();
    for (const x of fr) {
      if (el.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_PRECEDING) continue;   // ogni coppia una volta
      const b = x.getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 3 && oy > 3) problemi.push({ tipo: 'riquadri accavallati', cosa: nome(el), da: nome(x), quanto: `${Math.round(ox)}×${Math.round(oy)}` });
    }
  }
  // 6. tastiera aperta (una casella col cursore)
  const a = document.activeElement;
  if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/checkbox|radio|button|range|submit/.test(a.type)) || a.isContentEditable)) problemi.push({ tipo: 'tastiera aperta', cosa: nome(a) });
  return problemi;
};

// ---------- Come si arriva alle schermate ----------
async function prepara(p, aspetto, dati) {
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tutto === 'function' && typeof lavori === 'object', null, { timeout: 15000 });
  await p.evaluate(({ d, aspetto }) => {
    lavori.splice(0, Infinity, ...d.lavori); pagamenti.splice(0, Infinity, ...d.pagamenti); spese.splice(0, Infinity, ...d.spese);
    preventivi.splice(0, Infinity, ...d.preventivi); noteRapide.splice(0, Infinity, ...d.noteRapide);
    for (const k of Object.keys(extra)) delete extra[k]; Object.assign(extra, d.extra);
    if (!GUIDA.vista && typeof saltaGuida === 'function') { try { saltaGuida(); } catch (e) {} }
    GUIDA.vista = true; inizioChiuso = true;
    ['guida', 'guida-te', 'guida-notifiche', 'guida-home', 'guida-chrome'].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
    document.documentElement.dataset.theme = aspetto.tema;
    if (aspetto.testo === 'grande') document.documentElement.style.fontSize = '120%';
    tutto();
  }, { d: dati, aspetto });
  await p.waitForTimeout(400);
  await p.evaluate(() => { const a = document.getElementById('avviso'); if (a) a.hidden = true; });
}
async function apriPosto(p, posto) {
  const tasti = { calendario: 'Calendario', clienti: 'Clienti', conti: 'Conti', preventivi: 'Preventivi', profilo: 'Profilo', impostazioni: 'Impostazioni' };
  await p.getByRole('button', { name: tasti[posto], exact: true }).first().click({ timeout: 3000 });
  await p.waitForTimeout(350);
}
// Tasti toccabili ora sullo schermo (senza la barra in basso e quelli da non toccare)
async function tastiVisibili(p, dentro) {
  return p.evaluate(({ dentro, nt }) => {
    const re = new RegExp(nt, 'i');
    const radice = dentro ? document.querySelector(dentro) : document.body;
    if (!radice) return [];
    const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const els = [...radice.querySelectorAll('button, [role=button], a[href], [onclick], .imp-testa')].filter(el => vis(el) && !el.disabled && !el.closest('nav'));
    return els.map((el, i) => { el.dataset.giro = 'g' + i; return { sel: `[data-giro="g${i}"]`, testo: (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50) }; })
      .filter(t => !re.test(t.testo));
  }, { dentro, nt: NON_TOCCARE.source });
}

// ---------- Il giro ----------
fs.rmSync(CARTELLA, { recursive: true, force: true }); fs.mkdirSync(CARTELLA, { recursive: true });
const browser = await chromium.launch();
const tuttiProblemi = [];
const dati = datiFinti();
const POSTI = ['calendario', 'clienti', 'conti', 'preventivi', 'profilo', 'impostazioni'];

async function giroDi(tel, aspetto) {
  const ctx = await browser.newContext({ viewport: { width: tel.w, height: tel.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: aspetto.tema, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  // Fuori dall'app non si va: niente internet vero (assistente, mappe, meteo...), solo l'app e i caratteri
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return (u.host === new URL(BASE).host || /fonts\.(googleapis|gstatic)\.com/.test(u.host)) ? r.continue() : r.abort(); });
  const p = await ctx.newPage();
  const errori = [];
  p.on('pageerror', e => errori.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/MIME type|Failed to load resource|ERR_FAILED|net::/.test(m.text())) errori.push(m.text()); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  ctx.on('page', np => { if (np !== p) np.close().catch(() => {}); });
  const chi = `${tel.nome} · ${aspetto.tema === 'dark' ? 'scuro' : 'chiaro'}${aspetto.testo === 'grande' ? ' · testo grande' : ''}`;
  let foto = 0;
  const controlla = async (dove) => {
    const pr = LEGGIBILITA ? [] : await p.evaluate(CONTROLLI, /in fondo/.test(dove)).catch(e => [{ tipo: 'errore del controllo', cosa: e.message }]);
    if (LEGGIBILITA) {
      const ris = await p.evaluate(async (codice) => {
        if (!window.axe) (0, eval)(codice);
        const r = await axe.run(document, { resultTypes: ['violations'], runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] } });
        return r.violations.map(v => ({ id: v.id, nodi: v.nodes.slice(0, 15).map(n => ({ dove: n.target.join(' '), html: n.html.slice(0, 90), dati: n.any[0]?.data ? { fg: n.any[0].data.fgColor, bg: n.any[0].data.bgColor, rapporto: n.any[0].data.contrastRatio, serve: n.any[0].data.expectedContrastRatio } : null })) }));
      }, AXE).catch(e => [{ id: 'errore', nodi: [{ dove: e.message.slice(0, 120), html: '' }] }]);
      for (const v of ris) for (const n of v.nodi) pr.push({ tipo: 'leggibilità: ' + (REGOLE_AXE[v.id] || v.id), cosa: n.dove + '  ' + n.html, quanto: n.dati ? `${n.dati.rapporto} (serve ${n.dati.serve}) ${n.dati.fg} su ${n.dati.bg}` : undefined });
    }
    for (const e of errori.splice(0)) pr.push({ tipo: 'errore nel programma', cosa: e.slice(0, 160) });
    const gravi = pr.filter(x => !['tasto piccolo', 'scritta coi puntini'].includes(x.tipo));
    let img = null;
    if (gravi.length && !LEGGIBILITA) { img = `${String(++foto).padStart(3, '0')}-${chi.replace(/[^a-z0-9]+/gi, '-')}.png`; await p.screenshot({ path: path.join(CARTELLA, img) }).catch(() => {}); }
    for (const x of pr) tuttiProblemi.push({ ...x, dove, telefono: chi, foto: img });
  };
  for (const posto of POSTI) {
    try {
      await prepara(p, aspetto, dati);
      if (posto !== 'calendario') await apriPosto(p, posto);
      await controlla(posto);
      await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(250);
      await controlla(posto + ' (in fondo)');
      // Un livello sotto: ogni tasto della schermata, uno alla volta, ripartendo sempre da capo
      const giro1 = await tastiVisibili(p);
      for (const t of giro1) {
        try {
          await prepara(p, aspetto, dati);
          if (posto !== 'calendario') await apriPosto(p, posto);
          await tastiVisibili(p);
          const loc = p.locator(t.sel).first();
          if (!(await loc.count())) continue;
          await loc.scrollIntoViewIfNeeded({ timeout: 1500 });
          await loc.click({ timeout: 1500 });
          await p.waitForTimeout(450);
          if (!p.url().startsWith(BASE)) { await p.goBack().catch(() => {}); continue; }
          await controlla(`${posto} › ${t.testo || t.sel}`);
          const prima = new Set(giro1.map(x => x.testo));
          const nuovi = (await tastiVisibili(p)).filter(x => !prima.has(x.testo) && x.testo);
          if (!LEGGIBILITA && nuovi.length && nuovi.length <= 8) for (const t2 of nuovi) {
            try {
              await prepara(p, aspetto, dati);
              if (posto !== 'calendario') await apriPosto(p, posto);
              await tastiVisibili(p); await p.locator(t.sel).first().click({ timeout: 1500 }); await p.waitForTimeout(400);
              const l2 = (await tastiVisibili(p)).find(x => x.testo === t2.testo); if (!l2) continue;
              await p.locator(l2.sel).first().click({ timeout: 1500 }); await p.waitForTimeout(450);
              if (!p.url().startsWith(BASE)) continue;
              await controlla(`${posto} › ${t.testo} › ${t2.testo}`);
            } catch (e) {}
          }
        } catch (e) { /* tasto non toccabile in questa misura: lo dice il controllo "tasto coperto" */ }
      }
    } catch (e) { tuttiProblemi.push({ tipo: 'giro interrotto', cosa: e.message.slice(0, 160), dove: posto, telefono: chi }); }
  }
  await ctx.close();
}

const t0 = Date.now();
const combinazioni = [];
for (const tel of TELEFONI) for (const a of ASPETTI) combinazioni.push([tel, a]);
// 3 telefoni alla volta
const coda = [...combinazioni];
await Promise.all([0, 1, 2].map(async () => { while (coda.length) { const [tel, a] = coda.shift(); await giroDi(tel, a); } }));
await browser.close();

// ---------- Il resoconto: problemi raggruppati, dal più diffuso ----------
const gruppi = new Map();
for (const x of tuttiProblemi) {
  const k = `${x.tipo} | ${x.cosa}${x.da ? ' ⟵ ' + x.da : ''}`;
  if (!gruppi.has(k)) gruppi.set(k, { tipo: x.tipo, cosa: x.cosa, da: x.da, quanto: x.quanto, dove: new Set(), telefoni: new Set(), foto: x.foto });
  const g = gruppi.get(k); g.dove.add(x.dove); g.telefoni.add(x.telefono); if (!g.foto && x.foto) g.foto = x.foto;
}
const elenco = [...gruppi.values()].map(g => ({ ...g, dove: [...g.dove], telefoni: [...g.telefoni] }))
  .sort((a, b) => a.tipo.localeCompare(b.tipo) || b.telefoni.length - a.telefoni.length);
fs.writeFileSync(path.join(CARTELLA, 'problemi.json'), JSON.stringify(elenco, null, 1));
const conta = {}; for (const g of elenco) conta[g.tipo] = (conta[g.tipo] || 0) + 1;
console.log(`Giro finito in ${Math.round((Date.now() - t0) / 1000)} s · ${TELEFONI.length * ASPETTI.length} combinazioni · ${elenco.length} problemi diversi`);
console.log(Object.entries(conta).map(([t, n]) => `  ${t}: ${n}`).join('\n'));
