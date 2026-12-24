// Prove fisse dei percorsi principali (12/12): un telefono finto tocca i tasti VERI dell'app, come farebbe una persona,
// e alla fine controlla che i dati e i conti tornino. Da far girare prima di ogni pubblicazione:
//     npm run dev   (acceso)   e poi   node prove/giro/percorsi.mjs
// Indirizzo di prova 127.0.0.5 (MAI localhost: lì ci sono i dati veri). Ogni giro parte da un telefono vuoto.
// Se un passo non va, si ferma, salva la foto in prove/giro/percorsi-errore.png e dice quale passo.
import { chromium } from 'playwright';
import path from 'node:path';

const BASE = process.env.GIRO_URL || 'http://127.0.0.5:5173/';
const FOTO = path.resolve('prove/giro/percorsi-errore.png');
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome' });
await ctx.route('**/*', r => { const u = new URL(r.request().url()); return (u.host === new URL(BASE).host || /fonts\.(googleapis|gstatic)\.com/.test(u.host)) ? r.continue() : r.abort(); });
// L'assistente finto (per il preventivo): risponde sempre le stesse voci, non chiama il server vero e non costa niente.
// (24/12 notte) Niente più codici: il telefono di prova è "entrato" con un account finto, su un server finto.
await ctx.addInitScript(() => { try { localStorage.setItem('account', JSON.stringify({ gettone: 'PROVA', email: 'prova@assistente.finto', nome: 'Prova' })); localStorage.setItem('server-assistente', 'http://assistente.finto'); } catch (e) {} });
const VOCI_FINTE = { voci: [{ descrizione: 'Potatura siepe di lauro, 20 metri', importo: 240 }, { descrizione: 'Smaltimento del verde', importo: 60 }], note: '' };
await ctx.route('http://assistente.finto/**', r => new URL(r.request().url()).pathname !== '/v1/messages' ? r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }) : r.fulfill({ status: 200, contentType: 'application/json',
  body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(VOCI_FINTE) }], stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 0 } }) }));
// (13/12) Giorno fisso (un lunedì): di domenica il nuovo lavoro va al giorno dopo e la prova si fermava
await ctx.clock.install({ time: new Date('2026-12-14T09:00:00+01:00') });
const p = await ctx.newPage();
const errori = [];
p.on('pageerror', e => errori.push(e.message));
p.on('dialog', d => d.accept().catch(() => {}));

let passati = 0;
const t0 = Date.now();
async function passo(nome, fai) {
  try { await fai(); passati++; console.log(`  ✓ ${nome}`); }
  catch (e) {
    await p.screenshot({ path: FOTO }).catch(() => {});
    const tasti = await p.evaluate(() => [...document.querySelectorAll('button, [role=button], input, textarea')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !/^\d+$/.test(b.innerText.trim()); })
      .map(b => (b.id ? '#' + b.id + ' ' : '') + (b.innerText || b.getAttribute('aria-label') || b.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean).slice(0, 40)).catch(() => []);
    console.log(`  ✗ ${nome}\n    ${e.message.split('\n')[0]} (ultimo tasto cercato: ${ultimo})\n    tasti sullo schermo: ${tasti.join(' | ')}\n    foto: ${FOTO}`);
    if (errori.length) console.log('    errori nel programma:', errori);
    await browser.close(); process.exit(1);
  }
}
const controlla = (cond, msg) => { if (!cond) throw new Error(msg); };
const dati = fn => p.evaluate(fn);
let ultimo = '';
const tocca = async (loc) => { ultimo = String(loc); await loc.scrollIntoViewIfNeeded({ timeout: 3000 }); await loc.click({ timeout: 3000 }); await p.waitForTimeout(350); };
const tasto = (nome) => p.getByRole('button', { name: nome }).filter({ visible: true }).first();
async function apri() {
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tutto === 'function' && typeof ARCHIVIO === 'object' && ARCHIVIO.pronto(), null, { timeout: 15000 });
  await p.waitForTimeout(600);
  // la guida della prima volta: la si salta come farebbe lui
  const guidaVista = await p.evaluate(() => GUIDA.vista);
  if (!guidaVista) { const salta = p.getByRole('button', { name: 'Salta' }).filter({ visible: true }).first(); await salta.waitFor({ timeout: 6000 }); await tocca(salta); await p.waitForTimeout(400); }
  // il riquadro "Inizia da qui": lo si chiude con la X
  const x = p.locator('#b-inizio-x:visible'); if (await x.count()) await tocca(x);
  await p.evaluate(() => { const a = document.getElementById('avviso'); if (a) a.hidden = true; });
}

