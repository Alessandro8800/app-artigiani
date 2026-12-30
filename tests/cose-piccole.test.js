// (30/12) Il blocco delle "cose piccole" dopo il trasloco: casi rari nei conti e nei dati (HANDOFF, "Cose piccole rimaste").
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'fs';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(avviaAmbiente);
const lav = (campi) => ({ id: 1, nome: 'Rossi', data: '2026-11-10', ora: '', dove: '', cosa: 'Taglio erba', fatto: true, prezzo: 100, memo: '', tipo: 'Privato', durata: 2, ...campi });
const imposta = (l = []) => run(`lavori.length = 0; lavori.push(...${JSON.stringify(l)}); pagamenti.length = 0; spese.length = 0; speseRicorrenti.length = 0;`);
beforeEach(() => imposta());

describe('"ogni mese" dal 31', () => {
  it('uno al mese, sempre: va all’ultimo giorno e non salta nel mese dopo', () => {
    const date = run(`[1, 2, 3, 4, 5, 6].map(k => iso(volta('2026-10-31', 'mese', k)))`);
    // il 31 gennaio e il 28 febbraio 2027 sono domeniche: restano nel loro mese (sabato), prima finivano al 1° del mese dopo
    expect(date).toEqual(['2026-11-30', '2026-12-31', '2027-01-30', '2027-02-27', '2027-03-31', '2027-04-30']);
    expect(new Set(date.map(d => d.slice(0, 7))).size).toBe(6);
  });
  it('le altre ripetizioni di domenica passano ancora al lunedì', () => {
    expect(run(`iso(volta('2027-01-24', 'sett', 1))`)).toBe('2027-02-01');   // domenica 31 gennaio → lunedì
    expect(run(`iso(volta('2026-12-10', 'mese', 1))`)).toBe('2027-01-11');   // domenica 10 gennaio → lunedì 11, stesso mese
  });
});

describe('conti: casi rari', () => {
  it('"paga a…" dice il mese vero della scadenza', () => {
    expect(run(`etichettaRitardo({ scadenza: new Date(2027, 2, 31), giorni: 0 }).testo`)).toBe('paga a marzo');
    expect(run(`etichettaRitardo({ scadenza: new Date(2027, 5, 30), giorni: 0 }).testo`)).toBe('paga a giugno');
  });
  it('ore corrette a mano dopo il cronometro: nei Conti un numero solo', () => {
    imposta([lav({ oreVere: 5, cronoOre: 3, sessioni: [{ data: '2026-11-10', ore: 2 }, { data: '2026-11-11', ore: 1 }] })]);
    const k = run(`contiDi('2026-11-01', '2026-11-30')`);
    expect(k.ore).toBe(5); expect(k.oreFatti).toBe(5);
    expect(run(`contiDi('2026-11-10', '2026-11-10').ore`)).toBeCloseTo(3.33, 1);   // la giornata da 2 ore pesa i suoi due terzi
  });
  it('ore del cronometro non toccate: restano quelle', () => {
    imposta([lav({ oreVere: 3, cronoOre: 3, sessioni: [{ data: '2026-11-10', ore: 2 }, { data: '2026-11-11', ore: 1 }] })]);
    expect(run(`contiDi('2026-11-01', '2026-11-30').ore`)).toBe(3);
  });
  it('forfettario senza incassi nell’anno: la percentuale delle tasse c’è lo stesso', () => {
    run(`datiAttivita.fisco = { regime: 'forfettario', nuovo: false, coeff: 67 }`);
    const T = run(`tasseAnno(2031)`);
    expect(T.inc).toBe(0); expect(T.percTasse).toBe(10); expect(T.perc).toBe(10);
    run(`datiAttivita.fisco = { regime: 'ordinario' }`);
    expect(run(`tasseAnno(2031).percTasse`)).toBe(null);
    run(`delete datiAttivita.fisco`);
  });
  it('Piano del mese: l’acconto già preso non conta due volte', () => {
    const giorno = run(`tra(0).slice(0, 8) + '28' >= tra(0) ? tra(0) : tra(0)`);
    imposta([lav({ id: 7, data: giorno, fatto: false, prezzo: 1000 })]);
    run(`pagamenti.push({ id: 1, nome: 'Rossi', importo: 300, data: tra(0), lavoro: 7 })`);
    const C = run(`contiPiano(chiaveMese(tra(0)))`);
    expect(C.lavoriEuro).toBe(700);
  });
  it('il numero di un lavoro non torna indietro', () => {
    const a = run(`nuovoIdLavoro()`), b = run(`nuovoIdLavoro()`);
    expect(b).toBeGreaterThan(a);
    expect(fs.readFileSync('public/js/08-lavori-e-conti.js', 'utf8')).toContain("localStorage.setItem('ultimo-id-lavoro'");
  });
  it('le scritte dicono il vero', () => {
    expect(fs.readFileSync('public/js/13-notifiche.js', 'utf8')).toContain('arrotonda(k.speseAtt + k.costi)');
    expect(fs.readFileSync('public/js/21-conti-pagina.js', 'utf8')).not.toContain('li conta da sola');
    expect(fs.readFileSync('public/js/04-nuove-spese-note-pagamenti.js', 'utf8')).not.toContain('deve * 10');
  });
});

