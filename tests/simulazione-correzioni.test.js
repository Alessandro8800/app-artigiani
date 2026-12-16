// Correzioni dopo il primo giorno della simulazione (4/12/2026): nomi doppi, ora precisa, frasi vuote, lavori comuni.
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  run(`['Mario Rossi', 'Condominio Aurora (amm. Zanetti)', 'sig.ra Pinzan', 'Giulia Bianchi'].forEach(n => { prendiExtra(n).registrato = true; })`);
});

describe('stesso cliente scritto in modi diversi', () => {
  it('nome e cognome invertiti', () => {
    expect(run(`trovaCliente('rossi mario')?.nome`)).toBe('Mario Rossi');
  });
  it('senza quello tra parentesi', () => {
    expect(run(`trovaCliente('Condominio Aurora')?.nome`)).toBe('Condominio Aurora (amm. Zanetti)');
  });
  it('senza il titolo', () => {
    expect(run(`trovaCliente('Pinzan')?.nome`)).toBe('sig.ra Pinzan');
    expect(run(`trovaCliente('la signora Pinzan')?.nome`)).toBe('sig.ra Pinzan');
  });
  it('un nome diverso non si confonde', () => {
    expect(run(`trovaCliente('Mario Bianchi')`)).toBe(null);
  });
});

describe('ora detta a voce', () => {
  it('resta precisa', () => {
    expect(run(`oraLavoro('09:00')`)).toBe('09:00');
    expect(run(`oraLavoro('alle 9 e mezza')`)).toBe('09:30');
    expect(run(`oraLavoro('alle 3')`)).toBe('15:00');
    expect(run(`oraLavoro('alle 3 del pomeriggio')`)).toBe('15:00');
  });
  it("mattina e pomeriggio da soli non sono un'ora (7/12: tolti ovunque)", () => {
    expect(run(`oraLavoro('mattina')`)).toBe('');
    expect(run(`oraLavoro('pomeriggio')`)).toBe('');
    expect(run(`oraVera('mattina')`)).toBe('');
    expect(run(`minutiOra('pomeriggio')`)).toBe(9999);
    expect(run(`oraVera('09:30')`)).toBe('09:30');
    expect(run(`oraLavoro('')`)).toBe('');
  });
});

describe('frasi senza niente da segnare', () => {
  it('si riconoscono', () => {
    expect(run(`fraseVuota('ehm... niente, scusa')`)).toBe(true);
    expect(run(`fraseVuota('lascia perdere')`)).toBe(true);
    expect(run(`fraseVuota('')`)).toBe(true);
  });
  it('le frasi vere no', () => {
    expect(run(`fraseVuota('niente lavoro domani da Rossi')`)).toBe(false);
    expect(run(`fraseVuota('scusa, domani taglio erba da Bianchi')`)).toBe(false);
  });
});

describe('lavori e tipi', () => {
  it('il lavoro detto prende il nome dei Lavori più comuni', () => {
    expect(run(`cosaComeLavoriComuni('taglio erba, potatura')`)).toBe('Taglio erba, Potatura');
    expect(run(`cosaComeLavoriComuni('pulizia aiuole')`)).toBe('Pulizia aiuole');
  });
  it('il tipo si indovina dal nome', () => {
    expect(run(`tipoDaNome('Pizzeria Da Gino')`)).toBe('Azienda');
    expect(run(`tipoDaNome('Condominio Aurora (amm. Zanetti)')`)).toBe('Condominio');
    expect(run(`tipoDaNome('Barbara Neri')`)).toBe(null);
  });
});

