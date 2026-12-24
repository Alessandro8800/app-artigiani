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
// Quanto c'è sul telefono, contato come nella copia. I lavori di esempio non contano.
const contaLocale = () => {
  const veri = lavori.filter(l => l && !l.memo && !l.iniziale);
  return { lavori: veri.length, clienti: new Set([...veri, ...pagamenti].map(x => x && x.nome).filter(Boolean)).size, pagamenti: pagamenti.length };
};
const telefonoVuoto = () => { const c = contaLocale(); return c.lavori + c.pagamenti === 0; };
const chiediServer = (strada, opz = {}) => fetch(serverAssistente() + strada, { ...opz, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ACCOUNT.gettone, ...(opz.headers || {}) } });

// Cosa fare quando si entra, guardando la copia online (info, o null) e il telefono. Senza effetti: si prova da sola.
//  'manda'  → online non c'è niente (o è di questo telefono): questo telefono è quello buono
//  'trovati' → online ci sono dati e qui è vuoto: "Abbiamo trovato i tuoi dati"
//  'scegli' → ci sono dati da tutte e due le parti: decide la persona
function cosaFareConLaCopia(info, dispositivo, vuoto) {
  if (!info || info.lavori + info.clienti === 0) return 'manda';
  if (info.dispositivo && info.dispositivo === dispositivo) return 'manda';
  return vuoto ? 'trovati' : 'scegli';
}
const quandoCopia = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const oggi = d.toDateString() === new Date().toDateString();
  return (oggi ? 'oggi' : 'il ' + d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })) + ' alle ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };

// Manda la copia, se è cambiato qualcosa. Restituisce 'mandata' | 'uguale' | 'no' | il motivo del rifiuto
let _copiaInCorso = false;
async function mandaCopiaOnline({ forza = false } = {}) {
  if (!dentro() || _copiaInCorso || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'no';
  const s = statoCopiaOnline();
  if (!forza && !copiaLegata()) return 'no';
  _copiaInCorso = true;
  try {
    const d = await datiDellaCopia(), testo = JSON.stringify(d);
    const impronta = improntaTesto(JSON.stringify({ ...d, salvato: '' }));
    if (!forza && !s.forza && impronta === s.impronta) return 'uguale';
    const c = contaLocale();
    const r = await chiediServer('/account/copia', { method: 'POST', body: JSON.stringify({ dati: await comprimiCopia(testo), lavori: c.lavori, clienti: c.clienti, dispositivo: dispositivoAssistente(), forza: forza || !!s.forza }) });
    if (r.ok) { scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta, quando: new Date().toISOString() }); return 'mandata'; }
    const motivo = (await r.json().catch(() => ({}))).motivo || 'errore';
    if (motivo === 'altro_telefono') { scriviStatoCopia({ ...s, legata: false }); guardaCopiaOnline(); }   // un altro telefono ha preso il posto: si richiede
    return motivo;
  } catch (e) { return 'no'; }
  finally { _copiaInCorso = false; }
}

// La guida della prima volta aspetta finché: c'è la schermata Entra, si sta guardando la copia online (o c'è la sua domanda
// a schermo), o i dati sono appena stati rimessi e l'app sta per riaprirsi.
let _copiaRimessa = false;
const guidaDeveAspettare = () => { const e = $('entra'); return !!(e && !e.hidden) || _guardaInCorso || _copiaRimessa; };

