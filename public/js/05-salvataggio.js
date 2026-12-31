// 05-salvataggio.js — Caricare e salvare i dati (dbSalva; il database sta in dati/00-archivio.js) e la scritta "Salvato".

// ===== SALVATAGGIO E CARICAMENTO (il database è in dati/00-archivio.js) =====
let inizioChiuso = false; // l'utente ha chiuso con la X il banner "Inizia da qui" (resta in Impostazioni → Per iniziare)
// Cronometro del lavoro in corso (uno alla volta): { lavoroId, nome, cosa, inizio, pause:[{da,a}], ultimoAccesso, chiedi }
let cronometro = null;

// (21/12, dati al sicuro) Dice com'è andata: { ok: true } oppure { ok: false, errore }. Se non è andata bene l'app NON deve salvare
// (vedi l'avvio in fondo a 11b): prima partiva vuota e il vuoto prendeva il posto dei dati veri.
// (1/1, controllo generale) L'archivio del telefono non si è aperto: l'app è partita vuota. Da qui la copia online NON sale (coprirebbe quella buona).
let _senzaArchivio = false;
async function dbCarica() {
  if (!ARCHIVIO.aperto()) { _senzaArchivio = true; return { ok: true, senzaArchivio: true }; }
  // (21/12, cose da fare presto) Le parti "leggere" (impostazioni, Conferme, cronometro…) se sono rovinate non fermano l'app:
  // ripartono come all'inizio e la riga rovinata resta da parte (chiave "rotto-…"), così non si perde.
  // Lavori, pagamenti, clienti, spese, preventivi e note invece fermano tutto (vedi datiNonLetti): lì non si rischia.
  const CHIAVI = ['lavori','pagamenti','extra','noteRapide','_nrId','prevDati','inizioChiuso','inbox','storico','spese','daSistemare','zona','cronometro','lavoriStelle','speseStelle','speseRicorrenti','datiAttivita','preventivi','prevContatore','sollecito', 'impostazioniLavoro'];
  const rotti = [];
  try {
    const leggero = (i, f) => { try { f(); } catch (e) { console.warn('DB carica, parte rovinata:', CHIAVI[i], e); rotti.push({ chiave: 'rotto-' + CHIAVI[i], valore: r[i] && r[i].valore }); } };
    const fine = () => {
      const rip = riparaDati();
      for (const [nome, i] of [['lavori', 0], ['pagamenti', 1], ['spese', 9], ['fissi', 15]]) if (rip[nome] && r[i]) rotti.push({ chiave: 'rotto-' + CHIAVI[i], valore: r[i].valore });
      if (rotti.length) ARCHIVIO.scrivi(rotti);
      return { ok: true, sistemati: rotti.map(x => x.chiave.slice(6)) };
    };
    const r = await ARCHIVIO.leggi(CHIAVI);
    leggero(12, () => { if (r[12] && r[12].valore) cronometro = JSON.parse(r[12].valore); });
    if (r[6]) inizioChiuso = !!r[6].valore;
    leggero(11, () => { if (r[11] && r[11].valore) { const z = JSON.parse(r[11].valore); zonaMeteo = { nome: z.nome, lat: +z.lat, lon: +z.lon, dettaglio: z.dettaglio || '' }; zonaScelta = true; } });
    leggero(13, () => { if (r[13] && r[13].valore) LAVORI_STELLE.splice(0, Infinity, ...JSON.parse(r[13].valore)); });
    leggero(14, () => { if (r[14] && r[14].valore) SPESE_STELLE.splice(0, Infinity, ...JSON.parse(r[14].valore)); });
    if (r[15] && r[15].valore) speseRicorrenti.splice(0, Infinity, ...JSON.parse(r[15].valore));
    if (r[16] && r[16].valore) Object.assign(datiAttivita, JSON.parse(r[16].valore));
    if (!Array.isArray(datiAttivita.iva)) datiAttivita.iva = [+(datiAttivita.iva) || 0]; // migrazione da stringa a array
    if (typeof datiAttivita.tasse === 'number') tasse = datiAttivita.tasse;   // (24/11) le tasse ora si salvano con i dati dell'attività
    leggero(19, () => { if (r[19] && r[19].valore) {
      const s = JSON.parse(r[19].valore);
      if (s.firma !== undefined) firma = s.firma;
      caricaMessaggi(s);
    } });
    if (!firma && datiAttivita.nome) firma = datiAttivita.nome;   // pre-compila firma dal nome se non è mai stata impostata
    if (r[17] && r[17].valore) preventivi.splice(0, Infinity, ...JSON.parse(r[17].valore));
    if (r[18] && r[18].valore) _prevContatore = r[18].valore;
    // Inbox da confermare, storico, spese e note da sistemare: restano anche chiudendo l'app
    leggero(7, () => { if (r[7]) { const ib = JSON.parse(r[7].valore); for (const k of Object.keys(INBOX_ESEMPI)) INBOX_ESEMPI[k].voci.splice(0, Infinity, ...(ib[k] || [])); } });
    leggero(8, () => { if (r[8]) { const st = JSON.parse(r[8].valore); for (const k of Object.keys(STORICO_ESEMPI)) STORICO_ESEMPI[k].splice(0, Infinity, ...(st[k] || [])); } });
    if (r[9]) speseSostituisci(JSON.parse(r[9].valore));   // (19/12) sistema anche le spese vecchie di "Pagata" (numero e nota)
    leggero(10, () => { if (r[10]) daSistemare.splice(0, Infinity, ...JSON.parse(r[10].valore)); });
    // Durate, ore della giornata, costi rapidi e costo all'ora (impostati in Impostazioni)
    leggero(20, () => { if (r[20] && r[20].valore) {
      const s = JSON.parse(r[20].valore);
      if (Array.isArray(s.DURATE)) DURATE.splice(0, Infinity, ...s.DURATE);
      if (typeof s.durataSolita === 'number') durataSolita = s.durataSolita;
      if ([1, 5, 15, 30, 60].includes(s.arrotondaCrono)) arrotondaCrono = s.arrotondaCrono;
      if (['mai', 'chiedo', 'sempre'].includes(s.contoDopoFatto)) contoDopoFatto = s.contoDopoFatto;
      if (typeof s.oreGiornata === 'number') oreGiornata = s.oreGiornata;
      if (Array.isArray(s.COSTI_RAPIDI)) { const nomi = s.COSTI_RAPIDI.filter(t => typeof t === 'string' && t.trim() && isNaN(+t)); if (nomi.length) COSTI_RAPIDI.splice(0, Infinity, ...nomi); }   // (9/12) importi vecchi (50, 100…) non sono nomi di costi: restano quelli di base
      if (Array.isArray(s.DIPENDENTI)) DIPENDENTI.splice(0, Infinity, ...s.DIPENDENTI.filter(d => d && d.nome));
      if (typeof s.conAltri === 'boolean') conAltri = s.conAltri;
      if (typeof s.oreContanoTutti === 'boolean') oreContanoTutti = s.oreContanoTutti;   // (16/12) "Lavori con altre persone?"
      if (Array.isArray(s.TIPI) && s.TIPI.length) TIPI.splice(0, Infinity, ...s.TIPI);
      if (Array.isArray(s.TIPI_SPESA) && s.TIPI_SPESA.length) TIPI_SPESA.splice(0, Infinity, ...s.TIPI_SPESA);
      if (Array.isArray(s.LAVORI_COMUNI)) LAVORI_COMUNI.splice(0, Infinity, ...s.LAVORI_COMUNI);
      if (Array.isArray(s.giorniLavoro) && s.giorniLavoro.length === 7) s.giorniLavoro.forEach((v, i) => (giorniLavoro[i] = !!v));
      if (s.soglie) Object.assign(soglie, s.soglie);
      if (Array.isArray(s.coloriMiei)) coloriMiei.splice(0, Infinity, ...s.coloriMiei);
      // (4/12) Notifiche e ultima copia dei dati (prima la copia si dimenticava a ogni riapertura)
      if (typeof s.ultimaCopia === 'string') ultimaCopia = s.ultimaCopia;
      // (5/12) guida, vista del calendario e meteo (prima si dimenticavano a ogni riapertura)
      if (s.guida) Object.assign(GUIDA, s.guida);
      if (s.avvisiNascosti && typeof s.avvisiNascosti === 'object') Object.assign(AVVISI_NASCOSTI, s.avvisiNascosti);
      if (TEMPLATE_CAL[s.vistaCalendario] && s.vistaCalendario !== 'anno') templateCalendario = s.vistaCalendario;
      if (typeof s.meteoAcceso === 'boolean') meteoAcceso = s.meteoAcceso;
      if (typeof s.meteoGelo === 'boolean') meteoGelo = s.meteoGelo;
      if (typeof s.meteoVento === 'boolean') meteoVento = s.meteoVento;
      if (s.notifiche) { if (typeof caricaNotifiche === 'function') caricaNotifiche(s.notifiche); else window._notificheSalvate = s.notifiche; }
    } });
    // (1/1, controllo generale) Senza la riga "lavori" ci si fermava qui ("prima volta"): pagamenti e note, se c'erano, non venivano
    // letti e al primo salvataggio erano coperti col vuoto. Ora ogni riga si legge se c'è.
    if (r[0]) lavori.splice(0, Infinity, ...JSON.parse(r[0].valore));
    lavori.forEach(fineDaDurata);   // (16/12) la Fine dei lavori salvati con la durata
    if (r[1]) pagamenti.splice(0, Infinity, ...JSON.parse(r[1].valore));
    if (r[2]) { Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, JSON.parse(r[2].valore)); }
    if (r[3]) noteRapide.splice(0, Infinity, ...JSON.parse(r[3].valore));
    if (r[4]) _nrId = r[4].valore;
    // (13/12) una nota col suo promemoria ("ricordami venerdì…") se ne va quando il promemoria è stato eliminato
    noteRapide.splice(0, Infinity, ...noteRapide.filter(n => n && typeof n === 'object' && (n.memoId == null || lavori.some(l => l && l.id === n.memoId && l.memo))));   // (1/1) una nota che non è una nota non ferma più l'apertura
    // (9/12) Le vecchie "note da sistemare" (r[10], lette sopra) non si vedevano più da nessuna parte: passano nelle Note
    for (const n of daSistemare.splice(0)) noteRapide.push({ id: ++_nrId, titolo: generaTitoloAuto(n.testo), testo: n.testo, fatta: false });
    if (r[5] && r[5].valore != null) prevDati = r[5].valore;
    return fine();
  } catch (e) { console.warn('DB carica:', e); return { ok: false, errore: e }; }
}

