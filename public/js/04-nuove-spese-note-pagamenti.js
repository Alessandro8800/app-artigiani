// Parte 04 di 11: nuove spese note pagamenti
// Qui dentro: Form per aggiungere una spesa, una nota, un pagamento, e lo storico.

// ======== NUOVA SPESA ========
function apriNuovaSpesa() {
  _ns = { modo: 'attivita', chip: '' };
  $('ns-cliente').dataset.tutti = '';
  for (const id of ['ns-cliente', 'ns-testo', 'ns-importo', 'ns-ore']) $(id).value = '';
  $('ns-tariffa').value = costoOrario;
  $('ns-errore').hidden = true;
  $('ns-pop').querySelector('.inbox-cerca-risultati').hidden = true;
  rotellaSpesa().reset();
  $('ns-pop').hidden = false;
  disegnaNuovaSpesa();
  rotellaSpesa().disegna(); // dopo che la scheda è visibile, così la rotella sa dove posizionarsi
}
function chiudiNuovaSpesa() { $('ns-pop').hidden = true; }
function nsScegli(modo) {
  _ns.modo = modo;
  if (_ns.chip === LAVORATORE && modo === 'attivita') { _ns.chip = ''; $('ns-testo').value = ''; }
  $('ns-errore').hidden = true;
  disegnaNuovaSpesa();
}
function nsClienteScelto() {
  // Lavoratore: le ore sono quelle del lavoro del cliente
  const l = lavoroVicinoDi($('ns-cliente').value.trim());
  if (l && !$('ns-ore').value) $('ns-ore').value = l.oreVere != null ? l.oreVere : (l.durata || 2);
  aggiornaNuovaSpesa();
}
function nsTestoScritto() {
  if (_ns.chip && $('ns-testo').value.trim() !== _ns.chip.replace('👷 ', '')) { _ns.chip = ''; disegnaNuovaSpesa(); return; }
  $('ns-importo-wrap')._rot?.aggiornaSugg(); // le cifre pronte dipendono da che spesa è
  aggiornaNuovaSpesa();
}
function disegnaNuovaSpesa() {
  const cli = _ns.modo === 'cliente';
  $('ns-btn-attivita').classList.toggle('attivo', !cli);
  $('ns-btn-cliente').classList.toggle('attivo', cli);
  $('ns-cliente-wrap').hidden = !cli;
  $('ns-testo').placeholder = cli ? 'Es. 5 sacchi di terriccio' : 'Es. Cambio olio del furgone';
  const princ = costiPrincipali(), altri = COSTI_RAPIDI.filter(t => !princ.includes(t));
  const spesePrinc = TIPI_SPESA.filter(t => SPESE_STELLE.includes(t));
  const speseAltri = TIPI_SPESA.filter(t => !SPESE_STELLE.includes(t));
  const scelte = cli
    ? [...princ, ...(_nsEspanso ? altri : []), LAVORATORE]
    : (spesePrinc.length ? [...spesePrinc, ...(_nsEspanso ? speseAltri : [])] : TIPI_SPESA);
  const mostraEspandiSpese = !cli && spesePrinc.length && speseAltri.length && !_nsEspanso;
  $('ns-chips').innerHTML = scelte.map(t => `<button type="button" class="chip${t === _ns.chip ? ' attivo' : ''}" data-t="${sicuro(t)}">${sicuro(t)}</button>`).join('')
    + ((cli && altri.length && !_nsEspanso) || mostraEspandiSpese ? '<button type="button" class="chip-espandi" id="ns-espandi">···</button>' : '');
  const espandi = $('ns-espandi');
  if (espandi) espandi.onclick = () => { _nsEspanso = true; disegnaNuovaSpesa(); };
  $('ns-chips').querySelectorAll('.chip').forEach(b => { b.onclick = () => {
    _ns.chip = _ns.chip === b.dataset.t ? '' : b.dataset.t;
    $('ns-testo').value = _ns.chip.replace('👷 ', '');
    if (_ns.chip === LAVORATORE) nsClienteScelto();
    disegnaNuovaSpesa();
  }; });
  const lav = _ns.chip === LAVORATORE;
  $('ns-importo-wrap').hidden = lav;
  $('ns-lavoratore').hidden = !lav;
  $('ns-importo-wrap')._rot?.aggiornaSugg();
  aggiornaNuovaSpesa();
}
function importoNuovaSpesa() {
  if (_ns.chip === LAVORATORE) return arrotonda((parseFloat($('ns-ore').value) || 0) * (parseFloat($('ns-tariffa').value) || 0));
  return parseFloat($('ns-importo').value) || 0;
}
function aggiornaNuovaSpesa() {
  const imp = importoNuovaSpesa();
  if (_ns.chip === LAVORATORE) $('ns-totale').textContent = `Totale ${euro(imp)}`;
  $('ns-salva').disabled = !$('ns-testo').value.trim() || !(imp > 0);
}
function salvaNuovaSpesa() {
  const err = t => { $('ns-errore').textContent = t; $('ns-errore').hidden = false; };
  const testo = $('ns-testo').value.trim();
  const importo = importoNuovaSpesa();
  if (!testo) return err('Scrivi di che spesa si tratta');
  if (!(importo > 0)) return err('Scegli l\'importo');
  if (_ns.modo === 'attivita') {
    const tipo = TIPI_SPESA.find(t => normalizza(t) === normalizza(testo));
    const altro = TIPI_SPESA.find(t => normalizza(t) === 'altro');
    spesaAggiungi({ id: Math.max(0, ...spese.map(x => x.id)) + 1, tipo: tipo || altro || maiuscola(testo), nota: tipo || !altro ? '' : testo, importo, data: tra(0), modo: 'una' });
    chiudiNuovaSpesa(); tutto();
    avvisa(`Spesa salvata nei Conti: ${maiuscola(testo)} ${euro(importo)}`);
    return;
  }
  const scritto = $('ns-cliente').value.trim();
  const cliente = nomiClienti().find(n => normalizza(n) === normalizza(scritto));
  if (!cliente) return err(scritto ? `Non trovo "${scritto}" tra i clienti: sceglilo dall'elenco` : 'Scegli il cliente');
  const l = lavoroVicinoDi(cliente);
  if (!l) return err(`${cliente} non ha lavori: mettila come spesa dell'attività`);
  if (!l.costi) lavoroAggiorna(l, { costi: { generale: null, voci: [] } });
  if (_ns.chip === LAVORATORE) l.costi.voci.push({ tipo: 'Personale', ore: parseFloat($('ns-ore').value) || 0, tariffa: parseFloat($('ns-tariffa').value) || 0 });
  else l.costi.voci.push({ tipo: maiuscola(testo), importo });
  chiudiNuovaSpesa(); tutto();
  avvisa(`${maiuscola(testo)} ${euro(importo)} nei costi di ${l.nome} (${nomeGiorno(l.data).toLowerCase()})`);
}
// Pagamento e Sposta lavoro: agiscono su cose che esistono già, quindi solo da "tutte" e solo se c'è qualcosa da fare
const chiDeveSoldi = () => nomiClienti().filter(n => { try { return conto(n).dovuto > 0; } catch (e) { return false; } });
const lavoriDaSpostare = () => lavori.filter(l => !l.fatto && !l.memo).sort((a, b) => a.data.localeCompare(b.data));
const SCELTA_EXTRA = {
  paga:        { nome: 'Pagamento',    emoji: '💶', spiega: 'Chi ti ha pagato e quanto', vuoto: 'Nessuno ti deve soldi',    attivo: () => chiDeveSoldi().length > 0,
                 fai: () => apriNuovoPagamento() },
  riprogramma: { nome: 'Sposta', emoji: '📅', spiega: 'Cambia il giorno di un lavoro', vuoto: 'Nessun lavoro da spostare', attivo: () => lavoriDaSpostare().length > 0,
                 fai: () => apriSceltaLavoro() },
};
// Icone a linea del menu "+" (vocabolario 02/12: niente emoji). Se manca, resta l'emoji.
const _svgLinea = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONE_SCELTA = {
  cliente:     _svgLinea('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4"/>'),
  nota:        _svgLinea('<path d="M6 3h9l4 4v14H6V3z"/><path d="M9 11h7M9 15h5"/>'),
  costo:       _svgLinea('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>'),
  paga:        _svgLinea('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'),
  riprogramma: _svgLinea('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M9 15h6M13 13l2 2-2 2"/>'),
};
function apriSceltaAggiungi() {
  $('scegli-titolo').textContent = 'Cosa vuoi aggiungere?';
  const voci = [...Object.entries(INBOX_AGGIUNGI), ...Object.entries(SCELTA_EXTRA)];
  $('scegli-lista').innerHTML = voci.map(([k, a]) => {
    const spento = a.attivo && !a.attivo(); // grigio: non c'è niente da fare
    const icona = ICONE_SCELTA[k] ? `<span class="scegli-ic">${ICONE_SCELTA[k]}</span>` : `<span class="scegli-emoji">${a.emoji}</span>`;
    return `<button type="button" class="scegli-voce" data-k="${k}"${spento ? ' disabled' : ''}>${icona}<span><strong>${a.nome}</strong><small>${spento ? a.vuoto : a.spiega}</small></span></button>`;
  }).join('');
  $('scegli-lista').querySelectorAll('.scegli-voce').forEach(b => { b.onclick = () => { $('scegli-pop').hidden = true; (INBOX_AGGIUNGI[b.dataset.k] || SCELTA_EXTRA[b.dataset.k]).fai(); }; });
  $('scegli-pop').hidden = false;
}
// --- Nuova nota: a un cliente e/o a un giorno ---
// Una delle due è sempre scelta (di partenza "A un cliente"; dalla scheda di un giorno "A un giorno").
// Cliente → in fondo alla sua scheda (senza titolo). Giorno → promemoria nel calendario (titolo + testo).
let _nn = { modo: 'cliente', data: null };
// ======== NUOVA NOTA ========
function apriNuovaNota(giorno) {
  _nn = { modo: giorno ? 'giorno' : 'cliente', data: giorno || tra(0), lavoroId: null, quanti: 2 };   // si vedono i 2 lavori più vicini, poi "Mostra altri"
  $('nn-lavoro-cerca').value = '';
  $('nn-cliente').dataset.tutti = '';
  $('nn-titolo').value = ''; $('nn-testo').value = ''; $('nn-cliente').value = '';
  $('nn-errore').hidden = true;
  $('nn-pop').querySelector('.inbox-cerca-risultati').hidden = true;
  disegnaNuovaNota();
  $('nn-pop').hidden = false;
}
function chiudiNuovaNota() { $('nn-pop').hidden = true; }
// Lista clienti della nota: i 3 più probabili (lavoro in arrivo, poi visti da poco), "Mostra tutti" per gli altri.
// Accanto al nome un solo segno grigio: lavoro in arrivo, oppure quanto deve, oppure l'ultimo lavoro.
function cercaClienteNota(input) {
  const q = normalizza(input.value);
  const risultati = input.nextElementSibling;
  const oggi = tra(0);
  const fmtCorto = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
  const fmtSettCorto = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }); // "mar 24 nov"
  // data-solo="debitori" (pagamenti): solo chi ti deve soldi, prima chi deve da più tempo
  const soloDebitori = input.dataset.solo === 'debitori';
  const tutti = input.dataset.tutti === '1';
  let info = nomiClienti().filter(n => !q || normalizza(n).includes(q)).map(nome => {
    const suoi = lavori.filter(l => !l.memo && normalizza(l.nome) === normalizza(nome));
    const prossimo = suoi.filter(l => !l.fatto && l.data >= oggi).map(l => l.data).sort()[0] || null;
    const ultimo = suoi.filter(l => l.data <= oggi).map(l => l.data).sort().pop() || null;
    let deve = 0, giorni = 0; try { const c = conto(nome); deve = c.dovuto || 0; giorni = c.giorni || 0; } catch (e) {}
    const segno = soloDebitori ? `deve ${euro(deve)}`
      : prossimo ? `lavoro ${prossimo === oggi ? 'oggi' : prossimo === tra(1) ? 'domani' : fmtSettCorto.format(daIso(prossimo))}`
      : deve > 0 ? `deve ${euro(deve)}`
      : ultimo ? `ultimo lavoro ${fmtCorto.format(daIso(ultimo))}` : '';
    return { nome, prossimo, ultimo, segno, deve, giorni };
  });
  if (soloDebitori) {
    info = info.filter(c => c.deve > 0);
    info.sort((a, b) => (b.giorni - a.giorni) || (b.deve - a.deve));
  } else {
    // Prima chi ha un lavoro in arrivo (il più vicino in cima), poi chi hai visto da poco
    info.sort((a, b) => (a.prossimo && b.prossimo) ? a.prossimo.localeCompare(b.prossimo)
      : a.prossimo ? -1 : b.prossimo ? 1 : (b.ultimo || '').localeCompare(a.ultimo || ''));
  }
  if (!info.length) {
    const vuoto = q ? (soloDebitori ? 'Nessuno con questo nome ti deve soldi' : 'Nessun cliente con questo nome') : (soloDebitori ? 'Nessuno ti deve soldi' : '');
    risultati.innerHTML = vuoto ? `<p class="inbox-cerca-titolo">${vuoto}</p>` : ''; risultati.hidden = !vuoto; return;
  }
  const mostra = tutti ? info : info.slice(0, 3);
  risultati.innerHTML = mostra.map(c => `<button type="button" class="nn-cli" data-nome="${sicuro(c.nome)}" data-deve="${c.deve}"><span>${sicuro(c.nome)}</span>${c.segno ? `<small>${sicuro(c.segno)}</small>` : ''}</button>`).join('')
    + (!tutti && info.length > 3 ? `<button type="button" class="nn-tutti">Mostra tutti (${info.length})</button>` : '');
  risultati.querySelectorAll('button').forEach(b => {
    b.onmousedown = e => e.preventDefault(); // il tocco non chiude l'elenco prima di scegliere
    b.onclick = () => {
      if (b.classList.contains('nn-tutti')) { input.dataset.tutti = '1'; cercaClienteNota(input); return; }
      input.value = b.dataset.nome; risultati.hidden = true;
      input.dispatchEvent(new Event('change')); // la scheda (nota o spesa) decide cosa fare dopo
    };
  });
  risultati.hidden = false;
}
function nnScegli(modo) {
  _nn.modo = modo;
  $('nn-errore').hidden = true;
  disegnaNuovaNota();
}
function nnScegliData(iso) { if (iso) { _nn.data = iso; disegnaNuovaNota(); } }
// Lavori da fare a cui si può attaccare una nota: da oggi in poi (anche i cantieri già iniziati), il più vicino in cima
function lavoriPerNota() {
  const oggi = tra(0);
  return lavori.filter(l => !l.fatto && !l.memo)
    .map(l => ({ l, quando: (l.date && l.date.length ? l.date : [l.data]).filter(d => d >= oggi).sort()[0] }))
    .filter(x => x.quando)
    .sort((a, b) => a.quando.localeCompare(b.quando) || (a.l.ora || '').localeCompare(b.l.ora || ''));
}
function disegnaLavoriNota() {
  const q = normalizza($('nn-lavoro-cerca').value || '');
  let tutti = lavoriPerNota();
  if (q) tutti = tutti.filter(({ l }) => normalizza(l.nome + ' ' + (l.cosa || '')).includes(q));
  if (!_nn.lavoroId && tutti[0]) _nn.lavoroId = tutti[0].l.id;   // di partenza il lavoro più vicino (di solito quello di oggi)
  const mostra = q ? tutti : tutti.slice(0, _nn.quanti);
  const quando = d => d === tra(0) ? 'oggi' : d === tra(1) ? 'domani' : nomeGiorno(d).toLowerCase();
  const el = $('nn-lavori');
  el.classList.toggle('scorre', q || _nn.quanti > 10);
  el.innerHTML = (mostra.length ? mostra.map(({ l, quando: d }) => `<button type="button" class="nn-lav${String(l.id) === String(_nn.lavoroId) ? ' attivo' : ''}" data-id="${l.id}" role="radio" aria-checked="${String(l.id) === String(_nn.lavoroId)}">
      <i class="cerchietto" aria-hidden="true"></i><span><b>${sicuro(l.nome)}</b><small>${sicuro(quando(d))} · ${sicuro(l.cosa || 'Lavoro')}</small></span></button>`).join('')
      : `<p class="inbox-cerca-titolo">${q ? 'Nessun lavoro da fare con questo nome' : 'Nessun lavoro da fare'}</p>`)
    + (!q && tutti.length > mostra.length ? `<button type="button" class="nn-altri">${_nn.quanti < 10 ? `Mostra altri (${Math.min(10, tutti.length) - mostra.length})` : `Mostra tutti (${tutti.length})`}</button>` : '');
  el.querySelectorAll('.nn-lav').forEach(b => { b.onclick = () => { _nn.lavoroId = b.dataset.id; disegnaLavoriNota(); }; });
  const altri = el.querySelector('.nn-altri'); if (altri) altri.onclick = () => { _nn.quanti = _nn.quanti < 10 ? 10 : 9999; disegnaLavoriNota(); };
}
function disegnaNuovaNota() {
  const cli = _nn.modo === 'cliente', lav = _nn.modo === 'lavoro', gio = _nn.modo === 'giorno';
  $('nn-btn-cliente').classList.toggle('attivo', cli);
  $('nn-btn-lavoro').classList.toggle('attivo', lav);
  $('nn-btn-giorno').classList.toggle('attivo', gio);
  $('nn-cliente-wrap').hidden = !cli;
  $('nn-lavoro-wrap').hidden = !lav;
  $('nn-giorno-wrap').hidden = !gio;
  $('nn-titolo-riga').hidden = !gio; // solo il promemoria del giorno ha il titolo
  if (lav) disegnaLavoriNota();
  const veloci = [[tra(0), 'Oggi'], [tra(1), 'Domani'], [tra(2), 'Dopodomani']];
  const altro = _nn.data && !veloci.some(([d]) => d === _nn.data);
  $('nn-giorni').innerHTML = veloci.map(([d, n]) => `<button type="button" data-d="${d}" class="${_nn.data === d ? 'attivo' : ''}">${n}</button>`).join('')
    + `<button type="button" data-d="altro" class="${altro ? 'attivo' : ''}">${iconaLinea('calendario')}${altro ? sicuro(nomeGiorno(_nn.data)) : 'Altro giorno'}</button>`;
  $('nn-giorni').querySelectorAll('button').forEach(b => { b.onclick = () => {
    if (b.dataset.d !== 'altro') { _nn.data = b.dataset.d; disegnaNuovaNota(); return; }
    scegliGiorno(_nn.data || tra(0), nnScegliData, { titolo: 'Giorno della nota', soloFuturi: true });   // il calendario dell'app, non quello del telefono
  }; });
  aggiornaNuovaNota();
}
function aggiornaNuovaNota() {
  const titoloVisibile = !$('nn-titolo-riga').hidden;
  const scritta = $('nn-testo').value.trim() || (titoloVisibile && $('nn-titolo').value.trim());
  $('nn-salva').disabled = !scritta;
}
function salvaNuovaNota() {
  const err = t => { $('nn-errore').textContent = t; $('nn-errore').hidden = false; };
  const testo = $('nn-testo').value.trim();
  if (_nn.modo === 'cliente') {
    if (!testo) return err('Scrivi la nota');
    const scritto = $('nn-cliente').value.trim();
    const cliente = nomiClienti().find(n => normalizza(n) === normalizza(scritto));
    if (!cliente) return err(scritto ? `Non trovo "${scritto}" tra i clienti: sceglilo dall'elenco` : 'Scegli il cliente');
    const e = prendiExtra(cliente);
    const quando = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(new Date());
    const riga = `${quando}: ${testo}`;
    e.note = e.note ? e.note + '\n' + riga : riga;
    chiudiNuovaNota(); tutto();
    avvisa(`Nota salvata nella scheda di ${cliente}`);
    return;
  }
  if (_nn.modo === 'lavoro') {
    if (!testo) return err('Scrivi la nota');
    const l = lavoroDaId(_nn.lavoroId);
    if (!l) return err('Scegli il lavoro');
    lavoroAggiorna(l, { note: l.note ? l.note + '\n' + testo : testo });   // si aggiunge alle note che c'erano già
    dbSalva();
    chiudiNuovaNota(); tutto();
    avvisa(`Nota aggiunta al lavoro di ${l.nome}`);
    return;
  }
  const titolo = $('nn-titolo').value.trim() || generaTitoloAuto(testo);
  if (!titolo) return err('Scrivi la nota');
  if (!_nn.data) return err('Scegli il giorno');
  const id = Math.max(-1, ...lavori.map(l => +l.id || 0)) + 1;
  lavoroAggiungi({ id, nome: titolo, data: _nn.data, fatto: false, prezzo: null, dove: '', tipo: TIPI[0], durata: 0.5, cosa: testo, memo: true });
  chiudiNuovaNota(); tutto();
  avvisa(`Nota salvata nel calendario ${nomeGiorno(_nn.data).toLowerCase()}`);
}

