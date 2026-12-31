// (31/12) CONTROLLO GENERALE, zona "piani": i tre stati del piano, Impostazioni e Profilo, notifiche, guida.
// Ogni test PASSA descrivendo il comportamento di OGGI.
//  - 'BUCO: …'    = oggi l'app sbaglia: il test fissa l'errore, il commento "giusto:" dice come dovrebbe essere.
//                   Quando lo si corregge, il test va girato al contrario.
//  - 'a posto: …' = provato, regge.
// Le prove fatte nel browser (tabella dei tre stati, primo avvio, cambio di stato dal vivo) stanno nella nota piani.md.
// Non rifà le 48 prove di collaudo-piani.test.js. Non dipende dalla data di oggi.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(async () => {
  avviaAmbiente();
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
const finita = () => run(`entra(); ricordaPiano(server('finita', tra(-1))); tocco(false); dbSalva()`);
const prova = (g = 9) => run(`entra(); ricordaPiano(server('prova', tra(${g})))`);
const sicuro = e => run(`(() => { try { return ${e}; } catch (x) { return 'ROTTO: ' + x.message; } })()`);
const leggi = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const notifichePulite = `lavori.length = 0; cronometro = null; meteo = {};
  caricaNotifiche({ mattina: { attiva: true, ora: '07:00' }, sera: { attiva: true, ora: '19:00' }, parti: { attiva: true, minuti: 30 }, momento: { attiva: true, dentro: { promemoria: true, tempo: true } } });
  NOTIFICHE.mattina.giorni = [true, true, true, true, true, true, true]; NOTIFICHE.sera.giorni = [true, true, true, true, true, true, true]; NOTIFICHE.pausaFino = null; NOTIFICHE.inviate = {};`;

