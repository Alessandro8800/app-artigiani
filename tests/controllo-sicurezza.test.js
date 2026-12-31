// (31/12) CONTROLLO GENERALE — zona SICUREZZA E PRIVACY dell'app sul telefono.
// Ogni test PASSA descrivendo il comportamento di OGGI.
//   'BUCO: …'    = il comportamento di oggi è sbagliato (nel commento c'è quello giusto): corretto il difetto, il test va girato.
//   'a posto: …' = una cosa che regge.
// Le stesse cose sono state rifatte nel browser (Playwright su 127.0.0.9): i passi sono nella nota "sicurezza.md".
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import fs from 'node:fs';
import { run, avviaAmbiente } from './ambiente.js';

const leggi = f => fs.readFileSync(f, 'utf8');

beforeAll(() => {
  avviaAmbiente();
  const g = run('globalThis');
  g.URLSearchParams = URLSearchParams;   // l'ambiente finto non ce l'ha: serve a leggere l'indirizzo "?notifica=…"
  // Spie: quello che l'app scrive nei pezzi di pagina (innerHTML), le finestre che apre, le richieste che fa, la memoria del telefono
  run(`var _scritti = {}, _aperte = [], _chieste = [], _memoria = {};
    var _gid = document.getElementById;
    document.getElementById = id => new Proxy(_gid(id), { set(t, k, v) { if (k === 'innerHTML') _scritti[id] = String(v); return true; }, get(t, k) { return t[k]; } });
    window.open = (...a) => { _aperte.push(a); return null; };
    fetch = (u, o) => { _chieste.push([String(u), o || {}]); return Promise.resolve({ ok: true, status: 200, json: async () => [] }); };
    localStorage.getItem = k => (k in _memoria ? _memoria[k] : null);
    localStorage.setItem = (k, v) => { _memoria[k] = String(v); };
    localStorage.removeItem = k => { delete _memoria[k]; };`);
});
beforeEach(() => {
  run(`_aperte.length = 0; _chieste.length = 0; for (const k in _scritti) delete _scritti[k]; for (const k in _memoria) delete _memoria[k];
    lavori.splice(0); pagamentiSostituisci([]); for (const k in extra) delete extra[k]; noteRapide.splice(0); preventivi.splice(0);
    TIPI.splice(0, Infinity, 'Privato', 'Azienda', 'Condominio'); for (const k of Object.keys(INBOX_ESEMPI)) INBOX_ESEMPI[k].voci.splice(0);
    ACCOUNT = null; _pianoFinto = 'pro'; _pianoSalvato = undefined; location.search = ''; location.pathname = '/'; location.hash = '';`);
});