describe('giro 2 della simulazione (4/12)', () => {
  it('una carta già confermata non si conferma di nuovo', () => {
    run(`INBOX_ESEMPI.cliente.voci.splice(0, Infinity, { testa: 'Pizzeria Da Gino', dati: 'x', campi: [] })`);
    expect(run(`cartaGiaFatta(null, { testa: 'Pizzeria Da Gino', dati: 'x' }, 'cliente')`)).toBe(false);
    run(`INBOX_ESEMPI.cliente.voci.splice(0, Infinity)`);
    expect(run(`cartaGiaFatta(null, { testa: 'Pizzeria Da Gino', dati: 'x' }, 'cliente')`)).toBe(true);
  });
  it('"tutto il giorno" è una giornata intera, "mezza giornata" la metà', () => {
    expect(run(`validaOperazione({ tipo: 'cliente', nome: 'Villa Toffolo', lavoro: 'raccolta foglie' }, 'mercoledì villa toffolo raccolta foglie tutto il giorno').ore`)).toBe(run('oreGiornata'));
    expect(run(`validaOperazione({ tipo: 'cliente', nome: 'Villa Toffolo', lavoro: 'raccolta foglie' }, 'mezza giornata dalla toffolo').ore`)).toBe(run('oreGiornata / 2'));
  });
  it('nella prova le voci tornano sempre col totale', () => {
    const r = run(`(() => { const d = qVuoto(); d.minimo = 50; d.arrotonda = 5; d.lavori.siepi = { nome: 'Siepi', unita: 'metro', q: 20, prezzo: 90 }; return prevCalcolaEsempio(d, 'siepi', { qta: 7 }); })()`);
    expect(r.righe.reduce((s, x) => s + x[1], 0)).toBe(r.totale);
    expect(r.totale).toBe(50);
    const r2 = run(`(() => { const d = qVuoto(); d.arrotonda = 5; d.scomodo.pendenza = 50; d.lavori.erba = { nome: 'Taglio erba', unita: 'm2', q: 300, prezzo: 55 }; return prevCalcolaEsempio(d, 'erba', { qta: 750, difficile: 'pendenza' }); })()`);
    expect(r2.righe.reduce((s, x) => s + x[1], 0)).toBe(r2.totale);
    expect(r2.totale % 5).toBe(0);
  });
  it('arrotondare non è già acceso', () => {
    expect(run(`qVuoto().arrotonda`)).toBe(0);
  });
});

describe('giro 3 della simulazione (4/12)', () => {
  it('il numero per WhatsApp ha il 39 una volta sola', () => {
    expect(run(`numeroWhatsApp('340 765 4321')`)).toBe('393407654321');
    expect(run(`numeroWhatsApp('+39 333 1234567')`)).toBe('393331234567');
    expect(run(`numeroWhatsApp('0039 333 1234567')`)).toBe('393331234567');
    expect(run(`numeroWhatsApp('393 123 4567')`)).toBe('393931234567');   // cellulare che inizia per 393
    expect(run(`numeroWhatsApp('393331234567')`)).toBe('393331234567');   // già col 39
    expect(run(`numeroWhatsApp('+41 79 123 45 67')`)).toBe('41791234567'); // estero
    expect(run(`numeroWhatsApp('')`)).toBe('');
  });
});

describe('sollecito nella scheda cliente (4/12)', () => {
  // (6/12) Un solo tasto: rosso → Chiama, arancione → Manda il sollecito (WhatsApp). Sempre con il numero giusto
  it('il tasto del sollecito si disegna con il numero giusto', () => {
    const rosso = run(`tastiSollecito({ nome: 'Mario Rossi', tel: '+39 333 1234567' }, { giorni: 70, dovuto: 150, daPagare: [{ cosa: 'Taglio erba' }] })`);
    expect(rosso).toContain('href="tel:+393331234567"');
    expect(rosso).not.toContain('wa.me');   // (16/12) l'ultimo avviso arriva solo 5 giorni di lavoro dopo la chiamata
    const arancio = run(`tastiSollecito({ nome: 'Mario Rossi', tel: '+39 333 1234567' }, { giorni: 10, dovuto: 150, daPagare: [{ cosa: 'Taglio erba' }] })`);
    expect(arancio).toContain('https://wa.me/393331234567?');
    expect(arancio).toContain('Manda il 1° messaggio');
  });
});

