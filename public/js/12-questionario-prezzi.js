// ======== QUESTIONARIO PREZZI (3/12) ========
// Una domanda per schermata. Serve all'assistente per fare preventivi con i TUOI prezzi.
// Due parti: come ragioni sui soldi (ora, minimo, viaggio, difficoltà, voci extra, regole), che vale per qualsiasi lavoro,
// e il listino dei lavori che fai (12 lavori comuni + quelli del Profilo + quelli che aggiungi tu).
// Alla fine una prova: 3 preventivi d'esempio calcolati con le risposte, per controllare che tornino.

// Come si può far pagare un lavoro
const Q_UNITA = {
  ora:      { scelta: "All'ora",    breve: "all'ora" },
  m2:       { scelta: 'Al m²',      breve: 'al m²' },
  metro:    { scelta: 'Al metro',   breve: 'al metro' },
  pezzo:    { scelta: 'A pezzo',    breve: 'a pezzo' },
  giornata: { scelta: 'A giornata', breve: 'a giornata' },
  corpo:    { scelta: 'Cifra fissa', breve: 'a corpo' },
};

// I 12 lavori più richiesti ai giardinieri, dal più probabile.
// misura: come si conta di solito; q: quanti nell'esempio; ore: quanto ci vuole di solito per l'esempio (da qui il prezzo di partenza).
const Q_LAVORI = [
  { id: 'erba',     nome: 'Taglio erba',           misura: 'm2',    q: 300,  ore: 1.5, scena: "Prato di 300 m², erba normale, niente ostacoli. Raccogli l'erba; lo smaltimento è a parte." },
  { id: 'siepi',    nome: 'Siepi',                 misura: 'metro', q: 20,   ore: 2.5, scena: 'Siepe di lauro lunga 20 metri, alta 1,5 m, tagliata dai due lati e in cima.' },
  { id: 'arbusti',  nome: 'Potatura arbusti',      misura: 'pezzo', q: 5,    ore: 1.5, pezzo: ['arbusto', 'arbusti'], scena: '5 arbusti medi (rose, pittosporo, lavanda), facili da raggiungere.' },
  { id: 'alberi',   nome: 'Potatura alberi',       misura: 'pezzo', q: 1,    ore: 3,   pezzo: ['albero', 'alberi'], scena: 'Un albero di 6 metri (es. un ciliegio), si lavora con la scala.' },
  { id: 'foglie',   nome: 'Foglie e pulizia',      misura: 'm2',    q: 500,  ore: 2,   scena: 'Giardino di 500 m² da pulire da foglie e rametti, a fine autunno.' },
  { id: 'erbacce',  nome: 'Erbacce e aiuole',      misura: 'm2',    q: 20,   ore: 1.5, scena: '20 m² di aiuole da liberare dalle erbacce a mano, con la zappetta.' },
  { id: 'piantare', nome: 'Piantare',              misura: 'pezzo', q: 10,   ore: 2,   pezzo: ['pianta', 'piante'], scena: '10 piante in vaso da 18 cm: buca, terriccio, acqua. Solo il lavoro, le piante sono a parte.' },
  { id: 'prato',    nome: 'Prato nuovo',           misura: 'm2',    q: 100,  ore: 6,   scena: '100 m² di prato nuovo: preparare il terreno, livellare, seminare, rullare.' },
  { id: 'concime',  nome: 'Concime e trattamenti', misura: 'm2',    q: 500,  ore: 1,   scena: 'Concimare o trattare 500 m² di prato. Solo il lavoro, il prodotto è a parte.' },
  { id: 'irrigaz',  nome: 'Irrigazione',           misura: 'pezzo', q: 4,    ore: 12,  pezzo: ['zona', 'zone'], scena: 'Impianto di un giardino di casa con 4 zone, terreno facile. Solo il lavoro, il materiale è a parte.' },
  { id: 'abbatt',   nome: 'Abbattimento',          misura: 'pezzo', q: 1,    ore: 5,   pezzo: ['albero', 'alberi'], scena: 'Un albero di 10 metri in campo aperto, tagliato a pezzi e accatastato sul posto.' },
  { id: 'incolti',  nome: 'Terreni incolti',       misura: 'm2',    q: 1000, ore: 5,   scena: '1000 m² di terreno con erba alta e rovi, col decespugliatore.' },
];
// Lavori che si trovano spesso nei "Lavori più comuni" del Profilo e non sono tra i 12
const Q_LAVORI_NOTI = {
  'vigneto':           { misura: 'pezzo', q: 100, ore: 4, pezzo: ['vite', 'viti'], scena: '100 viti a guyot, filare comodo, tralci lasciati a terra.' },
  'potatura vite':     { misura: 'pezzo', q: 100, ore: 4, pezzo: ['vite', 'viti'], scena: '100 viti a guyot, filare comodo, tralci lasciati a terra.' },
  'manutenzione verde':{ misura: 'ora',   q: 1,   ore: 1, scena: "Un'ora di manutenzione: un po' di tutto in un giardino di casa." },
};
// Nomi del Profilo che sono già uno dei 12
const Q_ALIAS = { 'taglio siepe': 'siepi', 'taglio siepi': 'siepi', 'siepe': 'siepi', 'potatura': 'arbusti', 'raccolta foglie': 'foglie', 'pulizia giardino': 'foglie', 'pulizia': 'foglie', 'taglio prato': 'erba', 'sfalcio': 'erba', 'diserbo': 'erbacce', 'piantumazione': 'piantare', 'semina prato': 'prato', 'trattamenti': 'concime', 'impianto irrigazione': 'irrigaz', 'abbattimento alberi': 'abbatt' };

// (9/12) Cosa fa alzare il prezzo: ogni situazione ha il suo aumento (0 = no). Prima c'era un solo "lavoro difficile" uguale per tutto;
// il fratello del titolare: "il prezzo cambia di molto in base a quanto è scomodo". Il cliente impegnativo si segna sulla sua scheda.
const Q_SCOMODO = [
  { k: 'pendenza',   nome: 'Terreno in pendenza',      sotto: '',                                              breve: 'in pendenza', base: 20 },
  { k: 'accesso',    nome: 'Si arriva male',           sotto: 'Furgone lontano, carriola, gradini',            breve: 'si arriva male', base: 20 },
  { k: 'altezza',    nome: 'Lavoro in alto',           sotto: 'Scala, trabattello, siepe oltre 2 m',           breve: 'in alto', base: 30 },
  { k: 'trascurato', nome: 'Erba alta o abbandonato',  sotto: 'Rovi, non tagliato da mesi',                    breve: 'trascurato', base: 50 },
  { k: 'ostacoli',   nome: 'Tanti ostacoli',           sotto: 'Vasi, giochi, aiuole da girare',                breve: 'con ostacoli', base: 10 },
  { k: 'urgente',    nome: 'Urgente o di sabato',      sotto: 'Entro un giorno o due, o nel fine settimana',   breve: 'urgente', base: 20 },
  { k: 'cliente',    nome: 'Cliente impegnativo',      sotto: 'Lo segni nella scheda del cliente. Sul preventivo non si vede.', breve: 'cliente impegnativo', base: 20 },
];
const Q_SCOMODO_SCELTE = [0, 10, 20, 30, 50];
const qScomodoBase = () => Object.fromEntries(Q_SCOMODO.map(s => [s.k, s.base]));
const qScomodoAttivi = d => Q_SCOMODO.filter(s => +(d.scomodo || {})[s.k] > 0);
// Cliente segnato come impegnativo (nella sua scheda: Modifica › Nei preventivi)
const clienteImpegnativo = nome => !!(nome && typeof prendiExtra === 'function' && prendiExtra(nome).impegnativo);

const Q_SCARTI = ['erba', 'siepi', 'arbusti', 'alberi', 'foglie', 'erbacce', 'abbatt', 'incolti'];   // lavori che fanno scarti verdi

