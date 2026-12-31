// Parte 01 di 11: base conti e clienti
// Qui dentro: Funzioni di base: date, conti, clienti e avvisi di servizio. Qui sono definite le regole di calcolo dei soldi.

// Icone a linea comuni (vocabolario 02/12: niente emoji). Uso: iconaLinea('calendario')
// (18/12) i nomi di prima, coi disegni del pacchetto (00b-icone.js)
const ICONE_LINEA = { chiudi: ICONE.chiudi, calendario: ICONE.calendario, persona: ICONE.persona, casa: ICONE.casa, avviso: ICONE.avviso, piu: ICONE.piu, indietro: ICONE.indietro, ok: ICONE.ok, avanti: ICONE.avanti, ripeti: ICONE.ripeti, nota: ICONE.nota, cestino: ICONE.elimina };
// (17/12) La spunta di Fatto (cf-segno): ogni cosa da spuntare usa questa, mai un cerchio vuoto
const CF_SEGNO = '<svg class="cf-segno" viewBox="0 0 24 24" aria-hidden="true"><circle class="cf-anello" cx="12" cy="12" r="10.5"/><path class="cf-spunta" d="M7.2 12.4l3.2 3.2 6.4-6.6" pathLength="100"/></svg>';
function iconaLinea(nome) { return '<svg class="ic-linea" viewBox="0 0 24 24" aria-hidden="true">' + (ICONE_LINEA[nome] || '') + '</svg>'; }