// (21/12, cose da fare presto) Un lavoro, un pagamento o una spesa rovinati (senza data, cifra che non è un numero, numero doppio)
// potevano bloccare tutte le schermate. Qui si sistemano all'apertura; dice quanti ne ha toccati per ogni lista.
// (1/1) Il 31 febbraio "sembra" una data ma non esiste: il lavoro restava in nessun giorno. Ora la data deve esistere davvero.
const _DATA_BUONA = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const d = new Date(s + 'T12:00:00'); return !isNaN(d) && d.getMonth() + 1 === +s.slice(5, 7) && d.getDate() === +s.slice(8, 10); };
const _CIFRA_BUONA = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1e6;
function riparaDati() {
  const fatti = { lavori: 0, pagamenti: 0, spese: 0, fissi: 0 }, oggi = tra(0);
  // lavori: via quelli che non sono un lavoro; data, cliente, prezzo e numero sempre a posto
  const buoni = lavori.filter(l => l && typeof l === 'object' && !Array.isArray(l));
  fatti.lavori += lavori.length - buoni.length;
  const visti = new Set(); let massimo = buoni.reduce((m, l) => Math.max(m, isFinite(+l.id) ? +l.id : 0), 0);
  for (const l of buoni) {
    let toccato = false;
    if (Array.isArray(l.date)) { const d = l.date.filter(_DATA_BUONA); if (d.length !== l.date.length) { toccato = true; if (d.length > 1) l.date = d; else delete l.date; if (d.length && !_DATA_BUONA(l.data)) l.data = d[0]; } }
    if (!_DATA_BUONA(l.data)) { l.data = oggi; toccato = true; }
    if (!String(l.nome || '').trim()) { l.nome = 'Senza nome'; toccato = true; }
    if (typeof l.cosa !== 'string') { l.cosa = l.cosa == null ? '' : String(l.cosa); toccato = true; }
    // (1/1) Il prezzo scritto come testo ("80", "45,50") diventa un numero, come già le cifre di pagamenti e spese: prima "80" restava
    // testo (80 + 20 non faceva 100) e "45,50" veniva buttato
    if (typeof l.prezzo === 'string' && l.prezzo.trim()) { const n = typeof leggiPrezzo === 'function' ? leggiPrezzo(l.prezzo) : Number(l.prezzo.replace(',', '.')); if (_CIFRA_BUONA(n)) l.prezzo = n; }
    if (l.prezzo != null && l.prezzo !== '' && !_CIFRA_BUONA(+l.prezzo)) { l.prezzo = null; toccato = true; }
    // (1/1) il numero del lavoro è sempre un numero: "7" (testo) accanto a 7 non si vedeva come doppione
    if (typeof l.id === 'string' && l.id.trim() && isFinite(+l.id)) l.id = +l.id;
    if (typeof l.id !== 'number' || !isFinite(l.id) || visti.has(l.id)) { l.id = ++massimo; toccato = true; }
    visti.add(l.id);
    if (toccato) fatti.lavori++;
  }
  if (fatti.lavori) lavori.splice(0, Infinity, ...buoni);
  // (30/12) Una cifra scritta come testo ("30", "45,50") diventa un numero: prima quella riga veniva tolta
  const _daTesto = x => { if (x && typeof x === 'object' && typeof x.importo === 'string') { const n = Number(x.importo.replace(/[€\s]/g, '').replace(',', '.')); if (x.importo.trim() && isFinite(n)) x.importo = n; } };
  pagamenti.forEach(_daTesto); spese.forEach(_daTesto);
  // pagamenti: una cifra che non è un numero non si può contare; la data rovinata diventa oggi
  const pag = pagamenti.filter(p => p && typeof p === 'object' && _CIFRA_BUONA(p.importo) && p.importo > 0);
  fatti.pagamenti += pagamenti.length - pag.length;
  for (const p of pag) if (!_DATA_BUONA(p.data)) { p.data = oggi; fatti.pagamenti++; }
  if (fatti.pagamenti) pagamenti.splice(0, Infinity, ...pag);
  // spese e costi fissi
  const sp = spese.filter(s => s && typeof s === 'object' && _CIFRA_BUONA(s.importo));
  fatti.spese += spese.length - sp.length;
  for (const s of sp) if (!_DATA_BUONA(s.data)) { s.data = oggi; fatti.spese++; }
  if (fatti.spese) spese.splice(0, Infinity, ...sp);
  const fi = speseRicorrenti.filter(x => x && typeof x === 'object' && _CIFRA_BUONA(x.importo));
  fatti.fissi += speseRicorrenti.length - fi.length;
  for (const x of fi) if (!_DATA_BUONA(x.prossima)) { x.prossima = oggi; fatti.fissi++; }
  // (28/12) due costi fissi con lo stesso numero (nati nella stessa frase): il secondo ne prende uno suo
  const idFissi = new Set();
  for (const x of fi) { if (x.id == null || idFissi.has(String(x.id))) { let n = Date.now(); while (idFissi.has(String(n)) || fi.some(y => y !== x && String(y.id) === String(n))) n++; x.id = String(n); fatti.fissi++; } idFissi.add(String(x.id)); }
  if (fatti.fissi) speseRicorrenti.splice(0, Infinity, ...fi);
  // (1/1) i campi "di forma" (colori, numeri interni, logo…): vedi riparaForme
  try { const nr = riparaForme({ extra, coloriMiei, noteRapide, preventivi, datiAttivita }); _nrId = Math.max(isFinite(+_nrId) ? +_nrId : 0, nr); } catch (e) { console.warn('riparaForme:', e); }
  return fatti;
}

