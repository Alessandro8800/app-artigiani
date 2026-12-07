// Parte 23: l'assistente con gli attrezzi (7/12/2026, passo 1 — proposta in prove/assistente-attrezzi.html)
// Invece di smistare la frase in 7 caselle, l'assistente riceve gli ATTREZZI dell'app (gli stessi dei tasti) e sceglie
// quali usare: può guardare prima di agire, fare più cose con una frase, e chiedere quando non è sicuro.
//
// Per ora è acceso solo sul computer per le prove: localStorage 'assistenteNuovo' = '1' (vedi assistenteNuovoAcceso).
// Sul telefono del fratello resta l'assistente di prima (06), finché la "gara" sulle frasi registrate non dice che è meglio.
//
// Ogni attrezzo: { nome, descrizione, campi (schema JSON), fai(input, giro) }.
//  - fai restituisce quello che l'AI legge (oggetto semplice); per errori { errore: '...' }.
//  - Gli attrezzi che cambiano qualcosa aggiungono a giro.fatti una frase ("Rossi: blu") e a giro.annulla come tornare indietro.
//  - Nuovo lavoro, pagamento, costo, nota, tempo e preventivo per ora passano dal canale di prima (giro.comePrima):
//    finiscono in "Da confermare" come oggi. Diventeranno "subito con Annulla" al passo 3.
// Regola per il futuro: ogni funzione nuova fatta a mano va aggiunta anche qui, così la voce la sa fare subito.

const assistenteNuovoAcceso = () => { try { return SUL_COMPUTER && localStorage.getItem('assistenteNuovo') === '1'; } catch (e) { return false; } };
const GIRI_MASSIMI = 6;   // quante volte l'AI può usare attrezzi per una frase sola, poi si ferma
// Velocità (gara del 7/12): l'AI riceve subito clienti e lavori vicini (contestoPerAI), così di solito basta UNA chiamata.
// Dopo attrezzi che FANNO qualcosa il giro finisce lì: l'avviso lo scrive l'app, senza richiamare l'AI.
// Solo dopo questi serve un altro giro (l'AI deve leggere il risultato):
const SERVE_ALTRO_GIRO = new Set(['cerca_cliente', 'lavori_del_giorno', 'lavori_del_cliente', 'chiedi_quale']);
const GIORNI_CONTESTO = [-7, 14];   // lavori da una settimana fa a due settimane avanti
// Quanto ragiona Haiku prima di rispondere (la gara dice quale tenere)
let MODO_AI_ATTREZZI = { thinking: { type: 'disabled' } };

// I colori delle etichette detti a parole (gli stessi di COLORI in 01)
const COLORI_A_PAROLE = { rosso: '#d64545', arancione: '#e08a2e', arancio: '#e08a2e', giallo: '#d4b11f', verde: '#3d9a5b',
  azzurro: '#3b82c4', blu: '#3b82c4', celeste: '#3b82c4', viola: '#8a5cc7', lilla: '#8a5cc7', rosa: '#e05591', nessuno: '', niente: '' };

// Un giorno detto a parole ("domani", "giovedì", "2026-12-10") → AAAA-MM-GG. passato = "lunedì" è quello appena passato.
function giornoDaParole(detto, passato) {
  const t = String(detto || '').trim();
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  if (passato) { const g = giornoPassatoDetto(t, t); if (g) return g; }
  return parseDataRelativa(t);
}
// Tutti i clienti che possono essere quello detto (per chiedere "quale?" invece di indovinare)
function clientiSimili(nome) {
  const n = normalizza(nome || ''); if (!n) return [];
  const tutti = clientiConosciuti();
  const esatto = tutti.filter(c => normalizza(c.nome) === n);
  if (esatto.length) return esatto;
  const parole = paroleNome(nome);
  return parole.length ? tutti.filter(c => { const cn = paroleNome(c.nome); return parole.every(p => cn.includes(p)); }) : [];
}
// Come l'AI vede un lavoro: corto, con l'id da usare negli altri attrezzi
const lavoroPerAI = l => ({ id: l.id, cliente: l.nome, giorno: l.data, ora: oraVera(l.ora) || null, cosa: l.cosa || '', prezzo: l.prezzo ?? null,
  durata_ore: l.durata || null, fatto: !!l.fatto, promemoria: !!l.memo });
