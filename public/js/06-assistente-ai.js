// Parte 06 di 11: assistente ai
// Qui dentro: Assistente che capisce frasi e voce, e propone le cose da confermare.

// ======== ASSISTENTE AI (chiave, comandi) ========
function contestoAI() {
  try {
    const oggi = tra(0);
    // Sempre giorno + data per esteso ("giovedì 26 novembre"), mai "oggi"/"domani": l'AI deve poter abbinare "quello di giovedì"
    const giornoEsteso = s => new Date(s + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    const clienti = nomiClienti().slice(0, 60);
    const prossimi = lavori.filter(l => !l.fatto && !l.memo && l.data >= oggi)
      .sort((a, b) => a.data.localeCompare(b.data)).slice(0, 10)
      .map(l => `- ${giornoEsteso(l.data)}: ${l.nome}${l.cosa ? ' — ' + l.cosa : ''}`);
    if (!clienti.length && !prossimi.length) return '';
    return `

CONTESTO (dati del giardiniere: servono solo a riconoscere i nomi)
Oggi: ${giornoEsteso(oggi)}
Clienti: ${clienti.join(', ') || 'nessuno'}
Lavori in agenda:
${prossimi.join('\n') || 'nessuno'}

REGOLE PER IL CONTESTO
- Se il nome detto corrisponde chiaramente a UN SOLO cliente della lista (anche solo il cognome, o con piccoli errori di dettatura: "Rossi" → "Mario Rossi", "condominio girasole" → "Condominio Girasoli"), scrivi il nome ESATTO della lista.
- Se corrisponde a più clienti (dice "Rossi" e ci sono "Mario Rossi" e "Anna Rossi"), lascia il nome come detto.
- "Sposta il lavoro di giovedì" senza nome: se in agenda quel giorno c'è UN SOLO lavoro, metti quel cliente come nome; altrimenti nome null.
- Un nome che non è nella lista va bene lo stesso (cliente nuovo): non inventare corrispondenze.
- La "data" resta sempre come detta a voce (non scrivere date prese dall'agenda).`;
  } catch (e) { return ''; } // fuori dall'app (es. test da computer) senza dati: niente contesto
}

// Schema: {"operations":[{tipo, nome, lavoro, data, importo, testo, missing_fields}]}
// Una frase può contenere più operazioni → una card per ognuna (Step 2 in HANDOFF.md).
// Mentre l'assistente ci pensa, sotto Parla compare la sagoma grigia del lavoro che sta preparando (3/12, versione B).
// Il contatore serve se si parla due volte di fila: la sagoma sparisce solo quando hanno finito tutte e due.
let _sagomaN = 0;
// (9/12) Regole dei tempi (design/VOCABOLARIO.md): compare solo se ci mette più di 0,3 s, poi resta almeno 0,5 s
// (niente lampi); dopo 10 s dice che ci mette più del solito.
let _sagomaVisibileDal = 0, _sagomaT = {};
function sagomaAI(d) {
  _sagomaN = Math.max(0, _sagomaN + d);
  const e = document.getElementById('ai-sagoma'); if (!e) return;
  const lento = () => { let l = e.querySelector('.ai-sagoma-lento'); if (!l) { l = document.createElement('small'); l.className = 'ai-sagoma-lento'; e.appendChild(l); } return l; };
  clearTimeout(_sagomaT.nascondi);
  if (_sagomaN && d > 0 && _sagomaN === 1) {
    clearTimeout(_sagomaT.mostra); clearTimeout(_sagomaT.lungo);
    _sagomaT.mostra = setTimeout(() => { if (_sagomaN) { e.hidden = false; _sagomaVisibileDal = Date.now(); } }, 300);
    _sagomaT.lungo = setTimeout(() => { if (_sagomaN) lento().textContent = 'Ci metto più del solito: c’è poco campo?'; }, 10000);
  } else if (!_sagomaN) {
    clearTimeout(_sagomaT.mostra); clearTimeout(_sagomaT.lungo);
    const resta = e.hidden ? 0 : Math.max(0, 500 - (Date.now() - _sagomaVisibileDal));
    _sagomaT.nascondi = setTimeout(() => { if (!_sagomaN) { e.hidden = true; const l = e.querySelector('.ai-sagoma-lento'); if (l) l.textContent = ''; } }, resta);
  }
}
async function categorizzaVoceAI(testo) {
  sagomaAI(1);
  try {
    const ris = await _categorizzaVoceAI(testo);
    if (ris && !ris._fallback && !ris._chiaveErrata) contaVoceCapita();   // per far sparire gli esempi "Prova a dire"
    return ris;
  } finally { sagomaAI(-1); }
}
async function _categorizzaVoceAI(testo) {
  const chi = datiAttivita.descrizione ? `artigiano italiano. Lavoro: ${datiAttivita.descrizione}` : 'artigiano italiano';
  const system = `Sei l'assistente vocale di un ${chi}.
Trasformi il suo messaggio in dati. Rispondi SOLO con JSON valido, niente altro.

Una frase può contenere PIÙ operazioni: creane una per ognuna, nell'ordine in cui sono dette.

FORMATO
{"operations":[{"tipo":"...","nome":null,"lavoro":null,"data":null,"importo":null,"testo":null,"sottotipo":null,"missing_fields":[]}]}

TIPI
- "cliente": un lavoro da fare per qualcuno (cliente nuovo o già noto). Obbligatori: nome, lavoro.
- "riprogramma": spostare, rimandare, anticipare o annullare un lavoro già in agenda. Obbligatorio: nome. "data" = la NUOVA data.
- "pagamento": QUALSIASI cosa che riguarda soldi dati o dovuti da un cliente (pagato, mi ha dato, mi deve, acconto, saldo, bonifico). Obbligatorio: nome.
- "costo": una spesa fatta DAL giardiniere (materiali, benzina, attrezzi, noleggio). Obbligatorio: importo oppure testo. "nome" = cliente per cui ha speso, se detto.
- "nota": promemoria, appunti, cose da fare, informazioni su un cliente. Obbligatorio: testo.
- "preventivo": SOLO quando chiede a te di farlo adesso, con un verbo come "fammi", "fai", "prepara", "crea", "scrivi" il preventivo, E descrive il lavoro ("fammi il preventivo per Rossi: abbattimento di un albero di 12 metri vicino alla casa"). "nome" = il cliente, "testo" = tutta la descrizione del lavoro con misure e dettagli, come detta. Obbligatorio: testo.
  Se invece racconta che un cliente VUOLE o CHIEDE un preventivo, o chiede di ricordarglielo ("la Pinzan vuole un preventivo per piantare 10 lavande", "ricordami di fare il preventivo a Rossi", "devo passare da Bianchi per un preventivo"), è una "nota" (promemoria), anche se dice di che lavoro si tratta: testo "Fare il preventivo a <nome>: <quel che dice del lavoro>", data quella detta oppure "oggi". Una richiesta di preventivo non è MAI "cliente".
- "tempo": sta iniziando, mettendo in pausa, riprendendo, staccando o finendo un lavoro ADESSO ("inizio da Rossi", "comincio la siepe dai Verdi", "pausa pranzo", "riprendo", "ricomincio", "si riparte", "si ricomincia, forza al lavoro", "torno al lavoro", "stacco per oggi", "ho finito da Rossi"). Campo in più "azione": "inizio" | "pausa" | "riprendo" | "stacco" (smette per oggi ma il lavoro continua un altro giorno) | "fine" (lavoro finito). "nome" se detto, "lavoro" se detto. Se parla di un giorno futuro ("domani inizio da Rossi") NON è tempo: è "cliente".
  È "tempo" anche quando dice QUANTE ORE ha lavorato oggi ("ho lavorato 8 ore da Rossi", "da Rossi 6 ore e mezza, domani continuo"): metti il campo "ore" (numero) e come azione "fine" se dice che ha finito, "stacco" se dice che continua un altro giorno, "ore" se non lo dice.
  Vale anche per un giorno PASSATO ("ieri ho fatto 8 ore da Rossi", "l'altro ieri dai Verdi 5 ore"): è "tempo" con le ore, e in "data" metti "ieri", "l'altro ieri" o il giorno della settimana detto ("lunedì ho fatto 8 ore" → "lunedì"). In "data" va solo il giorno in cui HA LAVORATO, mai quello in cui continuerà ("8 ore da Rossi, continuo lunedì" → data null).

CAMPI
- nome: nome del cliente come detto ("Villa Verdi", "Rossi"), o null.
- lavoro: cosa fare ("taglio prato", "potatura"), o null. Per "costo" e "pagamento": il lavoro a cui si riferisce, se lo dice ("concime per l'impianto di irrigazione di Villa Verdi" → "impianto irrigazione"; "acconto per la potatura" → "potatura"), altrimenti null.
- data: il giorno in parole come detto ("domani", "giovedì", "25 novembre"), o null. Non calcolare date. Le date con il mese scrivile sempre "numero mese" senza "di" ("22 novembre", non "22 di novembre").
- importo: numero in euro senza simbolo (150), o null. Per "cliente" è il prezzo del lavoro.
- testo: per "nota" il testo della nota; per "costo" cosa è stato comprato; per gli altri tipi eventuali dettagli in più detti (telefono, cancello…), altrimenti null.
- sottotipo: solo per "nota". "lavoro" se l'utente dice "nota lavoro" oppure cita un cliente senza specificare (info per quel lavoro specifico: cosa portare, cosa fare); "cliente" se dice "nota cliente" (info permanente del cliente: cancello, cane, codice, orari); null se è una nota generica senza destinatario.
Solo per "cliente", aggiungi anche questi campi se detti (altrimenti null):
- indirizzo: via e paese ("via Mazzini 7 Conegliano").
- ora: l'ora precisa in formato "HH:MM" se la dice ("alle 9" → "09:00", "alle 9 e mezza" → "09:30", "alle 3 del pomeriggio" → "15:00"); se dice solo "mattina" o "pomeriggio" senza un'ora, null.
- ore: quanto dura il lavoro, in ore come numero (3, 1.5), o null.
Solo per "tempo", aggiungi anche:
- ore: le ore lavorate dette ("8 ore" → 8, "6 ore e mezza" → 6.5, "un'ora e un quarto" → 1.25), o null se non le dice.
Solo per "pagamento", aggiungi anche:
- parte: se dice una PARTE di quanto deve senza la cifra ("metà", "un terzo", "un quarto", "il 30%"), la frazione come numero (0.5, 0.33, 0.25, 0.3); se dice la cifra o non dice niente, null. Non calcolare tu l'importo.
- missing_fields: elenco dei campi OBBLIGATORI che mancano, es. ["nome"]. Vuoto [] se c'è tutto.

REGOLE
1. Non inventare MAI nomi, date o importi. Se un dato non è detto chiaramente → null e mettilo in missing_fields se obbligatorio.
2. Nel dubbio sul tipo → "nota" con il testo della frase. Meglio una nota che un dato sbagliato.
3. "Rossi ha pagato" = pagamento (soldi che ricevo). "50 euro di terra per Rossi" = costo (soldi che spendo io).
4. Se non capisci niente → {"operations":[{"tipo":"nota","nome":null,"lavoro":null,"data":null,"importo":null,"testo":"<frase originale>","missing_fields":[]}]}

ESEMPI
"domani da Mario taglio siepe, Rossi mi ha pagato 200, venerdì devo comprare i guanti"
→ {"operations":[{"tipo":"cliente","nome":"Mario","lavoro":"taglio siepe","data":"domani","importo":null,"testo":null,"missing_fields":[]},{"tipo":"pagamento","nome":"Rossi","lavoro":null,"data":null,"importo":200,"testo":null,"missing_fields":[]},{"tipo":"nota","nome":null,"lavoro":null,"data":"venerdì","importo":null,"testo":"comprare i guanti","missing_fields":[]}]}

"Taglio prato Giovanni Rossi via Mazzini 7 Conegliano giovedì alle 9, 70 euro, ci vogliono due ore"
→ {"operations":[{"tipo":"cliente","nome":"Giovanni Rossi","lavoro":"taglio prato","data":"giovedì","importo":70,"testo":null,"indirizzo":"via Mazzini 7 Conegliano","ora":"mattina","ore":2,"missing_fields":[]}]}

"sposta Verdi a giovedì e ho fatto 40 euro di benzina"
→ {"operations":[{"tipo":"riprogramma","nome":"Verdi","lavoro":null,"data":"giovedì","importo":null,"testo":null,"missing_fields":[]},{"tipo":"costo","nome":null,"lavoro":null,"data":null,"importo":40,"testo":"benzina","missing_fields":[]}]}

"Villa Verdi mi deve ancora 150 euro"
→ {"operations":[{"tipo":"pagamento","nome":"Villa Verdi","lavoro":null,"data":null,"importo":150,"testo":"ancora da ricevere","missing_fields":[]}]}

"ha pagato in contanti"
→ {"operations":[{"tipo":"pagamento","nome":null,"lavoro":null,"data":null,"importo":null,"testo":"in contanti","parte":null,"missing_fields":["nome"]}]}

"Mario ha pagato metà in contanti"
→ {"operations":[{"tipo":"pagamento","nome":"Mario","lavoro":null,"data":null,"importo":null,"testo":"metà, in contanti","parte":0.5,"missing_fields":[]}]}

"mi ha chiamato un nuovo cliente, vuole un preventivo"
→ {"operations":[{"tipo":"cliente","nome":null,"lavoro":"preventivo","data":null,"importo":null,"testo":null,"missing_fields":["nome"]}]}

"Villa Verdi: cancello verde, codice 1847"
→ {"operations":[{"tipo":"nota","sottotipo":"lavoro","nome":"Villa Verdi","lavoro":null,"data":null,"importo":null,"testo":"cancello verde, codice 1847","missing_fields":[]}]}

"nota lavoro Mario Rossi: portare il decespugliatore"
→ {"operations":[{"tipo":"nota","sottotipo":"lavoro","nome":"Mario Rossi","lavoro":null,"data":null,"importo":null,"testo":"portare il decespugliatore","missing_fields":[]}]}

"nota cliente Villa Verdi: cancello verde codice 1847"
→ {"operations":[{"tipo":"nota","sottotipo":"cliente","nome":"Villa Verdi","lavoro":null,"data":null,"importo":null,"testo":"cancello verde codice 1847","missing_fields":[]}]}

"inizio adesso il taglio prato da Rossi"
→ {"operations":[{"tipo":"tempo","azione":"inizio","nome":"Rossi","lavoro":"taglio prato","data":null,"importo":null,"testo":null,"missing_fields":[]}]}

"pausa pranzo"
→ {"operations":[{"tipo":"tempo","azione":"pausa","nome":null,"lavoro":null,"data":null,"importo":null,"testo":null,"missing_fields":[]}]}

"ho finito da Rossi, mi ha pagato 80 euro"
→ {"operations":[{"tipo":"tempo","azione":"fine","nome":"Rossi","lavoro":null,"data":null,"importo":null,"testo":null,"missing_fields":[]},{"tipo":"pagamento","nome":"Rossi","lavoro":null,"data":null,"importo":80,"testo":null,"parte":null,"missing_fields":[]}]}

"ho lavorato 8 ore da Rossi, ho finito"
→ {"operations":[{"tipo":"tempo","azione":"fine","ore":8,"nome":"Rossi","lavoro":null,"data":null,"importo":null,"testo":null,"missing_fields":[]}]}

"oggi dai Verdi 6 ore e mezza, domani continuo"
→ {"operations":[{"tipo":"tempo","azione":"stacco","ore":6.5,"nome":"Verdi","lavoro":null,"data":null,"importo":null,"testo":null,"missing_fields":[]}]}

"quella cosa lì poi vediamo"
→ {"operations":[{"tipo":"nota","nome":null,"lavoro":null,"data":null,"importo":null,"testo":"quella cosa lì poi vediamo","missing_fields":[]}]}` + (typeof contestoAI === 'function' ? contestoAI() : '');

  // Se la risposta non è leggibile, la frase diventa una nota: non si perde mai.
  const notaGrezza = { operations: [{ tipo: 'nota', nome: null, lavoro: null, data: null, importo: null, testo, missing_fields: [] }], _fallback: true, _motivo: 'risposta AI incompleta' };

  // Tempo massimo 30 secondi (rete del telefono lenta): oltre, la chiamata si interrompe e scatta il fallback "nota"
  const raw = await chiamaClaude({ system, testo, max_tokens: 2000, attesa: 30000, tipo: 'frase' });   // (7/12) 2000: spazio anche per il "ragionamento"
  try {
    let ops = [];
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      const dati = JSON.parse(match ? match[0] : raw);
      ops = Array.isArray(dati && dati.operations) ? dati.operations.filter(o => o && typeof o === 'object' && o.tipo) : [];
    } catch (_) {
      // Risposta tagliata a metà: recupero le operazioni complete ({"tipo":...}) invece di buttare tutto
      for (const m of raw.match(/\{"tipo"[^{}]*\}/g) || []) { try { ops.push(JSON.parse(m)); } catch (_) {} }
    }
    if (!ops.length) return notaGrezza;
    ops.forEach(o => { if (!Array.isArray(o.missing_fields)) o.missing_fields = []; });
    return { operations: ops };
  } catch (e) {
    return notaGrezza;
  }
}

