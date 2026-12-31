// (31/12) COLLAUDO OSTILE dei piani (Prova / Prova finita / Pro) visti dal telefono.
// (31/12 sera) I buchi corretti hanno il nome 'CHIUSO:' e ora provano che il buco NON c'è più.
// Ogni test PASSA descrivendo il comportamento di OGGI. Dove c'è scritto "// BUCO:" il comportamento di oggi è sbagliato:
// quando lo si corregge, quel test va girato al contrario.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(async () => {
  avviaAmbiente();
  // Un database finto ma vero abbastanza: così ARCHIVIO.scrivi gira davvero (nell'ambiente di base Dexie è vuoto e non si salva mai)
  run(`var _righe = new Map(), _scritture = [];
    Dexie = class {
      constructor() { this.stato = {
        bulkPut: async rr => { _scritture.push(rr.map(r => r.chiave)); rr.forEach(r => _righe.set(r.chiave, r)); },
        bulkGet: async kk => kk.map(k => _righe.get(k)),
        toArray: async () => [..._righe.values()],
        put: async r => { _righe.set(r.chiave, r); }, get: async k => _righe.get(k),
        delete: async k => { _righe.delete(k); }, clear: async () => { _righe.clear(); } }; }
      version() { return { stores() {} }; }
      async open() {} close() {}
      transaction(m, t, f) { return f(); }
      static async delete() { _righe.clear(); }
    };`);
  await run('ARCHIVIO.apri()');
  run('ARCHIVIO.segnaPronto()');
  // Spie: i fogli che salgono, le ricariche della pagina, i timer, le scritte in basso, i pezzi di schermo che servono
  run(`var _fogli = [], _ricariche = 0, _timer = [], _detti = [], _finti = {}, _aperte = [], _grazie = 0;
    var _apriFoglioVero = apriFoglioPiano; apriFoglioPiano = (q, chi) => { _fogli.push(q); };
    var _gid = document.getElementById; document.getElementById = id => (id in _finti ? _finti[id] : _gid(id));
    location.reload = () => { _ricariche++; };
    setTimeout = (f, ms) => { _timer.push([f, ms || 0]); return _timer.length; };
    var giraTimer = ms => { const ora = _timer.filter(t => t[1] === ms); _timer = _timer.filter(t => t[1] !== ms); ora.forEach(t => { try { t[0](); } catch (e) {} }); };
    avvisa = t => { _detti.push(String(t)); };
    ridisegnaTenendo = () => {};   // il disegno vero delle Impostazioni vuole uno schermo: qui interessa solo quello che salva
    mostraGrazie = () => { _grazie++; };
    window.open = u => { _aperte.push(String(u)); };
    URLSearchParams = class { constructor(s) { this.m = Object.fromEntries(String(s || '').replace(/^\\?/, '').split('&').filter(Boolean).map(x => x.split('='))); } get(k) { return k in this.m ? this.m[k] : null; } };
    var entra = (email) => { ACCOUNT = { gettone: 'g-1', email: email || 'marco@gmail.com', nome: 'Marco' }; };
    var server = (tipo, fino, altro) => ({ piano: { tipo, fino: fino || null }, prezzi: { mese: 10, anno: 99 }, gratis: { clienti: 25, preventivi_mese: 2 }, ...(altro || {}) });
    var clienti = n => { for (let i = 1; i <= n; i++) lavori.push({ id: 1000 + i, nome: 'Cliente ' + i, data: tra(-i), fatto: true, prezzo: 50, cosa: 'Taglio prato' }); };
    var tocco = si => { navigator.userActivation = { isActive: !!si }; };`);
});
beforeEach(() => {
  run(`_pianoFinto = ''; scriviPiano(null); ACCOUNT = null; _proOgni = 'mese'; _pagaInCorso = false; _scritturaPersa = false; _fermaAlle = 0;
    _pianoSiChiede = false; _pianoChiestoAlle = 0; _eliminaInCorso = false; _visto.clear(); navigator.webdriver = false;
    lavori.length = 0; pagamenti.length = 0; preventivi.length = 0; DIPENDENTI.length = 0; Object.keys(extra).forEach(k => delete extra[k]);
    _fogli.length = 0; _ricariche = 0; _timer = []; _detti.length = 0; _aperte.length = 0; _grazie = 0; _scritture.length = 0;
    _finti = { 'piano-foglio': null, 'grazie-pro': null }; tocco(false); navigator.onLine = true; location.search = '';
    fetch = () => Promise.reject(new Error('rete spenta'));`);
});
const piano = () => run('pianoAdesso().tipo');
const finita = () => run(`entra(); ricordaPiano(server('finita', tra(-1))); tocco(false); dbSalva()`);
const cambia = `lavori.push({ id: 77, nome: 'Cliente 1', data: tra(0), fatto: false, prezzo: 70, cosa: 'Siepe' }); `;
const prova = (g = 9) => run(`entra(); ricordaPiano(server('prova', tra(${g})))`);
const pro = (fino = 'null') => run(`entra(); ricordaPiano(server('pro', ${fino}))`);
const riga = `[{ chiave: 'lavori', valore: '[]' }]`;

