// ======== GUIDA DELLA PRIMA VOLTA (5/12, decisa con Ale: prove/tutorial.html) ========
// 1. Visita guidata: lo schermo si scurisce, resta acceso solo quello di cui si parla, un fumetto spiega.
//    Parla → le pagine della barra → il calendario (con un lavoro d'esempio finto) → avvisi e tasti di gestione.
// 2. "Raccontami di te": nome dell'attività, giorni e vista del calendario, paese dove lavori.
// 3. Da dove cominci: prova il microfono (accompagnato fino al lavoro nel calendario, o alle Conferme se manca qualcosa) o metti i clienti.
// Parte da sola solo con l'app vuota; si rivede da Impostazioni → Come si usa → Rivedi la guida.
// Fuori dalla guida: il permesso delle notifiche si chiede al primo lavoro confermato per domani.
// Lo stato (GUIDA) sta in 09 e si salva con le impostazioni del lavoro (05).

const VELO = 'rgba(0,0,0,.74)';
let _guidaPasso = -1, _guidaGiro = null, _guidaRidisegna = null;

// ---------- Il velo con i buchi di luce ----------
function guidaVelo() {
  let el = $('guida');
  if (!el) {
    el = document.createElement('div'); el.id = 'guida'; el.hidden = true;
    el.innerHTML = '<svg class="guida-svg" aria-hidden="true"></svg><div class="guida-fumetto" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(el);
  }
  return el;
}
// Una luce = un selettore, o { sel: [selettori], forma: 'cerchio' }: più selettori si uniscono in un solo riquadro.
// Ogni elemento si misura insieme a quello che ha dentro (il cerchio di Parla esce sopra il suo tasto).
function misura(e) {
  if (e.offsetParent === null) return null;
  let r = e.getBoundingClientRect();
  let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
  for (const f of e.querySelectorAll('*')) { const q = f.getBoundingClientRect(); if (!q.width || !q.height) continue; x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); }
  return x1 > x0 && y1 > y0 ? { left: x0, top: y0, right: x1, bottom: y1, width: x1 - x0, height: y1 - y0 } : null;
}
function rettangoli(luci) {
  const out = [];
  for (const l of luci) {
    const sel = typeof l === 'string' ? [l] : l.sel;
    const r = sel.flatMap(s => [...document.querySelectorAll(s)]).map(misura).filter(Boolean);
    if (!r.length) continue;
    const u = { left: Math.min(...r.map(x => x.left)), top: Math.min(...r.map(x => x.top)), right: Math.max(...r.map(x => x.right)), bottom: Math.max(...r.map(x => x.bottom)) };
    out.push({ ...u, width: u.right - u.left, height: u.bottom - u.top, forma: typeof l === 'string' ? '' : l.forma || '' });
  }
  return out;
}
// opz: { luci, html, azioni, attivo (si può toccare quello che c'è sotto: solo nella prova del microfono), numeri (selettore: pallini 1-2-3 sopra) }
// Negli altri passi si toccano solo i tasti del fumetto: il resto dello schermo è fermo.
function mostraLuce(opz) {
  const el = guidaVelo(), svg = el.querySelector('svg'), fum = el.querySelector('.guida-fumetto');
  const disegna = () => {
    const W = innerWidth, H = innerHeight, m = 6, b = 4;   // m: aria intorno, b: distanza minima dai bordi dello schermo
    // i riquadri, tenuti dentro lo schermo
    const r = rettangoli(opz.luci || []).map(x => {
      if (x.forma === 'cerchio') { const cx = (x.left + x.right) / 2, cy = (x.top + x.bottom) / 2, rr = Math.max(x.width, x.height) / 2 + m; return { ...x, cx, cy, rr, top: cy - rr, bottom: cy + rr }; }
      const l = Math.max(b, x.left - m), t = Math.max(b, x.top - m), rg = Math.min(W - b, x.right + m), bt = Math.min(H - b, x.bottom + m);
      return { ...x, l, t, w: rg - l, h: bt - t, top: t, bottom: bt };
    });
    const forma = (x, extra) => x.forma === 'cerchio' ? `<circle cx="${x.cx}" cy="${x.cy}" r="${x.rr}" ${extra}/>` : `<rect x="${x.l}" y="${x.t}" width="${x.w}" height="${x.h}" rx="16" ${extra}/>`;
    const numeri = opz.numeri ? [...document.querySelectorAll(opz.numeri)].map(misura).filter(Boolean).map((x, i) => {
      const cx = Math.min(W - 14, x.left + x.width / 2 + 16), cy = Math.max(14, x.top + 8);
      return `<circle cx="${cx}" cy="${cy}" r="10" fill="var(--foglia)"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sul-foglia)">${i + 1}</text>`;
    }).join('') : '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = `<defs><mask id="guida-maschera"><rect width="${W}" height="${H}" fill="#fff"/>${r.map(x => forma(x, 'fill="#000"')).join('')}</mask></defs>
      <rect width="${W}" height="${H}" fill="${VELO}" mask="url(#guida-maschera)"/>${r.map(x => forma(x, 'fill="none" stroke="var(--foglia)" stroke-width="3"')).join('')}${numeri}`;
    // Il fumetto va dove c'è più spazio: sopra o sotto le luci (al centro se non ci sono luci)
    fum.innerHTML = opz.html;
    fum.style.top = fum.style.bottom = ''; fum.classList.remove('su', 'giu', 'centro');
    if (!r.length) { fum.classList.add('centro'); }
    else {
      const alto = Math.min(...r.map(x => x.top)), basso = Math.max(...r.map(x => x.bottom));
      const cx = (Math.min(...r.map(x => x.left)) + Math.max(...r.map(x => x.right))) / 2;
      if (H - basso >= alto) { fum.style.top = (basso + 14) + 'px'; fum.classList.add('su'); }
      else { fum.style.bottom = (H - alto + 14) + 'px'; fum.classList.add('giu'); }
      let fr = fum.getBoundingClientRect();
      // mai fuori dallo schermo: se non c'è posto, si appoggia al bordo (e perde la punta)
      if (fr.top < 8) { fum.style.bottom = ''; fum.style.top = '8px'; fum.classList.remove('su', 'giu'); }
      else if (fr.bottom > H - 8) { fum.style.top = ''; fum.style.bottom = '8px'; fum.classList.remove('su', 'giu'); }
      fr = fum.getBoundingClientRect();
      fum.style.setProperty('--punta', Math.max(24, Math.min(fr.width - 24, cx - fr.left)) + 'px');
    }
    fum.querySelectorAll('[data-g]').forEach(bt => { bt.onclick = e => { e.stopPropagation(); vibra(); (opz.azioni || {})[bt.dataset.g]?.(); }; });
  };
  el.classList.toggle('attivo', !!opz.attivo);
  el.onclick = e => { if (!opz.attivo) { e.preventDefault(); e.stopPropagation(); } };   // fuori dal fumetto non succede niente
  el.hidden = false; document.body.classList.add('in-guida');
  disegna();
  fum.classList.remove('entra'); void fum.offsetWidth; fum.classList.add('entra');   // il fumetto entra a ogni passo
  _guidaRidisegna = disegna;
}
function nascondiLuce() {
  const el = $('guida'); if (el) el.hidden = true;
  document.body.classList.remove('in-guida');
  _guidaRidisegna = null;
}
addEventListener('resize', () => _guidaRidisegna && _guidaRidisegna());
addEventListener('scroll', () => _guidaRidisegna && _guidaRidisegna(), { passive: true });

// Fumetto: barra di avanzamento, titolo, poche parole; "Salta" piccolo in alto, "Indietro" e "Avanti" in basso
const FRECCIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['avanti'] + '</svg>';
// Le lineette contano tutta la guida: 5 passi di visita + 4 fogli di "Raccontami di te". Fatte arancio, da fare grigie.
// (1/1, controllo generale) erano "di 8" con due passi tutti e due "3 di 8" (il calendario e la carta del lavoro): ora ognuno ha il suo numero
const PASSI_TOTALI = 9;
const lineette = (fatti, cls) => `<span class="${cls}" role="img" aria-label="Passo ${fatti} di ${PASSI_TOTALI}">${Array.from({ length: PASSI_TOTALI }, (_, i) => `<i class="${i < fatti ? 'si' : ''}"></i>`).join('')}</span><span class="gf-conta">${fatti} di ${PASSI_TOTALI}</span>`;
const fumetto = ({ passo, titolo, testo, avanti = 'Avanti', salta = true, altri = '', indietro = false }) => `
  ${passo || salta ? `<div class="gf-testa">${passo ? lineette(passo, 'gf-barra') : '<span></span>'}${salta ? '<button type="button" class="gf-x" data-g="salta">Salta</button>' : ''}</div>` : ''}
  ${titolo ? `<h4>${titolo}</h4>` : ''}<div class="gf-testo">${testo}</div>
  <div class="gf-piede">${indietro ? '<button type="button" class="gf-indietro" data-g="indietro">Indietro</button>' : '<span></span>'}<span class="gf-destra">${altri}${avanti ? `<button type="button" class="gf-avanti" data-g="avanti">${avanti}${FRECCIA}</button>` : ''}</span></div>`;
const riga = (segno, nome, cosa) => `<li><span class="gf-n">${segno}</span><span><b>${nome}</b> ${cosa}</span></li>`;

// ---------- Parte 1: la visita guidata ----------
const PASSI_GUIDA = [
  { luci: [{ sel: ['#ai-mic svg'], forma: 'cerchio' }], titolo: 'Parla', testo: '<p><b>Tocca</b> e di\' cosa hai fatto o devi fare: scrivo io.</p><p class="gf-nota">Preferisci scrivere? <b>Tienilo premuto</b>.</p>' },
  // due riquadri puliti (a sinistra e a destra di Parla), con i numeri sopra le icone
  { luci: [{ sel: ['.barra button[data-vista="calendario"]', '.barra button[data-vista="clienti"]'] }, { sel: ['.barra button[data-vista="conti"]', '.barra button[data-vista="preventivi"]'] }],
    numeri: '.barra button[data-vista]', titolo: 'Le tue pagine', testo: `<ul class="gf-righe">
      ${riga(1, 'Calendario', 'i tuoi lavori')}${riga(2, 'Clienti', 'chi ti deve soldi')}${riga(3, 'Conti', 'quanto guadagni')}${riga(4, 'Preventivi', 'fatti a voce')}</ul>` },
  // il passo 3 è in due tempi (il calendario, poi la carta del lavoro): insieme non stanno nello schermo
  { luci: ['#vista-calendario .calendario'], titolo: 'Il calendario', testo: '<p>Il cuore dell\'app. Quando un giorno ha dei lavori compare un <b>puntino</b>: tocca il giorno per vederli. In alto a destra: l\'<b>omino</b> (tu e il tuo lavoro) e l\'<b>ingranaggio</b> (le impostazioni e questa guida).</p>' },
  { luci: ['#agenda .guida-esempio'], titolo: 'Ogni lavoro', prima: () => mettiEsempio(), testo: `<ul class="gf-righe">
      ${riga('➜', 'Vai', 'ti porta lì')}${riga('▶', 'Inizia', 'conta le ore')}${riga('✓', 'Fatto', 'lavoro finito, da farsi pagare')}</ul>` },
  { luci: ['#av-btn', '#vista-calendario .ai-ic-row'], titolo: 'Da sistemare', prima: () => mostraAvvisoFinto(), avanti: 'Ho capito', testo: `<ul class="gf-righe">
      ${riga('!', 'Avvisi', 'cosa c\'è da fare')}${riga('✓', 'Conferme', 'le cose da controllare')}${riga('✎', 'Note', 'appunti veloci')}${riga('+', 'Nuovo', 'aggiungi a mano')}</ul>` },
];

function avviaGuida() {
  if (!ARCHIVIO.pronto()) return;
  // si parte dal calendario, in cima, senza niente aperto sopra
  document.querySelector('.barra button[data-vista="calendario"]')?.click();
  document.querySelectorAll('.foglio-sfondo:not([hidden])').forEach(x => { x.hidden = true; });
  document.body.classList.remove('bloccato');
  window.scrollTo(0, 0);
  _guidaPasso = -1; guidaAvanti();
}
function guidaAvanti() {
  _guidaPasso++;
  if (_guidaPasso >= PASSI_GUIDA.length) { pulisciVisita(); nascondiLuce(); return apriRaccontami(); }
  const p = PASSI_GUIDA[_guidaPasso];
  pulisciVisita();   // via l'esempio o l'avviso del passo prima (anche tornando indietro)
  if (p.prima) p.prima();
  // in vista, e mai sotto la barra in basso (il cerchio di Parla sporge di più di 30 pixel)
  const dentroBarra = p.luci.some(l => (typeof l === 'string' ? [l] : l.sel).some(s => s.includes('.barra') || s.includes('#ai-mic')));
  if (!dentroBarra) {
    const r = rettangoli(p.luci)[0], limite = (document.querySelector('.barra')?.getBoundingClientRect().top || innerHeight) - 48;
    if (r && r.bottom > limite) window.scrollBy(0, r.bottom - limite);
    else if (r && r.top < 70) window.scrollBy(0, r.top - 90);
  }
  setTimeout(() => mostraLuce({ luci: p.luci, numeri: p.numeri,
    html: fumetto({ passo: _guidaPasso + 1, titolo: p.titolo, testo: p.testo, avanti: p.avanti || 'Avanti', indietro: _guidaPasso > 0 }),
    azioni: { avanti: guidaAvanti, salta: saltaGuida, indietro: () => { _guidaPasso -= 2; guidaAvanti(); } } }), 120);
}
function saltaGuida() {
  pulisciVisita(); nascondiLuce(); fermaGiro();
  GUIDA.vista = true; dbSalva(); disegnaAvvisiHome();
  avvisa('La ritrovi in Impostazioni › Aiuto');
}
// Il lavoro d'esempio del passo 3: solo disegnato, mai salvato
const NOME_ESEMPIO = 'Esempio · Rossi';
function mettiEsempio() {
  if (document.querySelector('#agenda .guida-esempio')) return;
  const cera = NOME_ESEMPIO in extra;
  const html = cartaLavoro({ id: 'guida-esempio', nome: NOME_ESEMPIO, data: tra(0), ora: '09:00', fatto: false, prezzo: 60, cosa: 'Taglio erba', dove: 'via Roma 12' });
  if (!cera) delete extra[NOME_ESEMPIO];
  const box = document.createElement('div'); box.className = 'guida-esempio'; box.innerHTML = html;
  $('agenda').prepend(box);
}
function togliEsempio() { document.querySelectorAll('.guida-esempio').forEach(x => x.remove()); }
let _avvisoVero = null;
function mostraAvvisoFinto() {
  const b = $('av-btn'); if (!b) return;
  _avvisoVero = { hidden: b.hidden, testo: $('av-testo').innerHTML };
  b.hidden = false; $('av-testo').innerHTML = '<b>Esempio:</b> 2 clienti devono pagare · 1 da segnare';
}
function pulisciVisita() {
  togliEsempio();
  if (_avvisoVero) { $('av-btn').hidden = _avvisoVero.hidden; $('av-testo').innerHTML = _avvisoVero.testo; _avvisoVero = null; }
}

// ---------- Parte 2: Raccontami di te (5/12, seconda versione) ----------
// 1. La tua attività: nome (l'unico obbligatorio), indirizzo, telefono, email
// 2. Dove e quando lavori: paese (per il navigatore) e giorni di lavoro
// 3. Chi ti deve soldi: dopo quanti giorni il messaggio e dopo quanti la telefonata
// 4. Il tuo stile: vista del calendario e colore dell'app (si vede subito)
// poi "Tutto pronto": da dove cominci.
const FOGLI_TE = 4;
let _teFoglio = 0, _teScelta = null;
function apriRaccontami() {
  let el = $('guida-te');
  if (!el) { el = document.createElement('div'); el.id = 'guida-te'; el.className = 'foglio-sfondo'; document.body.appendChild(el); }
  _teFoglio = 0; _teScelta = null;
  // il foglio si crea una volta: dentro cambia solo il contenuto (se no a ogni tocco rifà l'animazione di salita)
  el.innerHTML = '<div class="foglio guida-foglio" role="dialog" aria-modal="true" aria-label="Raccontami di te"></div>';
  el.hidden = false; document.body.classList.add('bloccato');
  disegnaRaccontami();
}
function chiudiRaccontami() { const el = $('guida-te'); if (el) el.hidden = true; document.body.classList.remove('bloccato'); }
const VISTE_GUIDA = { mensile: ['Mensile', '<i></i>'.repeat(3) + '<i class="o"></i>' + '<i></i>'.repeat(6), 'gm-mese'], 'per-settimane': ['Con i nomi', '<i></i><i></i><i></i>', 'gm-sett'], rotella: ['Rotella', '<i></i><i></i><i class="o"></i><i></i><i></i>', 'gm-rot'], agenda: ['Agenda', '<i></i><i></i><i></i><i></i>', 'gm-ag'] };
const ICONE_TE = [
  '<path d="M4 21V9l8-6 8 6v12"/><path d="M9 21v-6h6v6"/>',
  '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>',
  '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 004-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
];
const campoTe = (id, etichetta, valore, extra = '') => `<label class="campo"><span>${etichetta}</span><input class="imp-input" id="${id}" value="${sicuro(valore || '')}" ${extra}></label>`;
// Esempio concreto per le soglie: un lavoro finito il 1° del mese
function esempioSoglie() {
  const d = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1), piu = n => { const x = new Date(d); x.setDate(x.getDate() + n); return fmtData.format(x); };
  return `Lavoro finito il ${fmtData.format(d)}: 1° messaggio il <b>${piu(soglie.arancio)}</b>, 2° il <b>${piu(sogliaSecondo())}</b>, telefonata il <b>${piu(soglie.rosso)}</b>.`;
}
function disegnaRaccontami() {
  const el = $('guida-te'), finale = _teFoglio >= FOGLI_TE;
  const testa = finale ? '' : `<div class="gt-alto">
      ${_teFoglio > 0 ? '<button type="button" class="gt-indietro" id="gt-indietro" aria-label="Indietro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONE['indietro'] + '</svg></button>' : '<span class="gt-indietro vuoto"></span>'}
      <span class="gt-linee">${lineette(PASSI_GUIDA.length + _teFoglio + 1, 'gt-segmenti')}</span>
      ${_teFoglio > 0 ? '<button type="button" class="gt-salta" id="gt-salta">Salta</button>' : '<span class="gt-salta vuoto"></span>'}</div>
    <span class="gt-icona"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE_TE[_teFoglio]}</svg></span>`;
  let corpo = '', avantiOk = true;
  if (_teFoglio === 0) {
    avantiOk = !!(datiAttivita.nome || '').trim();
    corpo = `<h2 class="gt-tit">La tua attività</h2>
      <p class="gt-spiega">Va sui preventivi e nei messaggi ai clienti.</p>
      ${campoTe('gt-nome', 'Nome <em>· serve</em>', datiAttivita.nome, 'placeholder="Es. Il Giardino di Marco" autocapitalize="words" enterkeyhint="next"')}
      ${campoTe('gt-indirizzo', 'Indirizzo', datiAttivita.indirizzo, 'placeholder="Es. Via Roma 12, Conegliano" autocapitalize="words" enterkeyhint="next"')}
      ${campoTe('gt-tel', 'Telefono', datiAttivita.telefono, 'type="tel" inputmode="tel" placeholder="333 1234567" enterkeyhint="next"')}
      ${campoTe('gt-email', 'Email', datiAttivita.email, 'type="email" inputmode="email" placeholder="nome@email.it" autocapitalize="off" enterkeyhint="done"')}`;   // (9/12) email sotto il telefono: affiancata non si leggeva per intero
  } else if (_teFoglio === 1) {
    corpo = `<h2 class="gt-tit">Dove e quando lavori</h2>
      <p class="gt-spiega">Il paese serve al navigatore: se dici "via Roma 12", sa dove andare.</p>
      <label class="campo"><span>Paese dove lavori di solito</span><input class="imp-input" id="gt-paese" value="${sicuro(_teScelta ? _teScelta.nome : zonaScelta ? zonaMeteo.nome : '')}" placeholder="Es. Conegliano" autocomplete="off" autocapitalize="words" enterkeyhint="done"></label>
      <div class="zona-risultati" id="gt-risultati" hidden></div>
      ${_teScelta ? `<div class="zona-ok">✓ <b>${sicuro(_teScelta.nome)}</b>${_teScelta.dettaglio ? ` (${sicuro(_teScelta.dettaglio)})` : ''}</div>` : ''}
      <div class="gt-sotto">Giorni di lavoro</div>
      <div class="gt-giorni">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((g, i) => `<button type="button" class="${giorniLavoro[i] ? 'si' : ''}" data-gi="${i}" aria-pressed="${giorniLavoro[i]}" aria-label="${NOMI_GIORNI[i]}">${g}</button>`).join('')}</div>`;
  } else if (_teFoglio === 2) {
    const riga = (k, colore, testo, sotto) => `<div class="gt-soglia">
        <span class="gt-pallino ${colore}"></span><span class="gt-soglia-testo"><b>${testo}</b><small>${sotto}</small></span>
        <span class="gt-passi"><button type="button" data-k="${k}" data-d="-1" aria-label="Meno">−</button><b>${k === 'secondo' ? sogliaSecondo() : soglie[k]}<small>giorni</small></b><button type="button" data-k="${k}" data-d="1" aria-label="Più">+</button></span></div>`;
    corpo = `<h2 class="gt-tit">Chi ti deve soldi</h2>
      <p class="gt-spiega">Quando un cliente non paga, ti dico io quando sollecitarlo.</p>
      ${riga('arancio', 'arancio', 'Un messaggio', 'su WhatsApp, cortese')}
      ${riga('secondo', 'arancio', 'Un 2° messaggio', 'con una data per pagare')}
      ${riga('rosso', 'rosso', 'Una telefonata', 'per insistere')}
      <p class="gt-esempio">${esempioSoglie()}</p>`;
  } else if (_teFoglio === 3) {
    corpo = `<h2 class="gt-tit">Il tuo stile</h2>
      <p class="gt-spiega">${typeof pianoGratis === 'function' && pianoGratis() ? 'Il calendario lo cambi quando vuoi dalle Impostazioni. Il colore a scelta è in Dimmelo Pro.' : 'Lo cambi quando vuoi dalle Impostazioni (l’ingranaggio in alto).'}</p>
      <div class="gt-sotto">Il calendario</div>
      <div class="gt-viste">${Object.entries(VISTE_GUIDA).map(([k, [n, m, c]]) => `<button type="button" class="gt-vista${templateCalendario === k ? ' si' : ''}" data-v="${k}" aria-pressed="${templateCalendario === k}"><span class="gt-mini ${c}">${m}</span>${n}</button>`).join('')}</div>
      <div class="gt-sotto">Il colore</div>
      <div class="gt-colori">${Object.entries(ACCENTI).map(([k, [n, h, sat, luce = 45]]) => `<button type="button" class="${k === accento ? 'si' : ''}" data-c="${k}" aria-pressed="${k === accento}" style="--c:hsl(${h} ${sat}% ${Math.max(luce, 42)}%)"><i></i>${n}</button>`).join('')}</div>`;
  } else {
    corpo = `<div class="gt-fine"><span class="gt-icona grande"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['ok']}</svg></span>
      <h2 class="gt-tit">Tutto pronto!</h2>
      <p class="gt-spiega">Da dove vuoi cominciare? Puoi fare tutte e due le cose.</p>
      <button type="button" class="gt-scelta prima" id="gt-mic"><span class="gt-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONE['microfono']}</svg></span><span><b>Prova il microfono</b><small>Ti do una frase da dire</small></span></button>
      <button type="button" class="gt-scelta" id="gt-clienti"><span class="gt-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONE['persone']}</svg></span><span><b>Metti i tuoi clienti</b><small>Dalla rubrica, e chi ti deve già dei soldi</small></span></button>
      ${appInstallata() ? '' : `<button type="button" class="gt-home dopo" id="gt-home"><span class="gt-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONE['cellulare']}</svg></span><span><b>Mettila nella schermata Home</b><small>Si apre come un'app, e le notifiche arrivano</small></span><em>Aggiungi</em></button>`}</div>`;
  }
  const piede = finale ? '<button type="button" class="gt-dopo" id="gt-tardi">Più tardi</button>'
    : `<button type="button" class="salva" id="gt-avanti"${avantiOk ? '' : ' disabled'}>${_teFoglio === FOGLI_TE - 1 ? 'Fatto' : 'Avanti'}</button>`;
  el.querySelector('.guida-foglio').innerHTML = `<div class="f-corpo gutter">${testa}${corpo}</div><div class="gt-piede gutter">${piede}</div>`;
  collegaRaccontami();
}
function collegaRaccontami() {
  const el = $('guida-te');
  const vai = n => { salvaFoglioTe(); _teFoglio = n; vibra(); disegnaRaccontami(); el.querySelector('.f-corpo').scrollTop = 0; };
  if ($('gt-avanti')) $('gt-avanti').onclick = () => vai(_teFoglio + 1);
  if ($('gt-indietro')) $('gt-indietro').onclick = () => vai(_teFoglio - 1);
  if ($('gt-salta')) $('gt-salta').onclick = () => vai(FOGLI_TE);
  // foglio 1: il nome accende "Avanti"; Invio passa al campo dopo
  if ($('gt-nome')) {
    $('gt-nome').oninput = () => { $('gt-avanti').disabled = !$('gt-nome').value.trim(); };
    const campi = ['gt-nome', 'gt-indirizzo', 'gt-tel', 'gt-email'];
    campi.forEach((id, i) => { $(id).onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); if (campi[i + 1]) $(campi[i + 1]).focus(); else if (!$('gt-avanti').disabled) $('gt-avanti').click(); }; });
    if (!$('gt-nome').value) setTimeout(() => $('gt-nome')?.focus(), 350);
  }
  el.querySelectorAll('[data-gi]').forEach(b => { b.onclick = () => { const i = +b.dataset.gi; giorniLavoro[i] = !giorniLavoro[i]; if (!giorniLavoro.some(Boolean)) giorniLavoro[i] = true; vibra(); b.classList.toggle('si', giorniLavoro[i]); b.setAttribute('aria-pressed', giorniLavoro[i]); }; });
  el.querySelectorAll('.gt-passi button').forEach(b => {
    b.onclick = () => {
      // (16/12) anche il 2° messaggio: ogni passo dopo quello prima
      const k = b.dataset.k, v = (k === 'secondo' ? sogliaSecondo() : soglie[k]) + +b.dataset.d, s = { ...soglie, secondo: sogliaSecondo(), [k]: v };
      if (v < 1 || v > 180 || !(s.arancio < s.secondo && s.secondo < s.rosso)) return;
      Object.assign(soglie, s); vibra(); disegnaRaccontami();
    };
  });
  el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { templateCalendario = b.dataset.v; tornaAnno = false; vibra(); disegnaRaccontami(); }; });
  el.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { if (typeof fermaColore === 'function' && fermaColore()) return; accento = b.dataset.c; applicaAccento(); ricordaAspetto(); vibra(); disegnaRaccontami(); }; });
  if ($('gt-paese')) collegaPaeseGuida();
  if ($('gt-mic')) $('gt-mic').onclick = () => { finisciGuida(); provaMicrofono(); };
  if ($('gt-clienti')) $('gt-clienti').onclick = () => { finisciGuida(); clientiDallaGuida(); };
  if ($('gt-home')) $('gt-home').onclick = mettiInHome;
  if ($('gt-tardi')) $('gt-tardi').onclick = () => { finisciGuida(); avvisa('La guida la ritrovi in Impostazioni › Aiuto'); };
}
function salvaFoglioTe() {
  if (_teFoglio === 0 && $('gt-nome')) {
    const v = id => $(id).value.trim();
    if (v('gt-nome')) datiAttivita.nome = v('gt-nome');
    datiAttivita.indirizzo = v('gt-indirizzo'); datiAttivita.telefono = v('gt-tel'); datiAttivita.email = v('gt-email');
  }
  if (_teFoglio === 1 && _teScelta && !(zonaScelta && zonaMeteo.nome === _teScelta.nome)) impostaZona(_teScelta);
  dbSalva();
}
function collegaPaeseGuida() {
  const inp = $('gt-paese'), box = $('gt-risultati');
  let trovati = [], timer = null, giro = 0;
  const mostra = h => { box.hidden = !h; box.innerHTML = h || ''; };
  inp.oninput = () => {
    clearTimeout(timer);
    const t = inp.value.trim();
    if (t.length < 3) { trovati = []; return mostra(''); }
    timer = setTimeout(async () => {
      const mio = ++giro;
      mostra('<p class="imp-testo">Cerco…</p>');
      try {
        let r = await cercaZonaRapida(t);
        if (!r.length) r = await cercaZona(t);
        if (mio !== giro) return;
        trovati = r;
        if (!r.length) return mostra('<p class="imp-testo">Non trovo questo paese. Scrivilo per intero (es. Conegliano) e controlla come è scritto.</p>');
        mostra(r.map((z, i) => `<button type="button" data-i="${i}"><strong>${sicuro(z.nome)}</strong><small>${sicuro(z.dettaglio)}</small></button>`).join(''));
        box.querySelectorAll('button').forEach(b => { b.onclick = () => { _teScelta = trovati[+b.dataset.i]; vibra(); disegnaRaccontami(); }; });
      } catch (e) { if (mio === giro) mostra('<p class="imp-testo">Serve internet per cercare il paese: puoi farlo dopo dal Profilo (l\'omino in alto), La tua zona.</p>'); }
    }, 300);
  };
  inp.onkeydown = e => { if (e.key === 'Enter' && trovati.length) { _teScelta = trovati[0]; disegnaRaccontami(); } };
}
function finisciGuida() {
  chiudiRaccontami(); GUIDA.vista = true; dbSalva(); tutto();
}

// ---------- Parte 3: prova il microfono, metti i clienti ----------
function fermaGiro() { clearInterval(_guidaGiro); _guidaGiro = null; }
// Fumetto al centro con due scelte (dopo il microfono propone i clienti e viceversa)
function propostaGuida(titolo, testo, si, fai) {
  mostraLuce({ luci: [], html: fumetto({ titolo, testo, salta: false, avanti: si, altri: '<button type="button" class="gf-salta" data-g="no">Più tardi</button>' }),
    azioni: { avanti: () => { nascondiLuce(); fai(); }, no: nascondiLuce } });
}
function clientiDallaGuida() {
  apriInizio();
  fermaGiro();
  _guidaGiro = setInterval(() => {
    if (!$('inizio').hidden) return;
    fermaGiro();
    if (!GUIDA.microfono) propostaGuida('Vuoi provare il microfono?', '<p>Ti do una frase da dire, e vedi dove finisce.</p>', 'Prova', provaMicrofono);
  }, 500);
}
function provaMicrofono() {
  fermaGiro();
  if (!assistenteAttivo()) {
    return propostaGuida('L\'assistente non è ancora attivo', '<p>Per parlare all\'app bisogna entrare con Google (Impostazioni › Account). Intanto puoi mettere i tuoi clienti.</p>', 'Metti i clienti', clientiDallaGuida);
  }
  document.querySelector('.barra button[data-vista="calendario"]')?.click();
  window.scrollTo(0, 0);
  const conferme0 = totaleConferme(), lavori0 = lavori.filter(l => !l.memo).length;
  let fase = 'parla', inboxAperta = false;
  const mostraParla = () => mostraLuce({ luci: [{ sel: ['#ai-mic svg'], forma: 'cerchio' }], attivo: true,
    html: fumetto({ titolo: 'Prova adesso', testo: '<p><b>Tocca Parla</b> e di\':</p><p class="gf-frase">"Lunedì alle 9 taglio erba da Rossi, 60 euro"</p><p>Quando hai finito, fermati: dopo un attimo scrivo io.</p><p class="gf-nota">La prima volta il telefono ti chiede il microfono: tocca <b>Consenti</b>.</p>', salta: false, avanti: '', altri: '<button type="button" class="gf-salta" data-g="basta">Basta così</button>' }),
    azioni: { basta: () => { fermaGiro(); nascondiLuce(); } } });
  const mostraConferme = () => mostraLuce({ luci: ['#ai-tutto'], attivo: true,
    html: fumetto({ titolo: 'È arrivato in Conferme', testo: '<p>Tocca <b>Conferme</b>: controlla quello che ho capito e conferma.</p>', salta: false, avanti: '', altri: '<button type="button" class="gf-salta" data-g="basta">Basta così</button>' }),
    azioni: { basta: () => { fermaGiro(); nascondiLuce(); } } });
  mostraParla();
  _guidaGiro = setInterval(() => {
    // mentre ascolta o prepara la risposta, il velo si toglie di mezzo
    const occupato = !$('mic-box').hidden || (typeof _sagomaN === 'number' && _sagomaN > 0) || ($('ai-sagoma') && !$('ai-sagoma').hidden);
    if (fase === 'parla') {
      // (7/12) col nuovo assistente il lavoro entra subito nel calendario: la prova è già finita
      if (!occupato && lavori.filter(l => !l.memo).length > lavori0) { fineProva(); return; }
      if (totaleConferme() > conferme0) { fase = 'conferme'; mostraConferme(); }
      else if (occupato) $('guida').hidden = true;
      else if ($('guida').hidden) mostraParla();
      return;
    }
    if (fase === 'conferme') {
      const aperta = !$('ai-inbox').hidden, finito = totaleConferme() <= conferme0;
      if (aperta && !finito) { inboxAperta = true; $('guida').hidden = true; return; }
      if (aperta && finito) {   // confermato (o scartato) tutto: chiudo io le Conferme, dopo l'animazione della carta
        fermaGiro(); setTimeout(() => { chiudiInbox(); fineProva(); }, 900); return;
      }
      if (!inboxAperta) return;
      fermaGiro(); fineProva();
    }
  }, 400);
  function fineProva() {
      // inbox chiusa dopo averla aperta: fine della prova
      fermaGiro(); GUIDA.microfono = true; dbSalva();
      const nuovo = lavori.filter(l => !l.memo).length > lavori0;
      const testo = nuovo ? '<p>Il lavoro è nel calendario, a lunedì: tocca quel giorno per vederlo. Quando l\'hai finito tocca <b>Fatto</b> sulla sua carta: da lì il cliente ti deve i soldi.</p>'
        : '<p>Quello che confermi va al posto giusto: lavori nel calendario, pagamenti nei clienti, spese nei conti.</p>';
      // poi le frasi che può dire; se c'è solo il cliente appena detto, propongo la rubrica
      const dopo = clientiConosciuti().length <= 1 ? () => propostaGuida('Ora i tuoi clienti?', '<p>Prendili dalla rubrica, e segna i pagamenti da ricevere.</p>', 'Metti i clienti', clientiDallaGuida) : null;
      mostraLuce({ luci: [], html: fumetto({ titolo: 'Fatto!', testo, salta: false, avanti: 'Cosa posso dire?' }), azioni: { avanti: () => { nascondiLuce(); apriManuale('parla-frasi', dopo); } } });
  }
}

// ---------- Il permesso delle notifiche: al primo lavoro confermato per domani ----------
// Solo per un lavoro vero (non un promemoria) di domani, una volta sola, se il telefono non ha ancora deciso
const vaChiestoPermesso = l => !!l && !l.memo && l.data === tra(1) && !GUIDA.notifiche
  && typeof Notification !== 'undefined' && Notification.permission === 'default' && NOTIFICHE.mattina.attiva;
function forseChiediNotifiche(l) {
  if (!vaChiestoPermesso(l)) return;
  let tentativi = 0;
  const mostra = () => {
    // se la guida sta parlando (es. "Fatto!" dopo la prova del microfono), aspetto che finisca
    if (($('guida') && !$('guida').hidden) || !$('ai-inbox').hidden) { if (++tentativi < 240) setTimeout(mostra, 500); return; }
    let el = $('guida-notifiche');
    if (!el) { el = document.createElement('div'); el.id = 'guida-notifiche'; el.className = 'foglio-sfondo'; document.body.appendChild(el); }
    el.innerHTML = `<div class="gn-carta" role="dialog" aria-modal="true" aria-labelledby="gn-tit">
      <span class="gn-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['notifica']}</svg></span>
      <b id="gn-tit">Te lo ricordo domattina?</b>
      <p>Alle ${oraBella(NOTIFICHE.mattina.ora)} ti scrivo i lavori del giorno, la sera cosa resta da chiudere. Lo cambi quando vuoi da Impostazioni › Notifiche.</p>
      <div class="gn-due"><button type="button" class="secondario" id="gn-no">No grazie</button><button type="button" class="salva" id="gn-si">Sì, avvisami</button></div></div>`;
    el.hidden = false;
    const chiudi = () => { el.hidden = true; GUIDA.notifiche = 'chiesto'; dbSalva(); };
    $('gn-no').onclick = chiudi;
    $('gn-si').onclick = async () => {
      chiudi();
      const p = await Notification.requestPermission();
      if (p === 'granted' && typeof preparaNotificheTraPoco === 'function') preparaNotificheTraPoco();   // (10/12) le sveglie del server
      avvisa(p === 'granted' ? `Perfetto: domattina alle ${oraBella(NOTIFICHE.mattina.ora)} ti scrivo i lavori` : 'Va bene: le accendi quando vuoi da Impostazioni › Notifiche');
    };
  };
  setTimeout(mostra, 900);
}

// (6/12) "Cosa puoi dire a Parla" non è più un foglio a parte: è l'articolo "Cosa capisce: tutte le frasi" della guida completa

// ---------- Mettere l'app nella schermata Home (5/12) ----------
// Android/Chrome: il telefono ci passa la sua richiesta "Installa" e la usiamo col nostro tasto.
// iPhone (e i browser senza richiesta): due passi da fare a mano, spiegati.
let _installa = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); _installa = e; });
addEventListener('appinstalled', () => { _installa = null; avvisa('Fatto: ora la trovi tra le app del telefono'); if ($('guida-te') && !$('guida-te').hidden) disegnaRaccontami(); });
const appInstallata = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
async function mettiInHome() {
  if (_installa) {
    _installa.prompt();
    const { outcome } = await _installa.userChoice.catch(() => ({}));
    _installa = null;
    if (outcome !== 'accepted') avvisa('Va bene: lo ritrovi in Impostazioni › Aiuto');
    return;
  }
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  let el = $('guida-home');
  if (!el) { el = document.createElement('div'); el.id = 'guida-home'; el.className = 'foglio-sfondo'; document.body.appendChild(el); }
  const passi = iphone
    ? ['Tocca <b>Condividi</b> in basso (il quadrato con la freccia in su)', 'Scorri e tocca <b>Aggiungi alla schermata Home</b>', 'Tocca <b>Aggiungi</b>: da lì apri sempre l\'app dall\'icona']
    : ['Tocca i <b>tre puntini ⋮</b> in alto a destra', 'Tocca <b>Aggiungi a schermata Home</b> (o <b>Installa app</b>)', 'Conferma: da lì apri sempre l\'app dall\'icona'];
  el.innerHTML = `<div class="gn-carta" role="dialog" aria-modal="true" aria-labelledby="gh-tit">
    <span class="gn-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['cellulare']}</svg></span>
    <b id="gh-tit">Metti l'app nella schermata Home</b>
    <ol class="gh-passi">${passi.map(p => `<li>${p}</li>`).join('')}</ol>
    ${iphone ? '<p>Su iPhone serve anche per ricevere le notifiche.</p>' : ''}
    <div class="gn-due"><button type="button" class="salva" id="gh-ok">Ho capito</button></div></div>`;
  el.hidden = false;
  $('gh-ok').onclick = () => { el.hidden = true; };
  el.onclick = e => { if (e.target === el) el.hidden = true; };
}

// (9/12, proposta 1A di prove/apri-con-chrome.html) Primo avvio su Android con un browser senza rubrica (es. Samsung Internet):
// prima di tutto, con l'app ancora vuota, si propone Chrome. "Resto qui lo stesso" fa partire la guida come sempre.
function apriConChromePrima(poi) {
  let el = $('guida-chrome');
  if (!el) { el = document.createElement('div'); el.id = 'guida-chrome'; el.className = 'foglio-sfondo'; document.body.appendChild(el); }
  el.innerHTML = `<div class="gn-carta" role="dialog" aria-modal="true" aria-labelledby="gc-tit">
    <span class="gn-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['attenzione']}</svg></span>
    <b id="gc-tit">Apri l'app con Chrome</b>
    <p>Qui <b class="in-riga-b">la rubrica non si apre</b>. Con Chrome funziona tutto.</p>
    <p>Fallo adesso: i lavori che metti qui restano qui, e in Chrome non li ritrovi.</p>
    <a class="salva gc-chrome" href="${linkChrome()}">Apri con Chrome</a>
    <button type="button" class="gt-dopo" id="gc-resto">Resto qui lo stesso</button></div>`;
  el.hidden = false; document.body.classList.add('bloccato');
  $('gc-resto').onclick = () => { el.hidden = true; document.body.classList.remove('bloccato'); poi(); };
}
// ---------- Partenza: solo la prima volta, con l'app vuota ----------
// (10/12) Non se l'app si è aperta per ripristinare una copia arrivata con Condividi (telefono nuovo: l'app è vuota)
const _apertaPerRipristino = (() => { try { return /[?&]ripristina\b/.test(location.search); } catch (e) { return false; } })();
(function aspettaGuida(n = 0) {
  if (!ARCHIVIO.pronto()) { if (n < 100) setTimeout(() => aspettaGuida(n + 1), 100); return; }
  if (!GUIDA.vista && !lavori.length && !clientiConosciuti().length && !new URLSearchParams(location.search).get('notifica') && !_apertaPerRipristino) {
    // (24/12) Prima si entra, e si guarda se online ci sono già i suoi dati: la guida aspetta il suo turno.
    // Se i dati vengono rimessi l'app si riapre piena, e la guida non parte.
    const parti = () => {
      if (GUIDA.vista || lavori.length) return;
      if (typeof guidaDeveAspettare === 'function' && guidaDeveAspettare()) return setTimeout(parti, 500);
      avviaGuida();
    };   // (18/12) si ricontrolla: nel frattempo può essere stata saltata
    if (serveChrome()) apriConChromePrima(() => setTimeout(parti, 300));
    else setTimeout(parti, 600);
  }
})();
