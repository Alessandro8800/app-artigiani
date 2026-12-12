// ======== CONTI PER TUTTI: i calcoli (6/12, decisi con Ale: prove/conti.html) ========
// 1. Tasse e INPS: quanto mettere da parte, dalle risposte nel Profilo ("Tasse e contributi").
// 2. Il traguardo del mese: lo stesso mese dell'anno scorso (il lavoro va a stagioni), se no il mese prima.
// 3. Le ore: se non sono quelle vere (cronometro o dette), i numeri all'ora sono "circa".
// 4. I numeri del report avanzato: su cosa puntare, dove vanno i soldi, da tenere d'occhio.

// ---------- 1. Tasse e INPS ----------
// Valori INPS artigiani e commercianti (aggiornati a fine 2026, da controllare ogni anno):
// fino al reddito minimo si paga la quota fissa; sopra, una percentuale. Nel forfettario si può avere lo sconto del 35%.
const INPS_REGOLE = {
  artigiani:     { nome: 'Artigiani',     fisso: 4521.36, minimo: 18808, sopra: 24 },
  commercianti:  { nome: 'Commercianti',  fisso: 4611.20, minimo: 18808, sopra: 24.48 },
};
const RATE_INPS = ['05-16', '08-20', '11-16', '02-16'];   // le 4 rate della quota fissa
const FISCO_BASE = { regime: '', nuovo: false, coeff: 67, perc: 25, inps: { gestione: 'artigiani', riduzione: false, fisso: 4521.36, modo: 'rate' } };

// Le risposte salvate (datiAttivita.fisco), con quello che manca preso dai valori di base.
// Chi aveva scelto la vecchia percentuale (5%, 15%, 26%) viene portato alle domande nuove.
function fiscoAttivo() {
  const f = datiAttivita.fisco || {};
  const r = { ...FISCO_BASE, ...f, inps: { ...FISCO_BASE.inps, ...(f.inps || {}) } };
  if (!f.regime && typeof tasse === 'number' && tasse > 0) {
    if (tasse === 5 || tasse === 15) { r.regime = 'forfettario'; r.nuovo = tasse === 5; }
    else { r.regime = 'ordinario'; r.perc = tasse; }
  }
  return r;
}
const fiscoImpostato = () => !!(datiAttivita.fisco && datiAttivita.fisco.regime) || (typeof tasse === 'number' && tasse > 0);
const incassatoTra = (da, a) => arrotonda(pagamenti.filter(p => p.data >= da && p.data <= a).reduce((t, p) => t + (+p.importo || 0), 0));
const giornoPrima = g => { const d = daIso(g); d.setDate(d.getDate() - 1); return iso(d); };

// Quanto mettere da parte per i soldi arrivati tra da e a. Restituisce il totale e i pezzi (per la "i").
// Nel forfettario: imposta sul 67% (coefficiente) degli incassi + la parte di INPS sopra il reddito minimo.
// La quota fissa INPS, se è nei costi fissi a rate, è già una spesa: qui non si conta (niente doppioni).
// Si arrotonda per eccesso (i contributi pagati non vengono tolti dalla base): meglio avanzare che mancare.
function stimaTasse(da, a) {
  const F = fiscoAttivo(), inc = incassatoTra(da, a);
  if (F.regime !== 'forfettario') {
    const perc = F.regime === 'ordinario' ? F.perc : 25;
    return { tot: Math.round(inc * perc / 100), base: inc, perc, pezzi: [[`${perc}% dei soldi arrivati`, Math.round(inc * perc / 100)]] };
  }
  const c = F.coeff / 100, R = INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani, rid = F.inps.riduzione ? 0.65 : 1;
  const imposta = inc * c * (F.nuovo ? 0.05 : 0.15);
  const inizioAnno = da.slice(0, 4) + '-01-01';
  const prima = da > inizioAnno ? incassatoTra(inizioAnno, giornoPrima(da)) : 0;
  const sopra = x => Math.max(0, x * c - R.minimo);
  const variabile = (sopra(prima + inc) - sopra(prima)) * R.sopra / 100 * rid;
  const mesi = Math.max(1, Math.round((daIso(a) - daIso(da)) / (30.44 * 86400000)));
  const fisso = F.inps.modo === 'accantona' ? F.inps.fisso * Math.min(12, mesi) / 12 : 0;
  const pezzi = [[`Tasse (${F.nuovo ? 5 : 15}% sul ${F.coeff}% degli incassi)`, Math.round(imposta)]];
  if (variabile > 0) pezzi.push(['INPS sopra il reddito minimo', Math.round(variabile)]);
  if (fisso > 0) pezzi.push(['INPS fisso (la parte del periodo)', Math.round(fisso)]);
  return { tot: Math.round(imposta + variabile + fisso), base: inc, pezzi };
}

