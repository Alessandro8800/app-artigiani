// 05b-note-rapide.js — Le note rapide.

// ======== NOTE RAPIDE ========
// (13/12) X e ✓ disegnate, un po' più grandi del vecchio "×"
const ICONA_NR_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICONA_NR_V = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const htmlNota = n =>
    `<div class="nr-nota${n.fatta ? ' fatta' : ''}" id="nr-${n.id}">
      <button class="nr-nota-tick" onclick="toggleNota(${n.id})" aria-label="${n.fatta ? 'Riattiva' : 'Segna fatta'}">${n.fatta ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}</button>
      <div class="nr-nota-corpo" role="button" tabindex="0" onclick="modificaNota(${n.id})" aria-label="Cambia la nota">
        ${n.titolo ? `<div class="nr-nota-titolo">${sicuro(n.titolo)}</div>` : ''}
        <div class="nr-nota-testo">${sicuro(n.testo)}</div>
      </div>
      <div class="nr-lato"><button class="nr-nota-del" onclick="eliminaNota(${n.id})" aria-label="Elimina nota">${ICONA_NR_X}</button></div>
    </div>`;
function disegnaNoteRapide() {
  if (!noteRapide.length) {
    $('nr-lista').innerHTML = '<div class="vuoto">Nessuna nota. Scrivi qui le cose da ricordare: materiale da comprare, telefonate da fare.</div>';
    return;
  }
  const viste = noteRapide.filter(notaVisibile);
  if (!viste.length) { $('nr-lista').innerHTML = '<div class="vuoto">Nessuna nota. Scrivi qui le cose da ricordare: materiale da comprare, telefonate da fare.</div>'; return; }
  $('nr-lista').innerHTML = viste.map(htmlNota).join('');
}

// (13/12) Tocchi la nota e la cambi lì: titolo e testo diventano caselle. Si salva SOLO con la ✓ (scelta del titolare):
// se esci senza toccarla, la nota resta com'era. Al salvataggio si ridisegna solo quella nota, non tutta la lista.
// Se il titolo non lo tocchi ed era quello fatto in automatico, si rifà dal testo nuovo.
function modificaNota(id) {
  const n = noteRapide.find(x => x.id === id), nota = $(`nr-${id}`), corpo = nota?.querySelector('.nr-nota-corpo');
  if (!n || !corpo || corpo.querySelector('textarea')) return;
  // un'altra nota era aperta: torna com'era (non salvata)
  document.querySelectorAll('#nr-lista .nr-nota').forEach(el => { if (el !== nota && el.querySelector('.nr-modifica')) rimettiNota(el); });
  corpo.onclick = null;
  corpo.innerHTML = `<input class="nr-modifica-titolo" value="${sicuro(n.titolo || '')}" placeholder="Titolo" aria-label="Titolo della nota" enterkeyhint="next">
    <textarea class="nr-modifica" rows="2" aria-label="Testo della nota">${sicuro(n.testo)}</textarea>`;
  // la ✓ per salvare va sotto la X, a destra
  nota.querySelector('.nr-lato')?.insertAdjacentHTML('beforeend', `<button type="button" class="nr-fatto" aria-label="Fatto, salva la nota">${ICONA_NR_V}</button>`);
  const tit = corpo.querySelector('input'), t = corpo.querySelector('textarea');
  t.style.height = t.scrollHeight + 'px'; t.focus(); t.setSelectionRange(t.value.length, t.value.length);
  tit.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); t.focus(); } });
  nota.querySelector('.nr-fatto').addEventListener('click', () => {
    const nuovo = t.value.trim() || n.testo, titNuovo = tit.value.trim();
    const titoloToccato = titNuovo !== (n.titolo || '');
    const titolo = titoloToccato ? titNuovo : (!n.titolo || n.titolo === generaTitoloAuto(n.testo)) ? generaTitoloAuto(nuovo) : n.titolo;
    if (nuovo !== n.testo || titolo !== n.titolo) { n.testo = nuovo; n.titolo = titolo; dbSalva(); }
    rimettiNota(nota);
  });
}

// Rimette una nota come testo (dopo la ✓, o lasciata senza salvare), senza toccare le altre
function rimettiNota(el) {
  const n = noteRapide.find(x => `nr-${x.id}` === el.id);
  if (n) el.outerHTML = htmlNota(n); else disegnaNoteRapide();
}

function apriNoteRapide() {
  disegnaNoteRapide();
  $('note-rapide').hidden = false;
  document.body.classList.add('bloccato');
}
function chiudiNoteRapide() {
  $('note-rapide').hidden = true;
  document.body.classList.remove('bloccato');
  aggiornaBadgeNote();
}

// (13/12) Nota e promemoria nati insieme ("ricordami venerdì…") sono una cosa sola: decide il promemoria.
// Spunti la nota → il promemoria è fatto; segni fatto il promemoria nel calendario → la nota sparisce dalle Note;
// lo rimetti da fare (o Annulla) → la nota torna. Elimini l'uno → se ne va anche l'altra.
const memoDellaNota = n => n && n.memoId != null ? lavori.find(l => l.id === n.memoId && l.memo) || null : null;
function notaVisibile(n) { if (n.memoId == null) return true; const m = memoDellaNota(n); return !!m && !m.fatto; }
function toggleNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const memo = memoDellaNota(noteRapide[idx]);
  if (memo) {   // la nota resta, nascosta finché il promemoria è fatto
    lavoroSegnaFatto(memo, true); tutto(); disegnaNoteRapide();
    avvisa('Nota fatta, anche il promemoria', { etichetta: 'Annulla', fai: () => { lavoroSegnaFatto(memo, false); tutto(); disegnaNoteRapide(); } });
    return;
  }
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote(); dbSalva();
  avvisa(copia.fatta ? 'Nota riattivata' : 'Nota fatta', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); dbSalva(); } });
}
function eliminaNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] }, memo = memoDellaNota(copia);
  noteRapide.splice(idx, 1);
  if (memo) { lavoroRimuovi(memo); tutto(); }
  disegnaNoteRapide(); aggiornaBadgeNote(); dbSalva();
  avvisa('Nota eliminata', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); if (memo) { lavoroAggiungi(memo); tutto(); } disegnaNoteRapide(); aggiornaBadgeNote(); dbSalva(); } });
}

