# Handoff — Dimmelo (app-artigiani), riscritto il 28/12/2026

**Questo è l'unico documento di lavoro**: stato, cose da fare (tutte, anche le piccole), scelte, trappole. Non ce ne sono altri da tenere aggiornati.

Leggi questo file prima di toccare il codice. Regole di lavoro: `CLAUDE.md`. Dove sta ogni cosa: `MAPPA.md`.
Regole grafiche: `design/VOCABOLARIO.md`. La revisione del 24/12 è **chiusa**: quello che restava è qui sotto in "Da fare"; il rapporto e i suoi dettagli
(dove sta ogni difetto nel codice) sono in `documenti/revisione-24-12/`, solo da consultare: non si aggiornano più.
La storia (perché le cose sono fatte così): `archivio/HANDOFF-fino-al-28-12.md`, `archivio/HANDOFF-v1.md`, `archivio/HANDOFF-storia.md`.
Questo file tiene **solo quello che è vero oggi**: se una cosa diventa vecchia, toglila.

## Dove siamo

- **L'app si chiama Dimmelo**, è solo per giardinieri. Indirizzo: **https://dimmelo.app** (Cloudflare). Esiste ancora all'indirizzo
  vecchio `alessandro8800.github.io/app-artigiani`: è la stessa app, pubblicata due volte dallo stesso `main`.
- **Un solo utente vero**: il fratello del titolare, giardiniere. **Dal 29/12 è su dimmelo.app** (trasloco fatto dal vero), entrato con Google, piano Pro.
- **Pubblicato il 28/12 sera**: server e app (`origin/main` = `6065dbe`). **Dal 30/12 sul ramo `meno-roba` c'è in più il blocco delle cose piccole,
  NON pubblicato**: quando il titolare lo dice, prima il server (`wrangler deploy`), poi l'app.
  Niente di nuovo è ancora stato provato dal vero (vedi "Mai provato"). **Si lavora sul ramo `meno-roba`.**
  Dal 28/12 sera il vecchio codice del fratello non vale più: Parla gli torna quando entra con Google (trasloco).
- **Chi decide cosa**: dal 21/12 il prodotto lo guida Claude ("diventa il ceo dell'app"). Restano solo del titolare: `git push`,
  `wrangler deploy`, soldi (chiavi, account, domini, Stripe), l'ultima parola.

## Come si pubblica (solo quando lo dice il titolare)

1. **Prima il server**, lo lancia il titolare: `cd C:\Users\Ale\Desktop\app-artigiani\server; npx wrangler deploy`
2. **Poi l'app**: `npx vitest run`, `npm run build`, `npm run percorsi`, poi `git push origin meno-roba:main` e `git push origin meno-roba`.
   (remote `origin` = `github.com/Alessandro8800/app-artigiani`; il titolare ha anche un altro account GitHub: non confondere.)
3. Il push aggiorna **tutti e due gli indirizzi** in pochi minuti: GitHub rifà test, percorsi e build (`.github/workflows/pubblica.yml`) e
   pubblica su github.io; Cloudflare costruisce `main` e pubblica su dimmelo.app (Worker `app-artigiani`, account Cloudflare "3farminfo").
4. Sul telefono l'app si aggiorna da sola alla prima apertura (o Impostazioni, in fondo, "Cerca aggiornamenti"). I dati restano.

Con l'app nuova e il server vecchio non si rompe niente, ma piani, copia online nuova e tetti nuovi non valgono.
**Appena il server nuovo è su, il vecchio codice dell'assistente del fratello smette di funzionare**: per questo si pubblica il giorno del trasloco.

## Il trasloco del fratello (da github.io a dimmelo.app)

Scritto il 28/12. **Non ancora fatto, non provato su un telefono vero.** Sostituisce la vecchia lista "Il giorno col fratello".

**Come funziona.** Sull'indirizzo vecchio l'app, dopo l'aggiornamento, mostra "Entra" con la frase "Ci siamo spostati su dimmelo.app".
Lui entra con Google lì; la copia dei dati sale online; l'app dice "I tuoi dati sono al sicuro online: N lavori, N clienti" e apre
dimmelo.app. Lì installa, entra con lo stesso Google, e compare "Abbiamo trovato i tuoi dati" → "Rimetti tutto qui".
Codice: `INDIRIZZO_VECCHIO` in `05d-account.js`, `avvisaSpostamento` in `10f-copia-online.js`, test in `tests/copia-online.test.js`.

**La sera prima (il titolare, da solo):**
1. Google Cloud (console.cloud.google.com, progetto **Dimmelo**) › Google Auth Platform › **Clients** › il client "Dimmelo" ›
   **Authorized JavaScript origins** › Add URI: `https://alessandro8800.github.io` › Save. Senza questo, sull'indirizzo vecchio il tasto
   di Google dà errore. Google dice che può volerci da pochi minuti a qualche ora: per questo la sera prima.
2. Creare davvero l'email **infodimmelo@gmail.com** (è quella di "Segnala un problema"; costante `EMAIL_ASSISTENZA` in `05e-piano.js`).

**Col telefono del fratello in mano (o al telefono con lui):**
1. **Rete di sicurezza.** Sul suo telefono, nell'app di adesso: Impostazioni › Copia dei dati › "Manda la copia a me su WhatsApp". Controllare che il file sia arrivato.
2. Il titolare pubblica il **server** (comando sopra).
3. Il titolare fa pubblicare l'**app** (push). Aspettare 5 minuti.
4. Sul suo telefono: aprire l'app, Impostazioni, in fondo "Cerca aggiornamenti". Compare la schermata **Entra** con "Ci siamo spostati su dimmelo.app".
5. Tocca il tasto di Google e sceglie il suo account.
6. Dopo qualche secondo compare **"Ci siamo spostati su dimmelo.app — I tuoi dati sono al sicuro online: N lavori, N clienti"**.
   Controllare che i numeri siano i suoi. Tocca **Apri dimmelo.app**.
7. Si apre Chrome sulla pagina "scarica": tocca **Installa l'app**. Poi apre l'app **dall'icona nuova**.
8. Nella nuova: **Entra con Google**, lo stesso account. Compare **"Abbiamo trovato i tuoi dati"** → **Rimetti tutto qui**. L'app si riapre.
9. Controllare insieme: i clienti, i lavori della settimana, "Ti devono". Devono essere uguali a prima.
10. **Togliere l'app vecchia.** Sono due icone "Dimmelo": la vecchia è quella che, aperta, mostra "Ci siamo spostati". Tenere premuta l'icona › Disinstalla.
11. Il titolare apre il pannello › Utenti › la scheda del fratello › lo mette **Pro**.
12. Prova: una frase a Parla; Impostazioni › Notifiche › "Mandami una prova" (sul nuovo indirizzo il permesso va ridato).

**Se qualcosa non va:**
- Al passo 5 il tasto di Google dà errore → l'origine non è ancora attiva su Google. Si salta ai passi 7–8 e, al posto di "Abbiamo trovato i tuoi dati",
  si usa il file: nella nuova, Impostazioni › Copia dei dati › "Rimetti i dati da una copia" › Cerca il file nel telefono › lente › `copia-lavori`.
- Al passo 8 non compare "Abbiamo trovato i tuoi dati" → stessa strada col file.
- In ogni caso **i dati sull'app vecchia restano lì finché non la si toglie**: non togliere la vecchia prima del passo 9.

**Cosa non passa col trasloco** (sta fuori dal database): tema e grandezza del testo, il permesso delle notifiche, la bozza di un lavoro a metà.
I conteggi vecchi fatti col codice non passano al suo account.

## Da fare, in ordine

1. ✅ Trasloco del fratello: fatto il 29/12. **Resta**: quando lui ha tolto l'app vecchia e nessuno usa più github.io, togliere
   `INDIRIZZO_VECCHIO` e spegnere GitHub Pages, se no resta una seconda app per sempre.
2. **Stripe**: pagina di pagamento e server che mette Pro da solo. Nell'app il punto è uno solo: `vaiAPagare(ogni)` in `05e-piano.js`
   (oggi apre WhatsApp verso il titolare); la disdetta è `cambiaDisdetta` e la strada `/account/disdici` del server.
3. **Privacy e Termini nell'app**, appena il consulente li dà: due rimandi sotto il tasto di Google nella schermata Entra, e il link vero in
   Impostazioni › Privacy (oggi c'è scritto "presto disponibili", `10-voci-impostazioni.js`). **Finché non ci sono, niente sconosciuti.**
4. **Pagina di presentazione online** (`prove/pagina-presentazione`): manca la foto vera.
5. **Dieci giardinieri veri**, un mese a guardare cosa succede. Niente Play Store per ora.

### Mai provato (si prova il giorno del trasloco, o subito dopo)

- **Sul server vero**: tutto quello che è nato dopo il 24/12 pomeriggio (piani, tetti nuovi, prova una volta sola, copia online nuova, sveglie per 3 mesi).
- **Su un telefono vero**: entrare con Google dentro l'app installata (Android con Chrome, Samsung col suo browser, iPhone; aprendo il link da
  Instagram o Facebook Google può rifiutare); microfono di Parla; PDF e WhatsApp del preventivo; notifiche ad app chiusa e dopo tanti giorni;
  l'aggiornamento di sottofondo; Indietro; telefono pieno; il QR della pagina scarica inquadrato con la fotocamera.
