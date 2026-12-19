// ======== CONTI PER TUTTI: i calcoli (6/12, decisi con Ale: prove/conti.html) ========
// 1. Tasse e INPS: quanto mettere da parte, dalle risposte nel Profilo ("Tasse e contributi").
// 2. Il traguardo del mese: lo stesso mese dell'anno scorso (il lavoro va a stagioni), se no il mese prima.
// 3. Le ore: se non sono quelle vere (cronometro o dette), i numeri all'ora sono "circa".
// 4. I numeri del report avanzato: su cosa puntare, dove vanno i soldi, da tenere d'occhio.

// ---------- 1. Tasse e INPS ----------
// Valori INPS 2026 (circolare INPS n. 14 del 9/2/2026, DA AGGIORNARE OGNI ANNO a febbraio):
// fino al reddito minimo si paga la quota fissa; sopra, il 24% (24,48 i commercianti), e oltre 56.224 € un punto in più.
// Nel forfettario si può avere lo sconto del 35%.
const INPS_REGOLE = {
  artigiani:     { nome: 'Artigiani',     fisso: 4521.36, minimo: 18808, sopra: 24,    fascia: 56224, sopraFascia: 25 },
  commercianti:  { nome: 'Commercianti',  fisso: 4611.64, minimo: 18808, sopra: 24.48, fascia: 56224, sopraFascia: 25.48 },
};
const RATE_INPS = ['05-16', '08-20', '11-16', '02-16'];   // le 4 rate della quota fissa
// (18/12) inail = quanto paghi all'anno (dalla lettera INAIL, scadenza 16 febbraio); incassatoScorso = l'incassato dell'anno prima (facoltativo)
const FISCO_BASE = { regime: '', nuovo: false, coeff: 67, perc: 25, usaPerc: false, conIva: true, inail: 0, inailModo: 'tutto', incassatoScorso: null, inps: { gestione: 'artigiani', riduzione: false, fisso: 4521.36, modo: 'rate' } };

// Le risposte salvate (datiAttivita.fisco), con quello che manca preso dai valori di base.
// Chi aveva scelto la vecchia percentuale (5%, 15%, 26%) viene portato alle domande nuove.
function fiscoAttivo() {
  const f = datiAttivita.fisco || {};
  const r = { ...FISCO_BASE, ...f, inps: { ...FISCO_BASE.inps, ...(f.inps || {}) } };
  if (!f.regime && typeof tasse === 'number' && tasse > 0) {
    if (tasse === 5 || tasse === 15) { r.regime = 'forfettario'; r.nuovo = tasse === 5; }
    else { r.regime = 'ordinario'; r.perc = tasse; r.usaPerc = true; }
  }
  return r;
}
const fiscoImpostato = () => !!(datiAttivita.fisco && datiAttivita.fisco.regime) || (typeof tasse === 'number' && tasse > 0);
const incassatoTra = (da, a) => arrotonda(pagamenti.filter(p => p.data >= da && p.data <= a).reduce((t, p) => t + (+p.importo || 0), 0));
const giornoPrima = g => { const d = daIso(g); d.setDate(d.getDate() - 1); return iso(d); };


