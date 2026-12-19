// ======== CONTI PER TUTTI: la pagina (6/12, decisa con Ale: prove/conti.html) ========
// In alto il numero grande ("Al 18 dicembre hai guadagnato"), con la barra verso il traguardo del mese.
// Sotto: Da incassare e Spese, quanto mettere da parte per tasse e INPS, lavori/ore/euro all'ora,
// il grafico mese per mese, le spese e i costi fissi. In fondo "Report avanzato ›" (apriReport).
// I calcoli stanno in 20-conti-calcoli.js; qui solo il disegno.

const MEDAGLIA_SVG = '<svg class="kc-medaglia" viewBox="0 0 48 48" aria-hidden="true"><path d="M16 4h16l-4 12h-8z" fill="#c98b16"/><circle cx="24" cy="29" r="14" fill="#f5b83d"/><circle cx="24" cy="29" r="10" fill="none" stroke="#fff3c4" stroke-width="2"/><path d="M24 22l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#fff3c4"/></svg>';
const IC_TASSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['tasse'] + '</svg>';
const tastoInfo = (titolo, testo) => `<button type="button" class="prev-info-btn kc-info" data-titolo="${sicuro(titolo)}" data-testo="${sicuro(testo)}" aria-label="Spiegazione">i</button>`;
const _oroVibrato = new Set();   // il telefono vibra una volta sola per mese superato
// Il numero di mesi da oggi (0 = questo mese, -1 = il mese scorso)
const spostDi = d => (d.getFullYear() - OGGI.getFullYear()) * 12 + d.getMonth() - OGGI.getMonth();
const meseLungo = d => d.toLocaleDateString('it-IT', { month: 'long' });

// ---- Il riquadro grande ----
function htmlEroe(p, k) {
  const inCorso = kTipo === 'mese' ? kSpost === 0 : p.inizio.getFullYear() === OGGI.getFullYear();
  const titolo = kTipo === 'anno'
    ? (inCorso ? `Dall'inizio del ${p.nome} hai guadagnato` : `Nel ${p.nome} hai guadagnato`)
    : (inCorso ? `Al ${OGGI.getDate()} ${meseLungo(OGGI)} hai guadagnato` : `A ${meseLungo(p.inizio)} hai guadagnato`);
  // (17/12 sera, report occhi nuovi) "guadagnato" faceva credere di avere i soldi: si dice anche quanto è già arrivato
  const conto = `Lavori ${euro(k.ricavi)}${k.costi || k.speseAtt ? ' meno le spese' : ''} · già incassati ${euro(arrotonda(incassatoTra(p.da, p.a < tra(0) ? p.a : tra(0))))}`;
  let riga = '', classe = '', medaglia = '', traguardo = '';

  if (kTipo === 'mese' && inCorso) {
    // Mese in corso: la barra verso il mese da battere (stesso mese dell'anno scorso, se no il mese prima)
    const t = traguardoDi(0);
    if (t.valore > 0) {
      const barra = (val, cosa, quanto, oro) => `<div class="kc-traguardo"><div class="kc-barra${oro ? ' oro' : ''}"><i style="width:${Math.max(3, Math.min(100, Math.round(val / quanto * 100)))}%"></i></div><div class="kc-tr-testo"><span>${cosa}</span><span>${euro(arrotonda(quanto))}</span></div></div>`;
      if (k.utile < t.valore) {
        traguardo = barra(k.utile, `Ti mancano ${euro(arrotonda(t.valore - k.utile))} per fare come ${t.nome}`, t.valore);
      } else {
        classe = ' oro'; medaglia = MEDAGLIA_SVG;
        const chiave = p.da; if (!_oroVibrato.has(chiave)) { _oroVibrato.add(chiave); try { vibraConferma(); } catch (e) { /* niente vibrazione */ } }
        const rec = t.record;
        if (rec && k.utile < rec.valore && rec.nome !== t.nome) {
          riga = `<div class="kc-superato">Hai superato ${t.nome} di <b>${euro(arrotonda(k.utile - t.valore))}</b></div>`;
          traguardo = barra(k.utile, `Prossimo traguardo: ${rec.nome}, il tuo mese migliore`, rec.valore, true);
        } else if (rec && k.utile >= rec.valore) {
          riga = `<div class="kc-superato"><b>Nuovo record!</b> Il tuo mese migliore</div>`;
        } else {
          riga = `<div class="kc-superato">Hai superato ${t.nome} di <b>${euro(arrotonda(k.utile - t.valore))}</b></div>`;
        }
      }
    }
  } else if (kTipo === 'mese' && k.fatti.length) {
    // Mese finito: una riga solo se è una bella notizia
    const anno = Array.from({ length: 12 }, (_, i) => periodo('mese', spostDi(new Date(p.inizio.getFullYear(), i, 1))))
      .filter(q => q.a < tra(0)).map(q => contiDi(q.da, q.a)).filter(x => x.fatti.length);
    const t = traguardoDi(kSpost);
    if (anno.length >= 3 && k.utile >= Math.max(...anno.map(x => x.utile))) riga = '<div class="kc-bella">Il tuo mese migliore dell\'anno</div>';
    else if (t.mesi >= 3 && k.utile > t.media) riga = '<div class="kc-bella">Sopra la tua media</div>';
  } else if (kTipo === 'anno' && k.fatti.length) {
    const prima = periodo('anno', kSpost - 1);
    const fine = inCorso ? (prima.inizio.getFullYear() + tra(0).slice(4)) : prima.a;   // l'anno scorso fino allo stesso giorno
    const kp = contiDi(prima.da, fine);
    if (kp.fatti.length && k.utile > kp.utile) riga = `<div class="kc-bella">Più del ${prima.nome}${inCorso ? ' allo stesso giorno' : ''}: +${euro(arrotonda(k.utile - kp.utile))}</div>`;
  }

  return `<div class="kc-eroe${classe}">${medaglia}
    <small>${titolo}</small>
    <div class="kc-grande${k.utile < 0 ? ' perdita' : ''}">${euro(arrotonda(k.utile))}</div>
    <div class="kc-conto">${conto}</div>${riga}${traguardo}
  </div>`;
}

// ---- Tasse e INPS ----
function htmlTasse(p) {
  // (12/12, rifatto) Sull'anno, non sul mese: il totale per i soldi arrivati fin qui e la prossima scadenza
  const anno = p.inizio.getFullYear(), y = OGGI.getFullYear();
  if (anno > y) return '';
  const s = tasseAnno(anno);
  if (!(s.inc > 0)) return '';
  // (17/12 sera, report occhi nuovi) Senza risposte la cifra spaventa e non è vera: prima si chiede
  // (19/12, prova prove/conti-preventivi-nuovo) Le domande stanno nel Profilo: la riga porta lì (freccia in diagonale)
  if (!fiscoImpostato()) return `<div class="kc-tasse kc-tasse-fuori"><button type="button" class="pr-riga" id="kc-fisco"><span class="pr-nome">Tasse e INPS</span><span class="pr-valore manca">Rispondi nel Profilo</span>${FRECCIA_FUORI}</button></div>`;
  const prossima = anno === y ? scadenzeFisco(tra(0), 1)[0] : null;
  const giorni = prossima ? Math.round((daIso(prossima.data) - OGGI) / 86400000) : 0;
  const tetto = anno === y ? avvisoTetto(s.inc) : '';
  return `<div class="kc-tasse kc-tasse-anno">
    <button type="button" class="kc-tasse-su" id="kc-tasse"><span class="kc-tasse-ic">${IC_TASSE}</span><span class="kc-tasse-tx"><small class="kc-tasse-tit">Tasse e INPS del ${anno}</small><b>circa ${euro(s.tot)}</b>${s.tasse != null ? `<small class="kc-tasse-due">tasse ${euro(s.tasse)} · INPS ${euro(s.inps)}${s.iva > 0 ? ` · IVA ${euro(s.iva)}` : ''}</small>` : ''}<small>su ${euro(arrotonda(s.inc))} incassati ${anno === y ? "quest'anno" : 'nel ' + anno}</small></span><span class="kc-vai">›</span></button>
    ${prossima ? `<button type="button" class="kc-tasse-prossima" id="kc-tasse-prossima"><span>Prossima: <b>${fmtGiornoLungo.format(daIso(prossima.data))}</b>${giorni <= 14 ? ` <em>${giorni === 0 ? 'oggi' : giorni === 1 ? 'domani' : 'tra ' + giorni + ' giorni'}</em>` : ''}</span><b>${prossima.importo ? 'INPS ' + euro(arrotonda(prossima.importo)) : sicuro(prossima.cosa)}</b></button>` : ''}
    ${tetto ? `<p class="kc-tasse-tetto">${tetto}</p>` : ''}
    ${!fiscoImpostato() ? '<button type="button" class="kc-link kc-tasse-link" id="kc-fisco">Rendi la stima precisa ›</button>' : ''}
  </div>`;
}

