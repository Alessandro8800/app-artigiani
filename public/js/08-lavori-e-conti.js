// Parte 08 di 11: lavori e conti
// Qui dentro: Dettaglio di un lavoro, lavori ricorrenti, conti (grafici e totali), spese.

// ======== DETTAGLIO LAVORO ========
function eliminaLavoroConAnnulla(l) {
  const idx = lavori.indexOf(l);
  if (idx < 0) return;
  // (1/1, controllo generale) Se il cronometro girava su questo lavoro si ferma con lui (Annulla lo rimette): prima restava acceso
  // e il giorno dopo chiedeva "a che ora hai finito?" di un lavoro che non c'era più.
  const crono = cronometro && cronometro.lavoroId === l.id && cronometro.nome === l.nome ? cronometro : null;
  if (crono) cronometro = null;
  lavoroRimuovi(l);
  chiudiLavoro(); tutto();
  avvisa('Lavoro eliminato', { etichetta: 'Annulla', fai: () => { lavoroReinserisci(l, idx); if (crono && !cronometro) cronometro = crono; tutto(); } });
}
// (7/12) Ore fatte: come la Durata (casella + numeri rapidi su una riga), senza il tasto "ore": il titolo dice già ore. Vuota = come previsto (si vede in grigio).
function htmlOreFatte(l) {
  const v = l.oreVere != null ? l.oreVere : null;
  // (15/12) Ore e minuti in due caselle (6 ore 50 min), non 6,83
  const daOrari = oreDaOrari(l), [h, m] = v != null ? oreMin(v) : ['', ''], [ph, pm] = daOrari != null ? oreMin(daOrari) : ['', ''];   // (16/12) in grigio le ore dagli orari, se ci sono
  return `<div class="durata-picker">
    <div class="ore-min"><label class="pers-campo"><input type="text" id="l-orevere-h" inputmode="numeric" autocomplete="off" placeholder="${ph}" value="${h}" aria-label="Ore"><span>ore</span></label><label class="pers-campo"><input type="text" id="l-orevere-m" inputmode="numeric" autocomplete="off" placeholder="${pm}" value="${v != null ? m : ''}" aria-label="Minuti"><span>min</span></label></div>
    <div class="durata-suggeriti" id="l-orevere-suggeriti">${DURATA_OPZ_SUGGERITI.map(n => `<button type="button" class="chip${v === n ? ' attivo' : ''}" data-v="${n}">${n}</button>`).join('')}</div>
  </div>${l.cronoOre && l.cronoOre !== v ? `<div class="chips piccoli" style="margin-top:8px"><button type="button" class="chip" id="l-orevere-crono">Dal cronometro: ${fmtDurata(l.cronoOre)}</button></div>` : ''}`;
}
function apriLavoro(id, vai) {
  lavoroAperto = lavoroDaId(id);
  if (!lavoroAperto) return;
  if (lavoroAperto.eliminato || clienteEliminato(lavoroAperto.nome)) { lavoroAperto = null; avvisa(FERMO_ELIMINATO); return; }
  // (18/12, collaudo) Un lavoro già fatto si apre col resoconto (fatto, pagato o da incassare, Rimetti da fare)
  // anche dal calendario, non solo dalla scheda del cliente; "Modifica" porta alle righe di sempre
  lavoroModo = vai === 'report' || (!vai && lavoroAperto.fatto && !lavoroAperto.memo) ? 'report' : 'modifica';
  $('l-corpo').innerHTML = '';   // (19/12, collaudo) un altro lavoro si apre con le righe chiuse (prima restava aperta l'ultima)
  disegnaLavoro();
  $('lavoro').hidden = false; document.body.classList.add('bloccato');
  $('l-corpo').scrollTop = 0;
  if (vai === 'costi') { const d = $('l-costi'); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 80); } }
  // (7/12) "Metti prezzo" dagli avvisi: la tendina del prezzo è già aperta (prima servivano altri 2 tocchi)
  if (vai === 'prezzo') { const d = $('l-tendina-prezzo'); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 80); } }
  // (16/12) "Metti le ore" dopo Fatto: Orario aperto, cursore sulle ore
  if (vai === 'ore') { const d = $('l-tendina-durata') || $('l-tendina-orario'); if (d) { d.open = true; setTimeout(() => { $('l-ore-fatte')?.scrollIntoView({ block: 'center' }); $('l-orevere-h')?.focus(); }, 80); } }
}
function chiudiLavoro() {
  lavoroModo = 'modifica';
  $('lavoro').hidden = true;
  if ($('scheda').hidden && $('giorno-panel').hidden) document.body.classList.remove('bloccato'); else if (!$('scheda').hidden) disegnaScheda();
  tutto();
  if (!$('giorno-panel').hidden && typeof _gpGiorno === 'string') apriGiornoPanel(_gpGiorno);   // il giorno sotto, aggiornato
}
// (16/12, scelta del titolare) "Con chi?" nella tendina Orario: solo se lavori con altre persone e ne hai almeno una
// (19/12 sera, scelta del titolare) Qui tutte le persone del Profilo › Chi lavora con te (si cambiano solo lì): il dipendente
// conta nelle ore, il collaboratore diventa la sua voce nei Costi. Si vede dopo aver messo l'orario.
// (16/12, scelta del titolare) tolta la scelta "contano per tutti / le mie": i Conti usano già solo le tue ore
// (19/12 sera, il titolare) Con chi? c'è SOLO se in Profilo › Chi lavora con te hai messo qualcuno, e c'è sempre:
// anche senza orario (scegli chi c'era quando vuoi). Prima i dipendenti (con l'angolino bianco), poi i collaboratori.
// Il conto delle ore si vede solo quando le ore ci sono: inizio e fine, il cronometro finito o le ore fatte.
function htmlConChi(l) {
  const persone = DIPENDENTI.filter(d => d.nome);
  if (!persone.length) return '';
  const ordine = [...persone.filter(eDipendente), ...persone.filter(d => !eDipendente(d))];
  const chi = conChiDi(l), c = n => chi.some(x => normalizza(x) === normalizza(n));
  const o = oreDelLavoro(l), ol = o != null && chi.length ? orePersone(l) : null;
  const daDove = l.oreVere != null ? (l.cronoOre != null && Math.abs(l.oreVere - l.cronoOre) < 0.01 ? 'dal cronometro' : 'scritte da te')
    : l.sessioni && l.sessioni.length ? 'dal cronometro' : 'dall’orario';
  return `<div class="campo" id="l-conchi"><span>Con chi?</span>
    <div class="chips piccoli conchi-chips"><button type="button" class="chip${chi.length ? '' : ' attivo'}" data-conchi="" aria-pressed="${!chi.length}">Solo io</button>${ordine.map(d =>
      `<button type="button" class="chip${c(d.nome) ? ' attivo' : ''}${eDipendente(d) ? ' dip' : ''}" data-conchi="${sicuro(d.nome)}" aria-pressed="${c(d.nome)}"${eDipendente(d) ? ' title="Dipendente"' : ''}>${sicuro(d.nome)}</button>`).join('')}</div>
    ${o != null ? `<div class="ore-conto">
      <div class="ore-riga"><span>Durata del lavoro<small>${daDove}</small></span><b>${fmtDurata(o)}</b></div>
      ${ol != null ? `<div class="ore-riga tutti"><span>Ore di tutti<small>${chi.length + 1} persone</small></span><b>${fmtDurata(ol)}</b></div>` : ''}
    </div>` : ''}   <!-- (19/12 sera, il titolare) con Solo io si vede lo stesso la Durata del lavoro -->
  </div>`;
}
function collegaConChi(l) {
  const box = $('l-conchi'); if (!box) return;
  // l.conChi tiene i dipendenti scelti; il collaboratore diventa (o smette di essere) una voce dei Costi
  box.querySelectorAll('[data-conchi]').forEach(b => { b.onclick = () => {
    if (!l.costi) l.costi = { generale: null, voci: [] }; if (!Array.isArray(l.costi.voci)) l.costi.voci = [];
    lavoroAggiorna(l, { conChi: scegliConChi(l, l.costi.voci, b.dataset.conchi) });
    dbSalva(); disegnaLavoro();
  }; });
}
const leggiImporto = v => { const n = leggiPrezzo(String(v || '')); return n == null || Number.isNaN(n) ? null : n; };
const virgola = n => n == null ? '' : String(n).replace('.', ',');
// Numero con − e +; toccando il numero si scrive a mano
const numero = (chiave, valore, unita) => `<div class="contatore-mini"><button type="button" data-n="${chiave}" data-d="-1" aria-label="Meno">−</button><button type="button" class="num" data-n="${chiave}" aria-label="Scrivi il valore">${virgola(valore)} ${unita}</button><button type="button" data-n="${chiave}" data-d="1" aria-label="Più">+</button></div>`;

