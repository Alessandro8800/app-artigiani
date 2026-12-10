// Parte 09 di 11: zona inizio cronometro
// Qui dentro: Meteo nel calendario, zona di lavoro, schermata iniziale, note, cronometro e avvisi in home.

// ======== Meteo: pioggia prevista nel calendario ========
// Da MET Norway (istituto meteorologico norvegese, pubblico): gratis anche per uso commerciale,
// licenza CC BY 4.0, basta citarlo. Previsioni fino a 9 giorni. Per l'Italia dà i millimetri di pioggia
// (la probabilità in % c'è solo per i paesi nordici), quindi: da 0,5 mm "possibile", da 4 mm "pioggia".
// LA TUA ZONA (Impostazioni → La tua zona): paese/città dove lavori di solito. Serve a:
// meteo, suggerimenti delle vie (cerca prima qui intorno) e "Apri in Maps" per le vie senza paese.
let zonaMeteo = { nome: 'Monza', lat: 45.5845, lon: 9.2744 };   // finché non la scegli: una zona della Brianza
let zonaScelta = false;                                          // true quando l'utente l'ha impostata
let zonaConferma = null;  // per mostrare "✓ Zona impostata" subito dopo la scelta
// ======== ZONA DI LAVORO ========
function impostaZona(z) {
  zonaMeteo = { nome: z.nome, lat: +z.lat, lon: +z.lon, dettaglio: z.dettaglio || '' };
  zonaScelta = true;
  zonaConferma = { ...zonaMeteo, quando: Date.now() };
  _doveCache.clear();               // i suggerimenti delle vie ora cercano nella nuova zona
  dbSalva(); caricaMeteo();
  avvisa(`La tua zona: ${z.nome}`);
}
// Cerca un paese/città in Italia (OpenStreetMap, gratis, senza chiave)
async function cercaZona(testo) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(testo)}&countrycodes=it&limit=6&addressdetails=1&featureType=settlement`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'it' } });
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).map(x => {
    const a = x.address || {};
    const paese = a.city || a.town || a.village || a.municipality || a.hamlet || x.name;
    const prov = a.county || a.state || '';
    return { nome: paese, dettaglio: [prov, a.state && a.state !== prov ? a.state : ''].filter(Boolean).join(', '), lat: x.lat, lon: x.lon };
  }).filter((z, i, tutti) => z.nome && tutti.findIndex(y => y.nome === z.nome && y.dettaglio === z.dettaglio) === i);
}
// Dal GPS al nome del paese
async function zonaDaPosizione(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=12&addressdetails=1`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'it' } });
  const a = (await r.json()).address || {};
  return { nome: a.city || a.town || a.village || a.municipality || 'La tua zona', dettaglio: [a.county, a.state].filter(Boolean).join(', '), lat, lon };
}
// (9/12) Photon a volte non risponde per niente: la casella restava su "Cerco…" per sempre (il fratello, subito dopo la guida).
// Ora dopo qualche secondo si smette di aspettare e si passa all'altro servizio (Nominatim).
async function fetchConTempo(url, opz = {}, ms = 3500) {
  const ctrl = new AbortController(); let scaduto = false;
  const t = setTimeout(() => { scaduto = true; ctrl.abort(); }, ms);
  const fuori = opz.signal;
  if (fuori) { if (fuori.aborted) ctrl.abort(); else fuori.addEventListener('abort', () => ctrl.abort(), { once: true }); }
  try { return await fetch(url, { ...opz, signal: ctrl.signal }); }
  catch (e) { if (scaduto) throw new Error('Il servizio non risponde'); throw e; }
  finally { clearTimeout(t); }
}
// Ricerca mentre scrivi ("conegl" → Conegliano, Treviso): Photon (OpenStreetMap, gratis) capisce le parole a metà.
// Se Photon non risponde: elenco vuoto (non salvato), e chi chiama prova con cercaZona.
const _zonaCache = new Map();
async function cercaZonaRapida(testo) {
  const q = normalizza(testo);
  if (_zonaCache.has(q)) return _zonaCache.get(q);
  const PAESI = ['city', 'town', 'village', 'municipality', 'suburb', 'hamlet'];
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(testo)}&limit=10&osm_tag=place&bbox=6.6,35.4,18.6,47.1`;
  let dati;
  try { const r = await fetchConTempo(url); if (!r.ok) throw new Error(r.status); dati = await r.json(); }
  catch (e) { return []; }
  const trovati = dati.features
    .filter(f => f.properties.countrycode === 'IT' && PAESI.includes(f.properties.osm_value))
    .map(f => ({ nome: f.properties.name, dettaglio: [f.properties.county, f.properties.state].filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }))
    .filter((z, i, tutti) => tutti.findIndex(y => y.nome === z.nome && y.dettaglio === z.dettaglio) === i)
    .slice(0, 5);
  _zonaCache.set(q, trovati);
  return trovati;
}
// "via Roma 12" senza paese → "via Roma 12, Conegliano" (per Maps). Se il paese c'è già, non tocco niente.
function indirizzoCompleto(dove) {
  const d = (dove || '').trim();
  if (!d || !zonaScelta) return d;
  if (normalizza(d).includes(normalizza(zonaMeteo.nome))) return d;
  const soloVia = /^(via|viale|v\.le|piazza|p\.zza|piazzale|corso|c\.so|vicolo|largo|strada|str\.|localita|località|loc\.|contrada|borgo)\s.+?\d+\s*(?:[\/\-]?\s*[a-z]{1,3}|bis|ter)?$/i.test(d) || !/\d/.test(d) && d.split(/\s+/).length <= 4;
  return soloVia ? `${d}, ${zonaMeteo.nome}` : d;
}
let meteo = {}, meteoStato = 'non caricato';
let meteoAcceso = false;  // (5/12) spento di base (scelta di Ale): si accende dalle Impostazioni
const PIOGGIA_POSSIBILE = 0.5, PIOGGIA_SICURA = 4;
const livelloPioggia = s => { if (!meteoAcceso) return 0; const mm = meteo[s]; return mm == null ? 0 : mm >= PIOGGIA_SICURA ? 2 : mm >= PIOGGIA_POSSIBILE ? 1 : 0; };
const testoPioggia = s => { if (!meteoAcceso) return ''; const mm = meteo[s]; if (mm == null || mm < PIOGGIA_POSSIBILE) return ''; return `${livelloPioggia(s) === 2 ? 'Pioggia' : 'Possibile pioggia'} · ${String(Math.round(mm * 10) / 10).replace('.', ',')} mm`; };
const GOCCIA = '<svg class="goccia" width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M5 0C5 0 0 5.6 0 8a5 5 0 0010 0C10 5.6 5 0 5 0z" fill="currentColor"/></svg>';
async function caricaMeteo() {
  if (!meteoAcceso) { meteoStato = 'spento'; return; }   // (5/12) spento: niente richieste a internet
  meteoStato = 'in caricamento';
  try {
    // Coordinate con al massimo 4 decimali, come chiede MET Norway
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${zonaMeteo.lat.toFixed(4)}&lon=${zonaMeteo.lon.toFixed(4)}`;
    const risposta = await fetch(url, { headers: { 'User-Agent': 'AppArtigiani/0.4 github.com/app-artigiani' } });
    if (!risposta.ok) throw new Error(risposta.status);
    const dati = await risposta.json();
    // Pioggia nelle ore di lavoro (7-19): dalle previsioni ora per ora quando ci sono, se no a blocchi di 6 ore
    const perGiorno = {}, orari = new Set();
    for (const t of dati.properties.timeseries) {
      const d = new Date(t.time), giorno = iso(d), h = d.getHours();
      const uno = t.data.next_1_hours, sei = t.data.next_6_hours;
      if (uno) { orari.add(giorno); if (h >= 7 && h < 19) perGiorno[giorno] = (perGiorno[giorno] || 0) + (uno.details.precipitation_amount || 0); }
      else if (sei && !orari.has(giorno) && h >= 4 && h < 16) perGiorno[giorno] = (perGiorno[giorno] || 0) + (sei.details.precipitation_amount || 0);
      else if (!(giorno in perGiorno)) perGiorno[giorno] = perGiorno[giorno] || 0;
    }
    meteo = perGiorno; meteoStato = 'ok';
  } catch (e) { meteoStato = 'non disponibile'; }
  tutto();
  if (!$('vista-impostazioni').hidden) disegnaImpostazioni();
}