// ---------- 1b. Sull'anno, le scadenze, il tetto (12/12, rifatto: scelta del titolare "A + B") ----------
// Le tasse non si pagano a mesi ma in poche date: la pagina Conti mostra il totale dell'anno (per i soldi
// arrivati fin qui) e le prossime scadenze. La quota fissa INPS conta per i mesi già passati dell'anno.
const TETTO_FORFETTARIO = 85000, TETTO_SUBITO = 100000;
// (12/12, controllato sulle regole 2026 per TUTTE le situazioni: vedi le fonti in HANDOFF)
// IRPEF 2026: 23% fino a 28.000, 33% fino a 50.000, 43% sopra (legge di bilancio 2026).
const IRPEF_SCAGLIONI = [[28000, 23], [50000, 33], [Infinity, 43]];
const ADDIZIONALI = 2.5;   // regionale (1,23–3,33%) + comunale (0–0,8%): cambia da posto a posto, si tiene una cifra prudente
const IVA = 22;
const irpefLorda = r => { let t = 0, giu = 0; for (const [su, p] of IRPEF_SCAGLIONI) { if (r > giu) t += (Math.min(r, su) - giu) * p / 100; giu = su; } return t; };
// Detrazione per chi ha partita IVA (art. 13 comma 5 TUIR) + 50 € tra 11.000 e 17.000 (comma 5-ter)
function detrazioneAutonomi(r) {
  const d = r <= 5500 ? 1265 : r <= 28000 ? 500 + 765 * (28000 - r) / 22500 : r <= 50000 ? 500 * (50000 - r) / 22000 : 0;
  return d + (r > 11000 && r <= 17000 ? 50 : 0);
}
// INPS artigiani/commercianti sul reddito: quota fissa (per i mesi passati) + 24% sopra il minimo, 25% oltre 56.224
function inpsSu(reddito, F, mesi) {
  const R = INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani, rid = F.inps.riduzione && F.regime === 'forfettario' ? 0.65 : 1;
  const variabile = Math.round((Math.max(0, Math.min(reddito, R.fascia) - R.minimo) * R.sopra + Math.max(0, reddito - R.fascia) * R.sopraFascia) / 100 * rid);
  const fissoAnno = F.regime === 'forfettario' ? F.inps.fisso : R.fisso;
  return { fisso: Math.round(fissoAnno * mesi / 12), variabile };
}
function tasseForfettario(inc, F, mesi) {
  //  1. reddito = incassato × coefficiente (67% giardinieri e altri artigiani, 86% edilizia);
  //  2. INPS = quota fissa + la parte sopra il minimo (meno 35% con lo sconto);
  //  3. tasse = 5% o 15% del reddito MENO i contributi INPS. Niente IRPEF, addizionali né IVA: le sostituisce questa.
  const reddito = inc * F.coeff / 100, { fisso, variabile } = inpsSu(reddito, F, mesi);
  const tasse = Math.round(Math.max(0, reddito - fisso - variabile) * (F.nuovo ? 0.05 : 0.15));
  return { tasse, fisso, variabile, iva: 0, pezzoTasse: `Tasse (${F.nuovo ? 5 : 15}%)` };
}
function tasseOrdinario(inc, F, mesi, anno) {
  //  1. IVA: se i prezzi la contengono, 22 € ogni 122 € non sono tuoi (va versata);
  //  2. reddito = incassato senza IVA − spese segnate nell'app;
  //  3. INPS su quel reddito; 4. IRPEF a scaglioni sul reddito meno l'INPS, meno la detrazione; 5. addizionali.
  // (19/12, controllo) l'IVA vera del Profilo (la più alta, per prudenza), le spese solo fino a oggi e anche i costi segnati nei lavori
  const aliq = typeof ivaBase === 'function' && ivaBase() > 0 ? ivaBase() : IVA;
  const iva = F.conIva ? Math.round(inc * aliq / (100 + aliq)) : 0;
  const fineSpese = `${anno}-12-31` < tra(0) ? `${anno}-12-31` : tra(0);
  const costiLavori = lavori.filter(l => l.fatto && !l.memo && l.data >= `${anno}-01-01` && l.data <= `${anno}-12-31`).reduce((t, l) => t + (costiDi(l) || 0), 0);
  const reddito = Math.max(0, inc - iva - (typeof speseNel === 'function' ? speseNel(`${anno}-01-01`, fineSpese) : 0) - costiLavori);
  const { fisso, variabile } = inpsSu(reddito, F, mesi);
  const base = Math.max(0, reddito - fisso - variabile);
  const irpef = Math.max(0, irpefLorda(base) - detrazioneAutonomi(reddito));   // (19/12) la detrazione si calcola sul reddito prima dei contributi (art. 13 TUIR)
  const tasse = Math.round(irpef + (irpef > 0 ? base * ADDIZIONALI / 100 : 0));
  return { tasse, fisso, variabile, iva, pezzoTasse: 'Tasse (IRPEF e addizionali)' };
}
function tasseAnno(anno) {
  const F = fiscoAttivo(), y = OGGI.getFullYear();
  const inc = incassatoTra(`${anno}-01-01`, `${anno}-12-31`);
  const mesi = anno < y ? 12 : anno > y ? 0 : OGGI.getMonth() + 1;
  const pc = v => inc > 0 ? Math.round(v / inc * 100) : null;
  // Percentuale data dal commercialista: si usa quella, senza dividere
  if (F.regime === 'ordinario' && F.usaPerc) {
    const tot = Math.round(inc * F.perc / 100);
    return { tot, inc, perc: F.perc, regime: F.regime, pezzi: [[`Tasse e INPS (il ${F.perc}% che ti ha detto il commercialista)`, tot]] };
  }
  let r;
  if (F.regime === 'forfettario') r = tasseForfettario(inc, F, mesi);
  else if (F.regime === 'ordinario') r = tasseOrdinario(inc, F, mesi, anno);
  else {   // "Non lo so": la più alta delle due, per non restare senza soldi
    const a = tasseForfettario(inc, { ...F, regime: 'forfettario', nuovo: false }, mesi), b = tasseOrdinario(inc, { ...F, regime: 'ordinario', conIva: false }, mesi, anno);
    r = a.tasse + a.fisso + a.variabile >= b.tasse + b.fisso + b.variabile ? a : b;
  }
  const inps = r.fisso + r.variabile, tot = r.tasse + inps + r.iva;
  const pezzi = [[r.pezzoTasse, r.tasse], [mesi === 12 ? 'INPS fisso' : `INPS fisso (${mesi} mesi su 12)`, r.fisso]];
  if (r.variabile > 0) pezzi.push(['INPS in più (guadagni sopra il minimo)', r.variabile]);
  if (r.iva > 0) pezzi.push(['IVA da versare (era nei prezzi)', r.iva]);
  const percTasse = pc(r.tasse), percIva = pc(r.iva), perc = pc(tot);
  return { tot, inc, tasse: r.tasse, inps, iva: r.iva, perc, percTasse, percIva, percInps: perc == null ? null : perc - percTasse - percIva, regime: F.regime, pezzi };
}
// Le date dei pagamenti (uguali ogni anno). Sabato o domenica: si paga il lunedì dopo.
function giornoUtile(g) { const d = daIso(g); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return iso(d); }
function scadenzeFisco(daGiorno = tra(0), quante = 6) {
  const F = fiscoAttivo(), y = +daGiorno.slice(0, 4), out = [];
  const rata = arrotonda((F.regime === 'forfettario' ? F.inps.fisso : (INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani).fisso) / 4);
  for (const a of [y - 1, y, y + 1]) {
    [['05-16', 1], ['08-20', 2], ['11-16', 3]].forEach(([md, n]) => out.push({ data: `${a}-${md}`, cosa: `INPS, ${n}ª rata`, sotto: `la quota fissa del ${a}`, importo: rata }));
    out.push({ data: `${a + 1}-02-16`, cosa: 'INPS, 4ª rata', sotto: `la quota fissa del ${a}`, importo: rata });
    // (18/12) Con l'incassato dell'anno scorso si dice anche quanto è circa l'acconto (metà a giugno, metà a novembre)
    const acc = a === y ? accontoStimato(F) : null;
    out.push({ data: `${a}-06-30`, cosa: `Tasse del ${a - 1}`, sotto: acc ? `saldo e primo acconto (l'acconto è circa ${euro(acc)}): la cifra esatta te la dà il commercialista` : 'saldo e primo acconto: la cifra te la dà il commercialista', importo: null });
    out.push({ data: `${a}-11-30`, cosa: `Tasse del ${a}`, sotto: acc ? `secondo acconto, circa ${euro(acc)}: la cifra esatta te la dà il commercialista` : 'secondo acconto: la cifra te la dà il commercialista', importo: null });
    // INAIL: tutto entro il 16 febbraio, o in 4 rate (16/2, 16/5, 20/8, 16/11; dalla 2ª con pochi euro di interessi)
    if (F.inail > 0 && F.inailModo === 'rate') RATE_INAIL.forEach((md, n) => out.push({ data: `${a}-${md}`, cosa: `INAIL, ${n + 1}ª rata`, sotto: `il premio del ${a}`, importo: arrotonda(F.inail / 4) }));
    else if (F.inail > 0) out.push({ data: `${a}-02-16`, cosa: 'INAIL', sotto: `il premio del ${a}`, importo: arrotonda(F.inail) });
  }
  const viste = new Set();
  return out.map(s => ({ ...s, data: giornoUtile(s.data) }))
    .filter(s => s.data >= daGiorno && !viste.has(s.data + s.cosa) && viste.add(s.data + s.cosa))
    .sort((x, z) => x.data.localeCompare(z.data)).slice(0, quante);
}
// (18/12) L'acconto delle tasse di quest'anno, stimato dall'incassato dell'anno scorso (solo forfettario):
// tasse dell'anno scorso divise in due rate uguali (giugno e novembre). Senza l'incassato: null.
function accontoStimato(F = fiscoAttivo()) {
  if (F.regime !== 'forfettario' || !(F.incassatoScorso > 0)) return null;
  const t = tasseForfettario(F.incassatoScorso, F, 12).tasse;
  return t > 0 ? Math.round(t / 2) : null;
}
// Il tetto del forfettario: sopra 85.000 € l'anno dopo si esce; sopra 100.000 € si esce subito
function avvisoTetto(inc) {
  const F = fiscoAttivo();
  // (18/12) Se l'anno scorso hai superato 85.000 €, da quest'anno non sei più nel forfettario
  if (F.regime === 'forfettario' && F.incassatoScorso > TETTO_FORFETTARIO) return `L'anno scorso hai incassato ${euro(Math.round(F.incassatoScorso))}: sopra 85.000 € quest'anno non sei più nel forfettario. Parlane col commercialista.`;
  if (F.regime !== 'forfettario' || !(inc > 70000)) return '';
  if (inc > TETTO_SUBITO) return `Hai incassato ${euro(Math.round(inc))} quest'anno: sopra 100.000 € si esce subito dal forfettario. Parlane col commercialista.`;
  if (inc > TETTO_FORFETTARIO) return `Hai incassato ${euro(Math.round(inc))} quest'anno: sopra 85.000 €, dall'anno prossimo esci dal forfettario. Parlane col commercialista.`;
  return `Hai incassato ${euro(Math.round(inc))} quest'anno. Sopra 85.000 € esci dal forfettario: parlane col commercialista.`;
}