// Pagamento scelto da una lista (card o scheda): l'importo si scrive da solo con quanto deve (o la parte detta, "metà")
function pagaClienteScelto(input) {
  const pannello = input.closest('.inbox-edit-panel');
  const num = pannello?.querySelector('input[type="number"]');
  let deve = 0; try { deve = conto(input.value.trim()).dovuto || 0; } catch (e) {}
  const parte = parseFloat(pannello?.dataset.parte) || 1;
  if (input.id === 'np-cliente') { if (deve > 0) rotellaPagamento().vaiA(Math.round(deve * 10) / 10); aggiornaNuovoPagamento(); return; }
  // Card: la rotella va su quanto deve (o la parte detta), se la cifra non l'ha già scelta l'utente
  const rot = pannello?.querySelector('.rot'), val = rot?.querySelector('.rot-valore');
  if (rot && deve > 0 && (!(parseFloat(val.value) > 0) || val.dataset.auto === '1')) creaRotella(rot).vaiA(Math.round(deve * parte * 10) / 10);
}
const rotellaPagamento = () => creaRotella($('rot-pagamento'), { dopo: () => aggiornaNuovoPagamento() });

// --- Nuovo pagamento dal "+": stessa forma di Nota e Spesa; la X torna a tutte le notifiche senza lasciare card ---
// ======== NUOVO PAGAMENTO ========
function apriNuovoPagamento() {
  $('np-cliente').value = ''; $('np-cliente').dataset.tutti = '';
  $('np-importo').value = '';
  $('np-errore').hidden = true;
  $('np-pop').querySelector('.inbox-cerca-risultati').hidden = true;
  rotellaPagamento().reset();
  $('np-pop').hidden = false;
  rotellaPagamento().disegna();
  aggiornaNuovoPagamento();
  setTimeout(() => { $('np-cliente').focus(); cercaClienteNota($('np-cliente')); }, 100);
}
function chiudiNuovoPagamento() { $('np-pop').hidden = true; }
function aggiornaNuovoPagamento() {
  $('np-salva').disabled = !$('np-cliente').value.trim() || !(parseFloat($('np-importo').value) > 0);
}
function salvaNuovoPagamento() {
  const err = t => { $('np-errore').textContent = t; $('np-errore').hidden = false; };
  const scritto = $('np-cliente').value.trim();
  const nome = nomiClienti().find(n => normalizza(n) === normalizza(scritto));
  if (!nome) return err(scritto ? `Non trovo "${scritto}" tra i clienti: sceglilo dall'elenco` : 'Scegli chi ti ha pagato');
  const importo = parseFloat($('np-importo').value);
  if (!(importo > 0)) return err('Scrivi quanto ti ha dato');
  registraPagamento(nome, importo);
  chiudiNuovoPagamento(); tutto();
  avvisa(`${nome}: ${euro(importo)} pagati`);
}

