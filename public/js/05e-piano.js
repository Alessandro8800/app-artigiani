// 05e-piano.js — (24/12) I piani nell'app: Prova gratis (a tempo) oppure Dimmelo Pro.
// Scelte del titolare (HANDOFF, "Piani nell'app"; prova grafica in prove/piani/):
//  - NESSUN avviso che la prova sta per finire. Il piano si vede solo in Impostazioni › Abbonamento
//    e quando tocchi Parla a prova finita (sale il foglio "La prova gratis è finita");
//  - pagina "Passa a Pro": un prezzo, tre righe, un tasto; l'annuale in piccolo sotto;
//  - finita la prova il gratis ha dei limiti: Parla fermo, 20 clienti, 2 preventivi al mese, niente Report avanzato.
//    Chi usa l'app senza entrare ("Prima la provo") ha gli stessi limiti. In prova e in Pro: nessun limite.
//  - mai cancellare o nascondere quello che c'è già: i limiti fermano solo le cose NUOVE.
// Chi controlla cosa: Parla e i preventivi li ferma anche il server (non si aggira); clienti e Report li ferma il telefono,
// perché i dati stanno qui. Il piano lo dice il server (GET /account/io, POST /account/profilo) e resta in memoria
// sul telefono (localStorage "piano") per quando non c'è campo.

const PIANO_CHIAVE = 'piano';
const GRATIS_BASE = { frasi_giorno: 5, preventivi_mese: 2, clienti: 25, comuni: 3, collaboratori: 1, dipendenti: 1 };   // se il server non l'ha ancora detto
const PREZZI_BASE = { mese: 10, anno: 99 };                // idem: i prezzi veri sono quelli scritti nel pannello
// (28/12, il titolare) L'email dell'assistenza: PROVVISORIA. Va creata davvero prima di pubblicare, sennò le segnalazioni non arrivano a nessuno.
const EMAIL_ASSISTENZA = 'infodimmelo@gmail.com';
const WHATSAPP_TITOLARE = '393455043446';                  // lo stesso numero della pagina di presentazione

// ---------- Il piano in memoria ----------
// { di (email), tipo: prova | pro | finita | bloccato, fino (AAAA-MM-GG o null), prezzi, gratis, visto }
let _pianoSalvato;
function pianoSalvato() {
  if (_pianoSalvato === undefined) {
    try { const p = JSON.parse(localStorage.getItem(PIANO_CHIAVE) || 'null'); _pianoSalvato = p && typeof p === 'object' ? p : null; } catch (e) { _pianoSalvato = null; }
  }
  return _pianoSalvato;
}
function scriviPiano(p) {
  _pianoSalvato = p || null;
  try { p ? localStorage.setItem(PIANO_CHIAVE, JSON.stringify(p)) : localStorage.removeItem(PIANO_CHIAVE); } catch (e) { /* niente */ }
}
// La risposta del server va in memoria. Dice se il piano è cambiato (per ridisegnare quello che si vede).
function ricordaPiano(d) {
  if (!d || !d.piano || !d.piano.tipo || !dentro()) return false;
  const prima = pianoAdesso().tipo;
  scriviPiano({ di: ACCOUNT.email, tipo: d.piano.tipo, fino: d.piano.fino || null, disdetto: !!d.piano.disdetto, stripe: !!d.piano.stripe, prezzi: d.prezzi || null, gratis: d.gratis || null, visto: tra(0) });
  return pianoAdesso().tipo !== prima;
}

// Solo per le prove: i test mettono _pianoFinto; nella scheda di prova (127.0.0.x) vale localStorage "piano-finto"
// (prova | pro | finita | bloccato | fuori). I robot delle prove (navigator.webdriver) girano senza limiti.
let _pianoFinto = '';
function pianoFinto() {
  if (_pianoFinto) return _pianoFinto;
  if (!/^127\.0\.0\.\d+$/.test(location.hostname)) return '';
  try { const v = localStorage.getItem('piano-finto'); if (v) return v; } catch (e) { /* niente */ }
  return navigator.webdriver ? 'pro' : '';
}

