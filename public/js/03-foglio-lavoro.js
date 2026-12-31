// 03-foglio-lavoro.js — Il foglio per aggiungere o modificare un lavoro: cliente, tipo, colore, ripetizioni, a che ora, quanto dura.

// ======== FOGLIO NUOVO LAVORO / MODIFICA ========
function preparaFoglio(modo) {
  modoFoglio = modo; salvando = false; clienteScelto = null;
  $('f-titolo').textContent = modo === 'nuovo' ? 'Nuovo lavoro' : modo === 'cliente' ? 'Nuovo cliente' : 'Modifica cliente';
  // (19/12, controllo) solo il Nuovo lavoro si chiude senza salvare: cliente nuovo e modifica si salvano da soli
  $('f-chiudi').setAttribute('aria-label', modo === 'nuovo' ? 'Chiudi senza salvare' : 'Chiudi');
  // (15/12) Nuovo cliente e Modifica cliente uguali: nome, indirizzo, telefono, tipo, colore, note (+ "Nei preventivi" in modifica).
  // Niente durata, ora, "si ripete" né "paga ogni": sono del lavoro, non del cliente
  $('foglio').classList.toggle('solo-cliente', modo === 'cliente' || modo === 'modifica');
  $('f-lavoro').hidden = modo !== 'nuovo';
  $('f-errore').hidden = true;
  $('f-salva').disabled = false; $('f-salva').textContent = 'Salva';
  // Modifica cliente: niente tasto Salva, ogni cambio si salva da solo (vocabolario: cose nuove = Salva, modifiche = da sole)
  const riga = $('f-salva').closest('.f-piede-riga'); if (riga) riga.hidden = modo === 'modifica' || modo === 'cliente';   // (18/12) anche Nuovo cliente si salva da solo, uscendo
  const pw = $('f-prev-wrap'); if (pw) pw.hidden = modo !== 'modifica';   // (9/12) "Cliente impegnativo" solo per un cliente che c'è già
}
// (9/12) Cliente impegnativo: l'interruttore nel foglio Modifica cliente (si salva da solo, come il resto)
function mettiImpegnativo(si) {
  const b = $('f-impegnativo'); if (!b) return;
  b.classList.toggle('acceso', si); b.setAttribute('aria-checked', si ? 'true' : 'false');
  const perc = typeof prevDatiV2 === 'function' && prevDatiV2(prevDati)?.scomodo?.cliente;
  const sotto = $('f-impegnativo-sotto');
  if (sotto) sotto.textContent = perc ? `Nei suoi preventivi il lavoro costa il ${perc}% in più. Lui non lo vede.` : 'Nei suoi preventivi il prezzo sale. Lui non lo vede.';
}
if ($('f-impegnativo')) $('f-impegnativo').onclick = () => mettiImpegnativo($('f-impegnativo').getAttribute('aria-checked') !== 'true');
function mostraFoglio() { salvando = false; // ogni apertura riabilita Salva (dopo un salvataggio il blocco restava attivo)
  $('foglio').hidden = false; document.body.classList.add('bloccato'); $('foglio').querySelector('.f-corpo').scrollTop = 0; }

// (1/1, scelta del titolare: "Casella già pronta") Nei fogli NUOVI (lavoro, cliente, spesa) la casella principale è già attiva e la tastiera
// sale da sola: un tocco in meno. Si fa subito, nello stesso giro del tocco che apre il foglio (su iPhone la tastiera sale solo così).
// Mai quando si apre una cosa già salvata per cambiarla. Senza scorrere: quando la tastiera è su ci pensa adattaFoglioTastiera (11c).
function casellaPronta(el) {
  if (!el || typeof el.focus !== 'function') return;
  try { el.focus({ preventScroll: true }); } catch (e) { /* niente */ }
}
function apriFoglio(giorno, perCliente) {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  if (fermaEliminato(perCliente)) return;
  preparaFoglio('nuovo');
  // Giorno già scelto: quello toccato sul calendario; altrimenti il primo dei giorni migliori
  const g = giorno || (scelto > tra(0) ? scelto : null);
  tipo = TIPI[0]; durata = Math.min(durataSolita, oreGiornata); colore = ''; ripeti = 'no'; ripetiFino = ''; ora = ''; oraFineFoglio = ''; costiFoglio = []; conChiFoglio = null; piuGiorniFoglio = false; semestrale = false; mesiSemestrale = []; semCfgAperto = false; rotellaLavoro.reset();
  quandoFisso = !!g;
  quando = g || giorniMigliori()[0] || tra(0);   // (1/1) calendario pieno per 90 giorni: il foglio si apre lo stesso, su oggi (prima "Qualcosa non è andato")
  dateScelte = []; allineaDate();
  for (const id of ['f-nome', 'f-dove', 'f-tel', 'f-note', 'f-cosa', 'f-prezzo']) $(id).value = '';
  $('f-dove').value = 'Via ';
  $('f-tel-wrap').querySelectorAll('.tel-riga:not(:first-of-type)').forEach(r => r.remove());
  aggiornaPlusTel();
  $('f-avanzate').open = false;
  $('f-avanzate').querySelectorAll('.avanzate-sotto').forEach(d => { d.open = true; });   // (17/12 sera) dentro Altre opzioni tutto in vista, come nella prova prove/home-tutto
  disegnaTipo(); disegnaDurata(); disegnaPrezzoDrum(); disegnaColori(); disegnaRipeti(); disegnaComuni(); disegnaOra(); disegnaSemestrale();
  // Dalla scheda cliente: cliente già scelto, e il suo ultimo lavoro già scritto (cosa, prezzo, durata)
  if (perCliente) {
    clienteScelto = datiCliente(perCliente);
    const ultimo = lavori.filter(l => l.nome === perCliente && !l.iniziale).sort((a, b) => b.data.localeCompare(a.data))[0];
    if (ultimo) { $('f-cosa').value = ultimo.cosa || ''; $('f-prezzo').value = ultimo.prezzo != null ? String(ultimo.prezzo).replace('.', ',') : ''; durata = ultimo.durata && ultimo.durata <= oreGiornata ? ultimo.durata : Math.min(durataSolita, oreGiornata); }   // (16/12) niente scelta della durata: mai più giorni ereditati
    disegnaDurata(); disegnaPrezzoDrum(); disegnaComuni();
    if (!quandoFisso) quando = giorniMigliori()[0] || quando;
    dateScelte = []; allineaDate();
  }
  $('f-bozza').hidden = true;
  if (!perCliente) riprendiBozza();
  aggiornaCliente(); disegnaQuando();
  mostraFoglio();
  // (12/12) niente tastiera da sola… (1/1, scelta del titolare) …ora sì, sulla casella del nome, se il cliente non è già scelto
  // (dalla scheda del cliente o da una bozza ripresa col cliente resta com'era: lì non c'è un nome da scrivere)
  if (!clienteScelto) casellaPronta($('f-nome'));
}

