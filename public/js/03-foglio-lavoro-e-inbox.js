// Parte 03 di 11: foglio lavoro e inbox
// Qui dentro: Il foglio per aggiungere o modificare un lavoro, durate, scelta dei giorni, foglio calendario e inbox (cose da confermare).

// ======== FOGLIO NUOVO LAVORO / MODIFICA ========
function preparaFoglio(modo) {
  modoFoglio = modo; salvando = false; clienteScelto = null;
  $('f-titolo').textContent = modo === 'nuovo' ? 'Nuovo lavoro' : 'Modifica cliente';
  $('f-lavoro').hidden = modo !== 'nuovo';
  $('f-micro').hidden = modo !== 'nuovo';
  $('f-errore').hidden = true;
  $('f-salva').disabled = false; $('f-salva').textContent = 'Salva';
  // Modifica cliente: niente tasto Salva, ogni cambio si salva da solo (vocabolario: cose nuove = Salva, modifiche = da sole)
  const riga = $('f-salva').closest('.f-piede-riga'); if (riga) riga.hidden = modo === 'modifica';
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

function apriFoglio(giorno, perCliente) {
  preparaFoglio('nuovo');
  notaInCorso = null;
  // Giorno già scelto: quello toccato sul calendario; altrimenti il primo dei giorni migliori
  const g = giorno || (scelto > tra(0) ? scelto : null);
  tipo = TIPI[0]; durata = durataSolita; colore = ''; ripeti = 'no'; ripetiFino = ''; ora = ''; semestrale = false; mesiSemestrale = []; semCfgAperto = false; rotellaLavoro.reset();
  quandoFisso = !!g;
  quando = g || giorniMigliori()[0];
  dateScelte = []; allineaDate();
  for (const id of ['f-nome', 'f-dove', 'f-tel', 'f-note', 'f-cosa', 'f-prezzo']) $(id).value = '';
  $('f-dove').value = 'Via ';
  $('f-tel-wrap').querySelectorAll('.tel-riga:not(:first-of-type)').forEach(r => r.remove());
  aggiornaPlusTel();
  $('f-avanzate').open = false;
  disegnaTipo(); disegnaDurata(); disegnaPrezzoDrum(); disegnaColori(); disegnaRipeti(); disegnaComuni(); disegnaOra(); disegnaSemestrale();
  // Dalla scheda cliente: cliente già scelto, e il suo ultimo lavoro già scritto (cosa, prezzo, durata)
  if (perCliente) {
    clienteScelto = datiCliente(perCliente);
    const ultimo = lavori.filter(l => l.nome === perCliente && !l.iniziale).sort((a, b) => b.data.localeCompare(a.data))[0];
    if (ultimo) { $('f-cosa').value = ultimo.cosa || ''; $('f-prezzo').value = ultimo.prezzo != null ? String(ultimo.prezzo).replace('.', ',') : ''; durata = ultimo.durata || durataSolita; }
    disegnaDurata(); disegnaPrezzoDrum(); disegnaComuni();
    if (!quandoFisso) quando = giorniMigliori()[0] || quando;
    dateScelte = []; allineaDate();
  }
  aggiornaCliente(); disegnaQuando();
  mostraFoglio();
  if (!perCliente) setTimeout(() => $('f-nome').focus(), 50);
}

function apriModifica(nome) {
  preparaFoglio('modifica');
  nomeInModifica = nome;
  const c = datiCliente(nome);
  tipo = c.tipo; colore = c.colore; ripeti = c.ripeti; ripetiFino = prendiExtra(nome).ripetiFino || ''; semestrale = pagaASemestri(nome);
  mesiSemestrale = semestrale ? ((c.mesiSemestrale && c.mesiSemestrale.length) ? c.mesiSemestrale : [6, 12]) : [];
  semCfgAperto = false; disegnaSemestrale();
  $('f-nome').value = c.nome; $('f-dove').value = c.dove; $('f-note').value = c.note;
  mettiImpegnativo(!!c.impegnativo);
  const telsM = (c.tel || '').split('\n').filter(Boolean);
  const wrapM = $('f-tel-wrap');
  wrapM.querySelectorAll('.tel-riga:not(:first-of-type)').forEach(r => r.remove());
  $('f-tel').value = telsM[0] || '';
  telsM.slice(1).forEach(t => { const inp = aggiungiTelInput(); if (inp) inp.value = t; });
  aggiornaPlusTel();
  $('f-avanzate').open = true;
  disegnaTipo(); disegnaColori(); disegnaRipeti();
  aggiornaCliente();
  mostraFoglio();
}
function chiudiFoglio() {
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
        <button class="microfono" id="f-micro" aria-label="Detta tutto a voce"><svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
      </div>`;
    $('f-salva').onclick = salva;
    $('f-micro').onclick = ascolta;
    modoFoglio = 'nuovo';
  }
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
  const tutti = [...COLORI, ...coloriMiei.map(c => [c, 'Colore scelto'])];
  if (colore && !tutti.some(([c]) => c === colore)) tutti.push([colore, 'Colore scelto']);
  const matitaSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
  const doneSvg  = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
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
    <label class="ripeti-opz${base === k ? ' attivo' : ''}">
      <input type="radio" name="f-ripeti-r" value="${k}"${base === k ? ' checked' : ''}>
      <span>${n}${hint ? ` <small style="font-weight:600;color:var(--testo-2)">${hint}</small>` : ''}</span>
    </label>
    ${k === 'custom' && base === 'custom' && dataC ? `<button type="button" class="ripeti-data-btn">${iconaLinea('calendario')}${nomeGiorno(dataC)}</button>` : ''}
    ${k === base && chiedeFinoA(k) && partenza ? htmlFinoA(partenza, ripetiFino) : ''}`).join('');
  elenco.querySelectorAll('input[type=radio]').forEach(r => { r.onchange = () => { ripeti = r.value; disegnaRipeti(); if (r.value === 'custom') apriCalRipeti(); }; });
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
  $('f-scelto').hidden = !clienteScelto;
  $('campo-dove').hidden = !!clienteScelto && !!clienteScelto.dove; // cliente della rubrica senza via: la via si può ancora scrivere
  // Telefoni e colore sono del cliente: se è già tuo, si cambiano da "Modifica cliente"
  for (const id of ['f-tel', 'f-colore', 'f-note']) $(id).closest('.campo').hidden = !!clienteScelto;
  $('campo-semestrale').hidden = !!clienteScelto || tipo !== 'Condominio';
  if (modoFoglio === 'modifica') { $('f-trovati').hidden = true; return; }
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
// Le scelte dell'ora, uguali in Nuovo lavoro e nella scheda del lavoro: "Nessuna ora" o "Alle…" (orologio del telefono)
const htmlOraScelte = (o, idInput) => { const p = oraVera(o); return `<button type="button" class="chip${p ? '' : ' attivo'}" data-o="">Nessuna ora</button><label class="chip${p ? ' attivo' : ''}">${p ? 'Alle ' + p.replace(/^0/, '') : 'Alle…'}<input type="time" id="${idInput}" value="${p || '08:00'}" aria-label="Ora precisa"></label>`; };
let ora = '', semestrale = false, mesiSemestrale = [], semCfgAperto = false, prezzoFine = false, prezzoFineCentro = null;
const nomeOra = o => oraVera(o);
const minutiOra = o => !oraVera(o) ? 9999 : (+o.slice(0, 2)) * 60 + (+o.slice(3, 5));
function disegnaOra() {
  const el = $('f-ora');
  if (!el) return;
  el.innerHTML = htmlOraScelte(ora, 'f-ora-precisa');
  el.querySelector('[data-o]').onclick = () => { ora = ''; disegnaOra(); };
  $('f-ora-precisa').onchange = e => { ora = e.target.value || ''; disegnaOra(); };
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
const MAX_DURATE = 10;               // massimo quante durate in lista
const giorniMese = () => datiAttivita.giorniMese || 24;   // quanti giorni di lavoro fanno un mese (scelto dall'utente)
let durataInModifica = null;         // form aperto: { i, unita, n, g }; i = 'nuova' per una nuova durata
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
function durataComeCampi(ore) {
  if (ore < oreGiornata || ore % oreGiornata) return { unita: 'ore', n: ore, g: 0 };
  const g = ore / oreGiornata;
  if (g >= giorniMese()) return { unita: 'mesi', n: Math.floor(g / giorniMese()), g: g % giorniMese() };
  return { unita: 'giorni', n: g, g: 0 };
}
function oreDaCampi(unita, n, g) {
  if (unita === 'ore') return Math.round(n * 2) / 2;
  if (unita === 'giorni') return n * oreGiornata;
  return (n * giorniMese() + g) * oreGiornata;
}
function htmlEditorDurata(m) {
  const etichetta = m.unita === 'ore' ? 'Ore' : m.unita === 'giorni' ? 'Giorni' : 'Mesi';
  return `<div class="durata-form">
    <b>${m.i === 'nuova' ? 'Nuova durata' : 'Modifica durata'}</b>
    <div class="durata-unita">${['ore', 'giorni', 'mesi'].map(u => `<button type="button" class="durata-pill-unita${m.unita === u ? ' attivo' : ''}" data-u="${u}">${u}</button>`).join('')}<button type="button" class="durata-gm-btn" id="dur-gm-btn" aria-label="Quanti giorni fanno un mese">⚙</button></div>
    <div class="durata-campi">
      <label><span>${etichetta}</span><input id="dur-n" type="number" inputmode="decimal" min="0" step="${m.unita === 'ore' ? '0.5' : '1'}" value="${m.n}"></label>
      ${m.unita === 'mesi' ? `<label><span>Più giorni</span><input id="dur-g" type="number" inputmode="numeric" min="0" max="${giorniMese() - 1}" step="1" value="${m.g}"></label>` : ''}
    </div>
    ${m.gmAperto ? `<label class="durata-gm-campo"><span>Giorni di lavoro in un mese</span><input id="dur-gm" type="number" inputmode="numeric" min="1" max="31" step="1" value="${giorniMese()}"></label>` : ''}
    <div class="durata-azioni"><button type="button" class="secondario" id="dur-annulla">Annulla</button><button type="button" id="dur-ok">Salva</button></div>
  </div>`;
}
const DRUM_VALORI = [1,2,3,4,5,6,7,8,16,24,32,40,48,56,64,72,80,88,96,104,112,120,128,136,144,152,160,168,176,184,192,200,208,216,224,232,240];
// ---- Rotella prezzo ----
const PREZZO_COARSE = [null, 20, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 1000, 1200, 1500, 2000, 3000, 5000];
const PREZZO_W = 80;
const PREZZO_DEFAULT_IDX = 4; // 100€: edit(0) —(1) 20(2) 50(3) 100(4)

const SVG_MATITA = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const SVG_INDIETRO_P = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>`;
// ---- Rotella delle cifre (prezzi, importi, spese, pagamenti): la stessa ovunque ----
// Si gira a destra e sinistra. Tenendo premuto su una cifra si scende di livello:
// passi da 5 € (25 € sopra i 1000), poi da 1 €, poi da 0,10 €. "Tutti" riporta ai valori normali.
// L'icona della tastiera accanto alla scritta apre la casella per scrivere la cifra a mano.
const PASSI_ROTELLA = [null, c => c >= 1000 ? 25 : 5, () => 1, () => 0.1];
const SVG_TASTIERA = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M8 16h8"/></svg>`;
function valoriPrezzoFine(centro, livello) {
  const passo = PASSI_ROTELLA[livello](centro);
  const vals = new Set();
  for (let i = -15; i <= 15; i++) {
    const v = Math.round((centro + i * passo) * 10) / 10;
    if (v >= passo) vals.add(v);
  }
  return ['torna', ...[...vals].sort((a, b) => a - b)];
}
const cifraRotella = v => Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
// Il livello in cui una cifra c'è esattamente (100 → normale, 135 → passi da 5, 137 → da 1, 12,4 → da 0,10)
const livelloPer = v => PREZZO_COARSE.includes(v) ? 0 : v % 5 === 0 ? (v >= 1000 && v % 25 ? 2 : 1) : Number.isInteger(v) ? 2 : 3;
// Il pezzo di pagina di una rotella. idValore = id della casella nascosta con la cifra (la leggono le altre funzioni).
// ======== DURATE E RUOTE DI SCELTA ========
function htmlRotella({ idValore, etichetta, valore = null, senza = false, riempi = false, grande = false, sugg = '' }) {
  return `<div class="rot${grande ? ' rot-grande' : ''}"${senza ? ' data-senza="1" data-vuoto="senza"' : ''}${riempi ? ' data-riempi="1"' : ''}${sugg ? ` data-sugg="${sugg}"` : ''}>
    <div class="rot-testa"><span>${etichetta} <small>· tieni premuto per il dettaglio</small></span><button type="button" class="rot-tastiera" aria-label="Scrivi la cifra con la tastiera">${SVG_TASTIERA}</button></div>
    <div class="drum-contenitore drum-prezzo-contenitore"><div class="drum-scorribile" aria-label="${sicuro(etichetta)}"></div></div>
    <div class="prezzo-edit-panel" hidden><input type="text" class="rot-scrivi" inputmode="decimal" autocomplete="off" placeholder="Scrivi la cifra"><span>€</span></div>
    <input type="hidden" class="rot-valore"${idValore ? ` id="${idValore}"` : ''} value="${valore == null ? '' : valore}">
  </div>`;
}
// Accende una cifra (una volta sola per elemento). dopo(v) = cosa fare quando la cifra cambia.
// Di partenza c'è la casella: toccandola si apre la tastiera (mai da sola). Sotto, le cifre pronte da toccare.
// L'icona accanto alla scritta passa alla rotella (e la rotella ripassa alla casella).
// (22/11) Il titolare non vuole più la rotella: si usa SOLO la tastiera. Il codice della rotella resta qui,
// spento: per riaccenderla mettere ROTELLA_ATTIVA = true e togliere la regola CSS "Rotella spenta" (torna l'icona per passare alla rotella).
const ROTELLA_ATTIVA = false;
const SVG_ROTELLA = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="3"/><path d="M8 7v10M16 7v10M5 12h.01M12 12h.01M19 12h.01"/></svg>`;
function creaRotella(el, { dopo } = {}) {
  if (el._rot) return el._rot;
  const drum = el.querySelector('.drum-scorribile'), campo = el.querySelector('.rot-valore');
  const drumBox = drum.closest('.drum-contenitore');
  const pannello = el.querySelector('.prezzo-edit-panel'), scrivi = el.querySelector('.rot-scrivi');
  const tasto = el.querySelector('.rot-tastiera'), aiuto = el.querySelector('.rot-testa small');
  const senza = !!el.dataset.senza, riempi = !!el.dataset.riempi;
  const sugg = document.createElement('div'); sugg.className = 'rot-sugg'; pannello.after(sugg);
  scrivi.placeholder = senza ? 'Senza prezzo' : 'Es. 80';
  const r = { livello: 0, centro: null, el, modo: 'tastiera', suggerimenti: el.dataset.sugg ? () => (CIFRE_PRONTE[el.dataset.sugg] || (() => []))(el) : null };
  pannello.addEventListener('click', e => { if (e.target !== scrivi) scrivi.focus(); }); // tutta la casella apre la tastiera
  const base = () => senza ? PREZZO_COARSE : PREZZO_COARSE.filter(v => v != null);
  const valoriOra = () => r.livello ? valoriPrezzoFine(r.centro, r.livello) : base();
  const leggi = () => { const t = campo.value.trim().replace(',', '.'); return t === '' || Number.isNaN(Number(t)) ? null : Number(t); };
  // avvisa = true: la cifra è decisa (rotella ferma, fine scrittura, cifra pronta) → le altre parti della pagina si aggiornano
  // auto = cifra messa dall'app (non scelta dall'utente): chi la usa può cambiarla (es. il debito del cliente scelto)
  const metti = (v, avvisa = true, auto = false) => {
    const s = v == null ? '' : String(v);
    if (campo.value === s) return;
    campo.value = s;
    campo.dataset.auto = auto ? '1' : '';
    if (dopo) dopo(v);
    if (avvisa) campo.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const indice = valori => {
    const v = leggi();
    if (r.livello) { const fi = valori.indexOf(v); return fi >= 0 ? fi : Math.floor(valori.length / 2); }
    const def = valori.indexOf(100);
    if (v == null) return el.dataset.vuoto === 'senza' ? valori.indexOf(null) : def; // lavoro già senza prezzo: resta "senza"
    const i = valori.indexOf(v);
    return i >= 0 ? i : def;
  };
  const mostraModo = () => {
    if (!ROTELLA_ATTIVA) r.modo = 'tastiera';
    tasto.hidden = !ROTELLA_ATTIVA;
    const rot = r.modo === 'rotella';
    drumBox.hidden = !rot; pannello.hidden = rot;
    if (aiuto) aiuto.hidden = !rot; // "tieni premuto per il dettaglio" serve solo con la rotella
    tasto.innerHTML = rot ? SVG_TASTIERA : SVG_ROTELLA;
    tasto.setAttribute('aria-label', rot ? 'Scrivi la cifra con la tastiera' : 'Scegli la cifra con la rotella');
  };
  // Cifre pronte: [{ v, testo }] (es. quanto deve, metà, l'ultimo prezzo). Un tocco e la cifra è scelta.
  const disegnaSugg = () => {
    let lista = [];
    try { lista = (r.suggerimenti ? r.suggerimenti() : []) || []; } catch (e) {}
    const visti = new Set();
    lista = lista.filter(s => s && s.v > 0 && !visti.has(s.v) && visti.add(s.v)).slice(0, 3);
    const ora = leggi();
    sugg.innerHTML = lista.map(s => `<button type="button" class="chip${s.v === ora ? ' attivo' : ''}" data-v="${s.v}">${euro(s.v)}${s.testo ? ` <small>${sicuro(s.testo)}</small>` : ''}</button>`).join('');
    sugg.hidden = !lista.length;
    sugg.querySelectorAll('.chip').forEach(b => {
      b.onmousedown = e => e.preventDefault();
      b.onclick = () => { const v = Number(b.dataset.v); r.livello = 0; metti(v); r.disegna(); };
    });
  };
  r.reset = () => { r.livello = 0; r.centro = null; r.modo = 'tastiera'; };
  r.vaiA = v => { r.livello = livelloPer(v); r.centro = r.livello ? v : null; metti(v); r.disegna(); };
  r.disegna = () => {
    mostraModo();
    const v0 = leggi();
    if (document.activeElement !== scrivi) scrivi.value = v0 == null ? '' : cifraRotella(v0);
    disegnaSugg();
    if (r.modo !== 'rotella') return;
    // Una cifra che tra quelle normali non c'è (es. 137 €): la rotella si apre già al livello giusto
    if (!r.livello && v0 != null && v0 > 0 && !PREZZO_COARSE.includes(v0)) { r.livello = livelloPer(v0); r.centro = v0; }
    const valori = valoriOra();
    drum.innerHTML = valori.map(v => {
      if (v === 'torna') return `<div class="drum-voce drum-spec" data-v="torna">${SVG_INDIETRO_P}<small>Tutti</small></div>`;
      if (v === null) return `<div class="drum-voce" data-v="null"><b>—</b><small>senza</small></div>`;
      return `<div class="drum-voce" data-v="${v}"><b>${cifraRotella(v)}</b><small>€</small></div>`;
    }).join('');
    const idx = indice(valori);
    // Con la rotella, quello che si vede al centro è anche la cifra scelta (dove una cifra serve per forza)
    if (riempi && v0 == null && typeof valori[idx] === 'number') metti(valori[idx], false, true);
    const imposta = () => { drum.scrollLeft = idx * PREZZO_W; };
    imposta(); requestAnimationFrame(imposta);
  };
  const aggiornaSuFermo = () => {
    if (r.modo !== 'rotella') return;
    const cell = drum.querySelectorAll('.drum-voce')[Math.round(drum.scrollLeft / PREZZO_W)];
    if (!cell) return;
    const v = cell.dataset.v;
    if (v === 'torna') { r.livello = 0; r.centro = null; r.disegna(); return; }
    metti(v === 'null' ? null : Number(v));
    disegnaSugg();
  };
  drum.addEventListener('scrollend', aggiornaSuFermo);
  let st, lp = null;
  const ferma = () => { clearTimeout(lp); lp = null; };
  drum.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(aggiornaSuFermo, 160); ferma(); }, { passive: true });
  // Tieni premuto su una cifra della rotella → passi più fini (5 €, 1 €, 0,10 €)
  drum.addEventListener('pointerdown', e => {
    const cell = e.target.closest('.drum-voce');
    if (!cell || ['torna', 'null'].includes(cell.dataset.v) || r.livello >= 3) return;
    lp = setTimeout(() => {
      lp = null;
      const v = Number(cell.dataset.v);
      vibra();
      r.livello++; r.centro = v;
      metti(v, false); // senza avvisare: una pagina che si ridisegna perderebbe il livello appena scelto
      r.disegna();
    }, 900);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) drum.addEventListener(ev, ferma);
  // Icona: casella ⇄ rotella
  tasto.onclick = () => {
    r.modo = r.modo === 'rotella' ? 'tastiera' : 'rotella';
    if (r.modo === 'rotella') { r.livello = 0; r.centro = null; }
    r.disegna();
    if (r.modo === 'tastiera') setTimeout(() => { scrivi.focus(); scrivi.select(); }, 60); // chi torna alla casella vuole scrivere
  };
  scrivi.oninput = () => {
    const t = scrivi.value.trim().replace(',', '.');
    const v = t === '' ? null : Number(t);
    if (v == null || (v >= 0 && !Number.isNaN(v))) metti(v == null ? null : Math.round(v * 100) / 100, false);
    sugg.querySelectorAll('.chip').forEach(b => b.classList.toggle('attivo', Number(b.dataset.v) === v));
  };
  scrivi.onchange = () => campo.dispatchEvent(new Event('change', { bubbles: true }));
  scrivi.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); scrivi.blur(); } };
  r.scorri = () => { r.livello = 0; r.disegna(); };
  r.aggiornaSugg = disegnaSugg;
  el._rot = r;
  return r;
}
// Cifre pronte da toccare, per ogni posto (data-sugg sulla cifra). Ognuna dà [{ v, testo }].
const _metaDebito = nome => { let d = 0; try { d = conto(nome).dovuto || 0; } catch (e) {} return d > 0 ? [{ v: d, testo: 'tutto' }, { v: arrotonda(d / 2), testo: 'metà' }] : []; };
// (4/12) Il lavoro detto a voce scritto come nei "Lavori più comuni": "taglio erba, potatura" → "Taglio erba, Potatura"
function cosaComeLavoriComuni(cosa) {
  return String(cosa || '').split(',').map(p => p.trim()).filter(Boolean)
    .map(p => LAVORI_COMUNI.find(c => normalizza(c) === normalizza(p)) || maiuscola(p)).join(', ');
}
function prezziPronti(nome, cosa, escludi) {
  // (4/12) senza i debiti di prima dell'app: "150 €" di Rossi non è un prezzo da proporre per un taglio erba
  const validi = lavori.filter(l => !l.memo && !l.iniziale && l !== escludi && l.prezzo > 0);
  const out = [];
  const delCliente = nome ? validi.filter(l => normalizza(l.nome) === normalizza(nome)).sort((a, b) => b.data.localeCompare(a.data))[0] : null;
  if (delCliente) out.push({ v: delCliente.prezzo, testo: 'ultima volta' });
  // Il prezzo più usato per quel lavoro (es. Taglio erba → 80 €)
  const piuUsato = lista => { const n = {}; lista.forEach(l => { n[l.prezzo] = (n[l.prezzo] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([p]) => Number(p)); };
  if (cosa) piuUsato(validi.filter(l => normalizza(l.cosa || '') === normalizza(cosa))).slice(0, 1).forEach(v => out.push({ v, testo: 'solito' }));
  if (out.length < 2) piuUsato(validi).slice(0, 3 - out.length).forEach(v => out.push({ v, testo: '' }));
  return out;
}
function spesePronte(tipo, diCliente) {
  if (!tipo) return [];
  const t = normalizza(tipo);
  const cifre = diCliente
    ? lavori.flatMap(l => (l.costi?.voci || []).filter(v => normalizza(v.tipo || '') === t && v.importo > 0).map(v => ({ v: v.importo, d: l.data })))
    : spese.filter(s => normalizza(s.tipo) === t || normalizza(s.nota || '') === t).map(s => ({ v: s.importo, d: s.data }));
  return cifre.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 3).map((c, i) => ({ v: c.v, testo: i ? '' : 'ultima volta' }));
}
const CIFRE_PRONTE = {
  np: () => _metaDebito($('np-cliente').value.trim()),
  scheda: () => _metaDebito(schedaNome),
  'card-paga': el => _metaDebito(el.closest('.inbox-edit-panel')?.querySelector('.inbox-cerca-cliente input')?.value.trim() || ''),
  'card-costo': el => spesePronte(el.closest('.inbox-edit-panel')?.querySelector('input[type=text]')?.value.trim(), true),
  foglio: () => prezziPronti(clienteScelto ? clienteScelto.nome : $('f-nome').value.trim(), $('f-cosa').value.trim()),
  'lavoro-aperto': () => lavoroAperto ? prezziPronti(lavoroAperto.nome, lavoroAperto.cosa, lavoroAperto) : [],
  'lavoro-fatto': () => { const l = fattoInAttesa && lavoroDaId(fattoInAttesa.dataset.id); return l ? prezziPronti(l.nome, l.cosa, l) : []; },
  ns: () => spesePronte($('ns-testo').value.trim(), _ns.modo === 'cliente'),
  conti: () => spesaBozza ? spesePronte(spesaBozza.tipo, false) : [],
};
// Accende e disegna tutte le rotelle dentro un pezzo di pagina (dopo che è visibile)
function montaRotelle(radice, opzioni) {
  radice.querySelectorAll('.rot').forEach(el => { creaRotella(el, opzioni).disegna(); });
}
const rotellaLavoro = { get r() { return creaRotella($('rot-lavoro')); }, reset() { this.r.reset(); } };
function disegnaPrezzoDrum() { rotellaLavoro.r.disegna(); }
function scorriPrezzoDrum() { rotellaLavoro.r.scorri(); }
// Picker durata: casella + pill unità (cicla ore→giorni→mesi→ore) + numeri suggeriti
// (7/12) In ore anche 10, 12, 16, 24 (tutti su una riga, larga quanto la casella); per giorni e mesi bastano i primi 5
const DURATA_OPZ_SUGGERITI = [1, 2, 4, 6, 8, 10, 12, 16, 24];
const UNITA_CICLO = ['ore', 'giorni', 'mesi'];
const ORE_MESE = () => oreGiornata * giorniMese();
const durataAOre = (n, u) => u === 'ore' ? n : u === 'giorni' ? n * oreGiornata : n * ORE_MESE();
const oreDurata = (v) => {
  if (!v || v <= 0) return { n: 2, u: 'ore' };
  const om = ORE_MESE();
  if (v >= om && v % om === 0) return { n: v / om, u: 'mesi' };
  if (v >= oreGiornata && v % oreGiornata === 0) return { n: v / oreGiornata, u: 'giorni' };
  return { n: v, u: 'ore' };
};
function htmlDurataPicker(prefix, valOre) {
  const { n, u } = oreDurata(valOre || 2);
  return `<div class="durata-picker" id="${prefix}-picker">
    <div class="durata-riga-top">
      <input type="number" id="${prefix}-input" inputmode="decimal" min="0.5" step="0.5" value="${n}">
      <button type="button" class="durata-pill-unita" id="${prefix}-pill">${u}</button>
    </div>
    <div class="durata-suggeriti" id="${prefix}-suggeriti"></div>
  </div>`;
}
function montaDurataPicker(prefix, onChange) {
  const input = $(prefix + '-input');
  const pill = $(prefix + '-pill');
  const suggeriti = $(prefix + '-suggeriti');
  if (!input || !pill || !suggeriti) return;
  let unita = pill.textContent.trim() || 'ore';
  const ridisegnaSuggeriti = () => {
    suggeriti.innerHTML = (unita === 'ore' ? DURATA_OPZ_SUGGERITI : DURATA_OPZ_SUGGERITI.slice(0, 5))
      .map(v => `<button type="button" class="chip" data-v="${v}">${v}</button>`)
      .join('');
    suggeriti.querySelectorAll('.chip').forEach(b => {
      b.onclick = () => {
        input.value = String(b.dataset.v).replace(',', '.');
        onChange(durataAOre(parseFloat(b.dataset.v), unita));
      };
    });
  };
  ridisegnaSuggeriti();
  input.oninput = () => { const n = parseFloat(input.value); if (n > 0) onChange(durataAOre(n, unita)); };
  pill.onclick = () => {
    unita = UNITA_CICLO[(UNITA_CICLO.indexOf(unita) + 1) % UNITA_CICLO.length];
    pill.textContent = unita;
    ridisegnaSuggeriti();
    const n = parseFloat(input.value);
    if (n > 0) onChange(durataAOre(n, unita));
  };
}
function disegnaDurata() {
  const picker = $('f-durata-picker');
  if (!picker?.dataset.init) {
    if (picker) picker.dataset.init = '1';
    montaDurataPicker('f-durata', (oreVal) => {
      durata = oreVal;
      dateScelte = []; allineaDate(); if (!quandoFisso) quando = giorniMigliori()[0] || quando; disegnaQuando();
    });
  } else {
    // Sincronizza input + pill con il valore corrente (es. da voce AI)
    const { n, u } = oreDurata(durata);
    const inp = $('f-durata-input'); if (inp && parseFloat(inp.value) !== n) inp.value = n;
    const p = $('f-durata-pill'); if (p && p.textContent.trim() !== u) p.textContent = u;
  }
}

// I giorni occupati da un lavoro, con le ore di ciascuno. Un lavoro lungo continua
// nei giorni di lavoro successivi (es. 2 giorni dal venerdì = venerdì e sabato).
const lavorativo = d => giorniLavoro[(d.getDay() + 6) % 7];
// ======== QUANDO FARE IL LAVORO (suggerimenti sui giorni) ========
function giorniDel(l) {
  const out = [], d = daIso(l.data);
  let resta = l.durata || 2;
  // Date scelte una per una: una giornata piena ciascuna, l'ultima con le ore che restano
  if (l.date && l.date.length > 1) return l.date.map((g, i) => { const o = i < l.date.length - 1 ? Math.min(resta, oreGiornata) : resta; resta -= o; return [g, Math.max(o, 0)]; });
  while (resta > 0 && out.length < 500) {
    if (!out.length || lavorativo(d)) { const o = Math.min(resta, oreGiornata); out.push([iso(d), o]); resta -= o; }
    d.setDate(d.getDate() + 1);
  }
  return out;
}
// Per ogni giorno: i lavori che lo occupano (anche quelli iniziati prima) e le ore già prese
function mappaGiorni() {
  const m = {};
  for (const l of lavori) {
    if (l.iniziale) continue;   // debito di prima dell'app: non è un lavoro in calendario
    const g = giorniDel(l);
    g.forEach(([s, o], i) => { (m[s] || (m[s] = { lavori: [], ore: 0 })).lavori.push({ l, parte: i + 1, di: g.length }); if (!l.fatto && !l.memo) m[s].ore += o; });
  }
  return m;
}
// Da oggi in avanti, solo giorni di lavoro: i 4 più liberi dove il lavoro ci sta (tutti i suoi giorni)
function giorniMigliori() {
  const m = mappaGiorni(), libere = s => oreGiornata - ((m[s] && m[s].ore) || 0);
  const scelti = [];
  for (let i = 0; i < 90; i++) {
    const s = tra(i);
    if (!lavorativo(daIso(s))) continue;
    const giorni = giorniDel({ data: s, durata });
    if (giorni.every(([g, o]) => libere(g) >= o)) scelti.push({ s, o: oreGiornata - libere(s), i });
  }
  return scelti.sort((a, b) => a.o - b.o || a.i - b.i).slice(0, 4).map(x => x.s).sort();
}
// Come è messo un giorno: quanto spazio resta
function pienezza(s, m = mappaGiorni()) {
  const x = m[s];
  if (!x || !x.lavori.some(v => !v.l.fatto)) return 'libero';
  const libero = 1 - x.ore / oreGiornata;
  return libero <= 0.001 ? 'pieno' : libero >= 0.75 ? 'quasi libero' : libero >= 0.5 ? 'mezzo libero' : 'poco spazio';
}
let meseFoglio = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1);

// ---- Lavoro di più giorni: si scelgono le date, anche non di seguito ----
const quantiGiorni = () => Math.ceil(durata / oreGiornata);
const dateOrdinate = () => [...dateScelte].sort();
// Propone i giorni di lavoro di seguito dal giorno scelto (o dal migliore), se non ne ha già scelti
function allineaDate() {
  const n = quantiGiorni();
  if (n < 2) { dateScelte = []; return; }
  // Sempre rifill completo: l'utente ha cambiato durata, si ricalcola tutto
  dateScelte = giorniDel({ data: quando, durata }).map(x => x[0]);
  quando = dateOrdinate()[0];
}
// Tocco su un giorno: selezione a intervallo. 1° clic = da, 2° clic = a (riempie tutto).
function tocca(s) {
  if (rangeStart === null) {
    rangeStart = s;  // aspetta il "a"
  } else {
    const da = rangeStart <= s ? rangeStart : s;
    const a  = rangeStart <= s ? s : rangeStart;
    rangeStart = null;
    const d = daIso(da), fine = daIso(a);
    while (d <= fine) {
      if (lavorativo(d)) { const s2 = iso(d); if (!dateScelte.includes(s2)) dateScelte.push(s2); }
      d.setDate(d.getDate() + 1);
    }
    quandoFisso = true; quando = dateOrdinate()[0];
  }
}
// I giorni di lavoro con la giornata tutta libera, per i riquadri
const breveGiorno = s => s === tra(0) ? 'Oggi' : s === tra(1) ? 'Domani' : maiuscola(fmtSettBreve.format(daIso(s)));

const SVG_CAL = `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function calBtn() { return `<button type="button" class="q-cal-btn" id="q-cal">${SVG_CAL}<span>Altro giorno</span></button>`; }
function disegnaQuando() {
  if (quantiGiorni() > 1) return disegnaQuandoPiuGiorni();
  $('q-info').hidden = true;
  const migliori = giorniMigliori();
  // Griglia: calendario in alto a sinistra + 3 giorni migliori
  const giorni = (migliori.includes(quando) ? migliori.slice(0, 3) : [quando, ...migliori.slice(0, 2)]).sort();
  const m = mappaGiorni();
  $('f-quando').innerHTML = calBtn() + giorni.map(s => `<button type="button" class="q-giorno${s === quando ? ' attivo' : ''}" data-s="${s}" aria-pressed="${s === quando}">
      <span><strong>${breveGiorno(s)}${livelloPioggia(s) ? GOCCIA : ''}</strong><small>${pienezza(s, m)}${testoPioggia(s) ? ' · ' + testoPioggia(s).toLowerCase() : ''}</small></span></button>`).join('');
  $('f-quando').querySelector('#q-cal').onclick = () => apriCalFoglio();
  $('f-quando').querySelectorAll('.q-giorno').forEach(b => { b.onclick = () => { quando = b.dataset.s; quandoFisso = true; disegnaQuando(); }; });
  if (modoFoglio === 'nuovo') disegnaRipeti();
}
// Raggruppa date ISO ordinate in blocchi consecutivi (salta sabato/domenica non lavorativi)
function raggruppaIntervalli(sortedDates) {
  if (!sortedDates.length) return [];
  const gruppi = [];
  let curr = [sortedDates[0]];
  for (let i = 1; i < sortedDates.length; i++) {
    const d = daIso(curr[curr.length - 1]);
    do { d.setDate(d.getDate() + 1); } while (!lavorativo(d));
    if (iso(d) === sortedDates[i]) {
      curr.push(sortedDates[i]);
    } else {
      gruppi.push(curr); curr = [sortedDates[i]];
    }
  }
  gruppi.push(curr);
  return gruppi;
}
function fmtIntervallo(grp) {
  if (grp.length === 1) return breveGiorno(grp[0]);
  return `${breveGiorno(grp[0])} → ${breveGiorno(grp[grp.length - 1])}`;
}
function disegnaQuandoPiuGiorni() {
  const n = quantiGiorni(), scelte = dateOrdinate();
  const intervalli = raggruppaIntervalli(scelte);
  const righe = intervalli.map((grp, gi) =>
    `<div class="q-intervallo">
      <span>${fmtIntervallo(grp)}</span>
      <button type="button" class="q-rimuovi" data-gi="${gi}" aria-label="Rimuovi">✕</button>
    </div>`
  ).join('');
  $('f-quando').innerHTML = `<div class="q-intervalli">${righe}<button type="button" class="q-aggiungi-data" id="q-aggiungi">${SVG_CAL} Aggiungi data</button></div>`;
  $('f-quando').querySelectorAll('.q-rimuovi').forEach(b => {
    b.onclick = () => {
      const grp = intervalli[+b.dataset.gi];
      grp.forEach(s => { const i = dateScelte.indexOf(s); if (i >= 0) dateScelte.splice(i, 1); });
      if (!dateScelte.length) { quandoFisso = false; }
      else { quandoFisso = true; quando = dateOrdinate()[0]; }
      allineaDate(); disegnaQuando();
    };
  });
  $('q-aggiungi').onclick = () => apriCalFoglio();
  const mancano = n - scelte.length;
  $('q-info').hidden = false;
  $('q-info').classList.toggle('manca', mancano > 0);
  $('q-info').textContent = mancano > 0 ? `Scegli ancora ${mancano === 1 ? '1 giorno' : mancano + ' giorni'}` : '';
  $('q-info').hidden = mancano <= 0;
  if (modoFoglio === 'nuovo') disegnaRipeti();
}

// Calendario a finestra, davanti al foglio: niente da scorrere
// Si vedono i giorni del mese; toccando il mese si vedono tutti i mesi, toccando l'anno tutti gli anni
let vistaCal = 'giorni';   // 'giorni' | 'mesi' | 'anni'
const fmtMeseSolo = new Intl.DateTimeFormat('it-IT', { month: 'long' });
const fmtMeseCorto = new Intl.DateTimeFormat('it-IT', { month: 'short' });
// Il calendario a finestra serve anche a spostare un lavoro: si tocca il giorno e il lavoro va lì
let calSposta = null, calDa = null, calRipeti = false;
function apriCalRipeti() {
  calSposta = null; calDa = null; calRipeti = true;
  const data = ripeti.startsWith('custom:') ? ripeti.slice(7) : quando;
  const d = daIso(data);
  meseFoglio = new Date(d.getFullYear(), d.getMonth(), 1);
  vistaCal = 'giorni';
  disegnaCalFoglio();
  $('q-pop').hidden = false;
}
function apriCalSposta(id, da = null) {
  calSposta = id; calDa = da;
  const lid = lavoroDaId(id);
  const d = daIso(lid.data < tra(0) ? tra(0) : lid.data);
  meseFoglio = new Date(d.getFullYear(), d.getMonth(), 1);
  vistaCal = 'giorni';
  if (da === 'indietro') $('indietro-pop').hidden = true;
  disegnaCalFoglio();
  $('q-pop').hidden = false;
}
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
  if (calDa === 'indietro') { calDa = null; apriIndietro(); }
  calSposta = null; calRipeti = false;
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
    riempiGriglia(g, meseFoglio, l.data, giorno => {
      spostaLavoro(l, giorno); disegnaCalFoglio();
      setTimeout(chiudiCalFoglio, 250);
    }, true);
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
        ? `Fino a… (da ${breveGiorno(rangeStart)})`
        : 'Da quando?';
      const evidenziati = rangeStart ? [...dateScelte, rangeStart] : dateScelte;
      riempiGriglia(g, meseFoglio, evidenziati, s => {
        const eraRange = rangeStart !== null;
        tocca(s);
        if (eraRange) { durata = dateScelte.length * oreGiornata; disegnaDurata(); }
        disegnaCalFoglio(); disegnaQuando();
        if (eraRange) setTimeout(chiudiCalFoglio, 300);  // range completato: chiudi
      }, true);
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

function leggiPrezzo(t) {
  t = t.replace(/[€\s]/g, '');
  // Con la virgola, i punti sono separatori delle migliaia (1.200,50 = 1200,50)
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  // Senza virgola, 1.200 o 12.345 (punto e tre cifre) sono migliaia, non decimali
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (t === '') return null;
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : NaN;
}

function salva() {
  if (salvando) return;                      // niente doppioni con tocchi ripetuti
  if (modoFoglio === 'modifica') return salvaModifica(true);
  const nome = clienteScelto ? clienteScelto.nome : $('f-nome').value.trim();
  const prezzo = leggiPrezzo($('f-prezzo').value);
  const n = quantiGiorni(), mancano = n > 1 ? n - dateScelte.length : 0;
  const errore = !nome ? 'Scrivi il nome del cliente' : Number.isNaN(prezzo) ? 'Scrivi il prezzo così: 80 oppure 80,50'
    : mancano > 0 ? `Scegli ancora ${mancano === 1 ? '1 giorno' : mancano + ' giorni'} nel "Quando"`
    : chiedeFinoA(ripeti) && !ripetiFino ? 'Scegli fino a quando si ripete' : '';
  $('f-errore').textContent = errore; $('f-errore').hidden = !errore;
  if (errore) return;
  salvando = true;
  const salvaBt = $('f-salva');
  if (salvaBt) { salvaBt.disabled = true; salvaBt.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Salvato'; }
  const nuovo = {
    id: nuovoIdLavoro(), nome, data: quando, fatto: false, prezzo,
    dove: (clienteScelto && clienteScelto.dove) || ($('f-dove').value.trim() === 'Via' ? '' : $('f-dove').value.trim()),
    tipo: clienteScelto ? clienteScelto.tipo : tipo,
    durata,
    ora,
    cosa: $('f-cosa').value.trim(),
  };
  if (n > 1) nuovo.date = dateOrdinate();
  lavoroAggiungi(nuovo);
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
  if (ripeti !== 'no') { e.ripeti = ripeti; e.ripetiFino = chiedeFinoA(ripeti) ? ripetiFino : ''; togliRipetuti(nome); ripetuti = generaSerie(nuovo, ripeti, e.ripetiFino); }
  setTimeout(() => {
    // Dopo il salvataggio non si apre il giorno: si torna a dove eri (home, o le notifiche se venivi da lì)
    chiudiFoglio();
    tutto();
    const nuovaCarta = document.querySelector(`#agenda .lavoro[data-id="${nuovo.id}"]`);   // il lavoro appena salvato si illumina
    if (nuovaCarta) nuovaCarta.classList.add('appena-salvato');
    avvisa(`Salvato: ${nome}, ${nomeGiorno(quando).toLowerCase()}${ripetuti ? ` (+${ripetuti} ripetuti)` : ''}`);
    if (!$('scheda').hidden) disegnaScheda();
  }, 350);
  // Se veniva da una nota veloce, la nota è sistemata
  if (notaInCorso) { const i = daSistemare.findIndex(n => n.id === notaInCorso); if (i >= 0) daSistemare.splice(i, 1); notaInCorso = null; disegnaAvvisiHome(); }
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
  const vecchio = nomeInModifica, nuovo = $('f-nome').value.trim();
  const doppio = nuovo !== vecchio && clientiConosciuti().some(x => normalizza(x.nome) === normalizza(nuovo));
  const errore = !nuovo ? 'Scrivi il nome del cliente' : doppio ? 'Hai già un cliente con questo nome' : '';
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
  extra[nuovo] = { ...e, tel: leggiTelefoni(), note: $('f-note').value.trim(), colore, ripeti, ripetiFino: chiedeFinoA(ripeti) ? ripetiFino : '', semestrale, mesiSemestrale, impegnativo: $('f-impegnativo')?.getAttribute?.('aria-checked') === 'true' };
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
  if (ripetuti) avvisa(`${ripetuti} lavori messi in calendario`);
  return true;
}

// ---- Lettura della frase dettata: regole fisse, senza AI ----
// Prima di ogni dato si dice una parola chiave. L'ordine non conta.
const PAROLE_CHIAVE = {
  tipo: ['tipo'],
  nome: ['nome', 'cliente'],
  dove: ['indirizzo'],
  cosa: ['lavoro', 'cosa fare', 'da fare'],
  prezzo: ['prezzo', 'costo'],
  durata: ['durata'],
  quando: ['giorno', 'quando', 'data'],
};
const GIORNI_SETT = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];
const NOMI_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

// Minuscolo e senza accenti, lettera per lettera (così le posizioni restano uguali al testo originale)
const piatto = s => [...s].map(c => c.normalize('NFD')[0].toLowerCase()).join('');
const maiuscoleParole = s => s.replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase());

function leggiGiorno(v) {
  const t = piatto(v);
  const sposta = n => { const d = new Date(OGGI); d.setDate(d.getDate() + n); return iso(d); };
  if (/\bdopodomani\b/.test(t)) return sposta(2);
  if (/\bdomani\b/.test(t)) return sposta(1);
  if (/\boggi\b/.test(t)) return sposta(0);
  { const m = t.match(/\btra\s+(\w+)\s+settiman/); if (m) { const n = {una:1,due:2,tre:3,quattro:4}[m[1]] || parseInt(m[1]) || 1; return sposta(n * 7); } }
  if (/\bprossima\s+settiman/.test(t)) return sposta(7);
  if (/\bprossimo\s+mese\b/.test(t)) { const d = new Date(OGGI); d.setMonth(d.getMonth() + 1); return iso(d); }
  { const m = t.match(/\btra\s+(\w+)\s+giorn/); if (m) { const n = {uno:1,due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7}[m[1]] || parseInt(m[1]) || 1; return sposta(n); } }
  const gs = GIORNI_SETT.findIndex(g => new RegExp('\\b' + g + '\\b').test(t));
  if (gs >= 0) return sposta(((gs - OGGI.getDay() + 7) % 7) || 7);   // il prossimo giorno con quel nome
  let m = t.match(/\b(\d{1,2})\s*(?:di\s+)?(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/);
  if (m) {
    let d = new Date(OGGI.getFullYear(), NOMI_MESI.indexOf(m[2]), Number(m[1]));
    if (d < OGGI) d = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate());
    return iso(d);
  }
  m = t.match(/\b(\d{1,2})[\/.\-](\d{1,2})\b/);
  if (m) {
    let d = new Date(OGGI.getFullYear(), Number(m[2]) - 1, Number(m[1]));
    if (d < OGGI) d = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate());
    return iso(d);
  }
  m = t.match(/\b(\d{1,2})\b/);   // "il 23": questo mese, o il prossimo se è già passato
  if (m) {
    let d = new Date(OGGI.getFullYear(), OGGI.getMonth(), Number(m[1]));
    if (d < OGGI) d = new Date(OGGI.getFullYear(), OGGI.getMonth() + 1, Number(m[1]));
    return iso(d);
  }
  return null;
}

