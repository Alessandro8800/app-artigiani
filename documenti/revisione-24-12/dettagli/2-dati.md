# Revisione 2 — I dati sul telefono: si può perdere o rovinare un dato?

Ramo `meno-roba` (commit 50cf40e), 25/12/2026. Sola lettura sul progetto.
Le prove le ho fatte con script miei in
`C:\Users\Ale\AppData\Local\Temp\claude\s\798555539733\scratchpad\revisione\2-dati\`
(`amb.mjs` = lo stesso ambiente di `tests/ambiente.js` ma con un database finto che funziona davvero e che si può far fallire apposta; `t1.mjs`, `t2.mjs` = le prove). Si rilanciano con `node t1.mjs` e `node t2.mjs` da quella cartella.

## In due righe

Il database del telefono è fatto bene: una sola tabella, una sola versione, salvataggio subito a ogni modifica, app aperta due volte gestita, ripristino con "torna a prima". **Non ho trovato nessun BLOCCA nel salvataggio di tutti i giorni.**
I problemi veri sono quasi tutti nella **copia online** (nuova, mai provata col server vero) e nel **giorno dello spostamento del fratello**.

---

## Problemi SERI

### S1 — Il giorno col fratello: la lista dei passi salta lo spostamento dei dati
- **Gravità**: SERIO (è una procedura, non un difetto del codice; ma è il momento in cui l'unico utente vero rischia di più).
- **Dove**: `HANDOFF.md`, sezione "IL GIORNO COL FRATELLO" (passi 1–6), confrontata con "Nome e indirizzo" e "Entra con Google"; `public/js/05d-account.js:5` (Client ID), `scarica/index.html:120`.
- **Cosa succede**: i dati del fratello stanno nel database dell'indirizzo vecchio (`alessandro8800.github.io/app-artigiani`). Il database del telefono è legato all'indirizzo: su `dimmelo.app` l'app parte vuota. La lista dice: pubblica il server → pubblica l'app → "lui tocca Entra con Google". Ma lo stesso HANDOFF dice che Google accetta **solo** `https://dimmelo.app`. Quindi, seguendo la lista alla lettera: l'app vecchia sul suo telefono si aggiorna, mostra "Entra", il tasto di Google lì non funziona, e intanto il suo codice è già spento (passo 2). Parla resta fermo finché non si improvvisa lo spostamento.
  In più, dopo l'aggiornamento avrà **due app che si chiamano tutte e due "Dimmelo"** (quella vecchia su github.io con i dati, quella nuova su dimmelo.app): se continua a usare la vecchia per sbaglio, i dati si dividono in due e la copia online non parte mai.
- **Come si sistema**: riscrivere la lista: (1) copia su WhatsApp dall'app vecchia, (2) server, (3) app, (4) installare da dimmelo.app, (5) Entra con Google lì, (6) rimettere la copia dal file, (7) controllare clienti/lavori/soldi, (8) **togliere dal telefono l'app vecchia**. Meglio ancora: sull'indirizzo vecchio far comparire una schermata "Ci siamo spostati su dimmelo.app" al posto di "Entra".
- **Non verificato**: non posso sapere se nel progetto Google è stato aggiunto anche l'indirizzo github.io (l'HANDOFF dice di no).
- **I suoi dati in sé restano tutti?** Sì: stesso nome del database (`artigiani-app`), stessa versione (1), stesse 21 chiavi tra `main` e `meno-roba` (controllato con `git diff main meno-roba`). Una copia fatta con la versione pubblicata si rimette nella nuova (contiene `archivio` con le stesse chiavi). Vedi però M5 (prima apertura con "riparaDati").

