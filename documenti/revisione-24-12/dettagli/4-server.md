# Revisione 4 — Il server (Cloudflare Worker + D1) e come l'app gli parla

Data: 24/12/2026. Ramo `meno-roba`. Sola lettura: nessun file del progetto è stato toccato.

**Come ho controllato.** Ho letto per intero `server/src/index.js`, `account.js`, `admin.js`, `schema.sql`, `wrangler.toml`, `pubblico/index.html`, e nell'app `05c`, `05d`, `05e`, `10f`, `24`. Ho lanciato `npx vitest run server/test`: **96 test su 96 passano**. Poi ho scritto uno script mio che carica il vero codice del server con il finto database dei test e prova gli scenari qui sotto: `C:\Users\Ale\AppData\Local\Temp\claude\s\798555539733\scratchpad\revisione\4-server-prove\prova.mjs` (si rilancia con `node --no-warnings prova.mjs` da quella cartella). Dove scrivo "provato" vuol dire che l'ho visto succedere lì.

**In una riga.** Il server è scritto con cura (chi chiama è controllato ovunque, nessun segreto nel codice, ognuno vede solo le sue cose). Ma ci sono **buchi sui soldi e sulla prova gratis** che vanno chiusi prima di aprire l'app a sconosciuti. Per il fratello e pochi conoscenti regge già così.

---

## Problemi

### 1. BLOCCA (per aprire al pubblico) — "Elimina account" e rientro: prova gratis nuova, per sempre, e i conti della spesa spariscono
- **Dove**: `server/src/account.js:260-271` (elimina), `account.js:288-291` (utente nuovo → prova), `server/src/admin.js:281-290` (elimina dal pannello).
- **Cosa succede (provato, scenario A)**: una persona con la prova finita (Parla risponde 403) tocca Impostazioni → Elimina account, poi "Entra con Google" con lo stesso account. Risultato: `nuovo = true`, prova di 30 giorni piena, Parla risponde 200. I dati sul telefono restano, quindi non perde niente. Bastano due tocchi, senza saper programmare: nessuno ha più motivo di pagare.
- **In più, sui soldi**: l'eliminazione cancella anche le sue righe di `uso`. Il tetto "per tutti" (30 €) si calcola sommando `uso`: nella prova la spesa del mese passa da 0,18 $ a zero. Quindi chi fa "spendo, elimino, rientro" azzera sia il suo tetto di 5 € sia la sua parte del tetto di tutti. Il foglio di Google vale un'ora e si può riusare (provato: lo stesso foglio fa rientrare dopo l'eliminazione), quindi uno script lo fa in ciclo senza nessun limite.
- **Come si sistema**: all'eliminazione tenere una riga minima "già passato di qui" (impronta dell'identificativo Google + data di fine prova, niente email) da riusare al rientro, e spostare la sua spesa su una riga anonima (es. `codice = 'eliminati'`) invece di cancellarla.

