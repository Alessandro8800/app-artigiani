// Parte 05 di 11: salvataggio e note rapide
// Qui dentro: Salvataggio dei dati sul telefono (Dexie / IndexedDB) e note rapide.

// ===== PERSISTENZA LOCALE (Dexie/IndexedDB) =====
let _dbPronto = false;
let _dexie = null;
let inizioChiuso = false; // l'utente ha chiuso con la X il banner "Inizia da qui" (resta in Impostazioni → Per iniziare)
// Cronometro del lavoro in corso (uno alla volta): { lavoroId, nome, cosa, inizio, pause:[{da,a}], ultimoAccesso, chiedi }
let cronometro = null;

async function dbInizia() {
  if (_dexie) return;
  try {
    _dexie = new Dexie('artigiani-app');
    _dexie.version(1).stores({ stato: 'chiave' });
    await _dexie.open();
    if (navigator.storage?.persist) navigator.storage.persist();
  } catch (e) { console.warn('DB non disponibile:', e); }
}

async function dbCarica() {
  if (!_dexie) return;
  try {
    const r = await _dexie.stato.bulkGet(['lavori','pagamenti','extra','noteRapide','_nrId','prevDati','inizioChiuso','inbox','storico','spese','daSistemare','zona','cronometro','lavoriStelle','speseStelle','speseRicorrenti','datiAttivita','preventivi','prevContatore','sollecito', 'impostazioniLavoro']);
    if (r[12] && r[12].valore) cronometro = JSON.parse(r[12].valore);
    if (r[6]) inizioChiuso = !!r[6].valore;
    if (r[11] && r[11].valore) { const z = JSON.parse(r[11].valore); zonaMeteo = { nome: z.nome, lat: +z.lat, lon: +z.lon, dettaglio: z.dettaglio || '' }; zonaScelta = true; }
    if (r[13] && r[13].valore) LAVORI_STELLE.splice(0, Infinity, ...JSON.parse(r[13].valore));
    if (r[14] && r[14].valore) SPESE_STELLE.splice(0, Infinity, ...JSON.parse(r[14].valore));
    if (r[15] && r[15].valore) speseRicorrenti.splice(0, Infinity, ...JSON.parse(r[15].valore));
    if (r[16] && r[16].valore) Object.assign(datiAttivita, JSON.parse(r[16].valore));
    if (!Array.isArray(datiAttivita.iva)) datiAttivita.iva = [+(datiAttivita.iva) || 0]; // migrazione da stringa a array
    if (typeof datiAttivita.tasse === 'number') tasse = datiAttivita.tasse;   // (24/11) le tasse ora si salvano con i dati dell'attività
    if (r[19] && r[19].valore) {
      const s = JSON.parse(r[19].valore);
      if (s.firma !== undefined) firma = s.firma;
      if (Array.isArray(s.messaggi)) messaggi.splice(0, 2, ...s.messaggi.slice(0, 2).map((m, i) => ({ nome: MESSAGGI_DEFAULT[i].nome, testo: m.testo || MESSAGGI_DEFAULT[i].testo })));
      else if (s.modelloSollecito) messaggi[0].testo = s.modelloSollecito;  // migrazione dai vecchi dati
      if (typeof s.messaggioAttivoIdx === 'number') messaggioAttivoIdx = s.messaggioAttivoIdx === 1 ? 1 : 0;
    }
    if (!firma && datiAttivita.nome) firma = datiAttivita.nome;   // pre-compila firma dal nome se non è mai stata impostata
    if (r[17] && r[17].valore) preventivi.splice(0, Infinity, ...JSON.parse(r[17].valore));
    if (r[18] && r[18].valore) _prevContatore = r[18].valore;
    // Inbox da confermare, storico, spese e note da sistemare: restano anche chiudendo l'app
    if (r[7]) { const ib = JSON.parse(r[7].valore); for (const k of Object.keys(INBOX_ESEMPI)) INBOX_ESEMPI[k].voci.splice(0, Infinity, ...(ib[k] || [])); }
    if (r[8]) { const st = JSON.parse(r[8].valore); for (const k of Object.keys(STORICO_ESEMPI)) STORICO_ESEMPI[k].splice(0, Infinity, ...(st[k] || [])); }
    if (r[9]) spese.splice(0, Infinity, ...JSON.parse(r[9].valore));
    if (r[10]) daSistemare.splice(0, Infinity, ...JSON.parse(r[10].valore));
    // Durate, ore della giornata, costi rapidi e costo all'ora (impostati in Impostazioni)
    if (r[20] && r[20].valore) {
      const s = JSON.parse(r[20].valore);
      if (Array.isArray(s.DURATE)) DURATE.splice(0, Infinity, ...s.DURATE);
      if (typeof s.durataSolita === 'number') durataSolita = s.durataSolita;
      if (typeof s.oreGiornata === 'number') oreGiornata = s.oreGiornata;
      if (Array.isArray(s.COSTI_RAPIDI)) COSTI_RAPIDI.splice(0, Infinity, ...s.COSTI_RAPIDI);
      if (typeof s.costoOrario === 'number') costoOrario = s.costoOrario;
    }
    if (!r[0]) return; // prima volta: array già vuoti, niente da caricare
    if (r[0]) lavori.splice(0, Infinity, ...JSON.parse(r[0].valore));
    if (r[1]) pagamenti.splice(0, Infinity, ...JSON.parse(r[1].valore));
    if (r[2]) { Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, JSON.parse(r[2].valore)); }
    if (r[3]) noteRapide.splice(0, Infinity, ...JSON.parse(r[3].valore));
    if (r[4]) _nrId = r[4].valore;
    if (r[5] && r[5].valore != null) prevDati = r[5].valore;
  } catch (e) { console.warn('DB carica:', e); }
}