console.log('Prove fisse dei percorsi principali');
await apri();

const CLIENTE = 'Prova Rossi';
await passo('Nuovo lavoro: cliente, cosa, prezzo 80 €, salva', async () => {
  await tocca(p.locator('#ai-nuovo'));
  await tocca(tasto(/Nuovo lavoro/));
  await p.locator('#f-nome').fill(CLIENTE);
  await p.locator('#f-cosa').fill('Taglio prato');
  const prezzo = p.locator('#foglio input[placeholder="Senza prezzo"]').first();   // la casella del prezzo
  await tocca(prezzo); await prezzo.fill('80'); await prezzo.press('Tab');
  await tocca(p.locator('#f-salva'));
  await p.waitForTimeout(500);
  const l = await dati(() => lavori.filter(x => x.nome === 'Prova Rossi'));
  controlla(l.length === 1, `lavori di ${CLIENTE}: ${l.length} (ne aspettavo 1)`);
  controlla(l[0].prezzo === 80, `prezzo ${l[0].prezzo} (aspettavo 80)`);
  controlla(l[0].data === await dati(() => tra(0)), `giorno ${l[0].data} (aspettavo oggi)`);
  controlla(await p.locator('#agenda').getByText(CLIENTE).count(), 'il lavoro non si vede sotto il calendario');
});

await passo('Segna fatto: il lavoro diventa da incassare (80 €)', async () => {
  await tocca(p.locator('#agenda').getByRole('button', { name: /fatto/i }).first());
  await p.waitForTimeout(600);
  const r = await dati(() => ({ fatto: lavori.find(x => x.nome === 'Prova Rossi')?.fatto, dovuto: conto('Prova Rossi').dovuto }));
  controlla(r.fatto === true, 'il lavoro non risulta fatto');
  controlla(r.dovuto === 80, `da incassare ${r.dovuto} € (aspettavo 80)`);
  // (16/12) subito dopo Fatto, senza fare altro, chiudo e riapro: prima tornava "da fare"
  await p.waitForTimeout(1500);
  await apri();
  const dopo = await dati(() => lavori.find(x => x.nome === 'Prova Rossi')?.fatto);
  controlla(dopo === true, 'chiudendo e riaprendo l\'app il lavoro è tornato da fare');
});

await passo('Pagamento: Rossi paga 50 €, ne restano 30', async () => {
  await tocca(p.locator('#ai-nuovo'));
  await tocca(tasto(/^Pagamento/));
  await tocca(p.locator('button', { hasText: 'deve 80' }).filter({ hasText: CLIENTE }).first());   // sceglie Rossi dalla lista di chi deve soldi
  const casella = p.locator('#np-salva').locator('xpath=..').locator('input[inputmode="decimal"]').first();
  if (await casella.count()) await casella.fill('50'); else await p.locator('input[placeholder="Es. 80"]:visible').first().fill('50');
  await tocca(p.locator('#np-salva'));
  await p.waitForTimeout(500);
  const r = await dati(() => ({ pag: pagamenti.filter(x => x.nome === 'Prova Rossi').map(x => x.importo), dovuto: conto('Prova Rossi').dovuto }));
  controlla(r.pag.length === 1 && r.pag[0] === 50, `pagamenti di Rossi: ${JSON.stringify(r.pag)} (aspettavo [50])`);
  controlla(r.dovuto === 30, `da incassare ${r.dovuto} € (aspettavo 30)`);
});