// La pagina "Tasse e INPS": da dove viene la cifra e tutte le prossime scadenze
function apriTasse(anno = OGGI.getFullYear()) {
  let pop = $('tasse-pop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'tasse-pop'; pop.className = 'rp-foglio'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Tasse e INPS'); document.body.appendChild(pop); }
  const s = tasseAnno(anno), y = OGGI.getFullYear(), F = fiscoAttivo();
  const scad = anno === y ? scadenzeFisco(tra(0), 8) : [];
  const tetto = anno === y ? avvisoTetto(s.inc) : '';
  const mese = d => fmtGiornoLungo.format(daIso(d)).split(' ');
  pop.innerHTML = `<div class="rp-dentro gutter">
    <div class="rp-cima"><button type="button" class="freccia" id="tp-chiudi" aria-label="Indietro">${iconaLinea('indietro')}</button><h3>Tasse e INPS</h3></div>
    <div class="tp-carta"><small>Del ${anno}, per ${euro(arrotonda(s.inc))} incassati</small><div class="tp-grande">circa ${euro(s.tot)}</div>
      ${s.pezzi.map(([n, v]) => `<div class="tp-riga"><span>${n}</span><b>${euro(v)}</b></div>`).join('')}
      ${tetto ? `<p class="kc-tasse-tetto">${tetto}</p>` : ''}</div>
    ${scad.length ? `<h4 class="tp-titolo">Le prossime scadenze</h4><div class="tp-carta">${scad.map((x, i) => `<div class="tp-scad${i === 0 ? ' prossima' : ''}"><span class="tp-data"><b>${mese(x.data)[0]}</b><small>${mese(x.data)[1].slice(0, 3)}</small></span><span class="tp-cosa"><b>${x.cosa}</b><small>${x.sotto}</small></span>${x.importo ? `<b class="tp-quanto">${euro(arrotonda(x.importo))}</b>` : ''}</div>`).join('')}</div>
    <p class="tp-nota">Si paga col modulo F24, che di solito prepara il commercialista. Se la data cade di sabato o domenica, si paga il lunedì dopo.${F.regime === 'forfettario' && F.inps.modo === 'rate' ? ' Le rate INPS sono anche nei costi fissi.' : ''}${s.iva > 0 ? ' L’IVA si versa ogni mese o ogni 3 mesi, il giorno 16: le date te le dà il commercialista.' : ''}</p>` : ''}
    ${F.regime === 'ordinario' && !F.usaPerc ? '<p class="tp-nota">Il calcolo toglie le spese che hai segnato nell’app: se non le segni tutte, la cifra viene più alta del vero.</p>' : ''}${F.regime !== 'forfettario' && F.regime !== 'ordinario' ? '<p class="tp-nota">Non sai se sei nel forfettario: l’app tiene la cifra più alta tra i due modi di calcolo.</p>' : ''}
    <p class="tp-nota">È una stima per non trovarti senza soldi: il conto giusto lo fa il commercialista.</p>
    <button type="button" class="kc-report tp-scritto" id="tp-risposte">${fiscoImpostato() ? 'Cambia le risposte' : 'Rendi la stima precisa'}${icona('avanti')}</button>
  </div>`;
  pop.hidden = false; document.body.classList.add('rp-aperto'); pop.scrollTop = 0;
  $('tp-chiudi').onclick = chiudiTasse;
  $('tp-risposte').onclick = () => { chiudiTasse(); apriFisco(); };
}
function chiudiTasse() { const pop = $('tasse-pop'); if (pop) pop.hidden = true; if (!$('report-pop') || $('report-pop').hidden) document.body.classList.remove('rp-aperto'); }

// ---- Lavori, ore, euro all'ora ----
// (16/12, scelta del titolare) "Ogni ora" è sempre il guadagno diviso le TUE ore (collaboratori e stipendi sono già tolti
// come costi). Il conto con le ore di chi era con te non sta più fisso sotto: è dentro la "i".
function infoOgniOra(k) {
  let t = 'Il guadagno diviso le tue ore: quanto ti rende ogni ora che lavori tu.\n\nSono già tolti i costi dei lavori (anche i collaboratori) e le spese dell’attività (anche gli stipendi). I lavori senza ore non contano.';
  if (k.orePersoneFatti > k.oreFatti && typeof lavoriConAltri === 'function' && lavoriConAltri())
    t += `\n\nContando anche le ore di chi era con te (${fmtDurata(k.orePersoneFatti)} in tutto), ogni ora di lavoro rende ${euro(arrotonda(k.utileConOre / k.orePersoneFatti))}.`;
  return t;
}
function htmlFatti(k) {
  // (16/12) Niente più ore finte: i lavori senza ore non contano nell'euro all'ora, e si dice quanti sono
  const c = '', senza = k.senzaOre || 0;
  const allOra = k.oreFatti ? Math.round(k.utileConOre / k.oreFatti) : null;
  return `<div class="kc-fatti">
    <span><b>${k.fatti.length}</b>${k.fatti.length === 1 ? 'lavoro fatto' : 'lavori fatti'}</span>
    <span>${c}<b>${k.ore ? fmtDurata(k.ore) : '—'}</b>di lavoro</span>
    <span>${c}<b>${allOra != null && k.fatti.length ? euro(allOra) : '—'}</b>ogni ora${allOra != null && k.fatti.length ? ' ' + tastoInfo('Ogni ora', infoOgniOra(k)) : ''}</span>
  </div>${senza ? `<p class="kc-nota-ore">${senza === 1 ? '1 lavoro senza ore non conta' : senza + ' lavori senza ore non contano'} nell'euro all'ora</p>` : ''}`;
}

// ---- Il grafico mese per mese ----
function htmlGrafico(p) {
  const mesi = kTipo === 'mese'
    ? Array.from({ length: 6 }, (_, i) => periodo('mese', kSpost - 5 + i))
    : Array.from({ length: 12 }, (_, i) => periodo('mese', spostDi(new Date(p.inizio.getFullYear(), i, 1))));
  const val = mesi.map(m => m.da > tra(0) ? null : contiDi(m.da, m.a < tra(0) ? m.a : tra(0)).utile);   // (19/12) fino a oggi, come la cifra grande
  const max = Math.max(1, ...val.map(v => v || 0));
  const barre = mesi.map((m, i) => {
    const sp = spostDi(m.inizio), scelto = kTipo === 'mese' && sp === kSpost, corso = sp === 0, futuro = val[i] == null;
    const h = futuro ? 0 : Math.max(val[i] > 0 ? 4 : 2, Math.round(Math.max(0, val[i]) / max * 100));
    return `<button type="button" class="kc-colonna${scelto ? ' si' : ''}${corso ? ' in-corso' : ''}" data-sp="${sp}"${futuro ? ' disabled' : ''} aria-label="${maiuscola(meseLungo(m.inizio))}: ${futuro ? 'non ancora' : euro(arrotonda(val[i]))}"><i style="height:${h}%"${futuro ? '' : ` data-v="${fmtNumero.format(Math.round(val[i]))}"`}></i><span>${maiuscola(fmtMeseCortoK.format(m.inizio)).replace('.', '')}</span></button>`;
  }).join('');
  return `<div class="kc-carta kc-grafico"><small>Guadagno, mese per mese</small><div class="kc-barre${kTipo === 'anno' ? ' dodici' : ''}">${barre}</div></div>`;
}