// ---- Microfono globale AI: riconoscimento vocale con categorizzazione ----
const CATEGORIE_VOCALI = {
  paga: [
    'pagato','ha pagato','pagamento','mi ha pagato','mi ha dato',
    'bonifico','contanti','in contanti','acconto','saldo','ha saldato',
    'mi paga','mi deve','deve pagare','ha versato','ha mandato i soldi',
    'mi ha dato i soldi','ha fatto il bonifico',
  ],
  costo: [
    'costo','spesa','ho speso','comprato','acquistato','ho comprato','ho acquistato',
    'fattura','materiale','attrezzatura','attrezzi','diesel','carburante',
    'benzina','concime','terra','piante','noleggio','riparazione','ricambi',
    'ho pagato','ho preso','ho noleggiato',
  ],
  riprogramma: [
    'riprogramma','riprogrammare','sposta','spostare','posticipa','posticipare',
    'anticipa','anticipare','cambia data','cambio data','altra data','cambio giorno',
    'nuovo giorno','lo sposto','lo rimando','rimandiamo','ha disdetto','ha annullato',
    'non può venire','non vengono','non ci sarà','rinviato','spostato',
    'manda avanti','lo mando avanti',
  ],
  nota: [
    'nota','appunto','appunti','ricorda','ricordami','memo','annotazione',
    'segna','scrivi','da ricordare','non dimenticare','promemoria','importante',
    'attenzione','da fare','reminder','segnati','me lo segno',
  ],
  cliente: [
    'nuovo cliente','nuova cliente','cliente nuovo','nuova persona','persona nuova',
    'nuovo contatto','nuova azienda','preventivo per','vuole un preventivo',
    'mi ha chiamato','ha chiamato','si chiama','aggiungere cliente',
    'nuovo lavoro','nuova richiesta',
    'taglio prato','taglio erba','taglio siepe','potatura','pulizia giardino',
    'manutenzione verde','manutenzione giardino','semina','concimazione',
    'raccolta foglie','irrigazione','vigneto','sfalcio','fresatura',
    'per signor','per la signora','per il signor','per il condominio','per villa',
  ],
};

