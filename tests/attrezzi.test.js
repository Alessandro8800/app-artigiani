// Assistente con gli attrezzi (7/12, passo 1): l'AI è finta (un copione di risposte), così si prova il giro
// "chiede → attrezzo → risultato → chiede" senza internet e senza costi.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);

const lav = (o = {}) => ({ id: 1, nome: 'Rossi Mario', data: run('tra(1)'), fatto: false, prezzo: 80, cosa: 'Taglio prato', durata: 2, ...o });
const usa = (id, name, input) => ({ type: 'tool_use', id, name, input });
const passo = (...blocchi) => ({ stop_reason: 'tool_use', content: blocchi });
const fine = testo => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: testo }] });
// Prepara il copione e fa il giro; restituisce l'esito e i messaggi visti dall'AI a ogni chiamata
async function giro(frase, copione, sceltaFinta) {
  run(`var _copione = ${JSON.stringify(copione)}; var _visti = [];
    chiamaClaudeMessaggi = async b => { _visti.push(JSON.parse(JSON.stringify(b.messages))); return _copione.shift() || ${JSON.stringify(fine('basta'))}; };
    chiediSceltaTra = async d => { _domanda = d; return ${JSON.stringify(sceltaFinta ?? null)}; }; var _domanda = null;
    var _esito = null; assistenteConAttrezzi(${JSON.stringify(frase)}).then(x => { _esito = x; });`);
  for (let i = 0; i < 30 && !run('_esito'); i++) await new Promise(r => setTimeout(r, 0));
  return { esito: run('_esito'), visti: run('_visti'), domanda: run('_domanda') };
}

beforeEach(() => {
  run(`lavori.length = 0; for (const k of Object.keys(extra)) delete extra[k];`);
  run(`lavori.push(${JSON.stringify(lav())}, ${JSON.stringify(lav({ id: 2, nome: 'Verdi', cosa: 'Siepe', data: run('tra(0)') }))})`);
});

