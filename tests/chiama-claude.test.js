// Una sola strada per l'assistente (7/12): risposta, contatore del mese, errori detti chiari.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  run(`AbortController = class { constructor() { this.signal = {}; } abort() {} };`);
  run(`var _mem = {}; localStorage.getItem = k => k in _mem ? _mem[k] : null; localStorage.setItem = (k, v) => { _mem[k] = String(v); }; localStorage.removeItem = k => { delete _mem[k]; };`);
});
// (24/12 notte) Niente più chiavi né codici: l'assistente lavora per chi è entrato, e sempre passando dal nostro server
beforeEach(() => { run(`_mem = { 'server-assistente': 'http://server.prova' }; ACCOUNT = { gettone: 'g-1', email: 'marco@gmail.com', nome: 'Marco' }; _creditoAvvisato = false; _limiteAvvisato = '';`); });
// Risposta finta del servizio
const rispondi = (stato, corpo) => run(`fetch = async () => ({ ok: ${stato < 300}, status: ${stato}, json: async () => (${JSON.stringify(corpo)}) })`);

describe('chiamaClaude', () => {
  it('restituisce solo il testo (non il ragionamento) e conta la richiesta del mese', async () => {
    rispondi(200, { content: [{ type: 'thinking', thinking: 'boh' }, { type: 'text', text: '{"ok":1}' }], usage: { input_tokens: 900, output_tokens: 40 } });
    expect(await run(`chiamaClaude({ system: 's', testo: 't' })`)).toBe('{"ok":1}');
    await run(`chiamaClaude({ system: 's', testo: 't' })`);
    expect(run('usoAI()')).toMatchObject({ richieste: 2, entrata: 1800, uscita: 80 });
  });
  it('la spesa conta la memoria come il server: 1,25× quando si scrive, 0,1× quando si rilegge', async () => {
    rispondi(200, { content: [], usage: { input_tokens: 1000, cache_creation_input_tokens: 4000, cache_read_input_tokens: 0, output_tokens: 0 } });
    await run(`chiamaClaude({ system: 's', testo: 't' })`);
    expect(run('usoAI().dollari')).toBeCloseTo(0.0006, 5);
    rispondi(200, { content: [], usage: { input_tokens: 1000, cache_read_input_tokens: 4000, output_tokens: 0 } });
    await run(`chiamaClaude({ system: 's', testo: 't' })`);
    expect(run('usoAI().dollari')).toBeCloseTo(0.00074, 5);
    expect(run('usoAI().risparmiata')).toBe(4000);
  });
  it('il contatore riparte ogni mese', () => {
    run(`localStorage.setItem('uso-ai', JSON.stringify({ mese: '2000-01', richieste: 99, entrata: 1, uscita: 1 }))`);
    expect(run('usoAI().richieste')).toBe(0);
  });
  it('il server non mi riconosce più: si esce e si rientra', async () => {
    run(`var _scaduto = 0; accountScaduto = () => { _scaduto++; ACCOUNT = null; }`);
    rispondi(401, { motivo: 'non_entrato', error: { message: 'Devi entrare di nuovo' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 401, motivo: 'non_entrato' });
    expect(run('_scaduto')).toBe(1);
    expect(run('assistenteAttivo()')).toBe(false);
  });
  it('credito finito o limite di spesa: lo riconosce e avvisa una volta sola', async () => {
    rispondi(400, { error: { message: 'Your credit balance is too low to access the Anthropic API.' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 400 });
    expect(run('_creditoAvvisato')).toBe(true);
    expect(run(`motivoErroreAI({ stato: 400, dettaglio: 'Your credit balance is too low' })`)).toBe('l’assistente ha finito il credito');
    expect(run(`errCredito({ stato: 400, dettaglio: 'You have reached your specified API usage limits.' })`)).toBe(true);
    expect(run(`errCredito({ stato: 400, dettaglio: 'messages: field required' })`)).toBe(false);
  });
  it('chi non è entrato non chiama nemmeno', async () => {
    run(`ACCOUNT = null; var _chiamato = false; fetch = async () => { _chiamato = true; }`);
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 401 });
    expect(run('_chiamato')).toBe(false);
  });
});

// La richiesta va sempre al nostro server (che ha la chiave), con il gettone dell'account, il telefono e il tipo
describe('sempre dal nostro server', () => {
  it('manda al server con il gettone, senza chiavi né codici, e dice che tipo di richiesta è', async () => {
    run(`var _rich = null; fetch = async (url, o) => { _rich = { url, o }; return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'ok' }], usage: {} }) }; }`);
    expect(await run(`chiamaClaude({ system: 's', testo: 't', tipo: 'frase' })`)).toBe('ok');
    // (1/1, controllo generale) fuori da 127.0.0.x la voce "server-assistente" non vale più: si parla solo col server pubblicato
    expect(run('_rich.url')).toBe(run('SERVER_ASSISTENTE_PUBBLICATO') + '/v1/messages');
    expect(run('_rich.o.headers')).toMatchObject({ Authorization: 'Bearer g-1', 'X-Tipo': 'frase' });
    expect(run(`'x-api-key' in _rich.o.headers || 'X-Codice' in _rich.o.headers`)).toBe(false);
    expect(run('assistenteAttivo()')).toBe(true);
  });
  it('frasi finite: resta dentro e lo dice chiaro', async () => {
    rispondi(429, { motivo: 'limite_giorno', error: { message: 'Frasi di oggi finite' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 429, motivo: 'limite_giorno' });
    expect(run('assistenteAttivo()')).toBe(true);
    expect(run(`motivoErroreAI({ stato: 429, motivo: 'limite_giorno' })`)).toContain('domani si riparte');
  });
  it('il codice e la chiave di prima non esistono più', () => {
    expect(run(`typeof ASSISTENTE_CODICE + typeof ANTHROPIC_KEY + typeof apriChiaveAI`)).toBe('undefinedundefinedundefined');
  });
});