// Com'è messo adesso questo telefono: { tipo: pro | prova | finita | bloccato | fuori (non è entrato), fino, giorni }
function pianoAdesso() {
  const finto = pianoFinto();
  if (finto) return { tipo: finto, fino: null, giorni: null };
  if (!dentro()) return { tipo: 'fuori', fino: null, giorni: null };
  const p = pianoSalvato();
  if (!p || p.di !== ACCOUNT.email) return { tipo: 'prova', fino: null, giorni: null };   // appena entrato: il server non ha ancora risposto
  // (1/1, controllo generale) Il piano tenuto sul telefono può essere rovinato (o di un tipo che questa versione non conosce): mai
  // "NaN giorni", mai una schermata rotta. Tipo sconosciuto = come appena entrato, in attesa del server; data rovinata = senza data.
  if (!['prova', 'pro', 'finita', 'bloccato'].includes(p.tipo)) { _pianoChiestoAlle = 0; return { tipo: 'prova', fino: null, giorni: null }; }
  if (p.fino != null && !_DATA_BUONA(p.fino)) { p.fino = null; _pianoChiestoAlle = 0; }
  for (const k of ['giorno', 'visto']) if (p[k] != null && !_DATA_BUONA(p[k])) delete p[k];
  // Senza campo il conto dei giorni lo fa il telefono: una prova (o un Pro) con la data passata è finita
  // (30/12) Orologio portato indietro: vale il giorno più avanti mai visto dopo l'ultima risposta del server
  let oggi = tra(0); const visto = p.giorno || p.visto || '';
  if (oggi > visto) { p.giorno = oggi; scriviPiano(p); } else if (visto) oggi = visto;
  const giorni = p.fino ? Math.round((daIso(p.fino) - daIso(oggi)) / 86400000) : null;
  // (31/12) Un Pro senza campo il giorno del rinnovo NON si blocca: ha 7 giorni di margine, poi decide il server appena c'è internet
  const scaduto = !!p.fino && (p.tipo === 'prova' ? p.fino < oggi : p.tipo === 'pro' && giorni < -7);
  // (1/1) daControllare: era Pro, ed è in sola lettura solo perché il telefono non sente il server da più di una settimana (non ha mai avuto una "prova finita")
  return { tipo: scaduto ? 'finita' : p.tipo, fino: p.fino || null, giorni, disdetto: !scaduto && p.tipo === 'pro' && !!p.disdetto, stripe: !!p.stripe, daControllare: scaduto && p.tipo === 'pro' };   // (30/12) stripe: ha pagato con carta, quindi ha 'Carta e ricevute'
}
// (31/12) Il codice di questo archivio: nasce una volta, sta nei dati dell'attività e quindi viaggia in ogni copia.
// Il server ci lega la fine della prova: rimettere una copia su un account nuovo non fa ripartire i 30 giorni.
function semeDati() {
  if (!datiAttivita.seme && soloLettura()) return '';   // (31/12, collaudo) in sola lettura non nasce niente di nuovo: la copia parte senza codice
  if (!datiAttivita.seme) { datiAttivita.seme = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 8)).join(''); if (typeof dbSalva === 'function') dbSalva(); }
  return datiAttivita.seme;
}
// (31/12, il titolare) Solo PROVA e PRO. La prova ha i limiti dal primo giorno, dura 30 giorni, una volta sola.
// Finita la prova (tipo "finita") l'app si apre e si legge tutta, ma non salva più niente: vedi scritturaFerma.
// "pianoGratis" è rimasto il nome di "valgono i limiti della prova": true per tutti tranne chi è Pro.
// (31/12, collaudo) un tipo di piano che l'app non conosce NON vale come Pro
const pianoGratis = () => pianoAdesso().tipo !== 'pro';
const provaFinita = () => pianoAdesso().tipo === 'finita';
// (31/12, collaudo) Quando l'app è in SOLA LETTURA, e perché: 'finita' (prova finita), 'bloccato' (account fermato dal titolare),
// 'fuori' (non è entrato: prima bastava uscire dall'account per tornare a segnare per sempre). '' = si può segnare.
// Non vale sul vecchio indirizzo (lì non si entra) né nelle prove automatiche, come la schermata Entra.
function soloLettura() {
  const t = pianoAdesso().tipo;
  if (t === 'finita' || t === 'bloccato') return t;
  if (t !== 'fuori') return '';
  const prove = typeof navigator !== 'undefined' && navigator.webdriver, vecchio = typeof INDIRIZZO_VECCHIO !== 'undefined' && INDIRIZZO_VECCHIO;
  return !prove && !vecchio && typeof serverAssistente === 'function' && serverAssistente() ? 'fuori' : '';
}
// (31/12, il titolare) L'avviso della prova, dentro Avvisi: da 5 giorni prima della fine, e fisso quando è finita
const GIORNI_AVVISO_PROVA = 5;
function avvisoProva() {
  const p = pianoAdesso(), apri = () => { if (typeof chiudiAvvisi === 'function') chiudiAvvisi(); apriPaginaPro(); };
  if (p.tipo === 'finita' && p.daControllare) return { gruppo: 'Il tuo abbonamento', chiave: 'abbonamento:controllo', alto: true, titolo: 'Serve internet per controllare l’abbonamento', sotto: 'I tuoi dati li vedi tutti. Appena c’è internet l’app lo controlla da sola e torni a segnare.', azione: 'Riprova', fai: () => aggiornaPiano(true) };
  if (p.tipo === 'finita') return { gruppo: 'La tua prova', chiave: 'prova:finita', alto: true, titolo: 'La prova è finita', sotto: 'I tuoi dati li vedi tutti. Per segnare ancora serve Dimmelo Pro.', azione: 'Passa a Pro', fai: apri };
  if (p.tipo !== 'prova' || p.giorni == null || p.giorni > GIORNI_AVVISO_PROVA) return null;
  const quando = p.giorni <= 0 ? 'finisce oggi' : p.giorni === 1 ? 'finisce domani' : `finisce tra ${p.giorni} giorni`;
  return { gruppo: 'La tua prova', chiave: 'prova:' + p.fino, titolo: 'La prova ' + quando, sotto: 'Poi i tuoi dati li vedi, ma per segnare ancora serve Dimmelo Pro.', azione: 'Passa a Pro', fai: apri };
}
// Chiamata dall'archivio prima di ogni salvataggio: true = non scrivere. A prova finita niente viene più salvato;
// se il salvataggio nasce da un tocco, sale il foglio "La prova è finita" e chiudendolo l'app torna com'era.
// (31/12, collaudo) Il foglio sale solo se c'è DAVVERO qualcosa di cambiato: molte schermate salvano anche solo aprendosi
// (le Impostazioni, la copia dei dati) e prima a prova finita non si riusciva più ad aprirle. _visto = l'ultimo valore visto di ogni riga.
let _scritturaPersa = false, _fermaAlle = 0;
const _visto = new Map();
// (1/1, controllo generale) Cose che nascono da sole solo APRENDO una schermata (le categorie dei costi fissi, la prima volta che si apre
// il Profilo): non sono una modifica della persona. Prima bastava aprire il Profilo perché al tocco dopo salisse "La prova è finita".
const NATE_DA_SOLE = { datiAttivita: ['categorieFissi', 'fissiStelle'] };
function _cambiataDavvero(r) {
  const prima = _visto.get(r.chiave);
  if (prima === r.valore) return false;
  const nate = NATE_DA_SOLE[r.chiave];
  if (!nate || typeof prima !== 'string' || typeof r.valore !== 'string') return true;
  try {
    const a = JSON.parse(prima), b = JSON.parse(r.valore);
    for (const k of nate) if (!(k in a)) delete b[k];
    if (JSON.stringify(a) !== JSON.stringify(b)) return true;
    _visto.set(r.chiave, r.valore); return false;   // è solo com'è adesso
  } catch (e) { return true; }
}
// (31/12, collaudo) Gli iPhone vecchi (prima di iOS 16.4) non dicono se c'è stato un tocco: lì il foglio non saliva mai. Ce lo segniamo noi.
let _ultimoTocco = 0;
if (typeof document !== 'undefined' && document.addEventListener) for (const ev of ['pointerdown', 'touchstart', 'keydown']) document.addEventListener(ev, () => { _ultimoTocco = Date.now(); }, true);
const toccoAdesso = () => { const ua = typeof navigator !== 'undefined' && navigator.userActivation; return ua ? !!ua.isActive : Date.now() - _ultimoTocco < 5000; };
function scritturaFerma(righe) {
  const perche = soloLettura();
  if (!perche) { for (const r of righe || []) _visto.set(r.chiave, r.valore); return false; }   // si può scrivere: è questo l'ultimo stato buono
  if (righe && righe.length && righe.every(r => String(r.chiave).startsWith('rotto-'))) return false;   // le righe rovinate messe da parte al caricamento
  const tocco = toccoAdesso();
  // (1/1) il cronometro che si SPEGNE passa anche in sola lettura (vedi spegniInSolaLettura, 09c): sennò restava acceso per sempre
  const cambiate = (righe || []).filter(r => _cambiataDavvero(r) && !(r.chiave === 'cronometro' && r.valore === ''));
  if (!tocco || !_visto.size) for (const r of cambiate) _visto.set(r.chiave, r.valore);   // senza tocco (o la prima volta): è solo com'è adesso
  else if (cambiate.length) {
    _scritturaPersa = true;
    if (Date.now() - _fermaAlle > 1500 && typeof document !== 'undefined' && !$('piano-foglio') && !$('grazie-pro')) { _fermaAlle = Date.now(); setTimeout(() => apriFoglioPiano(perche), 0); }
  }
  return true;
}
// Quello che si vede a schermo e non è stato salvato va tolto: si riparte da quello che c'è davvero
function tornaAlVero() { if (!_scritturaPersa) return; _scritturaPersa = false; try { location.reload(); } catch (e) { /* resta così fino alla prossima apertura */ } }
const _numeroBuono = (v, base) => (Number.isFinite(+v) && +v > 0 ? +v : base);
function limitiGratis() {
  const g = (pianoSalvato() || {}).gratis || {};
  return Object.fromEntries(Object.keys(GRATIS_BASE).map(k => [k, _numeroBuono(g[k], GRATIS_BASE[k])]));
}
function prezziPiano() {
  const p = (pianoSalvato() || {}).prezzi || {};
  return { mese: _numeroBuono(p.mese, PREZZI_BASE.mese), anno: _numeroBuono(p.anno, PREZZI_BASE.anno) };
}