// ======== ELENCHI CHE SI ALLUNGANO (6/12, regola unica di tutta l'app) ========
// Si vedono le prime 3 righe; sotto "Mostra altri N" → "Mostra meno". Se le righe in più sarebbero una sola,
// si mostra tutto (nascondere una riga non ha senso). chiave = quale elenco (es. 'scheda-lavori:Rossi'):
// resta aperto finché non lo chiudi, anche quando la pagina si ridisegna.
// Le righe nascoste stanno in un contenitore "display: contents": per lo stile restano figlie dell'elenco.
// chip: per le file di bottoncini (es. "Per quale lavoro?") il tasto è un bottoncino "+N" / "Meno".
const ELENCO_VISIBILI = 3;
const _elenchiAperti = new Set();
// piede: un tasto da mettere sotto le righe e sopra "Mostra altri" (es. "+ Aggiungi una spesa", 6/12)
function elencoEspandibile(chiave, righe, { visibili = ELENCO_VISIBILI, chip = false, piede = '' } = {}) {
  if (righe.length <= visibili + (visibili > 1 ? 1 : 0)) return righe.join('') + piede;   // (15/12) con 1 visibile, anche 2 righe si chiudono
  const aperto = _elenchiAperti.has(chiave), altri = righe.length - visibili;
  const testo = aperto ? (chip ? 'Meno' : 'Mostra meno') : (chip ? `+${altri}` : `Mostra altri ${altri}`);
  return righe.slice(0, visibili).join('')
    + `<div class="esp-oltre"${aperto ? '' : ' hidden'}>${righe.slice(visibili).join('')}</div>` + piede
    + `<button type="button" class="${chip ? 'chip esp-chip' : 'esp-tasto'}" data-esp="${String(chiave).replace(/"/g, '&quot;')}" data-altri="${altri}" aria-expanded="${aperto}">${testo}</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-esp]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const chiave = b.dataset.esp, aperto = !_elenchiAperti.has(chiave), chip = b.classList.contains('esp-chip');
  if (aperto) _elenchiAperti.add(chiave); else _elenchiAperti.delete(chiave);
  let oltre = b.previousElementSibling;   // fra le righe nascoste e il tasto può esserci il "piede"
  while (oltre && !oltre.classList.contains('esp-oltre')) oltre = oltre.previousElementSibling;
  if (oltre) oltre.hidden = !aperto;
  b.setAttribute('aria-expanded', aperto);
  b.textContent = aperto ? (chip ? 'Meno' : 'Mostra meno') : (chip ? `+${b.dataset.altri}` : `Mostra altri ${b.dataset.altri}`);
  if (!aperto) b.scrollIntoView({ block: 'nearest' });   // chiudendo, il tasto resta sotto gli occhi
});

const OGGI = new Date(); OGGI.setHours(0, 0, 0, 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tra = n => { const d = new Date(OGGI); d.setDate(d.getDate() + n); return iso(d); };

const lavori = [];

// Telefoni di prova (facoltativi: non tutti i clienti ce l'hanno)
const TELEFONI = {};

// Altre impostazioni di ogni cliente: telefoni, colore, ogni quanto si ripete il lavoro
const extra = {};
const prendiExtra = nome => extra[nome] || (extra[nome] = { tel: '', colore: '', ripeti: 'no', note: '', mesiSemestrale: [] });
for (const [n, t] of Object.entries(TELEFONI)) prendiExtra(n).tel = t;
const COLORI = [['', 'Nessuno'], ['#d64545', 'Rosso'], ['#e08a2e', 'Arancione'], ['#d4b11f', 'Giallo'], ['#3d9a5b', 'Verde'], ['#3b82c4', 'Azzurro'], ['#8a5cc7', 'Viola'], ['#e05591', 'Rosa']];
const RIPETI = { no: { nome: 'No' }, sett: { nome: 'Ogni settimana', giorni: 7 }, '2sett': { nome: 'Ogni 2 settimane', giorni: 14 }, mese: { nome: 'Ogni mese', mesi: 1 }, anno: { nome: 'Ogni anno', mesi: 12 } };

// La k-esima volta dopo la data di partenza (le domeniche passano al lunedì)
// ======== FUNZIONI DI SUPPORTO (ripetizioni, costi, clienti, date) ========
// (19/12, controllo) Sommare mesi senza scavalcare: dal 31 gennaio, "un mese dopo" è il 28 febbraio, non il 3 marzo.
// giorno = il giorno voluto (di solito quello di partenza): se il mese è più corto, l'ultimo giorno del mese.
function piuMesi(data, mesi, giorno) {
  const d = new Date(data), g = giorno || d.getDate();
  const x = new Date(d.getFullYear(), d.getMonth() + mesi, 1);
  x.setDate(Math.min(g, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
  return x;
}
function volta(partenza, regola, k) {
  const r = RIPETI[regola]; let d = daIso(partenza);
  if (r.giorni) d.setDate(d.getDate() + r.giorni * k); else d = piuMesi(d, r.mesi * k);
  // La domenica passa al lunedì. (30/12) "Ogni mese" resta nel suo mese: se il lunedì è già il mese dopo, va al sabato
  // (prima dal 31 un mese restava vuoto e un altro ne aveva due).
  if (d.getDay() === 0) { const m = d.getMonth(); d.setDate(d.getDate() + 1); if (r.mesi && d.getMonth() !== m) d.setDate(d.getDate() - 2); }
  return d;
}
// (7/12) Fino a quando si ripete (lo sceglie lui, scelto il 7/12 col titolare): scelte pronte dal primo giorno, in ordine di data.
// Prima si ripeteva sempre per 12 mesi, anche d'inverno.
function scelteFinoA(partenza) {
  const d = daIso(partenza || tra(0));
  const piu = m => iso(piuMesi(d, m));
  const ott = new Date(d.getFullYear(), 9, 31); if (ott <= d) ott.setFullYear(ott.getFullYear() + 1);
  return [['1m', 'Per 1 mese', piu(1)], ['3m', 'Per 3 mesi', piu(3)], ['ott', 'Fino a fine ottobre', iso(ott)], ['anno', 'Per un anno', piu(12)]]
    .sort((a, b) => a[2].localeCompare(b[2]));
}
// Le ripetizioni per cui si chiede "fino a quando" ("ogni anno" e la data singola no)
const chiedeFinoA = regola => ['sett', '2sett', 'mese'].includes(regola);
// Lavoro che si ripete: copie dello stesso lavoro fino al giorno scelto (se non c'è, per 12 mesi)
function generaSerie(modello, regola, fino) {
  if (regola && regola.startsWith('custom:')) {
    const data = regola.slice(7);
    if (!data) return 0;
    lavoroAggiungi({ ...modello, id: nuovoIdLavoro(), data, fatto: false, ripetuto: true });
    return 1;
  }
  if (!RIPETI[regola] || regola === 'no') return 0;
  let fine = daIso(fino && fino > modello.data ? fino : tra(365));
  // (1/1, controllo generale) "Ogni anno" senza un "fino a": la volta dell'anno dopo c'è sempre. Prima "oggi + 365 giorni" la perdeva
  // quasi sempre (lavoro di domani, 29 febbraio in mezzo, domenica che passa al lunedì) e il foglio la prometteva lo stesso.
  if (regola === 'anno' && !(fino && fino > modello.data)) { const prossima = volta(modello.data, regola, 1); if (prossima > fine) fine = prossima; }
  let n = 0;
  serieTagliataAl = '';
  for (let k = 1; k <= SERIE_MASSIMO + 1; k++) {
    const d = volta(modello.data, regola, k);
    if (d > fine) break;
    // (1/1) Oltre le 59 volte non si va: prima la serie si fermava senza dirlo. Ora chi la crea lo dice (notaSerieTagliata).
    if (k > SERIE_MASSIMO) { serieTagliataAl = iso(volta(modello.data, regola, SERIE_MASSIMO)); break; }
    // (1/1) Una volta di questa serie tenuta da togliRipetuti (già iniziata) non si raddoppia
    if (lavori.some(x => x.ripetuto && x.nome === modello.nome && x.data === iso(d) && _stessaCosa(x.cosa, modello.cosa))) continue;
    const copia = { ...modello, id: nuovoIdLavoro(), data: iso(d), fatto: false, ripetuto: true };
    if (modello.date) copia.date = modello.date.map(g => { const x = new Date(d); x.setDate(x.getDate() + Math.round((daIso(g) - daIso(modello.data)) / 86400000)); return iso(x); });
    lavoroAggiungi(copia);
    n++;
  }
  return n;
}
// (1/1) Quante volte al massimo si segnano in calendario, e fin dove è arrivata l'ultima serie se è stata tagliata ('' = intera)
const SERIE_MASSIMO = 59;
let serieTagliataAl = '';
const notaSerieTagliata = () => serieTagliataAl ? `Mi fermo al ${daIso(serieTagliataAl).getDate()} ${fmtMeseNome.format(daIso(serieTagliataAl))} ${daIso(serieTagliataAl).getFullYear()}: più di ${SERIE_MASSIMO} volte non le segno` : '';
// Toglie i lavori ripetuti ancora da fare di un cliente (per cambiare o fermare la ripetizione)
// (28/12) Con `cosa` toglie solo la serie di QUEL lavoro: un cliente può avere il taglio erba ogni settimana e la potatura ogni mese.
// Prima una serie nuova cancellava in silenzio tutte le altre. Senza `cosa` (rinominare un cliente) le toglie tutte, come prima.
const _stessaCosa = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
// (1/1, controllo generale) Restano le volte già iniziate (ore segnate o cronometro acceso) e quelle di un giorno passato non segnate:
// prima sparivano in silenzio con le loro ore. Quelle passate restano negli Avvisi tra i "Lavori da segnare", dove erano già.
const _voltaDaTenere = l => (l.sessioni && l.sessioni.length) || l.oreVere != null || l.cronoOre > 0 || (cronometro && cronometro.lavoroId === l.id && cronometro.nome === l.nome) || giorniDel(l).slice(-1)[0][0] < tra(0);
function togliRipetuti(nome, cosa) {
  for (let i = lavori.length - 1; i >= 0; i--) if (lavori[i].nome === nome && lavori[i].ripetuto && !lavori[i].fatto && (cosa === undefined || _stessaCosa(lavori[i].cosa, cosa)) && !_voltaDaTenere(lavori[i])) lavoroRimuovi(lavori[i]);
}

// Pagamenti ricevuti. Scalano dal totale che il cliente deve, non da un lavoro preciso:
// coprono i lavori fatti partendo dal più vecchio.
const pagamenti = [];

// Etichetta del ritardo: "da 12 giorni" (arancione/rosso dopo le soglie), oppure "paga a dicembre"
function etichettaRitardo(k) {
  if (k.scadenza && k.giorni === 0) return { testo: `paga a ${fmtMeseNome.format(k.scadenza)}`, classe: '' };
  const g = Math.max(0, k.giorni || 0);   // (1/1) un lavoro di un giorno futuro segnato fatto: "da oggi", mai "da -3 giorni"
  return { testo: g === 0 ? 'da oggi' : g === 1 ? 'da 1 giorno' : `da ${g} giorni`, classe: g > soglie.rosso ? ' alto' : g > soglie.arancio ? ' medio' : '' };
}

// Dati del cliente: presi dal suo lavoro più recente
// Colore da usare per un cliente: colore individuale, oppure colore del suo tipo
// (1/1, controllo generale) Un colore arrivato da una copia dei dati va in pagina solo se è davvero un colore (#rrggbb o hsl(…) della
// tavolozza): prima una copia preparata da un altro poteva uscire dallo "style" e far girare codice.
function coloreSicuro(c) { const s = String(c ?? '').trim(); return /^(#[0-9a-f]{3,8}|hsl\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%\s*\))$/i.test(s) ? s : ''; }
function coloreCli(c) { return coloreSicuro(c.colore) || coloreSicuro(datiAttivita.TIPI_COLORI && datiAttivita.TIPI_COLORI[c.tipo || TIPI[0]]) || ''; }
// Una volta sola (2/12/2026): i condomini già salvati senza mesi di pagamento tornano "non scelto",
// così valgono giugno e dicembre (vedi pagaASemestri). Chi ha già dei mesi scelti resta com'è.
function aggiornaCondominiSemestrali() {
  if (datiAttivita.condominiV >= 1) return false;
  for (const nome of Object.keys(extra)) {
    const e = extra[nome];
    if (e.semestrale === false && !(e.mesiSemestrale && e.mesiSemestrale.length)) delete e.semestrale;
  }
  datiAttivita.condominiV = 1;
  return true;
}
// Una volta sola (3/12/2026): il tipo di cliente "Fabbrica" si chiama "Azienda" (va bene anche per uffici, negozi, agriturismi).
// Cambia il nome nei lavori, nei clienti e nei colori dei tipi già salvati. Si usa anche dopo il ripristino di una copia vecchia.
function aggiornaTipoAzienda() {
  let cambiato = false;
  const cambia = o => { if (o && o.tipo === 'Fabbrica') { o.tipo = 'Azienda'; cambiato = true; } };
  lavori.forEach(cambia);
  Object.values(extra).forEach(cambia);
  const i = TIPI.indexOf('Fabbrica');
  if (i >= 0) { TIPI[i] = TIPI.includes('Azienda') ? null : 'Azienda'; TIPI.splice(0, TIPI.length, ...TIPI.filter(Boolean)); cambiato = true; }
  const col = datiAttivita.TIPI_COLORI;
  if (col && col.Fabbrica) { if (!col.Azienda) col.Azienda = col.Fabbrica; delete col.Fabbrica; cambiato = true; }
  return cambiato;
}
// ======== MEMORIA DI UN SOLO RIDISEGNO (1/1, controllo generale: velocità) ========
// Un ridisegno generale (tutto) chiedeva più volte i dati e il conto di OGNI cliente, e ogni volta ripassava tutti i lavori: con 500 clienti
// e 5.000 lavori più di un secondo sul computer. Dentro tutto() — e solo lì, mentre si disegna e i dati non cambiano — l'ultimo lavoro di ogni
// cliente e il suo conto si calcolano una volta. Finito il ridisegno la memoria si butta: nessun risultato cambia, e fuori da tutto() è tutto come prima.
let _memoRid = null;
function conMemoriaDelRidisegno(fai) {
  if (_memoRid) return fai();
  _memoRid = { conti: new Map(), ultimi: null };
  try { return fai(); } finally { _memoRid = null; }
}
function contoDelRidisegno(nome) {
  if (!_memoRid) return conto(nome);
  let k = _memoRid.conti.get(nome);
  if (k === undefined) { k = conto(nome); _memoRid.conti.set(nome, k); }
  return k;
}
// L'ultimo lavoro di ogni cliente (a pari giorno il primo dell'elenco, come fa l'ordinamento qui sotto)
function _ultimiLavori() {
  if (_memoRid.ultimi) return _memoRid.ultimi;
  const m = new Map();
  for (const l of lavori) { const c = m.get(l.nome); if (!c || l.data.localeCompare(c.data) > 0) m.set(l.nome, l); }
  return (_memoRid.ultimi = m);
}
function datiCliente(nome) {
  const l = (_memoRid ? _ultimiLavori().get(nome) : lavori.filter(l => l.nome === nome).sort((a, b) => b.data.localeCompare(a.data))[0]) || {};
  // (1/1, controllo generale) Leggere i dati di un cliente non gli crea la riga delle impostazioni: guardare non deve scrivere niente
  const e = extra[nome] || { tel: '', colore: '', ripeti: 'no', note: '', mesiSemestrale: [] };
  return { nome, ...e, tipo: l.tipo || e.tipo || TIPI[0], dove: l.dove || e.dove || '' };
}

// I clienti già conosciuti (nella prova li ricaviamo dai lavori)
// (28/12 sera, il titolare) Un cliente eliminato resta nei dati come "Cliente eliminato #1" (#2, #3…) solo per tenere nei Conti i soldi
// già presi. Non si tocca più: niente scheda, niente modifiche a lui, ai suoi lavori e ai suoi pagamenti.
const clienteEliminato = nome => /^Cliente eliminato #\d+$/.test(nome || '');
const FERMO_ELIMINATO = 'È un cliente eliminato: restano solo i suoi soldi nei Conti, non si può cambiare';
// (1/1, controllo generale) Il nome di un cliente scritto a mano: senza spazi doppi, con l'apostrofo dritto. E "Cliente eliminato #N"
// è un nome riservato: chi lo prendeva non si apriva più.
const pulisciNome = s => String(s || '').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
// Lo stesso cliente scritto in un altro modo: "Rossi Mario" = "Mario Rossi" = "Sig. Mario Rossi", "D’Angelo" = "D'Angelo".
// Le parole tra parentesi contano ("Rossi (Treviso)" non è "Rossi (Conegliano)").
const _chiaveIntera = s => paroleTutte(pulisciNome(s)).sort().join(' ');
const stessoCliente = (a, b) => normalizza(pulisciNome(a)) === normalizza(pulisciNome(b)) || (!!_chiaveIntera(a) && _chiaveIntera(a) === _chiaveIntera(b));
const NOME_RISERVATO = 'Questo nome è riservato ai clienti eliminati: scegline un altro';
function fermaEliminato(nome) { if (!clienteEliminato(nome)) return false; avvisa(FERMO_ELIMINATO); return true; }

function clientiConosciuti() {
  const m = new Map();
  for (const l of lavori) if (!l.memo && !l.eliminato && !m.has(l.nome)) m.set(l.nome, datiCliente(l.nome)); // i promemoria non sono clienti; (28/12) e nemmeno chi è stato eliminato (i suoi lavori pagati restano per i Conti)
  for (const n of Object.keys(extra)) if (extra[n].registrato && !m.has(n)) m.set(n, datiCliente(n));   // presi dalla rubrica, ancora senza lavori
  return [...m.values()];
}

// ---- Stato della prova ----
let scelto = iso(OGGI);
let meseVisto = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1);

const fmtGiornoLungo = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });
const fmtSett = new Intl.DateTimeFormat('it-IT', { weekday: 'long' });
const fmtSettBreve = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });   // es. sab 21 nov
const fmtMeseNome = new Intl.DateTimeFormat('it-IT', { month: 'long' });
const daIso = s => { const [a, m, g] = s.split('-').map(Number); return new Date(a, m - 1, g); };
const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtNumero = new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 2 });
const fmtCentesimi = new Intl.NumberFormat('it-IT', { useGrouping: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const euro = n => { n = Math.round(n * 100) / 100 || 0;   /* (1/1) mai "-0 €" */ return (Number.isInteger(n) ? fmtNumero : fmtCentesimi).format(n) + ' €'; };   // 80 € oppure 80,50 €
const normalizza = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
// (6/12) Un cliente può avere più numeri (uno per riga): telefoniDi li separa, primoTel dà il primo.
// Prima Chiama e WhatsApp univano le cifre di tutti i numeri in un numero sbagliato.
const telefoniDi = tel => String(tel || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
const primoTel = tel => telefoniDi(tel)[0] || '';
const cifreTel = tel => primoTel(tel).replace(/[^\d+]/g, '');   // per tel: il primo numero (anche con +39)
// (6/12) Icone per chiamare e scrivere: la cornetta e il simbolo di WhatsApp (fumetto con la cornetta dentro)
const IC_CHIAMA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['telefono'] + '</svg>';
const IC_WHATSAPP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['whatsapp'] + '</svg>';
// (4/12) Il numero come lo vuole WhatsApp: solo cifre, con il prefisso 39 una volta sola.
// "340 765 4321" → 393407654321; "+39 333 1234567" e "0039 333…" → 393331234567. Un numero estero (+41…) resta com'è.
function numeroWhatsApp(tel) {
  const s = String(tel || '').trim();
  let c = s.replace(/\D/g, '');
  if (!c) return '';
  if (c.startsWith('00')) c = c.slice(2);
  else if (s.startsWith('+')) { /* ha già il prefisso del paese */ }
  else if (!(c.startsWith('39') && c.length >= 12)) c = '39' + c;   // un cellulare che inizia per 393 (10 cifre) prende comunque il 39
  return c;
}
// (4/12) Il nome di un cliente ridotto all'osso per confrontarlo: senza parentesi, titoli e ordine delle parole.
// "rossi mario" = "Mario Rossi"; "Condominio Aurora (amm. Zanetti)" = "Condominio Aurora"; "sig.ra Pinzan" = "Pinzan".
const TITOLI_NOME = new Set(['sig', 'sigra', 'sigr', 'signor', 'signora', 'signore', 'sigg', 'dott', 'dottssa', 'dr', 'dssa', 'ing', 'arch', 'geom', 'avv', 'prof', 'il', 'la', 'lo', 'i', 'le', 'dal', 'dalla', 'da', 'di', 'del', 'della']);
const paroleNome = s => normalizza(String(s || '').replace(/\([^)]*\)/g, ' ')).replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(p => p && !TITOLI_NOME.has(p));
const nomeChiave = s => paroleNome(s).sort().join(' ');
// (13/12) Le parole di un nome contando anche quelle tra parentesi ("Derry (Conegliano)"), e le parole dette
// che non sono il nome ("Derry a Conegliano"): servono a trovare il cliente quando le parole esatte non bastano
const paroleTutte = s => normalizza(String(s || '')).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(p => p && !TITOLI_NOME.has(p));
const PAROLE_DI_PASSAGGIO = new Set(['a', 'al', 'alla', 'ai', 'in', 'e', 'per', 'su', 'sul', 'sulla', 'con']);
// Clienti che hanno tutte le parole dette (prima senza parentesi, poi con): usata da trovaCliente e cerca_cliente
function clientiConParole(nome, tutti) {
  const parole = paroleTutte(nome).filter(p => !PAROLE_DI_PASSAGGIO.has(p));
  if (!parole.length) return [];
  const prima = tutti.filter(c => { const cn = paroleNome(c.nome); return parole.every(p => cn.includes(p)); });
  return prima.length ? prima : tutti.filter(c => { const cn = paroleTutte(c.nome); return parole.every(p => cn.includes(p)); });
}
const sicuro = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function nomeGiorno(s) {
  if (s === tra(0)) return 'Oggi';
  if (s === tra(1)) return 'Domani';
  if (s === tra(-1)) return 'Ieri';
  // Con il mese, per essere chiari: es. Venerdì 20 novembre
  return maiuscola(fmtSett.format(daIso(s))) + ' ' + daIso(s).getDate() + ' ' + fmtMeseNome.format(daIso(s));
}

// (17/12) Lo stipendio di un dipendente è un costo fisso con id "stipendio:Nome" (vedi 20-conti-calcoli.js).
// Sta qui perché lo usano già gli avvisi del calendario (02), caricati prima dei conti: prima dava "Qualcosa non è andato" all'apertura
const ID_STIPENDIO = 'stipendio:';
const eStipendio = r => String(r && r.id).startsWith(ID_STIPENDIO);
