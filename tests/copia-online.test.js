// (24/12) La copia online: quando sale, quando NON deve salire, e cosa si chiede cambiando telefono.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
beforeEach(() => {
  run('_senzaArchivio = false');   // (1/1) nei test l'archivio è finto e non si apre: qui si prova la copia online, non quel caso (sta in controllo-copia)
  run(`lavori.length = 0; pagamenti.length = 0; ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' };
    scriviStatoCopia(null); var _mandate = [], _risposta = { ok: true, status: 200, json: async () => ({ ok: true }) };
    fetch = async (url, o) => { _mandate.push({ url, o }); return _risposta; };
    lavori.push({ id: 1, nome: 'Rossi Mario', data: tra(0), fatto: true, prezzo: 80, cosa: 'Taglio prato' });`);
});

describe('cosa fare con la copia online quando si entra', () => {
  it('online non c\'è niente: questo telefono manda la sua', () => {
    expect(run(`cosaFareConLaCopia(null, 'tel-1', false)`)).toBe('manda');
    expect(run(`cosaFareConLaCopia({ lavori: 0, clienti: 0, cose: 0, dispositivo: 'tel-9' }, 'tel-1', true)`)).toBe('manda');
    // (28/12) zero lavori ma altre cose dentro (clienti di rubrica, preventivi, note): NON è vuota
    expect(run(`cosaFareConLaCopia({ lavori: 0, clienti: 0, cose: 12, dispositivo: 'tel-9' }, 'tel-1', true)`)).toBe('trovati');
    // una copia vecchia, senza il conto delle cose, si tratta come piena
    expect(run(`cosaFareConLaCopia({ lavori: 0, clienti: 0, dispositivo: 'tel-9' }, 'tel-1', true)`)).toBe('trovati');
  });
  it('la copia online è di questo stesso telefono: si continua', () => {
    expect(run(`cosaFareConLaCopia({ lavori: 264, clienti: 31, dispositivo: 'tel-1' }, 'tel-1', false)`)).toBe('manda');
  });
  it('telefono nuovo e vuoto: "Abbiamo trovato i tuoi dati"', () => {
    expect(run(`cosaFareConLaCopia({ lavori: 264, clienti: 31, dispositivo: 'tel-vecchio' }, 'tel-nuovo', true)`)).toBe('trovati');
  });
  it('dati da tutte e due le parti: decide la persona', () => {
    expect(run(`cosaFareConLaCopia({ lavori: 264, clienti: 31, dispositivo: 'tel-vecchio' }, 'tel-nuovo', false)`)).toBe('scegli');
  });
  it('il telefono è vuoto solo se non c’è proprio niente (28/12)', () => {
    run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0; noteRapide.length = 0; for (const k of Object.keys(extra)) delete extra[k];`);
    expect(run('telefonoVuoto()')).toBe(true);
    run(`lavori.push({ id: 9, nome: 'Bianchi', cosa: "Da prima dell'app", prezzo: 300, data: tra(-60), iniziale: true })`);   // un "mi deve": soldi veri
    expect(run('telefonoVuoto()')).toBe(false);
    run(`lavori.length = 0; preventivi.push({ id: 1, clienteNome: 'Verdi', totale: 300 })`);
    expect(run('telefonoVuoto()')).toBe(false);
    run(`preventivi.length = 0; noteRapide.push({ id: 1, testo: 'comprare il filo' })`);
    expect(run('contaLocale()')).toMatchObject({ lavori: 0, cose: 1 });
    run('noteRapide.length = 0');
  });
});

describe('la copia che sale da sola', () => {
  it('finché la persona non ha scelto, non parte niente', async () => {
    expect(await run('mandaCopiaOnline()')).toBe('no');
    expect(run('_mandate.length')).toBe(0);
  });
  it('telefono legato: la copia parte, col gettone e con quanti lavori e clienti', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true })`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    const m = run('({ url: _mandate[0].url, aut: _mandate[0].o.headers.Authorization, corpo: JSON.parse(_mandate[0].o.body) })');
    expect(m.url).toContain('/account/copia');
    expect(m.aut).toBe('Bearer g-1');
    expect(m.corpo).toMatchObject({ lavori: 1, clienti: 1, forza: false });
    expect(m.corpo.dati).toMatch(/^(gz|js):/);
    expect(run('statoCopiaOnline().quando')).toBeTruthy();
  });
  it('se non è cambiato niente non la rimanda; se cambia un lavoro sì', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true })`);
    await run('mandaCopiaOnline()');
    expect(await run('mandaCopiaOnline()')).toBe('uguale');
    expect(run('_mandate.length')).toBe(1);
    run(`lavori[0].prezzo = 90`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(run('_mandate.length')).toBe(2);
  });
  it('telefono già collegato, ma la copia buona ora è di un altro: se ne accorge e chiede', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true, impronta: 'x' }); _guardataAlle = 0;
      var _domanda = null; chiediSceltaTra = async o => { _domanda = o; return null; };
      _risposta = { ok: true, status: 200, json: async () => ({ ok: true, copia: { lavori: 27, clienti: 367, cose: 471, quando: '2026-12-28T21:03:00Z', dispositivo: 'un-altro' } }) };`);
    await run('guardaCopiaOnline()');
    expect(run('copiaLegata()')).toBe(false);
    expect(run('_domanda && _domanda.titolo')).toBe('Quali dati tengo?');
    expect(run('_domanda.scelte[0].sotto')).toContain('27 lavori, 367 clienti');
  });
  it('telefono già collegato e la copia online è la sua: resta collegato, nessuna domanda', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true, impronta: 'x' }); _guardataAlle = 0;
      var _domanda = null; chiediSceltaTra = async o => { _domanda = o; return null; };
      _risposta = { ok: true, status: 200, json: async () => ({ ok: true, copia: { lavori: 1, clienti: 1, cose: 2, quando: '2026-12-28T21:03:00Z', dispositivo: dispositivoAssistente() } }) };`);
    await run('guardaCopiaOnline()');
    expect(run('copiaLegata()')).toBe(true);
    expect(run('_domanda')).toBe(null);
    await run('guardaCopiaOnline()');   // subito dopo non richiede al server
    expect(run('_mandate.length')).toBe(1);
  });
  it('la copia compressa si riapre uguale, accenti compresi', async () => {
    expect(await run(`comprimiCopia('{"cosa":"Potatura già fatta – 80 €"}').then(apriCopia)`)).toBe('{"cosa":"Potatura già fatta – 80 €"}');
  });
  it('il server dice "altro telefono": questo telefono smette di mandare', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); _risposta = { ok: false, status: 409, json: async () => ({ motivo: 'altro_telefono' }) }; guardaCopiaOnline = async () => {};`);
    expect(await run('mandaCopiaOnline()')).toBe('altro_telefono');
    expect(run('copiaLegata()')).toBe(false);
  });
  it('account di un\'altra persona sullo stesso telefono: la copia non parte da sola', async () => {
    run(`scriviStatoCopia({ di: 'luca@gmail.com', legata: true })`);
    expect(await run('mandaCopiaOnline()')).toBe('no');
  });
  it('chi non è entrato non manda niente', async () => {
    run(`ACCOUNT = null`);
    expect(await run('mandaCopiaOnline()')).toBe('no');
    expect(run('_mandate.length')).toBe(0);
  });
});

