// DATI — lavori: il punto unico da cui le schermate aggiungono un lavoro, lo tolgono o lo segnano fatto.
// La lista resta in memoria (lavori); dbSalva la salva sul telefono. Nessuna schermata deve cambiarla direttamente.

function lavoroAggiungi(l) { lavori.push(l); }
function lavoroRimuovi(l) { const i = lavori.indexOf(l); if (i >= 0) lavori.splice(i, 1); }
function lavoroSegnaFatto(l, fatto) { l.fatto = fatto; }