const qArr5 = n => Math.max(5, Math.round(n / 5) * 5);
const qNum = v => fmtNumeroPrezzo(v);
function fmtNumeroPrezzo(v) { v = parseFloat(v) || 0; return Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toFixed(2).replace(/0$/, '').replace('.', ','); }
function qOre(h) {
  const min = Math.max(10, Math.round(h * 60 / 10) * 10);
  const o = Math.floor(min / 60), m = min % 60;
  if (!o) return `${m} minuti`;
  return `${o} ${o === 1 ? 'ora' : 'ore'}${m ? ` e ${m} minuti` : ''}`;
}

// ---------- dati ----------
// Valori di partenza (medie italiane, si cambiano tutti)
function qVuoto() {
  return {
    v: 2, ora: 38, minimo: 60,
    viaggio: { modo: 'lontano', km: 20, euroKm: 0.5, fisso: 15 },
    scelti: [], lavori: {},
    difficile: 50,   // vecchio (prima del 9/12): ora conta "scomodo"
    scomodo: qScomodoBase(),
    scarti: { si: true, euro: 35 }, materiali: { si: true, perc: 20 }, noleggio: { si: false }, aiutante: { si: false, euro: 25 },
    arrotonda: 0, sconto: { si: false, perc: 10 }, note: '',   // (4/12) arrotondare si sceglie: non è già acceso
  };
}
// Definizione di un lavoro (dei 12, noto o tuo)
function qDef(id, nome) {
  const base = Q_LAVORI.find(l => l.id === id);
  if (base) return base;
  const noto = Q_LAVORI_NOTI[normalizza(nome || '')];
  return noto ? { id, nome, ...noto } : { id, nome, misura: 'ora', q: 1, ore: 1, scena: '' };
}
// Il lavoro con il prezzo di partenza calcolato dalla tariffa oraria
function qLavoroNuovo(d, id, nome, tuo) {
  const def = qDef(id, nome);
  return { nome: nome || def.nome, unita: def.misura, q: def.q, prezzo: def.misura === 'ora' ? d.ora : qArr5(def.ore * d.ora), tuo: !!tuo, toccato: false };
}
// I lavori dei "Lavori più comuni" del Profilo: o sono uno dei 12, o diventano un lavoro in più
function qDalProfilo() {
  const fuori = [], dentro = [];
  (typeof LAVORI_COMUNI !== 'undefined' ? LAVORI_COMUNI : []).forEach(n => {
    const k = normalizza(n);
    const base = Q_LAVORI.find(l => normalizza(l.nome) === k) || Q_LAVORI.find(l => l.id === Q_ALIAS[k]);
    if (base) { if (!dentro.includes(base.id)) dentro.push(base.id); }
    else fuori.push(n);
  });
  return { dentro, fuori };
}
// Idea stabile per i lavori "fuori": p- + nome
const qIdProfilo = n => 'p-' + normalizza(n).replace(/[^a-z0-9]+/g, '-');

// Porta i dati vecchi (questionario a barre) nel formato nuovo, tenendo i numeri che si possono tenere
function prevDatiV2(d) {
  if (!d || typeof d !== 'object') return null;
  if (d.v === 2) { if (!d.scomodo) d.scomodo = qScomodoBase(); return d; }   // (9/12) chi aveva già risposto: aumenti di partenza
  const n = qVuoto();
  if (+d['tariffa-ora']) n.ora = +d['tariffa-ora'];
  if (+d.minimo) n.minimo = +d.minimo;
  if (typeof d.extra === 'string') n.note = d.extra;
  const { dentro, fuori } = qDalProfilo();
  n.scelti = [...dentro, ...fuori.map(qIdProfilo)];
  dentro.forEach(id => { n.lavori[id] = qLavoroNuovo(n, id); });
  fuori.forEach(nm => { n.lavori[qIdProfilo(nm)] = qLavoroNuovo(n, qIdProfilo(nm), nm); });
  if (+d['erba-ok'] && n.lavori.erba) { n.lavori.erba.prezzo = qArr5(+d['erba-ok'] * 3); n.lavori.erba.toccato = true; }        // era per 100 m²
  if (+d['siepe-ok'] && n.lavori.siepi) { n.lavori.siepi.prezzo = qArr5(+d['siepe-ok'] * 20); n.lavori.siepi.toccato = true; }   // era al metro
  if (d['siepe-smalto'] != null) n.scarti = { si: +d['siepe-smalto'] > 0, euro: +d['siepe-smalto'] || 35 };
  if (d.materiali != null) { const p = [0, 0, 15, 30, 20][+d.materiali] ?? 20; n.materiali = { si: p > 0, perc: p || 20 }; }
  if (d['costo-collab'] != null && +d.collaboratori === 1) n.aiutante = { si: true, euro: Math.round(+d['costo-collab'] * 1.7) };
  return n;
}

// Prezzo di un lavoro per una certa quantità (nell'unità scelta), senza extra
function qPrezzoPer(l, qta) { return l.unita === 'corpo' ? l.prezzo : l.prezzo / (l.q || 1) * qta; }

// Un preventivo d'esempio fatto solo con le risposte (serve per la prova finale e nei test)
function prevCalcolaEsempio(d, id, { qta, difficile = false, carichi = 0 } = {}) {
  const l = d.lavori[id]; if (!l) return null;
  // (4/12) Ogni voce in euro interi e il totale è la loro somma: prima "32 € + 19 €" faceva 50
  const righe = [];
  const base = Math.round(qPrezzoPer(l, qta ?? l.q));
  righe.push(['Lavoro', base]);
  // difficile: il nome di una situazione scomoda (es. 'pendenza'), oppure true = la prima che fa alzare il prezzo
  const sc = difficile === true ? qScomodoAttivi(d)[0] : Q_SCOMODO.find(s => s.k === difficile);
  const perc = sc ? +(d.scomodo || {})[sc.k] || 0 : 0;
  if (perc) righe.push([`${maiuscola(sc.breve)} +${perc}%`, Math.round(base * perc / 100)]);
  if (carichi && d.scarti?.si) righe.push([`${carichi} ${carichi === 1 ? 'carico' : 'carichi'} di scarti`, Math.round(carichi * d.scarti.euro)]);
  let tot = righe.reduce((s, r) => s + r[1], 0);
  if (tot < d.minimo) { righe.push([`Minimo ${d.minimo} €`, Math.round(d.minimo - tot)]); tot = righe.reduce((s, r) => s + r[1], 0); }
  // l'arrotondamento si fa sulla voce del lavoro, così le voci tornano sempre col totale
  if (d.arrotonda) { const giusto = Math.round(tot / d.arrotonda) * d.arrotonda; righe[0][1] += giusto - tot; tot = giusto; }
  return { totale: tot, righe };
}

// Le tre prove: tre lavori scelti, uno difficile, uno con gli scarti, uno piccolo (per vedere il minimo)
function qProve(d) {
  const ids = d.scelti.filter(id => d.lavori[id]);
  const fuori = ids.slice(0, 3);
  return fuori.map((id, i) => {
    const l = d.lavori[id], def = qDef(id, l.nome);
    const nomeUnita = (n) => l.unita === 'm2' ? `${n} m²` : l.unita === 'metro' ? `${n} metri` : l.unita === 'ora' ? `${n} ${n === 1 ? 'ora' : 'ore'}` : l.unita === 'giornata' ? `${n} ${n === 1 ? 'giornata' : 'giornate'}` : l.unita === 'pezzo' ? `${n} ${(def.pezzo || ['pezzo', 'pezzi'])[n === 1 ? 0 : 1]}` : '';
    let qta, difficile = false, carichi = 0, dove = '';
    if (i === 0) { qta = l.unita === 'corpo' ? 1 : Math.max(1, Math.round((l.q || 1) * 2.5)); const sc = qScomodoAttivi(d).find(s => s.k !== 'cliente'); if (sc) { difficile = sc.k; dove = ', ' + sc.breve; } }
    else if (i === 1) { qta = l.unita === 'corpo' ? 1 : Math.max(1, Math.round((l.q || 1) * 2)); carichi = Q_SCARTI.includes(id) ? 2 : 0; }
    else { qta = l.unita === 'corpo' ? 1 : Math.max(1, Math.round((l.q || 1) / 3)); }
    const r = prevCalcolaEsempio(d, id, { qta, difficile, carichi });
    return { id, titolo: `${l.nome}${nomeUnita(qta) ? ' · ' + nomeUnita(qta) : ''}${dove}`, ...r };
  });
}

