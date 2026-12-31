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
  // CHIUSO (1/1): aprire un lavoro per GUARDARLO non gli scrive più i "costi" vuoti (08-lavori-e-conti.js, disegnaLavoro):
  // guardare non cambia niente, nessun foglio. I costi nascono quando ne aggiungi uno.
  it('CHIUSO: a prova finita, aprire un lavoro solo per guardarlo non fa salire niente', () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80, cosa: 'Siepe' })`);
    finita(); run('tocco(true); lavoroAperto = lavori[0]; try { disegnaLavoro(); } catch (e) { /* lo schermo finto non disegna */ }');
    expect(run('lavori[0].costi')).toBeUndefined();                         // resta com'era (senza costi)
    run('dbSalva(); giraTimer(0)');
    expect(run('_fogli')).toEqual([]);
    expect(run('_scritturaPersa')).toBe(false);
    expect(run('disegnaLavoro.toString()')).toContain("if (!l.costi) lavoroAggiorna(l, { costi: cst });");   // nascono solo aggiungendo un costo
    expect(run('_scritture.length')).toBe(0);
  });
  // BUCO (MEDIO, stessa causa): basta DISEGNARE il Profilo perché nascano le "categorie dei costi fissi"
  // (categorieFissi, chiamata dal valore della voce "catfissi"). Poi il primo tocco che salva fa salire il foglio.
  // (1/1) CHIUSO in scritturaFerma (05e): le categorie che nascono da sole aprendo il Profilo non contano come una modifica.
  it('CHIUSO: a prova finita, aprire il Profilo la prima volta non prepara nessun foglio (una modifica vera sì)', () => {
    run('delete datiAttivita.categorieFissi; delete datiAttivita.fissiStelle');
    finita(); run('tocco(true); categorieFissi(); fissiStelle(); fissiPrincipali(); dbSalva(); giraTimer(0)');
    // (1/1, ultimi) CHIUSO alla radice: leggere le categorie non crea più niente nei dati (21-conti-pagina.js)
    expect(run('[datiAttivita.categorieFissi, datiAttivita.fissiStelle]')).toEqual([undefined, undefined]);
    expect(run('categorieFissi()')).toEqual(['Mezzi', 'Ufficio', 'Personale', 'Altro']);
    expect(run('_scritturaPersa')).toBe(false);
    expect(run('_fogli')).toEqual([]);
    expect(run('_scritture.length')).toBe(0);                               // e comunque non si scrive niente
    // una modifica vera nella stessa riga (il nome dell'attività) fa salire il foglio, come sempre
    run(`const prima = datiAttivita.nome; datiAttivita.nome = 'Cambiato a prova finita'; dbSalva(); giraTimer(0); datiAttivita.nome = prima`);
    expect(run('_fogli')).toEqual(['finita']);
    expect(run('_scritturaPersa')).toBe(true);
    // e anche cambiare le categorie che c'erano già (non sono più "nate da sole")
    // (nascono davvero solo alla prima modifica fatta in Profilo › Costi fissi: tieniCategorieFissi)
    run(`tieniCategorieFissi()`);
    expect(run('[datiAttivita.categorieFissi, datiAttivita.fissiStelle]')).toEqual([['Mezzi', 'Ufficio', 'Personale', 'Altro'], []]);
    run(`_fogli.length = 0; _scritturaPersa = false; _fermaAlle = 0; _visto.clear(); tocco(false); dbSalva(); tocco(true); datiAttivita.categorieFissi.push('Nuova'); dbSalva(); giraTimer(0); datiAttivita.categorieFissi.pop()`);
    expect(run('_fogli')).toEqual(['finita']);
    run('delete datiAttivita.categorieFissi; delete datiAttivita.fissiStelle');
  });
  // CHIUSO (1/1): i tasti delle notifiche ("Tutto fatto", "Fatto", "Ferma ora") in sola lettura non fanno e non dicono "fatto":
  // sale il foglio "La prova è finita" (13-notifiche.js, eseguiAzioneNotifica).
  it('CHIUSO: a prova finita "Tutto fatto" dalla notifica non segna e non dice «segnato fatto»: sale il foglio', () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80, cosa: 'Siepe' })`);
    finita(); run(`_detti.length = 0; eseguiAzioneNotifica('tuttofatto', { giorno: tra(0) }); giraTimer(0)`);
    expect(run('_detti')).toEqual([]);
    expect(run('lavori[0].fatto')).toBe(false);
    expect(run('_scritture.length')).toBe(0);
    expect(run('_fogli')).toEqual(['finita']);
  });
  it('CHIUSO: a prova finita "Fatto" (promemoria) e "Ferma ora" (cronometro) dalla notifica: niente "fatto", sale il foglio', () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80 }, { id: 6, nome: 'Chiamare Neri', data: tra(0), ora: '15:00', memo: true, fatto: false, prezzo: 0 })`);
    finita(); run(`_detti.length = 0; eseguiAzioneNotifica('memofatto', { id: 6 })`);
    expect(run('_detti')).toEqual([]);
    expect(run('lavori[1].fatto')).toBe(false);
    run(`cronometro = { lavoroId: 5, nome: 'Rossi Mario', inizio: Date.now() - 3600000, pause: [] }; _detti.length = 0; eseguiAzioneNotifica('fermatempo', {}); giraTimer(0)`);
    expect(run('cronometro.lavoroId')).toBe(5);                             // non fermato a metà: niente ore "segnate" solo a schermo
    expect(run('_detti')).toEqual([]);
    expect(run('_scritture.length')).toBe(0);
    expect(run('_fogli')).toEqual(['finita', 'finita']);
    run('cronometro = null');
  });
  // CHIUSO l'1/1 per il PAGAMENTO (07-clienti.js): in sola lettura si apre per rileggerlo, con le caselle ferme e senza Elimina.
  it('CHIUSO: a prova finita un pagamento già segnato si apre per guardarlo (caselle ferme, niente Elimina); toccare una scelta fa salire il foglio', () => {
    run(`pagamenti.push({ id: 1, nome: 'Verdi Carlo', importo: 60, data: tra(-2), nota: 'contanti' })`);
    finita();
    const html = run(`(() => { const pop = { hidden: true, innerHTML: '' }, tasti = {}; const tasto = id => tasti[id] || (tasti[id] = { querySelectorAll: () => [tasti.scelta || (tasti.scelta = {})], querySelector: () => ({}) });
      _finti['pag-pop'] = pop; for (const id of ['pag-chiudi', 'pag-lavori', 'pag-giorno']) _finti[id] = tasto(id); _finti['pag-elimina'] = null;
      try { apriPagamento(pagamenti[0]); tasti.scelta.onclick(); tasti['pag-giorno'].onclick(); } finally { for (const id of ['pag-pop', 'pag-chiudi', 'pag-lavori', 'pag-giorno', 'pag-elimina']) delete _finti[id]; }
      return [pop.hidden, pop.innerHTML]; })()`);
    expect(html[0]).toBe(false);                                            // il foglio del pagamento è aperto
    expect(html[1]).toContain('Verdi Carlo'); expect(html[1]).toContain('value="contanti" placeholder="Es. acconto, in contanti" readonly');
    expect(html[1]).toMatch(/id="pag-importo"[^>]*readonly/);
    expect(html[1]).not.toContain('Elimina pagamento');
    expect(run('_fogli')).toEqual(['finita', 'finita']);                    // solo toccando una scelta (lavoro, giorno) sale "La prova è finita"
    expect(run('[pagamenti.length, pagamenti[0].importo, pagamenti[0].data === tra(-2)]')).toEqual([1, 60, true]);
  });
  it('CHIUSO: a prova finita "Pagato tutto", "In parte" e la spunta Pagato dell’elenco fanno salire il foglio e non dicono più "pagato 150 €"', () => {
    // Prima (07-clienti.js) insieme al foglio si leggeva "Bianchi Anna: pagato 150 €", e niente era salvato.
    run(`lavori.push({ id: 1, nome: 'Bianchi Anna', data: tra(-3), fatto: true, prezzo: 150, cosa: 'Taglio prato' })`);
    finita();
    run(`_fogli.length = 0; _detti.length = 0; var _ds = disegnaScheda; disegnaScheda = () => {}; schedaNome = 'Bianchi Anna';
      try { pagaTutto({ disabled: false }); pagaParte(); segnaPagato({ dataset: { nome: 'Bianchi Anna' }, classList: { contains: () => false, add() {} } }); } finally { disegnaScheda = _ds; }`);
    expect(run('_fogli')).toEqual(['finita', 'finita', 'finita']);
    expect(run('[pagamenti.length, _detti.filter(t => /pagato/i.test(t)).length]')).toEqual([0, 0]);
  });
  // BUCO (PICCOLO), resta per la SPESA: apriSpesa ferma anche la lettura (08-lavori-e-conti.js:540).
  it('CHIUSO: a prova finita una spesa già segnata si apre per guardarla; quella nuova fa salire il foglio', () => {
    finita();
    run(`_fogli.length = 0; _fermaAlle = 0; try { apriSpesa({ id: 1, nome: 'Benzina', importo: 45.5, data: tra(-1) }); } catch (e) {}`);
    expect(run('_fogli')).toEqual([]);
    run(`_fogli.length = 0; _fermaAlle = 0; try { apriSpesa(); } catch (e) {}`);
    expect(run('_fogli')).toEqual(['finita']);
  });
  it('CHIUSO: a prova finita il cronometro rimasto acceso si può spegnere (una domanda; le ore non si segnano, il lavoro non cambia)', async () => {
    run(`lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), ora: '10:00', fatto: false, prezzo: 80, durata: 2 })`);
    run(`cronometro = { lavoroId: 5, nome: 'Rossi Mario', inizio: Date.now() - 3600000, pause: [] }; dbSalva()`);
    finita();
    run(`globalThis._chiesto = null; chiediConferma = o => { _chiesto = o; return Promise.resolve(true); }; _fogli.length = 0`);
    expect(run(`fermaCronometro('salva')`)).toBe('La prova è finita');
    await new Promise(r => setTimeout(r, 0));
    expect(run('_chiesto.titolo')).toBe('Spengo il cronometro?');
    expect(run('cronometro')).toBe(null);
    expect(run('lavori.find(l => l.id === 5).durata')).toBe(2);            // nessuna ora segnata
    expect(run('_fogli')).toEqual([]);                                     // e niente foglio "La prova è finita"
    expect(run(`scritturaFerma([{ chiave: 'cronometro', valore: '' }])`)).toBe(true);   // il resto resta fermo: passa solo quella riga (00-archivio)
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
  it('CHIUSO: account fermato, Parla è fermo come i tasti: sale il foglio "Account fermato"', () => {
    run(`entra(); ricordaPiano(server('bloccato', null))`);
    expect(run('pianoAdesso().tipo')).toBe('bloccato');
    expect(run('fermaParla()')).toBe(true);
    expect(run('_fogli')).toEqual(['bloccato']);
    expect(run('fermaSegnare()')).toBe(true);
    expect(run('_fogli')).toEqual(['bloccato', 'bloccato']);
    expect(run(`testiFoglioPiano('bloccato').titolo`)).toBe('Account fermato');
    // se una frase arriva lo stesso al server e lui la rifiuta, l'avviso non dice più "I tasti funzionano come sempre"
    expect(leggi('js/05c-chiamate-assistente.js')).toContain("err.motivo === 'bloccato' ? '.' : '. I tasti funzionano come sempre.'");
  });
  // BUCO (PICCOLO): Impostazioni › Assistente vocale dice "Attivo" a chi ha l'account fermato.
  it('CHIUSO: account fermato, la riga "Assistente vocale" dice «Fermo»', () => {
    run(`entra(); _pianoFinto = 'bloccato'`);
    expect(run(`tutteVociImp().find(v => v.id === 'chiave-ai').valore()`)).toBe('Fermo');
    run(`_pianoFinto = 'pro'`);
    expect(run(`tutteVociImp().find(v => v.id === 'chiave-ai').valore()`)).toBe('Attivo');
  });
  // BUCO (PICCOLO): un Pro che ha pagato e resta senza campo più di 7 giorni dopo il rinnovo legge "Prova finita" e
  // "La prova è finita": non ha mai avuto una prova in corso. Giusto: "Abbonamento da controllare: serve internet".
  it('CHIUSO: Pro senza campo oltre il margine: l\'app gli dice che serve internet per controllare l\'abbonamento (non «Prova finita»)', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'pro', fino: tra(-8), visto: tra(-8), stripe: true })`);
    expect(run('pianoAdesso().tipo')).toBe('finita');                       // resta in sola lettura finché non sente il server
    expect(run('rigaPiano()')).toBe('Dimmelo Pro · serve internet per controllarlo');
    expect(run('abbValore()')).toBe('Da controllare');
    expect(run(`testiFoglioPiano('finita').titolo`)).toBe('Serve internet per controllare l’abbonamento');
    expect(run(`avvisoProva().titolo`)).toBe('Serve internet per controllare l’abbonamento');
    expect(run(`tutteVociImp().find(v => v.id === 'chiave-ai').valore()`)).toBe('Serve internet');
    expect(run(`[rigaPiano(), abbValore(), testiFoglioPiano('finita').titolo + testiFoglioPiano('finita').testo, abbCosaHai(pianoAdesso())].join(' ')`)).not.toMatch(/[Pp]rova/);
    // la prova finita davvero resta com'era
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: tra(-1), visto: tra(-1) })`);
    expect(run('rigaPiano()')).toBe('Prova finita · per segnare serve Pro');
    expect(run(`testiFoglioPiano('finita').titolo`)).toBe('La prova è finita');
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
  it('CHIUSO: piano con un tipo sconosciuto: vale come appena entrato (prova in attesa del server), e lo si richiede al server', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'oro', fino: null }); _pianoChiestoAlle = Date.now()`);
    expect(run('rigaPiano()')).toBe('Prova');
    expect(run('abbValore()')).toBe('Prova');
    expect(run('soloLettura()')).toBe('');
    expect(run('pianoGratis()')).toBe(true);                                  // mai Pro per sbaglio
    expect(run('_pianoChiestoAlle')).toBe(0);                                 // alla prima occasione si richiede
  });
  it('CHIUSO: piano con una data rovinata: mai «NaN giorni», mai una schermata rotta', () => {
    run(`entra(); scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: 'abc' })`);
    expect(run('rigaPiano()')).toBe('Prova');
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'pro', fino: 'abc' })`);
    expect(sicuro('rigaPiano()')).toBe('Dimmelo Pro');
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: 20270101 })`);
    expect(sicuro('pianoAdesso().tipo')).toBe('prova');
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: '2027-13-45', visto: 12, giorno: {} })`);
    expect(sicuro('[pianoAdesso().tipo, rigaPiano()]')).toEqual(['prova', 'Prova']);
    for (const cosa of ['abbValore()', 'abbCosaHai(pianoAdesso())', 'soloLettura()', 'avvisoProva()', 'limitiGratis().clienti']) expect(String(sicuro(cosa)), cosa).not.toMatch(/ROTTO|NaN/);
    // una data buona conta i giorni come sempre
    run(`scriviPiano({ di: 'marco@gmail.com', tipo: 'prova', fino: tra(3), visto: tra(0) })`);
    expect(run('rigaPiano()')).toBe('Prova · ti restano 3 giorni');
  });
});

// ============================================================================================================
describe('3 · IMPOSTAZIONI E PROFILO', () => {
  // BUCO (PICCOLO): in fondo alle Impostazioni c'è "Cerca aggiornamenti", ma la lente non la trova: le parole ci sono
  // (PAROLE_CERCA.info) ma la voce "info" è fuori dall'elenco (IMP_FUORI) e la lente non la guarda.
  it('CHIUSO: la lente trova "aggiornamenti" (porta in fondo alle Impostazioni, su "Cerca aggiornamenti")', () => {
    run(`_pianoFinto = 'pro'`);
    expect(run('PAROLE_CERCA.info')).toContain('aggiornamenti');
    expect(run(`cercaNelleVoci('aggiornamenti').map(x => x.nome + '/' + x.dove)`)).toEqual(['Cerca aggiornamenti/Impostazioni']);
    expect(run(`cercaNelleVoci('aggiorna').length`)).toBe(1);
    expect(run(`cercaNelleVoci('versione').some(x => x.v.id === 'info')`)).toBe(true);
    expect(run('apriVoceTrovata.toString()')).toContain(`if (id === 'info')`);
  });
  it('CHIUSO: nei gruppi delle Impostazioni non resta il nome di nessuna voce tolta', () => {
    const ids = run('tutteVociImp().map(v => v.id)');
    const nominate = run('GRUPPI_IMPOSTAZIONI.flatMap(g => g[1])');
    expect(nominate.filter(id => !ids.includes(id))).toEqual([]);
  });
  it('a posto: ogni voce delle Impostazioni e del Profilo si trova con la lente scrivendo il suo nome', () => {
    run(`_pianoFinto = 'pro'`);
    expect(run(`vociCercabili().filter(x => !cercaNelleVoci(x.nome).some(y => y.v.id === x.v.id)).map(x => x.v.id)`)).toEqual([]);
    // parole della lente che non portano a nessuna voce: nessuna (1/1: anche 'info' ora si trova)
    expect(run(`Object.keys(PAROLE_CERCA).filter(k => !vociCercabili().some(x => x.v.id === k))`)).toEqual([]);
  });
  // BUCO (PICCOLO): la scritta del Profilo promette 5 scelte con la stella anche in prova, dove sono 3 e le stelle non ci sono.
  it('CHIUSO: in prova il Profilo dice quante scelte vede davvero (3); la frase sulla stella solo a chi è Pro', () => {
    prova();
    expect(run('GRUPPI_PROFILO[2][1]()')).toBe('Le parole che l’app ti propone. Ne vedi 3 subito a vista.');
    expect(run('GRATIS_BASE.comuni')).toBe(3);
    run(`_pianoFinto = 'pro'`);
    expect(run('GRUPPI_PROFILO[2][1]()')).toBe('Le parole che l’app ti propone. Con la stella ne tieni 5 subito a vista.');
  });
});

// ============================================================================================================
describe('4 · NOTIFICHE', () => {
  beforeEach(() => run(notifichePulite));
  // CHIUSO (1/1): un lavoro di più giorni avvisa in OGNI suo giorno ("Oggi…" e "Si parte"). La sera "non è segnato fatto" (e "Tutto fatto")
  // vale solo l'ultimo giorno: a metà cantiere non è una dimenticanza.
  it('CHIUSO: lavoro di tre giorni: le notifiche arrivano tutti e tre i giorni', () => {
    run(`lavori.push({ id: 4, nome: 'Villa Verdi', data: '2027-05-10', date: ['2027-05-10', '2027-05-11', '2027-05-12'], durata: 24, ora: '08:00', fatto: false, prezzo: 900, cosa: 'Potatura' })`);
    expect(run(`giorniDel(lavori[0]).map(g => g[0])`)).toEqual(['2027-05-10', '2027-05-11', '2027-05-12']);
    expect(run(`notificaMattina('2027-05-10').titolo`)).toBe('Oggi 1 lavoro · primo alle 8:00');
    expect(run(`notificaMattina('2027-05-11').titolo`)).toBe('Oggi 1 lavoro · primo alle 8:00');
    expect(run(`notificaMattina('2027-05-13')`)).toBe(null);
    expect(run(`prossimeNotifiche(new Date(2027, 4, 10, 0, 0), 3).map(n => n.chiave)`)).toEqual(['mattina-2027-05-10', 'parti-4-2027-05-10-08:00', 'mattina-2027-05-11', 'parti-4-2027-05-11-08:00', 'mattina-2027-05-12', 'parti-4-2027-05-12-08:00', 'sera-2027-05-12']);
    expect(run(`prossimeNotifiche(new Date(2027, 4, 10, 0, 0), 3).filter(n => n.momento === 'parti').map(n => n.giorno)`)).toEqual(['2027-05-10', '2027-05-11', '2027-05-12']);
    // "Tutto fatto" a metà cantiere non lo chiude; l'ultimo giorno sì
    prova(); run(`eseguiAzioneNotifica('tuttofatto', { giorno: '2027-05-11' })`);
    expect(run(`lavori[0].fatto`)).toBe(false);
    run(`eseguiAzioneNotifica('tuttofatto', { giorno: '2027-05-12' })`);
    expect(run(`lavori[0].fatto`)).toBe(true);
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
  it('CHIUSO: la guida dice che il messaggio compare «in alto», come nell\'app', () => {
    expect(leggi('css/08-ultime-regole.css')).toMatch(/\.avviso \{ top: [^}]*bottom: auto !important/);
    const tutta = [leggi('js/15-manuale.js'), m1, m2, m3].join('\n');
    expect(tutta.split('\n').filter(r => /messaggio in basso|in basso compare|in basso leggi|in basso ti dice|risponde in basso|compare in basso|Annulla in basso|in basso, (leggi|accanto)/.test(r))).toEqual([]);
    expect(tutta.split('\n').filter(r => /messaggio in alto|in alto compare/.test(r)).length).toBeGreaterThanOrEqual(10);
    expect(leggi('js/10-voci-impostazioni.js')).not.toContain('in basso compare');
    expect(leggi('js/10-voci-impostazioni.js')).toContain('in alto compare <b>Manda il conto</b>');
  });
  it('CHIUSO: la guida non promette più cose che non ci sono o che in prova sono chiuse', () => {
    const articolo = (testo, id) => testo.split('\n').filter(r => r.includes(`id: '${id}'`) || false).join('\n') + testo.slice(testo.indexOf(`id: '${id}'`), testo.indexOf('{ id:', testo.indexOf(`id: '${id}'`) + 5));
    expect(m2).not.toContain('quante tasse devo mettere da parte?');        // Parla non risponde alle domande: la frase d'esempio non c'è più
    const pag = articolo(m2, 'pag-correggi');
    expect(pag).not.toMatch(/Tocca <b>Salva<\/b>|mT\('Salva'\)|→ Salva/);   // correggere un pagamento: si salva da solo, come nell'app
    expect(pag).toContain('si salva da solo');
    expect(leggi('js/07-clienti.js')).toContain("avvisa('Pagamento corretto'");
    expect(m1).not.toContain('scrivici dalla stessa pagina');               // in prova e a prova finita "Scrivici" in quella pagina non c'è
    expect(m1).toContain('scrivici da Impostazioni → Segnala un problema');
    expect(m3).not.toContain('la voce di Parla');                           // voce tolta
    expect(m2).toContain('con Dimmelo Pro ne aggiungi quante vuoi (in prova ne hai 3 a un tocco)');
    expect(articolo(m2, 'sol-conto')).toContain('Il conto al cliente è in <b>Dimmelo Pro</b>');   // in prova ha il lucchetto
    expect(m3).toContain('È in Dimmelo Pro (in prova ha il lucchetto). Mai (di base)');
    expect(m3).toContain('In prova: 1 collaboratore e 1 dipendente');
    expect(m1).toContain('La vista Anno è in Dimmelo Pro');
    expect(m2).not.toContain('<b>Condividi</b> → <b>Lavori</b>');           // l'app si chiama Dimmelo
    expect(m3).not.toMatch(/Per creare il PDF serve internet/);             // il PDF si crea sul telefono
    expect(m3).toContain('ti chiede di entrare con Google, poi riparte la guida');
    expect(m1).not.toContain('un cerchio a destra');                        // è la spunta
  });
  it('CHIUSO (1/1): la visita guidata conta i passi uno per uno (prima due passi erano tutti e due «3 di 8»)', () => {
    expect(run('PASSI_TOTALI')).toBe(run('PASSI_GUIDA.length + FOGLI_TE'));
    expect(run('PASSI_GUIDA.some(p => "n" in p)')).toBe(false);
    expect(run(`lineette(3, 'x')`)).toContain('3 di 9');
  });
  it('CHIUSO: parole fuori dal vocabolario («Cancellato», «Costo registrato», «scartato», «Cancella») tolte', () => {
    expect(leggi('js/23-attrezzi.js')).not.toMatch(/Cancellato: /);         // CHIUSO (1/1): ora "Eliminato: …"
    expect(leggi('js/03d-frase-dettata-e-conferme.js')).not.toContain('Costo registrato');   // CHIUSO (1/1): ora "Spesa salvata: …"
    expect(leggi('js/11b-preventivi.js')).not.toContain('Preventivo scartato'); // CHIUSO (1/1): ora "Preventivo eliminato"
    expect(leggi('js/22-segnala.js')).not.toMatch(/Cancella gli errori|Errori cancellati/);   // CHIUSO (1/1): ora "Elimina gli errori annotati" e "Errori eliminati"
    expect(leggi('js/10-voci-impostazioni.js')).not.toMatch(/'Cancella tutto'|pLink\('Togli', 'id="logo-togli"/);   // CHIUSO (1/1): "Elimina tutto", "Elimina" (il logo)
  });
});
