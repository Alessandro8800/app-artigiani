// Parte 01 di 11: base conti e clienti
// Qui dentro: Funzioni di base: date, conti, clienti e avvisi di servizio. Qui sono definite le regole di calcolo dei soldi.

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
const RIPETI = { no: { nome: 'No' }, sett: { nome: 'Ogni settimana', giorni: 7 }, mese: { nome: 'Ogni mese', mesi: 1 }, anno: { nome: 'Ogni anno', mesi: 12 } };

// La k-esima volta dopo la data di partenza (le domeniche passano al lunedì)
// ======== FUNZIONI DI SUPPORTO (ripetizioni, costi, clienti, date) ========
function volta(partenza, regola, k) {
  const r = RIPETI[regola], d = daIso(partenza);
  if (r.giorni) d.setDate(d.getDate() + r.giorni * k); else d.setMonth(d.getMonth() + r.mesi * k);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return d;
}
// Lavoro che si ripete: copie dello stesso lavoro nei prossimi 12 mesi
function generaSerie(modello, regola) {
  if (regola && regola.startsWith('custom:')) {
    const data = regola.slice(7);
    if (!data) return 0;
    lavori.push({ ...modello, id: nuovoIdLavoro(), data, fatto: false, ripetuto: true });
    return 1;
  }
  if (!RIPETI[regola] || regola === 'no') return 0;
  const fine = daIso(tra(365));
  let n = 0;
  for (let k = 1; k < 60; k++) {
    const d = volta(modello.data, regola, k);
    if (d > fine) break;
    const copia = { ...modello, id: nuovoIdLavoro(), data: iso(d), fatto: false, ripetuto: true };
    if (modello.date) copia.date = modello.date.map(g => { const x = new Date(d); x.setDate(x.getDate() + Math.round((daIso(g) - daIso(modello.data)) / 86400000)); return iso(x); });
    lavori.push(copia);
    n++;
  }
  return n;
}
// Toglie i lavori ripetuti ancora da fare di un cliente (per cambiare o fermare la ripetizione)
function togliRipetuti(nome) {
  for (let i = lavori.length - 1; i >= 0; i--) if (lavori[i].nome === nome && lavori[i].ripetuto && !lavori[i].fatto) lavori.splice(i, 1);
  lavori.forEach((l, i) => (l.id = i));
}

// Pagamenti ricevuti. Scalano dal totale che il cliente deve, non da un lavoro preciso:
// coprono i lavori fatti partendo dal più vecchio.
const pagamenti = [];