// (13/12) La scritta dell'ora di fine nella scheda del lavoro; si aggiorna quando cambi la durata
// (16/12) Solo la fine scelta da lui; se non c'è: "Fine…" da toccare
const htmlFine = l => { const f = fineScelta(l); return f ? 'Fine ' + f.replace(/^0(?=\d:)/, '') : 'Fine…'; };
function aggiornaFine(l) { const c = $('l-fine-chip'), i = $('l-fine'); if (!c || !i) return; c.firstChild.textContent = htmlFine(l); i.value = fineScelta(l) || oraPiuOre(l.ora, l.durata || 1) || ''; }   // (19/12) propone la fine con la durata vera, non sempre +1 ora
// (17/12 sera) Nel lavoro fatto: se è durato più giorni si conta a giorni, sennò a ore; senza ore: + Metti le ore
// (24/12) La durata in poche parole: "1 h", e se hai lavorato con qualcuno "1 h · 2 h di lavoro, con Nick".
// Vale per la riga Durata in Modifica e per la finestra "Quanto ti deve?". Senza ore: ''.
function durataInBreve(l, ore = oreDelLavoro(l)) {
  if (giorniDelLavoro(l) > 1) return giorniDelLavoro(l) + ' giorni';
  if (ore == null) return '';
  const tutte = ore === oreDelLavoro(l) ? orePersone(l) : null, chi = conChiDi(l);
  return fmtDurata(ore) + (tutte != null && tutte !== ore && chi.length ? ` · ${fmtDurata(tutte)} di lavoro, con ${sicuro(chi.join(', '))}` : '');
}
function htmlDurataFatto(l) {
  const g = giorniDelLavoro(l), o = oreDelLavoro(l);
  if (g > 1) return `<b>${g} giorni${l.prezzo ? ' · ' + euro(arrotonda(l.prezzo / g)) + ' al giorno' : ''}</b>`;
  if (o == null) return '<button type="button" class="chip l-metti-ore" id="l-metti-ore">+ Metti le ore</button>';
  const altri = orePersone(l) !== o ? ` <small class="ore-previste">· ${fmtDurata(orePersone(l))} di lavoro, con ${sicuro(conChiDi(l).join(', '))}</small>` : '';
  return `<b>${fmtDurata(o)}${l.prezzo && o > 0 ? ' · ' + euro(arrotonda(l.prezzo / o)) + " all'ora" : ''}${altri}</b>`;
}
// (30/12) Un lavoro già fatto che è durato un giorno in più: si aggiunge dopo, così nel calendario restano tutti i suoi giorni.
// Si sceglie tra i giorni vicini (fino a oggi); il prezzo e le ore non cambiano.
async function aggiungiGiornoAlLavoro(l) {
  const suoi = giorniDel(l).map(x => x[0]), oggi = tra(0), piu = (g, n) => { const d = daIso(g); d.setDate(d.getDate() + n); return iso(d); };
  const liberi = [];
  for (let n = 1; n <= 7 && liberi.length < 4; n++) { const g = piu(suoi[suoi.length - 1], n); if (g <= oggi) liberi.push(g); }
  for (let n = 1; n <= 3; n++) liberi.push(piu(suoi[0], -n));
  const scelte = liberi.filter(g => !suoi.includes(g)).map(g => ({ testo: maiuscola(nomeGiorno(g)), valore: g }));
  const g = await chiediSceltaTra({ titolo: 'Aggiungi un giorno', testo: `${l.nome}: ${suoi.length > 1 ? 'fatto in ' + suoi.length + ' giorni' : 'fatto ' + nomeGiorno(suoi[0]).toLowerCase()}. In che altro giorno ci hai lavorato?`, scelte });
  if (!g) return;
  const prima = { data: l.data, date: l.date };
  const tutti = [...suoi, g].sort();
  lavoroAggiorna(l, { data: tutti[0], date: tutti }); dbSalva(); tutto();
  if (!$('lavoro').hidden) disegnaLavoro();
  avvisa(`${l.nome}: aggiunto ${nomeGiorno(g).toLowerCase()}`, { etichetta: 'Annulla', fai: () => { lavoroAggiorna(l, prima); dbSalva(); tutto(); if (!$('lavoro').hidden) disegnaLavoro(); } });
}
function disegnaLavoro() {
  const l = lavoroAperto, c = datiCliente(l.nome);
  // (1/1, controllo generale) Guardare un lavoro non gli scrive niente: prima aprirlo gli aggiungeva i "costi" vuoti, e a prova finita
  // bastava guardarlo perché salisse "La prova è finita". I costi nascono quando ne aggiungi uno (cst resta da parte fino ad allora).
  const cst = l.costi || { generale: null, voci: [] };
  if (!Array.isArray(cst.voci)) cst.voci = [];
  if (!(typeof soloLettura === 'function' && soloLettura())) allineaPersonale(l);   // (19/12 sera) le ore del collaboratore seguono quelle del lavoro, finché non le scrivi tu
  const costi = costiDi(l), utile = utileDi(l);
  // (16/12, scelta del titolare) Aperto dalla scheda di questo cliente: niente "Scheda cliente" (la freccia indietro porta già lì)
  const daScheda = !$('scheda').hidden && schedaNome === l.nome;
  $('l-titolo').textContent = l.cosa || 'Lavoro';
  if (lavoroModo === 'report') {
    const k = conto(l.nome);
    const s = k.saldati.find(x => x.id === l.id);
    const gg = s ? Math.round((daIso(s.pagatoIl) - daIso(l.data)) / 86400000) : null;
    const parziale = k.daPagare.find(x => x.id === l.id);
    const ricevutiParz = parziale && l.prezzo ? arrotonda(l.prezzo - parziale.resta) : 0;
    const pgInfo = s
      ? (gg <= 0 ? 'pagato subito' : gg === 1 ? 'pagato dopo 1 giorno' : `pagato dopo ${gg} giorni`)
      : ricevutiParz > 0 ? `${euro(ricevutiParz)} ricevuti · restano ${euro(parziale.resta)}`
      : 'ancora da pagare';
    const vociR = l.costi?.voci || [];
    // (19/12, prova prove/lavoro-nuovo) In cima la carta con la linea che sfuma: il prezzo (o il guadagno, se ci sono costi) e se è pagato
    const conCosti = costi != null && l.prezzo != null;
    const cartaFatto = `<div class="l-carta">
        <small>${conCosti ? 'Guadagno' : 'Prezzo'}</small>
        <b class="${conCosti && utile < 0 ? 'perdita' : ''}">${conCosti ? euro(utile) : l.prezzo != null ? euro(l.prezzo) : 'Senza prezzo'}</b>
        ${conCosti ? `<p>${euro(l.prezzo)} meno ${euro(costi)} di costi</p>` : ''}
        ${l.prezzo != null ? `<p class="${s ? 'pg-pagato' : 'pg-da-incassare'}">${maiuscola(pgInfo)}</p>` : ''}
      </div>`;
    $('l-corpo').innerHTML = `
      <button type="button" class="l-cliente${daScheda ? ' fermo' : ''}" id="l-cliente"${daScheda ? ' tabindex="-1"' : ''}>${coloreCli(c) ? `<span class="punto" style="--c:${coloreCli(c)}"></span>` : ''}<span><strong>${sicuro(l.nome)}</strong><small>${sicuro(c.dove || '')}</small></span>${daScheda ? '' : `<em>Scheda cliente${iconaLinea('avanti')}</em>`}</button>
      ${cartaFatto}
      ${vociR.length ? `<div class="l-report-voci">${vociR.map(v => v.tipo === 'Personale' ? `<div class="l-report-voce"><span>${sicuro(v.chi || 'Collaboratore')}</span><b>${euro(importoVoce(v))}</b><small>${fmtDurata(v.ore || 0)} × ${virgola(v.tariffa)} €/h</small></div>` : `<div class="l-report-voce"><span>${sicuro(v.tipo || 'Altro')}</span><b>${v.importo != null ? euro(v.importo) : '—'}</b></div>`).join('')}</div>` : ''}
      <div class="l-report-info">
        <div class="l-report-riga"><span>${giorniDel(l).length > 1 ? 'Giorni' : 'Data'}</span><b>${l.date && l.date.length > 1 ? l.date.map(g => dataBreve(g)).join(', ') : giorniDel(l).length > 1 ? dataBreve(l.data) + ' · ' + giorniDel(l).length + ' giorni' : dataBreve(l.data)}</b></div>
        <!-- (17/12 sera, prova prove/home-tutto) Durata: in ore (con quanto hai preso all'ora) o in giorni (quanto al giorno), o + Metti le ore -->
        <div class="l-report-riga"><span>Durata</span>${htmlDurataFatto(l)}</div>
        ${(l.sessioni || []).length > 1 ? elencoEspandibile('lavoro-giornate:' + l.id, l.sessioni.map(g => `<div class="l-report-riga l-giornata"><span>${sicuro(nomeGiorno(g.data))}</span><b>${fmtDurata(g.ore)}</b></div>`)) : ''}
      </div>
      ${l.note ? `<div class="l-nota-piena"><small>Note</small><div>${sicuro(l.note)}</div></div>` : ''}
      <div class="l-azioni-righe">
        <button type="button" class="pr-riga" id="l-modifica-btn"><span class="pr-nome">Modifica</span><span class="pr-valore">${DIPENDENTI.some(d => d.nome) ? "orario, con chi, prezzo, costi" : "orario, prezzo, costi"}</span>${FRECCIA_RIGA}</button>
        <!-- (16/12) tolto dall'Orario: un lavoro segnato fatto per sbaglio si rimette da fare da qui -->
        ${l.fatto && !l.memo ? `<button type="button" class="pr-riga" id="l-piu-giorno"><span class="pr-nome">Aggiungi un giorno</span><span class="pr-valore"></span>${FRECCIA_RIGA}</button>` : ''}
        ${l.fatto ? `<button type="button" class="pr-riga" id="l-dafare-btn"><span class="pr-nome">Rimetti da fare</span><span class="pr-valore"></span>${FRECCIA_RIGA}</button>` : ''}
      </div>
      <div class="in-fondo"><button type="button" class="l-btn-annulla" id="l-elimina-btn">${iconaLinea('cestino')}Elimina lavoro <small>· tieni premuto</small></button></div>`;
    $('l-cliente').onclick = () => { const nome = l.nome; lavoroDaRiaprire = l.id; $('lavoro').hidden = true; lavoroModo = 'modifica'; tutto(); if ($('scheda').hidden || schedaNome !== nome) apriScheda(nome); else disegnaScheda(); };
    $('l-modifica-btn').onclick = () => { lavoroModo = 'modifica'; disegnaLavoro(); };
    if ($('l-piu-giorno')) $('l-piu-giorno').onclick = () => aggiungiGiornoAlLavoro(l);
    if ($('l-dafare-btn')) $('l-dafare-btn').onclick = () => { lavoroSegnaFatto(l, false); lavoroModo = 'modifica'; tutto(); disegnaLavoro(); };
    if ($('l-metti-ore')) $('l-metti-ore').onclick = () => apriLavoro(l.id, 'ore');
    tieniPremutoPer($('l-elimina-btn'), () => eliminaLavoroConAnnulla(l));
    return;
  }
  // (9/12) Il vecchio "Costi del lavoro" senza nome diventa una voce come le altre (si vede cos'è e si può togliere)
  if (cst.generale != null && !(typeof soloLettura === 'function' && soloLettura())) {
    if (cst.generale > 0) cst.voci.unshift({ tipo: 'Costi senza nome', importo: cst.generale });
    cst.generale = null; dbSalva();
  }
  const voci = cst.voci;
  const togli = i => `<button type="button" class="togli" data-i="${i}" aria-label="Togli">✕</button>`;
  // Personale: una riga per persona (se aiuta solo metà del lavoro, metti le sue ore); altro costo: nome e cifra
  const riga = (v, i) => v.tipo === 'Personale' ? htmlVocePersonale(v, i, 'lavoro')
    : `<div class="costo-voce riga-unica">${v.libero ? `<input class="costo-nome" data-nome="${i}" value="${sicuro(v.tipo)}" placeholder="Es. benzina" autocapitalize="sentences" aria-label="Cos'è questo costo">` : `<span class="etichetta">${sicuro(v.tipo)}</span>`}<span class="con-euro"><input data-i="${i}" inputmode="decimal" value="${virgola(v.importo)}" placeholder="0" aria-label="Importo ${sicuro(v.tipo || 'costo')}"></span>${togli(i)}</div>`;

  // Ridisegnando (es. dopo aver girato la rotella del prezzo) le tendine aperte restano aperte e la pagina non salta.
  // (9/12) Si riconoscono dal titolo senza il riassunto accanto: prima "Costi" diventava "Costi Personale 70 €" e la tendina si chiudeva
  const titoloTendina = s => (s.firstChild ? s.firstChild.textContent : s.textContent).trim();
  const tendineAperte = [...$('l-corpo').querySelectorAll('details[open] > summary')].map(titoloTendina);
  const scorrevole = $('l-corpo').closest('.f-corpo') || $('l-corpo'), scrollPrima = scorrevole.scrollTop;
  $('l-corpo').innerHTML = `
    <button type="button" class="l-cliente${daScheda ? ' fermo' : ''}" id="l-cliente"${daScheda ? ' tabindex="-1"' : ''}>${coloreCli(c) ? `<span class="punto" style="--c:${coloreCli(c)}"></span>` : ''}<span><strong>${sicuro(l.nome)}</strong><small>${sicuro(c.dove || '')}</small></span>${daScheda ? '' : `<em>Scheda cliente${iconaLinea('avanti')}</em>`}</button>

    <!-- (19/12, prova prove/lavoro-nuovo) Con i costi, il guadagno nella carta con la linea che sfuma -->
    ${costi != null && l.prezzo != null ? `<div class="l-carta">
      <small>Guadagno</small>
      <b class="${utile != null && utile < 0 ? 'perdita' : ''}">${utile != null ? euro(utile) : '—'}</b>
      <p>${euro(l.prezzo)} meno ${euro(costi)} di costi</p>
    </div>` : ''}

    ${l.fatto ? '' : `<!-- (17/12 sera, prova prove/home-tutto) Sposta diventa la riga Giorno, come le altre -->
    <button type="button" class="l-riga" id="l-btn-ripr"><span>Giorno</span><b>${sicuro(maiuscola(nomeGiorno(l.data)))}</b></button>`}<!-- (16/12, scelta del titolare) un lavoro fatto non si sposta più -->


    <!-- (16/12, scelta del titolare) Ordine come il lavoro: Orario, Prezzo, Costi, Cosa c'è da fare, Note -->
    <!-- (15/12) Prezzo e orario separati: ognuno nella sua tendina (scelta del titolare) -->
    <details class="l-tendina" id="l-tendina-orario">
      <summary>Orario<small class="l-sum-dett">${oraVera(l.ora) ? l.ora.replace(/^0(?=\d:)/, '') + (fineScelta(l) ? '–' + fineScelta(l).replace(/^0(?=\d:)/, '') : '') : 'Nessuna ora'}</small></summary>
      <div class="tendina-corpo">
        <div class="campo"><span>${oraVera(l.ora) ? 'A che ora inizi e finisci' : 'A che ora inizi'}</span><div class="chips piccoli" id="l-ora">${htmlOraScelte(l.ora, 'l-ora-precisa')}${oraVera(l.ora) ? `<label class="chip${fineScelta(l) ? ' attivo' : ''} l-fine-chip" id="l-fine-chip">${htmlFine(l)}<input type="time" id="l-fine" value="${fineScelta(l) || oraPiuOre(l.ora, l.durata || 1) || ''}" aria-label="Ora di fine"></label>` : ''}</div></div>
        <!-- (16/12) Tolta "Durata prevista" (scelta del titolare): bastano inizio e fine; le ore vere le dà il cronometro o "Ore fatte" -->
        <!-- (24/12, il titolare) Le ore fatte hanno la loro tendina "Durata", qui sotto: prima erano nascoste dentro Orario -->
        <!-- (16/12, scelta del titolare) tolto "Segna come fatto" dall'Orario: lì non ha senso. Fatto: la spunta sulla carta o il menu (tieni premuto), che ha anche "Rimetti da fare" -->
      </div>
    </details>

    ${l.fatto ? `<details class="l-tendina" id="l-tendina-durata">
      <summary>Durata<small class="l-sum-dett">${durataInBreve(l) || 'Da mettere'}</small></summary>
      <div class="tendina-corpo">
        <div class="campo" id="l-ore-fatte"><span>${oreDelLavoro(l) == null ? '<b class="ore-mancano">Quanto ci hai messo?</b>' : 'Ore fatte'}${l.oreVere == null && oreDaOrari(l) != null ? ` <small class="ore-previste">dagli orari ${fmtDurata(oreDaOrari(l))}</small>` : ''}</span>${htmlOreFatte(l)}</div>
      </div>
    </details>` : ''}

    <!-- (19/12 sera, il titolare) Con chi? è una tendina a sé, sotto Orario: si cambia sempre, anche aprendo un lavoro già creato -->
    ${(h => h ? `<details class="l-tendina" id="l-tendina-conchi">
      <summary>Con chi?<small class="l-sum-dett">${(n => n.length ? sicuro(n.join(', ')) : 'Solo io')(conChiDi(l))}</small></summary>
      <div class="tendina-corpo">${h}</div>
    </details>` : '')(htmlConChi(l).replace('<span>Con chi?</span>', ''))}

    <details class="l-tendina" id="l-tendina-prezzo">
      <summary>Prezzo<small class="l-sum-dett">${l.prezzo != null ? euro(l.prezzo) : 'Senza prezzo'}</small></summary>
      <div class="tendina-corpo">
        <div class="campo">${htmlRotella({ idValore: 'l-prezzo', etichetta: 'Prezzo', valore: l.prezzo, senza: true, grande: true, sugg: 'lavoro-aperto' })}</div>
      </div>
    </details>

    <!-- (15/12) Tolta la tendina "Tipo lavoro": era il tipo del cliente copiato nel lavoro; si sceglie solo nella scheda del cliente -->
    <details class="l-tendina" id="l-costi">
      <summary>Costi<small class="l-sum-dett">${costi ? euro(costi) : 'Nessuno'}</small></summary>
      <div class="tendina-corpo">
        ${voci.length ? `<div class="costi-voci">${elencoEspandibile('lavoro-costi:' + l.id, voci.map(riga))}</div>` : '<small class="nota-campo">Quanto ti è costato questo lavoro: materiali, noleggi, smaltimento…</small>'}
        <!-- (19/12 sera, scelta del titolare) niente "+ Collaboratore": i collaboratori si scelgono in Orario › Con chi? e si cambiano nel Profilo -->
        <div class="chips piccoli" id="l-rapidi">
          <!-- (19/12 sera, il titolare) le spese dei lavori non hanno categorie: si scrive cos'è e quanto -->
          <button type="button" class="chip rapido" data-t="" data-libero="1">${iconaLinea('piu')}Aggiungi un costo</button>
        </div>
        ${costi != null && voci.length > 1 ? `<div class="l-totale-voci"><span>Totale costi</span><b>${euro(costi)}</b></div>` : ''}
      </div>
    </details>

    <details class="l-tendina">
      <summary>Cosa c'è da fare<small class="l-sum-dett">${sicuro(l.cosa || 'Niente')}</small></summary>
      <div class="tendina-corpo">
        <label class="campo"><input id="l-cosa" value="${sicuro(l.cosa || '')}" autocapitalize="sentences"></label>
      </div>
    </details>

    <details class="l-tendina">
      <summary>Note<small class="l-sum-dett">${l.note ? sicuro(l.note) : 'Nessuna'}</small></summary>
      <div class="tendina-corpo">
        <label class="campo"><textarea id="l-note" rows="3" autocapitalize="sentences" placeholder="Es. codice cancello 1234, c'è il cane">${sicuro(l.note || '')}</textarea></label>
      </div>
    </details>

    ${!l.fatto && !l.memo && l.data <= tra(1) ? '<button type="button" class="salva l-segna-fatto" id="l-segna-fatto">Segna fatto</button>' : ''}
    <div class="in-fondo">
      <button type="button" class="l-btn-annulla" id="l-btn-annulla">${iconaLinea('cestino')}Elimina lavoro <small>· tieni premuto</small></button>
    </div>`;
  $('l-corpo').querySelectorAll('details.l-tendina').forEach(d => {
    if (tendineAperte.includes(titoloTendina(d.querySelector('summary')))) d.open = true;
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      // (19/12, prova prove/lavoro-nuovo) Si apre sotto, come nel Profilo: una alla volta, la riga sale in cima
      $('l-corpo').querySelectorAll('details.l-tendina[open]').forEach(x => { if (x !== d) x.open = false; });
      setTimeout(() => d.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
      montaRotelle(d);   // la rotella si posiziona quando si vede
    });
    if (d.open) montaRotelle(d);
  });
  scorrevole.scrollTop = scrollPrima;

  $('l-cliente').onclick =() => { const nome = l.nome; lavoroDaRiaprire = l.id; $('lavoro').hidden = true; tutto(); if ($('scheda').hidden || schedaNome !== nome) apriScheda(nome); else disegnaScheda(); };
  if ($('l-btn-ripr')) $('l-btn-ripr').onclick = () => { const id = l.id; chiudiLavoro(); apriCalSposta(id, 'lavoro'); };   // (19/12) con la X si torna al lavoro
  // (4/12) Come "Elimina cliente": si tiene premuto (un tocco dice "Tieni premuto per eliminare"), poi "Annulla" per 5 secondi
  tieniPremutoPer($('l-btn-annulla'), () => eliminaLavoroConAnnulla(l));
  if ($('l-segna-fatto')) $('l-segna-fatto').onclick = () => segnaFattoDaFoglio(l.id, () => { if (!$('lavoro').hidden) disegnaLavoro(); });
  // Costi rapidi: si aggiunge la voce.
  // "Altro": una voce col nome da scrivere. La tendina resta aperta e si va subito alla casella giusta.
  $('l-corpo').querySelectorAll('.rapido').forEach(b => {
    b.onclick = () => {
      const t = b.dataset.t;
      if (!l.costi) lavoroAggiorna(l, { costi: cst });
      voci.push(b.dataset.libero ? { tipo: '', importo: null, libero: true } : { tipo: t, importo: null });
      dbSalva(); disegnaLavoro();
      const ultima = [...$('l-corpo').querySelectorAll('.costo-voce')].pop();
      const casella = ultima && (b.dataset.libero ? ultima.querySelector('.costo-nome') : ultima.querySelector('.con-euro input'));
      if (casella) { casella.focus(); casella.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    };
  });
  // Importi delle voci (non il personale, che ha ore e costo all'ora)
  // (15/12) Dopo una cifra non si ridisegna subito tutta la scheda: si aspetta che il dito esca dalle caselle dei costi.
  // Prima, passando da "ore" a "€ all'ora", la scheda si rifaceva e la casella toccata spariva (sembrava un refresh).
  const ridisegnaFuoriDaiCosti = () => setTimeout(() => {
    const a = document.activeElement;
    if (a && a.closest && a.closest('#l-corpo .costo-voce')) { a.addEventListener('blur', ridisegnaFuoriDaiCosti, { once: true }); return; }
    if (!$('lavoro').hidden) disegnaLavoro();
  }, 0);
  $('l-corpo').querySelectorAll('.costo-voce .con-euro input[data-i]').forEach(inp => { inp.onchange = () => { voci[+inp.dataset.i].importo = leggiImporto(inp.value); dbSalva(); ridisegnaFuoriDaiCosti(); }; });
  // Nome di un costo "Altro": si salva senza ridisegnare (così non si perde il punto in cui scrivi)
  $('l-corpo').querySelectorAll('.costo-nome').forEach(inp => { inp.onchange = () => { voci[+inp.dataset.nome].tipo = maiuscola(inp.value.trim()); dbSalva(); }; });
  $('l-corpo').querySelectorAll('.costo-voce .togli').forEach(b => {
    b.onclick = () => { const i = +b.dataset.i, tolta = voci.splice(i, 1)[0]; dbSalva(); disegnaLavoro(); avvisa(`Eliminato: ${tolta.tipo || 'costo'}`, { etichetta: 'Annulla', fai: () => { voci.splice(i, 0, tolta); dbSalva(); if (!$('lavoro').hidden) disegnaLavoro(); } }); };
  });
  // (19/12 sera) Collaboratore: toccando il nome si cambiano le sue ore (il costo all'ora resta quello del lavoro)
  collegaVociPersonale($('l-corpo'), l, voci, 'lavoro', salva => { if (salva) dbSalva(); disegnaLavoro(); });
  // Dati del lavoro: si salvano appena cambiano
  $('l-cosa').onchange = e => { lavoroAggiorna(l, { cosa: e.target.value.trim() }); disegnaLavoro(); };
  // (19/12, controllo) il prezzo si salva mentre lo scrivi: prima solo uscendo dalla casella, e tornando indietro si perdeva
  let _salvaPrezzo = 0;
  $('l-prezzo').oninput = e => { clearTimeout(_salvaPrezzo); const p = leggiPrezzo(e.target.value);
    if (p != null && !Number.isNaN(p)) _salvaPrezzo = setTimeout(() => { lavoroAggiorna(l, { prezzo: p }); dbSalva(); }, 300); };
  $('l-prezzo').onchange = e => {
    const p = leggiPrezzo(e.target.value);
    if (Number.isNaN(p)) { avvisa(erroreCifra(e.target.value)); return disegnaLavoro(); }
    lavoroAggiorna(l, { prezzo: p }); disegnaLavoro();
    // Lavoro che si ripete: propongo di cambiare il prezzo anche nei prossimi (es. il prezzo fisso che cambia una volta l'anno)
    const dopo = lavori.filter(x => x !== l && x.nome === l.nome && x.cosa === l.cosa && !x.fatto && x.data > l.data && (x.ripetuto || l.ripetuto));
    if (dopo.length) avvisa(`Prezzo cambiato. Anche nei prossimi ${dopo.length}?`, null, { etichetta: 'Sì, tutti', fai: () => { dopo.forEach(x => lavoroAggiorna(x, { prezzo: p })); tutto(); avvisa(`Prezzo cambiato in ${nLavori(dopo.length + 1)}`); } });
  };
  // (13/12) L'ora di fine: si tiene (l.fine) e cambia anche la durata usata dal calendario (fine − inizio)
  if ($('l-fine')) $('l-fine').onchange = e => {
    const fine = oraVera(e.target.value); if (!fine) return;
    const ore = (minutiOra(fine) - minutiOra(l.ora)) / 60;
    if (!(ore > 0)) { avvisa('La fine deve venire dopo l’inizio'); aggiornaFine(l); return; }
    // (16/12) Lavoro di più giorni: la fine vale per ogni giorno, i giorni restano
    if (giorniDelLavoro(l) > 1) lavoroAggiorna(l, { fine });
    else { lavoroAggiorna(l, { fine, durata: Math.round(ore * 4) / 4 }); lavoroTogliCampo(l, 'date'); }
    dbSalva(); disegnaLavoro();
  };
  if ($('l-orevere-h')) {
    // (15/12) Ore e minuti: si salva a ogni cambio; si ridisegna solo quando esci da tutte e due le caselle
    const ridisegnaFuori = () => setTimeout(() => {
      const a = document.activeElement;
      if (a && a.closest && a.closest('.ore-min')) { a.addEventListener('blur', ridisegnaFuori, { once: true }); return; }
      if (!$('lavoro').hidden) disegnaLavoro();
    }, 0);
    const cifre = id => { const t = ($(id).value || '').replace(/\D/g, ''); return t ? +t : null; };
    ['l-orevere-h', 'l-orevere-m'].forEach(id => {
      $(id).onchange = () => {
        const h = cifre('l-orevere-h'), m = cifre('l-orevere-m');
        const ore = h == null && m == null ? null : alMinuto((h || 0) + (m || 0) / 60);
        lavoroAggiorna(l, { oreVere: ore > 0 ? ore : null }); dbSalva(); ridisegnaFuori();
      };
      $(id).onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
    });
    document.querySelectorAll('#l-orevere-suggeriti .chip').forEach(b => { b.onclick = () => { lavoroAggiorna(l, { oreVere: +b.dataset.v }); disegnaLavoro(); }; });
    if ($('l-orevere-crono')) $('l-orevere-crono').onclick = () => { lavoroAggiorna(l, { oreVere: l.cronoOre }); disegnaLavoro(); };
  }
  $('l-ora').querySelectorAll('button').forEach(b => { b.onclick = () => { lavoroAggiorna(l, { ora: '' }); lavoroTogliCampo(l, 'fine'); dbSalva(); disegnaLavoro(); }; });
  $('l-ora-precisa').onchange = e => {
    lavoroAggiorna(l, { ora: e.target.value });
    // (16/12) La fine scelta resta se viene ancora dopo l'inizio (e la durata del calendario si aggiorna); sennò si toglie
    if (oraVera(l.fine)) { if (fineScelta(l)) { if (giorniDelLavoro(l) <= 1) lavoroAggiorna(l, { durata: Math.round((minutiOra(l.fine) - minutiOra(l.ora)) / 15) / 4 }); } else lavoroTogliCampo(l, 'fine'); }
    dbSalva(); disegnaLavoro();
  };
  collegaConChi(l);
  if ($('l-stato')) $('l-stato').onclick = () => { lavoroSegnaFatto(l, !l.fatto); disegnaLavoro(); }; // (12/12) niente avviso: il tasto cambia già
  if ($('l-note')) $('l-note').onchange = e => { lavoroAggiorna(l, { note: e.target.value.trim() }); };
}
// (21/12, cose da fare presto) Nella scheda del lavoro ogni modifica si salva SUBITO. Prima cosa, note, ore dai suggerimenti e
// Fatto si salvavano solo chiudendo la scheda: se Android chiudeva l'app prima, si perdevano.
// Cosa e Note si salvano anche mentre scrivi (come già il prezzo).
(() => {
  const z = $('lavoro'); if (!z || !z.addEventListener) return;
  const salva = () => setTimeout(() => { if (lavoroAperto) dbSalva(); }, 0);
  z.addEventListener('change', salva);
  z.addEventListener('click', salva);
  let attesa = 0;
  z.addEventListener('input', e => {
    const id = e.target && e.target.id; if (id !== 'l-note' && id !== 'l-cosa') return;
    clearTimeout(attesa);
    attesa = setTimeout(() => {
      const l = lavoroAperto, v = e.target.value.trim(); if (!l || (id === 'l-cosa' && !v)) return;
      lavoroAggiorna(l, id === 'l-note' ? { note: v } : { cosa: v }); dbSalva();
    }, 400);
  });
})();
// L'app va in secondo piano (o Android sta per chiuderla): si salva quello che c'è
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') dbSalva(); });

