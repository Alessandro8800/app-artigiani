// 24-misure.js — (16/12) Per migliorare l'app: cosa usano, dove si bloccano, dove sbaglia l'assistente.
// Scelte del titolare in prove/dashboard-miglioramenti.html (proposta 2): conteggi per tutti, frasi tenute 60 giorni.
//  - TOCCHI: quante volte un tasto, giorno per giorno. Mai nomi, cifre o testi.
//  - PRIMI PASSI e VERSIONE dell'app: sì/no calcolati dai dati del telefono.
//  - ERRORI dell'app: il messaggio tecnico (dal registro, 00-registro-errori.js).
//  - FRASI dette a Parla con com'è andata: SOLO con "Aiutami a migliorare l'assistente" acceso (Impostazioni › Assistente vocale).
// Parte tutto solo con il codice dell'assistente (conCodice), verso il piccolo server (/misure). Si legge nella paginetta del titolare.
// Questo file si carica per ultimo: "avvolge" alcune funzioni degli altri file per contare senza toccarli.

const MIS_TOCCHI = 'misure-tocchi', MIS_FRASI = 'misure-frasi', MIS_SCELTA = 'aiuta-frasi', MIS_SERVER = 'aiuta-frasi-server', MIS_PRIMA_FRASE = 'misure-prima-frase';
const MIS_GIORNI = 30, MIS_FRASI_MAX = 80;
const _misLeggi = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const _misScrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* telefono pieno: pazienza */ } };
const _misGiorno = () => { try { return tra(0); } catch (e) { return new Date().toISOString().slice(0, 10); } };
let _daVoce = 0;   // >0 mentre l'assistente sta facendo le cose di una frase: i tocchi finiscono con ":voce"

// ---- Tocchi ----
function contaTocco(evento) {
  try {
    if (!evento) return;
    const e = String(evento).toLowerCase().replace(/[^a-z0-9_:-]/g, '').slice(0, 50) + (_daVoce && !String(evento).includes(':') ? ':voce' : '');
    const t = _misLeggi(MIS_TOCCHI, {}), g = _misGiorno();
    (t[g] = t[g] || {})[e] = (t[g][e] || 0) + 1;
    const limite = (() => { const d = new Date(g + 'T12:00:00'); d.setDate(d.getDate() - MIS_GIORNI); return d.toISOString().slice(0, 10); })();
    for (const k of Object.keys(t)) if (k < limite) delete t[k];
    _misScrivi(MIS_TOCCHI, t);
    programmaMisure();
  } catch (e) { /* contare non deve mai rompere niente */ }
}

// ---- Frasi (solo con l'interruttore acceso) ----
// Acceso o spento: lo sceglie lui; se non ha mai scelto, vale il sì che il titolare ha segnato nella paginetta
function aiutaFrasi() {
  const s = _misLeggi(MIS_SCELTA, null);
  return s === null ? !!_misLeggi(MIS_SERVER, false) : !!s;
}
function scegliAiutaFrasi(si) {
  _misScrivi(MIS_SCELTA, !!si);
  if (!si) _misScrivi(MIS_FRASI, []);   // spento: le frasi non ancora partite si buttano, non partono più
}
// Una frase nuova: restituisce il suo id (serve anche spento, per seguire l'esito senza salvare il testo)
function nuovaFrase(testo) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try {
    if (!localStorage.getItem(MIS_PRIMA_FRASE)) localStorage.setItem(MIS_PRIMA_FRASE, '1');
    if (conCodice() && aiutaFrasi()) {
      const l = _misLeggi(MIS_FRASI, []);
      l.push({ id, quando: Date.now(), testo: String(testo || '').slice(0, 500), capito: '', esito: '', manda: true });
      _misScrivi(MIS_FRASI, l.slice(-MIS_FRASI_MAX));
    }
  } catch (e) { /* niente */ }
  return id;
}
// Com'è andata: fatta | annullata | da_confermare | confermata | scartata | risposta | non_capita | errore
function esitoFrase(id, esito, capito) {
  try {
    if (!id) return;
    const l = _misLeggi(MIS_FRASI, []), f = l.find(x => x.id === id);
    if (!f) return;
    f.esito = esito; if (capito != null) f.capito = String(capito).slice(0, 500); f.manda = true;
    _misScrivi(MIS_FRASI, l);
    programmaMisure(20000);
  } catch (e) { /* niente */ }
}
// Cosa ha fatto l'assistente, in parole (gli avvisi che vede anche lui)
const capitoDiGiro = g => [...(g.fatti || []), ...(g.inConferma || []).map(x => 'da confermare: ' + x), g.risposta && !(g.fatti || []).length ? 'risposta: ' + g.risposta : ''].filter(Boolean).join(' · ');

