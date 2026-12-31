// 05c-chiamate-assistente.js — L'assistente sul server e le chiamate a Claude (chiamaClaude), con limiti e conteggi.

// ---- L'assistente: sta sul server, il telefono si fa riconoscere con l'account ----
// (10/12) Il piccolo server dell'assistente (cartella server/) tiene la chiave Anthropic e conta l'uso (mai frasi o nomi)
// per il pannello del titolare. (24/12 notte, il titolare) Via i codici (PANDA42…) e via la chiave incollata sul telefono:
// c'è un modo solo, entrare con Google (05d-account.js). Il server riconosce il telefono dal gettone dell'account.
// Per le prove sul computer: localStorage 'server-assistente' = 'http://127.0.0.7:8787'.
const SERVER_ASSISTENTE_PUBBLICATO = 'https://dettalo-assistente.dettalo-assistente.workers.dev';   // pubblicato su Cloudflare il 10/12
// (1/1, controllo generale) Lo strumento di prova vale SOLO su 127.0.0.x (come "piano-finto" e la data finta): prima valeva anche su
// dimmelo.app, e chi riusciva a scrivere quella voce nella memoria del telefono mandava altrove chiave dell'account, frasi e copia online.
const serverAssistente = () => {
  if (typeof location === 'undefined' || !/^127\.0\.0\.\d+$/.test(location.hostname)) return SERVER_ASSISTENTE_PUBBLICATO;
  try { return localStorage.getItem('server-assistente') || SERVER_ASSISTENTE_PUBBLICATO; } catch (e) { return SERVER_ASSISTENTE_PUBBLICATO; }
};
// Chi aveva il codice o la chiave di prima: si tolgono dal telefono, non servono più (entrerà con Google)
try { localStorage.removeItem('assistente-codice'); localStorage.removeItem('anthropic_key'); } catch (e) { /* niente */ }
// Un numero a caso che dice "questo telefono" (un account funziona su un telefono alla volta)
function dispositivoAssistente() {
  try {
    let d = localStorage.getItem('dispositivo');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem('dispositivo', d); }
    return d;
  } catch (e) { return 'senza-memoria'; }
}
// L'account: chi è entrato con Google. Il server lo riconosce dal gettone (public/js/05d-account.js).
let ACCOUNT = null;   // { gettone, email, nome }
try { ACCOUNT = JSON.parse(localStorage.getItem('account') || 'null'); } catch (e) { /* niente */ }
const dentro = () => !!(ACCOUNT && ACCOUNT.gettone);
const intestAccount = () => dentro() ? { Authorization: 'Bearer ' + ACCOUNT.gettone } : {};
// L'assistente può lavorare: si è entrati (e c'è il server)
const assistenteAttivo = () => dentro() && !!serverAssistente();
// Annulla e "Da confermare" li sa solo il telefono: li manda al server (solo numeri), senza aspettare
function contaAssistente(campi) {
  if (!assistenteAttivo()) return;
  try {
    fetch(serverAssistente() + '/conta', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() },
      body: JSON.stringify({ dispositivo: dispositivoAssistente(), ...campi }) }).catch(() => {});
  } catch (e) { /* niente */ }
}

// Spiega in parole semplici perché l'AI non ha risposto
// (10/12) I no del server dell'assistente, detti chiari
const MOTIVI_SERVER = { non_entrato: 'devi entrare di nuovo', limite_giorno: 'per oggi basta assistente: domani si riparte',
  limite_preventivi: 'i preventivi di questo mese sono finiti', tetto: 'l’assistente di questo mese è finito', tetto_persona: 'hai finito l’assistente di questo mese',
  prova_finita: 'la prova è finita: per continuare serve Dimmelo Pro', frasi_gratis: 'hai finito le frasi di oggi: domani tornano', bloccato: 'il tuo account è stato fermato: scrivici', limite_mese: 'hai finito le frasi di questo mese', preventivi_gratis: 'hai già fatto i preventivi della prova di questo mese' };
function motivoErroreAI(e) {
  if (e && e.motivo && MOTIVI_SERVER[e.motivo]) return MOTIVI_SERVER[e.motivo];
  if (e && e.name === 'AbortError') return 'ci ha messo troppo';
  if (e && e.name === 'SyntaxError') return 'l’assistente ha un problema';   // (1/1) risposta che non si legge: non è "niente internet"
  const s = e && e.stato;
  if (s === 401 || s === 403) return 'devi entrare di nuovo';
  if (s === 400 && /credit|balance/i.test(e.dettaglio || '')) return 'l’assistente ha finito il credito';
  if (s === 429) return 'troppe richieste, riprova tra poco';
  if (s >= 500) return 'l’assistente ha un problema';
  if (s) return 'errore ' + s;
  return 'niente internet';
}

