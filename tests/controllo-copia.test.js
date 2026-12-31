// CONTROLLO GENERALE del 31/12/2026 — zona "copia": salvataggio, copia dei dati (file), copia online, dati vecchi, aggiornamento.
// Qui non si corregge niente: si dimostra.
//   BUCO:     il test PASSA finché il difetto c'è (asserisce il comportamento sbagliato di oggi; il commento dice quello giusto).
//   a posto:  dimostra che una cosa tiene.
// I dettagli, in parole semplici, sono nella nota "copia.md" del controllo. Le prove nel browser vero (due schede, chiusura
// subito dopo il tocco, telefono pieno, 5.000 lavori) sono state fatte con Playwright e sono raccontate nella nota.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { run, avviaAmbiente } from './ambiente.js';
import server from '../server/src/index.js';
import { fintoD1 } from '../server/test/finto-d1.js';

// ---------- un database finto, in memoria, al posto di Dexie (si può rompere a comando: _guasto) ----------
const DEXIE_FINTO = `
  var _tab = new Map(), _guasto = null, _guastoScrivi = null, _scritture = 0;
  Dexie = class {
    constructor() {
      const copia = r => ({ chiave: r.chiave, valore: r.valore });
      this.stato = {
        bulkPut: async righe => { if (_guasto || _guastoScrivi) throw _guasto || _guastoScrivi; _scritture++; for (const r of righe) _tab.set(r.chiave, copia(r)); },
        bulkGet: async chiavi => { if (_guasto) throw _guasto; return chiavi.map(k => _tab.get(k)); },
        toArray: async () => { if (_guasto) throw _guasto; return [..._tab.values()].map(copia); },
        put: async r => { if (_guasto) throw _guasto; _tab.set(r.chiave, copia(r)); },
        get: async k => _tab.get(k),
        clear: async () => { _tab.clear(); },
        delete: async k => { _tab.delete(k); },
      };
    }
    version() { return { stores() {} }; }
    async open() {}
    close() {}
    async transaction(modo, tabella, f) { const prima = new Map(_tab); try { return await f(); } catch (e) { _tab.clear(); for (const [k, v] of prima) _tab.set(k, v); throw e; } }
    static async delete() { _tab.clear(); }
  };
  var _detti = [], _domande = [], _ricariche = 0, _strisce = [];
  avvisa = t => { _detti.push(String(t)); };
  chiediConferma = async o => { _domande.push(o); return true; };
  strisciaNonSalva = (t, r) => { _strisce.push(t); };
  location.reload = () => { _ricariche++; };
`;
const giro = () => new Promise(r => setImmediate(r));
const fermo = async () => { for (let i = 0; i < 6; i++) await giro(); };
// Un telefono nuovo: l'app caricata da capo, col database finto. righe = quello che c'è già nel database.
async function telefono(righe = []) {
  avviaAmbiente();
  run(DEXIE_FINTO);
  run(`(righe => { for (const r of righe) _tab.set(r.chiave, r); })`)(righe);
  await run('ARCHIVIO.apri()');
  const letto = await run('dbCarica()');
  run('ARCHIVIO.segnaPronto()');
  return letto;
}
const tabella = () => JSON.parse(run('JSON.stringify([..._tab.values()].filter(r => r.chiave !== "copiaDiPrima").sort((a, b) => a.chiave < b.chiave ? -1 : 1))'));
const riga = k => run(`(_tab.get(${JSON.stringify(k)}) || {}).valore`);
// i timer partono subito (per i passi che aspettano: "l'app si riapre…")
// (disegnaImpostazioni nell'ambiente finto non gira: non c'entra con quello che si prova)
const timerSubito = () => run('setTimeout = f => { Promise.resolve().then(f); return 1; }; disegnaImpostazioni = () => {};');
const fileFinto = testo => run('(t => ({ name: "copia-lavori.txt", text: async () => t }))')(testo);
const importa = async testo => { run('_detti.length = 0; _domande.length = 0'); await run('(f => ripristinaDaFile(f))')(fileFinto(testo)); await fermo(); return run('_detti.join(" | ")'); };

// Dati di prova piccoli, con dentro un po' di tutto
const RIEMPI = `
  lavori.push({ id: 1, nome: "D'Angelo Mario", data: '2026-12-10', fatto: true, prezzo: 80.5, cosa: 'Potatura "alta"', note: 'cancello 1234' },
              { id: 2, nome: 'Rossi Anna', data: '2026-12-20', fatto: false, prezzo: 120, cosa: 'Taglio prato' });
  pagamenti.push({ nome: "D'Angelo Mario", importo: 30.25, data: '2026-12-11' });
  extra["D'Angelo Mario"] = { tel: '333 1234567', dove: "Via dell'Orto 3" };
  spese.push({ id: 1, tipo: 'Carburante', importo: 45.5, data: '2026-12-12', modo: 'una' });
  speseRicorrenti.push({ id: 'f1', nome: 'Furgone', importo: 300, ogniMesi: 1, prossima: '2027-01-05' });
  noteRapide.push({ id: 1, titolo: 'Concime', testo: 'Comprare il concime', fatta: false }); _nrId = 1;
  preventivi.push({ id: 1, clienteNome: 'Rossi Anna', totale: 300, voci: [] }); _prevContatore = 2;
  cronometro = { lavoroId: 2, nome: 'Rossi Anna', cosa: 'Taglio prato', inizio: '2026-12-20T08:00:00.000Z', pause: [] };
  Object.assign(datiAttivita, { nome: 'Verde Vivo', seme: 'semeDiProva1234', logo: 'data:image/png;base64,PICCOLO', piani: { '2026-12': { testo: 'piano' } } });
  DIPENDENTI.push({ nome: 'Luca', costo: 15 }); LAVORI_COMUNI.push('Siepe'); ultimaCopia = '2026-12-01';
`;

