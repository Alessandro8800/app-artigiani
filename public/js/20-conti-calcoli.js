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
  const finQui = Math.max(0, inc - iva - (typeof speseNel === 'function' ? speseNel(`${anno}-01-01`, fineSpese) : 0) - costiLavori);
  // (28/12) Anno in corso: gli scalini si guardano sull'anno intero stimato (quello fatto fin qui, portato a 365 giorni), poi si torna
  // alla parte già incassata. Prima a febbraio diceva "tasse circa 0 €" e chi metteva da parte seguendo l'app ne metteva troppo poco.
  const oggi = tra(0), inCorso = String(anno) === oggi.slice(0, 4);
  const passati = inCorso ? Math.max(30, Math.round((daIso(oggi) - daIso(`${anno}-01-01`)) / 86400000) + 1) : 365;
  const k = Math.max(1, 365 / passati), reddito = finQui * k;
  const irpef = Math.max(0, irpefLorda(reddito) - detrazioneAutonomi(reddito));
  const tasse = Math.round((irpef + (irpef > 0 ? reddito * ADDIZIONALI / 100 : 0)) / k);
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
  // (30/12) Forfettario: la percentuale non dipende dagli incassi, quindi c'è anche a gennaio senza pagamenti
  // (prima il Report diceva "scegli il regime" a chi l'aveva già scelto)
  const fissa = F.regime === 'forfettario' ? Math.round(F.coeff * (F.nuovo ? 5 : 15) / 100) : null;
  const pc = v => inc > 0 ? Math.round(v / inc * 100) : null;
  // (1/1) quota = la parte vera di ogni euro incassato che va in tasse (senza arrotondare la percentuale): la usa il Report,
  // così dice la stessa cifra dei Conti
  const quota = inc > 0 ? tot / inc : F.regime === 'forfettario' ? F.coeff * (F.nuovo ? 5 : 15) / 10000 : null;
  return { tot, inc, quota, tasse: r.tasse, iva: r.iva, perc: inc > 0 ? pc(tot) : fissa, percTasse: inc > 0 ? pc(r.tasse) : fissa, percIva: pc(r.iva), scalino: r.scalino, spiega: r.spiega, regime: F.regime, pezzi };
}
// Il tetto del forfettario: sopra 85.000 € l'anno dopo si esce; sopra 100.000 € si esce subito
function avvisoTetto(inc) {
  const F = fiscoAttivo();
  if (F.regime !== 'forfettario' || !(inc > 70000)) return '';
  // (1/1) sopra un tetto la cifra si arrotonda in su: con 85.000,01 € diceva "Hai incassato 85.000 €: sopra 85.000 €…"
  if (inc > TETTO_SUBITO) return `Hai incassato ${euro(Math.ceil(inc))} quest'anno: sopra 100.000 € si esce subito dal forfettario. Parlane col commercialista.`;
  if (inc > TETTO_FORFETTARIO) return `Hai incassato ${euro(Math.ceil(inc))} quest'anno: sopra 85.000 €, dall'anno prossimo esci dal forfettario. Parlane col commercialista.`;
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
  // (1/1) Cambiato il nome a un dipendente: il suo costo fisso cambia nome e TIENE la sua scadenza (prima si toglieva e si rifaceva
  // dal mese dopo: se "Paga Marco" era ancora da toccare, quello stipendio non entrava mai nei Conti).
  // È lui se: resta un solo stipendio senza persona, una sola persona senza stipendio, stesso costo e stesso giorno di paga.
  const senzaPersona = speseRicorrenti.filter(r => eStipendio(r) && !dip.some(d => ID_STIPENDIO + d.nome === r.id));
  const senzaStipendio = dip.filter(d => !speseRicorrenti.some(r => r.id === ID_STIPENDIO + d.nome));
  if (senzaPersona.length === 1 && senzaStipendio.length === 1) {
    const r = senzaPersona[0], d = senzaStipendio[0], p = daIso(r.prossima);
    if (r.importo === costoDip(d) && r.prossima === giornoDelMese(p.getFullYear(), p.getMonth(), d.giornoPaga)) Object.assign(r, { id: ID_STIPENDIO + d.nome, nome: 'Stipendio ' + d.nome, chi: d.nome });
  }
  // Mentre si riscrive la cifra o il giorno di paga (casella vuota per un momento) lo stipendio aspetta, non si butta
  const aspetta = r => DIPENDENTI.some(d => eDipendente(d) && !dip.includes(d) && d.nome && d.nome === r.chi);
  for (let i = speseRicorrenti.length - 1; i >= 0; i--) if (eStipendio(speseRicorrenti[i]) && !dip.some(d => ID_STIPENDIO + d.nome === speseRicorrenti[i].id) && !aspetta(speseRicorrenti[i])) speseRicorrenti.splice(i, 1);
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
    const k = contoDelRidisegno(c.nome); if (!(k.dovuto > 0)) continue;   // (1/1) velocità: vedi 01-base-conti-e-clienti.js
    const sem = pagaASemestri(c.nome);   // (1/1) chi paga ogni 6 mesi: i giorni si contano dalla scadenza, come in Clienti
    for (const l of k.daPagare || []) { const g = giorniFermo(c.nome, l.data, sem), r = l.resta != null ? l.resta : l.prezzo || 0; fasce[g <= 30 ? 0 : g <= 60 ? 1 : 2] += r; }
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

// ======== IL REPORT AVANZATO NUOVO (20/12, prova prove/report-nuovo approvata dal titolare) ========
// Un percorso: la risposta in cima (com'è andata e al massimo 2 cose da fare), poi 5 tappe e "Il tuo anno".
// Tutto senza AI: le frasi le scelgono le regole qui sotto, e compaiono solo se ci sono abbastanza dati.

// Il giorno in cui si è cominciato a usare l'app (la prima cosa segnata): "Il tuo anno" si apre un anno dopo
function inizioUso() {
  if (!GUIDA.dal) {
    const date = [...lavori.filter(l => !l.iniziale && !l.memo).map(l => l.data), ...spese.map(s => s.data), ...pagamenti.map(p => p.data)].filter(Boolean).sort();
    GUIDA.dal = date[0] && date[0] < tra(0) ? date[0] : tra(0);
  }
  return GUIDA.dal;
}
const unAnnoDopo = d => { const x = daIso(d); return iso(new Date(x.getFullYear() + 1, x.getMonth(), x.getDate())); };
const annoAperto = () => unAnnoDopo(inizioUso()) <= tra(0);

// "del 44%", "dell'80%", "dell'11%"
const delPerc = n => (/^(8|11$|11[0-9]$)/.test(String(n)) ? "dell'" : "del ") + n + "%";
// Raggruppa e somma: [{nome, v}] → {nome: totale}
const sommaPer = (arr, k) => { const m = {}; for (const x of arr) { const n = k(x); if (n) m[n] = (m[n] || 0) + x.v; } return m; };
// Le due voci più alte di ogni gruppo di spese, col mese prima
function dueVoci(ora, prima) {
  return Object.entries(ora).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([nome, v]) => ({ nome, ora: arrotonda(v), prima: arrotonda(prima[nome] || 0) }));
}
const variazione = x => !x.prima ? (x.ora ? 'nuova' : '') : Math.abs(x.ora - x.prima) < 1 ? 'uguale' : (x.ora > x.prima ? '+' : '−') + Math.round(Math.abs(x.ora - x.prima) / x.prima * 100) + '%';
// Quanto costano in un mese i costi fissi (un costo ogni 3 mesi vale un terzo)
const fissiAlMese = () => arrotonda(speseRicorrenti.reduce((t, r) => t + (+r.importo || 0) / (mesiRic(r) || 1), 0));

