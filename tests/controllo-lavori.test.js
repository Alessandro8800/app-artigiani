// CONTROLLO GENERALE del 31/12/2026 — zona: lavori, calendario, cronometro.
// Non corregge niente: dimostra. I test "BUCO:" passano finché il difetto c'è (asseriscono il comportamento
// SBAGLIATO di oggi; il commento dice quale sarebbe quello giusto). I test "a posto:" dimostrano che una cosa regge.
// Usa l'app vera (public/js/) nell'ambiente finto di tests/ambiente.js, con un orologio fermo (non dipende da oggi).
import fs from 'node:fs';
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

process.env.TZ = 'Europe/Rome';   // l'utente è in Italia: i giorni del cambio d'ora sono quelli italiani

beforeAll(() => {
  avviaAmbiente();
  // Orologio finto: __ora('2027-06-15', '12:00') ferma l'ora dell'app e mette "oggi" a quel giorno.
  run(`(() => {
    const D = Date; let fisso = null;
    globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(fisso == null ? D.now() : fisso); } static now() { return fisso == null ? D.now() : fisso; } };
    globalThis.__ora = (giorno, ora) => {
      if (!giorno) { fisso = null; const v = new D(); v.setHours(0, 0, 0, 0); OGGI.setTime(v.getTime()); }
      else { const [a, m, g] = giorno.split('-').map(Number), [h, mi] = (ora || '12:00').split(':').map(Number); fisso = new D(a, m - 1, g, h, mi, 0, 0).getTime(); OGGI.setTime(new D(a, m - 1, g).getTime()); }
      scelto = iso(OGGI); meseVisto = new D(OGGI.getFullYear(), OGGI.getMonth(), 1);
    };
  })()`);
});
afterAll(() => run(`__ora()`));

const ora = (giorno, hhmm) => run(`__ora(${JSON.stringify(giorno)}, ${JSON.stringify(hhmm || '12:00')})`);
function imposta(lavori = []) {
  run(`lavori.length = 0; lavori.push(...${JSON.stringify(lavori)}); pagamenti.length = 0; spese.length = 0; cronometro = null; noteRapide.length = 0;
       for (const k of Object.keys(extra)) delete extra[k]; for (const k of Object.keys(AVVISI_NASCOSTI)) delete AVVISI_NASCOSTI[k];`);
}
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: '2027-06-15', ora: '', dove: '', cosa: 'Siepe', fatto: false, prezzo: 100, tipo: 'Privato', durata: 2, ...campi });
const lavoro = (id = 1) => JSON.parse(run(`JSON.stringify(lavori.find(l => l.id === ${id}) || null)`));
const json = espr => JSON.parse(run(`JSON.stringify(${espr})`));

beforeEach(() => { ora('2027-06-15', '12:00'); imposta(); });   // martedì 15 giugno 2027, mezzogiorno

