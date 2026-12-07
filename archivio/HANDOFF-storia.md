# Handoff — diario fino al 7/12/2026 (archivio)

> Copia intera del vecchio HANDOFF. Lo stato di oggi è in `../HANDOFF.md`. Qui restano le spiegazioni di come funzionano
> i pezzi (calendario, cronometro, condomini, preventivi, simulazioni) e le scelte grafiche fatte giorno per giorno.

Leggi questo file prima di toccare il codice.

## Dove siamo (aggiornato il 7/12/2026)

**Obiettivo:** dare l'app al fratello del titolare (giardiniere), unico utente per ora. Niente server per adesso.

**Piano di consegna (deciso il 7/12), in quest'ordine:**
1. [x] **App pulita** (49e9aaa): via la striscia "Prova grafica" e la barra rossa; "Aggiorna app" ora sta in
   Impostazioni › Versione dell'app. "Carica dati di prova" solo sul computer (`SUL_COMPUTER`: localhost / 127.0.0.1).
2. [x] **Segnala un problema** (56936d2): `00-registro-errori.js` (ultimi 30 errori sul telefono, avviso "Qualcosa non è
   andato" una volta per apertura; errori di rete annotati senza avviso) e `22-segnala.js` (controllo dei dati, testo da
   mandare su WhatsApp con versione, telefono, conteggi, errori: **mai nomi, telefoni o cifre**). Impostazioni › Segnala un problema.
3. [x] **Copia dei dati** (2ac520c): avviso "Copia dei dati" ogni 7 giorni (dopo i primi 3 lavori); "Salva copia" usa
   Condividi (WhatsApp, Drive, email) con un file `.txt` (Android non condivide i `.json`), altrimenti scarica il `.json`.
   Il ripristino accetta `.json` e `.txt` e chiede conferma prima. `ultimaCopia` resta salvata.
4. [x] **Chiave dell'assistente** (68fcddf): tutte le chiamate passano da `chiamaClaude()` in `05` (modello `claude-haiku-5-5`);
   contatore delle richieste del mese (`usoAI`, in Impostazioni › chiave); credito finito o limite di spesa → avviso chiaro
   una volta sola; chiave sbagliata → tolta. Tasto **Incolla** nella finestra della chiave.
   **Da fare dal titolare, non dall'app:** creare una chiave apposta per il fratello e mettere il limite di spesa sul sito Anthropic.
5. [~] **Settimana di prova** — parte finta fatta (02e786b): app vuota su `127.0.0.2`, dal 7 al 12/12 con data finta e risposte
   registrate. Corretti: stima dei costi dei lavori con un solo lavoro di esempio (ora servono almeno 3 lavori con i costi,
   `MIN_LAVORI_PER_STIMA`), promemoria scritto due volte, registrazione del service worker senza `.catch`.
   **Manca:** la prova del titolare su un **Android vero** (microfono, tasto Incolla, menu Condividi della copia).
6. [ ] **Installazione insieme al fratello.**

Poi, più avanti: server per le notifiche puntuali e per tenere la chiave fuori dal telefono.

**Fatto anche il 5-7/12:** nuova pagina Conti (`21-conti-pagina.js`: traguardo del mese, tasse e INPS da mettere da parte,
ore, grafico, spese) + Report; Profilo › Tasse e contributi (7 domande, `20-conti-calcoli.js`); preventivi Accettato/Rifiutato;
tutorial della prima volta; Guida aggiornata (capitoli Conti, copia, segnala, chiave).

**Prove sul computer:** `localhost` = la scheda del titolare (mai toccarla); `127.0.0.1` = prove con la demo;
`127.0.0.2` = app vuota "prima volta". La data finta (`?oggi=AAAA-MM-GG&ora=HH:MM`) ora vale su tutti i `127.0.0.x`.
`await import('/prove/aiuti.js')` dà `dici(frase)` (risposta registrata nelle Conferme, gratis) e `conferma(testo)`.
Test: `npm test` (294, tutti passano).

## Regole di lavoro

- Spiegazioni in italiano semplice: il titolare non sa programmare.
- Il codice è diviso in file: `public/js/` (comportamento), `public/css/stili.css` (stili), `index.html` (struttura). Vedi `MAPPA.md`.
- Prima di ogni commit: `npm test` e `npm run build` devono passare.
- Nessun `git push` finché il titolare non lo chiede esplicitamente (e non va mai proposto a fine lavoro).
- Per cambiamenti grandi, il titolare vuole prima le proposte e poi il codice.
- Dati solo sul telefono, letti e scritti solo tramite `public/js/dati/00-archivio.js` (oggi Dexie). Niente server per ora.

## Vocabolario dei pezzi (grafica uguale ovunque)

**Prima di disegnare o cambiare un bottone, un'icona o un colore, leggi `design/VOCABOLARIO.md`.**
Sono 17 regole scelte dal titolare il 2/12/2026 (pagine delle scelte: `prove/vocabolario.html` e `prove/bottoni.html`),
già applicate a tutte le schermate e ai fogli. Gli stili sono nei blocchi **"VOCABOLARIO (02/12)"** e, per ultimo,
**"FAMIGLIE DI BOTTONI (02/12)"** in fondo a `public/css/stili.css` (vincono su quelli più in alto). In breve:

- **Bottone principale:** arancione pieno, rettangolo con angoli `--raggio` (14 px), senza alone. Uno per schermata.
- **Angoli, una scala sola** (regola 18, scelta B il 3/12, `prove/angoli.html`): 0 righe e strisce · 3 barrette dei grafici ·
  6 etichette (`--r-tag`) · 10 bottoni, campi, chip (`--raggio`) · 12 carte dentro un riquadro (`--r-carta`) · 16 riquadri e barra in basso
  (`--r-box`) · 20 fogli e finestre (`--r-foglio`). Tondo pieno solo per stati, iniziali, numeretti, interruttori, pallini. Niente pillole
  per etichette e chip. Tondi annidati: dentro = fuori − margine. Blocco **"ANGOLI (03/12)"** in fondo a `stili.css` (con !important:
  è l'ultima parola sugli angoli). Conteggio: da 17 raggi diversi a 11 (quelli della scala, più 8 della barra "Aggiorna app").
- **Salvare** (regola 19, 3/12): cose nuove = tasto "Salva" sempre visibile; modifiche a cose esistenti = si salvano da sole
  con la spia "Salvato" (`segnaSalvato`, attributo `data-autosalva`). Modifica cliente non ha più il tasto Salva.
  **Difetto corretto il 3/12:** salvare "Modifica cliente" scriveva su TUTTI i lavori di quel cliente il "cosa c'è da fare"
  e la durata rimasti dall'ultimo "Nuovo lavoro" aperto. Ora Modifica cliente cambia solo nome, indirizzo e tipo dei lavori.
- **Bottoni secondari:** scuri, bordo sottile, icona arancione, stessi angoli, alti 48.
- **Ogni bottone sta in una sola famiglia** (regole 12-17): principale (arancione, alto 52), secondario, **barra di scelta**
  (2-3 voci fisse: Tema, Testo, Mese/Anno, Mattina/Pomeriggio), **quadrato con sola icona** (48, angoli 14; accanto a un
  principale è alto 52), **scritta arancione** (Indietro, Vedi tutti) e **Elimina** (secondario con scritta rossa, solo in fondo
  ai fogli). Un bottone nuovo prende la classe di una famiglia; non si inventano stili nuovi.
  Il fondo dei bottoni scuri è `--fondo-tasto` (carta sulle schermate, sfondo dentro i riquadri).
- **Fatto / Pagato:** cerchio arancione senza scritta (vuoto = da fare, pieno = fatto). Dopo "Pagato" c'è sempre "Annulla".
- **Icone:** solo a linea, mai emoji. Nel codice: `iconaLinea('calendario' | 'persona' | 'casa' | 'avviso' | 'piu' | 'indietro' | 'avanti' | 'ok' | 'ripeti' | 'cestino')`. Niente frecce o spunte scritte come testo (← ↷ ✓) in `01-base-conti-e-clienti.js`.
- **Fogli:** X in alto a destra; la freccia a sinistra solo per "indietro".
- **Chip** (Taglio erba, 50 €, Oggi…): a pillola = suggerimenti che riempiono un campo. Le impostazioni con 2-3 voci usano la barra di scelta.
- **Margini:** 20 px ai lati (`.gutter`). **Tocco minimo:** 48 px (`--tocco`), anche se il disegno è più piccolo.
- **Colori, un significato ciascuno:** arancione = azione/fatto/note; giallo = ti devono soldi o avviso non urgente;
  rosso = in ritardo/urgente **oppure Elimina**; verde = soldi entrati; grigio = spese, bozze, passato. Niente verde WhatsApp.
- **Parole:** si dice "lavoro" ("Nuovo lavoro") e "Guadagno" (mai "Utile" o "Margine netto").
- **Carta del lavoro sotto il calendario** (versione B, 3/12): "OGGI" in una striscia scura; lineetta del colore del cliente a sinistra; nome e prezzo, ora · lavoro, indirizzo; sotto tre tasti in un rettangolo: Vai (navigatore), tempo, Fatto.
- **Lasciati così di proposito:** i tondi con le iniziali dei clienti. (La barra rossa "Aggiorna app" è stata tolta il 7/12.)

## Cos'è l'app

PWA per un giardiniere (artigiano che lavora da solo). Parte vuota, senza dati di esempio.
Pubblicazione: push su `main` → GitHub Pages. Sul telefono: Impostazioni › Versione dell'app › "Aggiorna app".
Sviluppo in locale: server `vite` già avviato dal titolare sulla porta 5173. `localhost:5173` e `127.0.0.1:5173`
hanno **dati separati**: il titolare di solito usa `localhost`, le prove si fanno sull'altro (mai reset o dati finti nella sua scheda).
Sul telefono (stesso Wi-Fi): `http://192.168.1.51:5173`.

## Trappole da ricordare

- **`$` esiste solo dopo metà dello script.** Codice che gira al caricamento prima di quella riga non può usare `$`, `soglie`, `NOTIFICHE` o altre `const` definite più in basso: blocca tutta l'app. Usa `document.getElementById` oppure una funzione chiamata dopo.
- **Anti-flash:** non chiamare `disegnaCorrente()` da `oninput`, `onchange` o `onclick`. Aggiorna solo il DOM necessario. Le animazioni di comparsa non devono partire da trasparente (`apri` ora scorre soltanto).
- **Specificità CSS:** le regole più avanti nel file vincono su quelle precedenti. Se una modifica non si vede, cerca un'altra regola dello stesso elemento.
- **Calendario a rotella:** la striscia deve essere `position: relative` (riferimento per i calcoli). Le caselle devono essere `position: relative` (riferimento per i pallini). Se la vista è nascosta quando si disegna, la larghezza è zero: il centraggio si ripete con `ResizeObserver`.
- **Giorni della settimana:** `NOMI_GIORNI` parte da lunedì. Per l'indice usa `(dt.getDay() + 6) % 7`, non `getDay()`.

## Dati salvati

Il database è in `public/js/dati/00-archivio.js`. Il salvataggio è in `05-salvataggio-e-note-rapide.js`, diviso per argomento: `dbSalvaLavori`, `dbSalvaSoldi`, `dbSalvaNote`, `dbSalvaInbox`, `dbSalvaPreventivi`, `dbSalvaImpostazioni`. `dbSalva()` le chiama tutte.

Salvati: lavori (con dentro i dati dei clienti), pagamenti, spese, spese stellate, spese ricorrenti, note rapide, inbox, storico, preventivi, zona, cronometro, stelle lavori, `datiAttivita`, impostazioni (durate, ore della giornata, costi rapidi, costo orario con la chiave `impostazioniLavoro`).

**Non cambiare i nomi delle 21 chiavi:** i dati già salvati sul telefono si ritrovano solo con quei nomi.

Campi aggiunti il 2/12/2026 (dentro le chiavi esistenti, nessuna chiave nuova):
- nel lavoro: `sessioni` (giornate del cronometro `[{ data, ore }]`), oltre a `cronoOre` e `oreVere` che c'erano già;
- in `extra[nome]`: `semestrale` può essere `true`, `false` (scelto di no) o mancare (= decide il tipo: Condominio → sì);
- in `datiAttivita`: `condominiV` (segno che l'aggiornamento dei condomini è già stato fatto).
- Fuori dal database, in `localStorage`: `apertureApp` (conta le aperture per i nomi sotto le icone di "Parla").

Cambiati il 3/12/2026 (stesse chiavi):
- `prevDati` ha una forma nuova con `v: 2` (ora, minimo, viaggio, scelti, lavori, difficile, scarti, materiali, noleggio,
  aiutante, arrotonda, sconto, note). I dati del questionario vecchio si convertono quando servono (`prevDatiV2`).
- in `datiAttivita`: `ivaScelta` (l'IVA è stata scelta davvero, anche "Nessuna").
- nelle voci dei preventivi: `listino` / `stima` / `corretta` / `imparata`.

## Calendario (prima pagina)

- Cinque viste (`templateCalendario`): `mensile` (predefinita), `per-settimane`, `agenda`, `rotella`, `anno`. Si scelgono da Impostazioni. Scegliendone una si parte dal mese di oggi.
- **Pallini** (`puntiGiorno`, usata da tutte le viste): rossi = pagamenti in scadenza, blu = lavori da fare (o colore del cliente se ne ha uno), arancio = note, grigi = lavori fatti. Massimo 12, poi `+N`.
- **Pagamento rosso:** compare il giorno in cui il cliente diventa rosso (primo lavoro non pagato + `soglie.rosso` + 1 giorni), come l'avviso.
- **Giorno di oggi:** cornice arancione da 1 px, angoli arrotondati, senza riempimento.
- **Giorno selezionato:** cornice arancione, senza sfondo pieno.
- **Mensile:** tasto "‹ Anno" sopra la griglia se il mese è stato aperto dal calendario Anno.
- **Agenda:** una settimana alla volta, lineetta a sinistra del giorno scelto, lavori a destra. Il tasto in fondo mostra il mese intero.
- **Rotella:** tutto l'anno, centrata su oggi all'apertura, con effetto a fisarmonica (il centro più grande).
- **Anno:** 12 mesi con i giorni colorati per intensità.
- **Riquadro in cima alla home ("Prossimo giorno"):** mostra un giorno alla volta con i suoi lavori, cambiabile con lo scorrimento orizzontale. Lo stesso riquadro mostra gli avvisi di pagamento del giorno.

## Barra sotto il calendario

Quattro icone grigie, senza nome. Si accendono (colore + numero) solo quando c'è qualcosa.
- Avvisi: giallo, rosso se c'è qualcosa di urgente.
- Conferme: arancione.
- Note: arancione.
- Nuovo (+): sempre grigio, apre "Cosa vuoi aggiungere?" (Nuovo lavoro, Nota, Spesa, Pagamento, Sposta lavoro), con icone a linea.
- Nelle prime 10 aperture dell'app hanno il nome sotto (chiave `apertureApp` in localStorage). Tenendo il dito su un'icona compare il nome senza aprirla.

## Scheda Clienti

- In alto a destra: Rubrica e Nuovo, con lo stile delle icone del calendario.
- Riepilogo: "Ti devono" con il totale e, sotto, i tipi che devono soldi (solo quelli con importo).
- Lista: "Da sollecitare" (etichetta gialla o rossa), "In regola", "Tutto pagato". Ogni gruppo è diviso per tipo.
- Messaggio e Chiama: bottoni secondari scuri (icona di Chiama rossa se il ritardo è lungo). "Pagato": cerchio come "Fatto".

## Cronometro dei lavori (tempo vero di ogni lavoro)

- **Sulla carta del lavoro:** tasto ▶ (scuro, icona arancione) accanto al cerchio "Fatto". Tocco = parte / pausa / riprende;
  dito tenuto premuto sul tasto mentre il tempo scorre = **"stacco per oggi"** (il lavoro resta da finire).
  Sotto il nome il tempo che scorre al secondo (`[data-crono]`, aggiornato ogni secondo solo ad app aperta).
- **Il cerchio "Fatto" ferma anche il tempo** (in `segnaFatto`). Niente tasto stop separato (il rosso è solo per i ritardi).
- **A voce** come prima: "inizio da Rossi", "pausa", "riprendo", "stacco", "ho finito" (`06-assistente-ai.js` → `09`).
- **Ore dette a voce** (cronometro dimenticato, 3/12): "ho lavorato 8 ore da Rossi, ho finito" → Fatto con 8 ore su oggi;
  "6 ore e mezza, domani continuo" → come lo stacco; "da Rossi 3 ore" → solo le ore. L'assistente mette `ore` e
  `azione` ('fine' | 'stacco' | 'ore') nell'operazione "tempo"; se l'AI non mette il numero lo capisce `oreDaTesto`.
  Le esegue `segnaOreDette` (`09`); se il cronometro era acceso su quel lavoro vince il numero detto e il cronometro si
  spegne. Le ore si scrivono con `registraOre`, lo stesso pezzo usato dal cronometro. Sempre "Annulla".
  Le ore vanno sempre su **oggi** ("ieri ho fatto 8 ore" non è ancora gestito).
- **Barretta in cima alla home:** solo quando il cronometro è dimenticato acceso (domanda "a che ora hai finito?").
  Mentre il tempo scorre c'è un pallino arancione su "Calendario" nella barra in basso.
- **Giornate separate:** ogni stacco/fine salva `l.sessioni = [{ data, ore }]` (una per giorno) oltre al totale
  `cronoOre`/`oreVere`. La carta di un lavoro iniziato mostra "giorno N · finora X di Y previste".
  Un lavoro già iniziato (con giornate) non viene mai spostato a oggi quando riparte.
- **Conti:** "Ore di lavoro" del periodo conta le giornate nel loro giorno (un cantiere di mesi si divide mese per mese);
  "Guadagno all'ora" usa le ore dei lavori finiti nel periodo (`oreFatti`). Test in `tests/cronometro.test.js`.
- **Stacco = il lavoro continua il prossimo giorno di lavoro** (`continuaDopo`): stesso lavoro (niente doppioni, il prezzo
  non raddoppia), le ore fatte restano nelle giornate. Lavoro di un giorno → cambia `data`; cantiere arrivato all'ultimo
  giorno previsto → si aggiunge un giorno a `date`; cantiere con altri giorni già in calendario → non si sposta.
  Modo `'salva'` = solo ore, senza spostare (cambio lavoro, Fatto sulla carta). "Annulla" rimette tutto com'era.
- **Ore al minuto** (`alMinuto`), niente quarti d'ora; minimo 1 minuto. Si leggono come "2 h 13 min" (`fmtDurata`):
  nel riepilogo del lavoro ("Tempo di lavoro" + una riga per giornata) e nella lista dei lavori della scheda cliente.
- Il tempo si conta dagli orari (inizio, pause), non serve tenere l'app aperta.

## Condomini: pagano a giugno e dicembre

- `pagaASemestri(nome)` in `logica/01-soldi-e-conti.js`: sì se `extra[nome].semestrale === true`; no se `=== false`
  (scelto di no); **se non è mai stato scelto, sì per ogni Condominio**. Senza mesi scelti valgono giugno e dicembre.
- Un condominio è "in ritardo" solo dopo la scadenza (30 giugno / 31 dicembre): conto, avvisi, etichetta "paga a giugno",
  e anche il pallino rosso del calendario (`giornoRossoDi` parte dalla scadenza).
- Foglio: scegliendo "Condominio" giugno e dicembre sono già accesi ("Paga ogni:" in Impostazioni avanzate); si cambiano toccando i mesi.
- Il 2/12/2026 i condomini già salvati senza mesi sono passati a giugno/dicembre (`aggiornaCondominiSemestrali`, una volta sola, segno `datiAttivita.condominiV`).
- Cliente con colore: bordo sinistro di quel colore.
- Ricerca fissa in alto.

## Durate lavori e limiti

- Durate in ore, scelte come ore, giorni o mesi (mesi + giorni in più). Massimo 10 durate.
- Un mese = `giorniMese()` giorni di lavoro, default 24, impostabile con ⚙ accanto a "mesi". Salvato in `datiAttivita.giorniMese`.
- Liste di personalizza con massimo 30 voci: Tipi di cliente, Lavori comuni, Tipi di spesa.

## Preventivi e questionario prezzi (3/12/2026)

- **Prima volta** (nessun prezzo e "Salta per ora" mai toccato): solo la schermata di benvenuto (`prev-benvenuto`),
  con "Imposta i prezzi" e "Salta per ora". Dopo: in alto a destra il tasto prezzi, invito arancione "Imposta prezzi"
  finché non compilato, poi solo l'icona dell'etichetta (famiglia 15). Pagina di prova: `prove/tasto-prezzi.html`.
- **Nuovo preventivo solo con Parla** (scelta A di `prove/preventivi-inizio.html`): il riquadro "Nuovo preventivo"
  (`#prev-bar`) ha la classe `chiusa` e compare solo in modo "scrivi" (Parla tenuto premuto) o dopo aver parlato.
  Finché ci sono meno di 3 preventivi, in cima la riga "Tocca Parla…". Elenco: "N da mandare" (bozze) ed etichetta
  verde "Mandato" (`stato: 'inviato'`).
- **Questionario** in `public/js/12-questionario-prezzi.js` (proposta: `prove/questionario.html`). Una domanda per
  schermata: (controllo Profilo) → ora → minimo → viaggio → lavori → un prezzo per ogni lavoro scelto → difficile →
  voci extra → regole → prova con 3 esempi (`qProve`, `prevCalcolaEsempio`). Se già compilato si apre il riepilogo,
  da cui si cambia una cosa sola. "Troppo poco/Troppo" nella prova riporta alla domanda di quel lavoro.
- **Lavori:** i 12 più richiesti (`Q_LAVORI`, con esempio e ore di partenza) + quelli dei "Lavori più comuni" del
  Profilo non tra i 12 (`qDalProfilo`; Vigneto ha il suo esempio in `Q_LAVORI_NOTI`) + "Un lavoro che non c'è"
  (id `tuo-…`, unità a scelta: ora, m², metro, pezzo, giornata, cifra fissa). Il prezzo di partenza = ore × tariffa e
  segue la tariffa finché il lavoro non è toccato.
- **Blocco Profilo:** `prevProfiloMancante()` (nome, P.IVA valida, telefono valido, indirizzo, IVA scelta). Senza questi
  `prevServeProfilo()` apre il controllo prima di Parla e prima di generare; dopo "Continua" il preventivo riparte.
- **Assistente:** `promptPreventivo()` con i prezzi scritti in frasi (`prevDatiTesto`). Può fare **una** domanda
  (`domanda` con 3 risposte, `mostraDomandaPrev`); la seconda volta deve stimare. Ogni voce ha `listino` o `stima`
  (etichette nell'anteprima). Una stima corretta a mano, al salvataggio, propone di entrare nel listino
  (`prevVoceDaImparare`: se la descrizione dice le ore impara il prezzo all'ora). Test: `tests/questionario.test.js`.

## Simulazione utente (4/12/2026)

Sei giri con un utente finto ("Marco") su 127.0.0.1 e l'assistente vero; resoconti in `reports/simulazione-*.md`.
Il giro 6 è il primo senza errori gravi. Correzioni principali (test in `tests/simulazione-correzioni.test.js`):
- **Copia dei dati completa** (versione 2: campo `archivio` con tutte le 21 chiavi; il ripristino le rimette e riapre
  l'app, `ARCHIVIO.leggiTutto` / `sostituisciTutto`). Le copie versione 1 si leggono come prima.
- **Scelte del Profilo che si perdevano a ogni apertura** (TIPI, TIPI_SPESA, LAVORI_COMUNI, giorniLavoro, soglie,
  coloriMiei): ora dentro `impostazioniLavoro`.
- Nomi dei clienti confrontati senza ordine, parentesi e titoli (`nomeChiave`, `trovaCliente`); rinominare un cliente
  aggiorna anche preventivi, note rapide e cronometro.
- WhatsApp con il 39 una volta sola (`numeroWhatsApp`); doppio tocco su "Conferma" bloccato (`cartaGiaFatta`);
  "oggi" riletto al rientro nell'app (`aggiornaOggi`); numero dei preventivi che riparte ogni anno (`nuovoNumeroPrev`).
- Voce: ora precisa ("alle 9" → 09:00), frasi vuote ignorate, "tutto il giorno / tre giorni", "ogni due settimane"
  (`RIPETI['2sett']`), "ogni mese pago…" = costo fisso, pagamento più alto del dovuto chiesto due volte.
- Eliminare (lavoro e cliente) si fa allo stesso modo: tieni premuto, poi "Annulla".
- Da guardare: un lavoro "ogni 2 settimane" messo a dicembre si ripete per 12 mesi, anche d'inverno.
- **Dopo la prova sul telefono (4/12, dati demo):** promemoria con un giorno anche se nomini un cliente (prima nota sul
  lavoro); "lunedì 14" vale il numero (ricerca nelle prossime 4 settimane), se non combacia vince il giorno e la carta
  lo dice (`avvisoGiornoNumero`); spostare allo stesso giorno o "al lunedì dopo" = settimana dopo (`lavoroDaSpostare`);
  costo di un cliente sul lavoro di oggi, poi l'ultimo fatto (`lavoroPerCosto`), voci visibili sotto "Costi";
  pagamenti con nota (`p.nota`) ed elenco "Pagamenti" nella scheda cliente, "ha dato X € in più"; "Scarica PDF" del
  preventivo con html2pdf 0.10.1 caricato da cdnjs solo quando serve (senza rete: stampa), icona stampa.
- **Promemoria (4/12, versione A di `prove/promemoria.html`, senza sfondo giallo):** carta-nota con cornice gialla
  (`cartaMemo`) prima dei lavori, sotto il calendario e nel foglio del giorno; cerchio = fatto (con Annulla); toccandola
  il foglio piccolo `apriMemo` (cosa, dettagli, giorno, Fatto, Elimina tieni premuto). I promemoria del formato vecchio
  (`memo` = testo, nome vuoto, come nella demo) si convertono in `normalizzaPromemoria()`. **Trappola:** nella demo i
  lavori normali hanno `memo: ""` (stringa vuota): restano lavori, va solo tolto il campo (c'è un test).
- **Pagamenti e costi legati a un lavoro (4/12):** nelle Conferme "Per quale lavoro?" (`opzioniLavoro`, `htmlPerQualeLavoro`,
  già scelto se detto a voce: `lavoroDetto`); un acconto per un lavoro da fare resta messo da parte (`conto().acconti`) e
  vale quando il lavoro è fatto; `conto().coperture` dice cosa ha pagato ogni pagamento (scheda: "→ …", Mostra meno).

## Simulazione veloce (copione, 4/12/2026)

Tre pezzi, da usare dopo ogni modifica:
1. **Frasi a voce** (`npm test`, gratis): `tests/voci.json` = 43 frasi con il risultato atteso sui clienti della demo;
   `tests/voci-registrate.json` = le risposte dell'assistente registrate; `tests/voci.test.js` controlla che l'app le
   trasformi nell'operazione giusta. **Dopo aver cambiato le istruzioni dell'assistente** si registrano di nuovo:
   su `http://127.0.0.1:5173/?oggi=2026-12-04` con la demo caricata, in console `await import("/prove/copione.js")`,
   poi `await registraVoci()` (circa 1 minuto, assistente vero) e si salva il risultato in `tests/voci-registrate.json`.
2. **Data finta** (`public/js/dati/00-data-finta.js`, solo su 127.0.0.x): `?oggi=AAAA-MM-GG` (e `&ora=HH:MM`) fa partire
   l'app in quel giorno; durante una prova `dataFinta.vaiA("2027-01-08", "18:00")`.
3. **Copione dei due mesi** (`prove/copione.js`, nel browser su 127.0.0.1): `await eseguiCopione()` = 17 passi (lavori,
   doppio tocco, frasi vuote, acconto, pagamenti, costi, costi fissi, promemoria, date, cronometro, mezzanotte, copia dei
   dati, cambio d'anno) con le risposte registrate; restituisce la tabella passato / non passato in circa 20 secondi.
   Ogni errore nuovo trovato va aggiunto come passo.

## Da fare

### Piano "da squadra di esperti" (deciso col titolare il 3/12/2026, dopo il confronto con Jobber, Housecall Pro, ServiceM8)

- [x] La pagina si spostava di lato mentre una schermata entrava scivolando (blocco "PULIZIA (03/12)" in `stili.css`).
- [x] Testi in una scala sola di 8 gradini, e "Grandezza del testo" che funziona (vocabolario, regola 20).
- [x] Allineamenti, prima parte: calendario a settimane con colonne uguali e riga L M M G V S D; barre di Conti
  "Come lavoro" della stessa lunghezza; telefono nella scheda cliente che non si spezza più; nomi dei clienti su due
  righe invece di tagliati.
- [x] **Testi professionali** (3/12): tutte le proposte di `prove/testi.html` applicate e **confermate dal titolare** (regola 21 del vocabolario).
  "Fabbrica" ora è "Azienda": i dati salvati si aggiornano da soli all'avvio e dopo un ripristino (`aggiornaTipoAzienda()`).
  Lasciati com'erano: "80 € all'anno" nelle spese (giusto: è una spesa che si ripete ogni anno) e "No" nel pallino senza colore (non ci sta "Nessuno").
- [x] **Clienti** (3/12, versione A di `prove/clienti-righe.html`): una riga sola per cliente (iniziali, nome, "da 180 giorni · 6 lavori",
  cifra, cerchio Pagato). Messaggio e Chiama solo nella scheda. Stile nel blocco "RIGHE DEI CLIENTI (03/12)".
- **Pagine di prova**: il pannello del browser apre i file `prove/*.html` senza far girare gli script. Il contenuto va scritto
  dentro la pagina, non disegnato da uno script (altrimenti si vede solo l'introduzione).
- [x] **Al tocco** (3/12): doppia vibrazione su Fatto e Pagato (`vibraConferma`), una più lunga quando si elimina
  (`vibraElimina`); i tasti si abbassano quando premuti, le righe degli elenchi si scuriscono (blocco "AL TOCCO (03/12)").
  Su iPhone il browser non fa vibrare.
- [x] **Schermate vuote** (3/12, versione B di `prove/vuoti-avvisi.html`): titolo corto + frase d'esempio da dire in un riquadro
  tratteggiato (toccandola parte il microfono) sotto il calendario, nel foglio del giorno e in Preventivi. Mentre l'assistente ci pensa,
  sotto Parla c'è la sagoma grigia del lavoro (`sagomaAI` in 06). L'esempio sparisce dopo 5 volte che l'assistente ha capito
  (`VOCI_PER_IMPARARE` in 02, conteggio `vociCapite` sul telefono): resta solo il titolo.
- [x] **Avvisi** (3/12, versione B): niente più bolla col numero; sotto Parla una riga con le parole ("12 clienti in ritardo · 17 da segnare",
  `fraseAvvisi` in 02), gialla o rossa, solo quando c'è qualcosa. Sotto, 3 tasti sempre col nome: Conferme, Note, Nuovo.
- [x] **Calendario** (3/12, versione A di `prove/calendario.html`): oggi è un tondo pieno del colore dell'app; al massimo 3 pallini
  e poi "+"; promemoria = cerchietto giallo vuoto; pioggia = goccia nell'angolo (non più la casella azzurra); giorni di riposo
  (Profilo › Giorni in cui lavoro) col numero grigio. Vale anche per il calendario dentro i fogli. Blocco "CALENDARIO (03/12)".
- [x] **Barra in basso** (3/12, versione C): piatta a 5 posti con **Parla al centro** (id `ai-mic`, spostato dalla Home). In Preventivi
  Parla fa il preventivo (`avviaMicPrevBar`). "Scrivi invece di parlare" sta nel riquadro di ascolto (`mic-box-scrivi`) e apre la casella
  sotto il calendario. **Da provare sul telefono vero nei primi giorni, coi guanti**: se non convince si torna alla A (stessa barra, 4 posti).

### Importante (deciso dal titolare il 3/12/2026)

- **Controllare i dati veri dopo il difetto di "Modifica cliente"** (corretto il 3/12): i clienti modificati prima del 3/12
  possono avere tutti i lavori con lo stesso "cosa c'è da fare" e la stessa durata. Se succede, si recupera da una copia
  di sicurezza fatta prima della modifica, altrimenti va sistemato a mano.

- **Ore dette a voce per un giorno passato.** Oggi le ore dette a voce vanno sempre sulla giornata di **oggi**:
  "Ieri ho fatto 8 ore da Rossi" non è gestito (le 8 ore finirebbero su oggi). Serve: l'assistente riporta il giorno
  detto (`data`), `segnaOreDette` in `09-zona-inizio-cronometro.js` lo usa al posto di `tra(0)` per la giornata e per
  trovare il lavoro di quel giorno (anche se già segnato Fatto), e lo stacco continua dal giorno dopo quello detto.
  Aggiungere i test in `tests/cronometro.test.js` (blocco "ore dette a voce").

### Prossimi passi (3/12/2026 — superati dal piano del 7/12 in cima al file)

1. **Provare sul telefono vero** (versione pubblicata, commit 71be7ff o successivi). Lista completa in
   **"Prova sul telefono"** qui sotto. Poi farla usare al giardiniere per una settimana.
2. **"Parla" dall'icona dell'app** (scorciatoia Android: dito sull'icona → microfono subito). Rimandato dal titolare
   a più avanti; quando si riprende, prima una proposta, poi il codice.
3. **Chiave AI sul server** (vedi Lavoro tecnico): obbligatorio prima di dare l'app a un secondo artigiano.
4. **File per Oneclick** (fatture del commercialista): solo dopo aver verificato col commercialista che Oneclick
   importa Excel/CSV. Le fatture restano fuori dalla beta.

### Da scegliere (pagine di prova già pronte)

- **Barra in basso:** `prove/barra.html`, tre versioni (A piatta con pillola dietro l'icona, B isola compatta solo icone,
  C solo lineetta). Consigliata A. Il titolare non ha ancora scelto (è passato agli angoli). Con la scala degli angoli
  (regola 18) la pillola della A diventerebbe un rettangolo da 10.
- **Doppioni da riunire** (scelta più grossa, prima una proposta): due fogli "Nuova spesa" diversi (dal "+" = `ns-pop`,
  da Conti = `spesa-pop`) e tre modi di scrivere una nota ("Nuova nota" dal "+", "Note rapide" sotto Parla, nota veloce).
- **Piccoli casi rimasti fuori dalle famiglie di bottoni:** il tondino "i" dei Preventivi (22 px) e il tasto "ore/giorni"
  della durata.

### Prova sul telefono (da fare prima di tutto il resto)

Sul telefono i dati sono quelli veri: non si azzera niente, si fa prima una copia.
1. **Copia di sicurezza:** Impostazioni → Copia dei dati → "Salva una copia" (file `lavori-copia-AAAA-MM-GG.json` nei
   download). Mandarla a sé stessi (WhatsApp o email): se il telefono si rompe, i dati sono lì.
2. **Aggiornare l'app:** Impostazioni › Versione dell'app › "Aggiorna app". Controllo: in Impostazioni → Tema c'è "Automatico".
3. **Difetto di Modifica cliente (corretto il 3/12):** in Clienti aprire i clienti modificati in passato e guardare l'elenco
   dei lavori. Se tutti hanno la stessa descrizione (e la stessa durata), il difetto li ha toccati. Prezzi, date e pagamenti
   sono intatti. Rimedio: a mano (aprire ogni lavoro → "Cosa c'è da fare"), oppure "Ripristina da una copia" fatta PRIMA
   della modifica — ma il ripristino rimette TUTTO com'era quel giorno e cancella quello che è stato fatto dopo.
4. **Da provare, con i guanti e al sole:**
   - Calendario: carta del lavoro (Vai apre il navigatore; Inizia/tempo/Fatto; dito tenuto su Inizia mentre il tempo
     scorre = stacco per oggi); striscia OGGI con il totale.
   - A voce: "ho lavorato 3 ore da …" (solo ore), "ho finito da …, 2 ore" (Fatto), "… domani continuo" (stacco).
   - Salvare: Nuovo lavoro / spesa / pagamento hanno Salva sempre visibile; Modifica cliente, dettaglio lavoro, una spesa
     già salvata e Impostazioni si salvano da soli e mostrano "✓ Salvato" in alto.
   - Aspetto: angoli (regola 18), margini a 20, tasti da 48, tema chiaro al sole, nomi lunghi che vanno a capo.
   - Preventivi (3/12): benvenuto la prima volta; questionario prezzi coi guanti (tasti − e +, "Non so", la prova
     con 3 esempi); un preventivo vero a voce: se manca la misura deve chiederla; etichette "Dal tuo listino" /
     "Stima · controlla"; correggere una stima e salvare → deve proporre di metterla tra i prezzi.
     **Mai provato con l'assistente vero**: controllare che i prezzi tornino con quelli del questionario.
5. Annotare cosa non va (anche con una foto dello schermo) e riportarlo nella sessione successiva.

### Funzionalità

- **Pressione lunga su lavoro in scheda cliente → menu rapido:** non prioritario, lasciare per ora.

### Da rifinire

- **Provare il vocabolario sul telefono vero** (`http://192.168.1.51:5173`): margini a 20 (su 375 px il titolo "Mercoledì 2 dicembre" va su due righe, ma succedeva anche a 16), bottoni con i guanti, tema chiaro al sole.
- **Dimensioni:** Conti, Preventivi e barra in basso ancora da rimpicciolire/riequilibrare.
- **Nuovo look:** scaletta in `design/NUOVO-LOOK.md`. Ramo `nuovo-look` già iniziato ma non pubblicato.
- **"Margine netto" tolto da Conti:** era soldi entrati nel periodo − spese. Se serve, riportarlo con un nome chiaro (es. "Soldi entrati meno spese").

### Lavoro tecnico

- **Costi dentro un lavoro:** da spostare nel livello dati (ancora nel livello UI).
- **`calcolaAvvisi`:** da dividere in calcolo e disegno.
- **Chiave AI:** da spostare sul server con Supabase. Per ora accettata sul telefono.

### Bug residuo

- **BUG-21:** timeout "cancella tutto" in Impostazioni fa un ridisegno spurio dopo 4 secondi se si chiude la riga prima che scada. Impatto bassissimo, accettato.

### Idee per più avanti (non costruire ora)

- **Colore per tipo di cliente:** bordo sinistro della carta del lavoro colorato per tipo (privati, condomini, fabbriche…).
- **Dettatura senza parole chiave:** riconosce dati dalla forma (numero con "euro" = prezzo, "via/piazza/corso" = indirizzo, nome cliente già salvato = nome). Utile intanto: schema parole chiave mostrato quando si apre il microfono.
- **Scelta tipo cliente:** forse più piccola; fare una ricerca su come la fanno le app migliori.
- **Abbonamento a pagamento:** mensile o annuale, dopo prova gratuita. Da pensare: cosa resta gratis, durata prova, pagamento con Google Play, cancellazione dall'app, informativa privacy.
- **Iscrizione** con Google o email al primo avvio (quando ci sarà il server).

### Da decidere

- **Altre impostazioni — prezzo fisso:** si scrive da solo. Da decidere se aggiungerlo.
- **Colore per tipo e colore per cliente:** tenerli entrambi o scegliere uno solo?

## Come provare nel browser

- Prove sempre sull'indirizzo che il titolare non sta usando (di solito `127.0.0.1:5173`).
- Dati di prova: aggiungi lavori con `id >= 99900` e rimuovili prima di finire (`lavori.splice` + `dbSalva()` + `tutto()`).
  Se modifichi un lavoro esistente per provare (es. il cronometro), salvane una copia prima e rimettilo com'era.
- Per un telefono simulato usa il preset `mobile` del browser, poi `desktop` quando finisci.
- Controlla la sintassi con `node --check public/js/<file>.js` (il codice è diviso in file).
- Gli stili in `public/` non si ricaricano da soli: dopo una modifica al CSS ricarica la pagina.
- Test automatici: `npm test` (294 al 7/12, in `tests/`; l'orologio del cronometro è fermo a mezzogiorno). Il cronometro ha i suoi in `tests/cronometro.test.js`.

- [x] **Tasti con icona in alto uguali** (3/12): blocco "TASTI CON ICONA IN ALTO (03/12)" in stili.css; da 7 aspetti diversi a 2 (bianco / arancione per "nuovo").
- [x] **Conti, Mese/Anno** (3/12): in alto a destra accanto al titolo, alto 36 e più largo (area da toccare 48). Blocco "CONTI: MESE / ANNO".
  Frecce del periodo a 36 (prima 48) con freccia 18, mese più grande (17, carattere dei titoli); area da toccare 48.
- [x] **Proporzioni, passo 1** (3/12, confermato dal titolare): 3 pesi (600/700/800; b e strong fissi a 800), titoli di sezione a 20, cifre sempre 800
  (15 · 17 · 24 · 40), ultimi testi fuori scala portati a 11/13. Confronto: http://127.0.0.1:5173/prove/prima-dopo.html
  Per un nuovo confronto prima/dopo: copiare `public/css/stili.css` in `public/css/zz-stili-prima.css` PRIMA di cambiare lo stile,
  poi aprire la pagina; a confronto finito cancellare la copia (ora è cancellata).
- [x] **Proporzioni, passo 2** (3/12): altezze 36 (tasti piccoli in testa) · 44 (chip, barre di scelta) · 48 (tasti, campi, righe a una linea)
  · 52 (principale) · 56/64 (righe). Restano fuori apposta: tondino "i" 22, pezzi di Mese/Anno 28, casella della rotella 32, barra rossa provvisoria.
  Blocco "PROPORZIONI 2 (03/12)".
- [x] **Proporzioni, passo 3** (3/12, confermato dal titolare): spazi sulla scala 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48, a metà strada il più piccolo
  (da 18 valori a 12, di cui 1–2 px per i dettagli fini). La Home è più compatta: la carta di oggi sale di 15 px.
  Blocco "PROPORZIONI 3 (03/12)". Il confronto ora mostra solo il passo 3 (`zz-stili-prima.css` = stile dopo i passi 1 e 2).
- [x] **Calendari: una testa sola** (3/12): Home, "Scegli il giorno", "Sposta" e Conti con la stessa banda scura
  dietro (angoli 12, alta 44) e le frecce tutte dentro (prima nella Home uscivano sotto). Frecce 36 con bordo (area 48), mese e anno 17 nel carattere dei titoli, testa alta 44. Blocco "CALENDARI: UNA TESTA SOLA".
- [x] **Un solo calendario** (3/12): ogni <input type="date"> (dettaglio lavoro, spesa, costi fissi) e "Altro giorno" della nota aprono il
  calendario dell'app (`scegliGiorno` in 03), non più quello del telefono. Per le spese anche giorni/anni passati. Il calendario sta sopra
  le altre finestre (z-index 40). Resta del telefono solo l'ORA di fine del cronometro (type="time").
- [x] **Nuova nota "A un lavoro"** (3/12): tre scelte Cliente · Lavoro · Giorno. Lavoro = solo quelli da fare, i 2 più vicini (quello di
  oggi già scelto), "Mostra altri" → 10, "Mostra tutti" → elenco che scorre; ricerca per cliente o lavoro. La nota si aggiunge a
  l.note (non sostituisce) e si vede anche sulla carta sotto il calendario (ultima riga, icona nota).

## Road map del 3/12/2026 (superata dal piano del 7/12 in cima al file)

1. **Prova sul telefono vero** (1–2 sessioni): Aggiorna app, prova coi guanti e al sole, foto di cosa non va → sistemare.
2. **Chiave dell'assistente su un piccolo server** (1–2 sessioni): un "passacarte" (es. funzione Supabase) che tiene la chiave
   Anthropic e inoltra le frasi. Nell'app niente più "incolla la chiave". Limite di spesa al giorno per sicurezza.
3. **Pulizia per l'uso vero** (1 sessione): via "Prova grafica" e la barra rossa "Aggiorna app" (aggiornamento automatico),
   app vuota con "Per iniziare", promemoria per salvare la copia dei dati.
4. **Consegna** (½ sessione): installarla sul suo telefono insieme, 10 minuti di spiegazione, foglio con 5 frasi da dire.
5. **Due settimane d'uso**: ogni sera 2 minuti di domande (cosa hai usato, cosa ti ha bloccato, cosa hai fatto su carta).
6. **Solo dopo**: account e sincronizzazione, backup sul server, Google Play — in base a come la usa.
- [x] **Fatto (3/12):** tenendo premuto Parla (mezzo secondo) si apre la casella per scrivere (`apriScrivi` in 06; in Preventivi quella del preventivo).
  È una scorciatoia: "Scrivi invece di parlare" resta visibile nel riquadro di ascolto (il gesto da solo non si scopre).
  La scritta "Scrivi invece di parlare · oppure tieni premuto Parla" sparisce dopo 3 volte che si usa il gesto (`PREMUTO_PER_IMPARARE`).
- **Tasto Parla della barra da rifare (3/12):** al titolare l'icona sembra poco professionale. Va più bello e un po' più grande
  (più facile coi guanti). **Fatto: B, tondo da 64** con microfono nuovo (capsula piena, ora uguale in tutta l'app). Mentre ascolta il tondo respira e due onde
  si allargano. Unica eccezione alla regola degli angoli (scritta nel vocabolario). Blocco "TASTO PARLA (03/12)".
  Il riquadro di ascolto ora sta sopra la barra (si vede Parla con le onde).
- [x] **Riquadro di ascolto rifatto (3/12):** niente onde in alto a sinistra; in alto lo stato ("Ti ascolto" → "Fatto, ci penso io"), la frase
  detta grande, la categoria. **Chiude l'app, non il browser** (`continuous = true`): mezzo secondo dopo l'ultima parola compare
  "Salvo tra un attimo" con una barra che si riempie in 1,3 s; se riparli sparisce; piena = salva. Toccare di nuovo Parla = salva subito;
  X = non salva. **Da provare sul telefono**: in ascolto continuo Chrome su Android a volte ripete parole.
