// Test del cronometro dei lavori: giornate separate, tasto ▶ sulla carta, Fatto che ferma il tempo,
// ore in Conti divise mese per mese per i cantieri lunghi.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  // L'orologio dell'app si ferma a mezzogiorno di oggi: "3 ore fa" è sempre oggi.
  // (Con l'ora vera, tra mezzanotte e le 3 i tempi partivano ieri e i test fallivano.)
  run(`(() => {
    const D = Date, d = new D(); d.setHours(12, 0, 0, 0); const FISSO = d.getTime();
    globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(FISSO); } static now() { return FISSO; } };
  })()`);
});

function imposta(lavori = []) {
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; spese.length = 0; cronometro = null;`);
}
beforeEach(() => {
  run(`for (const k of Object.keys(extra)) delete extra[k];`);
  imposta();
});

const oggi = () => run(`tra(0)`);
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: oggi(), ora: '', dove: '', cosa: 'Siepe', fatto: false, prezzo: 100, memo: '', tipo: 'Privato', durata: 2, ...campi });
const lavoro = (id = 1) => JSON.parse(run(`JSON.stringify(lavori.find(l => l.id === ${id}))`));
// Fa partire il cronometro come se fosse acceso da "ore" ore
const acceso = (id, ore) => run(`avviaCronometro(null, null, true, lavori.find(l => l.id === ${id})); cronometro.inizio = Date.now() - ${ore} * MS_ORA;`);

describe('giornate di lavoro', () => {
  it('stacco: le ore vanno nella giornata di oggi e nel totale', () => {
    imposta([lav({})]);
    acceso(1, 3);
    run(`fermaCronometro('stacco', Date.now(), true)`);
    const l = lavoro();
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 3 }]);
    expect(l.cronoOre).toBe(3);
    expect(l.oreVere).toBe(3);
    expect(l.fatto).toBe(false);
  });

  it('due volte nello stesso giorno: una sola giornata con le ore sommate', () => {
    imposta([lav({})]);
    acceso(1, 2); run(`fermaCronometro('stacco', Date.now(), true)`);
    acceso(1, 1.5); run(`fermaCronometro('stacco', Date.now(), true)`);
    const l = lavoro();
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 3.5 }]);
    expect(l.cronoOre).toBe(3.5);
  });

  it('un cantiere di più giorni già iniziato non viene spostato a oggi quando riparte', () => {
    imposta([lav({ data: '2026-01-05', durata: 200, sessioni: [{ data: '2026-01-05', ore: 6 }], cronoOre: 6 })]);
    acceso(1, 2);
    expect(lavoro().data).toBe('2026-01-05');
  });

  it('con "Al minuto" le ore si tengono al minuto', () => {
    imposta([lav({})]);
    run(`arrotondaCrono = 1`);
    acceso(1, 67 / 60);   // 1 h 7 min
    run(`fermaCronometro('salva', Date.now(), true)`);
    expect(Math.round(lavoro().cronoOre * 60)).toBe(67);
    expect(run(`fmtDurata(lavori[0].cronoOre)`)).toBe('1 h 7 min');
    run(`arrotondaCrono = 15`);
  });

  // (16/12, scelta del titolare) Inizio e fine non messi: li dà il cronometro; messi da lui: restano
  it('il cronometro mette inizio e fine se mancano (e Annulla li toglie), senza toccare quelli scelti', () => {
    const alle = (h, m) => `new Date(new Date().setHours(${h}, ${m}, 0, 0)).getTime()`;
    imposta([lav({})]);
    run(`avviaCronometro(null, null, true, lavori[0]); cronometro.inizio = ${alle(8, 30)};`);
    run(`var _avvisaVero = avvisa, _annulla = null; avvisa = (t, a) => { _annulla = a; }`);
    run(`fermaCronometro('fine', ${alle(11, 30)})`);
    run(`avvisa = _avvisaVero`);
    expect(lavoro()).toMatchObject({ ora: '08:30', fine: '11:30', oreVere: 3, fatto: true });
    run(`_annulla.fai()`);   // Annulla
    expect(lavoro().ora).toBe('');
    expect(lavoro().fine).toBeUndefined();
    imposta([lav({ ora: '07:00', fine: '12:00' })]);
    run(`avviaCronometro(null, null, true, lavori[0]); cronometro.inizio = ${alle(8, 30)};`);
    run(`fermaCronometro('fine', ${alle(11, 30)}, true)`);
    expect(lavoro()).toMatchObject({ ora: '07:00', fine: '12:00', oreVere: 3 });
    expect(run(`oreDelLavoro(lavori[0])`)).toBe(3);   // le ore vere vincono sugli orari
  });

  it('di base arrotonda al quarto d\'ora più vicino (minimo un quarto d\'ora)', () => {
    expect(run(`arrotondaCrono`)).toBe(15);
    expect(run(`fmtDurata(arrotondaOre(6 + 52 / 60))`)).toBe('6 h 45 min');
    expect(run(`fmtDurata(arrotondaOre(6 + 53 / 60))`)).toBe('7 h');
    expect(run(`fmtDurata(arrotondaOre(3 / 60))`)).toBe('15 min');
    run(`arrotondaCrono = 60`);
    expect(run(`fmtDurata(arrotondaOre(6 + 29 / 60))`)).toBe('6 h');
    expect(run(`fmtDurata(arrotondaOre(20 / 60))`)).toBe('1 h');
    run(`arrotondaCrono = 15`);
    expect(run(`oreMin(6 + 50 / 60)`)).toEqual([6, 50]);
  });

  it('un lavoro di un altro giorno, mai iniziato, viene portato a oggi', () => {
    imposta([lav({ data: '2026-01-05' })]);
    acceso(1, 1);
    expect(lavoro().data).toBe(oggi());
  });
});

describe('stacco per oggi: il lavoro continua il giorno dopo', () => {
  const prossimo = () => run(`prossimoLavorativo(tra(0))`);

  it('lavoro di un giorno: prende un giorno in più (il prossimo di lavoro), e oggi resta nel calendario', () => {
    imposta([lav({})]);
    acceso(1, 4);
    run(`fermaCronometro('stacco', Date.now(), true)`);
    const l = lavoro();
    expect(l.data).toBe(oggi());                       // (30/12) non si sposta più
    expect(l.date).toEqual([oggi(), prossimo()]);      // due giorni: "giorno 1 di 2" e "giorno 2 di 2"
    expect(l.fatto).toBe(false);
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 4 }]);
    expect(run(`lavori.length`)).toBe(1);   // stesso lavoro, nessun doppione (il prezzo non raddoppia)
  });

  it('cantiere che ha già i giorni dopo in calendario: non si sposta', () => {
    imposta([lav({ durata: 200 })]);
    acceso(1, 8);
    run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro().data).toBe(oggi());
  });

  it('cantiere arrivato all\'ultimo giorno previsto: si aggiunge il prossimo giorno di lavoro', () => {
    const ieri = run(`tra(-1)`);
    imposta([lav({ data: ieri, date: [ieri, oggi()], durata: 12 })]);
    acceso(1, 6);
    run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro().date).toEqual([ieri, oggi(), prossimo()]);
  });

  it('passare a un altro lavoro salva le ore senza spostare quello di prima', () => {
    imposta([lav({ id: 1 }), lav({ id: 2, nome: 'Bianchi' })]);
    acceso(1, 2);
    run(`avviaCronometro(null, null, true, lavori.find(l => l.id === 2))`);
    expect(lavoro(1).data).toBe(oggi());
    expect(lavoro(1).sessioni[0].ore).toBe(2);
  });
});

describe('tasto ▶ sulla carta', () => {
  it('si avvia proprio il lavoro della carta, anche se il cliente ha altri lavori oggi', () => {
    imposta([lav({ id: 1 }), lav({ id: 2, cosa: 'Prato' })]);
    run(`avviaCronometro(null, null, true, lavori.find(l => l.id === 2))`);
    expect(run(`cronometro.lavoroId`)).toBe(2);
  });

  it('pausa e ripresa: il tempo in pausa non conta', () => {
    imposta([lav({})]);
    acceso(1, 3);
    run(`cronometro.pause.push({ da: Date.now() - 1 * MS_ORA, a: Date.now() })`);   // un'ora di pausa
    run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro().sessioni[0].ore).toBe(2);
  });

  it('Fatto sulla carta ferma anche il tempo', () => {
    imposta([lav({})]);
    acceso(1, 2);
    run(`segnaFatto({ dataset: { id: '1' }, classList: { add() {} }, closest: () => null })`);
    expect(run(`cronometro`)).toBe(null);
    const l = lavoro();
    expect(l.fatto).toBe(true);
    expect(l.sessioni[0].ore).toBe(2);
  });
  it('Fatto sulla carta si salva subito (16/12: chiudendo l’app tornava "da fare")', () => {
    imposta([lav({ prezzo: 50 })]);
    const salvati = run(`(() => { const vero = dbSalva; let n = 0; dbSalva = () => { n++; };
      try { segnaFatto({ dataset: { id: '1' }, classList: { add() {} }, closest: () => null }); } finally { dbSalva = vero; }
      return n; })()`);
    expect(lavoro().fatto).toBe(true);
    expect(salvati).toBeGreaterThan(0);
  });
});

describe('Conti: ore dei cantieri lunghi mese per mese', () => {
  it('le giornate contano nel loro mese, anche se il lavoro è finito dopo', () => {
    imposta([lav({ data: '2026-01-10', fatto: true, sessioni: [{ data: '2026-01-10', ore: 8 }, { data: '2026-02-03', ore: 6 }], cronoOre: 14, oreVere: 14 })]);
    const gen = JSON.parse(run(`JSON.stringify(contiDi('2026-01-01', '2026-01-31'))`));
    const feb = JSON.parse(run(`JSON.stringify(contiDi('2026-02-01', '2026-02-28'))`));
    expect(gen.ore).toBe(8);
    expect(feb.ore).toBe(6);
    // il guadagno all'ora usa le ore di tutto il lavoro, nel mese in cui il lavoro è segnato
    expect(gen.oreFatti).toBe(14);
    expect(feb.oreFatti).toBe(0);
  });

  // (16/12) Senza cronometro le ore vengono da Fine − Inizio; la sola durata pensata non conta più
  it('i lavori senza giornate contano con le ore vere o con Fine − Inizio, non con la durata pensata', () => {
    imposta([lav({ data: '2026-01-10', fatto: true, ora: '08:00', fine: '11:00', durata: 2 }), lav({ data: '2026-01-11', fatto: true, durata: 3 })]);
    const gen = JSON.parse(run(`JSON.stringify(contiDi('2026-01-01', '2026-01-31'))`));
    expect(gen.ore).toBe(3);
    expect(gen.oreFatti).toBe(3);
    expect(gen.senzaOre).toBe(1);
  });
});

describe('ore dette a voce (cronometro dimenticato)', () => {
  // Quello che arriva dall'assistente, passato dalla validazione come nell'app
  const voce = (op, frase) => run(`eseguiTempo(validaOperazione(${JSON.stringify({ tipo: 'tempo', ...op })}, ${JSON.stringify(frase)}), true)`);
  const prossimo = () => run(`prossimoLavorativo(tra(0))`);

  it('"ho lavorato 8 ore da Rossi, ho finito": Fatto con 8 ore su oggi', () => {
    imposta([lav({})]);
    voce({ azione: 'fine', ore: 8, nome: 'Rossi' }, 'ho lavorato 8 ore da Rossi, ho finito');
    const l = lavoro();
    expect(l.fatto).toBe(true);
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 8 }]);
    expect(l.cronoOre).toBe(8);
    expect(l.oreVere).toBe(8);
  });

  it('"6 ore e mezza, domani continuo": ore su oggi e il lavoro passa al prossimo giorno di lavoro', () => {
    imposta([lav({})]);
    voce({ azione: 'stacco', ore: 6.5, nome: 'Rossi' }, 'oggi da Rossi 6 ore e mezza, domani continuo');
    const l = lavoro();
    expect(l.fatto).toBe(false);
    expect(l.sessioni).toEqual([{ data: oggi(), ore: 6.5 }]);
    expect(l.date).toEqual([oggi(), prossimo()]);
  });

  it('ore senza dire se ha finito: si segnano soltanto, il lavoro resta da fare e non si sposta', () => {
    imposta([lav({})]);
    voce({ nome: 'Rossi' }, 'da Rossi ho lavorato 3 ore');
    const l = lavoro();
    expect(l.fatto).toBe(false);
    expect(l.data).toBe(oggi());
    expect(l.cronoOre).toBe(3);
  });

  // (7/12) Ore dette per un giorno passato
  const ieri = () => run(`tra(-1)`);
  it('"ieri ho fatto 8 ore da Rossi, ho finito": va sul lavoro di ieri, non su oggi', () => {
    imposta([lav({ data: ieri() }), lav({ id: 2, data: oggi(), cosa: 'Prato' })]);
    voce({ azione: 'fine', ore: 8, nome: 'Rossi', data: 'ieri' }, 'ieri ho fatto 8 ore da Rossi, ho finito');
    expect(lavoro(1).fatto).toBe(true);
    expect(lavoro(1).sessioni).toEqual([{ data: ieri(), ore: 8 }]);
    expect(lavoro(2).cronoOre).toBeUndefined();   // il lavoro di oggi non si tocca
  });

  it('"ieri" capito anche solo dalla frase, e funziona su un lavoro già segnato Fatto', () => {
    imposta([lav({ data: ieri(), fatto: true })]);
    voce({ ore: 5, nome: 'Rossi' }, 'ieri da Rossi 5 ore');
    expect(lavoro().sessioni).toEqual([{ data: ieri(), ore: 5 }]);
    expect(lavoro().oreVere).toBe(5);
  });

  it('"l\'altro ieri": due giorni fa', () => {
    imposta([lav({ data: run(`tra(-2)`) })]);
    voce({ azione: 'fine', ore: 4, nome: 'Rossi' }, "l'altro ieri dai Rossi 4 ore, finito");
    expect(lavoro().sessioni).toEqual([{ data: run(`tra(-2)`), ore: 4 }]);
  });

  it('lavoro da fare messo un altro giorno: va su ieri; Annulla lo rimette dov\'era', () => {
    const domani = run(`tra(1)`);
    imposta([lav({ data: domani })]);
    // non silenzioso, così compare l'avviso con "Annulla": si tiene da parte l'azione del tasto
    run(`var _vecchioAvvisa = avvisa, _annulla = null; avvisa = (t, a) => { _annulla = a; }`);
    const t = run(`segnaOreDette('Rossi', null, 3, 'fine', false, tra(-1))`);
    run(`avvisa = _vecchioAvvisa`);
    expect(t).toContain('spostato a ieri');
    expect(lavoro().data).toBe(ieri());
    expect(lavoro().fatto).toBe(true);
    run(`_annulla.fai()`);   // tocca Annulla
    expect(lavoro().data).toBe(domani);
    expect(lavoro().fatto).toBe(false);
    expect(lavoro().cronoOre).toBeUndefined();
  });

  // (1/1) un nome che non è di nessun cliente non crea più niente da solo (fa la domanda): qui la persona ha già scelto "Cliente nuovo"
  it('nessun lavoro del cliente: ne crea uno nel giorno detto (se ha detto che è un cliente nuovo)', () => {
    imposta([]);
    voce({ azione: 'fine', ore: 2, nome: 'Bianchi', data: 'ieri' }, 'ieri dalla Bianchi 2 ore, finito');
    expect(run(`lavori.length`)).toBe(0);
    run(`eseguiTempo(Object.assign(validaOperazione({ tipo: 'tempo', azione: 'fine', ore: 2, nome: 'Bianchi', data: 'ieri' }, 'ieri dalla Bianchi 2 ore, finito'), { clienteNuovo: true }), true)`);
    const l = JSON.parse(run(`JSON.stringify(lavori.find(l => l.nome === 'Bianchi'))`));
    expect(l.data).toBe(ieri());
    expect(l.fatto).toBe(true);
    expect(l.oreVere).toBe(2);
  });

  // (7/12) Un giorno della settimana: quello appena passato
  // Il giorno della settimana di "n giorni fa", come lo dice lui ("lunedì")
  const NOMI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const nomeDi = n => NOMI[run(`daIso(tra(${-n})).getDay()`)];
  it('"lunedì ho fatto 8 ore": il lunedì appena passato, da 1 a 7 giorni fa (mai oggi)', () => {
    for (let n = 1; n <= 7; n++) {
      const g = nomeDi(n);
      expect(run(`giornoPassatoDetto(${JSON.stringify(g)}, ${JSON.stringify(g + ' ho fatto 8 ore da Rossi')})`)).toBe(run(`tra(${-n})`));
    }
  });
  it('il giorno capito anche solo dalla frase; "8 ore, continuo lunedì" invece è oggi', () => {
    const g = nomeDi(3);
    expect(run(`giornoPassatoDetto(null, ${JSON.stringify('ho lavorato ' + g + ' 6 ore dai Verdi')})`)).toBe(run(`tra(-3)`));
    expect(run(`giornoPassatoDetto(null, ${JSON.stringify('8 ore da Rossi, continuo ' + g)})`)).toBe(null);
    expect(run(`giornoPassatoDetto(${JSON.stringify(g)}, ${JSON.stringify('8 ore da Rossi, continuo ' + g)})`)).toBe(null);
  });
  it('senza il cliente e con un solo lavoro quel giorno: è quello', () => {
    const g = nomeDi(2);
    imposta([lav({ data: run(`tra(-2)`) }), lav({ id: 2, nome: 'Verdi', data: run(`tra(-1)`) })]);
    voce({ azione: 'fine', ore: 7, data: g }, `${g} ho fatto 7 ore, finito`);
    expect(lavoro(1).sessioni).toEqual([{ data: run(`tra(-2)`), ore: 7 }]);
    expect(lavoro(2).cronoOre).toBeUndefined();
  });
  it('senza il cliente e con più lavori quel giorno: chiede quale, e segna su quello scelto', async () => {
    const g = nomeDi(2), giorno = run(`tra(-2)`);
    imposta([lav({ data: giorno }), lav({ id: 2, nome: 'Verdi', data: giorno, cosa: 'Siepe' })]);
    // la finestra di scelta: si tiene da parte cosa mostra e si "tocca" Verdi
    run(`var _domanda = null; chiediSceltaTra = async d => { _domanda = d; return d.scelte[1].valore; }`);
    const t = voce({ ore: 5, data: g }, `${g} 5 ore`);
    expect(t).toContain('Di quale lavoro');
    await new Promise(r => setTimeout(r, 0));
    expect(run(`_domanda.scelte.map(s => s.testo)`)).toEqual(['Rossi', 'Verdi']);
    expect(lavoro(2).sessioni).toEqual([{ data: giorno, ore: 5 }]);
    expect(lavoro(1).cronoOre).toBeUndefined();
  });
  it('con più lavori quel giorno ma il cliente detto: niente domanda', () => {
    const g = nomeDi(2), giorno = run(`tra(-2)`);
    imposta([lav({ data: giorno }), lav({ id: 2, nome: 'Verdi', data: giorno })]);
    voce({ ore: 4, nome: 'Verdi', data: g }, `${g} dai Verdi 4 ore`);
    expect(lavoro(2).sessioni).toEqual([{ data: giorno, ore: 4 }]);
  });

  it('"ieri … domani continuo": ore su ieri e il lavoro continua dal prossimo giorno di lavoro', () => {
    imposta([lav({ data: ieri() })]);
    voce({ azione: 'stacco', ore: 6, nome: 'Rossi', data: 'ieri' }, 'ieri da Rossi 6 ore, domani continuo');
    expect(lavoro().sessioni).toEqual([{ data: ieri(), ore: 6 }]);
    expect(lavoro().fatto).toBe(false);
    expect(lavoro().data).toBe(ieri());                               // ieri resta
    expect(lavoro().date.length).toBe(2); expect(lavoro().date[1] >= oggi()).toBe(true);
  });

  it('se il cronometro era acceso su quel lavoro, vince il numero detto e il cronometro si spegne', () => {
    imposta([lav({})]);
    acceso(1, 2);
    voce({ azione: 'fine', ore: 8, nome: 'Rossi' }, 'ho finito da Rossi, 8 ore');
    expect(run(`cronometro`)).toBe(null);
    expect(lavoro().cronoOre).toBe(8);
  });

  it('si somma alle ore già fatte negli altri giorni', () => {
    imposta([lav({ sessioni: [{ data: '2026-01-05', ore: 4 }], cronoOre: 4, durata: 200 })]);
    voce({ azione: 'ore', ore: 5, nome: 'Rossi' }, 'da Rossi 5 ore');
    expect(lavoro().cronoOre).toBe(9);
    expect(lavoro().sessioni.length).toBe(2);
  });

  it('le ore si capiscono anche dalle parole, se l\'assistente non le ha messe', () => {
    const ore = (frase) => run(`oreDaTesto(${JSON.stringify(frase)})`);
    expect(ore('ho lavorato 8 ore da Rossi')).toBe(8);
    expect(ore('otto ore e mezza dai Verdi')).toBe(8.5);
    expect(ore('6,5 ore')).toBe(6.5);
    expect(ore("un'ora e un quarto")).toBe(1.25);
    expect(ore("mezz'ora")).toBe(0.5);
    expect(ore('ho finito da Rossi')).toBe(null);
  });

  it('"ho finito da Rossi" senza ore: come prima, Fatto senza ore', () => {
    imposta([lav({})]);
    voce({ azione: 'fine', nome: 'Rossi' }, 'ho finito da Rossi');
    expect(lavoro().fatto).toBe(true);
    expect(lavoro().cronoOre).toBeUndefined();
  });
});

// (16/12, scelta del titolare) Ore: cronometro prima, poi inizio–fine (ogni giorno, se il lavoro dura più giorni)
describe('ore dagli orari', () => {
  it('un giorno: fine meno inizio', () => {
    imposta([lav({ ora: '08:30', fine: '11:30' })]);
    expect(run(`oreDelLavoro(lavori[0])`)).toBe(3);
  });
  it('più giorni: lo stesso orario per ogni giorno', () => {
    const d1 = oggi(), d2 = run(`tra(1)`), d3 = run(`tra(2)`);
    imposta([lav({ ora: '08:00', fine: '12:00', durata: 24, date: [d1, d2, d3] })]);
    expect(run(`oreDelLavoro(lavori[0])`)).toBe(12);
  });
  it('il cronometro vince sugli orari', () => {
    imposta([lav({ ora: '08:00', fine: '12:00', oreVere: 2.5 })]);
    expect(run(`oreDelLavoro(lavori[0])`)).toBe(2.5);
  });
  it('senza niente: vuoto', () => {
    imposta([lav({ ora: '' })]);
    expect(run(`oreDelLavoro(lavori[0])`)).toBe(null);
  });
});

// (16/12) "Lavori con altre persone?": l'interruttore principale
describe('chi lavora con te', () => {
  it('senza persone e senza personale: lavori da solo', () => {
    run(`DIPENDENTI.length = 0; conAltri = null;`);
    imposta([lav({})]);
    expect(run(`lavoriConAltri()`)).toBe(false);
  });
  // (19/12 sera) niente più interruttore: conta solo chi c'è (persone del Profilo o un costo di personale)
  it('con un costo di personale: sì da solo; il vecchio interruttore spento non conta più', () => {
    run(`DIPENDENTI.length = 0; conAltri = false;`);
    imposta([lav({ costi: { voci: [{ tipo: 'Personale', chi: 'Luca', ore: 2, tariffa: 30 }] } })]);
    expect(run(`lavoriConAltri()`)).toBe(true);
    imposta([lav({})]);
    expect(run(`lavoriConAltri()`)).toBe(false);
    run(`conAltri = null;`);
  });
  it('il dipendente si riconosce', () => {
    expect(run(`eDipendente({ nome: 'Marco', tipo: 'dip' })`)).toBe(true);
    expect(run(`eDipendente({ nome: 'Luca', tariffa: 30 })`)).toBe(false);
  });
});

// (16/12) "Con chi?": ore di orologio e ore di lavoro
describe('con chi e ore di lavoro', () => {
  const prepara = () => run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Marco', tipo: 'dip', stipendio: 1500, costoMese: 2050, giornoPaga: 10 }, { nome: 'Luca', tipo: 'ore', tariffa: 30 }); conAltri = true; oreContanoTutti = true;`);
  it('con il dipendente: 4 h in due = 8 h di lavoro', () => {
    prepara();
    imposta([lav({ ora: '08:00', fine: '12:00', conChi: ['Marco'] })]);
    expect(run(`oreDelLavoro(lavori[0])`)).toBe(4);
    expect(run(`orePersone(lavori[0])`)).toBe(8);
  });
  it('chi è a ore conta le ore scritte nei suoi costi', () => {
    prepara();
    imposta([lav({ ora: '08:00', fine: '12:00', conChi: ['Marco'], costi: { generale: null, voci: [{ tipo: 'Personale', chi: 'Luca', ore: 2, tariffa: 30 }] } })]);
    expect(run(`JSON.stringify(conChiDi(lavori[0]))`)).toBe('["Marco","Luca"]');
    expect(run(`orePersone(lavori[0])`)).toBe(10);
  });
  it('la vecchia scelta "Solo le mie" non conta più: le ore di lavoro sono di tutti', () => {
    prepara();
    imposta([lav({ ora: '08:00', fine: '12:00', conChi: ['Marco'], oreTutti: false })]);
    expect(run(`orePersone(lavori[0])`)).toBe(8);
    expect(run(`htmlConChi(lavori[0]).includes('Solo le mie')`)).toBe(false);
  });
  it('un lavoro nuovo parte da chi c\'era l\'ultima volta', () => {
    prepara();
    imposta([lav({ id: 1, data: run(`tra(-2)`), conChi: ['Marco'] }), lav({ id: 2, data: oggi() })]);
    expect(run(`JSON.stringify(conChiDi(lavori[1]))`)).toBe('["Marco"]');
  });
  it('lavori da solo (nessuno in Chi lavora con te): nessuno', () => {
    prepara(); run(`DIPENDENTI.length = 0;`);
    imposta([lav({ ora: '08:00', fine: '12:00', conChi: ['Marco'] })]);
    expect(run(`orePersone(lavori[0])`)).toBe(4);
    run(`conAltri = null; DIPENDENTI.length = 0;`);
  });
});

