// 03d-frase-dettata-e-conferme.js — La frase dettata letta senza assistente e le Conferme (le carte da confermare dopo aver parlato).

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
// (19/12) La frase che hai detto, piccola, sotto il titolo della carta: così capisci da dove viene
const dettoCarta = item => item.detto ? `<div class="inbox-card-detto">«${sicuro(item.detto)}»</div>` : '';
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
  const SVG_EDIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15">${ICONE['modifica']}</svg>`;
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
            <div class="inbox-card-testa">${sicuro(item.testa)}</div>${dettoCarta(item)}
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
          <div class="inbox-card-testa">${sicuro(item.testa)}</div>${dettoCarta(item)}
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
            <div class="inbox-card-testa">${sicuro(item.testa)}</div>${dettoCarta(item)}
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
        <div class="inbox-card-testa">${sicuro(item.testa)}</div>${dettoCarta(item)}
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
  tipo = TIPI[0]; durata = durataSolita; colore = ''; ripeti = 'no'; ripetiFino = ''; ora = ''; oraFineFoglio = ''; costiFoglio = []; conChiFoglio = null; piuGiorniFoglio = false;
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
      $('ripr-conferma-btn').textContent = `Sposta a ${gg}`;   // (19/12) prima diceva "Conferma"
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
  // (16/12) Per migliorare l'assistente: la frase da cui veniva è stata confermata o scartata
  if (v && v.fraseId && typeof esitoFrase === 'function') esitoFrase(v.fraseId, esito === 'ok' ? 'confermata' : 'scartata');
  if (typeof contaTocco === 'function') contaTocco(esito === 'ok' ? 'conferma:ok' : 'conferma:scartata');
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
    if (!html) html = `<p class="av-vuoto cf-vuoto">${CF_SEGNO}<span><b>Tutto confermato</b><small>Qui arriva quello che dici a voce, da controllare prima di salvarlo.</small></span></p>`;   // (18/12) come gli Avvisi vuoti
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
    footer.innerHTML = `<button class="inbox-vedi-btn" onclick="apriStorico('${key}')">Vedi storico <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">${ICONE['avanti']}</svg></button>`;
  }
  $('ai-inbox').hidden = false;
  document.body.classList.add('bloccato');
}

function chiudiInbox() { $('ai-inbox').hidden = true; document.body.classList.remove('bloccato'); }

// Il "+" dell'inbox: cosa fa in ogni categoria. Da "tutte" si sceglie prima la categoria e poi fa la stessa cosa.
// Una voce nuova si apre già con il pannello da compilare.
const INBOX_AGGIUNGI = {
  cliente: { nome: 'Nuovo lavoro', emoji: '👤', spiega: 'Cliente, giorno e prezzo', fai: () => { _ritornaInboxKey = null; chiudiInbox(); apriFoglio(); } }, // (12/12, scelta del titolare) dopo il nuovo lavoro si torna al calendario, mai più a Conferme (prima si riapriva, anche vuota)
  nota:    { nome: 'Nota',         emoji: '📝', spiega: 'Da ricordare, o per un cliente o un giorno', fai: () => apriNuovaNota() },
  // (9/12, proposta B di prove/doppioni.html) Due cose diverse con due nomi: della ditta (finestra dei Conti) o di un lavoro (i suoi Costi)
  spesa:   { nome: 'Spesa dell\'attività', emoji: '🧾', spiega: 'Benzina, attrezzi, assicurazione', fai: () => apriSpesa(null) },
  costo:   { nome: 'Costo di un lavoro',   emoji: '🧾', spiega: 'Terra, piante, personale', vuoto: 'Nessun lavoro', attivo: () => lavoriPerCosto().length > 0,
             fai: () => apriSceltaCosto() },
};