await passo('Spesa dell\'attività: carburante 45,50 €', async () => {
  await tocca(p.locator('#ai-nuovo'));
  await tocca(tasto(/Spesa dell/));
  await p.locator('#spesa-pop input[inputmode="decimal"], #spesa-pop input[type="number"]').filter({ visible: true }).first().fill('45,50');
  await tocca(p.locator('#spesa-pop').getByRole('button', { name: 'Salva' }));
  await p.waitForTimeout(400);
  const s = await dati(() => spese.map(x => x.importo));
  controlla(s.length === 1 && s[0] === 45.5, `spese: ${JSON.stringify(s)} (aspettavo [45.5])`);
});

await passo('Chiudo e riapro l\'app: i dati sono ancora lì', async () => {
  await p.waitForTimeout(800);   // il salvataggio sul telefono
  await apri();
  const r = await dati(() => ({ lavori: lavori.filter(x => x.nome === 'Prova Rossi').length, pag: pagamenti.length, spese: spese.length, dovuto: conto('Prova Rossi').dovuto }));
  controlla(r.lavori === 1 && r.pag === 1 && r.spese === 1, `dopo la riapertura: ${JSON.stringify(r)}`);
  controlla(r.dovuto === 30, `da incassare dopo la riapertura: ${r.dovuto} (aspettavo 30)`);
});

await passo('Conti: si apre e mostra le spese', async () => {
  await tocca(tasto('Conti'));
  controlla(await p.locator('#vista-conti').isVisible(), 'la pagina Conti non si apre');
  controlla(await p.locator('#vista-conti').getByText(/45,50/).count(), 'nei Conti non vedo la spesa di 45,50 €');
});

await passo('Clienti: Rossi c\'è e deve 30 €', async () => {
  await tocca(tasto('Clienti'));
  const riga = p.locator('#vista-clienti').getByText(CLIENTE).first();
  controlla(await riga.count(), 'Rossi non è tra i clienti');
  await tocca(riga);
  controlla(await p.getByText(/30\s?€/).filter({ visible: true }).count(), 'nella scheda di Rossi non vedo i 30 € da incassare');
});

await passo('Preventivo: lo scrivo a parole, l’assistente (finto) prepara le voci, salvo (300 €)', async () => {
  // il Profilo dell'attività serve per i preventivi: lo si riempie prima (non è il percorso da provare)
  await dati(() => { Object.assign(datiAttivita, { nome: 'Verde Prova', piva: '12345678903', telefono: '333 1234567', indirizzo: 'Via Roma 1, Conegliano', ivaScelta: true }); dbSalva(); });
  if (await p.locator('#s-chiudi').isVisible()) await tocca(p.locator('#s-chiudi'));   // chiude la scheda del cliente del passo prima
  await tocca(tasto('Preventivi'));
  const salta = p.getByRole('button', { name: 'Salta per ora' }); if (await salta.isVisible()) await tocca(salta);
  if (!(await p.locator('#prev-bar-txt').isVisible())) {   // si tiene premuto Parla per scrivere
    const b = await p.locator('#ai-mic').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(400);
  }
  await p.locator('#prev-bar-txt').fill('Preventivo per Prova Rossi: potatura siepe di lauro 20 metri');
  await tocca(p.locator('#prev-bar-invia'));
  await p.waitForTimeout(800);
  // (19/12) senza regime il preventivo chiede prima Forfettario o Ordinario: si sceglie, come farebbe lui
  const forf = p.locator('[data-regime="forfettario"]').filter({ visible: true }).first();
  if (await forf.isVisible()) { await tocca(forf); await tocca(p.getByRole('button', { name: 'Continua' }).filter({ visible: true }).first()); await p.waitForTimeout(800); }
  await tocca(p.locator('#vista-preventivi').getByRole('button', { name: /^Salva/ }).filter({ visible: true }).first());
  await p.waitForTimeout(500);
  const pr = await dati(() => preventivi.map(x => ({ cliente: x.clienteNome, totale: x.totale, voci: x.voci.length })));
  controlla(pr.length === 1, `preventivi: ${pr.length} (ne aspettavo 1)`);
  controlla(pr[0].totale === 300 && pr[0].voci === 2, `preventivo: ${JSON.stringify(pr[0])} (aspettavo 2 voci, 300 €)`);
  controlla(pr[0].cliente === CLIENTE, `cliente del preventivo: "${pr[0].cliente}" (aspettavo ${CLIENTE})`);
});