// ============================================================================================================
describe('1 · PROVA FINITA: leggere deve restare libero', () => {
  // BUCO (ALTA): disegnaImpostazioni() chiama dbSalva() ogni volta che si disegna (10b-profilo-e-impostazioni.js:201), e
  // ARCHIVIO.scrivi chiede a scritturaFerma PRIMA di guardare se c'è qualcosa di cambiato (dati/00-archivio.js:60).
  // A prova finita basta APRIRE le Impostazioni (o toccare una sua riga) e sale "La prova è finita"; chiudendolo l'app si ricarica
  // e torna alla home. Quindi a prova finita non si arriva più a: Copia dei dati, Account (Esci, Elimina account), Aiuto, guida.
  it('CHIUSO: aprire le Impostazioni senza cambiare niente NON fa salire il foglio; una modifica vera sì', () => {
    finita(); run('tocco(true)');
    run('disegnaImpostazioni(); disegnaImpostazioni()');
    expect(run('_scritturaPersa')).toBe(false);
    run('giraTimer(0)');
    expect(run('_fogli')).toEqual([]);
    run(cambia + 'dbSalva(); giraTimer(0)');
    expect(run('_fogli')).toEqual(['finita']);
    expect(run('_scritturaPersa')).toBe(true);
    expect(run('_scritture.length')).toBe(0);                     // e comunque non scrive
    run(`_finti['piano-foglio'] = { remove() {} }; chiudiFoglioPiano()`);   // "Non ora"
    expect(run('_ricariche')).toBe(1);
  });
  it('CHIUSO: iPhone vecchi (non dicono se c\'è stato un tocco): il foglio sale lo stesso dopo un tocco vero', () => {
    finita(); run('navigator.userActivation = undefined; _ultimoTocco = 0; ' + cambia + 'dbSalva(); giraTimer(0)');
    expect(run('_fogli')).toEqual([]);                            // nessun tocco: è un salvataggio automatico
    run('_ultimoTocco = Date.now(); lavori[lavori.length - 1].prezzo = 99; dbSalva(); giraTimer(0)');
    expect(run('_fogli')).toEqual(['finita']);
  });
  it('CHIUSO: la prova finisce con l\'app aperta → un salvataggio identico a quello già scritto non fa salire niente', () => {
    prova(); run('tocco(true); dbSalva()');
    run('dbSalva()');
    expect(run('_righe.size')).toBeGreaterThan(0);
    run(`ricordaPiano(server('finita', tra(-1))); _scritture.length = 0; dbSalva(); giraTimer(0)`);
    expect(run('_scritture.length')).toBe(0);
    expect(run('_fogli')).toEqual([]);
    expect(run('_scritturaPersa')).toBe(false);
  });
  // BUCO (MEDIA): "Manda la copia a me" (esportaCopia, 10c-copia-dei-dati.js:31 e :51) comincia e finisce con dbSalva():
  // la copia parte, ma sopra sale "La prova è finita" e poi l'app si ricarica. Portarsi via la copia doveva essere pulito.
  it('CHIUSO: fare la copia dei dati a prova finita non fa salire niente', async () => {
    finita(); run('tocco(true); navigator.canShare = undefined; File = class {}; Blob = class {}');
    try { await run('esportaCopia()'); } catch (e) { /* il file finto non serve */ }
    run('giraTimer(0)');
    expect(run('_fogli')).toEqual([]);
    expect(run('_scritturaPersa')).toBe(false);
  });
  it('a posto: senza un tocco (salvataggi automatici) non sale niente e non si ricarica; ma non si scrive', () => {
    finita(); run('tocco(false); dbSalva(); giraTimer(0)');
    expect(run('_fogli')).toEqual([]);
    expect(run('_scritturaPersa')).toBe(false);
    expect(run('_scritture.length')).toBe(0);
  });
  it('a posto: il ricaricamento non va in ciclo (parte una volta sola, e solo se c\'era un foglio)', () => {
    finita(); run('tocco(true); ' + cambia + 'dbSalva()');
    run('chiudiFoglioPiano()');                                   // nessun foglio a schermo: niente ricarica
    expect(run('_ricariche')).toBe(0);
    run(`_finti['piano-foglio'] = { remove() {} }; chiudiFoglioPiano(); chiudiFoglioPiano(); chiudiPaginaPro()`);
    expect(run('_ricariche')).toBe(1);
  });
  it('a posto: "Passa a Pro" dal foglio non ricarica subito (si arriva alla pagina del pagamento)', () => {
    finita(); run(`tocco(true); dbSalva(); _finti['piano-foglio'] = { remove() {} }; chiudiFoglioPiano(true)`);
    expect(run('_ricariche')).toBe(0);
  });
});

