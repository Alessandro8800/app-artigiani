// 10-voci-impostazioni.js — Elenchi modificabili e tutte le voci delle Impostazioni (GRUPPI_IMP).

// (16/12) Chi lavora con te: una persona alla volta aperta, le altre chiuse in una riga (nome + tipo e cifra)
let persAperta = null;
// (19/12 sera, il titolare) Finito di scrivere (tocco fuori, Invio, casella dopo): in cima alla persona la spunta e "Salvato" per un attimo
let persAvviso = null, persAvvisoAppena = false;   // { t: quando, ok: c'è il nome }
const segnaPersona = d => { persAvviso = { t: Date.now(), ok: !!(d && d.nome) }; };
// (18/12) Chiude la persona aperta in Chi lavora con te: una nuova lasciata senza nome sparisce
function chiudiPersona() {
  const d = persAperta != null ? DIPENDENTI[persAperta] : null;
  if (d && d.nuovo && !d.nome) DIPENDENTI.splice(persAperta, 1);
  if (d && d.nome) delete d.nuovo;
  persAperta = null; dbSalva();
}
function riassuntoPersona(d) {
  if (eDipendente(d)) return 'Dipendente' + (d.stipendio ? ` · ${euro(d.stipendio)} al mese` : '');
  return 'Collaboratore' + (d.tariffa ? ` · ${euro(d.tariffa)} all’ora` : '');
}

// ======== ELENCO DI PAROLE (17/12 sera, prova prove/profilo-tutto) ========
// Ogni riga si scrive direttamente (si salva uscendo); a destra la × per togliere (con Annulla) o perché non si può.
// Con stelle: l'elenco è diviso in "Subito a vista" (massimo 5, la stella: 19/12 sera) e "Gli altri, dietro ···".
// stelle() = l'elenco dei nomi a vista (vuoto = i primi 5). sinistra(v, i) = un tasto piccolo al posto della stella.
// (1/1, controllo generale) Cambiare nome a chi lavora con te: la riga del suo stipendio nei costi fissi ("stipendio:Nome") prende subito
// il nome nuovo e tiene la sua scadenza. Prima la ritrovavano solo i Conti, per costo e giorno di paga (allineaStipendi: quella rete resta).
function rinominaPersona(d, n) {
  const vecchio = d.nome;
  d.nome = n; delete d.nuovo;
  if (!vecchio || vecchio === n || DIPENDENTI.some(x => x !== d && x.nome === vecchio)) return;
  const r = speseRicorrenti.find(x => x.id === ID_STIPENDIO + vecchio);
  if (r && !speseRicorrenti.some(x => x.id === ID_STIPENDIO + n)) Object.assign(r, { id: ID_STIPENDIO + n, nome: 'Stipendio ' + n, chi: n });
}
// (1/1) primaDiCambiare(elenco, stelle): chiamata un attimo prima di ogni modifica vera (serve ai costi fissi, che nascono solo allora)
function paroleModificabili(el, { elenco, stelle, segnaposto, rinomina, puoiTogliere, sinistra, destra, onAggiungi, maxVoci, nota = '', azioni = {}, liberi = 0, primaDiCambiare }) {
  const S = stelle ? stelle() : null;
  const tieni = () => { if (primaDiCambiare) primaDiCambiare(elenco, S); };
  const aVista = S ? (S.filter(v => elenco.includes(v)).slice(0, STELLE_MAX).length ? S.filter(v => elenco.includes(v)).slice(0, STELLE_MAX) : elenco.slice(0, STELLE_MAX)) : null;
  // (31/12, il titolare) In prova l'elenco si vede tutto, come in Pro, ma fermo: le prime `liberi` righe si possono riscrivere,
  // le altre hanno il lucchetto al posto della stella; non si aggiunge e non si toglie niente.
  const tue = liberi ? (aVista || elenco).slice(0, liberi) : null;
  const riga = v => {
    const i = elenco.indexOf(v), m = puoiTogliere(v, i);
    if (tue && !tue.includes(v)) return `<div class="p-parola p-parola-ferma"><button type="button" class="p-mini p-lucch" data-piano-blocco="comuni" aria-label="${sicuro(v)}: con Dimmelo Pro">${IC_LUCCHETTO}</button><input value="${sicuro(v)}" disabled aria-label="${sicuro(v)}"></div>`;
    if (tue) return pParola('parole', i, sicuro(v), S ? `<span class="p-mini p-stella on" aria-hidden="true">${P_ICONA.stella}</span>` : '', '');
    return pParola('parole', i, sicuro(v), S ? pStella('stella', i, aVista.includes(v), sicuro(v)) : (sinistra ? sinistra(v, i) : ''),
      (destra ? destra(v, i) : '') + (m === true ? pTogli('togli', i, sicuro(v)) : m ? `<span class="usato">${sicuro(m)}</span>` : ''));
  };
  const altri = S ? elenco.filter(v => !aVista.includes(v)) : [];
  el.innerHTML = '<div class="p-pagina">'
    + (S ? pGruppo(tue ? 'Subito a vista' : `Subito a vista · ${aVista.length} di ${STELLE_MAX}`, aVista.map(riga).join('')) + (altri.length ? pGruppo('Gli altri, dietro ···', altri.map(riga).join('')) : '')
      : pGruppo('', elenco.map(riga).join('')))
    + (tue ? `<div class="p-fermo" inert aria-disabled="true">${pNuovaParola('parole', segnaposto)}</div>` : maxVoci && elenco.length >= maxVoci ? '' : pNuovaParola('parole', segnaposto)) + (nota ? pNota(nota) : '') + '</div>';
  pAttiva(el, {
    ...azioni,
    stella: i => {
      const v = elenco[+i], L = S; if (v == null) return;
      tieni();
      if (!L.filter(x => elenco.includes(x)).length) L.splice(0, L.length, ...aVista);   // prima volta: le 3 di adesso diventano scelte
      const k = L.indexOf(v);
      if (k >= 0) L.splice(k, 1);
      else if (L.filter(x => elenco.includes(x)).length >= STELLE_MAX) return avvisa(`A vista ne stanno ${STELLE_MAX}: togline uno prima`);
      else L.push(v);
      disegnaImpostazioni();
    },
    togli: i => {
      i = +i; const tolto = elenco[i]; if (tolto == null || puoiTogliere(tolto, i) !== true) return;
      tieni(); elenco.splice(i, 1); disegnaImpostazioni();
      avvisa(`Eliminato: ${tolto}`, { etichetta: 'Annulla', fai: () => { elenco.splice(i, 0, tolto); disegnaImpostazioni(); } });
    },
    rinomina: (k, i, nuovo, inp) => {
      const vecchio = elenco[i]; if (vecchio == null || nuovo === vecchio) return;
      if (!nuovo || elenco.some((v, j) => j !== i && normalizza(v) === normalizza(nuovo))) { inp.value = vecchio; return avvisa(nuovo ? 'Questo nome c\'è già' : 'Scrivi un nome'); }
      tieni(); elenco[i] = nuovo; rinomina(vecchio, nuovo); disegnaImpostazioni();
    },
    nuova: (k, v, inp) => {
      if (elenco.some(x => normalizza(x) === normalizza(v))) { inp.value = ''; return avvisa('C\'è già'); }
      tieni(); elenco.push(maiuscola(v)); if (onAggiungi) onAggiungi(maiuscola(v));
      disegnaImpostazioni();
      document.querySelector('#profilo-pagina [data-p-nuova]')?.focus();
    },
  });
}

// Riassunto dei giorni di lavoro: "Lun–Sab", "Lun–Ven", oppure l'elenco
function riassuntoGiorni() {
  const on = giorniLavoro.map((v, i) => v ? i : -1).filter(i => i >= 0);
  const corto = i => NOMI_GIORNI[i].slice(0, 3);
  const consecutivi = on.every((v, k) => k === 0 || v === on[k - 1] + 1);
  if (on.length === 7) return 'Tutti i giorni';
  return consecutivi && on.length > 2 ? `${corto(on[0])}–${corto(on[on.length - 1])}` : on.map(corto).join(', ');
}


