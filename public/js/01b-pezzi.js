// 01b-pezzi.js — I PEZZI FISSI dell'app (17/12, scelti dal titolare nella vetrina prove/pezzi/).
// Regola 24 di design/VOCABOLARIO.md: ogni pagina rifatta si costruisce SOLO con questi pezzi, sempre uguali.
// Ogni pezzo è una funzione che restituisce l'HTML; gli stili sono nel blocco "PEZZI (17/12)" di css/05-pezzi.css.
// I testi che arrivano dall'utente vanno passati già puliti con sicuro().
// I tocchi si collegano con pAttiva(radice, azioni): la "i", "Altre domande", i messaggi che si aprono e l'occhio
// funzionano da soli; scelte, − e +, interruttori e testi chiamano le azioni della pagina.

const P_ICONA = {
  indietro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['indietro'] + '</svg>',
  freccia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="p-frecc" aria-hidden="true">' + ICONE['avanti'] + '</svg>',
  giu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['giu'] + '</svg>',
  spunta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="p-spunta" aria-hidden="true">' + ICONE['ok'] + '</svg>',
  occhio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['occhio'] + '</svg>',
  stella: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['stella'] + '</svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['chiudi'] + '</svg>',
  piu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['piu'] + '</svg>',
  posizione: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['posizione'] + '</svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['microfono'] + '</svg>',
  campana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['notifica'] + '</svg>',
  occhioNo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['occhio-no'] + '</svg>',
};

