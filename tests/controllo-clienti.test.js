// Controllo generale del 31/12/2026 — zona CLIENTI, pagamenti dalla scheda, promemoria, preventivi.
// "BUCO: …" = dimostra un difetto: PASSA finché il difetto c'è (asserisce il comportamento sbagliato di oggi; il commento dice quello giusto).
// "a posto: …" = dimostra che una cosa regge. Nessun test dipende dalla data di oggi (si usa sempre tra(n)).
// La nota con le spiegazioni: clienti.md nella cartella delle note del controllo.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  // Caselle finte: l'ambiente di prova non ha la pagina. campo('f-nome', 'Rossi') = la casella con dentro "Rossi".
  run(`var _campi = {}; var _gid = document.getElementById;
    var campo = (id, v) => { _campi[id] = { value: v, hidden: true, textContent: '', dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getAttribute: () => null, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], focus() {}, closest: () => null }; return _campi[id]; };
    document.getElementById = id => _campi[id] || _gid(id);
    var _detto = []; avvisa = (t, a) => { _detto.push(t); _annulla = a && a.fai; }; var _annulla = null;
    tutto = () => {}; disegnaScheda = () => {}; disegnaPreventivi = () => {}; segnaSalvato = () => {}; apriFoglioPiano = () => {};`);
});
const lav = (c) => ({ id: 1, nome: 'Rossi', data: '2026-05-10', ora: '', dove: '', cosa: 'Taglio erba', fatto: false, prezzo: 50, tipo: 'Privato', durata: 2, ...c });
const imposta = (l = []) => run(`lavori.length = 0; lavori.push(...${JSON.stringify(l)}); pagamenti.length = 0; preventivi.length = 0; for (const k of Object.keys(extra)) delete extra[k]; for (const k of Object.keys(_campi)) delete _campi[k]; _detto.length = 0; _pianoFinto = 'pro';`);
beforeEach(() => imposta());

