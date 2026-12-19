// DATI — pagamenti e spese: il punto unico da cui le schermate aggiungono, tolgono o cambiano un pagamento o una spesa.
// Le liste restano in memoria (pagamenti, spese); dbSalva le salva sul telefono.

// Pagamenti
function pagamentoAggiungi(p) { pagamenti.push(p); }
function pagamentoRimuovi(p) { const i = pagamenti.indexOf(p); if (i >= 0) pagamenti.splice(i, 1); }
// Toglie tutti i pagamenti di un cliente (per eliminare il cliente). Restituisce quelli tolti.
function pagamentiRimuoviDi(nome) { const tolti = pagamenti.filter(p => p.nome === nome); pagamenti.splice(0, Infinity, ...pagamenti.filter(p => p.nome !== nome)); return tolti; }
function pagamentiRipristina(lista) { pagamenti.push(...lista); }
function pagamentiRinominaCliente(vecchio, nuovo) { for (const p of pagamenti) if (p.nome === vecchio) p.nome = nuovo; }
function pagamentiSostituisci(lista) { pagamenti.splice(0, pagamenti.length, ...lista); }

// Spese
// (19/12, controllo) Ogni spesa ha un numero vero e la nota in "nota": quelle nate da "Pagata" e "Paga" avevano
// il numero scritto come testo e la nota in "note", e toccandole si apriva una spesa nuova vuota.
const nuovoIdSpesa = () => Math.max(0, ...spese.map(x => +x.id || 0)) + 1;
function spesaSistemata(s) {
  if (typeof s.id !== 'number') s.id = +s.id || nuovoIdSpesa();
  if (s.note != null && !s.nota) s.nota = s.note;
  delete s.note;
  return s;
}
function spesaAggiungi(s) { spese.push(spesaSistemata(s)); }
function spesaRimuovi(s) { const i = spese.indexOf(s); if (i >= 0) spese.splice(i, 1); return s; }
function spesaReinserisci(s, posizione) { spese.splice(posizione, 0, s); }
function spesaAggiorna(s, campi) { Object.assign(s, campi); }
function speseRinominaTipo(vecchio, nuovo) { spese.forEach(x => { if (x.tipo === vecchio) x.tipo = nuovo; }); }
function speseSostituisci(lista) { spese.splice(0, spese.length, ...lista); spese.forEach(spesaSistemata); }