// =====================================================================================================================
describe('salvataggio sul telefono (ARCHIVIO + dbSalva)', () => {
  it('a posto: due salvataggi vicini, vince l\'ultimo', async () => {
    await telefono();
    run(`lavori.push({ id: 1, nome: 'Rossi', data: '2026-12-10', prezzo: 10 }); dbSalva(); lavori[0].prezzo = 20; dbSalva(); lavori[0].prezzo = 30; dbSalva();`);
    await fermo();
    expect(JSON.parse(riga('lavori'))[0].prezzo).toBe(30);
  });
  it('a posto: si scrivono solo le righe cambiate', async () => {
    await telefono();
    run('dbSalva()'); await fermo();
    const prima = run('_scritture');
    run('dbSalva()'); await fermo();
    expect(run('_scritture')).toBe(prima);   // niente di cambiato: nessuna scrittura
  });
  it('a posto: telefono pieno (QuotaExceededError) → la striscia lo dice; quando torna a salvare la striscia va via e il dato c\'è', async () => {
    await telefono();
    run(`_guasto = Object.assign(new Error('quota'), { name: 'QuotaExceededError' }); lavori.push({ id: 1, nome: 'Rossi', data: '2026-12-10', prezzo: 10 }); dbSalva();`);
    await fermo();
    expect(run('_strisce.at(-1)')).toContain('Il telefono è pieno');
    expect(riga('lavori') || '').not.toContain('Rossi');
    run('_guasto = null; dbSalva()'); await fermo();
    expect(run('_strisce.at(-1)')).toBe('');
    expect(JSON.parse(riga('lavori'))).toHaveLength(1);
  });
  it('a posto: un errore qualsiasi del database (chiuso, VersionError) → "Non riesco a salvare quello che scrivi"', async () => {
    await telefono();
    run(`_guasto = Object.assign(new Error('DatabaseClosedError'), { name: 'DatabaseClosedError' }); lavori.push({ id: 1, nome: 'Rossi', data: '2026-12-10' }); dbSalva();`);
    await fermo();
    expect(run('_strisce.at(-1)')).toBe('Non riesco a salvare quello che scrivi.');
  });
  // BUCO (PICCOLO): la striscia rossa c'è, ma il lavoro NON si salva da solo quando lo spazio torna: resta solo in memoria finché
  // non si tocca "Riprova" o un'altra cosa. Chi chiude l'app con la striscia a schermo lo perde. Giusto: riprovare da soli ogni tanto.
  it('BUCO: dopo un salvataggio fallito l\'app non riprova da sola', async () => {
    await telefono();
    run(`_guasto = new Error('x'); lavori.push({ id: 1, nome: 'Rossi', data: '2026-12-10' }); dbSalva();`);
    await fermo();
    run('_guasto = null'); await fermo();
    expect(riga('lavori') || '').not.toContain('Rossi');   // lo spazio è tornato, ma nel database il lavoro non c'è ancora
    expect(/setInterval\([^)]*dbSalva|addEventListener\('(pagehide|beforeunload)'/.test(fs.readFileSync(path.join(process.cwd(), 'public/js/05-salvataggio.js'), 'utf8'))).toBe(false);
  });
  it('a posto: il database risponde male alla lettura → l\'app si ferma e non salva (non copre i dati col vuoto)', async () => {
    avviaAmbiente(); run(DEXIE_FINTO);
    run(`_tab.set('lavori', { chiave: 'lavori', valore: '[{"id":1,"nome":"Rossi","data":"2026-12-10"}' })`);   // JSON tagliato
    await run('ARCHIVIO.apri()');
    expect((await run('dbCarica()')).ok).toBe(false);
    run('dbSalva()'); await fermo();   // l'avvio non chiama segnaPronto: niente si scrive
    expect(riga('lavori')).toBe('[{"id":1,"nome":"Rossi","data":"2026-12-10"}');
  });
  // BUCO (PICCOLO, raro): se nel database manca la riga "lavori" ma ci sono pagamenti e note, l'app li prende per "prima volta",
  // non li carica e al primo salvataggio li copre col vuoto. Giusto: "prima volta" solo se non c'è NESSUNA riga.
  it('BUCO: senza la riga "lavori" pagamenti e note non si caricano e vengono coperti col vuoto', async () => {
    await telefono([{ chiave: 'pagamenti', valore: JSON.stringify([{ nome: 'Rossi', importo: 50, data: '2026-12-10' }]) },
      { chiave: 'noteRapide', valore: JSON.stringify([{ id: 1, titolo: 'x', testo: 'comprare il filo' }]) }]);
    expect(run('pagamenti.length')).toBe(0);
    expect(run('noteRapide.length')).toBe(0);
    run('dbSalva()'); await fermo();
    expect(riga('pagamenti')).toBe('[]');   // i 50 € sono spariti dal telefono
  });
});

// =====================================================================================================================
describe('dati vecchi o rovinati all\'apertura (riparaDati)', () => {
  it('a posto: righe rovinate sistemate (senza data, data 2027-13-45, prezzo assurdo, numero doppio) e la riga com\'era resta da parte', async () => {
    const letto = await telefono([{ chiave: 'lavori', valore: JSON.stringify([{ id: 1, nome: 'A' }, { id: 1, nome: 'B', data: '2027-13-45' }, { id: 3, nome: 'C', data: '2026-12-01', prezzo: 'ciao' }, null, 'testo']) }]);
    expect(letto.ok).toBe(true);
    const l = JSON.parse(run('JSON.stringify(lavori)'));
    expect(l).toHaveLength(3);
    expect(l.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x.data))).toBe(true);
    expect(new Set(l.map(x => x.id)).size).toBe(3);
    expect(l[2].prezzo).toBe(null);
    await fermo();
    expect(riga('rotto-lavori')).toContain('2027-13-45');
  });
  // BUCO (MEDIO): il prezzo di un LAVORO scritto come testo non diventa un numero (per pagamenti e spese sì, dal 30/12).
  // "80" resta testo: nei conti si attacca agli altri come una scritta. Giusto: come per i pagamenti, "80" → 80 e "45,50" → 45.5.
  it('BUCO: prezzo del lavoro scritto come testo: "80" resta testo e i conti si sbagliano; "45,50" viene buttato', async () => {
    await telefono([{ chiave: 'lavori', valore: JSON.stringify([
      { id: 1, nome: 'Rossi', data: '2026-12-01', fatto: true, prezzo: '80' }, { id: 2, nome: 'Rossi', data: '2026-12-02', fatto: true, prezzo: 20 },
      { id: 3, nome: 'Verdi', data: '2026-12-03', fatto: true, prezzo: '45,50' }]) }]);
    expect(run('typeof lavori[0].prezzo')).toBe('string');
    const dovuto = run(`conto('Rossi').dovuto`);
    expect(dovuto).not.toBe(100);              // a mano: 80 + 20 = 100
    expect(run('lavori[2].prezzo')).toBe(null);   // i 45,50 € di Verdi non ci sono più (resta solo la riga "rotto-lavori")
  });
  // BUCO (PICCOLO): una data che non esiste ma "sembra" giusta passa il controllo: il lavoro resta, ma in nessun giorno del calendario.
  it('BUCO: il 31 febbraio passa per buono (riparaDati e il controllo dei dati)', async () => {
    await telefono([{ chiave: 'lavori', valore: JSON.stringify([{ id: 1, nome: 'Rossi', data: '2027-02-31', prezzo: 50 }]) }]);
    expect(run('lavori[0].data')).toBe('2027-02-31');
    expect(run('controllaDati().length')).toBe(0);
  });
  // BUCO (PICCOLO): numero del lavoro come testo ("7") accanto a 7: per riparaDati sono diversi, restano tutti e due.
  it('BUCO: numero doppio non visto se uno è scritto come testo', async () => {
    await telefono([{ chiave: 'lavori', valore: JSON.stringify([{ id: 7, nome: 'A', data: '2026-12-01' }, { id: '7', nome: 'B', data: '2026-12-01' }]) }]);
    expect(JSON.parse(run('JSON.stringify(lavori.map(l => l.id))'))).toEqual([7, '7']);
  });
  it('a posto: una parte "leggera" rovinata (cronometro, conferme) non ferma l\'app e resta da parte', async () => {
    const letto = await telefono([{ chiave: 'cronometro', valore: '{rotto' }, { chiave: 'inbox', valore: '[[' }, { chiave: 'lavori', valore: '[]' }]);
    expect(letto.ok).toBe(true);
    expect(letto.sistemati).toEqual(expect.arrayContaining(['cronometro', 'inbox']));
  });
  it('a posto: il database ha avuto una sola forma (versione 1, tabella "stato"): non ci sono passaggi di versione da sbagliare', () => {
    const f = fs.readFileSync(path.join(process.cwd(), 'public/js/dati/00-archivio.js'), 'utf8');
    expect(f.match(/\.version\(/g)).toHaveLength(1);
    expect(f).toContain(`db.version(1).stores({ stato: 'chiave' })`);
  });
});

