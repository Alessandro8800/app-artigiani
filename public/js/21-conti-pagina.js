// ======== CONTI PER TUTTI: la pagina (6/12, decisa con Ale: prove/conti.html) ========
// In alto il numero grande ("Al 18 dicembre hai guadagnato"), con la barra verso il traguardo del mese.
// Sotto: Da incassare e Spese, quanto mettere da parte per tasse e INPS, lavori/ore/euro all'ora,
// il grafico mese per mese, le spese e i costi fissi. In fondo "Report avanzato ›" (apriReport).
// I calcoli stanno in 20-conti-calcoli.js; qui solo il disegno.

const MEDAGLIA_SVG = '<svg class="kc-medaglia" viewBox="0 0 48 48" aria-hidden="true"><path d="M16 4h16l-4 12h-8z" fill="#c98b16"/><circle cx="24" cy="29" r="14" fill="#f5b83d"/><circle cx="24" cy="29" r="10" fill="none" stroke="#fff3c4" stroke-width="2"/><path d="M24 22l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#fff3c4"/></svg>';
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
  // (1/1, scelta del titolare) "Lavori … · già incassati …" si leggeva "di questi lavori ne ho incassati…": i soldi entrati sono di TUTTI i lavori
  const conto = `Lavori ${kTipo === 'anno' ? 'dell’anno' : 'del mese'} ${euro(k.ricavi)}${k.costi || k.speseAtt ? ' meno le spese' : ''} · soldi entrati ${euro(arrotonda(incassatoTra(p.da, p.a < tra(0) ? p.a : tra(0))))}`;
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

// ---- Le tasse ----
// (19/12 sera, il titolare) Solo le tasse dell'anno (niente INPS, INAIL, scadenze): la cifra, lo scalino e,
// nel forfettario vicino agli 85.000 €, l'avviso del tetto. Senza regime la riga porta a La tua attività.
function htmlTasse(p) {
  const anno = p.inizio.getFullYear(), y = OGGI.getFullYear();
  if (anno > y) return '';
  const s = tasseAnno(anno);
  if (!(s.inc > 0)) return '';
  if (!fiscoImpostato()) return `<div class="kc-tasse kc-tasse-fuori"><button type="button" class="pr-riga" id="kc-fisco"><span class="pr-nome">Tasse</span><span class="pr-valore manca">Scegli il regime</span>${FRECCIA_FUORI}</button></div>`;
  // (19/12 sera, il titolare) solo da leggere: niente seconda pagina, niente esempi. Sotto la cifra la percentuale
  // su quello che incassi (e nell'ordinario lo scalino). Le spiegazioni stanno nella Guida.
  const tetto = anno === y ? avvisoTetto(s.inc) : '';
  const sotto = `circa il ${s.perc}% di quello che incassi${s.regime === 'ordinario' ? ` · scalino del ${s.scalino}` : ''}`;
  return `<div class="kc-tasse kc-tasse-anno">
    <div class="kc-tasse-su"><span class="kc-tasse-tx"><small class="kc-tasse-tit">Tasse del ${anno}</small><b>circa ${euro(s.tot)}</b><small class="kc-tasse-due">${sotto}</small></span></div>
    ${tetto ? `<p class="kc-tasse-tetto">${tetto}</p>` : ''}
  </div>`;
}