// Chiede il piano al server: all'apertura, quando si torna nell'app e appena entrati
let _pianoSiChiede = false, _pianoChiestoAlle = 0;
async function aggiornaPiano(subito = false) {
  if (!dentro() || !serverAssistente() || navigator.onLine === false || _pianoSiChiede) return;
  if (!subito && Date.now() - _pianoChiestoAlle < 10 * 60000) return;   // tornando nell'app, non più di una volta ogni 10 minuti
  _pianoSiChiede = true; _pianoChiestoAlle = Date.now();
  try {
    const r = await fetch(serverAssistente() + '/account/io', { headers: { ...intestAccount() } });
    if (r.status === 401 && typeof accountScaduto === 'function') return accountScaduto();   // (28/12) entrato da un altro telefono: si dice subito, non alla prima frase
    if (r.ok && ricordaPiano(await r.json())) pianoCambiato();
    else if (!r.ok) _pianoChiestoAlle = 0;
  } catch (e) { _pianoChiestoAlle = 0; /* niente campo: vale quello in memoria, e si richiede appena si può */ }
  finally { _pianoSiChiede = false; }
}
// Il piano è cambiato: si ridisegna solo quello che è aperto adesso
function pianoCambiato() {
  try {
    if (!$('vista-impostazioni').hidden && typeof disegnaImpostazioni === 'function') disegnaImpostazioni();
    else if ($('vista-profilo') && !$('vista-profilo').hidden && typeof disegnaProfilo === 'function') disegnaProfilo();   // (1/1) diventato Pro col Profilo aperto: i lucchetti restavano finché non lo riaprivi
    if (!$('vista-conti').hidden && typeof disegnaConti === 'function') disegnaConti();
    const pop = $('pro-pagina'); if (pop && !pop.hidden) disegnaPaginaPro();
    const abb = $('abb-pagina'); if (abb && abb.parentElement) disegnaAbbonamento(abb.parentElement);
  } catch (e) { /* niente */ }
}
// Il server ha detto di no perché la prova è finita, ma il telefono non lo sapeva ancora: adesso lo sa
function segnaProvaFinita() {
  const p = pianoSalvato();
  if (!dentro() || pianoAdesso().tipo === 'finita') return;
  scriviPiano({ ...(p && p.di === ACCOUNT.email ? p : { di: ACCOUNT.email, prezzi: null, gratis: null }), tipo: 'finita', fino: (p && p.fino && p.fino < tra(0)) ? p.fino : tra(-1), visto: tra(0) });
  pianoCambiato();
}

// ---------- I limiti del gratis ----------
// Un cliente NUOVO oltre il limite. Quelli che ci sono già non si toccano mai, anche se sono più del limite.
function clienteNuovoFermo(nome) {
  if (!pianoGratis()) return false;
  const n = normalizza(String(nome || '')); if (!n) return false;
  const tutti = clientiConosciuti();
  return tutti.length >= limitiGratis().clienti && !tutti.some(c => normalizza(c.nome) === n);
}
// Come sopra, e apre anche il foglio che lo spiega: true = fermati, non salvare
function fermaClienteNuovo(nome) { if (!clienteNuovoFermo(nome)) return false; apriFoglioPiano('clienti'); return true; }
// (24/12 sera, il titolare) A schermo il preventivo del gratis si chiama "stima veloce" (stima subito, senza la domanda
// su quello che manca); quello di Pro "preventivo completo". È vero: vedi avviaGeneraPreventivo in 11b-preventivi.js.
// Quanti preventivi ha fatto questo mese (li conta anche il server, che è quello che decide davvero)
const preventiviDelMese = () => { const m = tra(0).slice(0, 7); return preventivi.filter(p => p && String(p.data || '').slice(0, 7) === m).length; };
function fermaPreventivoNuovo() { if (fermaSegnare()) return true;
  if (!pianoGratis() || preventiviDelMese() < limitiGratis().preventivi_mese) return false;
  apriFoglioPiano('preventivi'); return true;
}
// (31/12) A prova finita i tasti che segnano qualcosa (nuovo lavoro, Fatto, spesa, pagamento, nota, cronometro, cliente) fanno salire
// subito "La prova è finita". Quello che sfugge da qui lo ferma comunque scritturaFerma al momento di salvare.
function fermaSegnare() { const perche = soloLettura(); if (!perche) return false; apriFoglioPiano(perche); return true; }
function fermaAnno() { if (!pianoGratis()) return false; apriFoglioPiano('anno'); return true; }
function fermaReport() { if (!pianoGratis()) return false; apriFoglioPiano('report'); return true; }
// Parla a prova finita (scelta X): il microfono è quello di sempre, al tocco sale il foglio
// (30/12) Il gratis ha 5 frasi al giorno: le conta il server. Quando dice "finite", il telefono se lo ricorda fino a domani,
// così il microfono non parte a vuoto.
const CHIAVE_FRASI_FINITE = 'dimmelo-frasi-gratis-finite';
function frasiGratisFinite() { try { return localStorage.getItem(CHIAVE_FRASI_FINITE) === tra(0); } catch (e) { return false; } }
const CHIAVE_GIORNI_SENZA = 'dimmelo-frasi-gratis-giorni';   // "2026-12:4" = questo mese le frasi sono finite in 4 giorni diversi
function giorniSenzaAssistente() { try { const [m, n] = String(localStorage.getItem(CHIAVE_GIORNI_SENZA) || '').split(':'); return m === tra(0).slice(0, 7) ? (+n || 0) : 0; } catch (e) { return 0; } }
function segnaFrasiGratisFinite() {
  try {
    if (localStorage.getItem(CHIAVE_FRASI_FINITE) !== tra(0)) localStorage.setItem(CHIAVE_GIORNI_SENZA, tra(0).slice(0, 7) + ':' + (giorniSenzaAssistente() + 1));
    localStorage.setItem(CHIAVE_FRASI_FINITE, tra(0));
  } catch (e) { /* pazienza */ }
}
function fermaParla() {
  const t = pianoAdesso().tipo;
  if (t === 'finita') { apriFoglioPiano('finita'); return true; }   // (31/12) a prova finita l'assistente è fermo
  if (t === 'bloccato') { apriFoglioPiano('bloccato'); return true; }   // (1/1, controllo generale) account fermato: Parla è fermo come i tasti (prima il microfono partiva e il server rifiutava la frase)
  if (t !== 'prova' || !frasiGratisFinite()) return false;
  apriFoglioPiano('parla'); return true;
}

