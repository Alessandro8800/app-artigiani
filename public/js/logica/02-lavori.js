// LOGICA — lavori: ricerca per id e lavori rimasti indietro. Non disegna nulla.
// Testati in tests/lavori.test.js e tests/avvisi.test.js.

// Trova un lavoro dal suo id (non dalla posizione nella lista: dopo una cancellazione le due cose non coincidono)
function lavoroDaId(id) { return lavori.find(l => String(l.id) === String(id)) || null; }

// ======== Rimasti indietro: lavori di giorni passati non segnati "Fatto" ========
function rimastiIndietro() {
  return lavori.filter(l => !l.fatto && !l.iniziale && giorniDel(l).slice(-1)[0][0] < tra(0)).sort((a, b) => a.data.localeCompare(b.data));
}