// La quota fissa INPS come costo fisso a rate (16 maggio, 20 agosto, 16 novembre, 16 febbraio): così finisce nelle
// spese quando la paghi e gli avvisi ti ricordano la scadenza. Si crea, si aggiorna o si toglie dalle risposte.
const ID_INPS = 'inps-fisso';
function prossimaRataInps(oggi = tra(0)) {
  const anno = +oggi.slice(0, 4);
  const date = [anno, anno + 1].flatMap(y => RATE_INPS.map(md => `${y}-${md}`)).sort();
  return date.find(d => d >= oggi);
}
function allineaInpsCostoFisso() {
  const F = fiscoAttivo(), i = speseRicorrenti.findIndex(r => r.id === ID_INPS);
  const serve = F.regime === 'forfettario' && F.inps.modo === 'rate' && F.inps.fisso > 0;
  if (!serve) { if (i >= 0) speseRicorrenti.splice(i, 1); return; }
  const rata = Math.round(F.inps.fisso / 4 * 100) / 100;
  if (i >= 0) { speseRicorrenti[i].importo = rata; return; }
  speseRicorrenti.push({ id: ID_INPS, nome: 'INPS contributi fissi', importo: rata, frequenza: 'trimestrale', prossima: prossimaRataInps(), categoria: 'Personale' });
}