const arrotonda = n => Math.round(n * 100) / 100;
// Trova un lavoro dal suo id (non dalla posizione nella lista: dopo una cancellazione le due cose non coincidono)
function lavoroDaId(id) { return lavori.find(l => String(l.id) === String(id)) || null; }
// Costi di un lavoro: il costo generale più le voci (il personale vale ore × costo all'ora). null = non segnati.
const importoVoce = v => v.tipo === 'Personale' ? arrotonda((v.ore || 0) * (v.tariffa || 0)) : (v.importo || 0);
function costiDi(l) {
  const c = l.costi;
  if (!c || (c.generale == null && !c.voci.length)) return null;
  return arrotonda((c.generale || 0) + c.voci.reduce((t, v) => t + importoVoce(v), 0));
}
const utileDi = l => { const c = costiDi(l); return c == null || l.prezzo == null ? null : arrotonda(l.prezzo - c); };
function conto(nome) {
  const fatti = lavori.filter(l => l.nome === nome && l.fatto && l.prezzo).sort((a, b) => a.data.localeCompare(b.data));
  const ricevuti = pagamenti.filter(p => p.nome === nome).sort((a, b) => a.data.localeCompare(b.data));
  // 1. Un pagamento "per un lavoro preciso" copre prima quel lavoro (quello che avanza vale per gli altri).
  // 2. Gli altri pagamenti, in ordine di data, coprono i lavori dal più vecchio.
  // Per ogni lavoro pagato si ricorda il giorno del pagamento che l'ha finito di coprire.
  const manca = {}, pagatoIl = {};
  fatti.forEach(l => { manca[l.id] = l.prezzo; });
  const liberi = [];
  for (const p of ricevuti) {
    let resto = p.importo;
    if (p.lavoro != null && manca[p.lavoro] > 0) {
      const preso = Math.min(resto, manca[p.lavoro]);
      manca[p.lavoro] = arrotonda(manca[p.lavoro] - preso); resto = arrotonda(resto - preso);
      if (manca[p.lavoro] <= 0) pagatoIl[p.lavoro] = p.data;
    }
    if (resto > 0) liberi.push({ data: p.data, importo: resto });
  }
  for (const p of liberi) {
    let resto = p.importo;
    for (const l of fatti) {
      if (resto <= 0) break;
      if (manca[l.id] <= 0) continue;
      const preso = Math.min(resto, manca[l.id]);
      manca[l.id] = arrotonda(manca[l.id] - preso); resto = arrotonda(resto - preso);
      if (manca[l.id] <= 0) pagatoIl[l.id] = p.data;
    }
  }
  const daPagare = [], saldati = [];
  for (const l of fatti) {
    if (manca[l.id] <= 0) saldati.push({ ...l, pagatoIl: pagatoIl[l.id] || l.data });
    else daPagare.push({ ...l, resta: manca[l.id] });
  }
  const dovuto = arrotonda(daPagare.reduce((s, l) => s + l.resta, 0));
  let giorni = daPagare.length ? Math.round((OGGI - daIso(daPagare[0].data)) / 86400000) : 0;
  // Chi paga ogni 6 mesi (es. i condomini a giugno e dicembre) è in ritardo solo dopo la scadenza
  let scadenza = null;
  if (daPagare.length && prendiExtra(nome).semestrale) {
    const d = daIso(daPagare[0].data);
    const mesiPag = (prendiExtra(nome).mesiSemestrale || [6, 12]).slice().sort((a, b) => a - b);
    const meseData = d.getMonth() + 1; // 1-based
    const prossimoMese = mesiPag.find(m => m >= meseData) || mesiPag[0];
    const annoScad = prossimoMese < meseData ? d.getFullYear() + 1 : d.getFullYear();
    scadenza = new Date(annoScad, prossimoMese, 0); // ultimo giorno del mese (es. 30 giugno, 31 dicembre)
    giorni = Math.max(0, Math.round((OGGI - scadenza) / 86400000));
  }
  return { fatti, ricevuti, daPagare, saldati, dovuto, giorni, scadenza };
}
// Etichetta del ritardo: "da 12 giorni" (arancione/rosso dopo le soglie), oppure "paga a dicembre"
function etichettaRitardo(k) {
  if (k.scadenza && k.giorni === 0) return { testo: `paga a ${k.scadenza.getMonth() === 5 ? 'giugno' : 'dicembre'}`, classe: '' };
  const g = k.giorni;
  return { testo: g === 0 ? 'da oggi' : g === 1 ? 'da 1 giorno' : `da ${g} giorni`, classe: g > soglie.rosso ? ' alto' : g > soglie.arancio ? ' medio' : '' };
}

// Dati del cliente: presi dal suo lavoro più recente
// Colore da usare per un cliente: colore individuale, oppure colore del suo tipo
function coloreCli(c) { return c.colore || (datiAttivita.TIPI_COLORI && datiAttivita.TIPI_COLORI[c.tipo || TIPI[0]]) || ''; }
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
const sicuro = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function nomeGiorno(s) {
  if (s === tra(0)) return 'Oggi';
  if (s === tra(1)) return 'Domani';
  if (s === tra(-1)) return 'Ieri';
  // Con il mese, per essere chiari: es. Venerdì 20 novembre
  return maiuscola(fmtSett.format(daIso(s))) + ' ' + daIso(s).getDate() + ' ' + fmtMeseNome.format(daIso(s));
}