// Cosa è aperto (una "i", un "Altre domande", un messaggio, un occhio): resta così anche quando la pagina si ridisegna
const P_APERTI = new Set();
const pAperto = k => P_APERTI.has(k);
const _pAttr = s => String(s).replace(/"/g, '&quot;');

// 1. Testa della pagina: "‹ Indietro" (dice dove torni) e il titolo
function pTesta(torna, titolo, idTasto = '') {
  return `<button type="button" class="p-torna"${idTasto ? ` id="${idTasto}"` : ''} aria-label="Torna a ${_pAttr(torna)}">${P_ICONA.indietro}${torna}</button>`
    + `<h1 class="p-titolo">${titolo}</h1>`;
}

// 2. Gruppo e righe. Riga: nome a sinistra, valore grigio a destra (arancione solo se manca), freccia se apre una pagina
function pGruppo(titolo, dentro, attr = '') {
  return `<div class="p-gruppo"${attr ? ' ' + attr : ''}>${titolo ? `<h3>${titolo}</h3>` : ''}${dentro}</div>`;
}
function pRiga({ nome, valore = '', manca = false, attr = '', apre = true, destra = '' }) {
  const val = valore !== '' ? `<span class="valore${manca ? ' manca' : ''}">${valore}</span>` : '';
  return apre
    ? `<button type="button" class="p-riga" ${attr}><span class="nome">${nome}</span>${val}${P_ICONA.freccia}</button>`
    : `<div class="p-riga" ${attr}><span class="nome">${nome}</span>${val}${destra}</div>`;
}
// (17/12 sera) Riga a due piani, come la rubrica: nome sopra, cosa è in grigio sotto. Con apre: freccia; con destra: es. pInterr
function pRigaDue({ nome, sotto = '', attr = '', apre = true, destra = '' }) {
  const testi = `<span class="due"><span class="nome">${nome}</span>${sotto ? `<small>${sotto}</small>` : ''}</span>`;
  return apre ? `<button type="button" class="p-riga" ${attr}>${testi}${P_ICONA.freccia}</button>` : `<div class="p-riga" ${attr}>${testi}${destra}</div>`;
}
// Interruttore acceso/spento, sulla riga (pRiga con apre: false e destra: pInterr(...))
function pInterr(chiave, acceso, nome) {
  return `<button type="button" class="p-interr${acceso ? ' on' : ''}" data-p-interr="${chiave}" role="switch" aria-checked="${!!acceso}" aria-label="${_pAttr(nome)}"></button>`;
}


// 4. Domanda, con la "i" SEMPRE subito dopo il testo: toccandola la spiegazione compare sotto (e si richiude)
//    sotto = una riga grigia sotto la domanda (es. l'esempio che cambia con la risposta)
function pDomanda(chiave, testo, spiega = '', sotto = '') {
  const on = pAperto('i:' + chiave);
  const i = spiega ? `<button type="button" class="p-i${on ? ' on' : ''}" data-p-i="${chiave}" aria-label="Spiegazione" aria-expanded="${on}">i</button>` : '';
  return `<div class="p-domanda"><span class="testo">${testo}${i}</span>${sotto ? `<span class="sotto">${sotto}</span>` : ''}`
    + (spiega ? `<p class="p-spiega" data-p-spiega="${chiave}"${on ? '' : ' hidden'}>${spiega}</p>` : '') + '</div>';
}

// 5. Scelta tra 2-3 risposte. voci = [[valore, testo, rigaPiccola?], ...]. L'app sceglie da sola la forma (regola 24.12):
//    risposte che stanno affiancate → barra divisa in parti; troppo lunghe → righe con la spunta
function pScelte(chiave, voci, attiva) {
  const corta = voci.length <= 3 && voci.every(v => String(v[1]).length <= (voci.length === 2 ? 14 : 10) && String(v[2] || '').length <= 22);
  const si = v => String(v) === String(attiva);
  if (corta) return `<div class="p-segm" role="group">${voci.map(([v, t, s]) =>
    `<button type="button" class="${si(v) ? 'si' : ''}" data-p-scegli="${chiave}" data-v="${_pAttr(v)}" aria-pressed="${si(v)}">${t}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
  return `<div class="p-opzioni" role="group">${voci.map(([v, t, s]) =>
    `<button type="button" class="p-opz${si(v) ? ' si' : ''}" data-p-scegli="${chiave}" data-v="${_pAttr(v)}" aria-pressed="${si(v)}"><span class="t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${P_ICONA.spunta}</button>`).join('')}</div>`;
}

// 5b. Più risposte insieme. attive = i valori accesi. Risposte di una parola → tastini in fila (es. Lun Mar Mer);
//     risposte più lunghe → righe con la spunta. voci = [[valore, testo, rigaPiccola o nome intero?], ...]
function pTasti(chiave, voci, attive) {
  const si = v => attive.some(a => String(a) === String(v));
  return `<div class="p-segm tanti" role="group">${voci.map(([v, t, nome]) =>
    `<button type="button" class="${si(v) ? 'si' : ''}" data-p-scegli="${chiave}" data-v="${_pAttr(v)}" aria-pressed="${si(v)}" aria-label="${_pAttr(nome || t)}">${t}</button>`).join('')}</div>`;
}
function pSpunte(chiave, voci, attive) {
  const si = v => attive.some(a => String(a) === String(v));
  return `<div class="p-opzioni" role="group">${voci.map(([v, t, s]) =>
    `<button type="button" class="p-opz${si(v) ? ' si' : ''}" data-p-scegli="${chiave}" data-v="${_pAttr(v)}" role="checkbox" aria-checked="${si(v)}"><span class="t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${P_ICONA.spunta}</button>`).join('')}</div>`;
}

// 6. Numero piccolo con − e +: sempre su una riga sua, con il nome a sinistra
function pNumero(chiave, nome, valore) {
  return `<div class="p-numero"><span class="nome">${nome}</span><span class="comandi">`
    + `<button type="button" data-p-piu="${chiave}" data-d="-1" aria-label="Meno">−</button><output>${valore}</output>`
    + `<button type="button" data-p-piu="${chiave}" data-d="1" aria-label="Più">+</button></span></div>`;
}

// 7. Campo da scrivere senza scatola: nome piccolo sopra, linea sotto. Il testo lungo (textarea) ha un fondo leggero
//    sotto = una riga grigia sotto la linea (cosa fare se il dato è sbagliato, o il valore di adesso)
function pCampo(nome, html, sotto = '') {
  return `<label class="p-campo"><span>${nome}</span>${html}${sotto ? `<span class="aiuto">${sotto}</span>` : ''}</label>`;
}

// 7b. Elenco di parole (17/12 sera): ogni riga si scrive direttamente, a sinistra e a destra le azioni piccole.
//     pMini = tasto piccolo (stella, colore, togli) che chiama azioni[azione](v). La riga "Aggiungi" in fondo.
function pParola(chiave, i, valore, sinistra = '', destra = '') {
  return `<div class="p-parola">${sinistra}<input value="${valore}" data-p-rinomina="${chiave}" data-i="${i}" aria-label="${valore}" autocomplete="off">${destra}</div>`;
}
function pMini(azione, v, icona, etichetta, classe = '') {
  return `<button type="button" class="p-mini ${classe}" data-p-azione="${azione}" data-v="${_pAttr(v)}" aria-label="${_pAttr(etichetta)}">${icona}</button>`;
}
const pStella = (azione, v, on, nome) => pMini(azione, v, P_ICONA.stella, on ? `Togli ${nome} da quelli a vista` : `Metti ${nome} a vista`, 'p-stella' + (on ? ' on' : ''));
const pTogli = (azione, v, nome) => pMini(azione, v, P_ICONA.x, 'Togli ' + nome, 'p-via');
function pNuovaParola(chiave, segnaposto) {
  // (19/12 sera, il titolare) sul telefono serve un tasto: appena scrivi compare a destra il tondo con la freccia (oltre al tasto Invio della tastiera)
  return `<label class="p-nuova">${P_ICONA.piu}<input data-p-nuova="${chiave}" placeholder="${segnaposto}" enterkeyhint="done" autocomplete="off" aria-label="${segnaposto}"><button type="button" class="p-nuova-ok" data-p-ok="${chiave}" aria-label="Aggiungi" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></button></label>`;
}
// Riga "Aggiungi …" che si tocca (con il +), al posto di un tasto grosso
const pAggiungi = (testo, azione) => `<button type="button" class="p-nuova" data-p-azione="${azione}">${P_ICONA.piu}<span>${testo}</span></button>`;

// 8. "Altre domande": le cose rare, una riga sola in fondo
function pAltro(chiave, titolo, dentro) {
  const on = pAperto('altro:' + chiave);
  return `<div class="p-altro${on ? ' aperto' : ''}" data-p-altro="${chiave}"><button type="button" aria-expanded="${on}">${titolo}${P_ICONA.giu}</button><div class="dentro">${dentro}</div></div>`;
}

// 9. Messaggio compresso: titolo, quando, prime due righe e la sola freccina al centro. Da aperto la freccina va in fondo.
//    Uno solo aperto per volta (nello stesso elenco).
function pMessaggio({ chiave, titolo, quando = '', colore = '', anteprima = '', dentro = '' }) {
  const on = pAperto('msg:' + chiave);
  return `<div class="p-msg${on ? ' aperto' : ''}" data-p-msg="${chiave}">`
    + `<button type="button" class="testa" data-p-apri="${chiave}" aria-expanded="${on}"><span class="pallino ${colore}"></span>`
    + `<span class="corpo"><span class="riga1"><b>${titolo}</b><span>${quando}</span></span><span class="anteprima">${anteprima}</span></span>`
    + `<span class="apri" aria-hidden="true">${P_ICONA.giu}</span></button>`
    + `<div class="dentro">${dentro}<button type="button" class="p-richiudi" data-p-apri="${chiave}" aria-label="Chiudi">${P_ICONA.giu}</button></div></div>`;
}
// Il testo di un messaggio: "Il testo" sempre, accanto solo l'occhio (aperto = scrivi; barrato = lo vedi come arriva su
// WhatsApp, già riempito). "Testo di base" solo se il testo è cambiato. testo e fumetto vanno passati già puliti.
function pTestoMessaggio({ chiave, testo, fumetto, cambiato }) {
  const vedi = pAperto('vedi:' + chiave);
  return `<div class="p-testo-testa"><span>Il testo</span><button type="button" class="occhio" data-p-occhio="${chiave}" aria-label="${vedi ? 'Torna a scrivere' : 'Come arriva su WhatsApp'}">${vedi ? P_ICONA.occhioNo : P_ICONA.occhio}</button></div>`
    + (vedi
      ? `<div class="p-chat"><div class="p-fumetto">${fumetto}<small>09:41</small></div></div>`
      : `<div class="p-campo p-campo-lungo"><textarea id="p-testo-${chiave}" data-p-testo="${chiave}" aria-label="Il testo">${testo}</textarea></div>`)
    + (cambiato && !vedi ? `<div class="p-strumenti"><button type="button" data-p-base="${chiave}">Testo di base</button></div>` : '');
}

// 10. Nota: una riga grigia corta, al massimo una per pagina
const pNota = t => `<p class="p-nota">${t}</p>`;

// 11. Tasti: pieno (l'azione finale, uno per schermata), con bordo (le altre), scritta arancione (piccole azioni)
function pTasto(testo, { tipo = 'pieno', icona = '', attr = '' } = {}) {
  return `<button type="button" class="p-tasto ${tipo}" ${attr}>${icona}${testo}</button>`;
}
const pLink = (testo, attr = '') => `<button type="button" class="p-link" ${attr}>${testo}</button>`;

// La casella del testo lungo si allunga quanto il testo (il messaggio si legge intero)
function pAllunga(ta) { if (!ta || !ta.offsetParent) return; ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; }

// Collega i tocchi dei pezzi dentro radice. azioni (tutte facoltative):
//   scegli(chiave, valore) · piu(chiave, +1/−1) · interr(chiave) · testo(chiave, valore) · base(chiave) · ridisegna()
function pAttiva(radice, azioni = {}) {
  if (!radice) return;
  radice.querySelectorAll('[data-p-testo]').forEach(pAllunga);
  radice.onclick = e => {
    const b = e.target.closest('button'); if (!b || !radice.contains(b)) return;
    const d = b.dataset;
    if (d.pOk) { const t = b.parentElement.querySelector('[data-p-nuova]'); if (t && t.value.trim() && azioni.nuova) azioni.nuova(t.dataset.pNuova, t.value.trim(), t); return; }
    if (d.pI) {
      const k = 'i:' + d.pI, p = radice.querySelector(`[data-p-spiega="${d.pI}"]`);
      if (!p) return;
      p.hidden = !p.hidden; b.classList.toggle('on', !p.hidden); b.setAttribute('aria-expanded', !p.hidden);
      p.hidden ? P_APERTI.delete(k) : P_APERTI.add(k);
      return;
    }
    if (b.parentElement && b.parentElement.dataset.pAltro) {
      const box = b.parentElement, k = 'altro:' + box.dataset.pAltro, on = box.classList.toggle('aperto');
      b.setAttribute('aria-expanded', on); on ? P_APERTI.add(k) : P_APERTI.delete(k);
      return;
    }
    if (d.pApri) {
      const box = b.closest('[data-p-msg]'), on = !box.classList.contains('aperto');
      // uno solo aperto: chiudo gli altri dello stesso elenco
      box.parentElement.querySelectorAll(':scope > [data-p-msg].aperto').forEach(m => {
        m.classList.remove('aperto'); m.querySelector('.testa').setAttribute('aria-expanded', 'false'); P_APERTI.delete('msg:' + m.dataset.pMsg);
      });
      if (on) {
        box.classList.add('aperto'); box.querySelector('.testa').setAttribute('aria-expanded', 'true'); P_APERTI.add('msg:' + d.pApri);
        box.querySelectorAll('[data-p-testo]').forEach(pAllunga);
        box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else if (b.classList.contains('p-richiudi')) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (d.pOcchio) {
      const k = 'vedi:' + d.pOcchio; pAperto(k) ? P_APERTI.delete(k) : P_APERTI.add(k);
      if (azioni.ridisegna) azioni.ridisegna();
      return;
    }
    if (d.pAzione && azioni[d.pAzione]) return azioni[d.pAzione](d.v, b);
    if (d.pScegli && azioni.scegli) return azioni.scegli(d.pScegli, d.v);
    if (d.pPiu && azioni.piu) return azioni.piu(d.pPiu, +d.d);
    if (d.pInterr && azioni.interr) return azioni.interr(d.pInterr);
    if (d.pBase && azioni.base) return azioni.base(d.pBase);
  };
  radice.oninput = e => {
    if (e.target.matches('[data-p-testo]')) pAllunga(e.target);
    if (e.target.matches('[data-p-nuova]')) { const ok = e.target.parentElement.querySelector('[data-p-ok]'); if (ok) ok.hidden = !e.target.value.trim(); }
  };
  // il tocco su Aggiungi non deve chiudere la tastiera prima (sennò la casella perde il testo prima del tocco)
  radice.onpointerdown = e => { if (e.target.closest('[data-p-ok]')) e.preventDefault(); };
  radice.onchange = e => {
    const t = e.target, d = t.dataset;
    if (d.pTesto && azioni.testo) azioni.testo(d.pTesto, t.value);
    if (d.pRinomina && azioni.rinomina) azioni.rinomina(d.pRinomina, +d.i, t.value.trim(), t);
    if (d.pNuova && azioni.nuova && t.value.trim()) azioni.nuova(d.pNuova, t.value.trim(), t);
  };
  // Invio nella riga "Aggiungi": aggiunge subito (e la riga resta pronta per il prossimo)
  radice.onkeydown = e => {
    const t = e.target; if (e.key !== 'Enter' || !t.dataset || !t.dataset.pNuova || !azioni.nuova) return;
    e.preventDefault(); if (t.value.trim()) azioni.nuova(t.dataset.pNuova, t.value.trim(), t);
  };
}
