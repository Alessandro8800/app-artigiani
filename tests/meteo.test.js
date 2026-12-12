// Meteo rifatto (12/12): spento di base, solo con la zona del Profilo, solo oggi + 5 giorni,
// pioggia vera con l'orario, gelo e vento solo se accesi. Niente segni nel calendario.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`meteo = {}; meteoAcceso = false; meteoGelo = false; meteoVento = false; meteoStato = 'non caricato'; meteoQuando = 0; meteoZona = '';
    zonaScelta = false; zonaMeteo = { nome: 'Monza', lat: 45.5845, lon: 9.2744 }`);
});

// Previsioni finte nel formato di MET Norway: ore del giorno (ora del telefono) → mm, temperatura, vento, simbolo
const serie = `(giorno, ore) => ore.map(([h, mm, t, v, sim]) => {
  const d = daIso(giorno); d.setHours(h, 0, 0, 0);
  return { time: d.toISOString(), data: { instant: { details: { air_temperature: t, wind_speed: v } },
    next_1_hours: { summary: { symbol_code: sim }, details: { precipitation_amount: mm } } } };
})`;
const accendi = `meteoAcceso = true; zonaScelta = true; zonaMeteo = { nome: 'Conegliano', lat: 45.88, lon: 12.3 }; meteoZona = 'Conegliano'; meteoQuando = Date.now()`;

describe('quando parte', () => {
  it('spento di base: nessuna richiesta a internet', async () => {
    await run(`caricaMeteo()`);
    expect(run(`meteoStato`)).toBe('spento');
  });
  it('acceso ma senza la zona del Profilo: non usa una città inventata', async () => {
    run(`meteoAcceso = true`);
    await run(`caricaMeteo()`);
    expect(run(`meteoStato`)).toBe('manca la zona');
    expect(run(`tempoDelGiorno(tra(0))`)).toBe(null);
  });
});

describe('dalle previsioni ai giorni', () => {
  it('pioggia vera nelle ore di lavoro, con l\'orario e i millimetri', () => {
    run(`${accendi}; meteo = giorniDaPrevisioni((${serie})(tra(1), [
      [6, 3, 4, 2, 'rain'], [8, 0, 5, 2, 'cloudy'], [13, 1.5, 7, 3, 'rain'], [14, 2, 7, 3, 'rain'], [17, 2.5, 6, 2, 'rain'], [20, 5, 5, 2, 'rain']]))`);
    const t = run(`tempoDelGiorno(tra(1))`);
    expect(t.tipo).toBe('pioggia');
    expect(t.brutto).toBe(true);
    expect(t.corto).toBe('13–18');
    expect(t.lungo).toBe('Pioggia dalle 13 alle 18 · 6 mm');   // la pioggia delle 6 e delle 20 non conta
  });
  it('una pioggerella sotto 1 mm non è pioggia: si vede il cielo e le temperature', () => {
    run(`${accendi}; meteo = giorniDaPrevisioni((${serie})(tra(0), [[7, 0, -1, 1, 'clearsky_day'], [12, 0.3, 8, 1, 'lightrain'], [15, 0, 9, 1, 'fair_day']]))`);
    const t = run(`tempoDelGiorno(tra(0))`);
    expect(t.brutto).toBe(false);
    expect(t.tipo).toBe('sole');
    expect(t.lungo).toBe('Sereno · −1°–9°');
  });
  it('gelo e vento forte solo se accesi', () => {
    run(`${accendi}; meteo = giorniDaPrevisioni((${serie})(tra(2), [[7, 0, -2, 2, 'clearsky_day'], [12, 0, 6, 11, 'clearsky_day']]))`);
    expect(run(`tempoDelGiorno(tra(2)).brutto`)).toBe(false);
    run(`meteoVento = true`);
    expect(run(`tempoDelGiorno(tra(2)).tipo`)).toBe('vento');
    run(`meteoGelo = true`);
    expect(run(`tempoDelGiorno(tra(2)).lungo`)).toBe('Gelo la mattina · −2°');
  });
  it('oltre i 5 giorni, con un\'altra zona o con previsioni vecchie non si mostra niente', () => {
    run(`${accendi}; meteo = giorniDaPrevisioni((${serie})(tra(6), [[12, 5, 8, 1, 'rain']]).concat((${serie})(tra(5), [[12, 5, 8, 1, 'rain']])))`);
    expect(run(`tempoDelGiorno(tra(6))`)).toBe(null);
    expect(run(`tempoDelGiorno(tra(5)).tipo`)).toBe('pioggia');
    run(`meteoZona = 'Monza'`);
    expect(run(`tempoDelGiorno(tra(5))`)).toBe(null);
    run(`meteoZona = 'Conegliano'; meteoQuando = Date.now() - 13 * 3600 * 1000`);
    expect(run(`tempoDelGiorno(tra(5))`)).toBe(null);
  });
});

describe('dove si vede', () => {
  it('nel calendario nessun segno, nel titolo del giorno sì', () => {
    run(`${accendi}; meteo = giorniDaPrevisioni((${serie})(tra(0), [[13, 3, 7, 1, 'rain'], [14, 3, 7, 1, 'rain']]))`);
    expect(run(`typeof GOCCIA`)).toBe('undefined');   // la goccia del calendario non c'è più
    expect(run(`riempiGriglia.toString()`)).not.toContain('Pioggia');
    expect(run(`bottoneMeteo(tra(0))`)).toContain('13–15');
    expect(run(`bottoneMeteo(tra(0))`)).toContain('brutto');
    expect(run(`strisciaMeteo(tra(0))`)).toBe('');           // la striscia si apre solo toccando
    run(`meteoStrisciaAperta = true`);
    expect(run(`(strisciaMeteo(tra(0)).match(/class="meteo-g/g) || []).length`)).toBe(1);   // solo i giorni con previsioni
    expect(run(`strisciaMeteo(tra(0))`)).toContain('Conegliano');
    run(`meteoStrisciaAperta = false`);
  });
  it('la notifica della mattina dice l\'ora', () => {
    run(`${accendi}; meteo = giorniDaPrevisioni((${serie})(tra(0), [[13, 3, 7, 1, 'rain'], [14, 3, 7, 1, 'rain']]))`);
    expect(run(`testoPioggiaNotifica(tra(0))`)).toBe('Pioggia dalle 13 alle 15 (6 mm)');
  });
});
