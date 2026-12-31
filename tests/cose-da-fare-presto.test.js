// Cose da fare presto (21/12/2026): un dato rovinato non blocca tutto, i preventivi vecchi non cambiano totale,
// la maiuscola del nome si può correggere, la scheda del lavoro salva subito.
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

async function caricaCon(righe) {
  return run(`(async () => {
    const a = ARCHIVIO.aperto, l = ARCHIVIO.leggi, s = ARCHIVIO.scrivi, righe = ${JSON.stringify(righe)}, scritte = [];
    ARCHIVIO.aperto = () => true;
    ARCHIVIO.leggi = async chiavi => chiavi.map(k => (k in righe ? { chiave: k, valore: righe[k] } : undefined));
    ARCHIVIO.scrivi = r => scritte.push(...r.map(x => x.chiave));
    try { const r = await dbCarica(); return { ok: r.ok, sistemati: r.sistemati || [], scritte }; }
    finally { ARCHIVIO.aperto = a; ARCHIVIO.leggi = l; ARCHIVIO.scrivi = s; }
  })()`);
}

describe('un dato rovinato non blocca tutto', () => {
  it('impostazioni rovinate: l\'app parte lo stesso e la riga rovinata resta da parte', async () => {
    const r = await caricaCon({ lavori: JSON.stringify([{ id: 1, nome: 'Rossi', data: '2026-12-01', cosa: 'Siepe' }]), pagamenti: '[]', impostazioniLavoro: '{"DURATE":[1,2', inbox: '{rotto' });
    expect(r.ok).toBe(true);
    expect(r.sistemati).toEqual(expect.arrayContaining(['impostazioniLavoro', 'inbox']));
    expect(r.scritte).toEqual(expect.arrayContaining(['rotto-impostazioniLavoro', 'rotto-inbox']));
    expect(run(`lavori.some(l => l.nome === 'Rossi')`)).toBe(true);
  });

  it('i lavori rovinati invece fermano tutto (lì non si rischia)', async () => {
    const r = await caricaCon({ lavori: '[{"id":1', pagamenti: '[]' });
    expect(r.ok).toBe(false);
  });

  it('un lavoro senza data, senza cliente, col prezzo strano o col numero doppio viene sistemato', async () => {
    const lav = [{ id: 1, nome: 'Rossi', data: '2026-12-01', cosa: 'Siepe', prezzo: 50 }, { id: 1, nome: 'Bianchi', data: 'boh', cosa: 'Erba', prezzo: 'tanto' }, { id: 3, nome: '', data: '2026-12-02', cosa: 'Prato' }, null, 'x'];
    const r = await caricaCon({ lavori: JSON.stringify(lav), pagamenti: JSON.stringify([{ nome: 'Rossi', importo: 50, data: '2026-12-01' }, { nome: 'Rossi', importo: 'x', data: '2026-12-01' }, { nome: 'Rossi', importo: 20, data: '' }]) });
    expect(r.ok).toBe(true);
    expect(r.sistemati).toEqual(expect.arrayContaining(['lavori', 'pagamenti']));
    expect(r.scritte).toEqual(expect.arrayContaining(['rotto-lavori', 'rotto-pagamenti']));
    expect(run(`lavori.length`)).toBe(3);
    expect(run(`new Set(lavori.map(l => l.id)).size`)).toBe(3);
    expect(run(`lavori.every(l => /^\\d{4}-\\d{2}-\\d{2}$/.test(l.data) && l.nome)`)).toBe(true);
    expect(run(`lavori.find(l => l.nome === 'Bianchi').prezzo`)).toBe(null);
    expect(run(`lavori.find(l => l.nome === 'Rossi').prezzo`)).toBe(50);   // quello buono non si tocca
    expect(run(`pagamenti.length`)).toBe(2);
    expect(run(`pagamenti.every(p => /^\\d{4}-\\d{2}-\\d{2}$/.test(p.data))`)).toBe(true);
    expect(run(`controllaDati().length`)).toBe(0);   // dopo, il controllo dei dati non trova più niente
  });

  it('dati buoni: non tocca niente e non scrive niente', async () => {
    const r = await caricaCon({ lavori: JSON.stringify([{ id: 1, nome: 'Rossi', data: '2026-12-01', cosa: 'Siepe', prezzo: 50 }, { id: 2, nome: 'Rossi', data: '2026-12-03', cosa: 'Erba', date: ['2026-12-03', '2026-12-04'] }]), pagamenti: '[]' });
    expect(r.sistemati).toEqual([]);
    expect(r.scritte).toEqual([]);
    expect(run(`lavori[1].date.length`)).toBe(2);
  });
});

describe('preventivi vecchi', () => {
  it('un preventivo fatto in forfettario tiene bollo e niente IVA anche se poi passi a ordinario', () => {
    const voci = [{ descrizione: 'Siepe', importo: 500, iva: 22 }];
    run(`datiAttivita.fisco = { regime: 'ordinario' }; datiAttivita.iva = [22];`);
    expect(run(`bolloDi(${JSON.stringify(voci)}, [22], 'forfettario')`)).toBe(2);
    expect(run(`ivaBreakdown(${JSON.stringify(voci)}, [22], 'forfettario').length`)).toBe(0);
    // e il contrario: fatto in ordinario, oggi forfettario
    run(`datiAttivita.fisco = { regime: 'forfettario' };`);
    expect(run(`bolloDi(${JSON.stringify(voci)}, [22], 'ordinario')`)).toBe(0);
    expect(run(`ivaBreakdown(${JSON.stringify(voci)}, [22], 'ordinario').reduce((s, r) => s + r.iva, 0)`)).toBe(110);
    // senza regime suo (bozza): vale quello di oggi
    expect(run(`bolloDi(${JSON.stringify(voci)}, [22])`)).toBe(2);
    expect(run(`totPrev({ voci: ${JSON.stringify(voci)}, totale: 500, iva: [22], regime: 'ordinario' })`)).toBe(610);
    run(`delete datiAttivita.fisco;`);
  });

  it('ogni conto di un preventivo salvato usa il suo regime, e il salvataggio lo scrive', () => {
    const t = fs.readFileSync('public/js/11b-preventivi.js', 'utf8');
    expect(t).not.toMatch(/\(p\.voci, p\.iva\)/);
    expect(t).toMatch(/regime: fiscoAttivo\(\)\.regime \|\| ''/);
  });
});

describe('clienti e scheda del lavoro', () => {
  it('la maiuscola del nome si può correggere: il cliente stesso non conta come doppione', () => {
    const t = fs.readFileSync('public/js/03c-calendario-del-foglio.js', 'utf8');
    expect(t).toMatch(/x\.nome !== vecchio && stessoCliente\(x\.nome, nuovo\)/);   // (1/1) il confronto ora è stessoCliente (spazi doppi, ordine delle parole)
  });

  it('la scheda del lavoro salva a ogni modifica e quando l\'app va in secondo piano', () => {
    const t = fs.readFileSync('public/js/08-lavori-e-conti.js', 'utf8');
    expect(t).toMatch(/z\.addEventListener\('change', salva\)/);
    expect(t).toMatch(/visibilitychange', \(\) => \{ if \(document\.visibilityState === 'hidden'\) dbSalva\(\)/);
  });
});
