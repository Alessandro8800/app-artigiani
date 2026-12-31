// (24/12) Entrare nell'app con Google. Scelte del titolare (HANDOFF, "Account: scelte fatte"):
// si entra subito, "Prima la provo" resta. Un telefono per volta (lo decide il server).
// Il tasto è quello di Google (lo disegna lui): il telefono riceve un foglio firmato e lo passa al nostro server,
// che controlla la firma e risponde con il gettone. La targhetta qui sotto non è un segreto.
const GOOGLE_CLIENT_ID = '1071157819086-d715grjbesa3ng5s8mfd2u93ikdl3hip.apps.googleusercontent.com';

// (28/12) L'app esiste ancora all'indirizzo vecchio (github.io), dove il primo utente l'ha installata e ha i suoi dati.
// Lì l'app serve solo a traslocare: si entra con Google, la copia sale online, e si passa a dimmelo.app (vedi avvisaSpostamento, 10f).
let INDIRIZZO_VECCHIO = typeof location !== 'undefined' && /(^|\.)github\.io$/.test(location.hostname || '');
const TESTO_SPOSTATI = 'Ci siamo spostati su dimmelo.app. Entra qui con Google: i tuoi dati salgono online, e nella nuova app li ritrovi tutti.';

function salvaAccount(a) {
  ACCOUNT = a;
  try { a ? localStorage.setItem('account', JSON.stringify(a)) : localStorage.removeItem('account'); } catch (e) { /* niente */ }
}
const entraErrore = testo => { const e = $('entra-errore'); if (!e) return; e.textContent = testo || ''; e.hidden = !testo; };

// Carica il tasto di Google (una volta sola) e lo disegna
let _googleCarica = null;
function caricaGoogle() {
  if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
  if (_googleCarica) return _googleCarica;
  _googleCarica = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = ok; s.onerror = () => { _googleCarica = null; no(new Error('google')); };
    document.head.appendChild(s);
  });
  return _googleCarica;
}
async function disegnaTastoGoogle() {
  const box = $('entra-google'); if (!box) return;
  box.innerHTML = '';
  try { await caricaGoogle(); } catch (e) { return entraErrore('Per entrare serve internet. Riprova quando c’è campo.'); }
  if (!(window.google && google.accounts && google.accounts.id)) return;
  google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: r => entraConGoogle(r && r.credential), ux_mode: 'popup' });
  google.accounts.id.renderButton(box, { type: 'standard', theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: 'it', width: Math.min(320, box.clientWidth || 300) });
}

// Il foglio di Google va al nostro server: se è buono, si è dentro
async function entraConGoogle(credenziale) {
  if (!credenziale) return entraErrore('Non sono riuscito a entrare. Riprova.');
  entraErrore('');
  let r, dati = {};
  try {
    r = await fetch(serverAssistente() + '/account/google', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credenziale, dispositivo: dispositivoAssistente() }) });
    dati = await r.json().catch(() => ({}));
  } catch (e) { r = null; }
  if (!r) return entraErrore('Niente internet: riprova tra poco.');
  if (!r.ok || !dati.gettone) return entraErrore(dati.motivo === 'google_non_risponde' ? 'Google non risponde: riprova tra poco.' : dati.motivo === 'troppe_iscrizioni' ? 'Troppe iscrizioni nuove da questa rete: riprova tra un’ora.' : 'Non sono riuscito a entrare. Riprova.');
  salvaAccount({ gettone: dati.gettone, email: dati.utente && dati.utente.email || '', nome: dati.utente && dati.utente.nome || '' });
  chiudiEntra();
  avvisa(ACCOUNT.nome ? `Ciao ${ACCOUNT.nome}: sei dentro` : 'Sei dentro');
  if (typeof disegnaImpostazioni === 'function') disegnaImpostazioni();
  if (typeof guardaCopiaOnline === 'function') guardaCopiaOnline().then(() => { if (typeof avvisaSpostamento === 'function') avvisaSpostamento(); });   // c'è già una copia online dei suoi dati?
  if (typeof aggiornaPiano === 'function') aggiornaPiano(true);       // in prova, Pro o prova finita? Lo dice il server
}

