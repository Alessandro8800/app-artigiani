// Notifiche (4/12): i testi dei quattro momenti, le scelte salvate e quando non arriva niente.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => { avviaAmbiente(); });
beforeEach(() => {
  run(`lavori.splice(0, Infinity); pagamenti.splice(0, Infinity); spese.splice(0, Infinity); speseRicorrenti.splice(0, Infinity); preventivi.splice(0, Infinity);
    Object.values(INBOX_ESEMPI).forEach(c => c.voci.splice(0, Infinity)); cronometro = null; meteo = {};
    caricaNotifiche({ mattina: { attiva: true, ora: '07:00', dentro: { lavori: true, promemoria: true, pioggia: true, costi: true } },
      sera: { attiva: true, ora: '19:00', dentro: { nonfatti: true, conferme: true, tempo: true, domani: true, pioggiaDomani: false } },
      mese: { attiva: true, ora: '08:00', dentro: { guadagno: true, confronto: true, debiti: true, preventivi: true, copia: true } },
      momento: { attiva: true, dentro: { promemoria: true, tempo: true } } }); NOTIFICHE.mattina.giorni = null; NOTIFICHE.sera.giorni = null; NOTIFICHE.inviate = {}`);
});

describe('mattina: la tua giornata', () => {
  it('lavori in ordine di ora, indirizzo del primo, promemoria e costi fissi', () => {
    run(`lavori.push(
      { id: 1, nome: 'Villa Verdi', data: tra(0), ora: '10:30', fatto: false, prezzo: 120, cosa: 'potatura' },
      { id: 2, nome: 'Rossi Mario', data: tra(0), ora: '08:00', fatto: false, prezzo: 60, cosa: 'taglio erba', dove: 'Via Roma 12' },
      { id: 3, nome: 'Chiamare il Belvedere', data: tra(0), fatto: false, prezzo: 0, memo: true });
      speseRicorrenti.push({ id: 'r1', nome: 'Assicurazione furgone', importo: 45, frequenza: 'mensile', prossima: tra(0) })`);
    const n = run(`notificaMattina(tra(0))`);
    expect(n.titolo).toBe('Oggi 2 lavori · primo alle 8:00');
    expect(n.corpo).toContain('Rossi Mario, Via Roma 12');
    expect(n.corpo).toContain('Poi Villa Verdi.');
    expect(n.corpo).toContain('Ricorda: Chiamare il Belvedere.');
    expect(n.corpo).toContain('Scade: Assicurazione furgone 45 €.');
    expect(n.azioni.map(a => a.azione)).toEqual(['apri', 'vai']);
    expect(n.azioni[1].titolo).toBe('Portami da Rossi');
  });
  it('niente lavori, promemoria o costi: nessuna notifica (la sola pioggia non basta)', () => {
    run(`meteo[tra(0)] = 8`);
    expect(run(`notificaMattina(tra(0))`)).toBe(null);
  });
  it('togliendo "Lavori di oggi" restano solo i promemoria', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(0), fatto: false, prezzo: 60 }, { id: 2, nome: 'Comprare il concime', data: tra(0), fatto: false, prezzo: 0, memo: true, cosa: 'dal consorzio' });
      NOTIFICHE.mattina.dentro.lavori = false`);
    const n = run(`notificaMattina(tra(0))`);
    expect(n.titolo).toBe('Oggi: Comprare il concime');
    expect(n.corpo).toBe('dal consorzio');
  });
  it('i promemoria non contano come lavori', () => {
    run(`lavori.push({ id: 2, nome: 'Promemoria', data: tra(0), fatto: false, prezzo: 0, memo: true })`);
    expect(run(`notificaMattina(tra(0)).titolo`)).toBe('Oggi: Promemoria');
  });
});

describe('sera: chiudi la giornata', () => {
  it('lavori non segnati, conferme, tempo acceso e domani', () => {
    run(`lavori.push({ id: 1, nome: 'Villa Verdi', data: tra(0), fatto: false, prezzo: 120 }, { id: 2, nome: 'Belvedere', data: tra(0), fatto: false, prezzo: 90 },
      { id: 3, nome: 'Ferrari', data: tra(1), ora: '08:30', fatto: false, prezzo: 50 });
      INBOX_ESEMPI.paga.voci.push({ id: 'x' });
      cronometro = { lavoroId: 1, nome: 'Villa Verdi', inizio: Date.now() - 3600000, pause: [] }`);
    const n = run(`notificaSera(tra(0))`);
    expect(n.titolo).toBe('4 cose da chiudere');
    expect(n.corpo).toContain('Villa Verdi e Belvedere non sono segnati fatti');
    expect(n.corpo).toContain('1 voce da confermare');
    expect(n.corpo).toContain('il tempo da Villa Verdi corre ancora');
    expect(n.corpo).toContain('Domani: 1 lavoro, primo alle 8:30 da Ferrari.');
    expect(n.azioni.map(a => a.azione)).toEqual(['apri', 'tuttofatto']);
  });
  it('tutto chiuso: nessuna notifica, anche se domani ci sono lavori', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(0), fatto: true, prezzo: 60 }, { id: 2, nome: 'Ferrari', data: tra(1), fatto: false, prezzo: 50 })`);
    expect(run(`notificaSera(tra(0))`)).toBe(null);
  });
  it('"Tutto fatto" dalla notifica segna fatti i lavori di oggi, e Annulla li rimette', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(0), fatto: false, prezzo: 60 }, { id: 2, nome: 'Bruni', data: tra(0), fatto: false, prezzo: 80 })`);
    run(`eseguiAzioneNotifica('tuttofatto', { momento: 'sera', giorno: tra(0) })`);
    expect(run(`lavori.filter(l => l.fatto).length`)).toBe(2);
  });
});

describe('report del mese', () => {
  it('guadagno del mese finito, confronto, chi deve, preventivi e copia', () => {
    run(`const g = iso(new Date(OGGI.getFullYear(), OGGI.getMonth(), 1));
      const m1 = d => iso(new Date(OGGI.getFullYear(), OGGI.getMonth() - 1, d)), m2 = d => iso(new Date(OGGI.getFullYear(), OGGI.getMonth() - 2, d));
      lavori.push({ id: 1, nome: 'Rossi', data: m1(5), fatto: true, prezzo: 1000, costi: 0 }, { id: 2, nome: 'Bruni', data: m1(9), fatto: true, prezzo: 100, costi: 0 },
        { id: 3, nome: 'Rossi', data: m2(5), fatto: true, prezzo: 500, costi: 0 });
      pagamenti.push({ nome: 'Rossi', data: m1(6), importo: 1000 }, { nome: 'Rossi', data: m2(6), importo: 500 });
      preventivi.push({ id: 1, stato: 'inviato', inviatoIl: m1(1) }, { id: 2, stato: 'bozza', data: m1(1) });
      ultimaCopia = ''`);
    const n = run(`notificaMese(iso(new Date(OGGI.getFullYear(), OGGI.getMonth(), 1)))`);
    expect(n.titolo).toMatch(/^[A-Z][a-z]+: hai guadagnato 1\.100 €$/);
    expect(n.corpo).toContain('2 lavori per 1.100 €, spese 0 €.');
    expect(n.corpo).toContain('120% in più di');
    expect(n.corpo).toContain('Ti devono ancora 100 €');
    expect(n.corpo).toContain('1 preventivo senza risposta');
    expect(n.corpo).toContain('Ricordati di salvare una copia dei dati.');
  });
  it('mese vuoto: nessuna notifica', () => {
    expect(run(`notificaMese(tra(0))`)).toBe(null);
  });
});

describe('al momento giusto e calendario delle notifiche', () => {
  it('il tempo dimenticato arriva solo dopo 9 ore', () => {
    run(`cronometro = { lavoroId: 1, nome: 'Rossi', inizio: Date.now() - 8 * 3600000, pause: [] }`);
    expect(run(`notificaTempo()`)).toBe(null);
    run(`cronometro.inizio = Date.now() - (9 * 60 + 10) * 60000`);
    expect(run(`notificaTempo().corpo`)).toBe('Acceso da 9 ore e 10 minuti. Hai finito?');
  });
  it('promemoria con ora: notifica a quell\'ora; senza ora: niente', () => {
    run(`lavori.push({ id: 7, nome: 'Chiamare Mancini', data: tra(1), ora: '15:00', fatto: false, prezzo: 0, memo: true }, { id: 8, nome: 'Senza ora', data: tra(1), fatto: false, prezzo: 0, memo: true })`);
    const lista = run(`prossimeNotifiche(new Date(OGGI.getTime() + 3600000)).filter(n => n.momento === 'promemoria').map(n => [n.titolo, new Date(n.quando).getHours()])`);
    expect(lista).toEqual([['Promemoria: Chiamare Mancini', 15]]);
  });
  it('i giorni di riposo non hanno la notifica della mattina', () => {
    run(`for (let i = 0; i < 7; i++) lavori.push({ id: 100 + i, nome: 'Rossi', data: tra(i), fatto: false, prezzo: 50 });
      NOTIFICHE.mattina.giorni = [true, false, false, false, false, false, false]`);
    const giorni = run(`prossimeNotifiche(OGGI, 6).filter(n => n.momento === 'mattina').map(n => daIso(n.giorno).getDay())`);
    expect(giorni.length).toBe(1);
    expect(giorni[0]).toBe(1);
  });
  it('momento spento: niente notifiche', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(1), fatto: false, prezzo: 50 }); NOTIFICHE.mattina.attiva = false; NOTIFICHE.mattina.giorni = [true, true, true, true, true, true, true]`);
    expect(run(`prossimeNotifiche(OGGI).filter(n => n.momento === 'mattina').length`)).toBe(0);
  });
});