// ============================================================================================================
describe('2 · PROVA FINITA: esiste un modo di salvare lo stesso?', () => {
  // BUCO (ALTA): chi non è dentro all'account ("fuori") scrive come uno in prova, senza scadenza. Uscire dall'account non è
  // fermato da niente e la schermata Entra, a chi ha già dei lavori, offre "Non ora". Quindi: Impostazioni › Account › Esci
  // (a prova finita, o il primo giorno di prova) e l'app a mano funziona per sempre, coi soli limiti della prova.
  // Lo stesso succede da soli entrando con lo stesso Google su un secondo telefono (accountScaduto) e con "Elimina account › Solo l'account".
  it('CHIUSO: a prova finita, Esci → resta in sola lettura (per segnare serve entrare)', () => {
    run('clienti(3)'); finita(); run('tocco(true)');
    expect(run('fermaSegnare()')).toBe(true);
    run('_fogli.length = 0; _scritturaPersa = false; esciAccount()');
    expect(piano()).toBe('fuori');
    expect(run('soloLettura()')).toBe('fuori');
    expect(run('fermaSegnare()')).toBe(true);
    expect(run('_fogli')).toEqual(['fuori']);
    run(`_scritture.length = 0; ` + cambia + `dbSalva()`);
    expect(run('_scritture.length')).toBe(0);                     // il lavoro nuovo NON va nel database
    expect(run(`testiFoglioPiano('fuori').titolo`)).toBe('Per segnare serve entrare');
  });
  it('a posto: nelle prove automatiche e sul vecchio indirizzo chi non è entrato può segnare (come la schermata Entra)', () => {
    run('navigator.webdriver = true'); expect(run('soloLettura()')).toBe(''); expect(run(`scritturaFerma(${riga})`)).toBe(false);
    run('navigator.webdriver = false; INDIRIZZO_VECCHIO = true'); expect(run('soloLettura()')).toBe('');
    run('INDIRIZZO_VECCHIO = false'); expect(run('soloLettura()')).toBe('fuori');
  });
  it('a posto: la schermata Entra, a chi ha già lavori, lascia "Non ora": serve solo a guardare (chi non entra è in sola lettura)', () => {
    run(`clienti(2); _finti['entra-prova'] = { hidden: true, textContent: '' }; apriEntra()`);
    expect(run(`_finti['entra-prova'].hidden`)).toBe(false);
    expect(run(`_finti['entra-prova'].textContent`)).toBe('Non ora');
    run(`lavori.length = 0; apriEntra()`);
    expect(run(`_finti['entra-prova'].hidden`)).toBe(true);       // a posto: telefono vuoto, si deve entrare
  });
  it('CHIUSO: entrato da un altro telefono → questo telefono diventa "fuori" e NON scrive', () => {
    run('clienti(2)'); finita();
    run('accountScaduto()');
    expect(piano()).toBe('fuori');
    expect(run(`scritturaFerma(${riga})`)).toBe(true);
  });
  it('CHIUSO: anche in prova (primo giorno): uscito, non segna più finché non rientra', () => {
    prova(30); run('esciAccount()');
    expect(run('pianoAdesso()')).toMatchObject({ tipo: 'fuori', fino: null, giorni: null });
    expect(run(`scritturaFerma(${riga})`)).toBe(true);
    prova(30); expect(run(`scritturaFerma(${riga})`)).toBe(false);   // rientrato: si riparte
  });
  // DUBBIO (da decidere col titolare): l'account "bloccato" (fermato dal pannello) sul telefono scrive come uno in prova.
  it('DECISO (31/12): l\'account fermato dal titolare è in sola lettura, col suo foglio', () => {
    run(`entra(); ricordaPiano(server('bloccato'))`);
    expect(piano()).toBe('bloccato');
    expect(run(`scritturaFerma(${riga})`)).toBe(true);
    expect(run('fermaSegnare()')).toBe(true);
    expect(run('_fogli')).toEqual(['bloccato']);
  });
  it('a posto: a prova finita ARCHIVIO.scrivi non scrive davvero (tocco o no)', () => {
    finita(); run(`tocco(true); ARCHIVIO.scrivi([{ chiave: 'lavori', valore: '[1]' }])`);
    run(`tocco(false); ARCHIVIO.scrivi([{ chiave: 'extra', valore: '{}' }])`);
    expect(run('_scritture.length')).toBe(0);
  });
  it('a posto: rimettere una copia (file o online) a prova finita funziona: non passa da scrivi, ed è giusto così', async () => {
    finita();
    await run(`ARCHIVIO.sostituisciTutto([{ chiave: 'lavori', valore: '[]' }, { chiave: 'datiAttivita', valore: '{"seme":"abc"}' }])`);
    expect(run(`_righe.get('datiAttivita').valore`)).toContain('abc');
    run('_righe.clear(); ARCHIVIO.segnaPronto()');
  });
});

