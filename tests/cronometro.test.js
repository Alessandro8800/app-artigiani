// Test del cronometro dei lavori: giornate separate, tasto ▶ sulla carta, Fatto che ferma il tempo,
// ore in Conti divise mese per mese per i cantieri lunghi.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

function imposta(lavori = []) {
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; spese.length = 0; cronometro = null;`);
}
beforeEach(() => {
  run(`for (const k of Object.keys(extra)) delete extra[k];`);
  imposta();
});

const oggi = () => run(`tra(0)`);
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: oggi(), ora: '', dove: '', cosa: 'Siepe', fatto: false, prezzo: 100, memo: '', tipo: 'Privato', durata: 2, ...campi });
const lavoro = (id = 1) => JSON.parse(run(`JSON.stringify(lavori.find(l => l.id === ${id}))`));
// Fa partire il cronometro come se fosse acceso da "ore" ore
const acceso = (id, ore) => run(`avviaCronometro(null, null, true, lavori.find(l => l.id === ${id})); cronometro.inizio = Date.now() - ${ore} * MS_ORA;`);

describe('giornate di lavoro', () => {
  it('stacco: le ore vanno nella giornata di oggi e nel totale', () => {
    imposta([lav({})]);
    acceso(1, 3);
    run(`fermaCronometro('stacco', Date.now(), true)`);
    const l = lavoro();
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 3 }]);
    expect(l.cronoOre).toBe(3);
    expect(l.oreVere).toBe(3);
    expect(l.fatto).toBe(false);
  });

  it('due volte nello stesso giorno: una sola giornata con le ore sommate', () => {
    imposta([lav({})]);
    acceso(1, 2); run(`fermaCronometro('stacco', Date.now(), true)`);
    acceso(1, 1.5); run(`fermaCronometro('stacco', Date.now(), true)`);
    const l = lavoro();
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 3.5 }]);
    expect(l.cronoOre).toBe(3.5);
  });

  it('un cantiere già iniziato non viene spostato a oggi quando riparte', () => {
    imposta([lav({ data: '2026-01-05', sessioni: [{ data: '2026-01-05', ore: 6 }], cronoOre: 6 })]);
    acceso(1, 2);
    expect(lavoro().data).toBe('2026-01-05');
  });

  it('un lavoro di un altro giorno, mai iniziato, viene portato a oggi', () => {
    imposta([lav({ data: '2026-01-05' })]);
    acceso(1, 1);
    expect(lavoro().data).toBe(oggi());
  });
});

describe('tasto ▶ sulla carta', () => {
  it('si avvia proprio il lavoro della carta, anche se il cliente ha altri lavori oggi', () => {
    imposta([lav({ id: 1 }), lav({ id: 2, cosa: 'Prato' })]);
    run(`avviaCronometro(null, null, true, lavori.find(l => l.id === 2))`);
    expect(run(`cronometro.lavoroId`)).toBe(2);
  });

  it('pausa e ripresa: il tempo in pausa non conta', () => {
    imposta([lav({})]);
    acceso(1, 3);
    run(`cronometro.pause.push({ da: Date.now() - 1 * MS_ORA, a: Date.now() })`);   // un'ora di pausa
    run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro().sessioni[0].ore).toBe(2);
  });

  it('Fatto sulla carta ferma anche il tempo', () => {
    imposta([lav({})]);
    acceso(1, 2);
    run(`segnaFatto({ dataset: { id: '1' }, classList: { add() {} }, closest: () => null })`);
    expect(run(`cronometro`)).toBe(null);
    const l = lavoro();
    expect(l.fatto).toBe(true);
    expect(l.sessioni[0].ore).toBe(2);
  });
});

describe('Conti: ore dei cantieri lunghi mese per mese', () => {
  it('le giornate contano nel loro mese, anche se il lavoro è finito dopo', () => {
    imposta([lav({ data: '2026-01-10', fatto: true, sessioni: [{ data: '2026-01-10', ore: 8 }, { data: '2026-02-03', ore: 6 }], cronoOre: 14, oreVere: 14 })]);
    const gen = JSON.parse(run(`JSON.stringify(contiDi('2026-01-01', '2026-01-31'))`));
    const feb = JSON.parse(run(`JSON.stringify(contiDi('2026-02-01', '2026-02-28'))`));
    expect(gen.ore).toBe(8);
    expect(feb.ore).toBe(6);
    // il guadagno all'ora usa le ore di tutto il lavoro, nel mese in cui il lavoro è segnato
    expect(gen.oreFatti).toBe(14);
    expect(feb.oreFatti).toBe(0);
  });

  it('i lavori senza giornate contano come prima (ore vere o previste)', () => {
    imposta([lav({ data: '2026-01-10', fatto: true, durata: 3 })]);
    const gen = JSON.parse(run(`JSON.stringify(contiDi('2026-01-01', '2026-01-31'))`));
    expect(gen.ore).toBe(3);
    expect(gen.oreFatti).toBe(3);
  });
});
