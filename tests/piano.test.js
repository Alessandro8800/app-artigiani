// (24/12) I piani nell'app: Prova gratis, Dimmelo Pro e i limiti del gratis (20 clienti, 2 preventivi al mese,
// niente Report avanzato, Parla fermo). Il piano lo dice il server; il telefono lo tiene in memoria.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
beforeEach(() => {
  run(`_pianoFinto = ''; scriviPiano(null); ACCOUNT = null;
    lavori.length = 0; pagamenti.length = 0; preventivi.length = 0; Object.keys(extra).forEach(k => delete extra[k]);
    var entra = () => { ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' }; };
    var server = (tipo, fino, altro) => ({ piano: { tipo, fino: fino || null }, prezzi: { mese: 10, anno: 99 }, gratis: { clienti: 25, preventivi_mese: 2 }, ...(altro || {}) });
    var clienti = n => { for (let i = 1; i <= n; i++) lavori.push({ id: 1000 + i, nome: 'Cliente ' + i, data: tra(-i), fatto: true, prezzo: 50, cosa: 'Taglio prato' }); };`);
});
const piano = () => run('pianoAdesso().tipo');

describe('l\'app sa il suo piano', () => {
  it('chi non è entrato ("Prima la provo") è fuori: stessi limiti del gratis', () => {
    expect(piano()).toBe('fuori');
    expect(run('pianoGratis()')).toBe(true);
  });
  it('appena entrato, prima che il server risponda: prova', () => {
    run('entra()');
    expect(piano()).toBe('prova');
  });
  it('la risposta del server resta in memoria, con i giorni che mancano', () => {
    run(`entra(); ricordaPiano(server('prova', tra(12)))`);
    expect(run('pianoAdesso()')).toMatchObject({ tipo: 'prova', giorni: 12 });
    expect(run('rigaPiano()')).toBe('Prova · ti restano 12 giorni');
    expect(run('pianoGratis()')).toBe(true)   // (31/12) la prova ha i limiti dal primo giorno;
  });
  it('senza campo il telefono se ne accorge da solo: prova con la data passata = finita', () => {
    run(`entra(); ricordaPiano(server('prova', tra(-1)))`);
    expect(piano()).toBe('finita');
    expect(run('rigaPiano()')).toBe('Prova finita · per segnare serve Pro');
  });
  it('Pro fino a una data; scaduto torna gratis', () => {
    // (1/1) la data si calcola da oggi: scritta a mano (il 24 gennaio 2027) il test falliva dal 25 al 31 gennaio 2027
    run(`entra(); ricordaPiano(server('pro', tra(20)))`);
    expect(run('rigaPiano()')).toMatch(/^Dimmelo Pro · fino al \d+ [a-z]+$/);
    run(`ricordaPiano(server('pro', tra(-3)))`);
    expect(piano()).toBe('pro');   // (31/12) senza campo il giorno del rinnovo: 7 giorni di margine
    run(`ricordaPiano(server('pro', tra(-9)))`);
    expect(piano()).toBe('finita');
    run(`ricordaPiano(server('pro', null))`);
    expect(run('rigaPiano()')).toBe('Dimmelo Pro');
  });
  it('il piano in memoria è di chi è entrato: un altro account non lo eredita, e uscendo si torna fuori', () => {
    run(`entra(); ricordaPiano(server('pro', null)); ACCOUNT = { gettone: 'g-2', email: 'luca@gmail.com' }`);
    expect(piano()).toBe('prova');
    run('ACCOUNT = null');
    expect(piano()).toBe('fuori');
  });
  it('all\'apertura chiede il piano al server, col gettone', async () => {
    run(`entra(); var _chieste = []; fetch = async (url, o) => { _chieste.push({ url, o }); return { ok: true, json: async () => server('finita', tra(-5), { prezzi: { mese: 12, anno: 120 } }) }; }`);
    await run('aggiornaPiano(true)');
    expect(run('_chieste[0].url')).toContain('/account/io');
    expect(run('_chieste[0].o.headers.Authorization')).toBe('Bearer g-1');
    expect(piano()).toBe('finita');
    expect(run('prezziPiano()')).toEqual({ mese: 12, anno: 120 });
  });
  it('senza internet vale quello in memoria', async () => {
    run(`entra(); ricordaPiano(server('prova', tra(5))); fetch = () => Promise.reject(new Error('niente campo'))`);
    await run('aggiornaPiano(true)');
    expect(piano()).toBe('prova');
  });
  it('il server dice "prova finita" e il telefono non lo sapeva: da lì lo sa', () => {
    run(`entra(); ricordaPiano(server('prova', tra(5))); problemaAI({ motivo: 'prova_finita' })`);
    expect(piano()).toBe('finita');
  });
});

