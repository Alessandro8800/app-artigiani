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
  $('nr-lista').innerHTML = noteRapide.map(htmlNota).join('');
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

function toggleNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote();
  avvisa(copia.fatta ? 'Nota riattivata' : 'Nota fatta', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); } });
}
function eliminaNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote();
  avvisa('Nota eliminata', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); } });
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
