// 05b-note-rapide.js — Le note rapide.

// ======== NOTE RAPIDE ========
function disegnaNoteRapide() {
  if (!noteRapide.length) {
    $('nr-lista').innerHTML = '<div class="vuoto">Nessuna nota. Scrivi qui le cose da ricordare: materiale da comprare, telefonate da fare.</div>';
    return;
  }
  $('nr-lista').innerHTML = noteRapide.map(n =>
    `<div class="nr-nota${n.fatta ? ' fatta' : ''}" id="nr-${n.id}">
      <button class="nr-nota-tick" onclick="toggleNota(${n.id})" aria-label="${n.fatta ? 'Riattiva' : 'Segna fatta'}">${n.fatta ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}</button>
      <div class="nr-nota-corpo">
        ${n.titolo ? `<div class="nr-nota-titolo">${sicuro(n.titolo)}</div>` : ''}
        <div class="nr-nota-testo">${sicuro(n.testo)}</div>
      </div>
      <button class="nr-nota-del" onclick="eliminaNota(${n.id})" aria-label="Elimina nota">×</button>
    </div>`
  ).join('');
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