// ======== BOZZA DEL NUOVO LAVORO (12/12, scelta del titolare) ========
// Quello che scrivi in "Nuovo lavoro" resta da parte finché non premi Salva: se il foglio si chiude
// (indietro, ✕, Android che chiude l'app) lo ritrovi riaprendolo. "Svuota" lo butta. Dura un giorno.
const BOZZA_CAMPI = ['f-nome', 'f-cosa', 'f-prezzo', 'f-dove', 'f-tel', 'f-note'];
const bozzaVuota = b => !b || (!b['f-nome'] && !b['f-cosa'] && !b['f-prezzo'] && !b['f-note'] && (!b['f-tel']) && (!b['f-dove'] || b['f-dove'] === 'Via '));
function tieniBozza() {
  if (modoFoglio !== 'nuovo' || $('foglio').hidden) return;
  const b = { t: Date.now(), cliente: clienteScelto ? clienteScelto.nome : '' };
  BOZZA_CAMPI.forEach(id => { b[id] = $(id).value; });
  try { if (bozzaVuota(b) && !b.cliente) localStorage.removeItem('bozza-lavoro'); else localStorage.setItem('bozza-lavoro', JSON.stringify(b)); } catch (e) {}
}
function buttaBozza() { try { localStorage.removeItem('bozza-lavoro'); } catch (e) {} }
function riprendiBozza() {
  let b = null; try { b = JSON.parse(localStorage.getItem('bozza-lavoro') || 'null'); } catch (e) {}
  if (!b || Date.now() - b.t > 24 * 3600000 || (bozzaVuota(b) && !b.cliente)) { buttaBozza(); return; }
  BOZZA_CAMPI.forEach(id => { if (typeof b[id] === 'string') $(id).value = b[id]; });
  if (b.cliente && clientiConosciuti().some(c => c.nome === b.cliente)) clienteScelto = datiCliente(b.cliente);
  disegnaPrezzoDrum(); disegnaComuni();
  $('f-bozza').hidden = false;
}
$('foglio').addEventListener('input', tieniBozza);
$('foglio').addEventListener('change', tieniBozza);
$('f-bozza-svuota').onclick = () => { buttaBozza(); apriFoglio(quandoFisso ? quando : null); };

// (15/12) Nuovo cliente (icona in alto in Clienti, solo lì): un cliente senza lavori, come quelli presi dalla rubrica
function apriNuovoCliente() {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  preparaFoglio('cliente');
  tipo = TIPI[0]; colore = ''; ripeti = 'no'; ripetiFino = ''; semestrale = false; mesiSemestrale = [];
  for (const id of ['f-nome', 'f-dove', 'f-tel', 'f-note']) $(id).value = '';
  $('f-dove').value = 'Via ';
  $('f-tel-wrap').querySelectorAll('.tel-riga:not(:first-of-type)').forEach(r => r.remove());
  aggiornaPlusTel();
  $('f-avanzate').open = true;
  $('f-avanzate').querySelectorAll('.avanzate-sotto:not(.solo-lavoro)').forEach(d => { d.open = true; });   // tipo, colore e note già aperti
  disegnaTipo(); disegnaColori();
  aggiornaCliente();
  mostraFoglio();
  casellaPronta($('f-nome'));   // (1/1) casella già pronta
}
function salvaNuovoCliente() {
  const nome = maiuscola(pulisciNome($('f-nome').value));
  const doppio = nome && clientiConosciuti().some(x => normalizza(x.nome) === normalizza(nome));
  // (1/1, controllo generale) Anche scritto in un altro modo ("Rossi Mario", "Sig. Mario Rossi", apostrofo curvo) è lo stesso cliente:
  // a voce e dalla rubrica l'app lo capiva già, a mano nasceva un doppione. Qui lo dice e fa il nome di quello che c'è.
  const simile = nome && !doppio ? clientiConosciuti().find(x => stessoCliente(x.nome, nome)) : null;
  const errore = !nome ? 'Scrivi il nome del cliente' : clienteEliminato(nome) ? NOME_RISERVATO
    : doppio ? 'Hai già un cliente con questo nome: aggiungi qualcosa per distinguerlo (es. la via)'
    : simile ? `Hai già «${simile.nome}»: se è un altro, aggiungi qualcosa per distinguerlo (es. la via)` : '';
  $('f-errore').textContent = errore; $('f-errore').hidden = !errore;
  if (errore) return;
  if (fermaClienteNuovo(nome)) return;   // (24/12) piano gratis: massimo 20 clienti
  salvando = true;
  if (typeof contaTocco === 'function') contaTocco('cliente_nuovo');
  const dove = $('f-dove').value.trim();
  Object.assign(prendiExtra(nome), { registrato: true, dove: dove === 'Via' ? '' : dove, tipo, tel: leggiTelefoni(), note: $('f-note').value.trim(), colore });
  dbSalva();
  chiudiFoglio(); tutto();
  apriScheda(nome);   // si vede subito la sua scheda: da lì "Nuovo lavoro" se serve
}

