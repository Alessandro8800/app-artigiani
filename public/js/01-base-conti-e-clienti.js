// Parte 01 di 11: base conti e clienti
// Qui dentro: Funzioni di base: date, conti, clienti e avvisi di servizio. Qui sono definite le regole di calcolo dei soldi.

// Icone a linea comuni (vocabolario 02/12: niente emoji). Uso: iconaLinea('calendario')
const ICONE_LINEA = {"calendario":"<rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M4 10h16M9 3v4M15 3v4\"/>","persona":"<circle cx=\"12\" cy=\"8\" r=\"3.5\"/><path d=\"M5 20a7 7 0 0 1 14 0\"/>","casa":"<path d=\"M4 11l8-7 8 7v9H4v-9z\"/><path d=\"M10 20v-5h4v5\"/>","avviso":"<path d=\"M12 4l9 16H3l9-16z\"/><path d=\"M12 10v4M12 17v.5\"/>","piu":"<path d=\"M12 5v14M5 12h14\"/>","indietro":"<path d=\"M15 5l-7 7 7 7\"/>","ok":"<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>","avanti":"<path d=\"M9 5l7 7-7 7\"/>","ripeti":"<path d=\"M4 12a8 8 0 0 1 14-5.3M20 4v5h-5M20 12a8 8 0 0 1-14 5.3M4 20v-5h5\"/>","nota":"<path d=\"M16 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V8z\"/><path d=\"M16 3v5h5M7 13h10M7 17h6\"/>","cestino":"<path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6\"/>"};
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
  if (righe.length <= visibili + 1) return righe.join('') + piede;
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
/* -- dati demo rimossi -- se vuoi rivederli, controlla git log -- */
const _DEMO_PLACEHOLDER_1 = [
  { g: -18, nome: 'Villa Verdi',       dove: 'Via Manzoni 4',      cosa: 'Taglio prato e bordi',    prezzo: 90,   fatto: true },
  { g: -11, nome: 'Sig. Rossi',        dove: 'Via Roma 12',        cosa: 'Potatura siepe',          prezzo: 150,  fatto: true },
  { g: -6,  nome: 'Marta Ferri',       dove: 'Via dei Tigli 14',   cosa: 'Taglio prato',            prezzo: 50,   fatto: true },
  { g: -4,  nome: 'Condominio Aurora', dove: 'Via Cavour 3',       cosa: 'Sfalcio aree comuni',     prezzo: 220,  fatto: true, tipo: 'Condominio' },
  // Fatti e già pagati → storico
  { g: -30, nome: 'Villa Verdi',       dove: 'Via Manzoni 4',      cosa: 'Trattamento antiparassitario', prezzo: 120, fatto: true, pagato: true },
  { g: -25, nome: 'Sig. Rossi',        dove: 'Via Roma 12',        cosa: 'Taglio prato',            prezzo: 50,   fatto: true, pagato: true },
  { g: -22, nome: 'Marta Ferri',       dove: 'Via dei Tigli 14',   cosa: 'Taglio prato',            prezzo: 50,   fatto: true, pagato: true },
  // Prossimi giorni → "sposta" e "domani" hanno senso
  { g: 0,   nome: 'Sig. Rossi',        dove: 'Via Roma 12',        cosa: 'Taglio prato',            prezzo: 50 },
  { g: 1,   nome: 'Villa Verdi',       dove: 'Via Manzoni 4',      cosa: 'Potatura alberi',         prezzo: 350 },
  { g: 2,   nome: 'Marta Ferri',       dove: 'Via dei Tigli 14',   cosa: 'Taglio prato',            prezzo: 50 },
  { g: 4,   nome: 'Condominio Aurora', dove: 'Via Cavour 3',       cosa: 'Manutenzione verde',      prezzo: 300,  tipo: 'Condominio' },
  { g: 7,   nome: 'Sig. Rossi',        dove: 'Via Roma 12',        cosa: 'Trattamento prato',       prezzo: 85 },
].map((l, i) => ({ ...l, id: i, data: tra(l.g), fatto: !!l.fatto, tipo: l.tipo || 'Privato', durata: 2 }));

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
function volta(partenza, regola, k) {
  const r = RIPETI[regola], d = daIso(partenza);
  if (r.giorni) d.setDate(d.getDate() + r.giorni * k); else d.setMonth(d.getMonth() + r.mesi * k);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return d;
}
// (7/12) Fino a quando si ripete (lo sceglie lui, scelto il 7/12 col titolare): scelte pronte dal primo giorno, in ordine di data.
// Prima si ripeteva sempre per 12 mesi, anche d'inverno.
function scelteFinoA(partenza) {
  const d = daIso(partenza || tra(0));
  const piu = m => { const x = new Date(d); x.setMonth(x.getMonth() + m); return iso(x); };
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
  const fine = daIso(fino && fino > modello.data ? fino : tra(365));
  let n = 0;
  for (let k = 1; k < 60; k++) {
    const d = volta(modello.data, regola, k);
    if (d > fine) break;
    const copia = { ...modello, id: nuovoIdLavoro(), data: iso(d), fatto: false, ripetuto: true };
    if (modello.date) copia.date = modello.date.map(g => { const x = new Date(d); x.setDate(x.getDate() + Math.round((daIso(g) - daIso(modello.data)) / 86400000)); return iso(x); });
    lavoroAggiungi(copia);
    n++;
  }
  return n;
}
// Toglie i lavori ripetuti ancora da fare di un cliente (per cambiare o fermare la ripetizione)
function togliRipetuti(nome) {
  for (let i = lavori.length - 1; i >= 0; i--) if (lavori[i].nome === nome && lavori[i].ripetuto && !lavori[i].fatto) lavoroRimuovi(lavori[i]);
}