describe('la copia online non fa danni e non si ferma in silenzio (28/12)', () => {
  it('un telefono vuoto non manda mai "forza"', async () => {
    run(`lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0; noteRapide.length = 0; for (const k of Object.keys(extra)) delete extra[k];
      scriviStatoCopia({ di: 'marco@gmail.com', legata: true, forza: true })`);
    await run('mandaCopiaOnline()');
    expect(run('JSON.parse(_mandate[0].o.body)')).toMatchObject({ cose: 0, forza: false });
  });
  it('con dei dati "forza" passa, e dice quante cose ci sono', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true, forza: true })`);
    await run('mandaCopiaOnline()');
    const c = run('JSON.parse(_mandate[0].o.body)');
    expect(c.forza).toBe(true); expect(c.cose).toBeGreaterThan(0);
  });
  it('copia troppo grande: si ricorda da quando è ferma, lo dice, e quando risale smette', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); var _detti = []; avvisa = t => _detti.push(t);
      _risposta = { ok: false, status: 413, json: async () => ({ motivo: 'copia_grande' }) }`);
    expect(await run('mandaCopiaOnline()')).toBe('copia_grande');
    expect(run('copiaFerma()')).toMatchObject({ grande: true });
    expect(run('_detti.join(" ")')).toContain('La copia online dei tuoi dati è ferma');
    await run('mandaCopiaOnline()');
    expect(run('_detti.length')).toBe(1);   // una volta al giorno, non a ogni tentativo
    run(`_risposta = { ok: true, status: 200, json: async () => ({ ok: true }) }`);
    expect(await run('mandaCopiaOnline()')).toBe('mandata');
    expect(run('copiaFerma()')).toBeNull();
  });
  it('un errore passeggero del server non disturba subito: lo dice solo dopo due giorni', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); var _detti = []; avvisa = t => _detti.push(t);
      _risposta = { ok: false, status: 500, json: async () => ({ motivo: 'server' }) }`);
    await run('mandaCopiaOnline()');
    expect(run('_detti.length')).toBe(0);
    expect(run('copiaFerma()')).toMatchObject({ grande: false });
    run(`scriviStatoCopia({ ...statoCopiaOnline(), fermaDal: new Date(Date.now() - 3 * 86400000).toISOString() })`);
    await run('mandaCopiaOnline()');
    expect(run('_detti.length')).toBe(1);
  });
  it('il server non riconosce più il telefono: l’app lo dice subito ed esce', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); var _scaduto = 0; accountScaduto = () => { _scaduto++; };
      _risposta = { ok: false, status: 401, json: async () => ({ motivo: 'non_entrato' }) }`);
    expect(await run('mandaCopiaOnline()')).toBe('non_entrato');
    expect(run('_scaduto')).toBe(1);
  });
  it('online non sale la foto grande del logo, e il Profilo non è ripetuto', () => {
    const d = run(`copiaPerOnline({ lavori: [], pagamenti: [], impostazioni: { datiAttivita: { nome: 'Giardini', logo: 'PICCOLO', logoOrig: 'GRANDE' }, TIPI: ['a'] },
      archivio: [{ chiave: 'lavori', valore: '[]' }, { chiave: 'datiAttivita', valore: JSON.stringify({ nome: 'Giardini', logo: 'PICCOLO', logoOrig: 'GRANDE' }) }] })`);
    const testo = JSON.stringify(d);
    expect(testo).not.toContain('GRANDE');
    expect(testo.split('PICCOLO').length - 1).toBe(1);   // il logo c'è una volta sola: nell'archivio, quello che si rimette
    expect(JSON.parse(d.archivio[1].valore)).toMatchObject({ nome: 'Giardini', logo: 'PICCOLO' });
    expect(d.impostazioni.TIPI).toEqual(['a']);
  });
  it('scelti "quelli di questo telefono": la copia dell’altro resta ripresa-bile per 30 giorni', () => {
    run(`scriviAltraCopia({ di: 'marco@gmail.com', dentro: '264 lavori, 31 clienti', fino: Date.now() + 100000 })`);
    expect(run('altraCopia().dentro')).toBe('264 lavori, 31 clienti');
    run(`scriviAltraCopia({ di: 'marco@gmail.com', dentro: 'x', fino: Date.now() - 1 })`);
    expect(run('altraCopia()')).toBeNull();
    run('scriviAltraCopia(null)');
  });
});