describe('i prezzi arrivano dal server', () => {
  it('prima che arrivino valgono 10 € al mese e 99 € all\'anno', () => {
    expect(run('prezziPiano()')).toEqual({ mese: 10, anno: 99 });
    expect(run('mesiGratisAnno()')).toBe('2 mesi gratis');
  });
  it('se il titolare cambia i prezzi nel pannello cambiano le scritte, e i mesi offerti si dicono solo se è vero', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1), { prezzi: { mese: 12, anno: 132 } }))`);
    expect(run('mesiGratisAnno()')).toBe('1 mese gratis');
    expect(run(`testiFoglioPiano('parla').testo`)).toContain('12 € al mese');
    run(`ricordaPiano(server('finita', tra(-1), { prezzi: { mese: 10, anno: 120 } }))`);
    expect(run('mesiGratisAnno()')).toBe('');
  });
});

describe('Parla a prova finita', () => {
  it('solo a prova finita sale il foglio; in prova, in Pro e senza account no', () => {
    expect(run('fermaParla()')).toBe(false);   // fuori: si apre Entra, come prima
    run(`entra(); ricordaPiano(server('prova', tra(3)))`);
    expect(run('fermaParla()')).toBe(false);
    run(`ricordaPiano(server('pro', null))`);
    expect(run('fermaParla()')).toBe(false);
    // (30/12) gratis: 5 frasi al giorno. Il telefono ferma Parla solo dopo che il server ha detto "finite", e solo per oggi
    run(`var _lsPrima = { ...localStorage }, _ls = {}; localStorage.getItem = k => (k in _ls ? _ls[k] : null); localStorage.setItem = (k, v) => { _ls[k] = String(v); }; localStorage.removeItem = k => { delete _ls[k]; };`);
    run(`ricordaPiano(server('prova', tra(9))); localStorage.removeItem(CHIAVE_FRASI_FINITE)`);
    expect(run('fermaParla()')).toBe(false);
    run(`problemaAI({ motivo: 'frasi_gratis' })`);
    expect(run('fermaParla()')).toBe(true);
    expect(run(`testiFoglioPiano('parla').titolo`)).toBe('Le 5 frasi di oggi sono finite');
    run(`ricordaPiano(server('finita', tra(-1))); localStorage.removeItem(CHIAVE_FRASI_FINITE)`);   // (31/12) a prova finita è fermo e basta
    expect(run('fermaParla()')).toBe(true);
    expect(run(`testiFoglioPiano('finita').titolo`)).toBe('La prova è finita');
    run(`ricordaPiano(server('prova', tra(9)))`);
    run(`localStorage.setItem(CHIAVE_FRASI_FINITE, tra(-1))`);   // ieri: oggi si riparte
    expect(run('fermaParla()')).toBe(false);
    run(`Object.assign(localStorage, _lsPrima)`);
  });
});

describe('massimo 25 clienti in prova', () => {
  it('con 24 clienti il venticinquesimo entra, il ventiseiesimo no', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9))); clienti(24)`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(false);
    run('clienti(25)');
    expect(run('clientiConosciuti().length')).toBe(25);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(true);
  });
  it('un lavoro per un cliente che c\'è già passa sempre, anche scritto diverso', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1))); clienti(20)`);
    expect(run(`clienteNuovoFermo('Cliente 7')`)).toBe(false);
    expect(run(`clienteNuovoFermo('cliente 7 ')`)).toBe(false);
  });
  it('chi ne ha già di più li tiene tutti: non si nasconde e non si cancella niente', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1))); clienti(35)`);
    expect(run('clientiConosciuti().length')).toBe(35);
    expect(run(`clienteNuovoFermo('Cliente 33')`)).toBe(false);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(true);
  });
  it('contano anche i clienti presi dalla rubrica senza lavori', () => {
    run(`clienti(24); prendiExtra('Dalla Rubrica').registrato = true`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(true);   // non entrato: stessi limiti
  });
  it('in prova il limite c\'è, in Pro no', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9))); clienti(40)`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(true);
    run(`ricordaPiano(server('pro', null))`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(false);
  });
  it('dalla rubrica: i nuovi oltre il limite restano fuori, quelli già clienti no', () => {
    run('clienti(25)');
    expect(run(`prendiClienteInizio('Nuovo Tizio', '333 1234567')`)).toBe(null);
    expect(run(`prendiClienteInizio('Cliente 3', '333 1234567')`)).toBe('Cliente 3');
    expect(run('clientiConosciuti().length')).toBe(25);
    expect(run('clientiLasciatiFuori()')).toBe(1);
  });
  it('a voce: "nuovo cliente" oltre il limite non nasce', () => {
    run('clienti(25)');
    const r = run(`ATTREZZI.find(a => a.nome === 'nuovo_cliente').fai({ nome: 'Mario Verdi', telefono: '3331234567' }, { fatti: [], fatte: [], annulla: [] })`);
    expect(r.errore).toContain('in prova');
    expect(run('clientiConosciuti().length')).toBe(25);
  });
});

describe('2 preventivi al mese col piano gratis', () => {
  it('contano solo quelli di questo mese', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9)));
      preventivi.push({ id: 1, data: tra(0), voci: [] }, { id: 2, data: '2020-01-10', voci: [] })`);
    expect(run('preventiviDelMese()')).toBe(1);
    expect(run('fermaPreventivoNuovo()')).toBe(false);
    run(`preventivi.push({ id: 3, data: tra(0), voci: [] })`);
    expect(run('fermaPreventivoNuovo()')).toBe(true);
  });
  it('in prova 2 al mese, in Pro quanti se ne vuole', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9))); for (let i = 0; i < 6; i++) preventivi.push({ id: i, data: tra(0), voci: [] })`);
    expect(run('fermaPreventivoNuovo()')).toBe(true);
    run(`ricordaPiano(server('pro', null))`);
    expect(run('fermaPreventivoNuovo()')).toBe(false);
  });
});

describe('niente Report avanzato col piano gratis', () => {
  it('gratis: il tasto apre il foglio; in prova e in Pro si apre il Report', () => {
    expect(run('fermaReport()')).toBe(true);
    run(`entra(); ricordaPiano(server('pro', null))`);
    expect(run('fermaReport()')).toBe(false);
    run(`ricordaPiano(server('finita', tra(-1)))`);
    expect(run('fermaReport()')).toBe(true);
    expect(run(`testiFoglioPiano('report').titolo`)).toBe('Il Report avanzato è in Dimmelo Pro');
  });
});

describe('il pagamento ha un punto solo', () => {
  // (30/12) Con Stripe: l'app chiede al server la pagina di pagamento. Solo se il server dice "pagamenti non attivi" (503) si fa come prima.
  it('chiede al server la pagina di pagamento; se i pagamenti non sono attivi apre WhatsApp col prezzo e l\'email', async () => {
    run(`entra(); var _aperti = []; window.open = u => { _aperti.push(u); }; var _chiesto = []; var _fetchVero = globalThis.fetch;
      fetch = async (u, o) => { _chiesto.push([u, o && o.body]); return { ok: false, status: 503, json: async () => ({}) }; }`);
    await run(`vaiAPagare('mese')`); await run(`vaiAPagare('anno')`);
    const chiesto = run('_chiesto');
    expect(chiesto[0][0]).toContain('/account/paga'); expect(chiesto[0][1]).toBe('{"ogni":"mese"}'); expect(chiesto[1][1]).toBe('{"ogni":"anno"}');
    const [mese, anno] = run('_aperti').map(decodeURIComponent);
    expect(mese).toContain('wa.me/393455043446');
    expect(mese).toContain('10 € al mese');
    expect(mese).toContain('marco@gmail.com');
    expect(anno).toContain('99 € all’anno');
    // un errore vero di Stripe NON apre WhatsApp: dice di riprovare
    run(`_aperti.length = 0; fetch = async () => ({ ok: false, status: 502, json: async () => ({}) })`);
    await run(`vaiAPagare('mese')`);
    expect(run('_aperti.length')).toBe(0);
    run(`fetch = _fetchVero`);
  });
});

// (25/12) La voce "Abbonamento" delle Impostazioni: tutto quello che serve per gestirlo, anche disdire
describe('la voce Abbonamento', () => {
  const pagina = () => run('var _el = {}; disegnaAbbonamento(_el); _el.innerHTML');
  it('sulla riga delle Impostazioni si legge il piano in due parole', () => {
    expect(run('abbValore()')).toBe('Da iniziare');
    run(`entra(); ricordaPiano(server('prova', tra(12)))`); expect(run('abbValore()')).toBe('Prova');
    run(`ricordaPiano(server('pro', tra(20)))`); expect(run('abbValore()')).toBe('Dimmelo Pro');
    run(`ricordaPiano(server('finita', tra(-2)))`); expect(run('abbValore()')).toBe('Prova finita');
  });
  it('chi non è entrato: il tasto è Entra con Google, e niente da disdire', () => {
    const h = pagina();
    expect(h).toContain('Entra con Google');
    expect(h).not.toContain('Disdici');
  });
  it('in prova: niente testo sopra, la carta con Mese e Anno e Passa a Pro', () => {
    run(`entra(); ricordaPiano(server('prova', tra(12)))`);
    const h = pagina();
    expect(h).not.toContain('p-testo');   // (31/12, il titolare) via il testone
    expect(h).toContain('data-pro-ogni="anno"');
    expect(h).not.toContain('Scrivici');
    expect(h).toContain('Passa a Pro');
    expect(h).not.toContain('abb-disdici');
  });
  it('a prova finita: i limiti del gratis e Passa a Pro', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-3)))`);
    const h = pagina();
    expect(h).toContain('Prova finita');
    expect(h).toContain('Passa a Pro');
  });
  it('in Pro con la scadenza: i pagamenti, la data del prossimo e il tasto per disdire', () => {
    run(`entra(); ricordaPiano(server('pro', tra(20))); _abbPagamenti = [{ quando: '2026-12-01T10:00:00.000Z', importo: 10, mesi: 1, fino: tra(20) }]; _abbDi = ACCOUNT.email`);
    const h = pagina();
    expect(h).toContain('Pagamenti e ricevute');
    expect(h).toContain('10 € · 1 mese');
    expect(h).toContain('Il prossimo pagamento è entro il');
    expect(h).toContain('abb-disdici');
    expect(h).not.toContain('Passa a Pro');
  });
  it('i pagamenti di un altro account non si vedono', () => {
    run(`entra(); ricordaPiano(server('pro', tra(20))); _abbPagamenti = [{ quando: '2026-12-01T10:00:00.000Z', importo: 10, mesi: 1 }]; _abbDi = 'altro@gmail.com'`);
    expect(pagina()).not.toContain('I tuoi pagamenti');
  });
  it('Pro regalato, senza scadenza: niente da disdire', () => {
    run(`entra(); ricordaPiano(server('pro', null))`);
    const h = pagina();
    expect(h).toContain('non c’è niente da disdire');
    expect(h).not.toContain('abb-disdici');
  });
  it('disdire: lo chiede al server col gettone; resta Pro fino alla data, e può ripensarci', async () => {
    run(`entra(); ricordaPiano(server('pro', tra(20))); var _chieste = [];
      fetch = async (url, o) => { _chieste.push({ url, o }); return { ok: true, json: async () => ({ ...server('pro', tra(20)), piano: { tipo: 'pro', fino: tra(20), disdetto: url.endsWith('/disdici') } }) }; }`);
    expect(await run('cambiaDisdetta(true, {})')).toBe(true);
    expect(run('_chieste[0].url')).toContain('/account/disdici');
    expect(run('_chieste[0].o.method')).toBe('POST');
    expect(run('_chieste[0].o.headers.Authorization')).toBe('Bearer g-1');
    expect(run('pianoAdesso()')).toMatchObject({ tipo: 'pro', disdetto: true });
    expect(run('pianoGratis()')).toBe(false);
    const h = pagina();
    expect(h).toContain('Hai disdetto');
    expect(h).toContain('Ci ho ripensato');
    expect(h).not.toContain('abb-disdici');
    expect(await run('cambiaDisdetta(false, {})')).toBe(true);
    expect(run('_chieste[1].url')).toContain('/account/riattiva');
    expect(run('pianoAdesso().disdetto')).toBe(false);
  });
  it('senza internet la disdetta non parte e il piano non cambia', async () => {
    run(`entra(); ricordaPiano(server('pro', tra(20))); fetch = () => Promise.reject(new Error('niente campo'))`);
    expect(await run('cambiaDisdetta(true, {})')).toBe(false);
    expect(run('pianoAdesso().disdetto')).toBe(false);
  });
  it('aprendo la voce chiede al server piano e pagamenti', async () => {
    run(`entra(); var _chieste = []; fetch = async (url, o) => { _chieste.push({ url, o }); return { ok: true, json: async () => ({ ...server('pro', tra(9)), pagamenti: [{ quando: '2026-12-01T10:00:00.000Z', importo: 99, mesi: 12 }] }) }; }`);
    await run('apriAbbonamento({})');
    expect(run('_chieste[0].url')).toContain('/account/abbonamento');
    expect(run('_abbPagamenti')).toHaveLength(1);
    expect(pagina()).toContain('99 € · 12 mesi');
  });
});

