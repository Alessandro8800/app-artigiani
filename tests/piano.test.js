// (24/12) I piani nell'app: Prova gratis, Dimmelo Pro e i limiti del gratis (20 clienti, 2 preventivi al mese,
// niente Report avanzato, Parla fermo). Il piano lo dice il server; il telefono lo tiene in memoria.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
beforeEach(() => {
  run(`_pianoFinto = ''; scriviPiano(null); ACCOUNT = null;
    lavori.length = 0; pagamenti.length = 0; preventivi.length = 0; Object.keys(extra).forEach(k => delete extra[k]);
    var entra = () => { ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' }; };
    var server = (tipo, fino, altro) => ({ piano: { tipo, fino: fino || null }, prezzi: { mese: 10, anno: 99 }, gratis: { clienti: 20, preventivi_mese: 2 }, ...(altro || {}) });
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
    expect(run('rigaPiano()')).toBe('Prova gratis · ti restano 12 giorni');
    expect(run('pianoGratis()')).toBe(false);
  });
  it('senza campo il telefono se ne accorge da solo: prova con la data passata = finita', () => {
    run(`entra(); ricordaPiano(server('prova', tra(-1)))`);
    expect(piano()).toBe('finita');
    expect(run('rigaPiano()')).toBe('Prova finita · Parla è fermo');
  });
  it('Pro fino a una data; scaduto torna gratis', () => {
    run(`entra(); ricordaPiano(server('pro', '2027-01-24'))`);
    expect(run('rigaPiano()')).toBe(run(`tra(0) <= '2027-01-24' ? 'Dimmelo Pro · fino al 24 gennaio' : 'Prova finita · Parla è fermo'`));
    run(`ricordaPiano(server('pro', tra(-3)))`);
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
    expect(run('rigaAnnuale()')).toBe('Oppure 99 € all’anno: due mesi li offriamo noi');
  });
  it('se il titolare cambia i prezzi nel pannello cambiano le scritte, e i mesi offerti si dicono solo se è vero', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1), { prezzi: { mese: 12, anno: 132 } }))`);
    expect(run('rigaAnnuale()')).toBe('Oppure 132 € all’anno: un mese lo offriamo noi');
    expect(run(`testiFoglioPiano('parla').testo`)).toContain('12 € al mese');
    run(`ricordaPiano(server('finita', tra(-1), { prezzi: { mese: 10, anno: 120 } }))`);
    expect(run('rigaAnnuale()')).toBe('Oppure 120 € all’anno');
  });
});

describe('Parla a prova finita', () => {
  it('solo a prova finita sale il foglio; in prova, in Pro e senza account no', () => {
    expect(run('fermaParla()')).toBe(false);   // fuori: si apre Entra, come prima
    run(`entra(); ricordaPiano(server('prova', tra(3)))`);
    expect(run('fermaParla()')).toBe(false);
    run(`ricordaPiano(server('pro', null))`);
    expect(run('fermaParla()')).toBe(false);
    run(`ricordaPiano(server('finita', tra(-1)))`);
    expect(run('fermaParla()')).toBe(true);
    expect(run(`testiFoglioPiano('parla').titolo`)).toBe('La prova gratis è finita');
  });
});

describe('massimo 20 clienti col piano gratis', () => {
  it('con 19 clienti il ventesimo entra, il ventunesimo no', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1))); clienti(19)`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(false);
    run('clienti(20)');
    expect(run('clientiConosciuti().length')).toBe(20);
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
    run(`clienti(19); prendiExtra('Dalla Rubrica').registrato = true`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(true);   // non entrato: stessi limiti
  });
  it('in prova e in Pro nessun limite', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9))); clienti(40)`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(false);
    run(`ricordaPiano(server('pro', null))`);
    expect(run(`clienteNuovoFermo('Nuovo Tizio')`)).toBe(false);
  });
  it('dalla rubrica: i nuovi oltre il limite restano fuori, quelli già clienti no', () => {
    run('clienti(20)');
    expect(run(`prendiClienteInizio('Nuovo Tizio', '333 1234567')`)).toBe(null);
    expect(run(`prendiClienteInizio('Cliente 3', '333 1234567')`)).toBe('Cliente 3');
    expect(run('clientiConosciuti().length')).toBe(20);
    expect(run('clientiLasciatiFuori()')).toBe(1);
  });
  it('a voce: "nuovo cliente" oltre il limite non nasce', () => {
    run('clienti(20)');
    const r = run(`ATTREZZI.find(a => a.nome === 'nuovo_cliente').fai({ nome: 'Mario Verdi', telefono: '3331234567' }, { fatti: [], fatte: [], annulla: [] })`);
    expect(r.errore).toContain('piano gratis');
    expect(run('clientiConosciuti().length')).toBe(20);
  });
});

describe('2 preventivi al mese col piano gratis', () => {
  it('contano solo quelli di questo mese', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-1)));
      preventivi.push({ id: 1, data: tra(0), voci: [] }, { id: 2, data: '2020-01-10', voci: [] })`);
    expect(run('preventiviDelMese()')).toBe(1);
    expect(run('fermaPreventivoNuovo()')).toBe(false);
    run(`preventivi.push({ id: 3, data: tra(0), voci: [] })`);
    expect(run('fermaPreventivoNuovo()')).toBe(true);
  });
  it('in prova e in Pro quanti se ne vuole', () => {
    run(`entra(); ricordaPiano(server('prova', tra(9))); for (let i = 0; i < 6; i++) preventivi.push({ id: i, data: tra(0), voci: [] })`);
    expect(run('fermaPreventivoNuovo()')).toBe(false);
  });
});

describe('niente Report avanzato col piano gratis', () => {
  it('gratis: il tasto apre il foglio; in prova e in Pro si apre il Report', () => {
    expect(run('fermaReport()')).toBe(true);
    run(`entra(); ricordaPiano(server('prova', tra(9)))`);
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
    expect(run('abbValore()')).toBe('Gratis');
    run(`entra(); ricordaPiano(server('prova', tra(12)))`); expect(run('abbValore()')).toBe('Prova gratis');
    run(`ricordaPiano(server('pro', tra(20)))`); expect(run('abbValore()')).toBe('Dimmelo Pro');
    run(`ricordaPiano(server('finita', tra(-2)))`); expect(run('abbValore()')).toBe('Gratis');
  });
  it('chi non è entrato: il tasto è Entra con Google, e niente da disdire', () => {
    const h = pagina();
    expect(h).toContain('Entra con Google');
    expect(h).not.toContain('Disdici');
  });
  it('in prova: dice che non si paga e non si disdice niente, e c\'è Passa a Pro', () => {
    run(`entra(); ricordaPiano(server('prova', tra(12)))`);
    const h = pagina();
    expect(h).toContain('Non paghi niente e non devi disdire niente');
    expect(h).toContain('Passa a Pro');
    expect(h).not.toContain('abb-disdici');
  });
  it('a prova finita: i limiti del gratis e Passa a Pro', () => {
    run(`entra(); ricordaPiano(server('finita', tra(-3)))`);
    const h = pagina();
    expect(h).toContain('fino a 20 clienti e 2 stime veloci al mese');
    expect(h).toContain('Passa a Pro');
  });
  it('in Pro con la scadenza: i pagamenti, la data del prossimo e il tasto per disdire', () => {
    run(`entra(); ricordaPiano(server('pro', tra(20))); _abbPagamenti = [{ quando: '2026-12-01T10:00:00.000Z', importo: 10, mesi: 1, fino: tra(20) }]; _abbDi = ACCOUNT.email`);
    const h = pagina();
    expect(h).toContain('I tuoi pagamenti');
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