function apriModifica(nome) {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  if (fermaEliminato(nome)) return;
  preparaFoglio('modifica');
  nomeInModifica = nome;
  const c = datiCliente(nome);
  tipo = c.tipo; colore = coloreSicuro(c.colore); ripeti = String(c.ripeti || 'no');   // (1/1) colore e "si ripete" ripuliti: possono arrivare da una copia dei dati   // (12/12) clienti senza "si ripete" (es. dalla rubrica): prima il foglio si inceppava
  // (13/12) Queste due erano finite per sbaglio dentro il commento qui sopra: restavano quelle del cliente aperto prima
  ripetiFino = prendiExtra(nome).ripetiFino || ''; semestrale = pagaASemestri(nome);
  mesiSemestrale = semestrale ? ((c.mesiSemestrale && c.mesiSemestrale.length) ? c.mesiSemestrale : [6, 12]) : [];
  semCfgAperto = false; disegnaSemestrale();
  $('f-nome').value = c.nome; $('f-dove').value = c.dove; $('f-note').value = c.note || '';   // (18/12) clienti senza nota (copie vecchie, rubrica): prima si leggeva "undefined"
  mettiImpegnativo(!!c.impegnativo);
  const telsM = (c.tel || '').split('\n').filter(Boolean);
  const wrapM = $('f-tel-wrap');
  wrapM.querySelectorAll('.tel-riga:not(:first-of-type)').forEach(r => r.remove());
  $('f-tel').value = telsM[0] || '';
  telsM.slice(1).forEach(t => { const inp = aggiungiTelInput(); if (inp) inp.value = t; });
  aggiornaPlusTel();
  $('f-avanzate').open = true;
  $('f-avanzate').querySelectorAll('.avanzate-sotto:not(.solo-lavoro)').forEach(d => { d.open = true; });   // (15/12) come in Nuovo cliente: tutto in vista
  disegnaTipo(); disegnaColori(); disegnaRipeti();
  aggiornaCliente();
  mostraFoglio();
}
function chiudiFoglio() {
  // (18/12, prova prove/clienti-nuovo) Nuovo cliente senza Salva: uscendo, se c'è il nome il cliente nasce
  // (e si apre la sua scheda); senza nome non resta niente. Con un nome già usato il foglio resta aperto e lo dice
  if (modoFoglio === 'cliente' && !$('foglio').hidden && !salvando && $('f-nome').value.trim()) return salvaNuovoCliente();
  // Modifica cliente: chiudendo si salva quello che è rimasto da salvare (es. un campo ancora col cursore dentro)
  if (modoFoglio === 'modifica' && !$('foglio').hidden) {
    clearTimeout(_salvaModTimer);
    if (!salvaModifica(false)) avvisa('Questo nome non va bene: è rimasto quello di prima');
    modoFoglio = 'nuovo';
  }
  // Ripristina il footer normale se eravamo in conferma-inbox
  if (modoFoglio === 'conferma-inbox') {
    $('f-piede').innerHTML = `<p class="errore" id="f-errore" hidden></p>
      <div class="f-piede-riga">
        <button class="salva" id="f-salva">Salva</button>
      </div>`;
    $('f-salva').onclick = salva;
    modoFoglio = 'nuovo';
  }
  // (16/12) Nuovo lavoro chiuso con qualcosa scritto e senza salvare: forse il foglio è troppo lungo
  if (modoFoglio === 'nuovo' && !salvando && !$('foglio').hidden && typeof contaTocco === 'function'
    && !bozzaVuota(Object.fromEntries(BOZZA_CAMPI.map(id => [id, $(id).value])))) contaTocco('lavoro_lasciato');
  if (modoFoglio === 'cliente') modoFoglio = 'nuovo';
  $('foglio').classList.remove('solo-cliente');
  $('foglio').hidden = true;
  if ($('scheda').hidden) document.body.classList.remove('bloccato');
  if (_ritornaInboxKey) { const k = _ritornaInboxKey; _ritornaInboxKey = null; apriInbox(k); }
}

