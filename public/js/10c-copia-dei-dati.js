// 10c-copia-dei-dati.js — Copia dei dati e ripristino; le domande Sì/No, a scelta e "A che ora?" (chiediConferma, chiediOra).

// Copia dei dati: un file da salvare o mandare a sé stessi
// (4/12) Versione 2: dentro c'è TUTTO quello che è salvato sul telefono ("archivio"): anche preventivi, prezzi del
// questionario, Profilo, note rapide, spese che si ripetono, conferme. Prima mancavano e con un ripristino si perdevano.
// Le parti della versione 1 restano, così anche una copia nuova si legge come prima.
// (7/12) Ogni quanto ricordare la copia: una settimana. Serve solo quando ci sono già dei lavori veri.
const GIORNI_COPIA = 7;
function copiaDaFare() {
  if (lavori.filter(l => !l.iniziale && !l.memo).length < 3) return null;
  if (!ultimaCopia) return { giorni: null };
  const g = Math.round((OGGI - daIso(ultimaCopia)) / 86400000);
  return g >= GIORNI_COPIA ? { giorni: g } : null;
}
let _copiaIncompleta = false;
async function datiDellaCopia() {
  // (30/12) Se il database non si legge si riprova una volta; se non va, la copia è segnata "incompleta":
  // online non sale (coprirebbe quella buona), il file si fa lo stesso ma lo si dice
  let archivio = [], incompleta = false;
  try { archivio = await ARCHIVIO.leggiTutto(); } catch (e) {
    await new Promise(r => setTimeout(r, 400));
    try { archivio = await ARCHIVIO.leggiTutto(); } catch (e2) { incompleta = true; }
  }
  _copiaIncompleta = incompleta;
  return { versione: 2, salvato: new Date().toISOString(), lavori, pagamenti, extra, spese, impostazioni: { datiAttivita, TIPI, TIPI_SPESA, SPESE_STELLE, COSTI_RAPIDI, costoOrario, arrotondaCrono, contoDopoFatto, DIPENDENTI, conAltri, oreContanoTutti, LAVORI_COMUNI, LAVORI_STELLE, giorniLavoro, soglie, durataSolita, coloriMiei, DURATE, oreGiornata }, archivio };
}
// (7/12) Sul telefono la copia si manda subito dove vuoi (WhatsApp a te stesso, Drive, email) con il menu
// "Condividi". Il file è un .txt perché Android non lascia condividere i .json; dentro è lo stesso.
// Se il telefono non sa condividere file, si scarica nei Download come prima.
async function esportaCopia() {
  dbSalva();
  const testo = JSON.stringify(await datiDellaCopia());
  const nome = `copia-lavori-${tra(0)}`;
  let come = '';
  try {
    const file = new File([testo], nome + '.txt', { type: 'text/plain' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Copia dei dati', text: `Copia dei dati dell'app, ${dataBreve(tra(0))}` });
      come = 'condivisa';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') { avvisa('Copia non salvata'); return; }   // ha chiuso il menu Condividi
  }
  if (!come) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    a.download = nome + '.json';
    a.click(); URL.revokeObjectURL(a.href);
    come = 'scaricata';
  }
  // (31/12, collaudo) in sola lettura la data dell'ultima copia non si può salvare: non si tocca, così non sale il foglio
  if (!(typeof soloLettura === 'function' && soloLettura())) { ultimaCopia = tra(0); dbSalva(); }
  if (typeof contaTocco === 'function') contaTocco('copia_dati');   // (7/12) prima la data non veniva salvata
  if (!$('vista-impostazioni').hidden) disegnaImpostazioni();
  aggiornaAvvisi();
  avvisa(_copiaIncompleta ? 'Copia fatta, ma non completa: chiudi e riapri l’app, poi rifalla' : come === 'condivisa' ? 'Copia salvata' : 'Copia salvata nei Download: mandala a te stesso');
}

// (12/12, scelta A in prove/copia.html) Copia su WhatsApp guidata passo per passo.
// Una finestra con i passi numerati: restituisce 'si', 'altro' o null (Annulla / tocco fuori)
function mostraPassi({ titolo, testo = '', passi, nota = '', si, altro = '', no = 'Annulla' }) {
  return new Promise(risolvi => {
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box passi-box"><h4>${sicuro(titolo)}</h4>${testo ? `<p>${sicuro(testo)}</p>` : ''}
      <ol class="passi-lista">${passi.map(p => `<li><span>${p}</span></li>`).join('')}</ol>
      ${nota ? `<p class="passi-nota">${nota}</p>` : ''}
      <button type="button" class="salva" data-r="si">${sicuro(si)}</button>${altro ? `<button type="button" class="secondario" data-r="altro">${sicuro(altro)}</button>` : ''}<button type="button" class="secondario" data-r="no">${sicuro(no)}</button></div>`;
    const chiudi = r => { pop.remove(); risolvi(r === 'no' ? null : r); };
    pop.onclick = e => { const b = e.target.closest('[data-r]'); if (b) chiudi(b.dataset.r); else if (e.target === pop) chiudi(null); };
    document.body.appendChild(pop);
  });
}
// Il tasto "Manda la copia a me su WhatsApp": le prime 3 volte spiega cosa toccare nel menu di Android
async function mandaCopia() {
  let viste = 0; try { viste = +localStorage.getItem('copia-passi-visti') || 0; } catch (e) {}
  if (viste < 3) {
    const r = await mostraPassi({ titolo: 'Ora scegli WhatsApp', passi: ['Nella lista che si apre tocca <b>WhatsApp</b>', 'Scegli la chat con <b>te stesso</b> (il tuo nome, "Tu" o "Messaggi a te stesso")', 'Tocca <b>Invia</b>'], si: 'Ho capito, vai' });
    if (!r) return;
    try { localStorage.setItem('copia-passi-visti', viste + 1); } catch (e) {}
  }
  esportaCopia();
}
// Rimettere i dati: la strada facile parte da WhatsApp (Condividi → l'app); cercare il file nel telefono è la seconda
async function rimettiCopia() {
  const r = await mostraPassi({ titolo: 'Rimettere i tuoi dati', testo: 'Dalla copia che hai mandato su WhatsApp:',
    passi: ['Apri <b>WhatsApp</b> e la chat dove c’è la copia', 'Tieni premuto il file <b>copia-lavori</b>, poi tocca <b>Condividi</b> (la freccia o i tre puntini)', 'Scegli <b>Dimmelo</b> (questa app): fa tutto lei'],
    // (13/12) Il titolare non trovava mai la copia tra Drive e le cartelle: il file di WhatsApp sta in una cartella nascosta
    nota: 'Con <b>Cerca il file nel telefono</b>: nella finestra tocca la <b>lente</b> in alto e scrivi <b>copia-lavori</b>. Se ce ne sono più di una, prendi la più recente.',
    si: 'Apri WhatsApp', altro: 'Cerca il file nel telefono' });
  if (r === 'si') location.href = 'intent://#Intent;package=com.whatsapp;end';
  else if (r === 'altro') $('i-ripristina').click();
}

// Una domanda con due tasti (Sì / No): restituisce true o false
function chiediConferma({ titolo, testo, si, no = 'Annulla', pericolo = false }) {
  return new Promise(risolvi => {
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box"><h4>${sicuro(titolo)}</h4><p>${sicuro(testo)}</p>
      <button type="button" class="${pericolo ? 'pericolo' : 'salva'}" data-r="1">${sicuro(si)}</button><button type="button" class="secondario" data-r="0">${sicuro(no)}</button></div>`;
    const chiudi = r => { pop.remove(); risolvi(r); };
    pop.onclick = e => { const b = e.target.closest('[data-r]'); if (b) chiudi(b.dataset.r === '1'); else if (e.target === pop) chiudi(false); };
    document.body.appendChild(pop);
  });
}
// (7/12) Come chiediConferma, ma con più scelte (una per riga): restituisce il valore scelto, o null con Annulla
function chiediSceltaTra({ titolo, testo, scelte, no = 'Annulla' }) {
  return new Promise(risolvi => {
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box"><h4>${sicuro(titolo)}</h4>${testo ? `<p>${sicuro(testo)}</p>` : ''}
      ${scelte.map((s, i) => `<button type="button" class="secondario scelta-tra-voce" data-i="${i}"><b>${sicuro(s.testo)}</b>${s.sotto ? `<small>${sicuro(s.sotto)}</small>` : ''}</button>`).join('')}
      <button type="button" class="secondario" data-i="-1">${sicuro(no)}</button></div>`;
    const chiudi = v => { pop.remove(); risolvi(v); };
    pop.onclick = e => { const b = e.target.closest('[data-i]'); if (b) chiudi(+b.dataset.i >= 0 ? scelte[+b.dataset.i].valore : null); else if (e.target === pop) chiudi(null); };
    document.body.appendChild(pop);
  });
}
// (7/12) Scegli l'ora: due rotelle (ore e minuti a passi di 5) che scorrono su e giù, nello stile dell'app.
// Prende il posto dell'orologio del telefono/computer, che era una lista brutta e diversa su ogni telefono.
// Restituisce "HH:MM" o null (Annulla / tocco fuori).
const ORA_RIGA = 52;   // altezza di una riga delle rotelle (uguale al CSS)
// "6:47", "6.47", "6 47", "647", "0647", "18" → "HH:MM" (null se non è un'ora vera)
function oraScritta(t) {
  const s = String(t || '').trim().replace(/[.,\s]/g, ':');
  let m = s.match(/^(\d{1,2}):(\d{1,2})$/) || s.match(/^(\d{1,2})(\d{2})$/) || s.match(/^(\d{1,2})()$/);
  if (!m) return null;
  const h = +m[1], mi = m[2] === '' ? 0 : +m[2];
  if (h > 23 || mi > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}
function chiediOra(valore, { titolo = 'A che ora?' } = {}) {
  return new Promise(risolvi => {
    const [h0, m0] = /^\d{2}:\d{2}$/.test(valore || '') ? valore.split(':').map(Number) : [8, 0];
    const ore = Array.from({ length: 24 }, (_, i) => i), minuti = Array.from({ length: 12 }, (_, i) => i * 5);
    const colonna = (voci, cls) => `<div class="ora-ruota ${cls}"><div class="ora-ruota-voci">${voci.map((v, i) => `<div class="ora-ruota-voce" data-i="${i}">${String(v).padStart(2, '0')}</div>`).join('')}</div></div>`;
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box ora-box"><h4>${sicuro(titolo)}</h4>
      <div class="ora-ruote"><div class="ora-fascia"></div>${colonna(ore, 'ruota-ore')}<b class="ora-due-punti">:</b>${colonna(minuti, 'ruota-minuti')}</div>
      <label class="ora-scrivi"><span>Oppure scrivila</span><input inputmode="numeric" placeholder="es. 6:47" maxlength="5" aria-label="Scrivi l'ora" value="${m0 % 5 ? `${h0}:${String(m0).padStart(2, '0')}` : ''}"></label>
      <button type="button" class="salva" data-esito="si">Va bene</button><button type="button" class="secondario" data-esito="no">Annulla</button></div>`;
    document.body.appendChild(pop);
    // (13/12) Le rotelle vanno a 5 minuti: un'ora precisa (6:47) si scrive. Se poi si girano le rotelle, vale la rotella.
    const scritta = pop.querySelector('.ora-scrivi input');
    let rotelleGirate = false; setTimeout(() => { rotelleGirate = true; }, 400);
    const [rO, rM] = pop.querySelectorAll('.ora-ruota');
    const indice = r => Math.max(0, Math.min(r.querySelectorAll('.ora-ruota-voce').length - 1, Math.round(r.scrollTop / ORA_RIGA)));
    const evidenzia = r => { const i = indice(r); r.querySelectorAll('.ora-ruota-voce').forEach((v, j) => v.classList.toggle('scelta', j === i)); };
    [rO, rM].forEach(r => {
      r.addEventListener('scroll', () => { evidenzia(r); if (rotelleGirate && document.activeElement !== scritta) scritta.value = ''; }, { passive: true });
      r.onclick = e => { const v = e.target.closest('.ora-ruota-voce'); if (v) r.scrollTo({ top: +v.dataset.i * ORA_RIGA, behavior: 'smooth' }); };
    });
    rO.scrollTop = h0 * ORA_RIGA;
    rM.scrollTop = Math.min(11, Math.round(m0 / 5)) * ORA_RIGA;
    evidenzia(rO); evidenzia(rM);
    const chiudi = v => { pop.remove(); risolvi(v); };
    pop.onclick = e => {
      const b = e.target.closest('[data-esito]');
      if (b && b.dataset.esito === 'si' && scritta.value.trim()) {
        const o = oraScritta(scritta.value);
        if (!o) { avvisa('Scrivi l\'ora così: 6:47'); scritta.focus(); return; }
        return chiudi(o);
      }
      if (b) chiudi(b.dataset.esito === 'si' ? `${String(ore[indice(rO)]).padStart(2, '0')}:${String(minuti[indice(rM)]).padStart(2, '0')}` : null);
      else if (e.target === pop) chiudi(null);
    };
  });
}
// Ogni <input type="time"> dell'app apre le rotelle: l'ora scelta va nel campo e parte "change" (come per le date)
document.addEventListener('pointerdown', e => { if (e.target.closest('input[type=time]')) e.preventDefault(); }, true);
document.addEventListener('click', e => {
  const inp = e.target.closest('input[type=time]'); if (!inp) return;
  e.preventDefault();
  chiediOra(inp.value).then(v => { if (v) { inp.value = v; inp.dispatchEvent(new Event('change', { bubbles: true })); } });
}, true);
const contaCopia = d => {
  const nomi = new Set([...(d.lavori || []).filter(l => l && !l.memo), ...(d.pagamenti || [])].map(x => x && x.nome).filter(Boolean));   // contati allo stesso modo nella copia e sul telefono
  return `${nomi.size} clienti, ${(d.lavori || []).filter(l => l && !l.memo).length} lavori, ${(d.pagamenti || []).length} pagamenti`;
};
// (21/12, dati al sicuro) Il giorno dei dati messi da parte all'ultimo ripristino ('' se non ce ne sono)
let primaDelRipristino = '';
// Controlla il file PRIMA di toccare i dati: restituisce cosa non va, o '' se è una copia buona
const CHIAVI_A_LISTA = ['lavori', 'pagamenti', 'noteRapide', 'spese', 'speseRicorrenti', 'preventivi'];
const CHIAVI_A_OGGETTO = ['extra', 'inbox', 'storico', 'datiAttivita', 'impostazioniLavoro', 'sollecito'];
function controllaCopia(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.lavori) || !Array.isArray(d.pagamenti)) return 'non è una copia dei dati';
  if (d.lavori.some(l => !l || typeof l !== 'object' || Array.isArray(l)) || d.pagamenti.some(p => !p || typeof p !== 'object')) return 'dentro ci sono righe rovinate';
  if (d.archivio !== undefined) {
    if (!Array.isArray(d.archivio)) return 'è rovinata';
    for (const r of d.archivio) {
      if (!r || typeof r.chiave !== 'string') return 'è rovinata';
      const lista = CHIAVI_A_LISTA.includes(r.chiave), oggetto = CHIAVI_A_OGGETTO.includes(r.chiave);
      if (!lista && !oggetto) continue;
      if (r.valore === '' || r.valore == null) { if (r.chiave === 'lavori') return 'è rovinata'; continue; }
      let v; try { v = JSON.parse(r.valore); } catch (e) { return `è rovinata (${r.chiave})`; }
      if (lista ? !Array.isArray(v) : (!v || typeof v !== 'object')) return `è rovinata (${r.chiave})`;
      // (1/1, controllo generale) dentro una lista ci devono essere cose vere: una riga "null" passava, e alla riapertura l'app restava ferma
      if (lista && v.some(x => !x || typeof x !== 'object' || Array.isArray(x))) return `ha dentro righe rovinate (${r.chiave})`;
    }
  }
  return '';
}
// (1/1, controllo generale, sicurezza) Prima di rimettere una copia, i campi "di forma" che finiscono in pagina (colori, numeri interni,
// "si ripete", esito del preventivo, logo) tornano alla loro forma: vedi riparaForme in 05-salvataggio.js. Restituisce le righe pulite.
function ripulisciArchivio(righe) {
  const letta = {}, dove = {};
  righe.forEach((r, i) => { if (['extra', 'noteRapide', 'preventivi', 'datiAttivita', 'impostazioniLavoro'].includes(r.chiave) && typeof r.valore === 'string' && r.valore) try { letta[r.chiave] = JSON.parse(r.valore); dove[r.chiave] = i; } catch (e) { /* già visto da controllaCopia */ } });
  const imp = letta.impostazioniLavoro;
  riparaForme({ extra: letta.extra, noteRapide: letta.noteRapide, preventivi: letta.preventivi, datiAttivita: letta.datiAttivita, coloriMiei: imp && imp.coloriMiei });
  const pulite = righe.slice();
  for (const k of Object.keys(letta)) { const testo = JSON.stringify(letta[k]); if (testo !== righe[dove[k]].valore) pulite[dove[k]] = { ...righe[dove[k]], valore: testo }; }
  return pulite;
}
// (1/1) Una copia fatta con una versione dell'app più nuova di questa: si dice, prima di rimetterla
const VERSIONE_COPIA = 2;
const copiaPiuNuova = d => typeof d.versione === 'number' && d.versione > VERSIONE_COPIA;
async function tornaAPrimaDelRipristino() {
  // (1/1, controllo generale) Dopo due copie rimesse nello stesso giorno ci sono due cose da parte: i dati di partenza e quelli di mezzo. Si sceglie.
  const mezzo = await ARCHIVIO.copiaDiMezzo(), prima = mezzo ? await ARCHIVIO.copiaDiPrima() : null;
  let quale = 'prima';
  if (mezzo && prima) {
    const ora = c => { const d = new Date(c.quando); return isNaN(d) ? '' : `${dataBreve(String(c.quando).slice(0, 10))} alle ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`; };
    const dentro = c => { const leggi = k => { try { return JSON.parse((c.righe.find(r => r.chiave === k) || {}).valore || '[]'); } catch (e) { return []; } }; return contaCopia({ lavori: leggi('lavori'), pagamenti: leggi('pagamenti') }); };
    quale = await chiediSceltaTra({ titolo: 'Quali dati rimetto?', testo: 'Hai rimesso due copie di fila: da parte ci sono i dati di partenza e quelli di mezzo. Quelli di adesso restano da parte.', scelte: [
      { valore: 'prima', testo: 'Quelli di partenza', sotto: `Com’era ${ora(prima)}: ${dentro(prima)}` },
      { valore: 'mezzo', testo: 'Quelli di mezzo', sotto: `Com’era ${ora(mezzo)}: ${dentro(mezzo)}` }] });
    if (!quale) return;
  } else {
    const ok = await chiediConferma({ titolo: 'Tornare a com’era prima?', testo: `Rimetto i dati che avevi il ${dataBreve(primaDelRipristino)}, prima di rimettere la copia. Quelli di adesso restano da parte: puoi tornare indietro.`, si: 'Sì, torna a prima' });
    if (!ok) return;
  }
  if (!(await ARCHIVIO.tornaAPrima(quale === 'mezzo'))) { avvisa('Non trovo più i dati di prima'); return; }
  avvisa('Dati di prima rimessi. L’app si riapre…');
  setTimeout(() => location.reload(), 1200);
}
$('i-ripristina').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) ripristinaDaFile(f); };
// (10/12) Usata anche dalla copia arrivata con Condividi (WhatsApp → l'app): vedi leggiCopiaCondivisa
async function ripristinaDaFile(f) {
  // (1/1, controllo generale) Il file che non si legge e il telefono che non riesce a scrivere sono due cose diverse: prima per tutte
  // e due l'app diceva "Questo file non è una copia dei dati" (anche col file buono e il telefono pieno).
  let d;
  try {
    d = JSON.parse(await f.text());
    if (!Array.isArray(d.lavori) || !Array.isArray(d.pagamenti)) throw new Error();
  } catch { avvisa('Questo file non è una copia dei dati: cerca quello che si chiama «copia-lavori-…»'); return; }
  try {
    // (21/12) il file si controlla tutto prima: se è rovinato non si tocca niente
    const guasto = controllaCopia(d);
    if (guasto) { avvisa(`Questa copia ${guasto}: non ho cambiato niente`); return; }
    // (7/12) Prima di sostituire tutto, si chiede: si vede di che giorno è la copia e cosa c'è dentro
    const giorno = d.salvato && !isNaN(new Date(d.salvato)) ? new Date(d.salvato).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : 'senza data';
    const completa = Array.isArray(d.archivio) && d.archivio.some(r => r && r.chiave === 'lavori');
    // (1/1) La copia vecchia (senza archivio) porta solo lavori, pagamenti e clienti (più le spese e il Profilo, se ci sono): il resto resta quello di adesso. Si dice com'è.
    const cosaCambia = completa ? `Prende il posto di tutto quello che c'è adesso sul telefono (${contaCopia({ lavori, pagamenti })}).`
      : `È una copia vecchia: prende il posto di lavori, pagamenti e clienti di adesso (${contaCopia({ lavori, pagamenti })}). Note, preventivi e costi fissi restano quelli che hai ora.`;
    const ok = await chiediConferma({ titolo: 'Rimettere questa copia?',
      testo: `Copia del ${giorno}: ${contaCopia(d)}.\n\n${cosaCambia} Tengo da parte i dati di adesso per 30 giorni: se sbagli, torni indietro da Copia dei dati.`
        + (copiaPiuNuova(d) ? '\n\nAttenzione: questa copia è stata fatta con una versione dell’app più nuova di questa. Meglio aggiornare l’app prima (Impostazioni › Versione dell’app): qualcosa potrebbe non vedersi.' : ''),
      si: 'Sì, rimetti i miei dati', pericolo: true });
    if (!ok) return;
    // Copia completa (versione 2): si rimette tutto com'era e l'app si riapre
    if (completa) {
      await ARCHIVIO.sostituisciTutto(ripulisciArchivio(d.archivio.filter(r => r && typeof r.chiave === 'string')));
      avvisa(`Dati ripristinati: ${d.lavori.length} lavori. L'app si riapre…`);
      setTimeout(() => location.reload(), 1200);
      return;
    }
    dbSalva(); await new Promise(r => setTimeout(r, 150)); await ARCHIVIO.tieniPrima();   // (21/12) copia vecchia, rimessa a pezzi: prima metto da parte i dati di adesso
    primaDelRipristino = tra(0);
    lavori.splice(0, lavori.length, ...d.lavori);
    pagamentiSostituisci(d.pagamenti);
    Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, d.extra || {});
    const im = d.impostazioni;
    if (im) {
      if (im.TIPI) TIPI.splice(0, TIPI.length, ...im.TIPI);
      if (im.TIPI_SPESA) TIPI_SPESA.splice(0, TIPI_SPESA.length, ...im.TIPI_SPESA);
      if (Array.isArray(d.spese)) speseSostituisci(d.spese);
      if (im.COSTI_RAPIDI) COSTI_RAPIDI.splice(0, COSTI_RAPIDI.length, ...im.COSTI_RAPIDI);
      if (Array.isArray(im.DIPENDENTI)) DIPENDENTI.splice(0, Infinity, ...im.DIPENDENTI);
      if (typeof im.conAltri === 'boolean') conAltri = im.conAltri;
      if (typeof im.oreContanoTutti === 'boolean') oreContanoTutti = im.oreContanoTutti;
      if (im.LAVORI_COMUNI) LAVORI_COMUNI.splice(0, LAVORI_COMUNI.length, ...im.LAVORI_COMUNI);
      if (im.LAVORI_STELLE) LAVORI_STELLE.splice(0, LAVORI_STELLE.length, ...im.LAVORI_STELLE);
      if (im.SPESE_STELLE) SPESE_STELLE.splice(0, SPESE_STELLE.length, ...im.SPESE_STELLE);
      if (Array.isArray(im.giorniLavoro)) im.giorniLavoro.forEach((v, i) => (giorniLavoro[i] = v));
      if (im.soglie) Object.assign(soglie, im.soglie);
      if (im.DURATE) DURATE.splice(0, DURATE.length, ...im.DURATE);
      if (im.oreGiornata) oreGiornata = im.oreGiornata;
      if (typeof im.durataSolita === 'number') durataSolita = im.durataSolita;
      if ([1, 5, 15, 30, 60].includes(im.arrotondaCrono)) arrotondaCrono = im.arrotondaCrono;
      if (['mai', 'chiedo', 'sempre'].includes(im.contoDopoFatto)) contoDopoFatto = im.contoDopoFatto;
      if (im.coloriMiei) coloriMiei.splice(0, coloriMiei.length, ...im.coloriMiei);
      // (18/12) anche la tua attività: nome, IVA, tasse e contributi, INAIL, come si ripetono le spese
      if (im.datiAttivita && typeof im.datiAttivita === 'object') { Object.keys(datiAttivita).forEach(k => delete datiAttivita[k]); Object.assign(datiAttivita, im.datiAttivita); if (!Array.isArray(datiAttivita.iva)) datiAttivita.iva = [+(datiAttivita.iva) || 0]; }
    }
    riparaDati();   // (1/1) anche la copia vecchia passa dal controllo dell'apertura (date, cifre, numeri, colori)
    aggiornaTipoAzienda(); dbSalva();   // una copia vecchia può avere ancora il tipo "Fabbrica"
    tutto(); disegnaImpostazioni();
    avvisa(`Dati ripristinati: ${lavori.length} lavori`);
  } catch (e) { console.warn('ripristino:', e); avvisa(/quota/i.test(String(e && e.name) + (e && e.message)) ? 'Il telefono è pieno: non sono riuscito a rimettere la copia. Non ho cambiato niente' : 'Non sono riuscito a rimettere la copia: non ho cambiato niente'); }
}
async function caricaDatiDemo() {
  try {
    const r = await fetch('./demo-dati.json');
    if (!r.ok) throw new Error();
    const d = await r.json();
    if (!Array.isArray(d.lavori) || !Array.isArray(d.pagamenti)) throw new Error();
    lavori.splice(0, lavori.length, ...d.lavori);
    pagamentiSostituisci(d.pagamenti);
    Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, d.extra || {});
    const im = d.impostazioni;
    if (im) {
      if (im.TIPI) TIPI.splice(0, TIPI.length, ...im.TIPI);
      if (im.TIPI_SPESA) TIPI_SPESA.splice(0, TIPI_SPESA.length, ...im.TIPI_SPESA);
      if (Array.isArray(d.spese)) speseSostituisci(d.spese);
      if (im.COSTI_RAPIDI) COSTI_RAPIDI.splice(0, COSTI_RAPIDI.length, ...im.COSTI_RAPIDI);
      if (Array.isArray(im.DIPENDENTI)) DIPENDENTI.splice(0, Infinity, ...im.DIPENDENTI);
      if (typeof im.conAltri === 'boolean') conAltri = im.conAltri;
      if (typeof im.oreContanoTutti === 'boolean') oreContanoTutti = im.oreContanoTutti;
      if (im.LAVORI_COMUNI) LAVORI_COMUNI.splice(0, LAVORI_COMUNI.length, ...im.LAVORI_COMUNI);
      if (im.LAVORI_STELLE) LAVORI_STELLE.splice(0, LAVORI_STELLE.length, ...im.LAVORI_STELLE);
      if (im.SPESE_STELLE) SPESE_STELLE.splice(0, SPESE_STELLE.length, ...im.SPESE_STELLE);
      if (Array.isArray(im.giorniLavoro)) im.giorniLavoro.forEach((v, i) => (giorniLavoro[i] = v));
      if (im.soglie) Object.assign(soglie, im.soglie);
      if (im.DURATE) DURATE.splice(0, DURATE.length, ...im.DURATE);
      if (im.oreGiornata) oreGiornata = im.oreGiornata;
      if (typeof im.durataSolita === 'number') durataSolita = im.durataSolita;
      if ([1, 5, 15, 30, 60].includes(im.arrotondaCrono)) arrotondaCrono = im.arrotondaCrono;
      if (['mai', 'chiedo', 'sempre'].includes(im.contoDopoFatto)) contoDopoFatto = im.contoDopoFatto;
      if (im.coloriMiei) coloriMiei.splice(0, coloriMiei.length, ...im.coloriMiei);
    }
    aggiornaTipoAzienda(); dbSalva();   // una copia vecchia può avere ancora il tipo "Fabbrica"
    tutto(); disegnaImpostazioni();
    avvisa(`Dati ripristinati: ${lavori.length} lavori`);
  } catch { avvisa('I dati di prova non si sono caricati'); }
}
