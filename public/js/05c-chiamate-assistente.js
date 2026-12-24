// 05c-chiamate-assistente.js — Il codice (o la chiave) dell'assistente e le chiamate a Claude (chiamaClaude), con limiti e conteggi.

// ---- AI vocale: chiave API e classificazione con Claude Haiku ----
let ANTHROPIC_KEY = '';
try { ANTHROPIC_KEY = localStorage.getItem('anthropic_key') || ''; } catch(e){}

// (10/12) Il piccolo server dell'assistente (cartella server/): ogni persona ha un CODICE (es. PANDA42) invece della chiave.
// La chiave Anthropic sta solo sul server; il server conta l'uso (mai frasi o nomi) per la paginetta del titolare.
// Chi ha ancora la chiave sul telefono continua a usarla; chi non ce l'ha mette il codice.
// Per le prove sul computer: localStorage 'server-assistente' = 'http://127.0.0.7:8787'.
const SERVER_ASSISTENTE_PUBBLICATO = 'https://dettalo-assistente.dettalo-assistente.workers.dev';   // pubblicato su Cloudflare il 10/12
const serverAssistente = () => { try { return localStorage.getItem('server-assistente') || SERVER_ASSISTENTE_PUBBLICATO; } catch (e) { return SERVER_ASSISTENTE_PUBBLICATO; } };
let ASSISTENTE_CODICE = '';
try { ASSISTENTE_CODICE = localStorage.getItem('assistente-codice') || ''; } catch(e){}
// Un numero a caso che dice "questo telefono" (un codice funziona su un telefono alla volta)
function dispositivoAssistente() {
  try {
    let d = localStorage.getItem('dispositivo');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem('dispositivo', d); }
    return d;
  } catch (e) { return 'senza-memoria'; }
}
// (24/12) L'account: chi è entrato con Google non ha un codice. Il server lo riconosce dal gettone (public/js/05d-account.js).
let ACCOUNT = null;   // { gettone, email, nome }
try { ACCOUNT = JSON.parse(localStorage.getItem('account') || 'null'); } catch (e) { /* niente */ }
const dentro = () => !!(ACCOUNT && ACCOUNT.gettone);
const intestAccount = () => dentro() && !ASSISTENTE_CODICE ? { Authorization: 'Bearer ' + ACCOUNT.gettone } : {};
const conCodice = () => !!((ASSISTENTE_CODICE || dentro()) && serverAssistente());
// L'assistente può lavorare: c'è il codice (con il server) o la chiave
const assistenteAttivo = () => conCodice() || !!ANTHROPIC_KEY;
function togliCodice() { ASSISTENTE_CODICE = ''; try { localStorage.removeItem('assistente-codice'); } catch (e) { /* niente */ } }
// Codice scritto come capita ("panda 42") → PANDA42
const pulisciCodiceAssistente = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
// Annulla e "Da confermare" li sa solo il telefono: li manda al server (solo numeri), senza aspettare
function contaAssistente(campi) {
  if (!conCodice()) return;
  try {
    fetch(serverAssistente() + '/conta', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() },
      body: JSON.stringify({ codice: ASSISTENTE_CODICE, dispositivo: dispositivoAssistente(), ...campi }) }).catch(() => {});
  } catch (e) { /* niente */ }
}