// ---- Lavori, ore, euro all'ora ----
// (16/12, scelta del titolare) "Ogni ora" è sempre il guadagno diviso le TUE ore (collaboratori e stipendi sono già tolti
// come costi). Il conto con le ore di chi era con te non sta più fisso sotto: è dentro la "i".
function infoOgniOra(k) {
  let t = 'Il guadagno diviso le tue ore: quanto ti rende ogni ora che lavori tu.\n\nSono già tolti i costi dei lavori (anche i collaboratori) e le spese dell’attività (anche gli stipendi). I lavori senza ore non contano.';
  // (19/12 sera, il titolare) nei Conti le ore di dipendenti e collaboratori non entrano mai: tolta anche la frase che le contava
  return t;
}
function htmlFatti(k) {
  // (21/12) Una casella senza valore non si mostra (prima c'era "—")
  // (16/12) Niente più ore finte: i lavori senza ore non contano nell'euro all'ora, e si dice quanti sono
  const c = '', senza = k.senzaOre || 0;
  const allOra = k.oreFatti ? Math.round(k.utileConOre / k.oreFatti) || 0 : null;   // (1/1) "|| 0": una piccola perdita dava "-0 € ogni ora"
  return `<div class="kc-fatti">
    <span><b>${k.fatti.length}</b>${k.fatti.length === 1 ? 'lavoro fatto' : 'lavori fatti'}</span>
    ${k.ore ? `<span>${c}<b>${fmtDurata(k.ore)}</b>di lavoro</span>` : ''}
    ${allOra != null && k.fatti.length ? `<span>${c}<b>${euro(allOra)}</b>ogni ora ${tastoInfo('Ogni ora', infoOgniOra(k))}</span>` : ''}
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
    return `<button type="button" class="kc-colonna${scelto ? ' si' : ''}${corso ? ' in-corso' : ''}" data-sp="${sp}"${futuro ? ' disabled' : ''} aria-label="${maiuscola(meseLungo(m.inizio))}: ${futuro ? 'non ancora' : euro(arrotonda(val[i]))}"><i style="height:${h}%"${futuro || !Math.round(val[i]) ? '' : ` data-v="${fmtNumero.format(Math.round(val[i]))}"`}></i><span>${maiuscola(fmtMeseCortoK.format(m.inizio)).replace('.', '')}</span></button>`;
  }).join('');
  return `<div class="kc-carta kc-grafico"><small>Guadagno, mese per mese</small><div class="kc-barre${kTipo === 'anno' ? ' dodici' : ''}">${barre}</div></div>`;
}

// ---- Spese e costi fissi ----
// (19/12 sera, il titolare) Le categorie dei costi fissi si scelgono in Profilo › Lavori e spese › Costi fissi: quante ne vuoi
const CAT_RIC_BASE = ['Mezzi', 'Ufficio', 'Personale', 'Altro'];
// (1/1, controllo generale) Leggere non crea più niente: finché nessuno le cambia, le categorie sono quelle di base e non si scrivono
// nei dati (prima nascevano solo aprendo il Profilo). Nascono davvero alla prima modifica: tieniCategorieFissi, da Profilo › Costi fissi.
const categorieFissi = () => datiAttivita.categorieFissi || [...CAT_RIC_BASE];
const fissiStelle = () => datiAttivita.fissiStelle || [];
function tieniCategorieFissi(elenco, stelle) {
  if (!datiAttivita.categorieFissi) datiAttivita.categorieFissi = elenco || [...CAT_RIC_BASE];
  if (!datiAttivita.fissiStelle) datiAttivita.fissiStelle = stelle || [];
}
const fissiPrincipali = () => { const t = categorieFissi(), s = fissiStelle().filter(n => t.includes(n)).slice(0, STELLE_MAX); return s.length ? s : t.slice(0, STELLE_MAX); };
let _krfCatTutte = false;
function apriMesiRic(ora, fatto) {
  let pop = $('krf-mesi-pop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'krf-mesi-pop'; pop.className = 'q-pop'; document.body.appendChild(pop); }
  const chiudi = () => { pop.hidden = true; };
  pop.innerHTML = `<div class="q-pop-box chiave-box mesi-box" role="dialog" aria-modal="true" aria-labelledby="krf-mesi-tit">
    <div class="chiave-testa"><strong id="krf-mesi-tit">Ogni quanto si paga?</strong><button type="button" class="chiudi" id="krf-mesi-x" aria-label="Chiudi">${iconaLinea('chiudi')}</button></div>
    <div class="mesi-griglia">${Array.from({ length: 12 }, (_, i) => i + 1).map(n => `<button type="button" class="mesi-casella${n === ora ? ' si' : ''}" data-n="${n}" aria-pressed="${n === ora}"><b>${n === 12 ? 1 : n}</b><small>${n === 1 ? 'mese' : n === 12 ? 'anno' : 'mesi'}</small></button>`).join('')}</div>
  </div>`;
  pop.hidden = false;
  pop.onclick = e => { if (e.target === pop) chiudi(); };
  $('krf-mesi-x').onclick = chiudi;
  pop.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { chiudi(); fatto(+b.dataset.n); }; });
}
function htmlFormRicorrente() {
  const f = _formRicorrente; if (!f) return '';
  return `<div class="k-ric-form">
    <button type="button" class="k-ric-torna" id="krf-torna">${iconaLinea('indietro')}Conti</button><h2 class="k-ric-titolo">${f.id ? 'Costo fisso' : 'Nuovo costo fisso'}</h2>
    <div><div class="k-ric-label">Categoria</div><div class="chips piccoli" id="krf-cat">${chipsConAltri(categorieFissi().includes(f.categoria) || !f.categoria ? categorieFissi() : [...categorieFissi(), f.categoria], fissiPrincipali(), f.categoria, _krfCatTutte, 'data-c', 'krf-cat-altri')}</div></div>
    <label class="k-ric-label" for="krf-nome">Nome</label>
    <input type="text" id="krf-nome" placeholder="Es. Assicurazione furgone" value="${sicuro(f.nome || '')}" autocomplete="off">
    <div><div class="k-ric-label">Quanto (€)</div><input type="text" id="krf-importo" placeholder="0" value="${f.importo > 0 ? f.importo : ''}" min="0" step="0.01" inputmode="decimal"></div>
    <div><div class="k-ric-label">Quando si paga</div><div class="chips piccoli" id="krf-freq">${[[1, 'Ogni mese'], [3, 'Ogni 3 mesi']].map(([n, t]) => `<button type="button" class="chip${f.ogniMesi === n ? ' attivo' : ''}" data-m="${n}">${t}</button>`).join('')}<button type="button" class="chip${f.ogniMesi !== 1 && f.ogniMesi !== 3 ? ' attivo' : ''}" id="krf-pers">${f.ogniMesi !== 1 && f.ogniMesi !== 3 ? maiuscola(testoOgni(f.ogniMesi)) : 'Personalizzato'}</button></div></div>
    <div><div class="k-ric-label">Prossima scadenza</div><input type="date" id="krf-data" aria-label="Prossima scadenza" value="${f.prossima || ''}"></div>
    <div class="k-ric-form-azioni">${f.id
      ? `<button type="button" class="k-ric-elimina" id="krf-elimina">${iconaLinea('cestino')}Elimina costo fisso <small>· tieni premuto</small></button><button type="button" class="secondario" id="krf-annulla" hidden>Chiudi</button>`
      : '<button type="button" class="secondario" id="krf-annulla" hidden>Annulla</button><button type="button" class="salva" id="krf-salva">Salva</button>'}</div>
  </div>`;
}
// (19/12 sera, il titolare) Nei Conti le spese sono 3 tendine: Spese dei lavori, Spese dell'attività, Costi fissi.
// Sotto, una barra dritta divisa nei 3 colori: si vede subito dove spendi di più.
// Lavori: ogni costo, 3 e poi Mostra altri. Attività e Costi fissi: le categorie col totale; tocchi una categoria → ogni spesa.
let contiAperta = null;   // 'lavori' | 'attivita' | 'fissi' | null
let kSpeseVista = null;   // dentro Attività o Costi fissi: 'att:<categoria>' | 'fis:<categoria>' | null
const tendinaConti = (id, nome, valore, dentro) => `<div class="pr-voce${contiAperta === id ? ' aperta' : ''}"><button type="button" class="pr-riga" data-kt="${id}" aria-expanded="${contiAperta === id}"><span class="pr-nome">${nome}</span><span class="pr-valore">${valore}</span>${FRECCIA_RIGA}</button>${contiAperta === id ? `<div class="pr-tendina kc-tendina">${dentro}</div>` : ''}</div>`;
const spesaDaFisso = sp => sp.fisso != null || speseRicorrenti.some(r => r.nome && r.nome === sp.nota);
function speseInTre(da, a) {
  const qui = spese.map(sp => ({ sp, v: spesaNel(sp, da, a) })).filter(x => x.v > 0).sort((x, y) => (y.sp.data || '').localeCompare(x.sp.data || ''));
  const lav = [];
  lavori.filter(l => l.fatto && !l.iniziale && !l.memo && l.data >= da && l.data <= a && costiDi(l) != null).forEach(l => {
    if (l.costi.generale > 0) lav.push({ l, nome: 'Costi del lavoro', v: l.costi.generale });
    (l.costi.voci || []).filter(v => !(v.tipo === 'Personale' && v.ore == null)).forEach(v => {
      const x = importoVoce(v); if (x > 0) lav.push({ l, nome: v.tipo === 'Personale' ? `${v.chi || 'Collaboratore'} · collaboratore` : (v.tipo || 'Costo'), v: x });
    });
  });
  lav.sort((x, y) => y.l.data.localeCompare(x.l.data));
  const att = qui.filter(x => !spesaDaFisso(x.sp)), fis = qui.filter(x => spesaDaFisso(x.sp));
  const tot = arr => arrotonda(arr.reduce((t, x) => t + x.v, 0));
  return { lav, att, fis, totLav: tot(lav), totAtt: tot(att), totFis: tot(fis), tutte: tot(lav) + tot(att) + tot(fis), n: lav.length + att.length + fis.length };
}
// Le categorie col loro totale e una barretta, dalla più cara
// (20/12, il titolare) La categoria aperta resta grande, con la freccia indietro sulla stessa riga; le altre spariscono e sotto ci sono le sue spese
function htmlCategorie(perCat, pref, dettaglio) {
  const el = Object.entries(perCat).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...el.map(x => x[1]));
  const apertaQui = el.some(([c]) => kSpeseVista === `${pref}:${c}`);
  return el.filter(([c]) => !apertaQui || kSpeseVista === `${pref}:${c}`).map(([c, t]) => {
    const aperta = kSpeseVista === `${pref}:${c}`;
    return `<div class="ks-cat-voce${aperta ? ' aperta' : ''}"><button type="button" class="ks-cat${aperta ? ' aperta' : ''}" data-ksv="${pref}:${sicuro(c)}" aria-expanded="${aperta}"${aperta ? ' aria-label="Torna alle categorie"' : ''}><span class="ks-cat-su">${aperta ? `<i class="ks-indietro">${iconaLinea('indietro')}</i>` : ''}<span>${sicuro(c)}</span><b>${euro(arrotonda(t))}</b>${aperta ? '' : FRECCIA_RIGA}</span><span class="ks-mini ks-mini-${pref}"><i style="width:${t > 0 ? Math.max(3, Math.round(t / max * 100)) : 0}%"></i></span></button>${aperta ? `<div class="ks-cat-dentro">${dettaglio(c)}</div>` : ''}</div>`;
  }).join('');
}
function htmlSpese(p) {
  // (19/12) Fino a oggi, come la casella "Spese" in alto: le cifre sono sempre uguali
  const S = speseInTre(p.da, p.a < tra(0) ? p.a : tra(0)), vista = kSpeseVista || '';
  const quando = kTipo === 'mese' ? 'questo mese' : 'quest’anno';
  const riga = ({ sp, v }) => `<button type="button" class="kc-sp-riga" data-s="${sp.id}"><span>${sicuro(sp.nota || sp.tipo)}<small>${descriviSpesa(sp)}</small></span><b>${euro(v)}</b></button>`;
  const rigaLav = ({ l, nome, v }) => `<button type="button" class="kc-sp-riga" data-lav="${l.id}"><span>${sicuro(maiuscola(nome))}<small>${sicuro(l.nome)} · ${dataBreve(l.data)}</small></span><b>${euro(v)}</b></button>`;
  const vuoto = t => `<p class="kc-vuoto">${t}</p>`;
  const nome = (k, t) => `<i class="ks-pallino ks-${k}"></i>${t}`;
  // 1. Spese dei lavori
  const dentroLav = (S.lav.length ? elencoEspandibile('ks-lav', S.lav.map(rigaLav), { visibili: 3 }) : vuoto(`Nessuna spesa sui lavori fatti ${quando}.`))
    + '<button type="button" class="kc-agg" id="k-nuova-spesa-lav">' + iconaLinea('piu') + 'Aggiungi una spesa di un lavoro</button>';
  // 2. Spese dell'attività
  let dentroAtt;
  {
    const per = {}; S.att.forEach(x => { per[x.sp.tipo] = (per[x.sp.tipo] || 0) + x.v; });
    const dettaglio = cat => { const q = S.att.filter(x => x.sp.tipo === cat); return q.length ? elencoEspandibile('ks-cat', q.map(riga), { visibili: 3 }) : vuoto('Nessuna.'); };
    dentroAtt = S.att.length ? htmlCategorie(per, 'att', dettaglio) : vuoto(`Nessuna spesa dell’attività ${quando}.`);
  }
  dentroAtt += '<button type="button" class="kc-agg" id="k-nuova-spesa">' + iconaLinea('piu') + 'Aggiungi una spesa dell’attività</button>';
  // 3. Costi fissi: le categorie col pagato del periodo; dentro, i costi fissi di quella categoria e i pagamenti
  const freq = r => testoOgni(mesiRic(r));
  const catDi = r => r.categoria || 'Altro';
  let dentroFis;
  {
    const dettaglio = cat => { const def = speseRicorrenti.filter(r => catDi(r) === cat), q = S.fis.filter(x => x.sp.tipo === cat);
    return def.map(r => `<button type="button" class="kc-sp-riga" data-rid="${sicuro(r.id)}"><span>${sicuro(r.nome)}<small>${freq(r)} · prossima ${dataBreve(r.prossima)}</small></span><b>${euro(r.importo)}</b></button>`).join('')
      + (q.length ? `<p class="ks-tit ks-tit-pagati">Pagati ${quando}</p>` + elencoEspandibile('ks-fis', q.map(riga), { visibili: 3 }) : '')
      + (!def.length && !q.length ? vuoto('Nessuno.') : ''); };
    const per = {}; speseRicorrenti.forEach(r => { per[catDi(r)] = per[catDi(r)] || 0; }); S.fis.forEach(x => { per[x.sp.tipo] = (per[x.sp.tipo] || 0) + x.v; });
    dentroFis = Object.keys(per).length ? htmlCategorie(per, 'fis', dettaglio)
      : vuoto('Quelli che tornano sempre uguali: assicurazione, telefono, abbonamenti. Li segni una volta e l’app ti avvisa alla scadenza: tocchi Pagata e finiscono nei Conti.');
  }
  dentroFis += _formRicorrente ? '' : '<button type="button" class="kc-agg" id="k-nuova-ricorrente">' + iconaLinea('piu') + 'Aggiungi un costo fisso</button>';
  const pc = v => S.tutte > 0 ? Math.max(v > 0 ? 2 : 0, Math.round(v / S.tutte * 100)) : 0;
  const nFissi = speseRicorrenti.length;
  return `<div class="kc-carta kc-spese" id="k-spese">
    ${htmlFormRicorrente()}
    <p class="ks-testa">${kTipo === 'mese' ? `Spese di ${meseLungo(p.inizio)}` : `Spese del ${p.nome}`}<b>${euro(S.tutte)}</b></p>
    ${tendinaConti('lavori', nome('lavori', 'Spese dei lavori'), S.lav.length ? `${euro(S.totLav)} · ${S.lav.length}` : 'nessuna', dentroLav)}
    ${tendinaConti('attivita', nome('attivita', 'Spese dell’attività'), S.att.length ? `${euro(S.totAtt)} · ${S.att.length}` : 'nessuna', dentroAtt)}
    ${tendinaConti('fissi', nome('fissi', 'Costi fissi'), S.fis.length ? `${euro(S.totFis)} · ${S.fis.length}` : nFissi ? `0 € · ${nFissi === 1 ? '1 costo' : nFissi + ' costi'}` : 'nessuno', dentroFis)}
  </div>`;
}

// ---- La pagina ----
// (12/12, scelta del titolare) Il report avanzato si apre dopo 10 lavori fatti con il prezzo: con meno
// i confronti ("il lavoro che rende di più all'ora") sono un caso, non un dato. Prima: un riquadro sfocato
// con quanto manca, che non si tocca. A 10 diventa il tasto normale, senza avvisi.
// (20/12, il titolare) Ora dopo 20 lavori fatti E un mese di app: con 10 lavori (una settimana) il Report diceva quasi solo
// "servono più lavori". Così arriva con un mese intero da raccontare, insieme al primo piano del mese.
const REPORT_DOPO = 20, REPORT_GIORNI = 30;
function lavoriPerReport() { return lavori.filter(l => l.fatto && !l.iniziale && !l.memo && l.prezzo != null).length; }
const reportDal = () => { const d = daIso(inizioUso()); d.setDate(d.getDate() + REPORT_GIORNI); return iso(d); };
const reportAperto = () => lavoriPerReport() >= REPORT_DOPO && reportDal() <= tra(0);
function htmlTastoReport() {
  // (31/12, il titolare) In prova: niente "si apre dopo 20 lavori". Il titolo al centro, un grafico sfocato e cosa c'è dentro.
  if (typeof pianoGratis === 'function' && pianoGratis()) return `<button type="button" class="kc-report-pro" data-piano-blocco="report"><b>Report avanzato</b>
    <span class="kc-rp-grafico"><span class="kc-rp-finto" aria-hidden="true"><span class="kc-rp-num"><strong>2.840 €</strong><em>guadagno del mese</em><em class="su">+12% sul mese prima</em></span><span class="kc-rp-col">${[['Lug', 61], ['Ago', 38], ['Set', 74], ['Ott', 66], ['Nov', 52], ['Dic', 88]].map(([m, h]) => `<span><i style="height:${h}%"></i><em>${m}</em></span>`).join('')}</span></span><span class="kc-rp-sopra"><span class="kc-rp-riga">${IC_LUCCHETTO}<span>Lo hai solo con Dimmelo Pro</span></span><small>Dove guadagni e dove perdi. E i consigli dell’assistente per il mese dopo.</small></span></span></button>`;
  if (reportAperto()) return `<button type="button" class="pr-riga kc-report-riga" id="kc-report"><span class="pr-nome">Report avanzato</span><span class="pr-valore"></span>${FRECCIA_FUORI}</button>`;
  const manca = REPORT_DOPO - lavoriPerReport();
  const riga = manca > 0 ? (manca === 1 ? 'Ne manca 1' : 'Ne mancano ' + manca) : 'Si apre il ' + fmtGiornoLungo.format(daIso(reportDal()));
  return `<div class="kc-report-chiuso" role="note"><div class="kc-rc-sotto" aria-hidden="true"><i style="width:70%"></i><i style="width:90%"></i><i style="width:55%"></i><i style="width:80%"></i></div>
    <div class="kc-rc-sopra"><b>Report avanzato</b><small>Si apre dopo ${REPORT_DOPO} lavori fatti e un mese di app</small><small>${riga}</small></div></div>`;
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
      <button type="button" class="kc-carta" id="kc-incassare"><small>Ti devono</small><span class="kc-num">${euro(totDevono)}</span><span class="kc-vai">${devono.length ? (devono.length === 1 ? '1 cliente' : devono.length + ' clienti') : 'Nessuno'}${iconaLinea('avanti')}</span></button>
      <button type="button" class="kc-carta" id="kc-spese-vai"><small>Spese</small><span class="kc-num">${euro(arrotonda(k.speseAtt + k.costi))}</span><span class="kc-vai">Vedi${iconaLinea('avanti')}</span></button>
    </div>
    ${htmlFatti(k)}
    ${htmlGrafico(p)}
    ${htmlTasse(p)}
    ${htmlSpese(p)}
    ${htmlTastoReport()}`;

  // (17/12 sera, prova prove/conti-tutto) L'alone in cima, come nella scheda del cliente
  $('vista-conti').dataset.luce = k.utile < 0 ? 'perdita' : $('k-corpo').querySelector('.kc-eroe.oro') ? 'oro' : 'base';
  $('kc-incassare').onclick = () => document.querySelector('.barra button[data-vista="clienti"]')?.click();
  $('kc-spese-vai').onclick = () => { disegnaConti(); setTimeout(() => $('k-spese')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); };
  if ($('kc-report')) $('kc-report').onclick = () => apriReport();
  if ($('kc-fisco')) $('kc-fisco').onclick = () => apriFisco();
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
    contiAperta = contiAperta === b.dataset.kt ? null : b.dataset.kt; kSpeseVista = null; disegnaConti();
    const r = $('k-corpo').querySelector(`[data-kt="${contiAperta}"]`);
    if (r) setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  }; });
  corpo.querySelectorAll('.kc-sp-riga[data-s]').forEach(b => { b.onclick = () => apriSpesa(spese.find(x => x.id === +b.dataset.s)); });
  corpo.querySelectorAll('.kc-sp-riga[data-lav]').forEach(b => { b.onclick = () => apriLavoro(+b.dataset.lav); });
  corpo.querySelectorAll('[data-ksv]').forEach(b => { b.onclick = () => { const v = b.dataset.ksv || null; kSpeseVista = kSpeseVista === v ? null : v; disegnaConti(); (v && kSpeseVista ? $('k-corpo').querySelector(`[data-ksv="${CSS.escape(v)}"]`) : $('k-corpo').querySelector(`[data-kt="${contiAperta}"]`))?.scrollIntoView({ block: 'start' }); }; });
  if ($('k-nuova-spesa-lav')) $('k-nuova-spesa-lav').onclick = () => { apriSpesa(null); spesaAggiorna(spesaBozza, { per: 'lavoro' }); disegnaSpesa(); };
  if ($('k-nuova-spesa')) $('k-nuova-spesa').onclick = () => apriSpesa(null);
  if ($('k-nuova-ricorrente')) $('k-nuova-ricorrente').onclick = () => {
    _krfCatTutte = false;   // dentro una categoria, il costo fisso nuovo parte da quella
    _formRicorrente = { nome: '', importo: '', frequenza: 'mensile', ogniMesi: 1, prossima: scadenzaDopo(1), categoria: (kSpeseVista || '').startsWith('fis:') ? kSpeseVista.slice(4) : fissiPrincipali()[0] || 'Altro' };
    disegnaConti(); scrollTo(0, 0);   // (12/12) senza tastiera da sola; (17/12) è una pagina: si parte dall'alto
  };
  corpo.querySelectorAll('.kc-sp-riga[data-rid]').forEach(b => {
    b.onclick = () => { const r = speseRicorrenti.find(x => x.id === b.dataset.rid); if (eStipendio(r)) return avvisa('Lo stipendio si cambia in Profilo › Chi lavora con te'); if (r) { _krfCatTutte = false; _formRicorrente = { ...r, ogniMesi: mesiRic(r) }; disegnaConti(); scrollTo(0, 0); } };   // (16/12)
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
    Object.assign(r, { nome, importo, frequenza: freqDaMesi(f.ogniMesi), ogniMesi: f.ogniMesi, prossima, categoria: f.categoria }); dbSalva();
    segnaSalvato(document.querySelector('.k-ric-form-azioni'));
  };
  scegli('krf-cat', 'c', 'categoria');
  // (19/12 sera, il titolare) Ogni mese / Ogni 3 mesi / Personalizzato: la finestrella coi 12 riquadri dei mesi
  const tieniCampi = fn => {
    const t = $('krf-nome').value, i = $('krf-importo').value, d = $('krf-data').value, f = _formRicorrente;
    if (!f.id && d !== f.prossima) f.dataAMano = true;
    fn();
    // costo fisso nuovo: se la data non l'hai cambiata tu, segue ogni quanto si paga
    const segue = !f.id && !f.dataAMano; if (segue) f.prossima = scadenzaDopo(f.ogniMesi);
    disegnaConti(); $('krf-nome').value = t; $('krf-importo').value = i; $('krf-data').value = segue ? f.prossima : d; applica();
  };
  $('krf-freq').querySelectorAll('[data-m]').forEach(b => { b.onclick = () => tieniCampi(() => { _formRicorrente.ogniMesi = +b.dataset.m; }); });
  $('krf-pers').onclick = () => apriMesiRic(_formRicorrente.ogniMesi, n => tieniCampi(() => { _formRicorrente.ogniMesi = n; }));
  if ($('krf-cat-altri')) $('krf-cat-altri').onclick = () => { _krfCatTutte = !_krfCatTutte; const t = $('krf-nome').value, i = $('krf-importo').value, d = $('krf-data').value; disegnaConti(); $('krf-nome').value = t; $('krf-importo').value = i; $('krf-data').value = d; };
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
    nuovaRicorrente({ nome, importo, frequenza: freqDaMesi(f.ogniMesi), ogniMesi: f.ogniMesi, prossima, categoria: f.categoria });
    tornaAiFissi();
  };
}

