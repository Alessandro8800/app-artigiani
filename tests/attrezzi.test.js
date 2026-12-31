// Assistente con gli attrezzi (7/12, passo 1): l'AI è finta (un copione di risposte), così si prova il giro
// "chiede → attrezzo → risultato → chiede" senza internet e senza costi.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

const lav = (o = {}) => ({ id: 1, nome: 'Rossi Mario', data: run('tra(1)'), fatto: false, prezzo: 80, cosa: 'Taglio prato', durata: 2, ...o });
const usa = (id, name, input) => ({ type: 'tool_use', id, name, input });
const passo = (...blocchi) => ({ stop_reason: 'tool_use', content: blocchi });
const fine = testo => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: testo }] });
// Prepara il copione e fa il giro; restituisce l'esito e i messaggi visti dall'AI a ogni chiamata
async function giro(frase, copione, sceltaFinta) {
  run(`var _copione = ${JSON.stringify(copione)}; var _visti = [];
    chiamaClaudeMessaggi = async b => { _visti.push(JSON.parse(JSON.stringify(b.messages))); return _copione.shift() || ${JSON.stringify(fine('basta'))}; };
    chiediSceltaTra = async d => { _domanda = d; return ${JSON.stringify(sceltaFinta ?? null)}; }; var _domanda = null;
    var _esito = null; assistenteConAttrezzi(${JSON.stringify(frase)}).then(x => { _esito = x; });`);
  for (let i = 0; i < 30 && !run('_esito'); i++) await new Promise(r => setTimeout(r, 0));
  return { esito: run('_esito'), visti: run('_visti'), domanda: run('_domanda') };
}

beforeEach(() => {
  run(`lavori.length = 0; for (const k of Object.keys(extra)) delete extra[k]; pagamenti.length = 0; spese.length = 0;`);
  run(`lavori.push(${JSON.stringify(lav())}, ${JSON.stringify(lav({ id: 2, nome: 'Verdi', cosa: 'Siepe', data: run('tra(0)') }))})`);
});

