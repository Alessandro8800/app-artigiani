// ======== REGISTRO DEGLI ERRORI (7/12) ========
// Si carica per primo, così annota anche gli errori degli altri file.
// Ogni errore resta sul telefono (al massimo 30, i più recenti): niente parte da solo.
// Si manda solo con "Segnala un problema" (Impostazioni › Assistenza), dove l'utente vede cosa parte.
const REGISTRO_CHIAVE = 'registro-errori';
const REGISTRO_MAX = 30;

function leggiRegistro() {
  try { const r = JSON.parse(localStorage.getItem(REGISTRO_CHIAVE) || '[]'); return Array.isArray(r) ? r : []; } catch (e) { return []; }
}
function svuotaRegistro() { try { localStorage.removeItem(REGISTRO_CHIAVE); } catch (e) { /* niente */ } }

// Un errore uguale a uno già annotato non si ripete: cresce il numero di volte
function registraErrore({ messaggio, dove = '', tipo = 'errore' }) {
  try {
    const testo = String(messaggio || 'Errore senza testo').slice(0, 200);
    const r = leggiRegistro(), ora = new Date().toISOString();
    const vista = (document.querySelector('main > section:not([hidden]), .app > section:not([hidden])') || {}).id || '';
    const uguale = r.find(x => x.messaggio === testo && x.dove === dove);
    if (uguale) { uguale.volte = (uguale.volte || 1) + 1; uguale.ultima = ora; uguale.vista = vista; }
    else r.push({ tipo, messaggio: testo, dove, vista, prima: ora, ultima: ora, volte: 1 });
    r.sort((a, b) => a.ultima.localeCompare(b.ultima));
    localStorage.setItem(REGISTRO_CHIAVE, JSON.stringify(r.slice(-REGISTRO_MAX)));
    return true;
  } catch (e) { return false; }
}

// Dove è successo: il nome del file e la riga, senza l'indirizzo del sito
const doveErrore = (file, riga) => file ? `${String(file).split('/').pop().split('?')[0]}:${riga || '?'}` : '';
// Errori che non sono nostri o che non fanno danni
const ERRORI_DA_IGNORARE = [/^Script error\.?$/i, /ResizeObserver loop/i];

let _erroreAvvisato = false;   // una volta sola per apertura dell'app, per non disturbare
function avvisaErrore() {
  if (_erroreAvvisato || typeof avvisa !== 'function') return;
  _erroreAvvisato = true;
  setTimeout(() => { try { avvisa('Qualcosa non è andato', { etichetta: 'Segnala', fai: () => apriSegnala() }); } catch (e) { /* niente */ } }, 300);
}

window.addEventListener('error', e => {
  const messaggio = e.message || (e.error && e.error.message) || '';
  if (!messaggio && e.target && e.target !== window) {   // un file che non si è caricato (es. senza internet)
    registraErrore({ messaggio: `Non caricato: ${(e.target.src || e.target.href || '').split('/').pop()}`, tipo: 'caricamento' });
    return;
  }
  if (ERRORI_DA_IGNORARE.some(r => r.test(messaggio))) return;
  if (registraErrore({ messaggio, dove: doveErrore(e.filename, e.lineno) })) avvisaErrore();
}, true);

window.addEventListener('unhandledrejection', e => {
  const m = e.reason && (e.reason.message || String(e.reason));
  if (!m || ERRORI_DA_IGNORARE.some(r => r.test(m))) return;
  // senza internet le richieste falliscono: non è un errore dell'app, si annota e basta
  const rete = /Failed to fetch|NetworkError|Load failed/i.test(m);
  if (registraErrore({ messaggio: m, dove: e.reason && e.reason.stack ? doveErrore((e.reason.stack.match(/\/([^/\s)]+\.js[^\s)]*?):(\d+)/) || [])[1], (e.reason.stack.match(/\.js[^\s)]*?:(\d+)/) || [])[1]) : '', tipo: rete ? 'rete' : 'errore' }) && !rete) avvisaErrore();
});
