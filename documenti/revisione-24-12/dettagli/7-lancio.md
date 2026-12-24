# 7 — L'app è pronta per essere data a sconosciuti?

Revisione del 24/12/2026, ramo `meno-roba` (commit `50cf40e`). Sola lettura: nessun file del progetto toccato.

**Risposta corta: non ancora.** Il codice dell'app regge (754 test passano, il controllo `tsc` passa). Quello che manca è intorno:
l'informativa e i Termini, l'entrata con Google mai provata su un telefono vero, due indirizzi che convivono male
(github.io e dimmelo.app), e l'assistenza che non ha un destinatario. Sono pochi lavori, quasi tutti piccoli.

---

## Problemi trovati

### BLOCCA

**B1. Informativa privacy e Termini non ci sono, ma i dati dei clienti salgono già sul server.**
- Dove: `public/js/10-voci-impostazioni.js:752` ("Informativa completa e termini: presto disponibili"); `index.html:556-566` (schermata Entra: nessun rimando a privacy o termini); `public/js/10f-copia-online.js:117-118,149` (la copia parte da sola appena si entra).
- Cosa succede: uno sconosciuto tocca "Continua con Google". Dopo 4 secondi la copia di tutti i suoi clienti (nomi, telefoni, indirizzi, note) sale sul server. Non ha visto nessuna informativa, non sa chi è il titolare dei dati, non ha accettato nessun Termine. La bozza (`documenti/informativa-privacy-BOZZA.md`) è fatta bene e dice il vero sul codice, ma ha ancora i buchi `[…]` e non è collegata.
- Come si sistema: consulente → informativa e Termini come pagine su dimmelo.app → una riga sotto il tasto di Google nella schermata Entra ("Entrando accetti i Termini e l'Informativa", con i due link) e il link vero in Impostazioni › Privacy.

