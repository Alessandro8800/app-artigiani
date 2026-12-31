// (24/12) La copia dei dati che sale da sola online, per chi è entrato con l'account.
// I dati restano sul telefono come sempre: online sale solo una copia (la stessa di "Copia dei dati", compressa).
// Regole che non si toccano:
//  - un telefono VUOTO non copre mai una copia piena (lo rifiuta anche il server);
//  - un telefono NUOVO non manda niente finché la persona non ha scelto: rimettere i dati online, o tenere quelli di qui;
//  - rimettendo la copia, i dati che c'erano restano da parte 30 giorni (ARCHIVIO.sostituisciTutto), come per il file.
const COPIA_ONLINE_CHIAVE = 'copia-online';
const COPIA_ONLINE_OGNI_MS = 3 * 60000;   // ogni quanto guardo se è cambiato qualcosa

// Lo stato su questo telefono: { di (email), legata (questo telefono è quello "buono"), impronta, quando, forza }
// Tenuto anche in memoria: dove il telefono non lascia scrivere (navigazione privata) vale almeno finché l'app è aperta
let _statoCopia;
function statoCopiaOnline() {
  if (_statoCopia !== undefined) return _statoCopia || {};
  try { const s = JSON.parse(localStorage.getItem(COPIA_ONLINE_CHIAVE) || 'null'); _statoCopia = s && typeof s === 'object' ? s : null; } catch (e) { _statoCopia = null; }
  return _statoCopia || {};
}
function scriviStatoCopia(s) {
  _statoCopia = s || null;
  try { s ? localStorage.setItem(COPIA_ONLINE_CHIAVE, JSON.stringify(s)) : localStorage.removeItem(COPIA_ONLINE_CHIAVE); } catch (e) { /* niente */ }
  if (s && s.legata && s.di) segnaDatiDi(s.di);
}
// (1/1, controllo generale, scelta del titolare) Con quale account sono saliti online i dati di questo telefono. Resta anche dopo Esci
// (solo un'impronta, non l'email): se poi entra un ALTRO account che online non ha niente, l'app chiede prima "Sono tuoi?".
// Prima i dati di Mario salivano sull'account di Luigi senza nessuna domanda.
const DATI_DI_CHIAVE = 'dati-di';
let _datiDi;
function datiDi() { if (_datiDi === undefined) { try { _datiDi = localStorage.getItem(DATI_DI_CHIAVE) || ''; } catch (e) { _datiDi = ''; } } return _datiDi; }
function segnaDatiDi(email) { _datiDi = improntaTesto(String(email).toLowerCase()); try { localStorage.setItem(DATI_DI_CHIAVE, _datiDi); } catch (e) { /* niente */ } }
const datiDiUnAltro = () => !!datiDi() && dentro() && datiDi() !== improntaTesto(String(ACCOUNT.email || '').toLowerCase());
// Ha risposto "No, non sono miei": la copia online resta ferma finché non lo dice lui (Impostazioni › Account)
const copiaNonMia = () => { const s = statoCopiaOnline(); return dentro() && !!s.nonMiei && s.di === ACCOUNT.email; };
async function chiediSeSonoTuoi() {
  const ok = await chiediConferma({ titolo: 'Su questo telefono ci sono già dei dati', si: 'Sì, sono miei', no: 'No',
    testo: `Sono tuoi? Ci sono ${quantiLavoriEClienti()}, saliti online con un altro account. Sì: salgono nella copia online di ${ACCOUNT.email}. No: restano solo su questo telefono e online non sale niente.` });
  if (!dentro()) return false;
  if (!ok) { scriviStatoCopia({ di: ACCOUNT.email, legata: false, nonMiei: true }); return false; }
  return true;
}
// Dal tasto in Impostazioni › Account: ci ha ripensato
async function mandaDatiDiQui() {
  if (!dentro() || !(await chiediSeSonoTuoi())) { if (typeof disegnaImpostazioni === 'function') disegnaImpostazioni(); return; }
  segnaDatiDi(ACCOUNT.email); scriviStatoCopia({ di: ACCOUNT.email, legata: false }); _guardataAlle = 0;
  await guardaCopiaOnline();   // rifà il giro: online vuoto → manda; online pieno → "Quali dati tengo?"
  if (typeof disegnaImpostazioni === 'function') disegnaImpostazioni();
}
const copiaLegata = () => { const s = statoCopiaOnline(); return dentro() && !!s.legata && s.di === ACCOUNT.email; };