// ---- Primi passi (dai dati del telefono, solo sì/no) ----
function primiPassi() {
  const si = f => { try { return !!f(); } catch (e) { return false; } };
  return {
    codice: si(() => conCodice()),
    clienti: si(() => clientiConosciuti().length > 0),
    lavoro: si(() => lavori.some(l => !l.memo && !l.iniziale)),
    frase: si(() => localStorage.getItem(MIS_PRIMA_FRASE)),
    fatto: si(() => lavori.some(l => l.fatto && !l.iniziale)),
    pagamento: si(() => pagamenti.length > 0),
    copia: si(() => ultimaCopia),
  };
}

// La versione dell'app come data che si mette in ordine (AAAA-MM-GG HH:MM): la paginetta sa chi ha l'ultima
function versioneMisure() {
  try { const v = new Date(document.lastModified); if (isNaN(v)) return ''; const d = n => String(n).padStart(2, '0');
    return `${v.getFullYear()}-${d(v.getMonth() + 1)}-${d(v.getDate())} ${d(v.getHours())}:${d(v.getMinutes())}`; } catch (e) { return ''; }
}

// ---- Mandare al server ----
let _misTimer = 0, _misUltima = 0, _misInCorso = false;
function programmaMisure(fra = 120000) {
  clearTimeout(_misTimer);
  _misTimer = setTimeout(() => inviaMisure(), fra);
}
async function inviaMisure(chiusura) {
  try {
    if (_misInCorso || !conCodice() || navigator.onLine === false) return;
    _misInCorso = true;
    const frasi = aiutaFrasi() ? _misLeggi(MIS_FRASI, []).filter(f => f.manda) : [];
    const errori = (typeof leggiRegistro === 'function' ? leggiRegistro() : []).map(x => ({ giorno: String(x.ultima || '').slice(0, 10), messaggio: (x.messaggio || '') + (x.dove ? ' @' + x.dove : '') + (x.vista ? ' in ' + String(x.vista).replace('vista-', '') : ''), n: x.volte || 1 }));
    const corpo = { codice: ASSISTENTE_CODICE, dispositivo: dispositivoAssistente(), versione: versioneMisure(),
      passi: primiPassi(), tocchi: _misLeggi(MIS_TOCCHI, {}), errori,
      frasi: frasi.map(({ id, quando, testo, capito, esito }) => ({ id, quando, testo, capito, esito })) };
    const r = await fetch(serverAssistente() + '/misure', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() }, body: JSON.stringify(corpo), keepalive: !!chiusura });
    if (!r.ok) return;
    _misUltima = Date.now();
    const d = await r.json().catch(() => ({}));
    if (typeof d.frasiOk === 'boolean') _misScrivi(MIS_SERVER, d.frasiOk);
    // Partite: non si rimandano (restano qualche giorno per seguire l'esito, poi si buttano)
    const mandate = new Set(frasi.map(f => f.id)), vecchie = Date.now() - 3 * 864e5;
    _misScrivi(MIS_FRASI, _misLeggi(MIS_FRASI, []).map(f => mandate.has(f.id) ? { ...f, manda: false } : f).filter(f => f.manda || f.quando > vecchie));
  } catch (e) { /* riprova la prossima volta */ } finally { _misInCorso = false; }
}

// ---- "Segnala un problema" arriva anche nella paginetta (oltre a WhatsApp) ----
async function segnalaAlServer(testo) {
  if (!conCodice() || !String(testo || '').trim()) return false;
  try {
    const r = await fetch(serverAssistente() + '/segnala', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() },
      body: JSON.stringify({ codice: ASSISTENTE_CODICE, dispositivo: dispositivoAssistente(), testo, versione: versioneMisure() }) });
    return r.ok;
  } catch (e) { return false; }
}

