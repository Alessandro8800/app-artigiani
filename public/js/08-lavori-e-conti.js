// Parte 08 di 11: lavori e conti
// Qui dentro: Dettaglio di un lavoro, lavori ricorrenti, conti (grafici e totali), spese.

// ======== DETTAGLIO LAVORO ========
function eliminaLavoroConAnnulla(l) {
  const idx = lavori.indexOf(l);
  if (idx < 0) return;
  lavoroRimuovi(l);
  chiudiLavoro(); tutto();
  avvisa('Lavoro eliminato', { etichetta: 'Annulla', fai: () => { lavoroReinserisci(l, idx); tutto(); } });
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
  if (vai === 'ore') { const d = $('l-tendina-orario'); if (d) { d.open = true; setTimeout(() => { $('l-ore-fatte')?.scrollIntoView({ block: 'center' }); $('l-orevere-h')?.focus(); }, 80); } }
}
function chiudiLavoro() {
  lavoroModo = 'modifica';
  $('lavoro').hidden = true;
  if ($('scheda').hidden && $('giorno-panel').hidden) document.body.classList.remove('bloccato'); else if (!$('scheda').hidden) disegnaScheda();
  tutto();
  if (!$('giorno-panel').hidden && typeof _gpGiorno === 'string') apriGiornoPanel(_gpGiorno);   // il giorno sotto, aggiornato
}
// (16/12, scelta del titolare) "Con chi?" nella tendina Orario: solo se lavori con altre persone e ne hai almeno una
// (16/12, scelta del titolare) Qui solo i DIPENDENTI (si mettono una volta in Profilo: niente "+ Nuovo").
// I collaboratori si mettono in Costi, con le loro ore: qui si vedono solo nel conto delle ore di lavoro.
// (16/12, scelta del titolare) tolta la scelta "contano per tutti / le mie": i Conti usano già solo le tue ore
function htmlConChi(l) {
  const dip = DIPENDENTI.filter(d => d.nome && eDipendente(d));
  // (16/12, scelta del titolare) solo quando le ore del lavoro ci sono (inizio e fine, cronometro o ore scritte): senza, il conto delle ore non ha senso
  if (!lavoriConAltri() || oreDelLavoro(l) == null) return '';
  const chi = conChiDi(l), c = n => chi.some(x => normalizza(x) === normalizza(n));
  const coll = personaleDi(l), dipScelti = dip.filter(d => c(d.nome));
  // (16/12, scelta del titolare) chi ha solo collaboratori non vede mai Con chi?: è solo per chi ha dipendenti
  if (!dip.length) return '';
  const o = oreDelLavoro(l), ol = orePersone(l);
  return `<div class="campo" id="l-conchi"><span>Con chi?</span>
    ${dip.length ? `<div class="chips piccoli"><button type="button" class="chip${dipScelti.length ? '' : ' attivo'}" data-conchi="" aria-pressed="${!dipScelti.length}">${coll.length ? 'Nessun dipendente' : 'Solo io'}</button>${dip.map(d =>
      `<button type="button" class="chip${c(d.nome) ? ' attivo' : ''}" data-conchi="${sicuro(d.nome)}" aria-pressed="${c(d.nome)}">${sicuro(d.nome)}</button>`).join('')}</div>` : ''}
    ${coll.length ? `<small class="nota-campo">Dai Costi: ${coll.map(v => `${sicuro(v.chi)} ${v.ore ? fmtDurata(v.ore) : '(ore da mettere)'}`).join(', ')}</small>` : ''}
    ${chi.length ? `
    <div class="ore-due"><div><small>Ore di orologio</small><b>${o != null ? fmtDurata(o) : '—'}</b></div><div><small>Ore di lavoro</small><b class="${ol != null && ol !== o ? 'su' : ''}">${ol != null ? fmtDurata(ol) : '—'}</b>${ol != null && ol !== o ? `<small>${chi.length + 1} persone</small>` : ''}</div></div>` : ''}
  </div>`;
}
function collegaConChi(l) {
  const box = $('l-conchi'); if (!box) return;
  // l.conChi tiene solo i dipendenti scelti; i collaboratori stanno nei Costi
  const dipDi = () => conChiDi(l).filter(n => eDipendente(DIPENDENTI.find(d => normalizza(d.nome) === normalizza(n))));
  box.querySelectorAll('[data-conchi]').forEach(b => { b.onclick = () => {
    const n = b.dataset.conchi, ora = dipDi();
    if (!n) lavoroAggiorna(l, { conChi: [] });
    else if (ora.some(x => normalizza(x) === normalizza(n))) lavoroAggiorna(l, { conChi: ora.filter(x => normalizza(x) !== normalizza(n)) });
    else lavoroAggiorna(l, { conChi: [...ora, n] });
    dbSalva(); disegnaLavoro();
  }; });
}
const leggiImporto = v => { const n = leggiPrezzo(String(v || '')); return n == null || Number.isNaN(n) ? null : n; };
const virgola = n => n == null ? '' : String(n).replace('.', ',');
// Numero con − e +; toccando il numero si scrive a mano
const numero = (chiave, valore, unita) => `<div class="contatore-mini"><button type="button" data-n="${chiave}" data-d="-1" aria-label="Meno">−</button><button type="button" class="num" data-n="${chiave}" aria-label="Scrivi il valore">${virgola(valore)} ${unita}</button><button type="button" data-n="${chiave}" data-d="1" aria-label="Più">+</button></div>`;