// =====================================================================================================================
describe('copia su file: esporta e rimetti', () => {
  it('a posto: esporta → rimetti su un telefono vuoto = database IDENTICO, riga per riga (anche cronometro, note, preventivi, piani, codice, logo)', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    const prima = tabella();
    const testo = JSON.stringify(await run('datiDellaCopia()'));
    expect(prima.map(r => r.chiave)).toEqual(expect.arrayContaining(['lavori', 'pagamenti', 'extra', 'spese', 'speseRicorrenti', 'noteRapide', 'preventivi', 'cronometro', 'datiAttivita', 'impostazioniLavoro', 'inbox', 'storico', 'sollecito']));
    await telefono(); timerSubito();
    const detto = await importa(testo);
    expect(detto).toContain('Dati ripristinati: 2 lavori');
    expect(tabella()).toEqual(prima);
    expect(run('_ricariche')).toBe(1);
    // e riaprendo l'app i dati in memoria sono quelli
    const righe = tabella();
    await telefono(righe);
    expect(run('lavori.length + "/" + pagamenti.length + "/" + noteRapide.length + "/" + preventivi.length + "/" + datiAttivita.seme + "/" + cronometro.lavoroId')).toBe('2/1/1/1/semeDiProva1234/2');
  });
  it('a posto: file rovinati → "non ho cambiato niente" e i dati di prima restano uguali', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    const prima = tabella(), buono = JSON.stringify(await run('datiDellaCopia()'));
    timerSubito();
    const rovinati = {
      'file vuoto': '', 'JSON tagliato a metà': buono.slice(0, Math.floor(buono.length / 2)), 'una foto rinominata': '\u00ff\u00d8\u00ff\u00e0JFIF\u0000\u0001',
      'una lista al posto dell\'oggetto': '[]', 'null': 'null', 'un numero': '5', 'JSON di un\'altra app': '{"utenti":[1,2],"versione":3}',
      'lavori: "ciao"': '{"lavori":"ciao","pagamenti":[]}', 'lavori: null': '{"lavori":null,"pagamenti":[]}', 'senza pagamenti': '{"lavori":[]}',
      'un lavoro che è null': '{"lavori":[null],"pagamenti":[]}', 'un lavoro che è un testo': '{"lavori":["x"],"pagamenti":[]}',
      'archivio che non è una lista': '{"lavori":[],"pagamenti":[],"archivio":{}}',
      'archivio con lavori tagliati': '{"lavori":[],"pagamenti":[],"archivio":[{"chiave":"lavori","valore":"[{"}]}',
      'archivio con lavori vuoti': '{"lavori":[],"pagamenti":[],"archivio":[{"chiave":"lavori","valore":""}]}',
      'archivio con pagamenti non lista': '{"lavori":[],"pagamenti":[],"archivio":[{"chiave":"lavori","valore":"[]"},{"chiave":"pagamenti","valore":"{}"}]}',
    };
    for (const [nome, testo] of Object.entries(rovinati)) {
      const detto = await importa(testo);
      expect(detto, nome).toMatch(/non ho cambiato niente|non è una copia dei dati/);
      expect(tabella(), nome).toEqual(prima);
      expect(run('_domande.length'), nome).toBe(0);
    }
    expect(run('_ricariche')).toBe(0);
  });
  it('a posto: il ripristino fallisce a metà (telefono pieno) → i dati di prima sono intatti e l\'app continua a salvare', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    const prima = tabella(), buono = await run('datiDellaCopia()');
    const altra = JSON.stringify({ ...buono, archivio: [{ chiave: 'lavori', valore: '[]' }] });
    // si rompe solo la scrittura, a metà del ripristino (dopo lo svuotamento)
    run(`_guastoScrivi = Object.assign(new Error('quota'), { name: 'QuotaExceededError' })`);
    timerSubito();
    const detto = await importa(altra);
    run('_guastoScrivi = null');
    expect(tabella()).toEqual(prima);
    expect(run('_ricariche')).toBe(0);
    expect(run('ARCHIVIO.pronto()')).toBe(true);
    // BUCO (PICCOLO) dentro la prova: la frase è sbagliata. Il file era buono, è il telefono che è pieno; ma l'app dice
    // "Questo file non è una copia dei dati". (La copia online, nello stesso caso, dice giusto: "forse il telefono è pieno".)
    expect(detto).toContain('Questo file non è una copia dei dati');
  });
  // BUCO (MEDIO): la frase a schermo dice "Tengo da parte i dati di adesso per 30 giorni: se sbagli, torni indietro".
  // Ma il posto è UNO solo: al secondo ripristino di fila (file sbagliato, poi quello giusto; o lo stesso due volte) i dati
  // veri di partenza non ci sono più da nessuna parte. Giusto: non coprire una copia "di prima" più vecchia di pochi minuti
  // senza dirlo, o tenerne due.
  it('BUCO: due ripristini di fila → "Torna a com\'era prima" riporta al PRIMO ripristino, i dati veri di partenza sono persi', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    const veri = tabella();
    const copia = n => JSON.stringify({ versione: 2, salvato: '2026-11-01T10:00:00.000Z', lavori: [{ id: 1, nome: n, data: '2026-11-01' }], pagamenti: [], archivio: [{ chiave: 'lavori', valore: JSON.stringify([{ id: 1, nome: n, data: '2026-11-01' }]) }] });
    timerSubito();
    await importa(copia('File Sbagliato'));
    await importa(copia('File Giusto'));
    expect(await run('ARCHIVIO.tornaAPrima()')).toBe(true);
    expect(riga('lavori')).toContain('File Sbagliato');
    expect(await run('ARCHIVIO.tornaAPrima()')).toBe(true);   // avanti e indietro: sempre e solo tra i due file
    expect(riga('lavori')).toContain('File Giusto');
    expect(JSON.stringify(run('[..._tab.values()].map(r => r.valore).join("")')).includes('Angelo Mario')).toBe(false);   // i dati veri: spariti
    expect(veri.length).toBeGreaterThan(5);
  });
  it('a posto: "Torna a com\'era prima" rimette davvero tutto com\'era (e si può rifare avanti e indietro)', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    const veri = tabella();
    timerSubito();
    await importa(JSON.stringify({ versione: 2, lavori: [], pagamenti: [], archivio: [{ chiave: 'lavori', valore: '[]' }] }));
    expect(tabella()).toHaveLength(1);
    expect(await run('ARCHIVIO.tornaAPrima()')).toBe(true);
    expect(tabella()).toEqual(veri);
  });
  it('a posto: i dati messi da parte scadono a 30 giorni (li butta l\'avvio dell\'app)', () => {
    const avvio = fs.readFileSync(path.join(process.cwd(), 'public/js/11b-preventivi.js'), 'utf8');
    expect(avvio).toContain('if (c && Date.now() - new Date(c.quando) > 30 * 86400000) return ARCHIVIO.buttaPrima();');
  });
  // BUCO (MEDIO): il controllo del file guarda solo se le righe sono liste o oggetti, non cosa c'è dentro. Una copia con una nota
  // (o un lavoro) "null" dentro l'archivio passa, prende il posto dei dati, e alla riapertura l'app dice "Non riesco a leggere i
  // tuoi dati" e resta ferma: da lì NON c'è il tasto "Torna a com'era prima" (i dati buoni sono da parte, ma non si raggiungono).
  it('BUCO: una copia con una riga "null" dentro passa il controllo e poi l\'app resta bloccata, senza strada per tornare indietro', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    timerSubito();
    const cattiva = JSON.stringify({ versione: 2, lavori: [], pagamenti: [], archivio: [{ chiave: 'lavori', valore: '[{"id":1,"nome":"A","data":"2026-12-01"}]' }, { chiave: 'noteRapide', valore: '[null]' }] });
    expect(run('(t => controllaCopia(JSON.parse(t)))')(cattiva)).toBe('');
    expect(await importa(cattiva)).toContain('Dati ripristinati');
    const righe = JSON.parse(run('JSON.stringify([..._tab.values()])'));
    avviaAmbiente(); run(DEXIE_FINTO); run(`(righe => { for (const r of righe) _tab.set(r.chiave, r); })`)(righe);
    await run('ARCHIVIO.apri()');
    expect((await run('dbCarica()')).ok).toBe(false);   // → schermata "Non riesco a leggere i tuoi dati"
    expect(await run('ARCHIVIO.copiaDiPrima().then(c => !!c)')).toBe(true);   // i dati buoni ci sono ancora…
    expect(/tornaAPrima|i-prima/.test(run('datiNonLetti.toString()'))).toBe(false);   // …ma la schermata ferma ha solo "Riprova" e "Salva una copia"
  });
  // BUCO (PICCOLO): una copia fatta con una versione PIÙ NUOVA dell'app (versione 3, 99…) si rimette senza dire niente.
  it('BUCO: copia di una versione futura rimessa senza nessun avviso', async () => {
    await telefono(); timerSubito();
    const detto = await importa(JSON.stringify({ versione: 99, lavori: [], pagamenti: [], archivio: [{ chiave: 'lavori', valore: '[]' }, { chiave: 'cosaNuova', valore: 'x' }] }));
    expect(detto).toContain('Dati ripristinati');
    expect(run('_domande[0].testo')).not.toMatch(/versione|più nuova|aggiorna/i);
  });
  // BUCO (PICCOLO, solo copie di prima del 4/12 o file scritti a mano): la copia "vecchia" (senza archivio) dice "Prende il posto
  // di tutto" ma note, preventivi e costi fissi restano quelli di PRIMA, mescolati ai lavori nuovi; e senza "impostazioni" restano anche le spese.
  it('BUCO: copia vecchia (senza archivio): note, preventivi, costi fissi e spese di prima restano mescolati ai dati nuovi', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    timerSubito();
    const detto = await importa(JSON.stringify({ lavori: [{ id: 9, nome: 'Nuovo', data: '2026-11-01' }], pagamenti: [] }));
    expect(detto).toContain('Dati ripristinati: 1 lavori');
    expect(run('_domande[0].testo')).toContain('Prende il posto di tutto');
    expect(run('[noteRapide.length, preventivi.length, speseRicorrenti.length, spese.length].join()')).toBe('1,1,1,1');
  });
  it('a posto: la copia vecchia (senza archivio) mette comunque da parte i dati di prima', async () => {
    await telefono();
    run(RIEMPI); run('dbSalva()'); await fermo();
    const veri = tabella();
    timerSubito();
    await importa(JSON.stringify({ lavori: [{ id: 9, nome: 'Nuovo', data: '2026-11-01' }], pagamenti: [] }));
    expect(await run('ARCHIVIO.tornaAPrima()')).toBe(true);
    expect(tabella()).toEqual(veri);
  });
});

