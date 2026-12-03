# Handoff — app-artigiani

Leggi questo file prima di toccare il codice.

## Regole di lavoro

- Spiegazioni in italiano semplice: il titolare non sa programmare.
- Il codice è diviso in file: `public/js/` (comportamento), `public/css/stili.css` (stili), `index.html` (struttura). Vedi `MAPPA.md`.
- Prima di ogni commit: `npm test` e `npm run build` devono passare.
- Nessun `git push` finché il titolare non lo chiede esplicitamente.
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
- **Lasciati così di proposito:** i tondi con le iniziali dei clienti e la barra rossa "Aggiorna app" (verrà tolta).

## Cos'è l'app

PWA per un giardiniere (artigiano che lavora da solo). Parte vuota, senza dati di esempio.
Pubblicazione: push su `main` → GitHub Pages. Sul telefono: "Aggiorna app" nella barra rossa.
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

## Da fare

### Importante (deciso dal titolare il 3/12/2026)

- **Controllare i dati veri dopo il difetto di "Modifica cliente"** (corretto il 3/12): i clienti modificati prima del 3/12
  possono avere tutti i lavori con lo stesso "cosa c'è da fare" e la stessa durata. Se succede, si recupera da una copia
  di sicurezza fatta prima della modifica, altrimenti va sistemato a mano.

- **Ore dette a voce per un giorno passato.** Oggi le ore dette a voce vanno sempre sulla giornata di **oggi**:
  "Ieri ho fatto 8 ore da Rossi" non è gestito (le 8 ore finirebbero su oggi). Serve: l'assistente riporta il giorno
  detto (`data`), `segnaOreDette` in `09-zona-inizio-cronometro.js` lo usa al posto di `tra(0)` per la giornata e per
  trovare il lavoro di quel giorno (anche se già segnato Fatto), e lo stacco continua dal giorno dopo quello detto.
  Aggiungere i test in `tests/cronometro.test.js` (blocco "ore dette a voce").

### Prossimi passi (concordati il 2/12/2026, in quest'ordine)

1. **Provare sul telefono vero** tutto quello fatto il 2/12: vocabolario, condomini, cronometro sulla carta
   (▶/⏸, stacco con il dito premuto, Fatto che ferma il tempo). Poi farla usare al giardiniere per una settimana.
2. **"Parla" dall'icona dell'app** (scorciatoia Android: dito sull'icona → microfono subito). Rimandato dal titolare
   a più avanti; quando si riprende, prima una proposta, poi il codice.
3. **Chiave AI sul server** (vedi Lavoro tecnico): obbligatorio prima di dare l'app a un secondo artigiano.
4. **File per Oneclick** (fatture del commercialista): solo dopo aver verificato col commercialista che Oneclick
   importa Excel/CSV. Le fatture restano fuori dalla beta.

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
- Test automatici: `npm test` (oggi 106, in `tests/`). Il cronometro ha i suoi in `tests/cronometro.test.js`.