// Sposta lavoro: prima si sceglie il lavoro, poi il giorno nel calendario
function apriSceltaLavoro() {
  $('scegli-titolo').textContent = 'Quale lavoro sposti?';
  const ls = lavoriDaSpostare();
  $('scegli-lista').innerHTML = ls.map(l =>
    `<button type="button" class="scegli-voce" data-id="${l.id}"><span class="scegli-ic">${ICONE_SCELTA.riprogramma}</span><span><strong>${sicuro(l.nome)}</strong><small>${sicuro(nomeGiorno(l.data))}${l.cosa ? ' · ' + sicuro(l.cosa) : ''}</small></span></button>`).join('');
  $('scegli-lista').querySelectorAll('.scegli-voce').forEach(b => { b.onclick = () => {
    $('scegli-pop').hidden = true;
    const l = lavori.find(x => String(x.id) === b.dataset.id);
    if (!l) return;
    const da = nomeGiorno(l.data).toLowerCase();
    const item = { testa: l.nome, dati: 'da ' + da, lavoroId: l.id, daPiu: true, campi: [['Cliente', l.nome], ['Da', da]] };
    INBOX_ESEMPI.riprogramma.voci.unshift(item);
    aggiornaBadge();
    apriInbox('tutto'); // si resta su "tutte le notifiche": dopo la conferma non si finisce nella pagina Riprogramma
    const card = $('ai-inbox-lista').querySelector('.inbox-card[data-cat="riprogramma"]');
    if (card) apriRiprogrammaInbox(card, item);
  }; });
  $('scegli-pop').hidden = false;
}

