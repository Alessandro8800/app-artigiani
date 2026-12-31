// Pezzi comuni del controllo "grafica" (31/12/2026). Solo http://127.0.0.9:5174/ — MAI localhost.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export const APP = 'C:/Users/Ale/Desktop/app-artigiani';
export const BASE = 'http://127.0.0.9:5174/';
export const QUI = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
export const AXE = fs.readFileSync(path.join(APP, 'node_modules/axe-core/axe.min.js'), 'utf8');
export const OGGI = new Date('2026-12-14T09:00:00+01:00');   // un lunedì fisso, come le prove dei percorsi

// ---------- Dati finti realistici + dati CATTIVI ----------
export const NOME80 = 'Condominioviadellarepubblicaitaliananumerocentoventitrescalabinternoquattordicibis';   // 80 caratteri senza spazi
export const NOMELUNGO = 'Maurizio Palestra Serravalle Giardini e Manutenzioni del Verde Pubblico e Privato SRL';
export const DESC200 = 'Potatura straordinaria di tutte le siepi di lauro e fotinia lungo il perimetro del condominio, con raccolta e smaltimento del verde in discarica autorizzata, pulizia finale dei vialetti e dei tombini!!';
export const NOTA = 'Attenzione al cane: suonare due volte e aspettare che il signore apra il cancello sul retro. '.repeat(8) + '🌳🌿🐕 Fine.';
export function datiCattivi(oggi = OGGI) {
  const g = n => { const d = new Date(oggi); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const clienti = ['Rossi Mario', 'Condominio Villa Bianca dei Giardini Fioriti', 'Bianchi', 'Ferrari Giuseppe e Anna Maria', 'Ditta Neri Costruzioni S.r.l.', 'Gialli', 'Verdi Luca', 'Hotel Bellavista sul Lago', NOME80, NOMELUNGO, 'Rossi 🌳 giardino 🌿'];
  const lavori = []; let id = 1;
  const cose = ['taglio prato', 'potatura siepe di lauro lungo tutto il confine nord', 'pulizia giardino', 'trattamento antiparassitario agli olivi', 'semina', DESC200];
  const prezzi = [80, 1250, 45, 15500, 320, 123456.78];
  for (let i = -75; i <= 25; i++) {
    const quanti = i === 0 ? 12 : i === 3 ? 6 : (i % 3 === 0 ? 2 : (i < 0 && i % 2 === 0 ? 1 : 0));
    for (let k = 0; k < quanti; k++) {
      const nome = clienti[((i + 300) + k) % clienti.length];
      lavori.push({ id: id++, nome, data: g(i), ora: `${String(6 + k).padStart(2, '0')}:${k % 2 ? '30' : '00'}`, fatto: i < 0, prezzo: prezzi[(k + (i < 0 ? -i : i)) % prezzi.length], durata: i < 0 ? 2 + (k % 3) : undefined,
        cosa: cose[(k + (i < 0 ? -i : i)) % cose.length], dove: k % 2 ? 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto' : 'Via Roma 12',
        ...(k === 1 ? { note: NOTA } : {}) });
    }
  }
  lavori.push({ id: id++, nome: 'Comprare il concime per gli olivi al consorzio agrario prima che chiuda 🌱', data: g(0), fatto: false, prezzo: 0, memo: true, cosa: 'dal consorzio' });
  lavori.push({ id: id++, nome: 'Chiamare il Belvedere', data: g(1), fatto: false, prezzo: 0, memo: true });
  const pagamenti = [{ nome: 'Rossi Mario', importo: 80, data: g(-15) }, { nome: 'Condominio Villa Bianca dei Giardini Fioriti', importo: 1000, data: g(-10) }, { nome: NOME80, importo: 123456.78, data: g(-5) }, { nome: NOMELUNGO, importo: 30.5, data: g(-4) }];
  const extra = {};
  clienti.forEach((c, i) => { extra[c] = { tel: i % 2 ? '333 1234567' : '', dove: 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto', tipo: i === 4 ? 'Azienda' : undefined, registrato: true, ...(i === 8 || i === 3 ? { note: NOTA } : {}) }; });
  const spese = [{ id: 1, tipo: 'Carburante', importo: 230, data: g(-3) }, { id: 2, tipo: 'Attrezzi nuovi', importo: 123456.78, data: g(-8), nota: 'decespugliatore nuovo con lama di ricambio e tutto il resto che serviva in magazzino da mesi 🛠️' },
    { id: 3, tipo: 'Manutenzione mezzi', importo: 45.5, data: g(-1) }, { id: 4, tipo: 'Carburante', importo: 60, data: g(-12) }, { id: 5, tipo: 'Carburante', importo: 61, data: g(-13) }, { id: 6, tipo: 'Carburante', importo: 62, data: g(-14) }];
  const preventivi = [{ id: 1, numero: 1, data: g(-2), clienteNome: 'Hotel Bellavista sul Lago', clienteIndirizzo: 'Lungolago 1', validita: 30, voci: [
    { descrizione: 'Taglio prato 500 m²', importo: 110 }, { descrizione: DESC200, importo: 123456.78 }], note: NOTA.slice(0, 300), totale: 123566.78, iva: 0, stato: 'inviato', inviatoIl: g(-2) },
    { id: 2, numero: 2, data: g(-1), clienteNome: NOME80, clienteIndirizzo: 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto', validita: 30, voci: [{ descrizione: 'Potatura', importo: 300 }], note: '', totale: 300, iva: 0, stato: 'bozza' },
    { id: 3, numero: 3, data: g(-20), clienteNome: NOMELUNGO, clienteIndirizzo: '', validita: 30, voci: [{ descrizione: 'Semina', importo: 900 }], note: '', totale: 900, iva: 0, stato: 'accettato', inviatoIl: g(-20) }];
  const noteRapide = [{ id: 1, titolo: 'Ricordarsi il concime', testo: 'Comprare il concime per gli olivi e chiedere il prezzo del gasolio agricolo', fatta: false }, { id: 2, titolo: NOME80, testo: NOTA, fatta: false }];
  const fissi = [{ id: 1, nome: 'Assicurazione del furgone e della responsabilità civile verso terzi', importo: 123456.78, frequenza: 'annuale', ogniMesi: 12, prossima: g(20), categoria: 'Assicurazione' }, { id: 2, nome: 'Telefono', importo: 15, frequenza: 'mensile', ogniMesi: 1, prossima: g(3), categoria: 'Telefono' }];
  return { lavori, pagamenti, extra, spese, preventivi, noteRapide, fissi };
}

// ---------- Il telefono ----------
export async function lancia(args = []) { return chromium.launch({ args }); }
// opzioni: w, h, dsf, tema ('dark'|'light'), testo ('normale'|'grande'|'piccolo'), html130 (bool), piano ('pro'|'prova'|'finita'), dati (oggetto | null)
export async function telefono(browser, o = {}) {
  const { w = 390, h = 844, dsf = 2, tema = 'dark', testo = 'normale', piano = 'pro', dati = datiCattivi(), orologio = true } = o;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true, colorScheme: tema, locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block' });
  const fuori = [];   // richieste verso fuori (fermate): le annoto
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host === new URL(BASE).host || u.host === 'assistente.finto') return r.fallback(); fuori.push(u.host + u.pathname.slice(0, 40)); return r.abort(); });
  // account finto su un server finto, come prove/giro/percorsi.mjs
  await ctx.addInitScript(({ tema, testo }) => { try {
    localStorage.setItem('account', JSON.stringify({ gettone: 'PROVA', email: 'prova@assistente.finto', nome: 'Prova' })); localStorage.setItem('server-assistente', 'http://assistente.finto');
    if (!localStorage.getItem('aspetto')) localStorage.setItem('aspetto', JSON.stringify({ tema, testo, accento: 'arancio', vibrazione: false }));
  } catch (e) {} }, { tema, testo });
  const VOCI_FINTE = { voci: [{ descrizione: 'Potatura siepe di lauro, 20 metri', importo: 240 }, { descrizione: 'Smaltimento del verde', importo: 60 }], note: '' };
  await ctx.route('http://assistente.finto/**', r => new URL(r.request().url()).pathname !== '/v1/messages' ? r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }) : r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(VOCI_FINTE) }], stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 0 } }) }));
  if (orologio) await ctx.clock.install({ time: OGGI });
  const p = await ctx.newPage();
  const diario = { errori: [], console: [], fallite: [], fuori };
  p.on('pageerror', e => diario.errori.push(e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') diario.console.push(m.type() + ': ' + m.text().slice(0, 300)); });
  p.on('requestfailed', q => { const u = q.url(); if (u.startsWith(BASE)) diario.fallite.push(u.replace(BASE, '/') + ' ' + (q.failure()?.errorText || '')); });
  p.on('response', q => { if (q.status() >= 400 && q.url().startsWith(BASE)) diario.fallite.push(q.status() + ' ' + q.url().replace(BASE, '/')); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  ctx.on('page', np => { if (np !== p) np.close().catch(() => {}); });
  const t = { ctx, p, diario, o: { w, h, dsf, tema, testo, piano, html130: !!o.html130 } };
  // primo caricamento da Pro: metto i dati e li salvo sul telefono finto; poi il piano voluto
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await pronto(p);
  if (dati) {
    await p.evaluate((d) => {
      lavori.splice(0, Infinity, ...d.lavori); pagamenti.splice(0, Infinity, ...d.pagamenti); spese.splice(0, Infinity, ...d.spese);
      preventivi.splice(0, Infinity, ...d.preventivi); noteRapide.splice(0, Infinity, ...d.noteRapide); speseRicorrenti.splice(0, Infinity, ...(d.fissi || []));
      for (const k of Object.keys(extra)) delete extra[k]; Object.assign(extra, d.extra);
      Object.assign(datiAttivita, { nome: 'Giardini Verde Prova di Mario Rossi e Figli', piva: '12345678903', telefono: '333 1234567', indirizzo: 'Via Roma 1, Conegliano', ivaScelta: true, regime: 'forfettario' });
      try { saltaGuida(); } catch (e) {} GUIDA.vista = true; inizioChiuso = true;
      dbSalva();
    }, dati);
    await p.waitForTimeout(700);
  } else { await p.evaluate(() => { try { saltaGuida(); } catch (e) {} GUIDA.vista = true; inizioChiuso = true; dbSalva(); }); await p.waitForTimeout(400); }
  await p.evaluate((piano) => localStorage.setItem('piano-finto', piano), piano);
  return t;
}
export async function pronto(p) {
  await p.waitForFunction(() => typeof tutto === 'function' && typeof ARCHIVIO === 'object' && ARCHIVIO.pronto(), null, { timeout: 20000 });
}
const FERMA = `*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; caret-color: transparent !important; } #apertura { display: none !important; }`;
// riparte dal calendario appena aperto (ricarica: i dati sono salvati)
export async function daCapo(t) {
  const { p } = t;
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await pronto(p);
  await p.addStyleTag({ content: FERMA });
  await p.evaluate((o) => {
    ['guida', 'guida-te', 'guida-notifiche', 'guida-home', 'guida-chrome'].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
    if (o.html130) document.documentElement.style.fontSize = (o.testo === 'grande' ? 1.12 * 130 : 130) + '%';
    const a = document.getElementById('avviso'); if (a) a.hidden = true;
  }, t.o);
  await p.waitForTimeout(250);
}

// ---------- Le misure, dentro la pagina ----------
export const MISURA = () => {
  const W = innerWidth, H = innerHeight, out = [];
  const NOTI = '.interruttore, .interruttore *';
  const vis = el => { const dc = el.closest('details:not([open])'); if (dc && !el.closest('summary')) return false; if (el.closest('[hidden]')) return false;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity <= 0.05) return false;
    for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) { const qs = getComputedStyle(q); if (+qs.opacity <= 0.05 || qs.display === 'none') return false; if (/(hidden|clip|auto|scroll)/.test(qs.overflow + qs.overflowX + qs.overflowY)) { const qr = q.getBoundingClientRect(); if (r.bottom <= qr.top + 1 || r.top >= qr.bottom - 1 || r.right <= qr.left + 1 || r.left >= qr.right - 1) return false; } } return true; };
  const cls = el => { const id = el.id ? '#' + el.id : ''; const c = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).filter(x => !/^(attivo|aperta|aperto|scelto|on|sel|premuto|oggi)$/.test(x)).slice(0, 2).join('.') : ''; return el.tagName.toLowerCase() + (c || id); };
  const dove = el => { let s = cls(el); const g = el.parentElement; if (g && g !== document.body) s = cls(g) + ' > ' + s; return s; };
  const txt = el => (el.innerText || el.value || el.getAttribute('aria-label') || el.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 36);
  const strato = x => { for (let q = x; q && q !== document.body; q = q.parentElement) { const ps = getComputedStyle(q).position; if (ps === 'fixed') return q; } return document.body; };
  // lo strato più alto che si vede ora (foglio o finestra): si misura solo quello che l'utente ha davanti
  const cimaEl = document.elementFromPoint(W / 2, H / 2); const cima = cimaEl ? strato(cimaEl) : document.body;
  const zi = e => +getComputedStyle(e).zIndex || 0;
  const davanti = el => { const s = strato(el); return s === cima || cima === document.body || (s !== document.body && (cima.contains(s) || s.contains(cima) || zi(s) > zi(cima))); };
  // la parte di un rettangolo che si vede davvero (tagliata dai contenitori che non fanno uscire niente)
  const taglia = (el, r) => { let L = r.left, T = r.top, R = r.right, B = r.bottom; for (let q = el; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (/(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflowY)) { const k = q.getBoundingClientRect(); L = Math.max(L, k.left); T = Math.max(T, k.top); R = Math.min(R, k.right); B = Math.min(B, k.bottom); } } return { left: L, top: T, right: R, bottom: B, width: Math.max(0, R - L), height: Math.max(0, B - T) }; };
  const ritagliato = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true; } return false; };
  const push = (tipo, el, quanto, altro) => out.push({ tipo, sel: dove(el), testo: txt(el), quanto, ...(altro || {}) });

  // 1. pagina che scorre di lato
  if (document.documentElement.scrollWidth > W + 1) out.push({ tipo: 'pagina scorre di lato', sel: 'html', testo: '', quanto: `${document.documentElement.scrollWidth} su ${W}` });
  const tutti = [...document.body.querySelectorAll('*')].filter(el => !(el instanceof SVGElement) && !['SCRIPT', 'STYLE', 'BR', 'OPTION'].includes(el.tagName));
  const visti = tutti.filter(el => vis(el) && davanti(el));
  const conTesto = [];
  for (const el of visti) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if ((r.right > W + 1 || r.left < -1) && r.width < W * 3 && !ritagliato(el) && s.position !== 'fixed') push('esce dallo schermo', el, Math.round(Math.max(r.right - W, -r.left)));
    // contenitore che scorre o taglia di lato (non voluto: senza scroll-snap)
    if (el.children.length && el.scrollWidth > el.clientWidth + 16 && s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' && !/x|both/.test(s.scrollSnapType) && !/x|both/.test(getComputedStyle(el.firstElementChild).scrollSnapAlign || '') ) push('contenitore taglia o scorre di lato', el, `${el.scrollWidth} su ${el.clientWidth}`, { ox: s.overflowX });
    const haTesto = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!haTesto && !(el.tagName === 'INPUT' && el.value)) continue;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { if (el.tagName === 'INPUT' && el.scrollWidth > el.clientWidth + 2 && el.value) push('campo: il testo non ci sta', el, `${el.scrollWidth} su ${el.clientWidth}`); }
    else {
      if (el.scrollWidth > el.clientWidth + 1 && /(hidden|clip)/.test(s.overflowX)) push(s.textOverflow === 'ellipsis' ? 'scritta coi puntini' : 'scritta tagliata di lato', el, `${el.scrollWidth} su ${el.clientWidth}`);
      else if (el.scrollHeight > el.clientHeight + 3 && /(hidden|clip)/.test(s.overflowY) && !(s.webkitLineClamp && s.webkitLineClamp !== 'none')) push('scritta tagliata in altezza', el, `${el.scrollHeight} su ${el.clientHeight}`);
      else if (s.webkitLineClamp && s.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 3) push('scritta coi puntini', el, 'righe ' + s.webkitLineClamp);
      // il testo vero (non la scatola) esce dalla sua scatola o dallo schermo
      const rg = document.createRange(); rg.selectNodeContents(el); const tr = rg.getBoundingClientRect();
      if (tr.width && (tr.right > W + 1 || tr.left < -1) && !ritagliato(el) && s.overflowX === 'visible') push('testo oltre lo schermo', el, Math.round(Math.max(tr.right - W, -tr.left)));
      const tv = taglia(el, tr); if (tv.width > 1 && tv.height > 1) conTesto.push({ el, tr: tv, s });
    }
    const fs = parseFloat(s.fontSize);
    if (fs < 12.95 && haTesto) push('scritta sotto 13', el, Math.round(fs * 10) / 10);
  }
  // 2. due scritte che si accavallano (fratelli, o zii e nipoti nello stesso genitore)
  for (let i = 0; i < conTesto.length; i++) for (let j = i + 1; j < conTesto.length; j++) {
    const a = conTesto[i], b = conTesto[j]; if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const pa = a.el.parentElement, pb = b.el.parentElement; if (!(pa === pb || pa.parentElement === pb || pb.parentElement === pa || pa.parentElement === pb.parentElement)) continue;
    const ox = Math.min(a.tr.right, b.tr.right) - Math.max(a.tr.left, b.tr.left), oy = Math.min(a.tr.bottom, b.tr.bottom) - Math.max(a.tr.top, b.tr.top);
    if (ox > 3 && oy > 4) out.push({ tipo: 'scritte accavallate', sel: dove(a.el) + '  ⟷  ' + cls(b.el), testo: txt(a.el) + ' | ' + txt(b.el), quanto: `${Math.round(ox)}×${Math.round(oy)}` });
  }
  // 3. tasti: piccoli, coperti
  const toccabile = new Set(visti.filter(el => el.matches('button, a, [onclick], [role=button], input, summary, select, textarea, label') || typeof el.onclick === 'function'));
  for (const el of visti) { if (toccabile.has(el)) continue; const s = getComputedStyle(el); if (s.cursor === 'pointer' && getComputedStyle(el.parentElement).cursor !== 'pointer') toccabile.add(el); }
  for (const el of toccabile) {
    if (el.disabled || el.matches(NOTI) || el.type === 'hidden' || el.type === 'file') continue;
    if (el.tagName === 'LABEL' && !(el.control || el.querySelector('input,select,textarea') || el.htmlFor || getComputedStyle(el).cursor === 'pointer')) continue;
    if (getComputedStyle(el).pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect();
    // zona che sente il dito: il tasto + ::before/::after allargati + il genitore-tasto (un input dentro una label conta come la label)
    let zw = r.width, zh = r.height;
    for (const ps of ['::after', '::before']) { const q = getComputedStyle(el, ps); if (q.content && q.content !== 'none' && q.position === 'absolute') { zw = Math.max(zw, r.width - (parseFloat(q.left) || 0) - (parseFloat(q.right) || 0)); zh = Math.max(zh, r.height - (parseFloat(q.top) || 0) - (parseFloat(q.bottom) || 0)); } }
    const gen = el.parentElement && el.parentElement.closest('button, a, label, summary, [onclick], [role=button]');
    if (gen && toccabile.has(gen)) continue;   // conta il genitore
    if (zw < 43.5 || zh < 43.5) push('tasto sotto 44', el, `${Math.round(r.width)}×${Math.round(r.height)}` + (zw > r.width + 1 || zh > r.height + 1 ? ` (zona ${Math.round(zw)}×${Math.round(zh)})` : ''));
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
    const cx = Math.min(Math.max(r.left + r.width / 2, 1), W - 1), cy = Math.min(Math.max(r.top + r.height / 2, 1), H - 1);
    const sopra = document.elementFromPoint(cx, cy);
    if (sopra && sopra !== el && !el.contains(sopra) && !sopra.contains(el) && !(sopra.closest('label') && sopra.closest('label').control === el)) push('tasto coperto', el, `${Math.round(cx)},${Math.round(cy)}`, { da: dove(sopra) + ' "' + txt(sopra).slice(0, 20) + '"' });
  }
  return out;
};
export const AXE_CONTRASTO = async (codice) => {
  if (!window.axe) (0, eval)(codice);
  const r = await axe.run(document, { resultTypes: ['violations'], runOnly: { type: 'rule', values: ['color-contrast'] } });
  const out = [];
  for (const v of r.violations) for (const n of v.nodes) { const d = n.any[0] && n.any[0].data; if (!d) continue;
    const el = document.querySelector(n.target[n.target.length - 1]); let sel = n.target.join(' ').slice(-70);
    if (el) { const c = e => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : (e.id ? '#' + e.id : '')); sel = (el.parentElement ? c(el.parentElement) + ' > ' : '') + c(el); }
    out.push({ tipo: 'contrasto', sel, testo: (el ? el.innerText || '' : n.html).trim().replace(/\s+/g, ' ').slice(0, 30), quanto: d.contrastRatio, serve: d.expectedContrastRatio, fg: d.fgColor, bg: d.bgColor, fs: d.fontSize }); }
  return out;
};
export async function misura(t, nome, { axe = true, foto = false } = {}) {
  const { p } = t;
  await p.evaluate(() => { const a = document.getElementById('avviso'); if (a && !window.__tieniAvviso) a.hidden = true; });
  let r = await p.evaluate(MISURA).catch(e => [{ tipo: 'errore del controllo', sel: '', testo: e.message.slice(0, 200) }]);
  if (axe) r = r.concat(await p.evaluate(AXE_CONTRASTO, AXE).catch(e => [{ tipo: 'errore di axe', sel: '', testo: e.message.slice(0, 200) }]));
  if (foto) await p.screenshot({ path: foto }).catch(() => {});
  return r.map(x => ({ ...x, schermata: nome, w: t.o.w, tema: t.o.tema, testoApp: t.o.testo + (t.o.html130 ? '+130%' : ''), piano: t.o.piano }));
}
