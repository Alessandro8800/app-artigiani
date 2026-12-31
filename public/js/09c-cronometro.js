// 09c-cronometro.js — Il cronometro dei lavori e le ore dette a voce.

// ======== CRONOMETRO DEI LAVORI ========
// "inizio da Rossi" → parte; "pausa"/"riprendo"; "stacco" (fine per oggi, il lavoro continua);
// "ho finito" → ore vere nel lavoro + Fatto. Uno alla volta. Le ore vanno in l.oreVere (le usa la pagina Conti).
// Avviene SUBITO (non passa dall'inbox): l'orario è quello del momento in cui lo dici.
const MS_ORA = 3600000;
const inPausa = c => c.pause.length && c.pause[c.pause.length - 1].a == null;
function oreCronometro(c, fino = Date.now()) {
  let ms = fino - c.inizio;
  for (const p of c.pause) ms -= Math.max(0, Math.min(p.a ?? fino, fino) - p.da);
  return Math.max(0, ms) / MS_ORA;
}
// Giornate di lavoro di un lavoro: [{ data, ore }], una per giorno (due "inizio" nello stesso giorno si sommano).
// Servono per i lavori lunghi (cantieri di settimane o mesi): a che punto sei e ore giuste mese per mese in Conti.
function aggiungiGiornata(l, data, ore) {
  const g = (l.sessioni || []).map(x => ({ ...x }));
  const stesso = g.find(x => x.data === data);
  if (stesso) stesso.ore = alMinuto(stesso.ore + ore); else g.push({ data, ore });
  lavoroAggiorna(l, { sessioni: g.sort((a, b) => a.data.localeCompare(b.data)) });
}
const alMinuto = ore => Math.round(ore * 60) / 60;   // le ore si tengono al minuto (i secondi non servono)
// (15/12) Quando fermi il cronometro le ore si arrotondano come scelto in Impostazioni (al più vicino, minimo un passo)
const ARROTONDA_OPZ = [[1, 'Al minuto'], [5, 'A 5 minuti'], [15, 'Al quarto d\'ora'], [30, 'Alla mezz\'ora'], [60, 'All\'ora']];
function arrotondaOre(ore) {
  const p = (arrotondaCrono || 1) / 60;
  return alMinuto(Math.max(p, Math.round(alMinuto(ore) / p) * p));
}
// (15/12) Ore e minuti separati (6,83 ore → [6, 50]): le ore si scrivono e si leggono così, mai coi decimali
const oreMin = ore => { const m = Math.round((ore || 0) * 60); return [Math.floor(m / 60), m % 60]; };
// "Stacco per oggi": se il lavoro non ha già un altro giorno in calendario dopo questo, continua il prossimo
// giorno di lavoro. È lo stesso lavoro (stesso prezzo, niente doppioni): le ore fatte restano nelle giornate.
// Restituisce il giorno in cui continua, o '' se non serve spostarlo.
// (30/12, il titolare col primo utente) Il lavoro NON si sposta più: prende un giorno in più. Il giorno già lavorato resta nel
// calendario ("giorno 1 di 2"), così nello storico si vede che è durato due giorni. "proprio" = quel giorno preciso ("Continua oggi").
function continuaDopo(l, giorno, proprio) {
  const giorni = giorniDel(l).map(x => x[0]);
  if (!proprio && giorni.some(g => g > giorno)) return '';   // ha già i giorni dopo (cantiere programmato)
  let dopo = proprio || prossimoLavorativo(giorno);
  if (!proprio) while (dopo < tra(0)) dopo = prossimoLavorativo(dopo);   // detto tardi (cronometro dimenticato): da oggi in poi
  if (!giorni.includes(dopo)) lavoroAggiorna(l, { date: [...new Set([...giorni, dopo])].sort() });
  return dopo;
}
// Tempo che scorre, al secondo: 0:05:12, 1:23:45
function fmtCrono(ore) {
  const t = Math.floor(ore * 3600), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = t % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
const cronometroDi = l => cronometro && !cronometro.chiedi && cronometro.lavoroId === l.id && cronometro.nome === l.nome ? cronometro : null;
function fmtDurata(ore) {
  const m = Math.round(ore * 60), h = Math.floor(m / 60), mm = m % 60;
  return h ? `${h} h${mm ? ' ' + mm + ' min' : ''}` : `${mm} min`;
}
const lavoroDelCronometro = () => cronometro ? lavori.find(l => l.id === cronometro.lavoroId && l.nome === cronometro.nome) : null;
const oraDi = ts => new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

// Quale lavoro: quello di oggi del cliente; se è in un altro giorno lo porto a oggi; se non c'è, ne creo uno per oggi
// Un lavoro di un altro giorno che fai partire adesso: lo porto a oggi (con gli altri suoi giorni).
// Non si sposta se oggi è già uno dei suoi giorni o se è un lavoro già iniziato (cantiere di più giorni).
function portaAOggi(l) {
  const oggi = tra(0);
  if (l.data === oggi || (l.date && l.date.includes(oggi)) || giorniDel(l).length > 1) return '';
  const vecchia = l.data, d = Math.round((daIso(oggi) - daIso(vecchia)) / 86400000);
  lavoroAggiorna(l, { data: oggi });
  if (l.date) lavoroAggiorna(l, { date: l.date.map(g => { const x = daIso(g); x.setDate(x.getDate() + d); return iso(x); }) });
  return `portato a oggi (era ${nomeGiorno(vecchia).toLowerCase()})`;
}
// (1/1, controllo generale) Un nome che non è di nessun cliente e non ha lavori da fare ("inizio da Rosi", capito male): prima nascevano
// in silenzio un cliente e un lavoro. Ora chi chiama riceve { sconosciuto } e fa la domanda "Non trovo «Rosi» tra i clienti"
// (i clienti che gli somigliano, oppure "Cliente nuovo"). nuovoVa = la persona ha già detto che è un cliente nuovo.
const nomeSenzaCliente = nome => !!nome && !trovaCliente(nome) && !lavori.some(l => !l.fatto && !l.memo && normalizza(l.nome) === normalizza(nome));
function chiediClienteSconosciuto(nome, poi) {
  const t = `Non trovo «${nome}» tra i clienti`;
  if (typeof chiediQualeCliente === 'function') chiediQualeCliente(nome, clientiSimili(nome)).then(v => { if (v != null) poi(v || nome); });
  else avvisa(t);
  return t;
}
function lavoroPerCronometro(nomeDetto, cosaDetta, scelto, nuovoVa) {
  if (scelto) return { lavoro: scelto, nota: portaAOggi(scelto) };   // dal tasto ▶ della carta
  const oggi = tra(0);
  const cli = nomeDetto ? trovaCliente(nomeDetto) : null;
  const nome = cli ? cli.nome : nomeDetto;
  const aperti = lavori.filter(l => !l.fatto && !l.memo && (!nome || normalizza(l.nome) === normalizza(nome)));
  if (!nome) {
    const diOggi = aperti.filter(l => l.data === oggi);
    if (diOggi.length === 1) return { lavoro: diOggi[0], nota: '' };
    return { errore: diOggi.length ? 'Oggi hai più lavori: di\' "inizio da" e il nome' : 'Di chi? Di\' "inizio da" e il nome del cliente' };
  }
  const oggiMs = daIso(oggi).getTime();
  let l = aperti.find(x => x.data === oggi) || aperti.sort((a, b) => Math.abs(daIso(a.data) - oggiMs) - Math.abs(daIso(b.data) - oggiMs))[0];
  let nota = l ? portaAOggi(l) : '';
  if (!l) {
    if (!cli && !nuovoVa) return { sconosciuto: nome, errore: `Non trovo «${nome}» tra i clienti` };   // (1/1) mai un cliente nuovo in silenzio
    if (!cli && fermaClienteNuovo(nome)) return { errore: 'In prova non puoi aggiungere altri clienti' };   // (24/12)
    l = { id: nuovoIdLavoro(), nome, data: oggi, fatto: false, prezzo: null, dove: (cli && cli.dove) || '', tipo: tipoDaNome(nome) || TIPI[0], durata: durataSolita, cosa: cosaComeLavoriComuni(cosaDetta || '') };
    lavoroAggiungi(l);
    nota = 'nuovo lavoro di oggi';
  }
  return { lavoro: l, nota };
}

// (7/12) Il lavoro per le ore dette di un giorno passato ("ieri ho fatto 8 ore da Rossi"):
// 1. quello del cliente in quel giorno (anche se già segnato Fatto);
// 2. se non c'è, il suo lavoro da fare più vicino a quel giorno, che va spostato lì (sposta: true);
// 3. se non ha lavori da fare, uno nuovo in quel giorno.
function lavoroDelGiornoPassato(nomeDetto, cosaDetta, giorno, nuovoVa) {
  const cli = nomeDetto ? trovaCliente(nomeDetto) : null;
  const nome = cli ? cli.nome : nomeDetto;
  const quelGiorno = lavori.filter(l => !l.memo && giorniDel(l).some(x => x[0] === giorno) && (!nome || normalizza(l.nome) === normalizza(nome)));
  const quando = nomeGiorno(giorno).toLowerCase();
  if (!nome) {
    if (quelGiorno.length === 1) return { lavoro: quelGiorno[0], nota: '' };
    if (quelGiorno.length > 1) return { scegli: quelGiorno };   // (7/12) più lavori quel giorno: li sceglie lui
    return { errore: `${maiuscola(quando)} non avevi lavori: di' anche il nome del cliente` };
  }
  if (quelGiorno.length) return { lavoro: quelGiorno[0], nota: '' };
  const giornoMs = daIso(giorno).getTime();
  const aperto = lavori.filter(l => !l.fatto && !l.memo && normalizza(l.nome) === normalizza(nome) && giorniDel(l).length <= 1)
    .sort((a, b) => Math.abs(daIso(a.data) - giornoMs) - Math.abs(daIso(b.data) - giornoMs))[0];
  if (aperto) return { lavoro: aperto, nota: `spostato a ${quando} (era ${nomeGiorno(aperto.data).toLowerCase()})`, sposta: true };
  if (!cli && !nuovoVa) return { sconosciuto: nome, errore: `Non trovo «${nome}» tra i clienti` };   // (1/1) come lavoroPerCronometro
  if (!cli && fermaClienteNuovo(nome)) return { errore: 'In prova non puoi aggiungere altri clienti' };   // (24/12)
  const l = { id: nuovoIdLavoro(), nome, data: giorno, fatto: false, prezzo: null, dove: (cli && cli.dove) || '', tipo: tipoDaNome(nome) || TIPI[0], durata: durataSolita, cosa: cosaComeLavoriComuni(cosaDetta || '') };
  lavoroAggiungi(l);
  return { lavoro: l, nota: `nuovo lavoro di ${quando}`, creato: true };
}

function avviaCronometro(nome, cosa, silenzioso, scelto, nuovoVa) {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (31/12) prova finita: il foglio sale subito, non al momento di salvare
  // (1/1) nome sconosciuto: prima la domanda (e il cronometro acceso su un altro lavoro intanto resta com'è)
  const sconosciuto = !scelto && !nuovoVa && nomeSenzaCliente(nome);
  if (cronometro) {
    // (1/1, controllo generale) Cronometro dimenticato (acceso da ieri, o fermo da più di 10 ore): prima si risponde alla domanda in cima
    // ("a che ora hai finito?"). Prima ▶ su un altro lavoro salvava da solo 25 ore sul lavoro vecchio.
    controllaCronometro();
    if (cronometro.chiedi) {
      const t = `Prima dimmi quando hai finito da ${cronometro.nome}: te lo chiedo in cima al calendario`;
      if (!silenzioso) avvisa(t);
      return t;
    }
    const stesso = scelto ? cronometro.lavoroId === scelto.id && cronometro.nome === scelto.nome
      : !nome || normalizza(trovaCliente(nome)?.nome || nome) === normalizza(cronometro.nome);
    if (stesso) return riprendiCronometro(silenzioso);
    if (!sconosciuto) fermaCronometro('salva', Date.now(), true);   // un lavoro alla volta: salvo le ore di quello di prima (resta dov'è)
  }
  if (sconosciuto) return chiediClienteSconosciuto(nome, v => avviaCronometro(v, cosa, false, null, true));
  const r = lavoroPerCronometro(nome, cosa, scelto, nuovoVa);
  if (r.errore) { if (!silenzioso) avvisa(r.errore); return r.errore; }
  const l = r.lavoro;
  cronometro = { lavoroId: l.id, nome: l.nome, cosa: l.cosa || '', inizio: Date.now(), pause: [], ultimoAccesso: Date.now() };
  dbSalva(); tutto();
  const t = `Iniziato: ${l.nome}${r.nota ? ' · ' + r.nota : ''}`;
  // (1/1, controllo generale) dal tasto ▶ niente "Iniziato" (si vede già), ma se il lavoro è stato portato a oggi da un altro giorno lo dice
  if (!silenzioso && (!_cronoDaTocco || r.nota)) avvisa(t);
  return t;
}
let _cronoDaTocco = false;
// (1/1, controllo generale) Prova finita col cronometro acceso: prima restava acceso per sempre (Pausa e Ferma facevano solo salire il foglio).
// Ora si può SPEGNERE: una domanda, poi via il cronometro senza segnare le ore (in sola lettura non si salva niente sui lavori).
function spegniInSolaLettura() {
  if (!cronometro || typeof soloLettura !== 'function' || !soloLettura()) return false;
  const nome = cronometro.nome;
  Promise.resolve(chiediConferma({ titolo: 'Spengo il cronometro?', testo: `La prova è finita: le ore di ${nome} non vengono segnate.`, si: 'Spegni', no: 'Lascialo acceso' })).then(ok => {
    if (!ok || !cronometro) return;
    cronometro = null; dbSalva(); tutto(); avvisa('Cronometro spento');
  });
  return true;
}
function pausaCronometro(silenzioso) {
  if (spegniInSolaLettura()) return 'La prova è finita';
  if (!cronometro) { if (!silenzioso) avvisa('Nessun lavoro in corso'); return 'Nessun lavoro in corso'; }
  if (inPausa(cronometro)) { if (!silenzioso) avvisa('Sei già in pausa'); return 'Già in pausa'; }
  cronometro.pause.push({ da: Date.now(), a: null });
  dbSalva(); disegnaAvvisiHome(); disegnaAgenda();
  const t = `In pausa: ${cronometro.nome}`;
  if (!silenzioso && !_cronoDaTocco) avvisa(t);
  return t;
}
function riprendiCronometro(silenzioso) {
  if (!cronometro) { if (!silenzioso) avvisa('Nessun lavoro in corso'); return 'Nessun lavoro in corso'; }
  if (!inPausa(cronometro)) { if (!silenzioso) avvisa(`Il cronometro di ${cronometro.nome} è già acceso`); return 'Già acceso'; }
  cronometro.pause[cronometro.pause.length - 1].a = Date.now();
  dbSalva(); disegnaAvvisiHome(); disegnaAgenda();
  const t = `Ripreso: ${cronometro.nome}`;
  if (!silenzioso && !_cronoDaTocco) avvisa(t);
  return t;
}
// modo 'fine' = ho finito (ore + Fatto); 'stacco' = fine per oggi (solo ore, il lavoro resta da fare)
function fermaCronometro(modo, fino = Date.now(), silenzioso, ridisegna = true, proprio) {
  if (spegniInSolaLettura()) return 'La prova è finita';
  if (!cronometro) { if (!silenzioso) avvisa('Nessun lavoro in corso'); return 'Nessun lavoro in corso'; }
  const copia = JSON.parse(JSON.stringify(cronometro));
  const ore = arrotondaOre(oreCronometro(cronometro, fino));   // arrotondate come scelto (minimo un passo)
  const l = lavoroDelCronometro();
  cronometro = null;
  if (!l) { dbSalva(); tutto(); if (!silenzioso) avvisa('Il lavoro non c\'è più: cronometro fermato'); return 'Cronometro fermato'; }
  const prOra = { ora: l.ora, fine: l.fine };
  const { prima, dopo } = registraOre(l, iso(new Date(copia.inizio)), ore, modo, proprio);
  Object.assign(prima, prOra);
  // (16/12, scelta del titolare) Inizio e fine presi dal cronometro, se lui non li aveva messi (lavoro di un giorno solo)
  const giorno = iso(new Date(copia.inizio));
  if (modo !== 'stacco' && iso(new Date(fino)) === giorno && (l.data === giorno || !l.data) && giorniDel(l).length <= 1) {   // (30/12) non se continua un altro giorno: l'orario di un giorno non vale per tutti
    if (!oraVera(l.ora)) lavoroAggiorna(l, { ora: oraDi(copia.inizio) });
    const f = oraDi(fino);
    if (!fineScelta(l) && minutiOra(f) > minutiOra(l.ora)) lavoroAggiorna(l, { fine: f });
  }
  dbSalva(); if (ridisegna) tutto();
  const t = `${l.nome}: ${modo === 'fine' ? 'fatto' : 'fermo per oggi'} · ${fmtDurata(ore)}${l.cronoOre !== ore ? ` (in tutto ${fmtDurata(l.cronoOre)})` : ''}${dopo ? ` · continua ${nomeGiorno(dopo).toLowerCase()}` : ''}`;
  if (!silenzioso) avvisa(t, { etichetta: 'Annulla', fai: () => { Object.assign(l, prima); cronometro = copia; dbSalva(); tutto(); } });
  return t;
}

// (1/1, scelta del titolare) Lavoro di più giorni: le ore scritte a mano per i giorni di prima RESTANO, e un giorno nuovo aggiunge solo
// le sue (giorno 1 corretto da 5 a 7, giorno 2 cronometro 2 ore = 9, e la giornata 1 resta 7). Prima il giorno nuovo ripartiva dalle ore
// del cronometro e la correzione spariva. Nello stesso giorno resta la regola "vince l'ultima cosa fatta".
// Come: prima di aggiungere il giorno nuovo, le giornate già segnate prendono il numero scritto (in proporzione, se sono più d'una).
function tieniOreScritte(l, giorno) {
  const scritte = l.oreVere, crono = l.cronoOre || 0, gg = l.sessioni || [];
  if (scritte == null || Math.abs(scritte - crono) < 0.005) return;   // niente scritto a mano
  if (gg.some(x => x.data === giorno)) return;                        // stesso giorno: vince l'ultima cosa fatta
  const somma = gg.reduce((t, x) => t + (+x.ore || 0), 0);
  let nuove;
  if (gg.length && somma > 0) { nuove = gg.map(x => ({ ...x, ore: alMinuto((+x.ore || 0) * scritte / somma) })); nuove[nuove.length - 1].ore = alMinuto(scritte - nuove.slice(0, -1).reduce((t, x) => t + x.ore, 0)); }
  else if (l.data && l.data < giorno) nuove = [{ data: l.data, ore: scritte }];   // ore scritte senza cronometro: stanno sul primo giorno del lavoro
  else return;
  lavoroAggiorna(l, { sessioni: nuove, cronoOre: scritte });
}
// Segna delle ore su un lavoro, in un giorno. modo: 'fine' (e Fatto), 'stacco' (continua il prossimo giorno di lavoro),
// 'salva' / 'ore' (solo le ore). Restituisce come era prima (per "Annulla") e il giorno in cui continua.
function registraOre(l, giorno, ore, modo, proprio) {
  const prima = { oreVere: l.oreVere, cronoOre: l.cronoOre, fatto: l.fatto, sessioni: l.sessioni, data: l.data, date: l.date };
  tieniOreScritte(l, giorno);
  lavoroAggiorna(l, { cronoOre: alMinuto((l.cronoOre || 0) + ore) });   // più giorni ("stacco" e poi di nuovo "inizio") si sommano
  lavoroAggiorna(l, { oreVere: l.cronoOre });
  if (typeof allineaPersonale === 'function') allineaPersonale(l);   // (19/12 sera) il collaboratore prende le ore del cronometro
  aggiungiGiornata(l, giorno, ore);                                      // e ogni giornata resta segnata a parte
  if (modo === 'fine') lavoroSegnaFatto(l, true);
  const dopo = modo === 'stacco' ? continuaDopo(l, giorno, proprio) : '';
  return { prima, dopo };
}

// Ore dette a voce ("ho lavorato 8 ore da Rossi"): per chi si è dimenticato il cronometro.
// Si segnano sulla giornata di oggi. Se il cronometro era acceso su quel lavoro vince il numero detto
// (il cronometro viene spento senza contare il suo tempo). Dopo c'è sempre "Annulla".
// (7/12) "Lunedì ho fatto 8 ore" senza dire il cliente, e lunedì c'erano più lavori: si chiede quale
async function chiediLavoroPerOre(lista, cosa, ore, modo, giorno) {
  const quando = nomeGiorno(giorno).toLowerCase();
  const id = await chiediSceltaTra({
    titolo: `Di quale lavoro di ${quando}?`,
    testo: `${fmtDurata(ore)} da segnare: tocca il lavoro.`,
    scelte: lista.map(l => ({ valore: l.id, testo: l.nome, sotto: [l.cosa, l.fatto ? 'fatto' : 'da fare'].filter(Boolean).join(' · ') })),
  });
  const l = id == null ? null : lista.find(x => x.id === id);
  if (!l) { avvisa('Ore non segnate'); return; }
  segnaOreDette(l.nome, cosa, ore, modo, false, giorno, l);
}

function segnaOreDette(nome, cosa, ore, modo, silenzioso, giorno, scelto, nuovoVa) {
  ore = alMinuto(ore);
  const passato = giorno && giorno < tra(0) ? giorno : null;   // (7/12) "ieri ho fatto 8 ore": quel giorno, non oggi
  const nomeVero = nome ? (trovaCliente(nome)?.nome || nome) : null;
  const delCrono = lavoroDelCronometro();
  const sulCrono = !passato && delCrono && (!nomeVero || normalizza(nomeVero) === normalizza(delCrono.nome));
  let l, nota = '', creato = false, spostaA = null;
  if (sulCrono) l = delCrono;
  else if (passato) {
    const r = scelto ? { lavoro: scelto, nota: '' } : lavoroDelGiornoPassato(nome, cosa, passato, nuovoVa);
    if (r.sconosciuto) return chiediClienteSconosciuto(nome, v => segnaOreDette(v, cosa, ore, modo, false, giorno, null, true));   // (1/1)
    if (r.scegli) { chiediLavoroPerOre(r.scegli, cosa, ore, modo, passato); return `Di quale lavoro di ${nomeGiorno(passato).toLowerCase()}? Scegli`; }
    if (r.errore) { if (!silenzioso) avvisa(r.errore); return r.errore; }
    l = r.lavoro; nota = r.nota; creato = !!r.creato; spostaA = r.sposta ? passato : null;
  } else {
    const r = lavoroPerCronometro(nome, cosa, null, nuovoVa);
    if (r.sconosciuto) return chiediClienteSconosciuto(nome, v => segnaOreDette(v, cosa, ore, modo, false, giorno, null, true));   // (1/1)
    if (r.errore) { const t = r.errore.replace('"inizio da" e ', ''); if (!silenzioso) avvisa(t); return t; }
    l = r.lavoro; nota = r.nota; creato = nota === 'nuovo lavoro di oggi';
  }
  const crono = sulCrono ? JSON.parse(JSON.stringify(cronometro)) : null;
  if (sulCrono) cronometro = null;
  // Un lavoro da fare messo in un altro giorno, ma fatto "ieri": va su quel giorno (Annulla lo rimette dov'era)
  const daRimettere = spostaA ? { data: l.data, date: l.date } : null;
  if (spostaA) { lavoroAggiorna(l, { data: spostaA }); if (l.date) lavoroAggiorna(l, { date: [spostaA] }); }
  const { prima, dopo } = registraOre(l, passato || tra(0), ore, modo);
  if (daRimettere) Object.assign(prima, daRimettere);
  dbSalva(); tutto();
  const cosaFatta = modo === 'fine' ? 'fatto' : modo === 'stacco' ? (passato ? 'fermo' : 'fermo per oggi') : 'ore segnate';
  const t = `${l.nome}: ${cosaFatta}${passato ? ' ' + nomeGiorno(passato).toLowerCase() : ''} · ${fmtDurata(ore)}${l.cronoOre !== ore ? ` (in tutto ${fmtDurata(l.cronoOre)})` : ''}${dopo ? ` · continua ${nomeGiorno(dopo).toLowerCase()}` : ''}${nota ? ' · ' + nota : ''}`;
  if (!silenzioso) avvisa(t, { etichetta: 'Annulla', fai: () => {
    if (creato) lavoroRimuovi(l); else Object.assign(l, prima);
    if (crono) cronometro = crono;
    dbSalva(); tutto();
  } });
  return t;
}

// Dimenticato acceso: più di 10 ore dall'ultima volta che hai usato l'app, o app aperta un altro giorno → chiedo a che ora hai finito
function controllaCronometro() {
  if (!cronometro || cronometro.chiedi) return;
  // (30/12) In pausa nello stesso giorno: è una pausa, non un cronometro dimenticato. Il giorno dopo si chiede "Continua oggi?"
  if (inPausa(cronometro) && iso(new Date(cronometro.inizio)) === tra(0)) return;
  const rif = Math.max(cronometro.inizio, cronometro.ultimoAccesso || 0);
  // (1/1) "Sto ancora lavorando" detto oggi: per oggi non si richiede (prima la domanda tornava dopo 30 secondi)
  const dettoOggi = cronometro.ancora && iso(new Date(cronometro.ancora)) === tra(0);
  if (Date.now() - rif > 10 * MS_ORA || (iso(new Date(cronometro.inizio)) !== tra(0) && !dettoOggi)) { cronometro.chiedi = true; dbSalva(); disegnaAvvisiHome(); }
}
function segnaAccesso() {   // l'app è in uso: sposto avanti "ultimo accesso"
  if (cronometro && !cronometro.chiedi) { cronometro.ultimoAccesso = Date.now(); dbSalva(); }
}

function htmlCronometro() {
  // Il tempo che scorre è sulla carta del lavoro (tasto ▶/⏸). Qui resta solo la domanda "a che ora hai finito?"
  if (!cronometro || !cronometro.chiedi) return '';
  const c = cronometro;
  // (30/12) Era in pausa: l'ora in cui si è fermato è quella della pausa. Due tasti: continua oggi (un giorno in più e il tempo riparte) o era finito.
  if (inPausa(c)) {
    const da = c.pause[c.pause.length - 1].da;
    return `<div class="banner crono crono-chiedi"><span><strong>${sicuro(c.nome)}: ${nomeGiorno(iso(new Date(da))).toLowerCase()} ti sei fermato alle ${oraDi(da)}</strong>
        <small>Hai fatto ${fmtDurata(arrotondaOre(oreCronometro(c, da)))}. Continui oggi o era finito?</small></span>
      <div class="crono-tasti">
        <button type="button" class="salva" id="crono-continua-oggi">Continua oggi</button>
        <button type="button" class="secondario" id="crono-era-finito">Era finito</button>
      </div></div>`;
  }
  {
    const altroGiorno = iso(new Date(c.inizio)) !== tra(0);
    // Proposta: l'ora dell'ultimo uso dell'app (se quel giorno), altrimenti inizio + durata prevista, al massimo le 19
    const l = lavoroDelCronometro(), inizio = new Date(c.inizio);
    const sera = new Date(inizio); sera.setHours(19, 0, 0, 0);
    let prop = (c.ultimoAccesso && iso(new Date(c.ultimoAccesso)) === iso(inizio) && c.ultimoAccesso > c.inizio) ? c.ultimoAccesso
      : Math.min(c.inizio + ((l && l.durata) || 2) * MS_ORA, sera.getTime());
    if (prop <= c.inizio) prop = c.inizio + MS_ORA;
    return `<div class="banner crono crono-chiedi"><span><strong>${sicuro(c.nome)}: il cronometro è ancora acceso</strong>
        <small>Acceso ${nomeGiorno(iso(inizio)).toLowerCase()} alle ${oraDi(c.inizio)}. A che ora hai finito?</small></span>
      <input type="time" id="crono-ora" value="${oraDi(prop)}" aria-label="Ora di fine">
      <div class="crono-tasti">
        <button type="button" class="salva" id="crono-fine-ora">${iconaLinea('ok')}Finito</button>
        <button type="button" class="secondario" id="crono-stacco-ora">${altroGiorno ? 'Continua oggi' : 'Continua domani'}</button>
        <button type="button" class="secondario" id="crono-ancora">Sto ancora lavorando</button>
      </div></div>`;
  }
}

// (30/12) "Continua oggi": le ore fino a "fino" restano sul giorno in cui era partito, il lavoro prende anche oggi e il tempo riparte
function continuaOggi(fino, silenzioso) {
  const l = lavoroDelCronometro();
  const t = fermaCronometro('stacco', fino, true, false, tra(0));
  if (!l) { tutto(); if (!silenzioso) avvisa(t); return t; }
  avviaCronometro(null, null, true, l);
  const detto = `${l.nome}: continui oggi · il tempo è ripartito`;
  if (!silenzioso) avvisa(detto);
  return detto;
}
// (1/1, controllo generale) L'ora scritta in "A che ora hai finito?" vale nel giorno in cui il cronometro era partito; se viene prima
// dell'inizio è del giorno dopo (lavoro oltre la mezzanotte: 22:00 → 01:00 = 3 ore; prima era rifiutata). Mai nel futuro e mai più di
// 16 ore di fila (08:00 → "07:30" resta un errore, non 23 ore e mezza). 0 = ora che non va.
const ORE_MASSIME_DI_FILA = 16;
function oraFineCrono(c, hhmm) {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  const d = new Date(c.inizio); d.setHours(h || 0, m || 0, 0, 0);
  if (d.getTime() > c.inizio) return d.getTime();
  d.setDate(d.getDate() + 1);
  return d.getTime() <= Date.now() && d.getTime() - c.inizio <= ORE_MASSIME_DI_FILA * MS_ORA ? d.getTime() : 0;
}
function collegaCronometro() {
  if (!cronometro) return;
  const c = cronometro;
  if (c.chiedi && inPausa(c)) {
    const da = c.pause[c.pause.length - 1].da;
    $('crono-continua-oggi').onclick = () => continuaOggi(da);
    $('crono-era-finito').onclick = () => fermaCronometro('fine', da);
    return;
  }
  if (c.chiedi) {
    const fino = () => oraFineCrono(c, $('crono-ora').value);   // l'ora scelta, nel giorno in cui era partito (o dopo mezzanotte)
    const chiudi = modo => { const f = fino(); if (!(f > c.inizio)) return avvisa(`Scegli un'ora dopo le ${oraDi(c.inizio)}`); fermaCronometro(modo, f); };
    $('crono-fine-ora').onclick = () => chiudi('fine');
    $('crono-stacco-ora').onclick = () => { const f = fino(); if (!(f > c.inizio)) return avvisa(`Scegli un'ora dopo le ${oraDi(c.inizio)}`); if (iso(new Date(c.inizio)) !== tra(0)) continuaOggi(f); else fermaCronometro('stacco', f); };
    $('crono-ancora').onclick = () => { c.chiedi = false; c.ultimoAccesso = c.ancora = Date.now(); dbSalva(); disegnaAvvisiHome(); };
    return;
  }
}
// Il tempo sulla carta del lavoro scorre al secondo (solo mentre l'app è aperta: il conto vero è fatto con gli orari)
setInterval(() => {
  if (!cronometro || document.hidden || inPausa(cronometro)) return;
  const t = fmtCrono(oreCronometro(cronometro));
  document.querySelectorAll('[data-crono]').forEach(e => { e.textContent = t; });
}, 1000);
// Tasto ▶/⏸ sulla carta: tocco = parte / pausa / riprende; dito tenuto premuto = "stacco per oggi"
let _cronoPremuto = null, _cronoLungo = false;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.ca-play'); if (!b) return;
  _cronoLungo = false; clearTimeout(_cronoPremuto);
  _cronoPremuto = setTimeout(() => {
    const l = lavoroDaId(b.closest('.lavoro')?.dataset.id);
    if (!l || !cronometroDi(l)) return;           // lo stacco ha senso solo per il lavoro in corso
    _cronoLungo = true; vibra(); fermaCronometro('stacco');
  }, 600);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(_cronoPremuto), true));
