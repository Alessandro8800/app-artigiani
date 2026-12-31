// 03c-calendario-del-foglio.js — Il foglio calendario (ripetizioni, scegliere un giorno: scegliGiorno) e il Salva del foglio lavoro (salva).

// ======== FOGLIO CALENDARIO (ripetizioni, spostamenti) ========
function apriCalFoglio() {
  calSposta = null; calDa = null;
  meseFoglio = new Date(daIso(quando).getFullYear(), daIso(quando).getMonth(), 1);
  vistaCal = 'giorni';
  disegnaCalFoglio();
  $('q-pop').hidden = false;
}
// Calendario dell'app per QUALSIASI campo data (3/12): al posto del calendario del telefono, che era diverso da tutto il resto.
// valore = giorno di partenza (aaaa-mm-gg), alScelto(giorno) = cosa fare col giorno scelto.
let calScegli = null;
function scegliGiorno(valore, alScelto, { titolo = 'Scegli il giorno', soloFuturi = false } = {}) {
  calSposta = null; calDa = null; calRipeti = false;
  calScegli = { valore: valore || tra(0), alScelto, titolo, soloFuturi };
  const d = daIso(calScegli.valore);
  meseFoglio = new Date(d.getFullYear(), d.getMonth(), 1);
  vistaCal = 'giorni';
  disegnaCalFoglio();
  $('q-pop').hidden = false;
}
// Ogni <input type="date"> dell'app apre questo calendario: il giorno scelto va nel campo e parte "change", come prima
document.addEventListener('pointerdown', e => { if (e.target.closest('input[type=date]')) e.preventDefault(); }, true);   // niente tastiera né calendario del telefono
document.addEventListener('click', e => {
  const inp = e.target.closest('input[type=date]'); if (!inp) return;
  e.preventDefault();
  scegliGiorno(inp.value, v => { inp.value = v; inp.dispatchEvent(new Event('change', { bubbles: true })); },
    { soloFuturi: !!inp.min && inp.min >= tra(0) });
}, true);
function chiudiCalFoglio() {
  calScegli = null;
  $('q-pop').hidden = true;
  rangeStart = null;
  // (16/12) "Più giorni" chiuso senza scegliere: si torna a un giorno solo
  if (modoFoglio === 'nuovo' && piuGiorniFoglio && !dateScelte.length) { piuGiorniFoglio = false; durata = Math.min(durataSolita, oreGiornata); disegnaQuando(); }
  if (calDa === 'indietro') { calDa = null; apriIndietro(_indietroSolo); }
  // (19/12, collaudo) Sposta aperto dalla riga Giorno del lavoro e chiuso con la X: si torna al lavoro, non al Calendario
  if (calDa === 'lavoro' && calSposta != null) { const id = calSposta; calDa = null; apriLavoro(id); }
  calSposta = null; calRipeti = false; calSpostaGiorno = null;
}
function disegnaCalFoglio() {
  const a = meseFoglio.getFullYear(), m = meseFoglio.getMonth();
  $('q-mese').textContent = maiuscola(fmtMeseSolo.format(meseFoglio));
  $('q-anno').textContent = a;
  $('q-mese').classList.toggle('attivo', vistaCal === 'mesi');
  $('q-anno').classList.toggle('attivo', vistaCal === 'anni');
  $('q-prima').style.visibility = $('q-dopo').style.visibility = vistaCal === 'anni' ? 'hidden' : '';
  const g = $('q-griglia');
  g.className = vistaCal === 'giorni' ? 'griglia' : 'q-scelte';
  $('q-sposta-row').hidden = !(vistaCal === 'giorni' && calSposta != null && calSpostaGiorno);
  if (vistaCal === 'giorni' && calScegli) {
    $('q-titolo').textContent = calScegli.titolo;
    const btnDes = $('q-deseleziona'); if (btnDes) btnDes.hidden = true;
    riempiGriglia(g, meseFoglio, calScegli.valore, giorno => {
      const fai = calScegli.alScelto;
      calScegli.valore = giorno; disegnaCalFoglio();
      setTimeout(() => { chiudiCalFoglio(); fai(giorno); }, 200);
    }, calScegli.soloFuturi);
  } else if (vistaCal === 'giorni' && calSposta != null) {
    const l = lavoroDaId(calSposta);
    $('q-titolo').textContent = `Sposta: ${l.nome}`;
    // (19/12, scelta del titolare) un solo calendario con conferma: il tocco sceglie il giorno, "Sposta a…" sposta
    riempiGriglia(g, meseFoglio, calSpostaGiorno || l.data, giorno => {
      calSpostaGiorno = giorno === l.data ? null : giorno; disegnaCalFoglio();
    }, true);
    const btn = $('q-sposta-btn');
    btn.textContent = calSpostaGiorno ? 'Sposta a ' + maiuscola(fmtSettBreve.format(daIso(calSpostaGiorno))) : 'Sposta';
    btn.onclick = () => {
      if (!calSpostaGiorno) return;
      if (calDa === 'lavoro') calDa = null;   // spostato davvero: non si riapre il lavoro
      const giorno = calSpostaGiorno; calSpostaGiorno = null;
      spostaLavoro(l, giorno); chiudiCalFoglio();
    };
  } else if (vistaCal === 'giorni' && calRipeti) {
    $('q-titolo').textContent = 'Scegli la data';
    const dataRip = ripeti.startsWith('custom:') ? ripeti.slice(7) : quando;
    riempiGriglia(g, meseFoglio, dataRip, giorno => {
      ripeti = 'custom:' + giorno; disegnaRipeti();
      setTimeout(chiudiCalFoglio, 250);
    }, false);
  } else if (vistaCal === 'giorni') {
    const n = quantiGiorni();
    if (n > 1) {
      $('q-titolo').textContent = rangeStart
        ? `Fino a che giorno? (da ${breveGiorno(rangeStart)})`
        : 'Da che giorno?';
      // (16/12) Con "Più giorni" il nuovo da–a prende il posto del vecchio, come nei calendari dei viaggi
      const evidenziati = rangeStart ? (piuGiorniFoglio ? [rangeStart] : [...dateScelte, rangeStart]) : dateScelte;
      riempiGriglia(g, meseFoglio, evidenziati, s => {
        const eraRange = rangeStart !== null;
        tocca(s);
        if (eraRange) {
          // un giorno solo (stesso giorno due volte): non è più di un giorno
          if (piuGiorniFoglio && dateScelte.length < 2) { quando = dateScelte[0] || s; dateScelte = []; piuGiorniFoglio = false; durata = Math.min(durataSolita, oreGiornata); }
          else durata = dateScelte.length * oreGiornata;
          disegnaDurata();
        }
        disegnaCalFoglio(); disegnaQuando();
        if (eraRange) setTimeout(chiudiCalFoglio, 300);  // range completato: chiudi
      }, true);
      // (16/12, come Booking) primo e ultimo giorno pieni, quelli in mezzo con una fascia chiara
      if (piuGiorniFoglio && !rangeStart && dateScelte.length > 1) {
        const ds = dateOrdinate(), da = ds[0], a = ds[ds.length - 1];
        g.querySelectorAll('.g[data-s]').forEach(b => {
          const s = b.dataset.s;
          if (s === da) b.classList.add('r-inizio'); else if (s === a) b.classList.add('r-fine'); else if (s > da && s < a) b.classList.add('r-mezzo');
        });
      } else if (piuGiorniFoglio && rangeStart) g.querySelector(`.g[data-s="${rangeStart}"]`)?.classList.add('r-inizio', 'r-solo');
      const btnDes = $('q-deseleziona');
      if (btnDes) {
        btnDes.hidden = dateScelte.length === 0;
        btnDes.onclick = () => {
          dateScelte = []; rangeStart = null; quandoFisso = false;
          disegnaCalFoglio(); disegnaQuando();
        };
      }
    } else {
      const btnDes = $('q-deseleziona'); if (btnDes) btnDes.hidden = true;
      $('q-titolo').textContent = 'Scegli il giorno';
      riempiGriglia(g, meseFoglio, quando, s => {
        quando = s; quandoFisso = true; disegnaCalFoglio(); disegnaQuando();
        setTimeout(chiudiCalFoglio, 200);
      }, true);
    }
  } else if (vistaCal === 'mesi') {
    g.innerHTML = Array.from({ length: 12 }, (_, i) => {
      const passato = !(calScegli && !calScegli.soloFuturi) && (a < OGGI.getFullYear() || (a === OGGI.getFullYear() && i < OGGI.getMonth()));   // per una spesa vanno bene anche i mesi passati
      return `<button data-m="${i}" class="${i === m ? 'attivo' : ''}"${passato ? ' disabled' : ''}>${maiuscola(fmtMeseCorto.format(new Date(a, i, 1)))}</button>`;
    }).join('');
    g.querySelectorAll('button').forEach(b => { b.onclick = () => { meseFoglio = new Date(a, +b.dataset.m, 1); vistaCal = 'giorni'; disegnaCalFoglio(); }; });
  } else {
    const passatiOk = !!(calScegli && !calScegli.soloFuturi);   // spese e date passate: anche gli anni prima
    const primo = OGGI.getFullYear() - (passatiOk ? 2 : 0);
    g.innerHTML = Array.from({ length: 6 }, (_, i) => `<button data-a="${primo + i}" class="${primo + i === a ? 'attivo' : ''}">${primo + i}</button>`).join('');
    g.querySelectorAll('button').forEach(b => { b.onclick = () => { meseFoglio = new Date(+b.dataset.a, m, 1); if (!passatiOk && meseFoglio < new Date(OGGI.getFullYear(), OGGI.getMonth(), 1)) meseFoglio = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1); vistaCal = 'mesi'; disegnaCalFoglio(); }; });
  }
}
$('q-mese').onclick = () => { vistaCal = vistaCal === 'mesi' ? 'giorni' : 'mesi'; disegnaCalFoglio(); };
$('q-anno').onclick = () => { vistaCal = vistaCal === 'anni' ? 'giorni' : 'anni'; disegnaCalFoglio(); };
// Le frecce: nei giorni cambiano mese, nei mesi cambiano anno
const sposta = n => { meseFoglio = vistaCal === 'mesi' ? new Date(meseFoglio.getFullYear() + n, meseFoglio.getMonth(), 1) : new Date(meseFoglio.getFullYear(), meseFoglio.getMonth() + n, 1); disegnaCalFoglio(); };
$('q-prima').onclick = () => sposta(-1);
$('q-dopo').onclick = () => sposta(1);
$('q-chiudi').onclick = chiudiCalFoglio;
$('q-pop').addEventListener('click', e => { if (e.target === $('q-pop')) chiudiCalFoglio(); });

