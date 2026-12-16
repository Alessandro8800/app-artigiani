// Parte 23: l'assistente con gli attrezzi (7/12/2026 — proposta in prove/assistente-attrezzi.html, gare in prove/gara-risultati.md)
// Invece di smistare la frase in 7 caselle, l'assistente riceve gli ATTREZZI dell'app (gli stessi dei tasti) e sceglie
// quali usare: può guardare prima di agire, fare più cose con una frase, e chiedere quando non è sicuro.
//
// Acceso dappertutto, anche sul telefono (deciso dal titolare il 7/12/2026).
// Interruttore d'emergenza: localStorage 'assistenteNuovo' = '0' torna all'assistente di prima (06), che resta nel codice.
//
// Ogni attrezzo: { nome, descrizione, campi (schema JSON), fai(input, giro) }.
//  - fai restituisce quello che l'AI legge (oggetto semplice); per errori { errore: '...' }.
//  - Gli attrezzi che cambiano qualcosa lo fanno SUBITO: aggiungono a giro.fatti una frase ("Rossi: blu"), a giro.annulla
//    come tornare indietro (il tasto Annulla dell'avviso) e a giro.fatte l'operazione fatta (per la gara e i test).
//  - Se manca un dato importante (chi, cosa, quando, la cifra) o la cosa è strana, NON indovinano: va in "Da confermare"
//    (vaInConferma), con scritto cosa manca. Il prezzo di un lavoro non è importante: c'è già "Metti prezzo".
//  - Cronometro e preventivo passano dal canale di prima (giro.comePrima): fanno già subito quello che devono.
//  - Cancellare: chiede SEMPRE prima.
// Regola per il futuro: ogni funzione nuova fatta a mano va aggiunta anche qui, così la voce la sa fare subito.

const assistenteNuovoAcceso = () => { try { return localStorage.getItem('assistenteNuovo') !== '0'; } catch (e) { return true; } };
const GIRI_MASSIMI = 6;   // quante volte l'AI può usare attrezzi per una frase sola, poi si ferma (anche tetto di spesa per frase)
// Velocità (gara del 7/12): l'AI riceve subito clienti, lavori vicini e chi deve soldi (contestoPerAI), così di solito basta
// UNA chiamata. Dopo attrezzi che FANNO qualcosa il giro finisce lì: l'avviso lo scrive l'app, senza richiamare l'AI.
// Solo dopo questi serve un altro giro (l'AI deve leggere il risultato):
const SERVE_ALTRO_GIRO = new Set(['cerca_cliente', 'lavori_del_giorno', 'lavori_del_cliente', 'soldi_cliente', 'conti_periodo', 'chiedi_quale']);
const GIORNI_CONTESTO = [-7, 14];   // lavori da una settimana fa a due settimane avanti
// Quanto ragiona Haiku prima di rispondere: spento (gara 3: più veloce e preciso del ragionamento "leggero")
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
  return clientiConParole(nome, tutti);
}
// Come l'AI vede un lavoro: corto, con l'id da usare negli altri attrezzi
const lavoroPerAI = l => ({ id: l.id, cliente: l.nome, giorno: l.data, ora: oraVera(l.ora) || null, cosa: l.cosa || '', prezzo: l.prezzo ?? null,
  durata_ore: l.durata || null, fatto: !!l.fatto, promemoria: !!l.memo });
const lavoroDaIdAI = id => { const l = lavoroDaId(id); if (!l) throw new Error(`nessun lavoro con id ${id}: cercalo prima con lavori_del_giorno o lavori_del_cliente`); return l; };
const giornoBreve = d => nomeGiorno(d).toLowerCase();

// Un'operazione "come prima" (stessi campi del vecchio assistente): cronometro e preventivo, che fanno già subito
const comePrima = tipo => (input, giro) => { giro.comePrima.push({ tipo, ...input }); return { ok: true }; };
// Manca un dato importante o la cosa è strana: in "Da confermare" (la carta mostra cosa manca), con il motivo nell'avviso
function vaInConferma(giro, op, perche) {
  giro.comePrima.push(op);
  giro.inConferma.push(perche);
  return { ok: true, nota: `messo in Da confermare (${perche}): lo controlla lui. Non chiedere altro.` };
}
// Una nota aggiunta a un testo che c'era già (scheda del cliente, note del lavoro); restituisce come tornare indietro
function aggiungiRiga(ogg, campo, riga) {
  const prima = ogg[campo];
  ogg[campo] = prima ? String(prima).trim() + '\n' + riga : riga;
  return () => { if (prima === undefined) delete ogg[campo]; else ogg[campo] = prima; };
}
// Il lavoro di un cliente di cui parla ("per la potatura"): quello con la parola detta, il più vicino a oggi
function lavoroDiCuiParla(nome, parole) {
  const suoi = lavori.filter(l => !l.memo && l.nome === nome).sort((a, b) => Math.abs(daIso(a.data) - OGGI) - Math.abs(daIso(b.data) - OGGI));
  return lavoroDetto(suoi.map(l => ({ id: String(l.id), l })), parole)?.l || null;   // stessa scelta delle Conferme (03)
}