// (13/12, scelta del titolare) "Ricordami …" detto o scritto a Parla va SEMPRE nelle Note, subito e senza assistente,
// anche se nomina clienti o lavori. Se dice anche un giorno, in più c'è il promemoria in calendario quel giorno
// (con l'ora, se detta: così arriva la notifica). Restituisce true se la frase era sua.
// (\b non va bene con le lettere accentate: "venerdì" finisce con ì, per questo i confini sono scritti a mano)
const RE_RICORDAMI = /(^|[^a-zà-ù])ricorda(mi|rmi)(?![a-zà-ù])/i;
function fraseRicordami(testo) {
  const frase = String(testo || '').trim();
  if (!RE_RICORDAMI.test(frase)) return false;
  const { data, ora } = parsaDataOra(frase);
  const giorno = data && data >= tra(0) ? data : (!data && ora ? tra(0) : null);   // solo l'ora ("alle 18"): oggi
  // Il testo della nota: senza "ricordami", senza il giorno e l'ora (vanno scritti in fondo, con la data vera)
  const MESI = 'gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre';
  const P = '(?![a-zà-ù])';   // fine parola
  let cosa = ' ' + frase + ' ';
  [
    `(?:puoi\\s+|devi\\s+)?ricorda(?:mi|rmi)${P}`,
    `(?:il\\s+|per\\s+il\\s+)?(?:\\d{1,2}|primo)\\s*°?\\s+(?:di\\s+)?(?:${MESI})${P}`,
    `(?:oggi|domani|dopodomani|stasera|stamattina)${P}`,
    `(?:(?:questo|questa|il|la|per|prossimo|prossima)\\s+)?(?:luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?:\\s+(?:prossimo|prossima|mattina|pomeriggio|sera))?${P}`,
    `(?:tra|fra)\\s+\\S+\\s+(?:giorn[oi]|settiman[ae])${P}`,
    `(?:la\\s+)?(?:prossima settimana|settimana prossima)${P}`,
    `(?:verso\\s+|per\\s+)?(?:le\\s+|alle?\\s+)\\d{1,2}(?:[:.]\\d{2})?${P}`,
  ].forEach(re => { cosa = cosa.replace(new RegExp(`(^|[^a-zà-ù])${re}`, 'ig'), '$1 '); });
  cosa = cosa.replace(/\s+/g, ' ').trim()
    .replace(/^(?:[,.:;]\s*)*(?:(?:di|che|de|a|per|e)\s+)+/i, '').replace(/[\s,.;:]+$/, '').trim();
  if (!cosa) cosa = frase;
  cosa = maiuscola(cosa);
  const quando = giorno ? fmtSettBreve.format(daIso(giorno)) + (ora ? ' alle ' + ora.replace(/^0/, '') : '') : '';
  const nota = { id: ++_nrId, titolo: generaTitoloAuto(cosa), testo: quando ? `${cosa} (${quando})` : cosa, fatta: false, data: giorno };
  let memo = null;
  if (giorno) {
    memo = { id: nuovoIdLavoro(), nome: cosa.length > 40 ? cosa.slice(0, 38).trim() + '…' : cosa, data: giorno, fatto: false, prezzo: null, dove: '', tipo: TIPI[0], durata: 0.5, cosa, memo: true, ...(ora ? { ora } : {}) };
    lavoroAggiungi(memo); nota.memoId = memo.id;
  }
  noteRapide.unshift(nota);
  dbSalva(); aggiornaBadgeNote(); if (memo) tutto();
  if (!$('note-rapide').hidden) disegnaNoteRapide();
  avvisa(`Nelle Note: ${cosa}${quando ? ' · promemoria ' + quando : ''}`, { etichetta: 'Annulla', fai: () => {
    const i = noteRapide.indexOf(nota); if (i >= 0) noteRapide.splice(i, 1);
    if (memo) lavoroRimuovi(memo);
    dbSalva(); aggiornaBadgeNote(); tutto(); if (!$('note-rapide').hidden) disegnaNoteRapide();
  } });
  return true;
}
// Badge iniziale al caricamento
document.addEventListener('DOMContentLoaded', aggiornaBadgeNote);
$('ai-inbox-chiudi').onclick = chiudiInbox;
$('ai-inbox').addEventListener('click', e => { if (e.target === $('ai-inbox')) chiudiInbox(); });
$('ai-inbox-edit').onclick = () => {
  const lista = $('ai-inbox-lista');
  lista.classList.toggle('edit-mode');
  $('ai-inbox-edit').classList.toggle('attivo', lista.classList.contains('edit-mode'));
};
// Mic dentro l'inbox: stesso percorso AI degli altri (prima saltava l'AI)

aggiornaBadge();

// Auto-resize textarea ovunque nell'app
document.addEventListener('input', e => {
  if (e.target.tagName === 'TEXTAREA') {
    e.target.style.height = 'auto';
    e.target.style.height = e.target.scrollHeight + 'px';
  }
});

// Una sola campanella: apre l'inbox con tutte le voci da confermare (dentro ci sono le schede per categoria)
$('ai-tutto').onclick = () => apriInbox('tutto');