// (18/12) L'INAIL come costo fisso di ogni anno, il 16 febbraio (come l'INPS: si crea, si aggiorna o si toglie da sola)
const ID_INAIL = 'inail', RATE_INAIL = ['02-16', '05-16', '08-20', '11-16'];
function allineaInailCostoFisso() {
  const F = fiscoAttivo(), i = speseRicorrenti.findIndex(r => r.id === ID_INAIL);
  if (!(F.inail > 0)) { if (i >= 0) speseRicorrenti.splice(i, 1); return; }
  const rate = F.inailModo === 'rate', importo = arrotonda(rate ? F.inail / 4 : F.inail), frequenza = rate ? 'trimestrale' : 'annuale';
  const oggi = tra(0), y = +oggi.slice(0, 4);
  const prossima = [y, y + 1].flatMap(a => (rate ? RATE_INAIL : ['02-16']).map(md => `${a}-${md}`)).sort().find(d => d >= oggi);
  if (i >= 0) {
    const r = speseRicorrenti[i], cambiaModo = r.frequenza !== frequenza;
    Object.assign(r, { importo, frequenza }); if (cambiaModo) r.prossima = prossima;
    return;
  }
  speseRicorrenti.push({ id: ID_INAIL, nome: 'INAIL assicurazione', importo, frequenza, prossima, categoria: 'Personale' });
}