// =====================================================================================================
describe('lavoro che si ripete', () => {
  it('CHIUSO: "Ogni anno" su un lavoro di domani (o più avanti) mette in calendario la volta dell’anno dopo, quella che il foglio promette', () => {
    imposta([lav({ data: '2027-06-16' })]);
    expect(run(`iso(volta('2027-06-16', 'anno', 1))`)).toBe('2028-06-16');   // quello che il foglio promette
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(1);
    expect(json(`lavori.map(l => l.data)`)).toEqual(['2027-06-16', '2028-06-16']);
    // anche per un lavoro lontano (fra 6 mesi): una volta sola, un anno dopo
    imposta([lav({ data: '2027-12-20' })]);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(1);
    expect(run(`lavori[1].data`)).toBe('2028-12-20');
  });
  it('CHIUSO: "Ogni anno" su un lavoro di OGGI: la copia c’è anche se in mezzo c’è il 29 febbraio (2028) o se cade di domenica', () => {
    // 15/06/2027 + 1 anno = 15/06/2028 = oggi + 366 giorni (in mezzo c'è il 29/02/2028)
    imposta([lav({ data: '2027-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(1);
    // senza anno bisestile in mezzo funziona: 15/06/2025 → 15/06/2026 (lunedì)
    ora('2025-06-15'); imposta([lav({ data: '2025-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(1);
    // se fra un anno è domenica passa al lunedì (14/06/2025 → dom 14/06/2026 → lun 15)
    ora('2025-06-14'); imposta([lav({ data: '2025-06-14' })]);
    expect(run(`daIso('2026-06-14').getDay()`)).toBe(0);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(1);
    expect(run(`lavori[1].data`)).toBe('2026-06-15');
  });
  it('CHIUSO: "Ogni settimana" fino a un giorno lontano (Altro giorno…) si ferma dopo 59 volte, e ora lo dice', () => {
    imposta([lav({ data: '2027-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'sett', '2029-06-15')`)).toBe(59);
    expect(run(`lavori.map(l => l.data).sort().pop()`)).toBe('2028-08-01');
    expect(run(`notaSerieTagliata()`)).toBe('Mi fermo al 1 agosto 2028: più di 59 volte non le segno');   // la frase che va nel messaggio "Salvato…"
    // una serie che ci sta tutta non dice niente (59 volte giuste comprese)
    imposta([lav({ data: '2027-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'sett', '2028-08-01')`)).toBe(59);
    expect(run(`notaSerieTagliata()`)).toBe('');
    expect(fs.readFileSync('public/js/03c-calendario-del-foglio.js', 'utf8').split('notaSerieTagliata()').length).toBeGreaterThan(2);   // Nuovo lavoro e Modifica cliente lo dicono
  });
  it('a posto: "ogni mese" dal 29, 30 e 31: uno per mese, mai di domenica, mai nel mese dopo (febbraio 2027 e bisestile 2028)', () => {
    for (const g of ['2027-01-29', '2027-01-30', '2027-01-31']) {
      imposta([lav({ data: g })]);
      run(`generaSerie(lavori[0], 'mese', '2028-03-31')`);
      const date = json(`lavori.map(l => l.data).sort()`);
      expect(date.length).toBe(15);                                                       // gen 2027 … mar 2028
      expect(new Set(date.map(d => d.slice(0, 7))).size).toBe(15);                        // un mese ciascuno
      expect(date.slice(1).every(d => new Date(d + 'T12:00:00').getDay() !== 0)).toBe(true);
      expect(date[1]).toBe('2027-02-27');                                                 // 28/02/2027 è domenica → sabato 27
      expect(date[13]).toBe('2028-02-29');                                                // 2028 bisestile: il 29
    }
  });
  it('a posto: ogni settimana a cavallo dei due cambi d’ora del 2027: sempre lo stesso giorno, nessun salto', () => {
    imposta([lav({ data: '2027-03-16' })]);
    run(`generaSerie(lavori[0], 'sett', '2027-11-30')`);
    const date = json(`lavori.map(l => l.data).sort()`);
    expect(date).toContain('2027-03-30'); expect(date).toContain('2027-11-02');
    expect(date.every(d => new Date(d + 'T12:00:00').getDay() === 2)).toBe(true);
    for (let i = 1; i < date.length; i++) expect(Math.round((new Date(date[i] + 'T12:00:00') - new Date(date[i - 1] + 'T12:00:00')) / 86400000)).toBe(7);
  });
  it('a posto: serie di un lavoro di più giorni: ogni copia tiene i suoi giorni, anche sopra il cambio d’ora', () => {
    imposta([lav({ data: '2027-03-22', date: ['2027-03-22', '2027-03-23'], durata: 16 })]);
    run(`generaSerie(lavori[0], 'sett', '2027-04-06')`);
    expect(json(`lavori.map(l => l.date)`)).toEqual([['2027-03-22', '2027-03-23'], ['2027-03-29', '2027-03-30'], ['2027-04-05', '2027-04-06']]);
  });
  it('a posto: togliRipetuti toglie solo la serie di quel lavoro e non tocca i fatti', () => {
    imposta([lav({ id: 1, cosa: 'Taglio erba' }), lav({ id: 2, cosa: 'Taglio erba', ripetuto: true, data: '2027-06-22' }), lav({ id: 3, cosa: 'taglio ERBA ', ripetuto: true, fatto: true, data: '2027-06-08' }),
      lav({ id: 4, cosa: 'Potatura', ripetuto: true, data: '2027-07-01' }), lav({ id: 5, nome: 'Bianchi', cosa: 'Taglio erba', ripetuto: true })]);
    run(`togliRipetuti('Rossi', 'Taglio erba')`);
    expect(json(`lavori.map(l => l.id)`)).toEqual([1, 3, 4, 5]);
  });
  it('CHIUSO: rifare la serie non butta via la volta già iniziata (con le ore segnate) né quelle rimaste indietro', () => {
    imposta([lav({ id: 1, cosa: 'Taglio erba' }),
      lav({ id: 2, cosa: 'Taglio erba', ripetuto: true, data: '2027-06-14', sessioni: [{ data: '2027-06-14', ore: 3 }], cronoOre: 3, oreVere: 3 }),
      lav({ id: 3, cosa: 'Taglio erba', ripetuto: true, data: '2027-06-08' }),                                  // rimasta indietro: resta tra i "Lavori da segnare"
      lav({ id: 4, cosa: 'Taglio erba', ripetuto: true, data: '2027-06-22', oreVere: 2 }),                      // futura ma con ore scritte
      lav({ id: 5, cosa: 'Taglio erba', ripetuto: true, data: '2027-06-29' })]);                                // futura e vuota: questa si toglie
    run(`togliRipetuti('Rossi', 'Taglio erba')`);
    expect(json(`lavori.map(l => l.id)`)).toEqual([1, 2, 3, 4]);
    expect(lavoro(2).oreVere).toBe(3);
    // e la serie nuova non raddoppia la volta tenuta del 22
    run(`generaSerie(lavori[0], 'sett', '2027-07-06')`);
    expect(json(`lavori.filter(l => l.data === '2027-06-22').map(l => l.id)`)).toEqual([4]);
    expect(json(`lavori.map(l => l.data).sort()`)).toEqual(['2027-06-08', '2027-06-14', '2027-06-15', '2027-06-22', '2027-06-29', '2027-07-06']);
  });
});

// =====================================================================================================
describe('cronometro', () => {
  const accendi = (id, giorno, hhmm) => { ora(giorno, hhmm); run(`avviaCronometro(null, null, true, lavori.find(l => l.id === ${id}))`); };

  // CHIUSO (1/1, ultimi): lavoroPerCronometro con un nome che non è di nessun cliente creava cliente e lavoro in silenzio.
  // Ora non crea niente: chi chiama fa la domanda "Non trovo «…» tra i clienti" (chi gli somiglia, oppure "Cliente nuovo").
  const giri = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
  const domanda = scelta => run(`var _dom = null, _vecchiaScelta = chiediSceltaTra; chiediSceltaTra = async d => { _dom = d; return ${JSON.stringify(scelta)}; }`);
  const rimetti = () => run(`chiediSceltaTra = _vecchiaScelta`);
  it('CHIUSO: "inizio da Rosi" (nome di nessuno) non crea cliente e lavoro in silenzio: fa la domanda, e Annulla non lascia niente', async () => {
    imposta([lav({ id: 1 }), lav({ id: 2, nome: 'Bianchi' })]);
    expect(json(`lavoroPerCronometro('Rosi', '')`)).toMatchObject({ sconosciuto: 'Rosi' });
    expect(run(`lavori.length`)).toBe(2);
    accendi(2, '2027-06-15', '08:00'); ora('2027-06-15', '10:00');
    domanda(null);
    try {
      const detto = run(`avviaCronometro('Rosi', '', true)`);
      await giri();
      expect(detto).toBe('Non trovo «Rosi» tra i clienti');
      expect(json(`[_dom.titolo, _dom.scelte.map(s => s.testo)]`)).toEqual(['Non trovo «Rosi» tra i clienti', ['Cliente nuovo: Rosi']]);
      expect(run(`lavori.length`)).toBe(2);                           // niente lavoro nuovo
      expect(run(`cronometro.lavoroId`)).toBe(2);                     // e il cronometro di Bianchi è rimasto acceso, senza ore salvate
      expect(lavoro(2).cronoOre).toBeUndefined();
      // lo stesso per le ore dette, oggi e ieri
      run(`cronometro = null`);
      expect(run(`segnaOreDette('Rosi', null, 3, 'fine', true)`)).toBe('Non trovo «Rosi» tra i clienti');
      expect(run(`segnaOreDette('Rosi', null, 3, 'fine', true, tra(-1))`)).toBe('Non trovo «Rosi» tra i clienti');
      await giri();
      expect(run(`lavori.length`)).toBe(2);
    } finally { rimetti(); }
  });
  it('CHIUSO: alla domanda si sceglie "Cliente nuovo": solo allora nasce il lavoro di oggi e il cronometro parte', async () => {
    imposta([lav({ id: 1 })]);
    domanda('');
    try {
      run(`avviaCronometro('Rosi', 'Siepe', true)`);
      await giri();
      expect(json(`lavori.map(l => [l.nome, l.data])`)).toEqual([['Rossi', '2027-06-15'], ['Rosi', '2027-06-15']]);
      expect(run(`cronometro.nome`)).toBe('Rosi');
    } finally { rimetti(); }
  });
  it('a posto: "inizio da Rossi" (cliente vero, anche senza lavori da fare) parte subito, senza domande', async () => {
    imposta([lav({ id: 1, fatto: true, data: '2027-06-10' })]);
    domanda(null);
    try {
      const detto = run(`avviaCronometro('Rossi', '', true)`);
      await giri();
      expect(run(`_dom`)).toBe(null);
      expect(detto).toContain('Iniziato: Rossi');
      expect(run(`cronometro.nome`)).toBe('Rossi');
      expect(json(`lavori.map(l => [l.nome, l.data, l.fatto])`)).toEqual([['Rossi', '2027-06-10', true], ['Rossi', '2027-06-15', false]]);
    } finally { rimetti(); }
  });

  it('CHIUSO: cronometro dimenticato acceso ieri + ▶ su un altro lavoro oggi: non salva 25 ore, chiede prima a che ora avevi finito', () => {
    imposta([lav({ id: 1, data: '2027-06-14' }), lav({ id: 2, nome: 'Bianchi', data: '2027-06-15' })]);
    accendi(1, '2027-06-14', '08:00');
    ora('2027-06-15', '09:00'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(true);
    const detto = run(`avviaCronometro('Bianchi', '', true, lavori.find(l => l.id === 2))`);   // il tasto ▶ della carta di Bianchi
    expect(detto).toContain('Prima dimmi quando hai finito da Rossi');
    expect(lavoro(1).oreVere).toBeUndefined();                        // niente ore inventate
    expect(run(`cronometro.lavoroId`)).toBe(1);                       // il cronometro di ieri aspetta la risposta
    expect(run(`cronometro.chiedi`)).toBe(true);
  });
  it('CHIUSO: dimenticato per 3 giorni e "Ferma ora" dalla notifica: non segna 73 ore, apre il calendario con la domanda', () => {
    imposta([lav({ id: 1, data: '2027-06-12' })]);
    accendi(1, '2027-06-12', '08:00');
    ora('2027-06-15', '09:00');
    run(`eseguiAzioneNotifica('fermatempo', {})`);
    expect(lavoro(1).oreVere).toBeUndefined();
    expect(run(`cronometro.chiedi`)).toBe(true);
  });
  it('a posto: "Ferma ora" dalla notifica lo stesso giorno salva le ore come prima', () => {
    imposta([lav({ id: 1, data: '2027-06-15' })]);
    accendi(1, '2027-06-15', '08:00');
    ora('2027-06-15', '12:00');
    run(`eseguiAzioneNotifica('fermatempo', {})`);
    expect(lavoro(1).oreVere).toBe(4);
    expect(run(`cronometro`)).toBe(null);
  });
  it('CHIUSO: "Sto ancora lavorando" su un cronometro partito un altro giorno: per oggi la domanda non torna', () => {
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '22:00');
    ora('2027-06-15', '00:10'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(true);
    run(`cronometro.chiedi = false; cronometro.ultimoAccesso = cronometro.ancora = Date.now();`);   // quello che fa il tasto "Sto ancora lavorando"
    expect(fs.readFileSync('public/js/09c-cronometro.js', 'utf8')).toContain("c.chiedi = false; c.ultimoAccesso = c.ancora = Date.now();");
    ora('2027-06-15', '00:11'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(false);
    ora('2027-06-15', '09:00'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(false);                    // stesso giorno, meno di 10 ore: niente
    ora('2027-06-16', '07:00'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(true);                     // il giorno dopo si richiede
  });
  it('CHIUSO: lavoro oltre la mezzanotte: "A che ora hai finito?" accetta l’ora del giorno dopo (22:00 → 01:00 = 3 ore)', () => {
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '22:00');
    ora('2027-06-15', '01:05'); run(`controllaCronometro()`);
    expect(run(`(oraFineCrono(cronometro, '01:00') - cronometro.inizio) / MS_ORA`)).toBe(3);
    expect(run(`oraFineCrono(cronometro, '23:30') > cronometro.inizio`)).toBe(true);      // nel giorno di partenza, come prima
    expect(run(`oraFineCrono(cronometro, '03:00')`)).toBe(0);                             // le 3 non sono ancora arrivate: non va
    run(`fermaCronometro('fine', oraFineCrono(cronometro, '01:00'), true)`);
    expect(lavoro(1).oreVere).toBe(3);
    expect(lavoro(1).sessioni).toEqual([{ data: '2027-06-14', ore: 3 }]);                 // le ore restano sul giorno in cui era partito
    // un'ora sbagliata non diventa una giornata intera: acceso alle 8, il giorno dopo scrive "07:30" → rifiutata (non 23 ore e mezza)
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '08:00'); ora('2027-06-15', '09:00');
    expect(run(`oraFineCrono(cronometro, '07:30')`)).toBe(0);
  });
  it('CHIUSO: eliminare il lavoro col cronometro acceso ferma anche il cronometro (e Annulla rimette tutti e due)', () => {
    imposta([lav({ id: 1 })]);
    accendi(1, '2027-06-15', '08:00');
    run(`var _annullaElimina = null, _avvisaVero = avvisa; avvisa = (t, a) => { _annullaElimina = a && a.fai; }; try { eliminaLavoroConAnnulla(lavori[0]); } finally { avvisa = _avvisaVero; }`);
    expect(run(`lavori.length`)).toBe(0);
    expect(run(`cronometro`)).toBe(null);
    ora('2027-06-16', '08:00'); run(`controllaCronometro()`);
    expect(run(`htmlCronometro()`)).toBe('');
    expect(run(`calcolaAvvisi().some(a => a.gruppo === 'Cronometro')`)).toBe(false);
    run(`_annullaElimina()`);
    expect(run(`lavori.length`)).toBe(1);
    expect(run(`cronometro.lavoroId`)).toBe(1);
  });
  it('CHIUSO (scelta del titolare, 1/1): ore corrette a mano il primo giorno, poi il cronometro il secondo: la correzione resta', () => {
    // Giorno 1: cronometro 3 h, corrette a mano a 5 h. Giorno 2: cronometro 2 h → 7 h in tutto, e la giornata 1 resta 5 h.
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '08:00'); ora('2027-06-14', '11:00'); run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(3);
    run(`lavoroAggiorna(lavori[0], { oreVere: 5 })`);   // "Ore fatte" scritte a mano nella scheda del lavoro
    accendi(1, '2027-06-15', '08:00'); ora('2027-06-15', '10:00'); run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(7);
    expect(lavoro(1).sessioni).toEqual([{ data: '2027-06-14', ore: 5 }, { data: '2027-06-15', ore: 2 }]);
    // nello STESSO giorno resta "vince l'ultima cosa fatta": corretto a mano a 4, poi un'altra ora di cronometro → le ore del cronometro (7 + 1)
    run(`lavoroAggiorna(lavori[0], { oreVere: 4 })`);
    accendi(1, '2027-06-15', '14:00'); ora('2027-06-15', '15:00'); run(`fermaCronometro('fine', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(8);
    // lavoro di due giorni, ore scritte a mano SENZA cronometro il primo giorno (6 h), cronometro il secondo (2 h): 8 h, non 2
    imposta([lav({ id: 1, data: '2027-06-14', date: ['2027-06-14', '2027-06-15'], durata: 16, oreVere: 6 })]);
    accendi(1, '2027-06-15', '08:00'); ora('2027-06-15', '10:00'); run(`fermaCronometro('fine', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(8);
    expect(lavoro(1).sessioni).toEqual([{ data: '2027-06-14', ore: 6 }, { data: '2027-06-15', ore: 2 }]);
  });
  it('a posto: pausa che attraversa la mezzanotte: il giorno dopo "Continua oggi", le ore restano sul giorno prima', () => {
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '20:00'); ora('2027-06-14', '23:30'); run(`pausaCronometro(true)`);
    ora('2027-06-15', '07:00'); run(`controllaCronometro()`);
    expect(run(`htmlCronometro()`)).toContain('Hai fatto 3 h 30 min');
    run(`continuaOggi(cronometro.pause[0].da, true)`);
    expect(lavoro(1).sessioni).toEqual([{ data: '2027-06-14', ore: 3.5 }]);
    expect(lavoro(1).date).toEqual(['2027-06-14', '2027-06-15']);
    ora('2027-06-15', '09:00'); run(`fermaCronometro('fine', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(5.5);
  });
  it('a posto: cambio d’ora: il cronometro conta le ore vere (28/03/2027 e 31/10/2027)', () => {
    imposta([lav({ id: 1, data: '2027-03-28' })]);
    accendi(1, '2027-03-28', '01:00'); ora('2027-03-28', '04:00');   // le 2 non esistono: dall'1 alle 4 sono 2 ore vere
    run(`arrotondaCrono = 1; fermaCronometro('salva', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(2);
    imposta([lav({ id: 1, data: '2027-10-31' })]);
    accendi(1, '2027-10-31', '01:00'); ora('2027-10-31', '04:00');   // le 2 ci sono due volte: dall'1 alle 4 sono 4 ore vere
    run(`fermaCronometro('salva', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(4);
    expect(lavoro(1).sessioni).toEqual([{ data: '2027-10-31', ore: 4 }]);
  });
  it('a posto: due cronometri insieme non esistono: il secondo salva le ore del primo e lo lascia da fare', () => {
    imposta([lav({ id: 1 }), lav({ id: 2, nome: 'Bianchi' })]);
    accendi(1, '2027-06-15', '08:00'); ora('2027-06-15', '10:00');
    run(`avviaCronometro('Bianchi', '', true, lavori[1])`);
    expect(lavoro(1).oreVere).toBe(2); expect(lavoro(1).fatto).toBe(false);
    expect(run(`cronometro.lavoroId`)).toBe(2);
  });
  it('a posto: app chiusa a metà: riaperta lo stesso giorno il tempo continua; Fatto ferma e salva', () => {
    imposta([lav({ id: 1 })]);
    accendi(1, '2027-06-15', '08:00');
    const salvato = run(`JSON.stringify(cronometro)`);
    ora('2027-06-15', '11:00'); run(`cronometro = JSON.parse(${JSON.stringify(salvato)}); controllaCronometro()`);
    expect(run(`!!cronometro.chiedi`)).toBe(false);
    expect(run(`oreCronometro(cronometro)`)).toBe(3);
  });
});

// =====================================================================================================
// (1/1, scelta del titolare: "Casella già pronta") Nei fogli nuovi la casella principale è già attiva: un tocco in meno.
describe('casella già pronta nei fogli nuovi', () => {
  const conta = cosa => run(`(() => { const vera = casellaPronta; let n = 0; casellaPronta = el => { n++; }; try { ${cosa}; } finally { casellaPronta = vera; } return n; })()`);
  it('CHIUSO: Nuovo lavoro, Nuovo cliente e Spesa nuova si aprono con la casella principale già attiva (nello stesso giro del tocco)', () => {
    imposta([lav({ id: 1 })]);
    run(`try { localStorage.removeItem('bozza-lavoro'); } catch (e) {}`);
    expect(conta(`apriFoglio()`)).toBe(1);                 // il nome del cliente
    expect(conta(`apriFoglio('2027-06-18')`)).toBe(1);     // anche toccando un giorno del calendario
    expect(conta(`apriNuovoCliente()`)).toBe(1);           // il nome
    expect(conta(`apriSpesa()`)).toBe(1);                  // "Quanto"
    // subito, non dopo un'attesa: su iPhone la tastiera sale solo se la casella si attiva dentro il tocco
    for (const [f, nome] of [['03-foglio-lavoro.js', 'apriFoglio'], ['03-foglio-lavoro.js', 'apriNuovoCliente'], ['08-lavori-e-conti.js', 'apriSpesa']]) {
      const corpo = run(`${nome}.toString()`);
      expect(corpo).toContain('casellaPronta(');
      expect(corpo).not.toMatch(/setTimeout\([^)]*casellaPronta/);
      expect(fs.readFileSync('public/js/' + f, 'utf8')).toContain('casellaPronta(');
    }
    expect(run(`casellaPronta.toString()`)).toContain('preventScroll: true');
  });
  it('a posto: niente tastiera da sola col cliente già scelto, né aprendo una cosa già salvata (lavoro, spesa, cliente)', () => {
    imposta([lav({ id: 1 })]);
    run(`spese.push({ id: 1, tipo: 'Carburante', importo: 45.5, data: tra(-1), modo: 'una' })`);
    expect(conta(`apriFoglio(null, 'Rossi')`)).toBe(0);    // dalla scheda del cliente: il nome c'è già
    expect(conta(`apriSpesa(spese[0])`)).toBe(0);
    expect(conta(`apriModifica('Rossi')`)).toBe(0);
    expect(run(`apriLavoro.toString() + disegnaLavoro.toString() + apriModifica.toString()`)).not.toContain("casellaPronta");
    expect(() => run(`casellaPronta(null); casellaPronta({}); casellaPronta({ focus() { throw new Error('no'); } })`)).not.toThrow();
  });
});

// =====================================================================================================
// (1/1, ultimi; grafica n. 6) I giorni ai lati della rotella si vedono piccoli, ma la zona di tocco era piccola come loro (34).
describe('rotella del calendario: zona di tocco', () => {
  it('CHIUSO: il rimpicciolimento sta in una variabile (--s) e il CSS allarga la zona di tocco dei giorni ai lati', () => {
    const js = fs.readFileSync('public/js/02-calendario-e-home.js', 'utf8'), css = fs.readFileSync('public/css/08-ultime-regole.css', 'utf8');
    expect(js).toContain("el.style.setProperty('--s', (1.18 - t * 0.5).toFixed(3));");   // stessa misura di prima
    expect(js).not.toContain('el.style.transform = `scale(');
    expect(css).toMatch(/\.rot-g \{ transform: scale\(var\(--s, 1\)\); \}/);
    expect(css).toMatch(/\.rot-g::after \{[^}]*inset: 0;[^}]*scale\(max\(1, calc\(1 \/ var\(--s, 1\)\)\)\)/);
    expect(js).toMatch(/const GW = 50;/);   // il posto di ogni giorno nella striscia: 50 × 66, sopra i 44
  });
});

// =====================================================================================================
describe('note e promemoria', () => {
  it('CHIUSO: un promemoria che ha per titolo il nome di un cliente resta un promemoria', () => {
    imposta([lav({ id: 1, nome: 'Rossi', fatto: true })]);
    run(`prendiExtra('Rossi').tel = '333 1234567'`);
    // come salvaNuovaNota (Nuova nota › Giorno) con titolo "Rossi" e testo "portare la fattura"
    run(`lavoroAggiungi({ id: 2, nome: 'Rossi', data: '2027-06-14', fatto: false, prezzo: null, dove: '', tipo: TIPI[0], durata: 0.5, cosa: 'portare la fattura', memo: true })`);
    run(`normalizzaPromemoria(); tutto()`);
    expect(lavoro(2).memo).toBe(true);
    expect(run(`clientiConosciuti().length`)).toBe(1);
    // la riparazione dei dati vecchi che resta: un "promemoria" con un prezzo è un lavoro
    run(`lavoroAggiungi({ id: 3, nome: 'Bianchi', data: '2027-06-16', fatto: false, prezzo: 80, cosa: 'Siepe', memo: true }); normalizzaPromemoria()`);
    expect(lavoro(3).memo).toBeUndefined();
  });
  it('CHIUSO: "ricordami Rossi venerdì" detto a Parla: nasce un promemoria (e la sua nota), non un lavoro di Rossi', () => {
    imposta([lav({ id: 1, nome: 'Rossi', fatto: true })]);
    run(`fraseRicordami('ricordami Rossi venerdì')`);
    const m = json(`lavori.find(l => l.id !== 1)`);
    expect(m.nome).toBe('Rossi'); expect(m.data).toBe('2027-06-18');
    expect(m.memo).toBe(true);
    expect(run(`noteRapide.filter(notaVisibile).length`)).toBe(1);   // la nota collegata resta nelle Note
  });
  it('CHIUSO: la nota di un giorno prende il numero da nuovoIdLavoro(): non riusa quello dell’ultimo lavoro eliminato', () => {
    // Come tutti gli altri (dal 30/12 "il numero di un lavoro non torna indietro"). Prima aveva una regola sua (il più alto in elenco + 1).
    const codice = fs.readFileSync('public/js/04-nuove-spese-note-pagamenti.js', 'utf8');
    expect(codice).not.toContain("const id = Math.max(-1, ...lavori.map(l => +l.id || 0)) + 1;");
    imposta([lav({ id: 1 })]);
    const dato = run(`nuovoIdLavoro()`); run(`lavoroAggiungi({ id: ${dato}, nome: 'Bianchi', data: '2027-06-15', fatto: true, prezzo: 50 })`);
    run(`lavoroRimuovi(lavori[1])`);
    // la nota di un giorno, salvata davvero (caselle finte): il suo numero è nuovo, non quello di Bianchi
    const idNota = run(`(() => { const vecchio = document.getElementById, finto = vecchio('x'), campi = { 'nn-testo': { value: 'Comprare il filo' }, 'nn-titolo': { value: '' }, 'nn-errore': { hidden: true, textContent: '' } };
      document.getElementById = i => campi[i] || vecchio(i); const c = chiudiNuovaNota, t = tutto; chiudiNuovaNota = () => {}; tutto = () => {};
      try { _nn.modo = 'giorno'; _nn.data = '2027-06-16'; salvaNuovaNota(); } finally { document.getElementById = vecchio; chiudiNuovaNota = c; tutto = t; }
      const n = lavori.find(l => l.memo && l.cosa === 'Comprare il filo'); return n ? n.id : null; })()`);
    expect(idNota).toBeGreaterThan(dato);
  });
  it('a posto: nota legata a un promemoria: spuntata la nota il promemoria è fatto, eliminata se ne va anche lui, Annulla rimette tutti e due', () => {
    run(`fraseRicordami('ricordami di comprare il filo venerdì alle 18')`);
    expect(run(`noteRapide.length`)).toBe(1); expect(run(`lavori.length`)).toBe(1);
    expect(json(`[lavori[0].data, lavori[0].ora, lavori[0].memo]`)).toEqual(['2027-06-18', '18:00', true]);
    run(`toggleNota(noteRapide[0].id)`);
    expect(run(`lavori[0].fatto`)).toBe(true); expect(run(`noteRapide.filter(notaVisibile).length`)).toBe(0);
    run(`lavoroSegnaFatto(lavori[0], false); eliminaNota(noteRapide[0].id)`);
    expect(run(`lavori.length + noteRapide.length`)).toBe(0);
  });
});

// =====================================================================================================
describe('calendario e giorni', () => {
  it('a posto (voluto dal 7/12, commit 138dc65): la vista "Anno" è una vista da guardare: riaprendo l’app torna "Mensile" (le altre viste restano)', () => {
    // Giusto: come le altre viste (HANDOFF: "Chi l'aveva già scelta la tiene"). A schermo: scelta Anno, chiusa e riaperta → "mensile"; con Agenda → "agenda".
    expect(fs.readFileSync('public/js/05-salvataggio.js', 'utf8')).toContain("if (TEMPLATE_CAL[s.vistaCalendario] && s.vistaCalendario !== 'anno') templateCalendario = s.vistaCalendario;");
    expect(run(`!!TEMPLATE_CAL.anno`)).toBe(true);
  });
  it('CHIUSO: vista Rotella: resta sul giorno che stavi guardando, e le frecce del mese la portano in quel mese', () => {
    const codice = fs.readFileSync('public/js/02-calendario-e-home.js', 'utf8');
    expect(codice).not.toContain("scelto = tra(0); _rotScrolla");                 // nessun ridisegno riporta più a oggi
    run(`_rotGiorno = null`);
    expect(run(`rotGiornoDaVedere()`)).toBe('2027-06-15');                        // prima apertura: oggi
    run(`rotScegli('2027-07-02'); scelto = iso(OGGI)`);                           // scorso al 2 luglio; chiudere il foglio del giorno rimette "scelto" a oggi…
    expect(run(`rotGiornoDaVedere()`)).toBe('2027-07-02');                        // …ma la Rotella resta dov'era
    expect(json(`[meseVisto.getFullYear(), meseVisto.getMonth()]`)).toEqual([2027, 6]);
    run(`rotScegli('2027-07-31'); meseVisto = new Date(2027, 8, 1)`);             // freccia "mese dopo" due volte → settembre (30 giorni)
    expect(run(`rotGiornoDaVedere()`)).toBe('2027-09-30');
    run(`meseVisto = new Date(2027, 5, 1)`);                                      // tornato al mese di oggi: oggi
    expect(run(`rotGiornoDaVedere()`)).toBe('2027-06-15');
    run(`_rotGiorno = null`);
  });
  it('a posto: nei file della zona nessuna data letta con new Date("AAAA-MM-GG") né scritta con toISOString: i giorni non slittano', () => {
    const file = ['dati/01-lavori', 'logica/02-lavori', '01-base-conti-e-clienti', '02-calendario-e-home', '03-foglio-lavoro', '03b-rotelle-durate-e-giorni', '03c-calendario-del-foglio', '09c-cronometro', '09d-avvisi-home', '19-menu-rapido', '05b-note-rapide', '04-nuove-spese-note-pagamenti', '13-notifiche'];
    for (const f of file) {
      const t = fs.readFileSync(`public/js/${f}.js`, 'utf8');
      expect(t.includes('toISOString'), f).toBe(false);
      expect(/new Date\((s|g|giorno|l\.data|data|quando|scelto)\)/.test(t.replace(/new Date\(data\), g = giorno/, '')), f).toBe(false);
    }
    expect(run(`iso(daIso('2027-03-28'))`)).toBe('2027-03-28'); expect(run(`iso(daIso('2027-10-31'))`)).toBe('2027-10-31');
  });
  it('a posto: i giorni del cambio d’ora non saltano e non raddoppiano (lavoro di più giorni, Agenda, tra)', () => {
    ora('2027-03-27');
    expect(json(`[tra(0), tra(1), tra(2)]`)).toEqual(['2027-03-27', '2027-03-28', '2027-03-29']);
    run(`giorniLavoro[6] = true`);
    expect(json(`giorniDel({ data: '2027-03-27', durata: 24 }).map(x => x[0])`)).toEqual(['2027-03-27', '2027-03-28', '2027-03-29']);
    expect(json(`giorniDel({ data: '2027-10-30', durata: 24 }).map(x => x[0])`)).toEqual(['2027-10-30', '2027-10-31', '2027-11-01']);
    run(`giorniLavoro[6] = false`);
    expect(json(`giorniDel({ data: '2027-10-30', durata: 24 }).map(x => x[0])`)).toEqual(['2027-10-30', '2027-11-01', '2027-11-02']);   // domenica saltata
    expect(run(`prossimoLavorativo('2027-10-30')`)).toBe('2027-11-01');
  });
  it('a posto: dicembre → gennaio, 29 febbraio 2028, e lo spostamento di un lavoro di più giorni tiene le distanze', () => {
    ora('2027-12-31');
    expect(run(`tra(1)`)).toBe('2028-01-01');
    expect(run(`iso(piuMesi(daIso('2028-01-31'), 1))`)).toBe('2028-02-29'); expect(run(`iso(piuMesi(daIso('2027-01-31'), 1))`)).toBe('2027-02-28');
    imposta([lav({ id: 1, data: '2027-12-30', date: ['2027-12-30', '2027-12-31'], durata: 16 })]);
    run(`spostaLavoro(lavori[0], '2028-02-28')`);
    expect(lavoro(1).date).toEqual(['2028-02-28', '2028-02-29']);
    expect(json(`Object.keys(mappaGiorni()).sort()`)).toEqual(['2028-02-28', '2028-02-29']);
    expect(json(`mappaGiorni()['2028-02-29'].lavori.map(v => [v.parte, v.di])`)).toEqual([[2, 2]]);
  });
  it('CHIUSO: "Sposta" nel foglio di un giorno vuoto non propone più un cantiere in corso (oggi è il suo giorno 2 di 3)', () => {
    imposta([lav({ id: 1, data: '2027-06-14', date: ['2027-06-14', '2027-06-15', '2027-06-16'], durata: 24 }),
      lav({ id: 2, nome: 'Bianchi', data: '2027-06-10' }), lav({ id: 3, nome: 'Verdi', data: '2027-06-18' }), lav({ id: 4, nome: 'Neri', data: '2027-06-21' })]);
    expect(json(`rimastiIndietro().map(l => l.id)`)).toEqual([2]);
    const k = json(`(k => ({ da: k.senzaFuturo.map(l => l.id), gia: k.giaProg.map(l => l.id) }))(lavoriDaMettereQui('2027-06-21'))`);
    expect(k).toEqual({ da: [2], gia: [3] });   // il cantiere (1) non c'è: "Metti qui" gli sposterebbe anche i giorni già lavorati; il 4 è già in quel giorno
  });
  it('a posto: lavori rimasti indietro: conta l’ultimo giorno del lavoro, non il primo; i debiti di prima dell’app no', () => {
    imposta([lav({ id: 1, data: '2027-06-14' }), lav({ id: 2, data: '2027-06-14', durata: 16 }), lav({ id: 3, data: '2027-06-10', iniziale: true }), lav({ id: 4, data: '2027-06-15' }), lav({ id: 5, data: '2027-06-01', fatto: true })]);
    expect(json(`rimastiIndietro().map(l => l.id)`)).toEqual([1]);
    expect(json(`calcolaAvvisi().filter(a => a.gruppo === 'Lavori da segnare').map(a => a.chiave)`)).toEqual(['sosp:1']);
  });
});

// =====================================================================================================
describe('nuovo lavoro, prezzo, Fatto', () => {
  it('CHIUSO: calendario pieno per tre mesi (clienti fissi tutti i giorni, o un cantiere lungo): "+ › Nuovo lavoro" si apre lo stesso, su oggi', () => {
    imposta([lav({ id: 1, data: '2027-06-15', durata: 8 * 120, cosa: 'Cantiere' })]);   // 120 giornate di lavoro di fila
    expect(json(`giorniMigliori()`)).toEqual([]);
    expect(() => run(`apriFoglio()`)).not.toThrow();
    expect(run(`quando`)).toBe('2027-06-15');
    expect(() => run(`apriFoglio('2027-06-15')`)).not.toThrow();
    run(`$('foglio').hidden = true`);
  });
  it('CHIUSO (scelta del titolare, 1/1): oggi è sempre tra i giorni proposti in "Nuovo lavoro", anche se oggi ha già dei lavori', () => {
    imposta([lav({ id: 1, data: '2027-06-15', durata: 6 })]);   // oggi quasi pieno: il giorno migliore è un altro
    run(`apriFoglio()`);
    expect(run(`quando`)).not.toBe('2027-06-15');
    expect(fs.readFileSync('public/js/03b-rotelle-durate-e-giorni.js', 'utf8')).toContain("const giorni = [...new Set([quando, tra(0), ...migliori])].slice(0, 3).sort();");
    expect(json(`[...new Set([quando, tra(0), ...giorniMigliori()])].slice(0, 3)`)).toContain('2027-06-15');
    run(`$('foglio').hidden = true`);
  });
  it('CHIUSO: ▶ toccato sul lavoro di domani lo porta a oggi e lo dice; sul lavoro di oggi resta zitto (si vede già)', () => {
    run(`var _dettiCrono = [], _avvisaVero2 = avvisa; avvisa = t => { _dettiCrono.push(t); };`);
    try {
      imposta([lav({ id: 1, nome: 'Bianchi', data: '2027-06-16' }), lav({ id: 2, nome: 'Verdi', data: '2027-06-15' })]);
      run(`_cronoDaTocco = true; avviaCronometro('Bianchi', '', false, lavori[0]); _cronoDaTocco = false`);
      expect(lavoro(1).data).toBe('2027-06-15');
      expect(json(`_dettiCrono`)).toEqual(['Iniziato: Bianchi · portato a oggi (era domani)']);
      run(`cronometro = null; _dettiCrono.length = 0; _cronoDaTocco = true; avviaCronometro('Verdi', '', false, lavori[1]); _cronoDaTocco = false`);
      expect(json(`_dettiCrono`)).toEqual([]);
    } finally { run(`avvisa = _avvisaVero2; _cronoDaTocco = false`); }
  });
  it('a posto: il prezzo si legge bene: virgola, punto, migliaia; il meno, le lettere e le cifre enormi sono rifiutati', () => {
    const p = t => run(`leggiPrezzo(${JSON.stringify(t)})`);
    expect(p('80')).toBe(80); expect(p('80,5')).toBe(80.5); expect(p('80.50')).toBe(80.5); expect(p('1.200')).toBe(1200); expect(p('1.200,50')).toBe(1200.5);
    expect(p(' 80 € ')).toBe(80); expect(p('')).toBeNull(); expect(p('0')).toBe(0);
    for (const brutto of ['-5', '1e5', 'abc', '80,555', '1,200', '1.000.001', '9999999', '12..5', '٨٠']) expect(Number.isNaN(p(brutto)), brutto).toBe(true);
    expect(run(`erroreCifra('-5')`)).toContain('col meno'); expect(run(`erroreCifra('9999999')`)).toContain('troppo grande');
  });
  it('a posto: Fatto senza prezzo finisce negli Avvisi "Senza prezzo"; annullare il Fatto lo toglie', () => {
    imposta([lav({ id: 1, prezzo: null })]);
    run(`lavoroSegnaFatto(lavori[0], true)`);
    expect(json(`calcolaAvvisi().map(a => a.gruppo)`)).toEqual(['Senza prezzo']);
    run(`lavoroSegnaFatto(lavori[0], false)`);
    expect(run(`calcolaAvvisi().length`)).toBe(0);
  });
  it('a posto: eliminare un lavoro pagato: i soldi presi restano (il cliente risulta aver pagato in più), nessun debito inventato', () => {
    imposta([lav({ id: 1, fatto: true, prezzo: 100 }), lav({ id: 2, fatto: true, prezzo: 60, data: '2027-06-10' })]);
    run(`pagamenti.push({ id: 1, nome: 'Rossi', importo: 100, data: '2027-06-15', lavoro: 1 })`);
    expect(run(`conto('Rossi').dovuto`)).toBe(60);
    run(`lavoroRimuovi(lavori[0])`);
    const k = json(`(k => ({ dovuto: k.dovuto, inPiu: k.inPiu }))(conto('Rossi'))`);
    expect(k).toEqual({ dovuto: 0, inPiu: 40 });   // i 100 € ora coprono l'altro lavoro (60) e 40 restano "in più": i conti tornano
  });
});

// =====================================================================================================
describe('velocità (ambiente finto: solo i conti, non il disegno vero; i tempi a schermo sono nella nota)', () => {
  const riempi = (nL, nC) => run(`(() => {
    lavori.length = 0; pagamenti.length = 0; for (const k of Object.keys(extra)) delete extra[k];
    for (let i = 0; i < ${nL}; i++) {
      const d = new Date(2026, 0, 1 + (i * 37) % 620), fatto = iso(d) < tra(0);
      lavori.push({ id: i, nome: 'Cliente ' + (i % ${nC}), data: iso(d), ora: i % 3 ? '' : '08:00', dove: 'Via Roma ' + (i % ${nC}), cosa: ['Taglio erba', 'Siepe', 'Potatura'][i % 3], fatto, prezzo: 50 + (i % 7) * 10, tipo: 'Privato', durata: 2 });
      if (fatto && i % 4) pagamenti.push({ id: i, nome: 'Cliente ' + (i % ${nC}), importo: 50 + (i % 7) * 10, data: iso(d), lavoro: i });
    }
    for (let c = 0; c < ${nC}; c++) prendiExtra('Cliente ' + c).tel = '333 000' + c;
  })()`);
  const ms = espr => Math.round(run(`(() => { const t = performance.now(); ${espr}; return performance.now() - t; })()`));
  const misura = () => ({ avvisi: ms('calcolaAvvisi()'), giorni: ms('mappaGiorni()'), rossi: ms('pagamentiRossiPerGiorno()'), clienti: ms('clientiConosciuti()'), indietro: ms('rimastiIndietro()') });
  it('a posto: un anno di lavoro (1.000 lavori, 200 clienti): gli avvisi e il mese si contano in fretta', () => {
    riempi(1000, 200);
    const t = misura(); console.log('VELOCITÀ 1.000 lavori / 200 clienti (ms):', JSON.stringify(t));
    expect(run(`calcolaAvvisi().length`)).toBeGreaterThan(0);
    expect(t.avvisi).toBeLessThan(1500);   // largo apposta: qui serve solo a vedere se esplode
  });
  it('misura: cinque anni di lavoro (5.000 lavori, 500 clienti): ogni conto rifà il giro di tutti i lavori per ogni cliente', () => {
    riempi(5000, 500);
    const t = misura(); console.log('VELOCITÀ 5.000 lavori / 500 clienti (ms):', JSON.stringify(t));
    expect(run(`calcolaAvvisi().length`)).toBeGreaterThan(0);
  }, 60000);
  it('CHIUSO (velocità, 1/1): dentro un ridisegno il conto e i dati di ogni cliente si fanno una volta sola, e i risultati sono identici', () => {
    riempi(1500, 150);
    run(`lavori[3].data = lavori[153].data;`);   // due lavori dello stesso cliente nello stesso giorno: vale il primo dell'elenco, come prima
    const fuori = run(`JSON.stringify([clientiConosciuti(), calcolaAvvisi().map(a => [a.chiave, a.titolo, a.sotto, a.giorno]), pagamentiRossiPerGiorno(), lavori.slice(0, 200).map(l => datiCliente(l.nome))])`);
    const dentro = run(`conMemoriaDelRidisegno(() => JSON.stringify([clientiConosciuti(), calcolaAvvisi().map(a => [a.chiave, a.titolo, a.sotto, a.giorno]), pagamentiRossiPerGiorno(), lavori.slice(0, 200).map(l => datiCliente(l.nome))]))`);
    expect(dentro).toBe(fuori);
    // quante volte si rifà il conto: contate
    const volte = espr => run(`(() => { const vero = conto; let n = 0; conto = nome => { n++; return vero(nome); }; try { ${espr}; } finally { conto = vero; } return n; })()`);
    expect(volte('calcolaAvvisi(); calcolaAvvisi(); pagamentiRossiPerGiorno()')).toBeGreaterThan(300);
    expect(volte('conMemoriaDelRidisegno(() => { calcolaAvvisi(); calcolaAvvisi(); pagamentiRossiPerGiorno(); })')).toBe(150);
    // la memoria vale solo dentro il ridisegno: finito quello, un dato cambiato si vede subito
    expect(run(`_memoRid`)).toBe(null);
    const prima = run(`conto('Cliente 1').dovuto`);
    run(`conMemoriaDelRidisegno(() => contoDelRidisegno('Cliente 1')); lavori.push({ id: 99999, nome: 'Cliente 1', data: tra(-1), fatto: true, prezzo: 77, cosa: 'In più' })`);
    expect(run(`contoDelRidisegno('Cliente 1').dovuto`)).toBe(prima + 77);
    expect(run(`datiCliente('Cliente 1').nome`)).toBe('Cliente 1');
    // anche se un disegno si rompe a metà, la memoria si chiude
    expect(() => run(`conMemoriaDelRidisegno(() => { throw new Error('rotto'); })`)).toThrow(/rotto/);
    expect(run(`_memoRid`)).toBe(null);
    expect(run(`tutto.toString()`)).toContain('conMemoriaDelRidisegno(');
  }, 60000);
  // CHIUSO (1/1, ultimi): la stessa memoria usata anche dall'elenco Clienti, dai soldi fermi dei Conti e dai giorni di pagamento.
  it('CHIUSO (velocità): Clienti, soldi fermi e giorni di pagamento usano il conto già fatto nel ridisegno, con gli stessi risultati', () => {
    riempi(1500, 150);
    const cosa = `JSON.stringify([soldiFermi(), giorniDiPagamento(), clientiConosciuti().map(c => conto(c.nome))])`;
    const fuori = run(cosa), dentro = run(`conMemoriaDelRidisegno(() => ${cosa.replace('conto(c.nome)', 'contoDelRidisegno(c.nome)')})`);
    expect(dentro).toBe(fuori);
    const volte = espr => run(`(() => { const vero = conto; let n = 0; conto = nome => { n++; return vero(nome); }; try { ${espr}; } finally { conto = vero; } return n; })()`);
    expect(volte('soldiFermi(); giorniDiPagamento()')).toBe(300);
    expect(volte('conMemoriaDelRidisegno(() => { calcolaAvvisi(); soldiFermi(); giorniDiPagamento(); })')).toBe(150);
    // alla fine di un ridisegno vero, ogni conto tenuto in memoria è ancora quello giusto (i disegni non cambiano i dati)
    const uguali = run(`(() => { const vero = disegnaClienti; let ok = null; disegnaClienti = () => { vero(); ok = [..._memoRid.conti].every(([n, k]) => JSON.stringify(k) === JSON.stringify(conto(n))) && _memoRid.conti.size; };
      try { tutto(); } finally { disegnaClienti = vero; } return ok; })()`);
    expect(uguali).toBe(150);
    for (const f of ['07-clienti.js', '20-conti-calcoli.js', 'logica/01-soldi-e-conti.js']) expect(fs.readFileSync('public/js/' + f, 'utf8')).toContain('contoDelRidisegno');
  }, 60000);
});
