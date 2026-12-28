// (28/12) I sei punti "da sistemare presto" della revisione del 24/12 (documenti/revisione-24-12/RAPPORTO.md, sezione B).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'fs';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: '2099-03-10', ora: '', dove: '', cosa: 'Taglio erba', fatto: false, prezzo: 50, memo: '', tipo: 'Privato', durata: 2, ...campi });
const imposta = (l = []) => run(`lavori.length = 0; lavori.push(...${JSON.stringify(l)}); pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0;`);
beforeEach(() => imposta());

describe('una seconda serie non cancella la prima', () => {
  it('toglie solo i ripetuti dello stesso lavoro', () => {
    imposta([lav({ id: 1, ripetuto: true }), lav({ id: 2, ripetuto: true }), lav({ id: 3, ripetuto: true, cosa: 'Potatura' }), lav({ id: 4, ripetuto: true, fatto: true })]);
    run(`togliRipetuti('Rossi', 'taglio erba ')`);   // maiuscole e spazi non contano
    expect(run('lavori.map(l => l.id)')).toEqual([3, 4]);
  });
  it('una serie di potature lascia i tagli erba dove sono', () => {
    imposta([lav({ id: 1, ripetuto: true }), lav({ id: 2, ripetuto: true })]);
    run(`togliRipetuti('Rossi', 'Potatura')`);
    expect(run('lavori.length')).toBe(2);
  });
  it('senza dire il lavoro (rinominare un cliente) le toglie tutte, come prima', () => {
    imposta([lav({ id: 1, ripetuto: true }), lav({ id: 3, ripetuto: true, cosa: 'Potatura' }), lav({ id: 5 })]);
    run(`togliRipetuti('Rossi')`);
    expect(run('lavori.map(l => l.id)')).toEqual([5]);
  });
  it('il foglio e la voce passano il lavoro', () => {
    expect(fs.readFileSync('public/js/03c-calendario-del-foglio.js', 'utf8')).toContain('togliRipetuti(nome, nuovo.cosa)');
    expect(fs.readFileSync('public/js/03d-frase-dettata-e-conferme.js', 'utf8')).toContain('togliRipetuti(nome, nuovo.cosa)');
  });
});