const lavoroDaIdAI = id => { const l = lavoroDaId(id); if (!l) throw new Error(`nessun lavoro con id ${id}: cercalo prima con lavori_del_giorno o lavori_del_cliente`); return l; };

// Un'operazione "come prima" (stessi campi del vecchio assistente): finisce in "Da confermare" come oggi
const comePrima = tipo => (input, giro) => { giro.comePrima.push({ tipo, ...input }); return { ok: true, nota: 'messo in Da confermare: lo controlla lui' }; };

const ATTREZZI = [
  // ---------- GUARDARE (non cambiano niente) ----------
  { nome: 'cerca_cliente', descrizione: 'Trova i clienti che corrispondono a un nome detto (anche solo il cognome o con errori di dettatura). Usalo prima di agire su un cliente: se ne trovi più di uno e la frase non basta a capire quale, usa chiedi_quale.',
    campi: { nome: { type: 'string', description: 'il nome come detto' } }, obbligatori: ['nome'],
    fai: ({ nome }) => {
      const simili = clientiSimili(nome);
      return { trovati: simili.slice(0, 8).map(c => ({ nome: c.nome, tipo: c.tipo || null, colore: (COLORI.find(([x]) => x === c.colore) || [, null])[1] })) };
    } },
  { nome: 'lavori_del_giorno', descrizione: 'I lavori e i promemoria di un giorno, con il loro id. Usalo per "sposta quello di giovedì", "cosa ho domani", "ho finito" (oggi).',
    campi: { giorno: { type: 'string', description: 'il giorno come detto: "oggi", "domani", "giovedì", "25 novembre", oppure AAAA-MM-GG' },
      passato: { type: 'boolean', description: 'true se parla di un giorno passato ("lunedì ho fatto…", "cosa ho fatto ieri")' } }, obbligatori: ['giorno'],
    fai: ({ giorno, passato }) => {
      const g = giornoDaParole(giorno, passato);
      if (!g) return { errore: `non capisco il giorno "${giorno}"` };
      return { giorno: g, lavori: lavori.filter(l => l.data === g || (l.date && l.date.includes(g))).map(lavoroPerAI) };
    } },
  { nome: 'lavori_del_cliente', descrizione: 'Gli ultimi lavori fatti e i prossimi da fare di un cliente, con il loro id.',
    campi: { nome: { type: 'string', description: 'il nome esatto del cliente (da cerca_cliente)' } }, obbligatori: ['nome'],
    fai: ({ nome }) => {
      const suoi = lavori.filter(l => !l.memo && normalizza(l.nome) === normalizza(nome));
      if (!suoi.length) return { errore: `nessun lavoro per "${nome}": controlla il nome con cerca_cliente` };
      const oggi = tra(0);
      return { fatti_ultimi: suoi.filter(l => l.data < oggi || l.fatto).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5).map(lavoroPerAI),
        prossimi: suoi.filter(l => l.data >= oggi && !l.fatto).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 5).map(lavoroPerAI) };
    } },

  // ---------- FARE: subito, con Annulla ----------
  { nome: 'colore_cliente', descrizione: 'Cambia il colore dell\'etichetta di un cliente.',
    campi: { nome: { type: 'string', description: 'il nome esatto del cliente (da cerca_cliente)' },
      colore: { type: 'string', enum: Object.keys(COLORI_A_PAROLE), description: 'il colore detto; "nessuno" toglie il colore' } }, obbligatori: ['nome', 'colore'],
    fai: ({ nome, colore }, giro) => {
      const c = trovaCliente(nome); if (!c) return { errore: `cliente "${nome}" non trovato: usa cerca_cliente` };
      const nuovo = COLORI_A_PAROLE[normalizza(colore)];
      if (nuovo === undefined) return { errore: `colore "${colore}" sconosciuto` };
      const e = prendiExtra(c.nome), prima = e.colore || '';
      e.colore = nuovo;
      giro.fatti.push(`${c.nome}: ${nuovo ? normalizza(colore) : 'senza colore'}`);
      giro.annulla.push(() => { prendiExtra(c.nome).colore = prima; });
      return { ok: true };
    } },
  { nome: 'segna_fatto', descrizione: 'Segna un lavoro come fatto (o lo rimette da fare). Serve l\'id del lavoro.',
    campi: { id_lavoro: { type: 'string' }, fatto: { type: 'boolean', description: 'true = fatto, false = rimetti da fare' } }, obbligatori: ['id_lavoro', 'fatto'],
    fai: ({ id_lavoro, fatto }, giro) => {
      const l = lavoroDaIdAI(id_lavoro), prima = !!l.fatto;
      if (prima === !!fatto) return { ok: true, nota: 'era già così' };
      if (fatto && cronometroDi(l)) fermaCronometro('salva', Date.now(), true, false);
      lavoroSegnaFatto(l, !!fatto);
      giro.fatti.push(`${l.nome}: ${fatto ? 'fatto' : 'di nuovo da fare'}`);
      giro.annulla.push(() => lavoroSegnaFatto(l, prima));
      return { ok: true, senza_prezzo: fatto && l.prezzo == null ? 'il lavoro non ha prezzo: diglielo' : undefined };
    } },
  { nome: 'cambia_lavoro', descrizione: 'Cambia prezzo, durata, ora o cosa c\'è da fare di un lavoro. Metti solo i campi detti.',
    campi: { id_lavoro: { type: 'string' }, prezzo: { type: 'number', description: 'euro' }, durata_ore: { type: 'number' },
      ora: { type: 'string', description: '"HH:MM", oppure "" per togliere l\'ora' }, cosa: { type: 'string' } }, obbligatori: ['id_lavoro'],
    fai: (inp, giro) => {
      const l = lavoroDaIdAI(inp.id_lavoro), campi = {}, detto = [];
      if (inp.prezzo != null && inp.prezzo >= 0) { campi.prezzo = arrotonda(inp.prezzo); detto.push(euro(campi.prezzo)); }
      if (inp.durata_ore > 0) { campi.durata = Math.round(inp.durata_ore * 2) / 2; detto.push(nomeDurata(campi.durata)); }
      if (inp.ora != null) { const o = inp.ora === '' ? '' : oraLavoro(inp.ora); if (inp.ora === '' || o) { campi.ora = o; detto.push(o ? 'alle ' + o.replace(/^0/, '') : 'senza ora'); } }
      if (inp.cosa) { campi.cosa = maiuscola(inp.cosa.trim()); detto.push(campi.cosa); }
      if (!detto.length) return { errore: 'niente da cambiare' };
      const prima = Object.fromEntries(Object.keys(campi).map(k => [k, l[k]]));
      lavoroAggiorna(l, campi);
      giro.fatti.push(`${l.nome}: ${detto.join(', ')}`);
      giro.annulla.push(() => lavoroAggiorna(l, prima));
      return { ok: true };
    } },
  { nome: 'sposta_lavoro', descrizione: 'Sposta un lavoro a un altro giorno. Serve l\'id del lavoro.',
    campi: { id_lavoro: { type: 'string' }, giorno: { type: 'string', description: 'il nuovo giorno come detto ("venerdì", "domani", "25 novembre") o AAAA-MM-GG' } }, obbligatori: ['id_lavoro', 'giorno'],
    fai: ({ id_lavoro, giorno }, giro) => {
      const l = lavoroDaIdAI(id_lavoro), g = giornoDaParole(giorno, false);
      if (!g) return { errore: `non capisco il giorno "${giorno}"` };
      if (g === l.data) return { ok: true, nota: 'era già quel giorno' };
      const prima = { data: l.data, date: l.date ? [...l.date] : undefined };
      const d = Math.round((daIso(g) - daIso(l.data)) / 86400000);
      lavoroAggiorna(l, { data: g });
      if (l.date) lavoroAggiorna(l, { date: l.date.map(x => { const y = daIso(x); y.setDate(y.getDate() + d); return iso(y); }) });
      giro.fatti.push(`${l.nome}: spostato a ${nomeGiorno(g).toLowerCase()}`);
      giro.annulla.push(() => lavoroAggiorna(l, prima));
      return { ok: true, nuovo_giorno: g };
    } },

  // ---------- QUANDO NON È SICURO: chiede ----------
  { nome: 'chiedi_quale', descrizione: 'Chiedi a lui di scegliere quando la frase può voler dire più cose (due clienti con lo stesso cognome, più lavori quel giorno). Mostra dei tasti; restituisce il valore scelto, o null se annulla.',
    campi: { domanda: { type: 'string', description: 'corta, es. "Quale Rossi?"' },
      scelte: { type: 'array', items: { type: 'object', properties: { testo: { type: 'string' }, sotto: { type: 'string' }, valore: { type: 'string' } }, required: ['testo', 'valore'] } } },
    obbligatori: ['domanda', 'scelte'],
    fai: async ({ domanda, scelte }) => {
      const v = await chiediSceltaTra({ titolo: domanda, scelte: (scelte || []).slice(0, 6).map(s => ({ testo: s.testo, sotto: s.sotto, valore: s.valore })) });
      return v == null ? { scelto: null, nota: 'ha annullato: non fare niente' } : { scelto: v };
    } },

  // ---------- FARE come prima: finiscono in "Da confermare" ----------
  { nome: 'nuovo_lavoro', descrizione: 'Un lavoro nuovo da fare per un cliente (nuovo o già noto). Scrivi i dati come detti, non calcolare date.',
    campi: { nome: { type: 'string' }, lavoro: { type: 'string', description: 'cosa fare' }, data: { type: 'string', description: 'il giorno come detto' },
      importo: { type: 'number', description: 'prezzo in euro' }, ora: { type: 'string', description: '"HH:MM" se detta' }, ore: { type: 'number', description: 'quanto dura, in ore' },
      ripeti: { type: 'string', enum: ['sett', '2sett', 'mese'], description: 'se si ripete: ogni settimana, ogni due settimane, ogni mese' },
      indirizzo: { type: 'string' }, testo: { type: 'string', description: 'altri dettagli detti (telefono, cancello…)' } }, obbligatori: ['nome', 'lavoro'],
    fai: comePrima('cliente') },
  { nome: 'pagamento', descrizione: 'Soldi ricevuti o dovuti da un cliente (pagato, acconto, saldo, mi deve).',
    campi: { nome: { type: 'string' }, importo: { type: 'number' }, parte: { type: 'number', description: 'frazione se dice "metà", "un terzo" senza cifra' },
      lavoro: { type: 'string' }, testo: { type: 'string' } }, obbligatori: ['nome'], fai: comePrima('pagamento') },
  { nome: 'costo', descrizione: 'Una spesa fatta da lui (materiali, gasolio, attrezzi, noleggio), per un cliente o generale.',
    campi: { importo: { type: 'number' }, testo: { type: 'string', description: 'cosa ha comprato' }, nome: { type: 'string', description: 'cliente, se detto' },
      lavoro: { type: 'string' } }, obbligatori: [], fai: comePrima('costo') },
  { nome: 'nota', descrizione: 'Un appunto o un promemoria ("ricordami venerdì di…", "i Verdi hanno il cane").',
    campi: { testo: { type: 'string' }, nome: { type: 'string', description: 'cliente, se detto' }, data: { type: 'string', description: 'il giorno, se detto' },
      sottotipo: { type: 'string', enum: ['lavoro', 'cliente'], description: '"cliente" = informazione che vale sempre per quel cliente' } }, obbligatori: ['testo'],
    fai: comePrima('nota') },
  { nome: 'tempo', descrizione: 'Il cronometro del lavoro, ADESSO: "inizio da Rossi" = inizio; "pausa pranzo" = pausa; "riprendo", "si ricomincia" = riprendi; "ho finito da Rossi" = fine (anche se oggi non ha lavori: ci pensa l\'app). Le ore fatte dette ("oggi 6 ore dalla Bianchi, domani continuo", "ieri 4 ore") = stacco con le ore, e basta.',
    campi: { azione: { type: 'string', enum: ['inizio', 'pausa', 'riprendi', 'stacco', 'fine'] }, nome: { type: 'string' }, lavoro: { type: 'string' },
      ore: { type: 'number' }, data: { type: 'string', description: '"ieri", "l\'altro ieri" o il giorno della settimana, se passato' } }, obbligatori: ['azione'],
    fai: comePrima('tempo') },
  { nome: 'preventivo', descrizione: 'SOLO se chiede a te di fare adesso un preventivo e descrive il lavoro ("fammi il preventivo per…"). Se dice che un cliente VUOLE un preventivo, o "ricordami il preventivo", è una nota.',
    campi: { nome: { type: 'string' }, lavoro: { type: 'string' }, testo: { type: 'string', description: 'la descrizione detta' } }, obbligatori: ['lavoro'],
    fai: comePrima('preventivo') },
];
// Come li vede l'API (tools)
const ATTREZZI_API = ATTREZZI.map(a => ({ name: a.nome, description: a.descrizione,
  input_schema: { type: 'object', properties: a.campi, required: a.obbligatori || [] } }));