// Le righe, divise in gruppi. Ogni riga: nome, valore attuale, e cosa c'è dentro quando si apre.
const _valida = {
  piva:  v => /^\d{11}$/.test(v || ''),
  tel:   v => ((v || '').replace(/\D/g, '').length >= 10),
  email: v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v || ''),
};
// (17/12 sera) Coi pezzi: campi senza scatola; niente ✓ accanto ai campi: se un dato è sbagliato, sotto c'è cosa fare
// ======== IL TUO LOGO (18/12, prova prove/attivita-logo approvata) ========
// In cima a La tua attività: si sceglie un'immagine, si sistema (sposta col dito, due dita o barra per ingrandire,
// Gira di 90°, forma Quadrato o Largo) e "Usa questo" salva il ritaglio su fondo bianco, 512 px di lato lungo
// (datiAttivita.logo, JPEG). L'immagine scelta si tiene rimpicciolita (logoOrig, 1200 px) per poterla risistemare.
// Il logo si vede al posto dell'omino nella carta del Profilo e in testa al preventivo.
const LOGO_LATO = 512, LOGO_ORIG_LATO = 1200;
function htmlLogoAttivita() {
  const A = datiAttivita;
  return A.logo
    ? `<div class="logo-box"><button type="button" class="logo-grande pieno${A.logoForma === 'largo' ? ' largo' : ''}" id="logo-cambia" aria-label="Cambia il logo"><img src="${A.logo}" alt="Il tuo logo"></button>
        <div class="logo-tasti">${pLink('Cambia', 'id="logo-cambia2"')}${pLink('Sistema', 'id="logo-sistema"')}${pLink('Elimina', 'id="logo-togli" class="rosso"')}</div></div>`
    : `<div class="logo-box"><button type="button" class="logo-grande vuoto" id="logo-agg" aria-label="Aggiungi il tuo logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/></svg></button>
        <div class="logo-tasti">${pLink('Aggiungi il tuo logo', 'id="logo-agg2"')}<small>Si vede nel Profilo e sui preventivi</small></div></div>`;
}
function attivaLogoAttivita() {
  const scegli = () => scegliImmagineLogo();
  ['logo-agg', 'logo-agg2', 'logo-cambia', 'logo-cambia2'].forEach(id => { if ($(id)) $(id).onclick = scegli; });
  if ($('logo-sistema')) $('logo-sistema').onclick = () => apriEditorLogo(datiAttivita.logoOrig || datiAttivita.logo);
  if ($('logo-togli')) $('logo-togli').onclick = () => {
    const via = { logo: datiAttivita.logo, logoOrig: datiAttivita.logoOrig, logoForma: datiAttivita.logoForma };
    delete datiAttivita.logo; delete datiAttivita.logoOrig; delete datiAttivita.logoForma; dbSalva(); disegnaImpostazioni();
    avvisa('Logo tolto', { etichetta: 'Annulla', fai: () => { Object.assign(datiAttivita, via); dbSalva(); disegnaImpostazioni(); } });
  };
}
function scegliImmagineLogo() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {   // l'originale si tiene più piccolo: una foto del telefono pesa troppo
        const k = Math.min(1, LOGO_ORIG_LATO / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        apriEditorLogo(c.toDataURL('image/jpeg', 0.9));
      };
      im.onerror = () => avvisa('Questa immagine non si apre: provane un’altra');
      im.src = r.result;
    };
    r.readAsDataURL(f);
  };
  inp.click();
}
let _logoEd = null;   // { img, orig, st, forma }
function apriEditorLogo(src) {
  if (!src) return;
  let ed = $('logo-ed');
  if (!ed) {
    ed = document.createElement('div'); ed.id = 'logo-ed'; ed.className = 'logo-ed'; ed.hidden = true;
    ed.innerHTML = `<div class="testa"><button type="button" id="led-annulla">Annulla</button><b>Il tuo logo</b><button type="button" id="led-rifai">Rifai</button></div>
      <div class="area" id="led-area"><canvas id="led-vista"></canvas><div class="cornice" id="led-cornice"></div></div>
      <div class="giu"><p class="aiuto">Sposta col dito · due dita per ingrandire</p>
        <div class="zoom"><span aria-hidden="true">−</span><input type="range" id="led-zoom" min="0.2" max="4" step="0.01" value="1" aria-label="Ingrandisci"><span aria-hidden="true">+</span></div>
        <div class="strum"><button type="button" id="led-gira"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONE['gira']}</svg>Gira</button>
          <button type="button" id="led-quad"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>Quadrato</button>
          <button type="button" id="led-largo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="10" rx="3"/></svg>Largo</button></div>
        <button type="button" class="usa" id="led-usa">Usa questo</button></div>`;
    document.body.appendChild(ed);
    _attivaEditorLogo();
  }
  const img = new Image();
  img.onload = () => {
    _logoEd = { img, orig: src, st: null, forma: datiAttivita.logoForma === 'largo' ? 'largo' : 'quad' };
    ed.hidden = false; _formaEditorLogo(_logoEd.forma);
  };
  img.src = src;
}
function _misuraCorniceLogo() { const r = $('led-cornice').getBoundingClientRect(), a = $('led-area').getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; }
function _iniziaLogo() {
  const E = _logoEd, c = _misuraCorniceLogo(), a = $('led-area').getBoundingClientRect();
  E.st = { ang: 0, base: Math.min(c.w / E.img.width, c.h / E.img.height), z: 1, x: a.width / 2, y: a.height / 2 };
  $('led-zoom').value = 1;
}
function _disegnaLogoEd() {
  const E = _logoEd; if (!E || !E.st) return;
  const v = $('led-vista'), a = $('led-area').getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  v.width = a.width * dpr; v.height = a.height * dpr;
  const g = v.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, a.width, a.height);
  const c = _misuraCorniceLogo(); g.fillStyle = '#fff'; g.fillRect(c.x, c.y, c.w, c.h);
  _disegnaImmagineLogo(g, E);
}
function _disegnaImmagineLogo(g, E) {
  g.save(); g.translate(E.st.x, E.st.y); g.rotate(E.st.ang * Math.PI / 180);
  const s = E.st.base * E.st.z; g.scale(s, s); g.drawImage(E.img, -E.img.width / 2, -E.img.height / 2); g.restore();
}
function _formaEditorLogo(f) {
  _logoEd.forma = f;
  $('led-cornice').classList.toggle('largo', f === 'largo');
  $('led-quad').classList.toggle('si', f === 'quad'); $('led-largo').classList.toggle('si', f === 'largo');
  requestAnimationFrame(() => { _iniziaLogo(); _disegnaLogoEd(); });
}
function _attivaEditorLogo() {
  const area = $('led-area'), zoom = $('led-zoom'), punti = new Map(); let inizio = null;
  const z = v => Math.min(4, Math.max(0.2, v));
  area.addEventListener('pointerdown', e => { if (!_logoEd) return; area.setPointerCapture(e.pointerId); punti.set(e.pointerId, { x: e.clientX, y: e.clientY }); inizio = { st: { ..._logoEd.st }, p: [...punti.values()] }; });
  area.addEventListener('pointermove', e => {
    if (!punti.has(e.pointerId) || !inizio) return;
    punti.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ora = [...punti.values()], prima = inizio.p, st = _logoEd.st;
    if (ora.length === 1 && prima.length === 1) { st.x = inizio.st.x + ora[0].x - prima[0].x; st.y = inizio.st.y + ora[0].y - prima[0].y; }
    else if (ora.length >= 2 && prima.length >= 2) {
      const d = p => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
      st.z = z(inizio.st.z * d(ora) / d(prima)); zoom.value = st.z;
      st.x = inizio.st.x + (ora[0].x + ora[1].x - prima[0].x - prima[1].x) / 2; st.y = inizio.st.y + (ora[0].y + ora[1].y - prima[0].y - prima[1].y) / 2;
    }
    _disegnaLogoEd();
  });
  const lascia = e => { punti.delete(e.pointerId); inizio = _logoEd ? { st: { ..._logoEd.st }, p: [...punti.values()] } : null; };
  area.addEventListener('pointerup', lascia); area.addEventListener('pointercancel', lascia);
  area.addEventListener('wheel', e => { e.preventDefault(); _logoEd.st.z = z(_logoEd.st.z * (e.deltaY < 0 ? 1.08 : 0.93)); zoom.value = _logoEd.st.z; _disegnaLogoEd(); }, { passive: false });
  zoom.oninput = () => { _logoEd.st.z = +zoom.value; _disegnaLogoEd(); };
  $('led-gira').onclick = () => { _logoEd.st.ang = (_logoEd.st.ang + 90) % 360; _disegnaLogoEd(); };
  $('led-quad').onclick = () => _formaEditorLogo('quad');
  $('led-largo').onclick = () => _formaEditorLogo('largo');
  $('led-rifai').onclick = () => { _iniziaLogo(); _disegnaLogoEd(); };
  $('led-annulla').onclick = () => { $('logo-ed').hidden = true; _logoEd = null; };
  $('led-usa').onclick = () => {
    const E = _logoEd, c = _misuraCorniceLogo(), k = LOGO_LATO / Math.max(c.w, c.h), out = document.createElement('canvas');
    out.width = Math.round(c.w * k); out.height = Math.round(c.h * k);
    const g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height);
    g.scale(k, k); g.translate(-c.x, -c.y); _disegnaImmagineLogo(g, E);
    Object.assign(datiAttivita, { logo: out.toDataURL('image/jpeg', 0.9), logoOrig: E.orig, logoForma: E.forma });
    $('logo-ed').hidden = true; _logoEd = null;
    dbSalva(); disegnaImpostazioni(); avvisa('Logo salvato');
  };
  window.addEventListener('resize', () => { if (_logoEd && !$('logo-ed').hidden) { _iniziaLogo(); _disegnaLogoEd(); } });
}