// ======== IL REPORT AVANZATO ========
function apriReport() {
  if (fermaReport()) return;   // (24/12) piano gratis: il tasto resta, ma apre il foglio "Passa a Pro"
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

const elencoNomi = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
// (20/12, prova prove/report-nuovo approvata) Il Report è un percorso: la risposta in cima, poi le tappe.
// Ogni tappa: titolo, bollino (Va bene / Da guardare / Da sistemare), una frase; grafici e numeri chiusi sotto "Vedi i numeri".
const _rqAperti = new Set();   // quali "Vedi i numeri" sono aperti (restano aperti ridisegnando)
let _rqAnno = null;            // l'anno guardato in "Il tuo anno"
const BOLLI = { ok: 'Va bene', occhio: 'Da guardare', male: 'Da sistemare' };
const rqTappa = (id, n, titolo, bollo, frase, numeri) => `<section class="rq-tappa" id="rq-${id}">
  <div class="rq-tappa-su">${n ? `<span class="rq-num">${n}</span>` : ''}<h4>${titolo}</h4>${bollo ? `<span class="rq-bollo ${bollo}">${BOLLI[bollo]}</span>` : ''}</div>
  ${frase ? `<p class="rq-frase">${frase}</p>` : ''}
  ${numeri ? `<button type="button" class="rq-apri" data-rq="${id}" aria-expanded="${_rqAperti.has(id)}">${_rqAperti.has(id) ? 'Nascondi i numeri' : 'Vedi i numeri'}${FRECCIA_RIGA}</button><div class="rq-numeri"${_rqAperti.has(id) ? '' : ' hidden'}>${numeri}</div>` : ''}
</section>`;
const rqNota = t => `<p class="rq-nota">${t}</p>`;
const rqBarra = (nome, sotto, v, max, cl, soglia) => `<div class="rq-barra"><span>${sicuro(nome)}${sotto ? `<small>${sotto}</small>` : ''}</span><span class="rq-tr"><i class="${cl || ''}" style="width:${Math.max(3, Math.round(v / max * 100))}%"></i>${soglia ? `<span class="rq-soglia" style="left:${Math.min(100, Math.round(soglia / max * 100))}%"></span>` : ''}</span><b>${euro(v)}</b></div>`;
const COL_SPESE = { lavori: 'var(--rq-g1)', attivita: 'var(--rq-g2)', fissi: 'var(--rq-g3)', tasse: 'var(--rosso)' };

function rqGuida(G) {
  return `<div class="rq-guida">
    <p class="rq-quando">${G.quando}</p>
    ${G.verdetto ? `<p class="rq-verdetto ${G.tono}">${G.verdetto}</p>` : ''}
    ${G.sotto ? `<p class="rq-sotto">${G.sotto}</p>` : ''}
    ${G.fai.length ? `<ul class="rq-fai">${G.fai.map((f, i) => `<li><i class="rq-n">${i + 1}</i><span>${f.t}</span>${f.vai ? `<button type="button" class="rq-vai" data-vai="${f.vai}">Vedi${iconaLinea('avanti')}</button>` : ''}</li>`).join('')}</ul>` : ''}
  </div>`;
}

function rqCento(M) {
  const C = centoEuro(M);
  if (!C) return rqTappa('cento', 1, 'Di ogni 100 € che fai', '', 'Quando fai dei lavori, qui vedi quanto resta a te.', '');
  const bollo = C.teSu100 >= 50 ? 'ok' : C.teSu100 >= 30 ? 'occhio' : 'male';
  const nomi = { lavori: 'Spese dei lavori', attivita: 'Spese dell’attività', fissi: 'Costi fissi', tasse: 'Tasse (circa)' };
  const parti = C.parti.filter(p => p.euro > 0 && (p.k !== 'tasse' || M.percTasse != null));
  // (28/12) Con pochi lavori e una spesa grossa i conti "su 100" davano numeri assurdi (1100 su 100): lì si dicono solo gli euro
  if (C.te < 0 || C.parti.some(p => p.su100 > 100)) {
    const righe = `<div class="rq-leg">${parti.map(p => `<i class="rq-p" style="background:${COL_SPESE[p.k]}"></i><span>${nomi[p.k]}</span><b>${euro(p.euro)}</b><small></small>`).join('')}</div>`;
    return rqTappa('cento', 1, 'Di ogni 100 € che fai', 'occhio', `In questo periodo hai speso più di quello che hai fatto: <b>${euro(-C.te)}</b> in meno. Con pochi lavori è normale: il conto "di ogni 100 €" torna quando ne fai altri.`, righe + rqNota(`Su ${euro(C.ricavi)} di lavori fatti.`));
  }
  const frase = `<b>${Math.max(0, C.teSu100)} €</b> restano a te.`;
  const pezzi = parti.filter(p => p.su100 > 0).map(p => `<i style="width:${p.su100}%;background:${COL_SPESE[p.k]}">${p.su100 >= 6 ? p.su100 : ''}</i>`).join('')
    + (C.teSu100 > 0 ? `<i class="te" style="width:${C.teSu100}%">${C.teSu100 >= 18 ? C.teSu100 + ' € a te' : C.teSu100}</i>` : '');
  const barra = `<div class="rq-cento" role="img" aria-label="Di ogni 100 euro: ${parti.map(p => p.su100 + ' ' + nomi[p.k]).join(', ')}, ${Math.max(0, C.teSu100)} a te">${pezzi}</div>`;
  const num = `<div class="rq-leg">${parti.map(p => `<i class="rq-p" style="background:${COL_SPESE[p.k]}"></i><span>${nomi[p.k]}</span><b>${euro(p.euro)}</b><small>${p.su100} su 100</small>`).join('')}
    <i class="rq-p te"></i><span><b>A te</b></span><b>${euro(C.te)}</b><small>${C.teSu100} su 100</small></div>`
    + rqNota(`Su ${euro(C.ricavi)} di lavori fatti.${M.percTasse == null ? ' Le tasse non ci sono: scegli il regime in Profilo › La tua attività.' : ''}`);
  return rqTappa('cento', 1, 'Di ogni 100 € che fai', bollo, frase + barra, num);
}

function rqGuadagni(M) {
  const R = M.R, L = R.lavoriOra, C = R.clientiOra;
  if (L.length < 2 && !C.length) return rqTappa('guadagni', 2, 'Dove guadagni', '', R.fatti.length ? 'Per confrontare i lavori servono almeno 2 lavori dello stesso tipo con le ore (tocca <b>Inizia</b> sul lavoro).' : 'Nessun lavoro fatto in questo mese.', '');
  let frase = '', bollo = '';
  if (L.length >= 2) {
    const top = L[0], ult = L[L.length - 1], r = ult.ora > 0 ? top.ora / ult.ora : 9;
    frase = r >= 1.8 ? `<b>${sicuro(top.nome)}</b> rende il doppio di <b>${sicuro(ult.nome.toLowerCase())}</b>.` : r >= 1.3 ? `<b>${sicuro(top.nome)}</b> rende più di <b>${sicuro(ult.nome.toLowerCase())}</b>.` : 'I tuoi lavori rendono più o meno uguale all’ora.';
  } else frase = `Il cliente che rende di più è <b>${sicuro(C[0].nome)}</b>: ${euro(C[0].ora)} all’ora.`;
  const sotto = R.tariffa ? [...L, ...C].some(x => x.ora < R.tariffa) : false;
  bollo = sotto ? 'occhio' : 'ok';
  const max = Math.max(1, R.tariffa || 0, ...L.map(x => x.ora), ...C.map(x => x.ora)) * 1.1;
  const cl = x => R.tariffa ? (x.ora >= R.tariffa * 1.2 ? 'su' : x.ora < R.tariffa ? 'giu' : '') : '';
  let num = '';
  if (L.length >= 2) num += rqNota('Quanto ti rende un’ora di lavoro') + L.slice(0, 6).map(x => rqBarra(x.nome, `${x.n} lavori · ${fmtDurata(x.ore)}`, x.ora, max, cl(x), R.tariffa)).join('');
  if (C.length) num += rqNota('I clienti, all’ora') + [...C.slice(0, 3), ...C.slice(3).slice(-2)].map(x => rqBarra(x.nome, '', x.ora, max, cl(x), R.tariffa)).join('');
  num += rqNota(`${R.tariffa ? `<span class="rq-lin"></span>la tua tariffa: ${euro(R.tariffa)} all’ora · ` : ''}contati solo i lavori con le ore (${R.fatti.filter(l => oreDelLavoro(l) != null).length} su ${R.fatti.length})`);
  return rqTappa('guadagni', 2, 'Dove guadagni', bollo, frase, num);
}

function rqSpendi(M) {
  const tot = M.S.tutte, r = M.k.ricavi;
  if (!tot) return rqTappa('spendi', 3, 'Dove spendi', 'ok', 'Nessuna spesa segnata in questo mese.', '');
  const s = M.salite[0], perc = r ? Math.round(tot / r * 100) : null;
  const frase = s ? `<b>${sicuro(maiuscola(s.nome.toLowerCase()))}</b> è salito ${delPerc(Math.round((s.ora - s.prima) / s.prima * 100))} rispetto a ${meseLungo(M.Q.inizio)}.`
    : perc != null && perc <= 100 ? `Le spese sono il <b>${perc}%</b> di quello che hai fatto.` : perc != null ? `Hai speso <b>${euro(tot)}</b>: più di quello che hai fatto (${euro(r)}).` : `Hai speso <b>${euro(tot)}</b>.`;
  const bollo = perc == null || perc > 100 ? 'occhio' : perc > 50 ? 'male' : s || perc > 35 ? 'occhio' : 'ok';
  const max = Math.max(1, ...M.gruppi.flatMap(g => g.voci.flatMap(v => [v.ora, v.prima])));
  const num = `<div class="rq-legenda"><span><i style="background:var(--rq-g1)"></i>${meseLungo(M.P.inizio)}</span><span><i style="background:var(--rq-g3)"></i>${meseLungo(M.Q.inizio)}</span></div>`
    + M.gruppi.filter(g => g.tot || g.voci.length).map(g => `<div class="rq-gruppo"><h6><i class="rq-p" style="background:${COL_SPESE[g.k]}"></i>${g.t}<b>${euro(g.tot)}</b></h6>`
      + g.voci.map(v => { const vz = variazione(v); return `<div class="rq-doppia"><span>${sicuro(v.nome)}</span><span class="rq-tt"><i class="ora" style="width:${Math.round(v.ora / max * 100)}%"></i><i class="prima" style="width:${Math.round(v.prima / max * 100)}%"></i></span><b>${euro(v.ora)}${vz ? `<small class="${vz.startsWith('+') ? 'su' : ''}">${vz}</small>` : ''}</b></div>`; }).join('')
      + (g.k === 'fissi' && M.copri ? rqNota(`Per coprire i costi fissi (${euro(M.fissiMese)} al mese) ti servono circa <b>${M.copri.n} ${sicuro(M.copri.lavoro.toLowerCase())}</b>.`) : '')
      + '</div>').join('');
  return rqTappa('spendi', 3, 'Dove spendi', bollo, frase, num);
}

function rqPuntare(M) {
  const R = M.R, L = R.lavoriOra.filter(x => x.n >= 3), C = R.clientiOra, t = R.tariffa;
  const piu = [], meno = [];
  if (L.length >= 2 && (!t || L[0].ora >= t)) piu.push(`<b>${sicuro(L[0].nome)}</b><small>${euro(L[0].ora)} all’ora${t ? `, ${euro(L[0].ora - t)} sopra la tua tariffa` : ''}</small>`);
  if (C.length >= 2 && (!t || C[0].ora >= t)) piu.push(`<b>${sicuro(C[0].nome)}</b><small>${euro(C[0].ora)} all’ora: chiedi se hanno altri lavori</small>`);
  const lb = L.length >= 2 ? L[L.length - 1] : null, cb = C.length >= 2 ? C[C.length - 1] : null;
  if (lb && (t ? lb.ora < t : lb.ora < L[0].ora / 1.5)) meno.push(`<b>${sicuro(lb.nome)}</b><small>${euro(lb.ora)} all’ora${t ? `, ${euro(t - lb.ora)} sotto la tua tariffa` : ''}</small>`);
  if (cb && (t ? cb.ora < t : cb.ora < C[0].ora / 1.5)) meno.push(`<b>${sicuro(cb.nome)}</b><small>${euro(cb.ora)} all’ora: la prossima volta chiedi di più</small>`);
  if (!piu.length && !meno.length) return rqTappa('puntare', 4, 'Su cosa puntare', '', 'Servono più lavori con le ore (almeno 3 dello stesso tipo) per dirti su cosa puntare.', '');
  const lista = (cl, ic, tit, voci) => voci.length ? `<div class="rq-${cl}"><h5><svg class="ic-linea" viewBox="0 0 24 24" aria-hidden="true"><path d="${ic === 'su' ? 'M12 19V5M5 12l7-7 7 7' : 'M12 5v14M5 12l7 7 7-7'}"/></svg>${tit}</h5>${voci.map(v => `<p>${v}</p>`).join('')}</div>` : '';
  return rqTappa('puntare', 4, 'Su cosa puntare', '', `<div class="rq-liste">${lista('piu', 'su', 'Fanne di più', piu)}${lista('meno', 'giu', 'Alza il prezzo o rivedi i tempi', meno)}</div>`, '');
}

function rqOcchio(M) {
  const F = M.fermi;
  const frase = F.oltre2 > 0 ? `<b>${euro(F.oltre2)}</b> fermi da più di 2 mesi.` : F.tot > 0 ? `Ti devono <b>${euro(F.tot)}</b>, nessun soldo fermo da più di 2 mesi.` : 'Nessuno ti deve soldi.';
  const bollo = F.oltre2 > 0 ? 'male' : F.fasce[1].euro > 0 || M.prevVecchi ? 'occhio' : 'ok';
  if (!F.tot && !M.prevVecchi) return rqTappa('occhio', 5, 'Da tenere d’occhio', bollo, frase, '');
  const col = ['var(--rq-g2)', 'var(--oro, #e3b341)', 'var(--rosso)', 'color-mix(in srgb, var(--rosso) 55%, #000)'];
  let num = F.tot ? `<div class="rq-fasce">${F.fasce.map((f, i) => i === 3 && !f.euro ? '' : `<i class="rq-p" style="background:${col[i]}"></i><span>${f.t}</span><small>${f.clienti === 1 ? '1 cliente' : f.clienti + ' clienti'}</small><b>${euro(f.euro)}</b>`).join('')}</div>` : '';
  if (F.peggiori.length) num += `<div class="rq-peggiori"><h6>${F.peggiori.length === 1 ? 'Chi ti fa aspettare di più' : `I ${F.peggiori.length} clienti che ti fanno aspettare di più`}</h6>${rqNota('Conta quanto ti devono e da quanto: 100 € fermi da 90 giorni pesano come 300 € da 30.')}`
    + F.peggiori.map((x, i) => { const tel = primoTel(datiCliente(x.nome).tel); return `<div class="rq-pegg"><i class="rq-n">${i + 1}</i><button type="button" class="rq-pegg-nome" data-n="${sicuro(x.nome)}">${sicuro(x.nome)}<small>${euro(x.dovuto)} da ${x.giorni} giorni</small></button>${tel ? `<a class="rq-pegg-tasto" href="tel:${cifreTel(tel)}">Chiama</a>` : `<button type="button" class="rq-pegg-tasto" data-n="${sicuro(x.nome)}">Apri</button>`}</div>`; }).join('') + '</div>';
  if (M.prevVecchi) num += rqNota(`E <b>${M.prevVecchi === 1 ? 'un preventivo aspetta' : M.prevVecchi + ' preventivi aspettano'}</b> risposta da più di 2 settimane: richiama.`);
  return rqTappa('occhio', 5, 'Da tenere d’occhio', bollo, frase, num);
}

function rqAnno() {
  if (!annoAperto()) {
    const dal = inizioUso(), giorni = Math.max(0, Math.round((OGGI - daIso(dal)) / 86400000)), apre = daIso(unAnnoDopo(dal));
    return rqTappa('anno', 6, 'Il tuo anno', '', `<div class="rq-chiuso"><div class="rq-dietro" aria-hidden="true">${[30, 42, 60, 78, 90, 85, 70, 55, 74, 66, 40, 25].map(h => `<i style="height:${h}%"></i>`).join('')}</div>
      <div class="rq-sopra"><b>Si apre dopo un anno di app</b><small>${giorni === 0 ? 'Hai cominciato oggi' : giorni === 1 ? 'Usi l’app da 1 giorno' : 'Usi l’app da ' + giorni + ' giorni'} · si apre il ${apre.getDate()} ${meseLungo(apre)} ${apre.getFullYear()}</small><span class="rq-barretta"><i style="width:${Math.min(100, Math.round(giorni / 365 * 100))}%"></i></span></div></div>`, '');
  }
  const primo = daIso(inizioUso()).getFullYear(), ultimo = OGGI.getFullYear();
  if (_rqAnno == null || _rqAnno > ultimo || _rqAnno < primo) _rqAnno = ultimo;
  const A = reportAnno(_rqAnno), N = A.numeri, Rc = A.record, Cu = A.curiosita, vP = A.annoPrima;
  const cf = (ora, prima, piu) => A.confronto && prima ? (() => { const d = ora - prima; return `<em class="${d >= 0 ? 'su' : 'giu'}">${d >= 0 ? '+' : '−'}${piu === '%' ? Math.round(Math.abs(d) / Math.abs(prima) * 100) + '%' : Math.abs(d)} sul ${vP}</em>`; })() : '';
  const riq = (grande, sotto, extra = '', cl = '') => `<div class="rq-riq ${cl}"><b class="${/^[0-9.,−\-+ €h]+$/.test(String(grande)) ? '' : 'testo'}">${grande}</b><span>${sotto}</span>${extra}</div>`;
  const nomeM = i => maiuscola(new Date(A.anno, i, 1).toLocaleDateString('it-IT', { month: 'long' }));
  const numeri = [
    riq(N.lavori, 'lavori fatti', cf(N.lavori, N.lavoriP)),
    riq(N.clienti, N.nuovi ? `clienti, di cui ${N.nuovi} nuov${N.nuovi === 1 ? 'o' : 'i'}` : 'clienti'),
    N.ore ? riq(N.ore + ' h', `di lavoro, cioè ${N.giornate} giornate da 8 ore`) : '',
    riq(N.giorni, 'giorni lavorati'),
    riq(euro(N.ricavi), 'di lavori fatti', cf(N.ricavi, N.ricaviP, '%')),
    riq(euro(N.perTe), N.tasse ? 'rimasti a te, dopo spese e tasse' : 'guadagnati, dopo le spese', cf(N.perTe, N.perTeP, '%')),
  ].join('');
  const record = [
    Rc.mese ? riq(nomeM(Rc.mese.i), `il mese migliore: ${euro(Rc.mese.euro)} di guadagno`, '', 'oro') : '',
    Rc.giorno ? riq(`${daIso(Rc.giorno.data).getDate()} ${meseLungo(daIso(Rc.giorno.data))}`, `il giorno che hai fatto di più: ${euro(Rc.giorno.euro)}`, '', 'oro') : '',
    Rc.cliente ? riq(sicuro(Rc.cliente.nome), `il cliente che ti ha dato di più: ${euro(Rc.cliente.euro)}`) : '',
    Rc.clienteOra ? riq(sicuro(Rc.clienteOra.nome), `il cliente che rende di più all’ora: ${euro(Rc.clienteOra.ora)}`) : '',
    Rc.fedele ? riq(sicuro(Rc.fedele.nome), `il cliente più fedele: ${Rc.fedele.n} lavori`) : '',
    Rc.tipo ? riq(sicuro(Rc.tipo.nome), `il lavoro fatto più volte: ${Rc.tipo.n}`) : '',
    Rc.lavoro ? riq(euro(Rc.lavoro.euro), `il lavoro più pagato: ${sicuro([Rc.lavoro.cosa.toLowerCase(), Rc.lavoro.nome].filter(Boolean).join(', '))}`) : '',
    Rc.spesa ? riq(euro(Rc.spesa.euro), `la spesa più alta: ${sicuro(Rc.spesa.nome.toLowerCase())}`) : '',
  ].join('');
  const curiosita = [
    Cu.media != null ? riq(euro(Cu.media), 'vale in media un tuo lavoro') : '',
    Cu.attesaMedia != null ? riq(`${Cu.attesaMedia} giorni`, 'in media per essere pagato') : '',
    Cu.entro30 != null ? riq(`${Cu.entro30} su 10`, 'lavori pagati entro un mese') : '',
    Cu.giornoSett ? riq(Cu.giornoSett, 'il giorno in cui lavori di più') : '',
    Cu.prev ? riq(`${Cu.prev.si} su ${Cu.prev.tot}`, 'preventivi accettati') : '',
  ].join('');
  const max = Math.max(1, ...A.mesi.map(m => m.utile));
  const grafico = `<div class="rq-colonne">${A.mesi.map(m => `<div class="${A.deboli.includes(m.i) ? 'debole' : ''}${m.futuro ? ' futuro' : ''}"><span>${m.futuro || !m.lavori ? '' : (Math.abs(m.utile) >= 1000 ? (m.utile / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + 'k' : Math.round(m.utile))}</span><i style="height:${m.futuro ? 0 : Math.max(2, Math.round(Math.max(0, m.utile) / max * 100))}%"></i></div>`).join('')}
    ${A.media > 0 ? `<span class="rq-media" style="bottom:${Math.round(A.media / max * 100)}%"></span>` : ''}</div>
    <div class="rq-mesi">${'GFMAMGLASOND'.split('').map(c => `<span>${c}</span>`).join('')}</div>`
    + (A.media > 0 ? rqNota(`<span class="rq-lin"></span>un tuo mese normale: ${euro(A.media)} di guadagno`) : '')
    + (A.daParte > 0 ? rqNota(`${A.deboli.length === 1 ? 'Mese debole' : 'Mesi deboli'}: <b>${sicuro(maiuscola(elencoNomi(A.deboli.map(i => nomeM(i).toLowerCase()))))}</b>. Metti da parte circa <b>${euro(A.daParte)}</b> prima, per arrivarci tranquillo.`) : '');
  const frecce = `<div class="rq-anno-cima"><button type="button" data-rqanno="-1" aria-label="Anno prima"${_rqAnno <= primo ? ' disabled' : ''}>‹</button>${A.anno}<button type="button" data-rqanno="1" aria-label="Anno dopo"${_rqAnno >= ultimo ? ' disabled' : ''}>›</button></div>`;
  const frase = `${A.aperto ? 'Fino a oggi: ' : ''}${N.tasse ? 'ti sono rimasti' : 'hai guadagnato'} <b>${euro(N.perTe)}</b>${A.confronto && N.perTeP ? `, ${N.perTe >= N.perTeP ? '+' : '−'}${Math.round(Math.abs(N.perTe - N.perTeP) / Math.abs(N.perTeP) * 100)}% sul ${vP}` : ''}.`;
  return rqTappa('anno', 6, 'Il tuo anno', '', frecce + `<p class="rq-frase rq-centro">${frase}</p>`
    + `<p class="rq-gruppo-anno">L’anno in numeri</p><div class="rq-riquadri">${numeri}</div>`
    + (record ? `<p class="rq-gruppo-anno">I record</p><div class="rq-riquadri">${record}</div>` : '')
    + (curiosita ? `<p class="rq-gruppo-anno">Le curiosità</p><div class="rq-riquadri">${curiosita}</div>` : '')
    + `<p class="rq-gruppo-anno">Mese per mese</p>${grafico}`, '');
}

function disegnaReport() {
  const pop = $('report-pop'); if (!pop) return;
  // Il mese è quello che guardi nella pagina Conti (se guardi un anno, il mese in corso)
  const M = reportMese(kTipo === 'mese' ? kSpost : 0);
  pop.innerHTML = `<div class="rp-dentro">
    <div class="rp-cima"><button type="button" class="freccia" id="rp-chiudi" aria-label="Indietro">${iconaLinea('indietro')}</button><h3>Report avanzato</h3></div>
    ${rqGuida(guidaReport(M))}
    ${typeof rqPiano === 'function' ? rqPiano(M) : ''}
    ${rqCento(M)}${rqGuadagni(M)}${rqSpendi(M)}${rqPuntare(M)}${rqOcchio(M)}${rqAnno()}
  </div>`;
  $('rp-chiudi').onclick = chiudiReport;
  pop.querySelectorAll('[data-n]').forEach(b => { if (b.tagName === 'BUTTON') b.onclick = () => { chiudiReport(); apriScheda(b.dataset.n); }; });
  pop.querySelectorAll('[data-rq]').forEach(b => b.onclick = () => {
    const id = b.dataset.rq, si = !_rqAperti.has(id); si ? _rqAperti.add(id) : _rqAperti.delete(id);
    b.setAttribute('aria-expanded', si); b.firstChild.textContent = si ? 'Nascondi i numeri' : 'Vedi i numeri'; b.nextElementSibling.hidden = !si;
  });
  pop.querySelectorAll('[data-vai]').forEach(b => b.onclick = () => {
    const id = b.dataset.vai, t = $('rq-' + id); if (!t) return;
    if (!_rqAperti.has(id)) t.querySelector('.rq-apri')?.click();
    t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (typeof collegaPiano === 'function') collegaPiano(pop, M);
  pop.querySelectorAll('[data-rqanno]').forEach(b => b.onclick = () => { _rqAnno += +b.dataset.rqanno; const y = pop.scrollTop; disegnaReport(); pop.scrollTop = y; });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('report-pop') && !$('report-pop').hidden) chiudiReport(); });

// ======== IL REGIME (19/12 sera, il titolare: in Profilo › La tua attività, sopra l'IVA dei preventivi) ========
// Le risposte stanno in datiAttivita.fisco: regime ('forfettario', 'ordinario', 'nonso') e, nel forfettario, nuovo (5%).
function salvaFisco(cambia) {
  const F = fiscoAttivo();
  cambia(F);
  datiAttivita.fisco = F; dbSalva();
}
// Il regime comanda anche l'IVA dei preventivi: forfettario = senza IVA; passando all'ordinario, se era "Nessuna" diventa 22%
function ivaDalRegime(regime) {
  if (regime === 'forfettario') { datiAttivita.iva = [0]; datiAttivita.ivaScelta = true; }
  else if (regime === 'ordinario' && !ivaArray().some(x => x > 0)) { datiAttivita.iva = [22]; datiAttivita.ivaScelta = true; }
}

// Dalla pagina Conti: apre il Profilo su La tua attività, dove sta il regime
function apriFisco() {
  apriProfilo();
  apriPaginaProfilo('dati-attivita');   // (19/12 sera) il regime sta in La tua attività
}