// Un'impronta corta del testo: serve solo a capire se è cambiato qualcosa dall'ultima copia
function improntaTesto(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + ':' + (h >>> 0).toString(36); }
const _b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const _daB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// "gz:" = compressa (quasi tutti i telefoni); "js:" = così com'è, dove la compressione non c'è
async function comprimiCopia(testo) {
  const bytes = new TextEncoder().encode(testo);
  if (typeof CompressionStream === 'function') {
    try { return 'gz:' + _b64(new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())); } catch (e) { /* sotto */ }
  }
  return 'js:' + _b64(bytes);
}
async function apriCopia(dati) {
  const tipo = String(dati).slice(0, 3), bytes = _daB64(String(dati).slice(3));
  if (tipo === 'js:') return new TextDecoder().decode(bytes);
  if (tipo !== 'gz:' || typeof DecompressionStream !== 'function') throw new Error('copia non leggibile');
  return new TextDecoder().decode(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
// Quanto c'è sul telefono. (28/12) "cose" conta TUTTO quello che la persona ha messo: anche i clienti presi dalla rubrica,
// i "mi deve da prima dell'app", le note, i preventivi, le spese. Prima si guardavano solo i lavori: un telefono nuovo
// copriva senza chiedere una copia fatta di soli clienti e preventivi.
const _quanti = v => { try { return Array.isArray(v) ? v.length : 0; } catch (e) { return 0; } };
const contaLocale = () => {
  const veri = lavori.filter(l => l && !l.memo && !l.iniziale), tutti = lavori.filter(l => l && !l.memo);
  let nClienti = new Set([...tutti, ...pagamenti].map(x => x && x.nome).filter(Boolean)).size;
  try { nClienti = Math.max(nClienti, clientiConosciuti().length); } catch (e) { /* vale il conto sopra */ }
  const altro = _quanti(typeof noteRapide !== 'undefined' && noteRapide) + _quanti(typeof preventivi !== 'undefined' && preventivi) + _quanti(typeof spese !== 'undefined' && spese) + _quanti(typeof speseRicorrenti !== 'undefined' && speseRicorrenti);
  return { lavori: veri.length, clienti: nClienti, pagamenti: pagamenti.length, cose: lavori.filter(Boolean).length + pagamenti.length + nClienti + altro };
};
const telefonoVuoto = () => contaLocale().cose === 0;
const chiediServer = (strada, opz = {}) => fetch(serverAssistente() + strada, { ...opz, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ACCOUNT.gettone, ...(opz.headers || {}) } });

// Cosa fare quando si entra, guardando la copia online (info, o null) e il telefono. Senza effetti: si prova da sola.
//  'manda'  → online non c'è niente (o è di questo telefono): questo telefono è quello buono
//  'trovati' → online ci sono dati e qui è vuoto: "Abbiamo trovato i tuoi dati"
//  'scegli' → ci sono dati da tutte e due le parti: decide la persona
function cosaFareConLaCopia(info, dispositivo, vuoto) {
  if (!info) return 'manda';
  if (info.dispositivo && info.dispositivo === dispositivo && !vuoto) return 'manda';   // (31/12, collaudo) stesso telefono ma svuotato: si propone di rimettere la copia
  // vuota davvero solo se lo dice il conto di tutte le cose; una copia vecchia, senza quel conto, si tratta come piena
  if (info.cose != null && info.lavori + info.clienti + info.cose === 0) return 'manda';
  return vuoto ? 'trovati' : 'scegli';
}
const quandoCopia = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const oggi = d.toDateString() === new Date().toDateString();
  return (oggi ? 'oggi' : 'il ' + d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })) + ' alle ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };

// Manda la copia, se è cambiato qualcosa. Restituisce 'mandata' | 'uguale' | 'no' | il motivo del rifiuto
let _copiaInCorso = false;
async function mandaCopiaOnline({ forza = false } = {}) {
  if (!dentro() || _copiaInCorso || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'no';
  if (typeof _senzaArchivio !== 'undefined' && _senzaArchivio) return 'no';   // (1/1) archivio non aperto: quello che c'è in memoria non è l'archivio vero
  const s = statoCopiaOnline();
  if (!forza && !copiaLegata()) return 'no';
  _copiaInCorso = true;
  try {
    const tutta = await datiDellaCopia(); if (_copiaIncompleta) return 'no';   // (30/12) database non letto: non si copre la copia buona
    const d = copiaPerOnline(tutta), testo = JSON.stringify(d);
    const impronta = improntaTesto(JSON.stringify({ ...d, salvato: '' }));
    if (!forza && !s.forza && impronta === s.impronta) return 'uguale';
    const c = contaLocale();
    // "forza" (questo telefono prende il posto dell'altro) mai con un telefono vuoto
    const r = await chiediServer('/account/copia', { method: 'POST', body: JSON.stringify({ seme: semeDati(), dati: await comprimiCopia(testo), lavori: c.lavori, clienti: c.clienti, cose: c.cose, dispositivo: dispositivoAssistente(), forza: (forza || !!s.forza) && c.cose > 0 }) });
    if (r.ok) { scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta, quando: new Date().toISOString() }); return 'mandata'; }
    const motivo = (await r.json().catch(() => ({}))).motivo || 'errore';
    if (r.status === 401 && motivo === 'non_entrato') { if (typeof accountScaduto === 'function') accountScaduto(); return motivo; }   // entrato da un altro telefono: si dice subito
    if (motivo === 'altro_telefono') { scriviStatoCopia({ ...s, legata: false }); guardaCopiaOnline(); }   // un altro telefono ha preso il posto: si richiede
    // (28/12) La copia non è salita: si ricorda da quando e perché, per dirlo (prima restava a schermo la data vecchia, come se andasse tutto bene)
    else if (motivo !== 'telefono_vuoto') { scriviStatoCopia({ ...s, fermaDal: s.fermaDal || new Date().toISOString(), fermaPerche: motivo }); avvisaCopiaFerma(); }
    return motivo;
  } catch (e) {
    // (1/1, controllo generale) La richiesta non è arrivata al server (rete che cade a metà, server irraggiungibile) col telefono in rete:
    // si ricorda da quando, come per gli errori del server. Prima non restava scritto niente, per quanto tempo passasse.
    try { const ora = statoCopiaOnline(); if (copiaLegata() && !ora.fermaDal) scriviStatoCopia({ ...ora, fermaDal: new Date().toISOString(), fermaPerche: 'rete' }); avvisaCopiaFerma(); } catch (x) { /* niente */ }
    return 'no';
  }
  finally { _copiaInCorso = false; }
}

// La guida della prima volta aspetta finché: c'è la schermata Entra, si sta guardando la copia online (o c'è la sua domanda
// a schermo), o i dati sono appena stati rimessi e l'app sta per riaprirsi.
let _copiaRimessa = false;
const guidaDeveAspettare = () => { const e = $('entra'); return !!(e && !e.hidden) || _guardaInCorso || _copiaRimessa; };

