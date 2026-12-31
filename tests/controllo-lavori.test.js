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
  it('BUCO: "Ogni anno" su un lavoro di domani (o più avanti) non mette NESSUNA copia in calendario, e non lo dice', () => {
    // Giusto: una copia fra un anno (il foglio promette "prossima il 16 giu" e "Lo segno nel calendario per i prossimi 12 mesi").
    // Oggi: generaSerie si ferma a oggi + 365 giorni, e un lavoro di domani + 1 anno cade un giorno dopo.
    imposta([lav({ data: '2027-06-16' })]);
    expect(run(`iso(volta('2027-06-16', 'anno', 1))`)).toBe('2028-06-16');   // quello che il foglio promette
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(0);
    expect(run(`lavori.length`)).toBe(1);
  });
  it('BUCO: "Ogni anno" su un lavoro di OGGI: nessuna copia se in mezzo c’è il 29 febbraio (2028) o se cade di domenica', () => {
    // 15/06/2027 + 1 anno = 15/06/2028 = oggi + 366 giorni (in mezzo c'è il 29/02/2028) → fuori di un giorno
    imposta([lav({ data: '2027-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(0);
    // senza anno bisestile in mezzo funziona: 15/06/2025 → 15/06/2026 (lunedì)
    ora('2025-06-15'); imposta([lav({ data: '2025-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(1);
    // ma se fra un anno è domenica passa al lunedì, cioè oggi + 366: di nuovo niente (14/06/2025 → dom 14/06/2026)
    ora('2025-06-14'); imposta([lav({ data: '2025-06-14' })]);
    expect(run(`daIso('2026-06-14').getDay()`)).toBe(0);
    expect(run(`generaSerie(lavori[0], 'anno', '')`)).toBe(0);
  });
  it('BUCO: "Ogni settimana" fino a un giorno lontano (Altro giorno…) si ferma dopo 59 volte, senza dirlo', () => {
    // Giusto: copie fino al giorno scelto (15/06/2029 = 104 settimane), o un avviso che più di un anno non si può.
    imposta([lav({ data: '2027-06-15' })]);
    expect(run(`generaSerie(lavori[0], 'sett', '2029-06-15')`)).toBe(59);
    expect(run(`lavori.map(l => l.data).sort().pop()`)).toBe('2028-08-01');   // l'ultima: più di 10 mesi prima del giorno scelto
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
  it('BUCO: rifare la serie cancella in silenzio anche la volta già iniziata (con le ore segnate) e quelle rimaste indietro', () => {
    // Giusto: una copia con ore già fatte (o di un giorno passato) non si butta via senza dirlo.
    imposta([lav({ id: 1, cosa: 'Taglio erba' }),
      lav({ id: 2, cosa: 'Taglio erba', ripetuto: true, data: '2027-06-14', sessioni: [{ data: '2027-06-14', ore: 3 }], cronoOre: 3, oreVere: 3 })]);
    run(`togliRipetuti('Rossi', 'Taglio erba')`);
    expect(lavoro(2)).toBeNull();   // sparito con le sue 3 ore
  });
});

// =====================================================================================================
describe('cronometro', () => {
  const accendi = (id, giorno, hhmm) => { ora(giorno, hhmm); run(`avviaCronometro(null, null, true, lavori.find(l => l.id === ${id}))`); };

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
  it('BUCO: "Sto ancora lavorando" su un cronometro partito un altro giorno: la domanda torna al controllo dopo (30 secondi)', () => {
    // Giusto: detto "sto ancora lavorando", non richiederlo subito (es. chi lavora oltre la mezzanotte, o l'ha riacceso apposta).
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '22:00');
    ora('2027-06-15', '00:10'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(true);
    run(`cronometro.chiedi = false; cronometro.ultimoAccesso = Date.now();`);   // quello che fa il tasto "Sto ancora lavorando"
    ora('2027-06-15', '00:11'); run(`controllaCronometro()`);
    expect(run(`cronometro.chiedi`)).toBe(true);
  });
  it('BUCO: lavoro oltre la mezzanotte: "A che ora hai finito?" non accetta un’ora dopo le 24 (resta solo "Continua oggi")', () => {
    // Giusto: 22:00 → 01:00 sono 3 ore. Oggi l'ora scelta vale solo nel giorno di partenza: "01:00" viene prima delle 22:00.
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '22:00');
    ora('2027-06-15', '01:05'); run(`controllaCronometro()`);
    const codice = fs.readFileSync('public/js/09c-cronometro.js', 'utf8');
    expect(codice).toContain("const d = new Date(c.inizio); d.setHours(h || 0, m || 0, 0, 0);");   // l'ora scelta, sempre nel giorno di partenza
    const fino = run(`(() => { const d = new Date(cronometro.inizio); d.setHours(1, 0, 0, 0); return d.getTime(); })()`);
    expect(fino > run(`cronometro.inizio`)).toBe(false);   // → "Scegli un'ora dopo le 22:00"
  });
  it('BUCO: eliminare il lavoro col cronometro acceso lascia il cronometro acceso su un lavoro che non c’è più', () => {
    // Giusto: eliminando il lavoro il cronometro si ferma (e Annulla lo rimette).
    imposta([lav({ id: 1 })]);
    accendi(1, '2027-06-15', '08:00');
    run(`eliminaLavoroConAnnulla(lavori[0])`);
    expect(run(`lavori.length`)).toBe(0);
    expect(run(`!!cronometro`)).toBe(true);
    ora('2027-06-16', '08:00'); run(`controllaCronometro()`);
    expect(run(`htmlCronometro()`)).toContain('Rossi: il cronometro è ancora acceso');   // il giorno dopo chiede di un lavoro eliminato
    expect(run(`calcolaAvvisi().some(a => a.gruppo === 'Cronometro')`)).toBe(true);
  });
  it('BUCO: ore corrette a mano il primo giorno, poi il cronometro il secondo: la correzione sparisce', () => {
    // Giorno 1: cronometro 3 h, corrette a mano a 5 h. Giorno 2: cronometro 2 h. Giusto: 7 h (5 + 2). Oggi: 5 h (3 + 2).
    imposta([lav({ id: 1, data: '2027-06-14' })]);
    accendi(1, '2027-06-14', '08:00'); ora('2027-06-14', '11:00'); run(`fermaCronometro('stacco', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(3);
    run(`lavoroAggiorna(lavori[0], { oreVere: 5 })`);   // "Ore fatte" scritte a mano nella scheda del lavoro
    accendi(1, '2027-06-15', '08:00'); ora('2027-06-15', '10:00'); run(`fermaCronometro('fine', Date.now(), true)`);
    expect(lavoro(1).oreVere).toBe(5);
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
describe('note e promemoria', () => {
  it('BUCO: un promemoria che ha per titolo il nome di un cliente diventa un LAVORO di quel cliente', () => {
    // Giusto: resta un promemoria. Oggi normalizzaPromemoria (gira a ogni ridisegno) lo "ripara" in lavoro:
    // compare tra i lavori del cliente, senza prezzo, col tasto Fatto e, passato il giorno, tra i "Lavori da segnare".
    imposta([lav({ id: 1, nome: 'Rossi', fatto: true })]);
    run(`prendiExtra('Rossi').tel = '333 1234567'`);
    // come salvaNuovaNota (Nuova nota › Giorno) con titolo "Rossi" e testo "portare la fattura"
    run(`lavoroAggiungi({ id: 2, nome: 'Rossi', data: '2027-06-14', fatto: false, prezzo: null, dove: '', tipo: TIPI[0], durata: 0.5, cosa: 'portare la fattura', memo: true })`);
    run(`normalizzaPromemoria()`);
    expect(lavoro(2).memo).toBeUndefined();
    expect(json(`rimastiIndietro().map(l => l.id)`)).toEqual([2]);
    expect(run(`calcolaAvvisi().find(a => a.chiave === 'sosp:2').sotto`)).toContain('portare la fattura · non segnato come fatto');
  });
  it('BUCO: "ricordami Rossi venerdì" detto a Parla: nasce un lavoro di Rossi, non un promemoria', () => {
    imposta([lav({ id: 1, nome: 'Rossi', fatto: true })]);
    run(`fraseRicordami('ricordami Rossi venerdì')`);
    const m = json(`lavori.find(l => l.id !== 1)`);
    expect(m.nome).toBe('Rossi'); expect(m.data).toBe('2027-06-18');
    expect(m.memo).toBeUndefined();   // tutto() l'ha già trasformato
    expect(run(`noteRapide.filter(notaVisibile).length`)).toBe(0);   // e la nota collegata sparisce dalle Note (il promemoria "non c'è più")
  });
  it('BUCO: la nota di un giorno prende il numero con una regola sua: riusa il numero dell’ultimo lavoro eliminato', () => {
    // Giusto: nuovoIdLavoro(), come tutti gli altri (dal 30/12 "il numero di un lavoro non torna indietro").
    const codice = fs.readFileSync('public/js/04-nuove-spese-note-pagamenti.js', 'utf8');
    expect(codice).toContain("const id = Math.max(-1, ...lavori.map(l => +l.id || 0)) + 1;");
    imposta([lav({ id: 1 })]);
    const dato = run(`nuovoIdLavoro()`); run(`lavoroAggiungi({ id: ${dato}, nome: 'Bianchi', data: '2027-06-15', fatto: true, prezzo: 50 })`);
    run(`lavoroRimuovi(lavori[1])`);
    expect(run(`Math.max(-1, ...lavori.map(l => +l.id || 0)) + 1`)).toBeLessThanOrEqual(dato);   // il numero di Bianchi torna in giro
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
  it('BUCO: la vista "Anno" scelta nelle Impostazioni non resta: riaprendo l’app torna "Mensile" (le altre viste restano)', () => {
    // Giusto: come le altre viste (HANDOFF: "Chi l'aveva già scelta la tiene"). A schermo: scelta Anno, chiusa e riaperta → "mensile"; con Agenda → "agenda".
    expect(fs.readFileSync('public/js/05-salvataggio.js', 'utf8')).toContain("if (TEMPLATE_CAL[s.vistaCalendario] && s.vistaCalendario !== 'anno') templateCalendario = s.vistaCalendario;");
    expect(run(`!!TEMPLATE_CAL.anno`)).toBe(true);
  });
  it('BUCO: vista Rotella: ogni ridisegno riporta a oggi (frecce del mese senza effetto; aperto e chiuso un giorno si perde il posto)', () => {
    // Giusto: la Rotella resta sul giorno che stavi guardando, e le frecce cambiano mese (o non ci sono).
    // A schermo (Playwright, 30/12/2027): scorso al 2 gennaio, aperto e chiuso il foglio del giorno → "Giovedì 30 dicembre"; freccia "mese dopo" → resta "Dicembre 2027".
    const codice = fs.readFileSync('public/js/02-calendario-e-home.js', 'utf8');
    expect(codice).toContain("const centra = () => { scelto = tra(0); _rotScrolla(scelto, false); _rotScala(); _rotAggiorna(); };");
    expect(codice).toContain("if (strip.clientWidth) { scelto = tra(0); _rotScrolla(scelto, false); }");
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
  it('BUCO: "Sposta" nel foglio di un giorno vuoto mette tra i lavori "Da programmare" un cantiere che è in corso (oggi è il suo giorno 2 di 3)', () => {
    // Giusto: un lavoro di più giorni che finisce domani non è "da programmare" (per gli Avvisi infatti non è rimasto indietro).
    imposta([lav({ id: 1, data: '2027-06-14', date: ['2027-06-14', '2027-06-15', '2027-06-16'], durata: 24 })]);
    expect(run(`rimastiIndietro().length`)).toBe(0);
    const codice = fs.readFileSync('public/js/02-calendario-e-home.js', 'utf8');
    expect(codice).toContain("const senzaFuturo = lavori.filter(l => !l.fatto && !l.iniziale && l.data < oggi);");
    expect(run(`lavori.filter(l => !l.fatto && !l.iniziale && l.data < tra(0)).length`)).toBe(1);
    // e "Metti qui" lo sposta tutto: i giorni già lavorati se ne vanno dal calendario
    run(`spostaLavoro(lavori[0], '2027-06-21')`);
    expect(lavoro(1).date).toEqual(['2027-06-21', '2027-06-22', '2027-06-23']);
  });
  it('a posto: lavori rimasti indietro: conta l’ultimo giorno del lavoro, non il primo; i debiti di prima dell’app no', () => {
    imposta([lav({ id: 1, data: '2027-06-14' }), lav({ id: 2, data: '2027-06-14', durata: 16 }), lav({ id: 3, data: '2027-06-10', iniziale: true }), lav({ id: 4, data: '2027-06-15' }), lav({ id: 5, data: '2027-06-01', fatto: true })]);
    expect(json(`rimastiIndietro().map(l => l.id)`)).toEqual([1]);
    expect(json(`calcolaAvvisi().filter(a => a.gruppo === 'Lavori da segnare').map(a => a.chiave)`)).toEqual(['sosp:1']);
  });
});

// =====================================================================================================
describe('nuovo lavoro, prezzo, Fatto', () => {
  it('BUCO: calendario pieno per tre mesi (clienti fissi tutti i giorni, o un cantiere lungo): "+ › Nuovo lavoro" non si apre, esce "Qualcosa non è andato"', () => {
    // Giusto: il foglio si apre lo stesso (su oggi o sul primo giorno di lavoro), anche se nessun giorno è libero.
    // Oggi: giorniMigliori() è vuoto, "quando" resta senza giorno e disegnaQuando si rompe. (Dal foglio di un giorno, col giorno già scelto, si apre.)
    imposta([lav({ id: 1, data: '2027-06-15', durata: 8 * 120, cosa: 'Cantiere' })]);   // 120 giornate di lavoro di fila
    expect(json(`giorniMigliori()`)).toEqual([]);
    expect(() => run(`apriFoglio()`)).toThrow(/split/);
    expect(() => run(`apriFoglio('2027-06-15')`)).not.toThrow();
    run(`$('foglio').hidden = true`);
  });
  it('BUCO: ▶ toccato sul lavoro di domani lo porta a oggi senza dirlo (il messaggio "portato a oggi" c’è, ma dal tasto è spento)', () => {
    // Giusto: dirlo ("Bianchi: portato a oggi, era domani") o chiedere, come fa Fatto su un lavoro di domani.
    imposta([lav({ id: 1, nome: 'Bianchi', data: '2027-06-16' })]);
    const detto = run(`_cronoDaTocco = true; avviaCronometro('Bianchi', '', false, lavori[0])`); run(`_cronoDaTocco = false`);
    expect(lavoro(1).data).toBe('2027-06-15');
    expect(detto).toContain('portato a oggi (era domani)');   // il testo esiste…
    expect(fs.readFileSync('public/js/09c-cronometro.js', 'utf8')).toContain("if (!silenzioso && !_cronoDaTocco) avvisa(t);");   // …ma dal tasto non si mostra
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
    // Quante volte un solo ridisegno (tutto) rifà questi conti: è il motivo dei 2 secondi a schermo
    const codice = fs.readFileSync('public/js/02-calendario-e-home.js', 'utf8');
    expect(codice).toContain("function tutto() { normalizzaPromemoria(); if (typeof disegnaAvvisiHome === 'function') disegnaAvvisiHome(); disegnaTestata(); disegnaCalendario(); disegnaAgenda();");
    expect(run(`calcolaAvvisi().length`)).toBeGreaterThan(0);
  }, 60000);
});