describe('eliminare un cliente (28/12, il titolare: i soldi già presi restano nei Conti)', () => {
  const cliente = (pagato) => { imposta([lav({ id: 1, fatto: true, data: '2026-05-10' }), lav({ id: 2 }), lav({ id: 3, nome: 'Bianchi' })]); run(`pagamenti.push({ id: 'p1', nome: 'Rossi', importo: ${pagato}, data: '2026-05-12' }); schedaNome = 'Rossi'`); };
  const nomi = () => run('clientiConosciuti().map(c => c.nome)');
  it('ha pagato tutto: nessuna domanda; sparisce dai clienti, lavoro pagato e pagamento restano', () => {
    cliente(50);
    run(`var _chiesto = null; chiediConferma = async o => { _chiesto = o; return false; }; avvisa = () => {}; eliminaCliente()`);
    expect(run('_chiesto')).toBeNull();
    expect(nomi()).toEqual(['Bianchi']);
    expect(run(`lavori.filter(l => l.nome === 'Cliente eliminato #1').map(l => [l.id, l.prezzo, l.eliminato])`)).toEqual([[1, 50, true]]);
    expect(run('pagamenti.map(p => p.nome)')).toEqual(['Cliente eliminato #1']);
    expect(run(`lavori.some(l => l.nome === 'Rossi') || pagamenti.some(p => p.nome === 'Rossi')`)).toBe(false);
    expect(run(`conto('Cliente eliminato #1').dovuto`)).toBe(0);
  });
  it('i Conti del mese restano identici dopo l’eliminazione', () => {
    cliente(50);
    const soldi = () => run(`JSON.stringify(Object.entries(contiDi('2026-05-01', '2026-05-31')).filter(([k, v]) => typeof v === 'number' || v === null))`);
    const prima = soldi();
    run(`avvisa = () => {}; eliminaCliente()`);
    expect(soldi()).toBe(prima);
    expect(prima).toContain('"incassato",50');
  });
  it('deve ancora dei soldi: lo ricorda; con "Tienilo" non tocca niente', async () => {
    cliente(20);
    run(`var _chiesto = null; chiediConferma = async o => { _chiesto = o; return false; }`);
    await run('eliminaCliente()');
    expect(run('_chiesto.titolo')).toContain('ti deve ancora');
    expect(run('_chiesto.titolo')).toContain('30');
    expect(nomi()).toEqual(['Rossi', 'Bianchi']);
    expect(run('lavori.length')).toBe(3);
  });
  it('con "Elimina lo stesso": resta solo la parte pagata, e non deve più niente', async () => {
    cliente(20);
    run(`chiediConferma = async () => true; avvisa = () => {}`);
    await run('eliminaCliente()');
    expect(nomi()).toEqual(['Bianchi']);
    expect(run(`lavori.filter(l => l.nome === 'Cliente eliminato #1').map(l => [l.id, l.prezzo])`)).toEqual([[1, 20]]);
    expect(run('pagamenti.length')).toBe(1);
    expect(run(`conto('Cliente eliminato #1').dovuto`)).toBe(0);
  });
  it('il secondo eliminato è il 2; Annulla ridà il nome vero; un cliente nuovo con lo stesso nome parte da zero', async () => {
    cliente(50);
    run(`lavori.push(${JSON.stringify(lav({ id: 9, nome: 'Bianchi', fatto: true, data: '2026-05-11' }))}); pagamenti.push({ id: 'p2', nome: 'Bianchi', importo: 50, data: '2026-05-13' });
      var _annulla = null; avvisa = (t, o) => { _annulla = o && o.fai; }; eliminaCliente(); schedaNome = 'Bianchi'; eliminaCliente()`);
    expect(run('[...new Set(lavori.map(l => l.nome))]')).toEqual(['Cliente eliminato #1', 'Cliente eliminato #2']);
    run('_annulla()');
    expect(run(`lavori.filter(l => l.nome === 'Bianchi').length`)).toBe(2);
    expect(run(`pagamenti.find(p => p.id === 'p2').nome`)).toBe('Bianchi');
    run(`lavori.push(${JSON.stringify(lav({ id: 20, nome: 'Rossi' }))})`);
    expect(run(`conto('Rossi').saldati.length`)).toBe(0);
    expect(nomi()).toContain('Rossi');
    expect(nomi()).not.toContain('Cliente eliminato #1');
  });
  it('i dati della persona spariscono: telefono, indirizzo e note', () => {
    imposta([lav({ id: 1, fatto: true, data: '2026-05-10', dove: 'Via Roma 3, Udine', note: 'cancello verde' })]);
    run(`pagamenti.push({ id: 'p1', nome: 'Rossi', importo: 50, data: '2026-05-12' }); extra['Rossi'] = { tel: ['3331234567'], note: 'paga in contanti' }; schedaNome = 'Rossi'; avvisa = () => {}; eliminaCliente()`);
    expect(run(`extra['Rossi']`)).toBeUndefined();
    expect(run(`extra['Cliente eliminato #1']`)).toBeUndefined();
    expect(run('JSON.stringify([lavori, pagamenti])')).not.toMatch(/3331234567|Via Roma|cancello|Rossi/);
  });
  it('un cliente eliminato non si apre e non si cambia: né lui, né i suoi lavori, né i suoi pagamenti', () => {
    cliente(50);
    run(`avvisa = () => {}; eliminaCliente(); var _detto = []; avvisa = t => { _detto.push(t); }; schedaNome = null; lavoroAperto = null;
      apriScheda('Cliente eliminato #1'); apriModifica('Cliente eliminato #1'); apriFoglio(null, 'Cliente eliminato #1'); apriLavoro(1); apriPagamento(pagamenti[0])`);
    expect(run('_detto.length')).toBe(5);
    expect(run('_detto[0]')).toContain('cliente eliminato');
    expect(run('schedaNome')).toBeNull();
    expect(run('lavoroAperto')).toBeNull();
  });
  it('un lavoro mai pagato non resta; Annulla rimette tutto com’era', async () => {
    imposta([lav({ id: 1, fatto: true, data: '2026-05-10' }), lav({ id: 2 })]); run(`schedaNome = 'Rossi'; var _annulla = null; chiediConferma = async () => true; avvisa = (t, o) => { _annulla = o && o.fai; }`);
    await run('eliminaCliente()');
    expect(run('lavori.length')).toBe(0);
    run('_annulla()');
    expect(run('lavori.map(l => [l.id, l.prezzo, !!l.eliminato])')).toEqual([[1, 50, false], [2, 50, false]]);
    expect(nomi()).toEqual(['Rossi']);
  });
});

