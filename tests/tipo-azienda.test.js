// Il tipo di cliente "Fabbrica" diventa "Azienda" (3/12/2026): lavori, clienti e colori già salvati si aggiornano una volta.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => avviaAmbiente());

describe('Fabbrica → Azienda', () => {
  it('cambia lavori, clienti, elenco dei tipi e colori; il resto non si tocca', () => {
    run(`lavori.length = 0; lavori.push({ id: 1, nome: 'Ditta Neri', tipo: 'Fabbrica', data: '2026-01-05' }, { id: 2, nome: 'Rossi', tipo: 'Privato', data: '2026-01-06' });
         for (const k of Object.keys(extra)) delete extra[k]; extra['Ditta Neri'] = { tipo: 'Fabbrica' };
         TIPI.splice(0, TIPI.length, 'Privato', 'Condominio', 'Fabbrica');
         datiAttivita.TIPI_COLORI = { Privato: '#aaa', Condominio: '#33c', Fabbrica: '#85c' };`);
    expect(run(`aggiornaTipoAzienda()`)).toBe(true);
    expect(run(`lavori.map(l => l.tipo).join()`)).toBe('Azienda,Privato');
    expect(run(`extra['Ditta Neri'].tipo`)).toBe('Azienda');
    expect(run(`TIPI.join()`)).toBe('Privato,Condominio,Azienda');
    expect(run(`JSON.stringify(datiAttivita.TIPI_COLORI)`)).toBe('{"Privato":"#aaa","Condominio":"#33c","Azienda":"#85c"}');
  });

  it('la seconda volta non c\'è più niente da cambiare', () => {
    expect(run(`aggiornaTipoAzienda()`)).toBe(false);
  });

  it('se "Azienda" c\'era già tra i tipi, non compare due volte', () => {
    run(`TIPI.splice(0, TIPI.length, 'Privato', 'Fabbrica', 'Azienda');`);
    run(`aggiornaTipoAzienda()`);
    expect(run(`TIPI.join()`)).toBe('Privato,Azienda');
  });

  it('un nome con "srl" o "ditta" diventa Azienda', () => {
    expect(run(`tipoDaNome('Ditta Rossi srl')`)).toBe('Azienda');
  });
});