const VOCE_DATI_ATT = { id: 'dati-attivita', nome: 'Il nome della tua attività', valore: () => datiAttivita.nome || 'Da compilare', done: () => !!(datiAttivita.nome && _valida.piva(datiAttivita.piva) && _valida.tel(datiAttivita.telefono) && _valida.email(datiAttivita.email) && datiAttivita.indirizzo), corpo: el => {
  const A = datiAttivita, cifre = String(A.piva || '').replace(/\D/g, '').length;
  const campo = (nome, id, chiave, attr, sbagliato, aiuto) => pCampo(nome, `<input id="${id}" value="${sicuro(A[chiave])}" ${attr}>`, A[chiave] && sbagliato ? aiuto : '');
  el.innerHTML = '<div class="p-pagina">' + htmlLogoAttivita()
    + campo('Nome o ragione sociale', 'i-att-nome', 'nome', 'placeholder="Es. Mario Rossi Impianti"')
    + campo('Partita IVA', 'i-att-piva', 'piva', 'placeholder="Es. 01234567890" inputmode="numeric"', !_valida.piva(A.piva), `La partita IVA ha 11 cifre: ne hai scritte ${cifre}`)
    + campo('Telefono', 'i-att-tel', 'telefono', 'type="tel" placeholder="Es. 333 1234567"', !_valida.tel(A.telefono), 'Scrivi il numero intero, almeno 10 cifre')
    + campo('Email', 'i-att-email', 'email', 'type="email" placeholder="Es. mario@esempio.it"', !_valida.email(A.email), 'Scrivila così: nome@esempio.it')
    + campo('Indirizzo della sede', 'i-att-indirizzo', 'indirizzo', 'placeholder="Es. Via Roma 12, Conegliano"')
    // (19/12 sera, il titolare) Il regime sta qui, sopra l'IVA: nel forfettario anche 5% (primi 5 anni) o 15%.
    // Le tasse si calcolano da sole (gli scalini restano dentro l'app) e si vedono nei Conti.
    + pDomanda('att-regime', 'Regime', 'Lo trovi sulle tue fatture o te lo dice il commercialista. Serve per stimare le tasse nei Conti.')
    // (19/12 sera, il titolare) solo Forfettario o Ordinario, a barra; finché non scegli, nei Conti si tiene la stima più alta
    + pScelte('regime', [['forfettario', 'Forfettario'], ['ordinario', 'Ordinario']], fiscoImpostato() ? fiscoAttivo().regime : '')
    + (fiscoAttivo().regime === 'forfettario' ? pScelte('nuovo', [['si', 'Meno di 5 anni', 'tasse al 5%'], ['no', 'Più di 5 anni', 'tasse al 15%']], fiscoAttivo().nuovo ? 'si' : 'no') : '')
    // (18/12, chiesto dal titolare) L'IVA a barra divisa: se ne possono accendere una o più; "Nessuna" è da sola.
    // Il regime qui sopra la mette da solo; nel forfettario la scelta non si vede (niente IVA)
    // (19/12 sera, il titolare) nel forfettario i preventivi sono senza IVA: la scelta non si vede, c'è solo la frase (e il bollo)
    + (fiscoAttivo().regime === 'forfettario'
      ? '<p class="imp-testo">Nel forfettario i preventivi sono <b>senza IVA</b>. Sopra 77,47 € l’app aggiunge da sola il <b>bollo da 2 €</b>.</p>'
      : pDomanda('att-iva', 'IVA sui preventivi', 'Puoi sceglierne più d’una. Se non sai quale, chiedi al commercialista.')
        + pTasti('iva', [[0, 'Nessuna'], [4, '4%'], [10, '10%'], [22, '22%']], ivaArray()))
    + pNota('Nome, partita IVA, telefono ed email compaiono nei tuoi preventivi.') + '</div>';
  // Si scrive nei dati mentre scrivi; uscendo dalla casella si salva e compare l'aiuto se il dato è sbagliato
  [['i-att-nome', 'nome'], ['i-att-piva', 'piva'], ['i-att-tel', 'telefono'], ['i-att-email', 'email'], ['i-att-indirizzo', 'indirizzo']].forEach(([id, k]) => {
    $(id).oninput = e => { A[k] = e.target.value.trim(); };
    $(id).onchange = e => { A[k] = e.target.value.trim(); disegnaImpostazioni(); };
  });
  pAttiva(el, {
    scegli: (c, v) => {
      if (c === 'regime') { salvaFisco(F => { F.regime = v; ivaDalRegime(v); }); return disegnaImpostazioni(); }
      if (c === 'nuovo') { salvaFisco(F => { F.nuovo = v === 'si'; }); return disegnaImpostazioni(); }
      const k = +v; let arr = ivaArray();
      if (k === 0) arr = [0];
      else { arr = arr.filter(x => x !== 0); arr.includes(k) ? arr.splice(arr.indexOf(k), 1) : arr.push(k); if (!arr.length) arr = [0]; }
      A.iva = arr.sort((a, b) => a - b); A.ivaScelta = true;   // scelta fatta (anche "Nessuna"): serve per poter fare preventivi
      disegnaImpostazioni();
    },
  });
  attivaLogoAttivita();
} };

// ======== ANTEPRIME DELLA VISTA DEL CALENDARIO (17/12 sera, scelta del titolare) ========
// Un calendario FINTO e pieno, come se l'app la usassi da sempre: un giardiniere qualunque a dicembre, con i suoi
// clienti e i loro colori (non i tuoi lavori: con pochi dati l'anteprima sembrava vuota e non si capiva com'è).
// I numeri "a caso" partono sempre dallo stesso seme: l'anteprima è sempre la stessa.
const DESCRIVI_CAL = { mensile: 'Il mese intero, coi pallini dei lavori', 'per-settimane': 'Le settimane una sotto l’altra, coi nomi', rotella: 'Un giorno alla volta, giri col dito', agenda: 'L’elenco dei prossimi giorni', anno: 'Tutto l’anno: quanto hai lavorato' };
let _calVisto = null;   // la vista mostrata nel carosello (si azzera chiudendo la pagina)
const ANTEPRIME_CAL = (() => {
  const CLIENTI = [['Rossi', '#3b82c4'], ['Cond. Aurora', '#8a5cc7'], ['Bianchi', '#3d9a5b'], ['Villa Sole', '#d4b11f'], ['Verdi', '#e05591'], ['Colombo', '#9a9a9a'], ['Ferrari', '#3d7a8a'], ['Gallo', '#c47b3b']];
  const COSE = ['Taglio erba', 'Potatura', 'Siepe', 'Foglie', 'Pulizia', 'Irrigazione'];
  let seme = 11;
  const caso = () => { seme = (seme * 9301 + 49297) % 233280; return seme / 233280; };
  const OGGI_N = 17, CORTI = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
  // Un dicembre che comincia di martedì (sett: 0 = lunedì … 6 = domenica). La domenica niente lavori.
  const G = Array.from({ length: 31 }, (_, i) => {
    const n = i + 1, sett = n % 7;
    if (sett === 6) return { n, sett, lavori: [] };
    const quanti = sett === 5 ? (caso() < .5 ? 1 : 0) : 1 + Math.floor(caso() * 3);
    let ora = 8;
    return { n, sett, lavori: Array.from({ length: quanti }, () => {
      const c = CLIENTI[Math.floor(caso() * CLIENTI.length)];
      const l = { chi: c[0], col: c[1], cosa: COSE[Math.floor(caso() * COSE.length)], ora: `${ora}:${caso() < .5 ? '00' : '30'}` };
      ora += 2 + Math.floor(caso() * 2); return l;
    }) };
  });
  const anno = `<div class="ac-testa">Il tuo anno · 412 lavori</div><div class="ac-anno">${['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'].map((m, k) => {
    const pieno = [.15, .2, .55, .85, 1, .95, .8, .45, .85, .75, .5, .35][k];
    return `<div>${m}<span>${Array.from({ length: 28 }, (_, i) => `<i style="opacity:${(i % 7 === 6 ? .06 : Math.max(.08, Math.min(1, pieno * (.4 + caso() * .9)))).toFixed(2)}"></i>`).join('')}</span></div>`;
  }).join('')}</div>`;
  return {
    mensile: () => `<div class="ac-testa">Dicembre</div><div class="ac-mese">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(g => `<span class="n">${g}</span>`).join('')}<span></span>`
      + G.map(g => `<div class="g${g.n === OGGI_N ? ' oggi' : ''}${g.sett === 6 ? ' riposo' : ''}"><span>${g.n}</span><em>${g.lavori.slice(0, 3).map(l => `<i style="background:${l.col}"></i>`).join('')}</em></div>`).join('') + '</div>',
    'per-settimane': () => [14, 21, 28].map(da => `<div class="ac-sett">${Array.from({ length: 7 }, (_, k) => { const g = G[da - 1 + k]; return `<div class="${g && g.n === OGGI_N ? 'oggi' : ''}"><span>${g ? g.n : k - 3}</span>${g ? g.lavori.slice(0, 2).map(l => `<b style="background:${l.col}33;color:${l.col}">${l.chi.slice(0, 5)}</b>`).join('') : ''}</div>`; }).join('')}</div>`).join(''),
    rotella: () => `<div class="ac-rot">${[14, 15, 16, 17, 18, 19, 20].map((n, i) => `<div class="${n === OGGI_N ? 'si' : ''}" style="transform:scale(${(1 - Math.abs(i - 3) * .1).toFixed(2)});opacity:${(1 - Math.abs(i - 3) * .2).toFixed(2)}">${CORTI[i].slice(0, 2)}<b>${n}</b></div>`).join('')}</div>`
      + `<div class="ac-lavori">${G[OGGI_N - 1].lavori.slice(0, 2).map(l => `<div style="border-color:${l.col}"><small>${l.ora}</small><b>${l.chi}</b><span>${l.cosa}</span></div>`).join('')}</div>`,
    agenda: () => {
      let righe = 0;
      return G.slice(OGGI_N - 1).filter(g => g.lavori.length).map(g => {
        if (righe >= 5) return '';
        const l = g.lavori.slice(0, Math.min(2, 5 - righe)); righe += l.length;
        return `<div class="ac-ag"><span>${CORTI[g.sett]}<b>${g.n}</b></span><div>${l.map(x => `<em style="border-color:${x.col}"><small>${x.ora}</small> ${x.chi} · ${x.cosa}</em>`).join('')}</div></div>`;
      }).join('');
    },
    anno: () => anno,
  };
})();