// ============================================================================================
describe('1. Testo che finisce in pagina non ripulito', () => {
  it('a posto: `sicuro` ripulisce < > & e le virgolette doppie (ma NON l\'apostrofo)', () => {
    expect(run(`sicuro('<img src=x onerror="a">&')`)).toBe('&lt;img src=x onerror=&quot;a&quot;&gt;&amp;');
    expect(run(`sicuro("d'Este")`)).toBe("d'Este");   // l'apostrofo resta: va bene solo perché l'app usa sempre le virgolette doppie negli attributi
  });

  it('CHIUSO: un "tipo di cliente" scritto a mano nel Profilo va nel foglio del lavoro ripulito', () => {
    // Rifatto nel browser: Profilo › Tipi di cliente › "Aggiungi un tipo" = <img src=x onerror="window.__bucato=1">,
    // poi + › Nuovo lavoro → window.__bucato vale 1. Giusto: data-t="${sicuro(t)}">${sicuro(t)}  (02-calendario-e-home.js, disegnaTipo)
    run(`TIPI.push('<img src=x onerror="window.__bucato=1">'); disegnaTipo();`);
    const html = run(`_scritti['f-tipo']`);
    expect(html).not.toContain('<img src=x onerror="window.__bucato=1">');
    expect(html).toContain('&lt;img');
    run(`TIPI.pop()`);
  });

  it('CHIUSO: nelle Conferme un testo con "&quot;" non esce più dentro onclick: nei tasti non c\'è nessun dato, solo il numero della carta', () => {
    // Rifatto nel browser con un assistente finto che risponde pagamento{nome:'Bianchi &quot;+(window.__bucato=2)+&quot;'}:
    // la carta compare in Conferme e toccando "Scarta" window.__bucato vale 2.
    // Giusto: non mettere i dati dentro onclick (tenerli in una lista e passare solo il numero), o almeno ripulire anche "&".
    const html = run(`inbox_cardHtml({ testa: 'Bianchi &quot;+(window.__bucato=2)+&quot;', dati: '50 €', campi: [['Cliente', 'Bianchi'], ['Importo', '50']], mancanti: [] }, 'paga')`);
    // (1/1) corretto come proposto: le carte stanno in una lista (_carteInbox) e al tasto va solo il numero
    const tasti = html.match(/ on[a-z]+="[^"]*"/g);
    expect(tasti.length).toBeGreaterThan(1);
    for (const t of tasti) { expect(t).not.toContain('__bucato'); expect(t).not.toContain('&quot;'); }
    expect(html.match(/<button class="inbox-btn-no" onclick="[^"]*"/)[0]).toMatch(/onclick="scartaCarta\(this\.closest\('\.inbox-card'\),_carteInbox\[\d+\],'paga'\)"/);
    expect(run('_carteInbox.at(-1).testa')).toBe('Bianchi &quot;+(window.__bucato=2)+&quot;');
    // il testo che si VEDE invece è ripulito bene
    expect(html).toContain('<div class="inbox-card-testa">Bianchi &amp;quot;+(window.__bucato=2)+&amp;quot;</div>');
  });

  it('CHIUSO: nella carta "costo" delle Conferme il titolo non finisce più in un id (ora è una classe fissa)', () => {
    // Giusto: niente dati dentro id (basta un numero). 03d-frase-dettata-e-conferme.js, inboxCampiHtml
    const html = run(`inboxCampiHtml({ testa: 'Gasolio"onmouseover="window.__bucato=3', dati: '', campi: [['Importo', '50'], ['Tipo', 'Carburante']] }, 'costo')`);
    expect(html).not.toContain('onmouseover="window.__bucato=3"');
    expect(html).not.toMatch(/id="costo-cerca-wrap/);
    expect(html).toContain('class="inbox-cerca-cliente costo-cerca-wrap"');
  });

  it('CHIUSO: il numero di una nota va in pagina solo se è un numero (anche con una copia preparata da un altro)', () => {
    const html = run(`htmlNota({ id: '7+(window.__bucato=4)', titolo: 'Nota', testo: 'Testo', fatta: false })`);
    expect(html).not.toContain('__bucato');
    expect(run(`htmlNota({ id: 7, titolo: 'Nota', testo: 'Testo', fatta: false })`)).toContain('onclick="modificaNota(7)"');
  });

  // (1/1) Chiuso ALLA RADICE: una copia (file o online) viene ripulita prima di entrare (riparaForme in 05-salvataggio.js, usata
  // all'apertura e da ripulisciArchivio in 10c): i campi che poi finiscono dentro la pagina possono avere solo le forme che l'app conosce.
  it('CHIUSO alla radice: una copia preparata da un altro viene ripulita prima di entrare (numeri, colori, "si ripete", logo, esito)', () => {
    const cattivo = '7+(window.__bucato=4)', tag = '"><img src=x onerror=1>';
    const d = { extra: { Rossi: { colore: 'red' + tag, ripeti: 'no' + tag, ripetiFino: tag, tel: '333' }, Bianchi: { colore: '#aabbcc', ripeti: 'custom:2-1' }, Verdi: { colore: 'hsl(120, 50%, 40%)' }, Rotto: 'x' },
      coloriMiei: ['#123456', 'url(x)'], noteRapide: [{ id: cattivo, titolo: 'Nota' }, { id: 3 }, { id: '5' }, null, { id: 3 }],
      preventivi: [{ id: cattivo, esito: 'accettato' + tag, stato: tag }, { id: 2, esito: 'rifiutato', stato: 'inviato' }],
      datiAttivita: { logo: 'javascript:alert(1)', logoOrig: 'data:image/svg+xml;base64,AAAA', nome: 'Verde', TIPI_COLORI: { Privato: '#112233', Azienda: 'x' + tag } } };
    const pulito = run('(d => { riparaForme(d); return JSON.parse(JSON.stringify(d)); })')(d);
    expect(JSON.stringify(pulito)).not.toMatch(/__bucato|onerror|javascript:|svg/);
    expect(pulito.extra.Rossi).toEqual({ colore: '', ripeti: 'no', ripetiFino: '', tel: '333' });
    expect(pulito.extra.Bianchi).toEqual({ colore: '#aabbcc', ripeti: 'custom:2-1' });       // i valori buoni restano com'erano
    expect(pulito.extra.Verdi.colore).toBe('hsl(120, 50%, 40%)');
    expect('Rotto' in pulito.extra).toBe(false);
    expect(pulito.coloriMiei).toEqual(['#123456']);
    expect(pulito.noteRapide.map(n => n.id)).toEqual([6, 3, 5, 7]);                           // solo numeri, mai doppi
    expect(pulito.preventivi.map(x => [typeof x.id, x.esito, x.stato])).toEqual([['number', undefined, 'bozza'], ['number', 'rifiutato', 'inviato']]);
    expect(pulito.datiAttivita).toEqual({ nome: 'Verde', TIPI_COLORI: { Privato: '#112233' } });
    // un logo vero resta
    expect(run(`(d => { riparaForme(d); return d.datiAttivita.logo; })`)({ datiAttivita: { logo: 'data:image/png;base64,iVBORw0KGgo=' } })).toBe('data:image/png;base64,iVBORw0KGgo=');
    // e la stessa pulizia passa sulle righe di una copia completa, prima che tocchi l'archivio
    const righe = run('ripulisciArchivio')([{ chiave: 'noteRapide', valore: JSON.stringify([{ id: cattivo, titolo: 'Nota' }]) }, { chiave: 'lavori', valore: '[]' }]);
    expect(righe[0].valore).toBe('[{"id":1,"titolo":"Nota"}]');
    expect(righe[1]).toEqual({ chiave: 'lavori', valore: '[]' });
    // il logo nel Profilo passa comunque da sicuro()
    expect(leggi('public/js/10b-profilo-e-impostazioni.js')).toContain('<img src="${sicuro(datiAttivita.logo)}"');
  });

  it('CHIUSO (solo con una copia preparata da un altro): "si ripete" e colore del cliente nella scheda, e il logo sul preventivo, passano da sicuro()', () => {
    // 07-clienti.js (scheda cliente) e 11b-preventivi.js (foglio del preventivo): prima andavano in pagina così com'erano.
    const cattivo = 'x"><img src=y onerror="window.__bucato=8">';
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(0), cosa: 'Taglio', fatto: false, prezzo: 10 }); extra['Rossi'] = { tel: '', colore: ${JSON.stringify(cattivo)}, ripeti: ${JSON.stringify(cattivo)}, note: '', registrato: true };
      schedaNome = 'Rossi'; try { disegnaScheda(); } catch (e) {}`);
    expect(run(`_scritti['s-corpo'] || ''`)).toContain('Si ripete');
    expect(run(`_scritti['s-corpo']`)).not.toContain('<img src=y');
    run(`datiAttivita.logo = ${JSON.stringify(cattivo)}; var _pianoPrima = _pianoFinto; _pianoFinto = 'pro';
      preventivi.push({ id: 5, numero: '2026/001', data: '2026-12-01', clienteNome: 'Rossi', voci: [], totale: 10, iva: [0], stato: 'inviato', esito: ${JSON.stringify(cattivo)}, validita: ${JSON.stringify(cattivo)} });
      _prevCompletoId = 5; _prevVista = 'completo'; try { disegnaPreventivi(); } catch (e) {} _prevVista = 'lista'; _pianoFinto = _pianoPrima; delete datiAttivita.logo; preventivi.length = 0;`);
    expect(run(`_scritti['prev-corpo'] || ''`)).toContain('prev-doc-logo');
    expect(run(`_scritti['prev-corpo']`)).not.toContain('<img src=y');
  });

  it('CHIUSO (solo con una copia preparata da un altro): numero ed esito di un preventivo non finiscono più in pagina così come sono', () => {
    // Dall'1/1 il numero interno entra negli onclick come valore tra virgolette e ripulito (idPrevJs), l'esito solo come "accettato"/"rifiutato".
    const html = run(`rigaPrev({ id: '7+(window.__bucato=5)', numero: '2026/001', data: '2026-12-01', clienteNome: 'Rossi', voci: [], totale: 10, iva: [0], stato: 'inviato' })`);
    expect(html).not.toContain('(7+(window.__bucato=5))');
    expect(html).toContain('onclick="apriPrevIntero(&quot;7+(window.__bucato=5)&quot;)"');   // un testo tra virgolette: non gira
    expect(html).toContain('aria-label="Apri il preventivo N° 2026/001"');
    const cattivo = 'x"><img src=y onerror="window.__bucato=5">';
    const riga = run(`rigaPrev({ id: ${JSON.stringify(cattivo)}, numero: '1', data: '2026-12-01', clienteNome: 'Rossi', voci: [], totale: 10, iva: [0], stato: 'inviato', esito: ${JSON.stringify(cattivo)} })`);
    expect(riga).not.toContain('<img');
    // un numero vero resta un numero: i tasti funzionano come prima
    expect(run(`rigaPrev({ id: 1767000000000, numero: '1', data: '2026-12-01', clienteNome: 'Rossi', voci: [], totale: 10, iva: [0], stato: 'bozza' })`)).toContain('onclick="apriPrevIntero(1767000000000)"');
  });

  it('CHIUSO (calendario, carte, fogli del lavoro; resta chi legge il colore senza coloreCli/coloreSicuro): il colore di un cliente va in pagina solo se è un colore vero', () => {
    // Nel browser: colore = #3d9a5b" data-pq22="1 → l'attributo data-pq22 compare su calendario, clienti, scheda, rubrica, carta del lavoro;
    // con <img onerror> dentro il colore, in "Modifica cliente" (#f-colore) il codice gira. Giusto: accettare solo #rrggbb / var(--…).
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(0), cosa: 'Taglio', fatto: false, prezzo: 10 }); extra['Rossi'] = { tel: '', colore: 'red" onmouseover="window.__bucato=6', ripeti: 'no', note: '', registrato: true };`);
    expect(run(`coloreCli(datiCliente('Rossi'))`)).not.toContain('onmouseover');   // resta il colore del tipo di cliente
    expect(run(`[coloreSicuro('#3d9a5b'), coloreSicuro('hsl(120, 75%, 45%)'), coloreSicuro('#3d9a5b" data-x="1'), coloreSicuro('red;background:url(x)'), coloreSicuro(null)]`)).toEqual(['#3d9a5b', 'hsl(120, 75%, 45%)', '', '', '']);
    expect(run(`cartaLavoro(lavori.find(l => l.nome === 'Rossi'))`)).not.toContain('onmouseover');
    run(`colore = 'x"><img src=y onerror="window.__bucato=7">'; coloriMiei.push(colore); try { disegnaColori(); } catch (e) {} coloriMiei.pop(); colore = '';`);
    expect(run(`_scritti['f-colore'] || ''`)).not.toContain('onerror');
    run(`try { disegnaClienti(); } catch (e) {}`);
    const html = run(`Object.values(_scritti).join('\\n')`);
    expect(html).not.toContain('style="--c:red" onmouseover="window.__bucato=6"');
  });

  it('a posto: nome del cliente, note e titoli delle note sono ripuliti dove si vedono', () => {
    const cattivo = '<img src=x onerror="window.__bucato=9">';
    const nota = run(`htmlNota({ id: 1, titolo: ${JSON.stringify(cattivo)}, testo: ${JSON.stringify(cattivo)}, fatta: false })`);
    expect(nota).not.toContain('<img src=x'); expect(nota).toContain('&lt;img src=x');
    const riga = run(`rigaPrev({ id: 1, numero: ${JSON.stringify(cattivo)}, data: '2026-12-01', clienteNome: ${JSON.stringify(cattivo)}, voci: [], totale: 10, iva: [0], stato: 'bozza' })`);
    expect(riga).not.toContain('<img src=x');
    const carta = run(`inbox_cardHtml({ testa: ${JSON.stringify(cattivo)}, dati: ${JSON.stringify(cattivo)}, detto: ${JSON.stringify(cattivo)}, campi: [], mancanti: [${JSON.stringify(cattivo)}] }, 'extra')`);
    expect(carta.replace(/ onclick="[^"]*"/g, '')).not.toContain('<img src=x');   // dentro onclick il testo c'è, tra virgolette: lì il buco è un altro (vedi sopra)
  });
});