describe('modificare un preventivo', () => {
  it('tiene la data e il numero che aveva', () => {
    run(`preventivi.length = 0; preventivi.push({ id: 77, numero: '2026/004', data: '2026-02-03', clienteNome: 'Rossi', voci: [{ descrizione: 'Siepe', importo: 100 }], totale: 100, stato: 'inviato' });
      _prevEditId = 77; _prevBozzaCliente = 'Rossi'; _prevBozzaVoci = [{ descrizione: 'Siepe', importo: 120 }]; disegnaPreventivi = () => {}; salvaPrevBozza('bozza', false)`);
    expect(run('preventivi.length')).toBe(1);
    expect(run('preventivi[0].data')).toBe('2026-02-03');
    expect(run('preventivi[0].numero')).toBe('2026/004');
    expect(run('preventivi[0].voci[0].importo')).toBe(120);
  });
});

describe('due costi fissi nati insieme', () => {
  it('prendono numeri diversi, e "Pagata" sposta quello giusto', () => {
    run(`nuovaRicorrente({ nome: 'Telefono', importo: 25, frequenza: 'mensile', ogniMesi: 1, prossima: '2027-01-10' });
      nuovaRicorrente({ nome: 'Rata furgone', importo: 320, frequenza: 'mensile', ogniMesi: 1, prossima: '2027-01-10' })`);
    expect(run('speseRicorrenti[0].id !== speseRicorrenti[1].id')).toBe(true);
    run('avanzaRicorrente(speseRicorrenti[1].id)');
    expect(run('speseRicorrenti[0].prossima')).toBe('2027-01-10');
    expect(run('speseRicorrenti[1].prossima')).not.toBe('2027-01-10');
  });
  it('i doppioni già salvati vengono rinumerati all’apertura', () => {
    run(`speseRicorrenti.push({ id: '5', nome: 'Telefono', importo: 25, ogniMesi: 1, prossima: '2027-01-10' }, { id: '5', nome: 'Rata', importo: 320, ogniMesi: 1, prossima: '2027-01-10' }); riparaDati()`);
    expect(run('speseRicorrenti[0].id')).toBe('5');
    expect(run('speseRicorrenti[1].id')).not.toBe('5');
    expect(run('speseRicorrenti.length')).toBe(2);
  });
});

describe('notifiche ad app chiusa', () => {
  it('accetta anche quelle dei prossimi 90 secondi (orologio del telefono un po’ indietro)', () => {
    expect(fs.readFileSync('public/sw-notifiche.js', 'utf8')).toContain('n.quando > adesso + 90000');
  });
});

describe('la striscia rossa "non riesco a salvare"', () => {
  // L'archivio vero, con un database finto in cui la riga "lavori" non entra (telefono pieno)
  const archivio = async () => {
    const esiti = []; let pieno = true;
    class Dexie { version() { return { stores() {} }; } async open() {}
      stato = { bulkPut: righe => righe.some(r => r.chiave === 'lavori') && pieno ? Promise.reject(new Error('pieno')) : Promise.resolve() }; }
    const codice = fs.readFileSync('public/js/dati/00-archivio.js', 'utf8');
    const A = new Function('Dexie', 'document', 'navigator', 'location', 'addEventListener', 'BroadcastChannel', 'console', codice + '\nreturn ARCHIVIO;')(Dexie, { addEventListener() {} }, {}, {}, () => {}, undefined, { warn() {} });
    await A.apri(); A.segnaPronto && A.segnaPronto(); A.seNonSalva(e => esiti.push(e ? 'ERRORE' : 'ok'));
    return { A, esiti, libera: () => { pieno = false; } };
  };
  const giro = () => new Promise(r => setTimeout(r, 5));
  it('una riga piccola che riesce non toglie la striscia se i lavori non sono entrati', async () => {
    const { A, esiti } = await archivio();
    A.scrivi([{ chiave: 'lavori', valore: '[1]' }]); await giro();
    A.scrivi([{ chiave: 'noteRapide', valore: '["a"]' }]); await giro();
    expect(esiti).toEqual(['ERRORE']);
  });
  it('si toglie quando anche i lavori sono salvati', async () => {
    const { A, esiti, libera } = await archivio();
    A.scrivi([{ chiave: 'lavori', valore: '[1]' }]); await giro();
    libera();
    A.scrivi([{ chiave: 'lavori', valore: '[1]' }]); await giro();
    expect(esiti).toEqual(['ERRORE', 'ok']);
  });
});