// (16/12) Lo stipendio del dipendente tra i costi fissi
describe('stipendio del dipendente', () => {
  const prepara = () => run(`speseRicorrenti.length = 0; DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Marco', tipo: 'dip', stipendio: 1500, costoMese: 2050, giornoPaga: 10 }); conAltri = true;`);
  it('diventa un costo fisso mensile con il costo vero', () => {
    prepara(); run(`allineaStipendi()`);
    const r = JSON.parse(run(`JSON.stringify(speseRicorrenti[0])`));
    expect(r.nome).toBe('Stipendio Marco');
    expect(r.importo).toBe(2050);
    expect(r.frequenza).toBe('mensile');
    expect(r.prossima.slice(8)).toBe('10');
  });
  it('il giorno di paga corto nei mesi corti', () => {
    expect(run(`prossimaPaga(31, '2027-02-10')`)).toBe('2027-02-28');
    expect(run(`prossimaPaga(10, '2027-02-11')`)).toBe('2027-03-10');
  });
  it('se lavori da solo, o non è più dipendente, sparisce', () => {
    prepara(); run(`allineaStipendi(); DIPENDENTI.length = 0; allineaStipendi();`);
    expect(run(`speseRicorrenti.length`)).toBe(0);
    prepara(); run(`allineaStipendi(); DIPENDENTI[0].tipo = 'ore'; allineaStipendi();`);
    expect(run(`speseRicorrenti.length`)).toBe(0);
    run(`conAltri = null; DIPENDENTI.length = 0;`);
  });
});