describe('il trasloco dall’indirizzo vecchio a dimmelo.app (28/12)', () => {
  it('sull’indirizzo nuovo non compare mai', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); _spostamentoDetto = false; INDIRIZZO_VECCHIO = false`);
    expect(await run('avvisaSpostamento()')).toBe(false);
  });
  it('sul vecchio: prima sale la copia, poi lo dice e porta a dimmelo.app; una volta sola', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); _spostamentoDetto = false; INDIRIZZO_VECCHIO = true;
      var _chiesto = null, _aperto = ''; chiediConferma = async o => { _chiesto = o; return true; }; window.open = u => { _aperto = u; };`);
    expect(await run('avvisaSpostamento()')).toBe(true);
    expect(run('_mandate.length')).toBe(1);   // la copia è salita prima di dirlo
    expect(run('_chiesto.titolo')).toBe('Ci siamo spostati su dimmelo.app');
    expect(run('_chiesto.testo')).toContain('1 lavoro, 1 cliente');
    expect(run('_aperto')).toBe('https://dimmelo.app/scarica/');
    expect(await run('avvisaSpostamento()')).toBe(false);
    run('INDIRIZZO_VECCHIO = false');
  });
  it('sul vecchio, se la copia non sale, non dice che i dati sono al sicuro', async () => {
    run(`scriviStatoCopia({ di: 'marco@gmail.com', legata: true }); _spostamentoDetto = false; INDIRIZZO_VECCHIO = true; avvisa = () => {};
      var _chiesto = null; chiediConferma = async o => { _chiesto = o; return false; }; _risposta = { ok: false, status: 500, json: async () => ({ motivo: 'server' }) }`);
    expect(await run('avvisaSpostamento()')).toBe(false);
    expect(run('_chiesto')).toBeNull();
    run('INDIRIZZO_VECCHIO = false');
  });
});