// (16/12, scelta del titolare) Lo stipendio di ogni dipendente è un costo fisso del mese (id "stipendio:Nome"):
// il giorno di paga compare l'avviso "Paga Marco" e "Pagato" lo mette tra le spese (con il costo vero, non solo il netto).
// Si tiene allineato da solo a Profilo › Chi lavora con te: lì si cambia, non nei costi fissi.
// (ID_STIPENDIO ed eStipendio sono in 01-base-conti-e-clienti.js: li usa anche il calendario, che si carica prima)
const giornoDelMese = (y, m, g) => iso(new Date(y, m, Math.min(g, new Date(y, m + 1, 0).getDate())));
function prossimaPaga(g, oggi = tra(0)) {
  const d = daIso(oggi), q = giornoDelMese(d.getFullYear(), d.getMonth(), g);
  return q >= oggi ? q : giornoDelMese(d.getFullYear(), d.getMonth() + 1, g);
}
function pagaDelMeseDopo(r, g) { const d = daIso(r.prossima); return giornoDelMese(d.getFullYear(), d.getMonth() + 1, g); }
// (19/12 sera, il titolare) Il dipendente costa stipendio + tasse e contributi (due caselle chiare).
// Prima c'era una casella sola "Quanto ti costa al mese" (costoMese = il totale): da lì le tasse sono il totale meno lo stipendio.
const tasseDip = d => d.tasse != null ? d.tasse : d.costoMese > 0 && d.stipendio > 0 ? Math.max(0, arrotonda(d.costoMese - d.stipendio)) : null;
const costoDip = d => (d.stipendio || 0) + (tasseDip(d) || 0) || (d.costoMese > 0 ? d.costoMese : 0);
function allineaStipendi() {
  if (typeof DIPENDENTI === 'undefined') return;
  const dip = lavoriConAltri() ? DIPENDENTI.filter(d => eDipendente(d) && d.nome && costoDip(d) > 0 && d.giornoPaga) : [];
  for (let i = speseRicorrenti.length - 1; i >= 0; i--) if (eStipendio(speseRicorrenti[i]) && !dip.some(d => ID_STIPENDIO + d.nome === speseRicorrenti[i].id)) speseRicorrenti.splice(i, 1);
  for (const d of dip) {
    const id = ID_STIPENDIO + d.nome, importo = costoDip(d);
    const r = speseRicorrenti.find(x => x.id === id);
    if (!r) { speseRicorrenti.push({ id, nome: 'Stipendio ' + d.nome, chi: d.nome, importo, netto: d.stipendio || null, frequenza: 'mensile', prossima: prossimaPaga(d.giornoPaga), categoria: 'Stipendi' }); continue; }
    Object.assign(r, { importo, netto: d.stipendio || null });
    const p = daIso(r.prossima), giusto = giornoDelMese(p.getFullYear(), p.getMonth(), d.giornoPaga);
    if (r.prossima !== giusto) r.prossima = giusto;   // cambiato il giorno di paga
  }
}