const GRUPPI_IMP = [
  ['Come appare', [
    // (17/12 sera, prova prove/impostazioni-tutto) Solo Scuro e Chiaro; si parte da Scuro
    { id: 'tema', nome: 'Tema', valore: () => TEMI[tema] || TEMI.dark, corpo: el => {
      el.innerHTML = '<div class="p-pagina">' + pScelte('tema', Object.entries(TEMI), tema) + '</div>';
      pAttiva(el, { scegli: (c, k) => {
        // (31/12, il titolare) il tema chiaro/scuro è libero anche nel gratis: al sole serve per leggere. Bloccato resta solo il colore.
        tema = k; document.documentElement.dataset.theme = k;
        coloreBarraTelefono(); ricordaAspetto(); disegnaImpostazioni();
      } });
    } },
    // (7/12) 5 colori pronti + "Altro" (la tavolozza). (17/12 sera) Sotto, 6 cose dell'app che prendono quel colore
    { id: 'accento', nome: 'Colore dell\'app', valore: nomeAccento, corpo: el => {
      const mio = accento === 'mio' && accentoMio;
      const cerchio = (k, n, c, dentro) => `<button type="button" class="${k === accento ? 'si' : ''}${k === 'mio' ? ' altro' : ''}" data-p-azione="colore" data-v="${k}" style="--c:${c}" aria-pressed="${k === accento}"><i>${dentro}</i>${n}</button>`;
      el.innerHTML = '<div class="p-pagina">' + (pianoGratis() ? pLucchetto('colore', 'Il colore si sceglie con Dimmelo Pro') : '')
        + pDomanda('colore', 'Di che colore vuoi i tasti?', 'I colori dei tipi di cliente (Privato, Condominio…) non cambiano: quelli si scelgono nel Profilo.')
        + `<div class="p-colori">${Object.entries(ACCENTI).map(([k, [n, h, sat]]) => cerchio(k, n, `hsl(${h} ${sat}% 50%)`, k === accento ? P_ICONA.spunta : '')).join('')}`
        + cerchio('mio', 'Altro', mio ? `hsl(${accentoMio[0]} ${accentoMio[1]}% ${accentoMio[2]}%)` : 'transparent', mio ? P_ICONA.spunta : '') + '</div>'
        + pGruppo('Cambiano di colore', `<div class="p-mostra">
            <div><span class="parla">${P_ICONA.mic}</span><small>Il tasto Parla</small></div>
            <div><span><i class="p-interr on" aria-hidden="true"></i></span><small>Gli interruttori</small></div>
            <div><span class="giorni"><i>16</i><i class="si">17</i><i>18</i></span><small>Il giorno di oggi</small></div>
            <div><span class="fatto">Fatto</span><small>I tasti principali</small></div>
            <div><span class="es-barra"><i class="si">Mese</i><i>Anno</i></span><small>Le cose scelte</small></div>
            <div><span class="link">Mostra altri</span><small>Le scritte da toccare</small></div>
          </div>`, 'style="margin-top:24px"') + '</div>';
      pAttiva(el, { colore: k => {
        if (fermaColore()) return;   // (30/12) gratis: resta il colore che c'è
        // "Altro" apre la stessa tavolozza delle etichette dei clienti (anello di barre + Salva)
        if (k === 'mio') return apriTavolozza(c => { accentoMio = accentoDaColore(c); accento = 'mio'; applicaAccento(); ricordaAspetto(); disegnaImpostazioni(); });
        accento = k; applicaAccento(); ricordaAspetto(); disegnaImpostazioni();
      } });
    } },
    // (17/12 sera) Cambia la grandezza di tutta l'app: si vede subito su questa pagina e sulla carta d'esempio
    { id: 'testo', nome: 'Grandezza del testo', valore: () => TESTI[testo][0], corpo: el => {
      el.innerHTML = '<div class="p-pagina">' + pScelte('testo', Object.entries(TESTI).map(([k, [n]]) => [k, n]), testo)
        + '<div class="p-vedi"><div class="carta"><span class="t"><b>Rossi Mario</b><span>Taglio erba · Via Roma 12</span></span><em>80 €</em></div><div class="fatto">Fatto</div></div>'
        + pNota('Cambia la grandezza di tutte le scritte dell’app.') + '</div>';
      pAttiva(el, { scegli: (c, k) => { testo = k; document.documentElement.style.fontSize = (TESTI[k][1] * 100) + '%'; ricordaAspetto(); disegnaImpostazioni(); } });
    } },
    // (17/12 sera, scelta del titolare) Il carosello che si scorre col dito, con anteprime FINTE e piene
    // (un calendario usato da sempre: ANTEPRIME_CAL), non i lavori veri. "Usa questa vista" la sceglie.
    { id: 'calendario-vista', nome: 'Vista del calendario', valore: () => TEMPLATE_CAL[templateCalendario], corpo: el => {
      const tpl = Object.keys(TEMPLATE_CAL);
      if (_calVisto == null || !tpl[_calVisto]) _calVisto = Math.max(0, tpl.indexOf(templateCalendario));
      const nav = () => {
        const id = tpl[_calVisto];
        return `<div class="p-car-frecce"><button type="button" class="p-mini" data-p-azione="gira" data-v="-1" aria-label="Vista prima"${_calVisto === 0 ? ' disabled' : ''}>${P_ICONA.indietro}</button>
          <span class="p-car-punti">${tpl.map((_, i) => `<i class="${i === _calVisto ? 'si' : ''}"></i>`).join('')}</span>
          <button type="button" class="p-mini p-gira" data-p-azione="gira" data-v="1" aria-label="Vista dopo"${_calVisto === tpl.length - 1 ? ' disabled' : ''}>${P_ICONA.indietro}</button></div>
          <div class="p-car-nome"><b>${TEMPLATE_CAL[id]}</b><small>${DESCRIVI_CAL[id] || ''}</small></div>
          ${id === templateCalendario ? `<p class="p-car-inuso">${P_ICONA.spunta}In uso</p>` : id === 'anno' && pianoGratis() ? pTasto('Usa questa vista', { tipo: 'pieno fermo', attr: 'disabled aria-disabled="true"' }) : pTasto('Usa questa vista', { attr: `data-p-azione="usa" data-v="${id}"` })}`;
      };
      el.innerHTML = `<div class="p-pagina"><div class="p-car">${tpl.map(id => {
        // (31/12 sera, il titolare) In prova l'anteprima di Anno è sfocata, con sopra il lucchetto; il tasto sotto è grigio e fermo
        const chiusa = id === 'anno' && pianoGratis(), dentro = ANTEPRIME_CAL[id] ? ANTEPRIME_CAL[id]() : '';
        return chiusa ? `<div class="ac-cal ac-chiusa"><div class="ac-sotto" aria-hidden="true">${dentro}</div><button type="button" class="ac-sblocca" data-piano-blocco="anno">${IC_LUCCHETTO}<span>Lo sblocchi con Dimmelo Pro</span></button></div>` : `<div class="ac-cal">${dentro}</div>`;
      }).join('')}</div><div class="p-car-nav">${nav()}</div></div>`;
      const car = el.querySelector('.p-car');
      requestAnimationFrame(() => { car.scrollLeft = _calVisto * car.clientWidth; });
      let t;
      car.onscroll = () => { clearTimeout(t); t = setTimeout(() => {
        const i = Math.round(car.scrollLeft / Math.max(1, car.clientWidth));
        if (i !== _calVisto && tpl[i]) { _calVisto = i; el.querySelector('.p-car-nav').innerHTML = nav(); }
      }, 80); };
      pAttiva(el, {
        // Le frecce cambiano subito la vista mostrata (poi lo scorrimento la porta in vista)
        gira: d => { const i = _calVisto + +d; if (!tpl[i]) return; _calVisto = i; el.querySelector('.p-car-nav').innerHTML = nav(); car.scrollTo({ left: i * car.clientWidth, behavior: 'smooth' }); },
        usa: id => { if (id === 'anno' && fermaAnno()) return; templateCalendario = id; tornaAnno = false; meseVisto = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1); tutto(); disegnaImpostazioni(); avvisa('Fatto: il calendario ora è ' + TEMPLATE_CAL[id]); },
      });
    } },
    // (12/12) Meteo rifatto: spento di base, solo con la zona del Profilo, gelo e vento a scelta. Il credito a MET Norway sta qui.
    // (17/12 sera) Interruttori sulle righe; il paese è una riga che porta a Profilo › La tua zona
    { id: 'meteo', nome: 'Meteo', valore: () => !meteoAcceso ? 'Spento' : !zonaScelta ? 'Manca la tua zona' : `Acceso${meteoStato === 'non disponibile' ? ' · non risponde' : ''}`,
      done: () => !meteoAcceso || !!zonaScelta, corpo: el => {
      const inter = (k, on, nome, sotto) => pRigaDue({ nome, sotto, apre: false, destra: pInterr(k, on, nome) });
      el.innerHTML = '<div class="p-pagina">'
        + inter('acceso', meteoAcceso, 'Mostra il tempo', 'Previsioni di MET Norway · <a href="https://creativecommons.org/licenses/by/4.0/deed.it" target="_blank" rel="noopener">CC BY 4.0</a>')
        + (!meteoAcceso ? '' : pRiga({ nome: 'Il paese', valore: zonaScelta ? sicuro(zonaMeteo.nome) : 'Da scegliere', manca: !zonaScelta, attr: 'data-p-azione="zona"' })
          + (meteoStato === 'non disponibile' ? pNota('Adesso il servizio non risponde: riprovo tra qualche minuto.') : '')
          + (zonaScelta ? pGruppo('Avvisami anche', inter('gelo', meteoGelo, 'Col gelo', 'Mattina sotto zero') + inter('vento', meteoVento, 'Col vento forte', 'Oltre 30 km/h nelle ore di lavoro'), 'style="margin-top:24px"')
            + pNota('Lo vedi nel titolo del giorno, sotto il calendario: toccalo per i prossimi 5 giorni.') : ''))
        + '</div>';
      pAttiva(el, {
        interr: k => {
          if (k === 'acceso') { meteoAcceso = !meteoAcceso; if (!meteoAcceso) meteoStrisciaAperta = false; tutto(); disegnaImpostazioni(); if (meteoAcceso) caricaMeteo(true); return; }
          if (k === 'gelo') meteoGelo = !meteoGelo; else meteoVento = !meteoVento;
          tutto(); disegnaImpostazioni();
        },
        zona: () => { apriProfilo(); apriPaginaProfilo('zona'); },
      });
    } },
  ]],
  ['Il lavoro', [
    // (17/12 sera) Coi pezzi: la spiegazione nella "i", il paese scelto sotto il campo, i paesi trovati come righe
    { id: 'zona', nome: 'La tua zona', valore: () => zonaScelta ? zonaMeteo.nome : 'Non ancora scelta', done: () => !!zonaScelta, corpo: el => {
      const nelProfilo = !!el.closest('#profilo-pagina');   // nel Meteo la domanda c'è già
      const dett = z => z.dettaglio ? ` · ${sicuro(z.dettaglio)}` : '';
      // Conferma per 20 secondi dopo la scelta; poi resta "Adesso: …"
      const appena = zonaConferma && Date.now() - zonaConferma.quando < 20000;
      const ora = appena ? `Fatto, ora è <b>${sicuro(zonaConferma.nome)}</b>${dett(zonaConferma)}` : zonaScelta ? `Adesso: <b>${sicuro(zonaMeteo.nome)}</b>${dett(zonaMeteo)}` : '';
      el.innerHTML = '<div class="p-pagina">'
        + (nelProfilo ? pDomanda('zona', 'Dove lavori di solito?', 'Il paese o la città. Serve per le vie (se dici "via Roma 12" senza paese, Maps la cerca qui), per gli indirizzi suggeriti e per il meteo.') : '')
        + pCampo('Il paese', '<input id="i-zona" placeholder="Scrivi il paese, es. Conegliano" autocomplete="off" autocapitalize="words" enterkeyhint="done">', ora)
        + '<div class="p-gruppo" id="i-zona-risultati" style="margin-top:8px" hidden></div>'
        + pTasto('Usa dove sono adesso', { tipo: 'bordo', icona: P_ICONA.posizione, attr: 'id="i-zona-gps"' }) + '</div>';
      const box = $('i-zona-risultati');
      let trovati = [], timer = null, giro = 0;
      const scegli = z => { impostaZona(z); disegnaCorrente(); };
      const mostra = html => { box.hidden = !html; box.innerHTML = html || ''; };
      // Ricerca mentre scrivi: dalla 3ª lettera, aspetta che smetti un attimo di scrivere
      $('i-zona').oninput = () => {
        clearTimeout(timer);
        const t = $('i-zona').value.trim();
        if (t.length < 3) { trovati = []; return mostra(''); }
        timer = setTimeout(async () => {
          const mio = ++giro;
          mostra(pNota('Cerco…'));
          try {
            let r = await cercaZonaRapida(t);
            if (!r.length) r = await cercaZona(t);          // riserva: l'altro servizio, con il nome intero
            if (mio !== giro) return;                       // nel frattempo hai scritto altro
            trovati = r;
            if (!r.length) return mostra(pNota('Non trovo questo paese. Scrivilo per intero (es. Conegliano) e controlla come è scritto.'));
            mostra(r.map((z, i) => pRigaDue({ nome: sicuro(z.nome), sotto: sicuro(z.dettaglio), attr: `data-i="${i}"` })).join(''));
            box.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => scegli(trovati[+b.dataset.i]); });
          } catch (e) { if (mio === giro) mostra(pNota('Serve internet per cercare il paese.')); }
        }, 300);
      };
      $('i-zona').onkeydown = e => { if (e.key === 'Enter' && trovati.length) scegli(trovati[0]); }; // Invio = il primo
      $('i-zona-gps').onclick = () => {
        if (!navigator.geolocation) return avvisa('Questo telefono non dà la posizione');
        const b = $('i-zona-gps');
        b.disabled = true; b.innerHTML = '<span class="zona-gira"></span> Cerco dove sei…';
        const ripristina = () => { b.disabled = false; b.innerHTML = P_ICONA.posizione + 'Usa dove sono adesso'; };
        navigator.geolocation.getCurrentPosition(async p => {
          try { scegli(await zonaDaPosizione(p.coords.latitude.toFixed(4), p.coords.longitude.toFixed(4))); }
          catch (e) { scegli({ nome: 'La tua zona', lat: p.coords.latitude, lon: p.coords.longitude }); }
        }, err => {
          ripristina();
          avvisa(err && err.code === 1 ? 'Permesso posizione negato: scrivi il paese' : 'Posizione non trovata: scrivi il paese');
        }, { timeout: 15000, maximumAge: 300000 });
      };
    } },
    // (17/12 sera, scelta del titolare) I 7 tastini Lun Mar Mer… (come la sveglia del telefono), se ne accendono quanti vuoi
    { id: 'giorni', nome: 'Giorni in cui lavoro', valore: riassuntoGiorni, done: () => true, corpo: el => {
      el.innerHTML = '<div class="p-pagina">' + pTasti('giorni', NOMI_GIORNI.map((n, i) => [i, n.slice(0, 3), n]), giorniLavoro.map((v, i) => v ? i : -1).filter(i => i >= 0))
        + pNota('I giorni spenti non te li propongo quando segni un lavoro. Dal calendario puoi sceglierli lo stesso.') + '</div>';
      pAttiva(el, { scegli: (k, v) => {
        const i = +v;
        if (giorniLavoro[i] && giorniLavoro.filter(Boolean).length === 1) return avvisa('Almeno un giorno deve restare acceso');
        giorniLavoro[i] = !giorniLavoro[i]; disegnaImpostazioni();
      } });
    } },
    // (16/12, scelta del titolare) Chi lavora con te: interruttore principale + persone a ore (collaboratori) o dipendenti.
    // Con "No" nell'app non compare niente di persone (niente "+ Personale" nei costi).
    // (18/12, chiesto dal titolare) Niente più pagina a parte: la persona si apre DENTRO la tendina, sotto il suo nome
    // (una alla volta). Ogni casella si salva da sola mentre scrivi; "Aggiungi una persona" ne apre una nuova lì.
    // Chiudendo (altra persona, altra tendina, uscita dal Profilo) una persona nuova lasciata senza nome sparisce.
    { id: 'persone', nome: 'Chi lavora con te', valore: () => (n => n === 1 ? '1 persona' : n ? n + ' persone' : 'Da solo')(DIPENDENTI.filter(d => d.nome).length),   // (19/12 sera) niente più interruttore: con nessuno sei da solo
      chiudi: () => chiudiPersona(),
      corpo: el => {
      const k = persAperta;
      const scheda = (d, i) => {
        const dip = eDipendente(d);
        if (dip && !d.giornoPaga) d.giornoPaga = 10;   // (19/12 sera) il giorno di paga parte dal 10
        const euroCampo = (c, nome, unita) => pCampo(nome, `<span class="euro"><input data-c="${c}" inputmode="decimal" value="${(v => v != null ? String(v).replace('.', ',') : '')(c === 'tasse' ? tasseDip(d) : d[c])}" placeholder="0" aria-label="${nome}"><em>${unita}</em></span>`);
        return `<div class="pers-scheda">`
          + pRigaDue({ nome: sicuro(d.nome) || 'Nuova persona', sotto: riassuntoPersona(d), attr: `data-p-azione="apri" data-v="${i}" aria-expanded="true"` })
          + (persAvviso && Date.now() - persAvviso.t < 1000 ? (persAvviso.ok
              ? `<div class="pers-salvato" role="status">${CF_SEGNO}<b>salvato</b></div>`
              : '<div class="pers-salvato manca" role="status"><b>scrivi il nome</b></div>') : '')
          + pCampo('Nome', `<input id="pers-nome" value="${sicuro(d.nome)}" placeholder="Es. Marco" autocapitalize="words" autocomplete="off">`)
          + pDomanda('pers-tipo', 'Come lavora con te?', 'Il collaboratore lo paghi a ore: lo aggiungi nei Costi del lavoro. Il dipendente ha lo stipendio ogni mese: va da solo tra i costi fissi.')
          + pScelte('tipo', [['ore', 'Collaboratore', 'a ore'], ['dip', 'Dipendente', 'a mese']], dip ? 'dip' : 'ore')
          // (19/12 sera, il titolare) due caselle chiare: lo stipendio che gli dai e, a parte, tasse e contributi (prima "Quanto ti costa al mese" era ambiguo)
          + (dip ? euroCampo('stipendio', 'Stipendio al mese', '€, quello che gli dai') + euroCampo('tasse', 'Tasse e contributi al mese', '€, in più dello stipendio')
              + pNumero('paga', 'Giorno di paga', `<span class="paga-num">${d.giornoPaga || 10}</span><small>del mese</small>`)
              // (19/12 sera, il titolare) avviso "Paga …" il giorno prima, acceso di base; spento arriva il giorno stesso
              // pallino con la spunta a sinistra, come il tasto Fatto dei lavori (spento = da fare, acceso = fatto)
              + (on => `<button type="button" class="pers-avviso${on ? ' si' : ''}${on && persAvvisoAppena ? ' appena' : ''}" data-p-scegli="avvisoPaga" data-v="si" role="checkbox" aria-checked="${on}">${CF_SEGNO}<span><b>Avvisami il giorno prima</b><small>“Paga ${sicuro(d.nome) || 'lui'}” negli avvisi</small></span></button>`)(d.avvisoPaga !== false)
            : euroCampo('tariffa', 'Costo all’ora', '€ all’ora'))
          + `<div class="pers-piede">${pLink(`Togli ${sicuro(d.nome) || 'questa persona'}`, 'data-p-azione="togli"')}</div></div>`;
      };
      el.innerHTML = '<div class="p-pagina">'
        // (19/12 sera, il titolare) niente interruttore "Lavori con altre persone?": aprendo la tendina c'è subito "Aggiungi una persona"
        + DIPENDENTI.map((p, i) => i === k ? scheda(p, i) : pRigaDue({ nome: sicuro(p.nome) || 'Senza nome', sotto: riassuntoPersona(p), attr: `data-p-azione="apri" data-v="${i}"` })).join('')
        + pAggiungi('Aggiungi una persona', 'aggiungi')
        + '</div>';
      const d = k != null ? DIPENDENTI[k] : null;
      if (d) {
        $('pers-nome').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
        // uscendo dal nome lasciato vuoto (lì non scatta il cambio): l'avviso arancio, senza ridisegnare (il tocco fuori va a segno)
        $('pers-nome').onblur = e => { if (e.target.value.trim()) return; const sch = e.target.closest('.pers-scheda'); if (!sch) return;
          sch.querySelector('.pers-salvato')?.remove(); sch.insertAdjacentHTML('afterbegin', '<div class="pers-salvato manca" role="status"><b>scrivi il nome</b></div>'); };
        $('pers-nome').oninput = e => { const n = maiuscola(e.target.value.trim().replace(/ +/g, ' ')); if (n) rinominaPersona(d, n); };
        $('pers-nome').onchange = e => {
          const n = maiuscola(e.target.value.trim().replace(/ +/g, ' '));
          if (n) rinominaPersona(d, n); else if (!d.nuovo) { e.target.value = d.nome; return avvisa('Scrivi un nome'); }
          segnaPersona(d); disegnaImpostazioni();
        };
        el.querySelectorAll('input[data-c]').forEach(i => {
          const leggi = () => { const v = leggiImporto(i.value); if (v > 0) d[i.dataset.c] = v; else if (!String(i.value).trim()) delete d[i.dataset.c];
            if (i.dataset.c === 'tasse') delete d.costoMese; };   // le tasse scritte a parte prendono il posto del vecchio totale
          i.oninput = leggi;   // si tiene mentre scrivi: chiudendo non si perde niente
          i.onchange = () => { leggi(); segnaPersona(d); disegnaImpostazioni(); };
          i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
        });
      }
      pAttiva(el, {
        apri: i => { i = +i; const era = persAperta === i; chiudiPersona(); if (!era) persAperta = DIPENDENTI[i] ? i : null; disegnaImpostazioni(); },
        aggiungi: () => {
          // (30/12) gratis: 1 collaboratore e 1 dipendente. Se i collaboratori sono al completo, il nuovo nasce dipendente
          const pieno = personaFerma('ore'); if (pieno && fermaPersona('dip')) return;
          chiudiPersona();
          DIPENDENTI.push(pieno ? { nome: '', tipo: 'dip', giornoPaga: 10, nuovo: true } : { nome: '', tipo: 'ore', tariffa: costoOrario, nuovo: true }); persAperta = DIPENDENTI.length - 1;
          disegnaImpostazioni(); $('pers-nome')?.focus();
        },
        scegli: (c, v) => { if (!d) return;
          if (c === 'avvisoPaga') { if (d.avvisoPaga === false) { delete d.avvisoPaga; persAvvisoAppena = true; } else d.avvisoPaga = false; }
          else { if (v !== d.tipo && fermaPersona(v, d)) return; d.tipo = v; if (v === 'dip' && !d.giornoPaga) d.giornoPaga = 10; }   // (19/12 sera) paga di base il 10
          segnaPersona(d); disegnaImpostazioni(); persAvvisoAppena = false; },   // (19/12 sera) paga di base il 10
        piu: (c, dd) => { if (!d) return; const g = (d.giornoPaga || 10) + dd; if (g >= 1 && g <= 31) d.giornoPaga = g; segnaPersona(d); disegnaImpostazioni(); },
        togli: () => {
          if (!d) return;
          const via = DIPENDENTI.splice(k, 1)[0]; persAperta = null; disegnaImpostazioni();
          if (via.nome) avvisa(`Eliminato: ${via.nome}`, { etichetta: 'Annulla', fai: () => { DIPENDENTI.splice(k, 0, via); disegnaImpostazioni(); } });
        },
      });
    } },
    { id: 'tipi', nome: 'Tipi di cliente', valore: () => `${TIPI.length} ${TIPI.length === 1 ? 'tipo' : 'tipi'}`, done: () => TIPI.length > 0, corpo: el => {
      // Migrazione v2: resetta i colori default se l'utente non li ha ancora personalizzati
      if (!datiAttivita.TIPI_COLORI || (datiAttivita.TIPI_COLORI_V || 0) < 2) {
        datiAttivita.TIPI_COLORI = { Privato: '#aaaaaa', Condominio: '#3b82c4', Azienda: '#8a5cc7' };
        datiAttivita.TIPI_COLORI_V = 2;
        dbSalva();
      }
      const _palette = ['#aaaaaa', '#3b82c4', '#8a5cc7', '#3d9a5b', '#d64545', '#d4b11f', '#e05591', '#5c8a3d', '#3d7a8a', '#c47b3b'];
      TIPI.forEach(v => { if (!datiAttivita.TIPI_COLORI[v]) { const usati = Object.values(datiAttivita.TIPI_COLORI); datiAttivita.TIPI_COLORI[v] = _palette.find(c => !usati.includes(c)) || _palette[TIPI.indexOf(v) % _palette.length]; } });
      // (17/12 sera) Elenco di parole: a sinistra il pallino del colore; a destra quanti clienti lo usano (allora non si toglie)
      paroleModificabili(el, {
        elenco: TIPI, segnaposto: 'Aggiungi un tipo', maxVoci: 30, nota: 'Il primo è quello già scelto per un cliente nuovo.',
        sinistra: (v, i) => `<button type="button" class="p-mini" data-p-azione="colore" data-v="${i}" aria-label="Colore di ${sicuro(v)}"><i class="p-pallino" style="background:${datiAttivita.TIPI_COLORI[v] || '#888'}"></i></button>`,
        rinomina: (v, n) => {
          if (datiAttivita.TIPI_COLORI[v] !== undefined) { datiAttivita.TIPI_COLORI[n] = datiAttivita.TIPI_COLORI[v]; delete datiAttivita.TIPI_COLORI[v]; }
          lavori.forEach(l => { if (l.tipo === v) lavoroAggiorna(l, { tipo: n }); }); tutto();
        },
        puoiTogliere: v => {
          if (TIPI.length === 1) return '';
          const quanti = clientiConosciuti().filter(c => c.tipo === v).length;
          return quanti ? (quanti === 1 ? '1 cliente' : `${quanti} clienti`) : true;
        },
        onAggiungi: v => {
          const usati = Object.values(datiAttivita.TIPI_COLORI);
          datiAttivita.TIPI_COLORI[v] = _palette.find(c => !usati.includes(c)) || _palette[TIPI.length % _palette.length];
        },
        azioni: { colore: i => { const v = TIPI[+i]; apriTavolozza(c => { datiAttivita.TIPI_COLORI[v] = c; disegnaImpostazioni(); }); } },
      });
    } },
    // (17/12) Rifatta coi soli pezzi della vetrina (prove/pezzi, 01b-pezzi.js): firma, poi la scaletta di messaggi compressi.
    // Ogni messaggio si apre toccandolo (uno per volta): giorni con − e +, "Il testo" con l'occhio (come arriva su WhatsApp)
    // e "Testo di base" solo se il testo è cambiato. La "i" spiega le parole tra graffe.
    { id: 'solleciti', nome: 'Chi deve pagare', valore: () => `${soglie.arancio} · ${sogliaSecondo()} · ${soglie.rosso} giorni`, corpo: el => {
      const I = id => messaggi.findIndex(m => m.id === id);
      const passi = [
        { id: 'primo', tit: '1° messaggio', quando: `dopo ${soglie.arancio} giorni`, k: 'arancio', giorni: soglie.arancio },
        { id: 'secondo', tit: '2° messaggio', quando: `dopo ${sogliaSecondo()} giorni`, k: 'secondo', giorni: sogliaSecondo(), nota: 'Parte solo se il 1° è partito.' },
        { id: 'chiama', tit: 'Telefona', quando: `dopo ${soglie.rosso} giorni`, k: 'rosso', giorni: soglie.rosso, colore: 'rosso',
          descr: 'Negli avvisi compare "Chiama"; nella scheda del cliente si illumina la cornetta. Se dopo la telefonata non paga, arriva l’ultimo avviso.' },
        { id: 'ultimo', tit: 'Ultimo avviso', quando: 'dopo Chiama', colore: 'grigio', nota: `Parte ${GIORNI_DOPO_CHIAMATA} giorni di lavoro dopo la telefonata, se non ha ancora pagato.` },
      ];
      const messaggio = p => {
        const i = I(p.id), m = messaggi[i];
        let dentro = p.k ? pNumero(p.k, 'Dopo quanti giorni', p.giorni) : '';
        if (m) dentro += pTestoMessaggio({ chiave: p.id, testo: sicuro(m.testo), fumetto: sicuro(anteprimaMessaggio(m.testo)), cambiato: m.testo !== MESSAGGI_DEFAULT[i].testo });
        else if (p.descr) dentro += `<p class="descrive">${p.descr}</p>`;
        if (p.nota) dentro += pNota(p.nota);
        return pMessaggio({ chiave: p.id, titolo: p.tit, quando: p.quando, colore: p.colore || '', anteprima: m ? sicuro(anteprimaMessaggio(m.testo)) : p.descr, dentro });
      };
      el.innerHTML = `<div class="p-pagina">`
        + pCampo('Il tuo nome (firma)', `<input id="i-firma" value="${sicuro(firma)}" placeholder="Es. Marco Bianchi" autocomplete="name">`)
        + pGruppo('', pDomanda('sol-graffe', 'Quando e cosa mandare', 'Nei messaggi, le parole tra graffe le scrive l’app: {nome} il cliente · {lavoro} il lavoro con la data · {importo} quanto deve · {scadenza} tra una settimana · {inviato} il giorno del 1° messaggio · {firma} il tuo nome.')
          + `<div class="p-messaggi">${passi.map(messaggio).join('')}</div>`, 'style="margin-top:28px"')
        + `</div>`;
      $('i-firma').onchange = e => { firma = e.target.value.trim(); dbSalva(); disegnaImpostazioni(); };
      pAttiva(el, {
        ridisegna: disegnaImpostazioni,
        piu: (k, d) => {   // ogni passo dopo quello prima, da 1 a 180 giorni
          const v = (k === 'secondo' ? sogliaSecondo() : soglie[k]) + d;
          const s = { ...soglie, secondo: sogliaSecondo(), [k]: v };
          if (v < 1 || v > 180 || !(s.arancio < s.secondo && s.secondo < s.rosso)) return;
          Object.assign(soglie, s); disegnaImpostazioni();
        },
        // Il testo si salva appena esci dalla casella; vuoto = torna quello di base
        testo: (id, v) => { const i = I(id); if (i < 0) return; messaggi[i].testo = v.trim() || MESSAGGI_DEFAULT[i].testo; dbSalva(); disegnaImpostazioni(); },
        base: id => { const i = I(id); if (i < 0) return; messaggi[i].testo = MESSAGGI_DEFAULT[i].testo; dbSalva(); disegnaImpostazioni(); },
      });
    } },
    // (24/12) Il conto al cliente a fine lavoro (spento di base). Sta subito dopo "Chi deve pagare": è il messaggio prima dei solleciti
    { id: 'conto-fatto', nome: 'Conto al cliente', valore: () => (CONTO_OPZ.find(o => o[0] === contoDopoFatto) || CONTO_OPZ[0])[1], corpo: el => {
      const cosa = { mai: 'Non te lo propongo mai.', chiedo: 'Dopo <b>Fatto</b>, in alto compare <b>Manda il conto</b>: lo tocchi solo se a quel cliente lo vuoi mandare.', sempre: 'Dopo <b>Fatto</b> si apre subito WhatsApp col messaggio scritto. A voce compare il tasto.' }[contoDopoFatto];
      const mc = messaggi.find(m => m.id === 'conto'), base = MESSAGGI_DEFAULT.find(m => m.id === 'conto').testo;
      el.innerHTML = '<div class="p-pagina">' + (pianoGratis() ? pLucchetto('conto', 'Il conto al cliente è in Dimmelo Pro') : '')
        + pDomanda('conto', 'Finito un lavoro, mando il conto al cliente?', 'È un messaggio WhatsApp corto col totale. Si apre già scritto: lo controlli e lo invii tu. Non segna il lavoro come pagato.', cosa)
        + pScelte('conto', CONTO_OPZ, contoDopoFatto)
        + pGruppo('', pDomanda('conto-graffe', 'Cosa scrivo al cliente', 'Le parole tra graffe le scrive l’app: {lavoro} il lavoro con la data · {importo} il prezzo (se ha già dato un acconto, dice anche quanto resta) · {nome} il cliente · {firma} il tuo nome.')
          + pTestoMessaggio({ chiave: 'conto', testo: sicuro(mc.testo), fumetto: sicuro(anteprimaConto(mc.testo)), cambiato: mc.testo !== base }), 'style="margin-top:28px"')
        + '</div>';
      pAttiva(el, {
        ridisegna: disegnaImpostazioni,
        scegli: (k, v) => { if (v !== 'mai' && fermaConto()) return; contoDopoFatto = v; disegnaImpostazioni(); },   // (30/12) gratis: resta su Mai
        // Il testo si salva appena esci dalla casella; vuoto = torna quello di base
        testo: (id, v) => { mc.testo = v.trim() || base; dbSalva(); disegnaImpostazioni(); },
        base: () => { mc.testo = base; dbSalva(); disegnaImpostazioni(); },
      });
    } },
  ]],
  ['Personalizza', [
    // (17/12 sera) Gli elenchi di parole: "Subito a vista" (la stella, massimo 5) e "Gli altri, dietro ···"
    { id: 'comuni', nome: 'Lavori più comuni', valore: () => `${LAVORI_COMUNI.length} lavori`, corpo: el => {
      paroleModificabili(el, {
        elenco: LAVORI_COMUNI, stelle: () => LAVORI_STELLE, segnaposto: 'Aggiungi un lavoro', maxVoci: 30,
        // (30/12) gratis: a un tocco se ne vedono 3 e non se ne aggiungono; quelli che ci sono restano
        liberi: pianoGratis() ? limitiGratis().comuni : 0,   // (31/12) in prova: le prime 3 sono tue, le altre col lucchetto
        rinomina: (vecchio, nuovo) => { const i = LAVORI_STELLE.indexOf(vecchio); if (i >= 0) LAVORI_STELLE[i] = nuovo; },
        puoiTogliere: () => true,
      });
    } },
    // (19/12 sera, il titolare) Spese dei lavori: i tasti rapidi sotto Cos'è (Terra, Concime…), quanti ne vuoi; 5 con la stella a vista
    { id: 'spesalavori', nome: 'Spese dei lavori', valore: () => `${costiNomi().length} voci`, corpo: el => {
      if (!COSTI_RAPIDI.some(t => typeof t === 'string' && t.trim() && isNaN(+t))) COSTI_RAPIDI.splice(0, Infinity, ...costiNomi());
      paroleModificabili(el, {
        elenco: COSTI_RAPIDI, stelle: costiStelle, segnaposto: 'Aggiungi una voce', maxVoci: 60,
        liberi: pianoGratis() ? limitiGratis().comuni : 0,   // (31/12) in prova: le prime 3 sono tue, le altre col lucchetto
        rinomina: (v, n) => { const S = costiStelle(), i = S.indexOf(v); if (i >= 0) S[i] = n; },
        puoiTogliere: () => COSTI_RAPIDI.length > 1 || '',
        nota: 'Le tocchi in Spesa › Di un lavoro, sotto Cos’è, per scrivere prima.',
      });
    } },
    // Le categorie delle spese dell'attività: quante ne vuoi; una spesa dell'attività è sempre di una volta (si ripetono solo i costi fissi)
    { id: 'tipispesa', nome: 'Categorie spese dell\'attività', valore: () => `${TIPI_SPESA.length} categorie`, corpo: el => {
      paroleModificabili(el, {
        elenco: TIPI_SPESA, stelle: () => SPESE_STELLE, segnaposto: 'Aggiungi una categoria', maxVoci: 200,
        liberi: pianoGratis() ? limitiGratis().comuni : 0,   // (31/12) in prova: le prime 3 sono tue, le altre col lucchetto
        rinomina: (v, n) => { speseRinominaTipo(v, n); const i = SPESE_STELLE.indexOf(v); if (i >= 0) SPESE_STELLE[i] = n; },
        puoiTogliere: () => TIPI_SPESA.length > 1 || '',
        nota: 'Le scegli quando segni una spesa dell’attività. Nei Conti vedi quanto spendi in ognuna.',
      });
    } },
    // (19/12 sera, il titolare) Le categorie dei costi fissi, come quelle delle spese dell'attività: quante ne vuoi, 5 con la stella
    { id: 'catfissi', nome: 'Costi fissi', valore: () => `${categorieFissi().length} categorie`, corpo: el => {
      const L = categorieFissi();
      paroleModificabili(el, {
        elenco: L, stelle: fissiStelle, primaDiCambiare: tieniCategorieFissi, segnaposto: 'Aggiungi una categoria', maxVoci: 100,
        liberi: pianoGratis() ? limitiGratis().comuni : 0,   // (31/12) in prova: le prime 3 sono tue, le altre col lucchetto
        rinomina: (vec, nuo) => {
          speseRicorrenti.forEach(r => { if (r.categoria === vec) r.categoria = nuo; });
          spese.forEach(sp => { if (sp.tipo === vec && spesaDaFisso(sp)) sp.tipo = nuo; });
          const S = fissiStelle(), i = S.indexOf(vec); if (i >= 0) S[i] = nuo;
        },
        puoiTogliere: () => L.length > 1 || '',
        nota: 'Le scegli quando segni un costo fisso. Nei Conti vedi quanto paghi in ognuna.',
      });
    } },
    // (16/12, scelta del titolare) Tolta "Durate dei lavori": la scelta della durata non c'è più. Resta solo quante ore fa una giornata
    { id: 'giornata', nome: 'Giornata di lavoro', valore: () => oreGiornata + ' ore', corpo: el => {
      el.innerHTML = '<div class="p-pagina">' + pNumero('giornata', 'Ore in una giornata', oreGiornata + ' ore')
        + pNota('Serve a capire quanto è pieno un giorno nel calendario.') + '</div>';
      pAttiva(el, { piu: (k, d) => { const v = oreGiornata + d; if (v < 4 || v > 12) return; oreGiornata = v; disegnaImpostazioni(); } });
    } },
    // (15/12) Come il cronometro arrotonda le ore quando lo fermi. (17/12 sera) L'esempio sotto la domanda cambia con la scelta
    { id: 'cronometro', nome: 'Cronometro', valore: () => (ARROTONDA_OPZ.find(o => o[0] === arrotondaCrono) || ARROTONDA_OPZ[0])[1], corpo: el => {
      const es = arrotondaOre(6 + 52 / 60);
      el.innerHTML = '<div class="p-pagina">'
        + pDomanda('crono', 'Quando fermi il cronometro, come arrotondo le ore?', 'Vale per le prossime volte. Le ore già segnate restano come sono: si cambiano nel lavoro.', `Per esempio 6 h 52 min diventano <b>${fmtDurata(es)}</b>`)
        + pScelte('arr', ARROTONDA_OPZ, arrotondaCrono) + '</div>';
      pAttiva(el, { scegli: (k, v) => { arrotondaCrono = +v; disegnaImpostazioni(); } });
    } },
    // (24/11) "Tasse" spostata dentro "Il nome della tua attività", sotto l'IVA
  ]],
  ['Notifiche', [
    // (4/12) Rifatta da zero: le tappe (13-notifiche.js). (17/12 sera) Com'era, solo nello stile nuovo
    { id: 'notifiche', nome: 'Notifiche', valore: () => riassuntoNotifiche(), corpo: el => disegnaNotificheImp(el) },
    // (17/12 sera) Si accende e si spegne direttamente sulla riga dell'elenco: niente pagina
    { id: 'vibrazione', nome: 'Vibrazione', sotto: 'Quando segni Fatto, un pagamento o elimini', interr: () => vibrazioneAttiva,
      cambia: () => { vibrazioneAttiva = !vibrazioneAttiva; ricordaAspetto(); if (vibrazioneAttiva) vibra(); disegnaImpostazioni(); } },
  ]],
  ['I tuoi dati', [
    // (24/12 notte, il titolare) Niente più codici né chiavi: si entra con Google e basta. Qui: chi sei, il piano, Esci.
    // (25/12) L'abbonamento ha una voce sua, visibile a tutti (05e-piano.js): piano, cosa c'è dentro, pagamenti, disdetta
    { id: 'abbonamento', nome: 'Abbonamento', valore: () => abbValore(), corpo: el => apriAbbonamento(el) },
    { id: 'chiave-ai', nome: 'Assistente vocale',
      // (1/1, controllo generale) account fermato: diceva "Attivo". Pro senza internet da più di una settimana: non è una "prova finita"
      valore: () => !dentro() ? 'Da attivare' : pianoAdesso().tipo === 'bloccato' ? 'Fermo' : pianoAdesso().daControllare ? 'Serve internet' : pianoAdesso().tipo === 'finita' ? 'Prova finita' : 'Attivo',
      done: () => assistenteAttivo(), corpo: el => {
      if (!dentro()) {
        el.innerHTML = '<div class="p-pagina">' + pTasto('Entra con Google', { attr: 'data-entra="1"' })
          + pNota('Entrando parte la prova: 30 giorni, senza carta. È un tocco, nessuna password.') + '</div>';
        return;
      }
      el.innerHTML = '<div class="p-pagina">'
        + `<div class="p-riga"><span class="nome">Questo mese ha lavorato</span><span class="valore">${usoAI().richieste === 1 ? '1 volta' : usoAI().richieste + ' volte'}</span></div>`
        // (16/12) Le frasi per migliorare l'assistente si accendono e si spengono qui (24-misure.js)
        + (typeof aiutaFrasi === 'function' ? pDomanda('aiuta', 'Mi aiuti a migliorare l’assistente?', 'Le frasi che dici a Parla, con quello che ha capito, arrivano a noi e restano 60 giorni. Servono a correggere dove sbaglia.')
          + pScelte('aiuta', [['si', 'Sì'], ['no', 'No']], aiutaFrasi() ? 'si' : 'no') : '')
        + pNota('Per uscire o togliere l’account: Impostazioni › Account.') + '</div>';
      pAttiva(el, { scegli: (c, v) => { scegliAiutaFrasi(v === 'si'); disegnaImpostazioni(); } });
    } },
    // (30/12) L'account ha la sua voce: chi cerca Esci o Elimina account non guarda sotto "Assistente vocale"
    { id: 'account', nome: 'Account', valore: () => dentro() ? 'Collegato' : 'Da attivare', corpo: el => {
      if (!dentro()) {
        el.innerHTML = '<div class="p-pagina">' + pTasto('Entra con Google', { attr: 'data-entra="1"' })
          + pNota('Entrando parte la prova (30 giorni, senza carta) e i tuoi dati hanno una copia online. È un tocco, nessuna password.') + '</div>';
        return;
      }
      el.innerHTML = '<div class="p-pagina">' + pRiga({ nome: 'Sei entrato come', valore: sicuro(ACCOUNT.email || ''), apre: false })
        + `<div class="p-riga"><span class="nome">Copia online</span><span class="valore">${copiaNonMia() ? 'Ferma' : copiaFerma() ? 'Ferma dal ' + sicuro(copiaFerma().dal) : statoCopiaOnline().quando ? sicuro(quandoCopia(statoCopiaOnline().quando)) : 'Non ancora'}</span></div>`
        // (1/1) ha detto che i dati di questo telefono non sono suoi: online non sale niente finché non lo dice lui
        + (copiaNonMia() ? pNota('<b>Online non sale niente:</b> hai detto che i dati di questo telefono non sono tuoi. Restano solo qui.') + pTasto('Sono miei: mandali online', { tipo: 'bordo', attr: 'data-dati-miei="1"' }) : '')
        // (28/12) quando la copia non sale si dice, e si dice perché
        + (copiaFerma() ? pNota(`<b>La copia online non sta salendo:</b> ${sicuro(copiaFerma().perche)}. I dati su questo telefono sono al sicuro; intanto puoi salvarne una copia a mano da Copia dei dati.`) : '')
        // (28/12) la copia dell'altro telefono, messa da parte quando hai scelto "quelli di questo telefono"
        + (altraCopia() ? pTasto('Riprendi i dati dell’altro telefono', { tipo: 'bordo', attr: 'data-riprendi-altra="1"' }) + pNota(`Sono ancora da parte, per 30 giorni: ${sicuro(altraCopia().dentro)}.`) : '')
        + pNota('I tuoi dati restano su questo telefono. Online sale da sola una copia: se cambi telefono, entri e li ritrovi.')
        + pTasto('Esci', { attr: 'data-esci="1"' }) + pLink('Elimina account e dati online', 'data-elimina-account="1"') + '</div>';
    } },
    { id: 'copia', nome: 'Copia dei dati', valore: () => (ultimaCopia ? nomeGiorno(ultimaCopia) : 'Mai fatta') + (datiProtetti ? ' · protetti' : ''), done: () => !!ultimaCopia, corpo: el => {
      el.innerHTML = '<div class="p-pagina">'
        + `<div class="p-riga"><span class="nome">Ultima copia</span><span class="valore${ultimaCopia ? '' : ' manca'}">${ultimaCopia ? nomeGiorno(ultimaCopia) : 'Mai fatta'}</span></div>`
        + (datiProtetti ? '<div class="p-riga"><span class="nome">Dati protetti</span><span class="valore">Sì</span></div>' : '')
        + pTasto('Manda la copia a me su WhatsApp', { icona: IC_WHATSAPP, attr: 'id="i-esporta" style="margin-top:24px"' })
        + pLink('Rimetti i dati da una copia', 'id="i-carica"')
        + (primaDelRipristino ? '<br>' + pLink(`Torna a com’era prima (${dataBreve(primaDelRipristino)})`, 'id="i-prima"') : '')
        + (SUL_COMPUTER ? '<br>' + pLink('Carica dati di prova', 'id="i-demo"') : '')
        + pNota(dentro() ? 'I tuoi dati stanno su questo telefono, e online sale da sola una copia. Questa è una copia in più, che tieni tu.' : 'I tuoi dati sono solo su questo telefono: se lo perdi o lo cambi, li riprendi da una copia. Una volta a settimana te lo ricordo io.') + '</div>';
      $('i-esporta').onclick = mandaCopia;
      $('i-carica').onclick = rimettiCopia;
      if ($('i-prima')) $('i-prima').onclick = tornaAPrimaDelRipristino;
      if ($('i-demo')) $('i-demo').onclick = caricaDatiDemo;   // (7/12) solo sul computer: cancella i dati veri
    } },
    // (17/12 sera) Fa subito la cosa: la riga apre Per iniziare, senza una pagina con un tasto solo
    { id: 'inizio', nome: 'Per iniziare', valore: () => 'Rubrica e pagamenti', azione: () => apriInizio() },
    { id: 'cancella', nome: 'Ricomincia da zero', valore: () => '', corpo: el => {
      el.innerHTML = '<div class="p-pagina"><p class="p-testo">Toglie da questo telefono <b>tutto</b>: clienti (anche quelli presi dalla rubrica), lavori, pagamenti, spese, note, promemoria, notifiche da confermare e preventivi. L’app si riapre vuota, come la prima volta.</p>'
        + '<p class="p-testo"><b>Non si può annullare.</b> Se vuoi tenere qualcosa, prima salva una copia. Esci anche dall’account: per Parla dovrai entrare di nuovo.</p>'
        + pLink('Salva prima una copia', 'data-p-azione="copia"')
        + pTasto('Elimina tutto', { tipo: 'elimina', attr: 'id="i-cancella"' }) + '</div>';
      let pronto = false, t;
      pAttiva(el, { copia: () => apriPaginaImp('copia') });
      $('i-cancella').onclick = async () => {
        // Due tocchi: al primo si riempie di rosso e chiede conferma; dopo 4 secondi torna com'era
        if (!pronto) { pronto = true; $('i-cancella').classList.add('pronto'); $('i-cancella').textContent = 'Tocca di nuovo per eliminare tutto'; t = setTimeout(() => { pronto = false; if ($('i-cancella')) disegnaImpostazioni(); }, 4000); return; }
        clearTimeout(t);
        $('i-cancella').disabled = true; $('i-cancella').textContent = 'Elimino…';
        await ricominciaDaZero();
      };
    } },
  ]],
  ['Aiuto', [
    // (17/12 sera) Le tre cose di "Come si usa" sono righe che fanno subito la cosa
    { id: 'manuale', nome: 'Guida completa', valore: () => '', azione: () => apriManuale() },   // (5/12) il manuale
    { id: 'tutorial', nome: 'Rivedi la guida iniziale', valore: () => '', azione: () => { rigaAperta = null; tornaAlCalendario(); setTimeout(avviaGuida, 250); } },
    { id: 'home', nome: 'Metti l’app nella schermata Home', valore: () => '', nascosta: () => appInstallata(), azione: () => mettiInHome() },
    // (7/12) Segnala un problema: il corpo è in 22-segnala.js
    { id: 'contatti', nome: 'Segnala un problema', valore: () => '' /* (30/12) "2 errori annotati" a chi usa l'app non dice niente: il conto resta dentro la pagina */, corpo: el => disegnaSegnala(el) },
    // (11/12) Detto com'è davvero, col piccolo server. (17/12 sera) A righe: cosa, e in grigio dove va.
    // (24/12 notte) Con l'account non è più "solo sul telefono": chi è entrato ha online la copia e i dati dell'account. Chi non è entrato no.
    { id: 'privacy', nome: 'Privacy', valore: () => '', corpo: el => {
      const riga = (nome, sotto) => pRigaDue({ nome, sotto, apre: false });
      el.innerHTML = '<div class="p-pagina">' + pGruppo('', (dentro()
            ? riga('Clienti, lavori e soldi', 'Stanno su questo telefono. Online sale una copia di sicurezza, legata al tuo account: serve a ritrovarli se cambi telefono. Niente pubblicità')
              + riga('Il tuo account', 'Email e nome di Google. Dal Profilo: nome dell’attività, telefono e città. Che telefono usi e il tuo piano. Servono a riconoscerti e per l’abbonamento')
            : riga('Clienti, lavori e soldi', 'Solo su questo telefono, finché non entri con Google. Niente pubblicità'))
          + riga('Le frasi a Parla e i preventivi', 'Passano da un piccolo server per essere capite dall’assistente (Claude). Non vengono salvate')
          + riga('I conteggi', 'Quante volte usi i tasti, i primi passi, la versione e gli errori dell’app. Mai nomi, cifre o testi')
          + riga('Le notifiche', 'Il server sa solo a che ora svegliare il telefono, non cosa c’è scritto'))
        + (typeof aiutaFrasi === 'function' && aiutaFrasi() ? pNota('Hai acceso "Mi aiuti a migliorare l’assistente": le tue frasi, con quello che ha capito, restano sul server 60 giorni e le leggiamo solo noi di Dimmelo.') : '')
        + pNota('Se usi "Segnala un problema", quello che scrivi arriva anche sul server.')
        + (dentro() ? pNota('Vuoi togliere tutto quello che c’è online? Impostazioni › Account › Elimina account e dati online. I dati sul telefono restano.') : '')
        + pLink('Cosa esce dal telefono, nel dettaglio', 'id="i-privacy-guida"')
        + pNota('Informativa completa e termini: presto disponibili.') + '</div>';
      $('i-privacy-guida').onclick = () => apriManuale('inizio-dati');
    } },
    // (7/12) La versione e il tasto "Aggiorna app" (prima erano in una striscia rossa sopra il calendario)
    { id: 'info', nome: 'Versione dell\'app', valore: () => versioneApp() || '', corpo: el => {
      el.innerHTML = '<div class="p-pagina">'
        + `<div class="p-riga"><span class="nome">Versione</span><span class="valore">${versioneApp() || '—'}</span></div><div class="p-riga"><span class="nome">Meteo</span><span class="valore">MET Norway, CC BY 4.0</span></div>`
        + pTasto('Aggiorna app', { tipo: 'bordo', attr: 'id="i-aggiorna"' })
        + pNota('L’app si aggiorna da sola. Se una novità non compare, tocca qui: scarica l’ultima versione e si riapre. I tuoi dati restano.') + '</div>';
      $('i-aggiorna').onclick = aggiornaApp;
    } },
  ]],
];