// Le risposte scritte in italiano chiaro, per l'assistente
function prevDatiTesto(d) {
  d = prevDatiV2(d); if (!d) return '';
  const r = [];
  r.push(`Tariffa oraria: ${qNum(d.ora)} € l'ora (senza IVA). Minimo per uscire: ${qNum(d.minimo)} €: nessun preventivo sotto questa cifra.`);
  const sede = datiAttivita?.indirizzo ? ` da ${datiAttivita.indirizzo}` : '';
  r.push(d.viaggio.modo === 'mai' ? 'Viaggio: non lo fa mai pagare.'
    : d.viaggio.modo === 'fisso' ? `Viaggio: ${qNum(d.viaggio.fisso)} € fissi a ogni lavoro.`
    : `Viaggio: gratis entro ${d.viaggio.km} km${sede}; oltre, ${qNum(d.viaggio.euroKm)} € al km (andata e ritorno), solo se dal testo si capisce la distanza.`);
  const righe = d.scelti.filter(id => d.lavori[id]).map(id => {
    const l = d.lavori[id], def = qDef(id, l.nome);
    const pz = def.pezzo || ['pezzo', 'pezzi'];
    const quanto = l.unita === 'ora' ? `${qNum(l.prezzo)} € all'ora`
      : l.unita === 'giornata' ? `${qNum(l.prezzo)} € a giornata`
      : l.unita === 'corpo' ? `${qNum(l.prezzo)} € a corpo${def.scena ? ` (riferimento: ${def.scena})` : ''}`
      : l.unita === 'm2' ? `${qNum(l.prezzo)} € per ${l.q} m² (${qNum(l.prezzo / l.q)} € al m²)`
      : l.unita === 'metro' ? `${qNum(l.prezzo)} € per ${l.q} metri (${qNum(l.prezzo / l.q)} € al metro)`
      : `${qNum(l.prezzo)} € per ${l.q} ${pz[l.q === 1 ? 0 : 1]} (${qNum(l.prezzo / l.q)} € per ${pz[0]})`;
    const es = def.scena && l.unita !== 'corpo' && l.unita === def.misura ? ` Esempio di riferimento: ${def.scena}` : '';
    return `- ${l.nome}: ${quanto}.${es}`;
  });
  if (righe.length) r.push('Listino (prezzi per un lavoro normale, senza IVA):\n' + righe.join('\n'));
  const sc = qScomodoAttivi(d).filter(s => s.k !== 'cliente');
  r.push(sc.length
    ? `Lavoro scomodo: aumenti sul prezzo del lavoro, solo per le situazioni che ci sono davvero (dette nel testo): ${sc.map(s => `${s.nome.toLowerCase()}${s.sotto ? ` (${s.sotto.toLowerCase()})` : ''} +${d.scomodo[s.k]}%`).join('; ')}. Se ce n'è più d'una si sommano, al massimo +100%. L'aumento va dentro la voce del lavoro, non come voce a parte; nella descrizione puoi dire il perché (es. "terreno in pendenza").`
    : 'Lavoro scomodo: non aumenta il prezzo.');
  if (+d.scomodo?.cliente > 0) r.push(`Cliente impegnativo: +${d.scomodo.cliente}% sul lavoro, SOLO se più sotto c'è scritto che il cliente è impegnativo. Mettilo dentro la voce del lavoro e non scriverlo MAI nel preventivo (né nelle voci né nelle note): il cliente lo legge.`);
  r.push(d.scarti.si ? `Scarti verdi: li porta via lui, ${qNum(d.scarti.euro)} € a carico di furgone, voce a parte.` : 'Scarti verdi: non li porta via, restano al cliente (scrivilo nelle note).');
  r.push(d.materiali.si ? `Materiali (terra, piante, pali, prodotti): costo + ${d.materiali.perc}% di ricarico, voce a parte.` : 'Materiali: al costo, senza ricarico, voce a parte.');
  r.push(d.noleggio.si ? 'Noleggi (cestello, mezzi): li fa pagare al cliente, voce a parte.' : 'Noleggi: non ne usa; se un lavoro richiede un cestello o un mezzo, scrivilo nelle note.');
  const costo = typeof costoOrario !== 'undefined' ? ` (a lui costa ${costoOrario} € l'ora)` : '';
  r.push(d.aiutante.si ? `Aiutante: solo nei lavori grandi o pesanti, ${qNum(d.aiutante.euro)} € l'ora${costo}.` : 'Aiutante: lavora da solo.');
  if (d.arrotonda) r.push(`Arrotonda ogni voce a ${d.arrotonda} €.`);
  if (d.sconto.si) r.push(`Ai clienti fissi fa il ${d.sconto.perc}% di sconto, se il testo dice che è un cliente fisso.`);
  if (d.note) r.push(`Sue regole: ${d.note}`);
  return r.join('\n');
}

// ---------- profilo: i dati senza i quali non si fanno preventivi ----------
function prevProfiloMancante() {
  const m = [];
  if (!datiAttivita.nome) m.push('nome');
  if (!_valida.piva(datiAttivita.piva)) m.push('piva');
  if (!_valida.tel(datiAttivita.telefono)) m.push('telefono');
  if (!datiAttivita.indirizzo) m.push('indirizzo');
  // (19/12, collaudo) senza il regime niente preventivi: dal regime dipende se c'è l'IVA e la frase «esente IVA»
  { const r = typeof fiscoAttivo === 'function' ? fiscoAttivo().regime : ''; if (r !== 'forfettario' && r !== 'ordinario') m.push('regime'); }
  return m;
}
const qTitoloProfilo = n => n ? `Prima dei preventivi ${n === 1 ? 'manca una cosa' : `mancano ${n} cose`}` : 'I tuoi dati ci sono tutti';
// Prima di un preventivo: se mancano dati del Profilo si apre il controllo, e dopo si continua
function prevServeProfilo(poi) {
  if (!prevProfiloMancante().length) return false;
  _q = { ...(prevDatiV2(prevDati) || qVuoto()) };
  _qStato = { passi: ['profilo'], i: 0, soloProfilo: true, poi };
  apriFoglioQ();
  return true;
}

// ---------- il foglio ----------
let _q = null;        // risposte in lavorazione (copia: si salvano solo con "Salva")
let _qStato = null;   // { passi, i, soloProfilo, poi, daRiepilogo, daProva, giudizi }

function qPassi() {
  const p = [];
  if (prevProfiloMancante().length) p.push('profilo');
  p.push('ora', 'minimo', 'viaggio', 'lavori');
  _q.scelti.forEach(id => p.push('l:' + id));
  p.push('scomodo', 'extra', 'regole', 'prova');
  return p;
}

function apriPrevForm() {
  const gia = prevDatiV2(prevDati);
  _q = JSON.parse(JSON.stringify(gia || qVuoto()));
  if (!gia) {   // prima volta: già spuntati i lavori del Profilo
    const { dentro, fuori } = qDalProfilo();
    _q.scelti = [...dentro, ...fuori.map(qIdProfilo)];
    dentro.forEach(id => { _q.lavori[id] = qLavoroNuovo(_q, id); });
    fuori.forEach(n => { _q.lavori[qIdProfilo(n)] = qLavoroNuovo(_q, qIdProfilo(n), n); });
  }
  _qStato = { passi: qPassi(), i: 0, giudizi: {}, riepilogo: !!gia };
  if (gia) _qStato.i = -1;   // già compilato: si parte dal riepilogo, da cui si cambia una cosa sola
  apriFoglioQ();
}
function apriFoglioQ() {
  $('prev-form').hidden = false;
  document.body.classList.add('bloccato');
  disegnaQ();
}
function chiudiPrevForm() {
  chiudiPrevInfo();
  $('prev-form').hidden = true;
  document.body.classList.remove('bloccato');
  _qStato = null;
}