// ============================================================ PREVENTIVI
describe('preventivi', () => {
  const accettato = `preventivi.push({ id: 77, numero: '2026/004', data: '2026-02-03', clienteNome: 'Rossi', clienteIndirizzo: '', voci: [{ descrizione: 'Siepe', importo: 100, iva: 0 }], note: '', totale: 100, iva: [0], regime: 'forfettario', stato: 'inviato', inviatoIl: '2026-02-04', esito: 'accettato', esitoIl: '2026-02-10', validita: 30 });`;

  it('BUCO: preventivo Accettato, apro Modifica e torno indietro SENZA cambiare niente: "Accettato" sparisce', () => {
    // Giusto: senza modifiche il preventivo resta identico (accettato il 10/2, mandato il 4/2).
    // Oggi salvaPrevBozza ricostruisce il preventivo da capo e non riporta esito, esitoIl, inviatoIl (11b-preventivi.js:202-215).
    run(accettato);
    run(`modificaPrev(77); tornaIndietroConBozza()`);
    const p = run('JSON.parse(JSON.stringify(preventivi[0]))');
    expect(p.stato).toBe('inviato');            // lo stato resta "Mandato"…
    expect(p.esito).toBeUndefined();            // …ma la risposta del cliente è persa: torna tra "Aspettano risposta"
    expect(p.esitoIl).toBeUndefined();
    expect(p.inviatoIl).toBeUndefined();        // e anche il giorno in cui l'aveva mandato
  });
  it('BUCO: lo stesso giro (Modifica e indietro, niente cambiato) rifà il preventivo col regime di OGGI: il totale di un foglio già dato può cambiare', () => {
    // Giusto (scritto il 21/12 nel codice): "un preventivo già fatto tiene il SUO regime". Oggi tornando indietro prende quello del Profilo di adesso.
    run(accettato);
    const prima = run('totPrev(preventivi[0])');   // forfettario, 100 € → 102 € col bollo
    run(`modificaPrev(77); tornaIndietroConBozza()`);
    expect(prima).toBe(102);
    expect(run('preventivi[0].regime')).toBe(run(`fiscoAttivo().regime || ''`));   // nei test il regime del Profilo è vuoto
    expect(run('totPrev(preventivi[0])')).toBe(100);                                // il bollo è sparito senza che lui abbia toccato niente
  });
  it('BUCO: WhatsApp del preventivo a un cliente con DUE numeri: li incolla in un numero solo sbagliato', () => {
    // Giusto: il primo numero (393331234567), come fanno i solleciti (linkWhatsApp usa primoTel). 11b-preventivi.js:345
    run(`extra['Rossi'] = { tel: '333 1234567\\n0422 123456' }; preventivi.push({ id: 5, numero: '2026/001', data: '2026-05-10', clienteNome: 'Rossi', voci: [{ descrizione: 'siepe', importo: 100 }], totale: 100, iva: [0], regime: 'forfettario', stato: 'bozza' });
      var _aperto = null; window.open = u => { _aperto = u; }; condividiPrevWhatsApp(5)`);
    expect(run('_aperto.split("?")[0]')).toBe('https://wa.me/3933312345670422123456');
    expect(run(`linkWhatsApp(datiCliente('Rossi'), 'x')`)).toBe('https://wa.me/393331234567?text=x');   // i solleciti invece sono giusti
  });
  it('BUCO: eliminato l’ultimo preventivo, il suo numero viene ridato al prossimo (due fogli diversi con lo stesso numero)', () => {
    // Giusto: un numero già dato non si ridà (per i lavori è stato fatto il 30/12 con ultimo-id-lavoro). 11b-preventivi.js:193
    const anno = run('new Date().getFullYear()');
    run(`preventivi.push({ id: 1, numero: '${anno}/001', data: tra(0), voci: [] }, { id: 2, numero: '${anno}/002', data: tra(0), voci: [], stato: 'inviato', clienteNome: 'Rossi' }); eliminaPrev(2)`);
    expect(run('nuovoNumeroPrev()')).toBe(`${anno}/002`);
    // e con Annulla dell'eliminazione dopo averne salvato uno nuovo, in elenco ce ne sono due col 002
    run(`const fai = _annulla; _prevEditId = null; _prevBozzaCliente = 'Bianchi'; _prevBozzaVoci = [{ descrizione: 'Prato', importo: 50 }]; salvaPrevBozza('bozza', false); fai()`);
    expect(run('preventivi.map(p => p.numero)')).toEqual([`${anno}/001`, `${anno}/002`, `${anno}/002`]);
  });
  it('BUCO: nel preventivo "Aggiungi «Verdi» · nuovo cliente" non crea nessun cliente', () => {
    // Giusto: o il cliente nasce davvero (rispettando il limite dei 25 in prova), o la riga non dice "nuovo cliente". 11b-preventivi.js:358,374
    imposta([lav({ id: 1 })]);
    const r = run(`(() => { const bottoni = []; const lista = campo('prev-cli-lista', ''); Object.defineProperty(lista, 'innerHTML', { set(h) { this._h = h; } });
      lista.querySelectorAll = () => { const b = { dataset: { nome: 'Verdi' }, classList: { contains: c => c === 'prev-cli-nuovo' } }; bottoni.push(b); return [b]; };
      _prevBozzaIndirizzo = ''; cercaClientePrev({ value: 'Verdi' }); bottoni[0].onclick();
      return [lista._h.includes('nuovo cliente'), !!extra['Verdi'], clientiConosciuti().map(c => c.nome)]; })()`);
    expect(r).toEqual([true, true, ['Rossi']]);   // la riga dice "nuovo cliente", qualcosa si scrive, ma tra i clienti Verdi non c'è
  });

  it('a posto: forfettario, bollo di 2 € solo SOPRA 77,47 € (77,47 no, 77,48 sì), anche con somme di decimali', () => {
    const bollo = cifre => run(`bolloDi(${JSON.stringify(cifre.map(i => ({ descrizione: 'x', importo: i })))}, [0], 'forfettario')`);
    expect(bollo([77.47])).toBe(0);
    expect(bollo([77.48])).toBe(2);
    for (const c of [[70, 7.47], [25.82, 25.82, 25.83], [38.73, 38.74], [0.1, 0.2, 77.17], [19.37, 19.37, 19.37, 19.36], [10.1, 20.2, 47.17]]) expect(bollo(c)).toBe(0);
    expect(bollo([0.1, 0.2, 77.18])).toBe(2);
    expect(run(`bolloDi([{ descrizione: 'x', importo: 500 }], [22], 'ordinario')`)).toBe(0);   // ordinario: niente bollo
    expect(run(`ivaBreakdown([{ descrizione: 'x', importo: 500, iva: 22 }], [22], 'forfettario')`)).toEqual([]);   // forfettario: mai IVA
  });
  it('a posto: ordinario, IVA per aliquota calcolata sulla somma del gruppo (a mano: 3 × 33,33 = 99,99 al 22% = 22,00; 10,10 al 10% = 1,01; 50 al 4% = 2)', () => {
    const p = { voci: [{ descrizione: 'a', importo: 33.33, iva: 22 }, { descrizione: 'b', importo: 33.33, iva: 22 }, { descrizione: 'c', importo: 33.33, iva: 22 }, { descrizione: 'd', importo: 10.1, iva: 10 }, { descrizione: 'e', importo: 50, iva: 4 }], iva: [4, 10, 22], regime: 'ordinario' };
    p.totale = 160.09;
    const bd = run(`ivaBreakdown(${JSON.stringify(p.voci)}, [4, 10, 22], 'ordinario').map(r => [r.perc, r.iva])`);
    expect(bd).toEqual([[4, 2], [10, 1.01], [22, 22]]);
    expect(run(`euro(totPrev(${JSON.stringify(p)}))`)).toBe('185,10 €');   // 160,09 + 2 + 1,01 + 22
  });
  it('BUCO: IVA al 10% su 10,05 €: l’app scrive 1,00 €, a mano è 1,005 → 1,01 € (un centesimo in meno, per colpa dei decimali del computer)', () => {
    // Giusto: 1,01 (arrotondamento commerciale). Capita a circa 1 cifra su 100 tra quelle coi centesimi che finiscono per 5 (10,15 · 12,75 · 21,35…).
    // 11b-preventivi.js:73 con arrotonda (logica/01-soldi-e-conti.js:4): 10.05 * 10 / 100 nel computer fa 1.00499999…
    expect(run(`ivaBreakdown([{ descrizione: 'x', importo: 10.05, iva: 10 }], [10], 'ordinario')[0].iva`)).toBe(1);
    expect(run(`ivaBreakdown([{ descrizione: 'x', importo: 12.75, iva: 10 }], [10], 'ordinario')[0].iva`)).toBe(1.27);   // a mano 1,275 → 1,28
    expect(run(`euro(totPrev({ voci: [{ descrizione: 'x', importo: 10.05, iva: 10 }], totale: 10.05, iva: [10], regime: 'ordinario' }))`)).toBe('11,05 €');   // giusto 11,06 €
  });
  it('a posto: il testo per WhatsApp è codificato (encodeURIComponent) e porta cifre e caratteri speciali giusti', () => {
    run(`extra['Rossi'] = { tel: '+39 333 1234567' }; preventivi.push({ id: 5, numero: '2026/001', data: '2026-05-10', clienteNome: 'Rossi', voci: [{ descrizione: 'siepe & co <b>', importo: 77.48 }], totale: 77.48, iva: [0], regime: 'forfettario', stato: 'bozza', note: 'è #1 al 100% + extra' });
      var _aperto = null; window.open = u => { _aperto = u; }; condividiPrevWhatsApp(5)`);
    const u = run('_aperto');
    expect(u.startsWith('https://wa.me/393331234567?text=')).toBe(true);
    expect(u.split('?text=')[1]).not.toMatch(/[&#+<> ]/);
    const testo = decodeURIComponent(u.split('?text=')[1]);
    expect(testo).toContain('• Siepe & co <b>: 77,48 €');
    expect(testo).toContain('Imposta di bollo: 2 €');
    expect(testo).toContain('*Totale: 79,48 €*');
    expect(testo).toContain('_è #1 al 100% + extra_');
    expect(run('preventivi[0].stato')).toBe('inviato');
  });
  it('a posto: in prova 2 preventivi al mese, senza logo; quelli dei mesi passati non contano', () => {
    const r = run(`(() => { _pianoFinto = 'prova'; const m = tra(0), r = [logoSulPreventivo(), limitiGratis().preventivi_mese];
      preventivi.push({ id: 1, numero: 'a/001', data: m, voci: [] }); r.push(fermaPreventivoNuovo());
      preventivi.push({ id: 2, numero: 'a/002', data: m, voci: [] }); r.push(fermaPreventivoNuovo());
      preventivi[0].data = '2020-01-31'; r.push(fermaPreventivoNuovo()); _pianoFinto = 'pro'; r.push(fermaPreventivoNuovo()); return r; })()`);
    expect(r).toEqual([false, 2, false, true, false, false]);
  });
  it('a posto: modificare un preventivo non ne crea un secondo e tiene numero e data', () => {
    run(`preventivi.push({ id: 77, numero: '2026/004', data: '2026-02-03', clienteNome: 'Rossi', voci: [{ descrizione: 'Siepe', importo: 100 }], totale: 100, stato: 'bozza' });
      modificaPrev(77); _prevBozzaVoci[0].importo = 120.5; tornaIndietroConBozza()`);
    expect(run('preventivi.map(p => [p.id, p.numero, p.data, p.totale])')).toEqual([[77, '2026/004', '2026-02-03', 120.5]]);
  });
});

// ============================================================ CLIENTI: nomi e doppioni
describe('clienti: nomi, doppioni, rinomina', () => {
  const nuovo = n => run(`(() => { modoFoglio = 'cliente'; campo('f-nome', ${JSON.stringify(n)}); campo('f-dove', 'Via'); campo('f-note', ''); campo('f-errore', ''); _campi['f-tel-wrap'] = { querySelectorAll: () => [] };
    chiudiFoglio = () => {}; apriScheda = () => {}; const prima = clientiConosciuti().length; salvaNuovoCliente(); salvando = false; return [clientiConosciuti().length - prima, _campi['f-errore'].textContent]; })()`);
  const rinomina = (da, a) => run(`(() => { nomeInModifica = ${JSON.stringify(da)}; modoFoglio = 'modifica'; campo('f-nome', ${JSON.stringify(a)}); campo('f-dove', ''); campo('f-note', ''); campo('f-errore', ''); _campi['f-tel-wrap'] = { querySelectorAll: () => [] }; tipo = 'Privato'; ripeti = 'no'; colore = '';
    return salvaModifica(false); })()`);

  it('a posto: Nuovo cliente rifiuta lo stesso nome con maiuscole, spazi in più o senza accento; e il nome vuoto', () => {
    imposta([lav({ id: 1, nome: 'Mario Rossi' }), lav({ id: 2, nome: 'Niccolò Bianchi' })]);
    for (const n of ['mario rossi', 'Mario  Rossi', ' MARIO ROSSI ', 'Niccolo Bianchi']) expect(nuovo(n)).toEqual([0, 'Hai già un cliente con questo nome: aggiungi qualcosa per distinguerlo (es. la via)']);
    expect(nuovo('   ')).toEqual([0, 'Scrivi il nome del cliente']);
    expect(nuovo('😀 Giardini')[0]).toBe(1);
  });
  it('BUCO: Nuovo cliente a mano accetta "Rossi Mario", "D’Angelo" (apostrofo curvo) e "Sig. Mario Rossi" come clienti nuovi: l’app stessa altrove li riconosce uguali', () => {
    // Giusto: lo stesso confronto che usano la voce e la rubrica (trovaCliente / nomeChiave), o almeno un "È lui?".
    // 03-foglio-lavoro.js:105 confronta solo con normalizza (maiuscole e accenti).
    imposta([lav({ id: 1, nome: 'Mario Rossi' }), lav({ id: 2, nome: "D'Angelo" })]);
    const nomi = ['Rossi Mario', 'D’Angelo', 'Sig. Mario Rossi'];
    expect(nomi.map(n => run(`(trovaCliente(${JSON.stringify(n)}) || {}).nome`))).toEqual(['Mario Rossi', "D'Angelo", 'Mario Rossi']);   // per la voce e la rubrica sono clienti che ci sono già
    for (const n of nomi) expect(nuovo(n)).toEqual([1, '']);                                                                                       // a mano ne nasce ogni volta un secondo
    expect(run('clientiConosciuti().length')).toBe(5);
  });
  it('BUCO: rinominare un cliente con DUE spazi ("Mario  Rossi") passa: nascono due clienti che a schermo si leggono uguali', () => {
    // Giusto: togliere gli spazi doppi anche in Modifica (Nuovo cliente lo fa: 03-foglio-lavoro.js:104). 03c-calendario-del-foglio.js:235-237
    imposta([lav({ id: 1, nome: 'Mario Rossi', fatto: true }), lav({ id: 2, nome: 'Luigi Verdi', fatto: true, prezzo: 70 })]);
    expect(rinomina('Luigi Verdi', 'mario rossi')).toBe(false);          // il controllo c'è…
    expect(rinomina('Luigi Verdi', 'Mario  Rossi')).toBe(true);          // …ma due spazi lo saltano
    expect(run('clientiConosciuti().map(c => c.nome)')).toEqual(['Mario Rossi', 'Mario  Rossi']);
    expect(run(`[conto('Mario Rossi').dovuto, conto('Mario  Rossi').dovuto]`)).toEqual([50, 70]);   // due conti separati sotto lo "stesso" nome
  });
  it('BUCO: si può rinominare un cliente "Cliente eliminato #1": da quel momento la sua scheda non si apre più e non si può più cambiare', () => {
    // Giusto: rifiutare i nomi riservati agli eliminati (in Nuovo cliente, Modifica, Nuovo lavoro). 03c-calendario-del-foglio.js:237
    imposta([lav({ id: 1, nome: 'Luigi Verdi', fatto: true })]);
    expect(rinomina('Luigi Verdi', 'Cliente eliminato #1')).toBe(true);
    expect(run('clientiConosciuti().map(c => c.nome)')).toEqual(['Cliente eliminato #1']);   // è ancora in elenco, deve ancora 50 €
    run(`schedaNome = null; _detto.length = 0; apriScheda = nome => { if (fermaEliminato(nome)) return; schedaNome = nome; }; apriScheda('Cliente eliminato #1'); apriModifica('Cliente eliminato #1')`);
    expect(run('schedaNome')).toBeNull();
    expect(run('_detto.length')).toBe(2);
  });
  it('a posto: rinominare porta dietro lavori, serie, pagamenti, preventivi, note, promemoria mandati e telefono', () => {
    imposta([lav({ id: 1, nome: 'Luigi Verdi', fatto: true, prezzo: 70 }), lav({ id: 2, nome: 'Luigi Verdi', ripetuto: true, data: '2099-01-01' }), lav({ id: 3, nome: 'Altro' })]);
    run(`pagamenti.push({ nome: 'Luigi Verdi', importo: 20, data: '2026-05-12', lavoro: 1 }); preventivi.push({ id: 9, numero: '2026/001', clienteNome: 'Luigi Verdi', voci: [], data: '2026-05-01' });
      extra['Luigi Verdi'] = { tel: '333', note: 'cane', ripeti: 'no', sollecito: { primo: '2026-06-01' } }; noteRapide.unshift({ id: 999, titolo: 'Luigi Verdi: cancello', testo: '[Luigi Verdi] cancello' });`);
    run(`_campi = {}`);
    expect(run(`(() => { nomeInModifica = 'Luigi Verdi'; modoFoglio = 'modifica'; campo('f-nome', 'Gino Verdi'); campo('f-dove', ''); campo('f-note', 'cane'); campo('f-errore', ''); _campi['f-tel-wrap'] = { querySelectorAll: () => [{ value: '333' }] }; tipo = 'Privato'; ripeti = 'no'; colore = ''; return salvaModifica(false); })()`)).toBe(true);
    expect(run('lavori.map(l => l.nome)')).toEqual(['Gino Verdi', 'Gino Verdi', 'Altro']);
    expect(run('[pagamenti[0].nome, preventivi[0].clienteNome, noteRapide[0].titolo, noteRapide[0].testo]')).toEqual(['Gino Verdi', 'Gino Verdi', 'Gino Verdi: cancello', '[Gino Verdi] cancello']);
    expect(run(`[extra['Luigi Verdi'], extra['Gino Verdi'].tel, extra['Gino Verdi'].sollecito.primo, conto('Gino Verdi').dovuto]`)).toEqual([undefined, '333', '2026-06-01', 50]);
    run('noteRapide.shift()');
  });
  it('a posto: i testi scritti dall’utente passano da sicuro() prima di finire in pagina (nome con <img onerror>)', () => {
    const cattivo = '<img src=x onerror="alert(1)">';
    expect(run(`sicuro(${JSON.stringify(cattivo)})`)).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    imposta([lav({ id: 1, nome: cattivo, fatto: true, dove: cattivo, cosa: cattivo })]);
    run(`campo('c-cerca', ''); campo('c-totale', ''); const el = campo('c-elenco', ''); Object.defineProperty(el, 'innerHTML', { set(h) { this._h = h; }, get() { return this._h; } }); contaNumero = () => {}; chiudiMenuOrdine = () => {}; disegnaClienti()`);
    expect(run(`_campi['c-elenco']._h`)).not.toContain('<img');
    expect(run(`_campi['c-elenco']._h`)).toContain('&lt;img src=x');
  });
});

// ============================================================ TELEFONI
describe('telefoni, WhatsApp, chiamate', () => {
  it('a posto: il numero per WhatsApp è ripulito (spazi, +39, 0039, lettere, fisso, estero)', () => {
    const n = t => run(`numeroWhatsApp(${JSON.stringify(t)})`);
    expect(n('340 765 4321')).toBe('393407654321');
    expect(n('+39 333 1234567')).toBe('393331234567');
    expect(n('0039 333 1234567')).toBe('393331234567');
    expect(n('39 333 1234567')).toBe('393331234567');
    expect(n('392 1234567')).toBe('393921234567');       // un cellulare che comincia per 39 prende comunque il prefisso
    expect(n('0422 123456')).toBe('390422123456');
    expect(n('cell. 333-12.34.567 (moglie)')).toBe('393331234567');
    expect(n('+41 79 123 45 67')).toBe('41791234567');
    expect(n('casa')).toBe('');
  });
  it('a posto: Chiama usa solo il primo numero; senza telefono il sollecito apre WhatsApp senza numero', () => {
    expect(run(`cifreTel('+39 333 1234567\\n0422 1')`)).toBe('+393331234567');
    expect(run(`linkWhatsApp({ tel: '' }, 'ciao è')`)).toBe('https://wa.me/?text=ciao%20%C3%A8');
  });
});

// ============================================================ PROMEMORIA (solleciti) e "Ti devono"
describe('promemoria di pagamento e ritardi', () => {
  it('BUCO: cliente con un debito "da prima dell’app" e UN lavoro nuovo: il messaggio dice "i 2 lavori dal 4 dicembre al 4 dicembre"', () => {
    // Giusto: se le date vere sono una sola (o tutte uguali) non si scrive "dal… al…" (es. "il lavoro del 4 dicembre e i lavori già svolti").
    // 07-clienti.js:258-267. È il caso di ogni cliente inserito con "Per iniziare › Ti devono" appena fa il primo lavoro nuovo.
    const r = run(`(() => { const g = giornoMese(tra(-10)); return [fraseLavori([{ iniziale: true, data: tra(-60), cosa: "Da prima dell'app" }, { data: tra(-10), cosa: 'Potatura' }]), 'i 2 lavori dal ' + g + ' al ' + g]; })()`);
    expect(r[0]).toBe(r[1]);
  });
  it('BUCO: tre lavori fatti lo stesso giorno: "i 3 lavori dal 10 maggio al 10 maggio"', () => {
    // Giusto: "i 3 lavori del 10 maggio".
    expect(run(`fraseLavori([{ data: '2026-05-10', cosa: 'a' }, { data: '2026-05-10', cosa: 'b' }, { data: '2026-05-10', cosa: 'c' }])`)).toBe('i 3 lavori dal 10 maggio al 10 maggio');
  });
  it('BUCO: dopo la telefonata la scheda dice "l’ultimo avviso tra 1 giorni di lavoro"', () => {
    // Giusto: "tra 1 giorno di lavoro". 07-clienti.js:380
    imposta([lav({ id: 1, fatto: true })]);
    const t = run(`(() => { const prima = [...giorniLavoro]; giorniLavoro.fill(true); lavori[0].data = tra(-40);
      extra['Rossi'] = { tel: '333 1234567', sollecito: { chiama: tra(-4) } }; const r = testoPassoSollecito(datiCliente('Rossi'), conto('Rossi'));
      giorniLavoro.splice(0, 7, ...prima); return r; })()`);
    expect(t).toContain('l’ultimo avviso tra 1 giorni di lavoro');
  });
  it('BUCO: un lavoro di un giorno FUTURO segnato fatto (si può: l’app chiede e poi lo segna) compare in "Ti devono" come "da -3 giorni"', () => {
    // Giusto: mai giorni negativi ("da oggi", o "fatto in anticipo"). logica/01-soldi-e-conti.js:82 e 01-base-conti-e-clienti.js:122
    imposta([lav({ id: 1 })]);
    const r = run(`(() => { lavori[0].data = tra(3); lavoroSegnaFatto(lavori[0], true); const k = conto('Rossi'); return [lavori[0].data === tra(3), k.dovuto, k.giorni, etichettaRitardo(k).testo]; })()`);
    expect(r).toEqual([true, 50, -3, 'da -3 giorni']);
  });
  it('a posto: il 1° messaggio porta nome, importo coi centesimi "30,50 €" e il Lei; chi entra in "Chi deve pagare" lo decide la soglia (oltre 7 giorni)', () => {
    imposta([lav({ id: 1, fatto: true, prezzo: 30.5, cosa: 'Taglio siepe' })]);
    const r = run(`(() => { lavori[0].data = tra(-8); firma = 'Luca Verde'; const c = datiCliente('Rossi'), k = conto('Rossi'); const t = testoSollecito(c, k, 'primo'); const p8 = passoSollecito(c, k);
      lavori[0].data = tra(-7); const k7 = conto('Rossi'); const p7 = passoSollecito(c, k7); lavori[0].data = tra(-1); const ieri = etichettaRitardo(conto('Rossi')); firma = ''; return [t, p8, p7, etichettaRitardo(k7), ieri]; })()`);
    expect(r[0]).toMatch(/^Buongiorno Rossi, sono Luca Verde\. La contatto per il lavoro di taglio siepe del \d+ \S+: le ricordo che il saldo di 30,50 € risulta ancora da pagare\./);
    expect(r[1]).toBe('primo');
    expect(r[2]).toBeNull();
    expect(r[3]).toEqual({ testo: 'da 7 giorni', classe: '' });
    expect(r[4]).toEqual({ testo: 'da 1 giorno', classe: '' });
  });
  it('a posto: un condominio non è in ritardo fino alla fine del mese in cui paga ("paga a …"), poi i giorni si contano da lì', () => {
    imposta([lav({ id: 1, nome: 'Condominio Aurora', tipo: 'Condominio', fatto: true })]);
    const r = run(`(() => { const m = OGGI.getMonth() + 1; prendiExtra('Condominio Aurora').mesiSemestrale = [m]; prendiExtra('Condominio Aurora').semestrale = true; lavori[0].data = tra(0);
      const k = conto('Condominio Aurora'); return [k.giorni, etichettaRitardo(k).testo === 'paga a ' + fmtMeseNome.format(OGGI), passoSollecito(datiCliente('Condominio Aurora'), k)]; })()`);
    expect(r).toEqual([0, true, null]);
  });
  it('a posto: in prova il promemoria su WhatsApp non parte (tasto col lucchetto), la telefonata sì', () => {
    imposta([lav({ id: 1, fatto: true })]);
    const r = run(`(() => { lavori[0].data = tra(-10); extra['Rossi'] = { tel: '333 1234567' }; _pianoFinto = 'prova'; const c = datiCliente('Rossi'); const a = azioneSollecito(c, conto('Rossi'));
      lavori[0].data = tra(-30); const b = azioneSollecito(c, conto('Rossi')); _pianoFinto = 'pro'; return [a.tipo, a.link, b.tipo, b.link]; })()`);
    expect(r).toEqual(['pro', undefined, 'tel', 'tel:3331234567']);
  });
});

// ============================================================ PAGAMENTI
describe('pagamenti e acconti', () => {
  it('BUCO: "In parte" con scelto "Dal più vecchio": se la cifra è uguale al prezzo di un lavoro più recente, paga quello e il vecchio resta tutto da pagare', () => {
    // Giusto: nella scheda la scelta "Dal più vecchio" è esplicita e va rispettata; l'aggancio per cifra uguale serve alla voce. 07-clienti.js:398-402 e 657
    imposta([lav({ id: 1, fatto: true, prezzo: 80, data: '2026-03-01', cosa: 'Potatura' }), lav({ id: 2, fatto: true, prezzo: 50, data: '2026-05-10' })]);
    run(`schedaNome = 'Rossi'; campo('s-importo', '50'); campo('s-errore', ''); pagaPer = null; pagaParte()`);
    expect(run('pagamenti.map(p => [p.importo, p.lavoro])')).toEqual([[50, 2]]);
    expect(run(`conto('Rossi').daPagare.map(l => [l.id, l.resta])`)).toEqual([[1, 80]]);   // "dal più vecchio" avrebbe dato [[1, 30], [2, 50]]
  });
  it('BUCO: dal "+" › Pagamento si può segnare più di quanto il cliente deve (500 € su 80) senza che l’app dica niente', () => {
    // Giusto: come nella scheda ("È più di quanto deve (80 €)"), o almeno una domanda. 04-nuove-spese-note-pagamenti.js:230-238
    imposta([lav({ id: 1, fatto: true, prezzo: 80 })]);
    run(`campo('np-cliente', 'rossi'); campo('np-importo', '500'); campo('np-errore', ''); campo('np-pop', ''); salvaNuovoPagamento()`);
    expect(run(`[pagamenti.map(p => p.importo), conto('Rossi').inPiu, _campi['np-errore'].textContent]`)).toEqual([[500], 420, '']);
    // la scheda invece lo ferma:
    imposta([lav({ id: 1, fatto: true, prezzo: 80 })]);
    run(`schedaNome = 'Rossi'; campo('s-importo', '500'); campo('s-errore', ''); pagaPer = null; pagaParte()`);
    expect(run(`[pagamenti.length, _campi['s-errore'].textContent]`)).toEqual([0, 'È più di quanto deve (80 €)']);
  });
  it('a posto: acconto, saldo e centesimi (0,10 + 0,20 + 30,20 = 30,50 esatti); "Pagato tutto" azzera senza resti', () => {
    imposta([lav({ id: 1, fatto: true, prezzo: 0.1, data: '2026-05-01' }), lav({ id: 2, fatto: true, prezzo: 0.2, data: '2026-05-02' }), lav({ id: 3, fatto: true, prezzo: 30.2, data: '2026-05-03' })]);
    expect(run(`[conto('Rossi').dovuto, euro(conto('Rossi').dovuto)]`)).toEqual([30.5, '30,50 €']);
    run(`registraPagamento('Rossi', 10.25, null, 'acconto')`);
    expect(run(`conto('Rossi').daPagare.map(l => [l.id, l.resta])`)).toEqual([[3, 20.25]]);   // a mano: 10,25 − 0,10 − 0,20 = 9,95 sul terzo; 30,20 − 9,95 = 20,25
    run(`registraPagamento('Rossi', conto('Rossi').dovuto)`);
    expect(run(`[conto('Rossi').dovuto, conto('Rossi').inPiu, conto('Rossi').saldati.length]`)).toEqual([0, 0, 3]);
  });
  it('a posto: un acconto per un lavoro ancora da fare resta da parte per quel lavoro; un pagamento per un lavoro preciso che avanza copre gli altri dal più vecchio', () => {
    imposta([lav({ id: 1, fatto: true, prezzo: 100, data: '2026-03-01' }), lav({ id: 2, fatto: true, prezzo: 60, data: '2026-04-01' }), lav({ id: 3, prezzo: 200, data: '2099-01-01' })]);
    run(`registraPagamento('Rossi', 50, 3)`);
    expect(run(`[conto('Rossi').dovuto, conto('Rossi').acconti[3]]`)).toEqual([160, 50]);
    run(`registraPagamento('Rossi', 90, 2)`);   // 60 al lavoro 2, i 30 che avanzano al lavoro 1
    expect(run(`conto('Rossi').daPagare.map(l => [l.id, l.resta])`)).toEqual([[1, 70]]);
    run(`pagamenti.splice(pagamenti.length - 1, 1)`);   // elimina pagamento (cestino): si torna a prima
    expect(run(`conto('Rossi').dovuto`)).toBe(160);
    expect(run(`registraPagamento('Rossi', -5), registraPagamento('Rossi', 0), registraPagamento('Rossi', 'abc'), pagamenti.length`)).toBe(1);   // cifre senza senso non entrano
  });
});

// ============================================================ ELIMINA CLIENTE
describe('elimina cliente', () => {
  it('a posto: con lavori pagati, a metà, mai pagati e un acconto su un lavoro futuro: l’incassato nei Conti non cambia e il numero cresce (#1, #2)', async () => {
    imposta([lav({ id: 1, fatto: true, prezzo: 100, data: 'A', costi: { generale: 30 } }), lav({ id: 2, fatto: true, prezzo: 60, data: 'B', costi: { generale: 10 } }), lav({ id: 3, prezzo: 200, data: 'C' }),
      lav({ id: 4, nome: 'Bianchi', fatto: true, prezzo: 40, data: 'A' })]);
    run(`lavori[0].data = tra(-40); lavori[1].data = tra(-35); lavori[2].data = tra(20); lavori[3].data = tra(-40);
      pagamenti.push({ nome: 'Rossi', importo: 100, data: tra(-38) }, { nome: 'Rossi', importo: 20, data: tra(-30), lavoro: 2 }, { nome: 'Rossi', importo: 50, data: tra(-5), lavoro: 3 }, { nome: 'Bianchi', importo: 40, data: tra(-39) });
      schedaNome = 'Rossi'; chiediConferma = async () => true; chiudiScheda = () => {};`);
    const conti = () => run(`(() => { const k = contiDi(tra(-365), tra(0)); return [k.ricavi, k.costi, k.incassato]; })()`);
    expect(conti()).toEqual([200, 40, 210]);
    await run('eliminaCliente()');
    // a mano: restano 100 (pagato) + 20 (la parte pagata del lavoro da 60) + 40 di Bianchi = 160; incassato sempre 210
    expect(conti()).toEqual([160, 40, 210]);
    expect(run(`lavori.filter(l => l.eliminato).map(l => [l.nome, l.id, l.prezzo])`)).toEqual([['Cliente eliminato #1', 1, 100], ['Cliente eliminato #1', 2, 20]]);
    expect(run(`[conto('Cliente eliminato #1').dovuto, clientiConosciuti().map(c => c.nome), nomiClienti(), chiDeveSoldi()]`)).toEqual([0, ['Bianchi'], ['Bianchi'], []]);
    run(`schedaNome = 'Bianchi'`); await run('eliminaCliente()');
    expect(run(`[...new Set(pagamenti.map(p => p.nome))]`)).toEqual(['Cliente eliminato #1', 'Cliente eliminato #2']);
    expect(conti()).toEqual([160, 40, 210]);
    // Annulla dell'ultima eliminazione: Bianchi torna com'era
    run('_annulla()');
    expect(run(`[clientiConosciuti().map(c => c.nome), conto('Bianchi').saldati.length, nomeClienteEliminato()]`)).toEqual([['Bianchi'], 1, 'Cliente eliminato #2']);
  });
  it('a posto: un cliente nuovo con lo stesso nome di uno eliminato parte da zero (non si riattacca a lavori e pagamenti vecchi)', async () => {
    imposta([lav({ id: 1, fatto: true })]);
    run(`pagamenti.push({ nome: 'Rossi', importo: 50, data: '2026-05-12' }); extra['Rossi'] = { tel: '333', note: 'x', registrato: true }; schedaNome = 'Rossi'; chiudiScheda = () => {};`);
    await run('eliminaCliente()');
    run(`prendiExtra('Rossi').registrato = true`);
    expect(run(`[conto('Rossi').fatti.length, conto('Rossi').ricevuti.length, datiCliente('Rossi').tel, datiCliente('Rossi').note]`)).toEqual([0, 0, '', '']);
  });
});

// ============================================================ PER INIZIARE
describe('Per iniziare (clienti dalla rubrica, "Ti devono")', () => {
  const vcf = nomi => nomi.map((n, i) => `BEGIN:VCARD\nFN:${n}\nTEL;CELL:333 000${i}\nEND:VCARD\n`).join('');
  it('BUCO: importando i contatti, "Rossi" finisce dentro "Mario Rossi" e "Luca" dentro "Luca Neri": spariscono, e l’avviso conta "Presi 4 clienti" quando sono 2', () => {
    // Giusto: nell'importazione vale solo il nome uguale (anche girato o con maiuscole diverse); un nome più corto è un'altra persona.
    // E il conteggio deve dire quanti ne sono entrati davvero. 09b-per-iniziare.js:20-27 (trovaCliente accetta anche "una parola in comune").
    run(`apriInizio = () => {}; disegnaInizio = () => {}; presiRubrica = []; importaContatti(${JSON.stringify(vcf(['Mario Rossi', 'Rossi', 'Luca Neri', 'Luca']))})`);
    expect(run('_detto[_detto.length - 1]')).toBe('Presi 4 clienti');
    expect(run('clientiConosciuti().map(c => c.nome)')).toEqual(['Mario Rossi', 'Luca Neri']);
    expect(run(`JSON.stringify(extra)`)).not.toContain('333 0001');   // il numero di "Rossi" non è finito da nessuna parte
  });
  it('BUCO: lo stesso file con i nomi in un altro ordine dà un risultato diverso (prima "Luca", poi "Luca Neri": entrano tutti e due)', () => {
    run(`apriInizio = () => {}; disegnaInizio = () => {}; presiRubrica = []; importaContatti(${JSON.stringify(vcf(['Luca', 'Luca Neri']))})`);
    expect(run('clientiConosciuti().map(c => c.nome)')).toEqual(['Luca', 'Luca Neri']);
  });
  it('BUCO: nel passo "Ti devono" una cifra scritta male ("50,", "100 euro", "-50") viene saltata in silenzio: l’avviso parla solo di quelle entrate', () => {
    // Giusto: dire quale cliente ha una cifra che non si legge, prima di chiudere. 09b-per-iniziare.js:219-235
    run(`for (const n of ['A', 'B', 'C', 'D', 'E']) prendiExtra(n + ' Cliente').registrato = true;
      daIncassare = { 'A Cliente': { importo: '1.200', da: 'mesi' }, 'B Cliente': { importo: '30,50', da: 'poco' }, 'C Cliente': { importo: '50,', da: 'poco' }, 'D Cliente': { importo: '100 euro', da: 'poco' }, 'E Cliente': { importo: '-50', da: 'tanto' } };`);
    expect(run('salvaIncassiInizio()')).toBe(2);
    expect(run('lavori.map(l => [l.nome, l.prezzo, l.iniziale, l.fatto])')).toEqual([['A Cliente', 1200, true, true], ['B Cliente', 30.5, true, true]]);   // "1.200" = milleduecento: giusto
  });
  it('a posto: un contatto già cliente (anche "rossi mario") non crea un doppione e non gli cambia il numero; in prova oltre i 25 i nuovi restano fuori', () => {
    imposta([lav({ id: 1, nome: 'Mario Rossi' })]);
    run(`extra['Mario Rossi'] = { tel: '340 1', registrato: true }; apriInizio = () => {}; disegnaInizio = () => {}; presiRubrica = []; importaContatti(${JSON.stringify(vcf(['rossi mario', 'MARIO ROSSI']))})`);
    expect(run(`[clientiConosciuti().length, extra['Mario Rossi'].tel]`)).toEqual([1, '340 1']);
    run(`_pianoFinto = 'prova'; presiRubrica = []; importaContatti(${JSON.stringify(vcf(Array.from({ length: 40 }, (_, i) => 'Contatto Numero' + i)))})`);
    expect(run('clientiConosciuti().length')).toBe(run('limitiGratis().clienti'));
  });
});