- ✅ **Provato dal titolare il 28/12 sera, col server vero**: da github.io "quelli di questo telefono" → copia salita (27 lavori, 367 clienti) → su dimmelo.app
  "Quali dati tengo?" → "Quelli online" → dati rimessi. **Da guardare**: nel rimettere, l'app si è chiusa e riaperta circa 3 volte (una è la versione nuova,
  una è il ripristino; la terza non si sa). Ha funzionato, ma è brutto da vedere.
- ✅ **Il trasloco del fratello**: fatto il 29/12 mattina, dal vero. Resta da provare il giro su due telefoni ("Quali dati tengo?" → "Riprendi i dati dell'altro telefono").
- **A schermo dopo le ultime modifiche**: la finestra "ti deve ancora" di Elimina cliente e il blocco del cliente eliminato (solo test).

### Blocco delle cose piccole: FATTO il 30/12, NON pubblicato (né app né server)

Il fratello è su dimmelo.app dal 29/12, **Pro** (sul server: 35 lavori, 367 clienti, copia del 30/12). Test: 846.

**App** (test in `tests/cose-piccole.test.js`):
- "Ogni mese" dal 31: resta nel suo mese (ultimo giorno; se è domenica, il sabato). Le altre ripetizioni di domenica vanno ancora al lunedì.
- Ore: vince l'ultima cosa fatta. Il cronometro fermato mette le sue ore; corrette a mano dopo, nei Conti vale il numero scritto (diviso sulle giornate).
- **"Segna fatto"** nel foglio del lavoro (tasto in fondo, per i lavori fino a domani) e nel foglio del giorno (la spunta al posto della freccia, fino a oggi).
  Passano da `segnaFattoDaFoglio`, stesse regole della carta. La spunta si chiama `gp-segna` (`gp-fatto` è lo stato della riga: non riusarlo).
- "Paga a marzo" col mese vero; notifica di fine mese con tutte le spese; forfettario senza incassi nell'anno: le tasse ci sono lo stesso;
  pagamento dal "+" senza arrotondare a 10 centesimi; Piano del mese senza contare due volte gli acconti; frase dei costi fissi vera; stipendi legati al costo fisso.
- Cliente scritto a mano con maiuscole diverse: è quello che c'è già. Numero del lavoro non riusato (`ultimo-id-lavoro`). Storico delle Conferme: le ultime 50.
  Orologio indietro: la prova finita resta finita (`p.giorno`). Copia: se il database non si legge, online non sale e il file lo dice.
- Schermate: titolo del lavoro su due righe, righe della scheda cliente allineate, importi "30,50" nel pagamento e nel preventivo, "Cosa c'è da fare: Niente".

**Server** (test in `server/test/piccoli.test.js`; **va pubblicato prima dell'app**, lo fa il titolare):
- Scadenza a fine mese giusta (31/01 + 1 mese = 28/02). "Togli" un pagamento rimette la scadenza di prima e lo scrive in Storia (colonna nuova `pagamenti_abb.prima`, si aggiunge da sola).
- Le sessioni ferme da 90 giorni scadono. Password del pannello: stop dopo 40 richieste sbagliate l'ora (= 10 password, il pannello ne manda 4 insieme).
- Indici nuovi, pulizia dei `tentativi`, giorno di Roma dappertutto.
- Sveglie: limite di 60 richieste l'ora per indirizzo di rete (`SVEGLIE_ORA`); partono a gruppi di 6, **45 al minuto** (`SVEGLIE_MINUTO`: il piano gratuito di Cloudflare
  dà 50 chiamate per giro; col piano a pagamento si mette 200).
- **Mai provato sul database vero**: la colonna nuova, i quattro indici, il conteggio dei tentativi.

**Le tre riaperture del 28/12**: due sono spiegate (versione nuova + ripristino). La terza con ogni probabilità è la seconda pubblicazione di quella sera
(un'altra versione nuova). Non si riesce a rifare in prova: se ricapita con una pubblicazione sola, va guardata.

### Cronometro: pausa che vale per domani (30/12, chiesto dal primo utente; pubblicato il 30/12 sera)

Lui metteva in pausa la sera pensando di riprendere il giorno dopo, e l'app lo trattava come un cronometro dimenticato.
- **In pausa dal giorno prima**: in cima "ieri ti sei fermato alle 17:10 · Hai fatto 6 h" con **Continua oggi** e **Era finito** (niente ora da scegliere).
  `continuaOggi(fino)` in `09c-cronometro.js`: le ore restano sul giorno di prima, il lavoro prende anche oggi, il tempo riparte.
- **Il lavoro non si sposta più: prende un giorno in più** (`continuaDopo`, `l.date`). Nel calendario "giorno 1 di 2" e "giorno 2 di 2".
  Non riportare lo spostamento: nello storico si deve vedere che è durato due giorni.
- **"Continua domani"** è un tasto sotto i tre della carta quando il cronometro è in pausa (`ca-domani`). La parola "stacco" non c'è più a schermo;
  nel codice e a voce il modo si chiama ancora `'stacco'`.
- Cronometro dimenticato davvero (acceso, non in pausa): Finito / Continua oggi (o Continua domani se è lo stesso giorno) / Sto ancora lavorando.
- In pausa: niente notifica "il tempo corre ancora", e la sera quel lavoro non è tra i "non segnati". "Ferma ora" dalla notifica salva le ore e basta.
- Lavoro già fatto: **Aggiungi un giorno** nel resoconto (`aggiungiGiornoAlLavoro`), si sceglie tra i giorni vicini.
- Scelta di Claude: pausa lasciata per tre giorni → "Continua oggi" aggiunge solo oggi, non i giorni in mezzo.
- **Mai provato su un telefono vero.** Test in `tests/cronometro.test.js` ("in pausa dal giorno prima").

Chiuse il 30/12 pomeriggio anche: cifre scritte come testo nei dati vecchi (diventano numeri), cestino su Elimina pagamento, "errori annotati" via
dall'elenco delle Impostazioni, "Cerca aggiornamenti" alto 48, `ALTER` vecchi del server protetti. Test: 852.

### Cose piccole ancora aperte (nessuna fa perdere dati o soldi)

- **Server**: il pannello scarica tutto a ogni clic (`4-server.md` 9: si rompe con centinaia di utenti, non prima); `tocchi`, `azioni`, `errori_app`, `uso`, `storia`
  non si svuotano (dopo quanto, lo decide il titolare col consulente). **Il titolare (30/12): queste due ora non servono, non farle.**
- **Schermate, chiuse il 30/12 sera** (NON pubblicate): "+" e "›" nei tasti sono icone a linea; il pagamento si salva da solo (niente tasto Salva,
  "Annulla" alla chiusura); **Impostazioni › Account** è una voce sua (Entra, Sei entrato come, Copia online, Esci, Elimina account): sotto
  "Assistente vocale" restano solo l'uso del mese e "Mi aiuti a migliorare"; Fatto su un lavoro di un giorno futuro prima chiede
  (dai fogli no: lì è voluto); "Non ora" verde; la versione nuova non ricarica mentre si detta o si scrive (`index.html`, riprova ogni 4 s).
  Spesa › Giorno usava già il calendario dell'app (visto a schermo). Test: 856.
- **Scelte del titolare del 30/12 sera** (NON pubblicate): **nessuna scritta sotto 13** (`--t-xs` ora vale 13; restano più piccoli solo i numerini nei pallini
  e i disegnini `.ac-*`); **il messaggio (`.avviso`) compare in alto** e non blocca i tocchi sotto (si tocca solo il suo tasto): in basso copriva i tasti
  della carta; **Rubrica**: lettere a 15, solo quelle che hanno un nome; il calendario sopra i fogli (`.q-pop-box`) ha il fondo della carta.
- **Schermate, ancora aperte**: interruttori 52x32; a 320 di larghezza qualche scritta coi puntini; il messaggio in alto copre per 5 secondi il titolo
  del foglio (i tasti sotto funzionano lo stesso).
- **Aggiornamenti**: idea per dopo, un pallino "Novità" accanto a Profilo solo quando c'è una funzione nuova.
- **Notifiche**: preparate per 3 mesi (`GIORNI_SVEGLIE = 90`). Oltre, senza aprire l'app, si fermano: è il massimo senza cambiare la scelta sulla privacy.
- **Scelte, non difetti**: "Elimina · tieni premuto" col lettore di schermo; tema chiaro con alcuni colori fissi; effetti pesanti su telefoni economici; peso dell'app;
  stili a strati. Il titolare: per ora non si toccano.
- **Test che mancano** (`6-resti.md`): entrare con Google dal telefono, Ricomincia da zero, PDF del preventivo, il tasto Elimina account, `sw-notifiche.js`.

### Del titolare (Claude non può farle)

- **Consulente privacy**: informativa e Termini. Bozza: `documenti/informativa-privacy-BOZZA.md` (12 punti in fondo). **Da aggiungere alla bozza prima di darla**:
  dopo "Elimina account" resta un'impronta senza nome (tabella `passati`) per non regalare prove infinite; le sveglie delle notifiche non sono legate
  all'account (solo indirizzo push e ore: si tolgono spegnendo le notifiche); il "Cliente eliminato #N" (restano solo le cifre, senza nome, telefono,
  indirizzo, note); l'email di assistenza; rimborsi e recesso; dopo quanto scadono i dati.
