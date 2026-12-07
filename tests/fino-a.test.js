// "Fino a quando si ripete" (7/12, scelto dal titolare): un lavoro "ogni 2 settimane" non va più avanti 12 mesi da solo.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
beforeEach(() => { run(`lavori.length = 0;`); });

const modello = data => ({ id: 1, nome: 'Rossi', data, fatto: false, prezzo: 80, cosa: 'Taglio prato', durata: 2 });
const serie = (data, regola, fino) => {
  run(`lavori.length = 0; lavori.push(${JSON.stringify(modello(data))})`);
  const n = run(`generaSerie(lavori[0], ${JSON.stringify(regola)}, ${JSON.stringify(fino)})`);
  return { n, date: JSON.parse(run(`JSON.stringify(lavori.slice(1).map(l => l.data))`)) };
};

describe('generaSerie con "fino a"', () => {
  it('ogni 2 settimane fino al 31 gennaio: solo le volte fino a quel giorno', () => {
    const { n, date } = serie('2026-12-08', '2sett', '2027-01-31');
    expect(n).toBe(3);
    expect(date).toEqual(['2026-12-22', '2027-01-05', '2027-01-19']);
  });
  it('il giorno scelto è compreso', () => {
    const { date } = serie('2026-12-08', '2sett', '2026-12-22');
    expect(date).toEqual(['2026-12-22']);
  });
  it('senza "fino a" resta come prima (12 mesi da oggi)', () => {
    const { n } = serie(run(`tra(1)`), 'mese', '');
    expect(n).toBe(11);
  });
});

describe('le scelte pronte', () => {
  it('in ordine di data, con fine ottobre dell\'anno dopo se si parte a dicembre', () => {
    const s = JSON.parse(run(`JSON.stringify(scelteFinoA('2026-12-08'))`));
    expect(s.map(x => x[2])).toEqual(['2027-01-08', '2027-03-08', '2027-10-31', '2027-12-08']);
    expect(s.map(x => x[1])).toEqual(['Per 1 mese', 'Per 3 mesi', 'Fino a fine ottobre', 'Per un anno']);
  });
  it('partendo in primavera, fine ottobre è dello stesso anno', () => {
    const s = JSON.parse(run(`JSON.stringify(scelteFinoA('2027-04-06'))`));
    expect(s.find(x => x[0] === 'ott')[2]).toBe('2027-10-31');
  });
  it('si chiede solo per settimana, 2 settimane e mese', () => {
    expect(['sett', '2sett', 'mese', 'anno', 'no', 'custom:2027-01-01'].map(r => run(`chiedeFinoA(${JSON.stringify(r)})`)))
      .toEqual([true, true, true, false, false, false]);
  });
});