describe('gli attrezzi come li vede l\'API', () => {
  it('nomi validi, descrizione e schema per ognuno', () => {
    const t = run('ATTREZZI_API');
    expect(t.length).toBeGreaterThan(10);
    for (const a of t) {
      expect(a.name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
      expect(a.description.length).toBeGreaterThan(10);
      expect(a.input_schema.type).toBe('object');
    }
  });
});

describe('il giro con l\'AI finta', () => {
  it('"metti Rossi blu": cerca il cliente, cambia il colore, e Annulla lo rimette com\'era', async () => {
    const { esito, visti } = await giro('metti Rossi blu', [
      passo(usa('a', 'cerca_cliente', { nome: 'Rossi' })),
      passo(usa('b', 'colore_cliente', { nome: 'Rossi Mario', colore: 'blu' })),
      fine('Rossi Mario ora è blu.'),
    ]);
    expect(run(`extra['Rossi Mario'].colore`)).toBe('#3b82c4');
    expect(esito.fatti).toEqual(['Rossi Mario: blu']);
    expect(visti.length).toBe(2);   // dopo aver FATTO non richiama l'AI: l'avviso lo scrive l'app
    // al secondo giro l'AI ha letto il risultato della ricerca, con il nome vero
    const risultato = visti[1].at(-1).content[0];
    expect(risultato.type).toBe('tool_result');
    expect(risultato.content).toContain('Rossi Mario');
    run(`_esito.annulla.forEach(f => f())`);
    expect(run(`extra['Rossi Mario'].colore`)).toBe('');
  });

  it('due Rossi: chiede quale e usa quello scelto', async () => {
    run(`lavori.push(${JSON.stringify(lav({ id: 3, nome: 'Rossi Anna' }))})`);
    const { domanda } = await giro('metti Rossi rosa', [
      passo(usa('a', 'cerca_cliente', { nome: 'Rossi' })),
      passo(usa('b', 'chiedi_quale', { domanda: 'Quale Rossi?', scelte: [{ testo: 'Rossi Mario', valore: 'Rossi Mario' }, { testo: 'Rossi Anna', valore: 'Rossi Anna' }] })),
      passo(usa('c', 'colore_cliente', { nome: 'Rossi Anna', colore: 'rosa' })),
      fine('Fatto.'),
    ], 'Rossi Anna');
    expect(domanda.titolo).toBe('Quale Rossi?');
    expect(run(`extra['Rossi Anna'].colore`)).toBe('#e05591');
    expect(run(`extra['Rossi Mario']?.colore || ''`)).toBe('');
  });

  it('cerca_cliente trova tutti e due i Rossi', () => {
    run(`lavori.push(${JSON.stringify(lav({ id: 3, nome: 'Rossi Anna' }))})`);
    expect(run(`ATTREZZI.find(a => a.nome === 'cerca_cliente').fai({ nome: 'rossi' }).trovati.map(c => c.nome)`)).toEqual(['Rossi Mario', 'Rossi Anna']);
  });

  it('"ho finito dai Verdi": guarda i lavori di oggi e segna fatto quello giusto', async () => {
    const { esito, visti } = await giro('ho finito dai Verdi', [
      passo(usa('a', 'lavori_del_giorno', { giorno: 'oggi' })),
      passo(usa('b', 'segna_fatto', { id_lavoro: '2', fatto: true })),
      fine('Verdi: fatto.'),
    ]);
    expect(visti[1].at(-1).content[0].content).toContain('"id":2');
    expect(run(`lavoroDaId(2).fatto`)).toBe(true);
    expect(run(`lavoroDaId(1).fatto`)).toBe(false);
    expect(esito.fatti).toEqual(['Verdi: fatto']);
  });

  it('cambia prezzo e ora; sposta a un altro giorno; Annulla rimette tutto', async () => {
    const prima = run(`({ ...lavoroDaId(1) })`);
    const { esito } = await giro('quello di Rossi di domani mettilo a 120 alle 8 e spostalo a dopodomani', [
      passo(usa('a', 'lavori_del_cliente', { nome: 'Rossi Mario' })),
      passo(usa('b', 'cambia_lavoro', { id_lavoro: '1', prezzo: 120, ora: '08:00' }), usa('c', 'sposta_lavoro', { id_lavoro: '1', giorno: 'dopodomani' })),
      fine('Fatto.'),
    ]);
    expect(run(`lavoroDaId(1).prezzo`)).toBe(120);
    expect(run(`lavoroDaId(1).ora`)).toBe('08:00');
    expect(run(`lavoroDaId(1).data`)).toBe(run('tra(2)'));
    expect(esito.fatti.length).toBe(2);
    run(`[..._esito.annulla].reverse().forEach(f => f())`);
    expect(run(`lavoroDaId(1).prezzo`)).toBe(prima.prezzo);
    expect(run(`lavoroDaId(1).data`)).toBe(prima.data);
    expect(run(`lavoroDaId(1).ora`)).toBeUndefined();
  });

  it('due attrezzi nello stesso passo: i risultati tornano insieme, in un solo messaggio', async () => {
    const { visti } = await giro('x', [
      passo(usa('a', 'lavori_del_giorno', { giorno: 'oggi' }), usa('b', 'lavori_del_giorno', { giorno: 'domani' })),
      fine('ok'),
    ]);
    const ultimo = visti[1].at(-1);
    expect(ultimo.role).toBe('user');
    expect(ultimo.content.map(c => c.tool_use_id)).toEqual(['a', 'b']);
  });

  it('un id sbagliato non rompe niente: l\'AI riceve l\'errore', async () => {
    const { visti } = await giro('segna fatto il lavoro 99', [passo(usa('a', 'segna_fatto', { id_lavoro: '99', fatto: true })), fine('Non l\'ho trovato.')]);
    const r = visti[1].at(-1).content[0];
    expect(r.is_error).toBe(true);
    expect(r.content).toContain('nessun lavoro con id 99');
  });

  it('lavoro nuovo e pagamento: fatti SUBITO, e Annulla toglie tutto', async () => {
    const nLav = run('lavori.length');
    const { esito, visti } = await giro('domani taglio prato dai Bianchi 100 euro, Rossi mi ha dato 50', [
      passo(usa('a', 'nuovo_lavoro', { nome: 'Bianchi', lavoro: 'taglio prato', data: 'domani', importo: 100 }), usa('b', 'pagamento', { nome: 'Rossi Mario', importo: 50 })),
      fine('non deve servire'),
    ]);
    expect(visti.length).toBe(1);
    expect(run('lavori.length')).toBe(nLav + 1);
    const nuovo = run('lavori.at(-1)');
    expect([nuovo.nome, nuovo.data, nuovo.prezzo, nuovo.cosa]).toEqual(['Bianchi', run('tra(1)'), 100, 'Taglio prato']);
    expect(run('pagamenti.length')).toBe(1);
    expect(run('pagamenti[0].lavoro')).toBe(1);   // Rossi non deve niente: è un acconto per il suo prossimo lavoro
    expect(esito.fatti[0]).toContain('Bianchi: taglio prato');
    expect(esito.fatti[1]).toContain('acconto');
    expect(esito.comePrima).toEqual([]);
    run(`[..._esito.annulla].reverse().forEach(f => f())`);
    expect(run('lavori.length')).toBe(nLav);
    expect(run('pagamenti.length')).toBe(0);
  });

  it('dati che mancano: niente indovinare, va in Da confermare con il motivo', async () => {
    const nLav = run('lavori.length');
    const { esito } = await giro('taglio prato dai Bianchi; Gialli mi ha dato 50; speso gasolio', [
      passo(usa('a', 'nuovo_lavoro', { nome: 'Bianchi', lavoro: 'taglio prato' }), usa('b', 'pagamento', { nome: 'Gialli', importo: 50 }), usa('c', 'costo', { testo: 'gasolio' })),
    ]);
    expect(run('lavori.length')).toBe(nLav);
    expect(run('pagamenti.length')).toBe(0);
    expect(esito.comePrima.map(o => o.tipo)).toEqual(['cliente', 'pagamento', 'costo']);
    expect(esito.inConferma).toEqual(['manca il giorno', 'non trovo Gialli tra i clienti', 'manca quanto hai speso']);
  });

  it('pagamento: cifra troppo alta o "meno 30" → Da confermare', async () => {
    run(`lavoroDaId(2).fatto = true; lavoroDaId(2).prezzo = 80`);   // Verdi deve 80
    const a = await giro('Verdi mi ha dato 800', [passo(usa('a', 'pagamento', { nome: 'Verdi', importo: 800 }))]);
    expect(a.esito.inConferma[0]).toContain('ti deve');
    const b = await giro('Verdi mi ha dato meno 30 euro', [passo(usa('a', 'pagamento', { nome: 'Verdi', importo: 30 }))]);
    expect(b.esito.inConferma).toEqual(['cifra da controllare']);
    const c = await giro('Verdi mi ha pagato', [passo(usa('a', 'pagamento', { nome: 'Verdi' }))]);
    expect(run('pagamenti.at(-1).importo')).toBe(80);   // senza cifra: tutto quello che deve
    expect(c.esito.fatti[0]).toContain('pagati');
  });

  it('spese: generale, per un cliente (nei costi del lavoro), fissa ogni mese', async () => {
    await giro('x', [passo(usa('a', 'costo', { importo: 60, testo: 'gasolio' }), usa('b', 'costo', { importo: 40, testo: 'concime', nome: 'Rossi Mario' }))]);
    expect(run('spese.at(-1).tipo')).toBe('gasolio');
    expect(run('lavoroDaId(1).costi.voci[0]')).toEqual({ tipo: 'Concime', importo: 40 });
    const n = run('speseRicorrenti.length');
    const { esito } = await giro('ogni mese pago 45 euro di assicurazione', [passo(usa('a', 'costo', { importo: 45, testo: 'assicurazione furgone' }))]);
    expect(run('speseRicorrenti.length')).toBe(n + 1);
    expect(run('speseRicorrenti.at(-1).frequenza')).toBe('mensile');
    run(`_esito.annulla.forEach(f => f())`);
    expect(run('speseRicorrenti.length')).toBe(n);
    expect(esito.fatti[0]).toContain('Costo fisso');
  });

  it('note: con un giorno è un promemoria nel calendario; per un cliente va nella sua scheda', async () => {
    await giro('x', [passo(usa('a', 'nota', { testo: 'chiamare il Belvedere', data: 'domani' }), usa('b', 'nota', { testo: 'il cancello ha il codice 12', nome: 'Rossi Mario', sottotipo: 'cliente' }))]);
    const memo = run('lavori.at(-1)');
    expect([memo.memo, memo.data, memo.nome]).toEqual([true, run('tra(1)'), 'Chiamare il Belvedere']);
    expect(run(`extra['Rossi Mario'].note`)).toContain('Il cancello ha il codice 12');
  });

  it('cancellare: chiede sempre prima; "no" non tocca niente', async () => {
    const n = run('lavori.length');
    const no = await giro('cancella il lavoro di Verdi', [passo(usa('a', 'cancella_lavoro', { id_lavoro: '2' }))], 'no');
    expect(no.domanda.titolo).toContain('Cancello Verdi');
    expect(run('lavori.length')).toBe(n);
    const si = await giro('cancella il lavoro di Verdi', [passo(usa('a', 'cancella_lavoro', { id_lavoro: '2' }))], 'si');
    expect(run('lavori.length')).toBe(n - 1);
    run(`_esito.annulla.forEach(f => f())`);
    expect(run('lavoroDaId(2).nome')).toBe('Verdi');
    expect(si.esito.fatti[0]).toContain('Eliminato');   // (1/1) la parola del vocabolario (prima "Cancellato")
  });

  it('chi deve soldi è già nel contesto (serve per i pagamenti)', () => {
    run(`lavoroDaId(2).fatto = true; lavoroDaId(2).prezzo = 80`);
    expect(run('contestoPerAI()')).toContain('CHI TI DEVE SOLDI: Verdi 80');
  });

  it('spostare a "martedì 12" quando il 12 non è martedì: non indovina, fa chiedere', () => {
    const NOMI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
    const detto = `${NOMI[run('daIso(tra(3)).getDay()')]} ${run('daIso(tra(4)).getDate()')}`;
    const r = run(`ATTREZZI.find(a => a.nome === 'sposta_lavoro').fai({ id_lavoro: '1', giorno: ${JSON.stringify(detto)} }, { fatti: [], annulla: [], fatte: [] })`);
    expect(r.errore).toContain('chiedi_quale');
    expect(run('lavoroDaId(1).data')).toBe(run('tra(1)'));
  });

  it('frase rimasta a metà (app chiusa): alla riapertura va in "Da controllare", non si perde', () => {
    // nell'ambiente finto localStorage non ricorda niente: qui per un momento sì
    run(`var _lsPrima = { ...localStorage }, _ls = {}; localStorage.getItem = k => _ls[k] ?? null; localStorage.setItem = (k, v) => { _ls[k] = String(v); }; localStorage.removeItem = k => { delete _ls[k]; };`);
    run(`segnaFraseInCorso('domani da Rossi 100 euro', true)`);
    expect(run('frasiInCorso().length')).toBe(1);
    const n = run('noteRapide.length');
    run('riprendiFrasiInSospeso()');
    expect(run('noteRapide.length')).toBe(n + 1);
    expect(run('noteRapide[0].titolo')).toContain('app chiusa');
    expect(run('frasiInCorso().length')).toBe(0);
    run(`Object.assign(localStorage, _lsPrima)`);
  });

  it('si ferma dopo GIRI_MASSIMI anche se l\'AI continua a chiedere attrezzi', async () => {
    const tanti = Array.from({ length: 10 }, (_, i) => passo(usa('x' + i, 'lavori_del_giorno', { giorno: 'oggi' })));
    const { visti } = await giro('x', tanti);
    expect(visti.length).toBe(run('GIRI_MASSIMI'));
  });

  it('lavori_del_giorno con un giorno passato ("lunedì" = quello appena passato)', () => {
    const NOMI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
    const g = NOMI[run(`daIso(tra(-3)).getDay()`)];
    expect(run(`ATTREZZI.find(a => a.nome === 'lavori_del_giorno').fai({ giorno: ${JSON.stringify(g)}, passato: true }).giorno`)).toBe(run('tra(-3)'));
  });

  it('è l\'unico assistente: quello vecchio non c\'è più', () => {
    expect(run(`typeof categorizzaVoceAI`)).toBe('undefined');
    expect(run(`typeof assistenteNuovoAcceso`)).toBe('undefined');
    expect(run(`typeof frasePerAssistenteNuovo`)).toBe('function');
  });

  it('velocità: con il contesto basta UNA chiamata per fare una cosa', async () => {
    const { esito, visti } = await giro('metti Rossi blu', [passo(usa('a', 'colore_cliente', { nome: 'Rossi Mario', colore: 'blu' })), fine('non deve servire')]);
    expect(visti.length).toBe(1);
    expect(esito.fatti).toEqual(['Rossi Mario: blu']);
  });

  it('velocità: dopo un errore richiama l\'AI per correggere', async () => {
    const { visti } = await giro('x', [passo(usa('a', 'segna_fatto', { id_lavoro: '99', fatto: true })), passo(usa('b', 'segna_fatto', { id_lavoro: '2', fatto: true })), fine('no')]);
    expect(visti.length).toBe(2);
    expect(run('lavoroDaId(2).fatto')).toBe(true);
  });

  it('il contesto dato all\'AI ha i clienti e i lavori vicini con il loro id', () => {
    const t = run('istruzioniAttrezzi()');
    expect(t).toContain('Rossi Mario');
    expect(t).toContain('id 2 | ' + run('tra(0)'));
    expect(t).toContain('Taglio prato');
  });

  // (21/12) La parte fissa (attrezzi + regole) è uguale per tutti e a ogni frase: solo così il servizio la tiene in memoria
  it('le istruzioni: regole fisse col segno della memoria, poi quello che cambia', async () => {
    const a = run(`sistemaAttrezzi('domani da Rossi')`), b = run(`sistemaAttrezzi('ieri da Derry')`);
    expect(a.length).toBe(2);
    expect(a[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(a[0].text).toBe(b[0].text);
    expect(a[0].text).not.toContain(run('tra(0)'));
    expect(a[0].text).not.toContain('Rossi Mario');
    expect(a[1].cache_control).toBeUndefined();
    expect(a[1].text).toContain(run('tra(0)'));
    run(`var _corpo2 = null; var _vera = chiamaClaudeMessaggi; chiamaClaudeMessaggi = async b => { _corpo2 = b; return { stop_reason: 'end_turn', content: [] }; };`);
    await run(`assistenteConAttrezzi('x')`);
    expect(run('Array.isArray(_corpo2.system) && _corpo2.system.length')).toBe(2);
    run('chiamaClaudeMessaggi = _vera');
  });

  it('chiede ad Haiku di non ragionare prima (più veloce)', async () => {
    run(`var _corpo = null; chiamaClaudeMessaggi = async b => { _corpo = b; return { stop_reason: 'end_turn', content: [] }; }; assistenteConAttrezzi('x');`);
    for (let i = 0; i < 10 && !run('_corpo'); i++) await new Promise(r => setTimeout(r, 0));
    expect(run('_corpo.thinking')).toEqual({ type: 'disabled' });
  });
});

describe('Annulla rimette i dati esattamente com\'erano', () => {
  it('spesa nei costi di un lavoro che non ne aveva: niente casella vuota rimasta', async () => {
    run(`lavori.length = 0; lavori.push(${JSON.stringify({ id: 1, nome: 'Rossi Mario', data: '2026-12-01', fatto: true, prezzo: 80, cosa: 'Taglio prato' })})`);
    const prima = run('JSON.stringify(lavori)');
    run(`var _g = { frase: 'x', fatti: [], annulla: [], fatte: [], comePrima: [], inConferma: [] }; ATTREZZI.find(a => a.nome === 'costo').fai({ importo: 40, testo: 'concime', nome: 'Rossi Mario' }, _g); _g.annulla.forEach(f => f());`);
    expect(run('JSON.stringify(lavori)')).toBe(prima);
  });
});

describe('(9/12) indirizzo e telefono del cliente detti a voce', () => {
  it('"ho sbagliato l\'indirizzo di Rossi, è via Roma 5": cambia su tutti i suoi lavori, e Annulla lo rimette', async () => {
    run(`lavori.push(${JSON.stringify(lav({ id: 3, data: run('tra(-10)'), fatto: true, dove: 'Via Vecchia 1' }))}); lavori[0].dove = 'Via Vecchia 1'; prendiExtra('Rossi Mario').dove = 'Via Vecchia 1';`);
    const { esito, visti } = await giro('ho sbagliato l\'indirizzo di Rossi, è via Roma 5', [passo(usa('a', 'cambia_cliente', { nome: 'Rossi Mario', indirizzo: 'via Roma 5' })), fine('non deve servire')]);
    expect(visti.length).toBe(1);
    expect(esito.fatti).toEqual(['Rossi Mario: Via Roma 5']);
    expect(run(`lavori.filter(l => l.nome === 'Rossi Mario').map(l => l.dove)`)).toEqual(['Via Roma 5', 'Via Roma 5']);
    expect(run(`datiCliente('Rossi Mario').dove`)).toBe('Via Roma 5');
    expect(run(`lavori.find(l => l.nome === 'Verdi').dove`)).toBeUndefined();   // gli altri clienti non si toccano
    run(`_esito.annulla.forEach(f => f())`);
    expect(run(`lavori.filter(l => l.nome === 'Rossi Mario').map(l => l.dove)`)).toEqual(['Via Vecchia 1', 'Via Vecchia 1']);
    expect(run(`prendiExtra('Rossi Mario').dove`)).toBe('Via Vecchia 1');
  });
  it('telefono: sostituisce, o si aggiunge se è "anche questo"; un numero troppo corto non si scrive', () => {
    const fai = inp => run(`(() => { var g = { frase: 'x', fatti: [], annulla: [], fatte: [], comePrima: [], inConferma: [] }; const r = ATTREZZI.find(a => a.nome === 'cambia_cliente').fai(${JSON.stringify(inp)}, g); return { r, g }; })()`);
    run(`prendiExtra('Rossi Mario').tel = '333 1111111'`);
    expect(fai({ nome: 'Rossi Mario', telefono: '347 222 3333' }).g.fatti).toEqual(['Rossi Mario: telefono 3472223333']);
    expect(run(`prendiExtra('Rossi Mario').tel`)).toBe('3472223333');
    fai({ nome: 'Rossi Mario', telefono: '0521 444555', aggiungi_telefono: true });
    expect(run(`prendiExtra('Rossi Mario').tel`)).toBe('3472223333\n0521444555');
    expect(fai({ nome: 'Rossi Mario', telefono: '12' }).r.errore).toMatch(/corto/);
    expect(fai({ nome: 'Nessuno', indirizzo: 'via X' }).r.errore).toMatch(/non trovato/);
  });
  it('le istruzioni dicono di usarlo invece di una nota', () => {
    expect(run('istruzioniAttrezzi()')).toMatch(/cambia_cliente, non una nota/);
  });
});

// (13/12) Con 789 contatti presi dalla rubrica "Derry Conegliano" era oltre i primi 300 della lista e l'assistente non lo vedeva
describe('tanti clienti dalla rubrica', () => {
  beforeEach(() => run(`for (let i = 0; i < 789; i++) extra['Contatto ' + i] = { registrato: true }; extra['Comune di Conegliano'] = { registrato: true };`));
  it('chi è nominato nella frase arriva sempre all\'assistente, anche oltre i 300', () => {
    run(`extra['Derry Conegliano'] = { registrato: true }`);
    expect(run(`contestoPerAI('domani da Derry Conegliano taglio erba')`)).toContain('Derry Conegliano');
    expect(run(`istruzioniAttrezzi('domani da Derry')`)).toContain('Derry Conegliano');
  });
  it('trova il cliente anche con "a" in mezzo o il paese tra parentesi', () => {
    run(`extra['Derry (Conegliano)'] = { registrato: true }`);
    for (const detto of ['Derry Conegliano', 'Derry', 'derry a Conegliano']) expect(run(`trovaCliente(${JSON.stringify(detto)})?.nome`)).toBe('Derry (Conegliano)');
  });
});

// (13/12) "Ricordami…" va sempre nelle Note, senza assistente; con un giorno anche il promemoria in calendario
describe('ricordami', () => {
  beforeEach(() => run(`noteRapide.length = 0`));
  it('senza giorno: solo la nota', () => {
    expect(run(`fraseRicordami('ricordami di comprare il filo')`)).toBe(true);
    expect(run('noteRapide[0].testo')).toBe('Comprare il filo');
    expect(run('lavori.filter(l => l.memo).length')).toBe(0);
  });
  it('con giorno e ora: nota e promemoria, anche se nomina un cliente; fatta la nota, fatto il promemoria', () => {
    run(`fraseRicordami('domani alle 9 ricordami di chiamare Rossi Mario')`);
    const m = run(`lavori.find(l => l.memo)`);
    expect(m.data).toBe(run('tra(1)')); expect(m.ora).toBe('09:00'); expect(m.nome).toBe('Chiamare Rossi Mario');
    expect(run('noteRapide[0].memoId')).toBe(m.id);
    run(`toggleNota(noteRapide[0].id)`);
    expect(run(`lavori.find(l => l.memo).fatto`)).toBe(true);
  });
  it('le altre frasi non le prende', () => {
    expect(run(`fraseRicordami('ricordati del lavoro di Rossi')`)).toBe(false);
    expect(run(`fraseRicordami('domani da Rossi siepe 80 euro')`)).toBe(false);
  });
});

// (13/12) Nota e promemoria di "ricordami" si seguono dalle due parti
describe('ricordami: nota e promemoria insieme', () => {
  beforeEach(() => run(`noteRapide.length = 0; fraseRicordami('domani ricordami di chiamare Verdi'); var _m = lavori.find(l => l.memo), _n = noteRapide[0];`));
  const visibili = () => run('noteRapide.filter(notaVisibile).length');
  it('promemoria fatto dal calendario → la nota sparisce; di nuovo da fare → torna', () => {
    expect(visibili()).toBe(1);
    run('lavoroAggiorna(_m, { fatto: true })'); expect(visibili()).toBe(0);
    run('lavoroAggiorna(_m, { fatto: false })'); expect(visibili()).toBe(1);
  });
  it('spunto la nota → promemoria fatto; Annulla → tutti e due di nuovo da fare', () => {
    run('toggleNota(_n.id)'); expect(run('_m.fatto')).toBe(true); expect(visibili()).toBe(0);
    run('lavoroSegnaFatto(_m, false)'); expect(visibili()).toBe(1);
  });
  it('promemoria eliminato → la nota sparisce', () => {
    run('lavoroRimuovi(_m)'); expect(visibili()).toBe(0);
  });
});

// (13/12) "Rossi dalle 13 alle 17": inizio e fine → ora e durata
describe('dalle … alle …', () => {
  it('cambia_lavoro con ora e ora_fine: ora 13:00, durata 4, fine 17:00', async () => {
    const { esito } = await giro('Rossi dalle 13 alle 17', [passo(usa('a', 'cambia_lavoro', { id_lavoro: '1', ora: '13:00', ora_fine: '17:00' })), fine('')]);
    expect(run('lavoroDaId(1).ora')).toBe('13:00');
    expect(run('lavoroDaId(1).durata')).toBe(4);
    expect(run('oraFineLavoro(lavoroDaId(1))')).toBe('17:00');
    expect(esito.fatti[0]).toContain('dalle 13:00 alle 17:00');
  });
});

// (13/12) "ricordami lunedi 21 di chiamare Luciano Marin": il 21, non il primo lunedì (era finito lunedì 14)
describe('giorno con il numero', () => {
  beforeEach(() => run(`noteRapide.length = 0`));
  it('"lunedì 21" (anche senza accento) vale il prossimo 21', () => {
    const atteso = run(`(() => { for (let k = 0; k < 62; k++) { const d = daIso(tra(k)); if (d.getDate() === 21) return tra(k); } })()`);
    expect(run(`parsaDataOra('lunedi 21').data`)).toBe(atteso);
    expect(run(`parsaDataOra('martedì 21 alle 8').data`)).toBe(atteso);
    run(`fraseRicordami('ricordami lunedi 21 di chiamare luciano marin per il preventivo')`);
    expect(run(`lavori.find(l => l.memo).data`)).toBe(atteso);
    expect(run('noteRapide[0].testo')).toMatch(/^Chiamare luciano marin per il preventivo \(/);
  });
  it('"lunedì alle 9" resta il prossimo lunedì', () => {
    expect(run(`daIso(parsaDataOra('lunedì alle 9').data).getDay()`)).toBe(1);
  });
});

// (13/12) Titoli delle note: cosa fare + con chi / che cosa
describe('titoli delle note', () => {
  it('azione e soggetto', () => {
    run(`extra['Luciano Marin'] = { registrato: true }`);
    const casi = { 'chiamare marisa': 'Chiamare Marisa', 'fare il preventivo a bianchi': 'Preventivo Bianchi', 'Chiamare luciano marin per il preventivo': 'Chiamare Luciano Marin · preventivo',
      'Comprare il filo del decespugliatore': 'Comprare filo · decespugliatore', 'Passare da Giorgio a prendere le chiavi': 'Passare Giorgio · chiavi', 'Bianchi vuole il preventivo': 'Preventivo Bianchi' };
    for (const [t, atteso] of Object.entries(casi)) expect(run(`generaTitoloAuto(${JSON.stringify(t)})`)).toBe(atteso);
  });
});

// (15/12) Indirizzi già usati: vengono proposti anche se la mappa non li conosce
describe('indirizzi già usati', () => {
  it('si trovano con l\'inizio delle parole, senza doppioni', () => {
    run(`extra['Alberto Cairoli Prova'] = { registrato: true, dove: 'Piazza Fratelli Cairoli, Vittorio Veneto' }; lavori.push({ id: 7001, nome: 'X', data: tra(0), dove: 'piazza fratelli cairoli, vittorio veneto' })`);
    expect(run(`indirizziUsati('Piazza Frat')`)).toEqual(['Piazza Fratelli Cairoli, Vittorio Veneto']);
    expect(run(`indirizziUsati('cairoli vitt')`)).toHaveLength(1);
    expect(run(`indirizziUsati('Via Roma')`)).toEqual([]);
  });
});

// (24/12) Parla è passivo: non risponde, né a voce né a testo. Restano le parole da dire (D ed E).
describe('Parla non risponde, e le parole da dire', () => {
  it('non ci sono più attrezzi per rispondere, né la voce', () => {
    const nomi = run('ATTREZZI.map(a => a.nome)');
    for (const n of ['soldi_cliente', 'conti_periodo', 'giorni_liberi', 'tasse_anno', 'spese_periodo']) expect(nomi).not.toContain(n);
    expect(run('typeof mostraRispostaAI + typeof fermaVoce + typeof voceRisposte')).toBe('undefinedundefinedundefined');
    expect(run('REGOLE_ATTREZZI')).toContain('non rispondi');
    expect(run('PAROLE_PARLA.map(g => g[0])')).not.toContain('Domande');
  });
  it('a una domanda non mostra quello che scrive l\'assistente: dice solo che non risponde', async () => {
    run(`var _avvisi = []; var _avvisaVera = avvisa; avvisa = t => _avvisi.push(t); var _dette = 0; speechSynthesis = { cancel() {}, getVoices: () => [], speak: () => _dette++ };
      chiamaClaudeMessaggi = async () => (${JSON.stringify(fine('Rossi ti deve 350 €'))}); var _finito = false; frasePerAssistenteNuovo('quanto mi deve Rossi?').then(() => { _finito = true; });`);
    for (let i = 0; i < 30 && !run('_finito'); i++) await new Promise(r => setTimeout(r, 0));
    expect(run('_avvisi')).toEqual(['Parla segna le cose, non risponde alle domande']);
    expect(run('_dette')).toBe(0);
    run(`_avvisi = []; _finito = false; frasePerAssistenteNuovo('bla bla').then(() => { _finito = true; });`);
    for (let i = 0; i < 30 && !run('_finito'); i++) await new Promise(r => setTimeout(r, 0));
    expect(run('_avvisi')).toEqual(['Non ho capito: riprova con altre parole.']);
    run('avvisa = _avvisaVera; speechSynthesis = undefined');
  });
  it('le parole da dire: ogni frase ha la sua parola forte, e l\'esempio cambia', () => {
    const frasi = run('PAROLE_PARLA.flatMap(g => g[1].map(f => f[0]))');
    expect(frasi.length).toBeGreaterThan(8);
    frasi.forEach(f => expect(f).toMatch(/\*\*.+\*\*/));
    expect(run('esempioParla()')).not.toBe(run('esempioParla()'));
    expect(run('esempioParla()')).toMatch(/^<em>Per esempio: «.*<b>.+<\/b>.*»<\/em>$/);
  });
});

// (21/12) Le cose nuove da dire a voce, scelte dal titolare
describe('le cose nuove a voce', () => {
  beforeEach(() => { run(`speseRicorrenti.length = 0; preventivi.length = 0; _giroPrima = null;`); });
  const attrezzo = (nome, input = {}) => run(`ATTREZZI.find(a => a.nome === ${JSON.stringify(nome)}).fai(${JSON.stringify(input)}, { frase: '', fatti: [], annulla: [], fatte: [], comePrima: [], inConferma: [], usi: [] })`);

  it('"ieri ho fatto la siepe da Rossi": lavoro di ieri già fatto, non in Conferme; Annulla lo toglie', async () => {
    const { esito } = await giro('ieri ho fatto la siepe da Rossi', [passo(usa('a', 'nuovo_lavoro', { nome: 'Rossi Mario', lavoro: 'Siepe', data: 'ieri', fatto: true, ore: 3 }))]);
    expect(esito.comePrima.length).toBe(0);
    expect(run(`lavori.filter(l => l.nome === 'Rossi Mario' && l.data === tra(-1) && l.fatto && l.durata === 3).length`)).toBe(1);
    expect(esito.fatti[0]).toContain('fatto');
    run('_esito.annulla.forEach(f => f())');
    expect(run(`lavori.filter(l => l.data === tra(-1)).length`)).toBe(0);
  });
  it('un lavoro passato detto senza "fatto" resta in Conferme, come prima', async () => {
    const { esito } = await giro('x', [passo(usa('a', 'nuovo_lavoro', { nome: 'Rossi Mario', lavoro: 'Siepe', data: run('tra(-2)') }))]);
    expect(esito.inConferma.length).toBe(1);
  });
  it('lavoro di più giorni: un lavoro solo con tutti i giorni', async () => {
    const g = [run('tra(3)'), run('tra(2)'), run('tra(4)')];
    await giro('x', [passo(usa('a', 'nuovo_lavoro', { nome: 'Verdi', lavoro: 'Siepe grande', giorni: g }))]);
    const l = run(`lavori.find(l => l.cosa && l.date)`);
    expect(l.data).toBe(run('tra(2)'));
    expect(l.date).toEqual([run('tra(2)'), run('tra(3)'), run('tra(4)')]);
    expect(l.durata).toBe(run('oreGiornata') * 3);
  });
  it('più giorni detti per nome restano in fila ("lunedì martedì e mercoledì" detto di lunedì)', async () => {
    const nomi = run('[0, 1, 2].map(i => GIORNI_SETTIMANA[(new Date().getDay() + i) % 7])');
    await giro('x', [passo(usa('a', 'nuovo_lavoro', { nome: 'Verdi', lavoro: 'Siepe grande', giorni: nomi }))]);
    const d = run(`lavori.find(l => l.date).date`);
    expect(d.length).toBe(3);
    expect(run(`(daIso('${d[1]}') - daIso('${d[0]}')) / 86400000`)).toBe(1);
    expect(run(`(daIso('${d[2]}') - daIso('${d[1]}')) / 86400000`)).toBe(1);
  });
  it('"mi ha pagato ieri": il pagamento prende il giorno detto', async () => {
    run(`Object.assign(lavori[0], { fatto: true, data: tra(-3) })`);
    const { esito } = await giro('Rossi mi ha pagato ieri 80 euro', [passo(usa('a', 'pagamento', { nome: 'Rossi Mario', importo: 80, data: 'ieri' }))]);
    expect(run('pagamenti.length')).toBe(1);
    expect(run('pagamenti[0].data')).toBe(run('tra(-1)'));
    expect(esito.fatti[0]).toContain('ieri');
  });
  it('la spesa va nella sua categoria e quello che ha detto resta come nome', async () => {
    await giro('ho speso 50 euro di benzina', [passo(usa('a', 'costo', { importo: 50, testo: 'benzina', categoria: 'Carburante' }))]);
    expect(run('spese[0]')).toMatchObject({ tipo: 'Carburante', importo: 50 });
    expect(run('spese[0].nota')).toMatch(/benzina/i);
  });
  it('"ho pagato l\'assicurazione": come il tasto Pagata, e Annulla rimette la scadenza', async () => {
    run(`speseRicorrenti.push({ id: 'x1', nome: 'Assicurazione furgone', importo: 120, frequenza: 'mensile', ogniMesi: 1, prossima: tra(5), categoria: 'Mezzi' })`);
    expect(run(`contestoPerAI('')`)).toContain('COSTI FISSI: Assicurazione furgone');
    const { esito } = await giro('ho pagato l\'assicurazione', [passo(usa('a', 'costo_fisso_pagato', { nome: 'assicurazione' }))]);
    expect(run('spese[0]')).toMatchObject({ tipo: 'Mezzi', importo: 120, fisso: 'x1', data: run('tra(5)') });
    expect(run('speseRicorrenti[0].prossima > tra(5)')).toBe(true);
    expect(esito.fatti[0]).toContain('pagata');
    run('_esito.annulla.forEach(f => f())');
    expect(run('spese.length')).toBe(0);
    expect(run('speseRicorrenti[0].prossima')).toBe(run('tra(5)'));
  });
  it('cliente nuovo senza lavoro; se c\'è già lo dice', async () => {
    await giro('x', [passo(usa('a', 'nuovo_cliente', { nome: 'mario bianchi', telefono: '333 123 4567' }))]);
    expect(run(`extra['Mario Bianchi']`)).toMatchObject({ registrato: true, tel: '3331234567' });
    expect(attrezzo('nuovo_cliente', { nome: 'Rossi Mario' }).errore).toContain('c\'è già');
  });
  it('"chiama Rossi": prepara il tasto Chiama; senza numero lo dice', async () => {
    expect(attrezzo('apri_contatto', { nome: 'Rossi Mario', azione: 'chiama' }).errore).toContain('telefono');
    run(`prendiExtra('Rossi Mario').tel = '333 1234567'`);
    const { esito } = await giro('chiama Rossi', [passo(usa('a', 'apri_contatto', { nome: 'Rossi Mario', azione: 'chiama' }))]);
    expect(esito.apri).toMatchObject({ etichetta: 'Chiama', link: 'tel:3331234567' });
  });
  it('"portami da Rossi": prepara il tasto con la strada', async () => {
    run(`lavori[0].dove = 'Via Roma 5'`);
    const { esito } = await giro('portami da Rossi', [passo(usa('a', 'apri_contatto', { nome: 'Rossi Mario', azione: 'portami' }))]);
    expect(esito.apri.etichetta).toBe('Portami lì');
    expect(esito.apri.link).toContain('google.com/maps');
  });
  it('preventivo con IVA accettato a voce: il lavoro prende il totale vero, quello scritto sul foglio (28/12)', async () => {
    run(`preventivi.push({ id: 9, clienteNome: 'Verdi', totale: 1000, iva: 22, regime: 'ordinario', data: tra(-2), stato: 'inviato', voci: [{ descrizione: 'Siepe nuova', importo: 1000 }] })`);
    const vero = run('arrotonda(totPrev(preventivi[0]))');
    expect(vero).toBeGreaterThan(1000);
    expect(run(`contestoPerAI('')`)).toContain('Verdi ' + run('euro(' + vero + ')'));
    await giro('x', [passo(usa('a', 'preventivo_risposta', { nome: 'Verdi', esito: 'accettato', data: run('tra(3)') }))]);
    expect(run(`lavori.find(l => l.data === tra(3)).prezzo`)).toBe(vero);
  });
  it('preventivo accettato con il giorno: segna la risposta e crea il lavoro; Annulla toglie tutto', async () => {
    run(`preventivi.push({ id: 9, clienteNome: 'Verdi', totale: 500, data: tra(-2), stato: 'inviato', voci: [{ descrizione: 'Siepe nuova', importo: 500 }] })`);
    expect(run(`contestoPerAI('')`)).toContain('PREVENTIVI IN ATTESA: Verdi');
    await giro('x', [passo(usa('a', 'preventivo_risposta', { nome: 'Verdi', esito: 'accettato', data: run('tra(3)') }))]);
    expect(run('preventivi[0].esito')).toBe('accettato');
    expect(run(`lavori.find(l => l.data === tra(3))`)).toMatchObject({ nome: 'Verdi', prezzo: 500, cosa: 'Siepe nuova' });
    run('_esito.annulla.forEach(f => f())');
    expect(run('preventivi[0].esito')).toBeUndefined();
    expect(run(`lavori.filter(l => l.data === tra(3)).length`)).toBe(0);
  });
  it('ricorda la frase prima per 5 minuti, e Annulla... la lascia solo se non annulli', async () => {
    expect(run('primaPerAI()')).toBe('');
    await giro('sposta Rossi a venerdì', [passo(usa('a', 'sposta_lavoro', { id_lavoro: '1', giorno: run('tra(3)') }))]);
    const t = run(`datiPerAttrezzi('anzi sabato')`);
    expect(t).toContain('PRIMA (un attimo fa) ha detto: «sposta Rossi a venerdì»');
    expect(t).toContain('sposta_lavoro {"id_lavoro":"1"');
    expect(run(`sistemaAttrezzi('x')[0].text`)).not.toContain('PRIMA (');
    run('_giroPrima.quando -= 6 * 60000');
    expect(run('primaPerAI()')).toBe('');
  });
  it('"domani da Rossi con Marco": il collaboratore entra nei Costi col suo prezzo; chi non c\'è lo dice', async () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Marco Neri', tipo: 'ore', tariffa: 20 }); conAltri = true;`);
    expect(run(`contestoPerAI('')`)).toContain('CHI LAVORA CON LUI: Marco Neri');
    const { esito } = await giro('x', [passo(usa('a', 'cambia_lavoro', { id_lavoro: '1', con: ['Marco', 'Gino'] }))]);
    expect(run(`lavori[0].costi.voci.find(v => v.tipo === 'Personale')`)).toMatchObject({ chi: 'Marco Neri', tariffa: 20 });
    expect(esito.fatti[0]).toContain('con Marco Neri');
    expect(esito.fatti[0]).toContain('non trovo Gino');
    run('_esito.annulla.forEach(f => f())');
    expect(run(`!lavori[0].costi || !lavori[0].costi.voci.length`)).toBe(true);
    run('DIPENDENTI.length = 0; conAltri = null;');
  });
  it('ogni attrezzo nuovo ha la sua frase nelle parole da dire', () => {
    const frasi = run('PAROLE_PARLA.flatMap(g => g[1].map(f => f[0])).join(" | ")');
    for (const p of ['Ieri ho fatto', 'con', 'mi ha pagato ieri', 'Ho pagato', 'Chiama', 'Portami da', 'Nuovo cliente', 'ha accettato']) expect(frasi).toContain('**' + p);
  });
});
