// Le frasi dette a voce (tests/voci.json) con le risposte dell'assistente registrate (tests/voci-registrate.json).
// Controlla che l'app trasformi ogni risposta nell'operazione giusta, sui clienti della demo. Niente rete, niente costo.
// Per registrare di nuovo le risposte (dopo aver cambiato le istruzioni dell'assistente): prove/copione.js → registraVoci().
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import { run, avviaAmbiente } from './ambiente.js';

const { frasi } = JSON.parse(fs.readFileSync('tests/voci.json', 'utf8'));
const { risposte } = JSON.parse(fs.readFileSync('tests/voci-registrate.json', 'utf8'));
const demo = fs.readFileSync('public/demo-dati.json', 'utf8');

beforeAll(() => {
  avviaAmbiente();
  run(`(() => { const d = JSON.parse(${JSON.stringify(demo)}); lavori.splice(0, Infinity, ...d.lavori); pagamenti.splice(0, Infinity, ...d.pagamenti); Object.assign(extra, d.extra); normalizzaPromemoria(); })()`);
});

describe('frasi dette a voce (risposte registrate)', () => {
  for (const { frase, atteso } of frasi) {
    it(frase, () => {
      if (!atteso.length) { expect(run(`fraseVuota(${JSON.stringify(frase)})`)).toBe(true); return; }
      const ris = risposte[frase];
      expect(ris, 'manca la risposta registrata: rifai registraVoci()').toBeTruthy();
      const ops = run(`(${JSON.stringify(ris.operations)}).map(op => { const o = validaOperazione(op, ${JSON.stringify(frase)}); o._cliente = o.nome ? (trovaCliente(o.nome)?.nome || null) : null; return o; })`);
      expect(ops.length).toBe(atteso.length);
      atteso.forEach((a, i) => {
        const o = ops[i];
        expect(o.tipo).toBe(a.tipo);
        if (a.nome) expect(o._cliente).toBe(a.nome);
        if (a.importo !== undefined) expect(o.importo).toBe(a.importo);
        if (a.senzaImporto) expect(o.importo).toBe(null);
        if (a.ora) expect(o.ora).toBe(a.ora);
        if (a.data) expect(run(`normalizza(${JSON.stringify(o.data || '')})`)).toContain(run(`normalizza(${JSON.stringify(a.data)})`));
        if (a.oreGiornata) expect(o.ore).toBe(run(`${a.oreGiornata} * oreGiornata`));
        if (a.ore) expect(o.ore).toBe(a.ore);
        if (a.ripeti) expect(o.ripeti).toBe(a.ripeti);
        if (a.frequenza !== undefined) expect(o.frequenza ?? null).toBe(a.frequenza);
        if (a.azione) expect(o.azione).toBe(a.azione);
        if (a.sottotipo) expect(o.sottotipo).toBe(a.sottotipo);
        if (a.lavoro) expect(run(`normalizza(${JSON.stringify(o.lavoro || '')})`)).toContain(a.lavoro);
        if (a.testo) expect(run(`normalizza(${JSON.stringify(o.testo || '')})`)).toContain(a.testo);
      });
    });
  }
});