// Soldi fermi: per fascia (quanti clienti e quanti euro) e i 3 che fanno aspettare di più (euro × giorni)
function soldiFermi() {
  const fasce = [{ t: 'Fino a 1 mese', fino: 30 }, { t: 'Da 1 a 2 mesi', fino: 60 }, { t: 'Da 2 a 6 mesi', fino: 182 }, { t: 'Più di 6 mesi', fino: Infinity }].map(f => ({ ...f, euro: 0, clienti: new Set() }));
  const peso = [];
  for (const c of clientiConosciuti()) {
    const k = contoDelRidisegno(c.nome); if (!(k.dovuto > 0)) continue;   // (1/1) velocità: vedi 01-base-conti-e-clienti.js
    let p = 0;
    // (1/1) Chi paga ogni 6 mesi ("paga a giugno") non ha soldi fermi finché non scade: i giorni si contano dalla scadenza,
    // come in Clienti e negli Avvisi (prima il Report diceva "Incassa 450 €: fermi da più di 2 mesi" a un condominio in regola)
    const sem = pagaASemestri(c.nome);
    for (const l of k.daPagare || []) {
      const g = giorniFermo(c.nome, l.data, sem), r = l.resta != null ? l.resta : l.prezzo || 0;
      const f = fasce.find(f => g <= f.fino); f.euro += r; f.clienti.add(c.nome); p += r * Math.max(1, g);
    }
    peso.push({ nome: c.nome, dovuto: arrotonda(k.dovuto), giorni: k.giorni || 0, peso: p });
  }
  const out = fasce.map(f => ({ t: f.t, euro: arrotonda(f.euro), clienti: f.clienti.size }));
  return { fasce: out, oltre2: arrotonda(out[2].euro + out[3].euro), tot: arrotonda(out.reduce((t, f) => t + f.euro, 0)), peggiori: peso.filter(x => x.giorni > 0).sort((a, b) => b.peso - a.peso).slice(0, 3) };
}
const prevInAttesaVecchi = () => preventivi.filter(p => p.stato === 'inviato' && !p.esito && (p.inviatoIl || p.data || '') < tra(-14)).length;