// Scarica la copia online e la mette al posto dei dati del telefono (che restano da parte). Poi l'app si riapre.
// quale = 'altra': la copia dell'altro telefono, quella messa da parte scegliendo "quelli di questo telefono".
async function rimettiCopiaOnline(quale = '') {
  // (28/12) dove il telefono non lascia salvare non si rimette niente: prima diceva "Dati rimessi" e poi copriva la copia col vuoto
  if (!ARCHIVIO.aperto()) { avvisa('Su questo telefono non riesco a salvare i dati: non ho rimesso niente'); return false; }
  // (1/1, controllo generale) Tre casi, tre frasi: non c'è campo; il server non la dà; la copia è arrivata ma non si apre.
  // Prima per tutti e tre si dava la colpa al campo.
  let d, c;
  try {
    const r = await chiediServer('/account/copia' + (quale === 'altra' ? '?quale=altra' : ''));
    c = r.ok ? (await r.json()).copia : null;
  } catch (e) { avvisa('Non riesco a scaricare la copia: riprova quando c’è campo'); return false; }
  if (!c || !c.dati) { avvisa('Non trovo la copia online: riprova tra poco'); return false; }
  try { d = JSON.parse(await apriCopia(c.dati)); }
  catch (e) { avvisa('La copia online è rovinata e non si apre: non ho cambiato niente. Scrivici da Segnala un problema'); return false; }
  const guasto = controllaCopia(d);
  if (guasto || !Array.isArray(d.archivio) || !d.archivio.some(r => r && r.chiave === 'lavori')) { avvisa(`La copia online ${guasto || 'non è completa'}: non ho cambiato niente`); return false; }
  _copiaRimessa = true;
  try { await ARCHIVIO.sostituisciTutto(ripulisciArchivio(d.archivio.filter(r => r && typeof r.chiave === 'string'))); }   // (1/1) coi campi "di forma" ripuliti
  catch (e) { _copiaRimessa = false; avvisa('Non sono riuscito a rimettere la copia (forse il telefono è pieno): non ho cambiato niente'); return false; }
  scriviAltraCopia(null);
  // Da adesso questo telefono è quello buono: alla prossima copia prende il posto dell'altro
  scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta: '', quando: '', forza: true });
  avvisa(`Dati rimessi: ${d.lavori.filter(l => l && !l.memo).length} lavori. L’app si riapre…`);
  setTimeout(() => location.reload(), 1200);
  return true;
}

