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
function apriLavoro(id, vai) {
  lavoroAperto = lavoroDaId(id);
  if (!lavoroAperto) return;
  lavoroModo = vai === 'report' ? 'report' : 'modifica';
  disegnaLavoro();
  $('lavoro').hidden = false; document.body.classList.add('bloccato');
  $('l-corpo').scrollTop = 0;
  if (vai === 'costi') { const d = $('l-costi'); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 80); } }
}
function chiudiLavoro() {
  lavoroModo = 'modifica';
  $('lavoro').hidden = true;
  if ($('scheda').hidden) document.body.classList.remove('bloccato'); else disegnaScheda();
  tutto();
}
const leggiImporto = v => { const n = leggiPrezzo(String(v || '')); return n == null || Number.isNaN(n) ? null : n; };
const virgola = n => n == null ? '' : String(n).replace('.', ',');
// Numero con − e +; toccando il numero si scrive a mano
const numero = (chiave, valore, unita) => `<div class="contatore-mini"><button type="button" data-n="${chiave}" data-d="-1" aria-label="Meno">−</button><button type="button" class="num" data-n="${chiave}" aria-label="Scrivi il valore">${virgola(valore)} ${unita}</button><button type="button" data-n="${chiave}" data-d="1" aria-label="Più">+</button></div>`;

