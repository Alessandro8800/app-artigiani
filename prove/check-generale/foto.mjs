// Giro a occhio: apre ogni pagina e finestra e la fotografa (in cima e in fondo). Solo 127.0.0.6, mai localhost.
// Uso: con npm run dev acceso, node prove/check-generale/foto.mjs prove/check-generale/foto
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.6:5173/';
const OUT = path.resolve(process.argv[2] || 'foto');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });

function dati() {
  const g = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const clienti = ['Rossi Mario', 'Condominio Villa Bianca dei Giardini Fioriti', 'Bianchi', 'Ferrari Giuseppe e Anna Maria', 'Ditta Neri Costruzioni S.r.l.', 'Verdi Luca'];
  const cose = ['taglio prato', 'potatura siepe di lauro lungo tutto il confine nord', 'pulizia giardino', 'trattamento antiparassitario agli olivi'];
  const lavori = []; let id = 1;
  for (let i = -20; i <= 20; i++) {
    const quanti = i === 0 ? 3 : i === 3 ? 4 : (i % 3 === 0 ? 1 : 0);
    for (let k = 0; k < quanti; k++) lavori.push({ id: id++, nome: clienti[(i + 20 + k) % clienti.length], data: g(i), ora: `${String(8 + k * 2).padStart(2, '0')}:00`, fatto: i < -3, prezzo: k === 2 ? null : [80, 1250, 15500][k % 3], cosa: cose[k % cose.length], dove: k % 2 ? 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto' : 'Via Roma 12' });
  }
  lavori.push({ id: id++, nome: 'Comprare il concime per gli olivi al consorzio agrario', data: g(0), fatto: false, prezzo: 0, memo: true, cosa: 'dal consorzio' });
  const extra = {}; clienti.forEach((c, i) => { extra[c] = { tel: i % 2 ? '333 1234567' : '', dove: 'Via Giuseppe Garibaldi 123/B, Vittorio Veneto' }; });
  return { lavori, extra,
    pagamenti: [{ nome: 'Rossi Mario', importo: 80, data: g(-15) }],
    spese: [{ id: 1, tipo: 'Carburante', importo: 230, data: g(-3) }, { id: 2, tipo: 'Attrezzi', importo: 1890.5, data: g(-8), nota: 'decespugliatore nuovo con lama di ricambio' }],
    preventivi: [{ id: 1, numero: 1, data: g(-2), clienteNome: 'Hotel Bellavista sul Lago', clienteIndirizzo: 'Lungolago 1', validita: 30, voci: [{ descrizione: 'Taglio prato 500 m²', importo: 110 }, { descrizione: 'Potatura siepe di lauro lungo tutto il confine con smaltimento del verde', importo: 1350 }], note: '', totale: 1460, iva: 0, stato: 'inviato' }],
    noteRapide: [{ id: 1, titolo: 'Ricordarsi il concime', testo: 'Comprare il concime per gli olivi e chiedere il prezzo del gasolio agricolo', fatta: false }] };
}

// [nome, codice da eseguire nella pagina]
const POSTI = [
  ['01 home', ''],
  ['02 pannello giorno', "apriGiornoPanel(tra(0))"],
  ['03 lavoro', "apriLavoro(lavori.find(l => l.data === tra(0) && !l.memo).id)"],
  ['04 nuovo lavoro', "apriFoglio(tra(1))"],
  ['05 menu lavoro', "apriMenuRapido(lavori.find(l => l.data === tra(0) && !l.memo).nome, lavori.find(l => l.data === tra(0) && !l.memo))"],
  ['06 avvisi', "apriAvvisi()"],
  ['07 note', "apriNoteRapide()"],
  ['08 nuova nota', "apriNuovaNota()"],
  ['09 cosa aggiungere', "apriSceltaAggiungi()"],
  ['10 nuovo pagamento', "apriNuovoPagamento()"],
  ['11 conferme', "apriInbox('tutto')"],
  ['12 rimasti indietro', "apriIndietro()"],
  ['13 promemoria', "apriMemo(lavori.find(l => l.memo).id)"],
  ['14 sposta', "apriCalSposta(lavori.find(l => l.data > tra(0) && !l.memo).id)"],
  ['15 clienti', "vaiA('Clienti')"],
  ['16 scheda cliente', "apriScheda('Rossi Mario')"],
  ['17 modifica cliente', "apriModifica('Rossi Mario')"],
  ['18 nuovo cliente', "apriNuovoCliente()"],
  ['19 conti', "vaiA('Conti')"],
  ['20 spesa', "apriSpesa()"],
  ['21 tasse', "apriTasse()"],
  ['22 report', "apriReport()"],
  ['23 preventivi', "vaiA('Preventivi')"],
  ['24 nuovo preventivo', "vaiA('Preventivi'); apriPrevForm()"],
  ['25 preventivo intero', "vaiA('Preventivi'); apriPrevIntero(1)"],
  ['26 profilo', "apriProfilo()"],
  ['27 impostazioni', "apriImpostazioni()"],
  ['28 storico', "apriStorico('cliente')"],
  ['29 segnala', "apriSegnala()"],
  ['30 guida', "apriManuale()"],
  ['31 per iniziare', "apriInizio()"],
  ['32 pausa notifiche', "apriPausaNotifiche()"],
  ['33 assistente chiave', "apriChiaveAI('prova')"],
  ['34 tavolozza', "apriTavolozza(() => {})"],
  ['35 rubrica', "apriRubrica()"],
];
const ASPETTI = [
  { nome: '375 scuro', w: 375, h: 812, tema: 'dark' },
  { nome: '320 scuro', w: 320, h: 640, tema: 'dark' },
  { nome: '375 chiaro', w: 375, h: 812, tema: 'light' },
];

const browser = await chromium.launch();
const errori = [];
for (const a of ASPETTI) {
  const ctx = await browser.newContext({ viewport: { width: a.w, height: a.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, colorScheme: a.tema, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return (u.host === new URL(BASE).host || /fonts\.(googleapis|gstatic)\.com/.test(u.host)) ? r.continue() : r.abort(); });
  const d = dati();
  for (const [nome, codice] of POSTI.filter(([n]) => !process.env.SOLO || new RegExp(process.env.SOLO).test(n))) {
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(`${a.nome} · ${nome}: ${e.message}`));
    p.on('dialog', x => x.dismiss().catch(() => {}));
    try {
      await p.goto(BASE, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => typeof tutto === 'function' && typeof lavori === 'object', null, { timeout: 15000 });
      await p.waitForFunction(() => document.body.classList.contains('in-guida'), null, { timeout: 4000 }).catch(() => {});
      await p.evaluate(({ d, tema }) => {
        window.dbSalva = () => {}; window.vaiA = n => [...document.querySelectorAll('nav button')].find(b => b.textContent.trim() === n).click();
        lavori.splice(0, Infinity, ...d.lavori); pagamenti.splice(0, Infinity, ...d.pagamenti); spese.splice(0, Infinity, ...d.spese);
        preventivi.splice(0, Infinity, ...d.preventivi); noteRapide.splice(0, Infinity, ...d.noteRapide);
        for (const k of Object.keys(extra)) delete extra[k]; Object.assign(extra, d.extra);
        try { saltaGuida(); } catch (e) {}
        try { GUIDA.vista = true; inizioChiuso = true; } catch (e) {}
        ['guida', 'guida-te', 'guida-notifiche', 'guida-home', 'guida-chrome', 'avviso'].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
        document.documentElement.dataset.theme = tema;
        const st = document.createElement('style'); st.textContent = '*,*::before,*::after{animation-duration:.01s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}'; document.head.appendChild(st);
        tutto();
      }, { d, tema: a.tema });
      await p.waitForTimeout(300);
      if (codice) await p.evaluate(c => { try { (0, eval)(c); } catch (e) { throw new Error('apertura: ' + e.message); } }, codice);
      await p.waitForTimeout(500);
      await p.evaluate(() => { try { nascondiLuce(); } catch (e) {} document.activeElement?.blur?.(); const e = document.getElementById('avviso'); if (e) e.hidden = true; });
      const base = path.join(OUT, `${a.nome} - ${nome}`);
      await p.screenshot({ path: base + ' a.png' });
      // in fondo: scorre tutto quello che scorre (pagina, fogli, finestre)
      const scorso = await p.evaluate(() => { let n = 0; [document.scrollingElement, ...document.querySelectorAll('*')].forEach(e => { if (e && e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY + (e === document.scrollingElement ? 'auto' : ''))) { e.scrollTop = e.scrollHeight; n++; } }); return n; });
      if (scorso) { await p.waitForTimeout(250); await p.screenshot({ path: base + ' b.png' }); }
    } catch (e) { errori.push(`${a.nome} · ${nome}: ${e.message.split('\n')[0]}`); }
    await p.close();
  }
  await ctx.close();
}
// fogli riassuntivi: 6 telefoni per riga
const foto = fs.readdirSync(OUT).filter(f => f.endsWith('.png')).sort();
for (const a of ASPETTI) {
  const mie = foto.filter(f => f.startsWith(a.nome + ' - '));
  for (let i = 0; i < mie.length; i += 12) {
    const gruppo = mie.slice(i, i + 12);
    const html = `<body style="margin:0;background:#666;font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(6,${a.w}px);gap:8px;padding:8px">${gruppo.map(f => `<figure style="margin:0"><figcaption style="color:#fff;padding:2px">${f.replace('.png', '')}</figcaption><img src="file:///${path.join(OUT, f).replace(/\\/g, '/')}" style="width:${a.w}px;display:block"></figure>`).join('')}</div></body>`;
    const f = path.join(OUT, `_foglio ${a.nome} ${String(i / 12 + 1).padStart(2, '0')}.html`); fs.writeFileSync(f, html);
    const p = await browser.newPage({ viewport: { width: 6 * a.w + 56, height: 400 } });
    await p.goto('file:///' + f.replace(/\\/g, '/')); await p.waitForTimeout(300);
    await p.screenshot({ path: f.replace('.html', '.png'), fullPage: true }); await p.close();
  }
}
fs.writeFileSync(path.join(OUT, '_errori.txt'), errori.join('\n'));
console.log('foto:', foto.length, 'errori:', errori.length); errori.forEach(e => console.log(' -', e));
await browser.close();
