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
// (13/12) Samsung Internet ha la rubrica "finta" (si apre ma non passa niente): lì si propone Chrome
const rubricaPresente = () => 'contacts' in navigator && 'select' in navigator.contacts && !/SamsungBrowser/i.test(navigator.userAgent);
// Che browser e che telefono è, per capire i problemi della rubrica da "Segnala un problema" (niente dati personali)
function qualeBrowser() {
  const ua = navigator.userAgent, browser = (ua.match(/(SamsungBrowser|Chrome)\/(\d+)/) || [])[0] || 'altro';
  const modello = ((ua.match(/;\s*([^;)]+)\s+Build\//) || [])[1] || '').trim();
  const app = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;
  return `${browser}${modello ? ' · ' + modello : ''} · ${app ? 'app' : 'scheda'}`;
}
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
// ---- Contatti da un file .vcf (13/12): la strada che non usa la finestra della rubrica ----
// Sul Samsung del fratello la finestra si apriva ma non tornava nessun contatto. Qui i contatti arrivano da
// Contatti → Condividi → l'app (13-notifiche.js), oppure dal tasto "Importa da file".
const eContatti = testo => /^﻿?\s*BEGIN:VCARD/i.test(testo);
// Samsung scrive le lettere accentate in "quoted-printable" (=C3=A8): si rimettono a posto
function _daQP(v) {
  const byte = [];
  for (let i = 0; i < v.length; i++) {
    const esa = v.slice(i + 1, i + 3);
    if (v[i] === '=' && /^[0-9A-F]{2}$/i.test(esa)) { byte.push(parseInt(esa, 16)); i += 2; }
    else byte.push(...new TextEncoder().encode(v[i]));
  }
  return new TextDecoder().decode(new Uint8Array(byte));
}
function leggiContatti(testo) {
  const righe = [];
  let continua = false;   // quoted-printable: la riga finisce con "=" e va avanti sotto
  for (const r of testo.replace(/^﻿/, '').split(/\r\n|\r|\n/)) {
    if (continua) righe[righe.length - 1] = righe[righe.length - 1].slice(0, -1) + r;
    else if (/^[ \t]/.test(r) && righe.length) righe[righe.length - 1] += r.slice(1);
    else righe.push(r);
    const ultima = righe[righe.length - 1];
    continua = /ENCODING=QUOTED-PRINTABLE/i.test(ultima.split(':')[0]) && ultima.endsWith('=');
  }
  const contatti = [];
  let c = null;
  for (const riga of righe) {
    if (/^BEGIN:VCARD/i.test(riga)) { c = { numeri: [] }; continue; }
    if (!c) continue;
    if (/^END:VCARD/i.test(riga)) {
      const nome = (c.fn || c.n || c.org || '').replace(/\s+/g, ' ').trim();
      const tel = c.numeri.find(x => x.cellulare) || c.numeri[0];
      contatti.push({ nome, tel: tel ? tel.numero : '' });
      c = null; continue;
    }
    const due = riga.indexOf(':'); if (due < 0) continue;
    const testa = riga.slice(0, due), campo = testa.split(';')[0].replace(/^[^.]*\./, '').toUpperCase();
    if (!['FN', 'N', 'ORG', 'TEL'].includes(campo)) continue;
    let v = riga.slice(due + 1);
    if (/ENCODING=QUOTED-PRINTABLE/i.test(testa)) v = _daQP(v);
    const pulisci = s => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
    const parti = v.split(/(?<!\\);/).map(pulisci);
    if (campo === 'TEL') { const numero = pulisci(v).replace(/^tel:/i, ''); if (numero) c.numeri.push({ numero, cellulare: /CELL|MOBILE/i.test(testa) }); }
    else if (campo === 'N') c.n = [parti[1], parti[2], parti[0]].filter(Boolean).join(' ');   // nel file: cognome;nome
    else if (campo === 'ORG') c.org = parti.filter(Boolean).join(' ');
    else c.fn = pulisci(v);
  }
  return contatti;
}
// (13/12) Un contatto condiviso come testo ("Mario Rossi" e sotto il numero): lo si trasforma in un piccolo .vcf
function contattoDaTesto(testo) {
  const righe = testo.split(/\r?\n/).map(r => r.replace(/^[^:]{1,15}:\s*/, '').trim()).filter(Boolean);
  const eNumero = r => /^\+?[\d\s()./-]{6,}$/.test(r) && (r.match(/\d/g) || []).length >= 6;
  const nome = righe.find(r => !eNumero(r) && !/@|https?:/i.test(r)) || '';
  const tel = righe.find(eNumero) || '';
  return nome ? `BEGIN:VCARD\nFN:${nome}\n${tel ? `TEL:${tel}\n` : ''}END:VCARD\n` : '';
}
// Mette i contatti del file tra i clienti e mostra il passo 1, dove si tolgono quelli che non sono clienti
function importaContatti(testo) {
  const contatti = leggiContatti(testo);
  if ($('inizio').hidden) apriInizio(); else _inPasso = 1;
  let presi = 0, senzaNome = 0;
  contatti.forEach(c => { if (!c.nome) { senzaNome++; return; } presi++; prendiClienteInizio(c.nome, c.tel); });
  dbSalva(); disegnaInizio();
  avvisa(presi ? `${presi === 1 ? 'Preso 1 cliente' : `Presi ${presi} clienti`}${senzaNome ? ` (${senzaNome} senza nome saltati)` : ''}`
    : 'In questo file non ci sono contatti con un nome');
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
      ${SUL_COMPUTER || /Android/i.test(navigator.userAgent) ? `<p class="imp-testo"><small>La rubrica non passa i contatti? Apri <b>Contatti</b>, scegli i clienti, tocca <b>Condividi</b> e poi <b>Lavori</b>.</small></p>` : ''}
      <button type="button" class="secondario" id="in-file">Importa da file contatti</button>
      <input type="file" id="in-vcf" accept=".vcf,text/vcard,text/x-vcard" hidden>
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
  $('in-file').onclick = () => $('in-vcf').click();
  $('in-vcf').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try { importaContatti(await file.text()); }
    catch (err) { registraErrore({ messaggio: `File contatti: ${err && err.message || err}`, dove: 'rubrica' }); avvisa('Il file non si è aperto: riprova'); }
  };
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
      const inizio = Date.now();
      // (13/12) Sospetto: sui telefoni più nuovi Chrome apre l'app Contatti del telefono; la pagina finisce "dietro"
      // e Chrome annulla la scelta da solo (lista vuota). Qui si guarda se la pagina è finita dietro, per esserne sicuri.
      let finitaDietro = false;
      const guarda = () => { if (document.visibilityState === 'hidden') finitaDietro = true; };
      document.addEventListener('visibilitychange', guarda);
      let scelti;
      try { scelti = await navigator.contacts.select(['name', 'tel'], { multiple: true }); }
      finally { document.removeEventListener('visibilitychange', guarda); }
      // (9/12) Il fratello non vedeva arrivare niente e nessuno gli diceva perché: ora l'app dice sempre cosa è successo.
      // (13/12) Sul suo Samsung succede anche scegliendo i nomi: si scrive nel registro (browser, secondi, pagina dietro) e si indica l'altra strada
      if (!scelti || !scelti.length) {
        registraErrore({ messaggio: `Rubrica vuota dopo ${Math.round((Date.now() - inizio) / 1000)} s, ${finitaDietro ? 'pagina finita dietro' : 'pagina sempre davanti'} (${qualeBrowser()})`, dove: 'rubrica' });
        return avvisa(finitaDietro
          ? 'Il telefono non passa i contatti all\'app. Apri Contatti, scegli i clienti, tocca Condividi e poi Lavori'
          : 'Non è arrivato nessun contatto. Usa "Importa da file contatti", qui sotto');
      }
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
