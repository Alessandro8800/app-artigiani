// Test dello storico dell'inbox: i campi della voce devono restare, e il testo deve essere protetto.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

describe('storico inbox', () => {
  it('quando una voce viene scartata o confermata, lo storico conserva i suoi campi (per poterla rivedere)', () => {
    run(`INBOX_ESEMPI.nota.voci.splice(0, Infinity, { testa: 'Pagamento', dati: 'Rossi 80', campi: [['Cliente', 'Rossi'], ['Importo', '80']] })`);
    run(`STORICO_ESEMPI.nota.splice(0, Infinity)`);
    run(`rimuoviVoceInbox('nota', { testa: 'Pagamento', dati: 'Rossi 80' }, 'ok')`);
    expect(run(`JSON.stringify(STORICO_ESEMPI.nota[0].campi)`)).toBe(JSON.stringify([['Cliente', 'Rossi'], ['Importo', '80']]));
  });
});

describe('testo protetto', () => {
  it('sicuro() rende innocui <, >, & e virgolette', () => {
    expect(run(`sicuro('<img src=x onerror="a()">')`)).toBe('&lt;img src=x onerror=&quot;a()&quot;&gt;');
  });
});
