// CONTROLLO GENERALE 31/12/2026 — zona "grafica": giro di tutte le schermate con le misure lette dal DOM.
// Uso (dalla cartella del progetto, con l'app di prova accesa su http://127.0.0.9:5174/ — MAI localhost):
//   node grafica-misure.mjs                      matrice base: 360/390/430 × scuro/chiaro, piano pro
//   node grafica-misure.mjs --extra              in più: testo Grande, html 130%, piani prova e finita (a 360 e 390)
//   node grafica-misure.mjs --solo=390-dark-pro  una sola combinazione;  --schermata=conti  solo le schermate col nome che contiene…
//   --foto  salva una foto per ogni schermata (cartella foto/<combinazione>/)
// Scrive risultati/<combinazione>.json (una riga per ogni difetto misurato) e risultati/diario.json (errori in console, richieste fallite).
// Poi: node raggruppa.mjs  → elenco raggruppato per tipo e classe.
import fs from 'node:fs';
import path from 'node:path';
import { lancia, telefono, daCapo, misura, QUI, NOME80, NOMELUNGO, DESC200, NOTA } from './grafica-base.mjs';

const arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.split('=')[1];
const SOLO = arg('solo'), SCH = arg('schermata'), FOTO = process.argv.includes('--foto'), EXTRA = process.argv.includes('--extra');
const RIS = path.join(QUI, 'risultati'); fs.mkdirSync(RIS, { recursive: true });