### S2 — Telefono nuovo: la copia online viene coperta senza chiedere, se dentro non ci sono "lavori veri"
- **Gravità**: SERIO. **Verificato eseguendo** (`t1.mjs`, T1).
- **Dove**: `public/js/10f-copia-online.js:43-47` (`contaLocale`, `telefonoVuoto`) e `:54-58` (`cosaFareConLaCopia`).
- **Cosa succede**: per decidere se una copia "ha dentro qualcosa" si contano solo i lavori che non sono promemoria e non sono `iniziale`, e i clienti presi da quei lavori e dai pagamenti. Non contano: i clienti presi dalla rubrica, i debiti "Da prima dell'app" (sono `iniziale`, ma sono soldi veri, non esempi), le note, i preventivi, le spese, i costi fissi, il Profilo.
  Scenario: un giardiniere nuovo entra, fa "Per iniziare" (40 clienti dalla rubrica, 8 "mi deve 300 €"), scrive due preventivi. La sua copia sale con `lavori: 0, clienti: 0`. Perde il telefono. Sul telefono nuovo entra: il server dice 0/0 → l'app decide `manda` → manda **subito, con `forza: true`**, il telefono vuoto sopra la sua copia. Nessuna domanda. Prova: `GET copia?solo=info` poi `POST copia lavori=0 clienti=0 forza=true`.
- **Come si sistema**: contare "c'è qualcosa" su tutto (clienti conosciuti, lavori compresi gli iniziali, note, preventivi, spese), sia in `contaLocale` sia in quello che si manda al server; e non usare mai `forza` quando il telefono è vuoto.

### S3 — "Quali dati tengo?" promette che gli altri "restano da parte", ma quelli online no
- **Gravità**: SERIO.
- **Dove**: `public/js/10f-copia-online.js:126-129` (testo e scelta `qui`), `server/src/account.js:240-244`.
- **Cosa succede**: il testo dice "Quelli che non scegli restano da parte, non si perdono subito". È vero se scegli "Quelli online" (i dati del telefono restano 30 giorni, `copiaDiPrima`). Se scegli "Quelli di questo telefono", la copia online diventa la riga `prima` sul server: ma **l'app non ha nessun modo di riprenderla**, e al primo cambiamento (la copia risale entro 3 minuti) il server la cancella (`DELETE … quale = 'prima'`).
  Scenario: telefono vecchio rotto, due anni di dati online. Sul telefono nuovo ha provato l'app segnando un lavoro prima di entrare. Alla domanda tocca "Quelli di questo telefono" (pensa: "questo è il mio telefono"). Tre minuti dopo i due anni non esistono più da nessuna parte.
- **Come si sistema**: una strada sul server per rimettere la copia `prima` (e un tasto "Riprendi la copia online di prima" per 30 giorni), tenendo `prima` ferma finché non scade; oppure cambiare il testo e chiedere una seconda conferma quando la copia online è molto più grande di quella del telefono.

### S4 — La copia online può smettere di salire senza che nessuno lo sappia (anche per il limite di 1.500.000 caratteri)
- **Gravità**: SERIO. **Misure fatte eseguendo** (`t2.mjs`).
- **Dove**: `public/js/10f-copia-online.js:64-81` (`mandaCopiaOnline` restituisce il motivo, ma chi la chiama — righe 147-149 — lo butta via); `server/src/account.js:61, 231` (`COPIA_MAX`); `public/js/10-voci-impostazioni.js:87-119, 206` (logo); `public/js/10c-copia-dei-dati.js:18`.
- **Cosa succede**:
  1. **Limite superato → risposta `copia_grande` → nessun messaggio.** L'utente NON lo viene a sapere: nelle Impostazioni la riga "Copia online" continua a mostrare la data dell'ultima riuscita.
  2. Con i soli lavori il limite è lontano: 264 lavori = 22.000 caratteri, 2.640 = 140.000, 10.560 = 529.000 (misurato). **Ma il logo cambia tutto.** Il Profilo tiene due immagini (`logo` 512 px e `logoOrig` 1200 px, JPEG al 90%), che non si comprimono, e la copia le contiene **due volte** (in `impostazioni.datiAttivita` e nella riga `datiAttivita` di `archivio`). Misurato: logo 60+200 KB → copia 739.000 caratteri; 80+350 KB → 1.205.000; **100+450 KB → 1.534.000: rifiutata**. Una foto vera usata come logo sta in quelle misure: chi mette una foto come logo può restare senza copia online **dal primo giorno**, in silenzio.
  3. Sui telefoni senza compressione (`js:`) il limite arriva a circa 2.100 lavori anche senza logo (caso raro su Android).
  4. Stesso silenzio per gli altri rifiuti: `non_entrato` (sei entrato da un altro telefono o tablet: "un telefono per volta" cancella la sessione di questo, `account.js:127`; `accountScaduto` parte solo se usi Parla, `05c:132`), `telefono_vuoto`, errori del server. Chi ha il gratis con Parla fermo può andare avanti mesi convinto di avere la copia.