describe('la guida della prima volta aspetta il suo turno', () => {
  it('aspetta mentre si guarda la copia online e dopo che i dati sono stati rimessi', () => {
    run(`$('entra').hidden = true; _guardaInCorso = true`);
    expect(run('guidaDeveAspettare()')).toBe(true);
    run(`_guardaInCorso = false; _copiaRimessa = true`);
    expect(run('guidaDeveAspettare()')).toBe(true);
    run(`_copiaRimessa = false`);
  });
});

// (30/12) Elimina account chiede cosa togliere: solo l'account, oppure anche i lavori di questo telefono
describe('Elimina account: le due scelte', () => {
  const prepara = (scelta, conferma = true) => run(`
    ACCOUNT = { email: 'marco@gmail.com', gettone: 'g' }; var _chiesto = [], _zero = 0, _conf = 0;
    chiediSceltaTra = async o => { _chiesto.push(o.scelte.map(s => s.valore).join(',')); return ${JSON.stringify(scelta)}; };
    chiediConferma = async () => { _conf++; return ${conferma}; };
    fetch = async (u) => { _chiesto.push(u.slice(u.indexOf('/account'))); return { ok: true, status: 200 }; };
    ricominciaDaZero = async () => { _zero++; }; apriEntra = () => {}; disegnaImpostazioni = () => {}; _eliminaInCorso = false;`);
  it('Solo l’account: toglie l’online e lascia stare il telefono', async () => {
    prepara('account'); await run('eliminaAccount()');
    expect(run('_chiesto')).toEqual(['account,tutto', '/account/elimina']);
    expect(run('_zero')).toBe(0); expect(run('_conf')).toBe(0); expect(run('ACCOUNT')).toBeFalsy();
  });
  it('Account e lavori: una conferma in più, poi svuota anche il telefono', async () => {
    prepara('tutto'); await run('eliminaAccount()');
    expect(run('_conf')).toBe(1); expect(run('_zero')).toBe(1); expect(run('_chiesto')).toContain('/account/elimina');
  });
  it('se dice no alla conferma, o chiude la domanda, non succede niente', async () => {
    prepara('tutto', false); await run('eliminaAccount()');
    expect(run('_chiesto')).toEqual(['account,tutto']); expect(run('_zero')).toBe(0); expect(run('ACCOUNT')).toBeTruthy();
    prepara(null); await run('eliminaAccount()');
    expect(run('_chiesto')).toEqual(['account,tutto']); expect(run('ACCOUNT')).toBeTruthy();
  });
  it('se il server non ci riesce il telefono NON si svuota', async () => {
    prepara('tutto'); run(`fetch = async () => ({ ok: false, status: 502 })`); await run('eliminaAccount()');
    expect(run('_zero')).toBe(0); expect(run('ACCOUNT')).toBeTruthy();
  });
});