// (19/12 sera, il titolare) Dipendente: stipendio + tasse e contributi (prima un totale "quanto ti costa")
describe('costo del dipendente', () => {
  it('stipendio 1500 + tasse 500 = 2000; i dati vecchi col totale danno le tasse per differenza', () => {
    expect(run(`costoDip({ stipendio: 1500, tasse: 500 })`)).toBe(2000);
    expect(run(`tasseDip({ stipendio: 1500, costoMese: 2050 })`)).toBe(550);
    expect(run(`costoDip({ stipendio: 1500, costoMese: 2050 })`)).toBe(2050);
    expect(run(`costoDip({ stipendio: 1500 })`)).toBe(1500);
  });
});

// (16/12) "Con chi?" compare solo quando le ore del lavoro ci sono
// (19/12 sera, il titolare) Con chi? c'è sempre (anche senza orario) se in Chi lavora con te c'è qualcuno; il conto delle ore solo con le ore
describe('con chi sempre, il conto delle ore solo con le ore', () => {
  it('senza persone non c\'è; con persone c\'è anche senza orario, ma senza il conto delle ore', () => {
    run(`DIPENDENTI.length = 0;`);
    imposta([lav({ ora: '08:00', fine: '12:00' })]);
    expect(run(`htmlConChi(lavori[0])`)).toBe('');
    run(`DIPENDENTI.push({ nome: 'Marco', tipo: 'dip', stipendio: 1500 }, { nome: 'Luca', tipo: 'ore', tariffa: 30 });`);
    imposta([lav({ ora: '', conChi: ['Marco'] }), lav({ id: 2, ora: '08:00', fine: '12:00', conChi: ['Marco'] })]);
    expect(run(`htmlConChi(lavori[0]).includes('Con chi?')`)).toBe(true);
    expect(run(`htmlConChi(lavori[0]).includes('ore-conto')`)).toBe(false);
    expect(run(`htmlConChi(lavori[1]).includes('Ore di tutti')`)).toBe(true);
    // prima i dipendenti, poi i collaboratori
    expect(run(`(h => h.indexOf('data-conchi="Marco"') < h.indexOf('data-conchi="Luca"'))(htmlConChi(lavori[1]))`)).toBe(true);
    run(`conAltri = null; DIPENDENTI.length = 0;`);
  });
});