describe('gli attrezzi come li vede l\'API', () => {
  it('nomi validi, descrizione e schema per ognuno', () => {
    const t = run('ATTREZZI_API');
    expect(t.length).toBeGreaterThan(10);
    for (const a of t) {
      expect(a.name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
      expect(a.description.length).toBeGreaterThan(10);
      expect(a.input_schema.type).toBe('object');
    }
  });
});

describe('il giro con l\'AI finta', () => {
  it('"metti Rossi blu": cerca il cliente, cambia il colore, e Annulla lo rimette com\'era', async () => {
    const { esito, visti } = await giro('metti Rossi blu', [
      passo(usa('a', 'cerca_cliente', { nome: 'Rossi' })),
      passo(usa('b', 'colore_cliente', { nome: 'Rossi Mario', colore: 'blu' })),
      fine('Rossi Mario ora è blu.'),
    ]);
    expect(run(`extra['Rossi Mario'].colore`)).toBe('#3b82c4');
    expect(esito.fatti).toEqual(['Rossi Mario: blu']);
    expect(visti.length).toBe(2);   // dopo aver FATTO non richiama l'AI: l'avviso lo scrive l'app
    // al secondo giro l'AI ha letto il risultato della ricerca, con il nome vero
    const risultato = visti[1].at(-1).content[0];
    expect(risultato.type).toBe('tool_result');
    expect(risultato.content).toContain('Rossi Mario');
    run(`_esito.annulla.forEach(f => f())`);
    expect(run(`extra['Rossi Mario'].colore`)).toBe('');
  });

  it('due Rossi: chiede quale e usa quello scelto', async () => {
    run(`lavori.push(${JSON.stringify(lav({ id: 3, nome: 'Rossi Anna' }))})`);
    const { domanda } = await giro('metti Rossi rosa', [
      passo(usa('a', 'cerca_cliente', { nome: 'Rossi' })),
      passo(usa('b', 'chiedi_quale', { domanda: 'Quale Rossi?', scelte: [{ testo: 'Rossi Mario', valore: 'Rossi Mario' }, { testo: 'Rossi Anna', valore: 'Rossi Anna' }] })),
      passo(usa('c', 'colore_cliente', { nome: 'Rossi Anna', colore: 'rosa' })),
      fine('Fatto.'),
    ], 'Rossi Anna');
    expect(domanda.titolo).toBe('Quale Rossi?');
    expect(run(`extra['Rossi Anna'].colore`)).toBe('#e05591');
    expect(run(`extra['Rossi Mario']?.colore || ''`)).toBe('');
  });

  it('cerca_cliente trova tutti e due i Rossi', () => {
    run(`lavori.push(${JSON.stringify(lav({ id: 3, nome: 'Rossi Anna' }))})`);
    expect(run(`ATTREZZI.find(a => a.nome === 'cerca_cliente').fai({ nome: 'rossi' }).trovati.map(c => c.nome)`)).toEqual(['Rossi Mario', 'Rossi Anna']);
  });

  it('"ho finito dai Verdi": guarda i lavori di oggi e segna fatto quello giusto', async () => {
    const { esito, visti } = await giro('ho finito dai Verdi', [
      passo(usa('a', 'lavori_del_giorno', { giorno: 'oggi' })),
      passo(usa('b', 'segna_fatto', { id_lavoro: '2', fatto: true })),
      fine('Verdi: fatto.'),
    ]);
    expect(visti[1].at(-1).content[0].content).toContain('"id":2');
    expect(run(`lavoroDaId(2).fatto`)).toBe(true);
    expect(run(`lavoroDaId(1).fatto`)).toBe(false);
    expect(esito.fatti).toEqual(['Verdi: fatto']);
  });

  it('cambia prezzo e ora; sposta a un altro giorno; Annulla rimette tutto', async () => {
    const prima = run(`({ ...lavoroDaId(1) })`);
    const { esito } = await giro('quello di Rossi di domani mettilo a 120 alle 8 e spostalo a dopodomani', [
      passo(usa('a', 'lavori_del_cliente', { nome: 'Rossi Mario' })),
      passo(usa('b', 'cambia_lavoro', { id_lavoro: '1', prezzo: 120, ora: '08:00' }), usa('c', 'sposta_lavoro', { id_lavoro: '1', giorno: 'dopodomani' })),
      fine('Fatto.'),
    ]);
    expect(run(`lavoroDaId(1).prezzo`)).toBe(120);
    expect(run(`lavoroDaId(1).ora`)).toBe('08:00');
    expect(run(`lavoroDaId(1).data`)).toBe(run('tra(2)'));
    expect(esito.fatti.length).toBe(2);
    run(`[..._esito.annulla].reverse().forEach(f => f())`);
    expect(run(`lavoroDaId(1).prezzo`)).toBe(prima.prezzo);
    expect(run(`lavoroDaId(1).data`)).toBe(prima.data);
    expect(run(`lavoroDaId(1).ora`)).toBeUndefined();
  });

  it('due attrezzi nello stesso passo: i risultati tornano insieme, in un solo messaggio', async () => {
    const { visti } = await giro('x', [
      passo(usa('a', 'lavori_del_giorno', { giorno: 'oggi' }), usa('b', 'lavori_del_giorno', { giorno: 'domani' })),
      fine('ok'),
    ]);
    const ultimo = visti[1].at(-1);
    expect(ultimo.role).toBe('user');
    expect(ultimo.content.map(c => c.tool_use_id)).toEqual(['a', 'b']);
  });

  it('un id sbagliato non rompe niente: l\'AI riceve l\'errore', async () => {
    const { visti } = await giro('segna fatto il lavoro 99', [passo(usa('a', 'segna_fatto', { id_lavoro: '99', fatto: true })), fine('Non l\'ho trovato.')]);
    const r = visti[1].at(-1).content[0];
    expect(r.is_error).toBe(true);
    expect(r.content).toContain('nessun lavoro con id 99');
  });

  it('lavoro nuovo, pagamento e nota passano dal canale di prima (Da confermare)', async () => {
    const { esito } = await giro('domani taglio prato dai Bianchi 100 euro, Rossi mi ha dato 50', [
      passo(usa('a', 'nuovo_lavoro', { nome: 'Bianchi', lavoro: 'taglio prato', data: 'domani', importo: 100 }), usa('b', 'pagamento', { nome: 'Rossi Mario', importo: 50 })),
      fine('Messo in Da confermare.'),
    ]);
    expect(esito.comePrima).toEqual([
      { tipo: 'cliente', nome: 'Bianchi', lavoro: 'taglio prato', data: 'domani', importo: 100 },
      { tipo: 'pagamento', nome: 'Rossi Mario', importo: 50 },
    ]);
    expect(esito.fatti).toEqual([]);
  });

  it('si ferma dopo GIRI_MASSIMI anche se l\'AI continua a chiedere attrezzi', async () => {
    const tanti = Array.from({ length: 10 }, (_, i) => passo(usa('x' + i, 'lavori_del_giorno', { giorno: 'oggi' })));
    const { visti } = await giro('x', tanti);
    expect(visti.length).toBe(run('GIRI_MASSIMI'));
  });

  it('lavori_del_giorno con un giorno passato ("lunedì" = quello appena passato)', () => {
    const NOMI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
    const g = NOMI[run(`daIso(tra(-3)).getDay()`)];
    expect(run(`ATTREZZI.find(a => a.nome === 'lavori_del_giorno').fai({ giorno: ${JSON.stringify(g)}, passato: true }).giorno`)).toBe(run('tra(-3)'));
  });

  it('acceso solo sul computer e solo con l\'interruttore', () => {
    expect(run(`assistenteNuovoAcceso()`)).toBe(false);
  });

  it('velocità: con il contesto basta UNA chiamata per fare una cosa', async () => {
    const { esito, visti } = await giro('metti Rossi blu', [passo(usa('a', 'colore_cliente', { nome: 'Rossi Mario', colore: 'blu' })), fine('non deve servire')]);
    expect(visti.length).toBe(1);
    expect(esito.fatti).toEqual(['Rossi Mario: blu']);
  });

  it('velocità: dopo un errore richiama l\'AI per correggere', async () => {
    const { visti } = await giro('x', [passo(usa('a', 'segna_fatto', { id_lavoro: '99', fatto: true })), passo(usa('b', 'segna_fatto', { id_lavoro: '2', fatto: true })), fine('no')]);
    expect(visti.length).toBe(2);
    expect(run('lavoroDaId(2).fatto')).toBe(true);
  });

  it('il contesto dato all\'AI ha i clienti e i lavori vicini con il loro id', () => {
    const t = run('istruzioniAttrezzi()');
    expect(t).toContain('Rossi Mario');
    expect(t).toContain('id 2 | ' + run('tra(0)'));
    expect(t).toContain('Taglio prato');
  });

  it('chiede ad Haiku di non ragionare prima (più veloce)', async () => {
    run(`var _corpo = null; chiamaClaudeMessaggi = async b => { _corpo = b; return { stop_reason: 'end_turn', content: [] }; }; assistenteConAttrezzi('x');`);
    for (let i = 0; i < 10 && !run('_corpo'); i++) await new Promise(r => setTimeout(r, 0));
    expect(run('_corpo.thinking')).toEqual({ type: 'disabled' });
  });
});