// ---- Spese e costi fissi ----
const FREQ_RIC = { mensile: 'Ogni mese', trimestrale: 'Ogni 3 mesi', annuale: 'Ogni anno' };   // (19/12) come Come la conto delle spese
const CAT_RIC = ['Mezzi', 'Ufficio', 'Personale', 'Altro'];
function htmlFormRicorrente() {
  const f = _formRicorrente; if (!f) return '';
  return `<div class="k-ric-form">
    <button type="button" class="k-ric-torna" id="krf-torna">${iconaLinea('indietro')}Conti</button><h2 class="k-ric-titolo">${f.id ? 'Costo fisso' : 'Nuovo costo fisso'}</h2>
    <label class="k-ric-label" for="krf-nome">Nome</label>
    <input type="text" id="krf-nome" placeholder="Es. Assicurazione furgone" value="${sicuro(f.nome || '')}" autocomplete="off">
    <div><div class="k-ric-label">Quanto (€)</div><input type="text" id="krf-importo" placeholder="0" value="${f.importo > 0 ? f.importo : ''}" min="0" step="0.01" inputmode="decimal"></div>
    <div><div class="k-ric-label">Quando si paga</div><div class="chips piccoli" id="krf-freq">${Object.entries(FREQ_RIC).map(([v, l]) => `<button type="button" class="chip${f.frequenza === v ? ' attivo' : ''}" data-f="${v}">${l}</button>`).join('')}</div></div>
    <div><div class="k-ric-label">Prossima scadenza</div><input type="date" id="krf-data" aria-label="Prossima scadenza" value="${f.prossima || ''}"></div>
    <div><div class="k-ric-label">Categoria</div><div class="chips piccoli" id="krf-cat">${CAT_RIC.map(c => `<button type="button" class="chip${f.categoria === c ? ' attivo' : ''}" data-c="${c}">${c}</button>`).join('')}</div></div>
    ${f.id === ID_INPS ? '<p class="imp-testo">Questo lo tiene in ordine l\'app, dalle risposte in Profilo › Tasse e contributi.</p>' : ''}
    <div class="k-ric-form-azioni">${f.id
      ? `<button type="button" class="k-ric-elimina" id="krf-elimina">${iconaLinea('cestino')}Elimina costo fisso <small>· tieni premuto</small></button><button type="button" class="secondario" id="krf-annulla" hidden>Chiudi</button>`
      : '<button type="button" class="secondario" id="krf-annulla" hidden>Annulla</button><button type="button" class="salva" id="krf-salva">Salva</button>'}</div>
  </div>`;
}
// (19/12, prova prove/conti-preventivi-nuovo) Spese e Costi fissi a tendina, come nel Profilo: una alla volta, col totale sulla riga
let contiAperta = null;   // 'spese' | 'fissi' | null
const tendinaConti = (id, nome, valore, dentro) => `<div class="pr-voce${contiAperta === id ? ' aperta' : ''}"><button type="button" class="pr-riga" data-kt="${id}" aria-expanded="${contiAperta === id}"><span class="pr-nome">${nome}</span><span class="pr-valore">${valore}</span>${FRECCIA_RIGA}</button>${contiAperta === id ? `<div class="pr-tendina kc-tendina">${dentro}</div>` : ''}</div>`;
function htmlSpese(p) {
  // (19/12) Fino a oggi, come la casella "Spese" in alto: le due cifre sono sempre uguali
  const qui = spese.map(sp => ({ sp, v: spesaNel(sp, p.da, p.a < tra(0) ? p.a : tra(0)) })).filter(x => x.v > 0).sort((a, b) => (b.sp.data || '').localeCompare(a.sp.data || ''));
  const riga = ({ sp, v }) => `<button type="button" class="kc-sp-riga" data-s="${sp.id}"><span>${sicuro(sp.tipo)}<small>${descriviSpesa(sp)}${sp.nota ? ' · ' + sicuro(sp.nota) : ''}</small></span><b>${euro(v)}</b></button>`;
  const piedeSpesa = `<button type="button" class="kc-agg" id="k-nuova-spesa">+ Aggiungi una spesa</button>`;
  const freq = r => r.frequenza === 'mensile' ? 'mese' : r.frequenza === 'trimestrale' ? 'trimestre' : 'anno';
  const fissi = speseRicorrenti.map(r => `<button type="button" class="kc-sp-riga" data-rid="${sicuro(r.id)}"><span>${sicuro(r.nome)}<small>prossima: ${dataBreve(r.prossima)}</small></span><b>${euro(r.importo)}/${freq(r)}</b></button>`);
  const nomeSpese = kTipo === 'mese' ? `Spese di ${meseLungo(p.inizio)}` : `Spese del ${p.nome}`;
  const totSpese = arrotonda(qui.reduce((t, x) => t + x.v, 0));
  const alMese = r => r.importo / (r.frequenza === 'mensile' ? 1 : r.frequenza === 'trimestrale' ? 3 : 12);
  const totFissi = arrotonda(speseRicorrenti.reduce((t, r) => t + alMese(r), 0));
  const aggFisso = _formRicorrente ? '' : '<button type="button" class="kc-agg" id="k-nuova-ricorrente">+ Aggiungi un costo fisso</button>';
  return `<div class="kc-carta kc-spese" id="k-spese">
    ${htmlFormRicorrente()}
    ${tendinaConti('spese', nomeSpese, qui.length ? `${euro(totSpese)} · ${qui.length}` : 'nessuna',
      qui.length ? elencoEspandibile('conti-spese', qui.map(riga), { visibili: 3, piede: piedeSpesa }) : `<p class="kc-vuoto">Nessuna spesa ${kTipo === 'mese' ? 'questo mese' : 'quest\'anno'}.</p>${piedeSpesa}`)}
    ${tendinaConti('fissi', 'Costi fissi', fissi.length ? `${euro(totFissi)} al mese · ${fissi.length}` : 'nessuno',
      '<p class="kc-vuoto">Quelli che tornano sempre uguali: assicurazione, telefono, abbonamenti. Li segni una volta, l\'app li conta da sola e ti avvisa alla scadenza.</p>'
      + (fissi.length ? elencoEspandibile('conti-fissi', fissi, { visibili: 3, piede: aggFisso }) : aggFisso))}
  </div>`;
}