// (17/12 sera) Dalla pagina di una riga (Orario, Prezzo…) la freccia torna al lavoro, non al calendario
function chiudiPaginaLavoro() {
  const d = $('l-corpo')?.querySelector('details.l-tendina[open]');
  if (!d || $('lavoro').hidden) return false;
  // (18/12, collaudo) con l'indietro del telefono la casella (es. Prezzo) aveva ancora il cursore: prima la faccio salvare,
  // poi ridisegno; se no la riga mostrava il prezzo vecchio
  if (document.activeElement && d.contains(document.activeElement)) document.activeElement.blur();
  return false;   // (19/12) le righe si aprono sotto: l'indietro esce dal lavoro
}
$('l-chiudi').onclick = () => { if (!chiudiPaginaLavoro()) chiudiLavoro(); };

// ---- Conti: la pagina del titolare ----
// Lavori fatti nel periodo (ricavi) − costi dei lavori = utile dei lavori.
// Utile dei lavori − spese dell'attività (benzina, attrezzi, assicurazione… non a carico dei clienti) = utile vero.
let kTipo = 'mese', kSpost = 0, kBarra = null, _formRicorrente = null;
const fmtMeseAnno = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' });
const fmtMeseCortoK = new Intl.DateTimeFormat('it-IT', { month: 'short' });
const nLavori = n => n === 1 ? '1 lavoro' : n + ' lavori';