// (13/12) Modifica cliente: un indirizzo nuovo deve restare anche per chi non ha ancora lavori (preso dalla rubrica).
// Prima l'app diceva "Salvato" ma l'indirizzo andava solo sui lavori, e chi non ne aveva lo perdeva.
await passo('Modifica cliente: l\'indirizzo nuovo resta dopo aver chiuso e riaperto (anche senza lavori)', async () => {
  if (await p.locator('#s-chiudi').isVisible()) await tocca(p.locator('#s-chiudi'));
  await dati(() => { const e = prendiExtra('Verdi Dalla Rubrica'); e.registrato = true; e.tel = '333 7654321'; dbSalva(); });
  await tocca(tasto('Clienti'));
  await tocca(p.locator('#vista-clienti').getByText('Verdi Dalla Rubrica').first());
  await tocca(p.locator('#s-modifica'));
  await p.locator('#f-dove').fill('Via Garibaldi 7, Conegliano');
  await p.locator('#f-dove').press('Tab');   // si passa al campo dopo, come col dito
  await tocca(p.locator('#foglio .chiudi').first());
  await p.waitForTimeout(800);
  await apri();
  const r = await dati(() => ({ dove: datiCliente('Verdi Dalla Rubrica').dove, tel: datiCliente('Verdi Dalla Rubrica').tel }));
  controlla(r.dove === 'Via Garibaldi 7, Conegliano', `indirizzo dopo la riapertura: "${r.dove}"`);
  controlla(r.tel === '333 7654321', `il telefono è cambiato: "${r.tel}"`);
});