// ============================================================================================================
describe('3 · STATI: i passaggi', () => {
  it('a posto: prova → finita a mezzanotte con l\'app aperta (il piano si ricalcola a ogni domanda)', () => {
    run(`entra(); ricordaPiano(server('prova', tra(0)))`);
    expect(piano()).toBe('prova');
    run(`pianoSalvato().fino = tra(-1)`);                          // = è passata la mezzanotte
    expect(piano()).toBe('finita');
    expect(run('fermaSegnare()')).toBe(true);
  });
  it('a posto: orologio portato indietro dopo che il telefono ha visto un giorno più avanti → resta finita', () => {
    run(`entra(); ricordaPiano(server('prova', tra(2))); pianoSalvato().giorno = tra(5)`);   // l'app è stata aperta 5 giorni dopo
    expect(piano()).toBe('finita');
    run(`pianoSalvato().visto = tra(-30)`);
    expect(piano()).toBe('finita');
  });
  it('a posto: Pro scaduto senza campo: 7 giorni di margine, poi sola lettura; il server rimette Pro', () => {
    pro('tra(-7)'); expect(piano()).toBe('pro');
    pro('tra(-8)'); expect(piano()).toBe('finita');
    expect(run(`scritturaFerma(${riga})`)).toBe(true);
    pro('tra(30)'); expect(piano()).toBe('pro');
  });
  it('a posto: Pro disdetto resta Pro fino alla data; dopo (più il margine) è finita e "disdetto" sparisce', () => {
    run(`entra(); ricordaPiano({ piano: { tipo: 'pro', fino: tra(5), disdetto: true } })`);
    expect(run('pianoAdesso()')).toMatchObject({ tipo: 'pro', disdetto: true });
    expect(run('pianoGratis()')).toBe(false);
    run(`pianoSalvato().fino = tra(-9)`);
    expect(run('pianoAdesso()')).toMatchObject({ tipo: 'finita', disdetto: false });
  });
  it('a posto: un altro Google sullo stesso telefono non eredita il piano; finché il server non risponde è "prova"', () => {
    pro(); run(`entra('luca@gmail.com')`);
    expect(piano()).toBe('prova');
    expect(run('pianoGratis()')).toBe(true);
    run(`ricordaPiano(server('finita', tra(-3)))`);
    expect(piano()).toBe('finita');
  });
  // FINEZZA (BASSA): chi aveva la prova finita ed entra con un altro Google resta "prova" (si salva) finché /account/io non risponde.
  // Se quella chiamata fallisce, si riprova solo alla prossima apertura o dopo 10 minuti.
  it('FINEZZA: prova finita → altro account → "prova" finché il server non risponde (e se non risponde, resta)', async () => {
    finita(); run(`entra('luca@gmail.com')`);
    expect(run(`scritturaFerma(${riga})`)).toBe(false);
    await run('aggiornaPiano(true)');                              // rete spenta
    expect(piano()).toBe('prova');
    await run('aggiornaPiano()');                                  // tornando nell'app prima di 10 minuti: non richiede nemmeno
    expect(piano()).toBe('prova');
  });
  it('a posto: piano salvato rovinato (non è un oggetto, tipo sconosciuto, limiti strani) non rompe niente', () => {
    run(`entra(); _pianoSalvato = 'ciao'`);
    expect(() => piano()).not.toThrow();
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'boh', fino: 'non-una-data', gratis: { clienti: -5, comuni: 'x' }, prezzi: { mese: 0 } })`);
    expect(run('limitiGratis().clienti')).toBe(25);
    expect(run('prezziPiano()')).toEqual({ mese: 10, anno: 99 });
    expect(() => run('rigaPiano()')).not.toThrow();
  });
  // FINEZZA (BASSA): un tipo che l'app non conosce NON è Pro ma nemmeno "finita": non ha limiti (pianoGratis falso).
  it('CHIUSO: un tipo di piano sconosciuto (server più nuovo dell\'app) NON vale come Pro: ha i limiti della prova', () => {
    run(`entra(); ricordaPiano(server('sospeso', null))`);
    expect(run('pianoGratis()')).toBe(true);
    expect(run(`scritturaFerma(${riga})`)).toBe(false);
  });
});

// ============================================================================================================
describe('4 · CHI È IN PRO HA TUTTO', () => {
  const tuttoLibero = () => {
    expect(run('pianoGratis()')).toBe(false);
    expect(run(`[fermaSegnare(), fermaParla(), fermaReport(), fermaAnno(), fermaColore(), fermaConto(), fermaSollecito('Rossi'), fermaPreventivoNuovo(), fermaClienteNuovo('Nuovo Tizio'), personaFerma('ore'), personaFerma('dip')]`)).toEqual(Array(11).fill(false));
    expect(run('comuniLiberi()')).toBe(Infinity);
    expect(run('_fogli')).toEqual([]);
    expect(run('avvisoProva()')).toBe(null);
    expect(run(`scritturaFerma(${riga})`)).toBe(false);
    expect(run(`azioneSollecito(datiCliente('Rossi'), conto('Rossi'), 'primo').tipo`)).toBe('wa');
    expect(run(`tastoConto(lavori.find(l => l.nome === 'Rossi')).etichetta`)).toBe('Manda il conto');
    expect(run(`chipsConAltri(['A','B','C','D','E','F','Altro'], ['A','B','C','D','E'], '', false, 'data-t', 'x')`)).not.toContain('data-piano-blocco');
  };
  beforeEach(() => run(`clienti(40); preventivi.push({ id: 'a', data: tra(0) }, { id: 'b', data: tra(0) }, { id: 'c', data: tra(0) });
    DIPENDENTI.push({ nome: 'A', tipo: 'ore' }, { nome: 'B', tipo: 'ore' }, { nome: 'C', tipo: 'dip' }, { nome: 'D', tipo: 'dip' });
    lavori.push({ id: 1, nome: 'Rossi', data: tra(-40), fatto: true, prezzo: 220, cosa: 'Taglio siepe' }); extra['Rossi'] = { tel: '333 1234567' };
    datiAttivita.logo = 'data:image/jpeg;base64,AAAA'`));
  it('Pro senza scadenza (regalato): nessun lucchetto, nessun foglio, nessun avviso', () => { pro(); tuttoLibero(); expect(run('logoSulPreventivo()')).toBe(true); });
  it('Pro con la scadenza avanti', () => { pro('tra(20)'); tuttoLibero(); });
  it('Pro scaduto da 3 giorni senza campo (dentro il margine)', () => { pro('tra(-3)'); tuttoLibero(); });
  it('Pro disdetto ma non ancora scaduto', () => { run(`entra(); ricordaPiano({ piano: { tipo: 'pro', fino: tra(4), disdetto: true } })`); tuttoLibero(); });
  it('Pro: la pagina Abbonamento non offre "Passa a Pro" e non dice "prova"', () => {
    pro('tra(20)');
    const el = run(`(() => { const el = { innerHTML: '' }; disegnaAbbonamento(el); return el.innerHTML; })()`);
    expect(el).not.toContain('data-pro-paga');
    expect(el).not.toMatch(/[Pp]rova/);
    expect(el).toContain('Disdici');
  });
  // FINEZZA (BASSA): a un Pro che rientra con lo STESSO account il piano resta Pro subito (bene). Ma se sul telefono il piano
  // salvato non c'è (telefono nuovo, "Ricomincia da zero"), per i primi secondi vede i lucchetti della prova.
  it('FINEZZA: Pro su un telefono nuovo: finché il server non risponde vede i lucchetti della prova', () => {
    run('entra()');
    expect(run('pianoGratis()')).toBe(true);
    expect(run(`azioneSollecito(datiCliente('Rossi'), conto('Rossi'), 'primo').tipo`)).toBe('pro');
    pro(); run('accountScaduto(); entra()');
    expect(piano()).toBe('pro');                                   // stesso account: lo ricorda
    run('delete datiAttivita.logo');
  });
});

// ============================================================================================================
describe('5 · I LUCCHETTI DELLA PROVA: altre strade', () => {
  // BUCO (MEDIA): "il cliente ha accettato il preventivo, si fa martedì" (attrezzo preventivo_risposta, 23-attrezzi.js:468) crea il lavoro
  // col nome scritto sul preventivo senza passare da fermaClienteNuovo: in prova, con 25 clienti, nasce il ventiseiesimo.
  it('CHIUSO: a voce, un preventivo accettato con il giorno NON fa nascere un cliente oltre i 25 (resta l\'esito)', () => {
    prova(); run('clienti(25)');
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(true);
    run(`preventivi.push({ id: 'p1', clienteNome: 'Nuovo Tizio', data: tra(-2), stato: 'inviato', totale: 300, iva: 0, voci: [{ descrizione: 'Potatura siepe', totale: 300, iva: 0 }] })`);
    const r = run(`ATTREZZI.find(a => a.nome === 'preventivo_risposta').fai({ nome: 'Nuovo Tizio', esito: 'accettato', data: 'domani' }, { fatti: [], fatte: [], annulla: [] })`);
    expect(r.ok).toBe(true);
    expect(run('clientiConosciuti().length')).toBe(25);
    expect(run(`preventivi[0].esito`)).toBe('accettato');
  });
  it('a posto: a voce il conto al cliente e il nuovo cliente restano fermi in prova', () => {
    prova(); run(`clienti(25); lavori.push({ id: 7, nome: 'Cliente 1', data: tra(-1), fatto: true, prezzo: 80, cosa: 'Taglio prato' })`);
    expect(run('tastoConto(lavori[lavori.length - 1])')).toBe(null);   // è quello che usa anche la frase detta (23-attrezzi.js:652)
    expect(run(`ATTREZZI.find(a => a.nome === 'nuovo_cliente').fai({ nome: 'Mario Verdi' }, { fatti: [], fatte: [], annulla: [] }).errore`)).toContain('in prova');
    expect(run(`ATTREZZI.some(a => /sollecit|promemoria_pag/.test(a.nome))`)).toBe(false);   // l'assistente non ha un attrezzo per mandare i promemoria
  });
  it('a posto: promemoria dagli Avvisi e dalla scheda: sempre il tasto col lucchetto', () => {
    prova(); run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-40), fatto: true, prezzo: 220, cosa: 'Taglio siepe' }); extra['Rossi'] = { tel: '333 1234567' }`);
    expect(run(`tastiSollecito(datiCliente('Rossi'), conto('Rossi'))`)).not.toContain('wa.me');
    const sol = run(`JSON.stringify(calcolaAvvisi().filter(a => /Rossi/.test(a.titolo + a.sotto)).flatMap(a => (a.azioni || []).map(z => z && (z.link || ''))))`);
    expect(sol).not.toContain('wa.me');
  });
  it('a posto: il Report e la vista Anno si fermano in prova e a prova finita', () => {
    prova(); expect(run('[fermaReport(), fermaAnno()]')).toEqual([true, true]);
    finita(); expect(run('[fermaReport(), fermaAnno()]')).toEqual([true, true]);
  });
  // BUCO (BASSA, non costa soldi): nella guida della prima volta ("Il tuo stile", 14-guida.js:246 e :283) il colore dei tasti si sceglie
  // liberamente anche in prova, e la guida si può rifare da Impostazioni › Aiuto. Lì accanto c'è scritto "Lo cambi quando vuoi dalle Impostazioni".
  it('CHIUSO: il colore dei tasti è bloccato anche nella guida (letto nel codice)', () => {
    prova();
    expect(run('fermaColore()')).toBe(true);
    const guida = run(`collegaRaccontami.toString()`);
    expect(guida).toContain(`fermaColore()) return; accento = b.dataset.c`);
  });
  it('a posto: importare una copia con "conto: sempre" non accende il conto in prova', () => {
    prova(); run(`contoDopoFatto = 'sempre'; lavori.push({ id: 7, nome: 'Rossi', data: tra(-1), fatto: true, prezzo: 80, cosa: 'Taglio prato' })`);
    expect(run('tastoConto(lavori[0])')).toBe(null);
    run(`contoDopoFatto = 'mai'`);
  });
});