const gruppiTipo = () => { const g = TIPI.slice(0, 3).map(t => ({ nome: PLURALI_TIPO[t] || t, tipi: [t] })); if (TIPI.length > 3) g.push({ nome: 'Altri', tipi: TIPI.slice(3) }); return g; };
const PLURALI_TIPO = { Privato: 'Privati', Condominio: 'Condomini', Azienda: 'Aziende' };

// ---- Spese dell'attività ----
// Una spesa si conta una volta, ogni mese, ogni anno, oppure divisa in più mesi (ammortamento: es. un tosaerba da 1.200 € in 24 mesi).
const TIPI_SPESA = ['Carburante', 'Attrezzi nuovi', 'Manutenzione mezzi', 'Assicurazione', 'Telefono', 'Commercialista', 'Altro'];
const SPESE_STELLE = [];
const speseprincipali = () => { const s = SPESE_STELLE.filter(n => TIPI_SPESA.includes(n)).slice(0, STELLE_MAX); return s.length ? s : TIPI_SPESA.slice(0, STELLE_MAX); };
// (19/12 sera, il titolare) tolti i Costi rapidi dal Profilo: le spese dei lavori non hanno categorie.
// In Spesa › Di un lavoro restano i tasti rapidi sotto Cos'è, solo per scrivere prima.
// (19/12 sera, il titolare) tornano nel Profilo come "Spese dei lavori": quante ne vuoi, 5 con la stella a vista
const COSTI_DI_BASE = ['Terra', 'Piante', 'Concime', 'Attrezzature', 'Noleggio', 'Carburante', 'Smaltimento'];
const costiNomi = () => { const n = COSTI_RAPIDI.filter(t => typeof t === 'string' && t.trim() && isNaN(+t)); return n.length ? n : COSTI_DI_BASE; };
const costiStelle = () => datiAttivita.costiStelle || (datiAttivita.costiStelle = []);
const costiPrincipali = () => { const t = costiNomi(), s = costiStelle().filter(n => t.includes(n)).slice(0, STELLE_MAX); return s.length ? s : t.slice(0, STELLE_MAX); };
// I tasti della Spesa: prima quelli con la stella, poi "··· Altri N" che apre gli altri (come i Lavori più comuni)
let _spCatTutte = false, _spCostiTutti = false;
function chipsConAltri(tutti, principali, attivo, aperti, dato, idEspandi) {
  // (30/12, scelta del titolare) Piano gratis: in tutte le scelte veloci (spese dei lavori, categorie, costi fissi) se ne vedono 3;
  // le altre sono dietro il lucchetto. "Altro" resta sempre, così una spesa si può sempre segnare; quello già scelto si vede sempre.
  const chiusi = typeof pianoGratis === 'function' && pianoGratis();
  const chip = t => `<button type="button" class="chip${t === attivo ? ' attivo' : ''}" ${dato}="${sicuro(t)}">${sicuro(t)}</button>`;
  if (chiusi) {
    const primi = principali.filter(t => tutti.includes(t)).slice(0, comuniLiberi());
    const vis = [...primi, ...['Altro', attivo].filter(t => t && tutti.includes(t) && !primi.includes(t))].filter((t, i, a) => a.indexOf(t) === i);
    const fuori = tutti.length - vis.length;
    return vis.map(chip).join('') + (fuori > 0 ? `<button type="button" class="chip chip-lucchetto" data-piano-blocco="comuni">${IC_LUCCHETTO}Altri ${fuori}</button>` : '');
  }
  const pr = principali.filter(t => tutti.includes(t)), altri = tutti.filter(t => !pr.includes(t));
  const vis = attivo && !pr.includes(attivo) && tutti.includes(attivo) && !aperti ? [...pr, attivo] : pr;   // quello scelto si vede sempre
  const resto = altri.filter(t => !vis.includes(t));
  return vis.map(chip).join('') + (resto.length || aperti ? `<button type="button" class="chip chip-espandi${aperti ? ' aperto' : ''}" id="${idEspandi}" aria-expanded="${aperti}">${aperti ? 'Meno' : icona('altro') + 'Altri ' + resto.length}</button>` : '')
    + (aperti ? resto.map(chip).join('') : '');
}
// (19/12 sera, il titolare) Le spese dell'attività nuove sono sempre di una volta: si ripetono solo i costi fissi.
// Le spese di prima "ogni mese", "ogni anno" o "divisa in mesi" si contano ancora come allora.
const MODI_SPESA = { una: 'Una volta', mese: 'Ogni mese', anno: 'Ogni anno', divisa: 'Divisa in mesi' };
const spese = [];
// Quanto pesa una spesa tra due date
function spesaNel(sp, da, a) {
  const d0 = daIso(sp.data), fine = daIso(a), inizio = daIso(da), oggi = OGGI;
  // (4/12) senza "modo" (spese della demo, copie vecchie) è una spesa sola: prima si contava ogni mese da quel giorno in poi
  if (!sp.modo || !MODI_SPESA[sp.modo] || sp.modo === 'una') return sp.data >= da && sp.data <= a ? sp.importo : 0;
  let tot = 0;
  const passi = sp.modo === 'anno' ? 12 : 1, quota = sp.modo === 'divisa' ? sp.importo / (sp.mesi || 1) : sp.importo;
  for (let k = 0; k < 600; k++) {
    if (sp.modo === 'divisa' && k >= (sp.mesi || 1)) break;
    const d = piuMesi(d0, k * passi);   // (19/12) il giorno vero (il 31 conta il 31, o l'ultimo del mese), non il 28
    if (d > fine || (sp.modo !== 'divisa' && d > oggi)) break;   // le spese ripetute si contano fino a oggi
    if (d >= inizio) tot += quota;
  }
  return arrotonda(tot);
}
const speseNel = (da, a) => arrotonda(spese.reduce((t, sp) => t + spesaNel(sp, da, a), 0));
const descriviSpesa = sp => sp.modo === 'divisa' ? `${euro(sp.importo)} in ${sp.mesi} mesi · ${euro(arrotonda(sp.importo / sp.mesi))} al mese` : sp.modo === 'una' ? `${dataBreve(sp.data)}` : `${euro(sp.importo)} ${sp.modo === 'mese' ? 'al mese' : "all'anno"}`;