function leggiPrezzo(t, max = CIFRA_MAX) {
  t = String(t).replace(/[€\s]/g, '');
  // Con la virgola, i punti sono separatori delle migliaia (1.200,50 = 1200,50)
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  // Senza virgola, 1.200 o 12.345 (punto e tre cifre) sono migliaia, non decimali
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (t === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Number(t) > max ? NaN : Number(t);   // (12/12) oltre un milione: cifra sbagliata (prima il prezzo entrava, il pagamento no)
}
const CIFRA_MAX = 1e6;
// Il messaggio giusto per un prezzo che non va: troppo grande, o scritto male
function erroreCifra(t) {
  const n = Number(String(t || '').replace(/[€\s.]/g, '').replace(',', '.'));
  if (/^s*-/.test(String(t || ''))) return 'Il prezzo non può essere col meno: scrivi per esempio 80 oppure 80,50';   // (18/12, collaudo)
  return n > CIFRA_MAX ? 'Cifra troppo grande: al massimo 1.000.000 €' : 'Scrivi il prezzo così: 80 oppure 80,50';
}

// (18/12, collaudo) La scritta rossa sparisce appena correggi: prima restava finché non toccavi di nuovo Salva
$('foglio').addEventListener('input', e => { if (e.target.matches && e.target.matches('#f-prezzo, #f-nome') && !$('f-errore').hidden) $('f-errore').hidden = true; });

function salva() {
  if (salvando) return;                      // niente doppioni con tocchi ripetuti
  if (modoFoglio === 'modifica') return salvaModifica(true);
  if (modoFoglio === 'cliente') return salvaNuovoCliente();
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (1/1) prova finita col foglio aperto: sale il foglio e quello che hai scritto resta (prima la bozza si perdeva)
  // (30/12) Nome scritto a mano uguale a un cliente che c'è già (anche con maiuscole diverse): è lui, non un doppione
  // (1/1, controllo generale) anche con le parole in un altro ordine, "Sig." davanti, due spazi o l'apostrofo curvo (come fa la voce)
  if (!clienteScelto) { const scritto = pulisciNome($('f-nome').value), gia = scritto && clientiConosciuti().find(c => stessoCliente(c.nome, scritto)); if (gia) clienteScelto = datiCliente(gia.nome); }
  const nome = clienteScelto ? clienteScelto.nome : pulisciNome($('f-nome').value);
  const prezzo = leggiPrezzo($('f-prezzo').value);
  const n = quantiGiorni(), mancano = n > 1 ? n - dateScelte.length : 0;
  const errore = !nome ? 'Scrivi il nome del cliente' : clienteEliminato(nome) ? NOME_RISERVATO : Number.isNaN(prezzo) ? erroreCifra($('f-prezzo').value)
    : mancano > 0 ? `Scegli ancora ${mancano === 1 ? '1 giorno' : mancano + ' giorni'} nel "Quando"`
    : chiedeFinoA(ripeti) && !ripetiFino ? 'Scegli fino a quando si ripete' : '';
  $('f-errore').textContent = errore; $('f-errore').hidden = !errore;
  if (errore) return;
  if (fermaClienteNuovo(nome)) return;   // (24/12) piano gratis: oltre i 20 clienti non ne nascono di nuovi (quelli che ci sono restano)
  salvando = true;
  buttaBozza();   // (12/12) salvato: la bozza non serve più
  const salvaBt = $('f-salva');
  if (salvaBt) { salvaBt.disabled = true; salvaBt.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="24" height="24">' + ICONE['ok'] + '</svg>Salvato'; }
  const nuovo = {
    id: nuovoIdLavoro(), nome, data: quando, fatto: false, prezzo,
    dove: (clienteScelto && clienteScelto.dove) || ($('f-dove').value.trim() === 'Via' ? '' : $('f-dove').value.trim()),
    tipo: clienteScelto ? clienteScelto.tipo : tipo,
    durata,
    ora,
    cosa: $('f-cosa').value.trim(),
  };
  // (16/12) Fine scelta: si tiene, e per un lavoro di un giorno dà anche la durata del calendario
  if (oraVera(ora) && oraFineFoglio && minutiOra(oraFineFoglio) > minutiOra(ora)) { nuovo.fine = oraFineFoglio; if (!(n > 1)) nuovo.durata = Math.round((minutiOra(oraFineFoglio) - minutiOra(ora)) / 15) / 4; }
  if (n > 1) nuovo.date = dateOrdinate();
  lavoroAggiungi(nuovo);
  dbSalva();   // (1/1, controllo generale) si scrive SUBITO: prima il tasto diceva "Salvato" ma la scrittura partiva dopo 350 ms e dopo il ridisegno (app chiusa in quel momento = lavoro perso)
  if (typeof contaTocco === 'function') contaTocco('lavoro_nuovo');   // (16/12) a mano (a voce lo conta l'assistente)
  forseChiediNotifiche(nuovo);   // (5/12) primo lavoro per domani: "Te lo ricordo domattina?"
  const e = prendiExtra(nome);
  if (!clienteScelto) {
    const telNuovi = leggiTelefoni();
    if (telNuovi && telNuovi.length) e.tel = telNuovi;
    if (colore) e.colore = colore; // il campo vuoto non cancella il colore di un cliente già esistente
    const noteNuove = $('f-note').value.trim();
    if (noteNuove) e.note = noteNuove;
    if (semestrale || tipo === 'Condominio') { e.semestrale = semestrale; e.mesiSemestrale = mesiSemestrale; } // condominio: si ricorda anche il "no"
  }
  let ripetuti = 0;
  if (ripeti !== 'no') { e.ripeti = ripeti; e.ripetiFino = chiedeFinoA(ripeti) ? ripetiFino : ''; togliRipetuti(nome, nuovo.cosa); ripetuti = generaSerie(nuovo, ripeti, e.ripetiFino); }
  const tagliata = ripetuti ? notaSerieTagliata() : '';   // (1/1) serie più lunga di 59 volte: lo dice
  costiDelFoglioIn(nuovo);   // (16/12) Costi e Con chi? del Nuovo lavoro
  setTimeout(() => {
    // Dopo il salvataggio non si apre il giorno: si torna a dove eri (home, o le notifiche se venivi da lì)
    chiudiFoglio();
    tutto();
    const nuovaCarta = document.querySelector(`#agenda .lavoro[data-id="${nuovo.id}"]`);   // il lavoro appena salvato si illumina
    if (nuovaCarta) nuovaCarta.classList.add('appena-salvato');
    if (ripetuti) avvisa(`Salvato: ${nome}, ${nomeGiorno(quando).toLowerCase()}${ripetuti ? ` (+${ripetuti} ripetuti)` : ''}${tagliata ? '. ' + tagliata : ''}`);
    if (!$('scheda').hidden) disegnaScheda();
  }, 350);
}

// Modifica cliente: i dati cambiano su tutti i suoi lavori e pagamenti.
// Si salva da solo a ogni cambio (chiudi = false) e quando il foglio si chiude.
// Non tocca "cosa c'è da fare" né la durata dei lavori: in questo foglio quei campi non ci sono
// (prima li prendeva dall'ultimo "Nuovo lavoro" aperto e li scriveva su TUTTI i lavori del cliente).
let _salvaModTimer = 0;
function salvaModificaPresto() { clearTimeout(_salvaModTimer); _salvaModTimer = setTimeout(() => { if (modoFoglio === 'modifica' && !$('foglio').hidden && salvaModifica(false)) segnaSalvato($('foglio')); }, 300); }
$('foglio').addEventListener('change', () => { if (modoFoglio === 'modifica') salvaModificaPresto(); });
$('foglio').addEventListener('click', e => { if (modoFoglio === 'modifica' && e.target.closest('button') && !e.target.closest('.chiudi')) salvaModificaPresto(); });
function salvaModifica(chiudi = true) {
  _ritornaInboxKey = null;
  // (1/1, controllo generale) Il nome ripulito (spazi doppi, apostrofo curvo) e confrontato come fa la voce: prima "Mario  Rossi" con
  // due spazi passava, e restavano due clienti che a schermo si leggevano uguali. "Cliente eliminato #N" è riservato.
  const vecchio = nomeInModifica, nuovo = pulisciNome($('f-nome').value);
  // (21/12) il cliente stesso non conta: prima non si poteva correggere una maiuscola ("mario rossi" → "Mario Rossi")
  const doppio = nuovo !== vecchio && clientiConosciuti().some(x => x.nome !== vecchio && stessoCliente(x.nome, nuovo));
  const errore = !nuovo ? 'Scrivi il nome del cliente' : nuovo !== vecchio && clienteEliminato(nuovo) ? NOME_RISERVATO : doppio ? 'Hai già un cliente con questo nome: aggiungi qualcosa per distinguerlo (es. la via)' : '';
  $('f-errore').textContent = errore; $('f-errore').hidden = !errore;
  if (errore) return false;
  const e = prendiExtra(vecchio);
  const ripetiPrima = e.ripeti, finoPrima = e.ripetiFino || '';
  for (const l of lavori) if (l.nome === vecchio) {
    lavoroAggiorna(l, { nome: nuovo, dove: $('f-dove').value.trim(), tipo });
  }
  pagamentiRinominaCliente(vecchio, nuovo);
  if (nuovo !== vecchio) {
    // (4/12) anche i preventivi e le note rapide del cliente: prima restavano col nome vecchio e WhatsApp partiva senza numero
    for (const p of preventivi) if (p.clienteNome === vecchio) p.clienteNome = nuovo;
    for (const n of noteRapide) {
      if (n.testo && n.testo.startsWith(`[${vecchio}]`)) n.testo = `[${nuovo}]` + n.testo.slice(vecchio.length + 2);
      if (n.titolo && n.titolo.startsWith(`${vecchio}:`)) n.titolo = nuovo + n.titolo.slice(vecchio.length);
    }
    if (_prevBozzaCliente === vecchio) _prevBozzaCliente = nuovo;
    if (cronometro && cronometro.nome === vecchio) cronometro.nome = nuovo;
  }
  delete extra[vecchio];
  // (13/12) Indirizzo e tipo anche nel cliente, non solo nei suoi lavori: chi non ha ancora lavori (es. preso dalla
  // rubrica) perdeva l'indirizzo appena uscito, anche se l'app diceva "Salvato"
  extra[nuovo] = { ...e, dove: $('f-dove').value.trim(), tipo, tel: leggiTelefoni(), note: $('f-note').value.trim(), colore, ripeti, ripetiFino: chiedeFinoA(ripeti) ? ripetiFino : '', impegnativo: $('f-impegnativo')?.getAttribute?.('aria-checked') === 'true' };
  // (15/12) "Paga ogni" non è più nel foglio: un condominio tiene i mesi che aveva; chi non è condominio non paga a semestri
  if (tipo !== 'Condominio') { delete extra[nuovo].semestrale; delete extra[nuovo].mesiSemestrale; }
  let ripetuti = 0;
  // (7/12) si rifà la serie quando cambia la ripetizione o il "fino a"; se manca ancora il "fino a", si aspetta che lo scelga
  if ((ripeti !== ripetiPrima || (chiedeFinoA(ripeti) ? ripetiFino : '') !== finoPrima) && !(chiedeFinoA(ripeti) && !ripetiFino)) {
    togliRipetuti(nuovo);
    const m = modelloRipetizione(nuovo);
    if (m && ripeti !== 'no') ripetuti = generaSerie(m, ripeti, ripetiFino);
  }
  nomeInModifica = nuovo;
  schedaNome = nuovo;
  dbSalva();
  if (chiudi) { modoFoglio = 'nuovo'; chiudiFoglio(); }
  tutto(); if (!$('scheda').hidden) disegnaScheda();
  if (ripetuti) avvisa(`${ripetuti} lavori messi in calendario${notaSerieTagliata() ? '. ' + notaSerieTagliata() : ''}`);
  return true;
}
