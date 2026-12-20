# Handoff — app-artigiani

Leggi questo file prima di toccare il codice. Le regole di lavoro sono in `CLAUDE.md`, la mappa del codice in `MAPPA.md`.
Come funzionano i pezzi nel dettaglio (calendario, cronometro, condomini, preventivi, simulazioni) e la storia delle scelte
grafiche: `archivio/HANDOFF-storia.md`. Le scelte grafiche valide oggi: `design/VOCABOLARIO.md`.

## Stato al 19/12/2026 sera: ramo `meno-roba` pronto, non ancora pubblicato

Tutto il lavoro dal 16/12 sta sul ramo `meno-roba` (circa 125 salvataggi sopra `main`, che è la versione sul telefono del fratello).
**Per pubblicare** (solo quando lo dice il titolare): portare `meno-roba` su `main` (`main` è già dentro `meno-roba`, quindi il passaggio è diretto) e `git push` di `main`.
GitHub rifà test, percorsi e build e pubblica; sul telefono l'app si aggiorna da sola alla prima apertura (provato il 19/12: la versione nuova
arriva sopra la vecchia e i dati restano), oppure in fondo alle Impostazioni "Cerca aggiornamenti".

**I dati del fratello:** la copia fatta con la versione pubblicata si rimette nella nuova (Impostazioni › Copia dei dati) e passa tutto:
lavori, pagamenti, spese, costi fissi, preventivi, persone, Profilo. Le cose cambiate si sistemano da sole quando si apre l'app:
- le vecchie risposte su INPS e INAIL restano nei dati ma non contano più (le tasse si calcolano solo dal regime);
- il dipendente col vecchio "Quanto ti costa al mese" trova già le "Tasse e contributi" (costo − stipendio), e il suo stipendio diventa un costo fisso "Stipendi";
- le spese vecchie "ogni mese", "ogni anno" e "divisa in mesi" si contano come allora (le nuove sono sempre "una volta");
- i costi fissi vecchi (mensile, trimestrale, annuale) valgono come Ogni mese, Ogni 3 mesi, Ogni anno.

**Cosa è cambiato, in breve** (le regole grafiche sono in `design/VOCABOLARIO.md`, regole 24–28):
- tutta l'app col nuovo stile: tendine con la linea luminosa, caselle a linea, frecce › e ↗, spunta di Fatto al posto dei cerchi vuoti;
- Profilo e Impostazioni a tendine; Profilo › Lavori e spese: Lavori più comuni, Spese dell'attività, Spese dei lavori, Costi fissi (categorie, 5 con la stella);
- Chi lavora con te senza interruttore; dipendente con stipendio + tasse, giorno di paga con − e +, avviso il giorno prima; "Con chi?" nei lavori, il collaboratore va da solo nei Costi col suo prezzo del giorno;
- tasse semplici: solo il regime (Forfettario 5% o 15%, Ordinario) in La tua attività; via INPS, INAIL, acconti, scadenze; nel forfettario preventivi senza IVA e bollo da 2 € sopra 77,47 €;
- Spesa in tre: Di un lavoro, Dell'attività, Costo fisso; nei Conti le spese in tre tendine con la barra a tre colori; costo fisso ogni 1–12 mesi (Personalizzato);
- niente più costi stimati: il guadagno toglie solo i costi segnati; i costi fissi contano quando tocchi "Pagata", alla data della scadenza;
- controllo da 0 a 100 col robot (`npm run giro`), le foto delle schermate (`npm run foto`) e tre agenti; pulizia del codice (circa 760 righe in meno); gli stili in 8 file.

**Resta da fare:** la prova su un telefono vero (PDF del preventivo col logo, gesti col dito, microfono, app aperta due volte).

## Ultime modifiche (16/12/2026, pubblicate la sera del 16/12 con `f7608ac`)

Fatte col titolare guardando l'app. Proposte scelte in `prove/persone.html` e `prove/solleciti.html`.