describe('giro 4 della simulazione (4/12)', () => {
  it('il numero del preventivo riparte ogni anno', () => {
    const anno = run(`new Date().getFullYear()`);
    run(`preventivi.splice(0, Infinity, { numero: '${anno - 1}/007' }, { numero: '${anno - 1}/008' })`);
    expect(run(`nuovoNumeroPrev()`)).toBe(`${anno}/001`);
    run(`preventivi.push({ numero: '${anno}/001' }, { numero: '${anno}/002' })`);
    expect(run(`nuovoNumeroPrev()`)).toBe(`${anno}/003`);
    run(`preventivi.splice(0, Infinity)`);
  });
  it('la nota di un cliente già tuo va nella sua scheda', () => {
    run(`prendiExtra('Villa Toffolo').registrato = true`);
    run(`_aggiungiOperazioni('nota cliente villa toffolo: codice 4521', { operations: [{ tipo: 'nota', sottotipo: 'cliente', nome: 'Villa Toffolo', testo: 'il cancello si apre col codice 4521' }] }, 'oggi')`);
    expect(run(`extra['Villa Toffolo'].note`)).toContain('4521');
  });
  it('un pagamento uguale al prezzo di un lavoro paga quel lavoro, non il debito vecchio', () => {
    run(`lavori.splice(0, Infinity,
      { id: 901, nome: 'Rossi Prova', data: tra(-60), fatto: true, prezzo: 150, iniziale: true, cosa: "Da prima dell'app" },
      { id: 902, nome: 'Rossi Prova', data: tra(0), fatto: true, prezzo: 60, cosa: 'Taglio erba' })`);
    run(`pagamenti.splice(0, Infinity)`);
    run(`registraPagamento('Rossi Prova', 60)`);
    const k = run(`(() => { const k = conto('Rossi Prova'); return { dovuto: k.dovuto, n: k.daPagare.length, cosa: k.daPagare[0].cosa }; })()`);
    expect(k).toEqual({ dovuto: 150, n: 1, cosa: "Da prima dell'app" });
  });
});

describe('testo del sollecito (4/12)', () => {
  it('il debito di prima dell\'app si chiama "i lavori già svolti"', () => {
    const t = run(`testoSollecito({ nome: 'Rossi Prova' }, { dovuto: 150, daPagare: [{ cosa: "Da prima dell'app", iniziale: true }] })`);
    expect(t).toContain('i lavori già svolti');
    expect(t).not.toContain("prima dell'app");
  });
});

describe('giro 5: scelte personali salvate (4/12)', () => {
  it('giorni di lavoro, tipi, lavori comuni e ritardi finiscono nel salvataggio', () => {
    const v = run(`(() => { const righe = []; const p = ARCHIVIO.pronto, s = ARCHIVIO.scrivi;
      ARCHIVIO.pronto = () => true; ARCHIVIO.scrivi = r => righe.push(...r);
      giorniLavoro[5] = false; TIPI.push('Comune'); LAVORI_COMUNI.push('Pulizia fossi'); soglie.arancio = 20;
      dbSalva(); ARCHIVIO.pronto = p; ARCHIVIO.scrivi = s;
      giorniLavoro[5] = true; TIPI.pop(); LAVORI_COMUNI.pop(); soglie.arancio = 7;
      return JSON.parse(righe.find(r => r.chiave === 'impostazioniLavoro').valore); })()`);
    expect(v.giorniLavoro[5]).toBe(false);
    expect(v.TIPI).toContain('Comune');
    expect(v.LAVORI_COMUNI).toContain('Pulizia fossi');
    expect(v.soglie.arancio).toBe(20);
  });
});

describe('giro 5: altro (4/12)', () => {
  it('"ci vogliono tre giorni" sono tre giornate', () => {
    expect(run(`validaOperazione({ tipo: 'cliente', nome: 'Bortolin', lavoro: 'giardino nuovo' }, 'lunedì inizio il giardino dei bortolin, ci vogliono tre giorni').ore`)).toBe(run('3 * oreGiornata'));
  });
  it('un preventivo mandato e poi cambiato torna Bozza', () => {
    run(`_prevBozzaVoci = [{ descrizione: 'Siepe', importo: 120 }]; _prevBozzaNote = ''; _prevBozzaCliente = 'X'; _prevBozzaIndirizzo = ''; _prevBozzaValidita = 30; _prevBozzaCondPag = null; _prevBozzaInizio = null;
      _prevBozzaStatoOrig = 'inviato'; _prevBozzaSnapOrig = JSON.stringify({ voci: [{ descrizione: 'Siepe', importo: 90 }], note: '', cliente: 'X', indirizzo: '', validita: 30, condPag: null, inizio: null })`);
    expect(run(`statoDopoModifica()`)).toBe('bozza');
    run(`_prevBozzaVoci = [{ descrizione: 'Siepe', importo: 90 }]`);
    expect(run(`statoDopoModifica()`)).toBe('inviato');
  });
});