// Spese ricorrenti (costi fissi): assicurazioni, telefono, commercialista, ecc.
// { id, nome, importo, frequenza: 'mensile'|'trimestrale'|'annuale'|'mesi', ogniMesi (1–12), prossima: 'YYYY-MM-DD', categoria }
const speseRicorrenti = [];

// (19/12, controllo) giorno = il giorno di scadenza scelto all'inizio: dal 31, dopo febbraio (28) si torna al 31
function _avanzaData(isoDate, mesi, giorno) {
  return iso(piuMesi(daIso(isoDate), mesi, giorno));
}
// (19/12 sera, il titolare) Ogni quanti mesi si paga: 1, 3, 12 o un numero scelto (Personalizzato: da 1 a 12)
const mesiRic = r => +r.ogniMesi || (r.frequenza === 'mensile' ? 1 : r.frequenza === 'trimestrale' ? 3 : 12);
const testoOgni = n => n === 1 ? 'ogni mese' : n === 12 ? 'ogni anno' : `ogni ${n} mesi`;
// (19/12 sera, il titolare) Costo fisso nuovo: la prossima scadenza segue ogni quanto si paga (oggi + 1, 3… mesi), finché non la cambi a mano
const scadenzaDopo = n => iso(piuMesi(new Date(), n));
const freqDaMesi = n => n === 1 ? 'mensile' : n === 3 ? 'trimestrale' : n === 12 ? 'annuale' : 'mesi';