function leggiFrase(frase) {
  const testo = frase.replace(/\s+/g, ' ').trim();
  const basso = piatto(testo);
  // Trova dove compare ogni parola chiave (la prima volta)
  const trovate = [];
  for (const [campo, parole] of Object.entries(PAROLE_CHIAVE)) {
    let migliore = null;
    for (const p of parole) {
      const m = new RegExp('(^|[\\s,.;:])(' + p + ')(?=$|[\\s,.;:])').exec(basso);
      if (m) {
        const inizio = m.index + m[1].length;
        if (!migliore || inizio < migliore.inizio) migliore = { campo, inizio, fine: inizio + p.length };
      }
    }
    if (migliore) trovate.push(migliore);
  }
  trovate.sort((a, b) => a.inizio - b.inizio);
  const pulisci = s => s.replace(/^[\s,.;:]+|[\s,.;:]+$/g, '');
  const grezzi = {};
  trovate.forEach((k, i) => { grezzi[k.campo] = pulisci(testo.slice(k.fine, i + 1 < trovate.length ? trovate[i + 1].inizio : testo.length)); });
  // Nessuna parola chiave: tutta la frase diventa "cosa c'è da fare", così non si perde niente
  if (!trovate.length && testo) grezzi.cosa = testo;

  const risultato = {}, nonCapiti = [];
  if (grezzi.nome) risultato.nome = maiuscoleParole(grezzi.nome);
  if (grezzi.dove) risultato.dove = grezzi.dove.charAt(0).toUpperCase() + grezzi.dove.slice(1);
  if (grezzi.cosa) risultato.cosa = grezzi.cosa.charAt(0).toUpperCase() + grezzi.cosa.slice(1);
  if (grezzi.prezzo != null) {
    // "1.200" = milleduecento (punto delle migliaia); "45,50" o "45.50" = con i centesimi
    const m = grezzi.prezzo.replace(/\s/g, '').match(/\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?/);
    if (m) risultato.prezzo = /\.\d{3}/.test(m[0]) ? m[0].replace(/\./g, '') : m[0].replace('.', ',');
    else nonCapiti.push('prezzo');
  }
  if (grezzi.quando != null) {
    const g = leggiGiorno(grezzi.quando);
    if (g) risultato.quando = g; else nonCapiti.push('giorno');
  }
  if (grezzi.tipo != null) {
    const t = piatto(grezzi.tipo);
    if (/condomin/.test(t)) risultato.tipo = 'Condominio';
    else if (/fabbric|aziend|ditta/.test(t)) risultato.tipo = 'Azienda';
    else if (/privat/.test(t)) risultato.tipo = 'Privato';
    else nonCapiti.push('tipo');
  }
  if (grezzi.durata != null) {
    const d = piatto(grezzi.durata);
    // «2 ore», «un'ora», «mezza giornata», «giornata intera», «3 giorni», «breve»
    const n = (d.match(/\d+/) || [])[0], uno = /\bun[a']?\b|\bun'/.test(d);
    if (/giorn[io]\b/.test(d) && (n || uno) && !/mezz/.test(d)) risultato.durata = (n ? +n : 1) * oreGiornata;
    else if (/mezz/.test(d)) risultato.durata = oreGiornata / 2;
    else if (/inter|tutto il giorno|tutta la giornata|giornata/.test(d)) risultato.durata = oreGiornata;
    else if (/or[ae]\b/.test(d) && (n || uno)) risultato.durata = n ? +n : 1;
    else if (/brev|poco|veloce|cort/.test(d)) risultato.durata = 2;
    else nonCapiti.push('durata');
  }
  return { ...risultato, nonCapiti };
}

// Nella prova la voce è simulata: "scrive" una frase d'esempio come farebbe il telefono
let ascoltoTimer;
function ascolta() {
  const frase = 'nome Luca Bassi, indirizzo via XXIV Maggio 34, lavoro tagliare la siepe, prezzo 80, giorno giovedì';
  const p = $('ascolto-testo');
  p.textContent = "Di' la parola chiave prima di ogni dato"; p.classList.remove('sentito');
  $('prova-tu').open = false; $('prova-frase').value = '';
  $('ascolto').hidden = false;
  let i = 0;
  clearInterval(ascoltoTimer);
  ascoltoTimer = setTimeout(() => {
    p.classList.add('sentito');
    ascoltoTimer = setInterval(() => {
      i += 2; p.textContent = '«' + frase.slice(0, i) + (i < frase.length ? '' : '»');
      if (i >= frase.length) { clearInterval(ascoltoTimer); ascoltoTimer = setTimeout(() => compila(frase), 700); }
    }, 45);
  }, 600);
}
function fermaSimulazione() { clearInterval(ascoltoTimer); clearTimeout(ascoltoTimer); }

function compila(frase) {
  fermaSimulazione();
  $('ascolto').hidden = true;
  const r = leggiFrase(frase);
  const segna = id => { const c = $(id).closest('.campo'); c.classList.add('compilato'); setTimeout(() => c.classList.remove('compilato'), 2500); };
  if (!clienteScelto && r.nome) {
    // Se il nome è di un cliente che ha già, lo sceglie da solo
    const esiste = clientiConosciuti().find(c => normalizza(c.nome) === normalizza(r.nome));
    if (esiste) { clienteScelto = esiste; aggiornaCliente(); }
    else { $('f-nome').value = r.nome; aggiornaCliente(); segna('f-nome'); }
  }
  if (!clienteScelto) {
    if (r.tipo) { tipo = r.tipo; semestraleDaTipo(); disegnaTipo(); }
    if (r.dove) { $('f-dove').value = r.dove; segna('f-dove'); }
  }
  if (r.cosa) { $('f-cosa').value = r.cosa; segna('f-cosa'); disegnaComuni(); }
  if (r.prezzo) { $('f-prezzo').value = r.prezzo; scorriPrezzoDrum(); segna('f-prezzo'); }
  if (r.durata) { durata = r.durata; disegnaDurata(); }
  if (r.quando) { quando = r.quando; quandoFisso = true; dateScelte = []; }
  if (r.durata || r.quando) { if (r.durata) dateScelte = []; allineaDate(); disegnaQuando(); }
  avvisa(r.nonCapiti.length ? `Non ho capito: ${r.nonCapiti.join(', ')}. Controlla e completa` : 'Controlla i dati e tocca Salva');
}
$('f-micro').onclick = ascolta;
$('ascolto-stop').onclick = () => {
  const p = $('ascolto-testo');
  compila(p.classList.contains('sentito') ? p.textContent.replace(/[«»]/g, '') : '');
};
$('prova-tu').addEventListener('toggle', () => { if ($('prova-tu').open) fermaSimulazione(); });
$('prova-frase').addEventListener('focus', fermaSimulazione);
$('prova-usa').onclick = () => compila($('prova-frase').value);

$('f-nome').addEventListener('input', aggiornaCliente);
// Cifre pronte del prezzo: cambiano con il cliente e con il lavoro scelto (anche toccando i lavori comuni)
{ let t; const rinfresca = () => { clearTimeout(t); t = setTimeout(() => $('rot-lavoro')._rot?.aggiornaSugg(), 50); };
  $('foglio').addEventListener('input', e => { if (e.target.id === 'f-nome' || e.target.id === 'f-cosa') rinfresca(); });
  $('foglio').addEventListener('click', e => { if (!e.target.closest('.rot')) rinfresca(); }); }

// ---- Barra AI: icone categoria ----
// ---- Inbox AI ----
// Inbox: parte vuota, la riempie solo l'assistente vocale (e si salva sul telefono)
const INBOX_ESEMPI = {
  cliente:     { titolo: 'Nuovi lavori',  cat: 'cliente',     badge: 'ai-b-cliente', voci: [] },
  nota:        { titolo: 'Note',          cat: 'nota',        badge: 'ai-b-nota',    voci: [] },
  riprogramma: { titolo: 'Da spostare',  cat: 'riprogramma', badge: 'ai-b-riprogramma', voci: [] },
  costo:       { titolo: 'Costi',        cat: 'costo',       badge: 'ai-b-costo',   voci: [] },
  paga:        { titolo: 'Pagamenti',    cat: 'paga',        badge: 'ai-b-paga',    voci: [] },
  extra: { titolo: 'Extra', cat: 'extra', badge: null, voci: [] },
};

function inboxCampiHtml(item, cat) {
  // cliente: nessun pannello inline — si apre il foglio completo
  if (cat === 'cliente') return '';
  if (cat === 'riprogramma') return ''; // nessun pannello inline — si apre il popup calendario
  if (cat === 'nota') {
    const cliente = (item.campi.find(([l]) => l === 'Cliente') || [])[1] || '';
    const nota = (item.campi.find(([l]) => l === 'Nota') || [])[1] || '';
    return `<div class="inbox-edit-panel" hidden>
      <label>Cliente<input type="text" value="${sicuro(cliente)}"></label>
      <label>Nota<textarea rows="2" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'">${sicuro(nota)}</textarea></label>
    </div>`;
  }
  if (cat === 'costo') {
    const desc = (item.campi.find(([l]) => l === 'Descrizione') || [])[1] || '';
    const imp = (item.campi.find(([l]) => l === 'Importo') || [])[1] || '0';
    const cliCosto = (item.campi.find(([l]) => l === 'Cliente') || [])[1] || ''; // spesa detta "per Luca Bianchi"
    return `<div class="inbox-edit-panel" hidden>
      <label>Descrizione<input type="text" value="${sicuro(desc)}"></label>
      ${htmlRotella({ etichetta: 'Importo', valore: parseFloat(imp) > 0 ? parseFloat(imp) : null, riempi: true, sugg: 'card-costo' })}
      <label>Tipo
        <div class="inbox-tipo-row">
          <button type="button" class="inbox-tipo-btn${cliCosto ? '' : ' attivo'}" onclick="tipoCostoScegli(this,'personale')">Personale</button>
          <button type="button" class="inbox-tipo-btn${cliCosto ? ' attivo' : ''}" data-cliente="1" onclick="tipoCostoScegli(this,'cliente')">Di un cliente</button>
        </div>
      </label>
      <div class="inbox-cerca-cliente" id="costo-cerca-wrap-${item.testa.replace(/\s/g,'')}"${cliCosto ? '' : ' hidden'}>
        <label>Cliente<div class="inbox-cerca-cliente">
          <input type="text" class="costo-cliente" value="${sicuro(cliCosto)}" placeholder="Cerca cliente..." oninput="cercaClienteInbox(this)" onfocus="cercaClienteInbox(this)">
          <div class="inbox-cerca-risultati" hidden></div>
        </div></label>
      </div>
    </div>`;
  }
  if (cat === 'paga') {
    const cliente = (item.campi.find(([l]) => l === 'Cliente') || [])[1] || '';
    const imp = (item.campi.find(([l]) => l === 'Importo') || [])[1] || '0';
    return `<div class="inbox-edit-panel" hidden data-parte="${item.parte || ''}">
      <label>Cliente
        <div class="inbox-cerca-cliente">
          <input type="text" value="${sicuro(cliente)}" placeholder="Chi ha pagato? Tocca per l'elenco" data-solo="debitori" oninput="this.dataset.tutti = ''; cercaClienteNota(this)" onfocus="cercaClienteNota(this)" onchange="pagaClienteScelto(this)">
          <div class="inbox-cerca-risultati" hidden></div>
        </div>
      </label>
      ${htmlRotella({ etichetta: 'Importo', valore: parseFloat(imp) > 0 ? parseFloat(imp) : null, riempi: true, sugg: 'card-paga' })}
    </div>`;
  }
  return '';
}

// ======== PER QUALE LAVORO? (4/12) — pagamenti e costi nelle Conferme ========
// Il lavoro detto a voce ("per l'impianto di irrigazione") tra quelli possibili: quello con più parole in comune
function lavoroDetto(opzioni, detto) {
  const p = normalizza(detto || '').split(/[^a-z0-9]+/).filter(x => x.length > 3);
  if (!p.length) return null;
  let best = null, punti = 0;
  for (const o of opzioni) {
    if (!o.id) continue;
    const c = normalizza(o.l.cosa || '');
    const n = p.filter(x => c.includes(x.slice(0, -1))).length;   // "irrigazione" trova anche "irrigazioni"
    if (n > punti) { punti = n; best = o; }
  }
  return best;
}
// Le scelte: pagamento = "dal più vecchio", i lavori da pagare, i prossimi da fare (acconto); costo = oggi, ultimi fatti, prossimi
function opzioniLavoro(item, cat) {
  const get = k => (item.campi?.find(([c]) => c === k) || [])[1] || '';
  const cli = trovaCliente(get('Cliente')); if (!cli) return null;
  const suoi = lavori.filter(l => !l.memo && l.nome === cli.nome).sort((a, b) => a.data.localeCompare(b.data));
  const prossimi = suoi.filter(l => !l.fatto && l.data >= tra(0)).slice(0, 3);
  const opz = [];
  const acconto = /acconto|anticip/.test(normalizza(get('Dettagli') + ' ' + get('Descrizione')));
  if (cat === 'paga') {
    const k = conto(cli.nome);
    if (!acconto) {   // per un acconto solo i lavori da fare: i debiti vecchi non c'entrano
      if (k.daPagare.length > 1) opz.push({ id: '', testo: 'Dal più vecchio' });
      k.daPagare.slice(-4).forEach(l => opz.push({ id: String(l.id), l, testo: (l.cosa || 'Lavoro') + ' · ' + dataBreve(l.data), sotto: 'restano ' + euro(l.resta) }));
    }
    prossimi.slice(0, acconto ? 3 : 2).forEach(l => opz.push({ id: String(l.id), l, testo: (l.cosa || 'Lavoro') + ' · ' + dataBreve(l.data), sotto: 'acconto' }));
  } else {
    const oggi = suoi.filter(l => l.data === tra(0));
    const fatti = suoi.filter(l => l.fatto && l.data < tra(0)).slice(-2).reverse();
    [...oggi, ...fatti, ...prossimi.filter(l => l.data !== tra(0)).slice(0, 2)].forEach(l => opz.push({ id: String(l.id), l, testo: (l.cosa || 'Lavoro') + ' · ' + (l.data === tra(0) ? 'oggi' : dataBreve(l.data)), sotto: l.fatto ? 'fatto' : 'da fare' }));
  }
  if (!opz.some(o => o.id)) return null;
  // già scelto: il lavoro detto; se no per un acconto il prossimo (se è uno solo); se no "dal più vecchio"; per i costi solo se c'è un lavoro solo
  let scelto = lavoroDetto(opz, get('Lavoro'));
  if (!scelto && cat === 'paga') scelto = acconto ? (prossimi.length === 1 ? opz.find(o => o.l === prossimi[0]) : null) : (opz.find(o => o.id === '') || (opz.length === 1 ? opz[0] : null));
  if (!scelto && cat === 'costo' && opz.length === 1) scelto = opz[0];
  return { opz, scelto: scelto ? scelto.id : null };
}
function htmlPerQualeLavoro(item, cat) {
  if (cat !== 'paga' && cat !== 'costo') return '';
  const o = opzioniLavoro(item, cat); if (!o) return '';
  const chip = x => `<button type="button" class="chip${o.scelto === x.id ? ' attivo' : ''}" data-lav="${x.id}" onclick="sceltaLavoroCarta(this)">${sicuro(x.testo)}${x.sotto ? `<small>${sicuro(x.sotto)}</small>` : ''}</button>`;
  // (6/12) 3 bottoncini + "+N"; se quello già scelto sta tra i nascosti, l'elenco parte aperto (la scelta si deve vedere)
  const chiave = 'conferme-lav:' + (item.id != null ? item.id : item.testo);
  if (o.scelto != null && o.opz.findIndex(x => x.id === o.scelto) >= ELENCO_VISIBILI) _elenchiAperti.add(chiave);
  return `<div class="per-lavoro"${o.scelto != null ? ` data-scelto="${o.scelto}"` : ''}><span>Per quale lavoro?</span><div class="per-lavoro-chips">${elencoEspandibile(chiave, o.opz.map(chip), { chip: true })}</div></div>`;
}
function sceltaLavoroCarta(b) {
  const r = b.closest('.per-lavoro'); r.dataset.scelto = b.dataset.lav;
  r.querySelectorAll('.chip').forEach(x => x.classList.toggle('attivo', x === b));
  r.classList.remove('manca');
}
// (7/12) Lavoro detto "ogni 2 settimane": nella carta si chiede fino a quando (si parte dal giorno detto)
function partenzaCarta(item) {
  const campo = k => (item.campi?.find(([c]) => c === k) || [])[1] || '';
  return parseDataRelativa(campo('Giorno') || campo('Data')) || tra(1);
}
function htmlFinoACarta(item, cat) {
  if (cat !== 'cliente') return '';
  const rip = (item.campi?.find(([c]) => c === 'Ripete') || [])[1];
  return chiedeFinoA(rip) ? htmlFinoA(partenzaCarta(item), '') : '';
}
// Le carte si disegnano come testo: i tocchi su "Fino a quando?" si agganciano dopo (vedi collegaFinoCarte)
function collegaFinoCarte(dentro) {
  dentro.querySelectorAll('.inbox-card .fino-a').forEach(el => {
    if (el._agganciato) return; el._agganciato = true;
    const partenza = el.dataset.partenza || tra(1);
    agganciaFinoA(el, partenza, g => {
      const pronta = scelteFinoA(partenza).some(x => x[2] === g);
      el.querySelectorAll('[data-fino]').forEach(b => b.classList.toggle('attivo', b.dataset.fino === g || (b.dataset.fino === 'altro' && !pronta)));
      const altro = el.querySelector('[data-fino="altro"]');
      if (altro) altro.innerHTML = pronta ? 'Altro giorno…' : `Fino al<small>${dataBreve(g)}</small>`;
    });
  });
}
// Il lavoro scelto nella carta: undefined = c'è la domanda ma nessuna scelta, '' = dal più vecchio, id; null = niente domanda
function lavoroSceltoInCarta(card) { const r = card.querySelector('.per-lavoro'); return r ? r.dataset.scelto : null; }

// ======== INBOX (cose da confermare) ========
function inbox_cardHtml(item, cat) {
  const campiHtml = inboxCampiHtml(item, cat);
  const ic = `${JSON.stringify(item).replace(/"/g, '&quot;')}`;

  // Icona edit per-card: apre direttamente la modifica senza passare per edit-mode
  let editOnclick = '';
  if (cat === 'cliente') {
    editOnclick = `apriModificaInboxCliente(this.closest('.inbox-card'),${ic})`;
  } else if (cat === 'riprogramma') {
    editOnclick = `apriRiprogrammaInbox(this.closest('.inbox-card'),${ic})`;
  } else if (campiHtml) {
    editOnclick = `const p=this.closest('.inbox-card').querySelector('.inbox-edit-panel');p.hidden=!p.hidden;if(!p.hidden)montaRotelle(p);`;
  }
  const SVG_EDIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  const editBtn = editOnclick ? `<button class="inbox-card-edit-btn" onclick="${editOnclick}" aria-label="Modifica">${SVG_EDIT}</button>` : '';

  // Riprogramma senza data destinazione: mostra bottone Pianifica
  if (cat === 'riprogramma') {
    const campi = item.campi || [];
    const getC = k => (campi.find(([c]) => c === k) || [])[1] || '';
    // Senza giorno, oppure con un giorno sbagliato (lo stesso o già passato) → si sceglie dal calendario
    if (item.avviso || !parseDataRelativa(getC('A'))) {
      const mancaR = (Array.isArray(item.mancanti) && item.mancanti.length) ? item.mancanti : [];
      return `<div class="inbox-card${mancaR.length || item.avviso ? ' inbox-card-sospeso' : ''}" data-cat="${cat}">
        <div class="inbox-card-top">
          <div class="inbox-card-info">
            <div class="inbox-card-testa">${sicuro(item.testa)}</div>
            <div class="inbox-card-dati">${sicuro(item.dati)}</div>
            ${item.avviso ? `<div class="inbox-card-suggerimenti inbox-card-avviso">${iconaLinea('avviso')}${sicuro(item.avviso)}: scegli un altro giorno</div>` : ''}
            ${mancaR.length ? `<div class="inbox-card-suggerimenti">Manca: ${sicuro(mancaR.join(', '))}</div>` : ''}
          </div>
        </div>
        <div class="inbox-card-azioni">
          <button class="inbox-btn-pianifica" onclick="apriRiprogrammaInbox(this.closest('.inbox-card'),${ic})">${iconaLinea('calendario')}${item.avviso ? 'Scegli il giorno' : 'Pianifica'}</button>
          <button class="inbox-btn-no" onclick="scartaCarta(this.closest('.inbox-card'),${ic},'${cat}')">Scarta</button>
        </div>
      </div>`;
    }
  }

  // Lavoro in più per un cliente che ha già un lavoro in agenda: aggiungerlo a quello o farne uno nuovo
  if (cat === 'cliente' && item.aggiungiA != null) {
    const lavoroDetto = (item.campi.find(([c]) => c === 'Lavoro') || [])[1] || '';
    return `<div class="inbox-card" data-cat="${cat}">
      <div class="inbox-card-top">
        <div class="inbox-card-info">
          <div class="inbox-card-testa">${sicuro(item.testa)}</div>
          <div class="inbox-card-dati">${sicuro(lavoroDetto)}</div>
          <div class="inbox-card-suggerimenti">Ha già un lavoro ${sicuro(item.aggiungiGiorno || '')}${item.aggiungiCosa ? ': ' + sicuro(item.aggiungiCosa) : ''}</div>
        </div>
      </div>
      <div class="inbox-card-azioni">
        <button class="inbox-btn-ok" onclick="aggiungiALavoroInbox(this.closest('.inbox-card'),${ic})">${iconaLinea('piu')}Aggiungi a ${sicuro(item.aggiungiGiorno || 'quel lavoro')}</button>
      </div>
      <div class="inbox-card-azioni">
        <button class="inbox-btn-sospeso" onclick="apriModificaInboxCliente(this.closest('.inbox-card'),${ic})">Nuovo lavoro</button>
        <button class="inbox-btn-no" onclick="scartaCarta(this.closest('.inbox-card'),${ic},'${cat}')">Scarta</button>
      </div>
    </div>`;
  }

  // Lavori sospesi: nuovi clienti senza dati essenziali (nome, giorno).
  // (4/12) La via non blocca più: si conferma lo stesso e si aggiunge dopo (sulla carta del giorno "Vai" resta grigio).
  let senzaVia = false;
  if (cat === 'cliente') {
    const campi = item.campi || [];
    const getC = k => (campi.find(([c]) => c === k) || [])[1] || '';
    const mancanti = [];
    if (!getC('Nome'))      mancanti.push('nome');
    senzaVia = !getC('Indirizzo');
    if (!getC('Giorno') && !parseDataRelativa(getC('Data'))) mancanti.push('giorno'); // "lunedì", "25 novembre"… valgono
    if (mancanti.length && senzaVia) mancanti.push('via');
    if (mancanti.length) {
      return `<div class="inbox-card inbox-card-sospeso" data-cat="${cat}">
        <div class="inbox-card-top">
          <div class="inbox-card-info">
            <div class="inbox-card-testa">${sicuro(item.testa)}</div>
            <div class="inbox-card-dati">${sicuro(item.dati)}</div>
            <div class="inbox-card-suggerimenti">Manca: ${mancanti.join(', ')}</div>
          </div>
          <button class="inbox-card-edit-btn" onclick="apriModificaInboxCliente(this.closest('.inbox-card'),${ic})" aria-label="Completa">${SVG_EDIT}</button>
        </div>
        <div class="inbox-card-azioni">
          <button class="inbox-btn-sospeso" onclick="apriModificaInboxCliente(this.closest('.inbox-card'),${ic})">Completa i dati</button>
          <button class="inbox-btn-no" onclick="scartaCarta(this.closest('.inbox-card'),${ic},'${cat}')">Scarta</button>
        </div>
      </div>`;
    }
  }

  // Voci dall'AI con campi mancanti → bordo arancione + "Manca: …"
  const mancantiAI = Array.isArray(item.mancanti) ? item.mancanti : [];
  const classeSosp = mancantiAI.length ? ' inbox-card-sospeso' : '';
  const rigaManca = mancantiAI.length ? `<div class="inbox-card-suggerimenti">Manca: ${sicuro(mancantiAI.join(', '))}</div>`
    : senzaVia ? `<div class="inbox-card-suggerimenti inbox-card-piano">Senza via: la aggiungi quando vuoi</div>` : '';
  // Pagamenti dalla voce: si chiede sempre se sono stati davvero ricevuti
  const etichettaOk = (cat === 'paga' && item.stato === 'da_verificare') ? '✓ Ricevuto' : '✓ Conferma';

  return `<div class="inbox-card${classeSosp}" data-cat="${cat}">
    <div class="inbox-card-top">
      <div class="inbox-card-info">
        <div class="inbox-card-testa">${sicuro(item.testa)}</div>
        <div class="inbox-card-dati">${sicuro(item.dati)}</div>
        ${rigaManca}
      </div>
      ${editBtn}
    </div>
    ${campiHtml}
    ${htmlPerQualeLavoro(item, cat)}
    ${htmlFinoACarta(item, cat)}
    <div class="inbox-card-azioni">
      <button class="inbox-btn-ok" onclick="confermaCarta(this.closest('.inbox-card'),${ic},'${cat}')">${etichettaOk}</button>
      <button class="inbox-btn-no" onclick="scartaCarta(this.closest('.inbox-card'),${ic},'${cat}')">Scarta</button>
    </div>
  </div>`;
}

// --- Nuovi lavori: apre il foglio completo pre-compilato ---
let _inboxCard = null; // card da animare dopo conferma
let _inboxItem = null; // item della card in attesa (per rimuoverla dopo conferma)
let _inboxCat = null;  // categoria della card in attesa
let _ritornaInboxKey = null; // se impostata, chiudiFoglio riapre l'inbox
let _inboxCatCorrente = null; // categoria inbox aperta in questo momento
let _micSorgente = null; // 'globale' | 'inbox': quale mic ha avviato il riconoscimento

function apriModificaInboxCliente(card, item) {
  _inboxCard = card;
  _inboxItem = item;
  _inboxCat = 'cliente';
  // Init completo come apriFoglio (senza mostraFoglio) per disegnare tutti i drum
  notaInCorso = null;
  tipo = TIPI[0]; durata = durataSolita; colore = ''; ripeti = 'no'; ripetiFino = ''; ora = '';
  semestrale = false; mesiSemestrale = []; semCfgAperto = false;
  rotellaLavoro.reset();
  quandoFisso = false; quando = giorniMigliori()[0]; dateScelte = []; allineaDate();
  preparaFoglio('nuovo');
  for (const id of ['f-nome','f-dove','f-tel','f-note','f-cosa','f-prezzo']) $(id).value = '';
  $('f-tel-wrap').querySelectorAll('.tel-riga:not(:first-of-type)').forEach(r => r.remove());
  aggiornaPlusTel(); $('f-avanzate').open = false;
  disegnaTipo(); disegnaDurata(); disegnaPrezzoDrum(); disegnaColori(); disegnaRipeti(); disegnaComuni(); disegnaOra(); disegnaSemestrale();
  // Pre-compila i campi dall'item inbox
  const get = (l) => (item.campi.find(([k]) => k === l) || [])[1] || '';
  $('f-nome').value = get('Nome');
  { const c = trovaCliente(get('Nome')); if (c) clienteScelto = c; }   // (4/12) cliente già tuo: collegato da solo, senza "Usa questo"
  const tipoNome = tipoDaNome(get('Nome'));
  if (tipoNome) { tipo = tipoNome; disegnaTipo(); } // "Condominio …" → già scelto Condominio
  $('f-dove').value = get('Indirizzo') || get('Dove') || get('Via') || get('Indirizzo completo');
  const lavoro = get('Lavoro') || get('Cosa') || get('Tipo di lavoro');
  if (lavoro) { $('f-cosa').value = cosaComeLavoriComuni(lavoro); disegnaComuni(); }   // (4/12) "taglio erba" → "Taglio erba", e il tasto si accende
  { const r = get('Ripete'); if (r && RIPETI[r]) { ripeti = r; disegnaRipeti(); } }   // (4/12) "ogni due settimane" detto a voce
  const noteVoce = get('Note'); // dettagli in più detti a voce (indirizzo, orario…)
  if (noteVoce) $('f-note').value = noteVoce;
  const prezzoRaw = get('Prezzo') || get('Importo') || get('Costo');
  if (prezzoRaw) { $('f-prezzo').value = prezzoRaw.replace(/[^\d,.]/, ''); scorriPrezzoDrum(); }
  // Data e ora dalla frase vocale
  const dataTestuale = get('Data') || get('Giorno') || get('Quando');
  if (dataTestuale) {
    const { data: d, ora: o } = parsaDataOra(dataTestuale);
    if (d) { quandoFisso = true; quando = d; dateScelte = []; allineaDate(); }
    if (o && !ora) { ora = oraLavoro(o); }
  }
  const oraField = get('Ora');
  if (oraField) { const f = oraLavoro(oraField); if (f) ora = f; } // solo un'ora precisa, "09:00" (7/12)
  const oreStr = get('OreStimate') || get('Ore stimate') || get('Durata');
  if (oreStr) { const n = parseFloat(oreStr.replace(',', '.')); if (n > 0) { durata = Math.round(n * 2) / 2; } } // durata in ORE (come DURATE); solo questo lavoro, non la durata solita
  aggiornaCliente(); disegnaQuando(); disegnaDurata(); disegnaOra();
  // Evidenzia campi essenziali mancanti
  setTimeout(() => {
    if (!$('f-nome').value) $('f-nome').classList.add('campo-mancante');
    if (!$('f-dove').value) $('f-dove').classList.add('campo-mancante');
    if (!get('Giorno')) {
      const qi = $('q-info');
      if (qi) { qi.textContent = '↑ Verifica il giorno suggerito'; qi.hidden = false; qi.style.cssText = 'color:#f59e0b;font-weight:700;'; }
    }
  }, 50);
  // Footer Indietro / Conferma
  modoFoglio = 'conferma-inbox';
  $('f-titolo').textContent = 'Completa i dati del lavoro';
  $('f-piede').innerHTML = `<p class="errore" id="f-errore" hidden></p>
    <div class="f-piede-indietro">
      <button class="secondario" onclick="indietroInboxCliente()">${iconaLinea('indietro')}Indietro</button>
      <button class="salva" id="f-salva" onclick="confermaInboxCliente()">${iconaLinea('ok')}Conferma</button>
    </div>`;
  mostraFoglio();
}

function indietroInboxCliente() {
  _inboxCard = null;
  chiudiFoglio();
  apriInbox('cliente');
}

// "Aggiungi a giovedì": il lavoro detto si somma a quello già in agenda (cosa da fare, prezzo, durata)
function aggiungiALavoroInbox(card, item) {
  const get = k => (item.campi.find(([c]) => c === k) || [])[1] || '';
  const l = lavori.find(x => x.id === item.aggiungiA && normalizza(x.nome) === normalizza(item.testa) && !x.fatto);
  if (!l) { avvisa('Quel lavoro non c\'è più: fanne uno nuovo'); apriModificaInboxCliente(card, item); return; }
  const cosa = get('Lavoro');
  if (cosa && !normalizza(l.cosa || '').includes(normalizza(cosa))) lavoroAggiorna(l, { cosa: l.cosa ? `${l.cosa} + ${cosa}` : cosa });
  const prezzo = parseFloat(get('Prezzo'));
  if (prezzo > 0) lavoroAggiorna(l, { prezzo: arrotonda((l.prezzo || 0) + prezzo) });
  const ore = parseFloat(String(get('OreStimate')).replace(',', '.'));
  if (ore > 0) lavoroAggiorna(l, { durata: Math.round(((l.durata || 0) + ore) * 2) / 2 });
  const note = get('Note');
  if (note) { const e = prendiExtra(l.nome); e.note = e.note ? e.note + '\n' + note : note; }
  tutto();
  rimuoviVoceInbox('cliente', item, 'ok');
  if (card && card.isConnected) animaCard(card, 'ok');
  avvisa(`Aggiunto al lavoro di ${l.nome}, ${nomeGiorno(l.data).toLowerCase()}`);
}

function confermaInboxCliente() {
  // Prima si salva; la card esce dall'inbox SOLO se il lavoro è stato salvato davvero
  const prima = lavori.length;
  salva();
  if (lavori.length === prima) return; // errore nel foglio (es. manca il nome): resta tutto com'è
  if (_inboxItem && _inboxCat) rimuoviVoceInbox(_inboxCat, _inboxItem, 'ok');
  if (_inboxCard && _inboxCard.isConnected) animaCard(_inboxCard, 'ok');
  _inboxCard = null; _inboxItem = null; _inboxCat = null;
}

// --- Riprogramma: apre popup calendario con info cliente ---
let _riprogrammaCard = null;
let _riprogrammaItem = null;
let _riprogrammaMese = new Date();
let _riprogrammaDataScelta = null;
let _ricorrenteInRiprogramma = null;   // id della speseRicorrenti in riprogrammazione

function apriRiprogrammaRicorrente(id) {
  _ricorrenteInRiprogramma = id;
  _riprogrammaCard = null; _riprogrammaItem = null;
  const r = speseRicorrenti.find(x => x.id === id);
  $('ripr-nome').textContent = r ? r.nome : 'Costo fisso';
  $('ripr-data-vec').textContent = r ? `Scadenza attuale: ${dataBreve(r.prossima)}` : '';
  _riprogrammaMese = new Date();
  _riprogrammaDataScelta = null;
  $('ripr-conferma-row').hidden = true;
  disegnaRiprCalendario();
  $('ripr-pop').hidden = false;
}

function apriRiprogrammaInbox(card, item) {
  _riprogrammaCard = card;
  _riprogrammaItem = item;
  const get = (l) => (item.campi.find(([k]) => k === l) || [])[1] || '';
  const cliente = get('Cliente');
  const da = get('Da');
  $('ripr-nome').textContent = cliente || 'Lavoro da spostare';
  $('ripr-data-vec').textContent = da;
  _riprogrammaMese = new Date();
  _riprogrammaDataScelta = null;
  $('ripr-conferma-row').hidden = true;
  disegnaRiprCalendario();
  $('ripr-pop').hidden = false;
}

function disegnaRiprCalendario() {
  const a = _riprogrammaMese.getFullYear(), m = _riprogrammaMese.getMonth();
  $('ripr-mese').textContent = maiuscola(fmtMeseSolo.format(_riprogrammaMese));
  $('ripr-anno').textContent = a;
  const g = $('ripr-griglia');
  g.className = 'griglia';
  riempiGriglia(g, _riprogrammaMese, _riprogrammaDataScelta, giorno => {
    if (_storicoRiprIdx !== null && _storicoKey) {
      // Storico: conferma immediata come prima
      const it = STORICO_ESEMPI[_storicoKey]?.[_storicoRiprIdx];
      if (it) {
        const f = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
        it.stato = 'ok';
        it.extra = '→ ' + f.format(daIso(giorno));
      }
      _storicoRiprIdx = null;
      $('ripr-pop').hidden = true;
      apriStorico(_storicoKey);
    } else {
      // Inbox o ricorrente: seleziona il giorno, mostra bottone Conferma
      _riprogrammaDataScelta = giorno;
      const gg = maiuscola(fmtSettBreve.format(daIso(giorno)));
      $('ripr-conferma-btn').textContent = `Conferma ${gg}`;
      $('ripr-conferma-row').hidden = false;
      disegnaRiprCalendario();
    }
  });
}

function confRiprCalendario() {
  if (!_riprogrammaDataScelta) return;
  if (_ricorrenteInRiprogramma !== null) {
    // Ricorrente: aggiorna solo la prossima scadenza
    const r = speseRicorrenti.find(x => x.id === _ricorrenteInRiprogramma);
    if (r) { r.prossima = _riprogrammaDataScelta; dbSalva(); avvisa(`${r.nome}: nuova scadenza ${dataBreve(_riprogrammaDataScelta)}`); }
    _ricorrenteInRiprogramma = null; _riprogrammaDataScelta = null;
    $('ripr-conferma-row').hidden = true;
    setTimeout(() => { $('ripr-pop').hidden = true; }, 200);
    return;
  }
  if (_riprogrammaCard) {
    // Il cliente è sempre quello della card (il nome nel popup non si può più cambiare)
    const cliente = ((_riprogrammaItem?.campi || []).find(([k]) => k === 'Cliente') || [])[1] || '';
    if (!cliente) { avvisa('Questa voce non dice di quale cliente: scartala e ridilla con il nome'); return; }
    // Lavoro scelto dal "+" → proprio quello; detto a voce → il primo di quel cliente
    const lavoroTarget = (_riprogrammaItem?.lavoroId != null && lavori.find(l => l.id === _riprogrammaItem.lavoroId && !l.fatto))
      || lavoroDaSpostare(cliente);
    // Anche dal calendario: niente spostamenti allo stesso giorno o nel passato
    if (lavoroTarget && _riprogrammaDataScelta === lavoroTarget.data) { avvisa(`È già fissato per ${nomeGiorno(lavoroTarget.data).toLowerCase()}: scegli un altro giorno`); return; }
    if (_riprogrammaDataScelta < tra(0)) { avvisa('Quel giorno è già passato: scegli un altro giorno'); return; }
    if (lavoroTarget) { spostaLavoro(lavoroTarget, _riprogrammaDataScelta); avvisa(`${cliente} spostato a ${nomeGiorno(_riprogrammaDataScelta).toLowerCase()}`); }
    if (_riprogrammaItem) rimuoviVoceInbox('riprogramma', _riprogrammaItem, 'ok');
    animaCard(_riprogrammaCard, 'ok');
  }
  _riprogrammaCard = null; _riprogrammaItem = null; _riprogrammaDataScelta = null;
  $('ripr-conferma-row').hidden = true;
  setTimeout(() => { $('ripr-pop').hidden = true; }, 200);
}

$('ripr-chiudi').onclick = () => {
  $('ripr-pop').hidden = true;
  // Spostamento iniziato dal "+" e chiuso senza confermare: niente card a metà, si torna alla lista dei lavori
  const dalPiu = _riprogrammaItem?.daPiu;
  if (dalPiu) {
    const v = INBOX_ESEMPI.riprogramma.voci, i = v.indexOf(_riprogrammaItem);
    if (i >= 0) { v.splice(i, 1); aggiornaBadge(); if (!$('ai-inbox').hidden) apriInbox(_inboxCatCorrente); }
  }
  _riprogrammaCard = null; _riprogrammaItem = null; _riprogrammaDataScelta = null; _ricorrenteInRiprogramma = null; $('ripr-conferma-row').hidden = true;
  if (dalPiu && lavoriDaSpostare().length) apriSceltaLavoro();
};
$('ripr-prima').onclick = () => { _riprogrammaMese = new Date(_riprogrammaMese.getFullYear(), _riprogrammaMese.getMonth() - 1, 1); disegnaRiprCalendario(); };
$('ripr-dopo').onclick  = () => { _riprogrammaMese = new Date(_riprogrammaMese.getFullYear(), _riprogrammaMese.getMonth() + 1, 1); disegnaRiprCalendario(); };
$('ripr-mese').onclick  = () => {};
$('ripr-anno').onclick  = () => {};

// --- Stepper importo ---
// --- Tipo costo: personale / di un cliente ---
function tipoCostoScegli(btn, tipo) {
  const row = btn.closest('.inbox-tipo-row');
  row.querySelectorAll('.inbox-tipo-btn').forEach(b => b.classList.remove('attivo'));
  btn.classList.add('attivo');
  const panel = btn.closest('.inbox-edit-panel');
  const wrap = panel.querySelector('[id^="costo-cerca-wrap"]');
  if (wrap) wrap.hidden = tipo !== 'cliente';
}

// --- Cerca cliente (simulazione) ---
// Nomi dei clienti veri (per la ricerca nelle card e il riconoscimento senza AI)
const nomiClienti = () => clientiConosciuti().map(c => c.nome).filter(Boolean);
// Ricerca cliente nelle card. Casella vuota: prima chi ti deve soldi adesso (con quanto), poi gli altri.
function cercaClienteInbox(input) {
  const q = normalizza(input.value);
  const risultati = input.nextElementSibling;
  if (!risultati) return;
  const conDebito = nome => { try { return conto(nome).dovuto || 0; } catch (e) { return 0; } };
  let trovati = nomiClienti().filter(c => !q || normalizza(c).includes(q)).map(c => ({ nome: c, deve: conDebito(c) }));
  trovati.sort((a, b) => b.deve - a.deve);
  trovati = trovati.slice(0, 50); // tutti quelli che servono: l'elenco scorre
  if (!trovati.length) { risultati.hidden = true; return; }
  risultati.innerHTML = (!q && trovati[0].deve > 0 ? '<p class="inbox-cerca-titolo">Ti devono soldi:</p>' : '')
    + trovati.map(c => `<button type="button" data-nome="${sicuro(c.nome)}" data-deve="${c.deve}">${sicuro(c.nome)}${c.deve > 0 ? ` <b>${euro(c.deve)}</b>` : ''}</button>`).join('');
  risultati.querySelectorAll('button').forEach(b => {
    b.onmousedown = e => e.preventDefault(); // il tocco non chiude l'elenco prima di scegliere
    b.onclick = () => {
      input.value = b.dataset.nome;
      risultati.hidden = true;
      // Pagamento: se la cifra è vuota, metto quanto deve, o la parte detta ("metà") — si può cambiare
      const pannello = input.closest('.inbox-edit-panel');
      const num = pannello?.querySelector('input[type="number"]');
      const parte = parseFloat(pannello?.dataset.parte) || 1;
      if (num && !(parseFloat(num.value) > 0) && +b.dataset.deve > 0) num.value = arrotonda(+b.dataset.deve * parte);
    };
  });
  const eraNascosto = risultati.hidden;
  risultati.hidden = false;
  // Appena si apre, porta l'elenco in vista (sopra la tastiera)
  if (eraNascosto) setTimeout(() => risultati.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
}

// --- Simulazione: aggiunge item dopo la registrazione vocale ---
function aggiungiItemSimulato() {
  const simulazioni = [
    { key: 'nota', item: { testa: 'Simulazione AI', dati: '"aggiunto dalla registrazione vocale"', campi: [['Cliente','Simulazione AI'],['Nota','aggiunto dalla registrazione vocale']] } },
  ];
  const s = simulazioni[0];
  INBOX_ESEMPI[s.key].voci.unshift(s.item);
  aggiornaBadge();
}

function animaCard(card, tipo) {
  card.classList.add(tipo === 'ok' ? 'exit-ok' : 'exit-no');
  const h = card.offsetHeight + 10; // include margin
  card.addEventListener('animationend', () => {
    card.style.cssText = `height:${h}px;overflow:hidden;transition:height .22s ease,margin .22s ease,padding .22s ease;`;
    requestAnimationFrame(() => { card.style.height = '0'; card.style.marginBottom = '0'; card.style.paddingTop = '0'; card.style.paddingBottom = '0'; });
    card.addEventListener('transitionend', () => { card.remove(); pulisciSezioniInbox(); }, { once: true });
  }, { once: true });
}
// Quando l'ultima card di una sezione se ne va, sparisce anche il titolo ("NOTE", "COSTI"…).
// Se non resta niente, torna la card con il "+".
function pulisciSezioniInbox() {
  const lista = $('ai-inbox-lista');
  lista.querySelectorAll('.inbox-sezione').forEach(t => {
    let s = t.nextElementSibling, piene = false;
    while (s && !s.classList.contains('inbox-sezione')) { if (s.classList.contains('inbox-card')) piene = true; s = s.nextElementSibling; }
    if (!piene) t.remove();
  });
  if (_inboxCatCorrente === 'tutto' && !$('ai-inbox').hidden && !lista.querySelector('.inbox-card')) apriInbox('tutto');
}

function rimuoviVoceInbox(cat, item, esito) {
  const cfg = INBOX_ESEMPI[cat];
  if (!cfg) return;
  const idx = cfg.voci.findIndex(v => v.testa === item.testa && v.dati === item.dati);
  if (idx < 0) return;
  const v = cfg.voci.splice(idx, 1)[0];
  if (v && STORICO_ESEMPI[cat]) {
    STORICO_ESEMPI[cat].unshift({ testa: v.testa, dati: v.dati || '', campi: v.campi || [], extra: esito === 'ok' ? 'confermato' : 'annullato', stato: esito === 'ok' ? 'ok' : 'no' });
  }
  aggiornaBadge();
}

function scartaCarta(card, item, cat) {
  if (cartaGiaFatta(card, item, cat)) return;
  rimuoviVoceInbox(cat, item, 'no');
  animaCard(card, 'no');
}

// (4/12) Dove va una spesa fatta per un cliente: il suo lavoro di OGGI; se non c'è, l'ultimo FATTO nell'ultimo mese
// (la spesa di solito è per un lavoro appena fatto); solo se non c'è nemmeno quello, il prossimo da fare.
// Prima andava sul lavoro con la data più vicina, anche futura: il concime per Villa Verdi finiva su un lavoro del 10.
function lavoroPerCosto(cliente) {
  const suoi = lavori.filter(l => !l.memo && normalizza(l.nome) === normalizza(cliente)).sort((a, b) => a.data.localeCompare(b.data));
  return suoi.find(l => l.data === tra(0))
    || suoi.filter(l => l.fatto && l.data < tra(0) && l.data >= tra(-31)).pop()
    || suoi.find(l => !l.fatto && l.data > tra(0))
    || suoi.filter(l => l.data < tra(0)).pop() || null;
}
// (4/12) Il lavoro da spostare di un cliente: il prossimo da fare (da oggi in poi); solo se non c'è, l'ultimo rimasto indietro
function lavoroDaSpostare(cliente) {
  const suoi = lavori.filter(l => !l.fatto && !l.memo && normalizza(l.nome) === normalizza(cliente)).sort((a, b) => a.data.localeCompare(b.data));
  return suoi.find(l => l.data >= tra(0)) || suoi[suoi.length - 1] || null;
}
// Il numero del giorno detto insieme al giorno della settimana ("lunedì 14", "martedì il 12"); niente "tra 3 giorni"
function giornoNumero(t) {
  const m = String(t || '').toLowerCase().match(/(?:^|\s)(?:il\s+)?(\d{1,2})(?!\s*(?:giorni|settimane|ore|mesi))(?:\s|$)/);
  const n = m ? +m[1] : 0;
  return n >= 1 && n <= 31 ? n : 0;
}
// (4/12) Se giorno e numero non combaciano lo dico sulla carta: "il 12 è sabato: messo martedì 8"
function avvisoGiornoNumero(testo) {
  const t = String(testo || '').toLowerCase(), n = giornoNumero(t);
  const nomiGiorni = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const idx = nomiGiorni.findIndex(g => t.includes(g) || t.includes(g.replace('ì', 'i')));
  if (!n || idx < 0) return '';
  const data = parseDataRelativa(testo); if (!data || daIso(data).getDate() === n) return '';
  for (let k = 0; k <= 31; k++) { const d = daIso(tra(k)); if (d.getDate() === n) return `il ${n} è ${nomiGiorni[d.getDay()]}: messo ${fmtSettBreve.format(daIso(data))}`; }
  return `il ${n} non c'è: messo ${fmtSettBreve.format(daIso(data))}`;
}
function parseDataRelativa(testo) {
  if (!testo) return null;
  const t = testo.toLowerCase().trim();
  if (t === 'oggi') return tra(0);
  if (t.includes('domani') && !t.includes('dopodomani')) return tra(1);
  if (t.includes('dopodomani')) return tra(2);
  const nomiGiorni = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const idx = nomiGiorni.findIndex(g => t.includes(g) || t.includes(g.replace('ì', 'i')));
  if (idx >= 0) {
    // (4/12) "lunedì 14": vale il numero se è davvero un lunedì (prima si prendeva il primo lunedì e il 14 spariva).
    // Se non combacia ("martedì 12" e il 12 è sabato) vince il giorno della settimana; la carta lo segnala (avvisoGiornoNumero).
    const n = giornoNumero(t);
    if (n) { for (let k = 1; k <= 28; k++) { const d = daIso(tra(k)); if (d.getDate() === n && d.getDay() === idx) return tra(k); } }   // solo le prossime 4 settimane
    const diff = ((idx - new Date().getDay()) + 7) % 7 || 7;
    return tra(diff);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(testo.trim())) return testo.trim();
  // "25 novembre", "prossima settimana", "tra 3 giorni"… → stesso calcolo di parsaDataOra
  return parsaDataOra(testo).data;
}

// (4/12) Una carta già confermata o scartata non si tocca più: col doppio tocco (guanti) il lavoro finiva due volte in agenda
function cartaGiaFatta(card, item, cat) {
  if (card && (card.classList.contains('exit-ok') || card.classList.contains('exit-no'))) return true;
  const cfg = INBOX_ESEMPI[cat];
  return !!cfg && !cfg.voci.some(v => v.testa === item.testa && v.dati === item.dati);
}
function confermaCarta(card, item, cat) {
  if (cartaGiaFatta(card, item, cat)) return;
  const getCampo = l => (item.campi?.find(([k]) => k === l) || [])[1] || '';

  if (cat === 'paga') {
    const panel = card.querySelector('.inbox-edit-panel');
    const inputs = panel ? panel.querySelectorAll('input') : [];
    const nome = (inputs[0]?.value || getCampo('Cliente')).trim();
    const rotVal = panel?.querySelector('.rot-valore');
    // La cifra della rotella vale solo se il pannello è stato aperto; se no, quella detta a voce
    let importo = parseFloat(((panel && !panel.hidden && rotVal?.value) || getCampo('Importo')) || '0');
    // Pagamento dalla voce senza cliente o senza cifra: niente registrazione automatica.
    // Apro il pannello (con il dovuto già scritto) e chiedo di controllare.
    if (item.stato === 'da_verificare' && panel && panel.hidden && (!nome || importo <= 0)) {
      panel.hidden = false;
      montaRotelle(panel);
      if (nome) creaRotella(panel.querySelector('.rot')).vaiA(arrotonda(dovutoDi(nome) * (item.parte || 1))); // "metà" → metà del dovuto
      avvisa(nome ? 'Controlla l\'importo e premi di nuovo Ricevuto' : 'Scrivi il cliente e l\'importo');
      return;
    }
    if (!nome && item.stato === 'da_verificare') { avvisa('Scrivi il nome del cliente'); return; }
    // (4/12) Per quale lavoro: scelto nella carta. Un acconto senza lavoro scelto non si registra (finirebbe sui debiti vecchi)
    const sceltoLav = lavoroSceltoInCarta(card);
    if (sceltoLav === undefined) { card.querySelector('.per-lavoro')?.classList.add('manca'); avvisa('Scegli per quale lavoro è il pagamento'); return; }
    const lavPag = sceltoLav ? lavoroDaId(sceltoLav) : null;
    if (nome && importo <= 0) importo = lavPag ? (lavPag.fatto ? (conto(nome).daPagare.find(l => l.id === lavPag.id)?.resta || lavPag.prezzo) : 0) : conto(nome).dovuto; // usa il dovuto reale se non specificato
    // (4/12) Cifra molto più alta di quello che deve (es. "1.500" detto invece di "150"): prima di registrarla lo chiedo una volta
    const dov = lavPag ? (lavPag.fatto ? (conto(nome).daPagare.find(l => l.id === lavPag.id)?.resta || 0) : (lavPag.prezzo || importo)) : (nome ? conto(nome).dovuto : 0);
    if (nome && importo > 0 && importo > Math.max(dov * 1.5, dov + 50) && card.dataset.troppoOk !== '1') {
      card.dataset.troppoOk = '1';
      avvisa(dov > 0 ? `${nome} ti deve ${euro(dov)}, non ${euro(importo)}: se è giusto premi di nuovo Ricevuto` : `${nome} non ti deve niente: se ti ha dato ${euro(importo)} davvero, premi di nuovo Ricevuto`);
      return;
    }
    if (nome && importo > 0) {
      const annullaPag = registraPagamento(nome, importo, lavPag ? lavPag.id : null, getCampo('Dettagli'));
      // (4/12) con "Annulla", come ogni altra cosa che cambia i soldi
      avvisa(lavPag && !lavPag.fatto ? `${nome}: acconto di ${euro(importo)} per ${(lavPag.cosa || 'il lavoro').toLowerCase()} (${dataBreve(lavPag.data)})`
        : lavPag ? `${nome}: ${euro(importo)} per ${(lavPag.cosa || 'il lavoro').toLowerCase()}` : `${nome}: ${euro(importo)} pagati`,
        { etichetta: 'Annulla', fai: () => { annullaPag(); dbSalva(); tutto(); } });
      tutto();
    }
    rimuoviVoceInbox(cat, item, 'ok');
    animaCard(card, 'ok');
    return;
  }

  if (cat === 'costo') {
    const panel = card.querySelector('.inbox-edit-panel');
    const inputs = panel ? panel.querySelectorAll('input') : [];
    const desc = (inputs[0]?.value || getCampo('Descrizione')).trim() || 'Costo';
    const rotVal = panel?.querySelector('.rot-valore');
    const importo = parseFloat(((panel && !panel.hidden && rotVal?.value) || getCampo('Importo')) || '0');
    // Di chi è la spesa: dal pannello se è stato aperto, altrimenti da quello che è stato detto
    const perCliente = panel && !panel.hidden ? !!panel.querySelector('.inbox-tipo-btn.attivo[data-cliente]') : !!getCampo('Cliente');
    const cliente = perCliente ? ((panel && !panel.hidden && panel.querySelector('.costo-cliente')?.value.trim()) || getCampo('Cliente')).trim() : '';
    // Spesa di un cliente → va nei costi del lavoro scelto nella carta (4/12: lo sceglie lui, o quello che ha detto)
    const sceltoCosto = lavoroSceltoInCarta(card);
    if (cliente && sceltoCosto === undefined) { card.querySelector('.per-lavoro')?.classList.add('manca'); avvisa('Scegli per quale lavoro è la spesa'); return; }
    const lavoroCliente = cliente ? (sceltoCosto ? lavoroDaId(sceltoCosto) : lavoroPerCosto(trovaCliente(cliente)?.nome || cliente)) : null;
    // (4/12) Senza cifra non si registra niente: lo dico e apro la casella per scriverla (prima la carta spariva in silenzio)
    if (!(importo > 0)) {
      if (panel && panel.hidden) { panel.hidden = false; montaRotelle(panel); }
      avvisa('Scrivi quanto hai speso e premi di nuovo Conferma');
      return;
    }
    // (4/12) "Ogni mese pago 45 € di assicurazione": diventa un costo fisso che si ripete (in Conti › Costi fissi)
    const ripete = getCampo('Ripete');
    if (ripete && !cliente) {
      nuovaRicorrente({ nome: maiuscola(desc), importo, frequenza: ripete, prossima: tra(0), categoria: 'Altro' });
      avvisa(`Costo fisso: ${maiuscola(desc)} ${euro(importo)} ${{ mensile: 'ogni mese', trimestrale: 'ogni 3 mesi', annuale: "ogni anno" }[ripete] || ''}`);
      tutto();
    } else if (importo > 0 && lavoroCliente) {
      if (!lavoroCliente.costi) lavoroAggiorna(lavoroCliente, { costi: { generale: null, voci: [] } });
      lavoroCliente.costi.voci.push({ tipo: maiuscola(desc), importo });
      avvisa(`${maiuscola(desc)} ${euro(importo)} nei costi di ${lavoroCliente.nome} (${nomeGiorno(lavoroCliente.data).toLowerCase()})`);
      tutto();
    } else if (importo > 0) {
      spesaAggiungi({ id: Math.max(0, ...spese.map(x => x.id)) + 1, tipo: desc, nota: cliente ? 'per ' + cliente : '', importo, data: tra(0), modo: 'una' });
      avvisa(`Costo registrato: ${desc} ${euro(importo)}${cliente ? ` (${cliente} non ha lavori: messo nelle spese)` : ''}`);
      tutto();
    }
    rimuoviVoceInbox(cat, item, 'ok');
    animaCard(card, 'ok');
    return;
  }

  if (cat === 'riprogramma') {
    const dataISO = parseDataRelativa(getCampo('A') || getCampo('data_iso'));
    if (dataISO) {
      const cliente = getCampo('Cliente');
      const lavoroTarget = lavoroDaSpostare(cliente);
      if (!lavoroTarget) { avvisa(`Non trovo un lavoro da spostare per ${cliente || 'questo cliente'}`); return; } // la card resta
      const avviso = avvisoNuovaData(getCampo('A'), lavoroTarget);
      if (avviso) { avvisa(avviso + ': scegli un altro giorno'); apriRiprogrammaInbox(card, item); return; }
      spostaLavoro(lavoroTarget, dataISO); avvisa(`${lavoroTarget.nome} spostato a ${nomeGiorno(dataISO).toLowerCase()}`);
      rimuoviVoceInbox(cat, item, 'ok');
      animaCard(card, 'ok');
    } else {
      apriRiprogrammaInbox(card, item);
    }
    return;
  }

  if (cat === 'cliente') {
    const detto = getCampo('Nome').trim();
    if (!detto) { avvisa('Scrivi il nome del cliente'); return; }
    // (7/12) Lavoro che si ripete: prima si sceglie fino a quando (come "Per quale lavoro?" dei pagamenti)
    const rip = getCampo('Ripete'), finoEl = card && card.querySelector('.fino-a');
    const fino = chiedeFinoA(rip) ? (finoEl ? finoEl.dataset.scelto || '' : '') : '';
    if (chiedeFinoA(rip) && finoEl && !fino) { finoEl.classList.add('manca'); avvisa('Scegli fino a quando si ripete'); return; }
    const cli = trovaCliente(detto), nome = cli ? cli.nome : detto;   // (4/12) cliente già tuo: stesso nome, niente doppioni
    const dove = getCampo('Indirizzo') || (cli && cli.dove) || '';      // la via può mancare: si aggiunge dopo
    const prezzo = parseFloat(getCampo('Prezzo')) || 0;
    const cosa = cosaComeLavoriComuni(getCampo('Lavoro') || '');   // (4/12) con la maiuscola, come i Lavori più comuni
    // Il giorno detto a voce; solo se manca, il primo giorno libero
    const data = parseDataRelativa(getCampo('Giorno') || getCampo('Data')) || giorniMigliori()[0] || tra(1);
    const ore = parseFloat(String(getCampo('OreStimate')).replace(',', '.'));
    const nuovo = { id: nuovoIdLavoro(), nome, data, fatto: false, prezzo, dove, tipo: (cli && cli.tipo) || tipoDaNome(nome) || TIPI[0], durata: ore > 0 ? Math.round(ore * 2) / 2 : durataSolita, ora: oraLavoro(getCampo('Ora')), cosa };
    lavoroAggiungi(nuovo);
    forseChiediNotifiche(nuovo);   // (5/12) primo lavoro per domani: "Te lo ricordo domattina?"
    // (4/12) "ogni due settimane" detto a voce: si mettono in calendario anche le volte dopo
    let volte = 0;
    // (7/12) la ripetizione nuova prende il posto di quella vecchia (come nel foglio): prima le due serie si sommavano
    if (rip && RIPETI[rip] && rip !== 'no') { prendiExtra(nome).ripeti = rip; prendiExtra(nome).ripetiFino = fino; togliRipetuti(nome); volte = generaSerie(nuovo, rip, fino); }
    const noteVoce = getCampo('Note');
    if (noteVoce) { const e = prendiExtra(nome); e.note = e.note ? e.note + '\n' + noteVoce : noteVoce; }
    avvisa(`${nome} aggiunto per ${nomeGiorno(data).toLowerCase()}${volte ? ` e altre ${volte} volte (${RIPETI[rip].nome.toLowerCase()}${fino ? ', fino al ' + dataBreve(fino) : ''})` : ''}`);
    tutto();
    rimuoviVoceInbox(cat, item, 'ok');
    animaCard(card, 'ok');
    return;
  }

  if (cat === 'nota') {
    const panel = card.querySelector('.inbox-edit-panel');
    const inputs = panel ? panel.querySelectorAll('input, textarea') : [];
    const cliente = (inputs[0]?.value?.trim()) || getCampo('Cliente');
    const nota = (inputs[1]?.value?.trim()) || getCampo('Nota') || getCampo('Trascritto') || '';
    const giorno = getCampo('Giorno');
    if (!nota) {
      avvisa('Nessun testo — modifica la nota prima di salvare');
      return;
    }
    if (giorno) {
      const data = parseDataRelativa(giorno) || tra(1);
      let nomeEvento = (item.testa !== 'Nuova nota' && item.testa) || nota.slice(0, 40);   // nota aggiunta col "+": titolo = il testo
      // (4/12) promemoria per un cliente: il suo nome nel titolo se non c'è già ("Chiamare per il bilancio · Condominio Belvedere")
      if (cliente && !paroleNome(cliente).some(p => p.length > 2 && normalizza(nomeEvento).includes(p))) nomeEvento += ' · ' + cliente;
      lavoroAggiungi({ id: nuovoIdLavoro(), nome: nomeEvento, data, fatto: false, prezzo: null, dove: '', tipo: TIPI[0], durata: 0.5, cosa: nota, memo: true });
      avvisa(`Promemoria salvato per ${maiuscola(fmtSettBreve.format(daIso(data)))}`);
      tutto();
    } else if (cliente) {
      const e = prendiExtra(cliente);
      e.note = e.note ? e.note + '\n' + nota : nota;
      avvisa(`Nota salvata per ${cliente}`);
      tutto();
    } else {
      const titolo = item.testa && item.testa !== nota && item.testa !== 'Nuova nota' ? item.testa : generaTitoloAuto(nota);
      noteRapide.unshift({ id: ++_nrId, titolo, testo: nota, fatta: false });
      avvisa('Nota rapida salvata');
      disegnaNoteRapide(); aggiornaBadgeNote();
    }
    rimuoviVoceInbox(cat, item, 'ok');
    animaCard(card, 'ok');
    return;
  }

  rimuoviVoceInbox(cat, item, 'ok');
  animaCard(card, 'ok');
}

function aggiornaBadge() {
  let totale = 0;
  Object.values(INBOX_ESEMPI).forEach(cfg => {
    const n = cfg.voci.length;
    totale += n;
    const el = $(cfg.badge);
    if (el) { el.textContent = n; el.hidden = n === 0; }
  });
  const bt = $('ai-b-tutto');
  if (bt) { bt.textContent = totale; bt.hidden = totale === 0; }
  $('ai-tutto')?.classList.toggle('ci-sono', totale > 0);
  const clientiN = INBOX_ESEMPI.cliente?.voci.length || 0;
  const cbn = $('c-b-notifiche');
  if (cbn) { cbn.textContent = clientiN; cbn.hidden = clientiN === 0; }
  const pagaN = INBOX_ESEMPI.paga?.voci.length || 0;
  const cbp = $('c-b-paga');
  if (cbp) { cbp.textContent = pagaN; cbp.hidden = pagaN === 0; }
  dbSalva(); // ogni cambio dell'inbox resta salvato sul telefono
}

function apriInbox(key) {
  _inboxCatCorrente = key;
  const lista = $('ai-inbox-lista');
  lista.classList.remove('edit-mode');
  $('ai-inbox-edit').classList.remove('attivo');
  let html = '';
  if (key === 'tutto') {
    Object.values(INBOX_ESEMPI).forEach(cfg => {
      if (cfg.voci.length === 0) return;
      html += `<div class="inbox-sezione">${cfg.titolo}</div>`;
      html += cfg.voci.map(v => inbox_cardHtml(v, cfg.cat)).join('');
    });
    if (!html) html = '<p class="imp-testo">Niente da confermare.</p>';
    $('ai-inbox-titolo').textContent = 'Conferme';   // (4/12) lo stesso nome del tasto
    $('ai-inbox-footer').hidden = true;
  } else {
    const cfg = INBOX_ESEMPI[key];
    if (!cfg) return;
    $('ai-inbox-titolo').textContent = cfg.titolo;
    html += cfg.voci.map(v => inbox_cardHtml(v, cfg.cat)).join('');
    $('ai-inbox-footer').hidden = true;
  }
  lista.innerHTML = html;
  collegaFinoCarte(lista);   // (7/12) "Fino a quando?" nelle carte dei lavori che si ripetono
  // Footer "Vedi in dettaglio"
  const footer = $('ai-inbox-footer');
  if (key === 'tutto') {
    footer.hidden = true;
  } else {
    footer.hidden = false;
    footer.innerHTML = `<button class="inbox-vedi-btn" onclick="apriStorico('${key}')">Vedi storico <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>`;
  }
  $('ai-inbox').hidden = false;
  document.body.classList.add('bloccato');
}

function chiudiInbox() { $('ai-inbox').hidden = true; document.body.classList.remove('bloccato'); }

// Il "+" dell'inbox: cosa fa in ogni categoria. Da "tutte" si sceglie prima la categoria e poi fa la stessa cosa.
// Una voce nuova si apre già con il pannello da compilare.
const INBOX_AGGIUNGI = {
  cliente: { nome: 'Nuovo lavoro', emoji: '👤', spiega: 'Cliente, giorno e prezzo', fai: () => { _ritornaInboxKey = _inboxCatCorrente || 'cliente'; chiudiInbox(); apriFoglio(); } }, // chiudendo si torna dove eri ("tutte" o "Nuovi lavori")
  nota:    { nome: 'Nota',         emoji: '📝', spiega: 'Per un cliente o per un giorno', fai: () => apriNuovaNota() },
  costo:   { nome: 'Spesa',        emoji: '🧾', spiega: 'Dell\'attività o di un cliente', fai: () => apriNuovaSpesa() },
};

// --- Nuova spesa: dell'attività o di un cliente (uguale alla nota) ---
// Attività → nelle spese della pagina Conti. Cliente → nei costi del suo lavoro più vicino a oggi.
// "Lavoratore" (solo per un cliente): ore × € all'ora invece della rotella.
let _ns = { modo: 'attivita', chip: '' };
const rotellaSpesa = () => creaRotella($('ns-importo-wrap'), { dopo: () => aggiornaNuovaSpesa() });
const LAVORATORE = 'Lavoratore';
function lavoroVicinoDi(cliente) {
  const oggiMs = daIso(tra(0)).getTime();
  return lavori.filter(l => !l.memo && normalizza(l.nome) === normalizza(cliente))
    .sort((a, b) => Math.abs(daIso(a.data) - oggiMs) - Math.abs(daIso(b.data) - oggiMs))[0] || null;
}