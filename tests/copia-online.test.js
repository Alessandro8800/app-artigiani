// (24/12) La copia online: quando sale, quando NON deve salire, e cosa si chiede cambiando telefono.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; ASSISTENTE_CODICE = ''; ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' };
    scriviStatoCopia(null); var _mandate = [], _risposta = { ok: true, status: 200, json: async () => ({ ok: true }) };
    fetch = async (url, o) => { _mandate.push({ url, o }); return _risposta; };
    lavori.push({ id: 1, nome: 'Rossi Mario', data: tra(0), fatto: true, prezzo: 80, cosa: 'Taglio prato' });`);
});

describe('cosa fare con la copia online quando si entra', () => {
  it('online non c\'è niente: questo telefono manda la sua', () => {
    expect(run(`cosaFareConLaCopia(null, 'tel-1', false)`)).toBe('manda');
    expect(run(`cosaFareConLaCopia({ lavori: 0, clienti: 0, dispositivo: 'tel-9' }, 'tel-1', true)`)).toBe('manda');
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
  it('i lavori di esempio non contano: il telefono è vuoto', () => {
    run(`lavori.length = 0; lavori.push({ id: 9, nome: 'Esempio', data: tra(0), iniziale: true })`);
    expect(run('telefonoVuoto()')).toBe(true);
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

describe('la guida della prima volta aspetta il suo turno', () => {
  it('aspetta mentre si guarda la copia online e dopo che i dati sono stati rimessi', () => {
    run(`$('entra').hidden = true; _guardaInCorso = true`);
    expect(run('guidaDeveAspettare()')).toBe(true);
    run(`_guardaInCorso = false; _copiaRimessa = true`);
    expect(run('guidaDeveAspettare()')).toBe(true);
    run(`_copiaRimessa = false`);
  });
});
