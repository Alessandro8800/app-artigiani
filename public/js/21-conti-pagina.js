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
// (19/12 sera, il titolare) Le categorie dei costi fissi si scelgono in Profilo › Lavori e spese › Costi fissi: quante ne vuoi
const CAT_RIC_BASE = ['Mezzi', 'Ufficio', 'Personale', 'Altro'];
const categorieFissi = () => datiAttivita.categorieFissi || (datiAttivita.categorieFissi = [...CAT_RIC_BASE]);
const fissiStelle = () => datiAttivita.fissiStelle || (datiAttivita.fissiStelle = []);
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
    + '<button type="button" class="kc-agg" id="k-nuova-spesa-lav">+ Aggiungi una spesa di un lavoro</button>';
  // 2. Spese dell'attività
  let dentroAtt;
  {
    const per = {}; S.att.forEach(x => { per[x.sp.tipo] = (per[x.sp.tipo] || 0) + x.v; });
    const dettaglio = cat => { const q = S.att.filter(x => x.sp.tipo === cat); return q.length ? elencoEspandibile('ks-cat', q.map(riga), { visibili: 3 }) : vuoto('Nessuna.'); };
    dentroAtt = S.att.length ? htmlCategorie(per, 'att', dettaglio) : vuoto(`Nessuna spesa dell’attività ${quando}.`);
  }
  dentroAtt += '<button type="button" class="kc-agg" id="k-nuova-spesa">+ Aggiungi una spesa dell’attività</button>';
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
      : vuoto('Quelli che tornano sempre uguali: assicurazione, telefono, abbonamenti. Li segni una volta, l’app li conta da sola e ti avvisa alla scadenza.');
  }
  dentroFis += _formRicorrente ? '' : '<button type="button" class="kc-agg" id="k-nuova-ricorrente">+ Aggiungi un costo fisso</button>';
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
      <button type="button" class="kc-carta" id="kc-spese-vai"><small>Spese</small><span class="kc-num">${euro(arrotonda(k.speseAtt + k.costi))}</span><span class="kc-vai">Vedi ›</span></button>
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

// (12/12, idea del titolare) Di ogni 100 € che incassi, quanti sono tuoi e quanti vanno in tasse (quest'anno)
// (19/12 sera) Solo le tasse: INPS e INAIL non si contano più
function rpCento() {
  const s = tasseAnno(OGGI.getFullYear());
  if (!(s.inc > 0) || s.perc == null) return '';
  const t = Math.min(100, Math.max(0, s.perc)), tuoi = 100 - t;
  const dettaglio = s.percIva > 0 ? `I ${t} € sono ${s.percTasse} € di tasse e ${s.percIva} € di IVA, che non è tua.` : `I ${t} € sono tasse.`;
  return rpSez(rpTesta('Di ogni 100 € che incassi')
    + `<p class="rp-verdetto"><b>${tuoi} €</b> restano a te.</p>`
    + `<div class="rp-cento" role="img" aria-label="${tuoi} euro tuoi, ${t} di tasse">${tuoi > 0 ? `<div class="rp-cento-tuoi" style="width:${tuoi}%">${tuoi} € tuoi</div>` : ''}${t > 0 ? `<div class="rp-cento-via" style="width:${t}%">${t} €</div>` : ''}</div>`
    + `<p class="rp-piano">${dettaglio} Contributi e assicurazioni, se li segni tra le spese, sono già tolti dal guadagno.</p>`
    + rpConsiglio(`Quando ti pagano, metti subito da parte <b>${t} € ogni 100 €</b> per le tasse.`));
}
// (20/12, il titolare) La barra delle tre parti (lavori, attività, costi fissi) sta qui, non più nei Conti
function rpTre(da, a) {
  const S = speseInTre(da, a); if (!S.tutte) return '';
  const pc = v => Math.max(v > 0 ? 2 : 0, Math.round(v / S.tutte * 100));
  const parti = [['lavori', 'Spese dei lavori', S.totLav], ['attivita', 'Spese dell’attività', S.totAtt], ['fissi', 'Costi fissi', S.totFis]];
  return `<div class="rp-tre"><div class="ks-barra" role="img" aria-label="${parti.map(([, n, t]) => n + ' ' + euro(t)).join(', ')}">${parti.filter(([, , t]) => t > 0).map(([k, , t]) => `<i class="ks-${k}" style="width:${pc(t)}%"></i>`).join('')}</div>
    ${parti.map(([k, n, t]) => `<div class="rp-tre-riga ks-nome-${k}"><i class="ks-pallino ks-${k}"></i><span>${n}</span><b>${euro(t)}</b></div>`).join('')}</div>`;
}
function rpSoldi(R, nomeOra, nomePrima, da, a) {
  let h = rpTesta('Dove vanno i soldi');
  const T = R.tipiSpesa.filter(x => x.ora || x.prima).slice(0, 5);
  if (!R.totSpese) return rpSez(h + rpTuttoOk(`Nessuna spesa segnata ${nomeOra === 'questo periodo' ? 'in questo periodo' : 'a ' + nomeOra}.`));
  const s = R.salita;
  // Prima la risposta (va bene o no), poi il dettaglio
  if (R.ricavi) {
    const perc = Math.round(R.totSpese / R.ricavi * 100);
    h += `<p class="rp-verdetto">Le spese sono il <b>${perc}%</b> di quello che hai fatto: <b>${perc <= 20 ? 'va bene' : perc <= 35 ? 'tienile d\'occhio' : 'sono tante'}</b>.</p>`;
  } else h += `<p class="rp-verdetto">La spesa più grande è <b>${sicuro(T[0].tipo.toLowerCase())}</b>: ${euro(T[0].ora)}.</p>`;
  h += rpTre(da, a);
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
    ${rpSoldi(R, nomeOra, nomePrima, da, a)}
    ${rpOcchio(R)}
  </div>`;
  segmenti($('rp-tipo'), { mese: questo ? 'Questo mese' : maiuscola(mese.nome), anno: 'Ultimi 12 mesi' }, _rpTipo, t => { _rpTipo = t; disegnaReport(); });
  $('rp-chiudi').onclick = chiudiReport;
  pop.querySelectorAll('[data-n]').forEach(b => { if (b.tagName === 'BUTTON') b.onclick = () => { chiudiReport(); apriScheda(b.dataset.n); }; });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('report-pop') && !$('report-pop').hidden) chiudiReport(); });

// ======== IL REGIME (19/12 sera, il titolare: in Profilo › La tua attività, sopra l'IVA dei preventivi) ========
// Le risposte stanno in datiAttivita.fisco: regime ('forfettario', 'ordinario', 'nonso') e, nel forfettario, nuovo (5%).
function salvaFisco(cambia) {
  const F = fiscoAttivo();
  cambia(F);
  datiAttivita.fisco = F; dbSalva();
}
const valoreRegime = () => {
  if (!fiscoImpostato()) return 'Non scelto';
  const F = fiscoAttivo();
  return F.regime === 'forfettario' ? `Forfettario · ${F.nuovo ? 5 : 15}%` : F.regime === 'ordinario' ? 'Ordinario' : 'Non scelto';
};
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