// ---------- Le schermate: [nome, codice da eseguire dal calendario appena aperto, opzioni] ----------
// opzioni: tendine (apre ogni <details> una alla volta), fondo (rimisura dopo aver scorso tutto in fondo), righe (tocca ogni riga .pr-riga[data-id]),
//          dopo (funzione con la pagina, per i tocchi veri), piani (solo per questi piani)
const VISTA = v => `document.querySelector('.barra button[data-vista="${v}"]').click();`;
const LDA = `lavori.find(l => !l.fatto && !l.memo && l.cosa.length > 150 && l.data > tra(0))`;
const LFATTO = `lavori.find(l => l.fatto && !l.memo && l.note && l.prezzo > 100000) || lavori.find(l => l.fatto && l.note)`;
const FISCO = `datiAttivita.fisco = { regime: 'forfettario', aliquota: 5 };`;
const PIANO = `(() => { const k = chiaveMese(tra(0)), k0 = chiaveMese(tra(-20)); datiAttivita.piani = datiAttivita.piani || {}; datiAttivita.piani[k0] = datiAttivita.piani[k] = { titolo: 'Dicembre: incassa prima di tutto e non prendere altri lavori sotto costo dal condominio più grande', come: { bene: 'Hai fatto **38 lavori** e i clienti nuovi sono 4: è il mese migliore dell’anno per numero di lavori fatti.', consiglio: 'Alza il prezzo del taglio siepe: oggi ci guadagni **12 € l’ora**, meno di tutti gli altri lavori.', occhio: 'Il Condominioviadellarepubblicaitaliananumerocentoventitrescalabinternoquattordicibis ti deve **123.456,78 €** da 40 giorni.' }, fai: [{ testo: 'Manda il promemoria a ${NOMELUNGO}', cliente: '${NOMELUNGO}', messaggio: 'Buongiorno, le ricordo il conto di 123.456,78 € per i lavori di novembre. Grazie! 🌿' }, { testo: 'Chiama ${NOME80} per il saldo', cliente: '${NOME80}' }, { testo: 'Compra il concime prima che aumenti' }], sapevi: 'Lo sapevi? A gennaio l’anno scorso hai lavorato solo 9 giorni.', fatti: [true, false, false], fatto: tra(0) }; })();`;
const S = [
  ['calendario mensile', ``, { fondo: true }],
  ['calendario con i nomi', `templateCalendario = 'per-settimane'; tutto()`],
  ['calendario rotella', `templateCalendario = 'rotella'; tutto()`],
  ['calendario agenda', `templateCalendario = 'agenda'; tutto()`, { fondo: true }],
  ['calendario anno', `templateCalendario = 'anno'; tutto()`],
  ['carte dei lavori (oggi, 12)', `document.getElementById('agenda').scrollIntoView({ block: 'start' })`],
  ['cronometro acceso', `(() => { const l = lavori.find(l => !l.fatto && !l.memo && l.data === tra(0)); avviaCronometro(l.nome, l.cosa, true); tutto(); document.getElementById('agenda').scrollIntoView({ block: 'start' }); })()`],
  ['cronometro in pausa', `(() => { const l = lavori.find(l => !l.fatto && !l.memo && l.data === tra(0)); avviaCronometro(l.nome, l.cosa, true); pausaCronometro(true); tutto(); document.getElementById('agenda').scrollIntoView({ block: 'start' }); })()`],
  ['giorno (12 lavori)', `apriGiornoPanel(tra(0))`, { fondo: true }],
  ['giorno vuoto', `apriGiornoPanel(tra(1))`],
  ['avvisi', `apriAvvisi()`, { fondo: true }],
  ['avviso in alto (con Annulla)', `window.__tieniAvviso = 1; avvisa('Lavoro di ${NOMELUNGO} spostato a martedì 15 dicembre', { etichetta: 'Annulla', fai() {} })`],
  ['avviso in alto sopra un foglio', `window.__tieniAvviso = 1; apriFoglio(); avvisa('Pagamento di 123.456,78 € salvato per ${NOME80}', { etichetta: 'Annulla', fai() {} })`],
  ['scelta Nuovo', `apriSceltaAggiungi()`],
  ['nuovo lavoro', `apriFoglio()`, { tendine: true, fondo: true }],
  ['nuovo lavoro compilato', `apriFoglio()`, { fondo: true, dopo: async p => { await p.locator('#f-nome').fill(NOME80); await p.locator('#f-cosa').fill(DESC200); const z = p.locator('#foglio input.rot-scrivi').first(); await z.click(); await z.fill('123456,78'); await z.press('Tab'); await p.evaluate(() => document.querySelector('#foglio .f-corpo').scrollTo(0, 0)); } }],
  ['nuovo lavoro: salva senza cliente', `apriFoglio(); document.getElementById('f-salva').click()`],
  ['calendario del foglio', `apriFoglio(); document.getElementById('q-cal').click()`],
  ['calendario del foglio: mesi', `apriFoglio(); document.getElementById('q-cal').click(); document.getElementById('q-mese').click()`],
  ['calendario del foglio: anni', `apriFoglio(); document.getElementById('q-cal').click(); document.getElementById('q-anno').click()`],
  ['più giorni', `apriFoglio(); document.getElementById('q-piu').click()`],
  ['tavolozza colore', `apriFoglio(); apriTavolozza(() => {})`],
  ['lavoro da fare (descrizione 200)', `apriLavoro(${LDA}.id)`, { tendine: true, fondo: true }],
  ['lavoro fatto (nota lunga, 6 cifre)', `apriLavoro((${LFATTO}).id)`, { tendine: true, fondo: true }],
  ['lavoro: nome 80', `apriLavoro(lavori.find(l => !l.memo && l.nome.length > 79 && !l.nome.includes(' ')).id)`],
  ['sposta', `apriCalSposta(${LDA}.id)`],
  ['sposta: giorno scelto', `apriCalSposta(${LDA}.id)`, { dopo: async p => { await p.locator('#q-griglia button:not([disabled])').nth(20).click().catch(() => {}); } }],
  ['Fatto senza prezzo (rotella)', `(() => { const l = lavori.find(l => !l.fatto && !l.memo && l.data === tra(0)); l.prezzo = null; tutto(); const c = document.querySelector('#agenda [data-id="' + l.id + '"]'); (c.querySelector('.ca-fatto') || c).click(); })()`],
  ['menu tenendo premuto (lavoro)', `(() => { const l = lavori.find(l => !l.memo && l.nome.length > 79 && !l.nome.includes(' ') && !l.fatto); apriMenuRapido(l.nome, l); })()`],
  ['menu tenendo premuto (cliente)', `apriMenuRapido('${NOMELUNGO}')`],
  ['promemoria', `apriMemo(lavori.find(l => l.memo).id)`],
  ['conferme', `_aggiungiOperazioni('nota cliente', { operations: [{ tipo: 'nota', sottotipo: 'cliente', nome: '${NOME80}', testo: '${NOTA.slice(0, 260)}' }] }, 'oggi'); _aggiungiOperazioni('ricordami venerdì', { operations: [{ tipo: 'nota', sottotipo: 'lavoro', nome: '${NOMELUNGO}', data: 'venerdì', testo: 'chiamare per il bilancio' }] }, 'oggi'); aggiungiVoceInbox('${DESC200}'); apriInbox('tutto')`, { fondo: true }],
  ['conferme vuote', `apriInbox('tutto')`],
  ['storico conferme', `apriStorico('tutto')`],
  ['Parla: casella Scrivi', `apriScrivi()`],
  ['Parla: Scrivi con testo lungo', `apriScrivi()`, { dopo: async p => { const z = p.locator('#mic-box textarea:visible, #mic-box input:visible, #ai-testo-input:visible').first(); await z.fill(DESC200).catch(() => {}); } }],
  ['Parla: cosa posso dire', `apriParoleParla()`, { fondo: true }],
  ['nuova nota', `apriNuovaNota()`],
  ['nuova nota: a un cliente', `apriNuovaNota(); document.getElementById('nn-btn-cliente').click()`],
  ['nuova nota: a un lavoro', `apriNuovaNota(); document.getElementById('nn-btn-lavoro').click()`],
  ['nuova nota: a un giorno', `apriNuovaNota(); document.getElementById('nn-btn-giorno').click()`],
  ['nuova nota: salva vuota', `apriNuovaNota(); document.getElementById('nn-salva').click()`],
  ['note rapide', `apriNoteRapide()`, { fondo: true }],
  ['nuovo pagamento', `apriNuovoPagamento()`, { fondo: true }],
  ['nuovo pagamento: cliente scelto', `apriNuovoPagamento()`, { dopo: async p => { await p.locator('#np-pop button', { hasText: 'deve' }).first().click().catch(() => {}); } }],
  ['pagamento da cambiare (6 cifre)', `apriScheda('${NOME80}'); apriPagamento(pagamenti.find(x => x.importo > 100000))`],
  ['scelta costo', `apriSceltaCosto()`],
  ['spesa: dell’attività', `apriSpesa()`, { fondo: true }],
  ['spesa: di un lavoro', `apriSpesa(); document.querySelector('#spesa-pop [data-per="lavoro"]').click()`, { fondo: true }],
  ['spesa: costo fisso', `apriSpesa(); document.querySelector('#spesa-pop [data-per="fisso"]').click()`, { fondo: true }],
  ['spesa: salva senza importo', `apriSpesa(); document.getElementById('sp-salva').click()`],
  ['spesa già salvata (6 cifre)', `apriSpesa(spese.find(s => s.importo > 100000))`],
  ['clienti', VISTA('clienti'), { fondo: true }],
  ['clienti: ricerca', VISTA('clienti'), { dopo: async p => { await p.locator('#c-cerca').fill('Cond'); } }],
  ['clienti: ricerca senza risultati', VISTA('clienti'), { dopo: async p => { await p.locator('#c-cerca').fill('zzzzqqq'); } }],
  ['clienti: ordine', VISTA('clienti') + `apriMenuOrdine()`],
  ['rubrica', VISTA('clienti') + `apriRubrica()`, { fondo: true }],
  ['scheda cliente (nome 80)', `apriScheda('${NOME80}')`, { tendine: true, fondo: true }],
  ['scheda cliente (nome lungo)', `apriScheda('${NOMELUNGO}')`, { tendine: true, fondo: true }],
  ['scheda cliente (emoji)', `apriScheda('Rossi 🌳 giardino 🌿')`],
  ['modifica cliente', `apriModifica('${NOME80}')`, { tendine: true, fondo: true }],
  ['nuovo cliente', `apriNuovoCliente()`, { tendine: true }],
  ['conti: mese', VISTA('conti') + FISCO + `disegnaConti()`, { fondo: true, kt: true }],
  ['conti: anno', VISTA('conti') + FISCO + `document.querySelector('#k-tipo [data-k="anno"]').click()`, { fondo: true }],
  ['conti: tasse', VISTA('conti') + FISCO + `disegnaConti(); apriFisco()`, { fondo: true, tendine: true }],
  ['conti: tasse senza regime', VISTA('conti') + `document.getElementById('kc-fisco').click()`],
  ['report avanzato', VISTA('conti') + FISCO + `apriReport()`, { fondo: true, piani: ['pro'] }],
  ['report: piano del mese', VISTA('conti') + FISCO + PIANO + `apriReport(); setTimeout(() => document.getElementById('rq-piano')?.scrollIntoView({ block: 'start' }), 300)`, { piani: ['pro'] }],
  ['conti: carta del Report col lucchetto', VISTA('conti') + FISCO + `disegnaConti(); setTimeout(() => (document.querySelector('.kc-report-pro') || document.getElementById('kc-report'))?.scrollIntoView({ block: 'center' }), 200)`, { piani: ['prova', 'finita'] }],
  ['preventivi: benvenuto', VISTA('preventivi')],
  ['preventivi: elenco', VISTA('preventivi') + `try { saltaPrevIntro() } catch (e) {}`, { fondo: true, tendine: true }],
  ['preventivi: prezzi (questionario)', VISTA('preventivi') + `apriPrevForm()`, { fondo: true }],
  ['preventivi: domanda dell’assistente', VISTA('preventivi') + `try { saltaPrevIntro() } catch (e) {} mostraDomandaPrev({ testo: 'La siepe è più alta di due metri e serve il trabattello o la piattaforma per arrivarci?', opzioni: ['Sì, serve la piattaforma', 'No', 'Solo in un punto vicino al cancello'] })`],
  ['preventivi: anteprima (intero)', VISTA('preventivi') + `try { saltaPrevIntro() } catch (e) {} apriPrevIntero(1)`, { fondo: true }],
  ['preventivi: menu tenendo premuto', VISTA('preventivi') + `try { saltaPrevIntro() } catch (e) {} apriMenuPrev(2)`],
  ['preventivi: nuovo, dopo l’assistente', VISTA('preventivi') + `try { saltaPrevIntro() } catch (e) {}`, { fondo: true, piani: ['pro', 'prova'], dopo: async p => {
    if (!(await p.locator('#prev-bar-txt').isVisible())) { const b = await p.locator('#ai-mic').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(400); }
    await p.locator('#prev-bar-txt').fill('Preventivo per ' + NOMELUNGO + ': potatura siepe di lauro 20 metri'); await p.locator('#prev-bar-invia').click(); await p.waitForTimeout(1200);
    const forf = p.locator('[data-regime="forfettario"]').filter({ visible: true }).first(); if (await forf.isVisible().catch(() => false)) { await forf.click(); await p.getByRole('button', { name: 'Continua' }).filter({ visible: true }).first().click(); await p.waitForTimeout(900); } } }],
  ['profilo', `apriProfilo()`, { fondo: true, righe: '#vista-profilo' }],
  ['profilo: ricerca', `apriProfilo(); document.getElementById('profilo-lente').click()`, { dopo: async p => { await p.locator('#profilo-cerca-testo').fill('te').catch(() => {}); } }],
  ['impostazioni', `apriImpostazioni()`, { fondo: true, righe: '#vista-impostazioni' }],
  ['pagina Pro', `apriPaginaPro()`, { fondo: true, tendine: true }],
  ['foglio: la prova è finita', `apriFoglioPiano('finita')`],
  ['foglio: limite clienti', `apriFoglioPiano('clienti')`],
  ['foglio: report', `apriFoglioPiano('report')`],
  ['foglio: promemoria bloccato', `apriFoglioPiano('sollecito', '${NOMELUNGO}')`],
  ['grazie', `mostraGrazie()`],
  ['entra', `apriEntra()`],
  ['entra (sei uscito)', `apriEntra('Sei uscito: i tuoi dati li vedi, ma per segnare serve entrare.')`],
  ['guida iniziale', `GUIDA.vista = false; avviaGuida()`],
  ['guida iniziale: passo 2', `GUIDA.vista = false; avviaGuida(); setTimeout(guidaAvanti, 300)`],
  ['guida iniziale: passo 4', `GUIDA.vista = false; avviaGuida(); setTimeout(guidaAvanti, 200); setTimeout(guidaAvanti, 500); setTimeout(guidaAvanti, 800)`, { attesa: 1500 }],
  ['raccontami di te', `apriRaccontami()`, { fondo: true }],
  ['manuale: indice', `apriManuale()`, { fondo: true }],
  ['manuale: argomento', `apriManuale(); vaiManuale({ v: 'arg', id: ARGOMENTI_MANUALE[1].id })`, { fondo: true }],
  ['manuale: articolo', `apriManuale(); vaiManuale({ v: 'art', id: 'parla-come' })`, { fondo: true }],
  ['manuale: articolo piani', `apriManuale(); vaiManuale({ v: 'art', id: ARGOMENTI_MANUALE[ARGOMENTI_MANUALE.length - 1].cap[0] })`, { fondo: true }],
  ['per iniziare', `apriInizio()`, { fondo: true }],
  ['segnala un problema', `apriSegnala()`, { fondo: true }],
  ['domanda Sì/No', `chiediConferma('Elimino il cliente ${NOMELUNGO}? Ti deve ancora 123.456,78 €.', 'Elimina', () => {})`],
  ['a che ora?', `chiediOra('08:00', () => {})`],
];