// Il mese: tutti i numeri del Report
function reportMese(sposta) {
  const P = periodo('mese', sposta), aperto = P.da <= tra(0) && tra(0) <= P.a;
  const da = P.da, a = aperto ? tra(0) : P.a, Q = periodo('mese', sposta - 1);
  const k = contiDi(da, a), S = speseInTre(da, a), SP = speseInTre(Q.da, Q.a);
  const R = numeriReport(da, a);
  // un tuo mese normale: la media dei mesi con lavori nei 12 prima di questo
  const prec = Array.from({ length: 12 }, (_, i) => periodo('mese', sposta - 12 + i)).map(p => contiDi(p.da, p.a)).filter(x => x.fatti.length);
  const media = prec.length >= 3 ? arrotonda(prec.reduce((t, x) => t + x.utile, 0) / prec.length) : null;
  // a metà mese si confronta con quello che fai di solito fino a questo giorno
  const parte = aperto ? daIso(a).getDate() / daIso(P.a).getDate() : 1;
  const atteso = media != null ? arrotonda(media * parte) : null;
  // tasse (stima, sulla percentuale dell'anno) solo se il regime è scelto
  const T = fiscoAttivo().regime ? tasseAnno(daIso(da).getFullYear()) : null;
  const percTasse = T && T.perc != null ? T.perc : null;
  // (1/1) La cifra si fa con la quota vera di tasseAnno (tasse / incassato dell'anno), non con la percentuale già arrotondata:
  // prima col 5% il Report diceva 600 € e i Conti 670 € sugli stessi soldi. La percentuale tonda resta solo per le scritte.
  const tasse = T && T.quota != null ? arrotonda(k.ricavi * T.quota) : 0;
  // le spese in tre, con le due voci più alte di ognuna e il mese prima
  const perLav = x => x.nome, perSp = x => x.sp.tipo || 'Altro';
  const gruppi = [
    { k: 'lavori', t: 'Spese dei lavori', tot: S.totLav, voci: dueVoci(sommaPer(S.lav, perLav), sommaPer(SP.lav, perLav)) },
    { k: 'attivita', t: 'Spese dell’attività', tot: S.totAtt, voci: dueVoci(sommaPer(S.att, perSp), sommaPer(SP.att, perSp)) },
    { k: 'fissi', t: 'Costi fissi', tot: S.totFis, voci: dueVoci(sommaPer(S.fis, perSp), sommaPer(SP.fis, perSp)) },
  ];
  const salite = gruppi.flatMap(g => g.voci).filter(x => x.prima > 0 && x.ora >= x.prima * 1.3 && x.ora - x.prima >= 50).sort((x, y) => (y.ora - y.prima) - (x.ora - x.prima));
  // per coprire i costi fissi: quanti lavori del tipo che fai più spesso (ultimi 12 mesi, almeno 3 volte)
  const f12 = fattiTra(tra(-365), tra(0)), perTipo = {};
  for (const l of f12) { const n = nomeLavoro(l); if (n) (perTipo[n] = perTipo[n] || []).push(l.prezzo); }
  const piuFatto = Object.entries(perTipo).filter(([, p]) => p.length >= 3).sort((a, b) => b[1].length - a[1].length)[0];
  const fissiMese = fissiAlMese();
  const copri = piuFatto && fissiMese > 0 ? { lavoro: piuFatto[0], n: Math.ceil(fissiMese / (piuFatto[1].reduce((t, x) => t + x, 0) / piuFatto[1].length)) } : null;
  return { P, Q, aperto, da, a, k, S, R, media, atteso, percTasse, tasse, gruppi, salite, copri, fissiMese, fermi: soldiFermi(), prevVecchi: prevInAttesaVecchi(), tetto: T && T.inc ? avvisoTetto(T.inc) : '' };
}