// (19/12 sera, scelta del titolare) In Con chi? dipendenti e collaboratori del Profilo; il collaboratore diventa una voce dei Costi
describe('con chi: tutte le persone del Profilo', () => {
  const prepara = () => run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Marco', tipo: 'dip', stipendio: 1500 }, { nome: 'Luca', tipo: 'ore', tariffa: 30 }); conAltri = true; oreContanoTutti = true;`);
  it('ci sono dipendenti e collaboratori, e niente "+ Nuovo"', () => {
    prepara();
    imposta([lav({ ora: '08:00', fine: '14:00' })]);
    const h = run(`htmlConChi(lavori[0])`);
    expect(h.includes('data-conchi="Marco"')).toBe(true);
    expect(h.includes('data-conchi="Luca"')).toBe(true);
    expect(h.includes('+ Nuovo')).toBe(false);
  });
  it('anche con solo collaboratori c\'è Con chi?, col collaboratore dei costi già scelto', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Luca', tipo: 'ore', tariffa: 30 }); conAltri = true;`);
    imposta([lav({ ora: '08:00', fine: '14:00', costi: { generale: null, voci: [{ tipo: 'Personale', chi: 'Luca', ore: 3, tariffa: 30 }] } })]);
    expect(run(`htmlConChi(lavori[0]).includes('chip attivo" data-conchi="Luca"')`)).toBe(true);
  });
  it('6 ore tue e 3 del collaboratore (in Costi) = 9 ore di lavoro', () => {
    prepara();
    imposta([lav({ ora: '08:00', fine: '14:00', costi: { generale: null, voci: [{ tipo: 'Personale', chi: 'Luca', ore: 3, tariffa: 30 }] } })]);
    expect(run(`orePersone(lavori[0])`)).toBe(9);
    expect(run(`htmlConChi(lavori[0]).includes('2 persone')`)).toBe(true);
    run(`conAltri = null; DIPENDENTI.length = 0;`);
  });
});