// ============================================================================================================
describe('6 · PAGAMENTO', () => {
  const rispondi = (stato, corpo) => run(`var _chieste = []; fetch = async (url, o) => { _chieste.push({ url, o }); return { ok: ${stato} >= 200 && ${stato} < 300, status: ${stato}, json: async () => (${JSON.stringify(corpo)}) }; }`);
  it('a posto: doppio tocco su Passa a Pro → una sola richiesta al server', async () => {
    finita(); rispondi(200, { url: 'https://checkout.stripe.com/x' });
    const a = run(`vaiAPagare('mese')`), b = run(`vaiAPagare('mese')`);
    await a; await b;
    expect(run(`_chieste.filter(c => c.url.endsWith('/account/paga')).length`)).toBe(1);
    expect(run('location.href')).toBe('https://checkout.stripe.com/x');
    run(`location.href = 'http://test.local/'`);
  });
  it('a posto: senza internet non parte niente e lo dice; errore del server lo dice; 409 = sei già in Pro', async () => {
    finita(); rispondi(200, { url: 'x' }); run('navigator.onLine = false');
    await run(`vaiAPagare('anno')`);
    expect(run('_chieste.length')).toBe(0);
    expect(run('_detti')).toContain('Per pagare serve internet.');
    run('navigator.onLine = true'); rispondi(500, {});
    await run(`vaiAPagare('anno')`);
    expect(run('_detti.at(-1)')).toContain('Non riesco ad aprire il pagamento');
    expect(run('_aperte.length')).toBe(0);                         // niente WhatsApp per un errore qualsiasi
    rispondi(409, {});
    await run(`vaiAPagare('anno')`);
    expect(run('_detti')).toContain('Sei già in Pro.');
  });
  it('a posto: 503 (pagamenti non attivi) → WhatsApp al titolare col prezzo scelto', async () => {
    finita(); rispondi(503, {});
    await run(`vaiAPagare('anno')`);
    expect(decodeURIComponent(run('_aperte[0]'))).toContain('99 € all’anno');
  });
  it('a posto: l\'interruttore Anno manda "anno" al server', async () => {
    finita(); rispondi(200, { url: 'https://checkout.stripe.com/x' });
    run(`_proOgni = 'anno'`);
    await run('vaiAPagare(_proOgni)');
    expect(run(`JSON.parse(_chieste[0].o.body).ogni`)).toBe('anno');
    run(`location.href = 'http://test.local/'`);
  });
  it('a posto: ?pagato=si scritto a mano NON fa diventare Pro e NON mostra il grazie se il server dice prova finita', async () => {
    finita(); run(`location.search = '?pagato=si'; location.pathname = '/'`);
    run(`fetch = async () => ({ ok: true, status: 200, json: async () => server('finita', tra(-1)) })`);
    expect(run('tornatoDalPagamento()')).toBe('si');
    for (let i = 0; i < 8; i++) { run('giraTimer(3000)'); await new Promise(r => setTimeout(r, 5)); }
    expect(run('_grazie')).toBe(0);
    expect(piano()).toBe('finita');
    expect(run(`scritturaFerma(${riga})`)).toBe(true);
    expect(run('_timer.filter(t => t[1] === 3000).length')).toBe(0);   // dopo 8 giri smette di chiedere
    // FINEZZA (BASSA): però gli dice due cose non vere: "Grazie! Sto attivando Pro…" e alla fine "Il pagamento è arrivato"
    run('giraTimer(1200)');
    expect(run('_detti')).toContain('Controllo il pagamento…');
    expect(run(`_detti.some(t => t.includes('Non vedo ancora il pagamento'))`)).toBe(true);
    expect(run(`_detti.some(t => /Grazie|è arrivato/.test(t))`)).toBe(false);
  });
  it('a posto: tornato dal pagamento vero → il grazie una volta sola, appena il server dice Pro', async () => {
    finita(); run(`location.search = '?pagato=si'; var _giri = 0;
      fetch = async () => ({ ok: true, status: 200, json: async () => (++_giri < 3 ? server('finita', tra(-1)) : server('pro', tra(30))) })`);
    run('tornatoDalPagamento()');
    for (let i = 0; i < 8; i++) { run('giraTimer(3000)'); await new Promise(r => setTimeout(r, 5)); }
    expect(piano()).toBe('pro');
    expect(run('_grazie')).toBe(1);
  });
  // FINEZZA (BASSA): chi è GIÀ Pro e apre l'indirizzo con ?pagato=si rivede il grazie coi coriandoli ogni volta.
  it('CHIUSO: chi è già Pro NON rivede il grazie aprendo ?pagato=si', async () => {
    pro(); run(`location.search = '?pagato=si'; fetch = async () => ({ ok: true, status: 200, json: async () => server('pro', null) })`);
    run('tornatoDalPagamento()'); run('giraTimer(3000)'); await new Promise(r => setTimeout(r, 5));
    expect(run('_grazie')).toBe(0);
  });
  it('a posto: ?pagato=no dice solo che non è stato fatto', () => {
    finita(); run(`location.search = '?pagato=no'`);
    expect(run('tornatoDalPagamento()')).toBe('no');
    run('giraTimer(1200)');
    expect(run('_detti.at(-1)')).toContain('Pagamento non fatto');
    expect(run('_timer.length')).toBe(0);
  });
});