// La risposta in cima: com'è andata e al massimo 2 cose da fare, scelte in quest'ordine
function guidaReport(M) {
  const u = M.k.utile, nome = meseLungo(M.P.inizio);
  let verdetto = null, tono = '';
  if (!M.k.fatti.length) verdetto = M.aperto ? 'Ancora nessun lavoro fatto' : 'Nessun lavoro fatto';
  else if (u < 0) { verdetto = M.aperto ? 'Per ora sei in perdita' : 'Mese in perdita'; tono = 'male'; }
  else if (M.atteso != null) {
    const d = u - M.atteso;
    if (d >= 0) { verdetto = M.aperto ? 'Stai andando bene' : 'È andato bene'; tono = 'bene'; }
    else if (d >= -0.25 * Math.abs(M.atteso)) verdetto = M.aperto ? 'Sei nella media' : 'Nella media';
    else { verdetto = M.aperto ? 'Sotto il solito' : 'Sotto il solito'; tono = 'occhio'; }
  }
  let sotto = '';
  if (M.k.fatti.length) {
    sotto = `Hai guadagnato <b>${euro(u)}</b>`;
    if (M.atteso != null && u >= 0) { const d = Math.round(u - M.atteso); sotto += Math.abs(d) < 1 ? ', come un tuo mese normale' : `: ${euro(Math.abs(d))} ${d > 0 ? 'più' : 'meno'} ${M.aperto ? 'del solito a questo punto del mese' : 'di un tuo mese normale'}`; }
    sotto += '.';
  }
  const fai = [], R = M.R, L = R.lavoriOra.filter(x => x.n >= 3), C = R.clientiOra;
  const sottoTariffa = x => R.tariffa ? x.ora < R.tariffa : L.length >= 2 && x.ora < L[0].ora / 2;
  if (M.fermi.oltre2 > 0) fai.push({ t: `<b>Incassa ${euro(M.fermi.oltre2)}</b>: sono fermi da più di 2 mesi.`, vai: 'occhio' });
  if (u < 0 && M.k.fatti.length) fai.push({ t: `Le spese superano i lavori di <b>${euro(-u)}</b>: guarda dove spendi.`, vai: 'spendi' });
  const lavBasso = L.filter(sottoTariffa).pop();
  if (lavBasso) fai.push({ t: `Alza il prezzo di <b>${sicuro(lavBasso.nome.toLowerCase())}</b>: ti rende ${euro(lavBasso.ora)} all’ora${R.tariffa ? `, sotto i tuoi ${euro(R.tariffa)}` : ''}.` });
  const cliBasso = C.filter(x => R.tariffa ? x.ora < R.tariffa : C.length >= 2 && x.ora < C[0].ora / 2).pop();
  if (cliBasso) fai.push({ t: `Da <b>${sicuro(cliBasso.nome)}</b> lavori a ${euro(cliBasso.ora)} all’ora: rivedi prezzo o tempi.` });
  if (M.salite[0]) { const s = M.salite[0]; fai.push({ t: `<b>${sicuro(maiuscola(s.nome.toLowerCase()))}</b> è salito ${delPerc(Math.round((s.ora - s.prima) / s.prima * 100))} rispetto a ${meseLungo(M.Q.inizio)}.`, vai: 'spendi' }); }
  if (M.prevVecchi) fai.push({ t: `${M.prevVecchi === 1 ? 'Un preventivo aspetta' : `<b>${M.prevVecchi} preventivi</b> aspettano`} risposta da più di 2 settimane: richiama.` });
  if (M.tetto) fai.push({ t: sicuro(M.tetto) });
  if (L.length >= 2 && L[0].ora >= L[L.length - 1].ora * 1.3) fai.push({ t: `Proponi più <b>${sicuro(L[0].nome.toLowerCase())}</b>: ti rende ${euro(L[0].ora)} all’ora, ${sicuro(L[L.length - 1].nome.toLowerCase())} ${euro(L[L.length - 1].ora)}.` });
  if (M.k.fatti.length >= 3 && quotaOreVere(M.k.fatti) < 0.5) fai.push({ t: 'Segna le ore sui lavori (tocca <b>Inizia</b>): i consigli diventano più precisi.' });
  return { quando: M.aperto ? `${maiuscola(nome)}, fino a oggi` : maiuscola(M.P.nome), verdetto, tono, sotto, fai: fai.slice(0, 2) };
}

