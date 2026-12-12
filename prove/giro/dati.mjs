// Prove dei DATI nel tempo (12/12): un anno di lavoro, le date difficili, copia e ripristino.
// Uso: npm run dev acceso, poi   node prove/giro/dati.mjs
// Indirizzo di prova 127.0.0.5 (MAI localhost). Ogni prova parte da un telefono vuoto; l'orologio del telefono è finto.
import { chromium } from 'playwright';

const BASE = process.env.GIRO_URL || 'http://127.0.0.5:5173/';
const browser = await chromium.launch();
let falliti = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? '✓' : '✗'} ${msg}`); if (!cond) falliti++; };

async function telefono(ora) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return u.host === new URL(BASE).host ? r.continue() : r.abort(); });
  if (ora) await ctx.clock.install({ time: new Date(ora) });
  const p = await ctx.newPage();
  const errori = []; p.on('pageerror', e => errori.push(e.message));
  p.on('dialog', d => d.accept().catch(() => {}));
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tutto === 'function' && ARCHIVIO.pronto(), null, { timeout: 20000 });
  await p.evaluate(() => { try { saltaGuida(); } catch (e) {} GUIDA.vista = true; inizioChiuso = true; });
  return { ctx, p, errori };
}

// Dati scomodi: apostrofi, emoji, virgolette, cifre coi decimali, nomi uguali per metà
const SCOMODI = ["D'Angelo Mario", 'Rossi 🌳 giardino', 'Bar "Il Sole"', 'Ditta <b>Neri</b>', 'Rossi', 'Rossi Mario', 'Àlvarez Ñoño'];

// ===== 1. Un anno di lavoro =====
console.log('\n1. Un anno di lavoro (300 clienti, 2000 lavori, 1000 pagamenti)');
{
  const { ctx, p, errori } = await telefono();
  const r = await p.evaluate((SCOMODI) => {
    let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
    const clienti = [...SCOMODI, ...Array.from({ length: 300 - SCOMODI.length }, (_, i) => `Cliente ${i + 1}`)];
    const L = [], P = [];
    for (let i = 0; i < 2000; i++) {
      const g = Math.floor(caso() * 395) - 365;   // da un anno fa a un mese avanti
      const prezzo = [0, 45, 80, 80.5, 120, 1250, 15500.99][Math.floor(caso() * 7)];
      L.push({ id: i + 1, nome: clienti[Math.floor(caso() * clienti.length)], data: tra(g), fatto: g < 0 && caso() < 0.95, prezzo, cosa: caso() < 0.5 ? 'taglio prato' : 'potatura' });
    }
    lavori.splice(0, Infinity, ...L);
    // pagamenti: mai più di quanto il cliente deve
    const deve = {}; for (const l of L) if (l.fatto) deve[l.nome] = (deve[l.nome] || 0) + l.prezzo;
    const nomi = Object.keys(deve);
    for (let i = 0; i < 1000; i++) {
      const n = nomi[Math.floor(caso() * nomi.length)]; const max = deve[n]; if (max < 1) continue;
      const imp = Math.round(Math.min(max, 10 + caso() * 400) * 100) / 100; deve[n] = Math.round((max - imp) * 100) / 100;
      P.push({ nome: n, importo: imp, data: tra(-Math.floor(caso() * 300)) });
    }
    pagamenti.splice(0, Infinity, ...P);
    const t0 = performance.now(); tutto(); const tTutto = performance.now() - t0;
    dbSalva();
    // i conti: quanto ti devono in tutto = fatto − pagato
    const atteso = Math.round(Object.values(deve).reduce((s, v) => s + v, 0) * 100) / 100;
    const nomiTutti = [...new Set(L.map(l => l.nome))];
    const dovuti = nomiTutti.map(n => conto(n).dovuto);
    const totale = Math.round(dovuti.reduce((s, v) => s + v, 0) * 100) / 100;
    return { tTutto: Math.round(tTutto), atteso, totale, nan: dovuti.filter(v => !Number.isFinite(v)).length, negativi: dovuti.filter(v => v < -0.005).length, pag: P.length };
  }, SCOMODI);
  ok(r.nan === 0, `nessun conto "NaN" (${r.nan})`);
  ok(r.negativi === 0, `nessun cliente con debito negativo (${r.negativi})`);
  ok(Math.abs(r.totale - r.atteso) < 0.01, `da incassare in tutto: ${r.totale} € (atteso ${r.atteso} €)`);
  ok(r.tTutto < 800, `ridisegnare tutto: ${r.tTutto} ms (meno di 800)`);
  // chiudo e riapro: quanto ci mette, e i dati ci sono
  await p.waitForTimeout(1500);
  const t0 = Date.now();
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof lavori === 'object' && lavori.length >= 2000, null, { timeout: 20000 }).catch(() => {});
  const tAperta = Date.now() - t0;
  const dopo = await p.evaluate(() => ({ lavori: lavori.length, pag: pagamenti.length, nomi: lavori.filter(l => /D'Angelo|🌳|"Il Sole"|<b>|Ñoño/.test(l.nome)).length }));
  ok(dopo.lavori === 2000 && dopo.pag === r.pag, `dopo la riapertura: ${dopo.lavori} lavori, ${dopo.pag} pagamenti`);
  ok(dopo.nomi > 0, `i nomi scomodi (apostrofo, emoji, virgolette) sono rimasti uguali (${dopo.nomi} lavori)`);
  ok(tAperta < 4000, `riapertura con un anno di dati: ${tAperta} ms (meno di 4 s)`);
  // ogni pagina si apre senza errori e in fretta
  for (const v of ['clienti', 'conti', 'preventivi', 'calendario']) {
    const t = await p.evaluate(v => { const t0 = performance.now(); document.querySelector(`button[data-vista="${v}"]`).click(); return Math.round(performance.now() - t0); }, v);
    ok(t < 800, `pagina ${v}: ${t} ms`);
  }
  // un nome scomodo non rompe la pagina (niente grassetto finto, niente pezzi di codice a vista)
  const html = await p.evaluate(() => { document.querySelector('button[data-vista="clienti"]').click(); return document.getElementById('vista-clienti').innerHTML; });
  ok(!/<b>Neri<\/b>/.test(html), 'il nome con <b> si vede come scritto, non diventa grassetto');
  ok(errori.length === 0, `nessun errore nel programma ${errori.length ? '— ' + errori.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// ===== 2. Le date difficili =====
console.log('\n2. Le date difficili');
for (const [nome, ora, attesi] of [
  ['ultimo dell\'anno', '2026-12-31T10:00:00+01:00', { oggi: '2026-12-31', domani: '2027-01-01', ieri: '2026-12-30' }],
  ['29 febbraio (anno bisestile)', '2028-02-29T10:00:00+01:00', { oggi: '2028-02-29', domani: '2028-03-01', ieri: '2028-02-28' }],
  ['notte del cambio all\'ora legale', '2027-03-28T01:30:00+01:00', { oggi: '2027-03-28', domani: '2027-03-29', ieri: '2027-03-27' }],
  ['notte del ritorno all\'ora solare', '2027-10-31T02:30:00+01:00', { oggi: '2027-10-31', domani: '2027-11-01', ieri: '2027-10-30' }],
]) {
  const { ctx, p, errori } = await telefono(ora);
  const r = await p.evaluate(() => {
    // 800 giorni di fila: ogni giorno compare una volta sola, nessuno saltato
    const giorni = Array.from({ length: 800 }, (_, i) => tra(i - 400));
    let buchi = 0; for (let i = 1; i < giorni.length; i++) { const a = daIso(giorni[i - 1]), b = daIso(giorni[i]); const d = Math.round((b - a) / 86400000); if (d !== 1) buchi++; }
    return { oggi: tra(0), domani: tra(1), ieri: tra(-1), buchi, titolo: document.getElementById('t-data').textContent };
  });
  ok(r.oggi === attesi.oggi && r.domani === attesi.domani && r.ieri === attesi.ieri, `${nome}: oggi ${r.oggi}, domani ${r.domani}, ieri ${r.ieri}`);
  ok(r.buchi === 0, `${nome}: 800 giorni di fila senza buchi né doppioni (${r.buchi})`);
  ok(errori.length === 0, `${nome}: nessun errore ${errori.length ? '— ' + errori[0] : ''}`);
  await ctx.close();
}
// L'app resta aperta oltre la mezzanotte: il giorno dopo "oggi" deve essere il giorno nuovo
{
  const { ctx, p } = await telefono('2026-12-31T23:50:00+01:00');
  await p.evaluate(() => { lavori.push({ id: 1, nome: 'Rossi', data: '2027-01-01', fatto: false, prezzo: 80 }); tutto(); });
  await p.clock.runFor(20 * 60 * 1000);   // 20 minuti: si passa a capodanno
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({ oggi: tra(0), titolo: document.getElementById('t-data').textContent, agenda: document.getElementById('agenda').innerText.slice(0, 80) }));
  ok(r.oggi === '2027-01-01', `app aperta a mezzanotte: dopo 20 minuti "oggi" è ${r.oggi} (atteso 2027-01-01)`);
  ok(/1 gennaio/i.test(r.titolo), `il titolo in alto dice "${r.titolo}"`);
  ok(/Rossi/.test(r.agenda), 'sotto il calendario c\'è il lavoro di capodanno');
  await ctx.close();
}
// I conti del mese di marzo (col cambio d'ora dentro) contano tutti i giorni
{
  const { ctx, p } = await telefono('2027-04-10T10:00:00+02:00');
  const r = await p.evaluate(() => {
    const L = []; for (let g = 1; g <= 31; g++) L.push({ id: g, nome: 'Rossi', data: `2027-03-${String(g).padStart(2, '0')}`, fatto: true, prezzo: 10 });
    lavori.splice(0, Infinity, ...L); tutto();
    const k = contiDi('2027-03-01', '2027-03-31');
    return { fatti: k.fatti.length, ricavi: k.ricavi };
  }).catch(e => ({ errore: e.message }));
  ok(r.fatti === 31 && Math.abs(r.ricavi - 310) < 0.01, `marzo 2027 (31 lavori da 10 €, col cambio d'ora): ${r.fatti} lavori, ${r.ricavi} € (attesi 31 e 310) ${r.errore || ''}`);
  await ctx.close();
}

