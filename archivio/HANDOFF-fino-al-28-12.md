# Handoff — app-artigiani (v2, dal 20/12/2026)

Leggi questo file prima di toccare il codice. Regole di lavoro: `CLAUDE.md`. Dove sta ogni cosa: `MAPPA.md`.
Regole grafiche: `design/VOCABOLARIO.md`. La storia fino alla v1 (perché le cose sono fatte così): `archivio/HANDOFF-v1.md`
e `archivio/HANDOFF-storia.md`. Questo file tiene **solo quello che serve oggi**: se una cosa diventa vecchia, toglila.

## Dove siamo

- **Un solo utente vero**: il fratello del titolare, giardiniere, con i suoi dati sul telefono (app data il 7/12/2026).
- **Pubblicato il 20/12 sera: `main` = `43162f8`.** È la fine della v1: tutta l'app rifatta col nuovo stile, controllata
  da 0 a 100 (robot, foto, tre agenti), pulita (circa 760 righe in meno), poi le modifiche del titolare fino al Piano del mese.
- **Si lavora sul ramo `meno-roba`.** `main` è la versione sul telefono del fratello.
- **Pubblicare solo quando lo dice il titolare:** `git branch -f main meno-roba && git push origin main`
  (remote `origin` = `github.com/Alessandro8800/app-artigiani`; il titolare ha anche un altro account GitHub: non confondere).
  GitHub rifà test, percorsi e build (`.github/workflows/pubblica.yml`): se non passano non pubblica.
  Sul telefono l'app si aggiorna da sola alla prima apertura; i dati restano (provato il 19/12).

## Da fare (v2)

1. **Prova sul telefono vero** (sul computer non si può): PDF del preventivo col logo, gesti col dito (mesi, Rotella, Agenda che scorre
   con oggi al centro), microfono di Parla, app aperta due volte, "Apri WhatsApp" del Piano del mese, notifiche ad app chiusa.
2. **Primo Piano del mese vero (1° gennaio 2027)**: il titolare lo legge e dice cosa manca o è inutile → si cambia `PROMPT_PIANO`
   in `25-piano-mese.js` (non la grafica).
3. **Impressioni del fratello** dopo qualche giorno: cosa non trova, cosa lo rallenta, cosa scrive ancora su carta.
4. Da decidere quando serve:
   - il Piano conta come **1 dei 10 preventivi al mese** sul server (il server conta così ogni chiamata Sonnet); per separarlo va cambiato
     `server/src/index.js` e pubblicato il server (`cd server; npx wrangler deploy`, lo fa il titolare);
   - chi aveva il Report aperto con la soglia vecchia (10 lavori) lo rivede chiuso fino a 20 lavori e un mese di app.

## Il piano verso il Play Store (deciso il 21/12/2026)

Scelta del titolare: **prima l'app finita, poi lo store.** Si parte dall'assistente. I dettagli di ogni punto sono in
`REPORT-2026-12-21.md` (il numero tra parentesi è la sezione). Un blocco alla volta: prova in `prove/`, scelta, codice.
Quando un blocco è finito, toglilo da qui.

**1. Assistente** (report 8)
- **1a. Costi: fatto il 21/12** (non ancora pubblicato). Prezzi controllati sul sito Anthropic: giusti (Haiku 0,10 / 0,50 $,
  Sonnet 2 / 10 $ per milione). Una frase costa circa un decimo di centesimo, un preventivo fino a 6 centesimi.
  Le istruzioni sono in due pezzi (`sistemaAttrezzi` in `23`): regole fisse uguali per tutti, col segno della memoria, poi quello che
  cambia. **Non mettere mai niente di variabile in `REGOLE_ATTREZZI`** (un test lo controlla). Sul server: tetto per persona
  (`TETTO_PERSONA_EURO`, 5 € al mese, scelto dal titolare), passano solo i campi dell'app, richieste sotto 200.000 caratteri. Resta:
  - **pubblicare il server** (`cd server; npx wrangler deploy`, lo fa il titolare): finché non lo fa, tetto per persona e filtri non valgono;
  - guardare nella paginetta, dopo qualche giorno, se il costo per frase è sceso (la memoria dura 5 minuti: aiuta con frasi vicine
    e, più avanti, con tante persone);
  - il server ancora non sa se la richiesta viene davvero dall'app: per esserne sicuri le regole devono stare sul server (punto 5).
- **1b. Parla, le cose nuove a voce: fatto il 21/12** (scelte dal titolare: solo quelle utili da dire, non tutto). In `23-attrezzi.js`:
  lavoro già fatto (`nuovo_lavoro` con `fatto`), più giorni (`giorni`), Con chi? (`con`, anche in `cambia_lavoro`; `mettiConChi`),
  pagamento col giorno passato (`data`), categoria della spesa e costo fisso ogni 1–12 mesi (`costo`), `costo_fisso_pagato`,
  `nuovo_cliente`, `apri_contatto` (Chiama / Portami lì: mostra il tasto nell'avviso, serve un tocco), `preventivo_risposta`,
  le domande `giorni_liberi`, `tasse_anno`, `spese_periodo`, e la memoria della frase prima (`_giroPrima`, 5 minuti, Annulla la svuota).
  - **Restano a mano** (scelta del titolare): lavoro che si ripete (va in Conferme), cambiare o togliere pagamenti e spese, mandare
    il sollecito, aprire una schermata, rinominare / cambiare tipo / eliminare un cliente, impostazioni, spunte di "Cosa c'è da fare".
  - **Provato con l'assistente vero il 21/12** (scheda 127.0.0.9, 27 frasi): tutte capite; un solo errore, corretto (i giorni detti per
    nome ora restano in fila). La memoria delle istruzioni funziona: 7.463 token riletti a un decimo, circa 1.750 nuovi a frase.
    Una frase costa circa 0,03 centesimi con la memoria calda, 0,1 a freddo. Nella scheda 127.0.0.9 è rimasto attivo un codice di prova.
    Piccolo spreco: Haiku scrive una riga di spiegazione prima dell'attrezzo anche se le regole dicono di no (pochi token).
  - Una funzione nuova a mano si aggiunge a voce solo se serve; ogni attrezzo nuovo ha la sua frase in `PAROLE_PARLA` (c'è un test).
- **1c. Assistente vecchio tolto il 21/12.** Via da `06` la vecchia chiamata (istruzioni, contesto, lettura della risposta: 163 righe)
  e l'interruttore `assistenteNuovo`. Le frasi passano solo da `frasePerAssistenteNuovo` (23). In `06` resta quello che serve a tutti:
  microfono, casella Scrivi, `validaOperazione`, le Conferme (`aggiungiVoceInbox`), cronometro e preventivo a voce.
  `prove/copione.js` ora usa solo le frasi registrate; `prove/gara.js` non ha più il concorrente vecchio.
  **Le 3 settimane di calendario restano così** (deciso col titolare il 21/12): per un giorno più lontano l'assistente guarda da solo
  con un giro in più; allargare farebbe pagare di più ogni frase. **Resta da fare:** riscrivere le regole perché
  Haiku non scriva la riga di spiegazione prima dell'attrezzo. `contaVoceCapita` (02) non la chiama più nessuno: da togliere o riusare.
  **21/12 sera.** Riga inutile: aggiunta in cima alle regole "la risposta è SOLO la chiamata". Provato con 6 frasi vere: la scrive ancora
  in 3 su 6 (ragiona sulle date). Costa circa 20 token a frase e non si vede: lasciata così, non insistere. `contaVoceCapita` ora la
  chiama l'assistente nuovo (dopo 5 frasi capite l'esempio "Prova a dire" sparisce). Tolte `scartaLavoro` e `valoreRegime` (nessuno le
  usava). Guida › "Cosa capisce: tutte le frasi": aggiunte le frasi nuove e "Le parole che contano"; da "Cosa posso dire?" c'è il rimando.