// ---- La pagina ----
// (12/12, scelta del titolare) Il report avanzato si apre dopo 10 lavori fatti con il prezzo: con meno
// i confronti ("il lavoro che rende di più all'ora") sono un caso, non un dato. Prima: un riquadro sfocato
// con quanto manca, che non si tocca. A 10 diventa il tasto normale, senza avvisi.
const REPORT_DOPO = 10;
function lavoriPerReport() { return lavori.filter(l => l.fatto && !l.iniziale && !l.memo && l.prezzo != null).length; }
function htmlTastoReport() {
  const n = lavoriPerReport();
  if (n >= REPORT_DOPO) return `<button type="button" class="pr-riga kc-report-riga" id="kc-report"><span class="pr-nome">Report avanzato</span><span class="pr-valore"></span>${FRECCIA_FUORI}</button>`;
  const manca = REPORT_DOPO - n;
  return `<div class="kc-report-chiuso" role="note"><div class="kc-rc-sotto" aria-hidden="true"><i style="width:70%"></i><i style="width:90%"></i><i style="width:55%"></i><i style="width:80%"></i></div>
    <div class="kc-rc-sopra"><b>Report avanzato</b><small>Si apre dopo ${REPORT_DOPO} lavori fatti</small><small>${manca === 1 ? 'Ne manca 1' : 'Ne mancano ' + manca}</small></div></div>`;
}
function disegnaConti() {
  allineaStipendi();   // (16/12) lo stipendio dei dipendenti tra i costi fissi
  segmenti($('k-tipo'), { mese: 'Mese', anno: 'Anno' }, kTipo, t => { kTipo = t; kSpost = 0; kBarra = null; disegnaConti(); });
  const p = periodo(kTipo, kSpost), k = contiDi(p.da, p.a < tra(0) ? p.a : tra(0));   // "Al 7 dicembre": solo fino a oggi
  $('k-nome').textContent = p.nome;
  $('k-dopo').disabled = kSpost >= 0;
  // (19/12, collaudo) indietro solo finché ci sono dati: prima si andava nel 2024, 2023… tutti vuoti
  const primoDato = [...lavori.filter(l => !l.memo).map(l => l.data), ...pagamenti.map(x => x.data), ...spese.map(x => x.data)].filter(Boolean).sort()[0];
  $('k-prima').disabled = !primoDato || periodo(kTipo, kSpost - 1).a < primoDato;
  $('k-sotto').hidden = true;

  // Ancora nessun lavoro fatto: un invito, niente numeri a zero
  if (!lavori.some(l => l.fatto && !l.iniziale && !l.memo)) {
    $('vista-conti').dataset.luce = '';
    $('k-corpo').innerHTML = `<div class="kc-vuota"><b>Qui vedrai quanto guadagni</b><p>Appena segni un lavoro come fatto, qui trovi il guadagno del mese, quanto ti devono, le spese e quanto mettere da parte per le tasse.</p><button type="button" class="salva" id="kc-vai-cal">Vai al calendario</button></div>${htmlSpese(p)}`;
    $('kc-vai-cal').onclick = () => document.querySelector('.barra button[data-vista="calendario"]')?.click();
    agganciaSpese();
    return;
  }

  const devono = clientiConosciuti().map(c => conto(c.nome).dovuto).filter(v => v > 0);
  const totDevono = arrotonda(devono.reduce((t, v) => t + v, 0));
  $('k-corpo').innerHTML = `
    ${htmlEroe(p, k)}
    <div class="kc-due">
      <button type="button" class="kc-carta" id="kc-incassare"><small>Da incassare</small><span class="kc-num">${euro(totDevono)}</span><span class="kc-vai">${devono.length ? (devono.length === 1 ? '1 cliente' : devono.length + ' clienti') + ' ›' : 'Nessuno ›'}</span></button>
      <button type="button" class="kc-carta" id="kc-spese-vai"><small>Spese</small><span class="kc-num">${euro(arrotonda(k.speseAtt))}</span><span class="kc-vai">Vedi ›</span></button>
    </div>
    ${htmlFatti(k)}
    ${htmlGrafico(p)}
    ${htmlTasse(p)}
    ${htmlSpese(p)}
    ${htmlTastoReport()}`;

  // (17/12 sera, prova prove/conti-tutto) L'alone in cima, come nella scheda del cliente
  $('vista-conti').dataset.luce = k.utile < 0 ? 'perdita' : $('k-corpo').querySelector('.kc-eroe.oro') ? 'oro' : 'base';
  $('kc-incassare').onclick = () => document.querySelector('.barra button[data-vista="clienti"]')?.click();
  $('kc-spese-vai').onclick = () => { contiAperta = 'spese'; disegnaConti(); setTimeout(() => $('k-corpo').querySelector('[data-kt="spese"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); };
  if ($('kc-report')) $('kc-report').onclick = () => apriReport();
  if ($('kc-fisco')) $('kc-fisco').onclick = () => apriFisco();
  if ($('kc-tasse')) $('kc-tasse').onclick = () => apriTasse(periodo(kTipo, kSpost).inizio.getFullYear());
  if ($('kc-tasse-prossima')) $('kc-tasse-prossima').onclick = () => apriTasse();
  $('k-corpo').querySelectorAll('.kc-colonna[data-sp]').forEach(b => {
    b.onclick = () => { kTipo = 'mese'; kSpost = +b.dataset.sp; disegnaConti(); };
  });
  agganciaSpese();
}
// I tasti "i" della pagina (spiegazioni)
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.kc-info'); if (!b) return;
  apriPrevInfo(b.dataset.titolo, b.dataset.testo);
});

function agganciaSpese() {
  const corpo = $('k-corpo');
  corpo.querySelectorAll('[data-kt]').forEach(b => { b.onclick = () => {
    contiAperta = contiAperta === b.dataset.kt ? null : b.dataset.kt; disegnaConti();
    const r = $('k-corpo').querySelector(`[data-kt="${contiAperta}"]`);
    if (r) setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  }; });
  corpo.querySelectorAll('.kc-sp-riga[data-s]').forEach(b => { b.onclick = () => apriSpesa(spese.find(x => x.id === +b.dataset.s)); });
  if ($('k-nuova-spesa')) $('k-nuova-spesa').onclick = () => apriSpesa(null);
  if ($('k-nuova-ricorrente')) $('k-nuova-ricorrente').onclick = () => {
    _formRicorrente = { nome: '', importo: '', frequenza: 'mensile', prossima: tra(30), categoria: 'Altro' };
    disegnaConti(); scrollTo(0, 0);   // (12/12) senza tastiera da sola; (17/12) è una pagina: si parte dall'alto
  };
  corpo.querySelectorAll('.kc-sp-riga[data-rid]').forEach(b => {
    b.onclick = () => { const r = speseRicorrenti.find(x => x.id === b.dataset.rid); if (eStipendio(r)) return avvisa('Lo stipendio si cambia in Profilo › Chi lavora con te'); if (r) { _formRicorrente = { ...r }; disegnaConti(); scrollTo(0, 0); } };   // (16/12)
  });
  if (!_formRicorrente) return;
  // Il modulo del costo fisso
  const scegli = (id, attr, campo) => $(id)?.querySelectorAll(`.chip[data-${attr}]`).forEach(b => {
    b.onclick = () => { _formRicorrente[campo] = b.dataset[attr]; $(id).querySelectorAll('.chip').forEach(c => c.classList.toggle('attivo', c === b)); applica(); };
  });
  // Costo fisso già salvato: ogni cambio si salva da solo (se nome, importo e data vanno bene)
  const applica = () => {
    const f = _formRicorrente; if (!f || !f.id) return;
    const r = speseRicorrenti.find(x => x.id === f.id); if (!r) return;
    const nome = $('krf-nome').value.trim(), importo = leggiPrezzo($('krf-importo').value), prossima = $('krf-data').value;
    if (!nome || !(importo > 0) || !prossima) return;
    if (prossima !== r.prossima) delete r.giorno;   // scadenza cambiata a mano: il giorno da tenere è quello nuovo
    Object.assign(r, { nome, importo, frequenza: f.frequenza, prossima, categoria: f.categoria }); dbSalva();
    segnaSalvato(document.querySelector('.k-ric-form-azioni'));
  };
  scegli('krf-freq', 'f', 'frequenza'); scegli('krf-cat', 'c', 'categoria');
  for (const id of ['krf-nome', 'krf-importo', 'krf-data']) $(id)?.addEventListener('change', applica);
  $('krf-annulla').onclick = () => { _formRicorrente = null; disegnaConti(); };
  // (19/12, collaudo) uscendo si torna alla tendina dei costi fissi, aperta (prima in cima ai Conti)
  const tornaAiFissi = () => { _formRicorrente = null; contiAperta = 'fissi'; disegnaConti(); setTimeout(() => document.querySelector('[data-kt="fissi"]')?.scrollIntoView({ block: 'start' }), 30); };
  $('krf-torna').onclick = () => { if (_formRicorrente && _formRicorrente.id) applica(); tornaAiFissi(); };
  // (19/12) Elimina si tiene premuto, come cliente, lavoro e preventivo
  if ($('krf-elimina')) tieniPremutoPer($('krf-elimina'), () => {
    const vecchio = speseRicorrenti.find(x => x.id === _formRicorrente.id);
    if (!vecchio) return tornaAiFissi();
    const copia = { ...vecchio }; eliminaRicorrente(copia.id);
    avvisa(`${copia.nome}: eliminato`, { etichetta: 'Annulla', fai: () => { speseRicorrenti.push(copia); dbSalva(); disegnaConti(); } });
    tornaAiFissi();
  });
  if ($('krf-salva')) $('krf-salva').onclick = () => {
    const nome = $('krf-nome').value.trim(), importo = leggiPrezzo($('krf-importo').value), prossima = $('krf-data').value;
    if (!nome) { $('krf-nome').focus(); return avvisa('Scrivi il nome del costo'); }
    if (!(importo > 0) || importo > 1e6) { $('krf-importo').focus(); return avvisa('Scrivi l\'importo'); }
    if (!prossima) return avvisa('Scegli la data di scadenza');
    const f = _formRicorrente;
    nuovaRicorrente({ nome, importo, frequenza: f.frequenza, prossima, categoria: f.categoria });
    tornaAiFissi();
  };
}

// ======== IL REPORT AVANZATO ========
let _rpTipo = 'mese';
function apriReport() {
  let pop = $('report-pop');
  if (!pop) {
    pop = document.createElement('div'); pop.id = 'report-pop'; pop.className = 'rp-foglio';
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Report avanzato');
    document.body.appendChild(pop);
  }
  pop.hidden = false; document.body.classList.add('rp-aperto');
  disegnaReport(); pop.scrollTop = 0;
}
function chiudiReport() { const pop = $('report-pop'); if (pop) pop.hidden = true; document.body.classList.remove('rp-aperto'); }

// (18/12, prova prove/vecchie-2) Il Report coi pezzi: ogni parte ha un titolo, una frase grande con la risposta,
// il disegno e il consiglio con la "i". Un solo colore: arancione = adesso / i tuoi soldi, grigio = prima / il resto;
// rosso solo per i soldi fermi da più di 2 mesi.
const rpTesta = titolo => `<h4 class="rp-titolo">${titolo}</h4>`;
const rpSez = h => `<section class="rp-sez">${h}</section>`;
const rpTuttoOk = testo => `<p class="rp-ok">${CF_SEGNO}<span>${testo}</span></p>`;
const rpConsiglio = testo => `<p class="rp-consiglio">${icona('info')}<span>${testo}</span></p>`;
const elencoNomi = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const daQuanto = g => g < 60 ? `da ${g} giorni` : `da ${Math.round(g / 30)} mesi`;
const rpLegenda = voci => `<div class="rp-legenda">${voci.map(([cl, t]) => `<span><i class="${cl}"></i>${t}</span>`).join('')}</div>`;

function rpPuntare(R, quando) {
  let h = rpTesta('Su cosa puntare');
  // I tipi di lavoro, in euro all'ora: arancione quelli che rendono, grigio quelli che rendono poco
  const L = R.lavoriOra.slice(0, 7);
  if (L.length >= 2) {
    const top = L[0], ult = L[L.length - 1], max = Math.max(...L.map(x => x.ora), R.tariffa || 0, 1);
    const basso = x => R.tariffa ? x.ora < R.tariffa : x.ora < top.ora / 2;
    h += `<p class="rp-verdetto"><b>${sicuro(top.nome)}</b> ti rende <b>${euro(top.ora)}</b> ogni ora. <b>${sicuro(ult.nome)}</b> solo <b>${euro(ult.ora)}</b>.</p>`;
    h += L.map(x => `<div class="rp-hb"><span>${sicuro(x.nome)}</span><div class="rp-tr"><i class="${basso(x) ? 'prima' : ''}" style="width:${Math.max(3, Math.round(x.ora / max * 100))}%"></i>${R.tariffa ? `<span class="rp-soglia" style="left:${Math.round(R.tariffa / max * 100)}%"></span>` : ''}</div><b>${euro(x.ora)}/h</b></div>`).join('');
    h += rpLegenda([['ora', 'rendono di più'], ['prima', 'rendono poco']].concat(R.tariffa ? [['soglia', `la tua tariffa (${euro(R.tariffa)}/ora)`]] : []));
    const bassi = L.filter(basso).map(x => x.nome.toLowerCase());
    h += rpConsiglio(`Cerca più lavori di <b>${sicuro(elencoNomi(L.slice(0, 2).map(x => x.nome.toLowerCase())))}</b>.${bassi.length ? ` Per ${sicuro(elencoNomi(bassi.slice(-2)))}, al prossimo preventivo prova ad alzare il prezzo.` : ''}`);
  } else {
    h += `<p class="rp-piano">Per confrontare i lavori servono almeno 2 lavori dello stesso tipo ${quando}.</p>`;
  }
  if (R.circa && R.fatti.length) h += '<p class="rp-piano">Molti lavori non hanno le ore, quindi gli euro all\'ora valgono solo per quelli che le hanno. Sul lavoro tocca <b>Inizia</b>, o metti quanto ci hai messo.</p>';
  let tutto = rpSez(h);

  // I clienti migliori: guadagno per ogni ora, a righe come nella lista Clienti
  const C = R.clientiOra;
  if (C.length) {
    const pari = C.filter(x => x.ora === C[0].ora).slice(0, 2).map(x => x.nome);
    let c = rpTesta('I clienti migliori');
    c += `<p class="rp-verdetto">Con <b>${sicuro(elencoNomi(pari))}</b> hai guadagnato <b>${euro(C[0].ora)}</b> ogni ora.</p>`;
    c += '<div class="rp-clienti">' + elencoEspandibile('rp-clienti', C.map(x => `<button type="button" class="rp-riga" data-n="${sicuro(x.nome)}"><span class="rp-riga-tx">${sicuro(x.nome)}<small>${euro(x.ora)} ogni ora · ${euro(x.euro)} in ${fmtDurata(x.ore)}</small></span>${iconaLinea('avanti')}</button>`)) + '</div>';
    if (R.poco.length) c += rpConsiglio(`Rendono poco: ${R.poco.map(x => `<b>${sicuro(x.nome)}</b>, ${euro(x.ora)} ogni ora`).join(' e ')}. Al prossimo lavoro rivedi il prezzo o i tempi.`);
    c += '<p class="rp-piano">Migliori = quelli che ti fanno guadagnare di più per ogni ora, non solo di più in tutto. Conta chi ha almeno 2 ore di lavoro.</p>';
    tutto += rpSez(c);
  }

  // I preventivi: quanti diventano lavori (arancione sì, grigio no, tratteggiato in attesa)
  const P = R.prev;
  if (P.tot) {
    const w = n => Math.round(n / P.tot * 100);
    let p = rpTesta('I preventivi');
    p += `<p class="rp-verdetto">Su <b>${P.tot}</b> ${P.tot === 1 ? 'mandato' : 'mandati'}, <b>${P.si}</b> ${P.si === 1 ? 'è diventato un lavoro' : 'sono diventati lavori'}.</p>`;
    p += `<div class="rp-pila">${P.si ? `<i class="ora" style="width:${w(P.si)}%">${P.si} sì</i>` : ''}${P.no ? `<i class="prima" style="width:${w(P.no)}%">${P.no} no</i>` : ''}${P.attesa ? `<i class="attesa" style="width:${w(P.attesa)}%">${P.attesa}</i>` : ''}</div>`;
    p += rpLegenda([['ora', 'accettati'], ['prima', 'rifiutati'], ['attesa', 'in attesa']]);
    const cons = [];
    if (P.vecchi) cons.push(`${P.vecchi === 1 ? 'Un preventivo in attesa è stato mandato' : P.vecchi + ' in attesa sono stati mandati'} più di 2 settimane fa: <b>richiama</b>.`);
    if (P.no > P.si && P.no >= 2) cons.push('Dicono spesso di no: forse il prezzo è alto per quel lavoro.');
    if (!P.si && !P.no) cons.push('Quando un cliente risponde, sul preventivo tocca <b>Accettato</b> o <b>Rifiutato</b>.');
    if (cons.length) p += rpConsiglio(cons.join(' '));
    tutto += rpSez(p);
  }
  return tutto;
}

// (12/12, idea del titolare) Di ogni 100 € che incassi, quanti sono tuoi e quanti vanno in tasse e INPS (quest'anno)
function rpCento() {
  const s = tasseAnno(OGGI.getFullYear());
  if (!(s.inc > 0) || s.perc == null) return '';
  // (18/12) Incassato poco: tasse e INPS superano l'incassato. "Di ogni 100 €… 5651 € sono INPS" non ha senso: lo si dice in parole
  if (s.perc > 100) return rpSez(rpTesta('Di ogni 100 € che incassi')
    + `<p class="rp-verdetto">Quest'anno hai incassato <b>${euro(s.inc)}</b>, ma tasse e INPS sono circa <b>${euro(s.tot)}</b>: più di quello che hai incassato.</p>`
    + '<p class="rp-piano">Succede perché l’INPS ha una quota fissa, che si paga anche se incassi poco.</p>');
  const t = Math.min(100, Math.max(0, s.perc)), tuoi = 100 - t;
  const due = s.percTasse != null;   // forfettario: tasse e INPS separati (sono due cose diverse: Stato e pensione)
  const dettaglio = due
    ? `I ${t} € sono ${s.percTasse} € di tasse (allo Stato) e ${s.percInps} € di INPS (la tua pensione)${s.percIva > 0 ? `, più ${s.percIva} € di IVA, che non è tua` : ''}.${s.percInps > s.percTasse ? ' L’INPS pesa di più perché ha una quota fissa.' : ''}`
    : `I ${t} € sono tasse e INPS.`;
  return rpSez(rpTesta('Di ogni 100 € che incassi')
    + `<p class="rp-verdetto"><b>${tuoi} €</b> restano a te.</p>`
    + `<div class="rp-cento" role="img" aria-label="${tuoi} euro tuoi, ${t} di tasse e INPS">${tuoi > 0 ? `<div class="rp-cento-tuoi" style="width:${tuoi}%">${tuoi} € tuoi</div>` : ''}${t > 0 ? `<div class="rp-cento-via" style="width:${t}%">${t} €</div>` : ''}</div>`
    + `<p class="rp-piano">${dettaglio}</p>`
    + rpConsiglio(`Quando ti pagano, metti subito da parte <b>${t} € ogni 100 €</b>: così alle scadenze i soldi ci sono.`));
}

function rpSoldi(R, nomeOra, nomePrima) {
  let h = rpTesta('Dove vanno i soldi');
  const T = R.tipiSpesa.filter(x => x.ora || x.prima).slice(0, 5);
  if (!R.totSpese) return rpSez(h + rpTuttoOk(`Nessuna spesa segnata ${nomeOra === 'questo periodo' ? 'in questo periodo' : 'a ' + nomeOra}.`));
  const s = R.salita;
  // Prima la risposta (va bene o no), poi il dettaglio
  if (R.ricavi) {
    const perc = Math.round(R.totSpese / R.ricavi * 100);
    h += `<p class="rp-verdetto">Le spese sono il <b>${perc}%</b> di quello che hai fatto: <b>${perc <= 20 ? 'va bene' : perc <= 35 ? 'tienile d\'occhio' : 'sono tante'}</b>.</p>`;
  } else h += `<p class="rp-verdetto">La spesa più grande è <b>${sicuro(T[0].tipo.toLowerCase())}</b>: ${euro(T[0].ora)}.</p>`;
  const max = Math.max(1, ...T.flatMap(x => [x.ora, x.prima]));
  h += T.map(x => `<div class="rp-doppia"><span>${sicuro(x.tipo)}</span><span class="rp-mini"><i class="ora" style="width:${Math.round(x.ora / max * 100)}%"></i><i class="prima" style="width:${Math.round(x.prima / max * 100)}%"></i></span><b>${euro(x.ora)}</b></div>`).join('');
  h += rpLegenda([['ora', nomeOra === 'questo periodo' ? 'ultimi 12 mesi' : nomeOra], ['prima', nomePrima]]);
  const cons = [];
  if (s) cons.push(`<b>${sicuro(maiuscola(s.tipo.toLowerCase()))}</b> è salito: ${euro(s.ora)}, prima ${s.prima ? euro(s.prima) : 'niente'}.`);
  if (R.ricavi && R.totSpese / R.ricavi > 0.35) cons.push('Guarda dove puoi risparmiare.');
  if (s && /carbur|gasol|benzin/i.test(s.tipo)) cons.push('Controlla il gasolio: forse giri tanto tra un cliente e l\'altro.');
  if (cons.length) h += rpConsiglio(cons.join(' '));
  return rpSez(h);
}

function rpOcchio(R) {
  let h = rpTesta('Da tenere d\'occhio');
  const [f1, f2, f3] = R.fasce, tot = f1 + f2 + f3;
  if (!tot) h += rpTuttoOk('Tutto a posto: nessuno ti deve soldi.');
  else {
    h += f3 ? `<p class="rp-verdetto"><b>${euro(f3)}</b> sono fermi da più di 2 mesi${f3 / tot >= 0.4 ? ': quasi metà di quello che devi incassare' : ''}.</p>`
      : rpTuttoOk('Tutto a posto: nessun soldo fermo da più di 2 mesi.');
    // Tre righe al posto di una barra a tre colori: quanto e da quanto
    const mx = Math.max(f1, f2, f3, 1);
    const fascia = (t, n, rosso) => `<div class="rp-fascia${rosso ? ' rosso' : ''}"><span>${t}</span><b>${euro(n)}</b><span class="rp-tr"><i style="width:${n ? Math.max(2, Math.round(n / mx * 100)) : 0}%"></i></span></div>`;
    h += fascia('fino a 1 mese', f1) + fascia('1-2 mesi', f2) + fascia('più di 2 mesi', f3, f3 > 0);
    if (R.inRitardo.length) h += '<div class="rp-ritardi">' + R.inRitardo.slice(0, 3).map(({ c, k }) => {
      const tel = primoTel(datiCliente(c.nome).tel);
      return `<div class="rp-cl"><button type="button" class="rp-cl-nome" data-n="${sicuro(c.nome)}">${sicuro(c.nome)}<small>${euro(arrotonda(k.dovuto))} · ${daQuanto(k.giorni)}</small></button>${tel ? `<a class="rp-cl-tasto" href="tel:${cifreTel(tel)}">${icona('telefono')}Chiama</a>` : `<button type="button" class="rp-cl-tasto" data-n="${sicuro(c.nome)}">Apri</button>`}</div>`;
    }).join('') + '</div>';
  }
  if (R.primo && R.primo.quota >= 15) h += rpConsiglio(`<b>${sicuro(R.primo.nome)}</b> da solo vale il <b>${R.primo.quota}%</b> del tuo lavoro: tienilo stretto, ma non dipendere solo da lui.`);
  let tutto = rpSez(h);
  // I mesi senza lavoro: una parte sua. Barre alte quanto hai guadagnato, i mesi vuoti tratteggiati con la lettera rossa
  if (R.vuoti.length) {
    const nomi = R.vuoti.map(m => meseLungo(m.p.inizio));
    let m = rpTesta('I mesi senza lavoro');
    m += `<p class="rp-verdetto">${R.vuoti.length === 1 ? `A <b>${nomi[0]}</b> non hai lavorato` : `<b>${R.vuoti.length} mesi</b> senza lavori: ${elencoNomi(nomi)}`}.</p>`;
    const max = Math.max(1, ...R.mesi.map(x => x.k.utile));
    m += '<div class="rp-anno">' + R.mesi.map(x => {
      const vuoto = !x.k.fatti.length && x.p.a < tra(0);
      return `<div class="${vuoto ? 'vuoto' : ''}"><i style="height:${vuoto ? 6 : Math.max(3, Math.round(Math.max(0, x.k.utile) / max * 100))}%"></i><span>${meseLungo(x.p.inizio).charAt(0).toUpperCase()}</span></div>`;
    }).join('') + '</div>';
    // (18/12) solo se i mesi di lavoro sono in guadagno: prima diceva "metti da parte -4.300 € al mese"
    if (R.daParte > 0 && R.mediaMese > 0) m += rpConsiglio(`Un tuo mese normale vale circa <b>${euro(R.mediaMese)}</b>. Nei mesi in cui lavori metti da parte circa <b>${euro(R.daParte)} al mese</b>, per avere lo stesso anche nei mesi senza lavoro.`);
    tutto += rpSez(m);
  }
  return tutto;
}

function disegnaReport() {
  const pop = $('report-pop'); if (!pop) return;
  // Mese: il mese che guardi nella pagina Conti (se guardi un anno, il mese in corso). 12 mesi: fino a oggi.
  const mese = periodo('mese', kTipo === 'mese' ? kSpost : 0);
  const da = _rpTipo === 'mese' ? mese.da : tra(-364), a = _rpTipo === 'mese' ? (mese.a < tra(0) ? mese.a : tra(0)) : tra(0);
  const R = numeriReport(da, a);
  const nomeOra = _rpTipo === 'mese' ? meseLungo(mese.inizio) : 'questo periodo';
  const nomePrima = _rpTipo === 'mese' ? meseLungo(periodo('mese', spostDi(mese.inizio) - 1).inizio) : 'i 12 mesi prima';
  const quando = _rpTipo === 'mese' ? `di ${nomeOra}` : 'degli ultimi 12 mesi';
  const questo = mese.da <= tra(0) && tra(0) <= mese.a;
  pop.innerHTML = `<div class="rp-dentro">
    <div class="rp-cima"><button type="button" class="freccia" id="rp-chiudi" aria-label="Indietro">${iconaLinea('indietro')}</button><h3>Report avanzato</h3></div>
    <div class="segmenti" id="rp-tipo" role="radiogroup" aria-label="Periodo"></div>
    ${R.fatti.length ? rpPuntare(R, quando) : rpSez(rpTesta('Su cosa puntare') + `<p class="rp-piano">Nessun lavoro fatto ${quando}: qui vedrai quali lavori e quali clienti ti rendono di più.</p>`)}
    ${rpCento()}
    ${rpSoldi(R, nomeOra, nomePrima)}
    ${rpOcchio(R)}
  </div>`;
  segmenti($('rp-tipo'), { mese: questo ? 'Questo mese' : maiuscola(mese.nome), anno: 'Ultimi 12 mesi' }, _rpTipo, t => { _rpTipo = t; disegnaReport(); });
  $('rp-chiudi').onclick = chiudiReport;
  pop.querySelectorAll('[data-n]').forEach(b => { if (b.tagName === 'BUTTON') b.onclick = () => { chiudiReport(); apriScheda(b.dataset.n); }; });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('tasse-pop') && !$('tasse-pop').hidden) chiudiTasse(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('report-pop') && !$('report-pop').hidden) chiudiReport(); });