// Appena entrati (e a ogni apertura finché non è deciso): c'è già una copia online di un altro telefono?
// (28/12 sera) Si guarda anche da un telefono GIÀ collegato (al massimo ogni 10 minuti): se nel frattempo la copia buona è arrivata
// da un altro telefono, questo se ne accorge subito e chiede. Prima lo scopriva solo al primo dato cambiato: entravi, e non succedeva niente.
let _guardaInCorso = false, _guardataAlle = 0;
async function guardaCopiaOnline() {
  if (!dentro() || _guardaInCorso) return;
  if (copiaLegata() && Date.now() - _guardataAlle < 600000) return;
  _guardaInCorso = true; _guardataAlle = Date.now();
  try {
    let info;
    try { const r = await chiediServer('/account/copia?solo=info'); if (r.status === 401 && typeof accountScaduto === 'function') return accountScaduto(); if (!r.ok) return; info = (await r.json()).copia; } catch (e) { return; }
    if (copiaLegata()) {
      // (1/1, controllo generale) …ma se questo telefono è stato SVUOTATO (memoria del sito cancellata) e online ci sono i suoi dati, si propone
      // di rimetterli: prima da "collegato" non si chiedeva niente e il primo lavoro segnato copriva la copia buona.
      const svuotato = info && telefonoVuoto() && !(info.cose != null && info.lavori + info.clienti + info.cose === 0);
      if (!svuotato && (!info || !info.dispositivo || info.dispositivo === dispositivoAssistente())) return;   // la copia online è ancora la sua: tutto a posto
      if (svuotato && info.dispositivo === dispositivoAssistente()) {
        const dc = `${info.lavori} ${info.lavori === 1 ? 'lavoro' : 'lavori'}, ${info.clienti} ${info.clienti === 1 ? 'cliente' : 'clienti'}, ultima copia ${quandoCopia(info.quando)}`;
        const ok = await chiediConferma({ titolo: 'Abbiamo trovato i tuoi dati', testo: `Online c’è la tua copia: ${dc}. La rimetto su questo telefono?`, si: 'Rimetti tutto qui', no: 'Non ora' });
        if (ok) await rimettiCopiaOnline();
        return;
      }
      scriviStatoCopia({ ...statoCopiaOnline(), legata: false });   // un altro telefono ha preso il posto: si chiede
    }
    const fare = cosaFareConLaCopia(info, dispositivoAssistente(), telefonoVuoto());
    const lega = async () => { scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta: '', quando: '', forza: true }); await mandaCopiaOnline(); };
    if (copiaNonMia()) return;   // (1/1) ha detto che i dati di questo telefono non sono suoi: niente sale finché non lo dice lui
    // (1/1) dati saliti con un altro account, e questo online non ha niente: prima si chiede
    if (fare === 'manda' && !telefonoVuoto() && datiDiUnAltro() && !(await chiediSeSonoTuoi())) return;
    if (fare === 'manda') return lega();
    const dentroCopia = `${info.lavori} ${info.lavori === 1 ? 'lavoro' : 'lavori'}, ${info.clienti} ${info.clienti === 1 ? 'cliente' : 'clienti'}, ultima copia ${quandoCopia(info.quando)}`;
    if (fare === 'trovati') {
      const ok = await chiediConferma({ titolo: 'Abbiamo trovato i tuoi dati', testo: `Online c’è la tua copia: ${dentroCopia}. La rimetto su questo telefono?`, si: 'Rimetti tutto qui', no: 'Non ora' });
      if (ok) await rimettiCopiaOnline();
      return;
    }
    const qui = contaLocale();
    const scelta = await chiediSceltaTra({ titolo: 'Quali dati tengo?', testo: 'Ci sono dati sia online sia su questo telefono. Quelli che non scegli restano da parte per 30 giorni: li riprendi da Impostazioni.',
      scelte: [{ valore: 'online', testo: 'Quelli online', sotto: dentroCopia }, { valore: 'qui', testo: 'Quelli di questo telefono', sotto: `${qui.lavori} ${qui.lavori === 1 ? 'lavoro' : 'lavori'}, ${qui.clienti} ${qui.clienti === 1 ? 'cliente' : 'clienti'}` }], no: 'Decido dopo' });
    if (scelta === 'online') await rimettiCopiaOnline();
    else if (scelta === 'qui') { await lega(); scriviAltraCopia({ di: ACCOUNT.email, dentro: dentroCopia, fino: Date.now() + 30 * 86400000 }); }
  } finally { _guardaInCorso = false; }
}

// ---------- (28/12) La copia dell'altro telefono, messa da parte per 30 giorni ----------
const ALTRA_COPIA_CHIAVE = 'copia-altra';
// Tenuta anche in memoria, come lo stato della copia: vale almeno finché l'app è aperta
let _altraCopia;
function altraCopia() {
  if (_altraCopia === undefined) { try { _altraCopia = JSON.parse(localStorage.getItem(ALTRA_COPIA_CHIAVE) || 'null'); } catch (e) { _altraCopia = null; } }
  const a = _altraCopia;
  return a && typeof a === 'object' && dentro() && a.di === ACCOUNT.email && a.fino > Date.now() ? a : null;
}
function scriviAltraCopia(a) { _altraCopia = a || null; try { a ? localStorage.setItem(ALTRA_COPIA_CHIAVE, JSON.stringify(a)) : localStorage.removeItem(ALTRA_COPIA_CHIAVE); } catch (e) { /* niente */ } }
async function riprendiAltraCopia() {
  const a = altraCopia();
  if (!a) return;
  const ok = await chiediConferma({ titolo: 'Riprendere i dati dell’altro telefono?', testo: `Rimetto qui la copia che era online: ${a.dentro}. I dati che ci sono adesso su questo telefono restano da parte per 30 giorni.`, si: 'Sì, riprendili' });
  if (ok) await rimettiCopiaOnline('altra');
}

