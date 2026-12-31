// LOGICA — soldi e conti: calcoli puri (quanto deve un cliente, costi, utile, conti del periodo).
// Non disegna nulla: restituisce numeri e liste. Testati in tests/soldi.test.js.

const arrotonda = n => Math.round(n * 100) / 100;

// Paga ogni 6 mesi? Sì se è stato scelto nel cliente. Se non è mai stato scelto, sì per ogni condominio
// (i condomini pagano a giugno e dicembre). semestrale === false = scelto di no: si rispetta.
function pagaASemestri(nome) {
  const e = prendiExtra(nome);
  if (e.semestrale === true) return true;
  if (e.semestrale === false) return false;
  const suoi = lavori.filter(l => l.nome === nome).sort((a, b) => b.data.localeCompare(a.data));
  return ((suoi[0] && suoi[0].tipo) || e.tipo) === 'Condominio';
}

// Costi di un lavoro: il costo generale più le voci (il personale vale ore × costo all'ora). null = non segnati.
const importoVoce = v => v.tipo === 'Personale' ? arrotonda((v.ore || 0) * (v.tariffa || 0)) : (v.importo || 0);

function costiDi(l) {
  const c = l.costi;
  // (19/12 sera, il titolare) il collaboratore senza ore (lavoro senza orario) non è ancora un costo
  const voci = c && Array.isArray(c.voci) ? c.voci.filter(v => !(v.tipo === 'Personale' && v.ore == null)) : [];
  if (!c || (c.generale == null && !voci.length)) return null;
  return arrotonda((c.generale || 0) + voci.reduce((t, v) => t + importoVoce(v), 0));
}

const utileDi = l => { const c = costiDi(l); return c == null || l.prezzo == null ? null : arrotonda(l.prezzo - c); };

// (1/1) Quando scade un lavoro per chi paga ogni 6 mesi: l'ultimo giorno del primo mese di pagamento da quel lavoro in poi
// (nessun mese scelto = giugno e dicembre). Una regola sola, per Clienti, Avvisi e Report (prima il Report contava dal lavoro).
function scadenzaSemestre(nome, data) {
  const d = daIso(data);
  const scelti = prendiExtra(nome).mesiSemestrale;
  const mesiPag = (scelti && scelti.length ? scelti : [6, 12]).slice().sort((a, b) => a - b);
  const meseData = d.getMonth() + 1; // 1-based
  const prossimoMese = mesiPag.find(m => m >= meseData) || mesiPag[0];
  const annoScad = prossimoMese < meseData ? d.getFullYear() + 1 : d.getFullYear();
  return new Date(annoScad, prossimoMese, 0); // ultimo giorno del mese (es. 30 giugno, 31 dicembre)
}
// Da quanti giorni un lavoro aspetta di essere pagato: dal lavoro, o dalla scadenza per chi paga ogni 6 mesi. Mai sotto zero
// (1/1: un lavoro di un giorno futuro segnato fatto dava "da -3 giorni").
function giorniFermo(nome, data, semestri = pagaASemestri(nome)) {
  return Math.max(0, Math.round((OGGI - (semestri ? scadenzaSemestre(nome, data) : daIso(data))) / 86400000));
}