// (30/12) Trovato dal titolare alla prima prova: "Carta e ricevute" non compariva, perché pianoAdesso perdeva per strada "stripe"
describe('Carta e ricevute', () => {
  it('compare a chi ha pagato con carta, non agli altri', () => {
    run(`entra(); scriviPiano({ di: ACCOUNT.email, tipo: 'pro', fino: '2099-01-01', stripe: true, visto: tra(0) })`);
    expect(run('pianoAdesso().stripe')).toBe(true);
    expect(run('var _el = {}; disegnaAbbonamento(_el); _el.innerHTML')).toContain('Carta e ricevute');
    run(`scriviPiano({ di: ACCOUNT.email, tipo: 'pro', fino: '2099-01-01', visto: tra(0) })`);
    expect(run('var _el = {}; disegnaAbbonamento(_el); _el.innerHTML')).not.toContain('Carta e ricevute');
  });
});

// (30/12) I lucchetti del gratis: le cose belle e quelle che fanno incassare. In prova e in Pro non si ferma niente.
describe('i lucchetti del piano gratis', () => {
  const gratis = () => run(`entra(); ricordaPiano(server('finita', tra(-1)))`);
  const prova = () => run(`entra(); ricordaPiano(server('prova', tra(9)))`);
  const pro = () => run(`entra(); ricordaPiano(server('pro', null))`);
  beforeEach(() => run(`DIPENDENTI.length = 0; chiudiFoglioPiano()`));

  it('i limiti di base, se il server non li ha ancora detti: 5 frasi, 2 preventivi, 10 clienti, 3 lavori veloci, 1 + 1 persone', () => {
    expect(run('limitiGratis()')).toEqual({ frasi_giorno: 5, preventivi_mese: 2, clienti: 25, comuni: 3, collaboratori: 1, dipendenti: 1 });
    run(`entra(); ricordaPiano(server('finita', tra(-1), { gratis: { clienti: 12, comuni: 4 } }))`);
    expect(run('limitiGratis()')).toMatchObject({ clienti: 12, comuni: 4, collaboratori: 1, frasi_giorno: 5 });
  });
  it('promemoria di pagamento: nel gratis al posto di WhatsApp c\'è il lucchetto; la telefonata resta; in prova e in Pro parte', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-40), fatto: true, prezzo: 220, cosa: 'Taglio siepe' }); extra['Rossi'] = { tel: '333 1234567' }`);
    const az = quale => run(`(a => ({ tipo: a.tipo, link: a.link || '', etichetta: a.etichetta }))(azioneSollecito(datiCliente('Rossi'), conto('Rossi'), '${quale}'))`);
    gratis();
    expect(az('primo')).toEqual({ tipo: 'pro', link: '', etichetta: 'Manda con Pro' });
    expect(az('chiama').tipo).toBe('tel');
    expect(run(`htmlTastoSollecito(azioneSollecito(datiCliente('Rossi'), conto('Rossi'), 'primo'))`)).toContain('data-piano-blocco="solleciti"');
    const f = run(`testiFoglioPiano('solleciti', 'Rossi')`);
    expect(f.titolo).toBe('Rossi ti deve 220 €');
    expect(f.anteprima).toContain('220');   // il messaggio c'è e si legge: non parte
    prova(); expect(az('primo').tipo).toBe('pro');
    pro(); expect(az('primo').link).toContain('wa.me');
  });
  it('il colore dei tasti: nel gratis si ferma, in prova e in Pro no (il tema chiaro/scuro è libero)', () => {
    gratis(); expect(run('fermaColore()')).toBe(true);
    prova(); expect(run('fermaColore()')).toBe(true);
    pro(); expect(run('fermaColore()')).toBe(false);
  });
  it('lavori veloci: nel gratis a un tocco ce ne sono 3, in Pro fino a 5; nessuno viene cancellato', () => {
    const quanti = run('LAVORI_COMUNI.length');
    gratis(); expect(run('lavoriPrincipali().length')).toBe(Math.min(3, quanti));
    expect(run('LAVORI_COMUNI.length')).toBe(quanti);
    pro(); expect(run('lavoriPrincipali().length')).toBe(Math.min(5, quanti));
  });
  it('tutte le scelte veloci: nel gratis 3 a un tocco più "Altro" e quella già scelta; le altre dietro il lucchetto', () => {
    const tutti = ['Carburante', 'Attrezzi nuovi', 'Manutenzione mezzi', 'Assicurazione', 'Telefono', 'Commercialista', 'Altro'];
    const chips = attivo => run(`chipsConAltri(${JSON.stringify(tutti)}, ${JSON.stringify(tutti.slice(0, 5))}, ${JSON.stringify(attivo)}, false, 'data-t', 'x')`);
    const nomi = h => [...h.matchAll(/data-t="([^"]+)"/g)].map(m => m[1]);
    gratis();
    expect(nomi(chips(''))).toEqual(['Carburante', 'Attrezzi nuovi', 'Manutenzione mezzi', 'Altro']);
    expect(chips('')).toContain('data-piano-blocco="comuni"');
    expect(chips('')).toContain('Altri 3');
    expect(nomi(chips('Telefono'))).toContain('Telefono');   // una spesa già messa lì si vede ancora
    pro();
    expect(nomi(chips('')).length).toBe(5);
    expect(chips('')).not.toContain('data-piano-blocco');
  });
  it('chi lavora con te: 1 collaboratore e 1 dipendente; quelli che ci sono restano', () => {
    gratis();
    expect(run(`personaFerma('ore')`)).toBe(false);
    run(`DIPENDENTI.push({ nome: 'Marco', tipo: 'ore', tariffa: 15 })`);
    expect(run(`personaFerma('ore')`)).toBe(true);
    expect(run(`personaFerma('dip')`)).toBe(false);
    expect(run(`personaFerma('ore', DIPENDENTI[0])`)).toBe(false);   // cambiare lui stesso non conta due volte
    run(`DIPENDENTI.push({ nome: 'Luca', tipo: 'dip' }, { nome: 'Già qui', tipo: 'ore' })`);
    expect(run(`personaFerma('dip')`)).toBe(true);
    expect(run('DIPENDENTI.length')).toBe(3);
    pro(); expect(run(`personaFerma('ore') || personaFerma('dip')`)).toBe(false);
  });
  it('il logo sul preventivo: solo in prova e in Pro', () => {
    run(`datiAttivita.logo = 'data:image/jpeg;base64,AAAA'`);
    gratis(); expect(run('logoSulPreventivo()')).toBe(false);
    prova(); expect(run('logoSulPreventivo()')).toBe(false);
    pro(); expect(run('logoSulPreventivo()')).toBe(true);
    run(`delete datiAttivita.logo`);
  });
  it('il conto al cliente: nel gratis il tasto non c\'è e la scelta resta su Mai; in prova e in Pro sì', () => {
    run(`lavori.push({ id: 7, nome: 'Rossi', data: tra(-1), fatto: true, prezzo: 80, cosa: 'Taglio prato' })`);
    gratis(); expect(run('tastoConto(lavori[0])')).toBe(null); expect(run('fermaConto()')).toBe(true);
    prova(); expect(run('tastoConto(lavori[0])')).toBe(null); expect(run('fermaConto()')).toBe(true);
    pro(); expect(run('tastoConto(lavori[0]).etichetta')).toBe('Manda il conto');
  });
});

// (30/12) Pro raccontato come guadagno, "E se resto gratis?" coi suoi numeri, il grazie
describe('la carta di Pro, cosa ti perdi, il grazie', () => {
  const gratis = () => run(`entra(); ricordaPiano(server('finita', tra(-1)))`);
  const pagina = () => run(`(() => { const el = { innerHTML: '' }; disegnaAbbonamento(el); return el.innerHTML; })()`);
  beforeEach(() => run(`lavori.length = 0; pagamenti.length = 0; for (const k of Object.keys(extra)) delete extra[k];`));

  it('cinque righe, coi testi scelti dal titolare', () => {
    const r = run('PRO_DENTRO()');
    expect(r.map(x => x[0])).toEqual(['Dici il lavoro, è segnato', 'Ti fai pagare prima', 'Preventivi ottimizzati e con il tuo logo', 'Sai quanto guadagni davvero', 'Nessun limite']);
    expect(r[0][1]).toContain('4.500 frasi al mese');
    expect(r[3][1]).toBe('Report avanzato e piano per il mese successivo.');
  });
  it('chi è gratis o in prova vede la carta di Pro in Abbonamento, con Passa a Pro; chi è in Pro no', () => {
    gratis(); expect(pagina()).toContain('Ti fai pagare prima');
    run(`ricordaPiano(server('prova', tra(9)))`); expect(pagina()).toContain('Ti fai pagare prima'); expect(pagina()).toContain('Passa a Pro'); expect(pagina()).not.toContain('Cosa ti stai perdendo');
    run(`ricordaPiano(server('pro', null))`); expect(pagina()).not.toContain('Ti fai pagare prima');
  });
  it('Mese o Anno: il prezzo della carta cambia, e i mesi gratis stanno sul tasto Anno', () => {
    gratis(); run(`_proOgni = 'mese'`);
    expect(run('proCarta()')).toContain('10 € <small>al mese');
    expect(run('proCarta()')).toContain('2 mesi gratis');
    run(`_proOgni = 'anno'`);
    expect(run('proCarta()')).toContain('99 € <small>all’anno');
    expect(run('proCarta()')).toContain('Come 8,25 € al mese');
    run(`_proOgni = 'mese'`);
  });
  it('la vista Anno del calendario è di Pro; in Pro si sceglie', () => {
    gratis(); expect(run('fermaAnno()')).toBe(true); expect(run(`testiFoglioPiano('anno').titolo`)).toBe('La vista Anno è in Dimmelo Pro');
    run(`chiudiFoglioPiano(true); ricordaPiano(server('pro', null))`); expect(run('fermaAnno()')).toBe(false);
  });
  it('il Report in prova: la carta nuova, senza "si apre dopo"; in Pro quella di sempre', () => {
    gratis(); const h = run('htmlTastoReport()');
    expect(h).toContain('kc-report-pro'); expect(h).toContain('Lo hai solo con Dimmelo Pro'); expect(h).not.toContain('Si apre');
    run(`ricordaPiano(server('pro', null))`); expect(run('htmlTastoReport()')).not.toContain('kc-report-pro');
  });
});

// (31/12) Solo Prova e Pro: a prova finita l'app si legge ma non salva più niente
describe('a prova finita non si salva più', () => {
  it('in prova e in Pro si salva; a prova finita no (le righe rovinate messe da parte sì)', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9)))`); expect(run(`scritturaFerma([{ chiave: 'lavori', valore: '[]' }])`)).toBe(false);
    run(`ricordaPiano(server('pro', null))`); expect(run(`scritturaFerma([{ chiave: 'lavori', valore: '[]' }])`)).toBe(false);
    run(`ricordaPiano(server('finita', tra(-1)))`);
    expect(run(`scritturaFerma([{ chiave: 'lavori', valore: '[]' }])`)).toBe(true);
    expect(run(`scritturaFerma([{ chiave: 'rotto-lavori', valore: 'x' }])`)).toBe(false);
  });
  it('il codice dei dati nasce una volta e resta quello', () => {
    run('delete datiAttivita.seme');
    const s = run('semeDati()');
    expect(s.length).toBeGreaterThanOrEqual(8);
    expect(run('semeDati()')).toBe(s);
    expect(run('datiAttivita.seme')).toBe(s);
  });
});