- **Come si sistema**: (a) non mettere `logoOrig` nella copia online e non ripetere `datiAttivita` due volte (basta `archivio`); (b) se la copia non sale per un motivo che non è "niente campo", dirlo: riga "Copia online: ferma dal …" e un avviso tra quelli della prima pagina dopo qualche giorno; (c) su `non_entrato` chiamare `accountScaduto()`.

### S5 — Telefono pieno: la striscia rossa "non riesco a salvare" sparisce anche se i lavori non sono salvati
- **Gravità**: SERIO per quello che fa perdere, ma capita di rado (memoria quasi piena). **Verificato eseguendo** (`t1.mjs`, T2).
- **Dove**: `public/js/dati/00-archivio.js:62` (`esito(null)` a ogni scrittura riuscita), `public/js/05-salvataggio.js:250-257` (`dbSalva` fa fino a 6 scritture separate).
- **Cosa succede**: ogni gruppo si scrive per conto suo e ogni scrittura riuscita toglie la striscia. Se la riga grossa (`lavori`) non entra ma una piccola sì: aggiungi un lavoro → striscia rossa (giusto). Poi scrivi una nota → `lavori` fallisce di nuovo, `noteRapide` riesce subito dopo → la striscia sparisce. Prova: esiti `["ERRORE","ok"]`, nel database i lavori sono ancora `[]`. Da lì l'utente lavora tranquillo e alla riapertura i lavori del giorno non ci sono.
- **Come si sistema**: tenere l'elenco delle chiavi non riuscite e togliere la striscia solo quando è vuoto (o fare una scrittura sola per `dbSalva`).

---

## Problemi MINORI

### M1 — Un ripristino che fallisce a metà: messaggio sbagliato e l'app smette di salvare
- **Dove**: `public/js/dati/00-archivio.js:70-81` (`sostituisciTutto` mette `prontoPerSalvare = false` prima di provare e non lo rimette); `public/js/10c-copia-dei-dati.js:218, 254`; `public/js/10f-copia-online.js:100`.
- **Cosa succede** (verificato, T3 e `t2.mjs`): se la scrittura del ripristino fallisce (per esempio memoria piena: i dati di prima vengono messi da parte, quindi serve il doppio dello spazio), i dati restano quelli di prima — bene — ma l'utente legge "Questo file non è una copia dei dati" (falso) e da quel momento **l'app non salva più niente** fino alla riapertura, senza nessuna striscia: prova, lavoro aggiunto dopo → 0 scritture. Dalla copia online è peggio: l'errore non è preso da nessuno e non compare niente.
- **Come si sistema**: in `sostituisciTutto` rimettere `prontoPerSalvare = true` se la transazione fallisce; nei due chiamanti un messaggio vero ("Non sono riuscito a rimettere la copia: non ho cambiato niente").

