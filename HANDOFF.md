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
- **Pubblicato il 2/1/2027**: server (`wrangler deploy`, il titolare) e app (`origin/main` = `bbf5c09`), con TUTTO quello che c'è in questo file:
  collaudo del 31/12, modello Prova/Pro, controllo generale (blocchi 1, 2 e 3). Controllato: la versione nuova è arrivata su dimmelo.app e su github.io.
  **Dove più sotto c'è scritto "NON pubblicato", vale questa riga: è pubblicato.** Non c'è niente di salvato e non pubblicato. **Si lavora sul ramo `meno-roba`.**
  Il fratello usa la versione nuova dal 2/1: è lui la prova dal vero. Se nota qualcosa di strano si può tornare alla versione di prima.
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
2. **Stripe: passare dai soldi finti ai soldi veri.** Il codice c'è, è pubblicato e provato in Sandbox (paga, disdici, rinnovo, elimina). Prima dei soldi veri:
   col commercialista a chi è intestato l'account e l'IVA (oggi il cliente paga 12,20 €, non 10); le chiavi vere le mette il titolare.
   Ancora da vedere dal vero: il pagamento che non passa (prova naturale il 30/01/2027) e, caso raro, che "Elimina account" tolga la scheda del cliente da Stripe
   (fatto l'1/1, provato solo con lo Stripe finto; per il titolare è un caso limite: si guarda alla prima occasione).
3. **Privacy e Termini nell'app**, appena il consulente li dà: due rimandi sotto il tasto di Google nella schermata Entra, e il link vero in
   Impostazioni › Privacy (oggi c'è scritto "presto disponibili", `10-voci-impostazioni.js`). **Finché non ci sono, niente sconosciuti.**
4. **Pagina di presentazione online** (`prove/pagina-presentazione`): manca la foto vera.
5. **Dieci giardinieri veri**, un mese a guardare cosa succede. Niente Play Store per ora.
6. ✅ Controllo generale: chiuso e pubblicato il 2/1/2027. Quello che resta (poco, e quasi tutto scelte o limiti accettati) è in fondo, sotto "RESTA APERTO".
7. **Protezione in più della pagina** (Content-Security-Policy): in un giro a parte, da sola, con le prove sul telefono (vedi "RESTA APERTO").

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

## CONTROLLO GENERALE del 31/12/2026 (tutta l'app) — LA LISTA DELLE COSE DA RISOLVERE

**Il titolare (31/12): va risolto TUTTO, gravi, medi e piccoli. Le decisioni importanti passano da lui, le piccole le prende Claude.**
Questa è la lista unica. Si lavora a blocchi; ogni riga corretta prende **✅** davanti e la sua prova passa da `BUCO:` a `CHIUSO:`.
Per sapere cosa resta: `grep -c "BUCO" tests/controllo-*.test.js server/test/controllo-server.test.js` (devono arrivare a zero, tranne le scelte lasciate al titolare).
**A che punto siamo (2/1/2027)**: blocchi 1, 2 e 3 FATTI e **PUBBLICATI il 2/1/2027** (server e app). Nelle liste qui sotto vale questa regola: **tutto è chiuso, tranne quello che sta in "RESTA APERTO"**. Le prove sono nei `controllo-*.test.js`: `CHIUSO:` = corretto, `BUCO:` = ancora aperto (ne restano 5).

### BLOCCO 2 (1/1/2027): medi e piccoli — cosa è cambiato e cosa RESTA APERTO

Fatto da sei correttori, ognuno coi suoi file; le loro note (cosa, dove, decisioni piccole prese) sono nella cartella delle note della sessione, file `corretto-*.md`. Alla fine: 1.331 test verdi, build a posto, 10 percorsi su 10.

**Scelte del titolare (prese il 31/12 e applicate)**
- Stesso telefono, account Google diverso: l'app CHIEDE "Su questo telefono ci sono già dei dati. Sono tuoi?". Il "No" si ricorda; in Impostazioni › Account c'è "Sono miei: mandali online".
- Ore a mano: la correzione di un giorno resta, il cronometro del giorno dopo aggiunge solo le sue ore. Nello stesso giorno vince l'ultima cosa fatta.
- Via del cliente a OpenStreetMap: i suggerimenti restano; aggiunta la frase alla bozza dell'informativa (`documenti/informativa-privacy-BOZZA.md`).
- Colori poco leggibili: scuriti del minimo che serve (tabella prima/dopo in `corretto-grafica.md`; confronto in `prove/contrasto/`). Tema chiaro: grigio piccolo #89928a → #67726a, scelte attive #c74200 → #b53f03, "Da guardare" #a8770a → #835d08. Tema scuro: `--p-3` dal 70% al 75%. "Fatto con Dimmelo" #a8a8a8 → #767676.

**Cose che si vedono, decise da me (se una non va, si rimette)**
- Nuovo lavoro: oggi è sempre tra i giorni proposti; scrive sul telefono subito (prima dopo 350 ms).
- "+" › Pagamento: una domanda sola se la cifra è molto più del dovuto (come scheda e voce).
- Account fermato: Parla è fermo anche dal telefono.
- Collaboratore senza costo all'ora: vale 0 e l'app avvisa (prima 30 € inventati).
- Lavoro di più giorni: "Tutto fatto" e l'avviso della sera valgono solo l'ultimo giorno; notifiche tutti i giorni.
- Nuovo cliente scritto in un altro modo ("Rossi Mario"/"Mario Rossi"): non fa il doppione, dice "Hai già…".
- A voce: un nome con più clienti o non trovato fa una domanda coi tasti; "Ricordami alle 9" a 9 passate va a domani; un guasto dice il motivo vero (campo, entrare di nuovo…) con "Riprova".
- Due ripristini di fila: al ritorno l'app chiede quali dati rimettere (partenza o di mezzo).
- Guida: riscritte le frasi false; passi "di 9".
- Grafica: nomi lunghi senza spazi non rompono più niente; zona di tocco a 48 per i tasti piccoli; il tasto Salva resta sopra la tastiera in Nota e Pagamento; a schermi bassi il riquadro "Salva una copia" perde la riga di spiegazione.
- Velocità: con 5.000 lavori e 500 clienti un ridisegno da circa 1,4 s a circa 0,6 s (stessi risultati).
- Server (**da pubblicare dal titolare, prima dell'app**): `/misure` solo giorni veri; sveglie 5 telefoni nuovi l'ora per rete; all'assistente passano solo testo e attrezzi; il "seguito di una frase" si conta; errori dell'app via dopo 90 giorni. Va bene sia con l'app di adesso sia con la nuova.

**BLOCCO 3 (1/1/2027, sera): le ultime scelte del titolare e gli ultimi piccoli** — 1.342 test verdi, build a posto, 10 percorsi su 10. NON pubblicato.
- *Stripe*: "Elimina account" (dall'app e dal pannello) cancella anche il cliente su Stripe, dopo aver chiuso gli abbonamenti (`chiudiStripe(env, u, true)`). I pagamenti già fatti Stripe li tiene. **Da provare una volta su Stripe di prova prima di pubblicare il server.** Da dire al consulente per l'informativa.
- *Conti*: la riga sotto "Hai guadagnato" ora dice "Lavori del mese … · soldi entrati …" (stessi numeri; "dell'anno" nella vista Anno). Guida aggiornata.
- *I tocchi*: la "casella già pronta" (tastiera che sale da sola in Nuovo lavoro, Spesa, Nuovo cliente) è stata provata e **TOLTA la sera stessa dal titolare**: resta come dal 12/12, la casella si tocca. Non riproporla. Tocchi: lavoro 5, spesa 4, nuovo cliente 4.
- *Cronometro a prova finita* (deciso da me): Pausa o Ferma chiedono "Spengo il cronometro?" e lo spengono senza segnare le ore; è l'unica riga che passa in sola lettura (`spegniInSolaLettura` in `09c`, `scritturaFerma` in `05e`, `scrivi` in `dati/00-archivio.js`).
- Nota lunga nella scheda cliente: oltre 4 righe "Mostra tutto" / "Mostra meno". Rotella: zona di tocco dei giorni ai lati da 34 a 50. Rinomina del dipendente: lo stipendio segue il nome. Cronometro o ore con un nome sconosciuto: domanda "Non trovo «Rosi» tra i clienti" (prima creava cliente e lavoro). Guida: le cinque frasi nuove. `categorieFissi` non crea più dati leggendo. Velocità: altro terzo in meno sul ridisegno con tanti dati.
- Una spesa già segnata si apre anche a prova finita; il numero di una nota va in pagina solo se è un numero; "Preventivo eliminato" (era "scartato"); mai più "-0 €".

**RESTA APERTO**
1. **Da guardare sul telefono vero** (pubblicato il 2/1: lo sta usando il fratello; chiedergli) (Android e iPhone): il tasto Salva che resta sopra la tastiera in Nota, Pagamento e Spesa (la parte più delicata); le notifiche (quelle preparate prima dell'aggiornamento, toccate ad app chiusa, aprono solo l'app); la domanda "Sono tuoi?" entrando con un altro account; "Elimina account" su Stripe di prova.
2. *Deciso dal titolare: dopo, in un giro a parte* — Content-Security-Policy (l'elenco degli indirizzi permessi). Indirizzi che l'app chiama davvero (`connect-src`): `'self'`, `dettalo-assistente.dettalo-assistente.workers.dev`, `photon.komoot.io`, `nominatim.openstreetmap.org`, `api.met.no`, `accounts.google.com`; per l'entrata con Google servono anche `script-src` e `frame-src https://accounts.google.com` (è il punto che rischia di rompersi); WhatsApp, mappe e pagamento sono pagine che si aprono, non entrano. Da mettere da sola e provare sul telefono: entrata con Google, meteo, vie, pagamento. (`BUCO` in `controllo-sicurezza`)
3. *Limite accettato dal titolare* — assistente in prova: chi parla diretto col server arriva a 30 chiamate al giorno (consumano le 5 frasi; centesimi, sotto il tetto di spesa).
4. *Limite noto, senza rimedio sul telefono* — il piano letto dalla memoria del telefono si può scrivere a mano finché il server non risponde; Parla e la copia li controlla comunque il server. (`BUCO` in `controllo-sicurezza`)
5. iPhone vecchi senza compressione: 5.000 lavori superano il limite della copia online. Lontano. (`BUCO` in `controllo-copia`)
6. Colonne dei 12 mesi nei Conti: zona di tocco alta 110 ma larga 27–33 (a 360 dodici colonne da 44 non ci stanno: limite vero). Rotella: il primo e l'ultimo giorno in vista sono tagliati dal bordo.
7. I tocchi restano sopra la regola dei 3 (lavoro 5, spesa 4, nuovo cliente 4, acconto e promemoria 4–5). Gli "ultimi 3 clienti" nel Nuovo lavoro: idea rimandata, da scegliere con una pagina in `prove/`.
8. Prezzi di Anthropic scritti nel server, da controllare sulla fattura: haiku 0,10 / 0,50 $ e sonnet 2 / 10 $ per milione; 0,86 € per dollaro.

### GRAVI (6)

- ✅ **G1 Cronometro dimenticato: 25 o 73 ore segnate da sole.** Il cronometro resta acceso da ieri; oggi tocchi ▶ su un altro lavoro, oppure
  "Ferma ora" sulla notifica: l'app salva sul lavoro vecchio tutte le ore fino ad adesso, senza chiedere (la domanda "a che ora hai finito?" c'è
  già in cima, ma questi due tasti la saltano). Col collaboratore a ore sbaglia anche il costo. Dove: `09c-cronometro.js:122`, `13-notifiche.js:257`.
  Prova: `controllo-lavori` › "cronometro dimenticato acceso ieri + ▶…" e "dimenticato per 3 giorni e fermato con Ferma ora…".
  Correzione: se il cronometro è "da chiedere" (`cronometro.chiedi`) o partito un altro giorno, quei due tasti aprono la domanda invece di salvare.
- ✅ **G2 Parla: frase fatta a metà e linea che cade = soldi segnati senza Annulla.** "Rossi è fatto e mi ha dato 50": il pagamento è già segnato,
  poi la rete cade al secondo giro. L'app dice "Non ho capito bene" e mette la frase nelle note; niente Annulla. Chi la ridice segna 50 € due volte.
  Dove: `23-attrezzi.js:643` (`frasePerAssistenteNuovo`, il `catch`). Prova: `controllo-assistente` › "metà frase fatta e poi la rete cade".
  Correzione: se qualcosa è già stato fatto, dirlo ("Fatto: … · il resto non l'ho capito") con il suo Annulla.
- ✅ **G3 Conferme: "Ricevuto" segna soldi a un cliente che non esiste o già eliminato.** "Rosi mi ha dato 50" (nome capito male) → nella carta
  tocchi Ricevuto → 50 € a "Rosi", che non è un cliente. Lo stesso con una carta rimasta lì dopo aver eliminato il cliente.
  Dove: `03d-frase-dettata-e-conferme.js:~664`. Prova: `controllo-assistente` › "Rosi mi ha dato 50" e "carta di un pagamento confermata DOPO".
  Correzione: Ricevuto solo se il nome è un cliente vero; se no "Per quale cliente?".
- ✅ **G4 Un link preparato da un estraneo fa fare cose all'app.** `dimmelo.app/?notifica=…&azione=vai` fa aprire qualsiasi indirizzo (anche un
  pezzo di codice che legge il gettone dell'account); `…&azione=tuttofatto` segna fatti tutti i lavori di oggi senza un tocco.
  Dove: `13-notifiche.js:243-272` (`leggiNotificaDaIndirizzo`, `eseguiAzioneNotifica`). Prova: `controllo-sicurezza` › "un link ?notifica=…&azione=vai…"
  e "…tuttofatto segna FATTI". Provato nel browser senza schermo: **da riprovare su un telefono vero** (il blocco delle finestre potrebbe fermare la prima metà).
  Correzione: dall'indirizzo si accetta solo "apri"; gli indirizzi da aprire solo `tel:`, `https://wa.me/`, mappe.
- ✅ **G5 Database che non si apre: la copia online buona viene coperta.** Se il telefono non riesce ad aprire l'archivio, l'app parte vuota; al primo
  lavoro segnato sale online una copia senza i dati veri. Dove: `10f-copia-online.js:72-93`, `dati/00-archivio.js:47,72`.
  Prova: `controllo-copia` › "database che non si apre → la copia online buona viene coperta…" (rifatto anche nel browser).
  Correzione: archivio non aperto = niente copia online e un avviso chiaro.
- ✅ **G6 Telefono già collegato ma svuotato: non propone di rimettere i dati, e poi li copre.** È il caso "memoria del sito cancellata" su un
  telefono che era già legato alla copia: la correzione C4 del collaudo qui non scatta (`guardaCopiaOnline` esce prima). Al primo lavoro la copia
  online buona è persa. Dove: `10f-copia-online.js:137-140`. Prova: `controllo-copia` › "telefono collegato ma svuotato…".
  Correzione: anche da "legato", se il telefono è vuoto e online ci sono dati → "Abbiamo trovato i tuoi dati".

**Come sono stati chiusi i gravi (1/1/2027)**: G1 `avviaCronometro` e "Ferma ora" prima guardano se il cronometro è dimenticato e in quel caso
rimandano alla domanda in cima (in più: "Sto ancora lavorando" vale per tutto il giorno, campo `cronometro.ancora`). G2 il giro dell'assistente,
se la linea cade dopo aver fatto qualcosa, torna con `interrotta` e l'avviso dice cosa è fatto, con Annulla. G3 "Ricevuto" vuole un cliente vero.
G4 dall'indirizzo `?notifica=` i tasti che cambiano i dati valgono solo con la chiave del telefono (`chiaveNotifiche`, in `localStorage`
`chiave-notifiche`, messa in ogni notifica preparata); si aprono solo `tel:` e `https://`. **Effetto**: le notifiche preparate PRIMA dell'aggiornamento,
toccate ad app chiusa, aprono l'app senza fare l'azione, finché l'app non viene aperta una volta. G5 `_senzaArchivio` (`05-salvataggio.js`): con
l'archivio non aperto la copia online non sale. G6 `guardaCopiaOnline`: telefono collegato ma vuoto e copia online piena → "Abbiamo trovato i tuoi dati".
I test: data calcolata da oggi in `report-nuovo`, `piano`, `cronometro`. ATTENZIONE: nei test "oggi" è il giorno VERO (non una data fissa).

### MEDI (63), per zona

**Test e pubblicazione**
- ✅ **`npm test` fallisce il 1° e il 2 di OGNI mese** (quindi domani e dopodomani): `tests/report-nuovo.test.js` › "le parti fanno sempre 100" usa
  lavori "di ieri", che il 1° sono del mese prima. Quei giorni GitHub non pubblica. In HANDOFF c'era scritto "nei test OGGI è una data fissa": non è
  vero, è il giorno vero (`01-base-conti-e-clienti.js:41`). Prova: `controllo-qualita` › "il 1° del mese…". Rifarlo: far girare i test con la data
  del computer al 1° (io l'ho finta dentro i test: 24 giorni provati). Correzione: data fissa nell'ambiente dei test.

**Lavori, calendario, cronometro** (`controllo-lavori`)
- "Ogni anno" non crea nessuna copia, mentre il foglio promette "prossima il…" — `01-base-conti-e-clienti.js:95`.
- Calendario pieno per 90 giorni (clienti fissi, cantiere lungo): "+ › Nuovo lavoro" non si apre, "Qualcosa non è andato" — `03-foglio-lavoro.js:39`.
- Un promemoria col titolo uguale al nome di un cliente ("ricordami Rossi venerdì") diventa un lavoro di quel cliente — `02-calendario-e-home.js:907`.
- Vista Rotella: a ogni ridisegno torna a oggi (si perde il posto, le frecce del mese non fanno niente) — `02-calendario-e-home.js:509-521`.

**Soldi e conti** (`controllo-conti`) — i conti di base tornano al centesimo; questi sono i punti storti
- Il Report dice "Incassa 450 €: fermi da più di 2 mesi" per chi ha "paga a giugno" (Clienti e Avvisi non lo contano in ritardo) — `20-conti-calcoli.js:235`.
- Scheda cliente: "Tutto pagato · ha dato 150 € in più" quando i 150 € sono un acconto — `07-clienti.js:532`.
- Dal "+" › Pagamento passa qualunque cifra senza domanda (800 € da chi ne deve 100); scheda e voce invece frenano — `04-nuove-spese-note-pagamenti.js:230`.
- Orario cambiato a voce: il costo del collaboratore resta quello vecchio finché non apri il lavoro (60 invece di 90 €) — `23-attrezzi.js:352`.
- Dipendente rinominato con "Paga Marco" ancora da toccare: lo stipendio del mese sparisce dai Conti — `20-conti-calcoli.js:115`.

**Clienti e preventivi** (`controllo-clienti`)
- Preventivo Accettato: aprire Modifica e tornare indietro cancella esito e date, e rifà il totale col regime di oggi — `11b-preventivi.js:202-215`.
- WhatsApp del preventivo a un cliente con due numeri: li incolla in uno solo e segna "Mandato" — `11b-preventivi.js:345`.
- Per iniziare: "Rossi" finisce dentro "Mario Rossi" e sparisce col suo numero; "Presi 4" quando sono 2 — `09b-per-iniziare.js:20-27`.
- Rinomina con due spazi ("Mario  Rossi"): due clienti uguali a schermo, conti separati — `03c-calendario-del-foglio.js:235-237`.
- Numero del preventivo eliminato ridato al successivo (con Annulla: due 002) — `11b-preventivi.js:193-197`.
- Lentezza con tanti dati: con i numeri del fratello (367 clienti) su un telefono lento, ridisegno 2 s e 1,8 s a lettera cercando il cliente nel
  pagamento; 5.000 lavori: 2 s sul computer — `02-calendario-e-home.js:910` (`tutto`), `04-…:63-73`, `01-base-…:153-172`. Solo misure a schermo.

**Assistente (Parla)** (`controllo-assistente`)
- I lavori di "Cliente eliminato #1" si cambiano a voce (i Conti cambiano) — `23-attrezzi.js:314-382`.
- "Rossi" con Rossi Mario e Rossi Maria: nasce un terzo cliente invece di chiedere — `23-attrezzi.js:150`, `09c-cronometro.js:~65`.
- Giorno che non esiste (30 febbraio) salvato com'è: il lavoro esce dai Conti del mese — `23-attrezzi.js:31-37`.
- Pagamento + ore nella stessa frase: Annulla toglie solo il pagamento — `23-attrezzi.js:654`, `06-assistente-ai.js:364`.
- "È fatto" col cronometro acceso, poi Annulla: cronometro spento, ore rimaste — `23-attrezzi.js:320-324`.
- "Inizio da…": sposta il lavoro a oggi o crea un cliente (nome capito male), senza Annulla — `09c-cronometro.js:57-116`.
- Cifra arrivata come testo "1.200" = 1,20 € — `06-assistente-ai.js:136` (non usa `leggiPrezzo`).
- "Dopo domani" staccato = domani — `10d-indirizzi-e-date.js:246`.
- "Alle 8 e mezza" = 8:00; "alle 3" = le 3 di notte — `10d-indirizzi-e-date.js:187`, `05b-note-rapide.js:101`.
- "28 dicembre" detto il 30 dicembre: lavoro tra un anno, senza chiedere — `23-attrezzi.js:116-165`.
- Cronometro: l'attrezzo dice "riprendi", il codice aspetta "riprendo" → vale come "inizio" — `06-assistente-ai.js:103`, `23-attrezzi.js:489`.
- Conferme: testo scritto dall'assistente messo in pagina non ripulito (un `&quot;` rompe i tasti della carta; codice partito nel browser di prova) —
  `03d-frase-dettata-e-conferme.js:48,158`. (Lo stesso punto trovato dalla sicurezza.)
- Qualunque guasto (server giù, troppe richieste, sessione scaduta, tempo scaduto) dà sempre "Non ho capito bene" — `23-attrezzi.js:643-654`.

**Sicurezza e privacy** (`controllo-sicurezza`)
- "Tipo di cliente" scritto a mano nel Profilo va in pagina non ripulito (in Nuovo lavoro) — `02-calendario-e-home.js:968`.
- Copia dei dati preparata da un altro: colori, "si ripete", logo, id delle note e dei preventivi vanno in pagina come sono — manca un controllo
  in `10c-copia-dei-dati.js:187` (posti: `03-foglio-lavoro.js:191`, `07-clienti.js:138,605,609`, `05b-note-rapide.js:9-14`, `11b-preventivi.js:430-483`).
- **Privacy**: la via del CLIENTE va a OpenStreetMap (Photon, Nominatim) mentre la scrivi; la bozza dell'informativa dice solo "il tuo paese" —
  `10d-indirizzi-e-date.js:12,26,49`. Da dire al consulente.
- `server-assistente` nella memoria del telefono cambia il server anche su dimmelo.app (gettone e copia andrebbero lì) — `05c-chiamate-assistente.js:9`.
  Correzione: vale solo su 127.0.0.x.
- Nessuna regola "da dove può caricare e dove può mandare" (Content-Security-Policy). Stretta costa lavoro (2 script e ~50 `onclick` in `index.html`);
  subito si può limitare dove l'app manda dati.

**Copia dei dati** (`controllo-copia`)
- Nuovo lavoro: dice "Salvato" ma scrive dopo 0,35 s più il ridisegno; con 1.000 lavori su telefono lento, app chiusa 0,3 s dopo = lavoro perso
  3 volte su 3 — `03c-calendario-del-foglio.js:169-225`. Correzione: prima scrivere, poi ridisegnare.
- Due ripristini di fila: "Torna a com'era prima" riporta al primo ripristino, i dati veri di partenza spariscono — `dati/00-archivio.js:74-88`.
- Copia con una riga `null`: passa il controllo, poi l'app resta bloccata senza un tasto per tornare — `10c-copia-dei-dati.js:187-202`.
- Copia col prezzo scritto come testo: "80" resta testo e i conti sbagliano, "45,50" viene buttato — `05-salvataggio.js:109,116`.
- Rete che cade a ogni invio della copia online: "Ferma dal…" non compare mai — `10f-copia-online.js:92`.
- Versione nuova con un foglio aperto e nessuna casella attiva: ricarica subito, la spesa a metà si perde — `index.html:30-31`.
- I dati di Mario salgono sull'account di Luigi senza domanda (stesso telefono, account diverso) — `10f-copia-online.js:61,143`. **Da decidere.**

**Piani, impostazioni, guida** (`controllo-piani`)
- Sola lettura: solo GUARDARE un lavoro (o aprire il Profilo la prima volta) poi fa salire "La prova è finita" e ricarica — `08-lavori-e-conti.js:122`, `05e-piano.js:109-121`.
- Sola lettura: "Tutto fatto", "Fatto", "Ferma ora" dalle notifiche dicono fatto ma non salvano — `13-notifiche.js:244-257`.
- Account fermato: Parla parte lo stesso e l'app dice "I tasti funzionano come sempre" — `05e-piano.js:201-206`, `05c-chiamate-assistente.js:93-96`.
- Lavoro di più giorni: le notifiche arrivano solo il primo giorno — `13-notifiche.js:49`.
- Guida, cinque gruppi di frasi false: "il messaggio in basso" (ora è in alto, una ventina di frasi); Parla "risponde" (`17-manuale-2.js:123`);
  "Tocca Salva" nel pagamento (`17-manuale-2.js:59`); "scrivici dalla stessa pagina" (`16-manuale-1.js:64`); Conto al cliente raccontato come libero (`17-manuale-2.js:94`).

**Server** (`server/test/controllo-server.test.js`)
- Un utente con una richiesta rompe le pagine Qualità e Analisi del pannello e la sua scheda (giorno `9999-99-99`, "versione" libera) —
  `server/src/index.js:320`, `server/pubblico/index.html:112`.
- Sveglie senza account: da una rete sola 36.000 righe l'ora; il database gratis si riempie in una notte — `index.js:443-465`.
- Tetto di spesa sfondabile da un Pro: la stima conta solo i caratteri, documenti e immagini passati come indirizzo non si contano; 30 preventivi
  insieme = 15 € col tetto a 5 € — `index.js:159,198`.
- In prova 30 richieste al giorno invece di 5 fingendo "il seguito di una frase" (lo dichiara ancora il telefono) — `index.js:175-177`.

**Grafica e uso** (misure a schermo a 360, 390 e 430, scuro e chiaro; script in `prove/controllo-grafica/`, non sono test: si lanciano a mano con l'app di prova accesa)
- Nome lungo senza spazi rompe 8 schermate: la X di Sposta e del menu e l'Annulla del messaggio escono dallo schermo, 5 fogli scorrono di lato — `01-base.css:696-794`.
- Nuovo lavoro: 5 tocchi più le lettere (regola: 3); se oggi ha già lavori parte da "domani" e per oggi servono 7 tocchi — `03-foglio-lavoro.js:39,54`.
- Tema chiaro: scritte grigie poco leggibili (2,94:1, il minimo è 4,5) e scelte attive arancioni a 3,95:1 — `06-schermate-coi-pezzi.css:5,137,305`, `04-schermate-dicembre.css:948`.
- Tasti sotto i 44: "Vedi i numeri" alto 24, "+11 altri" e "Mostra altri" 32, promemoria 36, "Indietro" della guida 37, tasto della copia 40, colonne dei mesi
  nei Conti larghe 23–29, a 360 i giorni del calendario 42–43 — `08-ultime-regole.css:508,612,614`, `04-schermate-dicembre.css:217,567`, `07-tasti-e-pagine.css:159`, `01-base.css:263`.
- Tastiera aperta: Salva finisce sotto la tastiera in Nuova nota, Nuovo pagamento e Spesa (provato con una tastiera finta) — `11c-tastiera-e-versione.js`.
- Con 5.000 lavori: apertura 4,6 s (14 s su telefono lento), ridisegno dopo ogni salvataggio 3,6–5,2 s, Conti 8,4 s, Report avanzato 17 s — `tutto()`.
- Caratteri grandi a 360: scritte della barra fuori bordo, etichette della Spesa sotto Salva, Piano del mese che scorre di lato — `01-base.css:99`, `03-regole-comuni.css:298-312`.
- Preventivo senza internet: "Il preventivo non si è preparato. Riprova tra poco." (non dice che manca il campo) — `11b-preventivi.js:115`.

### PICCOLI (circa 90) — una riga l'uno; i passi sono nel nome della prova

- **Lavori**: "Sto ancora lavorando" richiede dopo 30 s; Finito alle 01:00 rifiutato; eliminare il lavoro col cronometro acceso lascia il cronometro;
  correzione a mano del giorno 1 persa col cronometro del giorno 2 (da decidere); serie tagliata a 59 volte senza dirlo; rifare una serie cancella in
  silenzio le volte rimaste indietro; ▶ sul lavoro di domani lo porta a oggi; vista Anno non resta dopo la riapertura; "Sposta" elenca un cantiere
  in corso come "Da programmare"; la nota di un giorno riusa il numero di un lavoro eliminato.
- **Conti**: "-0 € ogni ora"; tasse del Report diverse dai Conti (600 contro 670 €, percentuale arrotondata); collaboratore senza costo all'ora entra a
  30 € inventati; carta Pagamento nelle Conferme arrotonda a 10 centesimi; "Lavori 99,99 € · già incassati 250 €" confonde; cifre a voce non arrotondate.
- **Clienti**: "i 2 lavori dal 4 dicembre al 4 dicembre"; "da -3 giorni"; "tra 1 giorni"; "Rossi Mario"/"Mario Rossi", apostrofo curvo, "Sig." fanno
  doppioni a mano; "Aggiungi «Verdi»" nel preventivo non crea il cliente; "In parte · dal più vecchio" paga il lavoro con la stessa cifra;
  "Ti devono" di Per iniziare salta "100 euro"; si può chiamare un cliente "Cliente eliminato #1"; IVA un centesimo in meno su certe cifre.
- **Assistente**: sposta nel passato senza chiedere; `fatto: "false"` segna fatto; nessun tetto a prezzo e durata; un campo in più fa perdere ora e
  durata; esito del preventivo "forse" accettato; dati e regole mescolati nel contesto; manca il giorno della settimana; "l'8", "stasera", anno detto
  ignorati; "Cosa posso dire?" senza frasi per colore, indirizzo, cambia lavoro, pausa; in prova "manda il conto" non fa niente e non spiega; i 30 secondi
  non coprono la lettura della risposta.
- **Sicurezza**: il piano letto dalla memoria del telefono (scritto a mano = Pro sul telefono; Parla, preventivi e copia no: li tiene il server);
  dopo Esci restano email e profilo in memoria; due schede: una esce, l'altra resta dentro; "Ricomincia da zero" non avvisa il server;
  tre `window.open` senza `noopener`. `npm audit`: 12 avvisi nella radice (1 critico) e 3 nel server, tutti attrezzi di costruzione, non nell'app.
- **Copia**: dopo un salvataggio fallito non riprova da sola; senza la riga "lavori" pagamenti e note coperti col vuoto; 31 febbraio accettato;
  numero doppio non visto se uno è testo; telefono pieno nel ripristino dice "non è una copia"; copia di versione futura rimessa senza avviso;
  copia vecchia senza archivio mescola i dati; due frasi sbagliate (copia rovinata → "riprova quando c'è campo"; sessione scaduta → "entrato da un
  altro telefono"); iPhone vecchi senza compressione.
- **Piani**: in sola lettura il messaggio dice "spostato", "pagato 150 €" mentre sale il foglio; diventato Pro restano i lucchetti nel Profilo finché
  non riapri; pagamenti e spese già segnati non si aprono per guardarli; prova che finisce col cronometro acceso; "Raccontami di te" primo foglio
  non saltabile; Pro senza campo oltre 7 giorni legge "Prova finita"; piano rovinato in memoria → "NaN giorni"; la lente non trova "aggiornamenti";
  "Assistente vocale: Attivo" da fermato; "con la stella ne tieni 5" in prova; parole fuori vocabolario ("Cancellato", "Costo registrato",
  "Preventivo scartato"); errore del telefono in inglese; altre sei frasi vecchie della guida (elenco in `controllo-piani`).
- **Server**: database che sbaglia dopo aver contato (frase contata senza risposta); 30 errori di Anthropic chiudono Parla per il giorno in prova;
  tetto delle segnalazioni saltato tra mezzanotte e le due; frasi con data futura mai cancellate; corpo `null` → errore 500; nessun limite di grandezza
  prima di leggere; "Disdici" di chi non è più Pro risponde storto; dopo Elimina account restano nome ed email sul cliente Stripe; il registro del
  pannello non segna le letture (nemmeno lo scarico delle email); come servizio push passa qualsiasi `*.googleapis.com`.
- **Grafica**: spesa 4 tocchi, acconto 4–5, nuovo cliente 4, promemoria 4–5; due scritte poco leggibili nel tema scuro; tre scritte sotto 13 (bollo del
  Report 12, "+11" 10, "+" della rotella 9); circa 70 regole a punti fissi non crescono coi caratteri grandi del telefono; a 360 col riquadro
  "Salva una copia" il tasto Nuovo è mezzo sotto la barra; nota lunghissima nella scheda cliente spinge giù soldi e tasti; importo a 6 cifre non
  entra coi caratteri grandi; "Fatto con Dimmelo" nel preventivo quasi invisibile (2,37:1).
- **Test e codice**: `tests/piano.test.js` ha una data scritta a mano e fallisce dal 25 al 31 gennaio 2027; `tests/cronometro.test.js` fallisce il
  28/03/2027 (ora legale); un test del pannello è fallito una volta su sette col computer sotto sforzo; due funzioni che nessuno chiama
  (`pagamentiRimuoviDi`, `pagamentiRipristina`). Nessuna funzione doppia.

### COSA REGGE (provato)

- I conti: incassato, da incassare, guadagno, spese, tasse (forfettario, ordinario, tetto), ore, medie, Report, Piano: uguali a quelli fatti a mano,
  anche letti a schermo; "Ti devono" uguale in sei posti; mai "NaN" a schermo (300 archivi a caso).
- Le date: nessun giorno che slitta (cambio d'ora, 29 febbraio, capodanno, fuso di New York e della Nuova Zelanda: tutti i test passano).
- Testi cattivi (codice dentro nomi, note, indirizzi): 192 campi su tutte le schermate, non parte niente. Elimina cliente. Doppio tocco su Salva = un lavoro.
- Copia su file: esporta e rimetti identico; 16 file rovinati non cambiano niente; due schede; 5.000 lavori in 3,5 s. Senza rete il giro lavoro → fatto → pagamento.
- Sola lettura: tutti i tasti veri fermi, niente salvato; copia, Esci, Elimina, Passa a Pro funzionano.
- Assistente: Annulla esatto in 23 casi; non elimina mai; risposte rotte non fanno danni; la frase non si perde.
- Grafica: nessun errore del programma in tutti i giri, la pagina non scorre mai di lato da sola, nessun tasto coperto dalla barra, Fatto 1 tocco, pagamento intero 2.
- Server: nessuno legge dati o piano di un altro; guasti di database e Anthropic senza spesa e senza dettagli; niente segreti in git né nell'app costruita.

### COSA NON HO POTUTO PROVARE

Telefono vero (tutto: microfono, notifiche, tasto indietro, G4 col blocco delle finestre, velocità vera); Stripe vero; l'assistente vero;
PDF e Stampa del preventivo; l'app aperta senza rete e l'arrivo vero di una versione nuova (sul server di prova manca il service worker);
i prezzi veri di Anthropic contro quelli scritti nel codice (da guardare sulla fattura); "Ricomincia da zero" premuto davvero.

### SCELTE CHE SPETTANO AL TITOLARE

1. Da quali difetti partire (proposta: i 6 gravi + il test del 1° del mese, poi i medi di soldi e copia).
2. Stesso telefono, account diverso: i dati salgono sul nuovo account senza chiedere. Va bene o si chiede?
3. Ore: correzione a mano del primo giorno persa quando il cronometro gira il secondo ("vince l'ultima cosa fatta"). Resta così?
4. Dal "+" › Pagamento: frenare le cifre troppo alte come fa la scheda?
5. La via del cliente a OpenStreetMap: dirlo nell'informativa (consulente) o toglierlo.
6. Chi era fermato (account bloccato): fermare anche Parla dal telefono, non solo dal server.
7. Velocità con tanti dati: quanto lavoro metterci adesso (il fratello ha già 367 clienti).