document.addEventListener('contextmenu', e => { if (e.target.closest('.ca-play')) e.preventDefault(); });
// (30/12) In pausa, sotto i tasti della carta c'è "Continua domani": prima si poteva solo tenendo premuto, e nessuno lo trovava
document.addEventListener('click', e => {
  const b = e.target.closest('.ca-domani'); if (!b) return;
  e.stopPropagation();
  const l = lavoroDaId(b.closest('.lavoro')?.dataset.id);
  if (l && cronometroDi(l)) { vibra(); fermaCronometro('stacco'); }
}, true);
document.addEventListener('click', e => {
  const b = e.target.closest('.ca-play'); if (!b) return;
  e.stopPropagation();
  if (_cronoLungo) { _cronoLungo = false; return; }
  const l = lavoroDaId(b.closest('.lavoro')?.dataset.id); if (!l) return;
  const c = cronometroDi(l);
  vibra();
  _cronoDaTocco = true;   // (12/12, scelta del titolare) toccato il tasto: niente avviso "Iniziato", si vede già
  try { if (!c) avviaCronometro(l.nome, l.cosa, false, l); else if (inPausa(c)) riprendiCronometro(); else pausaCronometro(); } finally { _cronoDaTocco = false; }
}, true);   // prima degli altri gesti della carta