### M2 — Telefono dove il database non si apre: "Rimetti tutto qui" dice "Dati rimessi" e poi copre la copia online col vuoto
- **Dove**: `public/js/dati/00-archivio.js:71` (`if (!db) return;` in silenzio), `public/js/10f-copia-online.js:100-103`.
- **Cosa succede** (verificato, T4): senza database (navigazione privata, database rovinato) l'app parte vuota con la striscia. Se è entrato e accetta "Abbiamo trovato i tuoi dati": niente viene scritto, ma compare "Dati rimessi: N lavori" e il telefono si segna "legato, con forza". Alla riapertura è di nuovo vuoto e manda `lavori=0, forza=true`: il server, con `forza`, accetta il vuoto sopra la copia piena.
- **Come si sistema**: `rimettiCopiaOnline` non parte se `!ARCHIVIO.aperto()`; e `forza` mai con un telefono vuoto (come S2).

### M3 — Se la lettura del database fallisce mentre si fa una copia, parte una copia senza "archivio"
- **Dove**: `public/js/10c-copia-dei-dati.js:16-17` (`try { archivio = await ARCHIVIO.leggiTutto(); } catch (e) {}`).
- **Cosa succede** (verificato, T5): la copia sale lo stesso (`mandata`) con `archivio: []`. Quella copia online poi **non si può rimettere** ("La copia online non è completa", `10f:98`). Lo stesso file mandato su WhatsApp si rimette "a pezzi" come una copia vecchia: tornano lavori, pagamenti, clienti e spese, ma **non** note, preventivi, costi fissi, Conferme. Può capitare anche nel mezzo secondo di "Ricomincia da zero" (database già chiuso, app che va in secondo piano: `05-salvataggio.js:172-180`) — sospetto, non verificato sul telefono.
- **Come si sistema**: se `leggiTutto` fallisce, non fare la copia (né file né online) e dirlo.

### M4 — Eliminare un cliente lascia in giro le sue cose
- **Dove**: `public/js/07-clienti.js:658-679`.
- **Cosa succede** (verificato): vanno via lavori, pagamenti e dati del cliente; **restano** i suoi preventivi (col nome), le note che cominciano con `[Nome]` e, se era acceso, il cronometro puntato su di lui. Non rompe i conti; i preventivi che restano possono anche essere voluti. Annulla rimette lavori e pagamenti.
- **Come si sistema**: decidere col titolare cosa fare dei preventivi; spegnere il cronometro se era di quel cliente.
- **Sul resto dei collegamenti, a posto**: i clienti sono legati **per nome** (non per numero). Rinominare (`03c-calendario-del-foglio.js:231-275`) aggiorna lavori, pagamenti, dati del cliente, preventivi, note `[Nome]`, cronometro. Due clienti con lo stesso nome sono rifiutati (anche con maiuscole diverse). I costi di un lavoro stanno dentro il lavoro (niente orfani). Un pagamento legato a un lavoro poi eliminato resta al cliente come soldi ricevuti (`conto`, `logica/01-soldi-e-conti.js:43-59`): giusto.

### M5 — Prima apertura dei dati vecchi con "riparaDati": le cifre scritte come testo vengono tolte
- **Dove**: `public/js/05-salvataggio.js:96, 116, 121`.
- **Cosa succede** (verificato con dati finti): un pagamento con `importo: "30"` o una spesa con `importo: "45,50"` (testo invece di numero) vengono **tolti** dalla lista all'apertura; la riga di prima resta nel database come `rotto-pagamenti` / `rotto-spese`, ma non c'è una schermata per riprenderla. Per i lavori invece il prezzo-testo resta. Nel codice di oggi e in quello pubblicato non ho trovato un punto che salvi cifre come testo: **sospetto, non verificato** sui dati veri del fratello, che passeranno da questo controllo per la prima volta.
- **Come si sistema**: prima del giorno col fratello, rimettere la sua copia in una scheda di prova (127.0.0.x) con l'app nuova e guardare se compare "Alcuni dati erano rovinati" e se i totali sono uguali. Nel codice: convertire il testo in numero quando si può, invece di togliere.

### M6 — Le istruzioni per rimettere la copia dicono ancora "Scegli Lavori (questa app)"
- **Dove**: `public/js/10c-copia-dei-dati.js:78`.
- **Cosa succede**: l'app ora si chiama "Dimmelo" (`vite.config.ts:34`): nel menu Condividi "Lavori" non c'è. Il giorno dello spostamento, con due app "Dimmelo" installate, il file può finire in quella vecchia.
- **Come si sistema**: scrivere "Dimmelo"; e togliere l'app vecchia prima di rimettere la copia (vedi S1).