const ATTREZZI = [
  // ---------- GUARDARE (non cambiano niente) ----------
  { nome: 'cerca_cliente', descrizione: 'Trova i clienti che corrispondono a un nome detto (anche solo il cognome o con errori di dettatura). Serve solo se il nome non è chiaro nella lista CLIENTI.',
    campi: { nome: { type: 'string', description: 'il nome come detto' } }, obbligatori: ['nome'],
    fai: ({ nome }) => {
      const simili = clientiSimili(nome);
      return { trovati: simili.slice(0, 8).map(c => ({ nome: c.nome, tipo: c.tipo || null, colore: (COLORI.find(([x]) => x === c.colore) || [, null])[1] })) };
    } },
  { nome: 'lavori_del_giorno', descrizione: 'I lavori e i promemoria di un giorno fuori da quelli già nella lista LAVORI, con il loro id.',
    campi: { giorno: { type: 'string', description: 'il giorno come detto: "oggi", "domani", "giovedì", "25 novembre", oppure AAAA-MM-GG' },
      passato: { type: 'boolean', description: 'true se parla di un giorno passato ("lunedì ho fatto…", "cosa ho fatto ieri")' } }, obbligatori: ['giorno'],
    fai: ({ giorno, passato }) => {
      const g = giornoDaParole(giorno, passato);
      if (!g) return { errore: `non capisco il giorno "${giorno}"` };
      return { giorno: g, lavori: lavori.filter(l => l.data === g || (l.date && l.date.includes(g))).map(lavoroPerAI) };
    } },
  { nome: 'lavori_del_cliente', descrizione: 'Gli ultimi lavori fatti e i prossimi da fare di un cliente, con il loro id (anche quelli lontani nel tempo).',
    campi: { nome: { type: 'string', description: 'il nome esatto del cliente' } }, obbligatori: ['nome'],
    fai: ({ nome }) => {
      const suoi = lavori.filter(l => !l.memo && normalizza(l.nome) === normalizza(nome));
      if (!suoi.length) return { errore: `nessun lavoro per "${nome}": controlla il nome con cerca_cliente` };
      const oggi = tra(0);
      return { fatti_ultimi: suoi.filter(l => l.data < oggi || l.fatto).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5).map(lavoroPerAI),
        prossimi: suoi.filter(l => l.data >= oggi && !l.fatto).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 5).map(lavoroPerAI) };
    } },
  { nome: 'soldi_cliente', descrizione: 'Quanto deve un cliente, per quali lavori, e i suoi ultimi pagamenti. Per "quanto mi deve Rossi?", "Rossi ha pagato?".',
    campi: { nome: { type: 'string', description: 'il nome esatto del cliente' } }, obbligatori: ['nome'],
    fai: ({ nome }) => {
      const c = trovaCliente(nome); if (!c) return { errore: `cliente "${nome}" non trovato` };
      const k = conto(c.nome);
      return { cliente: c.nome, deve: k.dovuto, lavori_da_pagare: k.daPagare.map(l => ({ giorno: l.data, cosa: l.cosa || '', prezzo: l.prezzo, manca: l.resta })),
        acconti_per_lavori_da_fare: Object.values(k.acconti || {}).reduce((t, x) => t + x, 0) || undefined,
        ultimi_pagamenti: k.ricevuti.slice(-5).map(p => ({ giorno: p.data, importo: p.importo, nota: p.nota || undefined })) };
    } },
  { nome: 'conti_periodo', descrizione: 'I conti di un periodo: quanto ha lavorato (valore dei lavori fatti), incassato, speso, guadagnato, ore. Per "quanto ho fatto a novembre?", "quanto ho incassato questa settimana?".',
    campi: { da: { type: 'string', description: 'primo giorno AAAA-MM-GG' }, a: { type: 'string', description: 'ultimo giorno AAAA-MM-GG' } }, obbligatori: ['da', 'a'],
    fai: ({ da, a }) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(da || '') || !/^\d{4}-\d{2}-\d{2}$/.test(a || '')) return { errore: 'date come AAAA-MM-GG' };
      const k = contiDi(da, a);
      return { da, a, lavori_fatti: k.fatti.length, valore_lavori_fatti: k.ricavi, costi_dei_lavori: k.costi, spese_generali: k.speseAtt,
        guadagno: k.utile, come_si_calcola_il_guadagno: 'valore_lavori_fatti - costi_dei_lavori - spese_generali',
        soldi_incassati: k.incassato, nota_incassati: 'gli incassati sono i soldi ricevuti nel periodo, anche per lavori vecchi: non entrano nel guadagno',
        ore: k.ore, costi_stimati: k.stima ? 'una parte dei costi dei lavori è stimata' : undefined };
    } },

  // ---------- FARE: subito, con Annulla ----------
  { nome: 'nuovo_lavoro', descrizione: 'Un lavoro nuovo da fare per un cliente (nuovo o già noto). Lo mette subito in calendario. Scrivi i dati come detti.',
    campi: { nome: { type: 'string', description: 'il cliente: nome esatto della lista, o come detto se è nuovo' }, lavoro: { type: 'string', description: 'cosa fare' },
      data: { type: 'string', description: 'il giorno come detto ("domani", "giovedì", "il 20")' },
      importo: { type: 'number', description: 'prezzo in euro, se detto' }, ora: { type: 'string', description: '"HH:MM" se detta' }, ore: { type: 'number', description: 'quanto dura, in ore' },
      ripeti: { type: 'string', enum: ['sett', '2sett', 'mese'], description: 'se si ripete: ogni settimana, ogni due settimane, ogni mese' },
      indirizzo: { type: 'string' }, testo: { type: 'string', description: 'altri dettagli detti (telefono, cancello…)' } }, obbligatori: ['lavoro'],
    fai: (inp, giro) => {
      const op = { tipo: 'cliente', ...inp };
      const o = validaOperazione(op, giro.frase);
      if (inp.ripeti) o.ripeti = inp.ripeti;
      const data = o.data ? parseDataRelativa(o.data) : null;
      const manca = [!o.nome && 'il cliente', !o.lavoro && 'il lavoro', !data && 'il giorno'].filter(Boolean);
      if (manca.length) return vaInConferma(giro, op, `manca ${manca.join(' e ')}`);
      if (o.ripeti) return vaInConferma(giro, op, 'si ripete: scegli fino a quando');
      if (data < tra(0)) return vaInConferma(giro, op, `${giornoBreve(data)} è già passato`);
      const cli = trovaCliente(o.nome), nome = cli ? cli.nome : o.nome;
      const nuovo = { id: nuovoIdLavoro(), nome, data, fatto: false, prezzo: o.importo || 0, dove: o.indirizzo || (cli && cli.dove) || '',
        tipo: (cli && cli.tipo) || tipoDaNome(nome) || TIPI[0], durata: o.ore > 0 ? Math.round(o.ore * 2) / 2 : durataSolita, ora: o.ora || '',
        cosa: cosaComeLavoriComuni(o.lavoro) };
      lavoroAggiungi(nuovo);
      if (typeof forseChiediNotifiche === 'function') forseChiediNotifiche(nuovo);   // primo lavoro per domani: "Te lo ricordo domattina?"
      const toglieNota = o.testo ? aggiungiRiga(prendiExtra(nome), 'note', o.testo) : null;
      giro.fatti.push(`${nome}: ${(nuovo.cosa || 'lavoro').toLowerCase()} ${giornoBreve(data)}${nuovo.ora ? ' alle ' + nuovo.ora.replace(/^0/, '') : ''}${o.importo ? ' · ' + euro(o.importo) : ''}${cli ? '' : ' (cliente nuovo)'}`);
      giro.fatte.push(op);
      giro.annulla.push(() => { lavoroRimuovi(nuovo); if (toglieNota) toglieNota(); });
      return { ok: true, id: nuovo.id, giorno: data };
    } },
  { nome: 'pagamento', descrizione: 'Soldi ricevuti da un cliente (pagato, acconto, saldo). Se la cifra detta è strana ("meno 30") non metterla in importo: scrivila in testo.',
    campi: { nome: { type: 'string' }, importo: { type: 'number', description: 'euro ricevuti' }, parte: { type: 'number', description: 'frazione se dice "metà", "un terzo" senza cifra' },
      lavoro: { type: 'string', description: 'per quale lavoro, se detto' }, testo: { type: 'string', description: 'solo dettagli come "acconto", "in contanti"' } }, obbligatori: ['nome'],
    fai: (inp, giro) => {
      const op = { tipo: 'pagamento', ...inp };
      const o = validaOperazione(op, giro.frase);
      const cli = o.nome ? trovaCliente(o.nome) : null;
      if (!cli) return vaInConferma(giro, op, o.nome ? `non trovo ${o.nome} tra i clienti` : 'manca chi ha pagato');
      if (o.importoStrano || /\bmeno\b/.test(normalizza(giro.frase))) return vaInConferma(giro, op, 'cifra da controllare');
      const dov = conto(cli.nome).dovuto || 0;
      let lav = o.lavoro ? lavoroDiCuiParla(cli.nome, o.lavoro) : null;
      if (dov <= 0 && !lav) {   // non deve niente: è un acconto, per il prossimo lavoro (se ce n'è uno solo)
        const prossimi = lavori.filter(l => !l.memo && !l.fatto && l.nome === cli.nome && l.data >= tra(0));
        if (prossimi.length !== 1) return vaInConferma(giro, op, `${cli.nome} non ti deve niente: per quale lavoro è?`);
        lav = prossimi[0];
      }
      const importo = o.importo || (o.parte && dov > 0 ? arrotonda(dov * o.parte) : (dov > 0 ? dov : 0));
      if (!(importo > 0)) return vaInConferma(giro, op, 'manca la cifra');
      const limite = lav && !lav.fatto ? (lav.prezzo || importo) : dov;
      if (importo > Math.max(limite * 1.5, limite + 50)) return vaInConferma(giro, op, `ti deve ${euro(limite)}, non ${euro(importo)}`);
      const togli = registraPagamento(cli.nome, importo, lav ? lav.id : null, o.testo && o.testo.length < 40 ? o.testo : '');
      giro.fatti.push(`${cli.nome}: ${euro(importo)} ${lav && !lav.fatto ? 'di acconto' : 'pagati'}`);
      giro.fatte.push(op);
      giro.annulla.push(togli);
      return { ok: true, pagato: importo, deve_ancora: conto(cli.nome).dovuto };
    } },
  { nome: 'costo', descrizione: 'Una spesa fatta da lui (materiali, gasolio, attrezzi, noleggio, assicurazione), per un cliente o generale. Se si ripete ("ogni mese") diventa un costo fisso.',
    campi: { importo: { type: 'number' }, testo: { type: 'string', description: 'cosa ha comprato' }, nome: { type: 'string', description: 'cliente, se detto' },
      lavoro: { type: 'string', description: 'per quale lavoro del cliente, se detto' } }, obbligatori: [],
    fai: (inp, giro) => {
      const op = { tipo: 'costo', ...inp };
      const o = validaOperazione(op, giro.frase);
      if (!o.importo) return vaInConferma(giro, op, 'manca quanto hai speso');
      const desc = (o.testo || o.lavoro || 'Spesa').replace(/[,;]?\s*\(?(ogni|al|all')\s*(mese|anno|tre mesi|3 mesi|trimestre)\)?/gi, '').replace(/\s*\(?(mensile|annuale|trimestrale)\)?/gi, '').trim() || 'Spesa';
      const cli = o.nome ? trovaCliente(o.nome) : null;
      if (o.frequenza && !o.nome) {
        nuovaRicorrente({ nome: maiuscola(desc), importo: o.importo, frequenza: o.frequenza, prossima: tra(0), categoria: 'Altro' });
        const r = speseRicorrenti[speseRicorrenti.length - 1];
        giro.fatti.push(`Costo fisso: ${maiuscola(desc)} ${euro(o.importo)} ${{ mensile: 'ogni mese', trimestrale: 'ogni 3 mesi', annuale: 'ogni anno' }[o.frequenza]}`);
        giro.annulla.push(() => { const i = speseRicorrenti.indexOf(r); if (i >= 0) speseRicorrenti.splice(i, 1); dbSalva(); });
      } else if (cli && (o.lavoro ? lavoroDiCuiParla(cli.nome, o.lavoro) : lavoroPerCosto(cli.nome))) {
        const lav = o.lavoro ? lavoroDiCuiParla(cli.nome, o.lavoro) : lavoroPerCosto(cli.nome);
        const nuoviCosti = !lav.costi;
        if (nuoviCosti) lavoroAggiorna(lav, { costi: { generale: null, voci: [] } });
        const voce = { tipo: maiuscola(desc), importo: o.importo };
        lav.costi.voci.push(voce);
        giro.fatti.push(`${maiuscola(desc)} ${euro(o.importo)} nei costi di ${lav.nome} (${giornoBreve(lav.data)})`);
        giro.annulla.push(() => { if (nuoviCosti) lavoroTogliCampo(lav, 'costi'); else { const i = lav.costi.voci.indexOf(voce); if (i >= 0) lav.costi.voci.splice(i, 1); } });
      } else {
        const s = { id: Math.max(0, ...spese.map(x => x.id)) + 1, tipo: desc, nota: o.nome ? 'per ' + (cli ? cli.nome : o.nome) : '', importo: o.importo, data: tra(0), modo: 'una' };
        spesaAggiungi(s);
        giro.fatti.push(`Spesa: ${desc} ${euro(o.importo)}`);
        giro.annulla.push(() => spesaRimuovi(s));
      }
      giro.fatte.push(op);
      return { ok: true };
    } },
  { nome: 'nota', descrizione: 'Un appunto o un promemoria ("ricordami venerdì di…", "i Verdi hanno il cane", "la Mancini vuole un preventivo"). Con un giorno diventa un promemoria nel calendario.',
    campi: { testo: { type: 'string', description: 'la cosa da ricordare, corta' }, nome: { type: 'string', description: 'cliente, se detto' }, data: { type: 'string', description: 'il giorno come detto, se detto' },
      sottotipo: { type: 'string', enum: ['lavoro', 'cliente'], description: '"cliente" = informazione che vale sempre per quel cliente (cancello, cane); "lavoro" = per il suo prossimo lavoro' } }, obbligatori: ['testo'],
    fai: (inp, giro) => {
      const op = { tipo: 'nota', ...inp };
      const o = validaOperazione(op, giro.frase);
      const cli = o.nome ? trovaCliente(o.nome) : null;
      const giorno = o.data ? parseDataRelativa(o.data) : null;
      if (giorno) {
        let titolo = maiuscola(o.testo.length > 40 ? o.testo.slice(0, 38).trim() + '…' : o.testo);
        const chi = cli ? cli.nome : o.nome;
        if (chi && !paroleNome(chi).some(p => p.length > 2 && normalizza(titolo).includes(p))) titolo += ' · ' + chi;
        const memo = { id: nuovoIdLavoro(), nome: titolo, data: giorno, fatto: false, prezzo: null, dove: '', tipo: TIPI[0], durata: 0.5, cosa: maiuscola(o.testo), memo: true };
        lavoroAggiungi(memo);
        giro.fatti.push(`Promemoria ${giornoBreve(giorno)}: ${titolo}`);
        giro.annulla.push(() => lavoroRimuovi(memo));
      } else if (cli) {
        const prossimo = o.sottotipo === 'lavoro' ? lavori.filter(l => !l.fatto && !l.memo && l.nome === cli.nome && l.data >= tra(0)).sort((a, b) => a.data.localeCompare(b.data))[0] : null;
        if (prossimo) {
          giro.annulla.push(aggiungiRiga(prossimo, 'note', maiuscola(o.testo)));
          giro.fatti.push(`Nota sul lavoro di ${cli.nome} di ${giornoBreve(prossimo.data)}`);
        } else {
          giro.annulla.push(aggiungiRiga(prendiExtra(cli.nome), 'note', maiuscola(o.testo)));
          giro.fatti.push(`Nota nella scheda di ${cli.nome}`);
        }
      } else {
        const n = { id: ++_nrId, titolo: generaTitoloAuto(o.nome ? `[${o.nome}] ${o.testo}` : o.testo), testo: o.nome ? `[${o.nome}] ${o.testo}` : o.testo, fatta: false, data: null };
        noteRapide.unshift(n);
        aggiornaBadgeNote();
        giro.fatti.push(`Nota: ${n.titolo}`);
        giro.annulla.push(() => { const i = noteRapide.indexOf(n); if (i >= 0) noteRapide.splice(i, 1); aggiornaBadgeNote(); });
      }
      giro.fatte.push(op);
      return { ok: true };
    } },
  { nome: 'colore_cliente', descrizione: 'Cambia il colore dell\'etichetta di un cliente.',
    campi: { nome: { type: 'string', description: 'il nome esatto del cliente' },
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
  // (9/12) "ho sbagliato l'indirizzo di Rossi, è via Roma 5", "Rossi ha cambiato numero": prima finiva in una nota
  { nome: 'cambia_cliente', descrizione: 'Cambia l\'indirizzo o il telefono di un cliente: quando dice che è sbagliato, cambiato, che si è trasferito, o detta quello nuovo. Mai una nota per questo.',
    campi: { nome: { type: 'string', description: 'il nome esatto del cliente' }, indirizzo: { type: 'string', description: 'il nuovo indirizzo, come detto (via, numero, paese)' },
      telefono: { type: 'string', description: 'il nuovo numero, solo cifre' }, aggiungi_telefono: { type: 'boolean', description: 'true se è un numero IN PIÙ ("anche questo numero"), false se sostituisce' } }, obbligatori: ['nome'],
    fai: (inp, giro) => {
      const c = trovaCliente(inp.nome); if (!c) return { errore: `cliente "${inp.nome}" non trovato: usa cerca_cliente` };
      const e = prendiExtra(c.nome), detto = [], indietro = [];
      const dove = String(inp.indirizzo || '').trim().replace(/\.$/, '');
      if (dove) {
        const nuovo = maiuscola(dove), suoi = lavori.filter(l => l.nome === c.nome), primaDove = e.dove;
        const prima = suoi.map(l => [l, l.dove]);
        // come "Modifica cliente": l'indirizzo cambia su tutti i suoi lavori (è da lì che l'app lo legge)
        suoi.forEach(l => lavoroAggiorna(l, { dove: nuovo }));
        e.dove = nuovo;
        detto.push(nuovo);
        indietro.push(() => { prima.forEach(([l, d]) => lavoroAggiorna(l, { dove: d })); if (primaDove === undefined) delete e.dove; else e.dove = primaDove; });
      }
      const cifre = String(inp.telefono || '').replace(/[^\d+]/g, '');
      if (cifre) {
        if (cifre.replace(/\D/g, '').length < 6) return { errore: `il numero "${inp.telefono}" è troppo corto: chiedi di ripeterlo` };
        const primaTel = e.tel || '';
        e.tel = inp.aggiungi_telefono && primaTel ? primaTel + '\n' + cifre : cifre;
        detto.push((inp.aggiungi_telefono && primaTel ? 'numero in più ' : 'telefono ') + cifre);
        indietro.push(() => { e.tel = primaTel; });
      }
      if (!detto.length) return { errore: 'niente da cambiare: serve il nuovo indirizzo o il nuovo numero' };
      giro.fatti.push(`${c.nome}: ${detto.join(', ')}`);
      giro.fatte.push({ tipo: 'cliente', nome: c.nome, indirizzo: dove || undefined, telefono: cifre || undefined });
      giro.annulla.push(() => indietro.reverse().forEach(f => f()));
      return { ok: true };
    } },
  { nome: 'segna_fatto', descrizione: 'Segna un lavoro come fatto (o lo rimette da fare). Per "segna fatto", "segnalo fatto", "l\'ho fatto" detto di un lavoro preciso. Serve l\'id del lavoro.',
    campi: { id_lavoro: { type: 'string' }, fatto: { type: 'boolean', description: 'true = fatto, false = rimetti da fare' } }, obbligatori: ['id_lavoro', 'fatto'],
    fai: ({ id_lavoro, fatto }, giro) => {
      const l = lavoroDaIdAI(id_lavoro), prima = !!l.fatto;
      if (prima === !!fatto) return { ok: true, nota: 'era già così' };
      if (fatto && cronometroDi(l)) fermaCronometro('salva', Date.now(), true, false);
      lavoroSegnaFatto(l, !!fatto);
      giro.fatti.push(`${l.nome}: ${fatto ? 'fatto' : 'di nuovo da fare'}`);
      giro.fatte.push({ tipo: 'fatto', id: l.id, fatto: !!fatto });
      giro.annulla.push(() => lavoroSegnaFatto(l, prima));
      return { ok: true };
    } },
  { nome: 'cambia_lavoro', descrizione: 'Cambia prezzo, durata, ora di inizio o di fine ("dalle 13 alle 17") o cosa c\'è da fare di un lavoro. Metti solo i campi detti.',
    campi: { id_lavoro: { type: 'string' }, prezzo: { type: 'number', description: 'euro' }, durata_ore: { type: 'number' },
      ora: { type: 'string', description: 'ora di inizio "HH:MM", oppure "" per togliere l\'ora' },
      ora_fine: { type: 'string', description: 'ora di fine "HH:MM" ("dalle 13 alle 17" → ora "13:00", ora_fine "17:00"): la durata la calcola l\'app' }, cosa: { type: 'string' } }, obbligatori: ['id_lavoro'],
    fai: (inp, giro) => {
      const l = lavoroDaIdAI(inp.id_lavoro), campi = {}, detto = [];
      if (inp.prezzo != null && inp.prezzo >= 0) { campi.prezzo = arrotonda(inp.prezzo); detto.push(euro(campi.prezzo)); }
      if (inp.durata_ore > 0) { campi.durata = Math.round(inp.durata_ore * 2) / 2; detto.push(nomeDurata(campi.durata)); }
      if (inp.ora != null) { const o = inp.ora === '' ? '' : oraLavoro(inp.ora); if (inp.ora === '' || o) { campi.ora = o; detto.push(o ? 'alle ' + o.replace(/^0/, '') : 'senza ora'); } }
      // (13/12) "dalle 13 alle 17": la fine diventa durata (fine − inizio)
      if (inp.ora_fine) {
        const f = oraLavoro(inp.ora_fine), ini = campi.ora ?? l.ora, ore = f && oraVera(ini) ? (minutiOra(f) - minutiOra(ini)) / 60 : 0;
        if (ore > 0) {
          campi.fine = f; if (giorniDelLavoro(l) <= 1 && !(campi.durata > oreGiornata)) campi.durata = Math.round(ore * 4) / 4;   // più giorni: l'orario vale per ogni giorno;   // (16/12) la fine detta resta: dà anche le ore del lavoro
          const t = `dalle ${ini.replace(/^0/, '')} alle ${f.replace(/^0/, '')}`, i = detto.findIndex(x => x.startsWith('alle ') || x === nomeDurata(campi.durata));
          if (i >= 0) detto[i] = t; else detto.push(t);
        }
      }
      if (inp.cosa) { campi.cosa = maiuscola(inp.cosa.trim()); detto.push(campi.cosa); }
      if (!detto.length) return { errore: 'niente da cambiare' };
      const prima = Object.fromEntries(Object.keys(campi).map(k => [k, l[k]]));
      lavoroAggiorna(l, campi);
      giro.fatti.push(`${l.nome}: ${detto.join(', ')}`);
      giro.fatte.push({ tipo: 'cambia', id: l.id, ...campi });
      giro.annulla.push(() => lavoroAggiorna(l, prima));
      return { ok: true };
    } },
  { nome: 'sposta_lavoro', descrizione: 'Sposta un lavoro a un altro giorno. Serve l\'id del lavoro.',
    campi: { id_lavoro: { type: 'string' }, giorno: { type: 'string', description: 'il nuovo giorno come detto ("venerdì", "domani", "lunedì 14") o AAAA-MM-GG' } }, obbligatori: ['id_lavoro', 'giorno'],
    fai: ({ id_lavoro, giorno }, giro) => {
      const l = lavoroDaIdAI(id_lavoro), g = giornoDaParole(giorno, false);
      if (!g) return { errore: `non capisco il giorno "${giorno}"` };
      // "martedì 12" ma il 12 è sabato: non indovino, chiedo quale dei due
      const strano = avvisoGiornoNumero(giorno);
      if (strano) return { errore: `${strano.split(':')[0]}: chiedi con chiedi_quale quale giorno vuole (i due giorni possibili, come AAAA-MM-GG)` };
      if (g === l.data) return { ok: true, nota: 'era già quel giorno' };
      const prima = { data: l.data, date: l.date ? [...l.date] : undefined };
      const d = Math.round((daIso(g) - daIso(l.data)) / 86400000);
      lavoroAggiorna(l, { data: g });
      if (l.date) lavoroAggiorna(l, { date: l.date.map(x => { const y = daIso(x); y.setDate(y.getDate() + d); return iso(y); }) });
      giro.fatti.push(`${l.nome}: spostato a ${giornoBreve(g)}`);
      giro.fatte.push({ tipo: 'riprogramma', nome: l.nome, data: giorno, id: l.id });
      giro.annulla.push(() => lavoroAggiorna(l, prima));
      return { ok: true, nuovo_giorno: g };
    } },
  { nome: 'cancella_lavoro', descrizione: 'Cancella un lavoro o un promemoria. L\'app chiede SEMPRE conferma a lui prima. Serve l\'id.',
    campi: { id_lavoro: { type: 'string' } }, obbligatori: ['id_lavoro'],
    fai: async ({ id_lavoro }, giro) => {
      const l = lavoroDaIdAI(id_lavoro);
      const cosa = l.memo ? `il promemoria "${l.nome}"` : `${l.nome}, ${(l.cosa || 'lavoro').toLowerCase()}`;
      const si = await chiediSceltaTra({ titolo: `Cancello ${cosa} di ${giornoBreve(l.data)}?`,
        scelte: [{ testo: 'Sì, cancella', valore: 'si' }, { testo: 'No, lascia', valore: 'no' }] });
      if (si !== 'si') return { ok: true, nota: 'ha detto di no: non cancellato' };
      const idx = lavori.indexOf(l);
      lavoroRimuovi(l);
      giro.fatti.push(`Cancellato: ${l.nome} di ${giornoBreve(l.data)}`);
      giro.fatte.push({ tipo: 'cancella', id: l.id });
      giro.annulla.push(() => lavoroReinserisci(l, idx));
      return { ok: true };
    } },

  // ---------- QUANDO NON È SICURO: chiede ----------
  { nome: 'chiedi_quale', descrizione: 'Chiedi a lui di scegliere quando la frase può voler dire più cose (due clienti con lo stesso cognome, più lavori quel giorno) o quando manca il cliente ("Per quale cliente?", con i clienti più probabili). Mostra dei tasti; restituisce il valore scelto, o null se non sceglie.',
    campi: { domanda: { type: 'string', description: 'corta, es. "Quale Rossi?"' },
      scelte: { type: 'array', items: { type: 'object', properties: { testo: { type: 'string' }, sotto: { type: 'string' }, valore: { type: 'string' } }, required: ['testo', 'valore'] } } },
    obbligatori: ['domanda', 'scelte'],
    fai: async ({ domanda, scelte }) => {
      const v = await chiediSceltaTra({ titolo: domanda, scelte: (scelte || []).slice(0, 6).map(s => ({ testo: s.testo, sotto: s.sotto, valore: s.valore })) });
      return v == null ? { scelto: null, nota: 'non ha scelto. Se stavi creando qualcosa a cui manca un dato, usa lo stesso l\'attrezzo SENZA quel dato (finirà in Da confermare); se no, non fare niente.' } : { scelto: v };
    } },

  // ---------- Come prima: fanno già subito quello che devono ----------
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

// Quello che l'app sa già, scritto corto: clienti, lavori vicini con il loro id, chi deve soldi
// (13/12) Con tanti clienti (789 dalla rubrica) la lista si ferma a 300: chi è nominato nella frase va sempre in cima,
// altrimenti l'assistente non lo vedeva (successo con "Derry Conegliano", oltre i primi 300)
function contestoPerAI(frase = '') {
  const detti = new Set(paroleTutte(frase).filter(p => p.length >= 3));
  const conosciuti = clientiConosciuti();
  const nominati = detti.size ? conosciuti.filter(c => paroleTutte(c.nome).some(p => p.length >= 3 && detti.has(p))) : [];
  const tutti = [...nominati.slice(0, 40), ...conosciuti.filter(c => !nominati.includes(c))].slice(0, 300);
  const clienti = tutti.map(c => c.nome + (c.tipo && normalizza(c.tipo) !== 'privato' ? ` (${c.tipo})` : '')).join('; ');
  const [da, a] = GIORNI_CONTESTO.map(tra);
  const vicini = lavori.filter(l => l.data >= da && l.data <= a).sort((x, y) => (x.data + (oraVera(x.ora) || '')).localeCompare(y.data + (oraVera(y.ora) || ''))).slice(0, 120)
    .map(l => [`id ${l.id}`, `${l.data} ${nomeGiorno(l.data).split(' ')[0].toLowerCase()}`, oraVera(l.ora) || '', l.memo ? 'PROMEMORIA' : l.nome, l.cosa || '',
      l.prezzo ? euro(l.prezzo) : '', l.durata ? l.durata + ' h' : '', l.fatto ? 'fatto' : ''].filter(Boolean).join(' | '));
  const debiti = tutti.map(c => [c.nome, conto(c.nome).dovuto]).filter(([, d]) => d > 0).sort((x, y) => y[1] - x[1]).slice(0, 60)
    .map(([n, d]) => `${n} ${euro(d)}`).join('; ');
  return `CLIENTI: ${clienti || 'nessuno'}
CHI TI DEVE SOLDI: ${debiti || 'nessuno'}
LAVORI dal ${da} al ${a}:
${vicini.join('\n') || 'nessuno'}`;
}

function istruzioniAttrezzi(frase = '') {
  const chi = datiAttivita.descrizione ? `un artigiano italiano (${datiAttivita.descrizione})` : 'un artigiano italiano';
  return `Sei l'assistente dell'app di ${chi}. Lui ti parla mentre lavora: frasi corte, a volte dettate male.
Fai quello che chiede usando gli attrezzi: le cose le fai SUBITO (lui ha il tasto Annulla). Regole:
- Qui sotto hai già i clienti, chi deve soldi e i lavori vicini con il loro id: usali direttamente, senza cercarli. Usa gli attrezzi per guardare solo se ti serve altro. Non inventare id, nomi, date o importi.
- Usa per i clienti il nome esatto della lista. Se il nome detto non è nella lista, scrivilo come detto (è un cliente nuovo).
- Se la frase può voler dire più cose e non lo capisci dai dati, usa chiedi_quale. Se a un lavoro nuovo manca il cliente, chiedi "Per quale cliente?" con chiedi_quale (i clienti più probabili, al massimo 5). Se manca un altro dato, usa lo stesso l'attrezzo senza quel dato: finisce in Da confermare.
- Una frase può chiedere più cose: falle tutte. Ma non aggiungere note che ripetono quello che hai già messo con un altro attrezzo.
- I giorni scrivili come detti ("domani", "giovedì"); non calcolare date (tranne in conti_periodo).
- Un lavoro detto ("domani da Ferrari potatura") è sempre un lavoro NUOVO (nuovo_lavoro), anche se ce n'è uno simile in lista: lui controlla. Sposta un lavoro solo se dice sposta, rimanda, anticipa. Cancella solo se dice cancella, togli, elimina.
- Un promemoria o una nota detti si creano sempre, anche se ce n'è uno simile. "Il cliente vuole un preventivo" è una nota.
- Indirizzo o telefono di un cliente sbagliato, cambiato o nuovo: cambia_cliente, non una nota.
- Non scrivere ragionamenti né spiegazioni: chiama subito gli attrezzi. Quando fai qualcosa non scrivere niente: l'avviso lo fa l'app. Scrivi solo per rispondere a una domanda: UNA frase corta in italiano, con le cifre in euro, niente elenchi né formattazione.
Oggi è ${giornoBreve(tra(0))} (${tra(0)}).

${contestoPerAI(frase)}`;
}

// Il giro completo per una frase: chiede, esegue gli attrezzi, richiede, finché l'AI ha finito (al massimo GIRI_MASSIMI volte).
// Restituisce { risposta, fatti, annulla, fatte, comePrima, inConferma } (serve anche ai test e alla gara).
async function assistenteConAttrezzi(testo) {
  const giro = { frase: testo, fatti: [], annulla: [], fatte: [], comePrima: [], inConferma: [] };
  const messages = [{ role: 'user', content: testo }];
  const system = istruzioniAttrezzi(testo);   // una volta sola: uguale in tutti i giri
  let risposta = '', errori = 0;
  sagomaAI(1);
  try {
    for (let n = 0; n < GIRI_MASSIMI; n++) {
      const r = await chiamaClaudeMessaggi({ system, messages, tools: ATTREZZI_API, max_tokens: 1500, tipo: n === 0 ? 'frase' : 'giro', ...MODO_AI_ATTREZZI });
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

// Frasi a metà: se l'app si chiude mentre l'assistente lavora, la frase resta qui e alla prossima apertura va in
// "Da controllare" (note), così non si perde mai niente. Non si rifà da sola: potrebbe essere già stata fatta in parte.
const FRASI_IN_CORSO = 'frasiInCorso';
const frasiInCorso = () => { try { return JSON.parse(localStorage.getItem(FRASI_IN_CORSO) || '[]'); } catch (e) { return []; } };
function segnaFraseInCorso(testo, c) {
  try {
    const l = frasiInCorso().filter(x => x.testo !== testo);
    if (c) l.push({ testo, il: Date.now() });
    if (l.length) localStorage.setItem(FRASI_IN_CORSO, JSON.stringify(l)); else localStorage.removeItem(FRASI_IN_CORSO);
  } catch (e) { /* niente */ }
}
function riprendiFrasiInSospeso() {
  const l = frasiInCorso(); if (!l.length) return;
  try { localStorage.removeItem(FRASI_IN_CORSO); } catch (e) { /* niente */ }
  for (const { testo } of l) aggiungiVoceInbox(testo, { operations: [{ tipo: 'nota', testo }], _fallback: true, _motivo: 'app chiusa prima della fine' });
}

// Dalla voce o dalla casella "Scrivi": fa il giro e mostra cosa è successo.
// Il microfono si chiude subito ("Fatto, ci penso io"): tutto questo avviene in sottofondo, si può già fare altro.
// (13/12) Dopo una frase si ridisegnano anche il giorno aperto e la scheda del lavoro aperta:
// prima la modifica era giusta ma non si vedeva finché non li richiudevi
function ridisegnaApertiDopoVoce() {
  if (!$('giorno-panel')?.hidden && $('gp-azioni')?.querySelector('.gp-ripr') && typeof _gpVistaMain === 'function') _gpVistaMain();
  if (!$('lavoro')?.hidden && typeof disegnaLavoro === 'function' && lavori.includes(lavoroAperto)) disegnaLavoro();
}
async function frasePerAssistenteNuovo(testo) {
  if (fraseVuota(testo)) { avvisa('Non ho segnato niente'); return; }
  segnaFraseInCorso(testo, true);
  // (16/12) Ogni frase ha un id: si segue com'è andata (24-misure.js; il testo parte solo con "Aiutami a migliorare" acceso)
  const fraseId = typeof nuovaFrase === 'function' ? nuovaFrase(testo) : null;
  const esito = (e, capito) => { if (fraseId && typeof esitoFrase === 'function') esitoFrase(fraseId, e, capito); };
  let g;
  if (typeof _daVoce === 'number') _daVoce++;
  try { g = await assistenteConAttrezzi(testo); }
  catch (e) { segnaFraseInCorso(testo, false); esito('errore', motivoErroreAI(e)); aggiungiVoceInbox(testo, { operations: [{ tipo: 'nota', testo }], _fallback: true, _motivo: motivoErroreAI(e) }); return; }
  finally { if (typeof _daVoce === 'number') _daVoce = Math.max(0, _daVoce - 1); }
  segnaFraseInCorso(testo, false);
  const capito = typeof capitoDiGiro === 'function' ? capitoDiGiro(g) : '';
  esito(g.comePrima.length ? 'da_confermare' : g.fatti.length ? 'fatta' : g.risposta ? 'risposta' : 'non_capita', capito);
  if (g.fatti.length) { tutto(); ridisegnaApertiDopoVoce(); }
  if (g.comePrima.length) aggiungiVoceInbox(testo, { operations: g.comePrima, _fraseId: fraseId });   // il suo avviso ("1 voce da confermare")
  if (g.inConferma.length) contaAssistente({ conferme: g.inConferma.length });   // (10/12) per la paginetta del titolare (solo il numero)
  if (g.fatti.length) {
    const annullaTutto = () => { [...g.annulla].reverse().forEach(f => { try { f(); } catch (e) { /* niente */ } }); tutto(); ridisegnaApertiDopoVoce(); contaAssistente({ annullate: 1 }); esito('annullata', capito); };
    const conferma = g.inConferma.length ? ` · da confermare: ${g.inConferma.join(', ')}` : '';
    avvisa(g.fatti.join(' · ') + conferma, { etichetta: 'Annulla', fai: annullaTutto });
  } else if (g.inConferma.length) {
    avvisa(`Da confermare: ${g.inConferma.join(', ')}`);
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