// ---------- (28/12) La copia online più leggera, e l'avviso quando non sale ----------
// Online non sale la foto grande del logo (serve solo a ritagliarlo di nuovo) e il Profilo non viene ripetuto due volte:
// con una foto vera come logo la copia superava il limite e si fermava dal primo giorno, in silenzio.
function copiaPerOnline(d) {
  const senzaGrande = a => { if (!a || typeof a !== 'object') return a; const { logoOrig, ...resto } = a; return resto; };
  const archivio = (d.archivio || []).map(r => {
    if (!r || r.chiave !== 'datiAttivita') return r;
    try { const testo = typeof r.valore === 'string'; return { ...r, valore: testo ? JSON.stringify(senzaGrande(JSON.parse(r.valore))) : senzaGrande(r.valore) }; } catch (e) { return r; }
  });
  const { logo, logoOrig, ...attivita } = (d.impostazioni && d.impostazioni.datiAttivita) || {};
  return { ...d, archivio, impostazioni: { ...d.impostazioni, datiAttivita: attivita } };
}
const COPIA_FERMA_PERCHE = { copia_grande: 'è diventata troppo grande. Scrivici: la sistemiamo', errore: 'il server non la prende. Riprovo da solo', rete: 'non riesco a raggiungere il server. Riprovo da solo' };
// Cosa dire in Impostazioni: null se la copia sale regolare
function copiaFerma() {
  const s = statoCopiaOnline();
  if (!copiaLegata() || !s.fermaDal) return null;
  const d = new Date(s.fermaDal);
  if (s.fermaPerche === 'rete' && !(Date.now() - d.getTime() >= 2 * 86400000)) return null;   // (1/1) un momento senza rete non è "ferma": si dice dopo due giorni
  return { dal: isNaN(d) ? '' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }), perche: COPIA_FERMA_PERCHE[s.fermaPerche] || COPIA_FERMA_PERCHE.errore, grande: s.fermaPerche === 'copia_grande' };
}
// L'avviso a schermo: subito se è troppo grande, dopo due giorni negli altri casi; al massimo una volta al giorno
function avvisaCopiaFerma() {
  const s = statoCopiaOnline(), f = copiaFerma();
  if (!f) return;
  const giorni = (Date.now() - new Date(s.fermaDal).getTime()) / 86400000, oggi = new Date().toDateString();
  if ((!f.grande && giorni < 2) || s.fermaDetto === oggi) return;
  scriviStatoCopia({ ...s, fermaDetto: oggi });
  avvisa(`La copia online dei tuoi dati è ferma dal ${f.dal}: ${f.perche}. I dati sul telefono sono al sicuro.`);
}

// ---------- (28/12) Il trasloco dall'indirizzo vecchio (github.io) a dimmelo.app ----------
// Sull'indirizzo vecchio, appena la copia è online e aggiornata, l'app lo dice e porta a dimmelo.app: lì si entra con lo
// stesso Google e compare "Abbiamo trovato i tuoi dati". Una volta per apertura.
let _spostamentoDetto = false;
async function avvisaSpostamento() {
  if (!INDIRIZZO_VECCHIO || !dentro() || _spostamentoDetto || !copiaLegata() || telefonoVuoto()) return false;
  const esito = await mandaCopiaOnline();   // l'ultima modifica deve essere online, non la copia di tre minuti fa
  if (esito !== 'mandata' && esito !== 'uguale') return false;
  _spostamentoDetto = true;
  const c = contaLocale();
  const ok = await chiediConferma({ titolo: 'Ci siamo spostati su dimmelo.app', si: 'Apri dimmelo.app', no: 'Dopo',
    testo: `I tuoi dati sono al sicuro online: ${c.lavori} ${c.lavori === 1 ? 'lavoro' : 'lavori'}, ${c.clienti} ${c.clienti === 1 ? 'cliente' : 'clienti'}. Ora apri dimmelo.app, installa l’app ed entra con lo stesso account Google: ritrovi tutto. Poi togli questa app vecchia dal telefono.` });
  if (ok) window.open('https://dimmelo.app/scarica/', '_blank', 'noopener');
  return true;
}