// ---------- 2. Il traguardo ----------
// Il mese da battere: lo stesso mese dell'anno scorso, se avevi lavorato; se no il mese prima.
// Il record: il mese migliore degli ultimi 12 (escluso quello che guardi).
function traguardoDi(sposta) {
  const anno = periodo('mese', sposta - 12), ka = contiDi(anno.da, anno.a);
  const prima = periodo('mese', sposta - 1), kp = contiDi(prima.da, prima.a);
  const usa = ka.fatti.length ? { p: anno, k: ka } : { p: prima, k: kp };
  const ultimi = Array.from({ length: 12 }, (_, i) => { const q = periodo('mese', sposta - 12 + i); return { p: q, k: contiDi(q.da, q.a) }; }).filter(x => x.k.fatti.length);
  const record = ultimi.reduce((m, x) => !m || x.k.utile > m.k.utile ? x : m, null);
  const media = ultimi.length ? ultimi.reduce((t, x) => t + x.k.utile, 0) / ultimi.length : 0;
  return { nome: nomeMeseBreve(usa.p), valore: usa.k.fatti.length ? usa.k.utile : 0, record: record ? { nome: nomeMeseBreve(record.p), valore: record.k.utile } : null, media, mesi: ultimi.length };
}
const nomeMeseBreve = p => p.inizio.toLocaleDateString('it-IT', { month: 'long' }) + (p.inizio.getFullYear() !== OGGI.getFullYear() ? ' ' + p.inizio.getFullYear() : '');

// ---------- 3. Le ore vere ----------
// Quanti lavori fatti hanno le ore vere (cronometro o dette a voce): sotto la metà, i numeri all'ora sono "circa"
// (16/12) Ore vere = cronometro, "Ore fatte" o Fine − Inizio scelti da lui (oreDelLavoro); i lavori senza ore non contano per gli euro all'ora
const quotaOreVere = fatti => fatti.length ? fatti.filter(l => oreDelLavoro(l) != null).length / fatti.length : 0;
const oreDiLavoro = l => oreDelLavoro(l);

// ---------- 4. Il report avanzato ----------
const tariffaOraria = () => { try { const d = prevDatiV2(prevDati); return d && +d.ora > 0 ? +d.ora : null; } catch (e) { return null; } };
const fattiTra = (da, a) => lavori.filter(l => l.fatto && !l.memo && !l.iniziale && l.data >= da && l.data <= a && +l.prezzo > 0);
// Euro all'ora per gruppo (tipo di lavoro o cliente): quanto resta (prezzo − costi) diviso le ore
function euroOraPer(fatti, chiave, minimo) {
  const g = {};
  for (const l of fatti) { const k = chiave(l); if (!k || oreDiLavoro(l) == null) continue; const x = g[k] || (g[k] = { nome: k, euro: 0, ore: 0, n: 0 }); x.euro += l.prezzo - (costiDi(l) || 0); x.ore += oreDiLavoro(l); x.n++; }
  return Object.values(g).filter(x => minimo(x) && x.ore > 0).map(x => ({ ...x, euro: Math.round(x.euro), ora: Math.round(x.euro / x.ore) })).sort((a, b) => b.ora - a.ora);
}
const nomeLavoro = l => { const c = String(l.cosa || '').trim(); return c ? maiuscola(c.toLowerCase()) : ''; };

