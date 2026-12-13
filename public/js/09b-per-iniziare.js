// 09b-per-iniziare.js — Per iniziare (clienti dalla rubrica, poi "Da incassare"), dati al sicuro, lavori rimasti indietro.

// ======== Per iniziare: clienti dalla rubrica, poi chi deve ancora pagare ========
// (9/12, proposta A di prove/per-iniziare.html) Prima si prendono i clienti (rubrica o scritti), poi tra loro si sceglie
// chi ha pagamenti da incassare e da quanto. Il nome non si riscrive: niente clienti doppi ("Mario" e "Mario Rossi").
// Senza questo il primo giorno l'app è vuota: oggi gli devono già circa 8.000 €.
const DA_QUANDO = { poco: ['Da poco', 15], mesi: ['1–3 mesi', 60], tanto: ['Più di 3 mesi', 120] };

// Legge un file VCF (rubrica esportata) e restituisce [{nome, tel}]
function _decodificaQp(campo, val) {
  if (!/ENCODING=QUOTED-PRINTABLE/i.test(campo)) return val;
  const bytes = [];
  for (let i = 0; i < val.length; i++) {
    if (val[i] === '=' && i + 2 < val.length) { bytes.push(parseInt(val.slice(i + 1, i + 3), 16)); i += 2; }
    else bytes.push(val.charCodeAt(i));
  }
  try { return new TextDecoder('utf-8').decode(new Uint8Array(bytes)); } catch { return val; }
}
function parsaVcf(testo) {
  const righe = testo.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const contatti = [];
  let c = null;
  for (const riga of righe) {
    if (/^BEGIN:VCARD$/i.test(riga.trim())) { c = { fn: '', n: '', tel: '' }; continue; }
    if (/^END:VCARD$/i.test(riga.trim())) {
      const nome = (c?.fn || c?.n || '').trim();
      if (nome) contatti.push({ nome, tel: c.tel });
      c = null; continue;
    }
    if (!c) continue;
    const col = riga.indexOf(':'); if (col < 0) continue;
    const campo = riga.slice(0, col), val = riga.slice(col + 1).trim();
    const cu = campo.toUpperCase();
    if (!c.fn && (cu === 'FN' || cu.startsWith('FN;'))) c.fn = _decodificaQp(campo, val);
    else if (!c.n && (cu === 'N' || cu.startsWith('N;'))) {
      const p = _decodificaQp(campo, val).split(';');
      c.n = [p[1], p[0]].filter(Boolean).join(' ').trim();
    }
    else if (!c.tel && cu.startsWith('TEL')) c.tel = val;
  }
  return contatti;
}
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
      <button type="button" class="secondario" id="in-importa">Importa da file</button>
      ${!SUL_COMPUTER ? '<small class="nota-campo">In Contatti: ⋮ → Gestisci → Esporta</small>' : ''}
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
  $('in-importa').onclick = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.vcf,text/vcard'; inp.multiple = true;
    inp.onchange = async () => {
      let presi = 0, senzaNome = 0;
      for (const file of inp.files) {
        try {
          const testo = await file.text();
          for (const c of parsaVcf(testo)) {
            if (!c.nome) { senzaNome++; continue; }
            presi++; prendiClienteInizio(c.nome, c.tel);
          }
        } catch (e) {
          registraErrore({ messaggio: `Importa VCF: ${e?.name} ${e?.message}`, dove: 'importa-vcf' });
        }
      }
      dbSalva(); disegnaInizio();
      if (presi) avvisa(`${presi === 1 ? 'Preso 1 cliente' : `Presi ${presi} clienti`}${senzaNome ? ` (${senzaNome} senza nome saltati)` : ''}`);
      else if (senzaNome) avvisa('I contatti nel file non hanno un nome: aggiungilo e riprova');
      else avvisa('Nessun contatto trovato nel file');
    };
    inp.click();
  };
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