function conto(nome) {
  const fatti = lavori.filter(l => l.nome === nome && l.fatto && l.prezzo).sort((a, b) => a.data.localeCompare(b.data));
  const ricevuti = pagamenti.filter(p => p.nome === nome).sort((a, b) => a.data.localeCompare(b.data));
  // 1. Un pagamento "per un lavoro preciso" copre prima quel lavoro (quello che avanza vale per gli altri).
  // 2. Gli altri pagamenti, in ordine di data, coprono i lavori dal più vecchio.
  // Per ogni lavoro pagato si ricorda il giorno del pagamento che l'ha finito di coprire.
  // 0. (4/12) Un ACCONTO per un lavoro non ancora fatto resta messo da parte per quel lavoro: non copre debiti vecchi.
  //    Quando il lavoro è fatto, vale come un pagamento per quel lavoro (punto 1).
  // Per ogni pagamento si ricorda cosa ha coperto (coperture), per mostrarlo nella scheda del cliente.
  const manca = {}, pagatoIl = {}, acconti = {}, coperture = new Map();
  fatti.forEach(l => { manca[l.id] = l.prezzo; });
  // (28/12) La tabella numero→lavoro si prepara una volta sola, e solo se serve: prima per ogni pagamento si scorrevano tutti i lavori
  // (dopo sei mesi ogni tocco aspettava più di un secondo). Vale il primo lavoro con quel numero, come faceva find.
  let _perId = null;
  const perId = id => { if (!_perId) { _perId = new Map(); for (const l of lavori) { const k = String(l.id); if (!_perId.has(k)) _perId.set(k, l); } } return _perId.get(String(id)); };
  const copri = (p, l, preso) => { if (!coperture.has(p)) coperture.set(p, []); coperture.get(p).push({ id: l.id, cosa: l.cosa || 'Lavoro', data: l.data, preso, intero: preso >= l.prezzo }); };
  const liberi = [];
  for (const p of ricevuti) {
    let resto = p.importo;
    const suo = p.lavoro != null ? perId(p.lavoro) : null;
    if (suo && !suo.fatto && suo.nome === nome) {
      acconti[suo.id] = arrotonda((acconti[suo.id] || 0) + resto);
      if (!coperture.has(p)) coperture.set(p, []);
      coperture.get(p).push({ id: suo.id, cosa: suo.cosa || 'Lavoro', data: suo.data, preso: resto, acconto: true });
      continue;
    }
    if (p.lavoro != null && manca[p.lavoro] > 0) {
      const preso = Math.min(resto, manca[p.lavoro]);
      manca[p.lavoro] = arrotonda(manca[p.lavoro] - preso); resto = arrotonda(resto - preso);
      if (manca[p.lavoro] <= 0) pagatoIl[p.lavoro] = p.data;
      copri(p, perId(p.lavoro), preso);
    }
    if (resto > 0) liberi.push({ p, data: p.data, importo: resto });
  }
  let inPiu = 0;
  for (const x of liberi) {
    let resto = x.importo;
    for (const l of fatti) {
      if (resto <= 0) break;
      if (manca[l.id] <= 0) continue;
      const preso = Math.min(resto, manca[l.id]);
      manca[l.id] = arrotonda(manca[l.id] - preso); resto = arrotonda(resto - preso);
      if (manca[l.id] <= 0) pagatoIl[l.id] = x.data;
      copri(x.p, l, preso);
    }
    if (resto > 0) { inPiu = arrotonda(inPiu + resto); if (!coperture.has(x.p)) coperture.set(x.p, []); coperture.get(x.p).push({ inPiu: resto }); }
  }
  const daPagare = [], saldati = [];
  for (const l of fatti) {
    if (manca[l.id] <= 0) saldati.push({ ...l, pagatoIl: pagatoIl[l.id] || l.data });
    else daPagare.push({ ...l, resta: manca[l.id] });
  }
  const dovuto = arrotonda(daPagare.reduce((s, l) => s + l.resta, 0));
  // Chi paga ogni 6 mesi (es. i condomini a giugno e dicembre) è in ritardo solo dopo la scadenza
  const semestri = daPagare.length > 0 && pagaASemestri(nome);
  const scadenza = semestri ? scadenzaSemestre(nome, daPagare[0].data) : null;
  const giorni = daPagare.length ? giorniFermo(nome, daPagare[0].data, semestri) : 0;
  return { fatti, ricevuti, daPagare, saldati, dovuto, giorni, scadenza, acconti, coperture, inPiu };
}

// Giorno in cui ogni lavoro fatto è stato pagato tutto (id → data)
function giorniDiPagamento() {
  const m = {};
  // (28/12) anche i clienti eliminati: i loro lavori pagati restano nei conti, coi giorni in cui sono stati pagati
  const nomi = new Set(clientiConosciuti().map(c => c.nome));
  for (const l of lavori) if (l.eliminato) nomi.add(l.nome);
  const contoDi = typeof contoDelRidisegno === 'function' ? contoDelRidisegno : conto;   // (1/1) velocità: dentro un ridisegno generale il conto è già fatto
  nomi.forEach(n => contoDi(n).saldati.forEach(l => { m[l.id] = l.pagatoIl; }));
  return m;
}