- **Commercialista**: come incassare gli abbonamenti e fare le fatture (domande in `documenti/revisione-24-12/dettagli/7-lancio.md`).
- **Email di assistenza**: creare davvero `infodimmelo@gmail.com` prima di pubblicare (o dire quale usare: `EMAIL_ASSISTENZA` in `05e-piano.js`).
- **Prova sui telefoni veri** (elenco qui sopra).
- **Google Cloud**: mettere l'app "in produzione" (oggi è in prova: entrano solo gli account aggiunti a mano, se è rimasta così).
- **Cloudflare**: `www.dimmelo.app` che porta a `dimmelo.app`; capire se il sito si aggiorna a ogni push senza aspettare i test di GitHub;
  spostare il server sull'account del dominio (oggi sono due account diversi).
- **GitHub**: controllare se il progetto è pubblico o privato.
- **Marchio "Dimmelo"**, prezzo definitivo.
- Primo Piano del mese vero (1° gennaio 2027): leggerlo e dire cosa manca → si cambia `PROMPT_PIANO` in `25-piano-mese.js`.

## Scelte del titolare (non riaprire)

- **Solo giardinieri.** Nome **Dimmelo**, sempre col puntino arancione sulla i (lo mette `segnaMarchio`, vedi sotto).
- **Si entra SOLO con Google.** Nessun codice a nessuno, nessuna chiave Anthropic sul telefono. Resta "Prima la provo".
  (Nel server c'è ancora, spenta e senza schermata, l'entrata con email e codice a 6 cifre: la usano solo i test. Non riproporla.)
- **Un telefono per volta**: entrare da un secondo telefono fa uscire il primo.
- **Parla è passivo**: segna e basta, non risponde né a voce né a testo (dettagli sotto).
- **Piani: Prova (gratis, 30 giorni) oppure Pro.** Prezzo base 10 € al mese, 99 € l'anno (si cambiano dal pannello). **Stripe, non Google Play.**
  **Nessun avviso** sulla prova che finisce. Pagina Pro variante A, Parla a prova finita variante X (`prove/piani`).
- **Il gratis dopo la prova**: Parla fermo, **20 clienti**, **2 preventivi al mese** ("stima veloce"), **niente Report avanzato**.
  Chi non entra ha gli stessi limiti. **Mai cancellare o nascondere** quello che c'è già: i limiti fermano solo le cose nuove.
- **Un Pro fa fino a 100 preventivi completi al mese** (`PREVENTIVI_MESE` = 200 chiamate).
- **Tetti di spesa dell'assistente** (`server/wrangler.toml`): 5 € al mese a testa per chi paga, 2 € a testa per chi prova, 10 € tutte le prove
  insieme, 30 € in tutto. Il conto Anthropic ha già il suo limite mensile.
