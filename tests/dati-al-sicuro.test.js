// Dati al sicuro (21/12/2026): il caricamento dice com'è andato, la copia si controlla prima di rimetterla,
// la pagina che cancellava tutto non c'è più.
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

// Fa leggere a dbCarica le righe date (nell'ordine delle chiavi che chiede)
async function caricaCon(righe) {
  return run(`(async () => {
    const a = ARCHIVIO.aperto, l = ARCHIVIO.leggi, righe = ${JSON.stringify(righe)};
    ARCHIVIO.aperto = () => true;
    ARCHIVIO.leggi = async chiavi => chiavi.map(k => (k in righe ? { chiave: k, valore: righe[k] } : undefined));
    try { const r = await dbCarica(); return { ok: r.ok, errore: !!r.errore, senza: !!r.senzaArchivio }; }
    finally { ARCHIVIO.aperto = a; ARCHIVIO.leggi = l; }
  })()`);
}

describe('dati al sicuro', () => {
  it('caricamento riuscito: dice ok', async () => {
    const r = await caricaCon({ lavori: JSON.stringify([{ id: 1, nome: 'Rossi', data: '2026-12-01', cosa: 'Siepe' }]), pagamenti: '[]' });
    expect(r.ok).toBe(true);
    expect(run(`lavori.some(l => l.nome === 'Rossi')`)).toBe(true);
  });

  it('un dato rovinato: dice che NON è andata (così l\'avvio non lascia salvare)', async () => {
    const r = await caricaCon({ lavori: '[{"id":1,"nome":"Rossi"', pagamenti: '[]' });
    expect(r.ok).toBe(false);
    expect(r.errore).toBe(true);
  });

  it('il database che non risponde: dice che NON è andata', async () => {
    const r = await run(`(async () => {
      const a = ARCHIVIO.aperto, l = ARCHIVIO.leggi;
      ARCHIVIO.aperto = () => true; ARCHIVIO.leggi = async () => { throw new Error('rotto'); };
      try { return (await dbCarica()).ok; } finally { ARCHIVIO.aperto = a; ARCHIVIO.leggi = l; }
    })()`);
    expect(r).toBe(false);
  });

  it('senza database: lo dice (per la striscia "non lascia salvare")', async () => {
    const r = await run(`(async () => { const a = ARCHIVIO.aperto; ARCHIVIO.aperto = () => false; try { return (await dbCarica()).senzaArchivio; } finally { ARCHIVIO.aperto = a; } })()`);
    expect(r).toBe(true);
  });

  it('l\'avvio si ferma se i dati non si leggono, prima di segnaPronto', () => {
    const t = fs.readFileSync('public/js/11b-preventivi.js', 'utf8');
    const fermo = t.indexOf('letto.ok === false'), pronto = t.indexOf('ARCHIVIO.segnaPronto()');
    expect(fermo).toBeGreaterThan(0);
    expect(fermo).toBeLessThan(pronto);
    expect(t.slice(fermo, pronto)).toMatch(/datiNonLetti\(letto\); return;/);
  });

  it('copia buona: passa il controllo', () => {
    const d = { lavori: [{ id: 1 }], pagamenti: [], archivio: [{ chiave: 'lavori', valore: '[{"id":1}]' }, { chiave: 'extra', valore: '{}' }, { chiave: '_nrId', valore: 3 }, { chiave: 'cronometro', valore: '' }] };
    expect(run(`controllaCopia(${JSON.stringify(d)})`)).toBe('');
    expect(run(`controllaCopia({ lavori: [], pagamenti: [] })`)).toBe('');   // copia vecchia, senza archivio
  });

  it('copia rovinata: il controllo la ferma', () => {
    const rotta = v => run(`controllaCopia(${JSON.stringify(v)})`);
    expect(rotta({ lavori: 'x', pagamenti: [] })).not.toBe('');
    expect(rotta({ lavori: [null], pagamenti: [] })).not.toBe('');
    expect(rotta({ lavori: [], pagamenti: [], archivio: [{ chiave: 'lavori', valore: '[{"id":1' }] })).toMatch(/rovinata/);
    expect(rotta({ lavori: [], pagamenti: [], archivio: [{ chiave: 'lavori', valore: '{}' }] })).toMatch(/rovinata/);
    expect(rotta({ lavori: [], pagamenti: [], archivio: [{ chiave: 'extra', valore: '[1,2' }] })).toMatch(/rovinata/);
    expect(rotta({ lavori: [], pagamenti: [], archivio: [{ valore: '1' }] })).toMatch(/rovinata/);
  });

  it('l\'archivio sa tenere da parte i dati di prima e avvisare se non salva', () => {
    expect(run(`['tieniPrima','copiaDiPrima','tornaAPrima','buttaPrima','seNonSalva'].every(f => typeof ARCHIVIO[f] === 'function')`)).toBe(true);
  });

  it('la pagina che cancellava tutto non c\'è più', () => {
    expect(fs.existsSync('public/reset.html')).toBe(false);
  });
});