// Etichetta: i colori pronti, quelli scelti dalla tavolozza, e il tasto "+" per sceglierne un altro
const coloriMiei = [];
// Piccolo anello di barre per il tasto "+": anticipa com'è fatta la tavolozza
const minianello = (() => {
  let s = '<svg width="34" height="34" viewBox="0 0 40 40">';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI, x1 = 20 + 11 * Math.cos(a), y1 = 20 + 11 * Math.sin(a), x2 = 20 + 18 * Math.cos(a), y2 = 20 + 18 * Math.sin(a);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="hsl(${i * 15},75%,55%)" stroke-width="3" stroke-linecap="round"/>`;
  }
  return s + '<text x="20" y="25" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">+</text></svg>';
})();
let _etMod = false;
function disegnaColori() {
  // (1/1, controllo generale) Solo colori veri: i "colori miei" e il colore del cliente possono arrivare da una copia dei dati
  const tutti = [...COLORI, ...coloriMiei.map(c => [c, 'Colore scelto'])].filter(([c], i) => c ? !!coloreSicuro(c) : i === 0).map(([c, n]) => [c, sicuro(n)]);
  if (coloreSicuro(colore) && !tutti.some(([c]) => c === colore)) tutti.push([colore, 'Colore scelto']);
  const matitaSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">' + ICONE['modifica'] + '</svg>';
  const doneSvg  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">' + ICONE['ok'] + '</svg>';
  const bottoni = tutti.map(([c, n]) => {
    if (_etMod && c) return `<button type="button" class="et-togli" data-c="${c}" style="--c:${c}" aria-label="Togli ${n}"><span>✕</span></button>`;
    return `<button type="button" class="${c ? '' : 'nessuno'}${c === colore ? ' attivo' : ''}" style="--c:${c || 'var(--carta)'}" data-c="${c}" role="radio" aria-checked="${c === colore}" aria-label="${n}">${c ? (c === colore ? iconaLinea('ok') : '') : 'No'}</button>`;
  }).join('');
  $('f-colore').innerHTML = bottoni
    + `<button type="button" class="piu" id="f-colore-piu" aria-label="Un altro colore">${minianello}</button>`;
  // (7/12) La matita sta accanto al titolo "Colore del cliente" (prima era un quadrato sotto i colori)
  const mod = $('f-et-mod');
  if (mod) { mod.classList.toggle('attivo', _etMod); mod.setAttribute('aria-label', _etMod ? 'Fine modifica' : 'Modifica i colori'); mod.innerHTML = _etMod ? doneSvg : matitaSvg; }
  $('f-colore').querySelectorAll('button[data-c]').forEach(b => {
    b.onclick = () => {
      if (_etMod) {
        const c = b.dataset.c;
        const iPronto = COLORI.findIndex(([x]) => x === c);
        if (iPronto > 0) COLORI.splice(iPronto, 1); else { const iM = coloriMiei.indexOf(c); if (iM >= 0) coloriMiei.splice(iM, 1); }
        if (colore === c) colore = '';
      } else { colore = b.dataset.c; }
      disegnaColori();
    };
  });
  $('f-colore-piu').onclick = () => {
    if (COLORI.length - 1 + coloriMiei.length >= 7) { avvisa('Massimo 7 colori: togli un colore prima di aggiungerne uno'); return; }
    apriTavolozza(c => { if (!coloriMiei.includes(c)) coloriMiei.push(c); if (!_etMod) colore = c; disegnaColori(); });
  };
  // dentro il titolo: il tocco non deve aprire/chiudere la tendina, ma se è chiusa la apre
  if (mod) mod.onclick = e => { e.preventDefault(); e.stopPropagation(); const d = mod.closest('details'); if (d && !d.open) { d.open = true; _etMod = true; } else _etMod = !_etMod; disegnaColori(); };
}

// Tavolozza: tante barre in cerchio, una per ogni tinta e sfumatura (dal centro: più scura → più chiara)
let coloreProva = '', dopoTavolozza = null;
function apriTavolozza(fatto) {
  dopoTavolozza = fatto;
  const TINTE = 36, SFUMATURE = [32, 45, 58, 72];
  let s = '';
  for (let i = 0; i < TINTE; i++) {
    const a = (i / TINTE) * 2 * Math.PI - Math.PI / 2;
    SFUMATURE.forEach((luce, j) => {
      const r1 = 52 + j * 24, r2 = r1 + 18;
      const c = `hsl(${i * 10}, ${j === 3 ? 70 : 75}%, ${luce}%)`;
      s += `<line x1="${150 + r1 * Math.cos(a)}" y1="${150 + r1 * Math.sin(a)}" x2="${150 + r2 * Math.cos(a)}" y2="${150 + r2 * Math.sin(a)}" stroke="${c}" stroke-width="8" data-c="${c}"/>`;
    });
  }
  // Al centro i grigi, per chi vuole un'etichetta neutra
  ['#3a3f3b', '#7b837d', '#b8bfb9'].forEach((g, j) => { s += `<circle cx="${150 + (j - 1) * 20}" cy="150" r="8" fill="${g}" data-c="${g}" style="cursor:pointer"/>`; });
  $('pal-anello').innerHTML = s;
  coloreProva = '';
  mostraProva();
  $('pal-anello').querySelectorAll('[data-c]').forEach(el => {
    el.onclick = () => {
      $('pal-anello').querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      el.classList.add('sel'); coloreProva = el.dataset.c; mostraProva();
    };
  });
  $('pal-pop').hidden = false;
}
function mostraProva() {
  const l = $('pal-linea');
  l.classList.toggle('piena', !!coloreProva);
  l.style.background = coloreProva || '';
  l.innerHTML = coloreProva ? '' : '<span>Tocca una barra</span>';
  $('pal-salva').disabled = !coloreProva;
}
$('pal-indietro').onclick = () => { $('pal-pop').hidden = true; };
$('pal-salva').onclick = () => {
  if (!coloreProva) return;
  $('pal-pop').hidden = true;
  if (dopoTavolozza) dopoTavolozza(coloreProva);
};
$('pal-pop').addEventListener('click', e => { if (e.target === $('pal-pop')) $('pal-pop').hidden = true; });

// Si ripete: opzioni dirette, senza toggle
const fmtCorta = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: '2-digit' });
const ripetiBase = () => ripeti.startsWith('custom:') ? 'custom' : ripeti;
const ripetiDataCustom = () => ripeti.startsWith('custom:') ? ripeti.slice(7) : '';
// (17/12 sera, scelta del titolare) Si ripete: al posto del pallino pieno la spunta di Fatto, piccola; si disegna solo sulla scelta appena toccata
let _ripetiAppena = '';
function disegnaRipeti() {
  const elenco = $('f-ripeti');
  const m = modoFoglio === 'modifica' ? modelloRipetizione(nomeInModifica) : null;
  const partenza = modoFoglio === 'nuovo' ? quando : m && m.data;
  const opzioni = [
    ['no', 'Non si ripete', ''],
    ['sett', 'Ogni settimana', partenza ? 'prossima il ' + dataBreve(iso(volta(partenza, 'sett', 1))) : ''],
    ['2sett', 'Ogni 2 settimane', partenza ? 'prossima il ' + dataBreve(iso(volta(partenza, '2sett', 1))) : ''],   // (4/12) frequente per i prati in estate
    ['mese', 'Ogni mese', partenza ? 'prossima il ' + dataBreve(iso(volta(partenza, 'mese', 1))) : ''],
    ['anno', 'Ogni anno', partenza ? 'prossima il ' + dataBreve(iso(volta(partenza, 'anno', 1))) : ''],
    ['custom', 'Personalizzato', ''],
  ];
  const base = ripetiBase(), dataC = ripetiDataCustom();
  elenco.innerHTML = opzioni.map(([k, n, hint]) => `
    <label class="ripeti-opz${base === k ? ' attivo' : ''}${k === _ripetiAppena ? ' appena' : ''}">
      <input type="radio" name="f-ripeti-r" value="${k}"${base === k ? ' checked' : ''}><svg class="cf-segno" viewBox="0 0 24 24" aria-hidden="true"><circle class="cf-anello" cx="12" cy="12" r="10.5"/><path class="cf-spunta" d="M7.2 12.4l3.2 3.2 6.4-6.6" pathLength="100"/></svg>
      <span>${n}${hint ? ` <small style="font-weight:600;color:var(--testo-2)">${hint}</small>` : ''}</span>
    </label>
    ${k === 'custom' && base === 'custom' && dataC ? `<button type="button" class="ripeti-data-btn">${iconaLinea('calendario')}${nomeGiorno(dataC)}</button>` : ''}
    ${k === base && chiedeFinoA(k) && partenza ? htmlFinoA(partenza, ripetiFino) : ''}`).join('');
  _ripetiAppena = '';
  elenco.querySelectorAll('input[type=radio]').forEach(r => { r.onchange = () => { ripeti = r.value; _ripetiAppena = r.value; vibra(); disegnaRipeti(); if (r.value === 'custom') apriCalRipeti(); }; });
  const dataBt = elenco.querySelector('.ripeti-data-btn');
  if (dataBt) dataBt.onclick = () => apriCalRipeti();
  // (7/12) Fino a quando: tocco su una scelta, o "Altro giorno…" col calendario dell'app
  const fino = elenco.querySelector('.fino-a');
  if (fino) agganciaFinoA(fino, partenza, g => {
    ripetiFino = g; disegnaRipeti();
    if ($('f-errore').textContent === 'Scegli fino a quando si ripete') $('f-errore').hidden = true;   // scelto: via l'errore
    if (modoFoglio === 'modifica') salvaModificaPresto();
  });
  let nota = '';
  if (base === 'no') { nota = ''; }
  else if (base === 'custom') {
    nota = dataC ? `Prossima volta: ${fmtCorta.format(daIso(dataC))}.` : 'Scegli la prossima data.';
  } else if (chiedeFinoA(base) && !ripetiFino) {
    nota = modoFoglio === 'nuovo' || m ? 'Scegli fino a quando si ripete.' : 'Serve almeno un lavoro di questo cliente da ripetere.';
  } else {
    const fin = chiedeFinoA(base) ? `fino al ${dataBreve(ripetiFino)}` : 'per i prossimi 12 mesi';
    nota = modoFoglio === 'nuovo' ? `Lo segno nel calendario ${fin}.`
      : m ? `Ripete «${m.cosa || 'Lavoro'}» ${fin}.` : 'Serve almeno un lavoro di questo cliente da ripetere.';
  }
  $('f-ripeti-nota').textContent = nota; $('f-ripeti-nota').hidden = !nota;
}
// (7/12) "Fino a quando?": stesse scelte nel foglio e nelle Conferme. scelto = giorno già scelto ('' = nessuno).
function htmlFinoA(partenza, scelto) {
  // (1/1, controllo generale) Il "fino a" di un cliente può arrivare da una copia dei dati: vale solo se è una data (AAAA-MM-GG)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(scelto || ''))) scelto = '';
  const scelte = scelteFinoA(partenza), altro = scelto && !scelte.some(x => x[2] === scelto);
  const chip = (g, testo, sotto) => `<button type="button" class="chip${scelto === g ? ' attivo' : ''}" data-fino="${g}">${testo}${sotto ? `<small>${sotto}</small>` : ''}</button>`;
  return `<div class="per-lavoro fino-a" data-partenza="${partenza}"${scelto ? ` data-scelto="${scelto}"` : ''}><span>Fino a quando?</span><div class="per-lavoro-chips">`
    + scelte.map(([, n, g]) => chip(g, n, dataBreve(g))).join('')
    + `<button type="button" class="chip${altro ? ' attivo' : ''}" data-fino="altro">${altro ? 'Fino al' : 'Altro giorno…'}${altro ? `<small>${dataBreve(scelto)}</small>` : ''}</button>`
    + '</div></div>';
}
function agganciaFinoA(el, partenza, alScelto) {
  el.querySelectorAll('[data-fino]').forEach(b => { b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const fatto = g => { el.dataset.scelto = g; el.classList.remove('manca'); alScelto(g); };
    if (b.dataset.fino === 'altro') scegliGiorno(el.dataset.scelto || partenza, fatto, { titolo: 'Fino a quando si ripete?', soloFuturi: true });
    else fatto(b.dataset.fino);
  }; });
}

// Il lavoro da ripetere: il prossimo da fare (non già ripetuto), altrimenti l'ultimo fatto
function modelloRipetizione(nome) {
  const suoi = lavori.filter(l => l.nome === nome && !l.ripetuto).sort((a, b) => a.data.localeCompare(b.data));
  return suoi.find(l => !l.fatto && l.data >= tra(0)) || suoi[suoi.length - 1] || null;
}

// Mentre scrive il nome, mostra i clienti che ha già con quel nome
function aggiornaCliente() {
  const t = normalizza($('f-nome').value);
  $('campo-nome').hidden = !!clienteScelto;
  $('campo-tipo').hidden = !!clienteScelto;   // il tipo di un cliente già esistente è già noto
  $('campo-tipo').closest('details').hidden = !!clienteScelto;   // (16/12) e sparisce anche la tendina "Tipo cliente"
  $('f-scelto').hidden = !clienteScelto;
  $('campo-dove').hidden = !!clienteScelto && !!clienteScelto.dove; // cliente della rubrica senza via: la via si può ancora scrivere
  // Telefoni e colore sono del cliente: se è già tuo, si cambiano da "Modifica cliente"
  for (const id of ['f-tel', 'f-colore', 'f-note']) $(id).closest('.campo').hidden = !!clienteScelto;
  $('campo-semestrale').hidden = !!clienteScelto || tipo !== 'Condominio';
  if (modoFoglio === 'modifica' || modoFoglio === 'cliente') { $('f-trovati').hidden = true; return; }
  if (clienteScelto) {
    $('f-scelto').innerHTML = `<span><strong>${sicuro(clienteScelto.nome)}</strong><small>${sicuro(clienteScelto.dove || '')} · cliente già tuo</small></span><button id="f-cambia">Cambia</button>`;
    $('f-cambia').onclick = () => { clienteScelto = null; aggiornaCliente(); $('f-nome').focus(); };
    $('f-trovati').hidden = true;
    return;
  }
  // (4/12) si trova anche con le parole in un altro ordine ("rossi mario") o senza quello tra parentesi
  const pt = paroleNome($('f-nome').value);
  const trovati = t.length < 2 ? [] : clientiConosciuti().filter(c => normalizza(c.nome).includes(t) || (pt.length && pt.every(p => paroleNome(c.nome).some(q => q.startsWith(p))))).slice(0, 3);
  $('f-trovati').hidden = trovati.length === 0;
  $('f-trovati').innerHTML = trovati.length ? `<p>Ce l'hai già?</p>` + trovati.map((c, i) =>
    `<button class="trovato" data-i="${i}"><span><strong>${sicuro(c.nome)}</strong><small>${sicuro(c.dove || '')}</small></span><em>Usa questo</em></button>`).join('') : '';
  $('f-trovati').querySelectorAll('.trovato').forEach(b => {
    b.onclick = () => { clienteScelto = trovati[b.dataset.i]; aggiornaCliente(); $('f-cosa').focus(); };
  });
}

