// Avvisi (6/12): Messaggio e Chiama vanno dritti a WhatsApp e al telefono; la X nasconde per 7 giorni,
// ma l'avviso ricompare prima se la cosa peggiora (da arancione a rosso).
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.splice(0, Infinity); pagamenti.splice(0, Infinity); speseRicorrenti.splice(0, Infinity); cronometro = null;
    for (const k of Object.keys(AVVISI_NASCOSTI)) delete AVVISI_NASCOSTI[k];
    for (const k of Object.keys(extra)) delete extra[k];
    soglie.arancio = 7; soglie.rosso = 21`);
});
const pagamento = () => run(`calcolaAvvisi().find(a => a.gruppo === 'Non ti hanno pagato')`);

describe('chi non paga: tasti diretti', () => {
  it('arancione con numero: un solo tasto, Manda il 1° messaggio (WhatsApp col testo)', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-10), fatto: true, prezzo: 100 }); prendiExtra('Rossi').tel = '333 1234567'; prendiExtra('Rossi').registrato = true`);
    const a = pagamento();
    expect(a.azioni.map(x => x.etichetta)).toEqual(['Manda il 1° messaggio']);
    expect(a.azioni[0].link).toMatch(/^https:\/\/wa\.me\/393331234567\?text=/);
    expect(decodeURIComponent(a.azioni[0].link.split('text=')[1])).toContain('100 €');
  });
  it('rosso con numero: un solo tasto, Chiama', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-30), fatto: true, prezzo: 100 }); prendiExtra('Rossi').tel = '3331234567'; prendiExtra('Rossi').registrato = true`);
    expect(pagamento().azioni.map(x => x.etichetta)).toEqual(['Chiama']);
    expect(pagamento().azioni[0].link).toBe('tel:3331234567');
  });
  it('senza numero: Manda il 1° messaggio, e lo dice', () => {
    run(`lavori.push({ id: 1, nome: 'Bianchi', data: tra(-10), fatto: true, prezzo: 80 }); prendiExtra('Bianchi').registrato = true`);
    const a = pagamento();
    expect(a.azioni.map(x => x.etichetta)).toEqual(['Manda il 1° messaggio']);
    expect(a.sotto).toContain('manca il numero');
  });
});

describe('la X', () => {
  it('nasconde l\'avviso, e Annulla (togliere la chiave) lo rimette', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-10), fatto: true, prezzo: 100 }); prendiExtra('Rossi').registrato = true`);
    const chiave = pagamento().chiave;
    run(`AVVISI_NASCOSTI[${JSON.stringify(chiave)}] = tra(6)`);
    expect(pagamento()).toBeUndefined();
    run(`delete AVVISI_NASCOSTI[${JSON.stringify(chiave)}]`);
    expect(pagamento()).toBeDefined();
  });
  it('dopo i 7 giorni torna', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-10), fatto: true, prezzo: 100 }); prendiExtra('Rossi').registrato = true`);
    run(`AVVISI_NASCOSTI[${JSON.stringify(pagamento().chiave)}] = tra(-1)`);
    expect(pagamento()).toBeDefined();
  });
  it('se da arancione diventa rosso, ricompare subito', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(-10), fatto: true, prezzo: 100 }); prendiExtra('Rossi').registrato = true`);
    run(`AVVISI_NASCOSTI[${JSON.stringify(pagamento().chiave)}] = tra(6)`);
    run(`lavori[0].data = tra(-25)`);   // ora è in rosso
    expect(pagamento()).toBeDefined();
    expect(pagamento().alto).toBe(true);
  });
});