const CAT_INFO = {
  lavoro:         { nome: 'Nuovo lavoro',   emoji: '🌿' },
  pagamento:      { nome: 'Pagamento',      emoji: '💶' },
  sposta:         { nome: 'Sposta',          emoji: '📅' },
  cliente:        { nome: 'Nuovo cliente',  emoji: '👤' },
  riprogramma:    { nome: 'Sposta',         emoji: '📅' },
  nota:           { nome: 'Nota',           emoji: '📝' },
  paga:           { nome: 'Pagamento',      emoji: '💶' },
  costo:          { nome: 'Spesa',          emoji: '🧾' },
  tutto:          { nome: 'Extra',          emoji: '🔔' },
  calendario:     { nome: 'Calendario',     emoji: '📅' },
  'nota-cliente': { nome: 'Nota cliente',   emoji: '👤' },
  'nota-rapida':  { nome: 'Nota rapida',    emoji: '📝' },
  tempo:          { nome: 'Cronometro',     emoji: '⏱' },
};

function categorizzaVoce(testo) {
  const basso = testo.toLowerCase();
  for (const [cat, parole] of Object.entries(CATEGORIE_VOCALI)) {
    for (const p of parole) {
      if (basso.includes(p)) return cat;
    }
  }
  // Nessuna parola chiave ma è presente un nome cliente → trattalo come 'cliente'
  {
    for (const c of nomiClienti()) {
      if (basso.includes(c.toLowerCase())) return 'cliente';
    }
  }
  return 'tutto';
}

const _CAT_TO_INBOX = { 'calendario':'nota', 'nota-cliente':'nota', 'nota-rapida':'nota', 'paga':'paga', 'costo':'costo', 'riprogramma':'riprogramma', 'cliente':'cliente' };