// ---------- (30/12) I lucchetti del gratis: le cose belle e quelle che fanno incassare ----------
// Regola: quello che serve per segnare il lavoro non si blocca mai. Le cose bloccate si vedono, col lucchetto: toccandole sale il foglio.
// In prova e in Pro queste funzioni rispondono sempre false. Quello che c'era già resta com'è: si ferma solo il cambiare e l'aggiungere.
const IC_LUCCHETTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const _ferma = (quale, chi) => { if (!pianoGratis()) return false; apriFoglioPiano(quale, chi); return true; };
const fermaSollecito = nome => _ferma('solleciti', nome);   // i promemoria di pagamento su WhatsApp
const fermaConto = () => _ferma('conto');                   // il conto al cliente a fine lavoro
const fermaColore = () => _ferma('colore');                 // il colore dei tasti (il tema chiaro/scuro è libero: serve per leggere al sole)
const fermaComune = () => _ferma('comuni');                 // le scelte veloci oltre le prime: lavori comuni, spese dei lavori, categorie, costi fissi
// Chi lavora con te: 1 collaboratore e 1 dipendente. "salta" = la persona che si sta cambiando (non si conta due volte)
function personaFerma(tipo, salta) {
  if (!pianoGratis()) return false;
  const L = limitiGratis(), dip = tipo === 'dip';
  return DIPENDENTI.filter(d => d !== salta && eDipendente(d) === dip).length >= (dip ? L.dipendenti : L.collaboratori);
}
function fermaPersona(tipo, salta) { if (!personaFerma(tipo, salta)) return false; apriFoglioPiano('persone'); return true; }
// Quanti lavori veloci si vedono a un tocco nel foglio del lavoro
const comuniLiberi = () => pianoGratis() ? limitiGratis().comuni : Infinity;
// Il logo in testa al preventivo: solo in prova e in Pro (nel Profilo si vede sempre)
const logoSulPreventivo = () => !!datiAttivita.logo && !pianoGratis();
// Il tasto col lucchetto, uguale dappertutto: data-piano-blocco dice quale foglio sale
const pLucchetto = (quale, testo, chi = '') => `<button type="button" class="piano-lucchetto" data-piano-blocco="${quale}"${chi ? ` data-piano-chi="${sicuro(chi)}"` : ''}>${IC_LUCCHETTO}<span>${sicuro(testo)}</span></button>`;
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  const b = e.target && e.target.closest ? e.target.closest('[data-piano-blocco]') : null; if (!b) return;
  e.preventDefault(); e.stopPropagation(); apriFoglioPiano(b.dataset.pianoBlocco, b.dataset.pianoChi || '');
}, true);