// "Ricomincia da zero": cancella il database del telefono, la memoria dell'app (cache e service worker)
// e i dati del browser, poi ricarica. Resta solo la chiave dell'assistente vocale.
async function ricominciaDaZero() {
  _dbPronto = false; // da qui niente più salvataggi
  try { if (_dexie) { _dexie.close(); await Dexie.delete('artigiani-app'); } } catch (e) { console.warn('DB cancella:', e); }
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
  try {
    const chiave = localStorage.getItem('anthropic_key');
    localStorage.clear(); sessionStorage.clear();
    if (chiave) localStorage.setItem('anthropic_key', chiave);
  } catch (e) {}
  location.reload();
}

// SALVATAGGIO DIVISO PER ARGOMENTO. Ogni funzione salva solo il suo gruppo di dati.
// dbSalva() le chiama tutte, come faceva prima. Le chiavi nel database non cambiano.
function _dbPuoSalvare() { return !!_dexie && _dbPronto; }
function _scriviNelDb(righe) {
  try { _dexie.stato.bulkPut(righe); } catch (e) { console.warn('DB salva:', e); }
}

// Lavori: lavori, dati dei clienti (extra), lavori stellati, cose da sistemare, cronometro
function dbSalvaLavori() {
  if (!_dbPuoSalvare()) return;
  _scriviNelDb([
    { chiave: 'lavori',       valore: JSON.stringify(lavori) },
    { chiave: 'extra',        valore: JSON.stringify(extra) },
    { chiave: 'lavoriStelle', valore: JSON.stringify(LAVORI_STELLE) },
    { chiave: 'daSistemare',  valore: JSON.stringify(daSistemare) },
    { chiave: 'cronometro',   valore: cronometro ? JSON.stringify(cronometro) : '' },
  ]);
}

// Soldi: pagamenti, spese, spese stellate, spese ricorrenti
function dbSalvaSoldi() {
  if (!_dbPuoSalvare()) return;
  _scriviNelDb([
    { chiave: 'pagamenti',       valore: JSON.stringify(pagamenti) },
    { chiave: 'spese',           valore: JSON.stringify(spese) },
    { chiave: 'speseStelle',     valore: JSON.stringify(SPESE_STELLE) },
    { chiave: 'speseRicorrenti', valore: JSON.stringify(speseRicorrenti) },
  ]);
}

// Note rapide
function dbSalvaNote() {
  if (!_dbPuoSalvare()) return;
  _scriviNelDb([
    { chiave: 'noteRapide', valore: JSON.stringify(noteRapide) },
    { chiave: '_nrId',      valore: _nrId },
  ]);
}

// Inbox da confermare e storico
function dbSalvaInbox() {
  if (!_dbPuoSalvare()) return;
  _scriviNelDb([
    { chiave: 'inbox',  valore: JSON.stringify(Object.fromEntries(Object.entries(INBOX_ESEMPI).map(([k, c]) => [k, c.voci]))) },
    { chiave: 'storico', valore: JSON.stringify(STORICO_ESEMPI) },
  ]);
}

// Preventivi e dati del preventivo
function dbSalvaPreventivi() {
  if (!_dbPuoSalvare()) return;
  _scriviNelDb([
    { chiave: 'preventivi',    valore: JSON.stringify(preventivi) },
    { chiave: 'prevContatore', valore: _prevContatore },
    { chiave: 'prevDati',      valore: prevDati },
  ]);
}