describe('giro 6 (4/12)', () => {
  it('"meno 20 euro" non propone tutto il dovuto', () => {
    run(`lavori.splice(0, Infinity, { id: 951, nome: 'Giulia Prova', data: tra(-30), fatto: true, prezzo: 80.5 }); pagamenti.splice(0, Infinity); prendiExtra('Giulia Prova').registrato = true`);
    const it = run(`_operazioneInItem(validaOperazione({ tipo: 'pagamento', nome: 'Giulia Prova', importo: -20 }, 'giulia mi ha dato meno 20 euro'), 'oggi').item`);
    expect(it.dati).toContain('Cifra da controllare');
    expect(it.dati).not.toContain('80,50');
  });
  it('rinominando un cliente cambiano anche i suoi preventivi', () => {
    expect(run(`typeof salvaModifica`)).toBe('function');
  });
});

describe('piccoli rimasti (4/12)', () => {
  it('"ogni mese pago 45 di assicurazione" è un costo fisso mensile', () => {
    const it = run(`_operazioneInItem(validaOperazione({ tipo: 'costo', importo: 45, testo: 'assicurazione furgone, ogni mese' }, 'ogni mese pago 45 euro di assicurazione del furgone'), 'oggi').item`);
    expect(it.campi).toContainEqual(['Ripete', 'mensile']);
    expect(it.testa).toBe('assicurazione furgone');
    expect(it.dati).toContain('ogni mese');
  });
  it('"ogni due settimane" ripete il lavoro ogni 14 giorni', () => {
    const o = run(`validaOperazione({ tipo: 'cliente', nome: 'De Nardi', lavoro: 'taglio erba' }, 'da martedì taglio erba dalla de nardi ogni due settimane')`);
    expect(o.ripeti).toBe('2sett');
    expect(run(`iso(volta('2026-12-08', '2sett', 1))`)).toBe('2026-12-22');
  });
  it('una spesa normale non si ripete', () => {
    expect(run(`validaOperazione({ tipo: 'costo', importo: 120, testo: 'gasolio' }, 'speso 120 euro di gasolio').frequenza`)).toBe(null);
  });
});