let _annullaTimer = null;
// (13/12) La scritta dell'ora di fine nella scheda del lavoro; si aggiorna quando cambi la durata
// (16/12) Solo la fine scelta da lui; se non c'è: "Fine…" da toccare
const htmlFine = l => { const f = fineScelta(l); return f ? 'Fine ' + f.replace(/^0(?=\d:)/, '') : 'Fine…'; };
function aggiornaFine(l) { const c = $('l-fine-chip'), i = $('l-fine'); if (!c || !i) return; c.firstChild.textContent = htmlFine(l); i.value = fineScelta(l) || oraPiuOre(l.ora, l.durata || 1) || ''; }   // (19/12) propone la fine con la durata vera, non sempre +1 ora
// (17/12 sera) Nel lavoro fatto: se è durato più giorni si conta a giorni, sennò a ore; senza ore: + Metti le ore
function htmlDurataFatto(l) {
  const g = giorniDelLavoro(l), o = oreDelLavoro(l);
  if (g > 1) return `<b>${g} giorni${l.prezzo ? ' · ' + euro(arrotonda(l.prezzo / g)) + ' al giorno' : ''}</b>`;
  if (o == null) return '<button type="button" class="chip l-metti-ore" id="l-metti-ore">+ Metti le ore</button>';
  const altri = orePersone(l) !== o ? ` <small class="ore-previste">· ${fmtDurata(orePersone(l))} di lavoro, con ${sicuro(conChiDi(l).join(', '))}</small>` : '';
  return `<b>${fmtDurata(o)}${l.prezzo && o > 0 ? ' · ' + euro(arrotonda(l.prezzo / o)) + " all'ora" : ''}${altri}</b>`;
}
function disegnaLavoro() {
  clearTimeout(_annullaTimer);
  const l = lavoroAperto, c = datiCliente(l.nome);
  if (!l.costi) lavoroAggiorna(l, { costi: { generale: null, voci: [] } });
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
      : 'da incassare';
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
        <div class="l-report-riga"><span>Data</span><b>${dataBreve(l.data)}</b></div>
        <!-- (17/12 sera, prova prove/home-tutto) Durata: in ore (con quanto hai preso all'ora) o in giorni (quanto al giorno), o + Metti le ore -->
        <div class="l-report-riga"><span>Durata</span>${htmlDurataFatto(l)}</div>
        ${(l.sessioni || []).length > 1 ? elencoEspandibile('lavoro-giornate:' + l.id, l.sessioni.map(g => `<div class="l-report-riga l-giornata"><span>${sicuro(nomeGiorno(g.data))}</span><b>${fmtDurata(g.ore)}</b></div>`)) : ''}
      </div>
      ${l.note ? `<div class="l-nota-piena"><small>Note</small><div>${sicuro(l.note)}</div></div>` : ''}
      <div class="l-azioni-righe">
        <button type="button" class="pr-riga" id="l-modifica-btn"><span class="pr-nome">Modifica</span><span class="pr-valore">orario, prezzo, costi</span>${FRECCIA_RIGA}</button>
        <!-- (16/12) tolto dall'Orario: un lavoro segnato fatto per sbaglio si rimette da fare da qui -->
        ${l.fatto ? `<button type="button" class="pr-riga" id="l-dafare-btn"><span class="pr-nome">Rimetti da fare</span><span class="pr-valore"></span>${FRECCIA_RIGA}</button>` : ''}
      </div>
      <div class="in-fondo"><button type="button" class="l-btn-annulla" id="l-elimina-btn">${iconaLinea('cestino')}Elimina lavoro <small>· tieni premuto</small></button></div>`;
    $('l-cliente').onclick = () => { const nome = l.nome; lavoroDaRiaprire = l.id; $('lavoro').hidden = true; lavoroModo = 'modifica'; tutto(); if ($('scheda').hidden || schedaNome !== nome) apriScheda(nome); else disegnaScheda(); };
    $('l-modifica-btn').onclick = () => { lavoroModo = 'modifica'; disegnaLavoro(); };
    if ($('l-dafare-btn')) $('l-dafare-btn').onclick = () => { lavoroSegnaFatto(l, false); lavoroModo = 'modifica'; tutto(); disegnaLavoro(); };
    if ($('l-metti-ore')) $('l-metti-ore').onclick = () => apriLavoro(l.id, 'ore');
    tieniPremutoPer($('l-elimina-btn'), () => eliminaLavoroConAnnulla(l));
    return;
  }
  // (9/12) Il vecchio "Costi del lavoro" senza nome diventa una voce come le altre (si vede cos'è e si può togliere)
  if (l.costi.generale != null) {
    if (l.costi.generale > 0) l.costi.voci.unshift({ tipo: 'Costi senza nome', importo: l.costi.generale });
    l.costi.generale = null; dbSalva();
  }
  const voci = l.costi.voci;
  const quantiPers = voci.filter(v => v.tipo === 'Personale').length;
  let nPers = 0;
  const togli = i => `<button type="button" class="togli" data-i="${i}" aria-label="Togli">✕</button>`;
  // Personale: una riga per persona (se aiuta solo metà del lavoro, metti le sue ore); altro costo: nome e cifra
  // (15/12) Personale: il nome di chi ti aiuta (si scrive, o si sceglie con ▾ tra quelli già salvati, che portano il loro costo all'ora)
  const FRECCIA_GIU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['giu'] + '</svg>';
  const giaNelLavoro = d => !d.nome || voci.some(v => v.tipo === 'Personale' && normalizza(v.chi || '') === normalizza(d.nome));   // (15/12) chi è già nel lavoro, anche in questa riga, non si ripropone
  const usaDip = d => { const k = DIPENDENTI.indexOf(d); if (k > 0) { DIPENDENTI.splice(k, 1); DIPENDENTI.unshift(d); } };   // chi usi va in cima
  // (16/12) I dipendenti non sono un costo del lavoro (sono pagati a mese): qui solo chi lavora a ore
  const listaDip = i => DIPENDENTI.map((d, k) => giaNelLavoro(d) || eDipendente(d) ? '' :
    `<button type="button" class="pers-dip" data-i="${i}" data-d="${k}"><span>${sicuro(d.nome)}</span><small>${virgola(d.tariffa)} € all'ora</small></button>`
    ).join('') + `<button type="button" class="pers-nuova" data-i="${i}">+ Nuova persona</button>`;
  const riga = (v, i) => v.tipo === 'Personale'
    ? `<div class="costo-voce pers-voce"><div class="costo-testa"><span class="pers-chi"><input class="pers-nome" data-i="${i}" value="${sicuro(v.chi || '')}" placeholder="Collaboratore${quantiPers > 1 ? ' ' + (++nPers) : ''}" autocapitalize="words" autocomplete="off" aria-label="Chi ti ha aiutato"><button type="button" class="pers-scegli" data-i="${i}" aria-label="Scegli tra chi ti aiuta di solito" aria-expanded="false">${FRECCIA_GIU}</button></span><b>${euro(importoVoce(v))}</b>${togli(i)}</div>
        <div class="pers-lista" hidden>${listaDip(i)}</div>
        <div class="personale"><label class="pers-campo"><input type="text" data-i="${i}" data-k="h" inputmode="numeric" autocomplete="off" placeholder="0" value="${oreMin(v.ore)[0]}" aria-label="Ore"><span>ore</span></label><label class="pers-campo"><input type="text" data-i="${i}" data-k="m" inputmode="numeric" autocomplete="off" placeholder="0" value="${oreMin(v.ore)[1]}" aria-label="Minuti"><span>min</span></label><label class="pers-campo"><span>€ all'ora</span><input type="text" data-i="${i}" data-k="tariffa" inputmode="decimal" autocomplete="off" placeholder="0" value="${virgola(v.tariffa)}"></label></div></div>`
    : `<div class="costo-voce riga-unica">${v.libero ? `<input class="costo-nome" data-nome="${i}" value="${sicuro(v.tipo)}" placeholder="Es. benzina" autocapitalize="sentences" aria-label="Cos'è questo costo">` : `<span class="etichetta">${sicuro(v.tipo)}</span>`}<span class="con-euro"><input data-i="${i}" inputmode="decimal" value="${virgola(v.importo)}" placeholder="0" aria-label="Importo ${sicuro(v.tipo || 'costo')}"></span>${togli(i)}</div>`;
  const nomiCosti = costiNomi();
  const principali = nomiCosti.filter(n => costiPrincipali().includes(n)).slice(0, 3);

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
        ${l.fatto ? `<div class="campo" id="l-ore-fatte"><span>${oreDelLavoro(l) == null ? '<b class="ore-mancano">Quanto ci hai messo?</b>' : 'Ore fatte'}${l.oreVere == null && oreDaOrari(l) != null ? ` <small class="ore-previste">dagli orari ${fmtDurata(oreDaOrari(l))}</small>` : ''}</span>${htmlOreFatte(l)}</div>` : ''}
        ${htmlConChi(l)}
        <!-- (16/12, scelta del titolare) tolto "Segna come fatto" dall'Orario: lì non ha senso. Fatto: la spunta sulla carta o il menu (tieni premuto), che ha anche "Rimetti da fare" -->
      </div>
    </details>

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
        ${voci.length ? `<div class="costi-voci">${elencoEspandibile('lavoro-costi:' + l.id, voci.map(riga))}</div>` : '<small class="nota-campo">Quanto ti è costato questo lavoro: tocca cosa aggiungere.</small>'}
        <!-- (16/12, scelta del titolare) "+ Collaboratore" c'è sempre, anche con "Lavori da solo": chi crei qui va nel Profilo. I collaboratori si mettono qui, con le loro ore (anche 3 su 6). I dipendenti no: sono pagati a mese e si scelgono in Orario › Con chi? -->
        ${quantiPers ? '<button type="button" class="rapido pers-aggiungi" data-t="Personale">+ Collaboratore</button>' : ''}
        <div class="chips piccoli" id="l-rapidi">
          ${quantiPers ? '' : '<button type="button" class="chip rapido" data-t="Personale">+ Collaboratore</button>'}
          ${principali.map(t => `<button type="button" class="chip rapido" data-t="${sicuro(t)}">+ ${sicuro(t)}</button>`).join('')}
          <button type="button" class="chip rapido" data-t="" data-libero="1">+ Altro</button>
        </div>
        ${costi != null && voci.length > 1 ? `<div class="l-totale-voci"><span>Totale costi</span><b>${euro(costi)}</b></div>` : ''}
      </div>
    </details>

    <details class="l-tendina">
      <summary>Cosa c'è da fare<small class="l-sum-dett">${sicuro(l.cosa || '—')}</small></summary>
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

    <div class="in-fondo">
      <button type="button" class="l-btn-annulla" id="l-btn-annulla">${iconaLinea('cestino')}Elimina lavoro <small>· tieni premuto</small></button>
      <div class="l-annulla-conto" id="l-annulla-conto" hidden>
        <div class="l-annulla-bar-wrap"><div class="l-annulla-bar-progr" id="l-annulla-progr"></div></div>
        <button type="button" class="l-annulla-conto-btn" id="l-annulla-no">Non eliminare</button>
      </div>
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
  $('l-annulla-no').onclick = () => {
    clearTimeout(_annullaTimer);
    $('l-annulla-conto').hidden = true;
    const p = $('l-annulla-progr');
    p.style.transition = 'none'; p.style.width = '100%';
    setTimeout(() => { p.style.transition = ''; }, 50);
  };
  // Costi rapidi: si aggiunge la voce; il personale parte dalle ore del lavoro e dal costo all'ora delle Impostazioni.
  // "Altro": una voce col nome da scrivere. La tendina resta aperta e si va subito alla casella giusta.
  $('l-corpo').querySelectorAll('.rapido').forEach(b => {
    b.onclick = () => {
      const t = b.dataset.t;
      // (15/12) Personale: mette subito la persona usata per ultima (che non c'è già nel lavoro), col suo costo all'ora
      const prima = t === 'Personale' ? DIPENDENTI.find(d => !giaNelLavoro(d) && !eDipendente(d)) : null;
      if (prima) usaDip(prima);
      voci.push(t === 'Personale' ? { tipo: t, ore: oreDelLavoro(l) != null ? oreDelLavoro(l) : Math.min(l.durata || 2, oreGiornata * 10), tariffa: prima ? prima.tariffa : costoOrario, ...(prima ? { chi: prima.nome } : {}) }
        : b.dataset.libero ? { tipo: '', importo: null, libero: true } : { tipo: t, importo: null });
      dbSalva(); disegnaLavoro();
      const ultima = [...$('l-corpo').querySelectorAll('.costo-voce')].pop();
      const casella = ultima && (b.dataset.libero ? ultima.querySelector('.costo-nome') : t === 'Personale' ? (prima ? null : ultima.querySelector('.pers-nome')) : ultima.querySelector('.con-euro input'));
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
    b.onclick = () => { const i = +b.dataset.i, tolta = voci.splice(i, 1)[0]; dbSalva(); disegnaLavoro(); avvisa(`Tolto: ${tolta.tipo || 'costo'}`, { etichetta: 'Annulla', fai: () => { voci.splice(i, 0, tolta); dbSalva(); if (!$('lavoro').hidden) disegnaLavoro(); } }); };
  });
  // Personale: casella diretta per ore e costo all'ora
  $('l-corpo').querySelectorAll('.personale input').forEach(inp => {
    // (15/12) "3,5" e "3.5" valgono uguale; la cifra resta nella casella e il totale della persona si aggiorna subito
    const aggiorna = salva => {
      const voce = voci[+inp.dataset.i], k = inp.dataset.k;
      if (k === 'h' || k === 'm') {   // (15/12) ore e minuti in due caselle
        const box = inp.closest('.personale'), n = x => +((box.querySelector(`[data-k="${x}"]`).value || '').replace(/\D/g, '')) || 0;
        voce.ore = alMinuto(n('h') + n('m') / 60);
      } else {
        const v = leggiImporto(inp.value);
        if (v == null && inp.value.trim()) return;   // scritta a metà ("3,"): aspetto
        voce[k] = v == null ? 0 : v;
      }
      const b = inp.closest('.costo-voce').querySelector('.costo-testa b'); if (b) b.textContent = euro(importoVoce(voce));
      if (salva) { if (inp.dataset.k === 'tariffa') ricordaDip(voce); dbSalva(); ridisegnaFuoriDaiCosti(); }
    };
    inp.oninput = () => aggiorna(false);
    inp.onchange = () => aggiorna(true);
    inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
  });
  $('l-corpo').querySelectorAll('.pers-nuova').forEach(b => {
    b.onmousedown = e => e.preventDefault();
    // (15/12) "+ Nuova persona": la casella del nome si svuota, il costo torna a quello di base, il cursore va sul nome
    b.onclick = () => {
      const voce = voci[+b.dataset.i], box = b.closest('.costo-voce'), inp = box.querySelector('.pers-nome');
      voce.chi = ''; voce.tariffa = costoOrario; dbSalva();
      inp.value = ''; const t = box.querySelector('[data-k="tariffa"]'); if (t) t.value = virgola(costoOrario);
      box.querySelector('.costo-testa b').textContent = euro(importoVoce(voce));
      box.querySelector('.pers-lista').hidden = true; box.querySelector('.pers-scegli').setAttribute('aria-expanded', 'false');
      inp.focus();
    };
  });
  // (15/12) Chi ti aiuta: nome scritto o scelto con ▾; chi ha nome e costo all'ora si ricorda da solo per la prossima volta
  const trovaDip = nome => !nome ? undefined : DIPENDENTI.find(d => normalizza(d.nome) === normalizza(nome || ''));
  const ricordaDip = voce => {   // (15/12) chi usi va in cima all'elenco
    if (!voce.chi || !(voce.tariffa > 0)) return;
    const d = trovaDip(voce.chi);
    // (16/12) un collaboratore nuovo va nel Profilo, che passa a "Lavori con altre persone: Sì"
    if (d) { if (!eDipendente(d)) d.tariffa = voce.tariffa; usaDip(d); } else { DIPENDENTI.unshift({ nome: voce.chi, tipo: 'ore', tariffa: voce.tariffa }); conAltri = true; }
  };
  $('l-corpo').querySelectorAll('.pers-scegli').forEach(b => {
    b.onmousedown = e => e.preventDefault();   // il nome scritto non perde il cursore
    b.onclick = () => { const lista = b.closest('.costo-voce').querySelector('.pers-lista'); lista.hidden = !lista.hidden; b.setAttribute('aria-expanded', String(!lista.hidden)); };
  });
  $('l-corpo').querySelectorAll('.pers-dip').forEach(b => {
    b.onmousedown = e => e.preventDefault();
    b.onclick = () => { const voce = voci[+b.dataset.i], d = DIPENDENTI[+b.dataset.d]; voce.chi = d.nome; voce.tariffa = d.tariffa; usaDip(d); dbSalva(); disegnaLavoro(); };
  });
  $('l-corpo').querySelectorAll('.pers-nome').forEach(inp => {
    inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
    inp.onchange = () => {
      const voce = voci[+inp.dataset.i], nome = maiuscola(inp.value.trim().replace(/\s+/g, ' '));
      voce.chi = nome; inp.value = nome;
      const d = trovaDip(nome), box = inp.closest('.costo-voce');
      // (16/12) un dipendente non è un costo del lavoro: si sceglie in Orario › Con chi?
      if (eDipendente(d)) { voce.chi = ''; inp.value = ''; dbSalva(); avvisa(`${d.nome} è un dipendente: sceglilo in Orario › Con chi?`); return; }
      if (d) { usaDip(d); voce.chi = d.nome; inp.value = d.nome; voce.tariffa = d.tariffa; const t = box.querySelector('[data-k="tariffa"]'); if (t) t.value = virgola(d.tariffa); box.querySelector('.costo-testa b').textContent = euro(importoVoce(voce)); }
      else ricordaDip(voce);
      box.querySelector('.pers-lista').hidden = true;
      dbSalva(); ridisegnaFuoriDaiCosti();
    };
  });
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
const speseprincipali = () => { const s = SPESE_STELLE.filter(n => TIPI_SPESA.includes(n)).slice(0, 3); return s.length ? s : TIPI_SPESA.slice(0, 3); };
const costiStelle = () => datiAttivita.costiStelle || (datiAttivita.costiStelle = []);
// (9/12) I nomi dei costi (Terra, Piante…). In certi telefoni erano rimasti importi vecchi (50, 80, 100…): non sono nomi, si usano quelli di base
const COSTI_DI_BASE = ['Terra', 'Piante', 'Concime', 'Attrezzature', 'Noleggio', 'Carburante', 'Smaltimento'];
const costiNomi = () => { const n = COSTI_RAPIDI.filter(t => typeof t === 'string' && t.trim() && isNaN(+t)); return n.length ? n : COSTI_DI_BASE; };
const costiPrincipali = () => { const tutti = costiNomi(), s = tutti.filter(n => costiStelle().includes(n)).slice(0, 3); return s.length ? s : tutti.slice(0, 3); };
const MODI_SPESA = { una: 'Una volta', mese: 'Ogni mese', anno: 'Ogni anno', divisa: 'Divisa in mesi' };
// (18/12, chiesto dal titolare) Ogni tipo di spesa sa se di solito è una volta, ogni mese o ogni anno (Profilo › Tipi di spesa):
// scegliendolo in Nuova spesa, "Come la conto" si mette da solo. Si salva in datiAttivita.modiSpesa (con la tua attività).
const MODI_TIPO_BASE = { Telefono: 'mese', Assicurazione: 'anno', Commercialista: 'anno' };
const modiSpesa = () => datiAttivita.modiSpesa || (datiAttivita.modiSpesa = {});
const modoTipoSpesa = t => modiSpesa()[t] || MODI_TIPO_BASE[t] || 'una';
const MODI_CORTI = { mese: 'Al mese', anno: 'All’anno', divisa: 'In mesi' };   // (17/12 sera) sulla barra divisa, senza andare a capo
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
// { id, nome, importo, frequenza: 'mensile'|'trimestrale'|'annuale', prossima: 'YYYY-MM-DD', categoria }
const speseRicorrenti = [];

// (19/12, controllo) giorno = il giorno di scadenza scelto all'inizio: dal 31, dopo febbraio (28) si torna al 31
function _avanzaData(isoDate, frequenza, giorno) {
  const mesi = frequenza === 'mensile' ? 1 : frequenza === 'trimestrale' ? 3 : 12;
  return iso(piuMesi(daIso(isoDate), mesi, giorno));
}

// ======== LAVORI RICORRENTI ========
function nuovaRicorrente({ nome, importo, frequenza, prossima, categoria }) {
  speseRicorrenti.push({ id: String(Date.now()), nome, importo: +importo, frequenza, prossima, categoria: categoria || 'Altro' });
  dbSalva();
}

function avanzaRicorrente(id) {
  const r = speseRicorrenti.find(x => x.id === id);
  if (!r) return;
  // (19/12) la quota fissa INPS segue le sue date (16 maggio, 20 agosto, 16 novembre, 16 febbraio), non "3 mesi dopo"
  if (r.id === 'inps-fisso' && typeof prossimaRataInps === 'function') { r.prossima = prossimaRataInps(iso(new Date(daIso(r.prossima).getTime() + 86400000))); dbSalva(); return; }
  if (!r.giorno) r.giorno = +r.prossima.slice(8); r.prossima = _avanzaData(r.prossima, r.frequenza, r.giorno); dbSalva();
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
let _ultimoIdDato = -1;
function nuovoIdLavoro() { const id = Math.max(lavori.length ? Math.max(...lavori.map(l => +l.id || 0)) + 1 : 0, _ultimoIdDato + 1); _ultimoIdDato = id; return id; }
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
let spesaAperta = null, spesaBozza = null, _speseEspanse = false;
// ======== SPESE ========
function apriSpesa(sp) {
  spesaAperta = sp; _speseEspanse = false;
  // (19/12, collaudo) le spese vecchie senza "modo" sono spese di una volta: così in Come la conto c'è una scelta accesa
  spesaBozza = sp ? { ...sp, modo: MODI_SPESA[sp.modo] ? sp.modo : 'una' } : { tipo: speseprincipali()[0], nota: '', importo: null, data: tra(0), modo: 'una', mesi: 12 };
  disegnaSpesa(); $('spesa-pop').hidden = false;
  montaRotelle($('sp-corpo')); // dopo che la finestra si vede, così la rotella si posiziona
}
function disegnaSpesa() {
  const b = spesaBozza;
  $('sp-titolo').textContent = spesaAperta ? 'Cambia spesa' : 'Nuova spesa';
  // (17/12 sera, scelta del titolare) Cos'è: si scrive quello che vuoi (es. "Carburante furgone"); sotto, le spese veloci la riempiono
  $('sp-corpo').innerHTML = `
    <label class="campo sp-cosa"><span>Cos’è</span><input id="sp-cosa" value="${sicuro(b.tipo || '')}" placeholder="Es. carburante furgone" autocapitalize="sentences" autocomplete="off"></label>
    <div class="chips piccoli" id="sp-tipi">${(() => {
      const princ = speseprincipali(), altri = TIPI_SPESA.filter(t => !princ.includes(t));
      const chipS = t => `<button type="button" class="chip${t === b.tipo ? ' attivo' : ''}" data-t="${sicuro(t)}">${sicuro(t)}</button>`;
      return princ.map(chipS).join('') +
        (altri.length ? `<button type="button" class="chip chip-espandi${_speseEspanse ? ' aperto' : ''}" id="sp-espandi" aria-expanded="${_speseEspanse}">${_speseEspanse ? 'Meno' : icona('altro') + 'Altri ' + altri.length}</button>` : '') +
        (_speseEspanse && altri.length ? `<div class="comuni-extra">${altri.map(chipS).join('')}</div>` : '');
    })()}</div>
    <div class="campo">${htmlRotella({ idValore: 'sp-importo', etichetta: 'Quanto', valore: b.importo, riempi: true, grande: true, sugg: 'conti' })}</div>
    <label class="campo"><span>Nota <small>· facoltativa</small></span><input id="sp-nota" value="${sicuro(b.nota || '')}" placeholder="Es. Tosaerba nuovo"></label>
    <label class="campo"><span>Giorno</span><input id="sp-data" type="date" value="${b.data}"></label>
    <div class="campo"><span>Come la conto</span><div class="q-quattro sp-barra" id="sp-modi">${Object.entries(MODI_SPESA).map(([k, n]) => `<button type="button" class="q-giorno${k === b.modo ? ' attivo' : ''}" data-m="${k}"><span><strong>${MODI_CORTI[k] || n}</strong></span></button>`).join('')}</div></div>
    ${b.modo === 'divisa' ? contatore('mesi', 'In quanti mesi', `${b.mesi} mesi`) + `<small class="nota-campo">${b.importo ? `${euro(arrotonda(b.importo / b.mesi))} al mese, per ${b.mesi} mesi` : 'Es. un attrezzo da 1.200 € in 24 mesi = 50 € al mese'}</small>` : ''}
    <p class="errore" id="sp-errore" hidden></p>
    <div class="s-azioni sp-piede">${spesaAperta ? `<button type="button" class="pericolo" id="sp-togli">${iconaLinea('cestino')}Elimina spesa <small>· tieni premuto</small></button>` : '<button type="button" class="salva" id="sp-salva">Salva</button>'}</div>`;
  if (!$('spesa-pop').hidden) montaRotelle($('sp-corpo'));
  // Spesa già salvata: ogni cambio si salva da solo (se c'è un importo). Spesa nuova: si salva col tasto Salva.
  const leggi = () => {
    spesaAggiorna(b, { importo: leggiImporto($('sp-importo').value), nota: $('sp-nota').value.trim(), data: $('sp-data').value || b.data });
    if (spesaAperta && b.importo) { spesaAggiorna(spesaAperta, b); dbSalva(); disegnaConti(); segnaSalvato($('spesa-pop')); }
  };
  $('sp-nota').onchange = leggi; $('sp-data').onchange = leggi;
  $('sp-cosa').oninput = () => { spesaAggiorna(b, { tipo: $('sp-cosa').value }); $('sp-tipi').querySelectorAll('.chip[data-t]').forEach(c => c.classList.toggle('attivo', c.dataset.t === $('sp-cosa').value.trim())); };
  $('sp-cosa').onchange = () => { spesaAggiorna(b, { tipo: $('sp-cosa').value.trim() }); leggi(); };
  $('sp-chiudi').onclick = () => { if (spesaAperta) leggi(); $('spesa-pop').hidden = true; };
  $('sp-tipi').querySelectorAll('.chip[data-t]').forEach(x => { x.onclick = () => { spesaAggiorna(b, spesaAperta ? { tipo: x.dataset.t } : { tipo: x.dataset.t, modo: modoTipoSpesa(x.dataset.t) }); leggi(); disegnaSpesa(); }; });   // spesa nuova: anche come si conta
  const ebSp = $('sp-espandi'); if (ebSp) ebSp.onclick = () => { _speseEspanse = !_speseEspanse; disegnaSpesa(); };
  $('sp-modi').querySelectorAll('.q-giorno').forEach(x => { x.onclick = () => { spesaAggiorna(b, { modo: x.dataset.m }); leggi(); disegnaSpesa(); }; });
  $('sp-corpo').querySelectorAll('[data-k=mesi]').forEach(x => { x.onclick = () => { spesaAggiorna(b, { mesi: Math.min(120, Math.max(2, b.mesi + +x.dataset.d * (b.mesi >= 12 ? 6 : 1))) }); leggi(); disegnaSpesa(); }; });
  $('sp-importo').onchange = () => { leggi(); if (b.modo === 'divisa') disegnaSpesa(); };
  if ($('sp-annulla')) $('sp-annulla').onclick = () => { $('spesa-pop').hidden = true; };
  if ($('sp-togli')) tieniPremutoPer($('sp-togli'), () => {   // (19/12) si tiene premuto, come le altre cose da eliminare
    const i = spese.indexOf(spesaAperta), tolta = spesaRimuovi(spesaAperta);
    $('spesa-pop').hidden = true; dbSalva(); disegnaConti();   // (12/12) prima non si salvava sul telefono
    avvisa(`Tolta: ${tolta.tipo}`, { etichetta: 'Annulla', fai: () => { spesaReinserisci(tolta, i); dbSalva(); disegnaConti(); } });
  });
  // (19/12, collaudo) l'errore va sotto la casella sbagliata, in rosso: prima finiva in fondo, nascosto dietro Salva
  const erroreSp = (testo, campo) => { const e = $('sp-errore'); e.textContent = testo; e.hidden = false; (campo.closest('.campo') || campo).after(e); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  if ($('sp-salva')) $('sp-salva').onclick = () => {
    leggi();
    if (!String(b.tipo || '').trim()) { erroreSp('Scrivi cos’è, o tocca una spesa veloce', $('sp-cosa')); $('sp-cosa').focus(); return; }
    spesaAggiorna(b, { tipo: String(b.tipo).trim() });
    if (!b.importo) { erroreSp('Scrivi quanto hai speso', $('sp-importo')); return; }
    if (spesaAperta) spesaAggiorna(spesaAperta, b); else spesaAggiungi({ ...b, id: Math.max(0, ...spese.map(x => x.id)) + 1 });
    $('spesa-pop').hidden = true; dbSalva(); disegnaConti();   // (12/12) prima restava solo in memoria: chiudendo l'app si perdeva
  };
}
$('spesa-pop').addEventListener('click', e => { if (e.target === $('spesa-pop')) $('spesa-pop').hidden = true; });