// ---------- il giro di una combinazione ----------
const APRI_TENDINE = () => { const W = innerWidth, H = innerHeight; const strato = x => { for (let q = x; q && q !== document.body; q = q.parentElement) if (getComputedStyle(q).position === 'fixed') return q; return document.body; };
  const c = document.elementFromPoint(W / 2, H / 2), cima = c ? strato(c) : document.body;
  const ds = [...cima.querySelectorAll('details')].filter(d => { const s = d.querySelector(':scope > summary'); return s && s.getBoundingClientRect().width > 0 && !d.parentElement.closest('details:not([open])'); });
  ds.forEach((d, i) => d.dataset.gtend = i); return ds.map((d, i) => ({ i, nome: (d.querySelector('summary').innerText || '').trim().replace(/\s+/g, ' ').slice(0, 28), aperta: d.open })); };
const IN_FONDO = () => { const W = innerWidth, H = innerHeight; const strato = x => { for (let q = x; q && q !== document.body; q = q.parentElement) if (getComputedStyle(q).position === 'fixed') return q; return document.body; };
  const c = document.elementFromPoint(W / 2, H / 2), cima = c ? strato(c) : document.body; let mosso = 0;
  for (const e of [cima, ...cima.querySelectorAll('*')]) { if (e.scrollHeight > e.clientHeight + 8 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) { e.scrollTop = e.scrollHeight; mosso++; } }
  if (cima === document.body) { scrollTo(0, document.documentElement.scrollHeight); mosso++; }
  return mosso; };