let _storicoKey = null;
let _storicoRiprIdx = null; // idx in STORICO_ESEMPI quando si riprogramma dallo storico

// Storico: ultimi 10 già decisi per ogni categoria
const STORICO_ESEMPI = { riprogramma: [], costo: [], nota: [], cliente: [], paga: [] };
const STORICO_TITOLI = { riprogramma: 'Storico riprogrammi', costo: 'Storico costi', nota: 'Storico note', cliente: 'Storico nuovi lavori', paga: 'Storico pagamenti' };

// ======== STORICO ========
function apriStorico(key) {
  _storicoKey = key;
  $('storico-titolo').textContent = STORICO_TITOLI[key] || 'Storico';
  const inAttesa = (INBOX_ESEMPI[key]?.voci || []).map((v, i) => ({ testa: v.testa, dati: v.dati || '', extra: 'da decidere', stato: 'attesa', _idx: i }));
  const decisi = (STORICO_ESEMPI[key] || []).map((it, i) => ({ ...it, _idx: i }));
  const tutto = [...inAttesa, ...decisi];
  if (!tutto.length) {
    $('storico-lista').innerHTML = '<div class="vuoto">Ancora niente qui.</div>';
  } else {
    $('storico-lista').innerHTML = tutto.map((it) => {
      const icona = it.stato === 'ok' ? '✓' : it.stato === 'no' ? '✕' : '···';
      const cls = it.stato === 'ok' ? 'ok' : it.stato === 'no' ? 'no' : 'attesa';
      const sub = `${sicuro(it.dati)}${it.extra ? ' · ' + sicuro(it.extra) : ''}`;
      if (it.stato === 'attesa') {
        return `<div class="storico-item">
          <div class="storico-card">
            <div class="storico-stato ${cls}">${icona}</div>
            <div class="storico-info"><strong>${sicuro(it.testa)}</strong><span>${sub}</span></div>
            <div class="st-quick">
              <button class="st-btn verde" data-testa="${sicuro(it.testa)}" data-dati="${sicuro(it.dati || '')}" onclick="confermaSt(this)">${iconaLinea('ok')}Conferma</button>
              <button class="st-btn rosso" data-testa="${sicuro(it.testa)}" data-dati="${sicuro(it.dati || '')}" onclick="scartaSt(this)">Scarta</button>
            </div>
          </div>
        </div>`;
      }
      const btnRivedi = `<button class="storico-reattiva" data-testa="${sicuro(it.testa)}" data-dati="${sicuro(it.dati || '')}" onclick="riviSt(this)">Rivedi</button>`;
      return `<div class="storico-item">
        <div class="storico-card">
          <div class="storico-stato ${cls}">${icona}</div>
          <div class="storico-info"><strong>${sicuro(it.testa)}</strong><span>${sub}</span></div>
          ${btnRivedi}
        </div>
      </div>`;
    }).join('');
  }
  $('storico').hidden = false;
}
function chiudiStorico() { $('storico').hidden = true; }