### 2. SERIO — I tetti non reggono a richieste mandate insieme
- **Dove**: `server/src/index.js:165-183` (i controlli) e `204-208` (il conto, scritto solo dopo la risposta dell'assistente).
- **Cosa succede (provato, scenario B)**: il server prima guarda i conteggi, poi chiama l'assistente (qualche secondo), poi scrive. 30 richieste partite nello stesso momento vedono tutte "zero". Con tetto 3 frasi al giorno: passate 30 su 30. Con tetto 1 preventivo al mese e 0,01 € a persona: passati 30 preventivi, 5,40 $ contati. Vale per tutti i tetti: frasi, preventivi (anche i 2 del gratis), 5 € a persona, 30 € per tutti.
- **Quanto costa**: una richiesta al massimo consentito (200.000 caratteri, 8.000 token di risposta, modello dei preventivi) vale circa 0,20 $. Uno script con un account in prova che ne manda 500 insieme supera i 100 $ prima che il primo conto venga scritto. Dal telefono, usando l'app normalmente, non succede.
- **Come si sistema**: segnare la chiamata **prima** di farla (aggiungere subito `chiamate + 1` e una spesa stimata, poi correggere con quella vera), oppure un contatore "in corso" per persona con un massimo di 2-3 richieste alla volta.

### 3. SERIO — Passano ad Anthropic anche attrezzi "a pagamento" che il server non conta
- **Dove**: `server/src/index.js:28` (`CAMPI_RICHIESTA` lascia passare `tools` così com'è) e `49-54` (il costo conta solo i token).
- **Cosa succede (provato che passano, scenario C; il costo reale non l'ho provato perché non potevo chiamare servizi esterni)**: una richiesta scritta a mano con `tools: [{ type: 'web_search_…', max_uses: 50 }]` o `code_execution` arriva ad Anthropic tale e quale. Quegli attrezzi li esegue Anthropic e li fattura a parte (a ricerca, a ora di calcolo): il server non li vede, quindi né il tetto di 5 € né quello di 30 € li fermano. L'app non li usa mai.
- **Come si sistema**: in `messaggi` tenere solo gli attrezzi che hanno `input_schema` e nessun `type` (o `type: 'custom'`), buttando gli altri.

### 4. SERIO — Il tetto di 30 € per tutti: pochi account in prova possono spegnere Parla a chi paga
- **Dove**: `server/wrangler.toml:27-28`, `server/src/index.js:182-183`.
- **Cosa succede**: ogni account Google nuovo ha 30 giorni di prova e fino a 5 € di assistente al mese. Chi crea 6 account (o 1 solo, usando il problema 1 o 2) arriva a 30 €: da lì fino a fine mese Parla risponde "finito per tutti", anche ai Pro paganti. Per il titolare la perdita è limitata a 30 € (questo è il lato buono del tetto), ma il servizio si ferma per tutti e nessuno lo avvisa: si vede solo aprendo il pannello. Lo stesso succede senza cattiveria quando gli utenti crescono: 60 persone attive a 0,50 € l'una bastano.
- **Come si sistema**: tetto più basso per chi è in prova (es. 1 €) e un tetto separato per l'insieme delle prove, così i Pro non vengono mai fermati dalle prove; alzare `TETTO_MESE_EURO` man mano che crescono i Pro. Utile anche un avviso al titolare all'80%.

### 5. SERIO — Cambiare l'email dal pannello può consegnare l'account a un'altra persona
- **Dove**: `server/src/account.js:285-286` (se non trova l'identificativo Google cerca per email) e `294` (poi sovrascrive l'identificativo); `server/src/admin.js:220-227`; la nota nel pannello `pubblico/index.html:258` dice che è senza rischi.
- **Cosa succede (provato, scenario E)**: A è entrato con `a@gmail.com`. Dal pannello gli cambio l'email in `ufficio@gmail.com` ("per scriverle"). Quando qualcuno entra nell'app con l'account Google `ufficio@gmail.com` (un socio, la moglie, un altro utente), il server non lo conosce per identificativo, lo trova per email e gli dà l'account di A: vede e può scaricare la copia online con tutti i clienti e i conti di A, e ne eredita il piano. A, al rientro, risulta "nuovo" e senza copia.
- **Come si sistema**: cercare per email solo se la riga trovata non ha ancora un identificativo Google (`google IS NULL`); in alternativa tenere l'email "per scriverle" in una colonna a parte.

### 6. SERIO — Se il server non riconosce più il telefono, la copia online si ferma in silenzio
- **Dove**: `public/js/10f-copia-online.js:74-78` e `115`, `public/js/05e-piano.js:79-80`; l'unico punto che se ne accorge è `public/js/05c-chiamate-assistente.js:132` (cioè solo Parla).
- **Cosa succede**: la persona entra con Google su un secondo telefono o sul tablet (un telefono per volta: il primo esce), oppure dal pannello tocchi "Fallo uscire". Sul primo telefono l'app crede ancora di essere dentro. La copia online riceve 401 a ogni tentativo e non dice niente; il piano non si aggiorna più. Se ne accorge solo alla prima frase detta a Parla. Ma chi ha la prova finita non arriva mai a Parla (lo ferma il foglio "La prova è finita", `05e-piano.js:121`), e chi lavora a mano nemmeno: per loro la copia resta ferma per sempre, e in Impostazioni si legge la data dell'ultima copia riuscita come se fosse tutto a posto. Se poi perdono il telefono, la copia è vecchia.
- **Come si sistema**: in `mandaCopiaOnline`, `guardaCopiaOnline` e `aggiornaPiano`, quando il server risponde 401 `non_entrato` chiamare `accountScaduto()` come fa già Parla.

### 7. SERIO (con il piano gratuito di Cloudflare) — Due letture "di tutta la tabella" che girano di continuo
- **Dove**: `server/src/index.js:399` e `412` (ogni minuto, sulle sveglie), `index.js:182` (a ogni frase, la spesa di tutti), `schema.sql:67-70` e `8-20` (mancano gli indici su `sveglie.quando` e `uso.giorno`).
- **Cosa succede (piani di lettura provati, scenario D: `SCAN sveglie`, `SCAN uso`)**: ogni minuto il server legge tutte le sveglie di tutti due volte (1.440 volte al giorno). Con 100 telefoni e 30 sveglie l'uno sono circa 8,6 milioni di righe lette al giorno. A ogni frase legge tutta la tabella `uso` di sempre (cresce di una riga per persona al giorno e non si svuota mai): con 100 persone dopo 6 mesi sono 18.000 righe a frase. Il piano gratuito di D1 permette 5 milioni di righe lette al giorno: superato quel numero il database smette di rispondere fino al giorno dopo, e con lui entrare, Parla, copia online e piano. Con il piano a pagamento (25 miliardi al mese) regge senza problemi anche a 1.000 utenti. **Non so quale piano ha l'account**: va guardato.
- **Come si sistema**: due righe, `CREATE INDEX IF NOT EXISTS sveglie_quando ON sveglie (quando)` e `CREATE INDEX IF NOT EXISTS uso_giorno ON uso (giorno)`, messe in `preparaTabelle`.

### 8. SERIO a 1.000 utenti, MINORE oggi — Le sveglie: chiunque può scriverle, e ne partono al massimo 40 al minuto
- **Dove**: `server/src/index.js:366-382` (`/sveglie` non chiede di essere entrati), `index.js:401` (`slice(0, 40)`), `412` (dopo 30 minuti si buttano).
- **Cosa succede (provato)**: una richiesta senza gettone, con un indirizzo inventato che comincia per `https://fcm.googleapis.com/`, viene accettata e scrive 120 righe. Chi ne manda tante riempie la coda: partendo solo 40 sveglie al minuto, quelle vere restano indietro e dopo 30 minuti vengono buttate (niente notifica ad app chiusa). Senza nessun attacco: se 1.000 persone hanno il promemoria alle 8:00, ci vogliono 25 minuti per avvisarle tutte, e oltre le 1.200 qualcuna si perde.
- **Come si sistema**: accettare `/sveglie` anche da chi non è entrato ma con un limite per indirizzo di rete (la tabella `tentativi` c'è già), e mandare le sveglie a gruppi in parallelo invece che una alla volta.

### 9. SERIO a 1.000 utenti, MINORE oggi — Il pannello scarica tutto a ogni clic
- **Dove**: `server/pubblico/index.html:142-147` (`carica()` rifatto dopo ogni azione, sempre 4 richieste), `server/src/index.js:328-335`, `server/src/admin.js:118-124` e `75-92`.
- **Cosa succede**: `/pannello/api/dati` manda 6 mesi di `uso`, `azioni` e `tocchi` riga per riga; il pannello `tocchi` e `azioni` di quella risposta non li usa nemmeno. `admin/analisi` legge 90 giorni di `tocchi` uno per uno; `admin/panoramica` ripassa tutte le righe 90 volte e poi una volta per ogni persona. Con 100 persone attive sono qualche centinaio di migliaia di righe per ogni "Salva" (e contano nel limite di D1 del punto 7); con 1.000 sono milioni: la risposta diventa di decine di MB e il Worker va oltre tempo o memoria. Si rompe il pannello, non l'app. *Il punto di rottura esatto non l'ho misurato: è una stima dai numeri.*
- **Come si sistema**: togliere `tocchi` e `azioni` da `/pannello/api/dati`, far sommare al database (`GROUP BY`) invece che al Worker, e dopo un'azione ricaricare solo la scheda aperta.

### 10. MINORE — Pagamento segnato a fine mese: la scadenza salta in avanti di qualche giorno
- **Dove**: `server/src/admin.js:248` (`setUTCMonth`).
- **Cosa succede (provato, scenario F)**: pagamento di 1 mese segnato il 31/01/2027 → "Pro fino al 03/03/2027" invece di fine febbraio. Capita il 29, 30 e 31 di alcuni mesi. A favore del cliente.
- **Come si sistema**: se il giorno ottenuto è diverso da quello di partenza, tornare all'ultimo giorno del mese giusto.

### 11. MINORE — "Togli" un pagamento non cambia la scadenza e non lascia traccia
- **Dove**: `server/src/admin.js:257-260`.
- **Cosa succede (provato, scenario H)**: segno per sbaglio 12 mesi, tocco "Togli": il pagamento sparisce dall'elenco ma la persona resta Pro per un anno. Il pannello lo dice nella conferma, ma è facile dimenticarsi; nella Storia non resta scritto niente.
- **Come si sistema**: scrivere una riga in Storia e riportare `pro_fino` alla scadenza del pagamento precedente (o chiederlo).

### 12. MINORE — Alla prossima pubblicazione del server, per qualche secondo alcune richieste danno errore
- **Dove**: `server/src/account.js:63-69` (`preparaAccount` aggiunge la colonna nuova `disdetto` senza protezione se due richieste arrivano insieme).
- **Cosa succede (provato, scenario G)**: database già pubblicato, senza la colonna nuova; tre richieste insieme alla prima apertura → una va, due rispondono 500 ("duplicate column"). La richiesta dopo va bene. L'app regge (riprova da sola), ma una frase detta in quel momento risponde "l'assistente ha un problema".
- **Come si sistema**: `try/catch` attorno a ogni `ALTER TABLE`, come fa già `preparaTabelle` in `index.js:108`.

### 13. MINORE — Le sessioni non scadono mai
- **Dove**: `server/src/account.js:168-177` (`ultimo_uso` si scrive ma non si controlla).
- **Cosa succede**: un gettone copiato da un telefono (o un telefono venduto senza uscire) resta valido per anni, finché la persona non rientra da un altro telefono o tocca Esci.
- **Come si sistema**: rifiutare le sessioni con `ultimo_uso` più vecchio di 90 giorni (e aggiornarlo in `utenteDi`, non solo in `/account/io`).

### 14. MINORE — Password del pannello: nessun limite ai tentativi
- **Dove**: `server/src/index.js:318-322`.
- **Cosa succede**: c'è solo un'attesa di 0,4 secondi, ma le richieste in parallelo non si aspettano tra loro: si possono provare migliaia di password al minuto. Con una password lunga e a caso non è un rischio concreto; con una parola semplice sì. Chi ha la password vede email e telefoni di tutti, mette Pro, elimina account.
- **Come si sistema**: contare gli sbagli per indirizzo di rete nella tabella `tentativi` (c'è già) e fermare dopo 10 all'ora. E usare una password di almeno 20 caratteri a caso.

### 15. MINORE — Tabelle che crescono e non si svuotano mai
- **Dove**: `uso`, `tocchi`, `azioni`, `errori_app`, `storia` (una riga "È entrato" a ogni accesso), `tentativi`, `iscritti`. Solo `frasi` (60 giorni) e `sveglie` si puliscono. In più `sessioni.utente`, `utenti.google`, `storia.utente`, `pagamenti_abb.utente` non hanno indice (piani provati: `SCAN`).
- **Cosa succede**: `tocchi` cresce di circa 15-30 righe per persona al giorno: con 1.000 persone sono 5-10 milioni di righe l'anno. Il pannello guarda al massimo 6 mesi. Oggi non dà problemi; diventa lento e costoso con centinaia di utenti.
- **Come si sistema**: nella pulizia che c'è già in `/misure` cancellare anche `tocchi`, `azioni`, `errori_app` oltre i 6 mesi e `tentativi` oltre un giorno; aggiungere gli indici.

### 16. MINORE — Copia online troppo grande: il telefono non lo dice a nessuno
- **Dove**: `server/src/account.js:231` (413 `copia_grande`), `public/js/10f-copia-online.js:76-78`.
- **Cosa succede**: sopra 1,5 milioni di caratteri compressi il server rifiuta, e l'app non mostra niente: la copia smette di salire. Con i soli testi ci vogliono molti anni di lavori per arrivarci (la copia non contiene foto), quindi è lontano. *Sospetto, non verificato con dati veri.*
- **Come si sistema**: su `copia_grande` mostrare un avviso una volta ("La copia online è piena: scrivici").

### 17. MINORE — L'entrata con email e codice dipende da un interruttore solo
- **Dove**: `server/src/account.js:118-122` e `315`.
- **Cosa succede**: so che resta nel server apposta per i test, e nel codice pubblicato è spenta (risponde 503). Ma se sul server vero qualcuno mettesse `EMAIL_FINTA = 1`, il codice tornerebbe nella risposta e chiunque potrebbe entrare nell'account di chiunque conoscendo solo l'email, e scaricarne la copia. In `wrangler.toml` non c'è; i segreti messi su Cloudflare non li posso vedere.
- **Come si sistema**: accettare `EMAIL_FINTA` solo se c'è anche `PROVA = 1`, e controllare con `npx wrangler secret list` che non ci sia.

### 18. MINORE — Due "oggi" diversi tra mezzanotte e l'una (le due d'estate)
- **Dove**: `server/src/account.js:58` e `215` (giorno di Londra) contro `server/src/index.js:45` e `159` (giorno di Roma).
- **Cosa succede**: nell'ora dopo mezzanotte del giorno di scadenza, l'app dice ancora "Pro" (o "prova") mentre Parla risponde già "prova finita", o il contrario. Dura un'ora o due.
- **Come si sistema**: usare `oggi()` di `index.js` anche in `pianoPerApp` e in `disdici`.

---

## Cosa ho controllato e trovato a posto

- **Chi può fare cosa**: ogni strada che tocca dati di una persona passa da `utenteDi` (gettone). Copia online, pagamenti, piano, frasi, segnalazioni: sempre filtrati sull'utente del gettone, mai su un identificativo mandato dal telefono. Non c'è modo di leggere o cambiare i dati di un altro (a parte il caso 5, che parte dal pannello).
- **Mettersi Pro da soli**: non si può. Piano, date e blocco si cambiano solo da `/pannello/api/admin/…`, che vuole la password. `disdici`/`riattiva` toccano solo la propria disdetta e solo se c'è un Pro con scadenza. Il piano salvato sul telefono si può manomettere (toglie i limiti dei 20 clienti e del Report, che stanno sul telefono per scelta), ma Parla e i preventivi li decide il server.
- **Entrata con Google**: firma controllata con le chiavi di Google (solo RS256), destinatario = il nostro Client ID, emittente Google, scadenza, email verificata. Chiavi tenute un'ora e ricaricate se cambia la chiave. Se Google non risponde: 503 con messaggio chiaro.
- **Sessioni**: gettone di 32 byte a caso, sul database solo l'impronta; un telefono per volta; Esci e "Fallo uscire" lo annullano subito.
- **Segreti**: nessuna chiave o password nei file salvati con git. `server/.dev.vars` (password di prova del pannello) è escluso da `.gitignore` e non è tracciato. La chiave pubblica VAPID e il Client ID Google non sono segreti. La password del pannello viaggia solo in HTTPS, nell'intestazione, mai nell'indirizzo; il confronto è a tempo costante.
- **Pannello**: tutti i testi scritti dalle persone (segnalazioni, frasi, nome, attività, errori) passano da `esc()` prima di finire nella pagina: non ho trovato punti dove un testo malevolo possa eseguire codice nel pannello.
- **Richieste all'assistente**: passano solo i campi previsti, il modello sconosciuto diventa Haiku, `max_tokens` ha il tetto a 8.000, la richiesta a 200.000 caratteri, niente `stream`.
- **Tabelle e colonne**: tutte quelle usate dal codice esistono in `schema.sql` o vengono create da `preparaTabelle` / `preparaAccount` (comprese `disdetto`, `copie`, `pagamenti_abb`, `storia`, `impostazioni_admin`). Un database vecchio si aggiorna da solo alla prima richiesta (salvo il caso 12). Un database **nuovo** (per lo spostamento di account scritto nell'HANDOFF) vuole prima `schema.sql`: `uso`, `azioni`, `tentativi`, `iscritti`, `sveglie` non si creano da sole.
- **Abbonamento**: prova → finita, Pro con e senza scadenza, Pro scaduto → gratis, disdetta che non toglie niente fino alla data pagata, pagamento nuovo che toglie la disdetta, bloccato (Parla 403; copia online, segnalazioni e rientro continuano, come dice il pannello). "Elimina account" cancella utente, sessioni, copie, uso, frasi, tocchi, errori, segnalazioni, azioni, storia e pagamenti; restano solo le sveglie del telefono (non sono legate alla persona e si cancellano da sole).
- **Errori**: ogni errore del server diventa un 500 con `motivo: 'server'` in formato leggibile dall'app (provato). L'app ha il tempo massimo su Parla (30-60 s), e tutte le altre chiamate (piano, copia, misure, profilo, sveglie) sono in `try/catch` e non fermano niente: con il server giù l'app a mano funziona, il piano resta quello in memoria. Unico difetto vero: il caso 6.

## Cosa i test non coprono

Richieste in parallelo (2 e 12); elimina e rientro (1); attrezzi non dell'app nella richiesta (3); `/sveglie` da sconosciuti e più di 40 insieme (8); cambio email seguito dall'entrata di un altro account Google (5); pagamenti a fine mese (10); `togli-pagamento`; scadenza delle sessioni; tentativi sulla password del pannello; `pubblico/index.html` (nessun test: `prova-pannello.mjs` è uno strumento a mano); grandi numeri (100-1.000 utenti); il lato app del 401 (6). Il finto D1 esegue i `batch` uno alla volta e non ha i limiti veri di D1.

## Cosa NON sono riuscito a controllare

- **I prezzi dei modelli** in `server/src/index.js:24` e `public/js/05c-chiamate-assistente.js:59` (Haiku 0,10/0,50 e Sonnet 2/10 dollari per milione). Tutti i tetti in euro dipendono da questi numeri: se il listino vero è più alto, i 5 € e i 30 € "contati" sono in realtà di più. Non potevo chiamare servizi esterni: vanno confrontati con il listino di Anthropic e con la fattura del primo mese.
- **Il server pubblicato**: quali segreti ci sono davvero (`ANTHROPIC_KEY`, `PASSWORD_PANNELLO`, `VAPID_JWK`, `SALE`, e che non ci sia `EMAIL_FINTA`), quanto è lunga la password, quale piano Cloudflare ha l'account (conta per 7 e 9), e se su Anthropic c'è un limite di spesa mensile (è l'ultima rete di sicurezza per 1, 2 e 3).
- **Il comportamento vero di D1 e del Worker** (tempi, memoria, limiti): ho usato il finto database dei test. I numeri su 100 e 1.000 utenti sono conti fatti a mano sul codice.
- **Il costo reale degli attrezzi a pagamento** del punto 3: ho provato che la richiesta passa, non che Anthropic la esegua e la fatturi con questa chiave.
- Se `env.DB` è lo stesso oggetto a ogni richiesta su Cloudflare: se non lo fosse, `preparaAccount` (`account.js:62-69`) rifarebbe 8 letture a ogni chiamata. *Sospetto, non verificato.*