// l'ultima scritta della schermata resta sotto la barra in basso (o sotto un piede fisso)?
const ULTIMA_RIGA = () => { const W = innerWidth, H = innerHeight; const strato = x => { for (let q = x; q && q !== document.body; q = q.parentElement) if (getComputedStyle(q).position === 'fixed') return q; return document.body; };
  const c = document.elementFromPoint(W / 2, H / 2), cima = c ? strato(c) : document.body; if (cima !== document.body) return [];
  const vista = [...document.querySelectorAll('section[id^="vista-"]')].find(s => s.getBoundingClientRect().height > 0 && !s.hidden); const barra = document.querySelector('.barra'); if (!vista || !barra) return [];
  const bt = barra.getBoundingClientRect().top; let ultimo = null, fondo = 0;
  for (const e of vista.querySelectorAll('*')) { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue; if (r.bottom > fondo) { fondo = r.bottom; ultimo = e; } }
  if (ultimo && fondo > bt + 1) return [{ tipo: 'ultima riga sotto la barra', sel: ultimo.tagName.toLowerCase() + '.' + String(ultimo.className).split(' ')[0], testo: (ultimo.innerText || '').slice(0, 30), quanto: Math.round(fondo - bt) }]; return []; };

async function giro(browser, o) {
  const chi = `${o.w}-${o.tema}-${o.piano}${o.testo !== 'normale' ? '-' + o.testo : ''}${o.html130 ? '-html130' : ''}`;
  if (SOLO && SOLO !== chi) return;
  const t = await telefono(browser, o); const { p } = t; const out = []; const nonAperte = [];
  const cartFoto = path.join(QUI, 'foto', chi); if (FOTO) fs.mkdirSync(cartFoto, { recursive: true });
  const fotoDi = n => FOTO ? path.join(cartFoto, n.replace(/[^a-z0-9àèéìòù]+/gi, '-').slice(0, 60) + '.png') : false;
  const t0 = Date.now();
  for (const [nome, js, op = {}] of S) {
    if (SCH && !nome.includes(SCH)) continue;
    if (op.piani && !op.piani.includes(o.piano)) continue;
    try {
      await daCapo(t);
      const ePrima = t.diario.errori.length;
      if (js) await p.evaluate(c => { (0, eval)(c); }, js);
      await p.waitForTimeout(op.attesa || 550);
      if (op.dopo) { await op.dopo(p); await p.waitForTimeout(500); }
      await p.evaluate(() => document.fonts.ready);
      out.push(...await misura(t, nome, { foto: fotoDi(nome) }));
      if (t.diario.errori.length > ePrima) nonAperte.push(nome + ': ' + t.diario.errori.slice(ePrima).join(' | '));
      if (op.tendine) {
        const ds = await p.evaluate(APRI_TENDINE);
        for (const d of ds) { if (d.aperta) continue;
          await p.evaluate(i => { const e = document.querySelector(`[data-gtend="${i}"] > summary`); e.scrollIntoView({ block: 'center' }); e.click(); }, d.i); await p.waitForTimeout(380);
          out.push(...await misura(t, `${nome} › tendina ${d.nome}`, { foto: fotoDi(nome + ' tendina ' + d.nome) }));
          await p.evaluate(i => { const e = document.querySelector(`[data-gtend="${i}"]`); if (e && e.open) e.querySelector('summary').click(); }, d.i); await p.waitForTimeout(150); }
      }
      if (op.tendine) { const ks = await p.evaluate(() => { const W = innerWidth, H = innerHeight; return [...document.querySelectorAll('[data-tendina]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('[hidden]'); }).map(e => e.dataset.tendina); });
        for (const k of ks) { await p.evaluate(k => { const e = [...document.querySelectorAll('[data-tendina="' + k + '"]')].find(e => e.getBoundingClientRect().width > 0); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); } }, k); await p.waitForTimeout(450);
          out.push(...await misura(t, `${nome} › tendina ${k}`, { foto: fotoDi(nome + ' tendina ' + k) })); const n = await p.evaluate(IN_FONDO); if (n) { await p.waitForTimeout(200); out.push(...await misura(t, `${nome} › tendina ${k} (in fondo)`, { axe: false, foto: fotoDi(nome + ' tendina ' + k + ' fondo') })); } } }
      if (op.kt) for (const k of ['lavori', 'attivita', 'fissi']) { await p.evaluate(k => { const e = document.querySelector(`[data-kt="${k}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); } }, k); await p.waitForTimeout(450);
        out.push(...await misura(t, `${nome} › tendina spese ${k}`, { foto: fotoDi(nome + ' spese ' + k) })); }
      if (op.righe) {
        const ids = await p.evaluate(r => [...document.querySelectorAll(r + ' .pr-riga[data-id]')].filter(b => b.getBoundingClientRect().width > 0).map(b => b.dataset.id), op.righe);
        for (const id of ids) { if (['inizio', 'manuale', 'tutorial', 'home', 'contatti'].includes(id)) continue;
          await daCapo(t); await p.evaluate(c => { (0, eval)(c); }, js); await p.waitForTimeout(350);
          await p.evaluate(({ r, id }) => { const e = document.querySelector(`${r} .pr-riga[data-id="${id}"]`); e.scrollIntoView({ block: 'center' }); e.click(); }, { r: op.righe, id }); await p.waitForTimeout(650);
          out.push(...await misura(t, `${nome} › ${id}`, { foto: fotoDi(nome + ' ' + id) }));
          const n = await p.evaluate(IN_FONDO); if (n) { await p.waitForTimeout(200); out.push(...(await misura(t, `${nome} › ${id} (in fondo)`, { axe: false, foto: fotoDi(nome + ' ' + id + ' fondo') })).filter(x => /coperto|sotto la barra|oltre|esce/.test(x.tipo))); out.push(...(await p.evaluate(ULTIMA_RIGA)).map(x => ({ ...x, schermata: `${nome} › ${id} (in fondo)`, w: o.w, tema: o.tema, piano: o.piano, testoApp: o.testo }))); }
        }
      }
      if (op.fondo && !op.righe) { const n = await p.evaluate(IN_FONDO); if (n) { await p.waitForTimeout(250);
        out.push(...await misura(t, nome + ' (in fondo)', { foto: fotoDi(nome + ' fondo') }));
        out.push(...(await p.evaluate(ULTIMA_RIGA)).map(x => ({ ...x, schermata: nome + ' (in fondo)', w: o.w, tema: o.tema, piano: o.piano, testoApp: o.testo }))); } }
    } catch (e) { nonAperte.push(nome + ': ' + e.message.split('\n')[0].slice(0, 200)); }
  }
  fs.writeFileSync(path.join(RIS, chi + '.json'), JSON.stringify(out));
  fs.writeFileSync(path.join(RIS, chi + '.diario.json'), JSON.stringify({ ...t.diario, nonAperte }, null, 1));
  console.log(`${chi}: ${out.length} righe, ${nonAperte.length} schermate con problemi di apertura, ${t.diario.errori.length} errori, ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const n of nonAperte) console.log('   ! ' + n);
  await t.ctx.close();
}

const COMBO = [];
for (const [w, h, dsf] of [[360, 740, 3], [390, 844, 3], [430, 932, 3]]) for (const tema of ['dark', 'light']) COMBO.push({ w, h, dsf, tema, testo: 'normale', piano: 'pro' });
const EXTRA_COMBO = [
  { w: 360, h: 740, dsf: 2, tema: 'dark', testo: 'grande', piano: 'pro' }, { w: 360, h: 740, dsf: 2, tema: 'dark', testo: 'normale', piano: 'pro', html130: true },
  { w: 390, h: 844, dsf: 2, tema: 'dark', testo: 'normale', piano: 'prova' }, { w: 390, h: 844, dsf: 2, tema: 'light', testo: 'normale', piano: 'prova' },
  { w: 390, h: 844, dsf: 2, tema: 'dark', testo: 'normale', piano: 'finita' }, { w: 360, h: 740, dsf: 2, tema: 'light', testo: 'normale', piano: 'finita' },
];
const coda = EXTRA ? [...EXTRA_COMBO] : SOLO ? [...COMBO, ...EXTRA_COMBO] : [...COMBO];
const browser = await lancia();
await Promise.all([0, 1, 2, 3].map(async () => { while (coda.length) await giro(browser, coda.shift()).catch(e => console.log('GIRO ROTTO', e.message.slice(0, 300))); }));
await browser.close();