// (13/12) Nomi lunghissimi (la rubrica vera del fratello: 789 contatti): niente deve uscire dallo schermo.
// Due casi: un pezzo che sporge oltre il bordo, o una finestra che scorre di lato senza volerlo (le X sparite).
// Le strisce che scorrono di lato apposta (giorni, rotelle) hanno scroll-snap e si saltano.
const NOME_LUNGO = 'Maurizio Palestra Serravalle Giardini e Manutenzioni del Verde Pubblico e Privato SRL';
const PAROLA_LUNGA = 'Condominio ViaDellaRepubblicaItalianaNumeroCentoventitreScalaB';
async function fuoriSchermo(dove) {
  const fuori = await dati(() => {
    const W = innerWidth, nome = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '');
    const visto = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || x.hidden) return false; } return true; };
    const out = [];
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.left >= W || r.right <= 0) continue;   // vuoto o tutto fuori apposta (cassetti chiusi)
      if (!visto(e)) continue;
      const s = getComputedStyle(e);
      // un contenitore più stretto di quello che ha dentro: scorre di lato o taglia (le X del 13/12 erano tagliate così).
      // Si salta: il testo che finisce con "…" (voluto) e le strisce che scorrono apposta (scroll-snap)
      const dentroLargo = e.scrollWidth > e.clientWidth + 16 && e.children.length > 0;   // pochi pixel (ombre, bordi dei tasti) non contano
      if (s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' && !/x|both/.test(s.scrollSnapType) && dentroLargo) out.push(`${nome(e)} taglia o scorre di lato (${e.scrollWidth} su ${e.clientWidth})`);
      else if (r.right > W + 1 || r.left < -1) {
        let tagliato = false;   // dentro un contenitore che lo taglia: lo segnala già il contenitore
        for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflowX !== 'visible') { tagliato = true; break; }
        if (!tagliato) out.push(`${nome(e)} esce dallo schermo (${Math.round(r.left)}–${Math.round(r.right)} su ${W})`);
      }
    }
    return out.slice(0, 5);
  });
  controlla(!fuori.length, `${dove}: ${fuori.join('; ')}`);
}
await passo('Nomi lunghissimi: in nessuna schermata qualcosa esce dallo schermo', async () => {
  if (await p.locator('#s-chiudi').isVisible()) await tocca(p.locator('#s-chiudi'));
  await tocca(tasto('Calendario'));
  await tocca(p.locator('#ai-nuovo'));
  await tocca(tasto(/Nuovo lavoro/));
  await p.locator('#f-nome').fill(NOME_LUNGO);
  await p.locator('#f-cosa').fill('Potatura straordinaria di tutte le siepi di lauro e fotinia lungo il perimetro del condominio');
  const prezzo = p.locator('#foglio input[placeholder="Senza prezzo"]').first();
  await tocca(prezzo); await prezzo.fill('1250'); await prezzo.press('Tab');
  await fuoriSchermo('Nuovo lavoro');
  await tocca(p.locator('#f-salva')); await p.waitForTimeout(500);
  await p.evaluate(() => { const a = document.getElementById('avviso'); if (a) a.hidden = true; });
  await fuoriSchermo('Calendario');
  // (13/12) il giorno aperto, con gli orari di inizio e fine a sinistra (e i nomi lunghi), anche col testo grande
  await p.evaluate(() => { const l = lavori.find(x => x.nome.startsWith('Condominio')) || lavori[0]; l.ora = '13:00'; l.durata = 4; document.documentElement.style.fontSize = '130%'; apriGiornoPanel(l.data); });
  await p.waitForTimeout(400);
  await fuoriSchermo('Giorno con orari (testo grande)');
  const allineate = await p.evaluate(() => { const o = document.querySelector('.gp-ore'); if (!o) return 'mancano gli orari'; const r = o.getBoundingClientRect(); return getComputedStyle(o).flexDirection === 'column' && r.height > r.width * 0.5 ? '' : 'orari non uno sopra l\'altro'; });
  if (allineate) throw new Error('Giorno: ' + allineate);
  await p.evaluate(() => { document.documentElement.style.fontSize = ''; chiudiGiornoPanel(); });
  await tocca(tasto('Clienti')); await fuoriSchermo('Clienti');
  await tocca(p.locator('#vista-clienti').getByText(NOME_LUNGO).first()); await fuoriSchermo('Scheda del cliente');
  await tocca(p.locator('#s-chiudi'));
  await tocca(tasto('Conti')); await fuoriSchermo('Conti');
  // Per iniziare con un file contatti come quello del Samsung
  const vcf = [NOME_LUNGO, PAROLA_LUNGA, 'Mario Rossi'].map((n, i) => `BEGIN:VCARD\r\nVERSION:2.1\r\nFN:${n}\r\nTEL;CELL:+3933312345${i}\r\nEND:VCARD\r\n`).join('');
  await dati(() => apriInizio());
  await p.setInputFiles('#in-vcf', { name: 'Contatti.vcf', mimeType: 'text/x-vcard', buffer: Buffer.from(vcf) });
  await p.waitForTimeout(500);
  controlla(await p.locator('.in-preso').count() >= 3, 'Per iniziare: i contatti del file non sono entrati');
  await fuoriSchermo('Per iniziare, I tuoi clienti');
  await tocca(p.locator('#in-salva'));
  for (const n of [NOME_LUNGO, PAROLA_LUNGA]) await tocca(p.locator('.in-incasso').filter({ hasText: n.slice(0, 20) }).locator('.interruttore'));
  await fuoriSchermo('Per iniziare, Da incassare');
  await dati(() => chiudiInizio());
  await tocca(tasto('Preventivi'));
  const salta = p.getByRole('button', { name: 'Salta per ora' }); if (await salta.isVisible()) await tocca(salta);
  await fuoriSchermo('Preventivi');
});

if (errori.length) { console.log('  ✗ errori nel programma durante il giro:', errori); await browser.close(); process.exit(1); }
console.log(`Tutto a posto: ${passati} passi in ${Math.round((Date.now() - t0) / 1000)} s`);
await browser.close();