function apriEntra(motivo) {
  const e = $('entra'); if (!e) return;
  if (INDIRIZZO_VECCHIO) $('entra-sotto').textContent = TESTO_SPOSTATI;
  else if (motivo) $('entra-sotto').textContent = motivo + ' Con Google è un tocco, nessuna password.';
  // (31/12, il titolare) si entra subito: da lì partono i 30 giorni di prova. "Non ora" resta solo a chi sta già usando l'app
  // (chiude e torna a guardare) e sul vecchio indirizzo.
  const giaDentro = !!(typeof lavori !== 'undefined' && lavori.length) || INDIRIZZO_VECCHIO;
  $('entra-prova').textContent = 'Non ora'; $('entra-prova').hidden = !giaDentro;
  entraErrore('');
  e.hidden = false;
  disegnaTastoGoogle();
}
// (31/12, collaudo) "Non ora" dipende dai lavori, che all'apertura possono non essere ancora stati letti: si rifà a caricamento finito
function rinfrescaEntra() { const e = $('entra'), b = $('entra-prova'); if (e && b && !e.hidden) b.hidden = !((typeof lavori !== 'undefined' && lavori.length) || INDIRIZZO_VECCHIO); }
function chiudiEntra() { const e = $('entra'); if (e) e.hidden = true; }
const entraVista = () => { try { return localStorage.getItem('entra-vista') === '1'; } catch (e) { return true; } };
function primaLaProvo() {
  try { localStorage.setItem('entra-vista', '1'); } catch (e) { /* niente */ }
  chiudiEntra();
}
async function esciAccount() {
  const g = ACCOUNT && ACCOUNT.gettone;
  salvaAccount(null);
  if (typeof scriviStatoCopia === 'function') scriviStatoCopia(null);
  // (1/1, controllo generale) Sul telefono non restano l'email (dentro il piano), il nome dell'attività, il telefono e la città (profilo mandato)
  // e le ultime frasi dette. I lavori restano: è voluto.
  if (typeof scriviPiano === 'function') scriviPiano(null);
  if (typeof scriviAltraCopia === 'function') scriviAltraCopia(null);
  try { for (const k of ['profilo-mandato', 'misure-frasi']) localStorage.removeItem(k); } catch (e) { /* niente */ }
  if (g) fetch(serverAssistente() + '/account/esci', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + g }, body: '{}' }).catch(() => {});
  if (typeof disegnaImpostazioni === 'function') disegnaImpostazioni();
  avvisa('Sei uscito');
  if (typeof document !== 'undefined' && serverAssistente() && !navigator.webdriver) apriEntra('Sei uscito: i tuoi dati li vedi, ma per segnare serve entrare.');   // (31/12, collaudo)
}
// Il server non riconosce più questo telefono: si rientra.
// (1/1, controllo generale) Succede entrando da un altro telefono, ma anche da soli dopo tanto tempo: la frase non dà più per certo il primo caso.
function accountScaduto() {
  salvaAccount(null);
  apriEntra('Devi entrare di nuovo: capita se sei entrato da un altro telefono o se è passato tanto tempo.');
}
// (1/1, controllo generale) Due schede aperte: se una esce (o entra, o ricomincia da zero), l'altra se ne accorge e si riapre.
// Prima restava "entrata", con la chiave vecchia, finché non parlava col server.
if (typeof addEventListener === 'function') addEventListener('storage', e => {
  if (!e || (e.key !== 'account' && e.key !== null)) return;
  let nuovo = ''; try { nuovo = (JSON.parse(e.key === null ? 'null' : e.newValue || 'null') || {}).gettone || ''; } catch (x) { /* vale vuoto */ }
  if (nuovo !== ((ACCOUNT && ACCOUNT.gettone) || '')) { try { location.reload(); } catch (x) { /* niente */ } }
});

if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-entra]')) apriEntra();
    else if (t.closest('[data-esci]')) esciAccount();
  });
  // All'apertura: chi non è dentro e non ha ancora scelto "Prima la provo" vede Entra.
  // Non durante le prove automatiche (navigator.webdriver), che altrimenti si fermerebbero qui.
  const mostra = () => { if (!dentro() && serverAssistente() && !navigator.webdriver) apriEntra(); };   // (31/12) sempre, finché non entra
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostra); else mostra();
}