// =====================================================================================================================
// La copia online, col SERVER VERO (server/src) su un database finto: il telefono finto gli parla come farebbe dal vero.
let env, mandateEmail;
const chiediAlServer = (strada, corpo, gettone, metodo = 'POST') => server.fetch(new Request('https://server.prova' + strada, { method: metodo,
  headers: { 'Content-Type': 'application/json', ...(gettone ? { Authorization: 'Bearer ' + gettone } : {}) }, body: metodo === 'POST' ? JSON.stringify(corpo || {}) : undefined }), env);
const serverNuovo = () => { mandateEmail = []; env = { DB: fintoD1(), SALE: 'sale-di-prova', MANDA_EMAIL: async (email, codice) => { mandateEmail.push({ email, codice }); } }; };
const entraSulServer = async (email, dispositivo) => {
  await chiediAlServer('/account/codice', { email });
  return (await (await chiediAlServer('/account/entra', { email, codice: mandateEmail.at(-1).codice, dispositivo })).json()).gettone;
};
const rigaServer = quale => env.DB._db.prepare('SELECT lavori, clienti, cose, dispositivo, dati FROM copie WHERE quale = ?').get(quale) || null;
// Collega il telefono finto al server finto: account, "questo telefono", e la rete (che si può staccare: _rete = false)
function collega(email, gettone, dispositivo, stato) {
  run(`(f => { fetch = (url, o) => _rete ? f(url, o) : Promise.reject(new TypeError('Failed to fetch')); })`)((url, o = {}) => {
    const u = new URL(url);
    return server.fetch(new Request('https://server.prova' + u.pathname + u.search, { method: o.method || 'GET', headers: o.headers, body: o.body }), env);
  });
  run(`var _rete = true, _scelte = []; ACCOUNT = { gettone: ${JSON.stringify(gettone)}, email: ${JSON.stringify(email)}, nome: 'Prova' };
    dispositivoAssistente = () => ${JSON.stringify(dispositivo)}; _guardataAlle = 0;
    chiediSceltaTra = async o => { _scelte.push(o); return _rispostaScelta; }; var _rispostaScelta = null;
    scriviStatoCopia(${JSON.stringify(stato || null)});`);
}
const apriDati = async dati => JSON.parse(await run('(d => apriCopia(d))')(dati));