**B2. "Entra con Google" non funziona dall'indirizzo vecchio, e il piano "Il giorno col fratello" non lo dice.**
- Dove: `HANDOFF.md:276` (Google accetta solo `https://dimmelo.app`), `HANDOFF.md:374-380` (i 6 passi), `.github/workflows/pubblica.yml` (il push pubblica anche su github.io), `public/js/05d-account.js:91` (la schermata Entra compare su qualsiasi indirizzo), `public/js/05c-chiamate-assistente.js` (all'avvio toglie il vecchio codice).
- Cosa succede: il fratello ha l'app installata da `alessandro8800.github.io`. Giorno della pubblicazione: passo 3 "apre l'app e aspetta la versione nuova", passo 4 "tocca Entra con Google". Sul suo indirizzo Google rifiuta (origine non autorizzata), il suo codice è già stato tolto: resta senza Parla. I 6 passi non dicono né di spostarlo su dimmelo.app né di aggiungere il vecchio indirizzo su Google.
- Come si sistema: scegliere una delle due e scriverla nei passi. (a) Veloce: in Google Cloud aggiungere `https://alessandro8800.github.io` alle origini autorizzate. (b) Giusta: quel giorno spostarlo su dimmelo.app (copia dei dati → installa da dimmelo.app → entra → rimetti la copia → togli l'app vecchia). Attenzione con (b): per un po' avrà **due app "Dimmelo" con la stessa icona**, e anche in "Condividi" compariranno due "Dimmelo": togliere la vecchia subito dopo aver controllato i dati.

**B3. L'entrata con Google non è mai stata provata su un telefono vero, dentro l'app installata.**
- Dove: `public/js/05d-account.js:31` (`ux_mode: 'popup'`); `HANDOFF.md:273` ("NON provato con Google vero").
- Cosa succede: sospetto, non verificato (da qui non si può). Dentro un'app installata la finestrella di Google si apre in una scheda a parte e deve "parlare" con l'app: su Android Chrome di solito va, su iPhone installato spesso no, dentro i browser di Instagram/Facebook Google la rifiuta. Se non va, lo sconosciuto non entra e Parla (il motivo per cui scarica l'app) non parte mai.
- Come si sistema: prova a mano, prima di dare il link a chiunque: Android Chrome (scheda e app installata), Samsung Internet, iPhone Safari (scheda e Home). Finché iPhone non è provato, dire ai primi dieci "solo Android con Chrome".

### SERIO

**S1. "Segnala un problema" manda su WhatsApp senza destinatario.**
- Dove: `public/js/22-segnala.js:74` (`https://wa.me/?text=…`, nessun numero).
- Cosa succede: uno sconosciuto ha un problema, tocca "Manda su WhatsApp": WhatsApp gli chiede a chi mandarlo. Non ha il numero di nessuno. Se non è entrato, la segnalazione non arriva nemmeno al server (`24-misure.js:111`). Per lui l'assistenza non esiste. In tutta l'app non c'è un'email o un numero di contatto, tranne dentro la pagina Abbonamento.
- Come si sistema: usare il numero che c'è già (`scriviAlTitolare` in `05e-piano.js:211`) e mettere una riga "Scrivici" in Impostazioni › Aiuto.

**S2. Il codice QR della pagina "scarica" porta all'indirizzo vecchio.**
- Dove: `public/qr-scarica.svg` (fatto il 10/12 e mai rifatto: un solo salvataggio nella storia; `archivio/HANDOFF-v1.md:323` dice che va rifatto se cambia indirizzo); `scarica/index.html:119`. Non l'ho decodificato: lo deduco dalla data.
- Cosa succede: uno apre `dimmelo.app/scarica` dal computer, inquadra il QR, sul telefono si apre github.io. Installa da lì: Google non lo fa entrare (vedi B2) e i suoi dati nascono sull'indirizzo sbagliato.
- Come si sistema: rifare il QR per `https://dimmelo.app/scarica/` (`npx qrcode`), e nella stessa pagina correggere il piede "Gratis · I dati restano sul tuo telefono" (riga 131: non è più tutta la verità).

**S3. L'indirizzo vecchio resta una seconda app, uguale, per sempre.**
- Dove: `.github/workflows/pubblica.yml` (ogni push pubblica su GitHub Pages); dimmelo.app è costruito a parte da Cloudflare (`HANDOFF.md:264`).
- Cosa succede: (1) chi trova il vecchio link installa un'app dove non si entra; (2) **sospetto, non verificato**: se Cloudflare costruisce da solo a ogni push, lo fa senza aspettare test e percorsi di GitHub. Quindi la regola di `CLAUDE.md` "se non passano, non pubblica" varrebbe solo per github.io: su dimmelo.app una versione rotta uscirebbe lo stesso.
- Come si sistema: dopo aver spostato il fratello, sull'indirizzo vecchio mostrare solo un avviso "Ci siamo spostati su dimmelo.app" (mai un rimbalzo automatico: IndexedDB è legato all'indirizzo). E far pubblicare dimmelo.app dallo stesso flusso di GitHub, dopo le prove (un passo `wrangler deploy` in fondo a `pubblica.yml`), spegnendo la costruzione automatica di Cloudflare. Il titolare guardi in Cloudflare com'è impostato oggi.

**S4. "Cerca aggiornamenti" senza internet spegne l'app.**
- Dove: `public/js/11c-tastiera-e-versione.js:30-37` (nessun controllo della rete).
- Cosa succede: il giardiniere è in un giardino senza campo, tocca "Cerca aggiornamenti" (o "Aggiorna app"): l'app cancella la sua copia salvata e si ricarica → pagina bianca "nessuna connessione". Non si apre più finché non torna il campo. I dati non si perdono, ma lui non lo sa.
- Come si sistema: prima riga della funzione: se `navigator.onLine === false` → avviso "Serve internet" e basta. Meglio ancora: prima provare a scaricare `sw.js`, e cancellare solo se risponde.

**S5. Le notifiche ad app chiusa possono saltare se l'orologio del telefono è indietro di pochi secondi.**
- Dove: `public/sw-notifiche.js:33` (`if (n.quando > adesso …) continue`), `server/src/index.js:399-410` (il server manda la sveglia allo scoccare del minuto e poi la cancella).
- Cosa succede: sospetto plausibile, non verificato su telefono. Notifica delle 7:00:00. Il server manda la sveglia alle 7:00:00 e qualcosa. Se il telefono in quel momento segna 6:59:58, il controllo dice "non è ancora ora" e non mostra niente; la sveglia sul server è già cancellata, quindi non riprova. In più Chrome, se una sveglia non mostra niente, mette lui un avviso "Questo sito è stato aggiornato in background". Lo stesso avviso strano esce se un lavoro è stato cancellato senza internet (il server ha ancora l'ora vecchia).
- Come si sistema: nel service worker accettare anche le notifiche dei prossimi 90 secondi (`n.quando > adesso + 90000`).

**S6. HANDOFF dice due cose opposte su store e pagamenti.**
- Dove: `HANDOFF.md:30-134` ("Il piano verso il Play Store", punto 5: "Abbonamento: il Play Store li fa; consiglio partire col suo sistema") contro `HANDOFF.md:231` ("la strada non è lo store"), `:248` e `:313` ("Stripe, non Google Play").
- Cosa succede: chi apre il progetto dopo legge il piano Play Store in cima e riparte da lì. Sono vecchie anche: riga 10 (`main = 43162f8`), righe 155-156 e 189 (codice dell'assistente e `anthropic_key`, che non ci sono più), righe 116 e 121 (nome da decidere).
- Come si sistema: riscrivere quella sezione come "Piano di lancio" con l'ordine vero (riga 248) e togliere i pezzi superati.

### MINORE

- **M1. La versione nuova ricarica l'app mentre la si usa.** `index.html:22`. Dopo una pubblicazione, 10-30 secondi dopo l'apertura la pagina si ricarica da sola. Il nuovo lavoro scritto a mano si ritrova (bozza salvata a ogni tasto, `03-foglio-lavoro.js:81`); una frase che si sta dettando o un preventivo in preparazione si perdono. Sistemare: ricaricare solo se non c'è niente aperto, altrimenti quando l'app va in secondo piano.
- **M2. Nome vecchio nelle istruzioni delle notifiche.** `public/js/13-notifiche.js:387`: "App → Lavori e Pagamenti (o Chrome)". Oggi l'app si chiama Dimmelo.
- **M3. Il tasto Indietro non conosce la schermata Entra.** `public/js/11-gesti-e-animazioni.js:9` (`SEL_SOPRA` non ha `#entra`). Da Impostazioni → "Entra con Google" → Indietro: si chiude Impostazioni sotto, Entra resta. Alla prima apertura, Indietro esce dall'app. Sistemare: aggiungere `#entra:not([hidden])` e far valere Indietro come "Prima la provo / Non ora".
- **M4. Su Samsung Internet l'avviso "Apri con Chrome" finisce sotto la schermata Entra.** `public/js/14-guida.js:484` (parte subito) e `08-ultime-regole.css:738` (Entra sta sopra tutto). La persona entra con Google nel browser sbagliato e solo dopo legge "Apri con Chrome", dove deve rientrare. Sistemare: l'avviso di Chrome prima di Entra.
- **M5. Le notifiche si fermano dopo 7 giorni senza aprire l'app.** `public/js/13-notifiche.js:301` (`GIORNI_SVEGLIE = 7`). A gennaio un giardiniere può non aprirla per due settimane: niente più notifiche, nemmeno quella del 1° del mese, senza che nessuno glielo dica. La schermata promette "anche ad app chiusa… all'ora giusta" (`:390`). Sistemare: dirlo nella nota, o allungare.
- **M6. "Elimina account" lascia sul server l'iscrizione alle notifiche.** `server/src/account.js:263-268` non tocca `iscritti` e `sveglie` (indirizzo push + numero del telefono). Poca cosa, ma l'informativa dice "toglie tutto": o si cancella, o si scrive.
- **M7. L'app resta aperta in memoria e non cerca la versione nuova.** Non c'è nessun `registration.update()`: chi non chiude mai l'app la aggiorna solo quando Android la riavvia. Sistemare: una chiamata quando l'app torna in primo piano, al massimo una volta l'ora.
- **M8. Commento falso nel codice.** `public/js/00-registro-errori.js:3-4` dice "niente parte da solo"; invece per chi è entrato gli errori partono da soli (`24-misure.js:96`). A schermo è detto giusto (Privacy › I conteggi). Solo il commento.
- **M9. Contatto delle notifiche col vecchio indirizzo.** `server/src/index.js:392` (`VAPID_CONTATTO` di riserva = github.io). Mettere un'email vera.

---

## Controllato e trovato a posto

- **Aggiornamento**: `autoUpdate` + `skipWaiting` + `clientsClaim` + ricarica al cambio (`index.html:20-22`). I file `public/js/*.js` non cambiano nome, ma il service worker li tiene con un'impronta per file (`dist/sw.js`): se uno cambia viene riscaricato, e la versione nuova si installa tutta o niente. Niente telefoni bloccati a metà.
- **Senza internet**: caratteri, Dexie, PDF e tutte le pagine sono nella memoria dell'app (89 file, 3,4 MB). Niente Google Fonts né CDN. Funziona offline dalla seconda apertura (la prima serve per scaricarla: è normale).
- **Manifest**: nome, colori, `start_url` e `scope` relativi (vanno bene su tutti e due gli indirizzi), icone 64/192/512 + maskable, verticale, italiano.
- **Cosa finisce online** (`dist/`): l'app, `scarica/`, `prima-versione/`, `prove/prima-pagina.html` (solo il vecchio link), `demo-dati.json` (nomi finti). **Non** ci vanno `documenti/`, `HANDOFF.md`, `server/`, il resto di `prove/`.
- **Segreti**: in git nessuna chiave. `server/.dev.vars` è ignorato. Client ID di Google e chiave pubblica delle notifiche non sono segreti.
- **Server visto dall'app**: firma di Google controllata bene (`aud`, `iss`, scadenza, email verificata: `server/src/account.js:160-163`); le sveglie accettano solo i servizi push veri (`index.js:361`); le frasi tenute 60 giorni si cancellano davvero (`index.js:287-288`).
- **Privacy a schermo contro il codice**: quello che dice Impostazioni › Privacy corrisponde. Chi non è entrato non manda conteggi né profilo (`24-misure.js:93,165`). La bozza dell'informativa corrisponde al codice, salvo M6.
- **Dati protetti**: l'app chiede al telefono di non cancellarli (`navigator.storage.persist`, `00-archivio.js:43`, `09b:239`).
- **Guardie per i telefoni**: microfono che manca → "scrivi invece di parlare"; rubrica che manca → "Apri con Chrome" o file contatti; vibrazione e condivisione file controllate prima dell'uso; tastiera che copre i campi gestita (`11c`); notifiche su iPhone spiegate.
- **Primo minuto**: logo (1,25 s) → Entra (Google, oppure "Prima la provo") → visita guidata di 5 passi (c'è "Salta") → "Raccontami di te" (c'è "Salta") → calendario. Minimo 3 tocchi prima di poter segnare. No a Google: l'app funziona a mano, Parla riapre Entra. Senza internet: "Per entrare serve internet", si può provare lo stesso. Chiusa a metà: Entra e guida ripartono alla prossima apertura.
- `npm test`: 754 test su 52 file, tutti passati. `tsc --noEmit`: passa.

## Cosa NON ho potuto controllare

- Niente che richieda internet o un telefono: dimmelo.app com'è servito davvero, se `www.dimmelo.app` risponde (e come), come Cloudflare costruisce, se il repository GitHub è pubblico.
- `npm run build` e `npm run percorsi` (scrivono dentro il progetto / servono strumenti che non dovevo avviare). `dist/` è del 24/12 alle 16:58: più vecchia degli ultimi salvataggi.
- Il QR: non decodificato (dedotto dalla storia del file).
- Voce, Google, notifiche, PDF, condivisione su telefoni veri.
- Il server non è pubblicato: account, copia online, piani, abbonamento sono stati provati solo sul computer.

---

## Il piano verso il Play Store: cosa manca davvero

Il piano scritto in HANDOFF è superato dalle scelte del 24/12 (web + Stripe). Se un giorno si vorrà lo store, mancano:
1. Il guscio Android (TWA) e il file `/.well-known/assetlinks.json` su dimmelo.app (oggi non c'è).
2. Account sviluppatore Google Play (persona o azienda) e la prova chiusa con 12 persone per 14 giorni.
3. Informativa privacy a un indirizzo pubblico, modulo "Sicurezza dei dati", e una pagina web per chiedere la cancellazione dell'account anche senza app.
4. **Da verificare sulle regole di Google Play di oggi**: se un abbonamento venduto dentro un'app dello store può passare da Stripe o WhatsApp, o deve usare il sistema di Google. Da questo dipende la scelta "Stripe, non Google Play".
5. Scheda dello store: testi, foto, icona grande, questionario sui contenuti.

Consiglio: lasciare lo store fuori dal lancio coi dieci giardinieri. Non serve, e porta via settimane.

---

## LISTA DI LANCIO (10 giardinieri sconosciuti)

### Da fare PRIMA (nel codice)
1. Riga con i link a Termini e Informativa nella schermata Entra, e link vero in Impostazioni › Privacy (B1; aspetta i testi del consulente).
2. Scrivere nei passi del "giorno col fratello" come entra lui: origine in più su Google oppure spostamento su dimmelo.app (B2).
3. "Segnala un problema" col numero del titolare, e una riga "Scrivici" in Aiuto (S1).
4. Rifare il QR e il piede della pagina scarica (S2).
5. "Cerca aggiornamenti": niente cancellazione senza internet (S4).
6. Service worker: 90 secondi di tolleranza sulle notifiche (S5).
7. Avviso "ci siamo spostati" sull'indirizzo vecchio, dopo lo spostamento del fratello; dimmelo.app pubblicato solo dopo le prove (S3).
8. Nome vecchio nelle notifiche (M2).
9. Pubblicare server e app, poi rifare a mano il giro vero su dimmelo.app: entra, una frase, un preventivo, copia online, ripristino su un secondo telefono, Abbonamento, disdetta, Elimina account.

### Da provare PRIMA su telefoni veri
- Android + Chrome, app installata: Google, microfono, notifiche ad app chiusa (anche il giorno dopo), PDF, condivisione della copia, tasto Indietro.
- Un Samsung col suo browser: cosa vede chi apre il link da WhatsApp.
- Un iPhone: se Google, voce o notifiche non vanno, togliere iPhone dalla pagina scarica per ora, o scriverlo.
- Aggiornamento: pubblicare una piccola modifica e guardare che il telefono la prenda da solo.

### Deve farlo il titolare di persona
- **Consulente privacy**: i 12 punti in fondo alla bozza. I più urgenti: chi è il titolare del trattamento, l'accordo sui dati dei clienti dei giardinieri, Anthropic e Cloudflare fuori dall'Europa, copia non cifrata, quanto si tengono i dati.
- **Commercialista** (solo domande, le risposte le dà lui): con che forma incasso (partita IVA, codice attività per vendere software in abbonamento); come si fattura a un giardiniere con partita IVA e a uno senza; IVA sul prezzo mostrato (inclusa o esclusa); come documentare un incasso arrivato via WhatsApp/bonifico prima di Stripe; cosa cambia con Stripe; recesso e rimborsi da scrivere nei Termini; quali dati miei devono comparire sul sito (nome, indirizzo, partita IVA); per quanti anni tenere i pagamenti (oggi "Elimina account" li cancella).
- **Marchio**: controllo del nome "Dimmelo" (HANDOFF lo segna ancora da fare).
- **Google Cloud**: schermata di consenso "in produzione" (non "in prova", altrimenti entrano solo gli indirizzi in elenco), nome e logo giusti, link a privacy e termini, origini autorizzate (dimmelo.app; github.io solo se si sceglie la strada veloce di B2).
- **Cloudflare**: `www.dimmelo.app` deve rimbalzare su `dimmelo.app` (mai due indirizzi che servono l'app); guardare come viene costruito il sito a ogni push; spostare il server sull'account del dominio (HANDOFF:271) **prima** dei dieci, perché dopo vorrebbe dire spostare anche i loro dati; segreti del server; un tetto di spesa.
- **Anthropic**: limite di spesa mensile sulla chiave.
- **GitHub**: controllare se il repository è pubblico. Se lo è, chiunque legge HANDOFF, il codice del server e la bozza dell'informativa: decidere se va bene.
- **Un contatto vero**: un'email di assistenza (serve anche nell'informativa) e decidere se il numero WhatsApp personale va bene come numero dell'app.
- **Prezzo** di Pro (mese e anno) messo nel pannello prima che qualcuno apra la pagina "Passa a Pro".

### Può aspettare
- Stripe (per dieci persone WhatsApp basta).
- Play Store, guscio Android, pubblicità.
- Ricarica "gentile" dopo un aggiornamento (M1), Indietro su Entra (M3), ordine Chrome/Entra su Samsung (M4), notifiche oltre 7 giorni (M5), M6-M9.
- Pagina di presentazione (utile, ma coi dieci si parla a voce).
- Pulizia di HANDOFF (S6): da fare presto, ma non ferma il lancio.