// Elimina l'account e tutto quello che c'è online. I dati sul telefono restano.
let _eliminaInCorso = false;
// "35 lavori e 367 clienti": quello che c'è su questo telefono, detto a parole
function quantiLavoriEClienti() {
  const l = (typeof lavori !== 'undefined' ? lavori : []).filter(x => !x.memo).length, c = (typeof clienti !== 'undefined' ? clienti : []).length;
  return `${l} ${l === 1 ? 'lavoro' : 'lavori'} e ${c} ${c === 1 ? 'cliente' : 'clienti'}`;
}
async function eliminaAccount() {
  if (_eliminaInCorso) return;
  // (30/12, scelta del titolare) L'app chiede cosa togliere. Prima toglieva solo l'online: chi rientrava ritrovava tutto e pensava "non ha cancellato niente".
  const cosa = await chiediSceltaTra({ titolo: 'Cosa elimino?', testo: 'L’account e la copia online si cancellano in tutti e due i casi. Se paghi con carta, l’abbonamento si ferma subito.', scelte: [
    { valore: 'account', testo: 'Solo l’account', sotto: 'I lavori restano su questo telefono' },
    { valore: 'tutto', testo: 'Account e lavori', sotto: 'Cancello anche questo telefono' }] });
  if (!cosa) return;
  // Cancellare il telefono non si annulla: una domanda in più, col numero di quello che sparisce
  if (cosa === 'tutto' && !(await chiediConferma({ titolo: 'Cancello tutto?', testo: `Spariscono da questo telefono ${quantiLavoriEClienti()}, con i conti e le spese. Non si può tornare indietro.`, si: 'Sì, cancella tutto', pericolo: true }))) return;
  if (_eliminaInCorso) return;
  // (30/12) Con un abbonamento il server chiude prima Stripe: ci vogliono alcuni secondi. Senza un segnale sembrava un tocco a vuoto.
  _eliminaInCorso = true; avvisa('Elimino l’account…');
  let r = null;
  try { r = await chiediServer('/account/elimina', { method: 'POST', body: '{}' }); } catch (e) { /* sotto */ }
  _eliminaInCorso = false;
  if (!r || !r.ok) { avvisa(r && r.status === 502 ? 'Non riesco a fermare l’abbonamento: riprova tra poco' : 'Non ci sono riuscito: riprova quando c’è campo'); return; }
  salvaAccount(null); scriviStatoCopia(null); scriviAltraCopia(null);
  if (typeof disegnaImpostazioni === 'function') disegnaImpostazioni();
  if (cosa === 'tutto') return ricominciaDaZero();   // svuota il telefono e riapre l'app come nuova
  avvisa('Account eliminato');
  // si vede subito che è successo: la schermata Entra, come a chi apre l'app la prima volta
  if (typeof apriEntra === 'function') apriEntra('Account eliminato. I lavori su questo telefono sono ancora qui.');
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('[data-elimina-account]')) eliminaAccount(); if (e.target && e.target.closest && e.target.closest('[data-riprendi-altra]')) riprendiAltraCopia(); if (e.target && e.target.closest && e.target.closest('[data-dati-miei]')) mandaDatiDiQui(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mandaCopiaOnline(); else guardaCopiaOnline(); });
  setInterval(() => { mandaCopiaOnline(); }, COPIA_ONLINE_OGNI_MS);
  setTimeout(() => { guardaCopiaOnline().then(() => mandaCopiaOnline()).then(() => avvisaSpostamento()); }, 4000);   // all'apertura, dopo che i dati sono stati letti
}