// ---------- Le parole ----------
const _giorniProva = g => g == null ? '' : g <= 0 ? 'finisce oggi' : g === 1 ? 'ti resta 1 giorno' : `ti restano ${g} giorni`;
const _finoAl = fino => fino ? 'fino al ' + fmtGiornoLungo.format(daIso(fino)) : '';
// La riga "Il tuo piano" delle Impostazioni
function rigaPiano() {
  const p = pianoAdesso(), unisci = (a, b) => b ? a + ' · ' + b : a;
  if (p.tipo === 'pro') return unisci('Dimmelo Pro', _finoAl(p.fino));
  if (p.tipo === 'prova') return unisci('Prova', _giorniProva(p.giorni));
  if (p.tipo === 'bloccato') return 'Account fermato · scrivici';
  if (p.tipo === 'finita' && p.daControllare) return 'Dimmelo Pro · serve internet per controllarlo';   // (1/1) non ha mai avuto una "prova finita"
  if (p.tipo === 'finita') return 'Prova finita · per segnare serve Pro';
  return 'Non sei entrato · per segnare entra con Google';
}
const _prezzoMese = () => `${euro(prezziPiano().mese)} al mese`;
function testiFoglioPiano(quale, chi) {
  const L = limitiGratis(), fuori = pianoAdesso().tipo === 'fuori', pro = `serve Dimmelo Pro: ${_prezzoMese()}.`;
  const entra = 'Entra con Google: è un tocco, nessuna password.';
  if (quale === 'fuori') return { titolo: 'Per segnare serve entrare', testo: 'I tuoi lavori, i clienti e i conti sono tutti qui: li vedi e puoi portarti via la copia. Per segnare ancora entra con Google: è un tocco, nessuna password.' };
  if (quale === 'bloccato') return { titolo: 'Account fermato', testo: 'I tuoi lavori, i clienti e i conti sono tutti qui: li vedi e puoi portarti via la copia. Per riattivarlo scrivici.' };
  if (quale === 'finita' && pianoAdesso().daControllare) return { titolo: 'Serve internet per controllare l’abbonamento', testo: 'Questo telefono non riesce a controllare il tuo Dimmelo Pro da più di una settimana. I tuoi lavori, i clienti e i conti sono tutti qui. Appena c’è internet l’app lo controlla da sola e torni a segnare.' };
  if (quale === 'finita') return { titolo: 'La prova è finita', testo: `I tuoi lavori, i clienti e i conti sono tutti qui: li vedi e puoi portarti via la copia. Per segnare ancora serve Dimmelo Pro: ${_prezzoMese()}.` };
  // (30/12) i lucchetti
  if (quale === 'solleciti') {
    let k = null, anteprima = '';
    try { const c = chi ? datiCliente(chi) : null; k = chi ? conto(chi) : null; if (c && k && k.dovuto > 0) anteprima = testoSollecito(c, k, (p => p && p !== 'chiama' ? p : 'primo')(passoSollecito(c, k))); } catch (e) { /* senza anteprima */ }
    return { titolo: k && k.dovuto > 0 ? `${chi} ti deve ${euro(k.dovuto)}` : 'Il promemoria di pagamento è in Dimmelo Pro', anteprima,
      testo: 'Il messaggio è pronto. ' + (fuori ? 'Per mandarlo serve entrare. ' + entra : 'Per mandarlo da WhatsApp ' + pro) };
  }
  if (quale === 'conto') return { titolo: 'Il conto al cliente è in Dimmelo Pro', testo: 'Finito un lavoro, il messaggio col totale parte da WhatsApp. ' + (fuori ? entra : 'Per usarlo ' + pro) };
  if (quale === 'colore') return { titolo: 'Il colore dei tasti è in Dimmelo Pro', testo: 'Resta il colore che hai adesso; chiaro e scuro li cambi quando vuoi. ' + (fuori ? entra : 'Per sceglierli tu ' + pro) };
  if (quale === 'comuni') return { titolo: `Le scelte veloci sono ${L.comuni}`, testo: `${fuori ? 'Senza entrare' : 'In prova'} negli elenchi veloci (lavori, spese, categorie, costi fissi) ne vedi ${L.comuni} a un tocco. Le altre restano salvate. ` + (fuori ? entra : 'Per averle tutte e sceglierle tu ' + pro) };
  if (quale === 'persone') return { titolo: 'Chi lavora con te', testo: `${fuori ? 'Senza entrare' : 'In prova'} puoi tenere 1 collaboratore e 1 dipendente. Quelli che hai restano. ` + (fuori ? entra : 'Per aggiungerne altri ' + pro) };
  if (quale === 'clienti') return { titolo: `Hai già ${L.clienti} clienti`,
    testo: `${fuori ? 'Senza entrare' : 'In prova'} puoi tenere fino a ${L.clienti} clienti. Quelli che hai restano tutti, con i loro lavori. ` + (fuori ? entra : 'Per aggiungerne altri ' + pro) };
  if (quale === 'preventivi' && fuori) return { titolo: 'Il preventivo lo scrive l’assistente', testo: 'Per farlo serve entrare. ' + entra };   // (28/12) senza entrare le stime sono zero: prima ne prometteva 2
  if (quale === 'preventivi') return { titolo: `Hai già fatto le ${L.preventivi_mese} stime veloci del mese`,
    testo: `${fuori ? 'Senza entrare' : 'In prova'} hai ${L.preventivi_mese} stime veloci al mese: il mese prossimo si riparte. ` + (fuori ? entra : `Con Dimmelo Pro il preventivo è completo, ti chiede quello che manca, e ne fai fino a 200 al mese: ${_prezzoMese()}.`) };
  if (quale === 'anno') return { titolo: 'La vista Anno è in Dimmelo Pro', testo: 'Le altre viste del calendario le scegli quando vuoi. ' + (fuori ? entra : 'Per vedere tutto l’anno ' + pro) };
  if (quale === 'report') return { titolo: 'Il Report avanzato è in Dimmelo Pro',
    testo: 'I conti del mese restano qui come sempre. ' + (fuori ? entra : 'Per il Report e il piano del mese ' + pro) };
  return { titolo: `Le ${L.frasi_giorno} frasi di oggi sono finite`,
    testo: `In prova ne hai ${L.frasi_giorno} al giorno: domani tornano. Per parlare quanto ti serve ${pro} A mano funziona tutto come sempre.` };
}

// ---------- Il foglio che sale dal basso: spiega, "Passa a Pro" e "Non ora" ----------
function chiudiFoglioPiano(resta) { const v = $('piano-foglio'); if (v && v.remove) v.remove(); if (v && !resta) tornaAlVero(); }
function apriFoglioPiano(quale, chi) {
  chiudiFoglioPiano();
  const t = testiFoglioPiano(quale, chi), fuori = pianoAdesso().tipo === 'fuori';
  const soloChiudi = quale === 'bloccato' || (quale === 'finita' && !!pianoAdesso().daControllare);   // (1/1) niente "Passa a Pro" a chi è già Pro e aspetta solo internet
  if (soloChiudi && quale === 'finita') aggiornaPiano(true);
  const v = document.createElement('div');
  v.id = 'piano-foglio'; v.className = 'piano-velo';
  v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', t.titolo);
  v.innerHTML = `<div class="piano-foglio"><h2>${sicuro(t.titolo)}</h2>${t.anteprima ? `<div class="piano-anteprima">${sicuro(t.anteprima)}</div>` : ''}<p>${sicuro(t.testo)}</p>`
    + (soloChiudi ? '' : pTasto(fuori ? 'Entra con Google' : 'Passa a Pro', { attr: 'data-piano-si="1"' })) + pLink(soloChiudi ? 'Chiudi' : 'Non ora', 'id="piano-foglio-chiudi"') + '</div>';
  v.onclick = e => {
    const b = e.target.closest ? e.target : null; if (!b) return;
    if (b === v || b.closest('#piano-foglio-chiudi')) return chiudiFoglioPiano();
    if (b.closest('[data-piano-si]')) { chiudiFoglioPiano(true); apriPaginaPro(); }
  };
  document.body.appendChild(v);
  if (typeof contaTocco === 'function') contaTocco('piano_foglio_' + quale);
}