// ---- Dove contare: alcune funzioni degli altri file, "avvolte" ----
function _avvolgi(nome, evento) {
  const f = globalThis[nome];
  if (typeof f !== 'function' || f._misurata) return;
  const nuova = function (...a) { try { const e = evento(...a); if (e) contaTocco(e); } catch (er) { /* niente */ } return f.apply(this, a); };
  nuova._misurata = true;
  globalThis[nome] = nuova;
}
_avvolgi('lavoroSegnaFatto', (l, fatto) => fatto ? 'fatto' : 'rimesso_da_fare');
_avvolgi('pagamentoAggiungi', () => 'pagamento');
_avvolgi('spesaAggiungi', () => 'spesa');
_avvolgi('avviaCronometro', () => 'cronometro');
_avvolgi('apriManuale', id => 'guida:' + (id || 'indice'));
_avvolgi('apriRubrica', () => 'apre:rubrica');
_avvolgi('apriScheda', () => 'apre:scheda_cliente');
_avvolgi('apriInbox', () => 'apre:conferme');
_avvolgi('apriImpostazioni', () => 'apre:impostazioni');
// Le schermate della barra in basso (Calendario, Clienti, Conti, Preventivi)
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-vista]'); if (b) contaTocco('vista:' + b.dataset.vista); }, true);
  // Uscendo dall'app (o mettendola in sottofondo) parte quello che c'è; rientrando, una volta ogni ora al massimo
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) inviaMisure(true);
    else if (Date.now() - _misUltima > 3600000) programmaMisure(5000);
  });
}
contaTocco('apertura');
programmaMisure(8000);

// ---- (24/12) Chi sono, per il pannello del titolare ----
// Chi è entrato con l'account manda: il nome dell'attività, il telefono e la città scritti nel Profilo, la versione dell'app,
// che telefono è e se l'app è installata. Mai i clienti, i lavori o le cifre. Parte una volta al giorno, o quando qualcosa cambia.
function cittaDelProfilo() {
  const ind = String((typeof datiAttivita !== 'undefined' && datiAttivita.indirizzo) || '').trim();
  if (!ind) return '';
  if (ind.includes(',')) return ind.split(',').pop().replace(/\b\d{5}\b/, '').replace(/\(.*?\)/g, '').trim();
  return /\d/.test(ind) ? '' : ind;   // senza virgole: è una città solo se non ha numeri civici
}
function piattaformaBreve() {
  const ua = navigator.userAgent || '';
  const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Altro';
  const br = /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Edg\//i.test(ua) ? 'Edge' : /Firefox/i.test(ua) ? 'Firefox' : /Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : '';
  return br ? `${so} · ${br}` : so;
}
async function mandaProfilo() {
  try {
    if (typeof dentro !== 'function' || !dentro() || !serverAssistente() || navigator.onLine === false) return;
    const a = typeof datiAttivita !== 'undefined' ? datiAttivita : {};
    const corpo = { attivita: a.nome || '', telefono: a.telefono || '', citta: cittaDelProfilo(), versione: versioneMisure(), piattaforma: piattaformaBreve(),
      installata: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches), passi: primiPassi() };
    const segno = new Date().toISOString().slice(0, 10) + JSON.stringify(corpo);
    if (localStorage.getItem('profilo-mandato') === segno) return;
    const r = await fetch(serverAssistente() + '/account/profilo', { method: 'POST', headers: { 'Content-Type': 'application/json', ...intestAccount() }, body: JSON.stringify(corpo) });
    if (r.ok) { localStorage.setItem('profilo-mandato', segno); if (typeof ricordaPiano === 'function' && ricordaPiano(await r.json().catch(() => null))) pianoCambiato(); }   // (24/12) la risposta dice anche il piano
  } catch (e) { /* riprova alla prossima apertura */ }
}
if (!navigator.webdriver) { setTimeout(mandaProfilo, 8000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mandaProfilo(); }); }