// Popup della chiave: si apre prima di ascoltare se la chiave manca, o dopo un errore "chiave non valida".
// Dopo "Salva e parla" il microfono riparte subito dalla stessa sorgente.
let _chiaveSorgente = null;
function apriChiaveAI(sorgente, motivo) {
  // (24/12) Chi non ha né account né codice: si entra con Google. Il codice resta solo dalle Impostazioni (chi ce l'ha già).
  if (sorgente !== 'impostazioni' && serverAssistente() && !assistenteAttivo() && typeof apriEntra === 'function') return apriEntra(motivo || 'Per parlare, entra.');
  _chiaveSorgente = sorgente || 'globale';
  // (10/12) Con il server: si scrive il codice (la chiave si può ancora incollare nella stessa casella)
  const codice = !!serverAssistente();
  $('chiave-titolo').textContent = codice ? 'Attiva l\'assistente' : 'Chiave dell\'assistente vocale';
  $('chiave-spiega').innerHTML = codice ? 'Metti qui il <b>codice</b> per attivare l\'assistente (te lo dà chi ti ha dato l\'app).'
    : 'Incolla la chiave Anthropic (inizia con <b>sk-ant-</b>). Resta salvata solo su questo telefono.';
  $('chiave-input').placeholder = codice ? 'es. PANDA42' : 'sk-ant-…';
  $('chiave-input').autocapitalize = codice ? 'characters' : 'off';
  $('chiave-salva').textContent = _chiaveSorgente === 'impostazioni' ? 'Salva' : 'Salva e parla';
  $('chiave-motivo').textContent = motivo || '';
  $('chiave-motivo').hidden = !motivo;
  $('chiave-errore').hidden = true;
  $('chiave-input').value = '';
  $('chiave-pop').hidden = false;
}
function chiudiChiaveAI() { $('chiave-pop').hidden = true; _chiaveSorgente = null; }
$('chiave-chiudi').onclick = chiudiChiaveAI;
$('chiave-pop').addEventListener('click', e => { if (e.target === $('chiave-pop')) chiudiChiaveAI(); });
$('chiave-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('chiave-salva').click(); });
// (7/12) Incolla: la chiave arriva su WhatsApp e si incolla con un tocco (il telefono può chiedere il permesso)
$('chiave-incolla').onclick = async () => {
  try { const t = await navigator.clipboard.readText(); if (t) { $('chiave-input').value = t.trim(); $('chiave-errore').hidden = true; return; } } catch (e) { /* permesso negato */ }
  $('chiave-input').focus(); avvisa('Tieni premuto nella casella e scegli Incolla');
};
$('chiave-salva').onclick = async () => {
  const k = $('chiave-input').value.replace(/\s+/g, ''); // toglie spazi e a capo incollati per sbaglio
  if (serverAssistente() && !k.startsWith('sk-ant-')) return salvaCodiceAssistente(k);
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
// (10/12) Il codice si controlla subito col server: se è giusto resta su questo telefono
async function salvaCodiceAssistente(scritto) {
  const errore = t => { $('chiave-errore').textContent = t; $('chiave-errore').hidden = false; };
  const codice = pulisciCodiceAssistente(scritto);
  if (codice.length < 4) return errore('Scrivi il codice che ti hanno dato (es. PANDA42)');
  const tasto = $('chiave-salva'), testo = tasto.textContent;
  tasto.disabled = true; tasto.textContent = 'Controllo…';
  let r, dati = {};
  try {
    r = await fetch(serverAssistente() + '/attiva', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codice, dispositivo: dispositivoAssistente() }) });
    dati = await r.json().catch(() => ({}));
  } catch (e) { r = null; }
  finally { tasto.disabled = false; tasto.textContent = testo; }
  if (!r) return errore('Niente internet: riprova tra poco');
  if (!r.ok) return errore(dati.motivo === 'spento' ? 'Questo codice è stato spento: chiedi a chi ti ha dato l\'app'
    : dati.motivo === 'troppi_tentativi' ? 'Troppi codici sbagliati: riprova tra un\'ora' : 'Codice sbagliato: controlla le lettere e i numeri');
  ASSISTENTE_CODICE = codice;
  try { localStorage.setItem('assistente-codice', codice); } catch (e) { /* niente */ }
  const sorgente = _chiaveSorgente;
  chiudiChiaveAI();
  if (sorgente === 'impostazioni') { avvisa('Assistente attivo'); disegnaImpostazioni(); return; }
  avvisa('Assistente attivo');
  avviaMicrofono(sorgente);
}

// Spiega in parole semplici perché l'AI non ha risposto
// (10/12) I no del server dell'assistente, detti chiari
const MOTIVI_SERVER = { codice_sbagliato: 'il codice non è valido', altro_telefono: 'il codice è stato attivato su un altro telefono',
  spento: 'l’assistente è stato spento da chi ti ha dato l’app', limite_giorno: 'per oggi basta assistente: domani si riparte',
  limite_preventivi: 'i preventivi di questo mese sono finiti', tetto: 'l’assistente di questo mese è finito', tetto_persona: 'hai finito l’assistente di questo mese',
  prova_finita: 'la prova gratis è finita: per continuare a parlare all’app serve Dimmelo Pro', bloccato: 'il tuo account è stato fermato: scrivici', limite_mese: 'hai finito le frasi di questo mese', preventivi_gratis: 'hai già fatto i preventivi gratis di questo mese', troppi_tentativi: 'troppi codici sbagliati, riprova tra un’ora' };
