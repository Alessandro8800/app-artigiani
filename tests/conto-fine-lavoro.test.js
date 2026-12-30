// (24/12) Il conto al cliente a fine lavoro: Mai (di base), Chiedo io, Sempre. Non segna mai pagato.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
beforeEach(() => {
  run(`lavori.length = 0; pagamenti.length = 0; for (const k of Object.keys(extra)) delete extra[k]; contoDopoFatto = 'mai'; firma = 'Marco'; caricaMessaggi(null); _pianoFinto = 'pro';   // (30/12) il conto è di Pro
    lavori.push({ id: 1, nome: 'Rossi Mario', data: tra(0), fatto: true, prezzo: 80, cosa: 'Taglio prato', durata: 2 });
    var _aperti = []; window.open = u => _aperti.push(u);`);
});

describe('il conto di fine lavoro', () => {
  it('di base è spento', () => {
    expect(run('contoDopoFatto')).toBe('mai');
  });
  it('il messaggio dice il lavoro, il totale e la firma', () => {
    const t = run('testoConto(lavoroDaId(1))');
    expect(t).toContain('ho finito il lavoro di taglio prato');
    expect(t).toContain('Il totale è 80');
    expect(t.endsWith('Grazie, Marco')).toBe(true);
  });
  it('il testo lo sceglie lui: le parole tra graffe le riempie l\'app', () => {
    run(`messaggi.find(m => m.id === 'conto').testo = 'Ciao {nome}, finito {lavoro}: sono {importo}. {firma}'`);
    const t = run('testoConto(lavoroDaId(1))');
    expect(t).toMatch(/^Ciao Rossi Mario, finito il lavoro di taglio prato del .+: sono 80/);
    expect(t.endsWith('Marco')).toBe(true);
    expect(t).not.toContain('{');
  });
  it('il testo cambiato si salva e si ricarica; quelli dei solleciti non si toccano', () => {
    run(`caricaMessaggi({ messaggi: [{ id: 'conto', testo: 'Finito {lavoro}. {importo}' }] })`);
    expect(run(`messaggioDi('conto')`)).toBe('Finito {lavoro}. {importo}');
    expect(run(`messaggioDi('primo')`)).toBe(run('MESSAGGI_DEFAULT[0].testo'));
    run('caricaMessaggi({ messaggi: [{ id: "primo", testo: "x {nome}" }] })');   // dati salvati prima del 24/12: senza il conto
    expect(run(`messaggioDi('conto')`)).toBe(run(`MESSAGGI_DEFAULT.find(m => m.id === 'conto').testo`));
  });
  it('senza firma né nome dell\'attività il messaggio finisce pulito', () => {
    run(`firma = ''; datiAttivita.nome = ''`);
    expect(run('testoConto(lavoroDaId(1))').endsWith('Grazie')).toBe(true);
  });
  it('l\'esempio in Impostazioni non lascia graffe', () => {
    expect(run(`anteprimaConto(messaggioDi('conto'))`)).toMatch(/^Buongiorno, ho finito il lavoro di taglio siepe del .+\. Il totale è 120.+Grazie, Marco$/);
  });
  it('con un acconto dice quanto resta', () => {
    run(`pagamenti.push({ id: 9, nome: 'Rossi Mario', importo: 30, data: tra(0), lavoro: 1 })`);
    const t = run('testoConto(lavoroDaId(1))');
    expect(t).toContain('restano 50');
  });
  it('niente tasto se non c\'è niente da chiedere: senza prezzo, non fatto, già pagato', () => {
    expect(run('!!tastoConto(lavoroDaId(1))')).toBe(true);
    run(`pagamenti.push({ id: 9, nome: 'Rossi Mario', importo: 80, data: tra(0) })`);
    expect(run('tastoConto(lavoroDaId(1))')).toBeNull();
    run(`pagamenti.length = 0; lavoroDaId(1).fatto = false`);
    expect(run('tastoConto(lavoroDaId(1))')).toBeNull();
    run(`lavoroDaId(1).fatto = true; lavoroDaId(1).prezzo = 0`);
    expect(run('tastoConto(lavoroDaId(1))')).toBeNull();
  });
  it('il tasto apre WhatsApp sul numero del cliente, e non segna pagato', () => {
    run(`prendiExtra('Rossi Mario').tel = '333 1234567'; tastoConto(lavoroDaId(1)).fai()`);
    const u = run('_aperti[0]');
    expect(u).toMatch(/^https:\/\/wa\.me\/\d+\?text=Buongiorno/);
    expect(run('pagamenti.length')).toBe(0);
    expect(run(`conto('Rossi Mario').dovuto`)).toBe(80);
  });
  it('senza numero apre WhatsApp e il cliente lo scegli tu', () => {
    run('mandaConto(lavoroDaId(1))');
    expect(run('_aperti[0]')).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
  it('a voce: "è fatto, manda il conto" mette il tasto anche con Mai; "è fatto" da solo no', () => {
    run(`lavoroDaId(1).fatto = false; var _g = { fatti: [], fatte: [], annulla: [] }; ATTREZZI.find(a => a.nome === 'segna_fatto').fai({ id_lavoro: '1', fatto: true }, _g)`);
    expect(run('!!_g.conto')).toBe(false);
    run(`lavoroDaId(1).fatto = false; _g = { fatti: [], fatte: [], annulla: [] }; ATTREZZI.find(a => a.nome === 'segna_fatto').fai({ id_lavoro: '1', fatto: true, manda_conto: true }, _g)`);
    expect(run('_g.conto.id')).toBe(1);
    run(`contoDopoFatto = 'chiedo'; lavoroDaId(1).fatto = false; _g = { fatti: [], fatte: [], annulla: [] }; ATTREZZI.find(a => a.nome === 'segna_fatto').fai({ id_lavoro: '1', fatto: true }, _g)`);
    expect(run('_g.conto.id')).toBe(1);
  });
  it('la scelta si salva nella copia dei dati', async () => {
    run(`contoDopoFatto = 'chiedo'; var _copia = null; datiDellaCopia().then(d => { _copia = d; })`);
    for (let i = 0; i < 50 && !run('_copia'); i++) await new Promise(r => setTimeout(r, 0));
    expect(run('_copia.impostazioni.contoDopoFatto')).toBe('chiedo');
  });
  it('Fatto a mano: con Chiedo io il secondo tasto è Manda il conto; con Sempre WhatsApp si apre subito', () => {
    expect(run('segnaFatto.toString()')).toContain("contoDopoFatto === 'sempre' && tastoConto(l)");
    expect(run('segnaFatto.toString()')).toContain("contoDopoFatto === 'chiedo' ? tastoConto(l) : null");
  });
});

describe('cerca nel Profilo e nelle Impostazioni', () => {
  const ids = q => run(`cercaNelleVoci(${JSON.stringify(q)}).map(t => t.v.id)`);
  it('trova per nome, senza badare a maiuscole e accenti, e dice dove sta', () => {
    expect(ids('CRONOMETRO')).toEqual(['cronometro']);
    expect(run(`cercaNelleVoci('tema')[0].dove`)).toBe('Impostazioni');
    expect(run(`cercaNelleVoci('conto al cliente')[0].dove`)).toBe('Profilo');
  });
  it('trova anche per quello che c\'è dentro', () => {
    expect(ids('whatsapp')).toEqual(expect.arrayContaining(['solleciti', 'conto-fatto']));
    expect(ids('benzina')).toContain('tipispesa');
    expect(ids('partita iva')).toContain('dati-attivita');
  });
  it('niente testo o parola che non c\'è: nessun risultato', () => {
    expect(ids('')).toEqual([]);
    expect(ids('xyzxyz')).toEqual([]);
  });
  it('ogni voce compare una volta sola, e tutte hanno le loro parole', () => {
    const tutte = run('vociCercabili().map(x => x.v.id)');
    expect(new Set(tutte).size).toBe(tutte.length);
    expect(tutte).toContain('conto-fatto');
  });
});

describe('la durata del lavoro in poche parole (24/12)', () => {
  it('da solo: solo le ore; senza ore: niente', () => {
    run(`lavori.length = 0; lavori.push({ id: 5, nome: 'Rossi Mario', data: tra(0), fatto: true, cosa: 'Potatura', oreVere: 1.5 }, { id: 6, nome: 'Rossi Mario', data: tra(0), fatto: false, cosa: 'Potatura' })`);
    expect(run('durataInBreve(lavoroDaId(5))')).toBe(run('fmtDurata(1.5)'));
    expect(run('durataInBreve(lavoroDaId(6))')).toBe('');
  });
  it('più giorni: i giorni', () => {
    run(`lavori.length = 0; lavori.push({ id: 7, nome: 'Rossi Mario', data: tra(0), date: [tra(0), tra(1), tra(2)], fatto: true, cosa: 'Potatura', durata: 24 })`);
    expect(run('durataInBreve(lavoroDaId(7))')).toBe('3 giorni');
  });
});