// Il tempo nella barretta si aggiorna da solo; "ultimo accesso" va avanti mentre usi l'app
setInterval(() => {
  if (!cronometro || document.hidden) return;
  const t = $('crono-tempo');
  if (t) t.textContent = fmtDurata(oreCronometro(cronometro));
  controllaCronometro();
}, 30000);
// (4/12) Passata la mezzanotte con l'app aperta o in sottofondo: "oggi" diventa il giorno nuovo.
// OGGI si leggeva solo all'apertura, così la mattina dopo il calendario mostrava ancora ieri e "domani" detto a voce sbagliava giorno.
function aggiornaOggi() {
  const ora = new Date(); ora.setHours(0, 0, 0, 0);
  if (ora.getTime() === OGGI.getTime()) return false;
  const eraOggi = scelto === iso(OGGI);
  OGGI.setTime(ora.getTime());
  if (eraOggi) { scelto = iso(OGGI); meseVisto = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1); }   // guardavi oggi: passi al giorno nuovo
  try { aggiornaCondominiSemestrali() && dbSalva(); } catch (e) {}
  tutto();
  return true;
}
setInterval(() => { if (!document.hidden) { aggiornaOggi(); segnaAccesso(); } }, 5 * 60000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) segnaAccesso();          // esci dall'app: ricordo quando
  else { aggiornaOggi(); controllaCronometro(); disegnaAvvisiHome(); segnaAccesso(); }   // rientri: giorno giusto, poi controllo, poi aggiorno
});