// Conf./Scarta da storico (solo attesa): anima poi aggiorna
function confermaSt(btn) {
  const item = btn.closest('.storico-item');
  const testa = btn.dataset.testa;
  const dati = btn.dataset.dati;
  item.classList.add('scivola');
  item.addEventListener('animationend', () => {
    const voci = INBOX_ESEMPI[_storicoKey]?.voci || [];
    const idx = voci.findIndex(v => v.testa === testa && (v.dati || '') === dati);
    if (idx !== -1) {
      const v = voci.splice(idx, 1)[0];
      STORICO_ESEMPI[_storicoKey].unshift({ testa: v.testa, dati: v.dati || '', campi: v.campi || [], extra: 'confermato', stato: 'ok' });
    }
    aggiornaBadge();
    apriStorico(_storicoKey);
  }, { once: true });
}

function scartaSt(btn) {
  const item = btn.closest('.storico-item');
  const testa = btn.dataset.testa;
  const dati = btn.dataset.dati;
  item.classList.add('scivola');
  item.addEventListener('animationend', () => {
    const voci = INBOX_ESEMPI[_storicoKey]?.voci || [];
    const idx = voci.findIndex(v => v.testa === testa && (v.dati || '') === dati);
    if (idx !== -1) {
      const v = voci.splice(idx, 1)[0];
      STORICO_ESEMPI[_storicoKey].unshift({ testa: v.testa, dati: v.dati || '', campi: v.campi || [], extra: 'annullato', stato: 'no' });
    }
    aggiornaBadge();
    apriStorico(_storicoKey);
  }, { once: true });
}

// Rivedi: anima la card, sposta item dall'archivio tornato nell'inbox, apre inbox
function riviSt(btn) {
  const item = btn.closest('.storico-item');
  const testa = btn.dataset.testa;
  const dati = btn.dataset.dati;
  item.classList.add('scivola');
  item.addEventListener('animationend', () => {
    const storico = STORICO_ESEMPI[_storicoKey] || [];
    const idx = storico.findIndex(it => it.testa === testa && (it.dati || '') === dati);
    if (idx !== -1) {
      const it = storico.splice(idx, 1)[0];
      const v = { testa: it.testa, dati: it.dati, campi: it.campi || [] };
      if (!INBOX_ESEMPI[_storicoKey]) INBOX_ESEMPI[_storicoKey] = { voci: [] };
      INBOX_ESEMPI[_storicoKey].voci.unshift(v);
      aggiornaBadge();
    }
    chiudiStorico();
    apriInbox(_storicoKey);
  }, { once: true });
}

// Note rapide (post-it sulla home)
let noteRapide = [];
let _nrId = 10;