**Lavoro e Nuovo lavoro** (`03`, `03c`, `08`)
- Niente più "Durata": un lavoro ha solo **inizio e fine** (Profilo › "Durate dei lavori" tolta, resta "Giornata di lavoro").
- Nuovo lavoro: Orario sotto Data, con il tasto **Più giorni** (si toccano il primo e l'ultimo giorno, come nei calendari dei viaggi).
  "Tipo cliente" c'è solo per un cliente nuovo.
- Scheda del lavoro: tendine in ordine Orario, Prezzo, Costi, Cosa c'è da fare, Note. "Segna come fatto" tolto dall'Orario;
  "Rimetti da fare" sta nel resoconto del lavoro fatto e nel menu "tieni premuto".

**Persone** (`06`, `08`, `03`, `21`, Profilo › **Chi lavora con te**). Regole decise, da non cambiare:
- **Dipendenti** (a mese): si scelgono solo in Orario › **Con chi?**, che compare solo se nel Profilo c'è almeno un dipendente
  e solo quando ci sono le ore. Lo stipendio va da solo tra i costi fissi (avviso "Paga Marco" con Pagato).
- **Collaboratori** (a ore): solo in **Costi** con "+ Collaboratore" e la freccina ▾, sempre, anche con "Lavori da solo".
  Uno nuovo scritto nel lavoro va nel Profilo e l'interruttore passa a Sì. Le sue ore possono essere diverse dalle tue;
  se sono vuote contano 0 (`orePersone`), e nel Nuovo lavoro si riempiono appena metti l'orario.
- Il **Nuovo lavoro** ha Con chi? e Costi sotto l'orario (`disegnaCostiFoglio`, `costiDelFoglioIn` salvano col lavoro).
- **Conti, "ogni ora"**: guadagno diviso **le tue ore** (collaboratori e stipendi sono già tolti come costi). Il conto con le ore di tutti
  sta dentro la "i" del riquadro (`tastoInfo` in `21`, funziona in tutta l'app: un solo ascoltatore dei clic per `.kc-info`).
- **Costi fissi**: l'avviso arriva 3 giorni prima se mensile, 7 se ogni 3 mesi, 15 se annuale (`giorniAvvisoFisso` in `02`).

**Chi deve pagare: i solleciti** (`07`, `02`, `10`, `05`, `14`; prove in `tests/solleciti.test.js`)
- Una sola voce in Profilo, **"Chi deve pagare"** (id `solleciti`), al posto di "Ritardo nei pagamenti" e "Messaggi per chi deve pagare".
  Una scaletta, ogni passo con i suoi giorni e il suo testo intero (la casella si allunga quanto il testo):
  **1° messaggio** dopo `soglie.arancio` (7), **2° messaggio** dopo `soglie.secondo` (14, nuova), **Telefona** dopo `soglie.rosso` (21),
  **Ultimo avviso** 5 giorni **di lavoro** (`giorniLavoro`) dopo il tocco su Chiama, se non ha ancora pagato (`GIORNI_DOPO_CHIAMATA`).
  L'occhio accanto al titolo mostra il messaggio come fumetto di WhatsApp con un esempio (`anteprimaMessaggio`).
- Testi **col Lei**, scritti dopo una ricerca su modelli italiani: saluto, chi sei, il lavoro con la data, la cifra, la richiesta, saluti.
  Parti scritte dall'app: `{nome}` `{lavoro}` ("il lavoro di taglio siepe del 6 dicembre", due date, o "i 4 lavori dal… al…")
  `{importo}` `{scadenza}` (tra 7 giorni) `{inviato}` (giorno del 1°) `{firma}` (se vuota, il nome dell'attività).
- Il tasto sulla scheda e negli avvisi fa **il passo giusto** (`passoSollecito`): il 2° solo se il 1° è partito; dopo Chiama si aspetta.
  Toccando un tasto l'app ricorda cosa è partito e quando, in `extra[nome].sollecito = { primo, secondo, chiama, ultimo }`
  (un solo ascoltatore dei clic su `a[data-sol-quale]`). Contano solo le date dal debito di adesso: quando paga tutto si riparte.
- L'app **non sa se il cliente ha risposto** al telefono (una web app non legge le chiamate): sa solo che hai toccato Chiama.
- Vecchi dati: `caricaMessaggi` dà i testi nuovi a chi aveva quelli di base vecchi ("Leggero", "Urgente"); un testo cambiato a mano resta.
  `messaggioAttivoIdx` non esiste più.
- Foto di come lo vede l'utente: `prove/foto-solleciti/` (non salvate con git).

## Paginetta nuova e misure per migliorare (16/12/2026; l'app è su GitHub fino a `9173938`, il server va ancora pubblicato)

Scelta del titolare in `prove/dashboard-miglioramenti.html` (proposta 2). Ricavi rimandata a dopo i test; frasi tenute 60 giorni; conteggi per tutti.
- **Paginetta** (`server/pubblico/index.html`): tre schede in basso, **Persone** (Da fare, stati Invitato / Usa l'app / Fermo / Spento / Di nessuno,
  "+ Aggiungi una persona" crea il codice con la persona, scheda con telefono, primi passi, limiti suoi, versione, note), **Costi** (mese, stima,
  tetto, Anthropic / Cloudflare / GitHub, frasi vs preventivi, per persona, mese per mese), **Migliorare** (segnalazioni, frasi sbagliate con
  "Sistemata", dove si bloccano, primi passi, cosa usano).
- **Server**: `/misure` e `/segnala`; pannello `persona`, `cancella`, `frase`, `segnalazione`; limiti per persona; costo dei preventivi a parte.
  Tabelle e colonne nuove le aggiunge il server da solo (`preparaTabelle`): niente comandi a mano sul database.
  Trappola: dal file del server si esportano solo funzioni e oggetti (un numero esportato fa fallire Cloudflare; c'è un test).
- **App** (`public/js/24-misure.js`, caricato per ultimo): tocchi per giorno (alcune funzioni "avvolte", ":voce" quando agisce l'assistente),
  primi passi, versione (AAAA-MM-GG HH:MM), errori dal registro; frasi con esito solo con **Aiutami a migliorare l'assistente**
  (Impostazioni › Assistente vocale; se lui non ha mai scelto vale il sì del titolare nella paginetta). Segnala manda anche al server.
  Privacy e Guida ("Dove stanno i tuoi dati") aggiornate.
- **Da fare per pubblicare**: `git push` (app) **e** `cd server; npx wrangler deploy` (server + paginetta), tutti e due con l'ok del titolare.
  Poi nella paginetta: aprire Fratello › Cambia, mettere mestiere, telefono e il sì alle frasi.

## Ultime modifiche (15/12/2026, pubblicate il 15/12)

Fatte col titolare guardando l'app, una alla volta (15 salvataggi, da `417f273` a quello di questa nota):
- **Indirizzi** (`10d`): con il paese scritto ("…, Vittorio Veneto") si cerca prima il paese, poi la via intorno, e restano solo
  le vie di quel paese; piazze ammesse; se la mappa non conosce la via: "Non è sulla mappa: va bene come l'hai scritto".
  Gli indirizzi già usati (`indirizziUsati`) vengono proposti per primi, segnati "già usato".
- **Scheda del lavoro** (`08`): tendine separate **Prezzo** e **Orario** (ora di inizio/fine, durata). Tolte la tendina
  "Tipo lavoro" e la casella **Giorno** con "Sposta a Oggi/Domani/…": il giorno si cambia col tasto **Sposta** in alto (calendario).
- **Scheda del cliente** (`07`): nei Pagamenti si vede solo l'ultimo (`elencoEspandibile`, `visibili: 1`), gli altri con "Mostra altri".
- **Chi ti aiuta (Personale nei Costi)**: ogni riga Personale ha il **nome** (`chi`), con ▾ per scegliere tra i salvati
  (`DIPENDENTI` in `06`, salvati in `05` e nella copia `10c`). "+ Personale" mette subito l'ultima persona usata che non c'è già
  nel lavoro; l'elenco ha in cima l'ultima usata, non mostra chi è già nel lavoro, in fondo "+ Nuova persona". Chi ha nome e costo
  all'ora si ricorda da solo. Profilo › Costi rapidi › **Chi ti aiuta**: nomi, €/h, ✕ con Annulla, "+ Personale".
  `costoOrario` è fisso a **30 €** (non più impostabile: tolto "Personale: costo all'ora").
- **Cronometro e ore** (`09c`): le ore si leggono **sempre in ore e minuti** (`fmtDurata`: "6 h 50 min", mai 6,83) e si scrivono
  in due caselle **ore / min** (`oreMin`) in "Ore fatte" e nel Personale. Quando fermi il cronometro le ore si **arrotondano al più
  vicino** (`arrotondaOre`, minimo un passo), come scelto in Profilo › Personalizza › **Cronometro** (`arrotondaCrono`: 1, 5, 15,
  30, 60 minuti; **di base 15**). Le ore dette a voce non si arrotondano.
- **Nuovo cliente** (`03`, `apriNuovoCliente` / `salvaNuovoCliente`): l'omino col + in alto in Clienti, solo lì. Nome, indirizzo,
  telefono, tipo, colore, note; il cliente va in `extra` con `registrato: true` (come quelli della rubrica); dopo Salva si apre la sua scheda.
  **Modifica cliente è uguale** (classe `solo-cliente` sul `#foglio`) più "Nei preventivi". Dal foglio del cliente tolti per sempre
  Durata e ora, Si ripete e **Paga ogni** (restano in Nuovo lavoro, classe `solo-lavoro`). In Modifica, se il tipo non è Condominio
  si tolgono `semestrale`/`mesiSemestrale`; un condominio tiene i suoi mesi (di base giugno e dicembre, `pagaASemestri`).
  **Da decidere col titolare**: i mesi di un condominio già esistente ora non si cambiano più a mano.
- Guida dentro l'app aggiornata (`16`, `17`, `18`): Modificare/Spostare un lavoro, Ore e minuti + Arrotondare, Aggiungere un cliente
  a mano (`cli-nuovo`), Condomini, Il lavoratore a ore, Costi rapidi, Profilo › Cronometro.

Trappole viste il 15/12: i file JS ora sono **LF** (non CRLF); con `node -e`/heredoc i `\` spariscono (`\D` → `D`): usare Edit e `node --check`.

## Dove siamo (12/12/2026, notte)

**L'app è stata consegnata al fratello del titolare (giardiniere) il 7/12/2026.** È l'unico utente. Ora si raccolgono le
sue impressioni (cosa usa, cosa lo blocca, cosa scrive ancora su carta) e le sue segnalazioni da "Segnala un problema".

Versione pubblicata: `144e632` (12/12 notte). Dentro, dopo `5f319a1` (meteo rifatto, controllo totale):
- **Collaudo esterno**: `npm run dati` (un anno di dati, date difficili, copia/ripristino), `npm run gatto` (tocchi a caso),
  `npm run telefono` (indietro, app chiusa a metà, aggiornamento dalla versione del 7/12, senza internet). Tutto passa.
- Meno avvisi dopo i tocchi (regola: solo voce, Annulla, errori, cose che non si vedono); bozza del nuovo lavoro (24 ore).
- Report avanzato solo dopo 10 lavori fatti con prezzo; pagamenti sopra il milione e prezzo "1.200" sistemati; Parla senza internet.
- **Tasse e INPS rifatti e controllati sulle regole 2026** (vedi sotto "Calcolo tasse controllato"): forfettario, ordinario
  (IVA, IRPEF, addizionali, INPS), "non lo so" = la più alta; barra "Di ogni 100 €" nel report.
- **Copia dei dati su WhatsApp guidata** (`prove/copia.html`, scelta A): promemoria in cima a Oggi, passi prima del menu di Android,
  "Hai già usato l'app?" su telefono nuovo. **Icona: logo E2.**
- **Apertura animata** (`prove/apertura.html`, scelta A): il logo si scrive da solo (~1 s, `#apertura` in index.html, solo a freddo,
  non blocca i tocchi, niente con "riduci animazioni"). Da vedere sul telefono vero se combacia col logo fermo di Android.
  Più avanti, col nome deciso: la C (il nome che si scrive).
- **GitHub controlla prima di pubblicare**: `.github/workflows/pubblica.yml` fa test + prove dei percorsi (45 s); se non passano non pubblica
  e lascia la foto dell'errore (artifact "percorsi-errore"). Primo giro riuscito il 12/12.
- **Lighthouse** sull'indirizzo vero: velocità 82 (solo prima apertura, poi tutto dalla cache), accessibilità 100, buone pratiche 100, SEO 90.
  Velocità più alta = unire i 50 script in uno (rischio, non serve ora).

**Prossimi passi (decisi col titolare il 12/12: ora si ferma lo sviluppo e si guarda l'uso vero):**
1. Prima del **19/12** dare al fratello il **codice** dell'assistente (la sua chiave vecchia scade).
   Con il telefono collegato al computer: `chrome://inspect` per capire perché la rubrica non passa i contatti.
2. Col fratello: Profilo → Tasse e contributi (3 domande); provare una volta Copia → WhatsApp → Condividi → l'app ("Annulla" alla domanda).
3. Controllare che l'icona sulla Home diventi la E2 (Chrome ci mette fino a 2-3 giorni; se no reinstallarla, i dati restano).
4. Una settimana d'uso; poi: cosa non usa, cosa lo fa arrabbiare, cosa scrive ancora su carta. Si riparte da lì.
Più avanti, prima di darla ad altri: UptimeRobot (gratis, account del titolare) sul server dell'assistente; far controllare a un commercialista 3 esempi di tasse; prova con una persona nuova (5 compiti);
app sul Play Store con PWABuilder (gratis; account Google ~25 $ una volta; chiave di firma da non perdere); limite di spesa dell'assistente per 20 persone; copia automatica online (scelta B di `prove/copia.html`, cambia la regola "dati solo sul telefono").

Il piano di consegna del 7/12, tutto fatto:
1. **App pulita**: niente striscia di prova né barra rossa; "Aggiorna app" in Impostazioni › Versione dell'app.
   "Carica dati di prova" solo sul computer (`SUL_COMPUTER`: localhost / 127.0.0.1).
2. **Segnala un problema**: `00-registro-errori.js` (ultimi 30 errori sul telefono) e `22-segnala.js` (controllo dei dati,
   testo per WhatsApp con versione, telefono, conteggi, errori: **mai nomi, telefoni o cifre**).
3. **Copia dei dati**: avviso ogni 7 giorni (dopo i primi 3 lavori); "Salva copia" usa Condividi con un file `.txt`
   (Android non condivide i `.json`), altrimenti scarica il `.json`. Ripristino: qualsiasi file, con domanda prima.
4. **Chiave dell'assistente**: tutte le chiamate passano da `chiamaClaude()` (`05`, modello `claude-haiku-5-5`); contatore
   del mese (`usoAI`); credito finito → avviso chiaro una volta; chiave sbagliata → tolta; tasto Incolla.
   La chiave del fratello e il suo limite di spesa li gestisce il titolare sul sito Anthropic.
5. **Settimana di prova finta** sull'app vuota (7-12/12, su `127.0.0.2`) e prova del titolare su Android.
6. **Installazione** sul telefono del fratello.

## Cose da fare

### Dopo le prime impressioni del fratello (l'ordine si decide con lui)
- (Fatto 7/12) "Ogni 2 settimane": ora si sceglie **fino a quando** (`scelteFinoA`, `htmlFinoA` in `01`/`03`, salvato in `extra[nome].ripetiFino`); ridetto a voce sostituisce la serie vecchia.
- (Fatto 9/12) **Preventivi provati con l'assistente vero**: 4 prove, i prezzi tornano col questionario (scomodo, cliente impegnativo, correzioni).
- (Fatto 9/12) **Doppioni riuniti** (`prove/doppioni.html`, scelte spesa B e nota A): nel Nuovo "Spesa dell'attività" apre la finestra
  dei Conti e "Costo di un lavoro" sceglie il lavoro e apre i suoi Costi (tolta la vecchia "Nuova spesa" `ns-pop`). Una sola "Nuova nota"
  (`nn-pop`) dal tasto Note e dal Nuovo: prima si scrive, poi "Dove la metto?" (Solo nota di partenza, cliente, lavoro, giorno).
  Tolti il modulo delle Note col microfono finto e le vecchie "note da sistemare" (`nota-pop`): quelle salvate passano nelle Note al caricamento.
- (Fatto 9/12) **Rubrica: l'app dice cosa è successo** (`09`, "Prendi dalla rubrica"): niente scelto → "tocca i nomi, poi il tasto in alto per
  confermare"; presi → "Presi N clienti"; senza nome → lo dice; errore → scritto nel registro (si vede in "Segnala un problema").
  Il fratello (Samsung, ora con Chrome predefinito) vedeva la rubrica ma non arrivava nessun contatto: causa da confermare con lui.
- (Fatto 9/12) **Paese che non si completava dopo la guida**: Photon a volte non risponde e la casella restava su "Cerco…";
  ora `fetchConTempo` (`09`) smette dopo 3,5 s e si passa a Nominatim (anche per le vie). **Email** della guida sotto il telefono.
- (Fatto 9/12) **Per iniziare in due passi** (`prove/per-iniziare.html`, scelta A; parola "Da incassare" al posto di "ti deve"): passo 1 i clienti
  (rubrica o scritti, `prendiClienteInizio` riusa chi c'è già), passo 2 un interruttore per cliente con cifra e "da quanto"
  (`salvaIncassiInizio`). Niente più nomi scritti a mano per i debiti: niente clienti doppi. Senza rubrica su Android compare già
  "Apri con Chrome" (la 2A qui sotto); anche la schermata del primo avvio (1A) è fatta (4c05871).
- (Fatto 9/12) **"Apri con Chrome"** (`prove/apri-con-chrome.html`, 1A + 2A). Il fratello (Samsung) apriva l'app con Samsung Internet: lì la rubrica
  (`navigator.contacts.select`) non c'è. `serveChrome()` in `09` = Android, non sul computer, senza rubrica. Primo avvio con l'app vuota:
  carta "Apri l'app con Chrome" prima della guida (`apriConChromePrima` in `14`), "Resto qui lo stesso" fa partire la guida.
  In Per iniziare: spiegazione + "Apri con Chrome" (e "salva prima una copia" se ci sono dati). Link `linkChrome()` = `intent://…;package=com.android.chrome`:
  **da provare sul Samsung vero**. Più avanti, per tutti: l'app sul Play Store (gira sempre con Chrome).
  Rubrica del fratello con Chrome: vede la rubrica ma i contatti non arrivano; causa ancora da capire (serve il messaggio che vede).
- (13/12) Sul Samsung del fratello compare "Nessun contatto preso" (causa probabile, non confermata: Chrome annulla la scelta).
  Aggiunti: Contatti → Condividi → l'app (.vcf) e "Importa da file contatti" (09b). **Da provare sul Samsung vero.**
  Se la rubrica torna vuota, nel registro (Segnala un problema) c'è "Rubrica vuota dopo N s (Chrome/xxx · modello · app/scheda)":
  0-1 s = Chrome chiude la finestra da solo; più secondi = sceglie ma non passa niente. "pagina finita dietro" = conferma del
  sospetto (non verificato, letto in un progetto su GitHub): sugli Android più nuovi Chrome apre l'app Contatti del telefono,
  la pagina va dietro e Chrome annulla la scelta da solo; non si aggira dalla pagina → si usa Condividi (file .vcf o testo). Samsung Internet: niente rubrica, si propone Chrome.
  (La prima versione da telefono, c50fef5, è stata sostituita da questa: un solo tasto "Importa da file contatti".)
- (13/12) Le prove dei percorsi fallivano di domenica: ora girano con un giorno fisso (lunedì).
- (Fatto 10/12) **Ripristino diretto da WhatsApp**: nel manifest `share_target` (vite.config.ts): con l'app **installata**, Condividi sulla copia
  (.txt/.json) → l'app. Il service worker (`public/sw-notifiche.js`) mette il file nella cache "condivisi" e apre `?ripristina=1`;
  `leggiCopiaCondivisa` (`13`) chiama `ripristinaDaFile` (`10`, la stessa domanda di "Ripristina da una copia"). Con `?ripristina` la guida
  della prima volta non parte. Provato nel browser solo il lato app; **da provare sul telefono vero** (Android aggiorna l'app installata
  col manifest nuovo dopo un po', fino a un giorno; se non compare tra le scelte, reinstallarla).
- (Fatto 7/12) **Ore dette per "lunedì"** ("lunedì ho fatto 8 ore"): il lunedì appena passato (1-7 giorni fa,
  `giornoPassatoDetto` in `06`; "continuo lunedì" resta oggi). Senza cliente: un solo lavoro quel giorno → quello;
  più lavori → finestra di scelta (`chiediLavoroPerOre` in `09`, `chiediSceltaTra` in `10`).

Fatto il 7/12 sera: ore dette per ieri / l'altro ieri (`lavoroDelGiornoPassato` in `09`, test in `cronometro.test.js`);
"Metti prezzo" apre già la tendina del prezzo (`apriLavoro(id, 'prezzo')`); avviso dei promemoria senza frase ripetuta
(`testoMemo` in `02`); barra del telefono del colore dello sfondo (`coloreBarraTelefono` in `10`, manifest `#0b0b0b`).
Poi:
- **Colore dell'app**: tolti Terracotta e Ottanio; 5 pronti (`ACCENTI` in `09`) + sesto cerchio "Altro" che apre la stessa
  tavolozza delle etichette (`apriTavolozza`); salvato come `accento = 'mio'` + `accentoMio` [tinta, vivacità, luce 28-45]
  (`accentoDaColore` in `10`). Chi aveva Terracotta/Ottanio li ritrova uguali come "Altro".
- **Nuovo lavoro**: durate rapide 1-24 su una riga larga quanto la casella (`DURATA_OPZ_SUGGERITI` in `03`; per giorni/mesi
  solo le prime 5); matita dei colori del cliente come iconcina accanto al titolo (`#f-et-mod` in `index.html`).
- **Ora del lavoro solo precisa, ovunque**: via Mattina/Qualsiasi ora/Pomeriggio da Nuovo lavoro e dalla scheda del lavoro;
  ora c'è "Nessuna ora" / "Alle…" (`htmlOraScelte` in `03`). I lavori vecchi "mattina"/"pomeriggio" contano come senza ora
  (`oraVera`); a voce "giovedì pomeriggio" non dà più un'ora (`oraLavoro` in `06`), "alle 3" sì.

**Da provare sul telefono vero** (sul computer non si è potuto): il tocco sulle barre della tavolozza "Altro"; i 9 tastini
della durata (27 px di larghezza su un telefono di 375); la finestra "Di quale lavoro?"; le rotelle dell'ora (`chiediOra` in `10`:
ogni `input type=time` apre quelle, minuti a passi di 5, anche l'ora di fine del cronometro).
Colore del cliente detto a voce ("metti Rossi blu"): fatto col nuovo assistente (attrezzo `colore_cliente` in `23`).
Indirizzo e telefono detti a voce (9/12): attrezzo `cambia_cliente` in `23` (prima finivano in una nota). L'indirizzo cambia su
tutti i lavori del cliente e in `extra`, come il foglio "Modifica cliente"; il telefono sostituisce, o si aggiunge con "anche questo".

### Nuovo assistente "ad attrezzi" (deciso il 7/12, proposta in `prove/assistente-attrezzi.html`)
L'AI non riempie più un modulo: usa degli **attrezzi** (guarda i lavori, cerca un cliente, cambia, sposta, segna fatto,
colore del cliente, chiede "quale?") e fa da sola, con **Annulla** nell'avviso. Haiku per tutto, Sonnet solo per i preventivi.
Scelte del titolare: lavori nuovi detti a voce **subito con Annulla**; cancellare a voce sì ma **chiede sempre prima**;
risposte **scritte**, non parlate. Dati che mancano: se manca chi o cosa → chiede subito con dei tasti; se non risponde →
"Da confermare" con scritto cosa manca; se manca solo il prezzo → crea lo stesso (c'è già "Metti prezzo").
- **Passo 1 (fatto, spento)**: `23-attrezzi.js` (attrezzi, giro con l'AI, avviso con Annulla) e `chiamaClaudeMessaggi` in `05`.
  Lavoro nuovo, pagamento, costo, nota, tempo e preventivo passano ancora da "Da confermare" come prima.
  **Acceso dappertutto, anche sul telefono** (dal 7/12 sera, deciso dal titolare). Emergenza: `localStorage.assistenteNuovo = '0'` torna al vecchio (06, ancora nel codice).
  Test con l'AI finta: `tests/attrezzi.test.js`.
- **Passo 2 (fatto 7/12)**: gara vecchio contro nuovo (`prove/gara.js`, risultati in `prove/gara-risultati.md`): 43 su 43
  tutti e due, dopo aver corretto le istruzioni; costo ~0,075 centesimi a frase (~0,40 $ al mese a persona); il nuovo è
  più lento (3 s contro 1,7). Per rifarla serve la chiave su 127.0.0.1 e costa ~4 centesimi: chiedere prima.
- **Passo 2b (fatto 7/12 sera), velocità**: contesto subito (clienti + lavori da -7 a +14 giorni, `contestoPerAI`), fine del
  giro dopo le azioni (`SERVE_ALTRO_GIRO`), Haiku senza ragionamento (`MODO_AI_ATTREZZI`). Gara 3: **1,3 s a frase contro
  1,7 del vecchio, mai sopra 2,8 s**, 42 su 43 (l'unica "sbagliata" ha la data giusta scritta in cifre). `gara({ vecchio: false,
  modi: {...} })` prova più impostazioni insieme.
- **Passo 3 (fatto 7/12 notte)**, tutto in `23-attrezzi.js`:
  - **Subito con Annulla**: lavoro nuovo, pagamento (acconto se non deve niente e ha un solo lavoro in arrivo), spesa
    (generale / nei costi del lavoro del cliente / costo fisso se "ogni mese"), nota (promemoria se c'è un giorno, scheda
    del cliente, note rapide). Stesse strade dei tasti (`lavoroAggiungi`, `registraPagamento`, `nuovaRicorrente`…).
  - **Mancano dati o cosa strana → "Da confermare"** (`vaInConferma`, motivo nell'avviso): lavoro senza cliente, cosa o
    giorno; giorno passato; "si ripete" (serve "fino a quando"); pagamento di cliente sconosciuto, "meno 30", cifra troppo
    alta, acconto senza lavoro chiaro; spesa senza cifra. Senza cliente l'AI prima chiede "Per quale cliente?".
  - **Cancellare** (`cancella_lavoro`): chiede sempre "Cancello …?" Sì/No.
  - **Domande sui soldi**: chi deve soldi è nel contesto; `soldi_cliente`, `conti_periodo` (usa `contiDi`).
  - "martedì 12" quando il 12 non è martedì: chiede quale giorno (`avvisoGiornoNumero`).
  - **App chiusa a metà**: la frase resta in `localStorage.frasiInCorso`; alla riapertura va in note "Da controllare
    (app chiusa prima della fine)" (`riprendiFrasiInSospeso`, chiamata in `11`). Il "Ricevuto" c'era già ("Fatto, ci penso io").
  - **Sonnet per i preventivi** (`MODELLO_PREVENTIVI` in `05`, effort medium, in `generaPreventivo` di `11`).
  - **Spesa del mese in dollari**: `usoAI().dollari` (prezzi in `PREZZI_AI`). Tetto per frase: `GIRI_MASSIMI` = 6.
- **Guida aggiornata (7/12 notte)**: capitoli Parla e Conferme riscritti (fa subito con Annulla, cosa va in Conferme e
  perché, le domande con l'icona nuova `domanda` in `15`), più lavori/spostare/pagamenti/acconti/costi a voce in `16`-`17`.
  Guida della prima volta (`14`): la prova del microfono finisce quando il lavoro entra nel calendario (prima aspettava
  le Conferme e col nuovo assistente restava ferma). Il lavoro fatto a voce per domani chiede anche "Te lo ricordo domattina?".
- **Guida rifatta come percorso (9/12)**: scelta del titolare in `prove/guida-proposte.html` (proposta A, "Percorso").
  Tutto in `15-manuale.js`, i testi in `16`-`18` non sono cambiati.
  - Inizio: "Le 10 cose da sapere" (`DIECI_COSE`) con barra sottile e spunta su quelle lette (`manualeLetti` in
    localStorage, `segnaLetto`); il prossimo da leggere è colorato. Sotto, "Tutto il resto" in 7 argomenti
    (`ARGOMENTI_MANUALE`, ognuno con i suoi capitoli). Tolti: domande più fatte, numeri dei capitoli, conteggi.
  - Articolo: le righe di `breve` diventano l'inizio (niente riquadro "In breve"), un disegnino se c'è (`DISEGNO_ART`,
    `DISEGNI_MANUALE`), poi ogni titolo del testo è una parte che si apre col dito (`partiArticolo`): aperta da sola
    solo la prima con i passi. Domande frequenti chiuse; "Vedi anche" in una riga piccola; due pollici piccoli.
    Tolti "Articolo successivo", "lettura N min", "Aggiornato il".
  - Gesti: dito da sinistra a destra = indietro (`scorriPerTornare`, non dal bordo); l'indietro del telefono torna
    alla pagina di prima e chiude solo dall'inizio (`manualeTornaIndietro`, chiamato in `11`).
    Corretto anche un errore vecchio: la prima apertura della Guida non entrava nella cronologia (l'indietro usciva dall'app).
- **Attese e tempi uguali in tutta l'app (9/12)**: scelta in `prove/strisce-e-tempi.html`, regole in `design/VOCABOLARIO.md`
  sezione 23 (tre famiglie: A linea arancione che si riempie, B righe grigie o rotellina, C tieni premuto rosso).
  Microfono: la barra del silenzio parte quando la frase è "finale" (0,15 s, o 1,4 s con parole in sospeso) e si riempie in 0,8 s; tiene sempre il suo posto (`PAUSA_MS`, `PAUSA_LUNGA_MS`, `BARRA_MS` in `06`). Avvisi: `durataAvviso` in `02` (Annulla 5–10 s,
  senza tasti 2,5–6 s), col dito sopra si fermano. Righe grigie dell'AI (`sagomaAI` in `06`): dopo 0,3 s, almeno 0,5 s,
  dopo 10 s "Ci metto più del solito". "Sto pensando" del microfono = rotellina. Tutte le animazioni a giro durano 1,2 s.
  Tolto CSS morto (`ai-microfono`, `mic-box-onda`, `mic-box-auto`).
- **Da fare**: un tetto di spesa vero solo con il server (vedi "Più avanti"). Provare sul telefono vero il nuovo assistente,
  la prova del microfono della guida della prima volta e la Guida nuova (il dito verso destra, le parti che si aprono).
  Microfono: se la barra taglia le frasi a metà, alzare `BARRA_MS`; se parte troppo tardi, abbassare `PAUSA_LUNGA_MS`.
- **Preventivi: cosa fa alzare il prezzo (9/12)**: il fratello del titolare dice che il prezzo cambia molto se il lavoro è scomodo.
  In `12` la domanda "lavoro difficile" (una % sola) è diventata `scomodo`: 7 situazioni (`Q_SCOMODO`: pendenza, si arriva male,
  in alto, trascurato, ostacoli, urgente, cliente impegnativo), ognuna No/+10/+20/+30/+50%. Sempre 12 domande. Chi aveva già
  risposto riceve gli aumenti di partenza (`prevDatiV2`). `difficile` resta nei dati ma non conta più.
  Cliente impegnativo: interruttore in Modifica cliente › "Nei preventivi" (`extra[nome].impegnativo`, in `03`); l'assistente lo
  applica dentro la voce del lavoro e non lo scrive mai. Correzioni: ogni voce fatta dall'assistente tiene `proposto`; se la cifra
  salvata è diversa, `prevCorrezioni()` la passa all'assistente nei preventivi dopo (le ultime 12), così impara il suo livello.
- **Costi del lavoro rifatti (9/12)** in `08`: la tendina Costi non si chiude più aggiungendo un costo (le tendine si riconoscono dal
  titolo senza il riassunto) e niente più "NaN" accanto; tolta la rotella "Costi del lavoro" senza nome (un vecchio valore diventa la voce
  "Costi senza nome"). Tasti: + Personale, i 3 costi principali, + Altro (nome da scrivere). Personale: una riga per persona, ore e
  € all'ora affiancati (prima il secondo campo usciva dallo schermo). Ogni cambio si salva subito (prima solo chiudendo il foglio).
  `costiNomi()`: in certi telefoni `COSTI_RAPIDI` conteneva importi vecchi (50, 80, 100…) e nascevano costi "100" senza nome;
  ora si usano i nomi di base, e al caricamento (`05`) gli importi si scartano.

- **Riordino del codice (11/12, pubblicati i passi 1 e 2; passo 3 salvato, non pubblicato)**: tolti 15 pezzi di codice e 234 regole
  di stile mai usati; divisi i file troppo pieni (03, 05, 09, 10, 11 → 03b, 03c… vedi MAPPA), stesso ordine e contenuto; nuovo test
  `file-separati`. Passo 3 (stili): tolte 256 righe coperte da una uguale più sotto e riunite 78 righe nel blocco più in basso
  dello stesso pezzo (solo dove niente in mezzo poteva cambiare il risultato). `stili.css` da 3.241 a 2.960 righe. Ogni volta
  ~20 schermate confrontate stile per stile prima/dopo, scuro e chiaro: uguali. **Resta** (a mano, con foto prima/dopo): 148 pezzi
  ancora scritti in più blocchi per data e 76 `!important`. Consiglio: sistemarli schermata per schermata quando la si ritocca.

### Più avanti (da decidere dopo la prova)
- **Notifiche ad app chiusa (10/12, fatto e pubblicato: 38acbe1)**: scelta B di `prove/notifiche-come-i-grandi.html`
  ("la giornata in fila"). Il telefono scrive le notifiche dei prossimi 7 giorni nella cache `notifiche`
  (`prossime-notifiche.json`) e manda al server SOLO le ore (`POST /sveglie`, `sincronizzaSveglie` in `13`).
  Il server (cron ogni minuto, `suonaSveglie`) manda una sveglia vuota (Web Push con VAPID) e il service worker mostra quelle dovute.
  Nuovo: "Si parte" N minuti prima di ogni lavoro con l'ora, suona/in silenzio per ogni tappa, pausa "In ferie?" (`pausaFino`),
  anteprima "Ecco cosa ti arriverà domani". **Da provare sul telefono vero** (nel browser del computer la sveglia non si può provare).
  Chiave VAPID: la pubblica è in `server/wrangler.toml` e in `13-notifiche.js` (devono essere uguali), la privata è il segreto
  `VAPID_JWK` su Cloudflare. Se si perde: nuova coppia, si cambiano tutte e due, i telefoni si riscrivono da soli.
- **Server** (Cloudflare Workers, gratis): fatto il 10/12 (codici, tetti, statistiche, sveglie). Piani vecchi: `archivio/ARCHITETTURA.md`, `archivio/PIANO-DATI.md`.
- **Copia automatica / account** (Supabase): solo se la copia a mano pesa, o con un secondo artigiano.
- **Errori automatici** (Sentry): solo con più utenti.
- **"Parla" dall'icona dell'app** (scorciatoia Android): prima una proposta.
- **File per Oneclick** (commercialista): solo dopo aver verificato che importa Excel/CSV.
- Idee: abbonamento, iscrizione con Google, dettatura senza parole chiave, colore per tipo di cliente.

### Ordine nel codice (a giri piccoli, sempre con i test)
- Costi dentro un lavoro: spostarli nel livello dati (`public/js/dati/`).
- `calcolaAvvisi` (`02`): dividere il calcolo dal disegno.
- BUG-21 (accettato): "cancella tutto" in Impostazioni ridisegna dopo 4 secondi se si chiude la riga prima.

- (Fatto 10/12) **Pagina per installare l'app**: `scarica/index.html` → online in `alessandro8800.github.io/app-artigiani/scarica/`.
  Scelta C (installazione guidata) di `prove/pagina-installa.html`. Niente APK né Play Store: l'app installata da Chrome è un'icona come le altre.
  **Da provare sul telefono vero** (dopo la pubblicazione): il tasto Installa (sul computer di prova non installa), "Apri con Chrome" da Samsung
  Internet, il QR. Il QR punta sempre a quell'indirizzo: se un giorno si cambia indirizzo va rifatto (`npx qrcode`, file `public/qr-scarica.svg`).

- (Fatto e pubblicato 12/12) **Controllo totale dell'app**: giro automatico dei telefoni (`npm run giro`, 4 misure × chiaro/scuro/testo grande),
  controllo di leggibilità (`node prove/giro/giro.mjs --leggibilita`), prove fisse dei percorsi (`npm run percorsi`, 8 passi, prima di ogni push).
  Sistemati: spesa che non si salvava sul telefono, tastiera che si apriva da sola, Conferme che restava aperta dopo un nuovo lavoro,
  modifica cliente senza "si ripete" che si inceppava, telefono stretto/testo grande, colori poco leggibili (axe da 166 a 9 avvisi).
  Poi: tasti piccoli con zona da toccare invisibile più grande (::after), A-Z della Rubrica e Mese/Anno più grandi, mesi del grafico
  a 13 px. Nomi lunghi: restano coi puntini (scelta del titolare). Colonne dei mesi nel grafico annuale: strette, non si può altro.
  **Regola degli avvisi in basso (scelta del titolare)**: niente avviso per le cose fatte col dito che si vedono già (tempo avviato,
  spesa/preventivo salvati, pagato…). Restano: con Annulla, dalla voce (Parla), errori, e dove è finita una cosa che non si vede.
  Dopo un nuovo lavoro si torna sempre al calendario, mai a Conferme.
  **Prima di ogni push**: `npm test`, `npm run build`, `npm run percorsi` (con `npm run dev` acceso).
  (Fatto 12/12 notte, non pubblicato) **Collaudo esterno**: `npm run dati` (un anno di dati, date difficili, copia e ripristino),
  `npm run gatto` (tocchi a caso, ~2800 azioni senza errori), `npm run telefono` (indietro, app chiusa a metà; con `--nuova`/`--vecchia`
  anche aggiornamento dal 7/12 e senza internet): tutto passa. Parla senza internet dice "Niente internet". **Bozza del nuovo lavoro**:
  quello che scrivi resta da parte (localStorage `bozza-lavoro`, un giorno) finché non premi Salva; riga "Ripreso… · Svuota".
  Restano: 50 frasi vere all'assistente (costa, da decidere), prova con il fratello che usa l'app senza aiuto.
  (12/12 notte, non pubblicato) **Tasse e INPS rifatti** (scelta "A + B" in `prove/tasse.html`): in Conti il totale dell'anno e la prossima
  scadenza (`tasseAnno`, `scadenzeFisco`, `avvisoTetto` in 20); pagina `apriTasse` con tutte le date; Profilo con 2 domande + "Per chi ne sa
  di più"; nel report "Di ogni 100 € che incassi". Report avanzato chiuso fino a 10 lavori fatti con prezzo. Indietro chiude report e tasse.
  **Calcolo tasse controllato sulle regole 2026 (12/12)**, in `20-conti-calcoli.js`: forfettario = 5/15% di (incassato × coeff − INPS),
  coeff 67% artigiani / 86% edilizia (Allegato 4 L. 190/2014); ordinario = IVA 22/122 + INPS + IRPEF 23/33/43% su (incassato − IVA − spese − INPS)
  meno detrazione art. 13 c. 5 TUIR (+50 € tra 11 e 17 mila) + addizionali 2,5% prudenti; "non lo so" = la più alta delle due.
  **Da aggiornare ogni anno**: `INPS_REGOLE` (circolare INPS di febbraio), `IRPEF_SCAGLIONI`, `TETTO_FORFETTARIO` (legge di bilancio 2027: forse 100.000).
- (Fatto e pubblicato 12/12) **Meteo rifatto** (scelta del titolare in `prove/meteo.html`, "La tua scelta"): spento di base; usa **solo la zona
  del Profilo** (prima, senza zona, usava Monza in silenzio; ora accendendolo la chiede); **nessun segno nel calendario**; il tempo sta
  nel titolo del giorno sotto il calendario (grigio "0°–9°", azzurro "Pioggia 13–18"; "1 lavoro · 140 €" tolto dal titolo,
  scelta del titolare); toccandolo si apre la **striscia di oggi + 5 giorni** (oltre non si mostra), tocchi un giorno e ci va. Pioggia = almeno 1 mm
  nelle ore 7-19, con l'orario. Gelo (mattina ≤ 0°) e vento forte (≥ 9 m/s) a scelta, spenti. Previsioni richieste al massimo 1 volta
  l'ora, nascoste se vecchie di 12 ore. Credito MET Norway solo in Impostazioni › Meteo (scelta del titolare). Test: `tests/meteo.test.js`.

- (Scelto 10/12) **Nome dell'app: "Dettalo"** (slogan "Dettalo, ed è fatto."). Resoconto in `reports/Nome per app artigiani.md`
  (scartati: Devo e Dimmi marchi UE di software; Detto, Segnato, Quaderno, Bottega già usati; Sbrigo "duro"). L'assistente resta senza
  nome (tasto "Parla": un nome di persona si confonde coi clienti). Controllo veloce 10/12: dettalo.it e dettalo.app senza DNS, nessuna app
  né marchio trovati sul web. **Da fare prima di spendere**: cercarlo a mano su TMview (classi 9 e 42; dal nostro browser la pagina è
  bloccata), comprare i domini, sentire un consulente marchi. **L'app non è ancora rinominata** (manifest, titoli, pagina scarica/).
  **Controllo del 12/12: Dettalo SCONSIGLIATO.** Nessun marchio registrato "Dettalo" (banca dati WIPO, che comprende Europa e Italia;
  TMview sempre bloccato), ma: (1) esiste già un prodotto **Dettalo** di Pebblebit (voce e video → testo con AI, in italiano, venduto
  in Europa, lanciato il 7/10/2026, sito **dettalo.com**); (2) RaDi (rapportini vocali per cantieri, concorrente italiano) usa
  "dettalo" come parola comune; (3) simile a DENTALO (Italia, domanda giugno 2026, classi 9, 35, 42). dettalo.it/.app/.eu senza DNS.
  Da rifare la scelta del nome. Il server si chiama dettalo-assistente: è interno, non si vede, può restare.
  **Nomi puliti (controllo 12/12: siti .it/.app, marchi WIPO uguali e simili in classi 9/42, ricerca app):** Annotalo (consigliato,
  .it .app .com liberi), Segnaconti, Mastrello, Mestierino (tutti con .it .app .com liberi), Parlalo (.com preso; tante app "Parlo" per le lingue).
  Scartati: Lavorino (esiste Lavorincloud, app italiana per squadre di lavoro), Giornatina (esiste l'app Giornaliera), Segnalino (marchio IT).
  Prima di spendere: consulente marchi.
  **Deciso 12/12:** il nome tenuto è **Annotalo** (slogan "Annotalo, ed è fatto."), ma **non si procede**: niente rinomina, niente domini.
  **Logo:** proposte in `prove/logo.html` (A quaderno, B fumetto, C "A" con spunta, D matita, E voce→riga→punto, più E1/E2/E3 più moderne).
  **Icona dell'app (12/12): logo E2** (la riga morbida col punto) in `public/icon.svg`; i PNG, favicon e badge delle notifiche si rifanno dall'SVG.
  Al titolare piacciono **C** (più sensata con Annotalo) ed **E** (resta valida anche se il nome cambia). Le tiene tutte da parte:
  non scegliere né applicare nulla finché non le richiede; allora rimostrargli la pagina. Idea per decidere: chiedere a fratello e 2-3
  artigiani "cosa fa questa app?" e il giorno dopo "ti ricordi l'icona?".

- (Fatto 10/12) **Niente barre di scorrimento né scorrimento di lato**: in fondo a `stili.css` le barre sono nascoste ovunque e le zone
  che scorrono in su e giù hanno `overflow-x: hidden`. "Nuova spesa" scorreva di lato (la fascia Annulla/Salva era 16px più larga del
  contenuto): ora scorre la finestra intera. Controllate a 360px Clienti, Conti, Preventivi, Per iniziare, Impostazioni, Profilo, Nuovo, Note, manuale.

- (Deciso 10/12) **Piccolo server dell'assistente** (`prove/server-assistente.html`): 1) **codici** preparati prima (es. 20), il titolare ne dà
  uno a ogni persona e lei lo scrive in Impostazioni dove oggi c'è la chiave ("Metti qui il codice per attivare l'assistente"); 2) tetto in
  **frasi al giorno** (+ preventivi al mese) e un tetto in euro per tutti che vede solo il titolare; 3) **paginetta del titolare con
  statistiche fatte bene**, non solo acceso/spento (da proporre: cosa si misura e cosa no — mai frasi né nomi dei clienti).
  Cloudflare (Workers + D1): prima si prova tutto in locale, poi il titolare crea l'account e mette lui la chiave nei "secret".
- (Fatto 10/12, **pubblicato su Cloudflare** https://dettalo-assistente.dettalo-assistente.workers.dev, account del titolare, database D1 in Europa) **Il server dell'assistente** in `server/` (Worker + D1, istruzioni in `server/wrangler.toml`):
  codici tipo PANDA42 (animali e dolci, scelta del titolare: niente attrezzi da giardino), un codice = un telefono alla volta,
  150 frasi al giorno, 10 preventivi al mese, tetto 30 € al mese per tutti (in `[vars]`). Conta: frasi, giri, preventivi, cosa
  chiede (nomi degli attrezzi), Annulla, Da confermare, tempi, errori, costo. **Paginetta** `server/pubblico/index.html`
  (scelta "A + soldi veri di C": risposte in italiano, numeri in euro, grafico, cosa chiedono, persone con scheda, codici),
  password = segreto PASSWORD_PANNELLO. Test: `server/test/server.test.js` (D1 finto con node:sqlite). Prova sul computer:
  `cd server; npm run dev` (127.0.0.7:8787; con `.dev.vars` PROVA=1 risponde finto, niente soldi).
  Nell'app: `SERVER_ASSISTENTE_PUBBLICATO` in 05 = l'indirizzo. La casella della chiave è diventata "Attiva l'assistente"
  (accetta il codice; chi ha ancora la chiave sk-ant- sul telefono continua a usarla). Manuale 16 aggiornato (il codice).
  Segreti messi dal titolare (ANTHROPIC_KEY nuova "server-dettalo", PASSWORD_PANNELLO). Aggiornare il server: `cd server; npx wrangler deploy`.
  **Da fare:** creare i codici dalla paginetta, provarne uno sul telefono (prima frase vera), dare un codice al fratello e
  togliergli la chiave **prima del 19/12** (la sua chiave vecchia scade quel giorno).

### Prima di dare l'app ad altri (privacy e regole, idea del 10/12; non serve finché la usa solo il fratello)
Da una lista di "20 cose" vista online: tenute solo quelle che valgono per noi. Prima della vendita: farla vedere a un consulente privacy.
- **Informativa privacy** (in Impostazioni › Privacy oggi c'è "presto disponibili"). Deve dire: i dati restano sul telefono; niente cookie
  né statistiche (quindi niente banner); cosa esce e verso chi: paese/zona a Photon e Nominatim, meteo a met.no, la frase detta ad Anthropic
  (assistente), la voce a Google (microfono di Chrome); come cancellare tutto ("Ricomincia da zero").
- (Fatto 10/12) **Caratteri e librerie dentro l'app**: `public/fonts/` (Bricolage Grotesque e Manrope, solo latino, `caratteri.css`)
  e `public/vendor/` (Dexie 4.0.8, html2pdf 0.10.1, stesse versioni di prima). Niente più Google Fonts né cdnjs nell'app e in `scarica/`
  (le pagine di `prove/` e `design/` li usano ancora: non vanno online per gli utenti). I .woff2 sono nella cache del service worker.
- **Quando si vende**: termini e condizioni, diritto di recesso, P.IVA e dati aziendali nel sito di vendita, niente recensioni finte
  né promesse senza prove. Licenze già a posto (Bricolage Grotesque, Manrope, Dexie, html2pdf: gratis anche per uso commerciale).
- Già a posto: pochi dati e solo quelli utili, niente trucchi né costi nascosti, buon contrasto e testo grande.

## Trappole da ricordare

- **Gli script si caricano in ordine** (vedi `index.html`) e una funzione definita più avanti **sostituisce** quella con lo
  stesso nome definita prima. Oggi (7/12) non ce ne sono doppie: non crearne.
- **`$`** è definita in `02-calendario-e-home.js`: il codice che gira al caricamento prima di lei non può usarla
  (né `soglie`, `NOTIFICHE` o altre `const` definite dopo): blocca tutta l'app. Usa `document.getElementById`.
- **Anti-flash:** non chiamare `disegnaCorrente()` da `oninput`, `onchange` o `onclick`. Aggiorna solo il DOM necessario.
- **CSS:** le regole più in basso vincono: dal 19/12 gli stili sono in 8 file (`public/css/01-…` → `08-…`), e quelli dopo vincono su quelli prima. Se una modifica non si vede, cerca un'altra regola dello stesso elemento.
- **Nomi lunghi (13/12):** una lista in `display: grid` senza `grid-template-columns: minmax(0, 1fr)` si allarga quanto il nome più lungo
  e le X escono dallo schermo (successo con la rubrica vera del fratello). Le prove dei percorsi (ultimo passo, `fuoriSchermo`) lo controllano
  in Nuovo lavoro, Calendario, Clienti, scheda, Conti, Per iniziare (tutti e due i passi) e Preventivi: una schermata nuova va aggiunta lì.
- **Giorni della settimana:** `NOMI_GIORNI` parte da lunedì: indice `(dt.getDay() + 6) % 7`, non `getDay()`.
- **Modifiche con node/sed:** gli apostrofi dentro stringhe JS tra apici singoli si rompono (usare ’ o l'Edit), e le
  barre `\` delle espressioni regolari si perdono. Dopo, `node --check public/js/<file>.js`.
- **Le date nelle frasi (16/12):** "il 16 dic" ma "l’8 dic" e "l’11 dic": usare `ilGiorno` in `07`.
- **Testi visti dal titolare:** sempre in italiano, anche le frasi brevi mentre si lavora e i riepiloghi finali.

## Dati salvati

- Database: `public/js/dati/00-archivio.js` (Dexie). Salvataggio in `05-salvataggio.js`, diviso per argomento
  (`dbSalvaLavori`, `dbSalvaSoldi`, `dbSalvaNote`, `dbSalvaInbox`, `dbSalvaPreventivi`, `dbSalvaImpostazioni`); `dbSalva()` le chiama tutte.
- **Non cambiare i nomi delle 21 chiavi**: i dati già sul telefono si ritrovano solo con quei nomi. I campi nuovi si
  aggiungono dentro le chiavi esistenti (es. `ultimaCopia`, `avvisiNascosti`, `guida` dentro `impostazioniLavoro`; `fisco`, `categorieFissi`,
  `fissiStelle`, `costiStelle` dentro `datiAttivita`; `ogniMesi` dentro ogni costo fisso; `fisso` dentro la spesa nata da "Pagata").
- Fuori dal database, in `localStorage`: `anthropic_key`, `uso-ai` (richieste del mese), `registro-errori`, `apertureApp`,
  `aspetto`, `manualeUtile`, `prev-skipped`, `scriviPremuto`, `vociCapite`.
- Importi in euro con i decimali (`arrotonda`), date come testo `AAAA-MM-GG`.

## Come provare

- **Mai su `localhost:5173`** (è la scheda del titolare). Il server `vite` è di solito già acceso sulla porta 5173 (`npm run dev`).
- `127.0.0.1:5173` = prove con la demo ("Carica dati di prova" in Impostazioni). `127.0.0.2:5173` = app vuota, come la prima volta.
  Ogni indirizzo ha i suoi dati.
- **Data finta** (solo 127.0.0.x): `?oggi=AAAA-MM-GG&ora=HH:MM`; durante la prova `dataFinta.vaiA('2026-12-10', '17:00')`.
- **Frasi senza spendere**: `await import('/prove/aiuti.js')`, poi `dici('domani alle 9 taglio prato da Rossi, 100 euro')`
  (risposta registrata, va nelle Conferme) e `conferma('Rossi')`. Le frasi registrate sono in `tests/voci-registrate.json`.
- **Copione di due mesi** (127.0.0.1 con la demo, `?oggi=2026-12-04`): `await import('/prove/copione.js')`, `await eseguiCopione()`.
  Dopo aver cambiato le istruzioni dell'assistente: `await registraVoci()` e salvare il risultato in `tests/voci-registrate.json`.
- Telefono simulato: preset `mobile` del browser, poi `desktop`. Sul telefono vero (stesso Wi-Fi): `http://192.168.1.51:5173`.
- Test: `npm test` (562 al 19/12). Costruzione: `npm run build`. Prove fisse: `npm run percorsi`, foto delle schermate `npm run foto` (confronta con `prove/giro/foto-giuste/`), robot dei tasti `npm run giro`: tutte con `GIRO_URL=http://127.0.0.9:5174/`.
- Pubblicazione: `git push` su `main` → GitHub Pages; sul telefono l'app si aggiorna da sola alla prima apertura (o "Cerca aggiornamenti" in fondo alle Impostazioni).