// (16/12) Profilo › Chi lavora con te: la persona chiusa in una riga
describe('riassunto della persona', () => {
  it('nome, tipo e cifra', () => {
    expect(run(`riassuntoPersona({ nome: 'Marco', tipo: 'dip', stipendio: 1500 })`)).toBe('Dipendente · 1.500 € al mese');
    expect(run(`riassuntoPersona({ nome: 'Luca', tipo: 'ore', tariffa: 30 })`)).toBe('Collaboratore · 30 € all’ora');
  });
});

// (16/12, scelta del titolare) Nuovo lavoro: Costi e Con chi? sotto l'orario, salvati nel lavoro (non nelle ripetizioni)
describe('costi nel nuovo lavoro', () => {
  it('le righe scritte vanno nel lavoro, quelle vuote no; le persone nuove nascono solo nel Profilo', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Marco', tipo: 'dip', stipendio: 1500 }); conAltri = true;`);
    imposta([lav({ id: 7, ora: '08:00', fine: '14:00' })]);
    run(`costiFoglio = [{ tipo: 'Personale', chi: 'Luca', ore: 3, tariffa: 25 }, { tipo: 'Benzina', importo: 12 }, { tipo: '', importo: null, libero: true }]; conChiFoglio = ['Marco']; costiDelFoglioIn(lavori[0]);`);
    expect(run(`lavori[0].costi.voci.length`)).toBe(2);
    expect(run(`JSON.stringify(lavori[0].conChi)`)).toBe('["Marco"]');
    expect(run(`orePersone(lavori[0])`)).toBe(15);
    expect(run(`DIPENDENTI.some(d => d.nome === 'Luca')`)).toBe(false);
    run(`conAltri = null; DIPENDENTI.length = 0; costiFoglio = []; conChiFoglio = null;`);
  });
});