// Quello che l'app sa già, scritto corto: clienti e lavori vicini con il loro id
function contestoPerAI() {
  const clienti = clientiConosciuti().slice(0, 300).map(c => c.nome + (c.tipo && normalizza(c.tipo) !== 'privato' ? ` (${c.tipo})` : '')).join('; ');
  const [da, a] = GIORNI_CONTESTO.map(tra);
  const vicini = lavori.filter(l => l.data >= da && l.data <= a).sort((x, y) => (x.data + (oraVera(x.ora) || '')).localeCompare(y.data + (oraVera(y.ora) || ''))).slice(0, 120)
    .map(l => [`id ${l.id}`, `${l.data} ${nomeGiorno(l.data).split(' ')[0].toLowerCase()}`, oraVera(l.ora) || '', l.memo ? 'PROMEMORIA' : l.nome, l.cosa || '',
      l.prezzo != null ? euro(l.prezzo) : '', l.durata ? l.durata + ' h' : '', l.fatto ? 'fatto' : ''].filter(Boolean).join(' | '));
  return `CLIENTI: ${clienti || 'nessuno'}
LAVORI dal ${da} al ${a}:
${vicini.join('\n') || 'nessuno'}`;
}

function istruzioniAttrezzi() {
  const chi = datiAttivita.descrizione ? `un artigiano italiano (${datiAttivita.descrizione})` : 'un artigiano italiano';
  return `Sei l'assistente dell'app di ${chi}. Lui ti parla mentre lavora: frasi corte, a volte dettate male.
Fai quello che chiede usando gli attrezzi. Regole:
- Qui sotto hai già i clienti e i lavori vicini con il loro id: usali direttamente, senza cercarli. Usa gli attrezzi per guardare solo se ti serve altro (un giorno fuori da questi, i lavori vecchi di un cliente). Non inventare id, nomi, date o importi.
- Usa per i clienti il nome esatto della lista. Se il nome detto non è nella lista, scrivilo come detto.
- Se la frase può voler dire più cose e non lo capisci dai dati, usa chiedi_quale. Se lui annulla, non fare niente.
- Una frase può chiedere più cose: falle tutte. Ma non aggiungere note che ripetono quello che hai già messo con un altro attrezzo.
- Se fa una domanda, guarda con gli attrezzi e rispondi.
- I giorni scrivili come detti ("domani", "giovedì"); non calcolare date.
- Un lavoro detto ("domani da Ferrari potatura") è sempre un lavoro NUOVO (nuovo_lavoro), anche se ce n'è uno simile in lista: lui controlla. Sposta un lavoro solo se dice sposta, rimanda, anticipa.
- Un promemoria o una nota detti si creano sempre, anche se ce n'è uno simile. "Il cliente vuole un preventivo" è una nota.
- Non scrivere ragionamenti né spiegazioni: chiama subito gli attrezzi. Quando fai qualcosa non scrivere niente: l'avviso lo fa l'app. Scrivi solo per rispondere a una domanda: UNA frase corta in italiano, niente elenchi né formattazione.
Oggi è ${nomeGiorno(tra(0)).toLowerCase()} (${tra(0)}).

${contestoPerAI()}`;
}

