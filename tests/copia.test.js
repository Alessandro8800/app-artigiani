// Copia dei dati (7/12): il promemoria settimanale compare solo quando serve.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; speseRicorrenti.length = 0; ultimaCopia = ''; Object.keys(AVVISI_NASCOSTI).forEach(k => delete AVVISI_NASCOSTI[k]);`);
});
const treLavori = () => run(`for (let i = 1; i <= 3; i++) lavori.push({ id: i, nome: 'Rossi', data: tra(i), cosa: 'Taglio', prezzo: 50 })`);
const avvisoCopia = () => run(`calcolaAvvisi().find(a => a.gruppo === 'Copia dei dati')`);

describe('Il promemoria della copia (12/12: in cima a Oggi, non più nella campanella)', () => {
  it('con meno di 3 lavori non serve ancora', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(1), prezzo: 50 })`);
    expect(run('copiaDaFare()')).toBe(null);
  });
  it('con dei lavori e nessuna copia: serve', () => {
    treLavori();
    expect(run('copiaDaFare()')).toEqual({ giorni: null });
  });
  it('copia di 3 giorni fa: niente promemoria; di 8 giorni fa: sì', () => {
    treLavori();
    run(`ultimaCopia = tra(-3)`);
    expect(run('copiaDaFare()')).toBe(null);
    run(`ultimaCopia = tra(-8)`);
    expect(run('copiaDaFare()')).toEqual({ giorni: 8 });
  });
  it('nella campanella non c’è più (sta in cima a Oggi)', () => {
    treLavori();
    expect(avvisoCopia()).toBeUndefined();
  });
});

describe('Dentro la copia (18/12)', () => {
  it('c’è anche la tua attività: nome, tasse e contributi, INAIL', async () => {
    run(`datiAttivita.nome = 'Verde Ale'; datiAttivita.fisco = { regime: 'forfettario', inail: 480 }`);
    const d = await run('datiDellaCopia()');
    expect(d.impostazioni.datiAttivita).toMatchObject({ nome: 'Verde Ale', fisco: { regime: 'forfettario', inail: 480 } });
    run('delete datiAttivita.nome; delete datiAttivita.fisco');
  });
});

describe('Il logo (18/12)', () => {
  it('senza logo: riquadro per aggiungerlo; con il logo: l’immagine e Cambia, Sistema, Togli', () => {
    run('delete datiAttivita.logo');
    expect(run('htmlLogoAttivita()')).toContain('Aggiungi il tuo logo');
    run(`datiAttivita.logo = 'data:image/jpeg;base64,AAAA'; datiAttivita.logoForma = 'largo'`);
    const h = run('htmlLogoAttivita()');
    expect(h).toContain('data:image/jpeg;base64,AAAA');
    expect(h).toContain('largo');
    expect(h).toContain('Sistema');
    run('delete datiAttivita.logo; delete datiAttivita.logoForma');
  });
});
