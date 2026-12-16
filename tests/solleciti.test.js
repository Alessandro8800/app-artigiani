// Solleciti (16/12, scelta del titolare): una scaletta sola (1° messaggio, 2° messaggio, telefonata),
// testi professionali col "Lei" e l'app che ricorda quale messaggio è già partito.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.splice(0, Infinity); pagamenti.splice(0, Infinity); speseRicorrenti.splice(0, Infinity);
    for (const k of Object.keys(AVVISI_NASCOSTI)) delete AVVISI_NASCOSTI[k];
    for (const k of Object.keys(extra)) delete extra[k];
    soglie.arancio = 7; soglie.secondo = 14; soglie.rosso = 21; firma = 'Marco Bianchi'; caricaMessaggi(null)`);
});
const cliente = (giorni, tel = '333 1234567', prezzo = 100, cosa = 'Taglio siepe') => run(`lavori.push({ id: lavori.length + 1, nome: 'Rossi', data: tra(-${giorni}), fatto: true, prezzo: ${prezzo}, cosa: ${JSON.stringify(cosa)} });
  prendiExtra('Rossi').tel = ${JSON.stringify(tel)}; prendiExtra('Rossi').registrato = true`);
const passo = () => run(`passoSollecito({ nome: 'Rossi', tel: extra.Rossi.tel }, conto('Rossi'))`);
const testo = (q = 'primo') => run(`testoSollecito({ nome: 'Rossi', tel: extra.Rossi.tel }, conto('Rossi'), '${q}')`);

describe('i testi', () => {
  it('1° messaggio: col Lei, chi scrive, il lavoro con la data, la cifra', () => {
    cliente(10);
    const t = testo();
    const data = run(`giornoMese(tra(-10))`);
    expect(t).toMatch(/^Buongiorno Rossi, sono Marco Bianchi\./);
    expect(t).toContain(`per il lavoro di taglio siepe del ${data}`);
    expect(t).toContain('100 €');
    expect(t).not.toMatch(/\{|\}|Ciao| ti /);
  });
  it('due lavori: le due date; tanti lavori: dal… al…', () => {
    cliente(40); cliente(30);
    expect(testo()).toContain(`per i lavori del ${run(`giornoMese(tra(-40))`)} e del ${run(`giornoMese(tra(-30))`)}`);
    cliente(20);
    expect(testo()).toContain(`per i 3 lavori dal ${run(`giornoMese(tra(-40))`)} al ${run(`giornoMese(tra(-20))`)}`);
  });
  it('2° messaggio: la data del 1° e una scadenza tra 7 giorni', () => {
    cliente(16);
    run(`extra.Rossi.sollecito = { primo: tra(-5) }`);
    const t = testo('secondo');
    expect(t).toContain(`faccio seguito al mio messaggio del ${run(`giornoMese(tra(-5))`)}`);
    expect(t).toContain(run(`(() => { const d = new Date(OGGI); d.setDate(d.getDate() + 7); return new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(d); })()`));
    expect(t).toMatch(/Cordiali saluti, Marco Bianchi$/);
  });
  it('senza firma usa il nome dell\'attività; senza nessuno dei due non lascia buchi', () => {
    cliente(10);
    run(`firma = ''; datiAttivita.nome = 'Verde Bianchi'`);
    expect(testo()).toMatch(/^Buongiorno Rossi, sono Verde Bianchi\./);
    run(`datiAttivita.nome = ''`);
    expect(testo()).toMatch(/^Buongiorno Rossi\. La contatto/);
    expect(testo('ultimo')).toMatch(/Distinti saluti$/);
  });
});

describe('il passo giusto', () => {
  it('prima dei 7 giorni niente; dopo 7 il 1° messaggio', () => {
    cliente(5); expect(passo()).toBe(null);
    run(`lavori[0].data = tra(-10)`); expect(passo()).toBe('primo');
  });
  it('dopo 14 giorni il 2° solo se il 1° è partito', () => {
    cliente(16);
    expect(passo()).toBe('primo');
    run(`extra.Rossi.sollecito = { primo: tra(-3) }`);
    expect(passo()).toBe('secondo');
  });
  it('1° già mandato e 2° non ancora: si aspetta (niente avviso)', () => {
    cliente(10);
    run(`extra.Rossi.sollecito = { primo: tra(-1) }`);
    expect(passo()).toBe(null);
    expect(run(`calcolaAvvisi().find(a => a.gruppo === 'Non ti hanno pagato')`)).toBeUndefined();
  });
  it('dopo 21 giorni Chiama; senza numero il messaggio che manca', () => {
    cliente(25); expect(passo()).toBe('chiama');
    run(`extra.Rossi.tel = ''`); expect(passo()).toBe('primo');
  });
  it('toccando il tasto l\'app ricorda il messaggio; pagato tutto, si riparte dal 1°', () => {
    cliente(10);
    run(`segnaSollecito('Rossi', 'primo')`);
    expect(run(`extra.Rossi.sollecito.primo`)).toBe(run(`tra(0)`));
    run(`pagamenti.push({ id: 1, nome: 'Rossi', data: tra(0), importo: 100 })`);
    run(`lavori.push({ id: 9, nome: 'Rossi', data: tra(1), fatto: true, prezzo: 50 })`);   // un lavoro nuovo, di dopo
    expect(run(`sollecitiMandati('Rossi', conto('Rossi'))`)).toEqual({});
  });
  it('Chiama si ricorda; l’ultimo avviso arriva 5 giorni di lavoro dopo la chiamata, se non ha pagato', () => {
    run(`giorniLavoro.fill(true)`);
    cliente(25);
    const h = run(`tastiSollecito({ nome: 'Rossi', tel: extra.Rossi.tel }, conto('Rossi'))`);
    expect(h).toContain('Chiama');
    expect(h).toContain('data-sol-quale="chiama"');
    expect(h).not.toContain('ultimo avviso');
    run(`extra.Rossi.sollecito = { chiama: tra(-4) }`);
    expect(passo()).toBe(null);                       // ha chiamato da 4 giorni: si aspetta
    run(`extra.Rossi.sollecito = { chiama: tra(-5) }`);
    expect(passo()).toBe('ultimo');
    expect(run(`tastiSollecito({ nome: 'Rossi', tel: extra.Rossi.tel }, conto('Rossi'))`)).toContain('Manda l’ultimo avviso');
    run(`extra.Rossi.sollecito = { chiama: tra(-5), ultimo: tra(0) }`);
    expect(passo()).toBe(null);                       // ultimo avviso mandato: la scaletta è finita
  });
  it('contano solo i giorni in cui lavori', () => {
    run(`giorniLavoro.fill(false); giorniLavoro[(OGGI.getDay() + 6) % 7] = true`);   // un solo giorno a settimana, quello di oggi
    expect(run(`giorniDiLavoroDa(tra(-14))`)).toBe(2);
    run(`giorniLavoro.fill(true); giorniLavoro[6] = false`);
  });
  it('senza numero: dopo i due messaggi, l’ultimo avviso', () => {
    cliente(25, '');
    run(`extra.Rossi.sollecito = { primo: tra(-10), secondo: tra(-3) }`);
    expect(passo()).toBe('ultimo');
  });
});

describe('dai vecchi dati', () => {
  it('i testi di base vecchi prendono quelli nuovi', () => {
    run(`caricaMessaggi({ messaggi: [{ nome: 'Leggero', testo: MESSAGGI_VECCHI[0] }, { nome: 'Urgente', testo: MESSAGGI_VECCHI[1] }], messaggioAttivoIdx: 1 })`);
    expect(run(`messaggi.map(m => m.testo)`)).toEqual(run(`MESSAGGI_DEFAULT.map(m => m.testo)`));
  });
  it('un testo cambiato a mano resta', () => {
    run(`caricaMessaggi({ messaggi: [{ testo: 'Salve {nome}, mio testo' }, { testo: MESSAGGI_VECCHI[1] }] })`);
    expect(run(`messaggioDi('primo')`)).toBe('Salve {nome}, mio testo');
    expect(run(`messaggioDi('secondo')`)).toBe(run(`MESSAGGI_DEFAULT[1].testo`));
  });
  it('i dati nuovi (con id) si rileggono uguali', () => {
    run(`caricaMessaggi({ messaggi: [{ id: 'ultimo', testo: 'Ultimo mio' }] })`);
    expect(run(`messaggioDi('ultimo')`)).toBe('Ultimo mio');
    expect(run(`messaggioDi('primo')`)).toBe(run(`MESSAGGI_DEFAULT[0].testo`));
  });
  it('il 2° sta sempre tra il 1° e la telefonata', () => {
    run(`soglie.arancio = 20; soglie.secondo = 14; soglie.rosso = 30`);
    expect(run(`sogliaSecondo()`)).toBe(25);
  });
});