// ======== LAVORI RICORRENTI ========
// (28/12) Due costi fissi detti nella stessa frase nascevano nello stesso millisecondo, con lo stesso numero: "Pagata" su uno spostava l'altro.
function nuovoIdFisso() { let n = Date.now(); while (speseRicorrenti.some(r => String(r.id) === String(n))) n++; return String(n); }
function nuovaRicorrente({ nome, importo, frequenza, ogniMesi, prossima, categoria }) {
  speseRicorrenti.push({ id: nuovoIdFisso(), nome, importo: +importo, frequenza, ...(ogniMesi ? { ogniMesi } : {}), prossima, categoria: categoria || 'Altro' });
  dbSalva();
}

function avanzaRicorrente(id) {
  const r = speseRicorrenti.find(x => x.id === id);
  if (!r) return;
  // (19/12) la quota fissa INPS segue le sue date (16 maggio, 20 agosto, 16 novembre, 16 febbraio), non "3 mesi dopo"
  if (r.id === 'inps-fisso' && typeof prossimaRataInps === 'function') { r.prossima = prossimaRataInps(iso(new Date(daIso(r.prossima).getTime() + 86400000))); dbSalva(); return; }
  if (!r.giorno) r.giorno = +r.prossima.slice(8); r.prossima = _avanzaData(r.prossima, mesiRic(r), r.giorno); dbSalva();
}

function eliminaRicorrente(id) {
  const i = speseRicorrenti.findIndex(x => x.id === id);
  if (i >= 0) { speseRicorrenti.splice(i, 1); dbSalva(); }
}

function periodo(tipo, spost) {
  const d = new Date(OGGI.getFullYear(), tipo === 'mese' ? OGGI.getMonth() + spost : 0, 1);
  if (tipo === 'anno') d.setFullYear(OGGI.getFullYear() + spost);
  const fine = tipo === 'mese' ? new Date(d.getFullYear(), d.getMonth() + 1, 0) : new Date(d.getFullYear(), 11, 31);
  return { da: iso(d), a: iso(fine), nome: tipo === 'mese' ? maiuscola(fmtMeseAnno.format(d)) : String(d.getFullYear()), inizio: d };
}
let tasse = 0;   // % da mettere da parte per le tasse (si sceglie nelle Impostazioni; 0 = non mostrare)
let datiAttivita = { nome: '', piva: '', telefono: '', iva: [0], email: '', indirizzo: '', descrizione: '', TIPI_COLORI: { Privato: '#aaaaaa', Condominio: '#3b82c4', Azienda: '#8a5cc7' }, TIPI_COLORI_V: 2 };
// (18/12, collaudo) Il numero di un lavoro appena cancellato non si ridà alla cosa dopo: un "Annulla" tardivo
// o un pagamento legato a quel numero si sarebbero confusi
// (30/12) L'ultimo numero dato resta scritto: prima, eliminato l'ultimo lavoro e riaperta l'app, il numero veniva ridato
let _ultimoIdDato = -1;
try { _ultimoIdDato = Math.max(-1, +localStorage.getItem('ultimo-id-lavoro') || -1); } catch (e) { /* niente */ }
function nuovoIdLavoro() {
  const id = Math.max(lavori.length ? Math.max(...lavori.map(l => +l.id || 0)) + 1 : 0, _ultimoIdDato + 1); _ultimoIdDato = id;
  try { localStorage.setItem('ultimo-id-lavoro', String(id)); } catch (e) { /* niente */ }
  return id;
}
let preventivi = [];
let _prevContatore = 1;
let _prevVista = 'lista'; // 'lista' | 'nuovo' | 'anteprima' | 'completo'
let _prevBozzaVoci = [];
let _prevBozzaNote = '';
let _prevBozzaInput = '';
let _prevEditId = null;
let _prevCompletoId = null;
let _prevBozzaCliente = '';
let _prevBozzaIndirizzo = '';
let _prevBozzaValidita = 30;
let _prevBozzaCondPag = null;   // null = disabilitato, stringa = attivo
let _prevBozzaInizio = null;    // null = disabilitato, stringa = attivo
let _prevBozzaStatoOrig = 'bozza';  // stato del preventivo prima di modificarlo
let _prevBozzaSnapOrig = null;      // snapshot JSON per rilevare se qualcosa è cambiato
// La pagina Conti (disegnaConti) e il report avanzato sono in 21-conti-pagina.js (6/12)
$('k-prima').onclick = () => { kSpost--; kBarra = null; disegnaConti(); };
$('k-dopo').onclick = () => { if (kSpost < 0) { kSpost++; kBarra = null; disegnaConti(); } };