describe('piano: orologio portato indietro', () => {
  it('una prova finita non torna attiva', () => {
    // la prova finiva ieri; il telefono ha già visto "oggi"
    run(`_pianoFinto = ''; ACCOUNT = { gettone: 'g-1', email: 'a@b.it', nome: 'A' }; scriviPiano({ di: 'a@b.it', tipo: 'prova', fino: tra(-1), visto: tra(-40) })`);
    expect(run(`pianoAdesso().tipo`)).toBe('finita');
    expect(run(`pianoSalvato().giorno`)).toBe(run(`tra(0)`));
    // orologio indietro di un mese = la fine della prova sembra nel futuro: per l'app è come se "fino" fosse dopo oggi ma prima del giorno già visto
    run(`const p = pianoSalvato(); p.fino = tra(3); p.giorno = tra(10); scriviPiano(p)`);
    expect(run(`pianoAdesso().tipo`)).toBe('finita');
    // la risposta del server rimette tutto a posto
    run(`ricordaPiano({ piano: { tipo: 'pro', fino: tra(3) } })`);
    expect(run(`pianoAdesso().tipo`)).toBe('pro');
    run(`scriviPiano(null); ACCOUNT = null; _pianoFinto = 'pro'`);
  });
});

describe('storico delle Conferme', () => {
  it('ha un tetto di 50 per tipo', () => {
    for (const f of ['public/js/03d-frase-dettata-e-conferme.js', 'public/js/04-nuove-spese-note-pagamenti.js']) {
      const t = fs.readFileSync(f, 'utf8');
      expect(t.split(/STORICO_ESEMPI\[\w+\]\.unshift\(/).length).toBe(t.split('.length = 50;').length);
    }
  });
});

describe('"Segna fatto" dai fogli', () => {
  it('c’è nel foglio del lavoro (fino a domani) e nel foglio del giorno (fino a oggi)', () => {
    const lavoro = fs.readFileSync('public/js/08-lavori-e-conti.js', 'utf8'), casa = fs.readFileSync('public/js/02-calendario-e-home.js', 'utf8');
    expect(lavoro).toContain(`!l.fatto && !l.memo && l.data <= tra(1) ? '<button type="button" class="salva l-segna-fatto" id="l-segna-fatto">Segna fatto</button>'`);
    expect(casa).toContain('class="gp-segna"');
    expect(casa).toContain('_gpGiorno <= tra(0)');
    // la spunta nuova non deve chiamarsi come lo stato "fatto" della riga (gp-fatto): se no la riga fatta si rompe
    expect(fs.readFileSync('public/css/08-ultime-regole.css', 'utf8')).not.toMatch(/^\.gp-fatto \{/m);
  });
});

describe('dati vecchi: cifre scritte come testo', () => {
  it('diventano numeri invece di sparire', () => {
    run(`pagamenti.length = 0; spese.length = 0; pagamenti.push({ id: 1, nome: 'Rossi', importo: '30', data: '2026-11-10' }, { id: 2, nome: 'Rossi', importo: 'boh', data: '2026-11-10' }); spese.push({ id: 1, tipo: 'Altro', importo: '45,50', data: '2026-11-10', modo: 'una' })`);
    run(`riparaDati()`);
    expect(run(`pagamenti.map(p => p.importo)`)).toEqual([30]);
    expect(run(`spese.map(s => s.importo)`)).toEqual([45.5]);
    run(`pagamenti.length = 0; spese.length = 0`);
  });
});

describe('ritocchi del 30/12 pomeriggio', () => {
  it('il pagamento si salva da solo: niente tasto Salva, e una cifra vuota non cancella quella di prima', () => {
    // l'ambiente dei test non ha una pagina vera: qui si guarda il codice; il giro vero e' stato fatto a schermo il 30/12
    const c = fs.readFileSync('public/js/07-clienti.js', 'utf8');
    expect(c).not.toContain('id="pag-salva"');
    expect(c).toContain("$('pag-importo').onchange = applica");
    expect(c).toContain('if (v > 0) p.importo = v;');
  });
  it('Esci ed Elimina account stanno sotto Account, non sotto Assistente vocale', () => {
    const voci = fs.readFileSync('public/js/10-voci-impostazioni.js', 'utf8');
    const account = voci.slice(voci.indexOf("{ id: 'account'"), voci.indexOf("{ id: 'copia'"));
    const assistente = voci.slice(voci.indexOf("{ id: 'chiave-ai'"), voci.indexOf("{ id: 'account'"));
    expect(account).toContain('data-esci'); expect(account).toContain('data-elimina-account');
    expect(assistente).not.toContain('data-esci'); expect(assistente).not.toContain('data-elimina-account');
  });
  it('niente "+" e niente "›" scritti nei tasti: sono icone', () => {
    for (const f of ['03-foglio-lavoro', '08-lavori-e-conti', '21-conti-pagina', '25-piano-mese']) {
      const t = fs.readFileSync(`public/js/${f}.js`, 'utf8').split('\n').filter(r => !r.trim().startsWith('//')).join('\n');
      expect(t).not.toMatch(/>\+ Aggiungi/); expect(t).not.toMatch(/Vedi ›/);
    }
  });
  it('la versione nuova non ricarica mentre si detta o si scrive', () => {
    const pagina = fs.readFileSync('index.html', 'utf8');
    expect(pagina).toMatch(/occupato\(\)\) \{ setTimeout\(ricarica/);
  });
});

describe('Stripe nell’app (30/12)', () => {
  it('il piano ricorda se si paga con carta, e torna dal pagamento senza lasciare ?pagato nell’indirizzo', () => {
    const p = fs.readFileSync('public/js/05e-piano.js', 'utf8');
    expect(p).toContain("stripe: !!d.piano.stripe");
    expect(p).toContain("'/account/paga'");
    expect(p).toMatch(/r\.status !== 503\) return dico/);          // solo "pagamenti non attivi" ricade su WhatsApp
    expect(p).toContain("history.replaceState(null, '', location.pathname)");
    expect(p).not.toMatch(/sk_(live|test)_|whsec_/);                // nessuna chiave nel codice dell'app
  });
  it('nessuna chiave di Stripe nel server né nella sua configurazione', () => {
    for (const f of ['server/src/stripe.js', 'server/src/index.js', 'server/src/account.js', 'server/wrangler.toml'])
      expect(fs.readFileSync(f, 'utf8')).not.toMatch(/sk_(live|test)_[A-Za-z0-9]{8,}|whsec_[A-Za-z0-9]{8,}/);
  });
});
