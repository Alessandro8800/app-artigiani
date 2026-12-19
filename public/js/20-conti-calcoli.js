// ======== CONTI PER TUTTI: i calcoli (6/12, decisi con Ale: prove/conti.html) ========
// 1. Le tasse: quanto mettere da parte, dal regime in Profilo › La tua attività.
// 2. Il traguardo del mese: lo stesso mese dell'anno scorso (il lavoro va a stagioni), se no il mese prima.
// 3. Le ore: se non sono quelle vere (cronometro o dette), i numeri all'ora sono "circa".
// 4. I numeri del report avanzato: su cosa puntare, dove vanno i soldi, da tenere d'occhio.

// ---------- 1. Le tasse ----------
// (19/12 sera, il titolare) PIÙ SEMPLICE: l'app non fa il commercialista, dà una direzione. Niente INPS, INAIL, acconti,
// scadenze né "incassato l'anno scorso": chi li conosce li mette tra le spese o i costi fissi. Resta solo il regime
// (in Profilo › La tua attività) e, nel forfettario, 5% o 15%. Gli scalini (forfettario: coefficiente 67% e 5/15%;
// ordinario: IRPEF 23/33/43% con detrazione e addizionali) restano dentro l'app: nei Conti si legge solo "Tasse" e lo scalino.
// (Le vecchie risposte su INPS e INAIL restano nei dati salvati ma non si usano più; i loro costi fissi restano come gli altri.)
const RATE_INPS = ['05-16', '08-20', '11-16', '02-16'];   // solo per far avanzare il vecchio costo fisso "INPS" di chi ce l'ha
const FISCO_BASE = { regime: '', nuovo: false, coeff: 67 };
// Le risposte salvate (datiAttivita.fisco), con quello che manca preso dai valori di base.
// Chi aveva scelto la vecchia percentuale (5%, 15%, 26%) viene portato al regime giusto.
function fiscoAttivo() {
  const f = datiAttivita.fisco || {};
  const r = { ...FISCO_BASE, ...f };
  if (!f.regime && typeof tasse === 'number' && tasse > 0) {
    if (tasse === 5 || tasse === 15) { r.regime = 'forfettario'; r.nuovo = tasse === 5; }
    else r.regime = 'ordinario';
  }
  return r;
}
const fiscoImpostato = () => !!(datiAttivita.fisco && datiAttivita.fisco.regime) || (typeof tasse === 'number' && tasse > 0);
const incassatoTra = (da, a) => arrotonda(pagamenti.filter(p => p.data >= da && p.data <= a).reduce((t, p) => t + (+p.importo || 0), 0));
const giornoPrima = g => { const d = daIso(g); d.setDate(d.getDate() - 1); return iso(d); };