function qVai(i) { _qStato.i = i; disegnaQ(); $('prev-form-corpo').scrollTop = 0; }
function qAvanti() {
  const passo = _qStato.passi[_qStato.i];
  if (passo === 'profilo' && prevProfiloMancante().length) { avvisa('Completa i dati che mancano'); return; }
  if (_qStato.soloProfilo) { const poi = _qStato.poi; chiudiPrevForm(); avvisa('Dati salvati nel Profilo'); if (poi) poi(); return; }
  if (passo === 'lavori') {
    if (!_q.scelti.length) { avvisa('Scegli almeno un lavoro'); return; }
    _qStato.passi = qPassi();
    _qStato.i = _qStato.passi.indexOf('lavori');
  }
  if (_qStato.daProva && passo !== 'prova') { _qStato.daProva = false; qVai(_qStato.passi.indexOf('prova')); return; }
  if (_qStato.riepilogo && passo !== 'lavori') { qVai(-1); return; }
  if (_qStato.riepilogo && passo === 'lavori') {   // nel riepilogo: dopo i lavori si chiedono i prezzi solo dei lavori nuovi
    const nuovo = _q.scelti.find(id => !_q.lavori[id]?.toccato && !_qStato.visti?.includes(id));
    if (nuovo) { (_qStato.visti ||= []).push(nuovo); qVai(_qStato.passi.indexOf('l:' + nuovo)); return; }
    qVai(-1); return;
  }
  if (passo === 'prova' || _qStato.i >= _qStato.passi.length - 1) { salvaPrevForm(); return; }
  qVai(_qStato.i + 1);
}
function qIndietro() {
  if (_qStato.riepilogo) { qVai(-1); return; }
  if (_qStato.i > 0) qVai(_qStato.i - 1);
}
// "Non so": il valore di partenza va bene, si va avanti
function qNonSo() {
  const passo = _qStato.passi[_qStato.i], v = qVuoto();
  if (passo === 'ora') qSetOra(v.ora);
  else if (passo === 'minimo') _q.minimo = v.minimo;
  else if (passo?.startsWith('l:')) { const id = passo.slice(2), l = _q.lavori[id]; const n = qLavoroNuovo(_q, id, l.nome, l.tuo); _q.lavori[id] = { ...n, toccato: true }; }
  else if (passo === 'regole') { /* salta */ }
  qAvanti();
}
// Cambiando la tariffa oraria cambiano anche i prezzi di partenza dei lavori che non hai ancora toccato
function qSetOra(v) {
  _q.ora = v;
  Object.entries(_q.lavori).forEach(([id, l]) => {
    if (l.toccato) return;
    const n = qLavoroNuovo(_q, id, l.nome, l.tuo);
    if (l.unita === n.unita) l.prezzo = n.prezzo;
    else if (l.unita === 'ora') l.prezzo = v;
    else if (l.unita === 'giornata') l.prezzo = v * (typeof oreGiornata !== 'undefined' ? oreGiornata : 8);
  });
}

// Passo della cifra: più è grande, più salta
function qPassoCifra(v, fine) { if (fine) return v < 2 ? 0.05 : 0.5; return v < 20 ? 1 : v < 100 ? 5 : v < 500 ? 10 : 50; }
// Cifra con − e +, e il numero si può anche scrivere
function qCifra(chiave, val, sotto, fine) {
  return `<div class="q-cifra" data-k="${chiave}" data-fine="${fine ? 1 : ''}">
    <button type="button" class="q-meno" aria-label="Meno">−</button>
    <label class="q-val"><span><input inputmode="decimal" value="${qNum(val)}" aria-label="${sicuro(sotto)}"><b>${chiave.endsWith('perc') || chiave === 'difficile' ? '%' : chiave.endsWith('km') && !chiave.endsWith('euroKm') ? 'km' : '€'}</b></span><small>${sotto}</small></label>
    <button type="button" class="q-piu" aria-label="Più">+</button>
  </div>`;
}
function qLeggi(k) { return k.split('.').reduce((o, p) => o?.[p], _q); }
function qScrivi(k, v) {
  if (k === 'ora') { qSetOra(v); return; }
  const p = k.split('.'), ult = p.pop(); const o = p.reduce((o, x) => o[x], _q); o[ult] = v;
  if (p[0] === 'lavori') o.toccato = true;
}
const qSpunta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['ok'] + '</svg>';
// (19/12, prova prove/schermate-minori) righe con la spunta di Fatto, mai il cerchio vuoto
const qScelta = (attiva, testo, sotto, dati) => `<button type="button" class="q-scelta${attiva ? ' si' : ''}" ${dati} role="radio" aria-checked="${attiva}"><span>${testo}${sotto ? `<small>${sotto}</small>` : ''}</span>${CF_SEGNO.replace('class="cf-segno"', `class="cf-segno${attiva ? ' si' : ''}"`)}</button>`;
const qSpuntabile = (attiva, testo, sotto, dati) => `<button type="button" class="q-scelta q-check${attiva ? ' si' : ''}" ${dati} role="checkbox" aria-checked="${attiva}"><span>${testo}${sotto ? `<small>${sotto}</small>` : ''}</span>${CF_SEGNO.replace('class="cf-segno"', `class="cf-segno${attiva ? ' si' : ''}"`)}</button>`;

function qNomeUnita(l, def, n) {
  if (l.unita === 'm2') return `per ${n} m²`;
  if (l.unita === 'metro') return `per ${n} metri`;
  if (l.unita === 'pezzo') { const pz = def.pezzo || ['pezzo', 'pezzi']; return `per ${n} ${pz[n === 1 ? 0 : 1]}`; }
  if (l.unita === 'ora') return "all'ora";
  if (l.unita === 'giornata') return 'a giornata';
  return 'a corpo, tutto compreso';
}
function qScena(l, def) {
  if (l.unita === def.misura && def.scena) return def.scena;
  if (l.unita === 'ora') return "Un'ora di questo lavoro.";
  if (l.unita === 'giornata') return `Una giornata intera (${typeof oreGiornata !== 'undefined' ? oreGiornata : 8} ore).`;
  if (l.unita === 'corpo') return def.scena ? `${def.scena} Tutto compreso, cifra fissa.` : 'Il lavoro come lo fai di solito, tutto compreso.';
  if (l.unita === 'm2') return `${l.q} m² di questo lavoro, in condizioni normali.`;
  if (l.unita === 'metro') return `${l.q} metri di questo lavoro, in condizioni normali.`;
  return `${l.q} ${l.q === 1 ? 'pezzo' : 'pezzi'}, in condizioni normali.`;
}
// Quantità d'esempio quando si cambia unità
function qQuantitaPer(unita, def) {
  if (unita === def.misura) return def.q;
  return { m2: 100, metro: 10, pezzo: 1 }[unita] || 1;
}