- **Voce e parole da dire: fatto il 21/12** (prova `prove/parla-voce/`, scelte B + D + E). Tutto in fondo a `23-attrezzi.js`:
  `mostraRispostaAI` (avviso in basso + voce del telefono, solo per le risposte alle domande; interruttore "Parla risponde a voce"
  in Impostazioni, salvato in `aspetto.voce`), `PAROLE_PARLA` (le frasi: l'esempio che cambia nel riquadro di ascolto e
  "Cosa posso dire?"; toccando una frase finisce nella casella Scrivi). **Ogni attrezzo nuovo aggiunge la sua frase a `PAROLE_PARLA`.**
  Da provare sul telefono vero: com'è la voce di Android, e se il microfono riparte bene dopo una risposta a voce.
- **Salvato con git il 21/12 (blocco assistente), non pubblicato:** il push si fa a lavoro finito, quando lo dice il titolare.
- **1d. Le parole da dire** (chiesta dal titolare il 21/12): una guida corta con le parole che non fanno sbagliare l'assistente
  (es. "ricordami", "sposta", "cancella", "fammi il preventivo"). Prima la prova in `prove/`. Insieme, l'assistente deve capire
  anche i modi vicini ("ricorda" come "ricordami"): la guida aiuta, non deve essere obbligatoria.

**Deciso il 21/12: l'app è solo per i giardinieri.** Niente scelta del mestiere; "giardiniere" nelle istruzioni resta.

**2. Dati al sicuro: fatto il 21/12** (report 1, punti 1-3 e 5; provato nella scheda 127.0.0.9 rovinando apposta un dato).
- **Caricamento:** `dbCarica` dice com'è andata. Se i dati non si leggono l'avvio (in fondo a `11b`) si ferma prima di
  `segnaPronto`: niente salvataggi, finestra "Non riesco a leggere i tuoi dati" con Riprova e Salva una copia (`datiNonLetti`, `05`).
  Un database aperto a metà ora conta come chiuso (`00-archivio`).
- **Se il telefono non salva:** striscia rossa in cima finché non torna a salvare (`ARCHIVIO.seNonSalva` → `strisciaNonSalva`).
- **Ripristino:** `controllaCopia` guarda tutto il file prima di toccare i dati. I dati di adesso restano da parte 30 giorni
  (riga `copiaDiPrima` nel database, fuori dalle copie): "Torna a com'era prima" in Impostazioni › Copia dei dati.
- **`public/reset.html` tolta.**
- Resta per il punto 3: oggi un solo dato rovinato ferma tutta l'app (è la scelta sicura); "un lavoro rovinato non blocca tutto" è lì.
- Non provato sul telefono vero (memoria piena davvero).

**3. Cose da fare presto: fatto il 21/12 in tre blocchi** (report 2; test, build e `npm run percorsi` passano).
- **Difetti.** La scheda del lavoro salva a ogni modifica, cosa e note anche mentre scrivi, e quando l'app va in secondo piano
  (in fondo alla parte "scheda" di `08`). Un dato rovinato non blocca tutto: le parti leggere (impostazioni, Conferme, cronometro…)
  ripartono come all'inizio; lavori, pagamenti e spese con data o cifra rovinata si sistemano all'apertura (`riparaDati`, `05`);
  la riga di prima resta nel database con la chiave `rotto-…`. I preventivi tengono il loro regime (`p.regime`, `regimeDi`):
  bollo e IVA non cambiano più col Profilo. La maiuscola del nome di un cliente si può correggere.
- **Due clienti con lo stesso nome: deciso di NO (titolare, 21/12).** Con due "Mario Rossi" Parla non saprebbe quale scegliere.
  L'app rifiuta il doppione e consiglia di aggiungere qualcosa per distinguerlo (es. la via). Resta così: non riproporlo.
- **Grafica.** Tocco a 48 (regole in fondo a `08-ultime-regole.css`; misurato a 375 di larghezza su Calendario, Clienti, Conti,
  Preventivi, Impostazioni, lavoro, nuovo lavoro, scheda cliente, giorno). Resta sotto 48 solo l'interruttore dei pezzi (50×30).
  Grigio chiaro del tema chiaro (`--p-3`) più scuro. Parole: "Ti devono", niente "browser", "AI", "demo", "tutorial" a schermo.
  Conti: via le caselle col trattino e lo zero sopra i mesi vuoti.
- **Velocità.** Il database scrive solo le righe cambiate (`scritto` in `00-archivio`): toccare una nota scrive 1 riga, prima 21 due volte.
  Ridisegnare tutto (`tutto()`) misurato sul computer: 14 ms con 264 lavori, 81 ms con 2.100. Su un telefono lento può arrivare a
  qualche decimo di secondo: da misurare sul telefono vero prima di rifare il ridisegno a pezzi.
- **Peso: non toccato.** Il PDF si carica già solo quando serve; resta nella memoria dell'app perché funzioni senza internet.
  Codice non compresso e stili a strati restano come sono.