### M7 — Il numero di un lavoro eliminato può essere riusato dopo aver riaperto l'app
- **Dove**: `public/js/08-lavori-e-conti.js:478` (`nuovoIdLavoro` = il più alto + 1).
- **Cosa succede**: elimini l'ultimo lavoro creato (numero 50) che aveva un pagamento "per quel lavoro"; riapri l'app; il prossimo lavoro prende di nuovo il 50. Se è dello stesso cliente, quel pagamento vecchio diventa un "acconto" del lavoro nuovo. I soldi del cliente tornano uguali, cambia solo l'etichetta. Sospetto letto nel codice, non provato a schermo.
- **Come si sistema**: ricordare l'ultimo numero dato in una riga del database (o togliere `p.lavoro` dai pagamenti quando si elimina il lavoro).

---

## Controllato e trovato a posto

- **Schema**: Dexie `artigiani-app`, una sola versione (1), una tabella `stato` chiave → valore. Nessun aggiornamento di schema tra le versioni: chi aggiorna non perde niente. Le 21 chiavi sono le stesse di `main`. I campi nuovi stanno dentro chiavi vecchie.
- **Salvataggio**: `dbSalva` parte subito a ogni modifica (non aspetta); scrive solo le righe cambiate; se una scrittura fallisce si riprova alla successiva. App chiusa subito dopo un tocco: la scrittura è già partita. Solo la "Modifica cliente" aspetta 0,3 secondi.
- **Dati che non si leggono**: l'app si ferma prima di poter salvare (niente vuoto sopra i dati veri), con Riprova e "Salva una copia". Le parti leggere rovinate ripartono da capo e la riga resta come `rotto-…`. Provato: l'app parte e salva 21 righe col database finto.
- **Due schede aperte**: quella che salva avvisa le altre, che smettono di salvare e si ricaricano appena le tocchi (`00-archivio.js:24-33`). Letto nel codice, ha senso; non provato con due finestre vere.
- **Ripristino da file**: il file si controlla tutto prima; lo scambio è in un'unica transazione (o tutto o niente); i dati di prima restano 30 giorni fuori dalle copie; "Torna a com'era prima" funziona avanti e indietro.
- **Server della copia**: un telefono vuoto non copre una copia piena e un telefono diverso non copre senza `forza` (i buchi sono S2 e M2, dal lato dell'app). Tiene l'ultima e quella prima.
- **Ricomincia da zero**: cancella database, memoria dell'app e `localStorage`, esce dall'account; rientrando, la copia online c'è ancora e viene proposta. **Esci**: i dati sul telefono restano, la copia online resta. **Elimina account**: cancella tutto online, il telefono resta com'è.
- **`localStorage`**: dentro ci sono solo account (gettone), stato della copia online, numero del telefono, piano, tema, ordine dei clienti, bozza del lavoro, contatori. Nessun dato di lavoro. Se si svuota: si esce dall'account e, rientrando sullo stesso telefono, compare "Quali dati tengo?" (il numero del telefono è cambiato) — un po' strano ma non si perde niente se si sceglie "questo telefono".

## Cosa NON sono riuscito a controllare

- Niente telefono vero: memoria piena davvero, app uccisa da Android a metà scrittura, due finestre vere, "Condividi → l'app" col service worker.
- La copia online col **server vero** (D1): le mie prove usano risposte finte. Il limite di una riga del database e il tempo di una richiesta grande non li ho misurati.
- Il tasto di Google (funziona solo su dimmelo.app).
- I **dati veri del fratello** (vedi M5): consiglio la prova con la sua copia in una scheda 127.0.0.x prima del giorno insieme.
- Il comportamento del Dexie vero dentro le transazioni (ho usato un database finto in memoria).