// ---------- La pagina "Passa a Pro" (variante A: un prezzo, tre righe, un tasto) ----------
// (30/12, scelte del titolare) Pro raccontato come guadagno: cinque righe, titolo e una frase. I numeri sono quelli veri del server.
const PRO_DENTRO = () => [
  ['Dici il lavoro, è segnato', 'L’assistente tutto il giorno: 4.500 frasi al mese.'],
  ['Ti fai pagare prima', 'Il promemoria a chi non paga parte da WhatsApp con un tocco.'],
  ['Preventivi ottimizzati e con il tuo logo', 'Li scrive l’assistente: 200 al mese.'],
  ['Sai quanto guadagni davvero', 'Report avanzato e piano per il mese successivo.'],
  ['Nessun limite', 'Tutti i clienti e i collaboratori che hai.'],
];
// (31/12, il titolare) In cima alla carta l'interruttore Mese / Anno: il prezzo cambia lì, e Passa a Pro paga quello scelto
let _proOgni = 'mese';
function mesiGratisAnno() { const pr = prezziPiano(), m = Math.round(12 - pr.anno / pr.mese); return m >= 2 ? m + ' mesi gratis' : m === 1 ? '1 mese gratis' : ''; }
function proCarta() {
  const pr = prezziPiano(), anno = _proOgni === 'anno', gratis = mesiGratisAnno();
  const tasto = (k, nome, sotto) => `<button type="button" class="${_proOgni === k ? 'attivo' : ''}" data-pro-ogni="${k}" role="radio" aria-checked="${_proOgni === k}">${nome}${sotto ? `<small>${sotto}</small>` : ''}</button>`;
  return `<div class="pro-carta"><div class="segmenti pro-ogni" role="radiogroup" aria-label="Ogni quanto paghi">${tasto('mese', 'Mese')}${tasto('anno', 'Anno', gratis)}</div>`
    + `<div class="pro-prezzo">${euro(anno ? pr.anno : pr.mese)} <small>${anno ? 'all’anno' : 'al mese'}</small></div>`
    + `<p class="pro-prezzo-sotto">${anno ? `Come ${euro(arrotonda(pr.anno / 12))} al mese` : 'Disdici quando vuoi'}</p>`
    + `<ul class="pro-cosa">${PRO_DENTRO().map(([t, s]) => `<li>${P_ICONA.spunta}<span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul></div>`;
}

// ---------- (30/12) Il grazie dopo il pagamento: spunta che si disegna, coriandoli, "Grazie!" ----------
// Dura meno di due secondi. Un tocco dove vuoi lo chiude; dopo 3 secondi compare anche "Continua".
function mostraGrazie() {
  if (typeof document === 'undefined' || !document.body || $('grazie-pro')) return;
  const col = ['var(--foglia)', 'color-mix(in srgb, var(--foglia) 55%, var(--testo))', 'var(--testo)', 'color-mix(in srgb, var(--foglia) 60%, transparent)'];
  const pezzi = Array.from({ length: 34 }, (_, i) => { const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 110;
    return `<i style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d + 30)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;--l:${Math.round(5 + Math.random() * 5)}px;--h:${Math.round(8 + Math.random() * 7)}px;--t:${(.8 + Math.random() * .5).toFixed(2)}s;--c:${col[i % col.length]}"></i>`; }).join('');
  const cose = ['L’assistente tutto il giorno', 'Promemoria di pagamento', 'Preventivi col tuo logo', 'Clienti senza limiti'];
  const v = document.createElement('div'); v.id = 'grazie-pro'; v.className = 'grazie-pro'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Grazie! Sei in Dimmelo Pro');
  v.innerHTML = `<div class="dentro"><div class="gz-centro"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M19 33l9 9 17-19"/></svg><div class="coriandoli" aria-hidden="true">${pezzi}</div></div>`
    + `<p class="gz-parola" aria-hidden="true">${[...'Grazie!'].map((c, i) => `<span style="animation-delay:${(.72 + i * .045).toFixed(2)}s">${c}</span>`).join('')}</p><p class="gz-sotto">Sei in Dimmelo Pro. Adesso hai tutto.</p>`
    + `<ul>${cose.map((t, i) => `<li style="animation-delay:${(1.15 + i * .12).toFixed(2)}s">${P_ICONA.spunta}${t}</li>`).join('')}</ul><div class="gz-continua">Continua</div></div>`;
  v.onclick = () => { v.classList.add('via'); setTimeout(() => v.remove(), 250); };
  document.body.appendChild(v);
  if (typeof vibra === 'function') try { vibra(); } catch (e) { /* niente */ }
}
function disegnaPaginaPro() {
  const pop = $('pro-pagina'); if (!pop) return;
  const p = pianoAdesso(), pr = prezziPiano();
  const testa = `<button type="button" class="p-torna" id="pro-chiudi" aria-label="Torna indietro">${P_ICONA.indietro}Indietro</button><h1 class="p-titolo">Dimmelo Pro</h1>`;
  const scrivici = pTasto('Scrivici su WhatsApp', { tipo: 'bordo', icona: IC_WHATSAPP, attr: 'data-pro-scrivi="1"' });
  let corpo;
  if (p.tipo === 'pro') corpo = `<p class="pro-sotto">Sei in Dimmelo Pro${p.fino ? ' ' + _finoAl(p.fino) : ''}. Grazie.</p><div class="pro-spazio"></div>${scrivici}<p class="pro-piccolo">Pagamenti e disdetta li trovi in Impostazioni → Abbonamento.</p>`;
  else if (p.tipo === 'bloccato') corpo = `<p class="pro-sotto">Il tuo account è stato fermato. Scrivici e lo sistemiamo. I tuoi lavori restano qui.</p><div class="pro-spazio"></div>${scrivici}`;
  else corpo = proCarta()
    + (p.tipo === 'prova' && p.giorni != null ? `<p class="pro-prova">Sei in prova: ${_giorniProva(p.giorni)}.</p>` : '')
    + '<div class="pro-spazio"></div>' + pTasto('Passa a Pro', { attr: 'data-pro-paga="scelto"' })
    + '<p class="pro-piccolo">Disdici quando vuoi. I tuoi lavori restano sempre tuoi.</p>';
  pop.innerHTML = `<div class="pro-dentro">${testa}${corpo}</div>`;
  $('pro-chiudi').onclick = chiudiPaginaPro;
}
function apriPaginaPro() {
  // Chi non è entrato non ha ancora un account a cui dare Pro: prima entra (e parte la prova)
  if (pianoAdesso().tipo === 'fuori') return apriEntra('Entra e inizia la prova.');
  let pop = $('pro-pagina');
  if (!pop) {
    pop = document.createElement('div'); pop.id = 'pro-pagina'; pop.className = 'rp-foglio';
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Dimmelo Pro');
    pop.onclick = e => {
      if (e.target.closest && e.target.closest('[data-pro-scrivi]')) scriviAlTitolare(`Ciao, ti scrivo per il mio abbonamento a Dimmelo. La mia email nell’app è ${ACCOUNT && ACCOUNT.email || ''}.`);
    };
    document.body.appendChild(pop);
  }
  pop.hidden = false;
  disegnaPaginaPro(); pop.scrollTop = 0;
  if (typeof contaTocco === 'function') contaTocco('piano_pagina');
  aggiornaPiano(true);   // se il titolare ha appena messo Pro dal pannello, qui si vede subito
}
function chiudiPaginaPro() { const pop = $('pro-pagina'); if (pop) pop.hidden = true; tornaAlVero(); }
const scriviAlTitolare = testo => window.open(`https://wa.me/${WHATSAPP_TITOLARE}?text=${encodeURIComponent(testo)}`, '_blank', 'noopener');