// ---- A che ora (facoltativo): solo un'ora precisa ("09:00") o niente ----
// (7/12) Mattina/Pomeriggio tolti ovunque: i lavori vecchi segnati così contano come "senza ora"
const oraVera = o => /^\d{2}:\d{2}$/.test(o || '') ? o : '';
// Le scelte dell'ora, uguali in Nuovo lavoro e nella scheda del lavoro: "Nessuna ora" o "Scegli l’ora" (18/12, prima "Alle…") (orologio del telefono)
const htmlOraScelte = (o, idInput) => { const p = oraVera(o); return `<button type="button" class="chip${p ? '' : ' attivo'}" data-o="">Nessuna ora</button><label class="chip${p ? ' attivo' : ''}">${p ? 'Alle ' + p.replace(/^0/, '') : icona('orario') + 'Scegli l’ora'}<input type="time" id="${idInput}" value="${p || '08:00'}" aria-label="Ora precisa"></label>`; };
let ora = '', semestrale = false, mesiSemestrale = [], semCfgAperto = false, prezzoFine = false, prezzoFineCentro = null;
const nomeOra = o => oraVera(o);
const minutiOra = o => !oraVera(o) ? 9999 : (+o.slice(0, 2)) * 60 + (+o.slice(3, 5));
// (13/12) L'ora di fine: inizio + durata ("13:00" + 4 h → "17:00"). Vuota se manca l'ora o la durata.
const oraPiuOre = (o, ore) => { if (!oraVera(o) || !(ore > 0)) return ''; const m = minutiOra(o) + Math.round(ore * 60); if (m >= 24 * 60) return ''; /* oltre mezzanotte (più giorni): niente */ return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
// (16/12) La fine scelta da lui (scheda del lavoro, "dalle 13 alle 17" a voce, o messa dal cronometro) sta in l.fine.
// Senza fine scelta, il calendario usa ancora la durata pensata (per quanto è piena la giornata), ma non la mostra come "Fine".
const fineScelta = l => oraVera(l.ora) && oraVera(l.fine) && minutiOra(l.fine) > minutiOra(l.ora) ? l.fine : '';
const oraFineLavoro = l => fineScelta(l) || oraPiuOre(l.ora, l.durata);
// (16/12, scelta del titolare) Le ore di un lavoro: 1) cronometro o "Ore fatte" scritte a mano (l.oreVere); 2) Fine − Inizio
// se li ha messi lui; 3) niente: null (nei Conti quel lavoro non conta per gli euro all'ora; prima si fingevano 2 ore)
// Lavoro di più giorni: lo stesso orario vale per ogni giorno (8–12 per 3 giorni = 12 ore)
const giorniDelLavoro = l => { try { return Math.max(1, giorniDel(l).length); } catch (e) { return 1; } };
const oreDaOrari = l => { const f = fineScelta(l); return f ? Math.round((minutiOra(f) - minutiOra(l.ora)) * giorniDelLavoro(l)) / 60 : null; };
// (16/12) Lavori salvati prima (ora + durata, senza fine): la Fine si riempie con inizio + durata, così si vede nell’Orario.
// Non per i lavori fatti senza ore vere: lì la durata era solo pensata e non deve diventare ore di lavoro nei Conti.
function fineDaDurata(l) {
  if (!l || oraVera(l.fine) || !oraVera(l.ora) || !(l.durata > 0) || l.memo || giorniDelLavoro(l) > 1) return false;   // più giorni: la durata era il totale
  if (l.fatto && l.oreVere == null && !(l.sessioni && l.sessioni.length)) return false;
  const f = oraPiuOre(l.ora, l.durata); if (!f) return false;
  l.fine = f; return true;
}
const oreDelLavoro = l => l.oreVere != null ? l.oreVere : (l.sessioni && l.sessioni.length ? l.sessioni.reduce((t, g) => t + (+g.ore || 0), 0) : oreDaOrari(l));
// (16/12, scelta del titolare) "Con chi?": chi ha lavorato con te in quel lavoro (nomi). Se non l'hai mai toccato,
// parte dai dipendenti del lavoro precedente; ci sono sempre anche le persone dei costi di personale (a ore).
let oreContanoTutti = true;   // (16/12) non più usato: resta solo perché è nei dati salvati
const personaleDi = l => ((l.costi && l.costi.voci) || []).filter(v => v.tipo === 'Personale' && v.chi);
function conChiDi(l) {
  if (typeof lavoriConAltri !== 'function' || !lavoriConAltri()) return [];
  let base = l.conChi;
  if (!Array.isArray(base)) {
    const prima = lavori.filter(x => x !== l && Array.isArray(x.conChi) && x.data <= l.data).sort((a, b) => b.data.localeCompare(a.data))[0];
    base = prima ? prima.conChi : [];
  }
  // dalla lista restano i dipendenti (scelti in Orario › Con chi?); i collaboratori ci sono finché c'è il loro costo nel lavoro (messi in Costi)
  const tutti = base.filter(n => eDipendente(DIPENDENTI.find(d => normalizza(d.nome) === normalizza(n))));
  for (const v of personaleDi(l)) if (!tutti.some(n => normalizza(n) === normalizza(v.chi))) tutti.push(v.chi);
  return tutti;
}
// (19/12 sera, scelta del titolare) Con chi? sceglie tutte le persone del Profilo › Chi lavora con te.
// Il dipendente va in l.conChi; il collaboratore diventa la sua voce nei Costi (ore del lavoro × il suo € all'ora del Profilo).
// "Solo io" toglie tutti. Restituisce i dipendenti scelti; le voci si cambiano lì dove sono.
function scegliConChi(l, voci, n) {
  const dip = conChiDi(l).filter(x => eDipendente(DIPENDENTI.find(d => normalizza(d.nome) === normalizza(x))));
  if (!n) { for (let i = voci.length - 1; i >= 0; i--) if (voci[i].tipo === 'Personale') voci.splice(i, 1); return []; }
  const d = DIPENDENTI.find(x => normalizza(x.nome) === normalizza(n));
  if (eDipendente(d)) return dip.some(x => normalizza(x) === normalizza(n)) ? dip.filter(x => normalizza(x) !== normalizza(n)) : [...dip, n];
  const k = voci.findIndex(v => v.tipo === 'Personale' && normalizza(v.chi || '') === normalizza(n));
  if (k >= 0) voci.splice(k, 1);
  else { const o = oreDelLavoro(l); voci.push({ tipo: 'Personale', chi: d ? d.nome : n, ore: o != null ? o : null, oreMano: false, tariffa: d && d.tariffa > 0 ? d.tariffa : 0 });   // l'€ all'ora di adesso: resta a questo lavoro
    // (1/1, controllo generale) Senza "Costo all'ora" nel Profilo non si inventano 30 € all'ora: nessun costo, e lo si dice
    if (!(d && d.tariffa > 0) && typeof avvisa === 'function') avvisa(`${d ? d.nome : n}: manca il costo all’ora. Mettilo in Profilo › Chi lavora con te`); }
  return dip;
}
// (19/12 sera, il titolare) Il collaboratore nei Costi. Il suo € all'ora si prende dal Profilo quando lo scegli in Con chi?
// e resta quello: se poi nel Profilo cambia, i lavori già fatti non cambiano. Le sue ore seguono quelle del lavoro
// (orario, cronometro, ore fatte) finché non le scrivi tu: toccando il nome si apre la casella delle ore (mai il costo).
// Senza ore (niente orario) non c'è costo.
function allineaPersonale(l) {
  if (!l || !l.costi || !Array.isArray(l.costi.voci)) return;
  const o = oreDelLavoro(l);
  for (const v of l.costi.voci) {
    if (v.tipo !== 'Personale') continue;
    if (!('oreMano' in v)) v.oreMano = v.ore != null && (o == null || Math.abs(v.ore - o) > 0.01);   // voci di prima: le ore diverse erano scritte a mano
    if (!v.oreMano) v.ore = o;
  }
}
// Le ore scritte come si parla: 1 = un'ora, 1,30 / 1.30 / 1:30 = un'ora e mezza, 1,5 = un'ora e mezza, 0,45 = tre quarti d'ora
function leggiOre(t) {
  const m = String(t || '').trim().toLowerCase().match(/^(\d{1,3})(?:\s*(?:[.,:]|h|ore?)\s*(\d{1,2})?\s*(?:min)?)?$/);
  if (!m) return null;
  const h = +m[1], d = m[2];
  if (d == null) return h;
  if (d.length === 1) return alMinuto(h + +d / 10);
  if (+d > 59) return null;
  return alMinuto(h + +d / 60);
}
const oreScritte = ore => { if (ore == null) return ''; const [h, m] = oreMin(ore); return m ? `${h},${String(m).padStart(2, '0')}` : String(h); };
let persCostoAperto = '';   // quale collaboratore ha aperta la casella delle ore ('lavoro:2', 'foglio:0')
function htmlVocePersonale(v, i, dove) {
  const aperta = persCostoAperto === dove + ':' + i, senza = v.ore == null;
  return `<div class="costo-voce pers-voce${aperta ? ' aperta' : ''}">
    <button type="button" class="pers-testa" data-pers-apri="${i}" aria-expanded="${aperta}"><span class="pers-chi"><b>${sicuro(v.chi || 'Collaboratore')}</b><small>${!(v.tariffa > 0) ? 'manca il costo all’ora: mettilo nel Profilo' : senza ? 'metti l’orario e compare il costo' : `${fmtDurata(v.ore)} × ${euro(v.tariffa || 0)} all’ora`}</small></span><b class="pers-costo">${senza || !(v.tariffa > 0) ? '—' : euro(importoVoce(v))}</b>${iconaLinea('avanti')}</button>
    ${aperta ? `<div class="pers-ore"><label class="pers-ore-casella"><span>Quante ore ha fatto ${sicuro(v.chi || '')}?</span><input type="text" data-pers-ore="${i}" inputmode="decimal" autocomplete="off" placeholder="es. 1,30" value="${oreScritte(v.ore)}" aria-label="Ore di ${sicuro(v.chi || '')}"></label>
      <small class="pers-legge" data-pers-legge="${i}">1 = un’ora · 1,30 = un’ora e mezza</small>${v.oreMano ? `<button type="button" class="link pers-auto" data-pers-auto="${i}">Rimetti le ore del lavoro</button>` : ''}</div>` : ''}
  </div>`;
}
// Collega le righe dei collaboratori nei Costi (scheda del lavoro e Nuovo lavoro)
function collegaVociPersonale(radice, l, voci, dove, ridisegna) {
  radice.querySelectorAll('[data-pers-apri]').forEach(b => { b.onclick = () => {
    const k = dove + ':' + b.dataset.persApri; persCostoAperto = persCostoAperto === k ? '' : k; ridisegna();
    if (persCostoAperto) setTimeout(() => radice.querySelector('[data-pers-ore]')?.focus(), 30);
  }; });
  radice.querySelectorAll('[data-pers-ore]').forEach(inp => {
    const v = voci[+inp.dataset.persOre], legge = radice.querySelector(`[data-pers-legge="${inp.dataset.persOre}"]`);
    inp.oninput = () => { const o = leggiOre(inp.value); if (legge) { legge.textContent = !inp.value.trim() ? '1 = un’ora · 1,30 = un’ora e mezza' : o == null ? 'Scrivi le ore così: 2 oppure 2,30' : '= ' + fmtDurata(o) + (o > 0 ? ' · ' + euro(arrotonda(o * (v.tariffa || 0))) : ''); legge.classList.toggle('sbagliato', !!inp.value.trim() && o == null); } };
    inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
    inp.onchange = () => {
      if (!inp.value.trim()) { v.oreMano = false; allineaPersonale(l); ridisegna(true); return; }
      const o = leggiOre(inp.value); if (o == null) return;
      const lav = oreDelLavoro(l); v.ore = o; v.oreMano = lav == null || Math.abs(o - lav) > 0.01;
      persCostoAperto = ''; ridisegna(true);
    };
  });
  radice.querySelectorAll('[data-pers-auto]').forEach(b => { b.onclick = () => { voci[+b.dataset.persAuto].oreMano = false; allineaPersonale(l); persCostoAperto = ''; ridisegna(true); }; });
}
// Ore di lavoro = le tue + quelle di chi era con te (chi è a ore: le sue ore nei costi; il dipendente: le stesse tue).
// (16/12, scelta del titolare) Contano sempre tutti: è solo un'informazione (scheda e "i" dei Conti); "ogni ora" nei Conti usa le tue ore
function orePersone(l) {
  const o = oreDelLavoro(l);
  if (o == null) return o;
  const voci = personaleDi(l);
  const altre = conChiDi(l).reduce((t, n) => { const v = voci.find(x => normalizza(x.chi) === normalizza(n)); return t + (v ? (+v.ore || 0) : o); }, 0);   // (16/12) collaboratore senza ore: 0 (prima contava come le tue)
  return Math.round((o + altre) * 100) / 100;
}
// (16/12, scelta del titolare) Nel Nuovo lavoro: inizio e fine (niente durata). La fine si salva in l.fine.
let oraFineFoglio = '', costiFoglio = [], conChiFoglio = null;   // (16/12) anche Costi e Con chi? del Nuovo lavoro
function disegnaOra() {
  const el = $('f-ora');
  if (!el) return;
  if (!oraVera(ora) || (oraFineFoglio && minutiOra(oraFineFoglio) <= minutiOra(ora))) oraFineFoglio = '';
  const p = oraVera(ora), f = oraFineFoglio;
  el.innerHTML = htmlOraScelte(ora, 'f-ora-precisa') + (p ? `<label class="chip${f ? ' attivo' : ''} l-fine-chip">${f ? 'Fine ' + f.replace(/^0(?=\d:)/, '') : 'Fine…'}<input type="time" id="f-fine" value="${f || oraPiuOre(ora, 1) || ''}" aria-label="Ora di fine"></label>` : '');
  if ($('f-ora-titolo')) $('f-ora-titolo').textContent = (p ? 'A che ora inizi e finisci' : 'A che ora inizi') + (typeof quantiGiorni === 'function' && quantiGiorni() > 1 ? ' (ogni giorno)' : '');
  el.querySelector('[data-o]').onclick = () => { ora = ''; disegnaOra(); };
  $('f-ora-precisa').onchange = e => { ora = e.target.value || ''; disegnaOra(); };
  if ($('f-fine')) $('f-fine').onchange = e => {
    const v = oraVera(e.target.value); if (!v) return;
    if (minutiOra(v) <= minutiOra(ora)) { avvisa('La fine deve venire dopo l’inizio'); disegnaOra(); return; }
    oraFineFoglio = v; disegnaOra();
  };
  disegnaCostiFoglio();
}
// (16/12, scelta del titolare) Nel Nuovo lavoro, sotto l'orario: Con chi? (i dipendenti, quando ci sono inizio e fine)
// e i Costi (i costi rapidi, + Altro; i collaboratori si scelgono in Con chi?), come nella scheda del lavoro. Si salvano con il lavoro.
// Il lavoro come sarebbe salvato adesso: serve per riusare Con chi? e il conto delle ore della scheda
const lavoroDelFoglio = () => ({ id: -1, data: quando, ora, fine: oraVera(ora) ? oraFineFoglio : '', date: quantiGiorni() > 1 ? dateOrdinate() : undefined,
  conChi: conChiFoglio, costi: { generale: null, voci: costiFoglio } });
function disegnaCostiFoglio() {
  const box = $('f-costi'); if (!box) return;
  const l = lavoroDelFoglio(), voci = costiFoglio;
  allineaPersonale(l);   // (19/12 sera) le ore del collaboratore seguono quelle del lavoro, finché non le scrivi tu
  const conChi = typeof htmlConChi === 'function' ? htmlConChi(l).replace('id="l-conchi"', 'id="f-conchi"') : '';
  const togli = i => `<button type="button" class="togli" data-i="${i}" aria-label="Togli">✕</button>`;
  const riga = (v, i) => v.tipo === 'Personale' ? htmlVocePersonale(v, i, 'foglio')
    : `<div class="costo-voce riga-unica">${v.libero ? `<input class="costo-nome" data-nome="${i}" value="${sicuro(v.tipo)}" placeholder="Es. benzina" autocapitalize="sentences" aria-label="Cos'è questo costo">` : `<span class="etichetta">${sicuro(v.tipo)}</span>`}<span class="con-euro"><input data-i="${i}" inputmode="decimal" value="${virgola(v.importo)}" placeholder="0" aria-label="Importo ${sicuro(v.tipo || 'costo')}"></span>${togli(i)}</div>`;
  box.innerHTML = conChi + `<div class="campo"><span>Costi</span>
    ${voci.length ? `<div class="costi-voci">${voci.map(riga).join('')}</div>` : ''}
    <div class="chips piccoli"><button type="button" class="chip" data-t="" data-libero="1">${iconaLinea('piu')}Aggiungi un costo</button></div>
  </div>`;
  // Con chi?: dipendenti e collaboratori del Profilo (il collaboratore diventa una voce dei Costi)
  box.querySelectorAll('[data-conchi]').forEach(b => { b.onclick = () => {
    conChiFoglio = scegliConChi(l, voci, b.dataset.conchi);
    disegnaCostiFoglio();
  }; });
  // + costo rapido / + Altro
  box.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => {
    const t = b.dataset.t;
    voci.push(b.dataset.libero ? { tipo: '', importo: null, libero: true } : { tipo: t, importo: null });
    disegnaCostiFoglio();
    const ultima = [...box.querySelectorAll('.costo-voce')].pop();
    const casella = ultima && (b.dataset.libero ? ultima.querySelector('.costo-nome') : ultima.querySelector('.con-euro input'));
    if (casella) casella.focus();
  }; });
  box.querySelectorAll('.togli').forEach(b => { b.onclick = () => { voci.splice(+b.dataset.i, 1); disegnaCostiFoglio(); }; });
  box.querySelectorAll('.con-euro input[data-i]').forEach(inp => { inp.onchange = () => { voci[+inp.dataset.i].importo = leggiImporto(inp.value); }; });
  box.querySelectorAll('.costo-nome').forEach(inp => { inp.onchange = () => { voci[+inp.dataset.nome].tipo = maiuscola(inp.value.trim()); }; });
  collegaVociPersonale(box, l, voci, 'foglio', () => disegnaCostiFoglio());
}
// Al Salva: i costi scritti (senza le righe vuote) e chi c'era vanno nel lavoro nuovo
function costiDelFoglioIn(nuovo) {
  const voci = costiFoglio.filter(v => v.tipo === 'Personale' ? v.chi || v.ore : (v.tipo || v.importo != null));
  voci.forEach(v => { if (v.tipo) delete v.libero; });   // (19/12 sera) le persone si creano solo nel Profilo
  // solo nel lavoro salvato, non nelle sue ripetizioni (ognuna ha i suoi costi)
  const campi = {};
  if (voci.length) campi.costi = { generale: null, voci };
  if (Array.isArray(conChiFoglio)) campi.conChi = conChiFoglio;
  if (Object.keys(campi).length) lavoroAggiorna(nuovo, campi);
  allineaPersonale(nuovo);
}
const MESI_BREVI = ['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];
const MESI_ESTESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
// Condominio nuovo: giugno e dicembre già scelti (si cambiano toccando i mesi). Altri tipi: niente.
function semestraleDaTipo() {
  semestrale = tipo === 'Condominio'; mesiSemestrale = semestrale ? [6, 12] : []; semCfgAperto = false; disegnaSemestrale();
}
function disegnaSemestrale() {
  const cfgPanel = $('f-sem-mesi'), desc = $('f-sem-desc');
  if (!cfgPanel) return;
  cfgPanel.innerHTML = MESI_BREVI.map((m, i) => {
    const n = i + 1, sel = mesiSemestrale.includes(n);
    return `<button type="button" class="sem-chip${sel ? ' attivo' : ''}" data-m="${n}">${m}</button>`;
  }).join('');
  cfgPanel.querySelectorAll('.sem-chip').forEach(chip => {
    chip.onclick = () => {
      const m = +chip.dataset.m;
      mesiSemestrale = mesiSemestrale.includes(m) ? mesiSemestrale.filter(x => x !== m) : [...mesiSemestrale, m].sort((a, b) => a - b);
      semestrale = mesiSemestrale.length > 0;
      disegnaSemestrale();
    };
  });
  desc.textContent = mesiSemestrale.length === 0 ? 'Tocca i mesi per attivare' : mesiSemestrale.map(m => MESI_ESTESI[m-1]).join(', ');
}

// ---- Quanto dura: in ore. Serve a capire quanto è pieno un giorno ----
// Le durate proposte si cambiano dalle Impostazioni; oltre una giornata il lavoro occupa più giorni.
let oreGiornata = 8;                 // ore di lavoro in una giornata
const DURATE = [1, 2, 4, 8, 16];     // in ore: 1 ora, 2 ore, 4 ore, 1 giornata, 2 giorni
let durataSolita = 2;                // quella già scelta nel foglio
let durata = durataSolita;
const giorniMese = () => datiAttivita.giorniMese || 24;   // quanti giorni di lavoro fanno un mese (scelto dall'utente)
function nomeDurata(ore) {
  if (ore < oreGiornata) return ore === 1 ? '1 ora' : `${ore} ore`;
  if (ore % oreGiornata) return `${ore} ore`;
  const g = ore / oreGiornata;
  if (g < giorniMese()) return g === 1 ? '1 giornata' : `${g} giorni`;
  const mesi = Math.floor(g / giorniMese()), giorni = g % giorniMese();
  const testoMesi = mesi === 1 ? '1 mese' : `${mesi} mesi`;
  if (!giorni) return testoMesi;
  return `${testoMesi} e ${giorni === 1 ? '1 giorno' : `${giorni} giorni`}`;
}
