// Segnala un problema (7/12): registro degli errori, controllo dei dati, testo da mandare senza dati personali.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  // un localStorage vero (in memoria) al posto di quello finto
  run(`var _mem = {}; localStorage.getItem = k => k in _mem ? _mem[k] : null; localStorage.setItem = (k, v) => { _mem[k] = String(v); }; localStorage.removeItem = k => { delete _mem[k]; };`);
});
beforeEach(() => {
  run(`svuotaRegistro(); lavori.length = 0; pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0; preventivi.length = 0;`);
});

describe('Il registro degli errori', () => {
  it('annota un errore, e lo stesso errore cresce di numero invece di ripetersi', () => {
    run(`registraErrore({ messaggio: 'x is undefined', dove: '07-clienti.js:12' })`);
    run(`registraErrore({ messaggio: 'x is undefined', dove: '07-clienti.js:12' })`);
    run(`registraErrore({ messaggio: 'altro', dove: '08.js:1' })`);
    const r = run('leggiRegistro()');
    expect(r.length).toBe(2);
    expect(r.find(x => x.messaggio === 'x is undefined').volte).toBe(2);
  });
  it('tiene solo gli ultimi 30', () => {
    run(`for (let i = 0; i < 40; i++) registraErrore({ messaggio: 'errore ' + i })`);
    expect(run('leggiRegistro().length')).toBe(30);
  });
  it('un messaggio lunghissimo viene accorciato', () => {
    run(`registraErrore({ messaggio: 'a'.repeat(1000) })`);
    expect(run('leggiRegistro()[0].messaggio.length')).toBe(200);
  });
});

describe('Il controllo dei dati', () => {
  it('dati buoni: nessun problema', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: '2026-11-10', prezzo: 80, fatto: true }); pagamenti.push({ nome: 'Rossi', importo: 80, data: '2026-11-12' })`);
    expect(run('controllaDati()')).toEqual([]);
  });
  it('trova date sbagliate, cifre strane, doppioni e lavori senza cliente, e dice solo quanti', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: '10/11/2026', prezzo: 80 }, { id: 1, nome: 'Bianchi', data: '2026-11-10', prezzo: 'tanto' }, { id: 2, nome: '', data: '2026-11-11', prezzo: 50 });
         pagamenti.push({ nome: 'Rossi', importo: -5, data: '2026-11-12' }); spese.push({ id: 1, importo: NaN, data: '2026-11-01', tipo: 'Carburante' })`);
    const p = run('controllaDati()');
    expect(p).toEqual(expect.arrayContaining(['1 lavoro senza data giusta', '1 lavoro con un prezzo strano', '1 lavoro senza cliente', '1 lavoro con un numero doppio', '1 pagamento con una cifra strana', '1 spesa rovinata']));
    expect(p.join(' ')).not.toMatch(/Rossi|Bianchi/);
  });
});

describe('Il testo da mandare', () => {
  it('ha la descrizione, i numeri e gli errori, ma niente nomi, telefoni o cifre', () => {
    run(`extra['Mario Rossi'] = { tel: '333 9876543', dove: 'Via Garibaldi 7' };
         lavori.push({ id: 1, nome: 'Mario Rossi', data: '2026-11-10', prezzo: 1234, fatto: true, dove: 'Via Garibaldi 7' });
         pagamenti.push({ nome: 'Mario Rossi', importo: 567, data: '2026-11-12' });
         registraErrore({ messaggio: 'Cannot read properties of undefined', dove: '07-clienti.js:40' })`);
    const t = run(`testoSegnalazione('Ho toccato Fatto e non succede niente')`);
    expect(t).toContain('Ho toccato Fatto e non succede niente');
    expect(t).toContain('1 lavori');
    expect(t).toContain('Cannot read properties of undefined @07-clienti.js:40');
    expect(t).toContain('Controllo dei dati: tutto a posto');
    for (const vietato of ['Rossi', '9876543', 'Garibaldi', '1234', '1.234', '567']) expect(t).not.toContain(vietato);
    run(`delete extra['Mario Rossi']`);
  });
  it('senza errori lo dice', () => {
    expect(run(`testoSegnalazione('')`)).toContain('Errori annotati: nessuno');
  });
});