function disegnaQ() {
  const s = _qStato, corpo = $('prev-form-corpo'), testa = $('prev-form-testa'), piede = $('prev-form-piede');
  const passo = s.passi[s.i];
  const X = `<button class="chiudi" onclick="chiudiPrevForm()" aria-label="Chiudi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['chiudi']}</svg></button>`;
  const indietro = `<button class="chiudi q-indietro" onclick="qIndietro()" aria-label="Indietro">${iconaLinea('indietro')}</button>`;

  // ---- riepilogo (questionario già fatto) ----
  if (s.i === -1) {
    testa.innerHTML = `<span></span><h2 id="prev-form-titolo" class="q-titolo-foglio">I tuoi prezzi</h2>${X}`;
    const lav = _q.scelti.filter(id => _q.lavori[id]);
    const v = _q.viaggio;
    const righe = [
      ['ora', "Un'ora del tuo lavoro", `${qNum(_q.ora)} €`],
      ['minimo', 'Minimo per uscire', `${qNum(_q.minimo)} €`],
      ['viaggio', 'Viaggio', v.modo === 'mai' ? 'Mai' : v.modo === 'fisso' ? `${qNum(v.fisso)} € fissi` : `Oltre ${v.km} km, ${qNum(v.euroKm)} €/km`],
      ['lavori', 'Lavori che fai', `${lav.length}`],
      ...lav.map(id => { const l = _q.lavori[id], def = qDef(id, l.nome); return ['l:' + id, l.nome, `${qNum(l.prezzo)} € ${qNomeUnita(l, def, l.q)}`, true]; }),
      ['scomodo', 'Cosa alza il prezzo', (n => n ? (n === 1 ? '1 situazione' : `${n} situazioni`) : 'Niente')(qScomodoAttivi(_q).length)],
      ['extra', 'Voci extra', [_q.scarti.si && 'scarti', _q.materiali.si && 'materiali', _q.noleggio.si && 'noleggi', _q.aiutante.si && 'aiutante'].filter(Boolean).join(', ') || 'Nessuna'],
      ['regole', 'Le tue regole', [_q.arrotonda && `arrotondo a ${_q.arrotonda} €`, _q.sconto.si && `sconto fissi ${_q.sconto.perc}%`, _q.note && 'note'].filter(Boolean).join(', ') || 'Nessuna'],
      ['prova', 'Prova con 3 esempi', ''],
    ];
    corpo.innerHTML = `<p class="q-sotto" style="margin-top:4px">Tocca quello che vuoi cambiare.</p>
      <div class="q-riepilogo">${righe.map(([p, t, val, rientra]) => `<button type="button" class="q-riga${rientra ? ' rientra' : ''}" data-p="${p}"><span>${sicuro(t)}</span><b>${sicuro(val)}</b>${iconaLinea('avanti')}</button>`).join('')}</div>`;
    corpo.querySelectorAll('.q-riga').forEach(b => { b.onclick = () => { s.passi = qPassi(); s.visti = []; qVai(s.passi.indexOf(b.dataset.p)); }; });
    piede.innerHTML = `<button class="salva" onclick="salvaPrevForm()">Salva</button>`;
    return;
  }

  // ---- testa con barra di avanzamento ----
  const contati = s.passi.filter(p => p !== 'profilo' && p !== 'prova');
  const n = contati.indexOf(passo) + 1;
  const mostraBarra = !s.soloProfilo && !s.riepilogo && passo !== 'profilo' && passo !== 'prova';
  testa.innerHTML = `${(s.i > 0 || s.riepilogo) && !s.soloProfilo ? indietro : '<span></span>'}
    ${mostraBarra ? `<span class="q-barra" aria-hidden="true"><i style="width:${Math.round(n / contati.length * 100)}%"></i></span><span class="q-quanti">${n}/${contati.length}</span>` : `<h2 id="prev-form-titolo" class="q-titolo-foglio">${passo === 'profilo' ? 'Prima di tutto' : passo === 'prova' ? 'La prova' : 'I tuoi prezzi'}</h2>`}
    ${X}`;

  const nonSo = ['ora', 'minimo'].includes(passo) || passo.startsWith('l:');
  const ultimo = passo === 'prova';
  const testoAvanti = s.soloProfilo ? 'Continua' : ultimo ? 'Salva i miei prezzi' : s.daProva ? 'Torna alla prova' : s.riepilogo ? 'Fatto' : 'Avanti';
  piede.innerHTML = `<div class="q-piede">${nonSo ? `<button class="q-nonso" onclick="qNonSo()">Non so</button>` : passo === 'regole' && !s.riepilogo ? `<button class="q-nonso" onclick="qAvanti()">Salta</button>` : ''}<button class="salva" onclick="qAvanti()">${testoAvanti}</button></div>`;

  let h = '';
  if (passo === 'profilo') {
    // (4/12) I campi da scrivere restano campi finché il foglio è aperto: niente ridisegno mentre scrivi
    // (prima la riga giusta diventava una spunta, i campi sotto salivano e il tocco dopo finiva nel posto sbagliato)
    const m = prevProfiloMancante();
    s.daCompilare ||= m.slice();
    const riga = (k, t, val, campo) => s.daCompilare.includes(k)
      ? `<div class="q-ck-riga manca${m.includes(k) ? '' : ' ok'}" data-riga="${k}"><span class="q-ck-campo"><span class="q-et">${t} <em>· serve</em></span>${campo}</span></div>`
      : `<div class="q-ck-riga">${CF_SEGNO.replace('class="cf-segno"', 'class="cf-segno si"')}<span><b>${t}</b><small>${sicuro(val)}</small></span></div>`;
    const iva = ivaArray();
    h = `<p class="q-sotto">Servono per scrivere il preventivo. Finiscono anche nel Profilo.</p>
      <div class="q-ck-lista">
        ${riga('nome', 'Nome attività', datiAttivita.nome, `<input class="imp-input" data-att="nome" value="${sicuro(datiAttivita.nome)}" placeholder="Es. Verde Rossi" autocapitalize="words">`)}
        ${riga('piva', 'Partita IVA', datiAttivita.piva, `<input class="imp-input" data-att="piva" value="${sicuro(datiAttivita.piva)}" placeholder="11 cifre" inputmode="numeric"><small class="q-controlla" hidden></small>`)}
        ${riga('telefono', 'Telefono', datiAttivita.telefono, `<input class="imp-input" data-att="telefono" type="tel" value="${sicuro(datiAttivita.telefono)}" placeholder="Es. 333 1234567"><small class="q-controlla" hidden></small>`)}
        ${riga('indirizzo', 'Indirizzo sede', datiAttivita.indirizzo, `<input class="imp-input" data-att="indirizzo" value="${sicuro(datiAttivita.indirizzo)}" placeholder="Es. Via Roma 12, Conegliano">`)}
        ${(() => {   // (19/12) il regime, e con l'ordinario l'IVA (anche il 4%), che parte da quella del Profilo
          const reg = typeof fiscoAttivo === 'function' ? fiscoAttivo().regime : '';
          const ivaOk = iva.filter(x => x > 0);
          const val = reg === 'forfettario' ? 'Forfettario · senza IVA' : `Ordinario · IVA ${ivaOk.length ? ivaOk.map(x => x + '%').join(', ') : '22%'}`;
          const bar = (attr, voci, su) => `<span class="q-iva segmenti" role="radiogroup">${voci.map(([k, t]) => `<button type="button" class="${su(k) ? 'attivo' : ''}" role="radio" aria-checked="${su(k)}" ${attr}="${k}">${t}</button>`).join('')}</span>`;
          return riga('regime', 'Regime', val, bar('data-regime', [['forfettario', 'Forfettario'], ['ordinario', 'Ordinario']], k => k === reg)
            + `<span class="q-iva-ord"${reg === 'ordinario' ? '' : ' hidden'}><span class="q-et">IVA sul preventivo</span>${bar('data-iva', [[4, '4%'], [10, '10%'], [22, '22%']], k => (ivaOk[0] || 22) === k)}</span>`
            + '<small>Se non sai, chiedi al commercialista. Lo trovi anche nel Profilo, in Tasse e contributi.</small>');
        })()}
      </div>`;
  } else if (passo === 'ora') {
    h = `<p class="q-domanda">Quanto vale un'ora del tuo lavoro?</p><p class="q-sotto">Quello che fai pagare al cliente, senza IVA.</p>
      ${qCifra('ora', _q.ora, "all'ora")}<p class="q-zona"><span>Di solito in Italia</span><b>25–50 €</b></p>`;
  } else if (passo === 'minimo') {
    h = `<p class="q-domanda">Sotto quale cifra non esci?</p><p class="q-sotto">Anche per 20 minuti di lavoro: c'è il viaggio, caricare, scaricare.</p>
      ${qCifra('minimo', _q.minimo, 'minimo per lavoro')}<p class="q-zona"><span>Di solito</span><b>40–100 €</b></p>`;
  } else if (passo === 'viaggio') {
    const v = _q.viaggio, da = datiAttivita.indirizzo ? `da ${sicuro(datiAttivita.indirizzo.split(',').pop().trim())}` : 'dalla tua sede';
    h = `<p class="q-domanda">Fai pagare il viaggio?</p>
      <div class="q-opzioni">
        ${qScelta(v.modo === 'mai', 'No, mai', '', 'data-viaggio="mai"')}
        ${qScelta(v.modo === 'lontano', 'Solo se è lontano', v.modo === 'lontano' ? '' : `Oltre ${v.km} km ${da}`, 'data-viaggio="lontano"')}
        ${v.modo === 'lontano' ? `<div class="q-dentro">${qCifra('viaggio.km', v.km, `gratis entro, ${da}`)}${qCifra('viaggio.euroKm', v.euroKm, 'al km, oltre', true)}</div>` : ''}
        ${qScelta(v.modo === 'fisso', 'Sempre una cifra fissa', '', 'data-viaggio="fisso"')}
        ${v.modo === 'fisso' ? `<div class="q-dentro">${qCifra('viaggio.fisso', v.fisso, 'a ogni lavoro')}</div>` : ''}
      </div>`;
  } else if (passo === 'lavori') {
    const { fuori } = qDalProfilo();
    const extra = [...new Set([...fuori.map(qIdProfilo), ...Object.keys(_q.lavori).filter(id => !Q_LAVORI.some(l => l.id === id))])];
    // (19/12) un elenco con la spunta di Fatto, al posto dei riquadri
    const chip = (id, nome, nota) => { const attiva = _q.scelti.includes(id); return `<button type="button" class="q-lav${attiva ? ' si' : ''}" data-lav="${id}" data-nome="${sicuro(nome)}" aria-pressed="${attiva}"><span>${sicuro(nome)}${nota ? `<small>${nota}</small>` : ''}</span>${CF_SEGNO.replace('class="cf-segno"', `class="cf-segno${attiva ? ' si' : ''}"`)}</button>`; };
    h = `<p class="q-domanda">Quali lavori fai?</p><p class="q-sotto">Tocca i tuoi: ti chiedo i prezzi solo di questi.</p>
      <div class="q-griglia">${Q_LAVORI.map(l => chip(l.id, l.nome)).join('')}
      ${extra.map(id => { const l = _q.lavori[id]; const nm = l?.nome || fuori.find(f => qIdProfilo(f) === id) || id; return chip(id, nm, l?.tuo ? 'tuo' : 'dal Profilo'); }).join('')}</div>
      <div class="q-nuovo" id="q-nuovo">${s.scrivendo
        ? `<input class="imp-input" id="q-nuovo-nome" placeholder="Es. Pulizia canali di scolo" autocomplete="off"><button type="button" class="salva" id="q-nuovo-ok">Aggiungi</button>`
        : `<button type="button" class="q-aggiungi" id="q-nuovo-apri">${iconaLinea('piu')}Un lavoro che non c'è</button>`}</div>`;
  } else if (passo.startsWith('l:')) {
    const id = passo.slice(2), l = _q.lavori[id], def = qDef(id, l.nome);
    const unita = l.tuo ? Object.keys(Q_UNITA) : [...new Set([def.misura, 'ora', 'corpo'])];
    const ore = l.unita === 'ora' ? 0 : l.unita === 'giornata' ? 0 : l.prezzo / (_q.ora || 1);
    h = `<p class="q-domanda">${sicuro(l.nome)}: ${l.tuo || unita.length > 3 ? 'come lo fai pagare?' : 'quanto chiedi?'}</p>
      <div class="q-unita">${unita.map(u => `<button type="button" class="chip${l.unita === u ? ' attivo' : ''}" data-unita="${u}">${Q_UNITA[u].scelta}</button>`).join('')}</div>
      <div class="q-scena"><b>Esempio</b>${sicuro(qScena(l, def))}</div>
      ${qCifra('lavori.' + id + '.prezzo', l.prezzo, qNomeUnita(l, def, l.q), l.prezzo < 5)}
      ${ore ? `<p class="q-zona"><span>Vuol dire</span><b>circa ${qOre(ore)} del tuo tempo</b></p>` : l.unita === 'giornata' ? `<p class="q-zona"><span>Su ${typeof oreGiornata !== 'undefined' ? oreGiornata : 8} ore sono</span><b>${qNum(Math.round(l.prezzo / (oreGiornata || 8)))} € l'ora</b></p>` : ''}
      ${l.tuo ? `<button type="button" class="q-togli" data-togli="${id}">Togli questo lavoro</button>` : ''}`;
  } else if (passo === 'scomodo') {
    h = `<p class="q-domanda">Cosa ti fa alzare il prezzo?</p><p class="q-sotto">Per ognuna, quanto aggiungi al lavoro. Nel preventivo conta solo quello che c'è davvero.</p>
      <div class="q-scomodi">${Q_SCOMODO.map(s => `<div class="q-sc">
        <p class="q-sc-nome">${sicuro(s.nome)}${s.sotto ? `<small>${sicuro(s.sotto)}</small>` : ''}</p>
        <div class="q-sc-scelte" role="radiogroup" aria-label="${sicuro(s.nome)}">${Q_SCOMODO_SCELTE.map(p => `<button type="button" class="${+_q.scomodo[s.k] === p ? 'si' : ''}" data-sc="${s.k}" data-perc="${p}" role="radio" aria-checked="${+_q.scomodo[s.k] === p}">${p ? `+${p}%` : 'No'}</button>`).join('')}</div>
      </div>`).join('')}</div>`;
  } else if (passo === 'extra') {
    const costo = typeof costoOrario !== 'undefined' ? costoOrario : 15;
    h = `<p class="q-domanda">Cosa aggiungi di solito?</p><p class="q-sotto">Le voci che nei preventivi si dimenticano.</p>
      <div class="q-opzioni">
        ${qSpuntabile(_q.scarti.si, 'Porto via gli scarti verdi', '', 'data-extra="scarti"')}
        ${_q.scarti.si ? `<div class="q-dentro">${qCifra('scarti.euro', _q.scarti.euro, 'a carico di furgone')}</div>` : ''}
        ${qSpuntabile(_q.materiali.si, 'Ricarico sui materiali', 'Terra, piante, pali, prodotti', 'data-extra="materiali"')}
        ${_q.materiali.si ? `<div class="q-dentro">${qCifra('materiali.perc', _q.materiali.perc, 'in più sul costo')}</div>` : ''}
        ${qSpuntabile(_q.noleggio.si, 'Noleggio cestello o mezzi', 'Lo fai pagare al cliente', 'data-extra="noleggio"')}
        ${qSpuntabile(_q.aiutante.si, 'Aiutante nei lavori grandi', `Ti costa ${costo} € l'ora (dal Profilo)`, 'data-extra="aiutante"')}
        ${_q.aiutante.si ? `<div class="q-dentro">${qCifra('aiutante.euro', _q.aiutante.euro, "lo fai pagare all'ora")}</div>` : ''}
      </div>`;
  } else if (passo === 'regole') {
    h = `<p class="q-domanda">Le tue regole</p><p class="q-sotto">Arrotondamenti, sconti, lavori che non fai. Facoltativo.</p>
      <div class="q-unita">
        <button type="button" class="chip${_q.arrotonda === 5 ? ' attivo' : ''}" data-arr="5">Arrotondo a 5 €</button>
        <button type="button" class="chip${_q.arrotonda === 10 ? ' attivo' : ''}" data-arr="10">Arrotondo a 10 €</button>
        <button type="button" class="chip${_q.sconto.si ? ' attivo' : ''}" data-sconto="1">Sconto ai clienti fissi</button>
      </div>
      ${_q.sconto.si ? `<div class="q-dentro" style="margin-top:12px">${qCifra('sconto.perc', _q.sconto.perc, 'di sconto')}</div>` : ''}
      <div class="q-nota"><textarea id="q-note" rows="4" placeholder="Es. ai condomini faccio il 10% in meno, gli ulivi grandi non li poto, non salgo oltre 4 metri">${sicuro(_q.note)}</textarea>
        <button type="button" class="q-mic" id="q-mic" aria-label="Detta con la voce">${typeof SVG_MIC !== 'undefined' ? SVG_MIC : ''}</button></div>`;
  } else if (passo === 'prova') {
    const prove = qProve(_q);
    h = `<p class="q-domanda">Con i tuoi prezzi verrebbe così</p><p class="q-sotto">Ti tornano? Se uno è sbagliato, tocca "Troppo poco" o "Troppo" e lo sistemi.</p>
      ${prove.map(p => `<div class="q-es"><div class="q-es-testa"><span>${sicuro(p.titolo)}</span><b>${euro(p.totale)}</b></div>
        <p class="q-es-conto">${p.righe.map(([t, v]) => `${sicuro(t)} ${euro(v)}`).join(' · ')}</p>
        <div class="q-giudizio">${[['poco', 'Troppo poco'], ['giusto', 'Giusto'], ['tanto', 'Troppo']].map(([k, t]) => `<button type="button" class="${s.giudizi?.[p.id] === k ? 'si' : ''}" data-giudica="${k}" data-id="${p.id}">${t}</button>`).join('')}</div></div>`).join('')}`;
  }
  corpo.innerHTML = h;
  qCollega(passo);
}

function qCollega(passo) {
  const corpo = $('prev-form-corpo'), s = _qStato;
  // cifre con − e +
  corpo.querySelectorAll('.q-cifra').forEach(c => {
    const k = c.dataset.k, fine = !!c.dataset.fine, inp = c.querySelector('input');
    const metti = v => { v = Math.max(0, Math.round(v * 100) / 100); qScrivi(k, v); disegnaQ(); };
    c.querySelector('.q-meno').onclick = () => { const v = +qLeggi(k) || 0; metti(v - qPassoCifra(v - 0.001, fine)); };
    c.querySelector('.q-piu').onclick = () => { const v = +qLeggi(k) || 0; metti(v + qPassoCifra(v, fine)); };
    inp.onchange = () => { const v = parseFloat(inp.value.replace(',', '.')); if (!isNaN(v)) metti(v); else disegnaQ(); };
    inp.onfocus = () => inp.select();
    // (9/12) la casella è larga quanto il numero: così numero e € stanno davvero al centro
    const misura = () => { inp.style.width = (Math.max(1, inp.value.length) + 0.1) + "ch"; };
    misura(); inp.oninput = misura;
  });
  if (passo === 'profilo') {
    // Si aggiorna solo la riga toccata (spunta o "!", e "Controlla…") e il titolo: i campi non si muovono
    const aggiornaRiga = (k, uscito) => {
      const r = corpo.querySelector(`[data-riga="${k}"]`); if (!r) return;
      const manca = prevProfiloMancante().includes(k);
      r.classList.toggle('ok', !manca);
      const c = r.querySelector('.q-controlla'), v = datiAttivita[k] || '';
      if (c) {
        const cifre = v.replace(/\D/g, '').length;
        // la partita IVA: appena supera le 11 cifre o ci sono lettere; il telefono: quando esci dal campo
        const mostra = manca && v && (uscito || (k === 'piva' && (cifre > 11 || /[^\d\s]/.test(v))));
        c.hidden = !mostra;
        c.textContent = k === 'piva' ? `Controlla: sono 11 cifre (ora ${cifre})` : 'Controlla: almeno 10 cifre';
      }
      const t = $('q-prof-titolo'); if (t) t.textContent = qTitoloProfilo(prevProfiloMancante().length);
    };
    corpo.querySelectorAll('[data-att]').forEach(i => {
      i.oninput = () => { datiAttivita[i.dataset.att] = i.value.trim(); aggiornaRiga(i.dataset.att, false); };
      i.onchange = () => { dbSalva(); aggiornaRiga(i.dataset.att, true); };
    });
    const segna = (sel, b) => corpo.querySelectorAll(sel).forEach(x => { x.classList.toggle('attivo', x === b); x.setAttribute('aria-checked', x === b); });
    corpo.querySelectorAll('[data-regime]').forEach(b => { b.onclick = () => {
      const v = b.dataset.regime;
      salvaFisco(F => SCELTE_FISCO.regime(F, v));   // come nel Profilo: il regime mette da solo l'IVA (forfettario = senza)
      segna('[data-regime]', b);
      const ord = corpo.querySelector('.q-iva-ord'); if (ord) ord.hidden = v !== 'ordinario';
      const k = ivaArray().find(x => x > 0) || 22; segna('[data-iva]', corpo.querySelector(`[data-iva="${k}"]`));
      aggiornaRiga('regime', true);
    }; });
    corpo.querySelectorAll('[data-iva]').forEach(b => { b.onclick = () => {
      datiAttivita.iva = [+b.dataset.iva]; datiAttivita.ivaScelta = true; dbSalva();
      segna('[data-iva]', b);
    }; });
  }
  corpo.querySelectorAll('[data-viaggio]').forEach(b => { b.onclick = () => { _q.viaggio.modo = b.dataset.viaggio; disegnaQ(); }; });
  corpo.querySelectorAll('[data-sc]').forEach(b => { b.onclick = () => {   // si cambia solo la riga toccata: la pagina non salta
    _q.scomodo[b.dataset.sc] = +b.dataset.perc;
    b.parentElement.querySelectorAll('button').forEach(x => { const si = x === b; x.classList.toggle('si', si); x.setAttribute('aria-checked', si); });
  }; });
  corpo.querySelectorAll('[data-extra]').forEach(b => { b.onclick = () => { const e = _q[b.dataset.extra]; e.si = !e.si; disegnaQ(); }; });
  corpo.querySelectorAll('[data-arr]').forEach(b => { b.onclick = () => { _q.arrotonda = _q.arrotonda === +b.dataset.arr ? 0 : +b.dataset.arr; disegnaQ(); }; });
  corpo.querySelectorAll('[data-sconto]').forEach(b => { b.onclick = () => { _q.sconto.si = !_q.sconto.si; disegnaQ(); }; });
  const note = $('q-note'); if (note) note.oninput = () => { _q.note = note.value; };
  const mic = $('q-mic'); if (mic) mic.onclick = () => qDetta(mic);
  // lavori
  corpo.querySelectorAll('[data-lav]').forEach(b => { b.onclick = () => {
    const id = b.dataset.lav;
    if (_q.scelti.includes(id)) _q.scelti = _q.scelti.filter(x => x !== id);
    else { _q.scelti.push(id); if (!_q.lavori[id]) _q.lavori[id] = qLavoroNuovo(_q, id, b.dataset.nome); }
    disegnaQ();
  }; });
  const apri = $('q-nuovo-apri'); if (apri) apri.onclick = () => { s.scrivendo = true; disegnaQ(); $('q-nuovo-nome')?.focus(); };
  const ok = $('q-nuovo-ok');
  if (ok) {
    const aggiungi = () => {
      const nome = maiuscola(($('q-nuovo-nome').value || '').trim());
      if (!nome) { s.scrivendo = false; disegnaQ(); return; }
      const gia = Q_LAVORI.find(l => normalizza(l.nome) === normalizza(nome));
      const id = gia ? gia.id : 'tuo-' + normalizza(nome).replace(/[^a-z0-9]+/g, '-');
      if (!_q.lavori[id]) _q.lavori[id] = qLavoroNuovo(_q, id, gia ? gia.nome : nome, !gia);
      if (!_q.scelti.includes(id)) _q.scelti.push(id);
      s.scrivendo = false; disegnaQ();
    };
    ok.onclick = aggiungi;
    $('q-nuovo-nome').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } };
  }
  // unità di un lavoro
  corpo.querySelectorAll('[data-unita]').forEach(b => { b.onclick = () => {
    const id = passo.slice(2), l = _q.lavori[id], def = qDef(id, l.nome), u = b.dataset.unita;
    if (u === l.unita) return;
    const totaleEsempio = qPrezzoPer(l, l.q);
    l.unita = u; l.q = qQuantitaPer(u, def); l.toccato = true;
    if (u === 'ora') l.prezzo = _q.ora;
    else if (u === 'giornata') l.prezzo = _q.ora * (typeof oreGiornata !== 'undefined' ? oreGiornata : 8);
    else if (u === 'corpo') l.prezzo = qArr5(totaleEsempio);
    else if (u === def.misura) l.prezzo = qArr5(def.ore * _q.ora);
    else l.prezzo = qArr5(_q.ora * ({ m2: 100 / 150, metro: 10 / 8, pezzo: 0.5 }[u] || 1));   // per un lavoro tuo: un punto di partenza a occhio
    disegnaQ();
  }; });
  corpo.querySelectorAll('[data-togli]').forEach(b => { b.onclick = () => {
    const id = b.dataset.togli; _q.scelti = _q.scelti.filter(x => x !== id); delete _q.lavori[id];
    s.passi = qPassi(); qVai(s.riepilogo ? -1 : s.passi.indexOf('lavori'));
  }; });
  // prova
  corpo.querySelectorAll('[data-giudica]').forEach(b => { b.onclick = () => {
    const k = b.dataset.giudica, id = b.dataset.id;
    s.giudizi[id] = k;
    if (k === 'giusto') { disegnaQ(); return; }
    s.daProva = true; s.passi = qPassi(); qVai(s.passi.indexOf('l:' + id));
  }; });
}

function qDetta(btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { avvisa('Qui il microfono non funziona: scrivi invece di parlare.'); return; }
  if (btn.classList.contains('ascolta')) return;
  btn.classList.add('ascolta');
  const sr = new SR(); sr.lang = 'it-IT'; sr.interimResults = false;
  sr.onresult = e => { const t = e.results[0]?.[0]?.transcript || ''; if (t) { _q.note = (_q.note ? _q.note.trim() + '. ' : '') + maiuscola(t); disegnaQ(); } };
  sr.onerror = sr.onend = () => btn.classList.remove('ascolta');
  sr.start();
}

function salvaPrevForm() {
  const cambiati = prevDati !== null;
  // si tengono solo i lavori scelti; "toccato" diventa vero per tutti (da ora sono prezzi tuoi)
  const lavori = {};
  _q.scelti.forEach(id => { if (_q.lavori[id]) lavori[id] = { ..._q.lavori[id], toccato: true }; });
  prevDati = { ..._q, lavori, v: 2 };
  dbSalva();
  chiudiPrevForm();
  disegnaPreventivi();
  /* (12/12) niente avviso dopo Salva */
}

// Un lavoro mai visto entra nel listino (quando correggi una stima nel preventivo).
// Se la descrizione dice le ore ("circa 6 ore"), si impara il prezzo all'ora; se no, la cifra fissa.
function prevVoceDaImparare(descrizione, importo) {
  const ore = parseFloat((descrizione.match(/(\d+(?:[.,]\d+)?)\s*or[ae]\b/i) || [])[1]?.replace(',', '.'));
  const nome = maiuscola(descrizione.replace(/[,(]?\s*(circa|per)?\s*\d+(?:[.,]\d+)?\s*or[ae]\b\)?/i, '').replace(/[\s,.;:-]+$/, '').trim()).slice(0, 50);
  return ore > 0 ? { nome, unita: 'ora', prezzo: Math.round(importo / ore) } : { nome, unita: 'corpo', prezzo: Math.round(importo) };
}
function prevAggiungiAlListino(descrizione, importo) {
  const d = prevDatiV2(prevDati) || qVuoto();
  const v = prevVoceDaImparare(descrizione, importo);
  const id = 'tuo-' + normalizza(v.nome).replace(/[^a-z0-9]+/g, '-');
  d.lavori[id] = { nome: v.nome, unita: v.unita, q: 1, prezzo: v.prezzo, tuo: true, toccato: true };
  if (!d.scelti.includes(id)) d.scelti.push(id);
  prevDati = d; dbSalva();
  /* (12/12) niente avviso dopo Sì */
}

// (9/12) Le cifre che ha cambiato nei preventivi salvati (proposta dell'assistente → la sua), le più recenti prima.
// Così l'assistente impara il suo livello vero: se sbaglia sempre per difetto, la volta dopo alza.
function prevCorrezioni(max = 12) {
  const out = [];
  const elenco = (typeof preventivi !== 'undefined' ? preventivi : []).slice().sort((a, b) => (b.id || 0) - (a.id || 0));
  for (const p of elenco) for (const v of p.voci || []) {
    if (v.proposto == null || !v.descrizione || !(+v.importo > 0) || Math.round(+v.importo) === Math.round(+v.proposto)) continue;
    out.push({ descrizione: v.descrizione, proposto: Math.round(+v.proposto), messo: Math.round(+v.importo) });
    if (out.length >= max) return out;
  }
  return out;
}

// ---------- le istruzioni per l'assistente che fa il preventivo ----------
// senzaDomande: alla seconda volta (dopo la risposta a una domanda) non può più chiedere, deve stimare
function promptPreventivo(senzaDomande) {
  const campioni = (typeof lavori !== 'undefined' ? lavori : [])
    .filter(l => l.fatto && !l.iniziale && l.prezzo > 0)
    .slice(-20)
    .map(l => `- ${l.cosa || 'lavoro'} → ${euro(l.prezzo)}${typeof costiDi === 'function' && costiDi(l) ? ` (costi ${euro(costiDi(l))})` : ''}`);
  const testo = prevDatiTesto(prevDati);
  const correzioni = prevCorrezioni().map(c => `- "${c.descrizione}": avevi messo ${c.proposto} €, lui ha messo ${c.messo} €`);
  const cliente = typeof _prevBozzaCliente !== 'undefined' ? _prevBozzaCliente : '';
  return `Sei l'assistente di un giardiniere italiano che lavora da solo. Prepari i suoi preventivi con i SUOI prezzi.
Rispondi SOLO con un oggetto JSON valido, nessun testo fuori:
{"domanda":null,"voci":[{"descrizione":"...","importo":100,"fonte":"listino"}],"note":""}

Regole:
1. Ogni lavoro del listino si calcola con il suo prezzo, in proporzione alla quantità (es. 600 m² con un prezzo per 300 m² = il doppio). "fonte":"listino".
2. Un lavoro che NON è nel listino: stima le ore che servono a una persona sola e moltiplica per la tariffa oraria. "fonte":"stima". Nella descrizione scrivi le ore (es. "circa 6 ore").
3. Se il lavoro è scomodo (lo dice il testo: pendenza, si arriva male, in alto, trascurato, ostacoli, urgente), aggiungi gli aumenti delle sue regole sul lavoro scomodo. Se il testo non lo dice, niente aumenti.
4. Scarti, materiali, noleggi, aiutante, viaggio: voci a parte solo se servono, secondo le sue regole. Materiali e noleggi senza prezzo nel testo: "fonte":"stima".
5. Il totale non può stare sotto il minimo: se serve, alza la voce principale.
6. Importi in euro, numeri interi, senza IVA. Descrizioni brevi e chiare per il cliente (es. "Taglio prato 500 m² con raccolta erba"). Non scrivere niente sull'IVA, né nelle voci né nelle note: la aggiunge l'app.
7. Nelle note solo ciò che il cliente deve sapere (es. "Smaltimento escluso", "Misure da verificare al sopralluogo"). Vuota se non serve.
   Le misure che il giardiniere ha detto (anche rispondendo a una tua domanda, es. "…quanto è grande: 200 m²") sono sue: non chiamarle "stimate" e non metterle tra quelle da verificare. Da verificare solo le misure che hai dovuto supporre tu.
${senzaDomande
  ? '8. Non fare domande: se manca una misura, usa una misura tipica, scrivila nella descrizione e aggiungi nelle note "Misure da verificare al sopralluogo".'
  : `8. Se manca un dato SENZA il quale il prezzo cambia di molto (di solito la misura: quanti m², quanti metri, quante piante), non inventarlo: rispondi con
{"domanda":{"testo":"Il prato quanto è grande, più o meno?","opzioni":["200 m²","500 m²","1000 m²"]},"voci":[],"note":""}
Una sola domanda, breve, con 3 risposte tipiche. Se il dato non cambia molto il prezzo, non chiedere: stima.`}

${testo ? `I SUOI PREZZI:\n${testo}` : `Non ha ancora impostato i suoi prezzi: usa prezzi medi italiani per un giardiniere (circa 35 € l'ora, minimo 50 €) e metti "fonte":"stima" su tutte le voci.`}

${campioni.length ? `Lavori che ha già fatto, con il prezzo che ha preso (usali per capire il suo livello di prezzi):\n${campioni.join('\n')}` : ''}

${correzioni.length ? `Cifre dei tuoi preventivi che lui ha corretto (le più recenti prima). Per lavori simili usa le sue cifre; se correggeva sempre nello stesso verso, regolati:\n${correzioni.join('\n')}` : ''}

${cliente && clienteImpegnativo(cliente) && +prevDatiV2(prevDati)?.scomodo?.cliente > 0 ? `Il cliente di questo preventivo (${cliente}) è segnato come impegnativo: applica l'aumento del cliente impegnativo, senza scriverlo.` : ''}`;
}