**Guida aggiornata il 21/12 sera** (richiesta del titolare: "aggiornata", scritta per chi scarica l'app e parte da zero).
Tre revisori hanno confrontato le 100 pagine col codice; corretti circa 190 punti in `16/17/18-manuale-*.js`, `14-guida.js`,
`09b-per-iniziare.js`. Pagina nuova `pb-dati` (non riesce a leggere / striscia rossa). Rifatti: foglio del giorno, notifiche (6 tappe,
pausa "In ferie"), regime/IVA/bollo, scheda cliente, spese. Difetti dell'app trovati e corretti: "Ricomincia da zero" cancellava il codice
dell'assistente (ora resta, come promesso); "Parla risponde a voce" era finita nel gruppo Aiuto (ora in Avvisi); la notifica di inizio mese
contava tra i "senza risposta" anche i preventivi già decisi. **Resta nella guida:** chi scarica l'app da solo non sa a chi chiedere il
codice dell'assistente ("te lo dà chi ti ha dato l'app") e "Per ora l'app è in prova": dipendono dal punto 5 (iscrizione vera).
Non verificati a schermo: colori dei puntini senza colore scelto, testi dell'orario ("Scegli l'ora", "Nessuna ora"), "Importa da file contatti".

**4. Decisioni del titolare** (report 5; servono prima del punto 5): nome (uno solo: oggi "Lavori e Pagamenti", "Annotalo", "Dettalo"; al titolare "Annotalo" non convince,
delle proposte salva solo **"Dimmelo"**: dimmelo.com è preso dal 2019, dimmelo.app risulta libero, .it e marchi da controllare a mano),
dominio e spostamento dell'app (facile solo finché l'utente è uno), per chi è (giardinieri o tutti), prezzo e cosa dà l'abbonamento,
account Google personale o azienda.

**5. Server per sconosciuti e abbonamento** (report 1 punti 6-9, report 9). Iscrizione vera al posto dei codici, via la chiave
incollata, dati che scadono. Abbonamento: il Play Store li fa; consiglio partire col suo sistema, Stripe dopo.

**6. Copia automatica online** (report 1 punto 4).

**7. Privacy e scheda dello store** (report 1 punti 10-12, report 4). Informativa, consensi, cancellare i propri dati, testi e foto.
Qui serve il consulente (marchi e privacy).

**8. Guscio Android e prova chiusa** con 12 persone per 14 giorni (report 4).

**9. Pubblicità.** Dopo: i 12 tester sono il primo passo.

## Com'è l'app oggi (in breve)

- **Barra in basso**: Calendario, Clienti, Parla, Conti, Preventivi. Profilo e Impostazioni dalle icone in alto nel Calendario.
- **Calendario**: viste Mensile, Con i nomi (2 nomi + "+N"), Rotella (2 lavori + Mostra altri), Agenda (scorre su e giù, oggi al centro,
  2 lavori + "+N altri"), Anno. Il giorno scelto: nome a sinistra, meteo a destra. Spostare un giorno: un solo calendario con conferma.
