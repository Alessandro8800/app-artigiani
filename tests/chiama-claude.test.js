// Una sola strada per l'assistente (7/12): risposta, contatore del mese, errori detti chiari.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  run(`AbortController = class { constructor() { this.signal = {}; } abort() {} };`);
  run(`var _mem = {}; localStorage.getItem = k => k in _mem ? _mem[k] : null; localStorage.setItem = (k, v) => { _mem[k] = String(v); }; localStorage.removeItem = k => { delete _mem[k]; };`);
});
beforeEach(() => { run(`_mem = {}; ANTHROPIC_KEY = 'sk-ant-prova-1234567890123456789012345'; _creditoAvvisato = false;`); });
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
  it('chiave sbagliata: la toglie e lo annota nel registro', async () => {
    rispondi(401, { error: { message: 'invalid x-api-key' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 401 });
    expect(run('ANTHROPIC_KEY')).toBe('');
    expect(run(`leggiRegistro().some(x => x.tipo === 'ai' && x.messaggio.includes('la chiave non è valida'))`)).toBe(true);
  });
  it('credito finito o limite di spesa: lo riconosce e avvisa una volta sola', async () => {
    rispondi(400, { error: { message: 'Your credit balance is too low to access the Anthropic API.' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 400 });
    expect(run('_creditoAvvisato')).toBe(true);
    expect(run(`motivoErroreAI({ stato: 400, dettaglio: 'Your credit balance is too low' })`)).toBe('credito Anthropic finito');
    expect(run(`errCredito({ stato: 400, dettaglio: 'You have reached your specified API usage limits.' })`)).toBe(true);
    expect(run(`errCredito({ stato: 400, dettaglio: 'messages: field required' })`)).toBe(false);
  });
  it('senza chiave non chiama nemmeno', async () => {
    run(`ANTHROPIC_KEY = ''; var _chiamato = false; fetch = async () => { _chiamato = true; }`);
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 401 });
    expect(run('_chiamato')).toBe(false);
  });
});

// (10/12) Con il codice la richiesta va al piccolo server (che ha la chiave), con codice, telefono e tipo
describe('con il codice del server', () => {
  beforeEach(() => { run(`ANTHROPIC_KEY = ''; _mem['server-assistente'] = 'http://server.prova'; ASSISTENTE_CODICE = 'PANDA42'; _limiteAvvisato = '';`); });
  it('manda al server, senza chiave, e dice che tipo di richiesta è', async () => {
    run(`var _rich = null; fetch = async (url, o) => { _rich = { url, o }; return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'ok' }], usage: {} }) }; }`);
    expect(await run(`chiamaClaude({ system: 's', testo: 't', tipo: 'frase' })`)).toBe('ok');
    expect(run('_rich.url')).toBe('http://server.prova/v1/messages');
    expect(run('_rich.o.headers')).toMatchObject({ 'X-Codice': 'PANDA42', 'X-Tipo': 'frase' });
    expect(run(`'x-api-key' in _rich.o.headers`)).toBe(false);
    expect(run('assistenteAttivo()')).toBe(true);
  });
  it('codice non più valido: lo toglie; frasi finite: lo tiene e lo dice chiaro', async () => {
    rispondi(429, { motivo: 'limite_giorno', error: { message: 'Frasi di oggi finite' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ stato: 429, motivo: 'limite_giorno' });
    expect(run('ASSISTENTE_CODICE')).toBe('PANDA42');
    expect(run(`motivoErroreAI({ stato: 429, motivo: 'limite_giorno' })`)).toContain('domani si riparte');
    rispondi(401, { motivo: 'altro_telefono', error: { message: 'altro telefono' } });
    await expect(run(`chiamaClaude({ system: 's', testo: 't' })`)).rejects.toMatchObject({ motivo: 'altro_telefono' });
    expect(run('ASSISTENTE_CODICE')).toBe('');
    expect(run('assistenteAttivo()')).toBe(false);
  });
  it('il codice si scrive come capita', () => {
    expect(run(`pulisciCodiceAssistente(' panda 42 ')`)).toBe('PANDA42');
  });
});