// Il giro completo per una frase: chiede, esegue gli attrezzi, richiede, finché l'AI ha finito (al massimo GIRI_MASSIMI volte).
// Restituisce { risposta, fatti, comePrima } (serve anche ai test).
async function assistenteConAttrezzi(testo) {
  const giro = { fatti: [], annulla: [], comePrima: [] };
  const messages = [{ role: 'user', content: testo }];
  const system = istruzioniAttrezzi();   // una volta sola: uguale in tutti i giri
  let risposta = '', errori = 0;
  sagomaAI(1);
  try {
    for (let n = 0; n < GIRI_MASSIMI; n++) {
      const r = await chiamaClaudeMessaggi({ system, messages, tools: ATTREZZI_API, max_tokens: 1500, ...MODO_AI_ATTREZZI });
      const blocchi = Array.isArray(r.content) ? r.content : [];
      messages.push({ role: 'assistant', content: blocchi });
      risposta = blocchi.filter(b => b.type === 'text').map(b => b.text || '').join(' ').trim() || risposta;
      const usi = blocchi.filter(b => b.type === 'tool_use');
      if (r.stop_reason !== 'tool_use' || !usi.length) break;
      const risultati = [];
      for (const u of usi) {
        const a = ATTREZZI.find(x => x.nome === u.name);
        let esito, errore = false;
        try { esito = a ? await a.fai(u.input || {}, giro) : { errore: `attrezzo ${u.name} sconosciuto` }; }
        catch (e) { esito = { errore: e.message || String(e) }; }
        if (esito && esito.errore) { errore = true; errori++; }
        risultati.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(esito ?? { ok: true }), ...(errore ? { is_error: true } : {}) });
      }
      messages.push({ role: 'user', content: risultati });   // tutti i risultati insieme, in un solo messaggio
      // Ha solo FATTO cose ed è andato tutto bene: finito, senza richiamare l'AI (l'avviso lo scrive l'app)
      if (!errori && usi.every(u => !SERVE_ALTRO_GIRO.has(u.name))) break;
      errori = 0;
    }
  } finally { sagomaAI(-1); }
  return { risposta, ...giro };
}