// ---- Livello 3: VALIDAZIONE di una operazione arrivata dall'AI ----
// Il codice (non l'AI) decide cosa manca e forza le regole di sicurezza.
const _TIPO_ALIAS = { lavoro: 'cliente', sposta: 'riprogramma', paga: 'pagamento', spesa: 'costo', cronometro: 'tempo' };
const _OBBLIGATORI = { preventivo: ['testo'], cliente: ['nome', 'lavoro'], riprogramma: ['nome'], pagamento: ['nome'], costo: [], nota: ['testo'], tempo: [] };
const _AZIONI_TEMPO = ['inizio', 'pausa', 'riprendo', 'stacco', 'fine', 'ore'];
// Ore lavorate dette a parole: "8 ore", "8 ore e mezza", "6,5 ore", "un'ora", "mezz'ora", "due ore e un quarto"
const _NUMERI_PAROLE = { un: 1, una: 1, uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12 };
function oreDaTesto(testo) {
  const s = normalizza(testo).replace(/[’']/g, ' ');
  if (/\bmezz\s*ora\b/.test(s) && !/\bor[ae]\b/.test(s.replace(/mezz\s*ora/, ''))) return 0.5;
  const m = s.match(/(\d+(?:[.,]\d+)?|un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici)\s+or[ae]\b(\s+e\s+(mezz[ao]|un\s+quarto|tre\s+quarti))?/);
  if (!m) return null;
  let ore = /\d/.test(m[1]) ? parseFloat(m[1].replace(',', '.')) : _NUMERI_PAROLE[m[1]];
  if (m[3]) ore += /mezz/.test(m[3]) ? 0.5 : /tre/.test(m[3]) ? 0.75 : 0.25;
  return ore > 0 && ore <= 24 ? ore : null;
}
const _NOMI_CAMPI = { nome: 'nome', lavoro: 'lavoro', data: 'giorno', importo: 'importo', testo: 'testo' };

// (4/12) L'ora detta resta precisa ("alle 9" → "09:00"); (7/12) "mattina"/"pomeriggio" da soli non sono un'ora.
// Un'ora tra l'1 e le 6 senza "mattina" è del pomeriggio (nessun giardiniere comincia alle 3 di notte).
function oraLavoro(v) {
  if (!v) return '';
  const t = String(v).toLowerCase().trim();
  const m = t.match(/(\d{1,2})(?:[:.,](\d{2})|\s*e\s*(mezza|mezzo|un quarto|tre quarti))?/);
  if (!m) return '';   // (7/12) "mattina"/"pomeriggio" da soli: nessuna ora (non si usano più)
  let h = +m[1], min = m[2] ? +m[2] : m[3] === 'un quarto' ? 15 : m[3] === 'tre quarti' ? 45 : m[3] ? 30 : 0;
  if (h > 23 || min > 59) return '';
  if (h >= 1 && h <= 6 && !t.includes('mattin')) h += 12;
  if (h < 12 && /pomerigg|sera/.test(t)) h += 12;
  return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
}

function validaOperazione(op, testo) {
  const pulisci = v => (typeof v === 'string' && v.trim()) ? v.trim() : null;
  let tipo = String(op.tipo || '').toLowerCase().trim();
  tipo = _TIPO_ALIAS[tipo] || tipo;
  if (!_OBBLIGATORI[tipo]) tipo = 'nota';
  const imp = typeof op.importo === 'number' ? op.importo : parseFloat(String(op.importo ?? '').replace(',', '.'));
  const o = {
    tipo,
    nome: pulisci(op.nome),
    lavoro: pulisci(op.lavoro),
    data: pulisci(op.data),
    importo: Number.isFinite(imp) && imp > 0 && imp <= 1e6 ? imp : null,
    importoStrano: Number.isFinite(imp) && (imp <= 0 || imp > 1e6),   // (12/12) anche oltre un milione   // (4/12) "meno 20", "0 euro": una cifra detta ma che non va
    testo: pulisci(op.testo),
  };
  if (tipo === 'cliente') {
    o.indirizzo = pulisci(op.indirizzo);
    o.ora = oraLavoro(pulisci(op.ora));
    const ore = typeof op.ore === 'number' ? op.ore : parseFloat(String(op.ore ?? '').replace(',', '.'));
    o.ore = Number.isFinite(ore) && ore > 0 && ore <= 24 ? ore : null;
    // (4/12) "ogni due settimane", "ogni settimana", "ogni mese": il lavoro si ripete (come "Si ripete" nel foglio)
    { const f = normalizza(testo || '');
      o.ripeti = /ogni (due|2) settimane|ogni quindici giorni|ogni 15 giorni/.test(f) ? '2sett' : /ogni settimana|tutte le settimane/.test(f) ? 'sett' : /ogni mese|tutti i mesi|una volta al mese/.test(f) ? 'mese' : null; }
    // (4/12) "tutto il giorno" / "una giornata" = le ore della tua giornata; "mezza giornata" = metà
    if (o.ore == null) {
      const f = normalizza(testo || ''), giornata = typeof oreGiornata !== 'undefined' ? oreGiornata : 8;
      if (/mezza giornata|mezzagiornata/.test(f)) o.ore = giornata / 2;
      else if (/tutto il giorno|tutta la giornata|giornata intera|una giornata|un giorno intero/.test(f)) o.ore = giornata;
      else {   // "ci vogliono tre giorni", "2 giornate": più giornate intere
        const g = f.match(/\b(due|tre|quattro|cinque|sei|sette|otto|nove|dieci|\d+)\s+(giorni|giornate)\b/);
        if (g) { const n = _NUMERI_PAROLE[g[1]] || +g[1]; if (n > 0 && n <= 60) o.ore = n * giornata; }
      }
    }
  }
  if (tipo === 'costo') {   // (4/12) spesa che si ripete, detta a voce
    const f = normalizza(testo || '') + ' ' + normalizza(op.testo || '');
    o.frequenza = /ogni tre mesi|ogni 3 mesi|trimestr/.test(f) ? 'trimestrale' : /ogni mese|al mese|mensil|tutti i mesi/.test(f) ? 'mensile' : /ogni anno|all'anno|all anno|annual|tutti gli anni/.test(f) ? 'annuale' : null;
  }
  if (tipo === 'nota') {
    o.sottotipo = ['lavoro', 'cliente'].includes(op.sottotipo) ? op.sottotipo : null;
    if (!o.testo) o.testo = testo; // una nota senza testo usa la frase intera
  }
  const mancanti = new Set((Array.isArray(op.missing_fields) ? op.missing_fields : []).map(String));
  for (const c of _OBBLIGATORI[tipo]) if (!o[c]) mancanti.add(c);
  if (tipo === 'costo' && !o.importo && !o.testo) mancanti.add('importo');
  // Tengo solo i campi mancanti che sono ancora davvero vuoti
  o.missing_fields = [...mancanti].filter(c => _NOMI_CAMPI[c] && !o[c]);
  if (tipo === 'tempo') {
    // Azione del cronometro: dall'AI, oppure capita dalle parole se manca
    let a = String(op.azione || '').toLowerCase().trim();
    if (!_AZIONI_TEMPO.includes(a)) {
      const s = normalizza(testo);
      a = /finit|termin/.test(s) ? 'fine' : /stacc/.test(s) ? 'stacco' : /pausa/.test(s) ? 'pausa' : /ripren|riparto|riparte|ricomincio|ricomincia|torno al lavoro|forza al lavoro/.test(s) ? 'riprendo' : 'inizio';
    }
    const ore = typeof op.ore === 'number' ? op.ore : parseFloat(String(op.ore ?? '').replace(',', '.'));
    o.ore = Number.isFinite(ore) && ore > 0 && ore <= 24 ? ore : oreDaTesto(testo);
    // Ore dette senza dire se ha finito: si segnano soltanto (a meno che la frase dica "finito" o "continuo/domani")
    if (o.ore && !['fine', 'stacco', 'ore'].includes(a)) {
      const s = normalizza(testo);
      a = /finit|termin/.test(s) ? 'fine' : /stacc|continu|domani/.test(s) ? 'stacco' : 'ore';
    }
    if (a === 'ore' && !o.ore) a = /finit|termin/.test(normalizza(testo)) ? 'fine' : 'inizio';   // "ore" senza numero: non c'è niente da segnare
    o.azione = a;
    // (7/12) "ieri ho fatto 8 ore da Rossi": le ore vanno su quel giorno, non su oggi
    o.giorno = o.ore ? giornoPassatoDetto(o.data, testo) : null;
    o.missing_fields = [];
  }
  if (tipo === 'pagamento') {
    o.stato = 'da_verificare'; // pagamenti: mai automatici
    // "ha pagato metà / un terzo / il 30%": una parte di quanto deve (solo se la cifra non è stata detta)
    let p = typeof op.parte === 'number' ? op.parte : parseFloat(op.parte);
    if (!(p > 0 && p < 1)) p = parteDaTesto(o.testo);
    if (Math.abs(p - 1 / 3) < 0.01) p = 1 / 3;
    if (Math.abs(p - 2 / 3) < 0.01) p = 2 / 3;
    o.parte = !o.importo && p > 0 && p < 1 ? p : null;
  }
  return o;
}

// Parte del dovuto detta a parole (se l'AI non l'ha già data come numero)
function parteDaTesto(t) {
  const s = normalizza(t || '');
  if (/\bmeta\b|\bmezzo\b/.test(s)) return 0.5;
  if (/\bdue terzi\b/.test(s)) return 2 / 3;
  if (/\bun terzo\b/.test(s)) return 1 / 3;
  if (/\btre quarti\b/.test(s)) return 0.75;
  if (/\bun quarto\b/.test(s)) return 0.25;
  const m = s.match(/(\d{1,2})\s*(%|per ?cento)/);
  return m ? +m[1] / 100 : null;
}
const nomeParte = p => Math.abs(p - 0.5) < 0.001 ? 'metà' : Math.abs(p - 1 / 3) < 0.001 ? 'un terzo' : Math.abs(p - 2 / 3) < 0.001 ? 'due terzi'
  : Math.abs(p - 0.25) < 0.001 ? 'un quarto' : Math.abs(p - 0.75) < 0.001 ? 'tre quarti' : `${Math.round(p * 100)}%`;

// Il cliente vero a partire dal nome detto: "Mario" → "Mario Rossi" se è l'unico Mario
function trovaCliente(nome) {
  const n = normalizza(nome || '');
  if (!n) return null;
  const tutti = clientiConosciuti();
  const esatto = tutti.find(c => normalizza(c.nome) === n);
  if (esatto) return esatto;
  // (4/12) stesse parole in un altro ordine, o con parentesi e titoli ("rossi mario", "Condominio Aurora (amm. Zanetti)")
  const k = nomeChiave(nome);
  const uguali = k ? tutti.filter(c => nomeChiave(c.nome) === k) : [];
  if (uguali.length === 1) return uguali[0];
  const simili = clientiConParole(nome, tutti);
  return simili.length === 1 ? simili[0] : null;
}
function dovutoDi(nome) { try { return conto(nome).dovuto || 0; } catch (e) { return 0; } }

// Spostamento: il nuovo giorno ha senso? Errori palesi → testo dell'avviso (altrimenti '')
function avvisoNuovaData(testoData, lavoro) {
  const { passata } = parsaDataOra(testoData);
  const fmt = iso => nomeGiorno(iso).toLowerCase();
  if (passata) return `${maiuscola(fmt(passata))} è già passato`;
  const nuova = parseDataRelativa(testoData);
  if (!nuova) return '';
  if (nuova < tra(0)) return `${maiuscola(fmt(nuova))} è già passato`;
  if (lavoro && nuova === lavoro.data) return `È già fissato per ${fmt(nuova)}`;
  return '';
}

// ---- Livello 4: trasforma una operazione valida in una voce dell'inbox ----
function _operazioneInItem(o, giorno) {
  const mancanti = o.missing_fields.map(c => _NOMI_CAMPI[c]);
  if (o.tipo === 'cliente') {
    const campi = [];
    if (o.nome) campi.push(['Nome', o.nome]);
    if (o.indirizzo) campi.push(['Indirizzo', o.indirizzo]);
    if (o.lavoro) campi.push(['Lavoro', o.lavoro]);
    if (o.data) campi.push(['Data', o.data]);
    if (o.ora) campi.push(['Ora', o.ora]);
    if (o.ore != null) campi.push(['OreStimate', String(o.ore)]);
    if (o.importo != null) campi.push(['Prezzo', String(o.importo)]);
    if (o.testo) campi.push(['Note', o.testo]);
    if (o.ripeti) campi.push(['Ripete', o.ripeti]);
    // Cliente già conosciuto: la via la prendo dai suoi dati se non è stata detta
    // (4/12) trovato anche con un altro ordine o senza parentesi: il nome diventa quello già salvato (niente clienti doppi)
    const giaCliente = o.nome ? trovaCliente(o.nome) : null;
    if (giaCliente && campi[0] && campi[0][0] === 'Nome') campi[0][1] = giaCliente.nome;
    if (!o.indirizzo && giaCliente && giaCliente.dove) campi.splice(1, 0, ['Indirizzo', giaCliente.dove]);
    // (4/12) sulla carta anche ora e prezzo, così si conferma senza aprirla
    const oraBreve = o.ora && /^\d/.test(o.ora) ? 'alle ' + o.ora.replace(/^0/, '') : o.ora;
    const item = { testa: (giaCliente && giaCliente.nome) || o.nome || o.lavoro || 'Nuovo lavoro', dati: [o.lavoro, o.data, oraBreve, o.importo != null ? euro(o.importo) : '', o.ripeti ? RIPETI[o.ripeti].nome.toLowerCase() : ''].filter(Boolean).join(' · ') || giorno, campi };
    // "Luca Bianchi vuole anche…" senza giorno, e Luca ha già un lavoro in agenda → proporre di aggiungerlo a quello
    if (!o.data && o.nome && o.lavoro) {
      const prossimo = lavori.filter(l => !l.fatto && !l.memo && normalizza(l.nome) === normalizza(o.nome) && l.data >= tra(0))
        .sort((a, b) => a.data.localeCompare(b.data))[0];
      if (prossimo) { item.aggiungiA = prossimo.id; item.aggiungiGiorno = nomeGiorno(prossimo.data).toLowerCase(); item.aggiungiCosa = prossimo.cosa || ''; }
    }
    return { cat: 'cliente', item };
  }
  if (o.tipo === 'riprogramma') {
    // (4/12) il lavoro da spostare: il prossimo da fare (da oggi in poi); solo se non c'è, l'ultimo rimasto indietro
    const cli = o.nome ? trovaCliente(o.nome) : null, nomeCli = cli ? cli.nome : o.nome;
    const suoi = nomeCli ? lavori.filter(l => !l.fatto && !l.memo && l.nome === nomeCli).sort((a, b) => a.data.localeCompare(b.data)) : [];
    const prossimo = suoi.find(l => l.data >= tra(0)) || suoi[suoi.length - 1] || null;
    const da = prossimo ? nomeGiorno(prossimo.data) : '';
    // (4/12) "al lunedì dopo", oppure lo stesso giorno in cui è già: si intende la settimana dopo
    let nuova = o.data ? parseDataRelativa(o.data) : null;
    if (nuova && prossimo && (nuova === prossimo.data || /\b(dopo|successiv|seguente)/.test(normalizza(o.data + ' ' + (o.testo || ''))))) {
      const d = daIso(nuova); while (iso(d) <= prossimo.data) d.setDate(d.getDate() + 7); nuova = iso(d);
    }
    const avviso = nuova ? avvisoNuovaData(nuova, prossimo) : (o.data ? avvisoNuovaData(o.data, prossimo) : '');
    const nota = o.data ? avvisoGiornoNumero(o.data) : '';   // "il 12 è sabato: messo martedì 8"
    const dati = nuova ? `→ ${nomeGiorno(nuova).toLowerCase()}${nota ? ` (${nota})` : ''}` : o.data ? `→ ${o.data}` : 'Nuovo giorno da scegliere';
    return { cat: 'riprogramma', item: { testa: nomeCli || 'Lavoro da spostare', dati, campi: [['Cliente', prossimo ? prossimo.nome : (nomeCli || '')], ['Da', da], ['A', nuova || o.data || '']], cal: true, mancanti, ...(avviso ? { avviso } : {}) } };
  }
  if (o.tipo === 'pagamento') {
    const cli = o.nome ? trovaCliente(o.nome) : null;
    const nome = cli ? cli.nome : o.nome;            // "Mario" → "Mario Rossi"
    let importo = o.importo, spiega = '';
    if (o.parte && nome) {                            // "metà": calcolo su quanto deve adesso
      const dov = dovutoDi(nome);
      if (dov > 0) { importo = arrotonda(dov * o.parte); spiega = `${nomeParte(o.parte)} di ${euro(dov)}`; }
      else spiega = `${nomeParte(o.parte)} di quanto deve`;
    }
    // (4/12) "Mi ha pagato" senza cifra: se deve qualcosa propongo tutto quello che deve; se non deve niente lo dico subito
    if (importo == null && o.importoStrano) spiega = 'cifra da controllare';   // non propongo tutto il dovuto se la cifra detta era strana
    else if (importo == null && !o.parte && nome) {
      const dov = dovutoDi(nome);
      if (dov > 0) { importo = dov; spiega = 'tutto quello che doveva'; }
      else spiega = 'non ti deve niente: quanto ti ha dato?';
    }
    const imp = importo != null ? euro(importo) : 'importo da scrivere';
    const campi = [['Cliente', nome || ''], ['Importo', importo != null ? String(importo) : '']];
    if (o.lavoro) campi.push(['Lavoro', o.lavoro]);   // (4/12) "acconto per la potatura": il lavoro già scelto nella carta
    if (o.testo) campi.push(['Dettagli', o.testo]);
    // (4/12) carta più corta: la cifra (o cosa manca), poi le parole dette tra virgolette
    const dati = importo != null ? `${imp}${spiega ? ` · ${spiega}` : ''}` : maiuscola(spiega || 'quanto ti ha dato?');
    return { cat: 'paga', item: { testa: nome || 'Pagamento', dati: dati + (o.testo ? ` · «${o.testo}»` : ''), campi, stato: 'da_verificare', mancanti, ...(o.parte ? { parte: o.parte } : {}) } };
  }
  if (o.tipo === 'costo') {
    // (4/12) "ogni mese / ogni anno / ogni 3 mesi": costo fisso che si ripete; la frequenza esce dalla descrizione
    const desc = (o.testo || o.lavoro || 'Spesa').replace(/[,;]?\s*(ogni|al|all')\s*(mese|anno|tre mesi|3 mesi|trimestre)\b/gi, '').replace(/\s*(mensile|annuale|trimestrale)\b/gi, '').trim() || 'Spesa';
    const campi = [['Descrizione', desc], ['Importo', o.importo != null ? String(o.importo) : '']];
    if (o.nome) campi.push(['Cliente', o.nome]);
    if (o.nome && o.lavoro) campi.push(['Lavoro', o.lavoro]);   // (4/12) "per l'impianto di irrigazione": il lavoro già scelto nella carta
    if (o.frequenza && !o.nome) campi.push(['Ripete', o.frequenza]);
    const ogni = { mensile: 'ogni mese', trimestrale: 'ogni 3 mesi', annuale: 'ogni anno' }[o.frequenza];
    return { cat: 'costo', item: { testa: desc, dati: [o.importo != null ? euro(o.importo) : '', o.nome ? 'per ' + o.nome : '', ogni && !o.nome ? ogni + ' · costo fisso' : ''].filter(Boolean).join(' · ') || giorno, campi, mancanti } };
  }
  // nota
  const campi = [['Cliente', o.nome || ''], ['Nota', o.testo]];
  if (o.data) campi.push(['Giorno', o.data]);
  // Titolo = la frase stessa (accorciata): diventa il nome del promemoria nel calendario
  const titolo = o.testo.length > 40 ? o.testo.slice(0, 38).trim() + '…' : o.testo;
  // con un giorno è un promemoria: il titolo è la cosa da fare ("Chiamare il Belvedere per il bilancio"), non "Nota Belvedere"
  const promemoria = o.data && parseDataRelativa(o.data);
  return { cat: 'nota', item: { testa: promemoria || !o.nome ? maiuscola(titolo) : `Nota ${o.nome}`, dati: promemoria ? [o.data, o.nome].filter(Boolean).join(' · ') : (o.data || giorno), campi } };
}

// (7/12) Il giorno passato detto insieme alle ore: "ieri", "l'altro ieri" (nella data dell'assistente o nella frase),
// oppure una data AAAA-MM-GG prima di oggi. Altrimenti null (= oggi).
function giornoPassatoDetto(data, testo) {
  const s = normalizza(`${data || ''} ${testo || ''}`);
  if (/\bl['’ ]?altro ?ieri\b|\baltroieri\b/.test(s)) return tra(-2);
  if (/\bieri\b/.test(s)) return tra(-1);
  const d = String(data || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d < tra(0) ? d : null;
  // (7/12) "lunedì ho fatto 8 ore": il lunedì appena passato (da 1 a 7 giorni fa, mai oggi).
  // Nella frase il giorno deve venire PRIMA delle ore: "8 ore da Rossi, continuo lunedì" è oggi (e lunedì si continua).
  const t = normalizza(testo || ''), dn = normalizza(d), posOre = t.search(/\bor[ae]\b/);
  for (let i = 0; i < 7; i++) {
    const re = new RegExp(`\\b${GIORNI_SETTIMANA[i]}\\b`), posT = t.search(re);
    if (!re.test(dn) && posT < 0) continue;
    if (posT >= 0 && posOre >= 0 && posT > posOre) continue;
    return tra(-((new Date().getDay() - i + 7) % 7 || 7));
  }
  return null;
}
const GIORNI_SETTIMANA = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];   // come getDay(), senza accenti

// Cronometro a voce: "inizio da…", "pausa", "riprendo", "stacco", "ho finito"
function eseguiTempo(o, silenzioso) {
  const nomeVero = o.nome ? (trovaCliente(o.nome)?.nome || o.nome) : null;
  const altroNome = cronometro && nomeVero && normalizza(nomeVero) !== normalizza(cronometro.nome);
  if (o.ore && ['fine', 'stacco', 'ore'].includes(o.azione)) return segnaOreDette(o.nome, o.lavoro, o.ore, o.azione, silenzioso, o.giorno);
  switch (o.azione) {
    case 'inizio': return avviaCronometro(o.nome, o.lavoro, silenzioso);
    case 'pausa': return pausaCronometro(silenzioso);
    case 'riprendo': return (!cronometro && o.nome) ? avviaCronometro(o.nome, o.lavoro, silenzioso) : riprendiCronometro(silenzioso);
    case 'stacco':
    case 'fine': {
      if (cronometro && !altroNome) return fermaCronometro(o.azione, Date.now(), silenzioso);
      if (altroNome) { const t = `Il cronometro è acceso su ${cronometro.nome}, non su ${nomeVero}`; if (!silenzioso) avvisa(t); return t; }
      // Nessun cronometro acceso: "ho finito da Rossi" segna comunque Fatto il suo lavoro di oggi (senza ore)
      if (o.azione === 'fine' && nomeVero) {
        const l = lavori.find(x => !x.fatto && !x.memo && x.data === tra(0) && normalizza(x.nome) === normalizza(nomeVero));
        if (l) {
          lavoroSegnaFatto(l, true); tutto();
          const t = `${l.nome}: fatto (cronometro non acceso, ore non segnate)`;
          if (!silenzioso) avvisa(t, { etichetta: 'Annulla', fai: () => { lavoroSegnaFatto(l, false); tutto(); } });
          return t;
        }
      }
      const t = 'Nessun cronometro acceso'; if (!silenzioso) avvisa(t); return t;
    }
  }
  return '';
}

function preventivoDaVoce(o) {
  const cli = o.nome ? trovaCliente(o.nome) : null, nome = cli ? cli.nome : (o.nome || '');
  document.querySelector('.barra button[data-vista="preventivi"]')?.click();
  _prevVista = 'lista'; disegnaPreventivi();
  const txt = $('prev-bar-txt'); if (!txt) return;
  txt.value = (nome ? `Preventivo per ${nome}: ` : '') + o.testo;
  cambiaModoAI('prev', true); txt.blur();
  _prevBozzaCliente = nome;
  avviaGeneraPreventivo();
}

function _aggiungiOperazioni(testo, risultato, giorno) {
  const ops = risultato.operations.filter(op => op && typeof op === 'object').map(op => validaOperazione(op, testo));
  if (!ops.length) ops.push(validaOperazione({ tipo: 'nota', testo }, testo));
  let note = 0, inbox = 0, notaScheda = null;
  const tempi = [];                                  // cronometro: avviene subito, non va in inbox
  const soloTempo = ops.every(o => o.tipo === 'tempo');

  for (const o of ops) {
    if (o.tipo === 'tempo') { tempi.push(eseguiTempo(o, !soloTempo)); continue; }
    // (4/12) "Fammi il preventivo per …" con il lavoro descritto: si va in Preventivi e l'assistente lo prepara subito
    if (o.tipo === 'preventivo') { preventivoDaVoce(o); continue; }
    // Nota per un lavoro: salvata su l.note del prossimo lavoro di quel cliente
    // (4/12) Con un giorno detto ("ricordami venerdì di chiamare il Belvedere") è un PROMEMORIA in quel giorno, anche se
    // nomini un cliente: prima finiva come nota sul suo prossimo lavoro e il giorno si perdeva.
    const conGiorno = o.tipo === 'nota' && o.data && parseDataRelativa(o.data);
    if (o.tipo === 'nota' && o.sottotipo === 'lavoro' && o.nome && !conGiorno) {
      const prossimo = lavori
        .filter(l => !l.fatto && !l.memo && normalizza(l.nome) === normalizza(o.nome) && l.data >= tra(0))
        .sort((a, b) => a.data.localeCompare(b.data))[0];
      if (prossimo) {
        const vecchie = prossimo.note || '';
        lavoroAggiorna(prossimo, { note: [vecchie, o.testo].filter(Boolean).join('\n') });
        note++;
        continue;
      }
      o.sottotipo = null; // nessun lavoro futuro trovato: tratta come nota generica
    }
    // Nota permanente del cliente: salvata nelle note rapide con prefisso [Nome]
    if (o.tipo === 'nota' && o.sottotipo === 'cliente' && !conGiorno) {
      // (4/12) Cliente già tuo: la nota va nella sua scheda (cancello, cane, codici), dove la cerchi quando sei lì
      const cliNota = o.nome ? trovaCliente(o.nome) : null;
      if (cliNota) {
        const e = prendiExtra(cliNota.nome);
        e.note = e.note ? e.note.trim() + '\n' + maiuscola(o.testo) : maiuscola(o.testo);
        notaScheda = cliNota.nome; dbSalva();
        note++;
        continue;
      }
      const nomeVero = o.nome ? (trovaCliente(o.nome)?.nome || o.nome) : null;
      const tNota = nomeVero ? `[${nomeVero}] ${o.testo}` : o.testo;
      const titolo = generaTitoloAuto(tNota);   // (13/12) il titolo legge anche il cliente tra [ ]
      noteRapide.unshift({ id: ++_nrId, titolo, testo: tNota, fatta: false, data: null });
      note++;
      continue;
    }
    // Nota senza cliente e senza giorno → direttamente nelle note rapide.
    // Con un giorno → card da confermare, che diventa un promemoria nel calendario.
    if (o.tipo === 'nota' && !o.nome && !(o.data && parseDataRelativa(o.data))) {
      // Nota di emergenza (AI non ha risposto bene): il titolo dice il motivo, per capire cosa è successo
      const titolo = risultato._fallback ? `Da controllare (${risultato._motivo || 'AI non raggiungibile'})` : generaTitoloAuto(o.testo);
      noteRapide.unshift({ id: ++_nrId, titolo, testo: o.testo, fatta: false, data: null });
      note++;
      continue;
    }
    const { cat, item } = _operazioneInItem(o, giorno);
    if (risultato._fraseId) item.fraseId = risultato._fraseId;   // (16/12) confermata o scartata: si sa di quale frase era
    if (testo && !item.detto) item.detto = String(testo).trim();   // (19/12) sulla carta si vede la frase che hai detto
    // Sempre nell'inbox, mai schermate che si aprono da sole: l'utente parla e torna a lavorare,
    // poi conferma con calma (es. la sera).
    INBOX_ESEMPI[cat].voci.unshift(item);
    inbox++;
  }

  // Badge aggiornati una volta sola, alla fine
  if (note) { aggiornaBadgeNote(); if (typeof disegnaNoteRapide === 'function') disegnaNoteRapide(); }
  if (inbox) aggiornaBadge();
  // Se l'inbox è aperta (mic dentro l'inbox), ridisegna la lista per mostrare le nuove card
  if (inbox && !$('ai-inbox').hidden && _inboxCatCorrente) apriInbox(_inboxCatCorrente);

  if (risultato._fallback) { avvisa(navigator.onLine === false ? "Niente internet: l'ho salvato come nota, lo sistemi dopo." : "Non ho capito bene: l'ho salvato come nota. Controllalo."); return; }   // (12/12) senza internet si dice il vero motivo
  if (soloTempo) return;                             // il cronometro ha già dato il suo avviso (con Annulla)
  const pezzi = tempi.filter(Boolean);
  if (inbox) pezzi.push(inbox === 1 ? '1 voce da confermare' : `${inbox} voci da confermare`);
  if (note) pezzi.push(note === 1 && notaScheda ? `Nota salvata nella scheda di ${notaScheda}` : note === 1 ? '1 nota salvata' : `${note} note salvate`);
  avvisa(pezzi.join(', '));
}

// (4/12) Frasi senza niente da segnare ("ehm… niente, scusa", "lascia perdere"): non diventano note
const PAROLE_VUOTE = new Set(['ehm', 'eh', 'uhm', 'mm', 'mmm', 'boh', 'niente', 'nulla', 'scusa', 'scusami', 'no', 'ok', 'okay', 'va', 'bene', 'annulla', 'lascia', 'perdere', 'stop', 'basta', 'aspetta', 'ciao', 'prova', 'si', 'sì', 'non', 'importa', 'fa', 'niente.']);
function fraseVuota(testo) {
  const parole = String(testo || '').toLowerCase().replace(/[^a-zàèéìòù\s]/g, ' ').split(/\s+/).filter(Boolean);
  return !parole.length || parole.every(p => PAROLE_VUOTE.has(p));
}

function aggiungiVoceInbox(testo, risultato) {
  if (fraseVuota(testo)) { avvisa('Non ho segnato niente'); return; }
  const giorno = new Date().toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });

  // Fallback degradato: nessun risultato → la trascrizione diventa una nota, mai persa
  if (!risultato) risultato = { operations: [{ tipo: 'nota', testo }], _fallback: true };

  // Formato multi-operazione: {operations: [...]}
  if (typeof risultato === 'object' && Array.isArray(risultato.operations)) {
    _aggiungiOperazioni(testo, risultato, giorno);
    return;
  }

  // Vecchio formato AI (campo "tipo") — compatibilità
  if (risultato && typeof risultato === 'object' && risultato.tipo) {
    const r = risultato;

    if (r.tipo === 'lavoro') {
      const campi = [];
      if (r.nome) campi.push(['Nome', r.nome]);
      if (r.indirizzo) campi.push(['Indirizzo', r.indirizzo]);
      if (r.lavoro) campi.push(['Lavoro', r.lavoro]);
      if (r.data) campi.push(['Data', r.data]);
      if (r.ora) campi.push(['Ora', r.ora]);
      if (r.prezzo != null) campi.push(['Prezzo', String(r.prezzo)]);
      if (r.ore != null) campi.push(['OreStimate', String(r.ore)]);
      if (!campi.length) campi.push(['Trascritto', testo]);
      const item = { testa: r.nome || testo, dati: giorno, campi };
      setTimeout(() => apriModificaInboxCliente(null, item), 100);
      return;
    }

    if (r.tipo === 'nota') {
      const testoNota = r.testo || testo;
      let dataNota = null;
      if (r.data) { const { data: d } = parsaDataOra(r.data); dataNota = d; }
      noteRapide.unshift({ id: ++_nrId, titolo: generaTitoloAuto(testoNota), testo: testoNota, fatta: false, data: dataNota });
      aggiornaBadgeNote();
      avvisa('Nota salvata');
      return;
    }

    if (r.tipo === 'costo') {
      const item = {
        testa: r.lavoro || 'Spesa',
        dati: r.importo != null ? `€${r.importo}` : giorno,
        campi: [['Descrizione', r.lavoro || testo], ['Importo', r.importo != null ? String(r.importo) : '']]
      };
      INBOX_ESEMPI.costo.voci.unshift(item);
      aggiornaBadge();
      avvisa('Spesa salvata');
      return;
    }

    if (r.tipo === 'sposta') {
      const item = {
        testa: r.nome || testo,
        dati: r.data || giorno,
        campi: [['Cliente', r.nome || ''], ['Da', 'oggi'], ['A', r.data || '']]
      };
      setTimeout(() => apriRiprogrammaInbox(null, item), 100);
      return;
    }

    if (r.tipo === 'pagamento') {
      const item = {
        testa: r.nome || testo,
        dati: r.importo != null ? `€${r.importo}` : giorno,
        campi: [['Cliente', r.nome || testo], ['Importo', r.importo != null ? String(r.importo) : '']]
      };
      INBOX_ESEMPI.paga.voci.unshift(item);
      aggiornaBadge();
      avvisa('Pagamento salvato');
      return;
    }

    // Tipo sconosciuto → nota
    noteRapide.unshift({ id: ++_nrId, titolo: generaTitoloAuto(testo), testo, fatta: false, data: null });
    aggiornaBadgeNote();
    avvisa('Nota salvata');
    return;
  }

  // Vecchio formato AI (campo "categoria") — compatibilità
  if (risultato && typeof risultato === 'object' && risultato.categoria) {
    const dest = _CAT_TO_INBOX[risultato.categoria] || 'nota';
    const item = {
      testa: risultato.titolo || testo,
      dati: risultato.dati || giorno,
      campi: (risultato.campi && risultato.campi.length) ? risultato.campi : [['Trascritto', testo]],
    };
    if (risultato.categoria === 'cliente') {
      setTimeout(() => apriModificaInboxCliente(null, item), 100);
      return;
    }
    if (INBOX_ESEMPI[dest]) INBOX_ESEMPI[dest].voci.unshift(item);
    aggiornaBadge();
    return;
  }

  // Stringa dal fallback keyword
  const catStr = typeof risultato === 'string' ? risultato : 'nota';
  const dest = (catStr === 'tutto' || !INBOX_ESEMPI[catStr]) ? 'nota' : catStr;
  if (dest === 'nota') {
    noteRapide.unshift({ id: ++_nrId, titolo: generaTitoloAuto(testo), testo, fatta: false, data: null });
    aggiornaBadgeNote();
    avvisa('Nota salvata');
  } else {
    const item = { testa: testo, dati: giorno, campi: [['Trascritto', testo]] };
    if (INBOX_ESEMPI[dest]) INBOX_ESEMPI[dest].voci.unshift(item);
    aggiornaBadge();
  }
}

let _micRiconosc = null;
let _micFinaleTrovato = false;
let _micFerma = null;   // ferma l'ascolto e salva subito (toccando di nuovo Parla)
let _micOpz = null;     // (13/12) ascolto per un'altra parte dell'app (Preventivi): il suo tasto e cosa fare con la frase

function chiudiMicBox() {
  const box = $('mic-box');
  if (!box || box.hidden) return;
  if (_micRiconosc) { const r = _micRiconosc; _micRiconosc = null; try { r.stop(); } catch(e){} }   // null prima: così chiudere con la X non salva
  _micFerma = null;
  box.hidden = true;
  const sil = $('mic-box-silenzio'); if (sil) sil.classList.remove('attivo');
  document.body.classList.remove('bloccato');
  if (_micOpz) {
    const b = _micOpz.bottone && $(_micOpz.bottone);
    if (b) { b.classList.remove('ascolta'); if (_micOpz.tornaCome != null) b.innerHTML = _micOpz.tornaCome; }
    $('ai-mic')?.classList.remove('ascolta');
    _micOpz = null;
  } else if (_micSorgente === 'clienti') {
    const cb = $('c-btn-mic');
    if (cb) cb.classList.remove('ascolta');
  } else {
    const btn = $('ai-mic');
    btn.classList.remove('ascolta');
    btn.innerHTML = SVG_MIC + ' Parla';
  }
  _micSorgente = null;
}


// ---- Microfono unico: stesso percorso (voce → AI → inbox) per tutti e 3 i bottoni ----
// sorgente: 'globale' (barra in basso) | 'inbox' (dentro le notifiche) | 'clienti' (pagina Clienti)
const _MIC_BOTTONI = { globale: 'ai-mic', clienti: 'c-btn-mic' };
const SVG_MIC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONE['microfono']}</svg>`;

// (13/12) opz (per i Preventivi, scelta A di prove/ascolto-preventivi.html): lo stesso riquadro "Ti ascolto",
//   ma la frase va a opz.alFinale invece che all'assistente. { bottone, tornaCome, esempio, alFinale }
function avviaMicrofono(sorgente, opz = null) {
  if (_micRiconosc) { if (_micFerma) _micFerma(); return; }   // mentre ascolta, toccare Parla = ho finito, salva
  const btn = $(opz ? opz.bottone : _MIC_BOTTONI[sorgente]);
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    // (19/12, controllo) Nessun microfono: si dice e si apre lo scrivi, come nei Preventivi.
    // Prima si faceva finta di ascoltare e al secondo tocco nasceva una carta falsa "Simulazione AI" nelle Conferme.
    avvisa('Qui il microfono non funziona: scrivi invece di parlare.');
    if (sorgente === 'globale' && typeof apriScrivi === 'function') apriScrivi();
    return;
  }

  // 0. Senza chiave: prima il popup della chiave, poi il microfono parte da solo
  if (!opz && !assistenteAttivo()) { apriChiaveAI(sorgente); return; }   // i Preventivi controllano da soli

  // 1. Resetta lo stato e apre il riquadro
  const catWrap = $('mic-box-cat-wrap');
  const catEl = $('mic-box-cat');
  // Dentro una categoria si mostra quella; in "tutte" niente (decide l'AI)
  const catIniziale = sorgente === 'inbox' ? (_inboxCatCorrente && _inboxCatCorrente !== 'tutto' ? _inboxCatCorrente : null)
                    : sorgente === 'clienti' ? 'cliente' : null;
  $('mic-box-testo').innerHTML = `<em>${opz && opz.esempio ? sicuro(opz.esempio) : 'Di\' cosa c\'è da fare. Per esempio: «Domani da Rossi, taglio erba, 80 euro»'}</em>`;
  $('mic-box-stato').textContent = 'Ti ascolto';
  if (catIniziale) {
    const info = CAT_INFO[catIniziale] || CAT_INFO.nota;
    catEl.textContent = info.nome;
    catEl.className = 'mic-box-cat cat-' + catIniziale;
    catWrap.hidden = false;
  } else {
    catWrap.hidden = true;
  }
  $('mic-box').hidden = false;
  document.body.classList.add('bloccato');
  if (btn) btn.classList.add('ascolta');
  if (sorgente === 'globale') btn.innerHTML = SVG_MIC + ' In ascolto…';
  if (opz) $('ai-mic')?.classList.add('ascolta');
  _micFinaleTrovato = false;
  _micSorgente = sorgente; _micOpz = opz;
  vibra();   // (13/12) un colpo quando comincia ad ascoltare

  // 2. Riconoscimento vocale (uguale per tutti)
  const sr = new SpeechRecognition();
  _micRiconosc = sr;
  sr.lang = 'it-IT';
  sr.interimResults = true;
  sr.continuous = true;      // non chiude il browser alla prima pausa: chiudo io dopo il silenzio, con la barra
  sr.maxAlternatives = 1;

  // Silenzio (9/12, seconda versione): la barra ha sempre il suo posto (il riquadro non salta più) e parte solo
  // quando il telefono dice che la frase è finita (risultato "finale", niente parole in sospeso): dopo PAUSA_MS
  // si riempie in BARRA_MS; piena = salvo. Se ci sono ancora parole in sospeso e non arriva niente per
  // PAUSA_LUNGA_MS, parte lo stesso (certi telefoni tardano il "finale"). Se riprendo a parlare torna vuota piano.
  // Prima partiva a ogni pausa di 0,4 s e il riquadro si allungava e accorciava di continuo: fastidioso.
  // Se non dico niente per 8 secondi: "Non ho sentito niente".
  const PAUSA_MS = 150, PAUSA_LUNGA_MS = 1400, BARRA_MS = 800, ATTESA_MS = 8000;
  const sil = $('mic-box-silenzio'), silBarra = $('mic-box-silenzio-barra');
  let finali = '', interimUltimo = '', dettoUltimo = '', errore = false, tPausa = 0, tBarra = 0, barraPiena = false;
  const ferma = () => { clearTimeout(tPausa); clearTimeout(tBarra); try { sr.stop(); } catch (e) {} };
  _micFerma = ferma;
  const svuotaBarra = () => {
    clearTimeout(tPausa); clearTimeout(tBarra);
    if (!barraPiena) return;
    barraPiena = false;
    if (sil) sil.classList.remove('attivo');
    if (silBarra) { silBarra.style.transition = 'transform .2s ease-out'; silBarra.style.transform = 'scaleX(0)'; }
  };
  const riempiBarra = () => {
    barraPiena = true;
    if (sil && silBarra) {
      sil.classList.add('attivo');
      silBarra.style.transition = 'none'; silBarra.style.transform = 'scaleX(0)'; void silBarra.offsetWidth;
      silBarra.style.transition = `transform ${BARRA_MS}ms linear`; silBarra.style.transform = 'scaleX(1)';
    }
    tBarra = setTimeout(ferma, BARRA_MS);
  };
  if (sil) sil.classList.remove('attivo');
  if (silBarra) { silBarra.style.transition = 'none'; silBarra.style.transform = 'scaleX(0)'; }
  tPausa = setTimeout(ferma, ATTESA_MS);

  sr.onresult = (e) => {
    let interim = ''; finali = '';
    for (let i = 0; i < e.results.length; i++) {
      const pezzo = e.results[i][0].transcript;
      if (e.results[i].isFinal) finali += pezzo; else interim += pezzo;
    }
    interimUltimo = interim;
    const detto = (finali + ' ' + interim).trim();
    if (!detto) return;
    // Lo stesso testo ripetuto (succede su Android) non è parlare di nuovo: la barra non si tocca
    const chiave = finali.trim() + '|' + interim.trim();
    if (chiave === dettoUltimo) return;
    dettoUltimo = chiave;
    $('mic-box-testo').innerHTML = sicuro(finali.trim()) + (interim ? ` <em>${sicuro(interim.trim())}</em>` : '');
    svuotaBarra();   // ho detto qualcosa di nuovo: la barra torna vuota (piano) e il conto ricomincia
    tPausa = setTimeout(riempiBarra, interim.trim() ? PAUSA_LUNGA_MS : PAUSA_MS);
    // Indovina la categoria mentre si parla: solo per il bottone globale
    if (sorgente === 'globale') {
      const cat = categorizzaVoce(detto);
      if (cat !== 'tutto') {
        const info = CAT_INFO[cat];
        catEl.textContent = info.nome;
        catEl.className = 'mic-box-cat cat-' + cat;
        catWrap.hidden = false;
      } else {
        catWrap.hidden = true;
      }
    }
  };
  sr.onerror = (e) => {
    if (e.error === 'aborted' || e.error === 'no-speech') return;   // ci pensa onend
    errore = true;
    clearTimeout(tPausa); clearTimeout(tBarra);
    if (e.error === 'not-allowed') {
      $('mic-box-stato').textContent = 'Microfono bloccato';
      $('mic-box-testo').innerHTML = '<em>Dai il permesso al microfono: Impostazioni del browser › Autorizzazioni › Microfono.</em>';
      setTimeout(chiudiMicBox, 4000);
    } else chiudiMicBox();
  };
  sr.onend = () => {
    clearTimeout(tPausa); clearTimeout(tBarra);
    if (_micRiconosc !== sr || errore) return;     // chiuso con la X, o già gestito: non salvo niente
    _micRiconosc = null; _micFerma = null;
    const finale = (finali + ' ' + interimUltimo).trim();   // di solito fermandosi il browser rende 'finale' anche l'ultimo pezzo
    if (!finale) {
      $('mic-box-stato').textContent = 'Non ho sentito niente';
      $('mic-box-testo').innerHTML = '<em>Riprova toccando Parla.</em>';
      catWrap.hidden = true;
      setTimeout(chiudiMicBox, 1800);
      return;
    }
    _micFinaleTrovato = true;
    $('mic-box-stato').textContent = 'Fatto, ci penso io';
    $('mic-box-testo').textContent = finale;
    vibra();
    if (opz && opz.alFinale) { setTimeout(chiudiMicBox, 450); opz.alFinale(finale); return; }
    // Chiude subito dopo un breve istante — l'AI lavora in background (sotto Parla compare la sagoma)
    setTimeout(chiudiMicBox, 450);
    if (fraseRicordami(finale)) return;   // (13/12) "ricordami…" va sempre nelle Note
    if (assistenteNuovoAcceso()) { frasePerAssistenteNuovo(finale); return; }   // (7/12) prova dell'assistente con gli attrezzi (23)
    categorizzaVoceAI(finale).then(ris => {
      aggiungiVoceInbox(finale, ris);
      if (ris && ris._chiaveErrata) apriChiaveAI(sorgente, serverAssistente() ? 'L’assistente non è più attivo su questo telefono. Rimetti il codice.' : 'La chiave salvata non funziona. Incollane una nuova.');
    }).catch(e => {
      const motivo = motivoErroreAI(e);
      const chiaveErrata = e && !e.motivo && (e.stato === 401 || e.stato === 403);   // (10/12) i no del server li gestisce problemaAI
      if (chiaveErrata) { ANTHROPIC_KEY = ''; try { localStorage.removeItem('anthropic_key'); } catch(_){} }
      aggiungiVoceInbox(finale, { operations: [{ tipo: 'nota', testo: finale }], _fallback: true, _motivo: motivo, _chiaveErrata: chiaveErrata });
    });
  };
  sr.start();
}

// Parla al centro della barra (3/12): in Preventivi fa il preventivo, altrove va all'assistente come prima
// Tenendo premuto (mezzo secondo) si apre invece la casella per scrivere (idea del titolare, 3/12).
let _parlaPremuto = false;
$('ai-mic').onclick = () => {
  if (_parlaPremuto) { _parlaPremuto = false; return; }   // il dito era rimasto giù: la casella è già aperta
  // (19/12, controllo) doppio tocco su Salva: il secondo tocco cadeva su Parla appena il foglio si chiudeva
  if (typeof chiusoAlle === 'number' && Date.now() - chiusoAlle < 600) return;
  if (!$('vista-preventivi').hidden) avviaMicPrevBar(); else avviaMicrofono('globale');
};
// Apre la casella per scrivere: in Preventivi quella del preventivo, altrove quella sotto il calendario
function apriScrivi() {
  if (!$('vista-preventivi').hidden) { cambiaModoAI('prev', true); return; }
  if ($('vista-calendario').hidden) document.querySelector('.barra button[data-vista="calendario"]')?.click();
  cambiaModoAI('home', true);
}
// La scritta "Scrivi invece di parlare" (nel riquadro di ascolto) serve finché non si impara il gesto:
// dopo 3 volte che si tiene premuto Parla, sparisce. Si conta sul telefono, come gli esempi "Prova a dire".
const PREMUTO_PER_IMPARARE = 3;
function volteScriviPremuto() { try { return Number(localStorage.getItem('scriviPremuto')) || 0; } catch (e) { return 0; } }
function aggiornaScritteScrivi() { const b = $('mic-box-scrivi'); if (b) b.hidden = volteScriviPremuto() >= PREMUTO_PER_IMPARARE; }
{
  const b = $('ai-mic'); let timer = 0;
  const via = () => { clearTimeout(timer); timer = 0; };
  b.addEventListener('pointerdown', () => {
    _parlaPremuto = false; via();
    timer = setTimeout(() => {
      timer = 0; _parlaPremuto = true; vibra();
      try { localStorage.setItem('scriviPremuto', String(volteScriviPremuto() + 1)); } catch (e) {}
      aggiornaScritteScrivi(); apriScrivi();
    }, 500);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, via));
  b.addEventListener('contextmenu', e => e.preventDefault());   // niente menu del telefono tenendo premuto
  aggiornaScritteScrivi();
}
// "Scrivi invece di parlare" dentro il riquadro di ascolto: si chiude il microfono e si apre la casella per scrivere
// (sotto il calendario; se eri in un'altra schermata, si torna al calendario)
$('mic-box-scrivi').onclick = () => { chiudiMicBox(); apriScrivi(); };

function toggleAiScrivi() {
  const mic = $('ai-mic'), inp = $('ai-testo-input'), invia = $('ai-testo-invia');
  const icMatita = $('ai-scrivi-ic-matita'), icMic = $('ai-scrivi-ic-mic');
  if (!mic || !inp) return;
  cambiaModoAI('home');   // matita ↔ microfono: tutta la logica è in cambiaModoAI / aggiornaCaselleAI
}

function inviaTestoAI() {
  const inp = $('ai-testo-input'); if (!inp) return;
  const testo = inp.value.trim(); if (!testo) return;
  if (fraseVuota(testo)) { inp.value = ''; cambiaModoAI('home', false); avvisa('Non ho capito: scrivi cosa devo segnare, per esempio «domani taglio erba da Rossi, 50 euro»'); return; }
  if (!assistenteAttivo()) { apriChiaveAI('globale'); return; }
  inp.value = '';
  cambiaModoAI('home', false);
  vibra();
  // AI in background, niente riquadro
  if (fraseRicordami(testo)) return;   // (13/12) "ricordami…" va sempre nelle Note
  if (assistenteNuovoAcceso()) { frasePerAssistenteNuovo(testo); return; }   // (7/12) prova dell'assistente con gli attrezzi (23)
  categorizzaVoceAI(testo).then(ris => aggiungiVoceInbox(testo, ris)).catch(() => aggiungiVoceInbox(testo, { operations: [{ tipo: 'nota', testo }], _fallback: true }));
}
$('mic-box-chiudi').onclick = chiudiMicBox;
// (18/12, collaudo) La casella "Scrivi un messaggio…" si chiude da sola se la lasci vuota (prima restava lì per sempre)
$('ai-testo-input').addEventListener('blur', () => setTimeout(() => { const i = $('ai-testo-input'); if (i && !i.value.trim() && document.activeElement !== i) cambiaModoAI('home', false); }, 200));

// Costi rapidi: con un tocco si aggiunge la voce e si scrive l'importo. Si cambiano dalle Impostazioni.
// "Personale" è sempre il primo ed è speciale: ore × costo all'ora.
const COSTI_RAPIDI = ['Terra', 'Piante', 'Concime', 'Attrezzature', 'Noleggio', 'Carburante', 'Smaltimento'];
// (15/12) Costo all'ora di base di chi ti aiuta: 30 €, fisso. Non si imposta più a parte: ognuno ha il suo in "Chi ti aiuta"
let costoOrario = 30;
// (15/12) Il cronometro arrotonda le ore: 1, 5, 15, 30 o 60 minuti (Impostazioni › Cronometro)
let arrotondaCrono = 15;
// (15/12) Chi ti dà una mano: [{ nome, tariffa }]. Si riempie da solo quando nei costi scrivi un nome con il suo costo all'ora.
const DIPENDENTI = [];
// (16/12, scelta del titolare) Chi lavora con te: { nome, tipo: 'ore' (collaboratore: tariffa all'ora, costo del lavoro)
// | 'dip' (dipendente: stipendio, costoMese = quanto costa davvero, giornoPaga; costo dell'azienda, non del lavoro) }
// Interruttore principale "Lavori con altre persone?": null = non ancora scelto (sì se hai già persone o costi di personale)
let conAltri = null;
const eDipendente = d => !!d && d.tipo === 'dip';
// (19/12 sera, il titolare) tolto l'interruttore nel Profilo: lavori con altri se in Chi lavora con te c'è qualcuno (conAltri resta solo nei dati salvati)
const lavoriConAltri = () => DIPENDENTI.some(d => d.nome) || (typeof lavori !== 'undefined' && lavori.some(l => ((l.costi && l.costi.voci) || []).some(v => v.tipo === 'Personale')));

// Lavori più comuni: un tocco li aggiunge a "Cosa c'è da fare", un altro tocco li toglie.
// In futuro si potranno cambiare dalle Impostazioni.
const LAVORI_COMUNI = ['Taglio erba', 'Potatura', 'Taglio siepe', 'Irrigazione', 'Raccolta foglie', 'Pulizia giardino', 'Vigneto', 'Manutenzione verde'];
const STELLE_MAX = 5;   // (19/12 sera, il titolare) negli elenchi si mettono fino a 5 stelle: quelli a vista; gli altri dietro ···
const LAVORI_STELLE = []; // nomi stellati (max 5); vuoto = usa le prime 5 della lista
const lavoriPrincipali = () => { const s = LAVORI_STELLE.filter(n => LAVORI_COMUNI.includes(n)).slice(0, STELLE_MAX); return s.length ? s : LAVORI_COMUNI.slice(0, STELLE_MAX); };
const pezziCosa = () => $('f-cosa').value.split(',').map(s => s.trim()).filter(Boolean);
let _comuniEspansi = false;