function motivoErroreAI(e) {
  if (e && e.motivo && MOTIVI_SERVER[e.motivo]) return MOTIVI_SERVER[e.motivo];
  if (e && e.name === 'AbortError') return 'ci ha messo troppo';
  const s = e && e.stato;
  if (s === 401 || s === 403) return 'la chiave non è valida';
  if (s === 400 && /credit|balance/i.test(e.dettaglio || '')) return 'credito Anthropic finito';
  if (s === 429) return 'troppe richieste, riprova tra poco';
  if (s >= 500) return 'l’assistente ha un problema';
  if (s) return 'errore ' + s;
  return 'niente internet';
}

// ======== UNA SOLA STRADA PER L'ASSISTENTE (7/12) ========
// Tutte le chiamate (Parla, preventivi, voci del preventivo a voce) passano da qui: così si conta quante
// volte l'assistente lavora nel mese, e se qualcosa non va (credito finito, chiave sbagliata) lo si dice chiaro.
const MODELLO_AI = 'claude-haiku-5-5';
const MODELLO_PREVENTIVI = 'claude-sonnet-5-5';   // (7/12) solo per fare i preventivi: più bravo con i prezzi
// Prezzi in dollari per milione di token (entrata, uscita), per sapere quanto costa l'assistente nel mese
const PREZZI_AI = { 'claude-haiku-5-5': [0.10, 0.50], 'claude-sonnet-5-5': [2, 10] };
const USO_AI_CHIAVE = 'uso-ai';
const errCredito = e => e && e.stato === 400 && /credit|balance|usage limit|spend/i.test(e.dettaglio || '');
function usoAI() {
  const mese = tra(0).slice(0, 7);
  try { const u = JSON.parse(localStorage.getItem(USO_AI_CHIAVE) || 'null'); if (u && u.mese === mese) return u; } catch (e) { /* niente */ }
  return { mese, richieste: 0, entrata: 0, uscita: 0 };
}
function contaUsoAI(usage, modello = MODELLO_AI) {
  const u = usoAI();
  const nuova = (usage && +usage.input_tokens) || 0, scritta = (usage && +usage.cache_creation_input_tokens) || 0, letta = (usage && +usage.cache_read_input_tokens) || 0;
  const ent = nuova + scritta + letta;
  const usc = (usage && +usage.output_tokens) || 0;
  u.richieste++; u.entrata += ent; u.uscita += usc; u.risparmiata = (u.risparmiata || 0) + letta;
  // (7/12) quanto è costato nel mese, in dollari (per i limiti di spesa e per sapere se l'app ci sta dentro)
  const [pe, pu] = PREZZI_AI[modello] || PREZZI_AI[MODELLO_AI];
  // (21/12) come il server: la parte tenuta in memoria costa 1,25× quando si scrive e 0,1× quando si rilegge
  u.dollari = Math.round(((u.dollari || 0) + ((nuova + scritta * 1.25 + letta * 0.1) * pe + usc * pu) / 1e6) * 1e5) / 1e5;
  try { localStorage.setItem(USO_AI_CHIAVE, JSON.stringify(u)); } catch (e) { /* niente */ }
}
let _creditoAvvisato = false;
let _limiteAvvisato = '';
function problemaAI(err) {
  if (err.motivo) {   // (10/12) un no del server: il codice si toglie solo se non vale più su questo telefono
    if (err.motivo === 'codice_sbagliato' || err.motivo === 'altro_telefono') togliCodice();
    // (24/12 sera) Prova finita o preventivi gratis finiti: niente avviso, sale il foglio con "Passa a Pro" (05e-piano.js)
    if ((err.motivo === 'prova_finita' || err.motivo === 'preventivi_gratis') && typeof apriFoglioPiano === 'function') {
      segnaProvaFinita(); apriFoglioPiano(err.motivo === 'prova_finita' ? 'parla' : 'preventivi'); return;
    }
    if (typeof registraErrore === 'function') registraErrore({ messaggio: `Assistente: ${motivoErroreAI(err)}`, tipo: 'ai' });
    if (_limiteAvvisato !== err.motivo && /^(limite_giorno|limite_preventivi|tetto|tetto_persona|spento|altro_telefono|prova_finita|bloccato|limite_mese)$/.test(err.motivo)) {
      _limiteAvvisato = err.motivo;
      const t = motivoErroreAI(err);
      setTimeout(() => avvisa(t.charAt(0).toUpperCase() + t.slice(1) + '. I tasti funzionano come sempre.'), 400);
    }
    return;
  }
  if (err.stato === 401 || err.stato === 403) { ANTHROPIC_KEY = ''; try { localStorage.removeItem('anthropic_key'); } catch (_) { /* niente */ } }
  if (typeof registraErrore === 'function') registraErrore({ messaggio: `Assistente: ${motivoErroreAI(err)}${err.dettaglio ? ' (' + String(err.dettaglio).slice(0, 80) + ')' : ''}`, tipo: 'ai' });
  // Credito finito o limite di spesa raggiunto: lo deve sapere chi ha dato l'app, una volta per apertura
  if (errCredito(err) && !_creditoAvvisato) {
    _creditoAvvisato = true;
    setTimeout(() => avvisa('L’assistente ha finito il credito del mese: avvisa chi ti ha dato l’app', { etichetta: 'Segnala', fai: () => apriSegnala() }), 400);
  }
}
// Manda una richiesta all'assistente e restituisce il testo della risposta (senza i blocchi di "ragionamento")
async function chiamaClaude({ system, testo, max_tokens = 1200, attesa = 30000, modello, effort, tipo }) {
  const json = await chiamaClaudeMessaggi({ system, messages: [{ role: 'user', content: testo }], max_tokens, attesa, tipo, ...(modello ? { modello } : {}), ...(effort ? { effort } : {}) });
  return (Array.isArray(json.content) ? json.content : []).filter(b => b && b.type === 'text').map(b => b.text || '').join('').trim();
}
// (7/12) La chiamata completa: più messaggi e, se servono, gli attrezzi (tools). Restituisce la risposta intera
// (content, stop_reason, usage). La usano chiamaClaude (testo semplice) e l'assistente con gli attrezzi (23).
// cache: l'elenco degli attrezzi e le istruzioni restano in memoria da una frase all'altra (costano molto meno).
// tipo (per i conteggi del server): 'frase' = una frase nuova detta a Parla, 'giro' = la stessa frase che continua, 'altro'
async function chiamaClaudeMessaggi({ system, messages, tools, max_tokens = 1200, attesa = 30000, modello = MODELLO_AI, thinking, effort, tipo = 'altro' }) {
  const codice = conCodice();
  if (!codice && !ANTHROPIC_KEY) { const e = new Error('senza chiave'); e.stato = 401; throw e; }
  const ctrl = new AbortController(), scadenza = setTimeout(() => ctrl.abort(), attesa);
  const corpo = { model: modello, max_tokens, system, messages };
  if (thinking) corpo.thinking = thinking;   // { type: 'disabled' } = risponde senza ragionare prima (più veloce)
  if (effort) corpo.output_config = { effort };   // 'low' = ragiona poco
  // (21/12) Il segno della memoria (cache) non sta più in fondo alla richiesta: lì cambia a ogni frase, quindi si pagava
  // il 25% in più senza risparmiare mai. Ora lo mette chi chiama, alla fine della parte fissa (vedi sistemaAttrezzi in 23).
  if (tools && tools.length) corpo.tools = tools;
  let resp;
  try {
    // (10/12) Con il codice la richiesta va al piccolo server, che ha la chiave; altrimenti dritta ad Anthropic con la chiave
    resp = codice
      ? await fetch(serverAssistente() + '/v1/messages', {
        signal: ctrl.signal, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Codice': ASSISTENTE_CODICE, 'X-Dispositivo': dispositivoAssistente(), 'X-Tipo': tipo, ...intestAccount() },
        body: JSON.stringify(corpo) })
      : await fetch('https://api.anthropic.com/v1/messages', {
        signal: ctrl.signal, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(corpo)
      });
  } finally { clearTimeout(scadenza); }
  if (!resp.ok) {
    const err = new Error('API ' + resp.status); err.stato = resp.status;
    try { const j = await resp.json(); err.dettaglio = j?.error?.message || ''; if (codice && j?.motivo) err.motivo = j.motivo; } catch (_) { /* niente */ }
    // (24/12) Il server non mi riconosce più (sono entrato da un altro telefono): si rientra
    if (err.motivo === 'non_entrato' && typeof accountScaduto === 'function') { accountScaduto(); throw err; }
    problemaAI(err);
    throw err;
  }
  const json = await resp.json();
  contaUsoAI(json.usage, modello);
  return json;
}

// STEP 6 — Contesto per l'AI: nomi dei clienti e prossimi lavori, così capisce
// "Rossi" → "Mario Rossi" e "sposta quello di giovedì". Corto apposta (al massimo 60 nomi e 10 lavori).