// (1/1, controllo generale, sicurezza) Campi che a mano non si scrivono ma che finiscono in pagina così come sono: una copia dei dati
// preparata da un altro poteva metterci dentro del codice. Qui tornano alla loro forma: colore = solo un colore, numero interno = solo
// un numero, "si ripete" ed esito = solo i valori che l'app conosce, logo = solo un'immagine. Vale all'apertura e prima di rimettere una copia.
// Riceve le liste (quelle vere o quelle lette da una copia); restituisce il numero più alto delle note.
const _COLORE_BUONO = c => typeof c === 'string' && (/^#[0-9a-f]{3,8}$/i.test(c) || /^hsl\(\d{1,3}, ?\d{1,3}%, ?\d{1,3}%\)$/.test(c));
const _RIPETI_BUONO = v => typeof v === 'string' && (Object.prototype.hasOwnProperty.call(RIPETI, v) || /^custom:[0-9-]{1,12}$/.test(v));
const _LOGO_BUONO = v => typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
function riparaForme(d) {
  const oggetto = x => x && typeof x === 'object' && !Array.isArray(x);
  if (oggetto(d.extra)) for (const k of Object.keys(d.extra)) {
    const e = d.extra[k]; if (!oggetto(e)) { delete d.extra[k]; continue; }
    if (e.colore != null && e.colore !== '' && !_COLORE_BUONO(e.colore)) e.colore = '';
    if (e.ripeti != null && !_RIPETI_BUONO(e.ripeti)) e.ripeti = 'no';
    if (e.ripetiFino != null && e.ripetiFino !== '' && !_DATA_BUONA(e.ripetiFino)) e.ripetiFino = '';
  }
  if (Array.isArray(d.coloriMiei)) d.coloriMiei.splice(0, Infinity, ...d.coloriMiei.filter(_COLORE_BUONO));
  // numeri interni: solo numeri, mai doppi (finiscono dentro i tasti)
  const numeri = lista => {
    for (const x of lista) if (oggetto(x) && typeof x.id === 'string' && x.id.trim() && isFinite(+x.id)) x.id = +x.id;   // "5" scritto come testo: è il 5
    let max = lista.reduce((m, x) => Math.max(m, oggetto(x) && typeof x.id === 'number' && isFinite(x.id) ? x.id : 0), 0); const visti = new Set();
    for (const x of lista) { if (!oggetto(x)) continue; if (typeof x.id !== 'number' || !isFinite(x.id) || visti.has(x.id)) x.id = ++max; visti.add(x.id); } return max; };
  let maxNote = 0;
  if (Array.isArray(d.noteRapide)) { d.noteRapide.splice(0, Infinity, ...d.noteRapide.filter(oggetto)); maxNote = numeri(d.noteRapide); }
  if (Array.isArray(d.preventivi)) {
    d.preventivi.splice(0, Infinity, ...d.preventivi.filter(oggetto)); numeri(d.preventivi);
    for (const p of d.preventivi) { if (p.esito != null && p.esito !== 'accettato' && p.esito !== 'rifiutato') delete p.esito; if (p.stato != null && !/^[a-z]{1,12}$/.test(String(p.stato))) p.stato = 'bozza'; }
  }
  const a = d.datiAttivita;
  if (oggetto(a)) {
    for (const k of ['logo', 'logoOrig']) if (a[k] != null && !_LOGO_BUONO(a[k])) delete a[k];
    if (oggetto(a.TIPI_COLORI)) for (const k of Object.keys(a.TIPI_COLORI)) if (!_COLORE_BUONO(a.TIPI_COLORI[k])) delete a.TIPI_COLORI[k];
  }
  return maxNote;
}

// (21/12) I dati ci sono ma non si leggono: l'app resta ferma (niente salvataggi, così non li rovina) e lo dice.
// Da qui si può riprovare o portare via una copia di quello che c'è, così com'è.
let _erroreLettura = '';   // (1/1) il testo tecnico dell'errore (in inglese): non va a schermo, viaggia nella copia per l'assistenza
async function copiaGrezza() {
  let righe = [];
  try { righe = await ARCHIVIO.leggiTutto(); } catch (e) { /* niente */ }
  const lista = k => { try { const v = JSON.parse((righe.find(r => r.chiave === k) || {}).valore); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  return { versione: 2, grezza: true, salvato: new Date().toISOString(), lavori: lista('lavori'), pagamenti: lista('pagamenti'), archivio: righe, errore: _erroreLettura };
}
function datiNonLetti(esito) {
  const pop = document.createElement('div');
  pop.className = 'prev-info-pop blocco-dati'; pop.id = 'blocco-dati'; pop.setAttribute('role', 'alertdialog');
  // (1/1, controllo generale) A schermo andava il testo del telefono, in inglese. Ora una frase in italiano; il testo tecnico resta nella copia.
  _erroreLettura = esito && esito.errore ? String((esito.errore.name || '') + ' ' + (esito.errore.message || esito.errore)).slice(0, 300) : '';
  const dettaglio = !_erroreLettura ? '' : /quota/i.test(_erroreLettura) ? 'Il telefono è pieno: libera un po’ di spazio e riprova.' : /JSON|Syntax|Unexpected|not iterable|is not a function|of null|undefined/i.test(_erroreLettura) ? 'Una parte dei dati è scritta in un modo che l’app non capisce.' : 'Il telefono non ha risposto come doveva.';
  pop.innerHTML = `<div class="prev-info-box"><h4>Non riesco a leggere i tuoi dati</h4>
    <p>Non ho cancellato niente: i dati sono ancora su questo telefono. Per non rovinarli l’app resta ferma.</p>
    <p>Prova a riaprirla. Se succede ancora, salva una copia e mandacela con Segnala un problema.</p>
    <button type="button" class="salva" id="blocco-riprova">Riprova</button><button type="button" class="secondario" id="blocco-copia">Salva una copia</button><button type="button" class="secondario" id="blocco-prima" hidden>Torna a com’era prima</button>
    ${dettaglio ? `<small class="blocco-dettaglio">${sicuro(dettaglio)}</small>` : ''}</div>`;
  document.body.appendChild(pop);
  // (1/1, controllo generale) Se l'app non parte dopo aver rimesso una copia, i dati di prima sono ancora da parte: da qui si riprendono
  // (prima c'erano solo "Riprova" e "Salva una copia", e i dati buoni non si raggiungevano).
  const prima = pop.querySelector('#blocco-prima');
  ARCHIVIO.copiaDiPrima().then(c => {
    if (!c || !prima) return;
    const g = new Date(c.quando); if (!isNaN(g)) prima.textContent = `Torna a com’era prima (${g.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })})`;
    prima.hidden = false;
    prima.onclick = async () => { prima.disabled = true; try { if (await ARCHIVIO.tornaAPrima()) return location.reload(); } catch (e) { /* sotto */ } prima.disabled = false; prima.textContent = 'Non ci sono riuscito: salva una copia e scrivici'; };
  }).catch(() => {});
  pop.querySelector('#blocco-riprova').onclick = () => location.reload();
  pop.querySelector('#blocco-copia').onclick = async () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(await copiaGrezza())], { type: 'application/json' }));
    a.download = `copia-lavori-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); URL.revokeObjectURL(a.href);
  };
}

// (21/12) Il telefono non riesce a salvare (memoria piena, navigazione in incognito): una striscia in cima lo dice e resta
// finché non torna a salvare. Prima l'app scriveva "Salvato" anche quando non era vero.
function strisciaNonSalva(testo, riprova) {
  let s = document.getElementById('non-salva');
  if (!testo) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement('div'); s.id = 'non-salva'; s.className = 'non-salva'; s.setAttribute('role', 'alert'); document.body.appendChild(s); }
  s.innerHTML = `<span>${sicuro(testo)}</span>${riprova ? '<button type="button">Riprova</button>' : ''}`;
  const b = s.querySelector('button'); if (b) b.onclick = () => dbSalva();
}
// (1/1, controllo generale) Dopo un salvataggio non riuscito l'app riprova da sola ogni 15 secondi, e quando va in secondo piano:
// prima serviva toccare "Riprova" (chi chiudeva l'app con la striscia a schermo perdeva l'ultima cosa segnata).
let _daRiprovare = false, _riprovaTimer = 0;
function riprovaSalvataggio() { if (!_daRiprovare) return; clearTimeout(_riprovaTimer); _riprovaTimer = 0; dbSalva(); }
ARCHIVIO.seNonSalva(e => {
  strisciaNonSalva(e ? (/quota/i.test(String(e.name) + e.message) ? 'Il telefono è pieno: non riesco a salvare. Libera un po’ di spazio.' : 'Non riesco a salvare quello che scrivi.') : '', true);
  _daRiprovare = !!e; clearTimeout(_riprovaTimer); _riprovaTimer = 0;
  if (e) _riprovaTimer = setTimeout(riprovaSalvataggio, 15000);
});
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') riprovaSalvataggio(); });
if (typeof addEventListener === 'function') addEventListener('pagehide', riprovaSalvataggio);

// "Ricomincia da zero": cancella il database del telefono, la memoria dell'app (cache e service worker)
// e i dati del browser, poi ricarica. Si esce anche dall'account: rientrando si ritrova la copia online.
async function ricominciaDaZero() {
  // (1/1, controllo generale) Prima di svuotare si dice al server di chiudere la sessione (la chiave restava buona finché scadeva da sola).
  // Senza aspettare la risposta: senza rete si va avanti lo stesso.
  try {
    const g = typeof ACCOUNT !== 'undefined' && ACCOUNT && ACCOUNT.gettone, dove = typeof serverAssistente === 'function' ? serverAssistente() : '';
    if (g && dove) { const r = fetch(dove + '/account/esci', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + g }, body: '{}' }); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { /* niente rete: si svuota lo stesso */ }
  try { await ARCHIVIO.cancellaTutto(); } catch (e) { console.warn('DB cancella:', e); } // da qui niente più salvataggi
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
  try {
    localStorage.clear(); sessionStorage.clear();
  } catch (e) {}
  location.reload();
}

// SALVATAGGIO DIVISO PER ARGOMENTO. Ogni funzione salva solo il suo gruppo di dati.
// dbSalva() le chiama tutte, come faceva prima. Le chiavi nel database non cambiano.

// Lavori: lavori, dati dei clienti (extra), lavori stellati, cose da sistemare, cronometro
function dbSalvaLavori() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'lavori',       valore: JSON.stringify(lavori) },
    { chiave: 'extra',        valore: JSON.stringify(extra) },
    { chiave: 'lavoriStelle', valore: JSON.stringify(LAVORI_STELLE) },
    { chiave: 'daSistemare',  valore: JSON.stringify(daSistemare) },
    { chiave: 'cronometro',   valore: cronometro ? JSON.stringify(cronometro) : '' },
  ]);
}

// Soldi: pagamenti, spese, spese stellate, spese ricorrenti
function dbSalvaSoldi() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'pagamenti',       valore: JSON.stringify(pagamenti) },
    { chiave: 'spese',           valore: JSON.stringify(spese) },
    { chiave: 'speseStelle',     valore: JSON.stringify(SPESE_STELLE) },
    { chiave: 'speseRicorrenti', valore: JSON.stringify(speseRicorrenti) },
  ]);
}

// Note rapide
function dbSalvaNote() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'noteRapide', valore: JSON.stringify(noteRapide) },
    { chiave: '_nrId',      valore: _nrId },
  ]);
}

// Inbox da confermare e storico
function dbSalvaInbox() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'inbox',  valore: JSON.stringify(Object.fromEntries(Object.entries(INBOX_ESEMPI).map(([k, c]) => [k, c.voci]))) },
    { chiave: 'storico', valore: JSON.stringify(STORICO_ESEMPI) },
  ]);
}

// Preventivi e dati del preventivo
function dbSalvaPreventivi() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'preventivi',    valore: JSON.stringify(preventivi) },
    { chiave: 'prevContatore', valore: _prevContatore },
    { chiave: 'prevDati',      valore: prevDati },
  ]);
}

// Impostazioni: dati dell'attività, zona meteo, messaggi di sollecito, durate e costi, banner iniziale
function dbSalvaImpostazioni() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'inizioChiuso',      valore: inizioChiuso },
    { chiave: 'zona',              valore: zonaScelta ? JSON.stringify(zonaMeteo) : '' },
    { chiave: 'datiAttivita',      valore: JSON.stringify(datiAttivita) },
    { chiave: 'sollecito',         valore: JSON.stringify({ firma, messaggi: messaggi.map(({ id, testo }) => ({ id, testo })) }) },
    // (4/12) anche tipi di cliente, tipi di spesa, lavori più comuni, giorni di lavoro, ritardi e colori: prima si perdevano a ogni apertura
    { chiave: 'impostazioniLavoro', valore: JSON.stringify({ DURATE, durataSolita, oreGiornata, COSTI_RAPIDI, costoOrario, arrotondaCrono, contoDopoFatto, DIPENDENTI, conAltri, oreContanoTutti, TIPI, TIPI_SPESA, LAVORI_COMUNI, giorniLavoro, soglie, coloriMiei, notifiche: NOTIFICHE, ultimaCopia, guida: GUIDA, avvisiNascosti: AVVISI_NASCOSTI, vistaCalendario: templateCalendario === 'anno' ? 'mensile' : templateCalendario, meteoAcceso, meteoGelo, meteoVento }) },
  ]);
}

// Salva tutto: chiamata da tutto il resto dell'app
function dbSalva() {
  dbSalvaLavori();
  dbSalvaSoldi();
  dbSalvaNote();
  dbSalvaInbox();
  dbSalvaPreventivi();
  dbSalvaImpostazioni();
}

// (13/12) Nota nata con un promemoria ("ricordami venerdì…"): si vede finché il promemoria non è fatto o eliminato.
// Stanno qui e non in 05b: il numerino si conta anche prima che 05b sia caricato (errore sul telefono del 13/12).
function memoDellaNota(n) { return n && n.memoId != null ? lavori.find(l => l.id === n.memoId && l.memo) || null : null; }
function notaVisibile(n) { if (n.memoId == null) return true; const m = memoDellaNota(n); return !!m && !m.fatto; }
function aggiornaBadgeNote() {
  const n = noteRapide.filter(x => !x.fatta && notaVisibile(x)).length;
  const b = $('nr-badge');
  if (b) { b.textContent = n; b.hidden = n === 0; }
  $('nr-btn')?.classList.toggle('ci-sono', n > 0);
  dbSalva();
}

// (13/12) Il titolo di una nota letto dal contesto, non più dalla prima parola: cosa fare + cliente (se c'è) + di che si tratta.
// "Chiamare Luciano Marin per il preventivo" → "Chiamare Luciano Marin · preventivo"
// "Comprare il filo del decespugliatore" → "Comprare filo decespugliatore"
// "Rossi vuole il preventivo per la siepe" → "Preventivo Rossi Mario · siepe"
const AZIONI_NOTA = [
  [/(^|[^a-zà-ù])(chiama|telefon)/i, 'Chiamare'], [/(^|[^a-zà-ù])(compr|acquist)/i, 'Comprare'],
  [/(^|[^a-zà-ù])(pagar|pagament|saldar|bonific)/i, 'Pagare'], [/(^|[^a-zà-ù])(incassar|riscuoter|farsi pagare)/i, 'Incassare'],
  [/(^|[^a-zà-ù])(ordin)/i, 'Ordinare'], [/(^|[^a-zà-ù])(ritir)/i, 'Ritirare'], [/(^|[^a-zà-ù])(portar|consegn)/i, 'Portare'],
  [/(^|[^a-zà-ù])(passar|andar)/i, 'Passare'], [/(^|[^a-zà-ù])(sopralluog)/i, 'Sopralluogo'],
  [/(^|[^a-zà-ù])(controll|verific)/i, 'Controllare'], [/(^|[^a-zà-ù])(ripar|sistem|aggiust)/i, 'Sistemare'],
  [/(^|[^a-zà-ù])(mandar|inviar|spedir)/i, 'Mandare'], [/(^|[^a-zà-ù])(scriver|messaggi|whatsapp)/i, 'Scrivere'], [/(^|[^a-zà-ù])(prenot)/i, 'Prenotare'],
  [/(^|[^a-zà-ù])(fattur)/i, 'Fattura'], [/(^|[^a-zà-ù])(preventiv)/i, 'Preventivo'], [/(^|[^a-zà-ù])(appuntament)/i, 'Appuntamento'],
];
const STOP_TITOLO = new Set(['devo','devi','deve','ho','hai','ha','che','il','la','lo','le','gli','i','e','o','a','al','alla','ai','di','da','dal','dalla','in','con','su','per','tra','fra','non','si','ci','mi','ti','un','una','uno','dei','delle','degli','del','della','dello','nel','nella','vuole','vogliono','ricordami','ricordarmi','ricorda','poi','anche','perche','perché','quando','sono','essere','fare','fatto','questo','questa','quello','quella','ancora','qualche','molto','tutto','tutti','sempre','oggi','domani','dopodomani','col','coi','hanno','apre','vedere','sapere','dire','detto','chiesto','chiede','dice','bisogna','serve','servono','via','piazza','prendere','dare','mettere','andare','vedere']);
// Il cliente nominato nel testo: il nome tra [ ] messo dall'app, oppure un cliente con tutte le parole del nome nel testo
// (o, se è l'unico, con il cognome / una parola lunga del nome)
function clienteNelTesto(testo) {
  const m = String(testo).match(/^\[([^\]]+)\]/); if (m) return m[1];
  if (typeof clientiConosciuti !== 'function') return '';
  const parole = new Set(paroleTutte(testo));
  const tutti = clientiConosciuti();
  const pieni = tutti.filter(c => { const p = paroleTutte(c.nome).filter(x => x.length >= 3); return p.length && p.every(x => parole.has(x)); });
  if (pieni.length) return pieni.sort((a, b) => b.nome.length - a.nome.length)[0].nome;
  const parziali = tutti.filter(c => paroleTutte(c.nome).some(x => x.length >= 4 && parole.has(x)));
  return parziali.length === 1 ? parziali[0].nome : '';
}
// (13/12, seconda versione) Il titolo dice SEMPRE cosa fare e con chi / che cosa (il soggetto):
// "chiamare marisa" → "Chiamare Marisa"; "fare il preventivo a rossi" → "Preventivo Rossi";
// "comprare il filo del decespugliatore" → "Comprare filo · decespugliatore". Il cliente conosciuto ha il nome intero.
const AZIONI_PERSONA = new Set(['Chiamare', 'Passare', 'Scrivere', 'Mandare', 'Incassare', 'Preventivo', 'Fattura', 'Appuntamento', 'Sopralluogo']);
const AZIONI_NOME = new Set(['Preventivo', 'Fattura', 'Appuntamento', 'Sopralluogo']);   // nomi, non verbi: il soggetto viene dopo "a / per / da"
const PREP_SOGGETTO = new Set(['a', 'al', 'alla', 'allo', 'ai', 'agli', 'alle', 'per', 'da', 'dal', 'dalla', 'dallo', 'dai', 'di', 'del', 'della', 'dello', 'dei', 'con', 'col']);
const ARTICOLI = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'l', 'sig', 'signor', 'signora', 'signori', 'dott']);
const maiuscole = s => s.replace(/(^|\s)([a-zà-ù])/g, (m, a, b) => a + b.toUpperCase());
function generaTitoloAuto(testo) {
  if (!testo) return '';
  const t = String(testo).replace(/^\[[^\]]+\]\s*/, '');
  const cliente = clienteNelTesto(testo);
  // le azioni nell'ordine in cui compaiono nella frase: conta la prima detta
  const azioni = AZIONI_NOTA.map(([re, a]) => [t.search(re), a]).filter(([i]) => i >= 0).sort((x, y) => x[0] - y[0]).map(([, a]) => a);
  const azione = azioni[0] || '';
  const parole = normalizza(t).replace(/[^a-zà-ù0-9\s']/g, ' ').replace(/'/g, ' ').split(/\s+/).filter(Boolean);
  const vuota = p => STOP_TITOLO.has(p) || ARTICOLI.has(p) || PREP_SOGGETTO.has(p) || p.length < 2;
  const eAzione = p => AZIONI_NOTA.some(([re]) => re.test(' ' + p));
  // dove sta l'azione nella frase
  const iAz = azione ? parole.findIndex(p => AZIONI_NOTA.find(([, a]) => a === azione)[0].test(' ' + p)) : -1;
  // Il soggetto: il cliente conosciuto; se no le parole subito dopo l'azione (per i nomi come "preventivo", dopo a/per/da);
  // se dopo non c'è niente, la prima parola che conta prima dell'azione ("rossi vuole il preventivo")
  let soggetto = cliente, sogg = [];
  if (!soggetto) {
    const prendiDa = i => { const r = []; for (; i < parole.length && r.length < 2; i++) { const p = parole[i]; if (ARTICOLI.has(p)) { if (r.length) break; continue; } if (vuota(p) || eAzione(p) || /^\d+$/.test(p)) { if (r.length) break; if (PREP_SOGGETTO.has(p) || STOP_TITOLO.has(p)) continue; break; } r.push(p); } return r; };
    if (iAz >= 0) {
      if (AZIONI_NOME.has(azione)) { const j = parole.findIndex((p, k) => k > iAz && PREP_SOGGETTO.has(p)); if (j > 0) sogg = prendiDa(j + 1); }
      else sogg = prendiDa(iAz + 1);
      if (!sogg.length) sogg = prendiDa(0).filter(p => !eAzione(p)).slice(0, 1);
    } else sogg = prendiDa(0);
    soggetto = sogg.join(' ');
    if (soggetto && (AZIONI_PERSONA.has(azione) || !azione)) soggetto = maiuscole(soggetto);
  }
  // Di che si tratta: la seconda azione e le parole che restano (al massimo 2 in tutto)
  const giaUsate = new Set([...paroleTutte(cliente || ''), ...sogg]);
  const resto = parole.filter(p => !vuota(p) && !giaUsate.has(p) && !eAzione(p) && !/^\d+$/.test(p) && p.length > 2);
  const tema = [...(azioni[1] ? [azioni[1].toLowerCase()] : []), ...resto].filter((p, i, a) => a.indexOf(p) === i).slice(0, azione && soggetto ? 1 : 2).join(' ');
  let titolo;
  if (azione && soggetto) titolo = `${azione} ${soggetto}${tema ? ' · ' + tema : ''}`;
  else if (azione) titolo = `${azione}${tema ? ' ' + tema : ''}`;
  else titolo = `${soggetto}${tema ? ' · ' + tema : ''}` || t.split(/\s+/).slice(0, 3).join(' ');
  titolo = titolo.length > 48 ? titolo.slice(0, 46).trim() + '…' : titolo;
  return titolo.charAt(0).toUpperCase() + titolo.slice(1);
}

// ======== "Salvato": le modifiche si salvano da sole ========
// Regola: le cose nuove hanno il tasto Salva; modificare una cosa che c'è già si salva da solo.
// Quando una modifica si salva compare per un attimo "Salvato" nella testa del foglio (o della zona).
function segnaSalvato(dentro) {
  if (!dentro) return;
  const testa = dentro.querySelector('.f-testa, .q-pop-testa, .testata') || dentro;
  let s = testa.querySelector(':scope > .salvato-spia');
  if (!s) { s = document.createElement('span'); s.className = 'salvato-spia'; s.setAttribute('role', 'status'); s.innerHTML = iconaLinea('ok') + 'Salvato'; testa.appendChild(s); }
  s.classList.remove('vista'); void s.offsetWidth; s.classList.add('vista');
  clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('vista'), 1500);
}
// Zone con data-autosalva (dettaglio lavoro, impostazioni, profilo): ogni campo cambiato o scelta toccata mostra "Salvato"
document.addEventListener('change', e => {
  const z = e.target.closest('[data-autosalva]');
  if (z && !e.target.closest('input[type=file], .pers-scheda')) segnaSalvato(z);   // (19/12 sera) la persona ha la sua spunta grande in cima
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-autosalva] .chip, [data-autosalva] .interruttore, [data-autosalva] .segmenti > button, [data-autosalva] .accenti button, [data-autosalva] .contatore button, [data-autosalva] .contatore-mini button:not(.num)');
  if (b) { const z = b.closest('[data-autosalva]'); setTimeout(() => segnaSalvato(z), 0); }
}, true);   // in cattura: il tasto viene letto prima che la schermata lo ridisegni