// (16/12) Collaboratore senza ore nei costi: conta 0, non le tue
describe('collaboratore senza ore', () => {
  it('non raddoppia le ore di lavoro', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Luca', tipo: 'ore', tariffa: 30 }, { nome: 'Marco', tipo: 'dip', stipendio: 1500 }); conAltri = true;`);
    imposta([lav({ ora: '08:00', fine: '09:00', conChi: [], costi: { generale: null, voci: [{ tipo: 'Personale', chi: 'Luca', ore: null, tariffa: 30 }] } })]);
    expect(run(`orePersone(lavori[0])`)).toBe(1);
    expect(run(`htmlConChi(lavori[0]).includes('data-conchi="Luca"')`)).toBe(true);
    run(`conAltri = null; DIPENDENTI.length = 0;`);
  });
});

// (19/12 sera, scelta del titolare) Con chi? sceglie: il dipendente va in conChi, il collaboratore diventa la sua voce nei Costi
describe('scegliere in Con chi?', () => {
  it('collaboratore: voce con le ore del lavoro e il suo € all\'ora; un altro tocco lo toglie; Solo io toglie tutti', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Marco', tipo: 'dip', stipendio: 1500 }, { nome: 'Luca', tipo: 'ore', tariffa: 30 }); conAltri = true;`);
    imposta([lav({ ora: '08:00', fine: '12:00', conChi: [] })]);
    run(`globalThis._v = []; globalThis._d = scegliConChi(lavori[0], _v, 'Luca');`);
    expect(run('JSON.stringify(_v)')).toBe(JSON.stringify([{ tipo: 'Personale', chi: 'Luca', ore: 4, oreMano: false, tariffa: 30 }]));
    expect(run('JSON.stringify(_d)')).toBe('[]');
    expect(run(`JSON.stringify(scegliConChi(lavori[0], _v, 'Marco'))`)).toBe('["Marco"]');
    run(`scegliConChi(lavori[0], _v, 'Luca')`);
    expect(run('_v.length')).toBe(0);
    run(`_v.push({ tipo: 'Personale', chi: 'Luca', ore: 2, tariffa: 30 }, { tipo: 'Benzina', importo: 10 })`);
    expect(run(`JSON.stringify(scegliConChi(lavori[0], _v, ''))`)).toBe('[]');
    expect(run('JSON.stringify(_v)')).toBe(JSON.stringify([{ tipo: 'Benzina', importo: 10 }]));
    run(`conAltri = null; DIPENDENTI.length = 0;`);
  });
});