describe('copia online: quando copre i dati buoni', () => {
  // BUCO (GRAVE): il database del telefono non si apre (telefono pienissimo, memoria del browser rovinata, navigazione privata).
  // L'app parte VUOTA con la striscia "non lascia salvare". Il telefono però è ancora "collegato" (sta in localStorage): appena la
  // persona segna UNA cosa, la copia online parte lo stesso, con dentro quell'unica cosa e l'archivio vuoto, e il server la prende
  // (stesso telefono, non vuoto). Alla seconda modifica sparisce anche la copia "di prima" del server. La copia buona non c'è più.
  // Giusto: senza database aperto (ARCHIVIO.aperto() falso) la copia online NON deve partire, come già fa "rimetti".
  it('BUCO: database che non si apre → la copia online buona viene coperta da una copia senza archivio', async () => {
    serverNuovo();
    const g = await entraSulServer('mario@esempio.it', 'tel-A');
    // 1) giorno normale: 2 lavori, la copia sale
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    collega('mario@esempio.it', g, 'tel-A', { di: 'mario@esempio.it', legata: true });
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(rigaServer('ultima')).toMatchObject({ lavori: 2, dispositivo: 'tel-A' });
    expect((await apriDati(rigaServer('ultima').dati)).archivio.some(r => r.chiave === 'lavori')).toBe(true);
    // 2) il giorno dopo il database non si apre: l'app parte vuota (qui Dexie è quello finto dell'ambiente, che non si apre)
    avviaAmbiente(); run('avvisa = () => {}');
    await run('ARCHIVIO.apri()');
    expect(run('ARCHIVIO.aperto()')).toBe(false);
    expect(await run('dbCarica()')).toMatchObject({ ok: true, senzaArchivio: true });
    collega('mario@esempio.it', g, 'tel-A', { di: 'mario@esempio.it', legata: true, impronta: 'quella-di-ieri' });
    expect(run('lavori.length')).toBe(0);
    // vuoto del tutto: il server lo ferma (questo regge)
    expect(await run('mandaCopiaOnline()')).toBe('telefono_vuoto');
    expect(rigaServer('ultima').lavori).toBe(2);
    // 3) segna un lavoro (resta solo in memoria: il telefono non salva)
    run(`lavori.push({ id: 1, nome: 'Bianchi', data: '2026-12-31', prezzo: 50, cosa: 'Siepe' })`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(rigaServer('ultima')).toMatchObject({ lavori: 1, dispositivo: 'tel-A' });
    const salita = await apriDati(rigaServer('ultima').dati);
    expect(salita.archivio).toEqual([]);                    // dentro non c'è l'archivio: non si può nemmeno rimettere
    expect(rigaServer('prima').lavori).toBe(2);             // la buona è ancora "di prima"… che l'app non sa riprendere
    // 4) un'altra cosa segnata: sparisce anche quella
    run(`lavori.push({ id: 2, nome: 'Neri', data: '2026-12-31', prezzo: 30, cosa: 'Prato' })`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(rigaServer('prima').lavori).toBe(1);
    const rimaste = []; for (const r of env.DB._db.prepare('SELECT dati FROM copie').all()) rimaste.push(await apriDati(r.dati));
    expect(rimaste).toHaveLength(2);
    expect(rimaste.some(c => c.archivio.length > 0 || c.lavori.some(l => /Angelo|Rossi/.test(l.nome)))).toBe(false);   // i lavori veri: da nessuna parte sul server
    // 5) telefono nuovo: "rimetti" rifiuta quello che è rimasto
    await telefono(); timerSubito();
    collega('mario@esempio.it', g, 'tel-A', null);
    expect(await run('rimettiCopiaOnline()')).toBe(false);
    expect(run('_detti.join(" | ")')).toContain('La copia online non è completa');
  });

  // BUCO (GRAVE): stesso telefono, ancora "collegato", ma il database si è svuotato (Chrome butta via un database rovinato e lo
  // ricrea vuoto; localStorage è un'altra cosa e resta). La correzione del collaudo ("stesso telefono svuotato → propone la copia
  // online") qui NON scatta: guardaCopiaOnline, se il telefono è collegato e la copia è la sua, esce prima di guardare se è vuoto.
  // Nessuna domanda; e al primo lavoro segnato la copia buona viene coperta. Giusto: collegato + vuoto + copia online piena = chiedere.
  it('BUCO: telefono collegato ma svuotato → nessuna proposta di rimettere la copia, e al primo lavoro la copre', async () => {
    serverNuovo();
    const g = await entraSulServer('mario@esempio.it', 'tel-A');
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    collega('mario@esempio.it', g, 'tel-A', { di: 'mario@esempio.it', legata: true });
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    // il database si svuota; il resto (account, "collegato", nome del telefono) è rimasto
    await telefono(); timerSubito();
    collega('mario@esempio.it', g, 'tel-A', { di: 'mario@esempio.it', legata: true, impronta: 'quella-di-ieri' });
    expect(run('telefonoVuoto()')).toBe(true);
    await run('guardaCopiaOnline()');
    expect(run('_domande.length + _scelte.length')).toBe(0);   // né "Abbiamo trovato i tuoi dati" né altro
    expect(run(`cosaFareConLaCopia({ dispositivo: 'tel-A', lavori: 2, clienti: 2, cose: 9 }, 'tel-A', true)`)).toBe('trovati');   // la regola c'è, ma non ci si arriva
    run(`lavori.push({ id: 1, nome: 'Bianchi', data: '2026-12-31', prezzo: 50, cosa: 'Siepe' }); dbSalva()`); await fermo();
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(rigaServer('ultima').lavori).toBe(1);   // la copia con i 2 lavori veri è diventata "di prima": al prossimo invio sparisce
  });

  // BUCO (MEDIO): Mario esce, sullo stesso telefono entra Luigi (un altro Google, magari per sbaglio: capita a chi ne ha due).
  // Luigi online non ha niente → i dati di Mario salgono sull'account di Luigi senza nessuna domanda.
  // Giusto: se sul telefono ci sono dati nati con un altro account, chiedere prima ("Questi dati sono tuoi?").
  it('BUCO: i dati di Mario salgono sull\'account di Luigi senza domanda', async () => {
    serverNuovo();
    const gM = await entraSulServer('mario@esempio.it', 'tel-A');
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    collega('mario@esempio.it', gM, 'tel-A', { di: 'mario@esempio.it', legata: true });
    await run('mandaCopiaOnline()');
    run('disegnaImpostazioni = () => {}; fetch = async () => ({ ok: true, status: 200, json: async () => ({}) })'); await run('esciAccount()');
    expect(run('statoCopiaOnline().legata')).toBeUndefined();
    const gL = await entraSulServer('luigi@esempio.it', 'tel-A');
    collega('luigi@esempio.it', gL, 'tel-A', null);
    await run('guardaCopiaOnline()');
    expect(run('_domande.length + _scelte.length')).toBe(0);
    const righe = env.DB._db.prepare("SELECT u.email, c.lavori FROM copie c JOIN utenti u ON u.id = c.utente WHERE c.quale = 'ultima' ORDER BY u.email").all();
    expect(righe.map(r => r.email + ':' + r.lavori)).toEqual(['luigi@esempio.it:2', 'mario@esempio.it:2']);
    expect((await apriDati(env.DB._db.prepare("SELECT c.dati FROM copie c JOIN utenti u ON u.id = c.utente WHERE u.email = 'luigi@esempio.it'").get().dati)).lavori[0].nome).toBe("D'Angelo Mario");
  });
  it('a posto: Luigi ha già una sua copia online e sul telefono ci sono i dati di Mario → chiede "Quali dati tengo?" e senza risposta non manda', async () => {
    serverNuovo();
    const gL = await entraSulServer('luigi@esempio.it', 'tel-L');
    await chiediAlServer('/account/copia', { dati: 'js:e30=', lavori: 7, clienti: 3, cose: 12, dispositivo: 'tel-L' }, gL);
    const gL2 = await entraSulServer('luigi@esempio.it', 'tel-A');
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    collega('luigi@esempio.it', gL2, 'tel-A', null);
    await run('guardaCopiaOnline()');
    expect(run('_scelte[0].titolo')).toBe('Quali dati tengo?');
    expect(await run('mandaCopiaOnline()')).toBe('no');
    expect(rigaServer('ultima')).toMatchObject({ lavori: 7, dispositivo: 'tel-L' });
  });
});

describe('copia online: due telefoni, rete che cade, risposte rovinate', () => {
  it('a posto: telefono B con dati suoi → "Quali dati tengo?" → "quelli di questo telefono": la copia di A resta da parte e si riprende intera', async () => {
    serverNuovo();
    const gA = await entraSulServer('mario@esempio.it', 'tel-A');
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    const datiA = tabella();
    collega('mario@esempio.it', gA, 'tel-A', { di: 'mario@esempio.it', legata: true });
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    // telefono B: un lavoro solo, più vecchio
    const gB = await entraSulServer('mario@esempio.it', 'tel-B');
    await telefono(); timerSubito();
    run(`lavori.push({ id: 1, nome: 'Vecchio Cliente', data: '2026-10-01', prezzo: 10 }); dbSalva()`); await fermo();
    collega('mario@esempio.it', gB, 'tel-B', null);
    expect(await run('mandaCopiaOnline()')).toBe('no');               // finché non sceglie non parte niente
    run(`_rispostaScelta = 'qui'`);
    await run('guardaCopiaOnline()');
    expect(run('_scelte[0].scelte[0].sotto')).toContain('2 lavori');
    expect(rigaServer('ultima')).toMatchObject({ lavori: 1, dispositivo: 'tel-B' });
    expect(rigaServer('altra')).toMatchObject({ lavori: 2, dispositivo: 'tel-A' });
    expect(run('!!altraCopia()')).toBe(true);
    // ci ripensa: "Riprendi i dati dell'altro telefono"
    await run('riprendiAltraCopia()'); await fermo();
    // (online la foto grande del logo non sale: per il resto è tutto uguale)
    expect(tabella()).toEqual(datiA);
    expect(await run('ARCHIVIO.copiaDiPrima().then(c => c.righe.find(r => r.chiave === "lavori").valore)')).toContain('Vecchio Cliente');   // e i dati di B sono da parte
  });
  it('a posto: il telefono A, tornato davanti dopo che B ha preso il posto, non copre: il server lo fa uscire', async () => {
    serverNuovo();
    const gA = await entraSulServer('mario@esempio.it', 'tel-A');
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    collega('mario@esempio.it', gA, 'tel-A', { di: 'mario@esempio.it', legata: true });
    await run('mandaCopiaOnline()');
    const gB = await entraSulServer('mario@esempio.it', 'tel-B');
    await chiediAlServer('/account/copia', { dati: 'js:e30=', lavori: 9, clienti: 9, cose: 20, dispositivo: 'tel-B', forza: true }, gB);
    run(`var _entra = []; apriEntra = m => _entra.push(m); lavori[0].prezzo = 999`);
    const esito = await run('mandaCopiaOnline()');
    expect(['non_entrato', 'altro_telefono']).toContain(esito);
    expect(rigaServer('ultima')).toMatchObject({ lavori: 9, dispositivo: 'tel-B' });
  });
  it('a posto: "Riprendi i dati dell\'altro telefono" sparisce dopo 30 giorni', async () => {
    await telefono();
    run(`ACCOUNT = { gettone: 'g', email: 'mario@esempio.it' }; scriviAltraCopia({ di: 'mario@esempio.it', dentro: '2 lavori', fino: Date.now() + 1000 })`);
    expect(run('!!altraCopia()')).toBe(true);
    run(`scriviAltraCopia({ di: 'mario@esempio.it', dentro: '2 lavori', fino: Date.now() - 1 })`);
    expect(run('altraCopia()')).toBe(null);
  });
  // BUCO (MEDIO): se la richiesta non arriva proprio al server (rete che cade a metà, server spento o irraggiungibile, ma il
  // telefono dice di essere in rete) la copia non sale e NON resta scritto niente: "Ferma dal…" non compare mai, nemmeno dopo
  // settimane. In Impostazioni resta la data dell'ultima copia riuscita, come se fosse normale. Il "Ferma dal" c'è solo quando
  // il server risponde di no. Giusto: segnare "ferma dal" anche quando la richiesta fallisce (e toglierlo al primo invio riuscito).
  it('BUCO: la rete cade a ogni invio → nessun "Ferma dal…", nessun avviso, per quanto tempo passi', async () => {
    serverNuovo();
    const g = await entraSulServer('mario@esempio.it', 'tel-A');
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    collega('mario@esempio.it', g, 'tel-A', { di: 'mario@esempio.it', legata: true, quando: '2026-12-01T10:00:00.000Z', impronta: 'vecchia' });
    run('_rete = false');
    for (let i = 0; i < 5; i++) expect(await run('mandaCopiaOnline()')).toBe('no');
    expect(run('statoCopiaOnline().fermaDal')).toBeUndefined();
    expect(run('copiaFerma()')).toBe(null);
    run('avvisaCopiaFerma()');
    expect(run('_detti.length')).toBe(0);
    expect(rigaServer('ultima')).toBe(null);
    // quando la rete torna, al giro dopo sale (questo regge)
    run('_rete = true');
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
  });
  it('a posto: il server risponde 500 → resta scritto "ferma dal" e al primo invio riuscito si toglie', async () => {
    await telefono(); run(RIEMPI);
    run(`ACCOUNT = { gettone: 'g', email: 'mario@esempio.it' }; scriviStatoCopia({ di: 'mario@esempio.it', legata: true });
      fetch = async () => ({ ok: false, status: 500, json: async () => { throw new Error('non è JSON'); } });`);
    expect(await run('mandaCopiaOnline()')).toBe('errore');
    expect(run('copiaFerma().perche')).toContain('il server non la prende');
    run(`fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(run('copiaFerma()')).toBe(null);
  });
  it('a posto: la copia online arriva rovinata (o vuota) → non tocca i dati del telefono', async () => {
    await telefono(); run(RIEMPI); run('dbSalva()'); await fermo();
    const prima = tabella(); timerSubito();
    run(`ACCOUNT = { gettone: 'g', email: 'mario@esempio.it' }; var _copia = null; fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, copia: _copia }) });`);
    const b64 = t => Buffer.from(t).toString('base64');
    const casi = { 'nessuna copia': null, 'senza dati': { dati: '' }, 'non è base64': { dati: 'gz:!!!***' }, 'non è compressa': { dati: 'gz:' + b64('ciao ciao') },
      'JSON tagliato': { dati: 'js:' + b64('{"lavori":[{"id":1') }, 'tipo sconosciuto': { dati: 'xx:' + b64('{}') }, 'null dentro': { dati: 'js:' + b64('null') },
      'senza archivio': { dati: 'js:' + b64('{"lavori":[],"pagamenti":[]}') }, 'archivio vuoto': { dati: 'js:' + b64('{"lavori":[],"pagamenti":[],"archivio":[]}') },
      'lavori rovinati': { dati: 'js:' + b64('{"lavori":[null],"pagamenti":[],"archivio":[{"chiave":"lavori","valore":"[]"}]}') } };
    for (const [nome, c] of Object.entries(casi)) {
      run('(c => { _copia = c; _detti.length = 0; })')(c);
      expect(await run('rimettiCopiaOnline()'), nome).toBe(false);
      expect(tabella(), nome).toEqual(prima);
    }
    expect(run('_ricariche')).toBe(0);
  });
  // BUCO (PICCOLO): quando la copia online è rovinata (non si apre) l'app dice "riprova quando c'è campo": il campo c'è,
  // riprovare non serve a niente. Giusto: "La copia online è rovinata: scrivici".
  it('BUCO: copia online che non si apre → la frase dà la colpa al campo', async () => {
    await telefono(); timerSubito();
    run(`ACCOUNT = { gettone: 'g', email: 'mario@esempio.it' }; fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, copia: { dati: 'gz:${Buffer.from('non compressa').toString('base64')}' } }) });`);
    await run('rimettiCopiaOnline()');
    expect(run('_detti[0]')).toBe('Non riesco a scaricare la copia: riprova quando c’è campo');
  });
  // BUCO (PICCOLO): sessione scaduta da sola (90 giorni ferma, o 1 anno): l'app dice "Sei entrato da un altro telefono". Non è vero.
  it('BUCO: sessione scaduta → la frase dice "Sei entrato da un altro telefono"', async () => {
    await telefono(); run(RIEMPI);
    run(`ACCOUNT = { gettone: 'scaduto', email: 'mario@esempio.it' }; scriviStatoCopia({ di: 'mario@esempio.it', legata: true }); var _entra = []; apriEntra = m => _entra.push(m);
      fetch = async () => ({ ok: false, status: 401, json: async () => ({ motivo: 'non_entrato' }) });`);
    expect(await run('mandaCopiaOnline()')).toBe('non_entrato');
    expect(run('_entra[0]')).toContain('Sei entrato da un altro telefono');
    expect(run('dentro()')).toBe(false);
  });
  it('a posto: dopo Esci non sale più niente', async () => {
    await telefono(); run(RIEMPI);
    run(`disegnaImpostazioni = () => {}; var _n = 0; fetch = async () => { _n++; return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
      ACCOUNT = { gettone: 'g', email: 'mario@esempio.it' }; scriviStatoCopia({ di: 'mario@esempio.it', legata: true });`);
    await run('esciAccount()');
    const dopoEsci = run('_n');
    expect(await run('mandaCopiaOnline()')).toBe('no');
    expect(await run('mandaCopiaOnline({ forza: true })')).toBe('no');
    expect(run('_n')).toBe(dopoEsci);
  });
  // Quanto è grande la copia online. Il server prende al massimo 1.500.000 caratteri (COPIA_MAX in server/src/account.js).
  // (Nell'ambiente dei test la compressione del browser non c'è: qui si comprime con lo stesso metodo, gzip, e si conta in base64.)
  const grandezze = async n => {
    await telefono();
    run(`for (let i = 0; i < ${n}; i++) lavori.push({ id: i + 1, nome: 'Cliente Numero ' + (i % 500), data: tra(-(i % 700)), fatto: i % 3 > 0, prezzo: 40 + (i * 7 % 90), cosa: ['Taglio prato', 'Potatura siepe', 'Pulizia giardino', 'Concimazione'][i * 5 % 4] + ' ' + (i * 13 % 97), ora: '08:00', fine: '11:30', oreVere: 3.5, note: i % 10 ? '' : 'cancello sul retro, suonare ' + i });
      for (let i = 0; i < 500; i++) extra['Cliente Numero ' + i] = { tel: '333 12345' + i, dove: 'Via dei Giardini ' + i };
      for (let i = 0; i < ${n} / 2; i++) pagamenti.push({ nome: 'Cliente Numero ' + (i % 500), importo: 50 + i % 40, data: tra(-(i % 700)), modo: 'contanti' });
      dbSalva();`); await fermo();
    const testo = await run('datiDellaCopia().then(d => JSON.stringify(copiaPerOnline(d)))');
    return { compressa: 3 + zlib.gzipSync(Buffer.from(testo)).toString('base64').length, nonCompressa: 3 + Buffer.from(testo).toString('base64').length };
  };
  it('a posto: 5.000 lavori e 500 clienti, compressi, stanno nella copia online', async () => {
    const g = await grandezze(5000);
    expect(g.compressa).toBeLessThan(1500000);
  }, 30000);
  // BUCO (PICCOLO, lontano): dove il telefono non sa comprimere (iPhone prima di iOS 16.4) la copia parte così com'è, e dentro
  // ogni lavoro c'è DUE volte (in "lavori" e nell'"archivio"): a 5.000 lavori supera il limite del server e si ferma ("troppo grande").
  it('BUCO: senza compressione 5.000 lavori superano il limite del server (ogni lavoro viaggia due volte)', async () => {
    const g = await grandezze(5000);
    expect(g.nonCompressa).toBeGreaterThan(1500000);
    const d = await run('datiDellaCopia()');
    expect(JSON.parse(d.archivio.find(r => r.chiave === 'lavori').valore)).toHaveLength(d.lavori.length);   // due volte
  }, 30000);
});

// =====================================================================================================================
describe('aggiornamento dell\'app (versione nuova) e segnalazione', () => {
  // Il pezzo di index.html che decide se si può ricaricare quando arriva la versione nuova: lo si prende dal file vero.
  const riga = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8').match(/const occupato = (\(\) => .*?);\n/)[1];
  const occupato = (document, _micRiconosc) => new Function('document', '_micRiconosc', 'return (' + riga + ')()')(document, _micRiconosc);
  it('a posto: non ricarica mentre si scrive in una casella o si detta', () => {
    expect(occupato({ visibilityState: 'visible', activeElement: { tagName: 'INPUT' } }, null)).toBe(true);
    expect(occupato({ visibilityState: 'visible', activeElement: { tagName: 'TEXTAREA' } }, null)).toBe(true);
    expect(!!occupato({ visibilityState: 'visible', activeElement: { tagName: 'BODY' } }, { acceso: true })).toBe(true);
  });
  // BUCO (MEDIO): "non ricarica mentre scrivi" guarda solo dove sta il cursore IN QUEL MOMENTO. Foglio aperto e riempito a metà,
  // ma l'ultimo tocco è su un tasto (una scelta veloce, il giorno, "Con chi?") o la tastiera è chiusa → ricarica subito.
  // Il lavoro nuovo si ritrova (bozza); spesa, pagamento, cliente nuovo, nota, preventivo a metà: persi (provato nel browser, vedi nota).
  // Giusto: non ricaricare finché c'è un foglio aperto (#foglio non nascosto), o aspettare che l'app vada in secondo piano.
  it('BUCO: versione nuova con un foglio aperto e il cursore fuori dalle caselle → ricarica subito', () => {
    expect(occupato({ visibilityState: 'visible', activeElement: { tagName: 'BUTTON' } }, null)).toBe(false);
    expect(occupato({ visibilityState: 'visible', activeElement: { tagName: 'BODY' } }, null)).toBe(false);
    expect(riga).not.toMatch(/foglio|bozza/);
  });
  it('a posto: la segnalazione non porta via nomi, telefoni, indirizzi o cifre dei clienti', async () => {
    await telefono(); run(RIEMPI);
    const t = run(`testoSegnalazione('non va il tasto Fatto')`);
    expect(t).toContain('2 lavori');
    for (const privato of ['Angelo', 'Rossi', '333 1234567', "Via dell'Orto", '80,5', '80.5', '30.25', 'cancello', 'Verde Vivo']) expect(t, privato).not.toContain(privato);
  });
  it('a posto: il controllo dei dati vede date rovinate, cifre che non sono numeri, numeri doppi, clienti senza nome', async () => {
    await telefono();
    run(`lavori.push({ id: 1, nome: 'A', data: 'boh' }, { id: 1, nome: '', data: '2026-12-01', prezzo: 'x' }); pagamenti.push({ nome: 'A', importo: 'dieci', data: '2026-12-01' }); spese.push({ importo: 5, data: '' });`);
    const p = run('controllaDati().join("; ")');
    for (const pezzo of ['senza data giusta', 'prezzo strano', 'senza cliente', 'numero doppio', 'pagamento con una cifra strana', 'spesa rovinata']) expect(p, pezzo).toContain(pezzo);
  });
});

// =====================================================================================================================
describe('"Salvato" prima che sia vero, e i lucchetti con la copia', () => {
  // BUCO (MEDIO): Nuovo lavoro → Salva. Il tasto dice subito "✓ Salvato", ma la funzione NON chiama dbSalva: il lavoro va sul
  // telefono solo quando, 350 millesimi dopo, il foglio si chiude e tutta la schermata viene ridisegnata (è il ridisegno che salva,
  // alla fine). Misurato nel browser (Playwright, vedi nota): dal tocco alla scrittura vera passano 0,4 s sul computer con 35 lavori,
  // 0,7 s con un processore 4 volte più lento, 2,9 s con 1.000 lavori. Se in quel tempo l'app si chiude o si ricarica, il lavoro
  // non c'è più, dopo che il tasto ha detto "Salvato". (Fatto, Pagamento e Spesa invece chiedono la scrittura subito.)
  // Giusto: dbSalva() subito dopo lavoroAggiungi, prima del setTimeout.
  it('BUCO: Nuovo lavoro dice "Salvato" ma scrive sul telefono solo dopo 350 ms e dopo il ridisegno', () => {
    const f = fs.readFileSync(path.join(process.cwd(), 'public/js/03c-calendario-del-foglio.js'), 'utf8');
    const corpo = f.slice(f.indexOf('\nfunction salva() {'), f.indexOf('\n}\n', f.indexOf('\nfunction salva() {')));
    expect(corpo).toContain('</svg>Salvato');
    expect(corpo).toContain('lavoroAggiungi(nuovo);');
    expect(corpo).not.toContain('dbSalva');
    expect(corpo).toMatch(/setTimeout\(\(\) => \{[\s\S]*tutto\(\);[\s\S]*\}, 350\);/);
    expect(run('lavoroAggiungi.toString()')).not.toContain('dbSalva');
  });
  // Da sapere (scelta scritta in HANDOFF: "chi ne ha di più li tiene", "mai cancellare quello che c'è già"): in prova, rimettere
  // una copia con 100 clienti, 5 collaboratori e 10 lavori veloci li dà tutti. Dopo, i lucchetti fermano solo le aggiunte nuove.
  it('a posto: in prova una copia con 100 clienti e 5 collaboratori entra tutta; poi il lucchetto ferma solo i clienti nuovi', async () => {
    const lav = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, nome: 'Cliente ' + i, data: '2026-12-01', cosa: 'x' }));
    const imp = { DIPENDENTI: Array.from({ length: 5 }, (_, i) => ({ nome: 'Aiuto ' + i, costo: 10 })), LAVORI_COMUNI: Array.from({ length: 10 }, (_, i) => 'Lavoro ' + i) };
    const testo = JSON.stringify({ versione: 2, lavori: lav, pagamenti: [], archivio: [{ chiave: 'lavori', valore: JSON.stringify(lav) }, { chiave: 'impostazioniLavoro', valore: JSON.stringify(imp) },
      { chiave: 'datiAttivita', valore: JSON.stringify({ nome: 'Altro', seme: 'semeDelFile12345' }) }] });
    await telefono(); run(`_pianoFinto = 'prova'; datiAttivita.seme = 'semeDelTelefono1'`); run('dbSalva()'); await fermo();
    timerSubito();
    expect(await importa(testo)).toContain('Dati ripristinati: 100 lavori');
    const righe = JSON.parse(run('JSON.stringify([..._tab.values()])'));
    await telefono(righe); run(`_pianoFinto = 'prova'; var _fogli = []; apriFoglioPiano = c => _fogli.push(c)`);
    expect(run('clientiConosciuti().length')).toBe(100);
    expect(run('DIPENDENTI.length + "/" + LAVORI_COMUNI.length')).toBe('5/10');
    expect(run('datiAttivita.seme')).toBe('semeDelFile12345');   // il codice dei dati diventa quello della copia
    expect(!!run(`fermaClienteNuovo('Uno Nuovo Di Zecca')`)).toBe(true);
  });
});