// ======== UNA SOLA STRADA PER L'ASSISTENTE (7/12) ========
// Tutte le chiamate (Parla, preventivi, voci del preventivo a voce) passano da qui: così si conta quante
// volte l'assistente lavora nel mese, e se qualcosa non va (credito finito, limite raggiunto) lo si dice chiaro.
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
  if (err.motivo) {   // (10/12) un no del server, detto chiaro
    // (24/12 sera) Prova finita o preventivi gratis finiti: niente avviso, sale il foglio con "Passa a Pro" (05e-piano.js)
    if ((err.motivo === 'prova_finita' || err.motivo === 'frasi_gratis' || err.motivo === 'preventivi_gratis') && typeof apriFoglioPiano === 'function') {
      // (31/12) Solo 'prova_finita' vuol dire prova finita (e da lì l'app non salva più). Frasi e preventivi finiti sono limiti della prova: si resta in prova.
      if (err.motivo === 'prova_finita') { segnaProvaFinita(); apriFoglioPiano('finita'); return; }
      if (err.motivo === 'frasi_gratis' && typeof segnaFrasiGratisFinite === 'function') segnaFrasiGratisFinite();
      apriFoglioPiano(err.motivo === 'preventivi_gratis' ? 'preventivi' : 'parla'); return;
    }
    if (typeof registraErrore === 'function') registraErrore({ messaggio: `Assistente: ${motivoErroreAI(err)}`, tipo: 'ai' });
    // (1/1, controllo generale) Account fermato: sale il foglio "Account fermato". Prima l'avviso diceva "I tasti funzionano come sempre",
    // ma da fermato i tasti non funzionano (sola lettura).
    if (err.motivo === 'bloccato' && typeof apriFoglioPiano === 'function') { apriFoglioPiano('bloccato'); return; }
    if (_limiteAvvisato !== err.motivo && /^(limite_giorno|limite_preventivi|tetto|tetto_persona|bloccato|limite_mese)$/.test(err.motivo)) {
      _limiteAvvisato = err.motivo;
      const t = motivoErroreAI(err);
      setTimeout(() => avvisa(t.charAt(0).toUpperCase() + t.slice(1) + (err.motivo === 'bloccato' ? '.' : '. I tasti funzionano come sempre.')), 400);
    }
    return;
  }
  if (typeof registraErrore === 'function') registraErrore({ messaggio: `Assistente: ${motivoErroreAI(err)}${err.dettaglio ? ' (' + String(err.dettaglio).slice(0, 80) + ')' : ''}`, tipo: 'ai' });
  // Credito finito o limite di spesa raggiunto (sul server): lo dobbiamo sapere noi, una volta per apertura
  if (errCredito(err) && !_creditoAvvisato) {
    _creditoAvvisato = true;
    setTimeout(() => avvisa('L’assistente ha finito il credito del mese: faccelo sapere', { etichetta: 'Segnala', fai: () => apriSegnala() }), 400);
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
  if (!assistenteAttivo()) { const e = new Error('non entrato'); e.stato = 401; throw e; }
  const ctrl = new AbortController(), scadenza = setTimeout(() => ctrl.abort(), attesa);
  const corpo = { model: modello, max_tokens, system, messages };
  if (thinking) corpo.thinking = thinking;   // { type: 'disabled' } = risponde senza ragionare prima (più veloce)
  if (effort) corpo.output_config = { effort };   // 'low' = ragiona poco
  // (21/12) Il segno della memoria (cache) non sta più in fondo alla richiesta: lì cambia a ogni frase, quindi si pagava
  // il 25% in più senza risparmiare mai. Ora lo mette chi chiama, alla fine della parte fissa (vedi sistemaAttrezzi in 23).
  if (tools && tools.length) corpo.tools = tools;
  let resp, json;
  // (1/1, controllo generale) Il tempo massimo vale fino alla fine della LETTURA della risposta: prima la sveglia si spegneva appena
  // la risposta cominciava, e se la lettura si piantava a metà si aspettava senza fine.
  try {
    // La richiesta va sempre al nostro server, che ha la chiave: il telefono non parla mai dritto con Anthropic
    resp = await fetch(serverAssistente() + '/v1/messages', {
      signal: ctrl.signal, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Dispositivo': dispositivoAssistente(), 'X-Tipo': tipo, ...intestAccount() },
      body: JSON.stringify(corpo) });
    if (!resp.ok) {
      const err = new Error('API ' + resp.status); err.stato = resp.status;
      try { const j = await resp.json(); err.dettaglio = j?.error?.message || ''; if (j?.motivo) err.motivo = j.motivo; } catch (_) { /* niente */ }
      // (24/12) Il server non mi riconosce più (sono entrato da un altro telefono): si rientra
      if (err.motivo === 'non_entrato' && typeof accountScaduto === 'function') { accountScaduto(); throw err; }
      problemaAI(err);
      throw err;
    }
    json = await resp.json();
  } finally { clearTimeout(scadenza); }
  contaUsoAI(json.usage, modello);
  return json;
}

// STEP 6 — Contesto per l'AI: nomi dei clienti e prossimi lavori, così capisce
// "Rossi" → "Mario Rossi" e "sposta quello di giovedì". Corto apposta (al massimo 60 nomi e 10 lavori).