// ---------- (25/12) La voce "Abbonamento" delle Impostazioni: com'è messo, cosa ha, i pagamenti, disdire ----------
// Il titolare: "tutto ciò che serve all'utente per gestirlo, anche se vuole togliere l'abbonamento".
// Il piano resta visibile solo qui (nessun avviso). I pagamenti li dice il server (GET /account/abbonamento).
let _abbPagamenti = null, _abbDi = '', _abbSiChiede = false, _abbPronto = false, _abbTempo;
const abbValore = () => pianoAdesso().daControllare ? 'Da controllare' : ({ pro: 'Dimmelo Pro', prova: 'Prova', finita: 'Prova finita', bloccato: 'Fermato' })[pianoAdesso().tipo] || 'Da iniziare';
// Cosa ha adesso, in una frase
function abbCosaHai(p) {
  const g = limitiGratis(), gratis = `${g.frasi_giorno} frasi al giorno con Parla, fino a ${g.clienti} clienti e ${g.preventivi_mese} stime veloci al mese`;
  if (p.tipo === 'pro') return 'Hai tutto: Parla, preventivi completi, tutti i clienti che vuoi e il Report avanzato.';
  if (p.tipo === 'prova') return `Sei in prova${p.fino ? ' ' + _finoAl(p.fino) : ''}: segni tutto a mano, con ${gratis}. Finita la prova i tuoi dati restano qui, ma per segnare ancora serve Dimmelo Pro. <b>Non paghi niente e non devi disdire niente.</b>`;
  if (p.tipo === 'bloccato') return 'Il tuo account è stato fermato. Scrivici e lo sistemiamo. I tuoi lavori restano qui.';
  if (p.tipo === 'finita' && p.daControllare) return 'Questo telefono non riesce a controllare il tuo Dimmelo Pro da più di una settimana: serve internet. I tuoi lavori, i clienti e i conti sono tutti qui; appena c’è internet torni a segnare.';
  if (p.tipo === 'finita') return 'La prova è finita. I tuoi lavori, i clienti e i conti sono tutti qui: li vedi e puoi portarti via la copia. Per segnare ancora serve Dimmelo Pro.';
  return `In prova hai ${gratis}.`;
}
const _abbPagamento = g => `<div class="p-riga"><span class="nome">${new Date(g.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}</span><span class="valore">${euro(g.importo)} · ${g.mesi === 1 ? '1 mese' : g.mesi + ' mesi'}</span></div>`;
function disegnaAbbonamento(el) {
  if (!el) return;
  const p = pianoAdesso();
  if (p.tipo === 'fuori') {
    el.innerHTML = '<div class="p-pagina" id="abb-pagina"><p class="p-testo">Non sei ancora entrato. Entrando con Google parte la <b>prova</b>: 30 giorni, senza carta.</p>'
      + pTasto('Entra con Google', { attr: 'data-entra="1"' }) + pNota('Non serve la carta e non devi disdire niente.') + '</div>';
    return;
  }
  const paga = p.tipo === 'prova' || (p.tipo === 'finita' && !p.daControllare), disdici = p.tipo === 'pro' && p.fino && !p.disdetto;
  // (31/12, il titolare) a chi può pagare niente testo: la riga del piano, la carta e Passa a Pro
  let h = pRiga({ nome: 'Il tuo piano', valore: sicuro(rigaPiano()), apre: false }) + (paga ? '' : `<p class="p-testo">${abbCosaHai(p)}</p>`);
  if (p.disdetto) h += `<p class="p-testo"><b>Hai disdetto.</b> Resti in Pro ${_finoAl(p.fino)}. Dopo, i tuoi lavori restano tutti qui e li vedi, ma per segnare ancora serve Pro.</p>` + pTasto('Ci ho ripensato: resto in Pro', { attr: 'id="abb-riattiva"' });
  // (31/12, il titolare) appena si apre la voce: la carta di Pro e sotto Passa a Pro, anche in prova
  if (paga) h += proCarta() + pTasto('Passa a Pro', { attr: 'data-pro-paga="scelto"' });
  // "Carta e ricevute" sta dentro la tendina dei pagamenti: serve di rado
  const ricevute = p.stripe ? pLink('Carta e ricevute', 'id="abb-portale"') : '';
  if (p.tipo === 'pro' && !p.fino) h += pNota('Il tuo Pro non ha scadenza e non paghi niente: non c’è niente da disdire.');
  if (_abbPagamenti && _abbPagamenti.length && _abbDi === ACCOUNT.email) h += pAltro('abb-pagamenti', `Pagamenti e ricevute (${_abbPagamenti.length})`, `<div class="abb-pagamenti">${_abbPagamenti.map(_abbPagamento).join('')}</div>` + ricevute);   // (25/12, il titolare) chiusi in una tendina: se ne vedono 5, gli altri scorrendo
  else if (p.tipo === 'pro' && p.fino) h += pNota(_abbPagamenti && _abbDi === ACCOUNT.email ? 'Nessun pagamento segnato finora.' : navigator.onLine === false ? 'I pagamenti si vedono quando c’è internet.' : 'Cerco i tuoi pagamenti…') + (ricevute ? pAltro('abb-pagamenti', 'Pagamenti e ricevute', ricevute) : '');
  if (p.tipo === 'pro' && p.fino && !p.disdetto) h += pNota(`Il prossimo pagamento è entro il ${fmtGiornoLungo.format(daIso(p.fino))}. Se non rinnovi i tuoi lavori restano tutti e li vedi, ma per segnare ancora serve Pro.`);
  if (disdici) h += pTasto('Disdici l’abbonamento', { tipo: 'elimina', attr: 'id="abb-disdici"' });
  if (p.tipo === 'pro') h += pNota('Per togliere anche l’account e la copia online: Impostazioni, Account, Elimina account e dati online.');
  el.innerHTML = `<div class="p-pagina" id="abb-pagina">${h}</div>`;
  _abbPronto = false; clearTimeout(_abbTempo);
  if (el.querySelectorAll) pAttiva(el);   // apre e chiude la tendina dei pagamenti
  if ($('abb-portale')) $('abb-portale').onclick = apriPortale;
  if ($('abb-riattiva')) $('abb-riattiva').onclick = () => cambiaDisdetta(false, el);
  if ($('abb-disdici')) $('abb-disdici').onclick = () => {
    // Due tocchi, come "Cancella tutto": al primo chiede conferma, dopo 4 secondi torna com'era
    const b = $('abb-disdici');
    if (!_abbPronto) { _abbPronto = true; b.classList.add('pronto'); b.textContent = 'Tocca di nuovo per disdire'; _abbTempo = setTimeout(() => { if ($('abb-disdici')) disegnaAbbonamento(el); }, 4000); return; }
    cambiaDisdetta(true, el);
  };
}
// Apre la voce: disegna subito con quello che sa, poi chiede al server piano e pagamenti
async function apriAbbonamento(el) {
  disegnaAbbonamento(el);
  if (!dentro() || !serverAssistente() || navigator.onLine === false || _abbSiChiede) return;
  _abbSiChiede = true;
  try {
    const r = await fetch(serverAssistente() + '/account/abbonamento', { headers: { ...intestAccount() } });
    if (r.ok && dentro()) { const d = await r.json(); ricordaPiano(d); _abbPagamenti = Array.isArray(d.pagamenti) ? d.pagamenti : []; _abbDi = ACCOUNT.email; }
  } catch (e) { /* niente campo: resta quello che c'è */ }
  finally { _abbSiChiede = false; }
  const ora = $('abb-pagina'); disegnaAbbonamento(ora && ora.parentElement && ora.parentElement.isConnected !== false ? ora.parentElement : el);
}
// ===== IL PUNTO UNICO DELLA DISDETTA =====
// Oggi i pagamenti sono a mano: disdire vuol dire "non rinnovo". Il server lo segna, il titolare lo vede nel pannello,
// e alla data già pagata si passa al gratis da soli. Con Stripe cambia solo il server (account.js, strada "disdici").
async function cambiaDisdetta(via, el) {
  const b = $(via ? 'abb-disdici' : 'abb-riattiva'); if (b) { b.disabled = true; b.textContent = 'Un momento…'; }
  let fatto = false;
  try {
    if (dentro() && serverAssistente() && navigator.onLine !== false) {
      const r = await fetch(serverAssistente() + '/account/' + (via ? 'disdici' : 'riattiva'), { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() }, body: '{}' });
      if (r.ok) { ricordaPiano(await r.json()); fatto = true; }
    }
  } catch (e) { /* sotto */ }
  if (typeof contaTocco === 'function' && fatto) contaTocco(via ? 'piano_disdetto' : 'piano_riattivato');
  disegnaAbbonamento(el);
  if (typeof avvisa === 'function') avvisa(!fatto ? 'Non ci sono riuscito: serve internet. Riprova tra poco.' : via ? 'Disdetto. Resti in Pro fino alla data già pagata.' : 'Fatto: resti in Pro.');
  return fatto;
}