// ======== Per iniziare: clienti dalla rubrica, poi chi deve ancora pagare ========
// (9/12, proposta A di prove/per-iniziare.html) Prima si prendono i clienti (rubrica o scritti), poi tra loro si sceglie
// chi ha pagamenti da incassare e da quanto. Il nome non si riscrive: niente clienti doppi ("Mario" e "Mario Rossi").
// Senza questo il primo giorno l'app è vuota: oggi gli devono già circa 8.000 €.
const DA_QUANDO = { poco: ['Da poco', 15], mesi: ['1–3 mesi', 60], tanto: ['Più di 3 mesi', 120] };
let _inPasso = 1;
let presiRubrica = [];   // chi è stato preso (rubrica o scritto) in questo foglio: si vede e si può togliere
let daIncassare = {};    // nome → { importo, da } per chi ha l'interruttore acceso
function apriInizio() {
  _inPasso = 1; presiRubrica = []; daIncassare = {};
  disegnaInizio(); $('inizio').hidden = false; document.body.classList.add('bloccato');
}
function chiudiInizio() { $('inizio').hidden = true; if ($('scheda').hidden) document.body.classList.remove('bloccato'); tutto(); }
// Un cliente preso (dalla rubrica o scritto): se c'è già, anche scritto "rossi mario", si usa quello
function prendiClienteInizio(nomeR, tel) {
  const gia = trovaCliente(nomeR), nome = gia ? gia.nome : nomeR;
  const e = prendiExtra(nome); e.registrato = true;
  if (tel && !e.tel) e.tel = tel;
  if (!gia) { const t = tipoDaNome(nome); if (t) e.tipo = t; }
  if (!presiRubrica.includes(nome)) presiRubrica.push(nome);
  return nome;
}
// La rubrica si apre solo con Chrome su Android. Su Android senza rubrica (Samsung Internet & co.) si propone Chrome:
// il link "intent" apre la stessa pagina direttamente in Chrome. I dati però restano nel browser dove sono stati messi.
const rubricaPresente = () => 'contacts' in navigator && 'select' in navigator.contacts;
const serveChrome = () => !SUL_COMPUTER && /Android/i.test(navigator.userAgent) && !rubricaPresente();
const linkChrome = () => `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
// Senza rubrica: sul computer è la prova; su Android è il browser: si passa a Chrome
function senzaRubricaHtml() {
  if (SUL_COMPUTER) return '<small class="nota-campo">Qui nella prova la rubrica non c\'è: sul telefono Android si apre quella vera.</small>';
  if (!/Android/i.test(navigator.userAgent)) return '<small class="nota-campo">Su questo telefono la rubrica non si apre: scrivi i clienti qui sotto.</small>';
  const ciSonoDati = lavori.length > 0 || clientiConosciuti().length > 0;
  return `<div class="in-chrome"><p class="imp-testo"><b>Con questo browser la rubrica non si apre.</b> Con Chrome sì.
    ${ciSonoDati ? 'I dati non passano da soli: prima salva una copia (Impostazioni › Copia dei dati), poi in Chrome tocca Ripristina.' : ''}</p>
    <a class="secondario" href="${linkChrome()}">Apri con Chrome</a></div>`;
}
function disegnaInizio() {
  const rubrica = rubricaPresente();
  const passo2 = _inPasso === 2;
  // (9/12) "Passo 1 di 2" in alto, sopra il titolo
  $('in-titolo').innerHTML = `<small class="in-conta">Passo ${passo2 ? 2 : 1} di 2</small>${passo2 ? 'Da incassare' : 'I tuoi clienti'}`;
  $('in-salva').textContent = passo2 ? 'Salva' : 'Avanti';
  $('in-indietro').hidden = !passo2;
  if (!passo2) {
    $('in-corpo').innerHTML = `
      <div class="in-passo"><p class="imp-testo">Prendili dalla rubrica del telefono: nome e numero si scrivono da soli. L'indirizzo lo aggiungi quando serve.</p></div>
      ${rubrica ? '<button type="button" class="secondario" id="in-rubrica">Prendi dalla rubrica</button>' : senzaRubricaHtml()}
      <div class="in-scrivi"><input id="in-nuovo" placeholder="O scrivi un nome" autocapitalize="words" enterkeyhint="done" aria-label="Nome di un cliente"><button type="button" class="secondario" id="in-aggiungi">Aggiungi</button></div>
      ${presiRubrica.length ? `<div class="in-presi"><p class="imp-testo"><b>${presiRubrica.length === 1 ? 'Preso 1 cliente' : `Presi ${presiRubrica.length} clienti`}.</b> Togli chi non è un cliente (parenti, amici…).</p>
        ${presiRubrica.map((n, i) => `<div class="in-preso"><span><b>${sicuro(n)}</b><small>${sicuro(datiCliente(n).tipo)}${extra[n]?.tel ? ' · ' + sicuro(extra[n].tel) : ''}</small></span><button type="button" class="togli" data-togli="${i}" aria-label="Togli ${sicuro(n)}">✕</button></div>`).join('')}</div>` : ''}`;
    collegaPasso1(rubrica);
    return;
  }
  // Passo 2: prima quelli appena presi, poi gli altri clienti già nell'app
  const altri = clientiConosciuti().map(c => c.nome).filter(n => !presiRubrica.includes(n)).sort((a, b) => a.localeCompare(b, 'it'));
  const elenco = [...presiRubrica, ...altri];
  $('in-corpo').innerHTML = `
    <div class="in-passo"><p class="imp-testo">Accendi chi ha <b>pagamenti da incassare</b> da prima di usare l'app. "Da quanto" serve a capire chi è in ritardo. Nessuno? Tocca Salva.</p></div>
    ${elenco.length ? `<div class="in-incassi">${elenco.map((n, i) => {
      const d = daIncassare[n];
      return `<div class="in-incasso${d ? ' aperto' : ''}">
        <div class="in-incasso-testa"><b>${sicuro(n)}</b><button type="button" class="interruttore${d ? ' acceso' : ''}" data-i="${i}" role="switch" aria-checked="${!!d}" aria-label="${sicuro(n)}: da incassare"><i></i></button></div>
        ${d ? `<div class="in-riga"><span class="in-quanto">Quanto</span><span class="con-euro"><input data-i="${i}" value="${sicuro(d.importo)}" inputmode="decimal" placeholder="0" aria-label="Quanto deve ancora pagare ${sicuro(n)}"></span></div>
          <div class="segmenti">${Object.entries(DA_QUANDO).map(([k, [nn]]) => `<button type="button" data-i="${i}" data-da="${k}" class="${d.da === k ? 'attivo' : ''}">${nn}</button>`).join('')}</div>` : ''}
      </div>`; }).join('')}</div>`
      : '<p class="imp-testo">Nessun cliente ancora: torna indietro e prendili dalla rubrica.</p>'}`;
  $('in-corpo').querySelectorAll('.interruttore').forEach(b => { b.onclick = () => {
    const n = elenco[+b.dataset.i];
    if (daIncassare[n]) delete daIncassare[n]; else daIncassare[n] = { importo: '', da: 'mesi' };
    disegnaInizio();
    if (daIncassare[n]) $('in-corpo').querySelector(`input[data-i="${b.dataset.i}"]`)?.focus();
  }; });
  $('in-corpo').querySelectorAll('.in-incasso input').forEach(inp => { inp.oninput = () => { daIncassare[elenco[+inp.dataset.i]].importo = inp.value; }; });
  $('in-corpo').querySelectorAll('[data-da]').forEach(b => { b.onclick = () => { daIncassare[elenco[+b.dataset.i]].da = b.dataset.da; disegnaInizio(); }; });
}
function collegaPasso1(rubrica) {
  const aggiungi = () => {
    const t = $('in-nuovo').value.trim(); if (!t) return $('in-nuovo').focus();
    prendiClienteInizio(maiuscoleParole(t)); dbSalva(); disegnaInizio();
  };
  $('in-aggiungi').onclick = aggiungi;
  $('in-nuovo').onkeydown = e => { if (e.key === 'Enter') aggiungi(); };
  if (rubrica) $('in-rubrica').onclick = async () => {
    try {
      const scelti = await navigator.contacts.select(['name', 'tel'], { multiple: true });
      // (9/12) Il fratello non vedeva arrivare niente e nessuno gli diceva perché: ora l'app dice sempre cosa è successo
      if (!scelti || !scelti.length) return avvisa('Nessun contatto preso. Nella rubrica tocca i nomi, poi il tasto in alto per confermare');
      let presi = 0, senzaNome = 0;
      scelti.forEach(c => {
        const nomeR = String(c.name && c.name[0] || '').trim(); if (!nomeR) { senzaNome++; return; }
        presi++; prendiClienteInizio(nomeR, c.tel && c.tel[0]);
      });
      dbSalva(); disegnaInizio();
      avvisa(presi ? `${presi === 1 ? 'Preso 1 cliente' : `Presi ${presi} clienti`}${senzaNome ? ` (${senzaNome} senza nome saltati)` : ''}`
        : 'I contatti scelti non hanno un nome: aggiungilo nella rubrica e riprova');
    } catch (e) {
      registraErrore({ messaggio: `Rubrica: ${e && e.name || ''} ${e && e.message || ''}`, dove: 'rubrica' });   // si vede in "Segnala un problema"
      avvisa('La rubrica non si è aperta: riprova. Se non va, tocca "Segnala un problema"');
    }
  };
  // La X toglie chi è stato preso per sbaglio (solo se non ha ancora lavori)
  $('in-corpo').querySelectorAll('[data-togli]').forEach(b => { b.onclick = () => {
    const nome = presiRubrica[+b.dataset.togli];
    if (!lavori.some(l => l.nome === nome)) delete extra[nome];
    presiRubrica.splice(+b.dataset.togli, 1); delete daIncassare[nome];
    dbSalva(); disegnaInizio();
  }; });
}
$('in-chiudi').onclick = chiudiInizio;
$('in-indietro').onclick = () => { _inPasso = 1; disegnaInizio(); $('in-corpo').scrollTop = 0; };
// Salva per ogni cliente acceso un lavoro "Da prima dell'app", già fatto e non pagato
function salvaIncassiInizio() {
  let n = 0;
  for (const [nome, d] of Object.entries(daIncassare)) {
    const importo = leggiImporto(d.importo);
    if (!importo) continue;
    const c = trovaCliente(nome);
    lavoroAggiungi({ id: nuovoIdLavoro(), nome: c ? c.nome : nome, cosa: "Da prima dell'app", prezzo: importo, data: tra(-DA_QUANDO[d.da][1]), fatto: true, iniziale: true, tipo: c ? c.tipo : TIPI[0], dove: c ? c.dove : '', durata: 0 });
    n++;
  }
  return n;
}
$('in-salva').onclick = () => {
  if (_inPasso === 1) { _inPasso = 2; disegnaInizio(); $('in-corpo').scrollTop = 0; return; }
  const n = salvaIncassiInizio();
  chiudiInizio();
  avvisa(n ? (n === 1 ? '1 pagamento da incassare segnato: lo trovi in Clienti' : `${n} pagamenti da incassare segnati: li trovi in Clienti`) : 'Clienti salvati');
};

// ======== Dati al sicuro: chiedo al telefono di non cancellarli, e ricordo la copia ========
let datiProtetti = null;
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(v => { datiProtetti = v; }).catch(() => {});

// (9/12) Le vecchie "note da sistemare" (finestra che non si apriva più) vanno nelle Note al caricamento: qui resta solo l'elenco salvato
const daSistemare = [];

// Finestra "Rimasti indietro": Fatto oppure sposta a Oggi / Domani / Altro giorno
function apriIndietro() { disegnaIndietro(); $('indietro-pop').hidden = false; }
function disegnaIndietro() {
  const el = rimastiIndietro();
  $('ri-elenco').innerHTML = el.length ? elencoEspandibile('rimasti-indietro', el.map(l => `<div class="ri-voce">
      <div class="ri-testa"><span><strong>${sicuro(l.nome)}</strong><small>${nomeGiorno(l.data)} · ${sicuro(l.cosa || 'Lavoro')}${l.prezzo != null ? ' · ' + euro(l.prezzo) : ''}</small></span><button type="button" class="chip attivo" data-fatto="${l.id}">Fatto</button></div>
      <div class="sposta"><small>Sposta a</small><button type="button" class="chip" data-sp="${l.id}" data-a="${tra(0)}">Oggi</button><button type="button" class="chip" data-sp="${l.id}" data-a="${tra(1)}">Domani</button>
        <button type="button" class="chip" data-cal="${l.id}">Altro giorno</button></div></div>`))
    : '<p class="imp-testo">Niente di rimasto indietro.</p>';
  $('ri-elenco').querySelectorAll('[data-fatto]').forEach(b => {
    b.onclick = () => {
      b.disabled = true;
      const carta = document.createElement('article'); carta.dataset.id = b.dataset.fatto;   // segnaFatto lavora su una "carta"
      $('indietro-pop').hidden = !(lavoroDaId(b.dataset.fatto).prezzo != null);   // se chiede il prezzo, lascio spazio alla sua finestra
      segnaFatto(carta);
      setTimeout(() => { disegnaIndietro(); }, 100);
    };
  });
  $('ri-elenco').querySelectorAll('button[data-sp]').forEach(b => { b.onclick = () => { const l = lavoroDaId(b.dataset.sp); spostaLavoro(l, b.dataset.a); disegnaIndietro(); avvisa(`${l.nome} spostato a ${b.dataset.a === tra(0) ? 'oggi' : b.dataset.a === tra(1) ? 'domani' : nomeGiorno(b.dataset.a).toLowerCase()}`); }; });   // (4/12) l'avviso dice dove
  $('ri-elenco').querySelectorAll('[data-cal]').forEach(b => { b.onclick = () => apriCalSposta(+b.dataset.cal, 'indietro'); });
}
$('ri-chiudi').onclick = () => { $('indietro-pop').hidden = true; };
$('indietro-pop').addEventListener('click', e => { if (e.target === $('indietro-pop')) $('indietro-pop').hidden = true; });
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
// "Stacco per oggi": se il lavoro non ha già un altro giorno in calendario dopo questo, continua il prossimo
// giorno di lavoro. È lo stesso lavoro (stesso prezzo, niente doppioni): le ore fatte restano nelle giornate.
// Restituisce il giorno in cui continua, o '' se non serve spostarlo.
function continuaDopo(l, giorno) {
  const giorni = giorniDel(l).map(x => x[0]);
  if (giorni.some(g => g > giorno)) return '';            // ha già i giorni dopo (cantiere programmato)
  let dopo = prossimoLavorativo(giorno);
  while (dopo < tra(0)) dopo = prossimoLavorativo(dopo);   // stacco detto tardi (cronometro dimenticato): da oggi in poi
  if (giorni.length > 1) lavoroAggiorna(l, { date: [...giorni, dopo] });   // lavoro di più giorni: un giorno in più
  else { lavoroAggiorna(l, { data: dopo }); if (l.date) lavoroAggiorna(l, { date: [dopo] }); }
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
function lavoroPerCronometro(nomeDetto, cosaDetta, scelto) {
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
function lavoroDelGiornoPassato(nomeDetto, cosaDetta, giorno) {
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
  const l = { id: nuovoIdLavoro(), nome, data: giorno, fatto: false, prezzo: null, dove: (cli && cli.dove) || '', tipo: tipoDaNome(nome) || TIPI[0], durata: durataSolita, cosa: cosaComeLavoriComuni(cosaDetta || '') };
  lavoroAggiungi(l);
  return { lavoro: l, nota: `nuovo lavoro di ${quando}`, creato: true };
}

function avviaCronometro(nome, cosa, silenzioso, scelto) {
  if (cronometro) {
    const stesso = scelto ? cronometro.lavoroId === scelto.id && cronometro.nome === scelto.nome
      : !nome || normalizza(trovaCliente(nome)?.nome || nome) === normalizza(cronometro.nome);
    if (stesso) return riprendiCronometro(silenzioso);
    fermaCronometro('salva', Date.now(), true);   // un lavoro alla volta: salvo le ore di quello di prima (resta dov'è)
  }
  const r = lavoroPerCronometro(nome, cosa, scelto);
  if (r.errore) { if (!silenzioso) avvisa(r.errore); return r.errore; }
  const l = r.lavoro;
  cronometro = { lavoroId: l.id, nome: l.nome, cosa: l.cosa || '', inizio: Date.now(), pause: [], ultimoAccesso: Date.now() };
  dbSalva(); tutto();
  const t = `Iniziato: ${l.nome}${r.nota ? ' · ' + r.nota : ''}`;
  if (!silenzioso) avvisa(t);
  return t;
}
function pausaCronometro(silenzioso) {
  if (!cronometro) { if (!silenzioso) avvisa('Nessun lavoro in corso'); return 'Nessun lavoro in corso'; }
  if (inPausa(cronometro)) { if (!silenzioso) avvisa('Sei già in pausa'); return 'Già in pausa'; }
  cronometro.pause.push({ da: Date.now(), a: null });
  dbSalva(); disegnaAvvisiHome(); disegnaAgenda();
  const t = `In pausa: ${cronometro.nome}`;
  if (!silenzioso) avvisa(t);
  return t;
}
function riprendiCronometro(silenzioso) {
  if (!cronometro) { if (!silenzioso) avvisa('Nessun lavoro in corso'); return 'Nessun lavoro in corso'; }
  if (!inPausa(cronometro)) { if (!silenzioso) avvisa(`Il cronometro di ${cronometro.nome} è già acceso`); return 'Già acceso'; }
  cronometro.pause[cronometro.pause.length - 1].a = Date.now();
  dbSalva(); disegnaAvvisiHome(); disegnaAgenda();
  const t = `Ripreso: ${cronometro.nome}`;
  if (!silenzioso) avvisa(t);
  return t;
}
// modo 'fine' = ho finito (ore + Fatto); 'stacco' = fine per oggi (solo ore, il lavoro resta da fare)
function fermaCronometro(modo, fino = Date.now(), silenzioso, ridisegna = true) {
  if (!cronometro) { if (!silenzioso) avvisa('Nessun lavoro in corso'); return 'Nessun lavoro in corso'; }
  const copia = JSON.parse(JSON.stringify(cronometro));
  const ore = Math.max(1 / 60, alMinuto(oreCronometro(cronometro, fino)));   // al minuto (minimo 1 minuto)
  const l = lavoroDelCronometro();
  cronometro = null;
  if (!l) { dbSalva(); tutto(); if (!silenzioso) avvisa('Il lavoro non c\'è più: cronometro fermato'); return 'Cronometro fermato'; }
  const { prima, dopo } = registraOre(l, iso(new Date(copia.inizio)), ore, modo);
  dbSalva(); if (ridisegna) tutto();
  const t = `${l.nome}: ${modo === 'fine' ? 'fatto' : 'stacco per oggi'} · ${fmtDurata(ore)}${l.cronoOre !== ore ? ` (in tutto ${fmtDurata(l.cronoOre)})` : ''}${dopo ? ` · continua ${nomeGiorno(dopo).toLowerCase()}` : ''}`;
  if (!silenzioso) avvisa(t, { etichetta: 'Annulla', fai: () => { Object.assign(l, prima); cronometro = copia; dbSalva(); tutto(); } });
  return t;
}

// Segna delle ore su un lavoro, in un giorno. modo: 'fine' (e Fatto), 'stacco' (continua il prossimo giorno di lavoro),
// 'salva' / 'ore' (solo le ore). Restituisce come era prima (per "Annulla") e il giorno in cui continua.
function registraOre(l, giorno, ore, modo) {
  const prima = { oreVere: l.oreVere, cronoOre: l.cronoOre, fatto: l.fatto, sessioni: l.sessioni, data: l.data, date: l.date };
  lavoroAggiorna(l, { cronoOre: alMinuto((l.cronoOre || 0) + ore) });   // più giorni ("stacco" e poi di nuovo "inizio") si sommano
  lavoroAggiorna(l, { oreVere: l.cronoOre });
  aggiungiGiornata(l, giorno, ore);                                      // e ogni giornata resta segnata a parte
  if (modo === 'fine') lavoroSegnaFatto(l, true);
  const dopo = modo === 'stacco' ? continuaDopo(l, giorno) : '';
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

function segnaOreDette(nome, cosa, ore, modo, silenzioso, giorno, scelto) {
  ore = alMinuto(ore);
  const passato = giorno && giorno < tra(0) ? giorno : null;   // (7/12) "ieri ho fatto 8 ore": quel giorno, non oggi
  const nomeVero = nome ? (trovaCliente(nome)?.nome || nome) : null;
  const delCrono = lavoroDelCronometro();
  const sulCrono = !passato && delCrono && (!nomeVero || normalizza(nomeVero) === normalizza(delCrono.nome));
  let l, nota = '', creato = false, spostaA = null;
  if (sulCrono) l = delCrono;
  else if (passato) {
    const r = scelto ? { lavoro: scelto, nota: '' } : lavoroDelGiornoPassato(nome, cosa, passato);
    if (r.scegli) { chiediLavoroPerOre(r.scegli, cosa, ore, modo, passato); return `Di quale lavoro di ${nomeGiorno(passato).toLowerCase()}? Scegli`; }
    if (r.errore) { if (!silenzioso) avvisa(r.errore); return r.errore; }
    l = r.lavoro; nota = r.nota; creato = !!r.creato; spostaA = r.sposta ? passato : null;
  } else {
    const r = lavoroPerCronometro(nome, cosa);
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
  const cosaFatta = modo === 'fine' ? 'fatto' : modo === 'stacco' ? (passato ? 'stacco' : 'stacco per oggi') : 'ore segnate';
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
  const rif = Math.max(cronometro.inizio, cronometro.ultimoAccesso || 0);
  if (Date.now() - rif > 10 * MS_ORA || iso(new Date(cronometro.inizio)) !== tra(0)) { cronometro.chiedi = true; dbSalva(); disegnaAvvisiHome(); }
}
function segnaAccesso() {   // l'app è in uso: sposto avanti "ultimo accesso"
  if (cronometro && !cronometro.chiedi) { cronometro.ultimoAccesso = Date.now(); dbSalva(); }
}

function htmlCronometro() {
  // Il tempo che scorre è sulla carta del lavoro (tasto ▶/⏸). Qui resta solo la domanda "a che ora hai finito?"
  if (!cronometro || !cronometro.chiedi) return '';
  const c = cronometro;
  {
    // Proposta: l'ora dell'ultimo uso dell'app (se quel giorno), altrimenti inizio + durata prevista, al massimo le 19
    const l = lavoroDelCronometro(), inizio = new Date(c.inizio);
    const sera = new Date(inizio); sera.setHours(19, 0, 0, 0);
    let prop = (c.ultimoAccesso && iso(new Date(c.ultimoAccesso)) === iso(inizio) && c.ultimoAccesso > c.inizio) ? c.ultimoAccesso
      : Math.min(c.inizio + ((l && l.durata) || 2) * MS_ORA, sera.getTime());
    if (prop <= c.inizio) prop = c.inizio + MS_ORA;
    return `<div class="banner crono crono-chiedi"><span><strong>⏱ ${sicuro(c.nome)}: il cronometro è ancora acceso</strong>
        <small>Acceso ${nomeGiorno(iso(inizio)).toLowerCase()} alle ${oraDi(c.inizio)}. A che ora hai finito?</small></span>
      <input type="time" id="crono-ora" value="${oraDi(prop)}" aria-label="Ora di fine">
      <div class="crono-tasti">
        <button type="button" class="salva" id="crono-fine-ora">${iconaLinea('ok')}Finito</button>
        <button type="button" class="secondario" id="crono-stacco-ora">Stacco</button>
        <button type="button" class="secondario" id="crono-ancora">Sto ancora lavorando</button>
      </div></div>`;
  }
}

function collegaCronometro() {
  if (!cronometro) return;
  const c = cronometro;
  if (c.chiedi) {
    const fino = () => {   // l'ora scelta, nel giorno in cui era partito
      const [h, m] = ($('crono-ora').value || '').split(':').map(Number);
      const d = new Date(c.inizio); d.setHours(h || 0, m || 0, 0, 0);
      return d.getTime();
    };
    const chiudi = modo => { const f = fino(); if (!(f > c.inizio)) return avvisa(`Scegli un'ora dopo le ${oraDi(c.inizio)}`); fermaCronometro(modo, f); };
    $('crono-fine-ora').onclick = () => chiudi('fine');
    $('crono-stacco-ora').onclick = () => chiudi('stacco');
    $('crono-ancora').onclick = () => { c.chiedi = false; c.ultimoAccesso = Date.now(); dbSalva(); disegnaAvvisiHome(); };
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
document.addEventListener('click', e => {
  const b = e.target.closest('.ca-play'); if (!b) return;
  e.stopPropagation();
  if (_cronoLungo) { _cronoLungo = false; return; }
  const l = lavoroDaId(b.closest('.lavoro')?.dataset.id); if (!l) return;
  const c = cronometroDi(l);
  vibra();
  if (!c) avviaCronometro(l.nome, l.cosa, false, l);
  else if (inPausa(c)) riprendiCronometro();
  else pausaCronometro();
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

// Avvisi in cima alla prima pagina: copia dei dati e note da sistemare
// ======== AVVISI IN HOME (lavori indietro) ========
function disegnaAvvisiHome() {
  // Primo accesso: visibile finché non c'è nessun cliente o finché l'utente non lo chiude con la X
  const vuota = (!clientiConosciuti().length && !inizioChiuso && GUIDA.vista)   // (5/12) prima c'è la guida
    ? `<div class="banner"><span><strong>Inizia da qui</strong><small>Prendi i clienti dalla rubrica e segna i pagamenti da incassare.</small></span><button type="button" class="salva" id="b-inizio">Inizia</button><button type="button" class="banner-x" id="b-inizio-x" aria-label="Chiudi, lo ritrovi in Impostazioni"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>` : '';
  // (L'avviso della copia dei dati è tolto per ora: con il server dopo la beta la copia sarà automatica)
  const demoHtml = false   // (5/12) "Carica demo" tolto dalla home: c'è la guida (resta in Impostazioni › Copia dei dati)
    ? `<div class="banner"><span><strong>Nessun dato</strong><small>Carica i dati demo per esplorare l'app con 264 lavori di esempio.</small></span><button type="button" class="salva" id="b-demo">Carica demo</button></div>`
    : '';
  $('avvisi-home').innerHTML = htmlCronometro() + vuota + demoHtml;
  collegaCronometro();
  // pallino arancione su "Calendario" nella barra in basso: c'è un lavoro col tempo che scorre
  document.querySelector('.barra button')?.classList.toggle('crono-acceso', !!cronometro && !cronometro.chiedi);
  aggiornaAvvisi();   // anche il cronometro dimenticato conta negli Avvisi
  if ($('b-inizio')) $('b-inizio').onclick = apriInizio;
  if ($('b-inizio-x')) $('b-inizio-x').onclick = () => {
    inizioChiuso = true; dbSalva(); disegnaAvvisiHome();
    avvisa('Lo ritrovi in Impostazioni › Per iniziare');
  };
  if ($('b-demo')) $('b-demo').onclick = caricaDatiDemo;
}

function spostaLavoro(l, nuovaData) {
  const d = Math.round((daIso(nuovaData) - daIso(l.data)) / 86400000);
  lavoroAggiorna(l, { data: nuovaData });
  if (l.date) lavoroAggiorna(l, { date: l.date.map(g => { const x = daIso(g); x.setDate(x.getDate() + d); return iso(x); }) });
  tutto();
  avvisa(`${l.nome}: spostato a ${nomeGiorno(nuovaData).toLowerCase()}`);
}

function prossimoLavorativo(da) { const d = daIso(da); do d.setDate(d.getDate() + 1); while (!lavorativo(d)); return iso(d); }
let riprogramma = null;   // il giorno in cui si stanno spostando i lavori (null = nessuno)

// ======== Fatto su un lavoro senza prezzo: prima chiede quanto ========
let fattoInAttesa = null;
function chiediPrezzo(carta) {
  const l = lavoroDaId(carta.dataset.id);
  fattoInAttesa = carta;
  $('pp-chi').textContent = `${l.nome} · ${l.cosa || 'Lavoro'}. Senza prezzo non risulta da pagare.`;
  $('pp-importo').value = '';
  $('prezzo-pop').hidden = false;
  const r = creaRotella($('rot-pp')); r.reset(); r.disegna();
}
$('pp-salva').onclick = () => {
  const p = leggiImporto($('pp-importo').value);
  if (!p) return;
  lavoroDaId(fattoInAttesa.dataset.id).prezzo = p;
  $('prezzo-pop').hidden = true; segnaFatto(fattoInAttesa, true);
};
$('pp-senza').onclick = () => { $('prezzo-pop').hidden = true; segnaFatto(fattoInAttesa, true); };

// ---- Impostazioni ----
// Pagina a righe: ogni riga mostra il nome e il valore attuale; un tocco la apre e sotto si cambia.
// Una riga aperta alla volta. (Come consigliano le linee guida Android: panoramica a elenco, valore sotto il nome.)

// Giorni in cui lavora (lunedì → domenica): quelli spenti non vengono proposti nel "Quando"
const giorniLavoro = [true, true, true, true, true, true, false];
const soglie = { arancio: 7, rosso: 21 };   // giorni di ritardo prima dell'etichetta arancione / rossa
let tema = 'auto', testo = 'normale', accento = 'arancio', ultimaCopia = '';
let templateCalendario = 'mensile';
let tornaAnno = false;   // true quando il mese è stato aperto dal calendario Anno
let vibrazioneAttiva = true;
const TEMPLATE_CAL = { mensile: 'Mensile', 'per-settimane': 'Per settimane', rotella: 'Rotella', agenda: 'Agenda', anno: 'Anno · Report' };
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
const TEMI = { auto: 'Automatico', light: 'Chiaro', dark: 'Scuro' };
const TESTI = { piccolo: ['Piccolo', 0.9], normale: ['Normale', 1], grande: ['Grande', 1.12] };
// Colore dell'app: la tinta (0-360) e quanto è viva
// (il quarto numero, se c'è, è quanto è chiaro il colore nel tema chiaro: l'arancio a 30 diventava marrone)
const ACCENTI = { arancio: ['Arancio', 20, 100, 42], verde: ['Foglia', 140, 40], blu: ['Mare', 212, 45], viola: ['Lavanda', 268, 35], grafite: ['Grafite', 150, 4] };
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