- **Il server segnala, non rifiuta**: la copia online non si rifiuta mai per i limiti del piano (in Analisi c'è "Gratis oltre i 20 clienti").
- **Pannello**: si usa dal computer; dei dati di lavoro degli utenti **solo i numeri**, mai nomi di clienti o cifre.
- **Parole** (28/12): "Lavori da segnare", "Ti devono", "Chi deve pagare", "Mostra altri N" / "Mostra tutti", "Eliminato/a" (mai "Tolto").
- **Le 3 settimane di calendario** che vanno all'assistente restano così: per un giorno più lontano guarda da solo.
- **Restano a mano, non a voce**: lavoro che si ripete (va in Conferme), cambiare o togliere pagamenti e spese, mandare il sollecito,
  aprire una schermata, rinominare o eliminare un cliente, impostazioni, spunte di "Cosa c'è da fare".
- **"Ricomincia da zero"** esce anche dall'account ed è in fondo alle Impostazioni, da sola. "Mi aiuti a migliorare l'assistente?" parte spento.
- **Conto di fine lavoro** rimandato nelle parti che mancano (dal cronometro, dalla scheda, ricordare se è già stato mandato).

## Com'è l'app oggi (in breve)

- **Apertura**: logo e nome (1,25 s), poi **Entra** (Google, o "Prima la provo"), visita guidata, "Raccontami di te", calendario.
- **Barra in basso**: Calendario, Clienti, Parla, Conti, Preventivi. Profilo e Impostazioni dalle icone in alto nel Calendario; in tutti e due c'è la **lente** che cerca in entrambi (`cercaNelleVoci`, parole in `PAROLE_CERCA`: una voce nuova va aggiunta lì).
- **Calendario**: viste Mensile, Con i nomi, Rotella, Agenda, Anno. Spostare un giorno: un solo calendario con conferma.
- **Lavoro**: tendine Orario, Durata (solo per i lavori fatti), Con chi?, Prezzo, Costi, Cosa c'è da fare, Note. Il collaboratore scelto va da solo nei Costi col prezzo all'ora di quel giorno.
- **Spesa** in tre: Di un lavoro, Dell'attività, Costo fisso (ogni 1–12 mesi). Niente costi stimati. Un costo fisso conta quando tocchi "Pagata".
- **Conti**: mese/anno, Tasse (dal regime: Forfettario 5% o 15%, Ordinario a scaglioni; nell'ordinario l'anno in corso è stimato intero), spese in tre tendine,
  **Report avanzato** (dopo 20 lavori fatti e un mese di app; chiuso col piano gratis), Piano del mese (dal 1°, se il mese chiuso ha almeno 3 lavori fatti).
- **Preventivi**: forfettario senza IVA e bollo 2 € sopra 77,47 €; ordinario con IVA 4/10/22%. Li scrive l'assistente (Sonnet): serve essere entrati.
- **Clienti**: scheda con Lavori e Pagamenti; solleciti a scaletta col Lei; **Conto al cliente** dopo Fatto (Profilo: Mai / Chiedo io / Sempre; testo modificabile; a voce "…è fatto, manda il conto"). Non segna pagato.
- **Assistente (Parla)**: attrezzi in `23-attrezzi.js`, fa subito con Annulla, se mancano dati va in Conferme. Haiku per le frasi, Sonnet per preventivi e Piano.
  Ogni chiamata va al nostro server con il gettone dell'account (`Authorization: Bearer`); la chiave Anthropic sta solo sul server.
  Regola: **mai niente di variabile in `REGOLE_ATTREZZI`** (un test lo controlla: serve alla memoria delle istruzioni). Ogni attrezzo nuovo ha la sua frase in `PAROLE_PARLA`.
- **Impostazioni › I tuoi dati**: Abbonamento (piano, pagamenti, disdetta: `05e-piano.js`), Assistente vocale (chi sei, copia online, Esci, Elimina account e dati online),
  Copia dei dati (file), Segnala un problema (email all'assistenza), Privacy.

## Account, piani e copia online

- **Server** (`server/src/`): `index.js` (assistente, tetti, sveglie delle notifiche), `account.js` (Google, sessioni, piano, copia, profilo, disdetta), `admin.js` (pannello).
  Google Cloud: progetto `Dimmelo`, Client ID in `server/wrangler.toml` e in `public/js/05d-account.js` (non è un segreto; il client secret non serve e non va chiesto).
- **Piano**: lo dice il server (`GET /account/io`, `POST /account/profilo`); il telefono lo tiene in `localStorage` `piano`. `pianoAdesso()` → `pro | prova | finita | bloccato | fuori`.
  Chi ferma cosa: il server ferma frasi e preventivi; il telefono ferma i 20 clienti (`fermaClienteNuovo`), il Report (`fermaReport`) e i preventivi (`fermaPreventivoNuovo`).
  Per provare: `localStorage.setItem('piano-finto', 'finita')` (o `prova`, `pro`, `bloccato`, `fuori`) e ricarica; toglilo alla fine.
- **Prova gratis una volta sola**: eliminando l'account resta un'impronta senza nome (tabella `passati`) con fine prova ed eventuale Pro; la spesa del mese resta contata (`x:…` in `uso`).
- **Copia online** (`public/js/10f-copia-online.js`, tabella `copie`): i dati restano sul telefono, online sale da sola una copia compressa (ogni 3 minuti se cambia qualcosa, e quando l'app va in secondo piano).
  Entrando: online vuoto → manda; online pieno e telefono vuoto → "Abbiamo trovato i tuoi dati"; dati da tutte e due le parti → "Quali dati tengo?".
  Protezioni: un telefono vuoto non copre mai una copia (nemmeno con `forza`; "vuoto" conta tutto, non solo i lavori); scegliendo "quelli di questo telefono" la copia dell'altro
  resta 30 giorni (`quale = 'altra'`, tasto "Riprendi i dati dell'altro telefono"); la foto grande del logo non sale; se la copia non sale si legge "Ferma dal…" e compare un avviso.
- **Pannello del titolare**: `server/pubblico/index.html` (Panoramica, Utenti con scheda, Abbonamenti, Assistente e costi, Qualità, Analisi). Pagamenti segnati a mano finché non c'è Stripe.
  Per guardarlo senza toccare il server vero: `node --experimental-sqlite server/test/prova-pannello.mjs` → `http://127.0.0.9:5180` (password `prova-prova`, persone finte).
- **Mai provato sul server vero**: tutto quello che è nato dopo il 24/12 pomeriggio (piani, abbonamento, via i codici, blocchi della revisione).

## Parla è passivo (24/12, scelta del primo utente: NON riaprire)

Il fratello non vuole che l'assistente risponda: né a voce né a testo. Parla **segna e basta**.

- Tolti: la voce del telefono, l'interruttore "Parla risponde a voce", gli attrezzi delle domande (`soldi_cliente`, `conti_periodo`, `giorni_liberi`, `tasse_anno`, `spese_periodo`), il gruppo "Domande" di "Cosa posso dire?" e le domande nella guida.
- A una domanda l'app dice solo: "Parla segna le cose, non risponde alle domande" (testo fisso dell'app, `eDomanda` in `23-attrezzi.js`). Quello che scrive l'assistente non si mostra mai.
- Restano: l'avviso con Annulla dopo una cosa fatta, i tasti Chiama / Portami lì, la domanda coi tasti "Per quale cliente?" quando serve per segnare, la memoria della frase prima.
- Quanto sopra supera i punti del piano che parlano di "risponde a voce" e "più domande".

## Apertura col nome e scritta "Dimmelo": FATTO il 24/12 notte, NON pubblicato

Prove: `prove/apertura-nome/index.html` (come esce il nome: scelta la **C**, logo e nome di fianco) e `scritta.html` (il carattere: scelta la **2 con la D grande**).
- All'apertura il logo si scrive e **insieme** di fianco esce **Dimmelo**: circa **1,25 s** in tutto (il titolare: non più di 1,3, come prima del nome). Non blocca i tocchi. Sta in `index.html` (`#apertura`) e in `04-schermate-dicembre.css`.
- **La scritta** è la classe `.marchio`: Bricolage Grotesque 800, stretta, con il **punto della i arancione** come il punto del logo. Il punto è quello vero della lettera, colorato con una sfumatura netta al 31.7% (`.marchio-i`): il titolare aveva visto il pallino storto nella prova, dove era disegnato sopra. Se cambia il carattere, quel numero va rimisurato.
- La stessa scritta, col logo piccolo, è in cima alla schermata **Entra** (prima c'era il nome piccolo e verde).
- **Regola del titolare: "Dimmelo" si scrive SEMPRE col puntino arancione**, in tutta l'app. Non si sistema a mano: `segnaMarchio` (in fondo a `11-gesti-e-animazioni.js`) guarda quello che compare a schermo e mette `.marchio-i` attorno alla "i" del nome, ovunque sia (titoli, righe, fogli, guida). Nei titoli usa il 31.7%, nel testo il 35.6% (i due caratteri hanno il punto ad altezze diverse; misure nel commento del CSS). Non vale per i messaggi WhatsApp e per il pannello del titolare.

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
- **Serie**: `togliRipetuti(nome, cosa)` toglie solo la serie di quel lavoro; un cliente può averne più di una. **Elimina cliente** (scelta del titolare, non riaprire): i soldi già presi restano nei Conti. I lavori pagati restano in `lavori` col segno `eliminato` (per la parte pagata) e i pagamenti restano, tutti rinominati **"Cliente eliminato #N"** (`nomeClienteEliminato`: #1, #2…) senza telefono, indirizzo e note, e **non più modificabili** (`fermaEliminato` in `apriScheda`, `apriModifica`, `apriFoglio`, `apriLavoro`, `apriPagamento`); `clientiConosciuti` salta chi ha solo lavori col segno. Chi ha pagato tutto si elimina senza domande; se deve ancora dei soldi l'app lo ricorda e chiede. Quei lavori si vedono ancora nei giorni passati del calendario. **I preventivi fatti per lui restano com'erano**, col nome vero: un documento già creato si tiene (scelta del titolare).
- **Indirizzo vecchio**: `INDIRIZZO_VECCHIO` (github.io) cambia la schermata Entra e fa partire il trasloco. Quando il fratello è passato e nessuno usa più github.io, si può togliere (e spegnere GitHub Pages).
- **Il server resta `dettalo-assistente`**: cambiargli nome cambierebbe indirizzo e database.

## Dati salvati

- I dati di lavoro stanno sul telefono: IndexedDB con Dexie, solo da `public/js/dati/00-archivio.js`. Salvataggio in `05-salvataggio.js` (`dbSalva()`).
- **Non cambiare i nomi delle chiavi** (elenco `CHIAVI` in `05-salvataggio.js`): i campi nuovi vanno dentro chiavi esistenti (es. `piani`, `fisco` dentro `datiAttivita`).
- I dati vecchi si sistemano da soli all'apertura (`riparaDati`). Una copia fatta con una versione vecchia si rimette nella nuova.
- Un ripristino mette da parte i dati di prima per 30 giorni ("Torna a com'era prima").
- Fuori dal database (`localStorage`): `account`, `piano`, `dispositivo`, `entra-vista`, `copia-online`, `copia-altra`, `profilo-mandato`, `uso-ai`, `registro-errori`, `aspetto`, `bozza-lavoro`.
- Importi in euro coi decimali (`arrotonda`; le cifre scritte a mano si leggono con `leggiPrezzo`: "1.200" è milleduecento), date come testo `AAAA-MM-GG`.

## Come provare

- **Mai su `localhost`** (è la scheda del titolare). App di prova: `preview_start` nome `prova-9`, poi navigare SUBITO a `http://127.0.0.9:5174/` (ogni indirizzo 127.0.0.x ha i suoi dati; lì i dati sono vuoti).
  Data finta: `?oggi=AAAA-MM-GG&ora=HH:MM`.
- Prima di salvare con git: `npx vitest run` (804 test al 28/12, app e server insieme) e `npm run build`.
- Prima del push anche: `GIRO_URL="http://127.0.0.9:5174/" npm run percorsi` (10 passi; senza `GIRO_URL` cerca 127.0.0.5:5173, che di solito è spento).
  Altri robot: `npm run foto`, `npm run giro` (~25 min), `npm run gatto`, `npm run dati`, `npm run telefono`.
- **Il tasto vero di Google funziona solo su https://dimmelo.app** (e su github.io dopo aver aggiunto l'origine): nella scheda di prova si finge l'account (`ACCOUNT = {…}` e un `fetch` finto), come fa `prove/giro/percorsi.mjs`.
- Nei test `OGGI` è una data fissa: per fingere un altro giorno `OGGI.setFullYear(…)` e poi rimetterla. `tests/ambiente.js` parte da Pro.
- Schermate nitide per video e pagina: `node prove/video-prova/foto.mjs`. QR della pagina scarica: `npx qrcode -t svg -o public/qr-scarica.svg "https://dimmelo.app/scarica/"`.
- Non salvare con git: `PUBBLICA-CONTATTI.bat`, `prove/foto-solleciti/`, `prove/revisione-occhi-nuovi/`, `prove/collaudo-esempi/`, `*.png` sparsi nella cartella principale.

## Idee di funzioni (21/12 sera, NON decise: si scelgono dopo il mese coi dieci giardinieri)

- Foto del lavoro (prima e dopo), attaccate al lavoro e mandabili al cliente.
- Richiamo di stagione: "un anno fa hai potato da Rossi: lo risenti?".
- Messaggio al cliente "arrivo domani alle 9".
- Pioggia: proporre di spostare i lavori di domani.

Prove grafiche da tenere: `prove/pagina-presentazione` (pagina di presentazione), `prove/video-prova` (5 video promo da 15 secondi), `prove/piani`, `prove/account`, `prove/apertura-nome`.

## Concorrente: Verde Pro (visto il 24/12, verdeproapp.it)

App per giardinieri, web app installabile (niente Play Store), con account, dati online, pagamenti con Stripe, prova 30 giorni senza carta.

- Punta su: buono di lavoro con **firma del cliente col dito**, **conto mandato su WhatsApp** a fine lavoro, km e carburante calcolati, macchine, condomini, collaboratori col loro telefono (senza vedere i prezzi), «fotografa un preventivo».
- Prezzi (IVA inclusa, annuale): Solo 99 € (max 40 clienti), Base 185 €, Pro 384 € (5 collaboratori). C'è anche un piano officine.
- Non ha la voce. Noi sì: è la nostra differenza. Noi non abbiamo: firma del cliente, km e carburante, macchine, collaboratori col loro telefono. (Account, copia online, prova gratis e conto su WhatsApp ora li abbiamo.)
- Cosa ne abbiamo tratto: account + copia online + prova gratis + Stripe sono la strada (non lo store).

## Pubblicato il 30/12 sera

Server (`wrangler deploy`) e app (push `5bf08c5`) con tutti i blocchi del 30/12: cose piccole, cronometro, ritocchi, scritte a 13.
Dove sopra c'è scritto "NON pubblicato" per cose del 30/12, vale questa riga. Da controllare alla prima occasione: sul database vero la colonna
`pagamenti_abb.prima` non c'era ancora subito dopo la pubblicazione (si aggiunge da sola alla prima richiesta di un account).

## Stripe (30/12 sera): codice scritto, NON pubblicato, MAI provato con Stripe vero

- **Come funziona**: "Passa a Pro" → `vaiAPagare` (`05e-piano.js`) chiede a `POST /account/paga` l'indirizzo della pagina di pagamento di Stripe e ci va.
  Stripe avvisa `POST /stripe/avviso` (firmato) e il server mette Pro. Tutto in `server/src/stripe.js` (leggere il commento in cima).
- **Regola**: a ogni avviso il server NON si fida del contenuto: richiede a Stripe lo stato dell'abbonamento (`sincronizza`). Ordine e doppioni non contano.
- Pro vale fino alla fine del periodo pagato più un giorno. Pagamento fallito: la scadenza non si allunga. Abbonamento finito: Pro fino a quel giorno.
- Disdire dall'app lo dice a Stripe; se Stripe non risponde la disdetta NON si segna. Elimina account chiude prima l'abbonamento su Stripe.
- "Carta e ricevute" nella pagina Abbonamento apre la pagina di Stripe (`/account/portale`): va accesa su Stripe (Impostazioni › Billing › Portale clienti).
- **Senza la chiave il server risponde 503 e l'app fa come prima (WhatsApp)**: pubblicare il codice senza chiavi non cambia niente per chi la usa.
- **Segreti** (li mette il titolare, mai in chat né nel codice): `npx wrangler secret put STRIPE_CHIAVE` e `npx wrangler secret put STRIPE_FIRMA`.
  I due prezzi stanno in `wrangler.toml` e oggi sono quelli della **Sandbox**: per i pagamenti veri vanno sostituiti con quelli veri.
- Su Stripe l'avviso va creato verso `https://dettalo-assistente.dettalo-assistente.workers.dev/stripe/avviso` con gli eventi:
  `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.created/updated/deleted`.
- **Da decidere col commercialista prima dei soldi veri**: a chi è intestato l'account Stripe (oggi: Riccardo), IVA e fatture (il codice non le tocca).
- Test: `server/test/stripe.test.js` (16, con uno Stripe finto). La forma delle risposte è fissata alla versione `2025-03-31.basil` (con una più vecchia Stripe rifiuta la pagina quando è acceso Managed Payments): se Stripe la rifiuta, si vede alla prima prova.

### Stripe, prima prova vera (30/12, Sandbox): FUNZIONA

Il titolare ha pagato con la carta finta: pagina aperta, tre avvisi accettati, account Pro fino al 31/01/2027, pagamento segnato una volta.
- **Il cliente ha pagato 12,20 €, non 10**: con Managed Payments Stripe aggiunge l'IVA (22%) SOPRA il prezzo. Da decidere col titolare e il commercialista:
  prezzo "IVA inclusa" (si cambia sulla tariffa in Stripe) oppure 10 € + IVA, e se tenere Managed Payments. Le scritte dell'app dicono "10 € al mese".
- Managed Payments vuole: codice imposta sul prodotto (messo: SaaS uso aziendale) e versione API almeno `2025-03-31.basil`.
- Ancora da provare: Disdici dall'app, "Carta e ricevute", rinnovo, pagamento fallito, Elimina account con abbonamento attivo.
- Corretto ma NON pubblicato: "Pro con Stripe" scritto tre volte nella Storia (tre avvisi insieme).
- (30/12 sera) Provati dal vero in Sandbox, tutti riusciti: Disdici, "Ci ho ripensato", "Carta e ricevute", Elimina account con abbonamento attivo
  (Stripe: annullato subito; server: account, copia e pagamenti tolti). Restano da provare: rinnovo e pagamento fallito (Simulazioni di Stripe).
- Salvato ma NON pubblicato: "Apro la pagina…" / "Apro il pagamento…", ed Elimina account che dice "Elimino l'account…" e poi apre Entra.
- (30/12 sera, scelta del titolare) **Elimina account chiede cosa togliere**: "Solo l'account" (i lavori restano sul telefono) oppure "Account e lavori"
  (una conferma in più, poi `ricominciaDaZero`). Se il server non riesce a chiudere l'abbonamento, il telefono NON si svuota. Salvato, NON pubblicato.
- (30/12 sera) Rinnovo provato dal vero (reimpostando il ciclo da Stripe): secondo pagamento arrivato e segnato. La data non poteva spostarsi (stesso giorno).
- **Pagamento che non passa: NON provato dal vero.** Con la carta rifiutata (4000 0000 0000 0341) Stripe rifiuta di reimpostare il ciclo e non manda nessun avviso.
  Il caso vero (rata che scade e non passa → `past_due`) è coperto solo dai test col finto Stripe. **Prova naturale il 30/01/2027**: l'abbonamento di prova
  del titolare in Sandbox ha solo la carta rifiutata. Quel giorno nella sua Storia deve comparire "Pagamento non riuscito su Stripe" e la scadenza non deve allungarsi.

## Prezzi: idee fissate il 30/12 sera (NON ancora messe da nessuna parte)

- **15 € al mese, 149 € all'anno**, tutto compreso. Prova gratis **30 giorni** (resta). Niente promozioni per ora.
- Ricerca fatta: i concorrenti italiani stanno tra 15 e 30 €/mese (VerdePro: Solo 99 €/anno con 40 clienti, Base 16,90, Pro 34,90; TribApp e Gestionale Giardini Pro 29).
- L'assistente costa pochi centesimi a persona al mese (fratello: 98 frasi in 12 giorni = 0,16 $).
- Per metterli: cifre nel pannello (le cambia il titolare), tariffe nuove sull'account Stripe vero (dopo il commercialista), i due codici `price_` in `wrangler.toml`.
- Da decidere: la lista "Gratis / Pro" per l'app e per il sito (vedi sotto quando decisa).

## Gratis e Pro fatti bene (piano approvato il 30/12 sera)

**Regola**: si bloccano le cose belle e quelle che fanno incassare, mai quelle che servono per segnare il lavoro.
Le cose bloccate si vedono e si leggono, col lucchetto: non partono. In prova (30 giorni) si ha tutto, come in Pro.
Quello che uno ha impostato in prova resta com'è, solo non lo cambia più. Mai cancellare dati che ci sono già.

| | Gratis | Pro |
|---|---|---|
| Lavori, calendario, spese, pagamenti, cronometro | tutto | tutto |
| L'assistente | 5 frasi al giorno | 4.500 frasi al mese |
| Preventivi scritti dall'assistente | 2 al mese (senza logo e senza domande: non si scrive sulla scheda) | 200 al mese |
| Clienti | fino a 10 (era 20; chi ne ha di più li tiene) | senza limiti |
| Promemoria di pagamento su WhatsApp | li vedi, non partono (l'avviso "2 clienti devono pagare" resta) | sì |
| Report avanzato e piano del mese | no | sì |
| Colore e tema | standard | a scelta |
| Lavori più comuni | 3 | quanti ne vuoi |
| Chi lavora con te | 1 collaboratore e 1 dipendente | quanti ne vuoi |

- Sulle schede Parla si chiama "L'assistente"; niente "senza limiti" dove c'è una soglia (si scrive il numero); niente riga "Aiuto".
- Una prova gratis per telefono, non solo per account Google.
- "Conto al cliente" a fine lavoro (24/12): il titolare e il fratello hanno deciso che non serve → si toglie per tutti.
- `TETTO_PROVE_EURO` (10 € al mese per tutti i non Pro insieme) va alzato: il numero lo sceglie il titolare.
- Scartati: preventivi a mano, assistente economico per i gratis. Il sito si rifarà più avanti: non ora.

**A che punto siamo**
- Blocco 0 (FATTO): pagina di prova `prove/piani-carte/index.html` con pagina Pro (A/B/C), "Cosa ti stai perdendo" (A/B),
  messaggio bloccato (A/B) + foglio, grazie dopo il pagamento (A/B/C). **Il titolare deve scegliere.**
- Blocco 1 (da fare): limiti nel server. Blocco 2: lucchetti nell'app. Blocco 3: schede, "cosa ti perdi", grazie.
- Sul computer ci sono, NON salvate con git, le modifiche per le 5 frasi al giorno (server, app, guida, test):
  si riprendono nel Blocco 1. Prima rilanciare i test: l'ultimo esito non è stato letto.
- (30/12 notte) **Scelte del titolare sulle schede**: chi è gratis, in Impostazioni › Abbonamento, vede la pagina "solo quello che ci guadagni"
  (cinque righe: Dici il lavoro, è segnato · Ti fai pagare prima · Preventivi ottimizzati e con il tuo logo · Sai quanto guadagni davvero
  [Report avanzato e piano per il mese successivo] · Nessun limite [Tutti i clienti e i collaboratori che hai]). Sotto, "E se resto gratis?"
  coi SUOI numeri (soldi che gli devono, giorni con le frasi finite, clienti non aggiunti): compare solo se ha numeri che dicono qualcosa.
  Promemoria bloccato: si leggono le prime parole, poi sfuma. Grazie: spunta che si disegna + coriandoli, poi "Grazie!" e la listina;
  breve; un tocco ovunque chiude; dopo 3 secondi compare "Continua". Tutto nella pagina di prova `prove/piani-carte/index.html`.

## DA CAMBIARE QUANDO SAREMO LIVE (lista unica: rileggerla prima del lancio e prima di ogni promo)

Il titolare (30/12): "ricordami tutti i numeri da cambiare… ci sono diverse cose in diversi ambiti". Tutto qui, in un posto solo.

**Soldi nostri (spesa per l'assistente)** — `server/wrangler.toml`, poi `npx wrangler deploy`
- `TETTO_PROVE_EURO` = 10: spesa massima al mese per TUTTI i non Pro insieme (prova + gratis). Lasciato a 10 apposta ("per ora non ne abbiamo").
  Con le 5 frasi gratis, a ~100 utenti si riempie e spegne l'assistente a tutti i gratis: **alzarlo prima di ogni promo** (idea: 30, poi in base agli iscritti).
- `TETTO_MESE_EURO` = 30: spesa massima al mese di tutto il server. Con molti Pro va alzato, sennò si ferma l'assistente anche a chi paga.
- `TETTO_PERSONA_EURO` = 5 (Pro) e `TETTO_PERSONA_PROVA_EURO` = 2: tetto per persona. Da rivedere coi consumi veri.
- Tetto mensile sul profilo Anthropic del titolare (lo gestisce lui): deve stare sopra `TETTO_MESE_EURO`.

**Prezzi** — oggi nell'app e in Sandbox: 10 € al mese, 99 € all'anno. Decisi: **15 € al mese, 149 € all'anno**, IVA dentro, prova 30 giorni.
- Pannello del titolare: le due cifre (l'app le mostra da sola).
- Stripe: account VERO intestato a chi incassa (dopo il commercialista), tariffe nuove con imposta inclusa, Managed Payments sì/no.
- `server/wrangler.toml`: i due codici `price_…` nuovi; segreti `STRIPE_CHIAVE` e `STRIPE_FIRMA` veri (li mette il titolare dal terminale);
  webhook nuovo sull'account vero, stessi sei eventi, stesso indirizzo `/stripe/avviso`.
- Abbonamento di prova del titolare in Sandbox: lasciarlo fino al 30/01/2027 (prova del pagamento che non passa).

**Limiti dei piani** — `GRATIS` in `server/src/account.js` (l'app li riceve da lì)
- 5 frasi al giorno, 2 preventivi al mese, 10 clienti, 3 lavori comuni, 1 collaboratore + 1 dipendente. Pro: 4.500 frasi al mese, 200 preventivi al mese.
- Da riguardare dopo i primi dieci giardinieri: se nessuno paga sono troppo larghi, se nessuno resta sono troppo stretti.

**Contatti e nomi provvisori**
- Email assistenza `infodimmelo@gmail.com` (provvisoria) e il WhatsApp del titolare (`WHATSAPP_TITOLARE`).
- Google Cloud: schermata di consenso ancora "in prova" → metterla "in produzione", sennò entrano solo gli utenti di prova.
- `www.dimmelo.app`, spegnere il vecchio indirizzo github.io, marchio.

**Legge** — privacy e Termini dentro l'app (consulente), "una prova per telefono" da dire nell'informativa, fatture (commercialista).
- (30/12 notte) **Blocco 1 e 2 FATTI, salvati con git, NON pubblicati** (server da ripubblicare prima dell'app).
  - Server: `GRATIS` = 5 frasi al giorno, 2 preventivi al mese, 10 clienti, 3 lavori veloci, 1 collaboratore + 1 dipendente. Pro: 4.500 frasi al mese
    (`frasi_mese_pro`, di base 4500; nel pannello "vuoto" vuol dire 4.500). `FRASI_GIORNO` = 400, solo sicurezza. Una prova per telefono: tabella `passati`,
    impronta `telefono|…` (si ricorda alla prima entrata con Google; un secondo account Google sullo stesso telefono prende la stessa fine prova).
    ATTENZIONE per le prove del titolare: un account Google nuovo sul suo telefono NON avrà più una prova nuova.
  - App (`05e-piano.js`): `fermaSollecito`, `fermaColore`, `fermaComune`, `fermaPersona`/`personaFerma`, `comuniLiberi`, `logoSulPreventivo`, `pLucchetto`;
    ogni cosa con `data-piano-blocco="…"` apre il foglio. Promemoria su WhatsApp: al posto del tasto "Manda con Pro" (la telefonata resta libera),
    e nel foglio si leggono le prime parole del messaggio. Preventivo gratis: senza logo, con "Fatto con Dimmelo · dimmelo.app" in fondo.
  - "Conto al cliente" TOLTO per tutti (voce, tasto dopo Fatto, frase a voce, guida, test). Resta solo la variabile `contoDopoFatto` nei dati salvati.
  - Provato: 158 test del server, 870 dell'app, build, 10 percorsi; a schermo il foglio dei promemoria e i lucchetti di tema e colore.
    NON visti a schermo: lavori veloci nel foglio del lavoro, Chi lavora con te, preventivo senza logo. Sul telefono vero: niente.
  - Dubbio da dire al titolare: il TEMA (chiaro/scuro) bloccato nel gratis. Al sole il tema chiaro serve per leggere: io lo lascerei libero e bloccherei solo il colore.
- Blocco 3 (da fare): pagina Abbonamento/Pro con le cinque righe, "E se resto gratis?" a tendina coi suoi numeri, il grazie con spunta e coriandoli.
  Aspetta che il titolare guardi la tendina rifatta nella pagina di prova.
- (30/12 notte, il titolare ci ha ripensato) **"Conto al cliente" RESTA**, ma solo in prova e in Pro; di base su Mai. Nel gratis: la voce nel Profilo
  ha il lucchetto e resta su Mai, il tasto "Manda il conto" dopo Fatto non compare, a voce non parte (`tastoConto` risponde null, `fermaConto`).
  La riga sopra che dice "TOLTO per tutti" NON vale più.
- (30/12 notte) **Il limite di 3 vale per TUTTE le scelte veloci**, non solo i lavori comuni: spese dei lavori, categorie delle spese, costi fissi
  (`chipsConAltri` in `08-lavori-e-conti.js`). Nel gratis: le prime 3, più "Altro" (una spesa si segna sempre), più quella già scelta; le altre dietro
  il lucchetto "Altri N". Nel Profilo, nei quattro elenchi, al posto di "Aggiungi" c'è il lucchetto. Niente viene cancellato.
  Provato: 890 test dell'app, 158 del server, build, 10 percorsi; a schermo i tasti delle spese e il foglio. Sul telefono vero: niente.
- (30/12 notte) **Blocco 3 FATTO, salvato con git, NON pubblicato.** In `05e-piano.js`:
  - `PRO_DENTRO()` = le cinque righe scelte dal titolare (titolo + frase), `proCarta()` le disegna: nella pagina Pro e, per chi è gratis, in Impostazioni › Abbonamento.
  - `cosaPerdi()` / `htmlCosaPerdi()`: la tendina "E se resto gratis?" coi SUOI numeri (soldi dei clienti in ritardo, giorni del mese in cui le frasi
    sono finite, clienti al limite, preventivi finiti). Nessun numero = niente tendina. I giorni si contano sul telefono (`CHIAVE_GIORNI_SENZA`).
  - `mostraGrazie()`: spunta che si disegna, coriandoli, "Grazie!", la listina, "Continua" dopo 3 secondi; un tocco chiude. Parte da `tornatoDalPagamento`
    quando il server dice Pro.
  - Provato: 893 test, build, 10 percorsi; a schermo su 127.0.0.9 la pagina Abbonamento del gratis, la tendina e il grazie (a fotogrammi fermi).
    NON provato: il grazie dopo un pagamento vero in Sandbox, e niente sul telefono vero.
  - La media delle frasi NON è scritta sulla scheda (toglierebbe valore a "4.500").
- Per pubblicare questo giro: PRIMA il server (`npx wrangler deploy` in `server/`), POI l'app (`git push`). Lo decide il titolare.
- (31/12, il titolare) **Il tema chiaro/scuro è LIBERO anche nel gratis** (al sole serve per leggere). Bloccato resta solo il colore dei tasti.
  Sulle schede non scrivere più "colore e tema": solo "colore".

### MODELLO NUOVO DEI PIANI (deciso dal titolare il 31/12): solo PROVA e PRO

Sostituisce "prova con tutto, poi gratis per sempre". La parola "gratis" come piano NON esiste più.
- **Prova** = usa l'app senza pagare e senza carta, **coi limiti dal primo giorno**, per 30 giorni al massimo, una volta sola.
- **Pro** = ha pagato (subito, durante la prova o dopo). Ha tutto.
- **Finita la prova senza pagare**: l'app si apre, **vede tutto e può portarsi via la copia, ma non aggiunge e non cambia più niente**:
  ogni cosa porta a Passa a Pro. L'assistente è fermo.
- Limiti della prova: quelli fatti il 30/12 (5 frasi al giorno, 2 preventivi al mese, promemoria e conto al cliente col lucchetto, niente Report
  avanzato, 3 scelte veloci, colore bloccato, 1 collaboratore + 1 dipendente), ma **clienti 25** (non 10).
- **Si entra subito con Google**: senza account l'app non si usa (da lì partono i 30 giorni).
- **Furbi**: salvare la copia, fare un Google nuovo e rimettere i dati NON deve far ripartire la prova. La prova segue il telefono (già fatto)
  e i DATI: ogni archivio ha un suo codice, che viaggia nella copia (file e online); il server lega la fine della prova a quel codice.
  Non è perfetto (chi sa modificare il file a mano lo aggira), ma ferma il caso normale.
- Sulle schede: mai "gratis" come piano. "Prova" e "Dimmelo Pro".
- (31/12) **Modello Prova/Pro FATTO nel codice, salvato con git, NON pubblicato.** Quello che è ONLINE è ancora il modello vecchio (prova con tutto).
  - Server: in prova valgono i limiti (`gratis = p.tipo === 'prova'` in `index.js`); a prova finita `403 prova_finita` per frasi e preventivi;
    `GRATIS.clienti` = 25; `legaProvaAiDati` (in `account.js`): la copia online manda `seme`, il server ricorda l'impronta in `passati` e, la prima
    volta che un account porta quei dati, gli dà la fine prova più vecchia. Colonna nuova `utenti.dati_impronta`.
  - App (`05e-piano.js`): `pianoGratis()` ora è vero anche in prova (= "valgono i limiti"); `provaFinita()`; `scritturaFerma()` chiamata da
    `ARCHIVIO.scrivi` (`dati/00-archivio.js`): a prova finita non si salva niente; se il salvataggio nasce da un tocco sale il foglio
    "La prova è finita" e chiudendolo l'app si ricarica (`tornaAlVero`). `semeDati()` = il codice dell'archivio, dentro `datiAttivita.seme`.
    Un Pro senza campo ha 7 giorni di margine dopo la scadenza prima di andare in sola lettura.
  - CORRETTO un punto pericoloso in `05c-chiamate-assistente.js`: frasi o preventivi finiti NON segnano più "prova finita" (sarebbe andato in sola lettura).
  - Si entra subito: la schermata Entra compare sempre a chi non è dentro; "Non ora" c'è solo se sul telefono ci sono già lavori (o sul vecchio indirizzo).
  - Parole: "Prova", "Prova finita", "Dimmelo Pro". Guida riscritta (articolo "Prova e Dimmelo Pro"). Tendina: "Cosa ti stai perdendo".
  - Provato: 897 test dell'app, 160 del server, build, 10 percorsi. A schermo su 127.0.0.9: la schermata Entra, il salvataggio fermato con un
    tocco vero, il foglio, il ritorno com'era. NON provato: sul telefono vero; con un account vero che scade; il giro copia → account nuovo → ripristino dal vero.
  - LIMITI NOTI: a prova finita l'utente scopre il blocco quando prova a salvare (può scrivere un lavoro intero e solo alla fine vede il foglio):
    da migliorare fermando prima i tasti Nuovo / Fatto / Parla. Chi modifica a mano il file della copia può togliere il codice e rifare la prova.
  - QUANDO SI PUBBLICA: chi oggi è in prova (il titolare) perde subito le cose di Pro. Il fratello è Pro senza scadenza: non cambia niente.
- (31/12) **Avviso della prova negli Avvisi** (`avvisoProva` in `05e-piano.js`, gruppo "La tua prova"): da 5 giorni prima della fine
  ("La prova finisce tra N giorni") e fisso a prova finita, col tasto Passa a Pro. Sostituisce la scelta del 25/12 "nessun avviso sulla prova".
  Non è una notifica del telefono: è una riga negli Avvisi dell'app. 899 test, build, percorsi. A schermo non guardato.
- (31/12 sera) **Ritocchi del titolare dopo la prova sul telefono**, fatti e salvati con git, NON pubblicati:
  - Abbonamento (chi può pagare): via il testo sopra, via "Cosa ti stai perdendo" (tolte `cosaPerdi`/`htmlCosaPerdi`), via "Hai un dubbio? Scrivici".
    Nella carta di Pro in cima l'interruttore **Mese / Anno** (`_proOgni`, `proCarta`, `mesiGratisAnno`): il prezzo cambia e Passa a Pro paga subito
    quello scelto (`data-pro-paga`), anche dalla pagina Abbonamento. "Carta e ricevute" sta dentro la tendina "Pagamenti e ricevute".
  - Elenchi veloci nel Profilo in prova (`paroleModificabili`, opzione `liberi`): si vedono tutti; le prime 3 si riscrivono, le altre hanno il
    lucchetto al posto della stella; "Aggiungi" c'è ma grigio e fermo; niente × e niente stelle da spostare. Non esiste un "riordina" (nemmeno in Pro).
  - Calendario: la vista **Anno** è di Pro (`fermaAnno`, foglio 'anno'). Chi l'aveva già scelta la tiene.
  - Report in prova: carta nuova `kc-report-pro` (titolo al centro con la scritta che sfuma, grafico sfocato finto, "Lo hai solo con Dimmelo Pro",
    una frase sui consigli per il mese dopo). Niente più "si apre dopo 20 lavori" a chi è in prova.
  - Deciso di NON bloccare "Più giorni" e "Si ripete".
  - PREZZI: l'app mostra ancora quelli del pannello (10 e 99). 15 e 149 si mettono dal pannello INSIEME alle tariffe nuove su Stripe, se no uno legge 15 e paga 10.
  - Provato: 901 test, build, 10 percorsi; a schermo su 127.0.0.9 le quattro schermate. NON provato sul telefono vero; il pagamento dall'interruttore Anno non provato in Sandbox.
- (31/12 sera) Due ritocchi del titolare, salvati con git, NON pubblicati: vista Anno in prova = anteprima sfocata con "Lo sblocchi con Dimmelo Pro"
  (`ac-chiusa`, `ac-sblocca`) e tasto "Usa questa vista" grigio e fermo; Report in prova = dietro la scritta un pezzo di report finto ma credibile
  (un numero e sei mesi, `kc-rp-finto`). 901 test, build, percorsi, visto a schermo su 127.0.0.9.
- (31/12 sera) **A prova finita i tasti si fermano subito** (`fermaSegnare` in `05e-piano.js`): nuovo lavoro, Fatto, spesa, pagamento, nota, cliente,
  cronometro, preventivo fanno salire "La prova è finita" appena toccati. `scritturaFerma` resta come rete sotto per tutto il resto (modifiche
  dalle schede, Impostazioni). Report in prova: frase sotto il lucchetto, carta più bassa. 903 test, build, percorsi; a schermo su 127.0.0.9
  provate le porte una per una (Fatto solo dai test: nella scheda di prova non c'era un lavoro aperto). Salvato con git, NON pubblicato.

### COLLAUDO PESANTE del 31/12 (account, prova, Stripe, pannello, app): COSA È STATO TROVATO — NIENTE ANCORA CORRETTO

Tre revisori hanno simulato i casi con prove vere. Le prove sono in `server/test/collaudo-account.test.js` (36), `server/test/collaudo-stripe.test.js` (39),
`tests/collaudo-piani.test.js` (48). I test col nome `BUCO:` passano descrivendo il comportamento SBAGLIATO di oggi: corretto il difetto, vanno girati.
I punti gravi li ho riletti io nel codice: sono veri.

**A. Ci costano soldi (server)**
- A1 ALTA `index.js:161`: `max_tokens` negativo azzera la spesa segnata → i tetti in euro non scattano. Correzione: minimo 1.
- A2 MEDIA `index.js:169,205`: "frase" lo decide il telefono (`X-Tipo`): in prova 30 chiamate al giorno invece di 5; in Pro le 4.500 al mese si saltano.
- A3 MEDIA `account.js:118`: più Google sullo stesso telefono durante la prova = 5 frasi e 2 preventivi a testa.
- A4 MEDIA `index.js:218`: 5 account finti riempiono `TETTO_PROVE_EURO` e spengono l'assistente a tutte le prove. Abbassare il tetto a persona in prova.
- A5 ALTA-ma-senza-rimedio-vero `account.js:151`: prova nuova con Google nuovo + dati del sito cancellati (o "Ricomincia da zero"). Freno possibile: iscrizioni nuove per indirizzo di rete.
- A6 BASSA: `/misure` senza tetto; sessione senza durata massima; chiavi Google riscaricate a ogni foglio strano; `senza-memoria` vale come telefono unico.
**B. Clienti che pagano senza che l'app lo sappia (Stripe) — da chiudere PRIMA dei soldi veri**
- B1 ALTA `stripe.js:126`: Elimina account chiude solo l'abbonamento "ricordato": se l'avviso non è ancora arrivato, l'abbonamento resta vivo.
- B2 ALTA `admin.js:312`: Elimina dal pannello non dice niente a Stripe.
- B3 ALTA `stripe.js:95`: due pagine di pagamento aperte = due abbonamenti; disdetta ed Elimina ne fermano uno.
- B4 ALTA `stripe.js:96`: rinnovo non passato + "Passa a Pro" = secondo abbonamento accanto al vecchio.
- B5 ALTA/da verificare su Stripe `stripe.js:63`: pagamento che torna indietro (SEPA, contestazione) → resta Pro fino a fine periodo.
- B6 MEDIA: rimborso e contestazione ignorati; con rinnovo in ritardo non si può disdire dall'app; Elimina account bloccato per sempre se Stripe dice
  "già chiuso"; due tocchi insieme = due clienti Stripe; "Togli" un pagamento Stripe dal pannello rimette in Prova; bloccare chi paga non ferma gli addebiti.
- B7 MEDIA `stripe.js:96,58`: chi ha Pro a mano (IL FRATELLO, senza scadenza) se paga con carta perde il Pro a mano. Correzione: mai accorciare.
- B8 BASSA: formule nel CSV; 40 tentativi di password l'ora per indirizzo; CORS largo sul pannello; nessun registro delle azioni del pannello.
**C. App**
- C1 ALTA `10b-profilo-e-impostazioni.js:201`: a prova finita aprire le Impostazioni fa salire "La prova è finita" e ricarica → non si arriva a Copia dei
  dati, Esci, Elimina account, Abbonamento, guida. È ONLINE, ma oggi nessuno ha la prova finita. Correzione in `scritturaFerma`: foglio solo se cambia qualcosa.
- C2 ALTA `05e-piano.js:55,77`: chi ESCE dall'account (stato `fuori`) torna a salvare per sempre. Correzione: `fuori` in sola lettura come `finita`.
- C3 MEDIA `23-attrezzi.js:468`: a voce "ha accettato il preventivo" crea un cliente oltre i 25.
- C4 MEDIA `10f-copia-online.js:62`: stesso telefono ma svuotato non propone la copia online.
- C5 MEDIA `05d-account.js:100`: "Non ora" compare o no secondo i tempi di apertura.
- C6 BASSA: `?pagato=si` scritto a mano dice frasi false; piano "prova" finché `/account/io` non risponde; colore libero dalla guida (`14-guida.js:283`);
  una dozzina di frasi della guida ancora del modello vecchio (elenco nel rapporto del revisore: `16-manuale-1.js:40-64`, `17-manuale-2.js:134`).
**Da decidere col titolare**: account "bloccato" deve fermare anche l'app a mano? Rimborso = via il Pro subito? Chi era Pro e scade legge ancora i vecchi Report?
**A posto (provato)**: nessuno diventa Pro senza pagare né prende il Pro o i dati di un altro; firma degli avvisi Stripe; login Google; pannello chiuso
senza password; niente XSS trovato nel pannello; niente SQL a stringa; niente chiavi nel codice; corse sui limiti; orologio indietro; copia online.

### COLLAUDO PESANTE: COSA È STATO CORRETTO (31/12 sera) — salvato con git, NON pubblicato (server + app)

Le prove dei revisori che dicevano `BUCO:` ora si chiamano `CHIUSO:` e provano che il buco non c'è più. Test: app 1029, server 237, build, 10 percorsi.
**A. Soldi dell'assistente (server)** — chiusi: A1 (`max_tokens` minimo 1, intero); A2 ("frase" la decide il server: tutto quello che non è il
seguito di una frase con un `tool_result`); A3 (in prova frasi e preventivi si contano anche sul telefono con cui si è entrati, riga `t:<impronta>` in `uso`);
A6 (`/misure` 30 richieste l'ora; sessione massimo 1 anno; chiavi Google riscaricate al massimo 1 volta al minuto; `senza-memoria` non vale come telefono);
bloccato + Elimina + rientro = resta bloccato. A5 solo FRENATO: al massimo 5 account NUOVI l'ora dalla stessa rete (`ISCRIZIONI_ORA`, risposta `troppe_iscrizioni`).
**B. Stripe e pannello** — chiusi: Elimina account, Disdici, e dal pannello Elimina / Blocca / "metti in Prova" chiudono TUTTI gli abbonamenti vivi del
cliente (elenco di Stripe, non quello "ricordato") e fanno scadere le pagine di pagamento aperte; una pagina di pagamento per volta; due abbonamenti attivi =
il secondo si chiude da solo e nella Storia resta "DOPPIO abbonamento… DA RIMBORSARE a mano"; rinnovo in ritardo + "Passa a Pro" = si apre "Carta e ricevute",
non un secondo abbonamento; un cliente Stripe solo (chiave "una volta sola"); chi è già Pro (anche a mano) non può pagare, e un Pro a mano non si accorcia mai;
pagamento che torna indietro = Pro solo per altri 3 giorni; contestazione = abbonamento chiuso e Pro tolto; rimborso intero senza abbonamento attivo = Pro tolto;
"Togli" un pagamento Stripe non cambia il piano; `/account/paga` 10 l'ora; CSV senza formule.
**C. App** — chiusi: a prova finita le Impostazioni e la copia dei dati si aprono (il foglio sale solo per una modifica vera: `_visto` in `scritturaFerma`);
SOLA LETTURA anche per chi NON è entrato (`soloLettura()` = 'finita' | 'bloccato' | 'fuori'; non vale sul vecchio indirizzo né nelle prove automatiche
`navigator.webdriver`, che i test accendono in `tests/ambiente.js`) e per l'account bloccato (deciso dal titolare); chi esce vede subito Entra; a voce niente
cliente oltre i 25; stesso telefono svuotato → propone la copia online; "Non ora" rifatto a caricamento finito; `?pagato=si` senza frasi false; tipo di piano
sconosciuto = limiti della prova; colore fermo anche nella guida; guida e scritte del modello vecchio riscritte.
**NON chiusi (da sapere)**: prova nuova con Google nuovo + dati del sito cancellati (solo frenata); `TETTO_PROVE_EURO` 10 € si riempie con ~5 account finti
(proposta: `TETTO_PERSONA_PROVA_EURO` da 2 a 1: lo decide il titolare); qualunque abbonamento attivo del cliente vale Pro; password del pannello: 40 tentativi
l'ora, CORS largo, nessun registro delle azioni; il server tiene la copia online anche a prova finita; iPhone vecchi (iOS < 16.4) non mostrano il foglio.
**DA CAMBIARE QUANDO SAREMO LIVE (in più)**: su Stripe, nell'avviso (webhook), aggiungere gli eventi `charge.refunded` e `charge.dispute.created`
(senza, rimborsi e contestazioni non arrivano); verificare con Managed Payments come arrivano davvero; alzare `ISCRIZIONI_ORA` nei giorni di promozione.
**30/01/2027**: la prova del pagamento rifiutato resta valida; se dopo si tocca "Passa a Pro" ora si apre "Carta e ricevute" (è giusto).
- (31/12 notte) Chiusi anche: **password del pannello** (10 password DIVERSE l'ora per rete: la stessa sbagliata mandata 4 volte dal pannello conta una;
  resta il tetto di 40 richieste), **registro del pannello** (tabella `registro_pannello`: ogni POST del pannello e ogni password sbagliata; si legge in
  Abbonamenti › "Registro del pannello", strada GET `/pannello/api/registro`), **pannello non leggibile da altri siti** (niente CORS sulle strade `/pannello/`),
  **iPhone vecchi** (`toccoAdesso()` in `05e-piano.js`: dove manca `userActivation` il tocco lo segna l'app). Test: app 1030, server 237. NON pubblicato.
  Il titolare ha scelto di lasciare `TETTO_PERSONA_PROVA_EURO` a 2 €.
  Restano aperti apposta: prova rifatta con Google nuovo + dati del sito cancellati (solo frenata); "qualunque abbonamento attivo vale Pro" (NON si filtra
  per prezzo: quando arriveranno le tariffe nuove da 15/149 chi ha quelle vecchie perderebbe Pro); eventi Stripe di rimborso/contestazione (quando saremo live).
  Non visti a schermo: la sezione "Registro del pannello" (serve la password del titolare).
- (31/12 notte) **PUBBLICATO** tutto il collaudo: server (versione `cf6516e7`) e app (`git push` su main). Sul telefono vero non è ancora provato niente.