- **Lavoro**: tendine Orario, Con chi? (solo se in Profilo c'è qualcuno in "Chi lavora con te"), Prezzo, Costi, Cosa c'è da fare, Note.
  Il collaboratore scelto in Con chi? va da solo nei Costi col prezzo all'ora **di quel giorno** (cambiare il prezzo dopo non cambia i lavori vecchi).
- **Spesa** in tre: Di un lavoro (più spese insieme, tasti rapidi), Dell'attività (categorie, nome), Costo fisso (ogni 1–12 mesi).
  Niente costi stimati: il guadagno toglie solo i costi segnati. Un costo fisso conta quando tocchi "Pagata", alla data della scadenza.
- **Conti**: mese/anno, Tasse (solo dal regime: Forfettario 5% o 15%, Ordinario a scaglioni, senza nominare IRPEF; avviso degli 85.000 €),
  spese in tre tendine (lavori, attività, costi fissi; dentro, le categorie con la freccia ‹), **Report avanzato** (si apre dopo 20 lavori
  fatti e un mese di app): risposta in cima, Piano del mese, 6 tappe, Il tuo anno (anno vero, si apre dopo un anno di app).
- **Piano del mese** (`25-piano-mese.js`): dal 1° del mese, se il mese chiuso ha almeno 3 lavori fatti, "Fammi il piano", uno al mese.
  Sonnet scrive titolo, Come stai lavorando (bene / consiglio / occhio), 3 cose da fare con messaggio WhatsApp, una cosa che non sapevi.
  Entra / Esce / Resta li calcola l'app. Salvato in `datiAttivita.piani['AAAA-MM']`, con le spunte in `fatti`.
- **Preventivi**: regime scelto prima; nel forfettario niente IVA e bollo 2 € sopra 77,47 €; nell'ordinario IVA 4/10/22% (parte dalla più alta).
- **Clienti**: scheda con Lavori (fino a oggi) e Pagamenti; solleciti a scaletta (1° messaggio, 2° messaggio, Telefona, Ultimo avviso) col Lei.
- **Profilo**: La tua attività (regime qui), Chi lavora con te (dipendenti con stipendio + tasse e giorno di paga; collaboratori a ore),
  Lavori e spese (Lavori più comuni, Spese dell'attività, Spese dei lavori, Costi fissi: elenchi con 5 stelle, il resto dietro "···").
- **Assistente** (Parla): attrezzi in `23-attrezzi.js`, fa subito con Annulla, se mancano dati va in Conferme. Haiku per le frasi,
  Sonnet per preventivi e Piano. Con il **codice** passa dal server Cloudflare (`dettalo-assistente…workers.dev`), che tiene la chiave.

## Regole decise (non cambiarle senza il titolare)

- Prima la prova in `prove/`, poi la scelta, poi il codice. Modifiche passo passo come le detta il titolare.
- Stile: tendine con la linea luminosa che sfuma, caselle a linea, frecce › e ↗, **spunta di Fatto** (`CF_SEGNO`) mai cerchi vuoti,
  5 tipi di tasto, un solo pacchetto di icone, arancio solo per ciò che è aperto o si tocca. Dettagli in `design/VOCABOLARIO.md`.
- Avvisi in basso solo per: Annulla, cose dette a voce, errori, cose finite dove non si vedono.
- Niente frasi o consigli senza abbastanza dati (Report: ogni tappa ha la sua soglia).
- Nel Piano del mese nessuna frase su quali dati vanno all'assistente (scelta del titolare).

## Trappole

- **Ordine degli script** (`index.html`): una funzione definita dopo sostituisce quella con lo stesso nome. Non crearne di doppie.
  Un file nuovo va aggiunto a `index.html` (i test leggono l'elenco da lì) e a `MAPPA.md`.
- **`$`** nasce in `02-calendario-e-home.js`: il codice che gira al caricamento prima non può usarla.
- **Stili**: 8 file `public/css/01…08`, quelli dopo vincono. Le regole nuove vanno in fondo a `08-ultime-regole.css`.
  Se una modifica non si vede, cerca un'altra regola dello stesso elemento.
- **Anti-flash**: non chiamare `disegnaCorrente()` da `oninput`/`onchange`/`onclick`.
- **Giorni**: `NOMI_GIORNI` parte da lunedì → indice `(getDay() + 6) % 7`.
- **Liste in grid** senza `grid-template-columns: minmax(0, 1fr)` si allargano col nome più lungo (le prove dei percorsi lo controllano).
- **Modifiche con node/sed**: apostrofi e `\` si rompono; dopo, sempre `node --check public/js/<file>.js`.
- **Date nelle frasi**: "il 16 dic" ma "l’8 dic": usare `ilGiorno` (in `07`). Mesi per nome: `meseLungo(Date)`.
- **Costi fissi**: ogni quanto è `ogniMesi` (1–12; i vecchi `frequenza` mensile/trimestrale/annuale valgono ancora): usare `mesiRic(r)`.
- **Worktree**: mai `node_modules` collegato dentro un worktree (`git worktree remove` cancella i pacchetti veri).

## Dati salvati

- Solo sul telefono: IndexedDB con Dexie, solo da `public/js/dati/00-archivio.js`. Salvataggio in `05-salvataggio.js` (`dbSalva()`).
- **Non cambiare i nomi delle 21 chiavi**: i campi nuovi vanno dentro chiavi esistenti (es. `piani`, `fisco`, `categorieFissi`,
  `fissiStelle`, `costiStelle` dentro `datiAttivita`; `guida`, `ultimaCopia` dentro `impostazioniLavoro`).
- I dati vecchi si sistemano da soli all'apertura (INPS/INAIL ignorati, stipendi → costo fisso "Stipendi", spese ripetute vecchie contate
  come allora). Una copia fatta con una versione vecchia si rimette nella nuova (Impostazioni › Copia dei dati).
- Fuori dal database (`localStorage`): `anthropic_key`, `uso-ai`, `registro-errori`, `aspetto`, `bozza-lavoro` e poco altro.
- Importi in euro coi decimali (`arrotonda`), date come testo `AAAA-MM-GG`.

## Come provare

- **Mai su `localhost`** (è la scheda del titolare). Server di prova: `http://127.0.0.9:5174/` (altro: 127.0.0.5:5173).
  Ogni indirizzo ha i suoi dati. `127.0.0.2` = app vuota. Data finta: `?oggi=AAAA-MM-GG&ora=HH:MM`.
- Prima di salvare con git: `npx vitest run` (623 test al 21/12) e `npm run build`.
- Prima del push anche: `npm run percorsi` (10 passi). Con `GIRO_URL=http://127.0.0.9:5174/`:
  `npm run foto` (confronta con `prove/giro/foto-giuste/`; se il cambio è voluto, copiare da `foto-nuove`), `npm run giro` (robot dei tasti, ~25 min),
  `npm run gatto`, `npm run dati`, `npm run telefono`.
- **Cambi piccoli** (una scritta, un colore): test + la foto di quella schermata. Il giro completo solo prima del push.
- Frasi all'assistente senza spendere: `await import('/prove/aiuti.js')`, poi `dici('…')`.
- Il Piano del mese con l'assistente vero si prova solo da entrati (account Google) nella scheda di prova, o con un server finto come fa `prove/giro/percorsi.mjs`: mai prendere niente da localhost.
- Non salvare con git: `PUBBLICA-CONTATTI.bat`, `prove/foto-solleciti/`, `prove/revisione-occhi-nuovi/`, `prove/collaudo-esempi/`, `*.png` sparsi nella cartella principale.

## Idee di funzioni (21/12 sera, NON decise: si scelgono dopo il mese coi dieci giardinieri)

- Foto del lavoro (prima e dopo), attaccate al lavoro e mandabili al cliente.
- Richiamo di stagione: "un anno fa hai potato da Rossi: lo risenti?".
- Conto di fine lavoro da mandare su WhatsApp (non fattura).
- Messaggio al cliente "arrivo domani alle 9".
- Pioggia: proporre di spostare i lavori di domani.

Pagina di presentazione: prove/pagina-presentazione (tono da collega, scopo: un tocco su Provala). Mancano nome, numero WhatsApp, email, foto vera.

## Parla è passivo (24/12, scelta del primo utente: NON riaprire)

Il fratello non vuole che l'assistente risponda: né a voce né a testo. Parla **segna e basta**.

- Tolti: la voce del telefono, l'interruttore "Parla risponde a voce", gli attrezzi delle domande (`soldi_cliente`, `conti_periodo`, `giorni_liberi`, `tasse_anno`, `spese_periodo`), il gruppo "Domande" di "Cosa posso dire?" e le domande nella guida.
- A una domanda l'app dice solo: "Parla segna le cose, non risponde alle domande" (testo fisso dell'app, `eDomanda` in `23-attrezzi.js`). Quello che scrive l'assistente non si mostra mai.
- Restano: l'avviso con Annulla dopo una cosa fatta, i tasti Chiama / Portami lì, la domanda coi tasti "Per quale cliente?" quando serve per segnare, la memoria della frase prima.
- Quanto sopra supera i punti del piano che parlano di "risponde a voce" e "più domande".

## Concorrente: Verde Pro (visto il 24/12, verdeproapp.it)

App per giardinieri, web app installabile (niente Play Store), con account, dati online, pagamenti con Stripe, prova 30 giorni senza carta.

- Punta su: buono di lavoro con **firma del cliente col dito**, **conto mandato su WhatsApp** a fine lavoro, km e carburante calcolati, macchine, condomini, collaboratori col loro telefono (senza vedere i prezzi), «fotografa un preventivo».
- Prezzi (IVA inclusa, annuale): Solo 99 € (max 40 clienti), Base 185 €, Pro 384 € (5 collaboratori). C'è anche un piano officine.
- Non ha la voce. Noi sì: è la nostra differenza. Noi non abbiamo: account e copia online, firma del cliente, conto di fine lavoro, km.
- Cosa cambia nel piano: il **conto di fine lavoro su WhatsApp** sale in cima alle idee; account + copia online + prova gratis + Stripe sono la strada (non lo store).

## Conto di fine lavoro: FATTO (24/12)

Profilo › **Conto al cliente** (sotto "Chi deve pagare"): Mai (di base), Chiedo io, Sempre (`contoDopoFatto`, salvato con le impostazioni del lavoro e nella copia).

- **Chiedo io**: dopo Fatto, nell'avviso accanto ad Annulla c'è "Manda il conto". In questo caso il tasto "Metti le ore" non compare (i tasti sono due).
- **Sempre**: dopo Fatto a mano si apre subito WhatsApp. A voce resta il tasto (il telefono non apre WhatsApp da solo dopo una frase).
- **A voce**: "Rossi è fatto, manda il conto" mette il tasto anche con Mai (`manda_conto` in `segna_fatto`).
- Il messaggio (`testoConto` in `07-clienti.js`) è fisso: lavoro, totale, quello che resta se c'è un acconto, firma. L'invio lo fa sempre lui. NON segna pagato.
- Niente tasto se non c'è da chiedere (senza prezzo o già pagato). Senza numero del cliente si apre WhatsApp e il contatto lo sceglie lui.
- Il testo si cambia lì sotto, come i solleciti: è il messaggio `conto` in `MESSAGGI_DEFAULT` (graffe: {lavoro} {importo} {nome} {firma}), con occhio e "Testo di base". La voce va elencata in `GRUPPI` del Profilo (`10b`, riga "Clienti e pagamenti"), altrimenti non compare.
- Provato il 24/12 nella scheda di prova: pagina, testo cambiato, Fatto, e due frasi vere all'assistente ("è fatto" → solo Annulla; "è fatto, manda il conto" → tasto).
- (24/12 sera) La casella del testo è alta quanto il testo (vale anche per i solleciti). Guida: pagina `sol-conto`.
- (24/12 sera) **Lente in alto a destra di Profilo e Impostazioni**: cerca in tutte e due insieme (`cercaNelleVoci`, in fondo a `10b`). Guarda nome, valore e le parole di `PAROLE_CERCA`: una voce nuova va aggiunta lì. Tasti e interruttori trovati non partono da soli.
- Non fatto: il conto non parte dal cronometro ("ho finito") né dalla scheda del lavoro; non si ricorda se il conto è già stato mandato.
- Test: `tests/conto-fine-lavoro.test.js`. Non provato sul telefono vero.
- Ordine che resta: 1) nome e dominio (dimmelo.it è preso, dimmelo.app risulta libero), 2) account + copia online, 3) prova gratis + Stripe, 4) pagina online, 5) dieci giardinieri.