// Scarica la copia online e la mette al posto dei dati del telefono (che restano da parte). Poi l'app si riapre.
async function rimettiCopiaOnline() {
  let d;
  try {
    const r = await chiediServer('/account/copia');
    const c = r.ok ? (await r.json()).copia : null;
    if (!c || !c.dati) throw new Error('niente copia');
    d = JSON.parse(await apriCopia(c.dati));
  } catch (e) { avvisa('Non riesco a scaricare la copia: riprova quando c’è campo'); return false; }
  const guasto = controllaCopia(d);
  if (guasto || !Array.isArray(d.archivio) || !d.archivio.some(r => r && r.chiave === 'lavori')) { avvisa(`La copia online ${guasto || 'non è completa'}: non ho cambiato niente`); return false; }
  _copiaRimessa = true;
  await ARCHIVIO.sostituisciTutto(d.archivio.filter(r => r && typeof r.chiave === 'string'));
  // Da adesso questo telefono è quello buono: alla prossima copia prende il posto dell'altro
  scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta: '', quando: '', forza: true });
  avvisa(`Dati rimessi: ${d.lavori.filter(l => l && !l.memo).length} lavori. L’app si riapre…`);
  setTimeout(() => location.reload(), 1200);
  return true;
}

// Appena entrati (e a ogni apertura finché non è deciso): c'è già una copia online di un altro telefono?
let _guardaInCorso = false;
async function guardaCopiaOnline() {
  if (!dentro() || copiaLegata() || _guardaInCorso) return;
  _guardaInCorso = true;
  try {
    let info;
    try { const r = await chiediServer('/account/copia?solo=info'); if (!r.ok) return; info = (await r.json()).copia; } catch (e) { return; }
    const fare = cosaFareConLaCopia(info, dispositivoAssistente(), telefonoVuoto());
    const lega = async () => { scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta: '', quando: '', forza: true }); await mandaCopiaOnline(); };
    if (fare === 'manda') return lega();
    const dentroCopia = `${info.lavori} ${info.lavori === 1 ? 'lavoro' : 'lavori'}, ${info.clienti} ${info.clienti === 1 ? 'cliente' : 'clienti'}, ultima copia ${quandoCopia(info.quando)}`;
    if (fare === 'trovati') {
      const ok = await chiediConferma({ titolo: 'Abbiamo trovato i tuoi dati', testo: `Online c’è la tua copia: ${dentroCopia}. La rimetto su questo telefono?`, si: 'Rimetti tutto qui', no: 'Non ora' });
      if (ok) await rimettiCopiaOnline();
      return;
    }
    const qui = contaLocale();
    const scelta = await chiediSceltaTra({ titolo: 'Quali dati tengo?', testo: 'Ci sono dati sia online sia su questo telefono. Quelli che non scegli restano da parte, non si perdono subito.',
      scelte: [{ valore: 'online', testo: 'Quelli online', sotto: dentroCopia }, { valore: 'qui', testo: 'Quelli di questo telefono', sotto: `${qui.lavori} ${qui.lavori === 1 ? 'lavoro' : 'lavori'}, ${qui.clienti} ${qui.clienti === 1 ? 'cliente' : 'clienti'}` }], no: 'Decido dopo' });
    if (scelta === 'online') await rimettiCopiaOnline();
    else if (scelta === 'qui') await lega();
  } finally { _guardaInCorso = false; }
}

// Elimina l'account e tutto quello che c'è online. I dati sul telefono restano.
async function eliminaAccount() {
  const ok = await chiediConferma({ titolo: 'Eliminare l’account?', testo: 'Cancello il tuo account e la copia online dei dati. Quello che c’è su questo telefono resta, ma Parla si spegne finché non rientri.', si: 'Sì, elimina', pericolo: true });
  if (!ok) return;
  let r = null;
  try { r = await chiediServer('/account/elimina', { method: 'POST', body: '{}' }); } catch (e) { /* sotto */ }
  if (!r || !r.ok) { avvisa('Non ci sono riuscito: riprova quando c’è campo'); return; }
  salvaAccount(null); scriviStatoCopia(null);
  if (typeof disegnaImpostazioni === 'function') disegnaImpostazioni();
  avvisa('Account eliminato');
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('[data-elimina-account]')) eliminaAccount(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mandaCopiaOnline(); else guardaCopiaOnline(); });
  setInterval(() => { mandaCopiaOnline(); }, COPIA_ONLINE_OGNI_MS);
  setTimeout(() => { guardaCopiaOnline().then(() => mandaCopiaOnline()); }, 4000);   // all'apertura, dopo che i dati sono stati letti
}