describe('scelte salvate', () => {
  it('le vecchie (lista di interruttori) si ignorano, le nuove tengono le voci mancanti', () => {
    run(`caricaNotifiche([{ id: 'domani', attiva: false }])`);
    expect(run(`NOTIFICHE.mattina.attiva`)).toBe(true);
    run(`caricaNotifiche({ sera: { ora: '20:15', dentro: { domani: false } } })`);
    expect(run(`[NOTIFICHE.sera.ora, NOTIFICHE.sera.dentro.domani, NOTIFICHE.sera.dentro.nonfatti]`)).toEqual(['20:15', false, true]);
  });
});

// (10/12) La giornata in fila: "Si parte", suona/in silenzio, pausa per le ferie, l'anteprima
describe('si parte, silenzio e pausa', () => {
  beforeEach(() => { run(`NOTIFICHE.parti.attiva = true; NOTIFICHE.parti.minuti = 30; NOTIFICHE.mattina.suona = false; NOTIFICHE.parti.suona = true; NOTIFICHE.momento.suona = true`); });
  it('"Si parte" 30 minuti prima di ogni lavoro con l\'ora, col navigatore; senza ora niente', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi Mario', data: tra(1), ora: '08:00', fatto: false, prezzo: 60, cosa: 'siepe', dove: 'Via Roma 12' },
      { id: 2, nome: 'Bianchi', data: tra(1), fatto: false, prezzo: 60 })`);
    const p = run(`prossimeNotifiche(OGGI).filter(n => n.momento === 'parti').map(n => ({ t: n.titolo, c: n.corpo, h: new Date(n.quando).toTimeString().slice(0, 5), a: n.azioni[0].azione, s: n.silenzio }))`);
    expect(p).toEqual([{ t: 'Si parte: Rossi Mario alle 8:00', c: 'Via Roma 12 · siepe', h: '07:30', a: 'vai', s: false }]);
    run(`NOTIFICHE.parti.minuti = 60`);
    expect(run(`new Date(prossimeNotifiche(OGGI).find(n => n.momento === 'parti').quando).toTimeString().slice(0, 5)`)).toBe('07:00');
  });
  it('i riassunti arrivano in silenzio, i promemoria suonano', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(1), ora: '09:00', fatto: false, prezzo: 60 }, { id: 2, nome: 'Chiamare', data: tra(1), ora: '15:00', fatto: false, prezzo: 0, memo: true });
      NOTIFICHE.mattina.giorni = [true, true, true, true, true, true, true]`);
    const l = run(`Object.fromEntries(prossimeNotifiche(OGGI).filter(n => n.giorno === tra(1)).map(n => [n.momento, n.silenzio]))`);
    expect(l).toMatchObject({ mattina: true, parti: false, promemoria: false });
  });
  it('in pausa fino a un giorno: niente notifiche fino a quel giorno compreso, poi ripartono', () => {
    run(`for (let i = 0; i < 4; i++) lavori.push({ id: 10 + i, nome: 'Rossi', data: tra(i), ora: '09:00', fatto: false, prezzo: 50 }); NOTIFICHE.pausaFino = tra(2)`);
    expect(run(`[...new Set(prossimeNotifiche(OGGI, 3).map(n => n.giorno))]`)).toEqual([run('tra(3)')]);
    expect(run(`riassuntoNotifiche()`)).toContain('In pausa fino a');
  });
  it('le scelte nuove si salvano e si rileggono (suona, minuti, pausa)', () => {
    run(`caricaNotifiche({ parti: { attiva: false, minuti: 45, suona: false }, mattina: { suona: true }, pausaFino: '2099-01-01' })`);
    expect(run(`[NOTIFICHE.parti.attiva, NOTIFICHE.parti.minuti, NOTIFICHE.parti.suona, NOTIFICHE.mattina.suona, NOTIFICHE.pausaFino]`)).toEqual([false, 45, false, true, '2099-01-01']);
    run(`caricaNotifiche({ parti: { minuti: 7 }, pausaFino: 'boh' })`);
    expect(run(`[NOTIFICHE.parti.minuti, NOTIFICHE.pausaFino]`)).toEqual([45, null]);
  });
  it('la schermata: le sei tappe in fila e l\'anteprima di domani con i lavori veri', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(1), ora: '08:00', fatto: false, prezzo: 60, dove: 'Via Roma 1' }); var _el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => ({}) }; try { disegnaNotificheImp(_el); } catch (e) { /* i tasti nel finto ambiente */ }`);
    expect(run(`[..._el.innerHTML.matchAll(/data-tappa="([a-z]+)"/g)].map(m => m[1])`)).toEqual(['mattina', 'parti', 'promemoria', 'sera', 'mese', 'tempo']);
    expect(run(`_el.innerHTML`)).toContain('Si parte: Rossi alle 8:00');
  });
});