// ============================================================================================================
describe('7 · COPIA ONLINE ed ELIMINA ACCOUNT', () => {
  it('a posto: "Account e lavori" NON svuota il telefono se il server dice di no o non c\'è campo', async () => {
    run('clienti(5)'); prova();
    run(`var _zero = 0; ricominciaDaZero = async () => { _zero++; }; chiediSceltaTra = async () => 'tutto'; chiediConferma = async () => true;
      fetch = async () => ({ ok: false, status: 502, json: async () => ({}) })`);
    await run('eliminaAccount()');
    expect(run('_zero')).toBe(0);
    expect(run('dentro()')).toBe(true);
    expect(run('_detti.at(-1)')).toContain('Non riesco a fermare l’abbonamento');
    run(`fetch = () => Promise.reject(new Error('niente campo'))`);
    await run('eliminaAccount()');
    expect(run('_zero')).toBe(0);
    expect(run('lavori.length')).toBe(5);
    run(`fetch = async () => ({ ok: true, status: 200, json: async () => ({}) })`);
    await run('eliminaAccount()');
    expect(run('_zero')).toBe(1);
    expect(run('dentro()')).toBe(false);
  });
  it('a posto: Elimina account funziona anche a prova finita (non passa dai tasti fermi)', async () => {
    run('clienti(2)'); finita();
    run(`chiediSceltaTra = async () => 'account'; fetch = async () => ({ ok: true, status: 200, json: async () => ({}) })`);
    await run('eliminaAccount()');
    expect(run('dentro()')).toBe(false);
    expect(run('lavori.length')).toBe(2);
    expect(run(`scritturaFerma(${riga})`)).toBe(true);             // tolto l'account resta in sola lettura: per segnare si rientra
  });
  it('a posto: un telefono vuoto non manda mai "forza", e con una copia piena di un altro telefono chiede', () => {
    expect(run(`cosaFareConLaCopia({ dispositivo: 'altro', lavori: 30, clienti: 10, cose: 50 }, 'mio', true)`)).toBe('trovati');
    expect(run(`cosaFareConLaCopia({ dispositivo: 'altro', lavori: 30, clienti: 10, cose: 50 }, 'mio', false)`)).toBe('scegli');
    expect(run(`cosaFareConLaCopia(null, 'mio', false)`)).toBe('manda');
  });
  // BUCO (MEDIA): se il telefono è lo STESSO di cui è la copia online ma si è svuotato (database perso o non aperto, memoria del
  // telefono liberata dal sistema) l'app decide 'manda': non propone "Abbiamo trovato i tuoi dati" e non c'è un tasto per
  // rimettere la copia online a mano. La copia buona la salva solo il rifiuto del server ("telefono_vuoto").
  it('CHIUSO: stesso telefono ma vuoto → propone di rimettere la copia online', () => {
    expect(run(`cosaFareConLaCopia({ dispositivo: 'mio', lavori: 30, clienti: 10, cose: 50 }, 'mio', true)`)).toBe('trovati');
    expect(run(`cosaFareConLaCopia({ dispositivo: 'mio', lavori: 30, clienti: 10, cose: 50 }, 'mio', false)`)).toBe('manda');
  });
  it('a posto: il codice dei dati (seme) parte con la copia e resta lo stesso', async () => {
    run('clienti(3)'); prova(); run(`delete datiAttivita.seme; scriviStatoCopia({ di: ACCOUNT.email, legata: true, impronta: '', quando: '' });
      var _corpi = []; fetch = async (url, o) => { if (o && o.body) _corpi.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({}) }; }`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    const seme = run('_corpi[0].seme');
    expect(seme.length).toBeGreaterThanOrEqual(8);
    run('lavori.push({ id: 5, nome: "Nuovo", data: tra(0), fatto: false, cosa: "x" }); dbSalva()');
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(run('_corpi.at(-1).seme')).toBe(seme);
    expect(run('_corpi.at(-1).forza')).toBe(false);
  });
  // FINEZZA (BASSA): a prova finita, se l'archivio non ha ancora il codice (seme), semeDati() lo crea ma non riesce a salvarlo
  // (scritturaFerma): alla prossima apertura ne nasce un altro. Al server arriva ogni volta un codice diverso.
  it('CHIUSO: a prova finita non nasce un codice dei dati nuovo a ogni apertura (non si potrebbe salvare)', () => {
    finita(); run('delete datiAttivita.seme; _scritture.length = 0');
    const s = run('semeDati()');
    expect(s).toBe('');
    expect(run('_scritture.length')).toBe(0);
  });
});

// ============================================================================================================
describe('8 · TESTI rimasti dal modello vecchio', () => {
  it('CHIUSO: le scritte del modello vecchio non ci sono più', () => {
    expect(run(`MOTIVI_SERVER.preventivi_gratis`)).not.toContain('gratis');
    const guida = run(`JSON.stringify(typeof MANUALE !== 'undefined' ? MANUALE : [])`);
    for (const vecchia of ['150 frasi', '100 preventivi', 'La prova gratis', 'piano gratis', 'più di 20 clienti', 'senza entrare da nessuna parte', 'I tuoi pagamenti']) expect(guida).not.toContain(vecchia);
    const fonti = run(`[typeof disegnaRaccontami === 'function' ? disegnaRaccontami.toString() : ''].join('')`);
    expect(fonti).toContain('Il colore a scelta è in Dimmelo Pro');
  });
});
