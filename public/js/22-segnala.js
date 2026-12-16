// ======== SEGNALA UN PROBLEMA (7/12) ========
// Impostazioni › Segnala un problema: l'utente scrive cosa è successo (se vuole) e lo manda su WhatsApp,
// insieme a un riassunto tecnico: versione, telefono, quanti dati ci sono, il controllo dei dati e gli ultimi errori.
// Nel riassunto NON ci sono nomi di clienti, indirizzi, telefoni o cifre: solo numeri di quante cose ci sono.

// ---- Il controllo dei dati ----
// Cerca dati rovinati (date sbagliate, cifre che non sono numeri, doppioni). Dice solo QUANTI sono, mai quali.
const DATA_OK = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T12:00:00'));
const CIFRA_OK = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1e6;
function controllaDati() {
  const problemi = [], conta = (n, uno, tanti) => { if (n) problemi.push(n === 1 ? uno : `${n} ${tanti}`); };
  conta(lavori.filter(l => !DATA_OK(l.data)).length, '1 lavoro senza data giusta', 'lavori senza data giusta');
  conta(lavori.filter(l => l.prezzo != null && l.prezzo !== '' && !CIFRA_OK(+l.prezzo)).length, '1 lavoro con un prezzo strano', 'lavori con un prezzo strano');
  conta(lavori.filter(l => !String(l.nome || '').trim()).length, '1 lavoro senza cliente', 'lavori senza cliente');
  const ids = lavori.map(l => l.id), doppi = ids.filter((id, i) => ids.indexOf(id) !== i).length;
  conta(doppi, '1 lavoro con un numero doppio', 'lavori con un numero doppio');
  conta(pagamenti.filter(p => !CIFRA_OK(p.importo) || !(p.importo > 0)).length, '1 pagamento con una cifra strana', 'pagamenti con una cifra strana');
  conta(pagamenti.filter(p => !DATA_OK(p.data)).length, '1 pagamento senza data giusta', 'pagamenti senza data giusta');
  conta(spese.filter(s => !CIFRA_OK(s.importo) || !DATA_OK(s.data)).length, '1 spesa rovinata', 'spese rovinate');
  conta(speseRicorrenti.filter(r => !CIFRA_OK(r.importo) || !DATA_OK(r.prossima)).length, '1 costo fisso rovinato', 'costi fissi rovinati');
  // I conti di ogni cliente si devono poter fare senza errori
  let contiRotti = 0;
  for (const c of clientiConosciuti()) { try { const k = conto(c.nome); if (!isFinite(k.dovuto)) contiRotti++; } catch (e) { contiRotti++; } }
  conta(contiRotti, '1 cliente con i conti che non tornano', 'clienti con i conti che non tornano');
  return problemi;
}