// (31/12) L'avviso della prova, dentro Avvisi
describe('l\'avviso della prova', () => {
  it('a 6 giorni niente, da 5 giorni in giù sì; in Pro mai; a prova finita resta', () => {
    run(`entra(); ricordaPiano(server('prova', tra(6)))`); expect(run('avvisoProva()')).toBe(null);
    run(`ricordaPiano(server('prova', tra(5)))`); expect(run('avvisoProva().titolo')).toBe('La prova finisce tra 5 giorni');
    run(`ricordaPiano(server('prova', tra(1)))`); expect(run('avvisoProva().titolo')).toBe('La prova finisce domani');
    run(`ricordaPiano(server('prova', tra(0)))`); expect(run('avvisoProva().titolo')).toBe('La prova finisce oggi');
    run(`ricordaPiano(server('pro', tra(3)))`); expect(run('avvisoProva()')).toBe(null);
    run(`ricordaPiano(server('finita', tra(-2)))`); expect(run('avvisoProva()')).toMatchObject({ titolo: 'La prova è finita', alto: true, azione: 'Passa a Pro' });
  });
  it('sta tra gli Avvisi della casa', () => {
    run(`entra(); ricordaPiano(server('prova', tra(3)))`);
    expect(run(`calcolaAvvisi().some(a => a.gruppo === 'La tua prova')`)).toBe(true);
  });
});

// (31/12) A prova finita i tasti che segnano fanno salire subito il foglio
describe('a prova finita i tasti che segnano si fermano subito', () => {
  it('in prova e in Pro passano; a prova finita no', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9)))`); expect(run('fermaSegnare()')).toBe(false);
    run(`ricordaPiano(server('pro', null))`); expect(run('fermaSegnare()')).toBe(false);
    run(`ricordaPiano(server('finita', tra(-1)))`); expect(run('fermaSegnare()')).toBe(true);
    expect(run('fermaPreventivoNuovo()')).toBe(true);
    run('chiudiFoglioPiano(true)');
  });
  it('il nuovo lavoro, la spesa e il pagamento non si aprono', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1)))`);
    expect(run('apriFoglio(tra(0))')).toBe(undefined);
    expect(run('apriNuovoPagamento()')).toBe(undefined);
    expect(run('apriSpesa()')).toBe(undefined);
    run('chiudiFoglioPiano(true)');
  });
});