// ======== PROFILO › TASSE E CONTRIBUTI ========
// Tre domande sulle tasse (regime, da quanto hai aperto, coefficiente) e quattro sull'INPS
// (gestione, sconto 35%, quota fissa all'anno, come contarla). Le risposte stanno in datiAttivita.fisco.
function salvaFisco(cambia) {
  const F = fiscoAttivo();
  cambia(F);
  datiAttivita.fisco = F; dbSalva();
  allineaInpsCostoFisso(); allineaInailCostoFisso(); dbSalva();
}
const fissoInps = F => Math.round((INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani).fisso * (F.inps.riduzione ? 0.65 : 1) * 100) / 100;
function riassuntoFisco() {
  if (!fiscoImpostato()) return 'Da compilare';
  const F = fiscoAttivo();
  // (17/12 sera) Corto: nell'elenco del Profilo i nomi non vanno a capo
  if (F.regime === 'forfettario') return `Forfettario ${F.nuovo ? '5%' : '15%'}`;
  if (F.regime === 'ordinario') return F.usaPerc ? `Ordinario · ${F.perc}%` : 'Ordinario';
  return 'Non lo so';
}
// (18/12, prova prove/profilo-nuovo approvata) Tasse e contributi divisa in righe, ognuna col suo valore e la sua tendina:
// Regime, Da quanto hai la partita IVA (solo forfettario), Incassato l'anno scorso, INPS, INAIL.
// Tolta "Che lavoro fai?": l'app è per giardinieri, il coefficiente resta 67% (si cambia in Regime › Altre domande).
const valoreRegime = () => {
  if (!fiscoImpostato()) return 'Non lo so';   // (18/12) la risposta di base
  const r = fiscoAttivo().regime;
  return r === 'forfettario' ? 'Forfettario' : r === 'ordinario' ? (fiscoAttivo().usaPerc ? `Ordinario · ${fiscoAttivo().perc}%` : 'Ordinario') : 'Non lo so';
};
const fissoInpsAnno = F => F.regime === 'forfettario' ? F.inps.fisso : (INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani).fisso;
// Il regime comanda anche l'IVA dei preventivi: forfettario = senza IVA; passando all'ordinario, se era "Nessuna" diventa 22%
function ivaDalRegime(regime) {
  if (regime === 'forfettario') { datiAttivita.iva = [0]; datiAttivita.ivaScelta = true; }
  else if (regime === 'ordinario' && !ivaArray().some(x => x > 0)) { datiAttivita.iva = [22]; datiAttivita.ivaScelta = true; }
}
const SCELTE_FISCO = {
  regime: (F2, v) => { F2.regime = v; ivaDalRegime(v); },
  nuovo: (F2, v) => { F2.nuovo = v === 'si'; },
  gestione: (F2, v) => { const std = Math.round(F2.inps.fisso) === Math.round(fissoInps(F2)); F2.inps.gestione = v; if (std) F2.inps.fisso = fissoInps(F2); },
  rid: (F2, v) => { const std = Math.round(F2.inps.fisso) === Math.round(fissoInps(F2)); F2.inps.riduzione = v === 'si'; if (std) F2.inps.fisso = fissoInps(F2); },
  modo: (F2, v) => { F2.inps.modo = v; },
  iva: (F2, v) => { F2.conIva = v === 'si'; },
  usaPerc: (F2, v) => { F2.usaPerc = v === 'si'; },
  inailModo: (F2, v) => { F2.inailModo = v === 'rate' ? 'rate' : 'tutto'; },
};
// Una casella di euro (incassato, INAIL, INPS fisso): si salva uscendo; vuota = niente
function casellaEuro(id, max, salva, vuotaOk) {
  const c = $(id); if (!c) return;
  c.onchange = e => {
    const t = String(e.target.value).trim();
    if (t === '' && vuotaOk) { salvaFisco(F2 => salva(F2, null)); return disegnaCorrente(); }
    const v = leggiPrezzo(t, max);   // (19/12) 12,50 e 1.250 letti come li scrive una persona
    if (!(v >= 0) || v > max) { avvisa('Scrivi la cifra in euro'); return disegnaCorrente(); }
    salvaFisco(F2 => salva(F2, v)); disegnaCorrente();
  };
}
function corpoFisco(parte) {
  return el => {
    const F = fiscoAttivo(), R = INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani, anno = OGGI.getFullYear();
    let h = '';
    if (parte === 'regime') {
      h = pDomanda('kf-regime', 'Sulle tue fatture c’è scritto "regime forfettario"?', 'Il forfettario è quello di quasi tutte le partite IVA piccole (fino a 85.000 € l’anno): niente IVA in fattura e tasse più basse.')
        + pScelte('regime', [['forfettario', 'Sì'], ['ordinario', 'No'], ['nonso', 'Non lo so']], F.regime || 'nonso');   // (18/12) di base: Non lo so
      if (F.regime === 'forfettario') {
        // (18/12, chiesto dal titolare) Col Sì, in piccolo sotto: il coefficiente (prima era in "Altre domande") e l'IVA
        h += `<div class="kf-piccolo">${pNumero('coeff', 'Coefficiente di redditività', `${F.coeff}%`)}<p>La parte di quello che incassi su cui paghi tasse e INPS: per i giardinieri il 67%. Cambialo solo se il commercialista ti dice un’altra cifra. I preventivi escono senza IVA.</p></div>`;
      } else if (F.regime === 'ordinario') {
        h += pDomanda('kf-iva', 'I prezzi che segni nell’app hanno dentro l’IVA?', 'Se fai fattura con l’IVA, su 122 € che ti pagano 22 € sono IVA: non sono tuoi, vanno versati. L’app li mette da parte.')
          + pScelte('iva', [['si', 'Sì', 'IVA 22% dentro'], ['no', 'No', 'senza IVA']], F.conIva ? 'si' : 'no')
          + pAltro('kf-avanzate', 'Altre domande',
            pDomanda('kf-usaperc', 'Il commercialista ti ha dato una percentuale da mettere da parte?', 'Se sì, l’app usa quella invece del suo calcolo.')
            + pScelte('usaPerc', [['no', 'No', 'calcola l’app'], ['si', 'Sì', 'uso la sua']], F.usaPerc ? 'si' : 'no')
            + (F.usaPerc ? pNumero('perc', 'Dei soldi che arrivano', `${F.perc}%`) : ''))
          + pNota('L’app calcola IRPEF (23%, 33%, 43%), addizionali, INPS e IVA da quello che incassi meno le spese che segni: più spese segni, più la stima è giusta.');
      } else {
        h += pNota('Finché non lo sai, l’app calcola in tutti e due i modi e tiene la cifra più alta, per non restare senza soldi. Guarda una tua fattura o chiedi al commercialista.');
      }
    } else if (parte === 'anni') {
      h = pDomanda('kf-nuovo', 'Hai aperto la partita IVA da meno di 5 anni?', 'Nei primi 5 anni le tasse sono al 5% (se è la tua prima attività). Dopo, al 15%.')
        + pScelte('nuovo', [['si', 'Sì', 'tasse al 5%'], ['no', 'No', 'tasse al 15%']], F.nuovo ? 'si' : 'no');
    } else if (parte === 'scorso') {
      const acc = accontoStimato(F);
      h = pDomanda('kf-scorso', `Quanto hai incassato nel ${anno - 1}?`, 'Facoltativo. Con questo l’app stima gli acconti delle tasse di giugno e novembre e ti avvisa se hai superato gli 85.000 €.')
        + pCampo(`Incassato nel ${anno - 1}`, `<span class="euro"><input type="text" id="kf-scorso" inputmode="decimal" min="0" step="1" placeholder="Se vuoi" value="${F.incassatoScorso > 0 ? Math.round(F.incassatoScorso) : ''}"><em>€</em></span>`)
        + (acc ? pNota(`Acconto delle tasse del ${anno}: circa ${euro(acc)} a giugno e altrettanto a novembre. La cifra esatta te la dà il commercialista.`) : '');
    } else if (parte === 'inps') {
      const std = Math.round(fissoInps(F));
      h = pDomanda('kf-gestione', 'Come sei iscritto all’INPS?', 'I giardinieri di solito sono nella gestione Artigiani. Chi vende soprattutto merce, nei Commercianti.')
        + pScelte('gestione', [['artigiani', 'Artigiano'], ['commercianti', 'Commerciante']], F.inps.gestione);
      if (F.regime === 'forfettario') {
        h += pDomanda('kf-rid', 'Hai chiesto lo sconto del 35% sui contributi?', 'Chi è nel forfettario può chiedere all’INPS di pagare il 35% in meno di contributi. Si paga meno, ma la pensione sarà più bassa.')
          + pScelte('rid', [['si', 'Sì', 'paghi il 35% in meno'], ['no', 'No']], F.inps.riduzione ? 'si' : 'no')
          + pDomanda('kf-fisso', 'Quota fissa all’anno', `La paghi anche se guadagni poco, in 4 rate: 16 maggio, 20 agosto, 16 novembre e 16 febbraio. Nel ${anno} per gli ${R.nome.toLowerCase()} è circa ${euro(std)}.`)
          + pCampo('Quanto paghi', `<span class="euro"><input type="text" id="kf-fisso" inputmode="decimal" min="0" step="1" value="${Math.round(F.inps.fisso)}"><em>€ all’anno</em></span>`)
          + (Math.round(F.inps.fisso) !== std ? pLink(`Usa ${euro(std)} (il valore ${anno})`, 'id="kf-fisso-std"') : '')
          + pDomanda('kf-modo', 'Le rate INPS anche nei costi fissi?')
          + pScelte('modo', [['rate', 'Sì', 'ti ricordo le scadenze'], ['accantona', 'No']], F.inps.modo);
      }
      h += pNota(`Sopra ${euro(R.minimo)} di reddito si aggiunge il ${String(R.sopra).replace('.', ',')}%. Valori INPS del ${anno}.`);
    } else if (parte === 'inail') {
      h = pDomanda('kf-inail', 'Quanto paghi di INAIL all’anno?', 'È l’assicurazione contro gli infortuni degli artigiani che lavorano con le mani. La cifra è nella lettera che l’INAIL manda a inizio anno (o te la dà il commercialista).')
        + pCampo('Quanto paghi', `<span class="euro"><input type="text" id="kf-inail" inputmode="decimal" min="0" step="1" placeholder="Da scrivere" value="${F.inail > 0 ? Math.round(F.inail) : ''}"><em>€ all’anno</em></span>`)
        + pDomanda('kf-inailmodo', 'Come lo paghi?', 'Tutto entro il 16 febbraio, oppure in 4 rate: 16 febbraio, 16 maggio, 20 agosto e 16 novembre (dalla seconda rata con pochi euro di interessi). Lo scegli quando paghi la prima volta.')
        + pScelte('inailModo', [['tutto', 'Tutto', '16 febbraio'], ['rate', 'In 4 rate', 'feb, mag, ago, nov']], F.inailModo)
        + pNota('Te lo ricordo nelle scadenze dei Conti e lo metto tra i costi fissi.');
    }
    el.innerHTML = `<div class="p-pagina">${h}</div>`;
    pAttiva(el, {
      ridisegna: disegnaCorrente,
      scegli: (k, v) => { if (!SCELTE_FISCO[k]) return; salvaFisco(F2 => SCELTE_FISCO[k](F2, v)); disegnaCorrente(); },
      piu: (k, d) => {
        if (k === 'coeff') salvaFisco(F2 => { F2.coeff = Math.min(86, Math.max(40, F2.coeff + d)); });
        else if (k === 'perc') salvaFisco(F2 => { F2.perc = Math.min(60, Math.max(5, F2.perc + d)); });
        disegnaCorrente();
      },
    });
    casellaEuro('kf-fisso', 50000, (F2, v) => { F2.inps.fisso = v; });
    casellaEuro('kf-scorso', 10000000, (F2, v) => { F2.incassatoScorso = v; }, true);
    casellaEuro('kf-inail', 50000, (F2, v) => { F2.inail = v || 0; }, true);
    if ($('kf-fisso-std')) $('kf-fisso-std').onclick = () => { salvaFisco(F2 => { F2.inps.fisso = fissoInps(F2); }); disegnaCorrente(); };
  };
}
const VOCE_FISCO = { id: 'fisco', nome: 'Regime', valore: valoreRegime, done: fiscoImpostato, corpo: corpoFisco('regime') };
const VOCI_FISCO = [
  VOCE_FISCO,
  { id: 'fisco-anni', nome: 'Da quanto hai la partita IVA', valore: () => fiscoAttivo().nuovo ? 'Meno di 5 anni' : 'Da più di 5', nascosta: () => fiscoAttivo().regime !== 'forfettario', corpo: corpoFisco('anni') },
  { id: 'fisco-scorso', nome: 'Incassato l’anno scorso', valore: () => fiscoAttivo().incassatoScorso > 0 ? euro(Math.round(fiscoAttivo().incassatoScorso)) : 'Se vuoi', corpo: corpoFisco('scorso') },
  { id: 'fisco-inps', nome: 'INPS', valore: () => `${euro(Math.round(fissoInpsAnno(fiscoAttivo())))} all’anno`, corpo: corpoFisco('inps') },
  { id: 'fisco-inail', nome: 'INAIL', valore: () => fiscoAttivo().inail > 0 ? `${euro(Math.round(fiscoAttivo().inail))}${fiscoAttivo().inailModo === 'rate' ? ' in 4 rate' : ' all’anno'}` : 'Da scrivere', corpo: corpoFisco('inail') },
];
VOCI_PROFILO.splice(1, 0, ...VOCI_FISCO);

// Dalla pagina Conti: apre il Profilo sulla voce "Tasse e contributi"
function apriFisco() {
  apriProfilo();
  apriPaginaProfilo('fisco');   // (18/12) apre la tendina Regime di Tasse e contributi
}