// ---- Il riassunto tecnico ----
function telefonoBreve() {
  const ua = navigator.userAgent || '';
  const so = (ua.match(/Android [\d.]+/) || ua.match(/iPhone OS [\d_]+/) || ua.match(/Windows NT [\d.]+/) || ['?'])[0].replace(/_/g, '.');
  const browser = (ua.match(/(SamsungBrowser|Firefox|Edg|Chrome|Version)\/[\d.]+/) || ['?'])[0].replace('Version/', 'Safari/');
  return `${so} · ${browser} · schermo ${screen.width}×${screen.height}${appInstallataSicuro() ? ' · installata' : ''}`;
}
const appInstallataSicuro = () => { try { return appInstallata(); } catch (e) { return false; } };
const quandoBreve = s => { const d = new Date(s); return isNaN(d) ? '?' : d.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

function testoSegnalazione(descrizione) {
  const errori = leggiRegistro().slice(-10).reverse(), problemi = controllaDati();
  const righe = [];
  if (descrizione && descrizione.trim()) righe.push(descrizione.trim(), '');
  righe.push('— Riassunto per chi sistema l\'app —');
  righe.push(`Versione ${versioneApp() || '?'}`);
  righe.push(`Telefono: ${telefonoBreve()}`);
  righe.push(`Dati: ${clientiConosciuti().length} clienti, ${lavori.length} lavori, ${pagamenti.length} pagamenti, ${spese.length} spese, ${preventivi.length} preventivi`);
  righe.push(`Controllo dei dati: ${problemi.length ? problemi.join('; ') : 'tutto a posto'}`);
  if (!errori.length) righe.push('Errori annotati: nessuno');
  else {
    righe.push(`Errori annotati (${leggiRegistro().length}, ultimi ${errori.length}):`);
    for (const x of errori) righe.push(`• ${quandoBreve(x.ultima)}${x.volte > 1 ? ` (×${x.volte})` : ''} ${x.tipo !== 'errore' ? '[' + x.tipo + '] ' : ''}${x.messaggio}${x.dove ? ' @' + x.dove : ''}${x.vista ? ' in ' + x.vista.replace('vista-', '') : ''}`);
  }
  return righe.join('\n');
}

// ---- La schermata ----
let _segnalaBozza = '';
function disegnaSegnala(el) {
  const errori = leggiRegistro(), problemi = controllaDati();
  el.innerHTML = `<p class="imp-testo">Qualcosa non funziona, non capisci un passaggio o hai un'idea? Scrivilo qui e mandalo su WhatsApp a chi ti ha dato l'app.</p>
    <label class="campo"><span>Cosa è successo? <small>· facoltativo</small></span><textarea id="sg-testo" rows="4" placeholder="Es. ho toccato Fatto sul lavoro di oggi e non è successo niente">${sicuro(_segnalaBozza)}</textarea></label>
    <div class="sg-stato">
      <div class="${problemi.length ? 'sg-male' : 'sg-bene'}">${iconaLinea(problemi.length ? 'avviso' : 'ok')}<span>${problemi.length ? 'Controllo dei dati: ' + sicuro(problemi.join(', ')) : 'Controllo dei dati: tutto a posto'}</span></div>
      <div class="${errori.length ? 'sg-male' : 'sg-bene'}">${iconaLinea(errori.length ? 'avviso' : 'ok')}<span>${errori.length ? (errori.length === 1 ? '1 errore annotato' : errori.length + ' errori annotati') : 'Nessun errore annotato'}</span></div>
    </div>
    <p class="imp-testo">Insieme al messaggio parte un riassunto tecnico: versione dell'app, tipo di telefono, quanti clienti e lavori hai, e gli ultimi errori. <b>Niente nomi, numeri di telefono o cifre.</b> <button type="button" class="kc-link" id="sg-vedi">Vedi cosa parte</button></p>
    <pre class="sg-anteprima" id="sg-anteprima" hidden></pre>
    <a class="salva sg-wa" id="sg-manda" href="#" target="_blank" rel="noopener">${IC_WHATSAPP}Manda su WhatsApp</a>
    <button type="button" class="secondario" id="sg-copia">Copia il testo</button>
    ${errori.length ? '<button type="button" class="kc-link sg-svuota" id="sg-svuota">Cancella gli errori annotati</button>' : ''}`;
  const aggiorna = () => {
    const t = testoSegnalazione(_segnalaBozza);
    $('sg-manda').href = 'https://wa.me/?text=' + encodeURIComponent(t);
    if (!$('sg-anteprima').hidden) $('sg-anteprima').textContent = t;
    return t;
  };
  $('sg-testo').oninput = e => { _segnalaBozza = e.target.value; aggiorna(); };
  $('sg-vedi').onclick = () => { const p = $('sg-anteprima'); p.hidden = !p.hidden; $('sg-vedi').textContent = p.hidden ? 'Vedi cosa parte' : 'Nascondi'; aggiorna(); };
  // (16/12) Con il codice dell'assistente arriva anche nella paginetta di chi ti ha dato l'app (non si perde tra i messaggi)
  $('sg-manda').onclick = () => { const t = aggiorna(); if (typeof segnalaAlServer === 'function') segnalaAlServer(t); setTimeout(() => { _segnalaBozza = ''; }, 500); };   // il link si apre da solo
  $('sg-copia').onclick = async () => {
    const t = aggiorna();
    try { await navigator.clipboard.writeText(t); avvisa('Testo copiato: incollalo dove vuoi'); }
    catch (e) { $('sg-anteprima').hidden = false; $('sg-anteprima').textContent = t; avvisa('Copia non riuscita: tieni premuto sul testo per copiarlo'); }
  };
  if ($('sg-svuota')) $('sg-svuota').onclick = () => {
    const vecchi = leggiRegistro(); svuotaRegistro(); disegnaCorrente();
    avvisa('Errori cancellati', { etichetta: 'Annulla', fai: () => { try { localStorage.setItem(REGISTRO_CHIAVE, JSON.stringify(vecchi)); } catch (e) { /* niente */ } disegnaCorrente(); } });
  };
  aggiorna();
}

// Dall'avviso "Qualcosa non è andato": apre Impostazioni su Segnala un problema
function apriSegnala() {
  apriImpostazioni();
  rigaAperta = 'contatti'; disegnaImpostazioni();
  setTimeout(() => $('ic-contatti')?.closest('.imp-r')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80);
}

// Dopo l'apertura dell'app, un controllo dei dati: se trova qualcosa lo annota (senza disturbare)
setTimeout(() => {
  try {
    if (typeof ARCHIVIO !== 'undefined' && ARCHIVIO.pronto && !ARCHIVIO.pronto()) return;   // dati non ancora caricati
    const p = controllaDati();
    if (p.length) registraErrore({ messaggio: 'Controllo dei dati: ' + p.join('; '), tipo: 'dati' });
  } catch (e) { registraErrore({ messaggio: 'Controllo dei dati non riuscito: ' + e.message, tipo: 'dati' }); }
}, 5000);