describe('Chi lavora con te: la persona si apre nella tendina (18/12)', () => {
  it('una persona nuova lasciata senza nome sparisce chiudendo; con il nome resta', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: '', tipo: 'ore', nuovo: true }); persAperta = 0; chiudiPersona();`);
    expect(run('DIPENDENTI.length')).toBe(0);
    run(`DIPENDENTI.push({ nome: 'Marco', tipo: 'ore', tariffa: 18, nuovo: true }); persAperta = 0; chiudiPersona();`);
    expect(run('DIPENDENTI[0]')).toEqual({ nome: 'Marco', tipo: 'ore', tariffa: 18 });
    expect(run('persAperta')).toBe(null);
    run('DIPENDENTI.length = 0');
  });
});

// (18/12, collaudo della scheda Calendario)
describe('calendario: ordine e numeri dei lavori', () => {
  it('in ogni giorno i lavori sono in ordine di ora, quelli senza ora dopo', () => {
    imposta([lav({ id: 1, ora: '' }), lav({ id: 2, ora: '14:00' }), lav({ id: 3, ora: '09:00' })]);
    expect(run(`JSON.stringify(mappaGiorni()[tra(0)].lavori.map(v => v.l.id))`)).toBe('[3,2,1]');
  });
  it('il numero di un lavoro appena cancellato non viene ridato', () => {
    imposta([lav({ id: 1 }), lav({ id: 2 })]);
    const primo = run(`nuovoIdLavoro()`);
    run(`lavori.pop()`);   // cancello l'ultimo
    expect(run(`nuovoIdLavoro()`)).toBeGreaterThan(primo);
  });
});

// (19/12 sera, il titolare) Il collaboratore nei Costi: ore che seguono il lavoro, ore scritte a mano, costo all'ora bloccato
describe('collaboratore nei costi', () => {
  it('le ore si scrivono come si parla', () => {
    expect(run(`[leggiOre('1'), leggiOre('1,30'), leggiOre('1.30'), leggiOre('1:30'), leggiOre('1,5'), leggiOre('0,45'), leggiOre('2h15'), leggiOre('1,75'), leggiOre('ciao')]`))
      .toEqual([1, 1.5, 1.5, 1.5, 1.5, 0.75, 2.25, null, null]);
  });
  it('senza orario niente costo; con l\'orario le sue ore seguono quelle del lavoro', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Luca', tipo: 'ore', tariffa: 30 });`);
    imposta([lav({ ora: '', prezzo: 200, costi: { generale: null, voci: [] } })]);
    run(`scegliConChi(lavori[0], lavori[0].costi.voci, 'Luca'); allineaPersonale(lavori[0]);`);
    expect(run(`costiDi(lavori[0])`)).toBe(null);
    run(`lavori[0].ora = '08:00'; lavori[0].fine = '12:00'; allineaPersonale(lavori[0]);`);
    expect(run(`costiDi(lavori[0])`)).toBe(120);
    run(`lavori[0].oreVere = 5; allineaPersonale(lavori[0]);`);   // il cronometro dice 5 ore
    expect(run(`costiDi(lavori[0])`)).toBe(150);
    run(`lavori[0].costi.voci[0].ore = 2; lavori[0].costi.voci[0].oreMano = true; lavori[0].oreVere = 6; allineaPersonale(lavori[0]);`);   // scritte a mano: restano
    expect(run(`costiDi(lavori[0])`)).toBe(60);
    run(`DIPENDENTI.length = 0;`);
  });
  it('cambiando il suo € all\'ora nel Profilo i lavori già fatti non cambiano', () => {
    run(`DIPENDENTI.length = 0; DIPENDENTI.push({ nome: 'Luca', tipo: 'ore', tariffa: 30 });`);
    imposta([lav({ ora: '08:00', fine: '12:00', costi: { generale: null, voci: [] } })]);
    run(`scegliConChi(lavori[0], lavori[0].costi.voci, 'Luca'); DIPENDENTI[0].tariffa = 40; allineaPersonale(lavori[0]);`);
    expect(run(`costiDi(lavori[0])`)).toBe(120);
    run(`DIPENDENTI.length = 0;`);
  });
  it('voce di prima con ore scritte a mano diverse dal lavoro: restano', () => {
    imposta([lav({ ora: '08:00', fine: '12:00', costi: { generale: null, voci: [{ tipo: 'Personale', chi: 'Luca', ore: 2, tariffa: 30 }] } })]);
    run(`allineaPersonale(lavori[0]);`);
    expect(run(`costiDi(lavori[0])`)).toBe(60);
  });
});