// Finestra per aggiungere o cambiare una spesa
let spesaAperta = null, spesaBozza = null;
// ======== SPESE ========
function apriSpesa(sp) {
  // (1/1) una spesa già segnata si può sempre APRIRE per guardarla (in sola lettura non si salva comunque); ferma solo quella nuova
  if (!sp && typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  spesaAperta = sp; _spLavoriTutti = false; _spLavCerca = ''; _spCatTutte = false; _spCostiTutti = false;
  // (19/12, collaudo) le spese vecchie senza "modo" sono spese di una volta: così in Come la conto c'è una scelta accesa
  // (19/12 sera, il titolare) una spesa nuova parte "Dell'attività"; "Di un lavoro" finisce nei Costi del lavoro scelto
  spesaBozza = sp ? { ...sp, modo: MODI_SPESA[sp.modo] ? sp.modo : 'una' } : { per: 'attivita', tipo: speseprincipali()[0], nota: '', importo: null, data: tra(0), modo: 'una', mesi: 12, lavoroId: null, cosa: '', vociLav: [], catFisso: null, ogniMesi: 1, prossima: null };
  disegnaSpesa(); $('spesa-pop').hidden = false;
  montaRotelle($('sp-corpo')); // dopo che la finestra si vede, così la rotella si posiziona
  // (1/1, scelta del titolare: "Casella già pronta") spesa NUOVA: la casella "Quanto" è già attiva (mai per una spesa già segnata)
  if (!sp && typeof casellaPronta === 'function') casellaPronta($('sp-corpo').querySelector && $('sp-corpo').querySelector('input.rot-scrivi'));
}
// (19/12 sera, il titolare) Spesa: in cima la barra Di un lavoro / Dell'attività.
// Dell'attività: categoria (Profilo › Categorie spese dell'attività), quanto, nota, giorno. Sempre di una volta:
// si ripetono solo i costi fissi. Di un lavoro: scegli il lavoro, scrivi cos'è e quanto; finisce nei suoi Costi.
let _spLavoriTutti = false, _spLavCerca = '';
const lavoriPerSpesa = () => lavori.filter(l => !l.memo && l.data >= tra(-30) && l.data <= tra(30)).sort(ordineSpesa);
// (19/12 sera, il titolare) 3 lavori e poi Mostra altri; con Cerca, tutti quelli che corrispondono.
// Prima i lavori programmati (oggi e i prossimi, dal più vicino), poi quelli già passati (dal più recente).
const ordineSpesa = (a, b) => {
  const fa = a.data >= tra(0), fb = b.data >= tra(0);
  if (fa !== fb) return fa ? -1 : 1;
  return (fa ? a.data.localeCompare(b.data) : b.data.localeCompare(a.data)) || (a.ora || '').localeCompare(b.ora || '');
};
const cifraVoce = n => Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');   // 162,50 e non 162,5
const rigaLavSpesa = l => `<button type="button" class="sp-lav${l.id === spesaBozza.lavoroId ? ' si' : ''}" data-lav="${l.id}" aria-pressed="${l.id === spesaBozza.lavoroId}">${CF_SEGNO}<span>${sicuro(l.nome)}<small>${sicuro(maiuscola(nomeGiorno(l.data)))}${l.cosa ? ' · ' + sicuro(l.cosa) : ''}</small></span></button>`;
function listaLavoriSpesa() {
  const riga = rigaLavSpesa, t = normalizza(_spLavCerca), tutti = lavoriPerSpesa();
  const L = t ? lavori.filter(l => !l.memo && normalizza((l.nome || '') + ' ' + (l.cosa || '')).includes(t)).sort(ordineSpesa).slice(0, 30) : tutti;
  if (!L.length) return `<small class="nota-campo">${t ? 'Nessun lavoro con questo nome.' : 'Non ci sono lavori nell’ultimo mese: cercalo qui sopra.'}</small>`;
  const vis = t || _spLavoriTutti ? L : L.slice(0, 3);
  return `<div class="sp-lavori">${vis.map(riga).join('')}</div>${!t && L.length > 3 ? `<button type="button" class="esp-tasto" id="sp-lav-altri">${_spLavoriTutti ? 'Mostra meno' : 'Mostra altri ' + (L.length - 3)}</button>` : ''}`;
}
function disegnaSpesa() {
  const b = spesaBozza, nuova = !spesaAperta, perLavoro = nuova && b.per === 'lavoro', perFisso = nuova && b.per === 'fisso';
  $('sp-titolo').textContent = spesaAperta ? 'Cambia spesa' : 'Spesa';
  const barra = nuova ? `<div class="p-segm sp-per" role="group" aria-label="Di cosa è la spesa">${[['lavoro', 'Di un lavoro'], ['attivita', 'Dell’attività'], ['fisso', 'Costo fisso']].map(([v, t]) => `<button type="button" class="${b.per === v ? 'si' : ''}" data-per="${v}" aria-pressed="${b.per === v}">${t}</button>`).join('')}</div>` : '';
  let corpo;
  // (19/12 sera, il titolare) Costo fisso dalla Spesa: come nei Conti (categoria, nome, quanto, ogni quanto, prossima scadenza)
  if (perFisso) {
    if (!b.catFisso) b.catFisso = fissiPrincipali()[0] || 'Altro';
    if (!b.prossima || !b.dataAMano) b.prossima = scadenzaDopo(b.ogniMesi);
    const pers = b.ogniMesi !== 1 && b.ogniMesi !== 3;
    corpo = `<div class="campo"><span>Categoria</span><div class="chips piccoli" id="sp-cat-fisso">${chipsConAltri(categorieFissi(), fissiPrincipali(), b.catFisso, _spCatTutte, 'data-cf', 'sp-cf-altri')}</div></div>
      <label class="campo"><span>Nome</span><input id="sp-nota" value="${sicuro(b.nota || '')}" placeholder="Es. Assicurazione furgone" autocapitalize="sentences" autocomplete="off"></label>
      <div class="campo">${htmlRotella({ idValore: 'sp-importo', etichetta: 'Quanto', valore: b.importo, riempi: true, grande: true, sugg: 'conti' })}</div>
      <div class="campo"><span>Quando si paga</span><div class="p-segm sp-ogni" role="group" aria-label="Quando si paga">${[[1, 'Ogni mese'], [3, 'Ogni 3 mesi']].map(([n, t]) => `<button type="button" class="${b.ogniMesi === n ? 'si' : ''}" data-m="${n}">${t}</button>`).join('')}<button type="button" class="${pers ? 'si' : ''}" id="sp-pers">${pers ? maiuscola(testoOgni(b.ogniMesi)) : 'Personalizzato'}</button></div></div>
      <label class="campo"><span>Prossima scadenza</span><input id="sp-data" type="date" value="${b.prossima}"></label>`;
  } else if (perLavoro) {
    // (19/12 sera, il titolare) scelto il lavoro, restano solo lui in alto: via l'elenco e Cerca. Toccandolo si torna a scegliere.
    const scelto = lavori.find(x => x.id === b.lavoroId);
    corpo = (scelto ? `<div class="campo"><span>Per quale lavoro?</span>
        <div class="sp-lavori"><button type="button" class="sp-lav si sp-scelto" id="sp-lav-cambia" aria-label="Cambia lavoro">${CF_SEGNO}<span>${sicuro(scelto.nome)}<small>${sicuro(maiuscola(nomeGiorno(scelto.data)))}${scelto.cosa ? ' · ' + sicuro(scelto.cosa) : ''}</small></span><em>Cambia</em></button></div></div>
` : `<div class="campo"><span>Per quale lavoro?</span>
        <label class="cerca sp-cerca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg><input id="sp-lav-cerca" type="search" autocomplete="off" placeholder="Cerca un cliente o un lavoro" aria-label="Cerca un cliente o un lavoro" value="${sicuro(_spLavCerca)}"></label>
        <div id="sp-lav-lista">${listaLavoriSpesa()}</div></div>
`)+(b.vociLav || []).map((v, i) => `<div class="sp-voce"><input class="sp-voce-nome" data-vn="${i}" value="${sicuro(v.tipo)}" aria-label="Cos’è" autocapitalize="sentences" autocomplete="off"><label class="sp-voce-cifra"><input data-vi="${i}" value="${cifraVoce(v.importo)}" inputmode="decimal" aria-label="Quanto" autocomplete="off" size="5"><b>€</b></label><button type="button" class="sp-voce-via" data-via="${i}" aria-label="Togli ${sicuro(v.tipo)}">${iconaLinea('chiudi')}</button></div>`).join('')+`
      <label class="campo"><span>${(b.vociLav || []).length ? 'Un’altra spesa: cos’è' : 'Cos’è'}</span><input id="sp-cosa-lav" value="${sicuro(b.cosa || '')}" placeholder="Es. terra, noleggio, smaltimento" autocapitalize="sentences" autocomplete="off"></label>
      <div class="chips piccoli sp-rapidi" id="sp-rapidi">${chipsConAltri(costiNomi(), costiPrincipali(), b.cosa, _spCostiTutti, 'data-cosa', 'sp-costi-altri')}</div>
      <div class="campo">${htmlRotella({ idValore: 'sp-importo', etichetta: 'Quanto', valore: b.importo, riempi: true, grande: true, sugg: 'conti' })}</div>
      <button type="button" class="kc-agg sp-altra" id="sp-altra">${iconaLinea('piu')}Aggiungi un’altra spesa</button>`;
  } else {
    const cats = TIPI_SPESA.includes(b.tipo) || !b.tipo ? TIPI_SPESA : [...TIPI_SPESA, b.tipo];   // una spesa vecchia col nome scritto a mano resta scelta
    corpo = `<div class="campo"><span>Categoria</span><div class="chips piccoli" id="sp-tipi">${chipsConAltri(cats, speseprincipali(), b.tipo, _spCatTutte, 'data-t', 'sp-cat-altri')}</div></div>
      <label class="campo"><span>Nome</span><input id="sp-nota" value="${sicuro(b.nota || '')}" placeholder="Es. tosaerba nuovo" autocapitalize="sentences" autocomplete="off"></label>
      <div class="campo">${htmlRotella({ idValore: 'sp-importo', etichetta: 'Quanto', valore: b.importo, riempi: true, grande: true, sugg: 'conti' })}</div>
      <label class="campo"><span>Giorno</span><input id="sp-data" type="date" value="${b.data}"></label>
      ${b.modo && b.modo !== 'una' ? `<small class="nota-campo">Questa spesa è di prima e si conta ${b.modo === 'divisa' ? `divisa in ${b.mesi} mesi` : b.modo === 'mese' ? 'ogni mese' : 'ogni anno'}. Le spese che si ripetono adesso vanno nei Costi fissi.</small>` : ''}`;
  }
  $('sp-corpo').innerHTML = barra + corpo + `
    <p class="errore" id="sp-errore" hidden></p>
    <div class="s-azioni sp-piede">${spesaAperta ? `<button type="button" class="pericolo" id="sp-togli">${iconaLinea('cestino')}Elimina spesa <small>· tieni premuto</small></button>` : '<button type="button" class="salva" id="sp-salva">Salva</button>'}</div>`;
  if (!$('spesa-pop').hidden) montaRotelle($('sp-corpo'));
  $('sp-corpo').querySelectorAll('[data-per]').forEach(x => { x.onclick = () => { spesaAggiorna(b, { per: x.dataset.per, importo: leggiImporto($('sp-importo').value) ?? b.importo }); disegnaSpesa(); }; });
  // (19/12, collaudo) l'errore va sotto la casella sbagliata, in rosso: prima finiva in fondo, nascosto dietro Salva
  const erroreSp = (testo, campo) => { const e = $('sp-errore'); e.textContent = testo; e.hidden = false; (campo.closest('.campo') || campo).after(e); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  // Spesa già salvata: ogni cambio si salva da solo (se c'è un importo). Spesa nuova: si salva col tasto Salva.
  const leggi = () => {
    spesaAggiorna(b, { importo: leggiImporto($('sp-importo').value) });
    if (perLavoro) { spesaAggiorna(b, { cosa: $('sp-cosa-lav').value.trim() }); return; }
    if (perFisso) { const d = $('sp-data').value; spesaAggiorna(b, { nota: $('sp-nota').value.trim(), prossima: d || b.prossima, dataAMano: b.dataAMano || (!!d && d !== b.prossima) }); return; }
    spesaAggiorna(b, { nota: $('sp-nota').value.trim(), data: $('sp-data').value || b.data });
    if (spesaAperta && b.importo) { spesaAggiorna(spesaAperta, b); dbSalva(); disegnaConti(); segnaSalvato($('spesa-pop')); }
  };
  $('sp-chiudi').onclick = () => { if (spesaAperta) leggi(); $('spesa-pop').hidden = true; };
  $('sp-importo').onchange = leggi;
  if (perFisso) {
    $('sp-nota').onchange = leggi; $('sp-data').onchange = leggi;
    if ($('sp-cf-altri')) $('sp-cf-altri').onclick = () => { leggi(); _spCatTutte = !_spCatTutte; disegnaSpesa(); };
    $('sp-cat-fisso').querySelectorAll('[data-cf]').forEach(x => { x.onclick = () => { leggi(); spesaAggiorna(b, { catFisso: x.dataset.cf }); disegnaSpesa(); }; });
    $('sp-corpo').querySelectorAll('.sp-ogni [data-m]').forEach(x => { x.onclick = () => { leggi(); spesaAggiorna(b, { ogniMesi: +x.dataset.m }); disegnaSpesa(); }; });
    $('sp-pers').onclick = () => { leggi(); apriMesiRic(b.ogniMesi, n => { spesaAggiorna(b, { ogniMesi: n }); disegnaSpesa(); }); };
  } else if (perLavoro) {
    const agganciaLista = () => {
      $('sp-lav-lista').querySelectorAll('[data-lav]').forEach(x => { x.onclick = () => { leggi(); spesaAggiorna(b, { lavoroId: +x.dataset.lav }); disegnaSpesa(); }; });
      if ($('sp-lav-altri')) $('sp-lav-altri').onclick = () => { leggi(); _spLavoriTutti = !_spLavoriTutti; disegnaSpesa(); };
    };
    if ($('sp-lav-cambia')) $('sp-lav-cambia').onclick = () => { leggi(); spesaAggiorna(b, { lavoroId: null }); disegnaSpesa(); };
    else agganciaLista();
    if ($('sp-lav-cerca')) $('sp-lav-cerca').oninput = e => { _spLavCerca = e.target.value; $('sp-lav-lista').innerHTML = listaLavoriSpesa(); agganciaLista(); };
    $('sp-cosa-lav').onchange = leggi;
    // (19/12 sera, il titolare) più spese sullo stesso lavoro: "+ Aggiungi un'altra spesa" mette da parte questa e svuota le caselle
    $('sp-altra').onclick = () => {
      leggi();
      if (!b.importo) { erroreSp('Scrivi quanto hai speso', $('sp-importo')); return; }
      b.vociLav = [...(b.vociLav || []), { tipo: maiuscola(b.cosa || 'Spesa'), importo: b.importo }];
      spesaAggiorna(b, { cosa: '', importo: null }); disegnaSpesa(); $('sp-cosa-lav').focus();
    };
    // (19/12 sera, il titolare) le spese già messe si correggono lì sulla riga: nome e cifra
    $('sp-corpo').querySelectorAll('[data-vn]').forEach(x => { x.onchange = () => { const v = b.vociLav[+x.dataset.vn]; v.tipo = maiuscola(x.value.trim() || v.tipo); x.value = v.tipo; }; });
    $('sp-corpo').querySelectorAll('[data-vi]').forEach(x => { x.onchange = () => { const v = b.vociLav[+x.dataset.vi], n = leggiImporto(x.value); if (n > 0) v.importo = n; x.value = cifraVoce(v.importo); }; });
    $('sp-corpo').querySelectorAll('[data-via]').forEach(x => { x.onclick = () => { leggi(); b.vociLav.splice(+x.dataset.via, 1); disegnaSpesa(); }; });
    if ($('sp-costi-altri')) $('sp-costi-altri').onclick = () => { leggi(); _spCostiTutti = !_spCostiTutti; disegnaSpesa(); };
    // (19/12 sera, il titolare) i tasti rapidi scrivono Cos'è con un tocco
    $('sp-rapidi').querySelectorAll('[data-cosa]').forEach(x => { x.onclick = () => {
      $('sp-cosa-lav').value = x.dataset.cosa; leggi();
      $('sp-rapidi').querySelectorAll('.chip').forEach(c => c.classList.toggle('attivo', c === x));
    }; });
  } else {
    $('sp-nota').onchange = leggi; $('sp-data').onchange = leggi;
    if ($('sp-cat-altri')) $('sp-cat-altri').onclick = () => { leggi(); _spCatTutte = !_spCatTutte; disegnaSpesa(); };
    $('sp-tipi').querySelectorAll('.chip[data-t]').forEach(x => { x.onclick = () => { spesaAggiorna(b, { tipo: x.dataset.t }); leggi(); disegnaSpesa(); }; });
  }
  if ($('sp-togli')) tieniPremutoPer($('sp-togli'), () => {   // (19/12) si tiene premuto, come le altre cose da eliminare
    const i = spese.indexOf(spesaAperta), tolta = spesaRimuovi(spesaAperta);
    $('spesa-pop').hidden = true; dbSalva(); disegnaConti();   // (12/12) prima non si salvava sul telefono
    avvisa(`Eliminata: ${tolta.tipo}`, { etichetta: 'Annulla', fai: () => { spesaReinserisci(tolta, i); dbSalva(); disegnaConti(); } });
  });
  if ($('sp-salva')) $('sp-salva').onclick = () => {
    leggi();
    if (perFisso) {
      if (!b.nota) { erroreSp('Scrivi il nome del costo', $('sp-nota')); return; }
      if (!b.importo) { erroreSp('Scrivi quanto paghi', $('sp-importo')); return; }
      if (!b.prossima) { erroreSp('Scegli la prossima scadenza', $('sp-data')); return; }
      nuovaRicorrente({ nome: maiuscola(b.nota), importo: b.importo, frequenza: freqDaMesi(b.ogniMesi), ogniMesi: b.ogniMesi, prossima: b.prossima, categoria: b.catFisso });
      $('spesa-pop').hidden = true; disegnaConti(); if (typeof tutto === 'function') tutto();
      avvisa(`Costo fisso: ${maiuscola(b.nota)} ${euro(b.importo)} ${testoOgni(b.ogniMesi)}`);
      return;
    }
    if (perLavoro) {
      const l = lavori.find(x => x.id === b.lavoroId);
      if (!l) { erroreSp('Tocca il lavoro di questa spesa', $('sp-corpo').querySelector('.sp-lavori') || $('sp-cosa-lav')); return; }
      const tutte = [...(b.vociLav || []), ...(b.importo ? [{ tipo: maiuscola(b.cosa || 'Spesa'), importo: b.importo }] : [])];
      if (!tutte.length) { erroreSp('Scrivi quanto hai speso', $('sp-importo')); return; }
      if (!l.costi) l.costi = { generale: null, voci: [] };
      if (!Array.isArray(l.costi.voci)) l.costi.voci = [];
      tutte.forEach(v => l.costi.voci.push({ ...v, libero: true }));
      $('spesa-pop').hidden = true; dbSalva(); disegnaConti(); if (typeof tutto === 'function') tutto();
      avvisa(tutte.length > 1 ? `${tutte.length} spese aggiunte ai costi di ${l.nome}` : `Spesa aggiunta ai costi di ${l.nome}`);
      return;
    }
    if (!String(b.tipo || '').trim()) { erroreSp('Tocca la categoria', $('sp-tipi')); return; }
    if (!b.importo) { erroreSp('Scrivi quanto hai speso', $('sp-importo')); return; }
    const { per, lavoroId, cosa, ...dati } = b;
    if (spesaAperta) spesaAggiorna(spesaAperta, dati); else spesaAggiungi({ ...dati, modo: 'una', id: Math.max(0, ...spese.map(x => x.id)) + 1 });
    $('spesa-pop').hidden = true; dbSalva(); disegnaConti();   // (12/12) prima restava solo in memoria: chiudendo l'app si perdeva
  };
}
$('spesa-pop').addEventListener('click', e => { if (e.target === $('spesa-pop')) $('spesa-pop').hidden = true; });