## Nome e indirizzo (24/12)

- **Nome: Dimmelo.** Messo nel titolo, nell'app installata (`vite.config.ts`) e in `scarica/`. Il server resta `dettalo-assistente` (cambiargli nome cambierebbe il suo indirizzo e il database): non toccarlo.
- **Indirizzo: dimmelo.app**, comprato dal titolare su Cloudflare.
- **Come collegarlo: Cloudflare Pages dallo stesso repository** (comando `npm run build`, cartella `dist`, ramo `main`), NON il "custom domain" di GitHub Pages: quello fa rimbalzare il vecchio indirizzo sul nuovo e il primo utente non raggiunge più i suoi dati (IndexedDB è legato all'indirizzo).
- **Spostare il primo utente**: copia dei dati dall'app vecchia, installa da dimmelo.app, rimetti la copia. Anche il codice dell'assistente va rimesso. L'indirizzo vecchio (github.io) resta acceso.
- Da fare dopo: account (Google + email con codice), copia automatica online, assistente senza codice con limite gratis.

## Account: scelte fatte (24/12, prova `prove/account`)

- **Si entra subito** (idea A): la prima schermata è "Entra", con Google e con l'email (codice di 6 cifre, niente password). Resta "Prima la provo" per chi vuole guardare senza entrare.
- Senza account: l'app funziona a mano, Parla no. Con l'account: Parla gratis con un limite di frasi al mese (numero da decidere), copia online automatica.
- Il codice dell'assistente sparisce. Il primo utente: il suo codice diventa il suo account.
- Da decidere: un telefono per volta o più insieme (proposta: uno per volta).
- dimmelo.app: collegato dal titolare il 24/12 a un Worker Cloudflare `app-artigiani` (account "3farminfo", diverso da quello del server dell'assistente), costruito da `main` con `npx wrangler deploy --assets ./dist --name app-artigiani --compatibility-date 2026-12-01`.

## Server degli account (24/12): primo pezzo fatto, NON pubblicato

- `server/src/account.js`: `POST /account/codice` (manda 6 cifre, valgono 10 minuti, max 5 l'ora per email), `POST /account/entra` (dà un gettone; 5 sbagli bruciano il codice; un telefono per volta), `GET /account/io`, `POST /account/esci`. Nel database solo le impronte di codici e gettoni. Test: `server/test/account.test.js`.
- **Manca chi spedisce le email**: senza, `/account/codice` risponde `email_non_pronta`. `EMAIL_FINTA="1"` solo per le prove sul computer (il codice torna nella risposta): MAI sul server vero. Il servizio lo sceglie il titolare.
- **Mancano**: la schermata Entra nell'app (prova `prove/account`, idea A), la copia online, Parla col gettone al posto del codice, Google, la paginetta con gli utenti.
- **Spostare il server sull'account Cloudflare del dominio** (oggi sta su un altro account): non fatto. Passi: `wrangler login` con l'account giusto, `wrangler d1 create`, mettere il nuovo `database_id` in `wrangler.toml`, rimettere i segreti (ANTHROPIC_KEY, PASSWORD_PANNELLO, VAPID_JWK, SALE), portare i dati del database (esporta e importa), pubblicare, poi cambiare `SERVER_ASSISTENTE_PUBBLICATO` nell'app. Va fatto insieme allo spostamento del primo utente su dimmelo.app. Il sito 3farm sullo stesso account non viene toccato: è un altro Worker.

## Entra con Google (24/12): scritto, NON pubblicato, NON provato con Google vero

- **Scelta del titolare**: nessun codice a nessun utente nuovo. Si entra SOLO con Google (un tocco), il server salva l'utente e Parla funziona. L'entrata con email e codice resta nel server ma spenta e senza schermata: non riproporla.
- Google Cloud: progetto `Dimmelo` (organizzazione 3farminfo-org), client web con origine `https://dimmelo.app`. Il Client ID sta in `server/wrangler.toml` e in `public/js/05d-account.js` (non è un segreto; il client secret non serve e non va chiesto).
- Server: `POST /account/google` (controlla la firma del foglio di Google); chi ha il gettone parla senza codice (`controllaCodice`: conteggi sotto `u:<id>`). Test in `server/test/google.test.js`.
- App: schermata `#entra` all'apertura (non se c'è già un codice, non dopo "Prima la provo", non nelle prove automatiche), `05d-account.js`, Impostazioni › Assistente con "Sei entrato come" ed Esci. Parla senza account apre Entra. Chi ha un codice continua a usarlo ("Ho un codice" nelle Impostazioni).
- **Si può provare solo su https://dimmelo.app**, dopo aver pubblicato server e app: Google accetta solo quell'indirizzo. Nella scheda di prova il tasto di Google non si carica.
- Mancano: la paginetta con gli utenti, il limite gratis di frasi per utente (oggi valgono quelli di tutti), la copia online, Elimina account.

## Copia online dei dati (24/12): scritta, NON pubblicata (né server né app)

- **Dove sta**: nel database del server (tabella `copie`, una riga "ultima" e una "prima" per persona), come testo compresso (`gz:` + base64). 264 lavori di prova = 141 KB, compressi 24 KB. Limite 1,5 milioni di caratteri per copia. Scelto il database e non un magazzino di file: zero cose da attivare per il titolare; si potrà spostare senza toccare l'app.
- **Server** (`server/src/account.js`): `GET /account/copia` (`?solo=info`), `POST /account/copia`, `POST /account/elimina`. Rifiuta un telefono vuoto sopra una copia piena e un telefono diverso senza `forza`. Test: `server/test/copia.test.js`.
- **App** (`public/js/10f-copia-online.js`): sale da sola (ogni 3 minuti se è cambiato qualcosa, e quando l'app va in secondo piano), solo se il telefono è "legato". Entrando: online vuoto → manda; online pieno e telefono vuoto → "Abbiamo trovato i tuoi dati"; dati da tutte e due le parti → "Quali dati tengo?". Rimettere usa `ARCHIVIO.sostituisciTutto` (i dati di prima restano 30 giorni). Impostazioni › Assistente: riga "Copia online", Esci, "Elimina account e dati online". Test: `tests/copia-online.test.js`.
- **Non provato**: col server vero, e il ripristino fino in fondo su un secondo telefono (provati a schermo, con un server finto, il primo invio, la riapertura della copia e la domanda).
- **Privacy**: da ora sul server ci sono i dati dei clienti di chi entra. Serve l'informativa vera PRIMA di dare l'app a sconosciuti.
  - **(24/12 notte) Fatto quello che si poteva fare da soli**: Impostazioni › Privacy e la guida (`inizio-dati`) ora dicono il vero. Per chi è entrato: la copia online, i dati dell'account (email e nome di Google, attività, telefono, città, che telefono usa, piano) e come cancellare tutto. Per chi non è entrato: solo sul telefono. **Manca ancora l'informativa legale** (chi è il titolare del trattamento, contatti, a chi passano i dati: Cloudflare, Anthropic, Google; per quanto tempo; i diritti): quella la deve scrivere o controllare il consulente. In fondo alla pagina resta "Informativa completa e termini: presto disponibili".
  - **Bozza dell'informativa**: `documenti/informativa-privacy-BOZZA.md`, scritta guardando cosa fa davvero il codice. Ha i buchi segnati `[…]` e in fondo 12 punti per il consulente (i più seri: i dati dei clienti dell'artigiano che salgono con la copia → accordo da responsabile nei Termini; la copia online non è cifrata; "Elimina account" cancella anche i pagamenti dell'abbonamento; account fermi e conteggi senza scadenza). Non è collegata all'app finché il consulente non l'ha vista.
- **Il primo utente** si sposta su dimmelo.app quando questo è pubblicato e provato: entra con Google, rimette la copia dal file, e da lì la copia sale da sola.

## Pannello nuovo del titolare (24/12)

Rifatto da zero su richiesta ("database professionale, tutti i dati, piani di abbonamento"). Scelte del titolare: si usa **dal computer**; piani **Prova (gratis, a tempo) oppure Pro**; dal Profilo salgono attività, telefono, città; dei dati di lavoro **solo i numeri** (mai clienti o cifre).

- **Server**: `server/src/admin.js` (strade `/pannello/api/admin/…`, stessa password), `server/src/account.js` (colonne nuove di `utenti`; tabelle `impostazioni_admin`, `pagamenti_abb`, `storia`; `pianoDi`, `/account/profilo`).
- **Pagina**: `server/pubblico/index.html` (Panoramica, Utenti con scheda, Abbonamenti, Assistente e costi, Qualità, Codici). Quella di prima resta in `server/pubblico/vecchia.html`.
- **Regola dei piani** (in `messaggi`, `server/src/index.js`): prova finita o bloccato → Parla risponde `prova_finita` / `bloccato`; l'app a mano e la copia online continuano. Chi si era iscritto prima: la prova conta 30 giorni dall'iscrizione. Limite di frasi al mese: per piano (Abbonamenti) o per persona (scheda).
- **App**: `mandaProfilo()` in `public/js/24-misure.js`; messaggi nuovi in `05c-chiamate-assistente.js`.
- **Per guardarlo senza toccare il server vero**: `node --experimental-sqlite server/test/prova-pannello.mjs` → `http://127.0.0.9:5180` (password `prova-prova`, 14 persone finte).
- **Manca**: Stripe (i pagamenti si segnano a mano); l'informativa privacy deve dire che salgono attività, telefono, città e i numeri d'uso.
- **Non pubblicato**: serve `wrangler deploy` (server e pannello) e il push (app).
- **Aggiunte dopo (24/12)**: dalla scheda si correggono nome, email, telefono, attività, città e "come ci ha conosciuto" (l’email è solo di contatto: l’accesso va con l’account Google; i campi corretti a mano restano fermi, colonna `fissi`); tasti Copia email / telefono; pagina **Analisi** (`admin/analisi`: percorso, gruppi con attrito, chi torna per settimana, funzioni usate, Parla, errori, telefoni, città).

## Piani nell'app: FATTO il 24/12 sera, NON pubblicato (né server né app)

Prova grafica: `prove/piani/index.html`. Tutto sta in `public/js/05e-piano.js`; test in `tests/piano.test.js` e `server/test/admin.test.js`.

**Scelte del titolare (non riaprire):**
- **Nessun avviso** sulla prova che finisce. Il piano si vede solo in Impostazioni › Assistente vocale (riga "Il tuo piano") e toccando Parla a prova finita.
- Pagina "Passa a Pro": **la A** (un prezzo, tre righe, un tasto; l'annuale in piccolo). Parla a prova finita: **la X** (microfono normale, al tocco sale il foglio con "Passa a Pro" e "Non ora").
- **Stripe, non Google Play.**
- **Il gratis dopo la prova ha dei limiti**: Parla fermo, **20 clienti**, **2 preventivi al mese**, **niente Report avanzato**. Chi usa l'app **senza entrare** ha gli stessi limiti. In prova e in Pro nessun limite. (I codici non ci sono più: vedi sotto.)
- **Le parole dei preventivi (24/12 sera, il titolare)**: a schermo quello del gratis è la **"stima veloce"** (stima subito, senza la domanda su quello che manca), quello di Pro il **"preventivo completo"**. Stanno nella pagina Pro (`PRO_DENTRO`), nel foglio dei 2 al mese (`testiFoglioPiano`) e nella guida.
- **Mai cancellare o nascondere** quello che c'è già: i limiti fermano solo le cose nuove (chi ha 35 clienti li tiene tutti e può segnare lavori per loro).

**Come funziona:**
- Il piano lo dice il server in `GET /account/io` e `POST /account/profilo`: `piano { tipo, fino, giorni }`, `prezzi { mese, anno }` (dal pannello), `gratis { clienti, preventivi_mese }` (`GRATIS` in `server/src/account.js`). Il telefono lo tiene in `localStorage` `piano` e lo richiede all'apertura, tornando nell'app (al massimo ogni 10 minuti), appena entrati e aprendo la pagina Pro. Senza campo vale la memoria, e una prova con la data passata conta come finita.
- `pianoAdesso()` → `pro | prova | finita | bloccato | fuori` (fuori = non entrato). `pianoGratis()` = finita, fuori o bloccato.
- **Chi ferma cosa.** Server (`messaggi` in `server/src/index.js`, non si aggira): a prova finita le frasi rispondono `prova_finita`; i preventivi (chiamate Sonnet) passano fino a 2 al mese, poi `preventivi_gratis`. Telefono: i 20 clienti (`fermaClienteNuovo`: foglio Nuovo lavoro, Nuovo cliente, Conferme, rubrica e file contatti di Per iniziare, cronometro a voce, attrezzi `nuovo_lavoro` e `nuovo_cliente`), il Report (`fermaReport` in `apriReport`: il tasto resta e apre il foglio), e anche i preventivi (`fermaPreventivoNuovo`, conta quelli del mese) per non fare una chiamata a vuoto.
- Col piano gratis il preventivo si fa **senza la domanda in mezzo** (`senzaDomande`): per il server ogni chiamata Sonnet è un preventivo, con la domanda se ne andrebbero due.
- **Il server segnala**: in Analisi il gruppo "Gratis oltre i 20 clienti" (prova finita e copia online con più di 20 clienti). La copia online non si rifiuta mai.
- **Pagamento: un punto solo**, `vaiAPagare(ogni)` in `05e-piano.js`. Oggi apre WhatsApp verso il titolare (345 504 3446, lo stesso della pagina di presentazione) con prezzo ed email già scritti; lui incassa e mette Pro dal pannello. Con Stripe si cambia solo quella funzione (il commento dice come).
- Nel pannello si vedono anche i tocchi nuovi: `piano_foglio_parla / clienti / preventivi / report`, `piano_pagina`, `piano_passa_mese / anno` (quante persone arrivano al foglio e quante toccano "Passa a Pro").

**Per provare** (scheda 127.0.0.x): `localStorage.setItem('piano-finto', 'finita')` (o `prova`, `pro`, `bloccato`, `fuori`) e ricarica; toglilo alla fine. I robot delle prove girano come Pro; nei test `tests/ambiente.js` parte da Pro e `tests/piano.test.js` sceglie il piano.
Provato a schermo il 24/12 su 127.0.0.9 nei tre stati (prova, finita, Pro) e da non entrato, con le risposte del server vero fatto girare sul computer. **Non provato** col server pubblicato né sul telefono vero.

**Diverso dalla prova grafica**: la terza riga della pagina Pro non è "I tuoi dati al sicuro, anche se cambi telefono" (la copia online resta anche gratis: sarebbe stato falso) ma "Tutti i clienti che vuoi e il Report avanzato". Se il titolare vuole altre parole: `PRO_DENTRO` in `05e-piano.js`.

**Resta da fare:**
- **Pubblicare**: prima il server (`cd server; npx wrangler deploy`), poi l'app (push). Li decide il titolare. Con l'app nuova e il server vecchio non si rompe niente: il piano resta "prova" finché il server non lo dice.
- **Stripe** (pagina di pagamento e server che mette Pro da solo).
- Il Piano del mese conta come un preventivo anche per il gratis, ma col gratis il Report è chiuso: non ci si arriva.

## REVISIONE GENERALE del 24/12 notte: leggere PRIMA di tutto il resto

Sette controlli su tutta l'app (calcoli, dati, sei mesi simulati, server, schermate, resti, lancio). Il rapporto è in `documenti/revisione-24-12/RAPPORTO.md`, i dettagli con file e riga in `documenti/revisione-24-12/dettagli/`.
- **Per il fratello è pronta, per gli sconosciuti non ancora**: circa 15 cose da chiudere (sezione A del rapporto).
- **Attenzione: questo HANDOFF ha almeno 25 frasi vecchie** (codici, Play Store, Parla a voce): la tabella di cosa è vero è in `dettagli/6-resti.md`. Va riscritto.
- **"Il giorno col fratello" qui sotto è incompleto**: lui ha l'app e i dati sull'indirizzo vecchio (github.io), Google funziona solo su dimmelo.app. Vedi A1 nel rapporto.
- Niente è stato ancora corretto: si decide col titolare l'ordine.

## Voce "Abbonamento" nelle Impostazioni: FATTO il 25/12, NON pubblicato

Il titolare: "tutto ciò che serve all'utente per gestirlo, anche se vuole togliere l'abbonamento".
- **Dove**: Impostazioni → I tuoi dati → **Abbonamento** (prima riga, la vedono tutti). La riga "Il tuo piano" non è più sotto Assistente vocale. Codice in `05e-piano.js`.
- **Cosa mostra**: il piano, cosa c'è dentro, i pagamenti fatti (dal server), la data del prossimo, "Passa a Pro" oppure "Disdici l'abbonamento" (due tocchi), "Ci ho ripensato", "Scrivici".
- **I pagamenti stanno in una tendina** "I tuoi pagamenti (N)", chiusa: aperta ne mostra 5, gli altri scorrendo (scelta del titolare).
- **"Ricomincia da zero" è in fondo a tutte le Impostazioni**, da sola, sopra "Cerca aggiornamenti" (scelta del titolare; `IMP_IN_FONDO` in `10b-profilo-e-impostazioni.js`).
- **Disdire non toglie niente subito**: resta Pro fino alla data già pagata, poi passa al gratis da solo. Il server lo segna (`utenti.disdetto`), nel pannello si legge "ha disdetto" e nella storia. Un pagamento nuovo toglie la disdetta.
- **Prova e Pro regalato (senza scadenza)**: niente tasto Disdici, c'è scritto che non si paga e non c'è niente da disdire.
- **Server**: strade nuove `GET /account/abbonamento`, `POST /account/disdici`, `POST /account/riattiva`. Vanno pubblicate col server prima dell'app (come il resto): senza, la voce si vede ma pagamenti e disdetta non rispondono.
- **Con Stripe**: cambia solo il server nella strada `disdici` (dire a Stripe di non rinnovare); nell'app il punto è `cambiaDisdetta`.
- **Da decidere col consulente** (Termini): rimborsi e recesso. Oggi l'app non promette rimborsi.

## Apertura col nome e scritta "Dimmelo": FATTO il 24/12 notte, NON pubblicato

Prove: `prove/apertura-nome/index.html` (come esce il nome: scelta la **C**, logo e nome di fianco) e `scritta.html` (il carattere: scelta la **2 con la D grande**).
- All'apertura il logo si scrive e **insieme** di fianco esce **Dimmelo**: circa **1,25 s** in tutto (il titolare: non più di 1,3, come prima del nome). Non blocca i tocchi. Sta in `index.html` (`#apertura`) e in `04-schermate-dicembre.css`.
- **La scritta** è la classe `.marchio`: Bricolage Grotesque 800, stretta, con il **punto della i arancione** come il punto del logo. Il punto è quello vero della lettera, colorato con una sfumatura netta al 31.7% (`.marchio-i`): il titolare aveva visto il pallino storto nella prova, dove era disegnato sopra. Se cambia il carattere, quel numero va rimisurato.
- La stessa scritta, col logo piccolo, è in cima alla schermata **Entra** (prima c'era il nome piccolo e verde).
- **Regola del titolare: "Dimmelo" si scrive SEMPRE col puntino arancione**, in tutta l'app. Non si sistema a mano: `segnaMarchio` (in fondo a `11-gesti-e-animazioni.js`) guarda quello che compare a schermo e mette `.marchio-i` attorno alla "i" del nome, ovunque sia (titoli, righe, fogli, guida). Nei titoli usa il 31.7%, nel testo il 35.6% (i due caratteri hanno il punto ad altezze diverse; misure nel commento del CSS). Non vale per i messaggi WhatsApp e per il pannello del titolare.

## Via i codici dell'assistente: FATTO il 24/12 notte, NON pubblicato

**Scelta del titolare (non riaprire):** un modo solo per usare Parla, **entrare con Google**. Niente codici (PANDA42…), niente chiave Anthropic incollata sul telefono. L'assistente lo gestisce lui dal server e dal pannello. L'unico che aveva un codice è suo fratello: entrerà con Google.

**Cosa è cambiato:**
- **App** (`05c-chiamate-assistente.js`): spariti `ASSISTENTE_CODICE`, `ANTHROPIC_KEY`, `conCodice`, il riquadro "Attiva l'assistente" (`#chiave-pop`, `apriChiaveAI`) e la chiamata diretta ad Anthropic. `assistenteAttivo()` = entrato. Ogni chiamata va al nostro server con `Authorization: Bearer <gettone>`. All'avvio l'app toglie dal telefono `assistente-codice` e `anthropic_key`. Chi non è entrato e tocca Parla vede la schermata Entra.
- **Impostazioni › Assistente vocale**: da non entrati solo "Entra con Google"; da entrati email, Il tuo piano, copia online, **"Mi aiuti a migliorare l'assistente?"** (prima c'era solo per chi aveva il codice; se non ha mai scelto è spento) ed Esci.
- **Ricomincia da zero** ora esce anche dall'account (prima teneva il codice): rientrando l'app propone la copia online.
- **Server** (`server/src/index.js`): via `/attiva`, `controllaCodice`, le parole dei codici e le strade del pannello `crea`, `cambia`, `persona`, `cancella`. Chi chiama lo dice `chiChiama` (solo il gettone; senza → 401 `non_entrato`). I limiti "suoi" per codice non ci sono più: restano i tetti di tutti e quelli del piano. Via anche il "sì del titolare" per le frasi (`frasiOk`).
- **Pannello**: via la pagina Codici e `vecchia.html`. Il primo passo si chiama `entrato` (prima `codice`).
- **Database**: `schema.sql` non crea più la tabella `codici`. **Nel database pubblicato la tabella resta dov'è, ferma: non l'ho cancellata** (lo decide il titolare). Nelle altre tabelle la colonna si chiama ancora `codice`: dentro c'è `u:<id utente>`. I conteggi vecchi fatti con un codice restano e nel pannello compaiono come "Codice di prima (…)".
- **Prove automatiche**: `percorsi.mjs` e `telefono.mjs` usano un account finto su un server finto. Test: `tests/chiama-claude.test.js`, `server/test/server.test.js` riscritti senza codici.
- **Guida**: la pagina `inizio-chiave` ora è "Entrare con Google" (l'id è rimasto per i rimandi).

**Confermato dal titolare il 24/12 notte:** "Mi aiuti a migliorare l'assistente?" resta per tutti quelli che entrano (parte spenta); "Ricomincia da zero" esce anche dall'account.

**IL GIORNO COL FRATELLO (deciso il 24/12: si pubblica quando il titolare è insieme a lui, non prima).** Da fare in quest'ordine, con il suo telefono in mano:
1. Sul suo telefono: salvare una copia dei dati (Impostazioni › Copia dei dati › Manda a me su WhatsApp). Per sicurezza.
2. Pubblicare il server (`cd server; npx wrangler deploy`). Da qui il suo codice non funziona più.
3. Pubblicare l'app (push). Sul suo telefono: aprire l'app e aspettare la versione nuova (Impostazioni, in fondo, "Cerca aggiornamenti").
4. Lui tocca "Entra con Google" e sceglie il suo account.
5. Il titolare apre il pannello › Utenti › la scheda del fratello › lo mette **Pro**.
6. Prova insieme: una frase a Parla, un preventivo, la riga "Il tuo piano" che dice Dimmelo Pro.

**Attenzione quando si pubblica:**
- Appena il server nuovo è su, **il codice del fratello smette di funzionare**, anche con l'app vecchia. Ordine: server, poi app, poi lui tocca "Entra con Google" e il titolare lo mette **Pro dal pannello** (scheda dell'utente).
- I suoi lavori restano sul telefono: non cambia niente. I conteggi vecchi del suo codice non passano al suo account nuovo.
- È rimasta nel server, spenta e senza schermata, l'entrata con **email e codice a 6 cifre** (`/account/codice`, `/account/entra`): è un'altra cosa (non sono i codici dell'assistente) e la usano i test del server per far entrare le persone finte. Se il titolare vuole togliere anche quella, i test vanno spostati sull'entrata Google.
- Non provato col server pubblicato né sul telefono vero.