// Impostazioni: dati dell'attività, zona meteo, messaggi di sollecito, durate e costi, banner iniziale
function dbSalvaImpostazioni() {
  if (!_dbPuoSalvare()) return;
  _scriviNelDb([
    { chiave: 'inizioChiuso',      valore: inizioChiuso },
    { chiave: 'zona',              valore: zonaScelta ? JSON.stringify(zonaMeteo) : '' },
    { chiave: 'datiAttivita',      valore: JSON.stringify(datiAttivita) },
    { chiave: 'sollecito',         valore: JSON.stringify({ firma, messaggi, messaggioAttivoIdx }) },
    { chiave: 'impostazioniLavoro', valore: JSON.stringify({ DURATE, durataSolita, oreGiornata, COSTI_RAPIDI, costoOrario }) },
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

function aggiornaBadgeNote() {
  const n = noteRapide.filter(x => !x.fatta).length;
  const b = $('nr-badge');
  if (b) { b.textContent = n; b.hidden = n === 0; }
  $('nr-btn')?.classList.toggle('ci-sono', n > 0);
  dbSalva();
}

function generaTitoloAuto(testo) {
  if (!testo) return '';
  const mappe = [
    [/(acquist|compr)/i,'Acquisto'],[/(preventiv)/i,'Preventivo'],[/(chiama|telefonar)/i,'Chiamata'],
    [/(verific|control)/i,'Verifica'],[/(ripar|sistem)/i,'Riparazione'],[/(pagamento|pagar)/i,'Pagamento'],
    [/(appuntament)/i,'Appuntamento'],[/(ordine|ordin)/i,'Ordine'],[/(sopralluog)/i,'Sopralluogo'],
    [/(incontro|riunion)/i,'Incontro'],[/(consegn)/i,'Consegna'],[/(scont|offert)/i,'Offerta'],
    [/(ricordami|ricorda)/i,'Promemoria'],[/(prenota)/i,'Prenotazione']
  ];
  for (const [re,t] of mappe) if (re.test(testo)) return t;
  const stop = new Set(['devo','devi','ho','hai','che','il','la','lo','le','gli','i','e','o','a','di','da','in','con','su','per','tra','fra','non','si','ci','un','una','uno','dei','delle','degli','del','della','dello']);
  const parole = testo.toLowerCase().split(/\s+/).filter(p => p.length > 2 && !stop.has(p));
  if (parole.length) return parole[0].charAt(0).toUpperCase() + parole[0].slice(1);
  return testo.split(/\s+/).slice(0,2).join(' ');
}

function aggiornaTitoloAuto(val) {
  const inp = $('nr-titolo-inp');
  if (inp && !inp.dataset.modificato) inp.value = generaTitoloAuto(val);
}

// ======== NOTE RAPIDE ========
function disegnaNoteRapide() {
  if (!noteRapide.length) {
    $('nr-lista').innerHTML = '<div class="vuoto">Nessuna nota.</div>';
    return;
  }
  $('nr-lista').innerHTML = noteRapide.map(n =>
    `<div class="nr-nota${n.fatta ? ' fatta' : ''}" id="nr-${n.id}">
      <button class="nr-nota-tick" onclick="toggleNota(${n.id})" aria-label="${n.fatta ? 'Riattiva' : 'Segna fatta'}">${n.fatta ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}</button>
      <div class="nr-nota-corpo">
        ${n.titolo ? `<div class="nr-nota-titolo">${sicuro(n.titolo)}</div>` : ''}
        <div class="nr-nota-testo">${sicuro(n.testo)}</div>
      </div>
      <button class="nr-nota-del" onclick="eliminaNota(${n.id})" aria-label="Elimina nota">×</button>
    </div>`
  ).join('');
}

function apriNoteRapide() {
  chiudiFormNota();
  disegnaNoteRapide();
  $('note-rapide').hidden = false;
  document.body.classList.add('bloccato');
}
function chiudiNoteRapide() {
  if ($('note-rapide').dataset.modoNuova) {
    delete $('note-rapide').dataset.modoNuova;
    $('nr-lista').hidden = false;
    $('nr-open-btn').hidden = false;
    document.querySelector('#note-rapide h2').textContent = 'Note rapide';
  }
  $('note-rapide').hidden = true;
  document.body.classList.remove('bloccato');
  aggiornaBadgeNote();
}

function apriFormNota() {
  $('nr-open-btn').hidden = true;
  $('nr-form').hidden = false;
  const t = $('nr-testo-inp'); if (t) { t.value = ''; t.focus(); }
  const ti = $('nr-titolo-inp'); if (ti) { ti.value = ''; delete ti.dataset.modificato; }
}
function chiudiFormNota() {
  if ($('nr-open-btn')) $('nr-open-btn').hidden = false;
  if ($('nr-form')) $('nr-form').hidden = true;
}

function toggleNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote();
  avvisa(copia.fatta ? 'Nota riattivata' : 'Nota completata ✓', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); } });
}
function eliminaNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote();
  avvisa('Nota eliminata', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); } });
}
function aggiungiNota() {
  const testoInp = $('nr-testo-inp'), titoloInp = $('nr-titolo-inp');
  const testo = (testoInp?.value || '').trim();
  if (!testo) { testoInp?.focus(); return; }
  const titolo = (titoloInp?.value || '').trim() || generaTitoloAuto(testo);
  noteRapide.unshift({ id: ++_nrId, titolo, testo, fatta: false });
  chiudiFormNota();
  disegnaNoteRapide(); aggiornaBadgeNote();
}
// Badge iniziale al caricamento
document.addEventListener('DOMContentLoaded', aggiornaBadgeNote);
$('ai-inbox-chiudi').onclick = chiudiInbox;
$('ai-inbox').addEventListener('click', e => { if (e.target === $('ai-inbox')) chiudiInbox(); });
$('ai-inbox-edit').onclick = () => {
  const lista = $('ai-inbox-lista');
  lista.classList.toggle('edit-mode');
  $('ai-inbox-edit').classList.toggle('attivo', lista.classList.contains('edit-mode'));
};
// Mic dentro l'inbox: stesso percorso AI degli altri (prima saltava l'AI)