const TETTO_FORFETTARIO = 85000, TETTO_SUBITO = 100000;
// IRPEF 2026: 23% fino a 28.000, 33% fino a 50.000, 43% sopra (legge di bilancio 2026)
const IRPEF_SCAGLIONI = [[28000, 23], [50000, 33], [Infinity, 43]];
const ADDIZIONALI = 2.5;   // regionale + comunale: cambiano da posto a posto, si tiene una cifra prudente
const IVA = 22;
const irpefLorda = r => { let t = 0, giu = 0; for (const [su, p] of IRPEF_SCAGLIONI) { if (r > giu) t += (Math.min(r, su) - giu) * p / 100; giu = su; } return t; };
const scalinoIrpef = r => (IRPEF_SCAGLIONI.find(([su]) => r <= su) || IRPEF_SCAGLIONI[IRPEF_SCAGLIONI.length - 1])[1];
// Detrazione per chi ha partita IVA (art. 13 comma 5 TUIR) + 50 € tra 11.000 e 17.000 (comma 5-ter)
function detrazioneAutonomi(r) {
  const d = r <= 5500 ? 1265 : r <= 28000 ? 500 + 765 * (28000 - r) / 22500 : r <= 50000 ? 500 * (50000 - r) / 22000 : 0;
  return d + (r > 11000 && r <= 17000 ? 50 : 0);
}
function tasseForfettario(inc, F) {
  // reddito = incassato × coefficiente (67% per i giardinieri); tasse = 5% o 15% del reddito
  const p = F.nuovo ? 5 : 15, reddito = inc * F.coeff / 100;
  return { tasse: Math.round(reddito * p / 100), iva: 0, scalino: `${p}%`, spiega: `il ${p}% sul ${F.coeff}% di quello che incassi` };
}
function tasseOrdinario(inc, F, anno) {
  // 1. l'IVA nei prezzi non è tua (se nei preventivi usi l'IVA); 2. reddito = incassato senza IVA − spese − costi dei lavori;
  // 3. IRPEF a scaglioni meno la detrazione, più le addizionali
  const aliq = typeof ivaBase === 'function' && ivaBase() > 0 ? ivaBase() : 0;
  const iva = aliq ? Math.round(inc * aliq / (100 + aliq)) : 0;
  const fineSpese = `${anno}-12-31` < tra(0) ? `${anno}-12-31` : tra(0);
  const costiLavori = lavori.filter(l => l.fatto && !l.memo && l.data >= `${anno}-01-01` && l.data <= `${anno}-12-31`).reduce((t, l) => t + (costiDi(l) || 0), 0);
  const reddito = Math.max(0, inc - iva - (typeof speseNel === 'function' ? speseNel(`${anno}-01-01`, fineSpese) : 0) - costiLavori);
  const irpef = Math.max(0, irpefLorda(reddito) - detrazioneAutonomi(reddito));
  const tasse = Math.round(irpef + (irpef > 0 ? reddito * ADDIZIONALI / 100 : 0));
  return { tasse, iva, scalino: `${scalinoIrpef(reddito)}%`, spiega: `sei nello scalino del ${scalinoIrpef(reddito)}%, su quello che incassi meno le spese` };
}
function tasseAnno(anno) {
  const F = fiscoAttivo();
  const inc = incassatoTra(`${anno}-01-01`, `${anno}-12-31`);
  let r;
  if (F.regime === 'forfettario') r = tasseForfettario(inc, F);
  else if (F.regime === 'ordinario') r = tasseOrdinario(inc, F, anno);
  else {   // "Non lo so": la più alta delle due, per non restare senza soldi
    const a = tasseForfettario(inc, { ...F, nuovo: false }), b = tasseOrdinario(inc, F, anno);
    r = a.tasse + a.iva >= b.tasse + b.iva ? a : b;
  }
  const tot = r.tasse + r.iva;
  const pezzi = [['Tasse', r.tasse]];
  if (r.iva > 0) pezzi.push(['IVA da versare (era nei prezzi)', r.iva]);
  const pc = v => inc > 0 ? Math.round(v / inc * 100) : null;
  return { tot, inc, tasse: r.tasse, iva: r.iva, perc: pc(tot), percTasse: pc(r.tasse), percIva: pc(r.iva), scalino: r.scalino, spiega: r.spiega, regime: F.regime, pezzi };
}
// Il tetto del forfettario: sopra 85.000 € l'anno dopo si esce; sopra 100.000 € si esce subito
function avvisoTetto(inc) {
  const F = fiscoAttivo();
  if (F.regime !== 'forfettario' || !(inc > 70000)) return '';
  if (inc > TETTO_SUBITO) return `Hai incassato ${euro(Math.round(inc))} quest'anno: sopra 100.000 € si esce subito dal forfettario. Parlane col commercialista.`;
  if (inc > TETTO_FORFETTARIO) return `Hai incassato ${euro(Math.round(inc))} quest'anno: sopra 85.000 €, dall'anno prossimo esci dal forfettario. Parlane col commercialista.`;
  return `Hai incassato ${euro(Math.round(inc))} quest'anno. Sopra 85.000 € esci dal forfettario: parlane col commercialista.`;
}
// Il vecchio costo fisso "INPS" (creato dall'app fino al 19/12) segue ancora le sue date
function prossimaRataInps(oggi = tra(0)) {
  const anno = +oggi.slice(0, 4);
  const date = [anno, anno + 1].flatMap(y => RATE_INPS.map(md => `${y}-${md}`)).sort();
  return date.find(d => d >= oggi);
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