// Di ogni 100 € che fai: spese dei lavori, dell'attività, costi fissi, tasse e quanto resta a te
function centoEuro(M) {
  const r = M.k.ricavi; if (!(r > 0)) return null;
  const parti = [['lavori', M.S.totLav], ['attivita', M.S.totAtt], ['fissi', M.S.totFis], ['tasse', M.tasse]];
  const spese = parti.reduce((t, [, v]) => t + v, 0), te = arrotonda(r - spese);
  const su100 = parti.map(([k, v]) => [k, Math.round(v / r * 100)]);
  const teSu100 = 100 - su100.reduce((t, [, v]) => t + v, 0);
  return { ricavi: r, parti: parti.map(([k, v], i) => ({ k, euro: arrotonda(v), su100: su100[i][1] })), te, teSu100 };
}

// Il tuo anno (l'anno vero): numeri, record, curiosità e mese per mese
function reportAnno(anno) {
  const da = `${anno}-01-01`, fine = `${anno}-12-31`, a = fine < tra(0) ? fine : tra(0);
  const k = contiDi(da, a), F = k.fatti, conPrezzo = F.filter(l => +l.prezzo > 0);
  // lo stesso periodo dell'anno prima, per il confronto
  const daP = `${anno - 1}${da.slice(4)}`, aP = `${anno - 1}${a.slice(4)}`, kP = contiDi(daP, aP);
  const confronto = kP.fatti.length >= 10;
  const clientiAnno = new Set(F.map(l => l.nome).filter(Boolean));
  const primoLavoro = {}; for (const l of lavori) if (l.fatto && !l.iniziale && !l.memo && l.nome && (!primoLavoro[l.nome] || l.data < primoLavoro[l.nome])) primoLavoro[l.nome] = l.data;
  const nuovi = [...clientiAnno].filter(n => primoLavoro[n] >= da).length;
  const giorni = new Set(F.map(l => l.data)).size;
  const T = fiscoAttivo().regime ? tasseAnno(anno) : null;
  const perTe = arrotonda(k.utile - (T ? T.tot : 0)), perTeP = arrotonda(kP.utile - (T && kP.ricavi ? kP.ricavi * (T.perc || 0) / 100 : 0));
  // mese per mese
  const mesi = Array.from({ length: 12 }, (_, i) => {
    const p = { da: iso(new Date(anno, i, 1)), a: iso(new Date(anno, i + 1, 0)) }, futuro = p.da > tra(0);
    const x = futuro ? null : contiDi(p.da, p.a < tra(0) ? p.a : tra(0));
    return { i, futuro, utile: x ? x.utile : 0, lavori: x ? x.fatti.length : 0, chiuso: p.a < tra(0) };
  });
  const pieni = mesi.filter(m => m.lavori), media = pieni.length ? arrotonda(pieni.reduce((t, m) => t + m.utile, 0) / pieni.length) : 0;
  const migliore = pieni.slice().sort((x, y) => y.utile - x.utile)[0] || null;
  const deboli = media > 0 ? mesi.filter(m => m.chiuso && m.utile < media / 2) : [];
  const daParte = deboli.length ? Math.round(deboli.reduce((t, m) => t + (media - m.utile), 0) / 50) * 50 : 0;
  // i record
  const perGiorno = {}; for (const l of conPrezzo) perGiorno[l.data] = (perGiorno[l.data] || 0) + l.prezzo;
  const giornoTop = Object.entries(perGiorno).sort((x, y) => y[1] - x[1])[0];
  const perCli = {}, quanti = {}; for (const l of conPrezzo) { perCli[l.nome] = (perCli[l.nome] || 0) + l.prezzo; } for (const l of F) if (l.nome) quanti[l.nome] = (quanti[l.nome] || 0) + 1;
  const cliTop = Object.entries(perCli).sort((x, y) => y[1] - x[1])[0];
  const cliFedele = Object.entries(quanti).sort((x, y) => y[1] - x[1])[0];
  const cliOra = euroOraPer(conPrezzo, l => l.nome, x => x.ore >= 4)[0] || null;
  const tipi = {}; for (const l of F) { const n = nomeLavoro(l); if (n) tipi[n] = (tipi[n] || 0) + 1; }
  const tipoTop = Object.entries(tipi).sort((x, y) => y[1] - x[1])[0];
  const lavTop = conPrezzo.slice().sort((x, y) => y.prezzo - x.prezzo)[0] || null;
  const spTop = spese.filter(s => s.data >= da && s.data <= a && +s.importo > 0).sort((x, y) => y.importo - x.importo)[0] || null;
  // le curiosità
  const pagIl = giorniDiPagamento(), attese = F.filter(l => pagIl[l.id]).map(l => Math.max(0, Math.round((daIso(pagIl[l.id]) - daIso(l.data)) / 86400000)));
  const attesaMedia = attese.length >= 5 ? Math.round(attese.reduce((t, g) => t + g, 0) / attese.length) : null;
  const entro30 = attese.length >= 5 ? Math.round(attese.filter(g => g <= 30).length / attese.length * 10) : null;
  const perSett = [0, 0, 0, 0, 0, 0, 0]; for (const l of F) perSett[(daIso(l.data).getDay() + 6) % 7]++;
  const giornoSett = F.length >= 10 ? NOMI_GIORNI[perSett.indexOf(Math.max(...perSett))] : null;
  const prevAnno = preventivi.filter(p => p.esito && (p.inviatoIl || p.data || '') >= da && (p.inviatoIl || p.data || '') <= a);
  const prevSi = prevAnno.filter(p => p.esito === 'accettato').length;
  return {
    anno, aperto: a < fine, confronto, annoPrima: anno - 1,
    numeri: { lavori: F.length, lavoriP: kP.fatti.length, clienti: clientiAnno.size, nuovi, ore: Math.round(k.ore), giornate: Math.round(k.ore / 8), giorni, ricavi: k.ricavi, ricaviP: kP.ricavi, perTe, perTeP, tasse: !!T },
    record: {
      mese: migliore && migliore.utile > 0 ? { i: migliore.i, euro: migliore.utile } : null,
      giorno: giornoTop ? { data: giornoTop[0], euro: arrotonda(giornoTop[1]) } : null,
      cliente: cliTop ? { nome: cliTop[0], euro: arrotonda(cliTop[1]) } : null,
      clienteOra: cliOra, fedele: cliFedele && cliFedele[1] >= 3 ? { nome: cliFedele[0], n: cliFedele[1] } : null,
      tipo: tipoTop && tipoTop[1] >= 3 ? { nome: tipoTop[0], n: tipoTop[1] } : null,
      lavoro: lavTop ? { euro: arrotonda(lavTop.prezzo), cosa: nomeLavoro(lavTop), nome: lavTop.nome } : null,
      spesa: spTop ? { euro: arrotonda(spTop.importo), nome: spTop.nota || spTop.tipo || 'Spesa' } : null,
    },
    curiosita: { media: conPrezzo.length >= 5 ? Math.round(conPrezzo.reduce((t, l) => t + l.prezzo, 0) / conPrezzo.length) : null, attesaMedia, entro30, giornoSett, prev: prevAnno.length >= 3 ? { si: prevSi, tot: prevAnno.length } : null },
    mesi, media, deboli: deboli.map(m => m.i), daParte,
  };
}