function numeriReport(da, a) {
  const fatti = fattiTra(da, a), tariffa = tariffaOraria(), circa = quotaOreVere(fatti) < 0.5;
  const lavoriOra = euroOraPer(fatti, nomeLavoro, x => x.n >= 2);
  const clientiOra = euroOraPer(fatti, l => l.nome, x => x.ore >= 2);
  // "rendono poco": sotto la tua tariffa; senza listino, meno della metà della media
  const mediaOra = clientiOra.length ? clientiOra.reduce((t, x) => t + x.ora, 0) / clientiOra.length : 0;
  const soglia = tariffa || mediaOra / 2;
  const poco = clientiOra.filter(x => x.ora < soglia).slice(-2).reverse();
  // preventivi del periodo: sì, no, in attesa
  const prev = preventivi.filter(p => (p.inviatoIl || p.data || '') >= da && (p.inviatoIl || p.data || '') <= a && (p.stato === 'inviato' || p.esito));
  const prevSi = prev.filter(p => p.esito === 'accettato').length, prevNo = prev.filter(p => p.esito === 'rifiutato').length;
  const prevAttesa = prev.filter(p => !p.esito), prevVecchi = prevAttesa.filter(p => (p.inviatoIl || p.data || '') < tra(-14)).length;
  // spese per tipo, ora e nel periodo prima (stessa durata)
  const giorni = Math.round((daIso(a) - daIso(da)) / 86400000) + 1;
  const daPrima = iso(new Date(daIso(da).getTime() - giorni * 86400000)), aPrima = giornoPrima(da);
  const perTipo = (x, y) => { const m = {}; for (const s of spese) { const v = spesaNel(s, x, y); if (v > 0) m[s.tipo] = (m[s.tipo] || 0) + v; } return m; };
  const speseOra = perTipo(da, a), spesePrima = perTipo(daPrima, aPrima);
  const tipiSpesa = [...new Set([...Object.keys(speseOra), ...Object.keys(spesePrima)])].map(t => ({ tipo: t, ora: Math.round(speseOra[t] || 0), prima: Math.round(spesePrima[t] || 0) })).sort((x, y) => y.ora - x.ora);
  const ricavi = fatti.reduce((t, l) => t + l.prezzo, 0), totSpese = tipiSpesa.reduce((t, x) => t + x.ora, 0);
  const salita = tipiSpesa.filter(x => x.ora > x.prima + 50 && x.ora > x.prima * 1.5).sort((x, y) => (y.ora - y.prima) - (x.ora - x.prima))[0] || null;
  // soldi fermi, per età (dal lavoro non pagato)
  const fasce = [0, 0, 0], inRitardo = [];
  for (const c of clientiConosciuti()) {
    const k = conto(c.nome); if (!(k.dovuto > 0)) continue;
    for (const l of k.daPagare || []) { const g = Math.round((OGGI - daIso(l.data)) / 86400000), r = l.resta != null ? l.resta : l.prezzo || 0; fasce[g <= 30 ? 0 : g <= 60 ? 1 : 2] += r; }
    if (k.giorni > soglie.arancio) inRitardo.push({ c, k });
  }
  inRitardo.sort((x, y) => y.k.giorni - x.k.giorni);
  // l'anno: mesi senza lavoro negli ultimi 12, e quanto mettere da parte per coprirli
  const mesi = Array.from({ length: 12 }, (_, i) => { const q = periodo('mese', -11 + i); return { p: q, k: contiDi(q.da, q.a) }; });
  const vuoti = mesi.filter(m => !m.k.fatti.length && m.p.a < tra(0)), pieni = mesi.filter(m => m.k.fatti.length);
  const mediaMese = pieni.length ? pieni.reduce((t, m) => t + m.k.utile, 0) / pieni.length : 0;
  const daParte = vuoti.length && pieni.length ? Math.round(mediaMese * vuoti.length / pieni.length / 50) * 50 : 0;
  // quanto dipendi dal cliente più grande (ultimi 12 mesi)
  const f12 = fattiTra(tra(-365), tra(0)), tot12 = f12.reduce((t, l) => t + l.prezzo, 0), perCli = {};
  for (const l of f12) perCli[l.nome] = (perCli[l.nome] || 0) + l.prezzo;
  const primo = Object.entries(perCli).sort((x, y) => y[1] - x[1])[0];
  const quotaPrimo = primo && tot12 ? Math.round(primo[1] / tot12 * 100) : 0;
  return { fatti, circa, tariffa, lavoriOra, clientiOra, poco, prev: { tot: prev.length, si: prevSi, no: prevNo, attesa: prevAttesa.length, vecchi: prevVecchi },
    tipiSpesa, totSpese: Math.round(totSpese), ricavi: Math.round(ricavi), salita, fasce: fasce.map(Math.round), inRitardo, mesi, vuoti, mediaMese: Math.round(mediaMese), daParte,
    primo: primo ? { nome: primo[0], quota: quotaPrimo } : null };
}