// ============================================================================================================
describe('1 · SOLA LETTURA: guardare deve restare libero', () => {
  // BUCO (MEDIO): aprire un lavoro per GUARDARLO gli aggiunge i "costi" vuoti (08-lavori-e-conti.js:122). In sola lettura
  // quella è una modifica: al primo salvataggio dopo un tocco (anche solo "Indietro") sale "La prova è finita" e, chiuso
  // il foglio, l'app si ricarica. Giusto: guardare non cambia niente, nessun foglio.
  // (Nel browser: prova finita → tocco la carta di Rossi → Indietro → foglio "La prova è finita" → l'app si ricarica.)
  it('BUCO: a prova finita, aprire un lavoro solo per guardarlo fa salire "La prova è finita"', () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80, cosa: 'Siepe' })`);
    finita(); run('tocco(true); lavoroAperto = lavori[0]; try { disegnaLavoro(); } catch (e) { /* lo schermo finto non disegna */ }');
    expect(run('lavori[0].costi')).toEqual({ generale: null, voci: [] });   // giusto: resta com'era (senza costi)
    run('dbSalva(); giraTimer(0)');
    expect(run('_fogli')).toEqual(['finita']);                              // giusto: []
    expect(run('_scritturaPersa')).toBe(true);                              // giusto: false (alla chiusura del foglio si ricarica)
    expect(run('_scritture.length')).toBe(0);
  });
  // BUCO (MEDIO, stessa causa): basta DISEGNARE il Profilo perché nascano le "categorie dei costi fissi"
  // (categorieFissi, chiamata dal valore della voce "catfissi"). Poi il primo tocco che salva fa salire il foglio.
  it('BUCO: a prova finita, aprire il Profilo la prima volta prepara lo stesso foglio', () => {
    run('delete datiAttivita.categorieFissi');
    finita(); run('tocco(true); categorieFissi(); dbSalva(); giraTimer(0)');
    expect(run('Array.isArray(datiAttivita.categorieFissi)')).toBe(true);
    expect(run('_scritturaPersa')).toBe(true);                              // giusto: false
  });
  // BUCO (MEDIO): i tasti delle notifiche ("Tutto fatto", "Fatto", "Ferma ora") arrivano senza un tocco dentro l'app:
  // in sola lettura l'app dice "segnato fatto", ma non scrive niente e non fa salire nessun foglio. Alla riapertura è tutto come prima.
  // Giusto: non dire "fatto" e mostrare il foglio (o non mettere quei tasti nelle notifiche di chi è in sola lettura).
  it('BUCO: a prova finita "Tutto fatto" dalla notifica dice «1 lavoro segnato fatto» ma non salva e non avvisa', () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80, cosa: 'Siepe' })`);
    finita(); run(`_detti.length = 0; eseguiAzioneNotifica('tuttofatto', { giorno: tra(0) }); giraTimer(0)`);
    expect(run('_detti')).toEqual(['1 lavoro segnato fatto']);              // giusto: nessuna frase di successo
    expect(run('lavori[0].fatto')).toBe(true);                              // solo in memoria
    expect(run('_scritture.length')).toBe(0);
    expect(run('_fogli')).toEqual([]);                                      // giusto: ['finita']
  });
  it('BUCO: a prova finita "Fatto" (promemoria) e "Ferma ora" (cronometro) dalla notifica: stessa bugia', () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80 }, { id: 6, nome: 'Chiamare Neri', data: tra(0), ora: '15:00', memo: true, fatto: false, prezzo: 0 })`);
    finita(); run(`_detti.length = 0; eseguiAzioneNotifica('memofatto', { id: 6 })`);
    expect(run('_detti')).toEqual(['Fatto: Chiamare Neri']);
    run(`cronometro = { lavoroId: 5, nome: 'Rossi Mario', inizio: Date.now() - 3600000, pause: [] }; _detti.length = 0; eseguiAzioneNotifica('fermatempo', {}); giraTimer(0)`);
    expect(run('cronometro')).toBe(null);
    expect(run('_detti[0]')).toContain('fermo per oggi');
    expect(run('_scritture.length')).toBe(0);
    expect(run('_fogli')).toEqual([]);
    run('cronometro = null');
  });
  // BUCO (PICCOLO): in sola lettura "si vede tutto", ma un pagamento o una spesa già segnati non si possono nemmeno APRIRE
  // per rileggerli (data, come, nota): apriPagamento e apriSpesa fermano anche la lettura (07-clienti.js:458, 08-lavori-e-conti.js:540).
  it('BUCO: a prova finita un pagamento o una spesa già segnati non si aprono nemmeno per guardarli', () => {
    run(`pagamenti.push({ id: 1, nome: 'Verdi Carlo', importo: 60, data: tra(-2), come: 'contanti' })`);
    finita();
    run('try { apriPagamento(pagamenti[0]); } catch (e) {}');
    expect(run('_fogli')).toEqual(['finita']);                              // giusto: [] e il foglio del pagamento aperto in sola lettura
    run(`_fogli.length = 0; _fermaAlle = 0; try { apriSpesa({ id: 1, nome: 'Benzina', importo: 45.5, data: tra(-1) }); } catch (e) {}`);
    expect(run('_fogli')).toEqual(['finita']);
  });
  it('a posto: a prova finita i tasti veri (Fatto, nuovo lavoro, pagamento, spesa, cronometro) fanno salire il foglio', () => {
    finita();
    expect(run('fermaSegnare()')).toBe(true);
    expect(run('_fogli')).toEqual(['finita']);
  });
});

// ============================================================================================================
describe('2 · ACCOUNT FERMATO e piani strani', () => {
  // BUCO (MEDIO): con l'account fermato tutti i tasti sono fermi, ma Parla no (05e-piano.js:201-206 ferma solo "finita"):
  // il microfono parte, la frase va al server che la rifiuta, e l'app dice "... I tasti funzionano come sempre" (05c:96), che è falso.
  it('BUCO: account fermato, Parla non è fermato (i tasti sì)', () => {
    run(`entra(); ricordaPiano(server('bloccato', null))`);
    expect(run('pianoAdesso().tipo')).toBe('bloccato');
    expect(run('fermaParla()')).toBe(false);                                // giusto: true, col foglio "Account fermato"
    expect(run('_fogli')).toEqual([]);
    expect(run('fermaSegnare()')).toBe(true);
    expect(run('_fogli')).toEqual(['bloccato']);
    expect(leggi('js/05c-chiamate-assistente.js')).toContain("'. I tasti funzionano come sempre.'");
  });
  // BUCO (PICCOLO): Impostazioni › Assistente vocale dice "Attivo" a chi ha l'account fermato.
  it('BUCO: account fermato, la riga "Assistente vocale" dice «Attivo»', () => {
    run(`entra(); _pianoFinto = 'bloccato'`);
    expect(run(`tutteVociImp().find(v => v.id === 'chiave-ai').valore()`)).toBe('Attivo');   // giusto: "Fermo" o simile
  });
  // BUCO (PICCOLO): un Pro che ha pagato e resta senza campo più di 7 giorni dopo il rinnovo legge "Prova finita" e
  // "La prova è finita": non ha mai avuto una prova in corso. Giusto: "Abbonamento da controllare: serve internet".
  it('BUCO: Pro senza campo oltre il margine: l\'app gli parla di «Prova finita»', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'pro', fino: tra(-8), visto: tra(-8), stripe: true })`);
    expect(run('pianoAdesso().tipo')).toBe('finita');
    expect(run('rigaPiano()')).toBe('Prova finita · per segnare serve Pro');
  });
  it('a posto: Pro senza campo, giorno 7 ancora Pro, giorno 8 sola lettura', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'pro', fino: tra(-7), visto: tra(-7) })`);
    expect(run('[pianoAdesso().tipo, soloLettura()]')).toEqual(['pro', '']);
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'pro', fino: tra(-8), visto: tra(-8) })`);
    expect(run('[pianoAdesso().tipo, soloLettura()]')).toEqual(['finita', 'finita']);
  });
  it('a posto: orologio portato indietro, la prova resta finita', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: tra(2), visto: tra(0), giorno: tra(10) })`);
    expect(run('pianoAdesso().tipo')).toBe('finita');
  });
  // BUCO (PICCOLO): il piano tenuto sul telefono, se è rovinato, non viene controllato.
  it('BUCO: piano con un tipo sconosciuto: «Non sei entrato» a chi è entrato, e niente sola lettura', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'oro', fino: null })`);
    expect(run('rigaPiano()')).toBe('Non sei entrato · per segnare entra con Google');   // giusto: trattarlo come prova in attesa del server
    expect(run('abbValore()')).toBe('Da iniziare');
    expect(run('soloLettura()')).toBe('');
  });
  it('BUCO: piano con una data rovinata: «ti restano NaN giorni», oppure l\'app si rompe', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: 'abc' })`);
    expect(run('rigaPiano()')).toBe('Prova · ti restano NaN giorni');         // giusto: "Prova"
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'pro', fino: 'abc' })`);
    expect(sicuro('rigaPiano()')).toBe('ROTTO: Invalid time value');          // giusto: "Dimmelo Pro"
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: 20270101 })`);
    expect(sicuro('pianoAdesso().tipo')).toMatch(/^ROTTO/);                   // giusto: non rompersi (ogni schermata chiede il piano)
  });
});

// ============================================================================================================
describe('3 · IMPOSTAZIONI E PROFILO', () => {
  // BUCO (PICCOLO): in fondo alle Impostazioni c'è "Cerca aggiornamenti", ma la lente non la trova: le parole ci sono
  // (PAROLE_CERCA.info) ma la voce "info" è fuori dall'elenco (IMP_FUORI) e la lente non la guarda.
  it('BUCO: la lente non trova "aggiornamenti"', () => {
    run(`_pianoFinto = 'pro'`);
    expect(run('PAROLE_CERCA.info')).toContain('aggiornamenti');
    expect(run(`cercaNelleVoci('aggiornamenti').length`)).toBe(0);            // giusto: 1
    expect(run(`cercaNelleVoci('aggiorna').length`)).toBe(0);
  });
  it('BUCO: nei gruppi delle Impostazioni resta il nome di una voce tolta ("voce-risposte")', () => {
    const ids = run('tutteVociImp().map(v => v.id)');
    const nominate = run('GRUPPI_IMPOSTAZIONI.flatMap(g => g[1])');
    expect(nominate.filter(id => !ids.includes(id))).toEqual(['voce-risposte']);   // giusto: []
  });
  it('a posto: ogni voce delle Impostazioni e del Profilo si trova con la lente scrivendo il suo nome', () => {
    run(`_pianoFinto = 'pro'`);
    expect(run(`vociCercabili().filter(x => !cercaNelleVoci(x.nome).some(y => y.v.id === x.v.id)).map(x => x.v.id)`)).toEqual([]);
    // parole della lente che non portano a nessuna voce: solo 'info' (vedi il BUCO sopra)
    expect(run(`Object.keys(PAROLE_CERCA).filter(k => !vociCercabili().some(x => x.v.id === k))`)).toEqual(['info']);
  });
  // BUCO (PICCOLO): la scritta del Profilo promette 5 scelte con la stella anche in prova, dove sono 3 e le stelle non ci sono.
  it('BUCO: in prova il Profilo dice «Con la stella ne tieni 5 subito a vista»', () => {
    prova();
    expect(run('GRUPPI_PROFILO[2][1]')).toBe('Le parole che l’app ti propone. Con la stella ne tieni 5 subito a vista.');
    expect(run('GRATIS_BASE.comuni')).toBe(3);
  });
});

// ============================================================================================================
describe('4 · NOTIFICHE', () => {
  beforeEach(() => run(notifichePulite));
  // BUCO (MEDIO): un lavoro di più giorni ("Più giorni", libero anche in prova) avvisa solo il PRIMO giorno:
  // lavoriNotifica guarda solo la data d'inizio (13-notifiche.js:49). Il secondo e il terzo giorno: niente "Oggi…", niente "Si parte", niente sera.
  it('BUCO: lavoro di tre giorni: le notifiche arrivano solo il primo', () => {
    run(`lavori.push({ id: 4, nome: 'Villa Verdi', data: '2027-05-10', date: ['2027-05-10', '2027-05-11', '2027-05-12'], durata: 24, ora: '08:00', fatto: false, prezzo: 900, cosa: 'Potatura' })`);
    expect(run(`giorniDel(lavori[0]).map(g => g[0])`)).toEqual(['2027-05-10', '2027-05-11', '2027-05-12']);
    expect(run(`notificaMattina('2027-05-10').titolo`)).toBe('Oggi 1 lavoro · primo alle 8:00');
    expect(run(`notificaMattina('2027-05-11')`)).toBe(null);                  // giusto: "Oggi 1 lavoro · primo alle 8:00"
    expect(run(`prossimeNotifiche(new Date(2027, 4, 10, 0, 0), 3).map(n => n.chiave)`)).toEqual(['mattina-2027-05-10', 'parti-4-2027-05-10-08:00', 'sera-2027-05-10']);
  });
  it('a posto: cambio d\'ora (28/03 e 31/10/2027) e mezzanotte: le ore restano quelle scelte', () => {
    run(`lavori.push({ id: 2, nome: 'Neri', data: '2027-10-31', ora: '08:00', fatto: false, prezzo: 50 }, { id: 3, nome: 'Notte', data: '2027-03-29', ora: '00:10', fatto: false, prezzo: 50 }, { id: 1, nome: 'Rossi', data: '2027-03-28', ora: '09:00', fatto: false, prezzo: 50 })`);
    const ore = l => l.map(n => [n.chiave, new Date(n.quando).getDate() + ' ' + new Date(n.quando).getHours() + ':' + String(new Date(n.quando).getMinutes()).padStart(2, '0')]);
    expect(ore(run(`prossimeNotifiche(new Date(2027, 2, 28, 0, 0), 0)`))).toEqual([['mattina-2027-03-28', '28 7:00'], ['parti-1-2027-03-28-09:00', '28 8:30'], ['sera-2027-03-28', '28 19:00']]);
    expect(ore(run(`prossimeNotifiche(new Date(2027, 9, 31, 0, 0), 0)`))).toEqual([['mattina-2027-10-31', '31 7:00'], ['parti-2-2027-10-31-08:00', '31 7:30'], ['sera-2027-10-31', '31 19:00']]);
    expect(ore(run(`prossimeNotifiche(new Date(2027, 2, 29, 0, 0), 0)`))[0]).toEqual(['parti-3-2027-03-29-00:10', '28 23:40']);   // il "Si parte" di un lavoro a mezzanotte e dieci parte la sera prima
  });
  it('a posto: pausa ferie con il giorno di fine compreso; lavoro fatto o tolto non avvisa più', () => {
    run(`for (let i = 0; i < 4; i++) lavori.push({ id: 10 + i, nome: 'Rossi', data: giornoDopo('2027-05-17', i), ora: '09:00', fatto: false, prezzo: 50 }); NOTIFICHE.pausaFino = '2027-05-19'`);
    expect(run(`[...new Set(prossimeNotifiche(new Date(2027, 4, 17, 0, 0), 3).map(n => n.giorno))]`)).toEqual(['2027-05-20']);
    run(`NOTIFICHE.pausaFino = null; lavori[0].fatto = true; lavori.splice(1, 1)`);
    expect(run(`prossimeNotifiche(new Date(2027, 4, 17, 0, 0), 1).map(n => n.chiave)`)).toEqual([]);
  });
  it('a posto: singolari e plurali ("1 lavoro", "1 cosa"), e 90 giorni di sveglie', () => {
    run(`lavori.push({ id: 8, nome: 'Rossi', data: '2027-05-17', fatto: false, prezzo: 50 }, { id: 9, nome: 'Bianchi', data: '2027-05-18', ora: '08:00', fatto: false, prezzo: 50 })`);
    expect(run(`notificaMattina('2027-05-17').titolo`)).toBe('Oggi 1 lavoro');
    expect(run(`notificaSera('2027-05-17').titolo`)).toBe('1 cosa da chiudere');
    expect(run(`notificaSera('2027-05-17').corpo`)).toBe('Rossi non è segnato fatto.\nDomani: 1 lavoro, primo alle 8:00 da Bianchi.');
    run(`lavori.length = 0; for (let i = 0; i < 95; i++) lavori.push({ id: 100 + i, nome: 'R', data: giornoDopo('2027-05-17', i), ora: '09:00', fatto: false, prezzo: 1 })`);
    expect(run(`GIORNI_SVEGLIE`)).toBe(90);
    expect(run(`prossimeNotifiche(new Date(2027, 4, 17, 0, 0), GIORNI_SVEGLIE).at(-1).giorno`)).toBe('2027-08-15');
  });
  // Da sapere (non lo conto come difetto: è una scelta): nel giorno NON lavorativo arriva "Si parte" ma non il riassunto del mattino né quello della sera.
  it('a posto (da sapere): lavoro di domenica con la domenica non lavorativa: solo "Si parte"', () => {
    run(`NOTIFICHE.mattina.giorni = null; NOTIFICHE.sera.giorni = null; giorniLavoro.splice(0, 7, true, true, true, true, true, true, false); lavori.push({ id: 7, nome: 'Rossi', data: '2027-05-16', ora: '09:00', fatto: false, prezzo: 50 })`);
    expect(run(`prossimeNotifiche(new Date(2027, 4, 16, 0, 0), 0).map(n => n.chiave)`)).toEqual(['parti-7-2027-05-16-09:00']);
  });
});

// ============================================================================================================
describe('5 · LA GUIDA E LE PAROLE contro l\'app vera', () => {
  const m1 = leggi('js/16-manuale-1.js'), m2 = leggi('js/17-manuale-2.js'), m3 = leggi('js/18-manuale-3.js');
  // BUCO (MEDIO): dal 30/12 il messaggio compare IN ALTO (css/08-ultime-regole.css: ".avviso { top: … bottom: auto }"),
  // ma la guida dice ancora "in basso" in una ventina di frasi.
  it('BUCO: la guida dice ancora che il messaggio compare «in basso»', () => {
    expect(leggi('css/08-ultime-regole.css')).toMatch(/\.avviso \{ top: [^}]*bottom: auto !important/);
    const quante = [leggi('js/15-manuale.js'), m1, m2, m3].join('\n').split('\n').filter(r => /messaggio in basso|in basso compare|risponde in basso|compare in basso/.test(r)).length;
    expect(quante).toBeGreaterThanOrEqual(10);                              // giusto: 0
    expect(leggi('js/10-voci-impostazioni.js')).toContain('in basso compare');
  });
  it('BUCO: la guida promette cose che non ci sono più o che in prova sono chiuse', () => {
    expect(m2).toContain('risponde in basso e la dice');                    // Parla non risponde più alle domande
    expect(m2).toMatch(/Tocca <b>Salva<\/b>|Tocca Salva|→ Salva/);          // correggere un pagamento: il tasto Salva non c'è
    expect(m1).toContain('scrivici dalla stessa pagina');                   // in prova e a prova finita "Scrivici" non c'è
    expect(m3).toMatch(/nel gruppo Avvisi/);                                // la voce di Parla è stata tolta
    expect(m2).toContain('ne aggiungi quante vuoi');                        // in prova: 1 collaboratore e 1 dipendente
  });
  it('BUCO: parole fuori dal vocabolario («Cancellato», «Costo registrato», «scartato», «Cancella»)', () => {
    expect(leggi('js/23-attrezzi.js')).toMatch(/Cancellato: /);             // regola: "eliminato"
    expect(leggi('js/03d-frase-dettata-e-conferme.js')).toContain('Costo registrato');   // regola: "Spesa"
    expect(leggi('js/11b-preventivi.js')).toContain('Preventivo scartato'); // il tasto dice "Elimina preventivo"
    expect(leggi('js/22-segnala.js')).toContain('Cancella gli errori annotati');
  });
});