// ======== CONTI (grafici e totali) ========
function contiDi(da, a, pagatiIl = giorniDiPagamento()) {
  const fatti = lavori.filter(l => l.fatto && !l.iniziale && !l.memo && l.data >= da && l.data <= a);   // (4/12) i promemoria fatti non sono lavori
  const ricavi = arrotonda(fatti.reduce((t, l) => t + (l.prezzo || 0), 0));
  const conCosti = fatti.filter(l => costiDi(l) != null);
  const costi = arrotonda(conCosti.reduce((t, l) => t + costiDi(l), 0));
  const speseAtt = speseNel(da, a);
  // (16/12) Le ore solo se si sanno (cronometro, "Ore fatte", Fine − Inizio): prima i lavori senza ore valevano 2 ore finte
  const oreDi = l => oreDelLavoro(l) || 0;
  const conOre = fatti.filter(l => oreDelLavoro(l) != null);
  const oreFatti = arrotonda(conOre.reduce((t, l) => t + oreDi(l), 0));
  // (16/12) Ore di lavoro: contando anche chi era con te (4 h in due = 8 h), per l'euro all'ora "per ora di lavoro"
  const orePersoneFatti = arrotonda(conOre.reduce((t, l) => t + (typeof orePersone === 'function' ? orePersone(l) || 0 : oreDi(l)), 0));   // ore dei lavori finiti nel periodo (per il guadagno all'ora)
  // Il guadagno all'ora si calcola sui soli lavori con le ore (con la loro parte di spese dell'attività)
  const ricaviConOre = conOre.reduce((t, l) => t + (l.prezzo || 0), 0);
  const utileConOre = conOre.reduce((t, l) => t + (l.prezzo || 0) - (costiDi(l) || 0), 0) - (ricavi ? speseAtt * ricaviConOre / ricavi : 0);
  // Ore lavorate nel periodo: le giornate segnate col cronometro contano nel loro giorno
  // (un cantiere di mesi si divide mese per mese); i lavori senza giornate contano con le loro ore
  const conGiornate = l => l.sessioni && l.sessioni.length;
  // (30/12) Ore corrette a mano dopo il cronometro: vale il numero scritto, diviso sulle giornate in proporzione (prima nei Conti
  // c'erano due numeri: "3 h di lavoro" ma l'euro all'ora diviso per 5)
  const pesoOre = l => { const s = l.sessioni.reduce((x, g) => x + (+g.ore || 0), 0); return l.oreVere != null && s > 0 ? l.oreVere / s : 1; };
  const ore = arrotonda(lavori.reduce((t, l) => t + (conGiornate(l) ? l.sessioni.filter(g => g.data >= da && g.data <= a).reduce((x, g) => x + (+g.ore || 0), 0) * pesoOre(l) : 0), 0)
    + fatti.filter(l => !conGiornate(l)).reduce((t, l) => t + oreDi(l), 0));
  const incassato = arrotonda(pagamenti.filter(p => p.data >= da && p.data <= a).reduce((t, p) => t + p.importo, 0));
  // Utile dei lavori diviso per tipo di cliente (per le barre)
  const perGruppo = gruppiTipo().map(g => arrotonda(fatti.filter(l => g.tipi.includes(l.tipo || TIPI[0])).reduce((t, l) => t + (l.prezzo || 0) - (costiDi(l) || 0), 0)));
  // Tempo medio di pagamento: dal giorno del lavoro al giorno in cui è stato pagato tutto
  const attese = fatti.filter(l => pagatiIl[l.id]).map(l => Math.max(0, Math.round((daIso(pagatiIl[l.id]) - daIso(l.data)) / 86400000)));
  const mediaPagamento = attese.length ? Math.round(attese.reduce((t, g) => t + g, 0) / attese.length) : null;
  // (19/12, titolare) Niente costi stimati: se un lavoro non ha costi segnati, vuol dire che non ne ha.
  // Prima si toglieva una stima che non si vedeva da nessuna parte (775 € di lavori, 0 € di spese, guadagno 525 €).
  const utileLavori = arrotonda(ricavi - costi);
  return { fatti, ricavi, costi, costiSegnati: costi, utileLavori, speseAtt, utile: arrotonda(utileLavori - speseAtt), conCosti: conCosti.length, orePersoneFatti, ore, oreFatti, utileConOre: arrotonda(utileConOre), senzaOre: fatti.length - conOre.length, incassato, perGruppo, mediaPagamento, pagatiQuanti: attese.length };
}

