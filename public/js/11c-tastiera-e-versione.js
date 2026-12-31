// 11c-tastiera-e-versione.js — Il foglio che si adatta alla tastiera, versione dell'app e "Aggiorna app".

// "Salva sopra la tastiera".
// Quando la tastiera si apre, la parte visibile dello schermo (visualViewport) si accorcia:
// il foglio prende esattamente quell'altezza, e il suo piede con "Salva" finisce subito sopra la tastiera.
// (1/1) Prima lo faceva solo il foglio grande (Nuovo lavoro): nelle finestre al centro (Nuova nota, Nuovo pagamento, Spesa)
// e negli altri fogli (la nota nella scheda del lavoro) Salva e il campo restavano sotto la tastiera. Ora vale per tutti:
// lo sfondo del foglio o della finestra prende l'altezza che si vede, e dentro si scorre (le regole sono in fondo a 08-ultime-regole.css).
// ======== ADATTAMENTO ALLA TASTIERA ========
function adattaFoglioTastiera() {
  const vv = window.visualViewport;
  if (!vv) return;
  const tastiera = window.innerHeight - vv.height - vv.offsetTop;   // quanto spazio occupa la tastiera
  const aperta = tastiera > 80;
  document.querySelectorAll('.foglio-sfondo, .q-pop').forEach(f => {
    if (aperta && !f.hidden) {
      f.classList.add('con-tastiera');
      f.style.top = vv.offsetTop + 'px'; f.style.height = vv.height + 'px'; f.style.bottom = 'auto';
    } else if (f.classList.contains('con-tastiera')) {
      f.classList.remove('con-tastiera');
      f.style.top = f.style.height = f.style.bottom = '';
    }
  });
  // il campo dove stai scrivendo resta in vista dentro la finestra accorciata
  const campo = aperta ? document.activeElement : null;
  if (campo && campo.closest && campo.closest('.con-tastiera')) requestAnimationFrame(() => { try { campo.scrollIntoView({ block: 'nearest' }); } catch (e) { /* niente */ } });
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', adattaFoglioTastiera);
  visualViewport.addEventListener('scroll', adattaFoglioTastiera);
}

// (7/12) Versione e aggiornamento: stanno in Impostazioni › Versione dell'app
// Data della versione in uso (quando è stata pubblicata): serve a capire se il telefono ha l'ultima
function versioneApp() {
  try { const v = new Date(document.lastModified); return isNaN(v) ? '' : 'del ' + v.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}
// Scarica di nuovo l'app (toglie la copia vecchia salvata dal telefono). I dati dell'utente non si toccano.
async function aggiornaApp() {
  // (28/12) Senza campo non si tocca niente: prima l'app toglieva la sua copia salvata e restava una pagina bianca finché non tornava internet
  let campo = navigator.onLine !== false;
  if (campo) { try { const r = await fetch(location.pathname + '?campo=' + Date.now(), { method: 'HEAD', cache: 'no-store' }); campo = r.ok; } catch (e) { campo = false; } }
  if (!campo) { if (typeof avvisa === 'function') avvisa('Per cercare aggiornamenti serve internet. Riprova quando c’è campo.'); return; }
  try { sessionStorage.setItem('aggiornaDa', versioneApp() || '?'); } catch (e) { /* niente */ }
  try {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
  } catch (e) { /* niente da togliere */ }
  location.replace(location.pathname + '?v=' + Date.now());
}
// Sul computer (indirizzi di prova) restano gli strumenti per le prove, come i dati di prova
const SUL_COMPUTER = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

// (19/12, collaudo) Dopo "Cerca aggiornamenti" la pagina si ricaricava senza dire niente
setTimeout(() => {
  let da = null; try { da = sessionStorage.getItem('aggiornaDa'); sessionStorage.removeItem('aggiornaDa'); } catch (e) { /* niente */ }
  if (!da || typeof avvisa !== 'function') return;
  const ora = versioneApp();
  avvisa(ora && ora === da ? "Hai già l'ultima versione" : `App aggiornata${ora ? ': versione ' + ora : ''}`);
}, 1200);