// ============================================================================================
describe('2. Link e indirizzi costruiti con dati', () => {
  it('CHIUSO: un link "?notifica=…&azione=vai" non fa aprire niente; e dal tasto della notifica passano solo telefonate e pagine https', () => {
    run(`location.search = '?azione=vai&notifica=' + encodeURIComponent(JSON.stringify({ azioni: { vai: "javascript:alert(document.domain)" } })); leggiNotificaDaIndirizzo();`);
    expect(run('JSON.stringify(_aperte)')).toBe('[]');
    run(`location.search = '?azione=vai&notifica=' + encodeURIComponent(JSON.stringify({ azioni: { vai: "https://sito-cattivo.example/" } })); leggiNotificaDaIndirizzo();`);
    expect(run('JSON.stringify(_aperte)')).toBe('[]');                               // dall'indirizzo "vai" non vale mai (lo apre il service worker, non l'app)
    run(`eseguiAzioneNotifica('vai', { azioni: { vai: 'javascript:alert(1)' } }); eseguiAzioneNotifica('chiama', { azioni: { chiama: 'data:text/html,ciao' } });`);
    expect(run('JSON.stringify(_aperte)')).toBe('[]');
    run(`eseguiAzioneNotifica('vai', { azioni: { vai: 'https://www.google.com/maps/dir/?api=1&destination=Via%20Roma' } }); eseguiAzioneNotifica('chiama', { azioni: { chiama: 'tel:+39333123' } });`);
    expect(run('JSON.stringify(_aperte)')).toBe(JSON.stringify([['https://www.google.com/maps/dir/?api=1&destination=Via%20Roma', '_blank', 'noopener'], ['tel:+39333123', '_blank', 'noopener']]));
  });

  it('CHIUSO: un link "?notifica=…&azione=tuttofatto" preparato da un altro non segna niente; la notifica vera di questo telefono sì', () => {
    run(`lavori.push({ id: 1, nome: 'Rossi', data: tra(0), cosa: 'Taglio', fatto: false, prezzo: 80 }, { id: 2, nome: 'Verdi', data: tra(0), cosa: 'Siepe', fatto: false, prezzo: 50 });
      localStorage.setItem('chiave-notifiche', 'chiave-di-questo-telefono');
      location.search = '?azione=tuttofatto&notifica=' + encodeURIComponent(JSON.stringify({ giorno: tra(0) })); leggiNotificaDaIndirizzo();`);
    expect(run('lavori.map(l => l.fatto)')).toEqual([false, false]);                 // senza la chiave: apre l'app e basta
    run(`location.search = '?azione=tuttofatto&notifica=' + encodeURIComponent(JSON.stringify({ giorno: tra(0), chiave: 'indovinata' })); leggiNotificaDaIndirizzo();`);
    expect(run('lavori.map(l => l.fatto)')).toEqual([false, false]);
    run(`location.search = '?azione=tuttofatto&notifica=' + encodeURIComponent(JSON.stringify({ giorno: tra(0), chiave: 'chiave-di-questo-telefono' })); leggiNotificaDaIndirizzo();`);
    expect(run('lavori.map(l => l.fatto)')).toEqual([true, true]);                   // il tasto "Tutto fatto" della notifica vera funziona ancora
  });

  it('CHIUSO: WhatsApp del preventivo e del Piano del mese si aprono con "noopener"', () => {
    // window.open(url, '_blank', 'noopener') come fanno mandaConto e scriviAlTitolare. 11b-preventivi.js e 25-piano-mese.js
    run(`preventivi.push({ id: 5, numero: '2026/001', data: '2026-12-01', clienteNome: 'Rossi', voci: [{ descrizione: 'taglio', importo: 10 }], totale: 10, iva: [0], stato: 'inviato', note: '' }); condividiPrevWhatsApp(5);`);
    const a = JSON.parse(run('JSON.stringify(_aperte)'));
    expect(a.length).toBe(1); expect(a[0][0]).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(a[0].slice(1)).toEqual(['_blank', 'noopener']);
    expect(leggi('public/js/25-piano-mese.js')).toMatch(/window\.open\(c && primoTel\(c\.tel\) \? linkWhatsApp\(c, f\.messaggio\) : 'https:\/\/wa\.me\/\?text=' \+ encodeURIComponent\(f\.messaggio\), '_blank', 'noopener'\);/);
  });

  it('a posto: telefono e testo nei link sono ripuliti (solo cifre, testo codificato)', () => {
    const tel = '333 12"><img src=x onerror=1> 34567';
    expect(run(`cifreTel(${JSON.stringify(tel)})`)).toMatch(/^[\d+]*$/);
    expect(run(`numeroWhatsApp(${JSON.stringify(tel)})`)).toMatch(/^\d*$/);
    const link = run(`linkWhatsApp({ tel: ${JSON.stringify(tel)} }, 'ciao & <b>"tutti"</b>\\n#1')`);
    expect(link).toMatch(/^https:\/\/wa\.me\/\d+\?text=[A-Za-z0-9%._~!*'()-]+$/);
    const a = run(`azioneSollecito({ nome: 'Rossi', tel: 'javascript:alert(1)' }, { dovuto: 10 }, 'chiama')`);
    expect(a.link).toBe('tel:1');   // di "javascript:alert(1)" resta solo la cifra
    expect(leggi('public/js/02-calendario-e-home.js')).toContain('destination=${encodeURIComponent(indirizzoCompleto(l.dove))}');
  });
});

// ============================================================================================
describe('3. Cosa esce dal telefono', () => {
  it('CHIUSO (scelta del titolare, 1/1): l\'indirizzo di un cliente va a OpenStreetMap per i suggerimenti, e ora la bozza dell\'informativa lo dice', async () => {
    await run(`_nomFetch('Via Garibaldi 17, Conegliano', 1)`);
    const u = run('_chieste[0][0]');
    expect(u).toContain('https://nominatim.openstreetmap.org/search'); expect(decodeURIComponent(u)).toContain('q=Via Garibaldi 17, Conegliano');
    expect(decodeURIComponent(u)).not.toMatch(/Rossi|333/);   // parte solo il testo dell'indirizzo
    const bozza = leggi('documenti/informativa-privacy-BOZZA.md');
    expect(bozza).toMatch(/indirizzo di un cliente[^\n]{0,200}OpenStreetMap/i);
    expect(bozza).toMatch(/suggerire gli indirizzi/);
  });

  it('a posto (ma da sapere): con "Mi aiuti a migliorare" SPENTO partono lo stesso tocchi, primi passi, versione ed errori; le frasi no', async () => {
    // È scritto così nella bozza ("I conteggi d'uso"). Chi non è entrato non manda niente.
    run(`_memoria['misure-frasi'] = JSON.stringify([{ id: 'a', quando: Date.now(), testo: 'domani da Rossi Marco', capito: 'x', esito: 'ok', manda: true }]); _memoria['aiuta-frasi'] = 'false';`);
    await run('inviaMisure()');
    expect(run('_chieste.length')).toBe(0);   // non entrato: niente
    run(`ACCOUNT = { gettone: 'G', email: 'a@b.it', nome: 'A' };`);
    await run('inviaMisure()');
    const [u, o] = JSON.parse(run('JSON.stringify(_chieste[0])'));
    expect(u).toMatch(/\/misure$/);
    const corpo = JSON.parse(o.body);
    expect(corpo.frasi).toEqual([]);                       // spento: nessuna frase
    expect(Object.keys(corpo)).toEqual(['dispositivo', 'versione', 'passi', 'tocchi', 'errori', 'frasi']);
    expect(o.body).not.toContain('Rossi');
  });

  it('a posto: il profilo mandato al server ha solo attività, telefono, CITTÀ (non la via), versione e telefono usato', () => {
    run(`datiAttivita.indirizzo = 'Via Roma 12, 31015 Conegliano (TV)';`);
    expect(run('cittaDelProfilo()')).toBe('Conegliano');
    run(`datiAttivita.indirizzo = 'Via Roma 12';`);
    expect(run('cittaDelProfilo()')).toBe('');
    run(`datiAttivita.indirizzo = '';`);
  });
});

// ============================================================================================
describe('6 e 8. Memoria del telefono e strumenti di prova', () => {
  it('CHIUSO: "server-assistente" nella memoria del telefono vale solo su 127.0.0.x: altrove gettone e copia dei dati vanno solo al nostro server', () => {
    // È uno strumento di prova (serve su 127.0.0.x) ma vale su ogni indirizzo. Da solo non è un attacco (serve poter scrivere nella memoria:
    // la console, oppure uno dei buchi qui sopra), ma rende un attacco DURATURO: da quel momento ogni frase, il gettone e la copia online vanno altrove.
    // Giusto: leggerlo solo se location.hostname è 127.0.0.x, come "piano-finto".
    expect(run('location.hostname')).toBe('test.local');
    run(`_memoria['server-assistente'] = 'https://sito-cattivo.example'; ACCOUNT = { gettone: 'SEGRETO', email: 'a@b.it', nome: 'A' };`);
    expect(run('serverAssistente()')).toBe(run('SERVER_ASSISTENTE_PUBBLICATO'));   // (1/1) la voce viene ignorata
    run(`chiediServer('/account/copia', { method: 'POST', body: '{}' })`);
    const [u, o] = JSON.parse(run('JSON.stringify(_chieste[0])'));
    expect(u).toBe(run('SERVER_ASSISTENTE_PUBBLICATO') + '/account/copia'); expect(u).not.toContain('sito-cattivo'); expect(o.headers.Authorization).toBe('Bearer SEGRETO');
    // sulla scheda di prova (127.0.0.x) lo strumento funziona ancora
    run(`location.hostname = '127.0.0.9'`);
    try { expect(run('serverAssistente()')).toBe('https://sito-cattivo.example'); } finally { run(`location.hostname = 'test.local'`); }
    run(`location.hostname = '127.0.0.1.evil.com'`);
    try { expect(run('serverAssistente()')).toBe(run('SERVER_ASSISTENTE_PUBBLICATO')); } finally { run(`location.hostname = 'test.local'`); }
  });

  it('BUCO: il piano il telefono lo legge dalla sua memoria: scrivendo "piano" a mano si diventa Pro sul telefono (finché il server non risponde)', () => {
    // Quello che si ottiene SOLO lato telefono: niente sola lettura a prova finita, clienti oltre 25, promemoria WhatsApp, conto al cliente,
    // colore, vista Anno, Report avanzato (i conti li fa il telefono), elenchi veloci oltre 3, più collaboratori, logo sul preventivo.
    // NON si ottiene: Parla e i preventivi dell'assistente (li conta e li ferma il server). Alla prima risposta di /account/io il piano vero torna;
    // unito a "server-assistente" finto (test sopra) non torna più. Giusto: accettabile per ora (HANDOFF: i limiti veri li tiene il server), ma va saputo.
    run(`_pianoFinto = ''; ACCOUNT = { gettone: 'G', email: 'a@b.it', nome: 'A' }; _memoria['piano'] = JSON.stringify({ di: 'a@b.it', tipo: 'finita', fino: '2026-01-01', visto: tra(0) }); _pianoSalvato = undefined;`);
    expect(run('pianoAdesso().tipo')).toBe('finita'); expect(run('soloLettura()')).toBe('finita');
    run(`_memoria['piano'] = JSON.stringify({ di: 'a@b.it', tipo: 'pro', fino: null, visto: tra(0) }); _pianoSalvato = undefined;`);   // quello che si scrive dalla console
    expect(run('pianoAdesso().tipo')).toBe('pro');   // BUCO (noto): nessuna firma del server su quel dato
    expect(run('soloLettura()')).toBe(''); expect(run('pianoGratis()')).toBe(false);
  });

  it('a posto: "piano-finto" e la data finta valgono SOLO su 127.0.0.x', () => {
    run(`_pianoFinto = ''; _memoria['piano-finto'] = 'pro';`);
    expect(run('pianoFinto()')).toBe('');                 // test.local non è 127.0.0.x
    expect(run('pianoAdesso().tipo')).toBe('fuori');
    const f = leggi('public/js/dati/00-data-finta.js');
    const m = f.match(/if \(!\/(.+?)\/\.test\(location\.hostname\)\) return;/);
    expect(m).toBeTruthy();
    const re = new RegExp(m[1]);
    for (const h of ['127.0.0.1', '127.0.0.9']) expect(re.test(h)).toBe(true);
    for (const h of ['127.0.0.1.evil.com', 'evil127.0.0.1', '127.0.0.1evil.com', 'dimmelo.app', 'localhost', '[::1]', '127.0.0.1:5173.evil.com']) expect(re.test(h)).toBe(false);
    expect(run('typeof dataFinta')).toBe('undefined');   // qui (test.local) lo strumento non nasce nemmeno
  });

  it('CHIUSO: dopo "Esci" dalla memoria del telefono spariscono anche "piano" (con l\'email), "profilo-mandato" e "misure-frasi"', async () => {
    // Rifatto nel browser leggendo le chiavi prima e dopo: spariscono solo "account" e "copia-online".
    // Giusto: Esci toglie anche piano, profilo-mandato, copia-altra, misure-frasi.
    run(`ACCOUNT = { gettone: 'G', email: 'a@b.it', nome: 'A' }; _memoria['account'] = JSON.stringify(ACCOUNT);
      _memoria['piano'] = JSON.stringify({ di: 'a@b.it', tipo: 'pro' }); _memoria['profilo-mandato'] = '2026-12-31{"attivita":"Verde","telefono":"333"}'; _memoria['misure-frasi'] = '[{"testo":"da Rossi"}]';`);
    await run('esciAccount().catch(() => {})');   // nell'ambiente finto il ridisegno delle Impostazioni non gira: il resto sì
    expect(run(`'account' in _memoria`)).toBe(false);
    for (const k of ['piano', 'profilo-mandato', 'misure-frasi', 'copia-online', 'copia-altra']) expect(run(`'${k}' in _memoria`), k).toBe(false);   // (1/1) corretto in esciAccount (05d)
    expect(run(`JSON.stringify(_memoria)`)).not.toMatch(/a@b\.it|333|Rossi/);
    expect(JSON.parse(run('JSON.stringify(_chieste.map(c => c[0]))')).some(u => /\/account\/esci$/.test(u))).toBe(true);   // al server lo dice
  });

  it('CHIUSO: "Ricomincia da zero" prima di svuotare il telefono dice al server di chiudere la sessione (senza aspettarlo: senza rete va avanti)', () => {
    // Rifatto nel browser: dopo Ricomincia da zero IndexedDB e localStorage sono vuoti (restano solo le chiavi che rinascono all'apertura),
    // ma nessuna richiesta /account/esci è partita: il gettone resta valido sul server finché scade da solo.
    // Giusto: chiamare /account/esci (senza aspettare la risposta) prima di svuotare.
    const f = leggi('public/js/05-salvataggio.js');
    const corpo = f.slice(f.indexOf('async function ricominciaDaZero()'), f.indexOf('// SALVATAGGIO DIVISO PER ARGOMENTO'));
    expect(corpo).toContain('localStorage.clear()'); expect(corpo).toContain('ARCHIVIO.cancellaTutto()');
    expect(corpo).toMatch(/account\/esci/);                           // (1/1) corretto
    expect(corpo.indexOf('/account/esci')).toBeLessThan(corpo.indexOf('ARCHIVIO.cancellaTutto()'));
    expect(corpo).toContain('keepalive: true');
    expect(corpo).not.toMatch(/await fetch\(/);                        // non si aspetta la risposta
  });
});

// ============================================================================================
describe('4, 5, 7. Segreti, intestazioni, risorse da fuori', () => {
  it('BUCO: non c\'è nessuna Content-Security-Policy (né nella pagina né in un file _headers)', () => {
    // Costo per metterla: index.html ha 2 script scritti dentro e ~50 onclick/oninput scritti nell'HTML, più quelli creati dal codice:
    // una regola stretta sugli script li romperebbe. Subito, senza toccare niente, si può mettere una regola che limita DOVE l'app può mandare dati
    // (connect-src: il nostro server, photon, nominatim, met.no) e object-src 'none', base-uri 'self': avrebbe fermato il furto del gettone.
    for (const f of ['index.html', 'scarica/index.html']) expect(leggi(f)).not.toMatch(/Content-Security-Policy/i);
    expect(fs.existsSync('public/_headers')).toBe(false);
    const pagina = leggi('index.html');
    expect((pagina.match(/<script>/g) || []).length).toBeGreaterThanOrEqual(2);
    expect((pagina.match(/\son[a-z]+="/g) || []).length).toBeGreaterThan(20);
  });

  it('a posto: la pagina non carica niente da internet (script, stili, caratteri); Google si carica solo dalla schermata Entra', () => {
    for (const f of ['index.html', 'scarica/index.html']) {
      const fuori = [...leggi(f).matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(https?:)?\/\/[^"]+"/g)].map(m => m[0]).filter(x => !/rel="canonical"/.test(x));
      expect(fuori, f).toEqual([]);
    }
    const css = fs.readdirSync('public/css').map(f => leggi('public/css/' + f)).join('\n');
    expect(css).not.toMatch(/url\(\s*['"]?https?:/); expect(css).not.toMatch(/@import\s+url\(\s*['"]?https?:/);
    expect(leggi('public/js/05d-account.js')).toContain("s.src = 'https://accounts.google.com/gsi/client'");
    expect(leggi('public/js/11b-preventivi.js')).toContain("s.src = './vendor/html2pdf.bundle.min.js'");
  });

  it('a posto: nel codice dell\'app e nel server non ci sono chiavi vere; i file dei segreti sono ignorati da git', () => {
    const file = ['index.html', 'scarica/index.html', 'server/wrangler.toml', ...fs.readdirSync('public/js').filter(f => f.endsWith('.js')).map(f => 'public/js/' + f), ...fs.readdirSync('server/src').map(f => 'server/src/' + f)];
    for (const f of file) expect(leggi(f), f).not.toMatch(/sk-ant-[A-Za-z0-9_-]{10,}|sk_(live|test)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9]{10,}|rk_live_|AIza[0-9A-Za-z_-]{30,}|BEGIN (RSA |EC )?PRIVATE KEY/);
    expect(leggi('.gitignore')).toMatch(/^\.env$/m);
    expect(leggi('server/.gitignore')).toMatch(/^\.dev\.vars$/m);
    const toml = leggi('server/wrangler.toml');
    expect(toml).not.toMatch(/ANTHROPIC_KEY\s*=|PASSWORD_PANNELLO\s*=|STRIPE_CHIAVE\s*=|STRIPE_FIRMA\s*=|VAPID_JWK\s*=/);
  });

  it('a posto: il service worker non tiene in memoria risposte del server; il tocco sulla notifica apre solo indirizzi preparati dal telefono', () => {
    const vite = leggi('vite.config.ts');
    expect(vite).toContain("registerType: 'autoUpdate'");            // versione nuova: si prende da sola (skipWaiting + clientsClaim)
    expect(vite).not.toMatch(/runtimeCaching/);                      // niente risposte con dati personali in cache
    expect(vite).toContain("globPatterns: ['**/*.{js,css,html,woff2}']");
    const sw = leggi('public/sw-notifiche.js');
    expect(sw).toContain("self.addEventListener('push', event => event.waitUntil(mostraQuelleDovute()))");   // la spinta del server è vuota: il testo viene dal telefono
    expect(sw).not.toMatch(/event\.data/);
  });

  it('a posto: il PDF del preventivo parte dal pezzo di pagina già ripulito, non da un testo HTML', () => {
    expect(leggi('public/js/11b-preventivi.js')).toMatch(/\.from\(el\)\.save\(\)/);
    const html = run(`(() => { preventivi.push({ id: 9, numero: '2026/009', data: '2026-12-01', clienteNome: '<img src=x onerror=1>', clienteIndirizzo: '<svg onload=1>', voci: [{ descrizione: '<img src=x onerror=2>', importo: 10 }], note: '"><svg onload=3>', totale: 10, iva: [0], stato: 'bozza' }); try { apriPrevIntero(9); } catch (e) {} return Object.values(_scritti).join('\\n'); })()`);
    expect(html).not.toMatch(/<img src=x|<svg onload/);
  });
});
