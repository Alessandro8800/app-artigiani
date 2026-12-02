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
function spesaAggiungi(s) { spese.push(s); }
function spesaRimuovi(s) { const i = spese.indexOf(s); if (i >= 0) spese.splice(i, 1); return s; }
function spesaReinserisci(s, posizione) { spese.splice(posizione, 0, s); }
function spesaAggiorna(s, campi) { Object.assign(s, campi); }
function speseRinominaTipo(vecchio, nuovo) { spese.forEach(x => { if (x.tipo === vecchio) x.tipo = nuovo; }); }
function speseSostituisci(lista) { spese.splice(0, spese.length, ...lista); }