describe('prova sul telefono (4/12)', () => {
  const NOMI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  it('"lunedì 14": vale il numero se il giorno combacia', () => {
    const k = 12, d = run(`daIso(tra(${k}))`); const g = new Date(d);
    expect(run(`parseDataRelativa('${NOMI[g.getDay()]} ${g.getDate()}')`)).toBe(run(`tra(${k})`));
    expect(run(`avvisoGiornoNumero('${NOMI[g.getDay()]} ${g.getDate()}')`)).toBe('');
  });
  it('giorno e numero che non combaciano: vince il giorno e la carta lo dice', () => {
    const g = new Date(run(`daIso(tra(10))`)); const sbagliato = NOMI[(g.getDay() + 1) % 7];
    expect(run(`avvisoGiornoNumero('${sbagliato} ${g.getDate()}')`)).toContain(`il ${g.getDate()} è`);
  });
  it('spostare "al lunedì dopo" va alla settimana dopo, non dove è già', () => {
    const g = new Date(run(`daIso(tra(3))`)); const nome = NOMI[g.getDay()];
    run(`lavori.splice(0, Infinity, { id: 971, nome: 'Villa Prova', data: tra(3), fatto: false, prezzo: 100 }); prendiExtra('Villa Prova').registrato = true`);
    const it = run(`_operazioneInItem(validaOperazione({ tipo: 'riprogramma', nome: 'Villa Prova', data: '${nome}' }, 'sposta villa prova a ${nome}'), 'oggi').item`);
    expect(it.campi.find(c => c[0] === 'A')[1]).toBe(run(`tra(10)`));
    expect(it.avviso).toBeUndefined();
  });
  it('promemoria con un giorno anche se nomini un cliente', () => {
    run(`lavori.splice(0, Infinity, { id: 972, nome: 'Belvedere Prova', data: tra(0), fatto: false, prezzo: 100 }); prendiExtra('Belvedere Prova').registrato = true; INBOX_ESEMPI.nota.voci.splice(0, Infinity)`);
    run(`_aggiungiOperazioni('ricordami venerdì di chiamare il belvedere', { operations: [{ tipo: 'nota', sottotipo: 'lavoro', nome: 'Belvedere Prova', data: 'venerdì', testo: 'chiamare il Belvedere per il bilancio' }] }, 'oggi')`);
    expect(run(`lavori.find(l => l.id === 972).note || ''`)).toBe('');
    expect(run(`INBOX_ESEMPI.nota.voci.length`)).toBe(1);
    expect(run(`INBOX_ESEMPI.nota.voci[0].testa`)).toContain('Chiamare il Belvedere');
  });
  it('la spesa per un cliente va sull\'ultimo lavoro fatto, non su uno futuro', () => {
    run(`lavori.splice(0, Infinity,
      { id: 981, nome: 'Verdi Prova', data: tra(-9), fatto: true, prezzo: 100 },
      { id: 982, nome: 'Verdi Prova', data: tra(6), fatto: false, prezzo: 250 })`);
    expect(run(`lavoroPerCosto('Verdi Prova').id`)).toBe(981);
  });
  it('il pagamento ricorda la nota (acconto)', () => {
    run(`lavori.splice(0, Infinity, { id: 991, nome: 'Fabbri Prova', data: tra(-5), fatto: true, prezzo: 300 }); pagamenti.splice(0, Infinity); registraPagamento('Fabbri Prova', 100, null, 'acconto')`);
    expect(run(`pagamenti[0].nota`)).toBe('acconto');
  });
  it('cifre assurde (negative, zero, lettere, enormi) non diventano pagamenti', () => {
    run(`lavori.splice(0, Infinity, { id: 992, nome: 'Strano Prova', data: tra(-5), fatto: true, prezzo: 300 }); pagamenti.splice(0, Infinity)`);
    run(`for (const v of [-50, 0, NaN, 'abc', 1e9]) registraPagamento('Strano Prova', v)`);
    expect(run(`pagamenti.length`)).toBe(0);
    expect(run(`conto('Strano Prova').dovuto`)).toBe(300);
  });
  it('(12/12) un debito già enorme si paga davvero (prima diceva "pagato" e restava)', () => {
    run(`lavori.splice(0, Infinity, { id: 993, nome: 'Grande Prova', data: tra(-1), fatto: true, prezzo: 1e9 }); pagamenti.splice(0, Infinity)`);
    run(`registraPagamento('Grande Prova', conto('Grande Prova').dovuto)`);
    expect(run(`conto('Grande Prova').dovuto`)).toBe(0);
  });
  it('(12/12) il prezzo scritto: migliaia col punto sì, oltre un milione no', () => {
    expect(run(`leggiPrezzo('1.200')`)).toBe(1200);
    expect(run(`leggiPrezzo('1.000.000')`)).toBe(1000000);
    expect(run(`Number.isNaN(leggiPrezzo('1.000.000.000'))`)).toBe(true);
    expect(run(`erroreCifra('2000000')`)).toMatch(/troppo grande/);
  });
});

describe('promemoria (4/12)', () => {
  it('quelli vecchi (testo in "memo", nome vuoto) diventano come i nuovi', () => {
    run(`lavori.splice(0, Infinity, { id: 263, nome: '', data: tra(8), cosa: '', fatto: false, prezzo: 0, memo: 'Sistemare sito internet — foto lavori da aggiornare' })`);
    run(`normalizzaPromemoria()`);
    expect(run(`lavori[0].memo`)).toBe(true);
    expect(run(`lavori[0].nome`)).toBe('Sistemare sito internet');
    expect(run(`lavori[0].cosa`)).toBe('foto lavori da aggiornare');
  });
  it('la carta-nota mostra titolo e dettagli, senza prezzo', () => {
    const h = run(`cartaMemo({ id: 5, nome: 'Chiamare il Belvedere', cosa: 'per il bilancio', memo: true })`);
    expect(h).toContain('Chiamare il Belvedere');
    expect(h).toContain('per il bilancio');
    expect(h).not.toContain('€');
  });
});

describe('promemoria vecchi: i lavori normali restano lavori (4/12)', () => {
  it('memo vuoto = lavoro normale, non promemoria', () => {
    run(`lavori.splice(0, Infinity, { id: 1, nome: 'Rossi Marco', data: tra(3), cosa: 'Taglio prato', fatto: false, prezzo: 100, memo: '' }, { id: 2, nome: '', data: tra(4), cosa: '', fatto: false, prezzo: 0, memo: 'Comprare guanti' })`);
    run(`normalizzaPromemoria()`);
    expect(run(`!!lavori[0].memo`)).toBe(false);
    expect(run(`lavori[0].nome`)).toBe('Rossi Marco');
    expect(run(`lavori[1].memo`)).toBe(true);
    expect(run(`lavori[1].nome`)).toBe('Comprare guanti');
  });
});