// ---------- 1b. Sull'anno, le scadenze, il tetto (12/12, rifatto: scelta del titolare "A + B") ----------
// Le tasse non si pagano a mesi ma in poche date: la pagina Conti mostra il totale dell'anno (per i soldi
// arrivati fin qui) e le prossime scadenze. La quota fissa INPS conta per i mesi già passati dell'anno.
const TETTO_FORFETTARIO = 85000, TETTO_SUBITO = 100000;
function tasseAnno(anno) {
  const F = fiscoAttivo(), y = OGGI.getFullYear();
  const inc = incassatoTra(`${anno}-01-01`, `${anno}-12-31`);
  const mesi = anno < y ? 12 : anno > y ? 0 : OGGI.getMonth() + 1;
  if (F.regime !== 'forfettario') {
    const perc = F.regime === 'ordinario' ? F.perc : 25, tot = Math.round(inc * perc / 100);
    return { tot, inc, perc, regime: F.regime, pezzi: [[`Tasse e INPS (il ${perc}% di quello che incassi)`, tot]] };
  }
  const c = F.coeff / 100, R = INPS_REGOLE[F.inps.gestione] || INPS_REGOLE.artigiani, rid = F.inps.riduzione ? 0.65 : 1;
  const imposta = Math.round(inc * c * (F.nuovo ? 0.05 : 0.15));
  const variabile = Math.round(Math.max(0, inc * c - R.minimo) * R.sopra / 100 * rid);
  const fisso = Math.round(F.inps.fisso * mesi / 12);
  const pezzi = [[`Tasse (il ${F.nuovo ? 5 : 15}% su una parte di quello che incassi)`, imposta], [mesi === 12 ? 'INPS fisso' : `INPS fisso (${mesi} mesi su 12)`, fisso]];
  if (variabile > 0) pezzi.push(['INPS in più (guadagni sopra il minimo)', variabile]);
  const tot = imposta + fisso + variabile;
  return { tot, inc, perc: inc > 0 ? Math.round(tot / inc * 100) : null, regime: 'forfettario', pezzi };
}
// Le date dei pagamenti (uguali ogni anno). Sabato o domenica: si paga il lunedì dopo.
function giornoUtile(g) { const d = daIso(g); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return iso(d); }
function scadenzeFisco(daGiorno = tra(0), quante = 6) {
  const F = fiscoAttivo(), y = +daGiorno.slice(0, 4), rata = arrotonda(F.inps.fisso / 4), out = [];
  for (const a of [y - 1, y, y + 1]) {
    [['05-16', 1], ['08-20', 2], ['11-16', 3]].forEach(([md, n]) => out.push({ data: `${a}-${md}`, cosa: `INPS, ${n}ª rata`, sotto: `la quota fissa del ${a}`, importo: rata }));
    out.push({ data: `${a + 1}-02-16`, cosa: 'INPS, 4ª rata', sotto: `la quota fissa del ${a}`, importo: rata });
    out.push({ data: `${a}-06-30`, cosa: `Tasse del ${a - 1}`, sotto: 'saldo e primo acconto: la cifra te la dà il commercialista', importo: null });
    out.push({ data: `${a}-11-30`, cosa: `Tasse del ${a}`, sotto: 'secondo acconto: la cifra te la dà il commercialista', importo: null });
  }
  const viste = new Set();
  return out.map(s => ({ ...s, data: giornoUtile(s.data) }))
    .filter(s => s.data >= daGiorno && !viste.has(s.data + s.cosa) && viste.add(s.data + s.cosa))
    .sort((x, z) => x.data.localeCompare(z.data)).slice(0, quante);
}
// Il tetto del forfettario: sopra 85.000 € l'anno dopo si esce; sopra 100.000 € si esce subito
function avvisoTetto(inc) {
  if (fiscoAttivo().regime !== 'forfettario' || !(inc > 70000)) return '';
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
const quotaOreVere = fatti => fatti.length ? fatti.filter(l => l.oreVere != null || (l.sessioni && l.sessioni.length)).length / fatti.length : 0;
const oreDiLavoro = l => l.oreVere != null ? l.oreVere : (l.durata || 2);

// ---------- 4. Il report avanzato ----------
const tariffaOraria = () => { try { const d = prevDatiV2(prevDati); return d && +d.ora > 0 ? +d.ora : null; } catch (e) { return null; } };
const fattiTra = (da, a) => lavori.filter(l => l.fatto && !l.memo && !l.iniziale && l.data >= da && l.data <= a && +l.prezzo > 0);
// Euro all'ora per gruppo (tipo di lavoro o cliente): quanto resta (prezzo − costi) diviso le ore
function euroOraPer(fatti, chiave, minimo) {
  const g = {};
  for (const l of fatti) { const k = chiave(l); if (!k) continue; const x = g[k] || (g[k] = { nome: k, euro: 0, ore: 0, n: 0 }); x.euro += l.prezzo - (costiDi(l) || 0); x.ore += oreDiLavoro(l); x.n++; }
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