let _annullaTimer = null;
function disegnaLavoro() {
  clearTimeout(_annullaTimer);
  const l = lavoroAperto, c = datiCliente(l.nome);
  if (!l.costi) lavoroAggiorna(l, { costi: { generale: null, voci: [] } });
  const costi = costiDi(l), utile = utileDi(l);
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
    $('l-corpo').innerHTML = `
      <button type="button" class="l-cliente" id="l-cliente">${coloreCli(c) ? `<span class="punto" style="--c:${coloreCli(c)}"></span>` : ''}<span><strong>${sicuro(l.nome)}</strong><small>${sicuro(c.dove || '')}</small></span><em>Scheda cliente${iconaLinea('avanti')}</em></button>
      <div class="riepilogo l-soldi">
        <div class="l-soldi-riga"><span>Prezzo</span><b>${l.prezzo != null ? euro(l.prezzo) : '—'}</b></div>
        <div class="l-soldi-riga"><span>Costi</span><b>${costi != null ? '− ' + euro(costi) : 'non segnati'}</b></div>
        <div class="l-soldi-riga utile-riga"><span>Guadagno</span><strong class="${utile != null && utile < 0 ? 'perdita' : 'utile'}">${utile != null ? euro(utile) : '—'}</strong></div>
      </div>
      ${vociR.length ? `<div class="l-report-voci">${vociR.map(v => v.tipo === 'Personale' ? `<div class="l-report-voce"><span>Personale</span><b>${euro(importoVoce(v))}</b><small>${virgola(v.ore)} h × ${virgola(v.tariffa)} €/h</small></div>` : `<div class="l-report-voce"><span>${sicuro(v.tipo)}</span><b>${v.importo != null ? euro(v.importo) : '—'}</b></div>`).join('')}</div>` : ''}
      <div class="l-report-info">
        <div class="l-report-riga"><span>Data</span><b>${dataBreve(l.data)}</b></div>
        <div class="l-report-riga"><span>Pagamento</span><b>${pgInfo}</b></div>
        ${l.durata ? `<div class="l-report-riga"><span>Durata</span><b>${nomeDurata(l.durata)}</b></div>` : ''}
        ${l.oreVere != null ? `<div class="l-report-riga"><span>Tempo di lavoro</span><b>${fmtDurata(l.oreVere)}</b></div>` : ''}
        ${(l.sessioni || []).length > 1 ? l.sessioni.map(g => `<div class="l-report-riga l-giornata"><span>${sicuro(nomeGiorno(g.data))}</span><b>${fmtDurata(g.ore)}</b></div>`).join('') : ''}
        ${l.note ? `<div class="l-report-riga"><span>Note</span><b>${sicuro(l.note)}</b></div>` : ''}
      </div>
      <div class="l-azioni-report">
        <button type="button" class="secondario" id="l-modifica-btn">Modifica</button>
        <button type="button" class="secondario" id="l-elimina-btn" style="color:var(--testo-2)">Elimina lavoro <small>· tieni premuto</small></button>
      </div>`;
    $('l-cliente').onclick = () => { const nome = l.nome; $('lavoro').hidden = true; lavoroModo = 'modifica'; tutto(); if ($('scheda').hidden || schedaNome !== nome) apriScheda(nome); else disegnaScheda(); };
    $('l-modifica-btn').onclick = () => { lavoroModo = 'modifica'; disegnaLavoro(); };
    tieniPremutoPer($('l-elimina-btn'), () => eliminaLavoroConAnnulla(l));
    return;
  }
  const voci = l.costi.voci;
  const riga = (v, i) => v.tipo === 'Personale'
    ? `<div class="costo-voce"><div class="costo-testa"><span class="etichetta">Personale</span><b>${euro(importoVoce(v))}</b><button type="button" class="togli" data-i="${i}" aria-label="Togli">✕</button></div>
        <div class="personale"><div class="pers-campo"><span>€/ora</span><input type="number" data-i="${i}" data-k="tariffa" inputmode="decimal" min="0" step="1" value="${virgola(v.tariffa)}"></div><div class="pers-campo"><span>ore</span><input type="number" data-i="${i}" data-k="ore" inputmode="decimal" min="0" step="0.5" value="${virgola(v.ore)}"></div></div></div>`
    : `<div class="costo-voce riga-unica"><span class="etichetta">${sicuro(v.tipo)}</span><span class="con-euro"><input data-i="${i}" inputmode="decimal" value="${virgola(v.importo)}" placeholder="0" aria-label="Importo ${sicuro(v.tipo)}"></span><button type="button" class="togli" data-i="${i}" aria-label="Togli">✕</button></div>`;

  // Ridisegnando (es. dopo aver girato la rotella del prezzo) le tendine aperte restano aperte e la pagina non salta
  const tendineAperte = [...$('l-corpo').querySelectorAll('details[open] > summary')].map(s => s.textContent);
  const scorrevole = $('l-corpo').closest('.f-corpo') || $('l-corpo'), scrollPrima = scorrevole.scrollTop;
  $('l-corpo').innerHTML = `
    <button type="button" class="l-cliente" id="l-cliente">${coloreCli(c) ? `<span class="punto" style="--c:${coloreCli(c)}"></span>` : ''}<span><strong>${sicuro(l.nome)}</strong><small>${sicuro(c.dove || '')}</small></span><em>Scheda cliente${iconaLinea('avanti')}</em></button>

    <div class="l-azioni-top">
      <button type="button" class="l-btn-ripr" id="l-btn-ripr">${iconaLinea('calendario')}Sposta</button>
    </div>

    <div class="riepilogo l-soldi">
      <div class="l-soldi-riga"><span>Prezzo</span><b>${l.prezzo != null ? euro(l.prezzo) : '—'}</b></div>
      <div class="l-soldi-riga"><span>Costi</span><b>${costi != null ? '− ' + euro(costi) : 'non segnati'}</b></div>
      <div class="l-soldi-riga utile-riga"><span>Guadagno</span><strong class="${utile != null && utile < 0 ? 'perdita' : 'utile'}">${utile != null ? euro(utile) : '—'}</strong></div>
    </div>

    <details class="l-tendina">
      <summary>Cosa c'è da fare</summary>
      <div class="tendina-corpo">
        <label class="campo"><input id="l-cosa" value="${sicuro(l.cosa || '')}" autocapitalize="sentences"></label>
      </div>
    </details>

    <details class="l-tendina">
      <summary>Prezzo e orario</summary>
      <div class="tendina-corpo">
        <div class="campo">${htmlRotella({ idValore: 'l-prezzo', etichetta: 'Prezzo', valore: l.prezzo, senza: true, grande: true, sugg: 'lavoro-aperto' })}</div>
        <label class="campo"><span>Giorno</span><input id="l-data" type="date" value="${l.data}"></label>
        ${!l.fatto ? `<div class="sposta l-sposta"><small>Sposta a</small><button type="button" class="chip" data-a="${tra(0)}">Oggi</button><button type="button" class="chip" data-a="${tra(1)}">Domani</button><button type="button" class="chip" data-a="${prossimoLavorativo(l.data)}">Giorno di lavoro dopo</button></div>` : ''}
        <div class="campo"><span>Ora</span><div class="chips piccoli" id="l-ora">${[['', 'Qualsiasi ora'], ['mattina', 'Mattina'], ['pomeriggio', 'Pomeriggio']].map(([k, n]) => `<button type="button" class="chip${(l.ora || '') === k ? ' attivo' : ''}" data-o="${k}">${n}</button>`).join('')}<label class="chip${l.ora && l.ora.includes(':') ? ' attivo' : ''}">${l.ora && l.ora.includes(':') ? l.ora : 'Alle…'}<input type="time" id="l-ora-precisa" value="${l.ora && l.ora.includes(':') ? l.ora : '08:00'}" aria-label="Ora precisa"></label></div></div>
        ${l.fatto ? `<div class="campo"><span>Ore fatte</span><div><div class="durata-casella-wrap"><input type="number" id="l-orevere-input" inputmode="decimal" min="0.25" step="0.25" placeholder="${virgola(l.durata || 2)}" value="${l.oreVere != null ? l.oreVere : ''}"><span class="chip" style="pointer-events:none">h</span></div><div class="chips piccoli" style="margin-top:4px"><button type="button" class="chip" id="l-orevere-prev">come previsto (${nomeDurata(l.durata || 2)})</button>${l.cronoOre ? `<button type="button" class="chip" id="l-orevere-crono">cronometro (${virgola(l.cronoOre)} h)</button>` : ''}</div></div></div>` : ''}
        <div class="campo"><span>Durata prevista</span>${htmlDurataPicker('l-durata', l.durata || 2)}</div>
        <button type="button" class="secondario" id="l-stato">${l.fatto ? 'Rimetti da fare' : 'Segna come fatto'}</button>
      </div>
    </details>

    <details class="l-tendina">
      <summary>Tipo lavoro</summary>
      <div class="tendina-corpo">
        <div class="chips piccoli" id="l-tipo">
          ${TIPI.map(t => `<button type="button" class="chip${(l.tipo || TIPI[0]) === t ? ' attivo' : ''}" data-t="${sicuro(t)}">${sicuro(t)}</button>`).join('')}
        </div>
      </div>
    </details>

    <details class="l-tendina" id="l-costi">
      <summary>Costi${(() => { const v = (l.costi && l.costi.voci) || []; return v.length ? `<small class="l-sum-dett">${v.map(x => `${sicuro(x.tipo)} ${euro(x.importo)}`).join(' · ')}</small>` : ''; })()}</summary>
      <div class="tendina-corpo">
        ${htmlRotella({ idValore: 'l-generale', etichetta: 'Costi del lavoro', valore: l.costi.generale, senza: true, grande: true })}
        <small class="nota-campo">Aggiungi un costo</small>
        <div class="chips piccoli" id="l-rapidi">
          <button type="button" class="chip rapido" data-t="Personale">Personale</button>
          ${COSTI_RAPIDI.map(t => `<button type="button" class="chip rapido" data-t="${sicuro(t)}">+ ${sicuro(t)}</button>`).join('')}
        </div>
        ${voci.length ? `<div class="costi-voci">${voci.map(riga).join('')}</div>` : ''}
        ${costi != null ? `<div class="l-totale-voci"><span>Totale costi</span><b>${euro(costi)}</b></div>` : ''}
      </div>
    </details>

    <details class="l-tendina">
      <summary>Note${l.note ? ` <small class="riga-anteprima">${sicuro(l.note)}</small>` : ''}</summary>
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
    if (tendineAperte.includes(d.querySelector('summary').textContent)) d.open = true;
    d.addEventListener('toggle', () => { if (d.open) montaRotelle(d); }); // la rotella si posiziona quando si vede
    if (d.open) montaRotelle(d);
  });
  scorrevole.scrollTop = scrollPrima;

  $('l-cliente').onclick =() => { const nome = l.nome; $('lavoro').hidden = true; tutto(); if ($('scheda').hidden || schedaNome !== nome) apriScheda(nome); else disegnaScheda(); };
  $('l-btn-ripr').onclick = () => { const id = l.id; chiudiLavoro(); apriCalSposta(id); };
  // (4/12) Come "Elimina cliente": si tiene premuto (un tocco dice "Tieni premuto per eliminare"), poi "Annulla" per 5 secondi
  tieniPremutoPer($('l-btn-annulla'), () => eliminaLavoroConAnnulla(l));
  $('l-annulla-no').onclick = () => {
    clearTimeout(_annullaTimer);
    $('l-annulla-conto').hidden = true;
    const p = $('l-annulla-progr');
    p.style.transition = 'none'; p.style.width = '100%';
    setTimeout(() => { p.style.transition = ''; }, 50);
  };
  // Costo generale
  $('l-generale').onchange = e => { l.costi.generale = leggiImporto(e.target.value); disegnaLavoro(); };
  // Costi rapidi: si aggiunge la voce; il personale parte dalle ore del lavoro e dal costo all'ora delle Impostazioni
  $('l-rapidi').querySelectorAll('.rapido').forEach(b => {
    b.onclick = () => {
      const t = b.dataset.t;
      voci.push(t === 'Personale' ? { tipo: t, ore: l.oreVere != null ? l.oreVere : Math.min(l.durata || 2, oreGiornata * 10), tariffa: costoOrario } : { tipo: t, importo: null });
      disegnaLavoro();
      if (t !== 'Personale') { const ii = $('l-corpo').querySelectorAll('.costo-voce input'); ii[ii.length - 1].focus(); }
    };
  });
  // Importi delle voci
  $('l-corpo').querySelectorAll('.costo-voce input[data-i]').forEach(inp => { inp.onchange = () => { voci[+inp.dataset.i].importo = leggiImporto(inp.value); disegnaLavoro(); }; });
  $('l-corpo').querySelectorAll('.costo-voce .togli').forEach(b => {
    b.onclick = () => { const i = +b.dataset.i, tolta = voci.splice(i, 1)[0]; disegnaLavoro(); avvisa(`Tolto: ${tolta.tipo}`, { etichetta: 'Annulla', fai: () => { voci.splice(i, 0, tolta); disegnaLavoro(); } }); };
  });
  // Personale: casella diretta per ore e costo all'ora
  $('l-corpo').querySelectorAll('.personale input').forEach(inp => {
    inp.onchange = () => { const v = leggiImporto(inp.value); if (v != null) voci[+inp.dataset.i][inp.dataset.k] = v; disegnaLavoro(); };
    inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
  });
  // Dati del lavoro: si salvano appena cambiano
  $('l-cosa').onchange = e => { lavoroAggiorna(l, { cosa: e.target.value.trim() }); disegnaLavoro(); };
  $('l-prezzo').onchange = e => {
    const p = leggiPrezzo(e.target.value);
    if (Number.isNaN(p)) { avvisa('Scrivi il prezzo così: 80 oppure 80,50'); return disegnaLavoro(); }
    lavoroAggiorna(l, { prezzo: p }); disegnaLavoro();
    // Lavoro che si ripete: propongo di cambiare il prezzo anche nei prossimi (es. il prezzo fisso che cambia una volta l'anno)
    const dopo = lavori.filter(x => x !== l && x.nome === l.nome && x.cosa === l.cosa && !x.fatto && x.data > l.data && (x.ripetuto || l.ripetuto));
    if (dopo.length) avvisa(`Prezzo cambiato. Anche nei prossimi ${dopo.length}?`, null, { etichetta: 'Sì, tutti', fai: () => { dopo.forEach(x => lavoroAggiorna(x, { prezzo: p })); tutto(); avvisa(`Prezzo cambiato in ${nLavori(dopo.length + 1)}`); } });
  };
  $('l-data').onchange = e => { if (!e.target.value) return; const d = Math.round((daIso(e.target.value) - daIso(l.data)) / 86400000); lavoroAggiorna(l, { data: e.target.value }); if (l.date) lavoroAggiorna(l, { date: l.date.map(g => { const x = daIso(g); x.setDate(x.getDate() + d); return iso(x); }) }); disegnaLavoro(); };
  montaDurataPicker('l-durata', (oreVal) => { lavoroAggiorna(l, { durata: oreVal }); lavoroTogliCampo(l, 'date'); dbSalva(); });
  if ($('l-orevere-input')) {
    $('l-orevere-input').onchange = e => { const v = parseFloat(e.target.value); if (v > 0) { lavoroAggiorna(l, { oreVere: v }); disegnaLavoro(); } else if (!e.target.value.trim()) { lavoroAggiorna(l, { oreVere: null }); disegnaLavoro(); } };
    if ($('l-orevere-prev')) $('l-orevere-prev').onclick = () => { lavoroAggiorna(l, { oreVere: l.durata || 2 }); disegnaLavoro(); };
    if ($('l-orevere-crono')) $('l-orevere-crono').onclick = () => { lavoroAggiorna(l, { oreVere: l.cronoOre }); disegnaLavoro(); };
  }
  $('l-corpo').querySelectorAll('.l-sposta [data-a]').forEach(b => { b.onclick = () => { spostaLavoro(l, b.dataset.a); disegnaLavoro(); }; });
  $('l-ora').querySelectorAll('button').forEach(b => { b.onclick = () => { lavoroAggiorna(l, { ora: b.dataset.o }); disegnaLavoro(); }; });
  $('l-ora-precisa').onchange = e => { lavoroAggiorna(l, { ora: e.target.value }); disegnaLavoro(); };
  $('l-stato').onclick = () => { lavoroSegnaFatto(l, !l.fatto); disegnaLavoro(); avvisa(l.fatto ? 'Segnato come fatto' : 'Rimesso da fare'); };
  $('l-corpo').querySelectorAll('#l-tipo .chip').forEach(b => { b.onclick = () => { lavoroAggiorna(l, { tipo: b.dataset.t }); disegnaLavoro(); }; });
  if ($('l-note')) $('l-note').onchange = e => { lavoroAggiorna(l, { note: e.target.value.trim() }); };
}
$('l-chiudi').onclick = chiudiLavoro;

// ---- Conti: la pagina del titolare ----
// Lavori fatti nel periodo (ricavi) − costi dei lavori = utile dei lavori.
// Utile dei lavori − spese dell'attività (benzina, attrezzi, assicurazione… non a carico dei clienti) = utile vero.
let kTipo = 'mese', kSpost = 0, kBarra = null, _formRicorrente = null;
const fmtMeseAnno = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' });
const fmtMeseCortoK = new Intl.DateTimeFormat('it-IT', { month: 'short' });
const nLavori = n => n === 1 ? '1 lavoro' : n + ' lavori';
const nGiorni = n => n === 1 ? '1 giorno' : n + ' giorni';

// Colori del grafico per tipo di cliente (controllati con il validatore: chiaro e scuro, anche per i daltonici).
// Un tipo aggiunto dalle Impostazioni va in "Altri".
const COLORI_TIPO = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'];
const COLORI_TIPO_SCURO = ['#3987e5', '#d95926', '#199e70', '#c98500'];
const gruppiTipo = () => { const g = TIPI.slice(0, 3).map(t => ({ nome: PLURALI_TIPO[t] || t, tipi: [t] })); if (TIPI.length > 3) g.push({ nome: 'Altri', tipi: TIPI.slice(3) }); return g; };
const PLURALI_TIPO = { Privato: 'Privati', Condominio: 'Condomini', Azienda: 'Aziende' };

// ---- Spese dell'attività ----
// Una spesa si conta una volta, ogni mese, ogni anno, oppure divisa in più mesi (ammortamento: es. un tosaerba da 1.200 € in 24 mesi).
const TIPI_SPESA = ['Carburante', 'Attrezzi nuovi', 'Manutenzione mezzi', 'Assicurazione', 'Telefono', 'Commercialista', 'Altro'];
const SPESE_STELLE = [];
const speseprincipali = () => { const s = SPESE_STELLE.filter(n => TIPI_SPESA.includes(n)).slice(0, 3); return s.length ? s : TIPI_SPESA.slice(0, 3); };
const costiStelle = () => datiAttivita.costiStelle || (datiAttivita.costiStelle = []);
const costiPrincipali = () => { const s = COSTI_RAPIDI.filter(n => costiStelle().includes(n)).slice(0, 3); return s.length ? s : COSTI_RAPIDI.slice(0, 3); };
let _nsEspanso = false;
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
    const d = new Date(d0.getFullYear(), d0.getMonth() + k * passi, Math.min(d0.getDate(), 28));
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

function _avanzaData(isoDate, frequenza) {
  const d = daIso(isoDate);
  if (frequenza === 'mensile')    d.setMonth(d.getMonth() + 1);
  else if (frequenza === 'trimestrale') d.setMonth(d.getMonth() + 3);
  else                            d.setFullYear(d.getFullYear() + 1);
  return iso(d);
}

// ======== LAVORI RICORRENTI ========
function nuovaRicorrente({ nome, importo, frequenza, prossima, categoria }) {
  speseRicorrenti.push({ id: String(Date.now()), nome, importo: +importo, frequenza, prossima, categoria: categoria || 'Altro' });
  dbSalva();
}

function avanzaRicorrente(id) {
  const r = speseRicorrenti.find(x => x.id === id);
  if (r) { r.prossima = _avanzaData(r.prossima, r.frequenza); dbSalva(); }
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
// Quanto costano in media i lavori, rispetto al prezzo (dai lavori con i costi segnati)
let quotaCache = null;
function quotaCosti() {
  if (quotaCache != null) return quotaCache;
  const con = lavori.filter(l => l.fatto && !l.iniziale && l.prezzo && costiDi(l) != null);
  const p = con.reduce((t, l) => t + l.prezzo, 0), c = con.reduce((t, l) => t + costiDi(l), 0);
  return (quotaCache = p ? Math.min(c / p, 0.95) : 0);
}
let tasse = 0;   // % da mettere da parte per le tasse (si sceglie nelle Impostazioni; 0 = non mostrare)
let datiAttivita = { nome: '', piva: '', telefono: '', iva: [0], email: '', indirizzo: '', descrizione: '', TIPI_COLORI: { Privato: '#aaaaaa', Condominio: '#3b82c4', Azienda: '#8a5cc7' }, TIPI_COLORI_V: 2 };
function nuovoIdLavoro() { return lavori.length ? Math.max(...lavori.map(l => +l.id || 0)) + 1 : 0; }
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
function htmlAnalyticsLavori() {
  const ultimoAnno = tra(-365);
  const fatti = lavori.filter(l => l.fatto && !l.iniziale && !l.memo);
  const fattiAnno = fatti.filter(l => l.data && l.data >= ultimoAnno);
  if (!fattiAnno.length) return '';

  // A: Frequenza ultimi 12 mesi
  const freqMap = {};
  fattiAnno.forEach(l => {
    const k = normalizza(l.cosa || '—');
    if (!freqMap[k]) freqMap[k] = { nome: l.cosa || '—', n: 0 };
    freqMap[k].n++;
  });
  const topFreq = Object.values(freqMap).sort((a, b) => b.n - a.n).slice(0, 5);
  const maxFreq = Math.max(1, topFreq[0]?.n || 1);

  // B: Redditività su tutti i lavori fatti (min 3 occorrenze)
  const redMap = {};
  fatti.forEach(l => {
    const k = normalizza(l.cosa || '—');
    if (!redMap[k]) redMap[k] = { nome: l.cosa || '—', tot: 0, n: 0 };
    redMap[k].tot += (l.prezzo || 0) - (costiDi(l) || 0);
    redMap[k].n++;
  });
  const topRed = Object.values(redMap)
    .filter(x => x.n >= 3)
    .map(x => ({ ...x, avg: arrotonda(x.tot / x.n) }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 5);
  const maxRed = Math.max(1, topRed[0]?.avg || 1);

  // C: Stagionalità — tutti i lavori completati storicamente
  const mesiCount = Array(12).fill(0);
  fatti.forEach(l => { if (l.data) mesiCount[daIso(l.data).getMonth()]++; });
  const maxMese = Math.max(1, ...mesiCount);
  const MESI_IT = ['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];
  const meseOra = new Date().getMonth();
  const meseBoxes = mesiCount.map((n, i) => {
    const h = n > 0 ? Math.max(4, Math.round(n / maxMese * 48)) : 2;
    return `<div class="an-mes${i === meseOra ? ' ora' : ''}"><div class="an-mes-bar" style="height:${h}px"></div><span class="an-mes-label">${MESI_IT[i]}</span></div>`;
  }).join('');

  return `<div class="k-blocco">
    <div class="k-titolo"><h2>Come lavoro</h2></div>
    <p class="an-sotto">I lavori che fai più spesso · ultimi 12 mesi</p>
    <div class="k-righe">${topFreq.map(f => `<div class="k-riga"><span>${sicuro(maiuscola(f.nome))}</span><span class="k-traccia"><i style="width:${Math.round(f.n / maxFreq * 100)}%"></i></span><b>${f.n}×</b></div>`).join('')}</div>
    ${topRed.length ? `<p class="an-sotto" style="margin-top:12px">I lavori che rendono di più · guadagno medio <button type="button" class="prev-info-btn" data-titolo="I lavori che rendono di più" data-testo="Guadagno medio di ogni tipo di lavoro, contando solo quelli che hai fatto almeno 3 volte." onclick="apriPrevInfo(this.dataset.titolo,this.dataset.testo)" aria-label="Spiegazione">i</button></p>
    <div class="k-righe">${topRed.map(x => `<div class="k-riga"><span>${sicuro(maiuscola(x.nome))}</span><span class="k-traccia"><i style="width:${Math.round(Math.max(0, x.avg) / maxRed * 100)}%"></i></span><b class="${x.avg >= 0 ? 'utile' : 'perdita'}">${euro(x.avg)}</b></div>`).join('')}</div>` : ''}
    <p class="an-sotto" style="margin-top:12px">Quanto lavori nei mesi dell'anno</p>
    <div class="an-stagione">${meseBoxes}</div>
  </div>`;
}

// "Costi dei lavori" come anello (ispirazione #8): ogni tipo di costo è un pezzo colorato,
// al centro il totale, sotto l'elenco con euro e percentuale
const COLORI_ANELLO = ['var(--foglia)', '#5ab8ff', '#b48cff', '#ffc53d', '#4fc3d9', '#ff8fa3', '#9be15d', '#a8a8a8'];
function anelloCosti(tipi) {
  const totale = tipi.reduce((t, [, v]) => t + v, 0) || 1;
  const R = 54, C = 2 * Math.PI * R, SPAZIO = tipi.length > 1 ? 3 : 0;
  let fatto = 0;
  const pezzi = tipi.map(([, v], i) => {
    const lungo = Math.max(0, v / totale * C - SPAZIO);
    const p = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${COLORI_ANELLO[i % COLORI_ANELLO.length]}" stroke-width="18" stroke-dasharray="${lungo.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-fatto).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
    fatto += v / totale * C;
    return p;
  }).join('');
  const righe = tipi.map(([t, v], i) => `<div class="k-anello-riga"><i style="background:${COLORI_ANELLO[i % COLORI_ANELLO.length]}"></i><span>${sicuro(t)}</span><b>${euro(arrotonda(v))}</b><small>${Math.round(v / totale * 100)}%</small></div>`).join('');
  return `<div class="k-anello">
    <div class="k-anello-disegno">
      <svg viewBox="0 0 140 140" role="img" aria-label="Costi dei lavori divisi per tipo"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--linea)" stroke-width="18"/>${pezzi}</svg>
      <span class="k-anello-centro"><b>${euro(arrotonda(totale))}</b><small>costi</small></span>
    </div>
    <div class="k-anello-righe">${righe}</div>
  </div>`;
}

function disegnaGraficoConti() {
  const ultimi6 = Array.from({ length: 6 }, (_, i) => periodo('mese', i - 5));
  const dati = ultimi6.map(m => ({
    nome: maiuscola(fmtMeseCortoK.format(m.inizio)).replace('.', ''),
    incassato: arrotonda(pagamenti.filter(p => p.data >= m.da && p.data <= m.a).reduce((t, p) => t + p.importo, 0)),
    spese: speseNel(m.da, m.a)
  }));
  const maxV = Math.max(1, ...dati.flatMap(d => [d.incassato, d.spese]));
  const CH = 130, BASE_Y = 148, W = 320, PAD = 8;
  const GW = (W - PAD * 2) / 6;   // ~50.7 px per gruppo
  const BW = Math.floor(GW / 2) - 3;   // ~22 px per barra
  const bh = v => v > 0 ? Math.max(3, Math.round(v / maxV * CH)) : 0;
  // Il mese in corso (l'ultimo) è acceso, gli altri spenti; sopra la sua barra c'è la cifra incassata
  const rects = dati.map((d, i) => {
    const gx = PAD + i * GW, ora = i === dati.length - 1;
    const hi = bh(d.incassato), hs = bh(d.spese);
    return `<rect x="${(gx + 1).toFixed(1)}" y="${(BASE_Y - hi).toFixed(1)}" width="${BW}" height="${Math.max(hi,0)}" rx="5" style="fill:var(--foglia)" opacity="${ora ? 1 : .35}"/>
      <rect x="${(gx + GW / 2 + 1).toFixed(1)}" y="${(BASE_Y - hs).toFixed(1)}" width="${BW}" height="${Math.max(hs,0)}" rx="5" style="fill:var(--rosso)" opacity="${ora ? .9 : .3}"/>
      ${ora && d.incassato > 0 ? `<text x="${(gx + 1 + BW / 2).toFixed(1)}" y="${(BASE_Y - hi - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="800" style="fill:var(--testo)">${sicuro(euro(d.incassato))}</text>` : ''}
      <text x="${(gx + GW / 2).toFixed(1)}" y="162" text-anchor="middle" font-size="11" font-weight="${ora ? 800 : 600}" style="fill:${ora ? 'var(--testo)' : 'var(--testo-2)'}">${sicuro(d.nome)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 320 178" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;margin-top:8px" role="img" aria-label="Incassi e spese degli ultimi 6 mesi">
    ${rects}
    <rect x="10" y="168" width="10" height="10" rx="2" style="fill:var(--foglia)" opacity=".85"/>
    <text x="24" y="178" font-size="11" font-weight="700" style="fill:var(--testo-2)">Incassato</text>
    <rect x="110" y="168" width="10" height="10" rx="2" style="fill:var(--rosso)" opacity=".75"/>
    <text x="124" y="178" font-size="11" font-weight="700" style="fill:var(--testo-2)">Spese</text>
  </svg>`;
}

function disegnaConti() {
  quotaCache = null;   // ricalcolo la media dei costi ogni volta che apro la pagina
  segmenti($('k-tipo'), { mese: 'Mese', anno: 'Anno' }, kTipo, k => { kTipo = k; kSpost = 0; kBarra = null; disegnaConti(); });
  const p = periodo(kTipo, kSpost), pagatiIl = giorniDiPagamento(), k = contiDi(p.da, p.a, pagatiIl);
  $('k-nome').textContent = p.nome;
  $('k-dopo').disabled = kSpost >= 0;
  const devono = clientiConosciuti().reduce((t, c) => t + conto(c.nome).dovuto, 0);
  $('k-sotto').hidden = true;   // "Ti devono" è già nel riquadro subito sotto: in alto era un doppione

  // Grafico: utile dei lavori mese per mese, ogni barra divisa per tipo di cliente
  const scuro = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const colori = scuro ? COLORI_TIPO_SCURO : COLORI_TIPO, gruppi = gruppiTipo();
  const mesi = kTipo === 'mese'
    ? Array.from({ length: 6 }, (_, i) => periodo('mese', kSpost - 5 + i))
    : Array.from({ length: 12 }, (_, i) => { const d = new Date(p.inizio.getFullYear(), i, 1); return { da: iso(d), a: iso(new Date(d.getFullYear(), i + 1, 0)), nome: maiuscola(fmtMeseAnno.format(d)), inizio: d }; });
  const valori = mesi.map(m => ({ ...m, ...contiDi(m.da, m.a, pagatiIl) }));
  const max = Math.max(1, ...valori.map(v => v.perGruppo.reduce((t, x) => t + Math.max(0, x), 0)));
  const scelta = kBarra != null ? valori[kBarra] : null;
  const barre = valori.map((v, i) => {
    const pezzi = v.perGruppo.map((x, g) => x > 0 ? `<i style="height:${(x / max * 100).toFixed(1)}%;background:${colori[g]}"></i>` : '').join('');
    return `<button type="button" class="k-barra${kBarra === i ? ' scelta' : ''}${kBarra != null && kBarra !== i ? ' spenta' : ''}" data-i="${i}" aria-label="${v.nome}: guadagno dei lavori ${euro(v.utileLavori)}">
      <span class="k-colonna">${pezzi}</span><small>${maiuscola(fmtMeseCortoK.format(v.inizio)).replace('.', '')}</small></button>`;
  }).join('');
  const legenda = gruppi.map((g, i) => `<span><i style="background:${colori[i]}"></i>${g.nome}${scelta ? ` <b>${euro(scelta.perGruppo[i])}</b>` : ''}</span>`).join('');

  // Costi divisi per tipo (il costo generale di un lavoro va in "Costi generali")
  const perTipo = {};
  k.fatti.forEach(l => {
    if (!l.costi) return;
    if (l.costi.generale) perTipo['Costi generali'] = (perTipo['Costi generali'] || 0) + l.costi.generale;
    l.costi.voci.forEach(v => { perTipo[v.tipo] = (perTipo[v.tipo] || 0) + importoVoce(v); });
  });
  const tipi = Object.entries(perTipo).sort((a, b) => b[1] - a[1]);
  const maxT = Math.max(1, ...tipi.map(t => t[1]));

  // Clienti che rendono di più, e tempo medio di pagamento per tipo di cliente
  const perCliente = {};
  k.fatti.forEach(l => { perCliente[l.nome] = (perCliente[l.nome] || 0) + (l.prezzo || 0) - (costiDi(l) || 0); });
  const migliori = Object.entries(perCliente).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const attesaGruppo = gruppi.map(g => {
    const x = k.fatti.filter(l => g.tipi.includes(l.tipo || TIPI[0]) && pagatiIl[l.id]).map(l => Math.max(0, Math.round((daIso(pagatiIl[l.id]) - daIso(l.data)) / 86400000)));
    return x.length ? Math.round(x.reduce((t, n) => t + n, 0) / x.length) : null;
  });
  const speseQui = spese.map(sp => ({ sp, v: spesaNel(sp, p.da, p.a) })).filter(x => x.v > 0);

  const allOra = k.oreFatti ? Math.round(k.utile / k.oreFatti) : null;   // guadagno dei lavori finiti ÷ le loro ore   // in euro interi: basta per farsi un'idea
  $('k-corpo').innerHTML = `
    <div class="kpi-griglia">
      <div class="kpi-card kpi-incassato"><i class="kpi-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></i><span class="kpi-etichetta">Incassato</span><span class="kpi-valore${k.incassato > 0 ? ' verde' : ''}">${euro(k.incassato)}</span></div>
      <div class="kpi-card kpi-attesa"><i class="kpi-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></i><span class="kpi-etichetta">Ti devono</span><span class="kpi-valore${devono > 0 ? ' ambra' : ''}">${euro(arrotonda(devono))}</span></div>
      <div class="kpi-card kpi-spese"><i class="kpi-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg></i><span class="kpi-etichetta">Spese</span><span class="kpi-valore${k.speseAtt > 0 ? ' rosso' : ''}">${euro(k.speseAtt)}</span></div>
      <div class="kpi-card kpi-margine"><i class="kpi-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg></i><span class="kpi-etichetta">Guadagno${k.stima ? ' (stimato)' : ''}</span><span class="kpi-valore">${euro(k.utile)}</span></div>
    </div>

    <div class="k-blocco">
      <div class="k-titolo"><h2>Quanto ti resta</h2></div>
      <div class="k-eroe riepilogo">
        <span>Guadagno${k.stima ? ' (stimato)' : ''}${tasse ? ' prima delle tasse' : ''}</span>
        <strong class="${k.utile < 0 ? 'perdita' : ''}">${euro(k.utile)}</strong>
        <small>${['Lavori ' + euro(k.ricavi), k.costi ? 'costi dei lavori ' + euro(k.costi) : '', k.speseAtt ? 'spese ' + euro(k.speseAtt) : ''].filter(Boolean).join(' − ')}</small>
        ${tasse && k.utile > 0 ? `<div class="k-tasse"><span>Da tenere da parte per le tasse (${tasse}%) <button type="button" class="prev-info-btn" data-titolo="Tasse" data-testo="È una stima, fatta con la percentuale che hai scelto. Quella giusta per te te la dice il commercialista." onclick="apriPrevInfo(this.dataset.titolo,this.dataset.testo)" aria-label="Spiegazione">i</button></span><b>−${euro(arrotonda(k.utile * tasse / 100))}</b><span>Ti restano</span><b class="utile">${euro(arrotonda(k.utile * (1 - tasse / 100)))}</b></div>` : ''}
      </div>
      ${k.stima ? `<p class="s-nota-costi k-avviso">${nLavori(k.fatti.length - k.conCosti)} senza costi segnati: stimati con la media (${Math.round(k.quota * 100)}% del prezzo) = ${euro(k.stima)}.</p>` : ''}
      <div class="k-tessere" style="margin-top:8px">
        <div><span>Lavori fatti</span><b>${k.fatti.length}</b></div>
        <div><span>Ore di lavoro</span><b>${k.ore ? fmtDurata(k.ore) : '—'}</b></div>
        <div><span>Guadagno all'ora</span><b>${allOra != null ? euro(allOra) : '—'}</b></div>
        <div class="larga"><span>In media ti pagano dopo</span><b>${k.mediaPagamento != null ? nGiorni(k.mediaPagamento) : '—'}</b>
          <small>${gruppi.map((g, i) => attesaGruppo[i] != null ? `${g.nome} ${nGiorni(attesaGruppo[i])}` : '').filter(Boolean).join(' · ') || 'Nessun lavoro del periodo ancora pagato del tutto'}</small></div>
      </div>
    </div>

    ${migliori.length ? `<div class="k-blocco">
      <div class="k-titolo"><h2>Clienti che rendono di più</h2><span>guadagno</span></div>
      <div class="s-righe">${migliori.map(([n, v], i) => `<button type="button" class="s-riga" data-n="${sicuro(n)}"><span class="cosa">${i + 1}. ${sicuro(n)}</span><small>${nLavori(k.fatti.filter(l => l.nome === n).length)}</small><span class="importo ${v < 0 ? 'perdita' : 'utile'}">${euro(arrotonda(v))}</span></button>`).join('')}</div>
    </div>` : ''}

    <div class="k-blocco" id="conti-grafico-wrap">
      <div class="k-titolo"><h2>Ultimi 6 mesi</h2></div>
      ${disegnaGraficoConti()}
    </div>

    <div class="k-blocco">
      <div class="k-titolo"><h2>Costi fissi</h2><button type="button" class="secondario" id="k-nuova-ricorrente" style="font-size:var(--t-s);padding:4px 12px">${iconaLinea('piu')}Aggiungi</button></div>
      ${_formRicorrente !== null ? (() => {
        const f = _formRicorrente;
        const FREQ = { mensile: 'Mensile', trimestrale: 'Trimestrale', annuale: 'Annuale' };
        const CAT = ['Mezzi', 'Ufficio', 'Personale', 'Altro'];
        return `<div class="k-ric-form">
          <input type="text" id="krf-nome" placeholder="Es. Assicurazione furgone" value="${sicuro(f.nome || '')}" autocomplete="off">
          <div>
            <div class="k-ric-label">Importo (€)</div>
            <input type="number" id="krf-importo" placeholder="0" value="${f.importo > 0 ? f.importo : ''}" min="0" step="0.01">
          </div>
          <div>
            <div class="k-ric-label">Frequenza</div>
            <div class="chips piccoli" id="krf-freq">${Object.entries(FREQ).map(([v, l]) => `<button type="button" class="chip${f.frequenza === v ? ' attivo' : ''}" data-f="${v}">${l}</button>`).join('')}</div>
          </div>
          <div>
            <div class="k-ric-label">Prossima scadenza</div>
            <input type="date" id="krf-data" value="${f.prossima || ''}">
          </div>
          <div>
            <div class="k-ric-label">Categoria</div>
            <div class="chips piccoli" id="krf-cat">${CAT.map(c => `<button type="button" class="chip${f.categoria === c ? ' attivo' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
          </div>
          <div class="k-ric-form-azioni">
            ${f.id
              ? `<button type="button" class="k-ric-elimina" id="krf-elimina">${iconaLinea('cestino')}Elimina</button><button type="button" class="secondario" id="krf-annulla">Chiudi</button>`
              : '<button type="button" class="secondario" id="krf-annulla">Annulla</button><button type="button" class="salva" id="krf-salva">Salva</button>'}
          </div>
        </div>`;
      })() : ''}
      <div class="k-ric-lista">${speseRicorrenti.length
        ? speseRicorrenti.map(r => {
            const freq = r.frequenza === 'mensile' ? 'mese' : r.frequenza === 'trimestrale' ? 'trim' : 'anno';
            return `<button type="button" class="k-ric-riga" data-rid="${sicuro(r.id)}"><span class="k-ric-nome">${sicuro(r.nome)}</span><span class="k-ric-det">${euro(r.importo)}/${freq}</span><span class="k-ric-data">${iconaLinea('calendario')}${dataBreve(r.prossima)}</span></button>`;
          }).join('')
        : '<p class="imp-testo">Nessun costo fisso. Per esempio: assicurazione, telefono, abbonamenti.</p>'}
      </div>
    </div>

    <div class="k-blocco">
      <div class="k-titolo"><h2>Spese del periodo</h2><span>${euro(k.speseAtt)}</span></div>
      <p class="imp-testo">Quello che spendi per lavorare ma non metti sul conto dei clienti: carburante, attrezzi nuovi, riparazioni…</p>
      <div class="s-righe k-spese">${speseQui.map(({ sp, v }) => `<button type="button" class="s-riga" data-s="${sp.id}"><span class="cosa">${sicuro(sp.tipo)}${sp.nota ? ` · ${sicuro(sp.nota)}` : ''}</span><small>${descriviSpesa(sp)}</small><span class="importo">${euro(v)}</span></button>`).join('') || '<div class="s-vuoto">Nessuna spesa nel periodo</div>'}</div>
      <button type="button" class="secondario k-aggiungi" id="k-nuova-spesa">${iconaLinea('piu')}Aggiungi spesa</button>
    </div>

    <div class="k-blocco">
      <div class="k-titolo"><h2>Costi dei lavori</h2><span>${euro(k.costi)}</span></div>
      ${tipi.length ? anelloCosti(tipi, k.costi) : '<p class="imp-testo">Nessun costo segnato nel periodo.</p>'}
    </div>

    <div class="k-blocco">
      <div class="k-titolo"><h2>Guadagno dei lavori, mese per mese</h2></div>
      <div class="k-legenda">${legenda}</div>
      <div class="k-grafico" role="group" aria-label="Guadagno dei lavori mese per mese, diviso per tipo di cliente">${barre}</div>
      <p class="k-didascalia">${scelta ? `${scelta.nome}: guadagno dei lavori <b>${euro(scelta.utileLavori)}</b> · ${nLavori(scelta.fatti.length)}` : 'Tocca una barra per vedere il mese'}</p>
    </div>

    ${htmlAnalyticsLavori()}

    </div>`;

  $('k-corpo').querySelectorAll('.k-barra').forEach(b => { b.onclick = () => { kBarra = kBarra === +b.dataset.i ? null : +b.dataset.i; disegnaConti(); }; });
  $('k-corpo').querySelectorAll('.s-riga[data-n]').forEach(b => { b.onclick = () => apriScheda(b.dataset.n); });
  $('k-corpo').querySelectorAll('.s-riga[data-s]').forEach(b => { b.onclick = () => apriSpesa(spese.find(x => x.id === +b.dataset.s)); });
  $('k-nuova-spesa').onclick = () => apriSpesa(null);

  // Costi fissi
  if ($('k-nuova-ricorrente')) $('k-nuova-ricorrente').onclick = () => {
    _formRicorrente = { nome: '', importo: '', frequenza: 'annuale', prossima: tra(30), categoria: 'Altro' };
    disegnaConti();
    setTimeout(() => $('krf-nome')?.focus(), 50);
  };
  if ($('krf-freq')) $('krf-freq').querySelectorAll('.chip[data-f]').forEach(b => {
    b.onclick = () => { _formRicorrente.frequenza = b.dataset.f; $('krf-freq').querySelectorAll('.chip').forEach(c => c.classList.toggle('attivo', c.dataset.f === b.dataset.f)); };
  });
  if ($('krf-cat')) $('krf-cat').querySelectorAll('.chip[data-c]').forEach(b => {
    b.onclick = () => { _formRicorrente.categoria = b.dataset.c; $('krf-cat').querySelectorAll('.chip').forEach(c => c.classList.toggle('attivo', c.dataset.c === b.dataset.c)); };
  });
  // Costo fisso già salvato: ogni cambio si salva da solo (se nome, importo e data sono validi)
  const applicaRic = () => {
    const f = _formRicorrente; if (!f || !f.id) return;
    const r = speseRicorrenti.find(x => x.id === f.id); if (!r) return;
    const nome = $('krf-nome').value.trim(), importo = parseFloat($('krf-importo').value), prossima = $('krf-data').value;
    if (!nome || !(importo > 0) || !prossima) return;
    Object.assign(r, { nome, importo, frequenza: f.frequenza, prossima, categoria: f.categoria }); dbSalva();
    segnaSalvato(document.querySelector('.k-ric-form-azioni'));
  };
  for (const id of ['krf-nome', 'krf-importo', 'krf-data']) if ($(id)) $(id).addEventListener('change', applicaRic);
  if ($('krf-freq')) $('krf-freq').addEventListener('click', e => { if (e.target.closest('.chip')) applicaRic(); });
  if ($('krf-cat')) $('krf-cat').addEventListener('click', e => { if (e.target.closest('.chip')) applicaRic(); });
  if ($('krf-annulla')) $('krf-annulla').onclick = () => { _formRicorrente = null; disegnaConti(); };
  if ($('krf-elimina')) $('krf-elimina').onclick = () => {
    const backup = { ..._formRicorrente, nome: $('krf-nome').value.trim() || _formRicorrente.nome, importo: parseFloat($('krf-importo').value) || _formRicorrente.importo };
    _formRicorrente = null; eliminaRicorrente(backup.id);
    avvisa(`${backup.nome}: eliminato`, { etichetta: 'Annulla', fai: () => { speseRicorrenti.push(backup); dbSalva(); disegnaConti(); } });
    disegnaConti();
  };
  if ($('krf-salva')) $('krf-salva').onclick = () => {
    const nome = $('krf-nome').value.trim(), importo = parseFloat($('krf-importo').value), prossima = $('krf-data').value;
    if (!nome) { $('krf-nome').focus(); avvisa('Scrivi il nome del costo'); return; }
    if (!(importo > 0)) { $('krf-importo').focus(); avvisa('Scrivi l\'importo'); return; }
    if (!prossima) { avvisa('Scegli la data di scadenza'); return; }
    const f = _formRicorrente;
    if (f.id) {
      const r = speseRicorrenti.find(x => x.id === f.id);
      if (r) { r.nome = nome; r.importo = importo; r.frequenza = f.frequenza; r.prossima = prossima; r.categoria = f.categoria; dbSalva(); }
    } else {
      nuovaRicorrente({ nome, importo, frequenza: f.frequenza, prossima, categoria: f.categoria });
    }
    _formRicorrente = null; disegnaConti();
  };
  $('k-corpo').querySelectorAll('.k-ric-riga[data-rid]').forEach(b => {
    b.onclick = () => { const r = speseRicorrenti.find(x => x.id === b.dataset.rid); if (r) { _formRicorrente = { ...r }; disegnaConti(); setTimeout(() => $('krf-nome')?.focus(), 50); } };
  });
}
$('k-prima').onclick = () => { kSpost--; kBarra = null; disegnaConti(); };
$('k-dopo').onclick = () => { if (kSpost < 0) { kSpost++; kBarra = null; disegnaConti(); } };

// Finestra per aggiungere o cambiare una spesa
let spesaAperta = null, spesaBozza = null, _speseEspanse = false;
// ======== SPESE ========
function apriSpesa(sp) {
  spesaAperta = sp; _speseEspanse = false;
  spesaBozza = sp ? { ...sp } : { tipo: speseprincipali()[0], nota: '', importo: null, data: tra(0), modo: 'una', mesi: 12 };
  disegnaSpesa(); $('spesa-pop').hidden = false;
  montaRotelle($('sp-corpo')); // dopo che la finestra si vede, così la rotella si posiziona
}
function disegnaSpesa() {
  const b = spesaBozza;
  $('sp-titolo').textContent = spesaAperta ? 'Cambia spesa' : 'Nuova spesa';
  $('sp-corpo').innerHTML = `
    <div class="chips piccoli" id="sp-tipi">${(() => {
      const princ = speseprincipali(), altri = TIPI_SPESA.filter(t => !princ.includes(t));
      const chipS = t => `<button type="button" class="chip${t === b.tipo ? ' attivo' : ''}" data-t="${sicuro(t)}">${sicuro(t)}</button>`;
      return princ.map(chipS).join('') +
        (altri.length ? `<button type="button" class="chip chip-espandi${_speseEspanse ? ' aperto' : ''}" id="sp-espandi">···</button>` : '') +
        (_speseEspanse && altri.length ? `<div class="comuni-extra">${altri.map(chipS).join('')}</div>` : '');
    })()}</div>
    <div class="campo">${htmlRotella({ idValore: 'sp-importo', etichetta: 'Quanto', valore: b.importo, riempi: true, grande: true, sugg: 'conti' })}</div>
    <label class="campo"><span>Nota <small>· facoltativa</small></span><input id="sp-nota" value="${sicuro(b.nota || '')}" placeholder="Es. Tosaerba nuovo"></label>
    <label class="campo"><span>Giorno</span><input id="sp-data" type="date" value="${b.data}"></label>
    <div class="campo"><span>Come la conto</span><div class="q-quattro" id="sp-modi">${Object.entries(MODI_SPESA).map(([k, n]) => `<button type="button" class="q-giorno${k === b.modo ? ' attivo' : ''}" data-m="${k}"><span><strong>${n}</strong></span></button>`).join('')}</div></div>
    ${b.modo === 'divisa' ? contatore('mesi', 'In quanti mesi', `${b.mesi} mesi`) + `<small class="nota-campo">${b.importo ? `${euro(arrotonda(b.importo / b.mesi))} al mese, per ${b.mesi} mesi` : 'Es. un attrezzo da 1.200 € in 24 mesi = 50 € al mese'}</small>` : ''}
    <p class="errore" id="sp-errore" hidden></p>
    <div class="s-azioni sp-piede">${spesaAperta ? `<button type="button" class="pericolo" id="sp-togli">${iconaLinea('cestino')}Elimina spesa</button>` : '<button type="button" class="secondario" id="sp-annulla">Annulla</button><button type="button" class="salva" id="sp-salva">Salva</button>'}</div>`;
  if (!$('spesa-pop').hidden) montaRotelle($('sp-corpo'));
  // Spesa già salvata: ogni cambio si salva da solo (se c'è un importo). Spesa nuova: si salva col tasto Salva.
  const leggi = () => {
    spesaAggiorna(b, { importo: leggiImporto($('sp-importo').value), nota: $('sp-nota').value.trim(), data: $('sp-data').value || b.data });
    if (spesaAperta && b.importo) { spesaAggiorna(spesaAperta, b); dbSalva(); disegnaConti(); segnaSalvato($('spesa-pop')); }
  };
  $('sp-nota').onchange = leggi; $('sp-data').onchange = leggi;
  $('sp-chiudi').onclick = () => { if (spesaAperta) leggi(); $('spesa-pop').hidden = true; };
  $('sp-tipi').querySelectorAll('.chip[data-t]').forEach(x => { x.onclick = () => { spesaAggiorna(b, { tipo: x.dataset.t }); leggi(); disegnaSpesa(); }; });
  const ebSp = $('sp-espandi'); if (ebSp) ebSp.onclick = () => { _speseEspanse = !_speseEspanse; disegnaSpesa(); };
  $('sp-modi').querySelectorAll('.q-giorno').forEach(x => { x.onclick = () => { spesaAggiorna(b, { modo: x.dataset.m }); leggi(); disegnaSpesa(); }; });
  $('sp-corpo').querySelectorAll('[data-k=mesi]').forEach(x => { x.onclick = () => { spesaAggiorna(b, { mesi: Math.min(120, Math.max(2, b.mesi + +x.dataset.d * (b.mesi >= 12 ? 6 : 1))) }); leggi(); disegnaSpesa(); }; });
  $('sp-importo').onchange = () => { leggi(); if (b.modo === 'divisa') disegnaSpesa(); };
  if ($('sp-annulla')) $('sp-annulla').onclick = () => { $('spesa-pop').hidden = true; };
  if ($('sp-togli')) $('sp-togli').onclick = () => {
    const i = spese.indexOf(spesaAperta), tolta = spesaRimuovi(spesaAperta);
    $('spesa-pop').hidden = true; disegnaConti();
    avvisa(`Tolta: ${tolta.tipo}`, { etichetta: 'Annulla', fai: () => { spesaReinserisci(tolta, i); disegnaConti(); } });
  };
  if ($('sp-salva')) $('sp-salva').onclick = () => {
    leggi();
    if (!b.importo) { $('sp-errore').textContent = 'Scrivi quanto hai speso'; $('sp-errore').hidden = false; return; }
    if (spesaAperta) spesaAggiorna(spesaAperta, b); else spesaAggiungi({ ...b, id: Math.max(0, ...spese.map(x => x.id)) + 1 });
    $('spesa-pop').hidden = true; disegnaConti(); avvisa('Spesa salvata');
  };
}
$('spesa-pop').addEventListener('click', e => { if (e.target === $('spesa-pop')) $('spesa-pop').hidden = true; });