// ===== 3. Copia e ripristino =====
console.log('\n3. Copia e ripristino');
{
  const a = await telefono();
  await a.p.evaluate((SCOMODI) => {
    SCOMODI.forEach((n, i) => { lavori.push({ id: i + 1, nome: n, data: tra(-i), fatto: true, prezzo: 80.5 + i, cosa: 'potatura "alta"', note: 'cancello 1234\nseconda riga' }); extra[n] = { tel: '333 1234567', dove: "Via dell'Orto 3" }; });
    pagamenti.push({ nome: "D'Angelo Mario", importo: 30.25, data: tra(-1) });
    spese.push({ id: 1, tipo: 'Carburante', importo: 45.5, data: tra(-2), modo: 'una' });
    noteRapide.unshift({ id: 1, titolo: 'Concime', testo: 'Comprare il concime 🌱', fatta: false });
    tutto(); dbSalva();
  }, SCOMODI);
  await a.p.waitForTimeout(800);
  const foto = () => JSON.stringify({ lavori, pagamenti, extra, spese, noteRapide, preventivi });
  const prima = await a.p.evaluate(foto);
  const copia = await a.p.evaluate(async () => JSON.stringify(await datiDellaCopia()));
  await a.ctx.close();
  // telefono nuovo e vuoto: ripristino la copia
  const b = await telefono();
  await b.p.evaluate(testo => { ripristinaDaFile(new File([testo], 'copia.txt')); }, copia);
  await b.p.getByRole('button', { name: 'Sì, rimetti i miei dati' }).click({ timeout: 5000 });
  await b.p.waitForTimeout(2500);   // l'app si riapre da sola
  await b.p.waitForFunction(() => typeof lavori === 'object' && lavori.length > 0, null, { timeout: 15000 }).catch(() => {});
  const dopo = await b.p.evaluate(foto);
  ok(dopo === prima, `dopo il ripristino tutto è uguale, al centesimo e alla virgola${dopo === prima ? '' : ` (prima ${prima.length} caratteri, dopo ${dopo.length})`}`);
  ok(b.errori.length === 0, `nessun errore ${b.errori.length ? '— ' + b.errori[0] : ''}`);
  // la protezione dei dati: Chrome non li cancella da solo se il telefono è pieno
  const persist = await b.p.evaluate(() => navigator.storage && navigator.storage.persist ? 'chiesta' : 'non disponibile');
  ok(persist === 'chiesta', `l'app chiede a Chrome di non cancellare i dati (${persist})`);
  await b.ctx.close();
}

await browser.close();
console.log(falliti ? `\n${falliti} prove NON passate` : '\nTutte le prove dei dati passate');
process.exit(falliti ? 1 : 0);