aggiornaBadge();

// Auto-resize textarea ovunque nell'app
document.addEventListener('input', e => {
  if (e.target.tagName === 'TEXTAREA') {
    e.target.style.height = 'auto';
    e.target.style.height = e.target.scrollHeight + 'px';
  }
});

// Una sola campanella: apre l'inbox con tutte le voci da confermare (dentro ci sono le schede per categoria)
$('ai-tutto').onclick = () => apriInbox('tutto');

// ---- AI vocale: chiave API e classificazione con Claude Haiku ----
let ANTHROPIC_KEY = '';
try { ANTHROPIC_KEY = localStorage.getItem('anthropic_key') || ''; } catch(e){}

// Popup della chiave: si apre prima di ascoltare se la chiave manca, o dopo un errore "chiave non valida".
// Dopo "Salva e parla" il microfono riparte subito dalla stessa sorgente.
let _chiaveSorgente = null;
function apriChiaveAI(sorgente, motivo) {
  _chiaveSorgente = sorgente || 'globale';
  $('chiave-salva').textContent = _chiaveSorgente === 'impostazioni' ? 'Salva' : 'Salva e parla';
  $('chiave-motivo').textContent = motivo || '';
  $('chiave-motivo').hidden = !motivo;
  $('chiave-errore').hidden = true;
  $('chiave-input').value = '';
  $('chiave-pop').hidden = false;
  setTimeout(() => $('chiave-input').focus(), 50);
}
function chiudiChiaveAI() { $('chiave-pop').hidden = true; _chiaveSorgente = null; }
$('chiave-chiudi').onclick = chiudiChiaveAI;
$('chiave-pop').addEventListener('click', e => { if (e.target === $('chiave-pop')) chiudiChiaveAI(); });
$('chiave-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('chiave-salva').click(); });
$('chiave-salva').onclick = () => {
  const k = $('chiave-input').value.replace(/\s+/g, ''); // toglie spazi e a capo incollati per sbaglio
  if (!k.startsWith('sk-ant-') || k.length < 30) {
    $('chiave-errore').textContent = 'Non sembra una chiave giusta: deve iniziare con sk-ant-';
    $('chiave-errore').hidden = false;
    return;
  }
  ANTHROPIC_KEY = k;
  try { localStorage.setItem('anthropic_key', k); } catch(e){}
  const sorgente = _chiaveSorgente;
  chiudiChiaveAI();
  if (sorgente === 'impostazioni') { avvisa('Chiave salvata'); disegnaImpostazioni(); return; }
  avviaMicrofono(sorgente); // si parla subito (il tocco su "Salva" permette di accendere il microfono)
};

// Spiega in parole semplici perché l'AI non ha risposto
function motivoErroreAI(e) {
  if (e && e.name === 'AbortError') return 'ci ha messo troppo';
  const s = e && e.stato;
  if (s === 401 || s === 403) return 'la chiave non è valida';
  if (s === 400 && /credit|balance/i.test(e.dettaglio || '')) return 'credito Anthropic finito';
  if (s === 429) return 'troppe richieste, riprova tra poco';
  if (s >= 500) return 'il servizio AI ha un problema';
  if (s) return 'errore ' + s;
  return 'niente internet';
}

// STEP 6 — Contesto per l'AI: nomi dei clienti e prossimi lavori, così capisce
// "Rossi" → "Mario Rossi" e "sposta quello di giovedì". Corto apposta (al massimo 60 nomi e 10 lavori).