// 09e-impostazioni-di-base.js — Le scelte salvate (giorni di lavoro, ritardi, tema, notifiche...) con i loro valori di partenza.

// ---- Impostazioni ----
// Pagina a righe: ogni riga mostra il nome e il valore attuale; un tocco la apre e sotto si cambia.
// Una riga aperta alla volta. (Come consigliano le linee guida Android: panoramica a elenco, valore sotto il nome.)

// Giorni in cui lavora (lunedì → domenica): quelli spenti non vengono proposti nel "Quando"
const giorniLavoro = [true, true, true, true, true, true, false];
const soglie = { arancio: 7, secondo: 14, rosso: 21 };   // giorni di ritardo: 1° messaggio (arancione), 2° messaggio (16/12), telefonata (rosso)
let tema = 'dark', testo = 'normale', accento = 'arancio', ultimaCopia = '';
let templateCalendario = 'mensile';
let tornaAnno = false;   // true quando il mese è stato aperto dal calendario Anno
let vibrazioneAttiva = true;
// (24/12) Il conto al cliente a fine lavoro: 'mai' (di base), 'chiedo' (dopo Fatto compare "Manda il conto"), 'sempre' (dopo Fatto si apre WhatsApp)
let contoDopoFatto = 'mai';   // (30/12) il "Conto al cliente" è stato tolto: resta solo perché sta nei dati già salvati
const TEMPLATE_CAL = { mensile: 'Mensile', 'per-settimane': 'Con i nomi', rotella: 'Rotella', agenda: 'Agenda', anno: 'Anno · Report' };
let rigaAperta = null;
// Notifiche (4/12): quattro momenti, scelta A di Ale. Testi e invio in 13-notifiche.js.
// giorni: null = i tuoi giorni di lavoro. inviate: chiave della notifica → giorno in cui è partita (niente doppioni)
// (10/12, scelta B di prove/notifiche-come-i-grandi.html) suona: false = arriva in silenzio (i riassunti), true = suona;
// parti = "Si parte" N minuti prima di ogni lavoro con l'ora; pausaFino = "in ferie": niente notifiche fino a quel giorno compreso
const NOTIFICHE = {
  mattina: { attiva: true, ora: '07:00', giorni: null, suona: false, dentro: { lavori: true, promemoria: true, pioggia: true, costi: true } },
  parti: { attiva: true, minuti: 30, suona: true, dentro: {} },
  sera: { attiva: true, ora: '19:00', giorni: null, suona: false, dentro: { nonfatti: true, conferme: true, tempo: true, domani: true, pioggiaDomani: false } },
  mese: { attiva: true, ora: '08:00', suona: false, dentro: { guadagno: true, confronto: true, debiti: true, preventivi: true, copia: true } },
  momento: { attiva: true, suona: true, dentro: { promemoria: true, tempo: true } },
  pausaFino: null,
  inviate: {},
};
// (5/12) Guida della prima volta (14-guida.js): vista = già fatta o saltata; notifiche = permesso già chiesto; microfono = provato nella guida
const GUIDA = { vista: false, notifiche: '', microfono: false };
// (6/12) Avvisi nascosti con la X: chiave dell'avviso → ultimo giorno in cui resta nascosto
const AVVISI_NASCOSTI = {};
// (17/12 sera, scelta del titolare) Solo Scuro e Chiaro; di base Scuro
const TEMI = { dark: 'Scuro', light: 'Chiaro' };
const TESTI = { piccolo: ['Piccolo', 0.9], normale: ['Normale', 1], grande: ['Grande', 1.12] };
// Colore dell'app: la tinta (0-360) e quanto è viva
// (il quarto numero, se c'è, è quanto è chiaro il colore nel tema chiaro: l'arancio a 30 diventava marrone); (12/12) arancio 42 → 39: a 42 era appena sotto la soglia di leggibilità su bianco
const ACCENTI = { arancio: ['Arancio', 20, 100, 39], verde: ['Foglia', 140, 40], blu: ['Mare', 212, 45], viola: ['Lavanda', 268, 35], grafite: ['Grafite', 150, 4] };
// (7/12) Il sesto cerchio, "Altro": un colore scelto da lui (accento = 'mio'), salvato come [tinta, quanto è viva]
let accentoMio = null;
const nomeAccento = () => accento === 'mio' ? 'Altro' : (ACCENTI[accento] || ACCENTI.arancio)[0];
const NOMI_GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];

// Applica il colore dell'app ai due temi (chiaro e scuro)
function applicaAccento() {
  const [, h, sat, luce = 30] = accento === 'mio' && accentoMio ? ['Altro', ...accentoMio] : (ACCENTI[accento] || ACCENTI.arancio);
  const chiaro = `--foglia: hsl(${h} ${sat}% ${luce}%); --foglia-chiara: hsl(${h} ${Math.min(sat, 35)}% 91%); --sul-foglia: #fff;`;
  const scuro = `--foglia: hsl(${h} ${sat}% 62%); --foglia-chiara: hsl(${h} ${Math.min(sat, 25)}% 17%); --sul-foglia: hsl(${h} 30% 8%);`;
  let st = $('stile-accento');
  if (!st) { st = document.createElement('style'); st.id = 'stile-accento'; document.head.appendChild(st); }
  st.textContent = `:root { ${chiaro} } :root[data-theme="dark"] { ${scuro} } @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${scuro} } }`;
}

// Riga con − valore +: i tasti hanno data-k (quale valore) e data-d (−1 o +1)
const contatore = (k, testo, valore) => `<div class="contatore"><span>${testo}</span><div><button type="button" data-k="${k}" data-d="-1" aria-label="Meno">−</button><b>${valore}</b><button type="button" data-k="${k}" data-d="1" aria-label="Più">+</button></div></div>`;

function segmenti(el, voci, attiva, scegli) {
  el.innerHTML = Object.entries(voci).map(([k, n]) => `<button type="button" class="${k === attiva ? 'attivo' : ''}" data-k="${k}" role="radio" aria-checked="${k === attiva}">${Array.isArray(n) ? n[0] : n}</button>`).join('');
  el.querySelectorAll('button').forEach(b => { b.onclick = () => scegli(b.dataset.k); });
}

// Elenco modificabile: ogni voce si riscrive o si toglie, in fondo se ne aggiunge una
