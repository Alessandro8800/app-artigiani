// DATI — lavori: il punto unico da cui le schermate aggiungono un lavoro, lo tolgono o lo segnano fatto.
// La lista resta in memoria (lavori); dbSalva la salva sul telefono. Nessuna schermata deve cambiarla direttamente.

function lavoroAggiungi(l) { lavori.push(l); }
function lavoroRimuovi(l) { const i = lavori.indexOf(l); if (i >= 0) lavori.splice(i, 1); }
function lavoroSegnaFatto(l, fatto) { l.fatto = fatto; }
function lavoroAggiorna(l, campi) { Object.assign(l, campi); }
function lavoroTogliCampo(l, campo) { delete l[campo]; }
function lavoroReinserisci(l, posizione) { lavori.splice(posizione, 0, l); }
// Toglie tutti i lavori di un cliente (per eliminare il cliente). Restituisce quelli tolti.
function lavoriRimuoviDi(nome) { const tolti = lavori.filter(l => l.nome === nome); lavori.splice(0, Infinity, ...lavori.filter(l => l.nome !== nome)); return tolti; }
// Rimette lavori tolti (per l'Annulla dopo aver eliminato un cliente)
function lavoriRipristina(lista) { lavori.push(...lista); }