// Pagamenti ricevuti. Scalano dal totale che il cliente deve, non da un lavoro preciso:
// coprono i lavori fatti partendo dal più vecchio.
const pagamenti = [];

// Etichetta del ritardo: "da 12 giorni" (arancione/rosso dopo le soglie), oppure "paga a dicembre"
function etichettaRitardo(k) {
  if (k.scadenza && k.giorni === 0) return { testo: `paga a ${k.scadenza.getMonth() === 5 ? 'giugno' : 'dicembre'}`, classe: '' };
  const g = k.giorni;
  return { testo: g === 0 ? 'da oggi' : g === 1 ? 'da 1 giorno' : `da ${g} giorni`, classe: g > soglie.rosso ? ' alto' : g > soglie.arancio ? ' medio' : '' };
}

// Dati del cliente: presi dal suo lavoro più recente
// Colore da usare per un cliente: colore individuale, oppure colore del suo tipo
function coloreCli(c) { return c.colore || (datiAttivita.TIPI_COLORI && datiAttivita.TIPI_COLORI[c.tipo || TIPI[0]]) || ''; }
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
function datiCliente(nome) {
  const suoi = lavori.filter(l => l.nome === nome).sort((a, b) => b.data.localeCompare(a.data));
  const l = suoi[0] || {};
  const e = prendiExtra(nome);
  return { nome, ...e, tipo: l.tipo || e.tipo || TIPI[0], dove: l.dove || e.dove || '' };
}

// I clienti già conosciuti (nella prova li ricaviamo dai lavori)
function clientiConosciuti() {
  const m = new Map();
  for (const l of lavori) if (!l.memo && !m.has(l.nome)) m.set(l.nome, datiCliente(l.nome)); // i promemoria non sono clienti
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
const euro = n => (Number.isInteger(Math.round(n * 100) / 100) ? fmtNumero : fmtCentesimi).format(n) + ' €';   // 80 € oppure 80,50 €
const normalizza = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
// (6/12) Un cliente può avere più numeri (uno per riga): telefoniDi li separa, primoTel dà il primo.
// Prima Chiama e WhatsApp univano le cifre di tutti i numeri in un numero sbagliato.
const telefoniDi = tel => String(tel || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
const primoTel = tel => telefoniDi(tel)[0] || '';
const cifreTel = tel => primoTel(tel).replace(/[^\d+]/g, '');   // per tel: il primo numero (anche con +39)
// (6/12) Icone per chiamare e scrivere: la cornetta e il simbolo di WhatsApp (fumetto con la cornetta dentro)
const IC_CHIAMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 006.5 6.5l1.5-2 4 1.5V19a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>';
const IC_WHATSAPP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 20.4l1.2-4.3a8.6 8.6 0 113.2 3.1z"/><path d="M9.2 8.1c-.4 0-.9.4-.9 1.2 0 2.6 3.7 6.3 6.3 6.3.8 0 1.2-.5 1.2-.9l-.2-.7-1.8-.8-.9.9a4.6 4.6 0 01-2.6-2.6l.9-.9-.8-1.8z"/></svg>';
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
const sicuro = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function nomeGiorno(s) {
  if (s === tra(0)) return 'Oggi';
  if (s === tra(1)) return 'Domani';
  if (s === tra(-1)) return 'Ieri';
  // Con il mese, per essere chiari: es. Venerdì 20 novembre
  return maiuscola(fmtSett.format(daIso(s))) + ' ' + daIso(s).getDate() + ' ' + fmtMeseNome.format(daIso(s));
}