// Dalla voce o dalla casella "Scrivi": fa il giro e mostra cosa è successo
async function frasePerAssistenteNuovo(testo) {
  if (fraseVuota(testo)) { avvisa('Non ho segnato niente'); return; }
  let g;
  try { g = await assistenteConAttrezzi(testo); }
  catch (e) { aggiungiVoceInbox(testo, { operations: [{ tipo: 'nota', testo }], _fallback: true, _motivo: motivoErroreAI(e) }); return; }
  if (g.fatti.length) tutto();
  if (g.comePrima.length) aggiungiVoceInbox(testo, { operations: g.comePrima });   // il suo avviso ("1 voce da confermare")
  if (g.fatti.length) {
    const annullaTutto = () => { [...g.annulla].reverse().forEach(f => { try { f(); } catch (e) {} }); tutto(); };
    avvisa(g.fatti.join(' · '), { etichetta: 'Annulla', fai: annullaTutto });
  } else if (!g.comePrima.length) {
    mostraRispostaAI(g.risposta || 'Non ho capito: riprova con altre parole.');
  }
}
// La risposta a una domanda ("quanto mi deve Rossi?"): una finestrella con OK
function mostraRispostaAI(testo) {
  const pop = document.createElement('div');
  pop.className = 'prev-info-pop';
  pop.innerHTML = `<div class="prev-info-box"><p class="risposta-ai">${sicuro(testo)}</p><button type="button" class="salva">Ok</button></div>`;
  pop.onclick = e => { if (e.target === pop || e.target.closest('button')) pop.remove(); };
  document.body.appendChild(pop);
}