// ===== IL PUNTO UNICO DEL PAGAMENTO =====
// Oggi Stripe non c'è: il tasto apre WhatsApp verso il titolare con il messaggio pronto; lui incassa e mette Pro dal pannello.
// Quando ci sarà Stripe si cambia SOLO questa funzione: chiedere al server l'indirizzo della pagina di pagamento
// (per esempio POST /account/paga { ogni: 'mese' | 'anno' } col gettone → { url }) e aprirlo con location.href = url.
// Al ritorno nell'app basta aggiornaPiano(true): il piano lo dice sempre il server, mai il telefono.
// (30/12) Con Stripe: il server prepara la pagina di pagamento e l'app ci va. La carta la vede solo Stripe.
// Se il server dice che i pagamenti non sono ancora attivi (503), si fa come prima: WhatsApp al titolare.
let _pagaInCorso = false;
async function vaiAPagare(ogni = 'mese') {
  const pr = prezziPiano(), cifra = ogni === 'anno' ? `${euro(pr.anno)} all’anno` : `${euro(pr.mese)} al mese`;
  if (typeof contaTocco === 'function') contaTocco('piano_passa_' + (ogni === 'anno' ? 'anno' : 'mese'));
  if (_pagaInCorso) return;
  if (dentro() && serverAssistente()) {
    const dico = t => { if (typeof avvisa === 'function') avvisa(t); };
    if (navigator.onLine === false) return dico('Per pagare serve internet.');
    _pagaInCorso = true; dico('Apro il pagamento…');
    try {
      const r = await fetch(serverAssistente() + '/account/paga', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() }, body: JSON.stringify({ ogni: ogni === 'anno' ? 'anno' : 'mese' }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) { location.href = d.url; return; }
      if (r.status === 409) { dico('Sei già in Pro.'); aggiornaPiano(true); return; }
      if (r.status !== 503) return dico('Non riesco ad aprire il pagamento. Riprova tra poco.');
    } catch (e) { return dico('Non riesco ad aprire il pagamento. Riprova tra poco.'); }
    finally { _pagaInCorso = false; }
  }
  scriviAlTitolare(`Ciao, vorrei passare a Dimmelo Pro (${cifra}). La mia email nell’app è ${ACCOUNT && ACCOUNT.email || ''}.`);
}

// La pagina di Stripe con la carta e le ricevute
async function apriPortale() {
  const dico = t => { if (typeof avvisa === 'function') avvisa(t); };
  if (navigator.onLine === false) return dico('Serve internet.');
  dico('Apro la pagina…');   // (30/12) Stripe ci mette un paio di secondi: senza questa riga sembrava che il tocco non avesse fatto niente
  try {
    const r = await fetch(serverAssistente() + '/account/portale', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() }, body: '{}' });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.url) { location.href = d.url; return; }
  } catch (e) { /* sotto */ }
  dico('Non riesco ad aprirla. Riprova tra poco.');
}
// Tornati dalla pagina di pagamento (?pagato=si | no): il piano lo dice il server, che lo sa da Stripe qualche secondo dopo
function tornatoDalPagamento() {
  let esito = ''; try { esito = new URLSearchParams(location.search).get('pagato') || ''; } catch (e) { return ''; }
  if (!esito) return '';
  try { history.replaceState(null, '', location.pathname); } catch (e) { /* resta nell'indirizzo, pazienza */ }
  const dico = t => { if (typeof avvisa === 'function') avvisa(t); };
  if (esito !== 'si') { setTimeout(() => dico('Pagamento non fatto. Puoi riprovare quando vuoi.'), 1200); return esito; }
  if (pianoAdesso().tipo === 'pro') return esito;   // era già Pro: niente grazie da rivedere
  setTimeout(() => dico('Controllo il pagamento…'), 1200);
  let giri = 0;
  const guarda = async () => {
    giri++; _pianoChiestoAlle = 0;
    try { await aggiornaPiano(true); } catch (e) { /* riprovo */ }
    if (pianoAdesso().tipo === 'pro') { if (typeof tutto === 'function') tutto(); mostraGrazie(); return; }
    if (giri < 8) setTimeout(guarda, 3000); else dico('Non vedo ancora il pagamento. Se hai pagato, Pro si attiva tra poco: se non succede, scrivici.');
  };
  setTimeout(guarda, 3000);
  return esito;
}

if (typeof document !== 'undefined') {
  setTimeout(tornatoDalPagamento, 0);
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const ogni = t.closest('[data-pro-ogni]');
    if (ogni) { _proOgni = ogni.dataset.proOgni === 'anno' ? 'anno' : 'mese'; document.querySelectorAll('.pro-carta').forEach(c => { c.outerHTML = proCarta(); }); return; }
    if (t.closest('[data-pro-paga]')) return vaiAPagare(_proOgni);
    if (t.closest('[data-piano-apri]')) apriPaginaPro();
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('piano-foglio')) chiudiFoglioPiano(); else chiudiPaginaPro(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') aggiornaPiano(); });
  setTimeout(() => aggiornaPiano(true), 2500);   // all'apertura
}