// (30/12, il titolare col primo utente) Pausa la sera, il giorno dopo "Continua oggi": lo stesso lavoro, due giorni nel calendario.
describe('in pausa dal giorno prima', () => {
  const ieri = () => run(`tra(-1)`);
  // cronometro partito ieri alle 8 (del conto: 28 ore fa), in pausa da 22 ore: 6 ore di lavoro
  const pausaDiIeri = () => run(`cronometro = { lavoroId: 1, nome: 'Rossi', cosa: 'Siepe', inizio: Date.now() - 28 * MS_ORA, pause: [{ da: Date.now() - 22 * MS_ORA, a: null }], ultimoAccesso: Date.now() - 22 * MS_ORA };`);

  it('in pausa oggi: è una pausa, nessuna domanda', () => {
    imposta([lav({})]);
    acceso(1, 3); run(`pausaCronometro(true); cronometro.ultimoAccesso = Date.now() - 11 * MS_ORA; cronometro.inizio = new Date().setHours(0, 20, 0, 0); controllaCronometro()`);
    expect(run(`!!cronometro.chiedi`)).toBe(false);
  });
  it('il giorno dopo chiede "Continua oggi" o "Era finito", senza chiedere l’ora', () => {
    imposta([lav({ data: ieri() })]); pausaDiIeri();
    run(`controllaCronometro()`);
    expect(run(`!!cronometro.chiedi`)).toBe(true);
    const html = run(`htmlCronometro()`);
    expect(html).toContain('Continua oggi'); expect(html).toContain('Era finito'); expect(html).toContain('6 h');
    expect(html).not.toContain('crono-ora'); expect(html).not.toContain('ancora acceso');
  });
  it('"Continua oggi": le ore restano su ieri, il lavoro prende anche oggi e il tempo riparte', () => {
    imposta([lav({ data: ieri() })]); pausaDiIeri();
    run(`continuaOggi(cronometro.pause[0].da, true)`);
    const l = lavoro();
    expect(l.data).toBe(ieri()); expect(l.date).toEqual([ieri(), oggi()]);
    expect(l.sessioni).toEqual([{ data: ieri(), ore: 6 }]);
    expect(l.fatto).toBe(false); expect(run(`lavori.length`)).toBe(1);
    expect(run(`cronometro && cronometro.lavoroId === 1 && !inPausa(cronometro) && !cronometro.chiedi`)).toBe(true);
    // la sera "Fatto": le ore dei due giorni si sommano
    run(`cronometro.inizio = Date.now() - 2 * MS_ORA; fermaCronometro('fine', Date.now(), true)`);
    expect(lavoro().fatto).toBe(true); expect(lavoro().oreVere).toBe(8);
    expect(lavoro().sessioni).toEqual([{ data: ieri(), ore: 6 }, { data: oggi(), ore: 2 }]);
  });
  it('"Era finito": fatto con le ore di ieri, nessun giorno in più', () => {
    imposta([lav({ data: ieri() })]); pausaDiIeri();
    run(`fermaCronometro('fine', cronometro.pause[0].da, true)`);
    expect(lavoro().fatto).toBe(true); expect(lavoro().oreVere).toBe(6); expect(lavoro().date).toBeUndefined();
  });
  it('sulla carta, in pausa, c’è "Continua domani"', () => {
    imposta([lav({})]);
    acceso(1, 3); run(`pausaCronometro(true)`);
    expect(run(`cartaLavoro(lavori[0])`)).toContain('class="ca-domani">Continua domani');
    run(`riprendiCronometro(true)`);
    expect(run(`cartaLavoro(lavori[0])`)).not.toContain('ca-domani');
  });
});