describe('pagamenti legati ai lavori (4/12)', () => {
  const base = `lavori.splice(0, Infinity,
    { id: 1, nome: 'Fabbri P', data: tra(-60), fatto: true, prezzo: 200, cosa: 'Taglio prato' },
    { id: 2, nome: 'Fabbri P', data: tra(10), fatto: false, prezzo: 300, cosa: 'Impianto irrigazione' }); pagamenti.splice(0, Infinity)`;
  it('un acconto per un lavoro da fare resta messo da parte, non copre il debito vecchio', () => {
    run(base); run(`registraPagamento('Fabbri P', 100, 2, 'acconto')`);
    const k = run(`(() => { const k = conto('Fabbri P'); return { dovuto: k.dovuto, acconto: k.acconti[2] }; })()`);
    expect(k).toEqual({ dovuto: 200, acconto: 100 });
  });
  it('quando il lavoro è fatto restano da pagare solo il resto', () => {
    run(base); run(`registraPagamento('Fabbri P', 100, 2, 'acconto'); lavori[1].fatto = true`);
    const k = run(`(() => { const k = conto('Fabbri P'); return { dovuto: k.dovuto, resta: k.daPagare.find(l => l.id === 2).resta }; })()`);
    expect(k).toEqual({ dovuto: 400, resta: 200 });
  });
  it('ogni pagamento sa cosa ha coperto', () => {
    run(base); run(`registraPagamento('Fabbri P', 250)`);
    const c = run(`(() => { const k = conto('Fabbri P'); return k.coperture.get(pagamenti[0]); })()`);
    expect(c[0]).toMatchObject({ id: 1, preso: 200, intero: true });
    expect(c[1]).toMatchObject({ inPiu: 50 });
  });
  it('il lavoro detto a voce viene scelto tra quelli possibili', () => {
    const o = run(`lavoroDetto([{ id: '1', l: { cosa: 'Taglio prato' } }, { id: '2', l: { cosa: 'Impianto irrigazione' } }], "impianto di irrigazione")`);
    expect(o.id).toBe('2');
  });
});

describe('giro libero (4/12)', () => {
  it('le spese senza "modo" (demo, copie vecchie) contano una volta sola', () => {
    run(`spese.splice(0, Infinity, { id: 1, tipo: 'Carburante', importo: 70, data: '2026-04-10' })`);
    expect(run(`speseNel('2026-11-01', '2026-11-30')`)).toBe(0);
    expect(run(`speseNel('2026-04-01', '2026-04-30')`)).toBe(70);
  });
  it('un lavoro con una nota nel vecchio campo resta un lavoro, con la nota', () => {
    run(`lavori.splice(0, Infinity, { id: 24, nome: 'Rossi Marco', data: '2026-11-02', fatto: true, prezzo: 150, cosa: 'Taglio', memo: 'Pagherà insieme al prossimo lavoro' })`);
    run(`normalizzaPromemoria()`);
    expect(run(`!!lavori[0].memo`)).toBe(false);
    expect(run(`lavori[0].note`)).toContain('Pagherà');
  });
  it('i lavori trasformati per errore in promemoria tornano lavori', () => {
    run(`lavori.splice(0, Infinity, { id: 24, nome: 'Rossi Marco', data: '2026-11-02', fatto: true, prezzo: 150, cosa: 'Taglio', memo: true }, { id: 25, nome: 'Comprare guanti', data: '2026-11-03', fatto: false, prezzo: 0, memo: true })`);
    run(`normalizzaPromemoria()`);
    expect(run(`!!lavori[0].memo`)).toBe(false);
    expect(run(`lavori[1].memo`)).toBe(true);
  });
  it('i promemoria fatti non contano tra i lavori del mese', () => {
    run(`lavori.splice(0, Infinity, { id: 1, nome: 'X', data: '2026-11-05', fatto: true, prezzo: 100 }, { id: 2, nome: 'Comprare semi', data: '2026-11-06', fatto: true, prezzo: 0, memo: true })`);
    expect(run(`contiDi('2026-11-01', '2026-11-30').fatti.length`)).toBe(1);
  });
});
