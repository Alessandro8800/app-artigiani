# Revisione generale di Dimmelo — 24 dicembre 2026

> **CHIUSO il 28/12/2026.** Questo rapporto non si aggiorna più. Tutto quello che restava aperto è in `HANDOFF.md`, alla voce "Da fare".
> Resta qui per consultare i dettagli (dove sta ogni difetto nel codice).


Sette controlli fatti in parallelo, **senza cambiare niente nell'app**. I punti più gravi sono stati riletti nel codice uno per uno: sono veri.
I rapporti completi, con file e riga di ogni problema, sono nella cartella `dettagli/`.

## A che punto siamo (aggiornato il 28/12)

- **Chiusi nel codice** (salvati con git, non ancora pubblicati): **A2** velocità, **A6** preventivi di chi paga (100 al mese), **A9** i quattro sbagli nei soldi, **A3** prova gratis una volta sola, **A5** copia online, **A10** tasti e istruzioni (QR rifatto), **A4** spesa oltre il tetto; di B: gli indici del database e l’email cambiata dal pannello.
- **A1, il fratello: pronto nel codice, da fare col telefono in mano.** Sull’indirizzo vecchio l’app ora dice "Ci siamo spostati su dimmelo.app", fa entrare con Google, manda la copia online e porta a dimmelo.app, dove i dati si ritrovano. I passi, uno per uno, sono in `HANDOFF.md` ("Il trasloco del fratello"). Prima serve una cosa del titolare: aggiungere `https://alessandro8800.github.io` alle origini del client Google. Non provato su un telefono vero.
- **HANDOFF riscritto** (da 394 a 230 righe, solo cose vere; quello di prima è in `archivio/HANDOFF-fino-al-28-12.md`), `CLAUDE.md` e `MAPPA.md` corretti.
- **I sei punti aperti di B: chiusi il 28/12 sera** (test in `tests/revisione-b.test.js`). **Prossimo**: pubblicare e traslocare il fratello, poi Stripe.
- **Parole, scelte dal titolare il 28/12**: "Lavori da segnare", "Ti devono", "Chi deve pagare", "Mostra altri N" / "Mostra tutti", "Eliminato/a" (mai "Tolto"). Portate in tutta l’app e nella guida.
- **Da fare prima di pubblicare**: creare davvero l’email `infodimmelo@gmail.com` (è quella di "Segnala un problema": se non esiste, le segnalazioni non arrivano a nessuno).
- **Del titolare**: A7 privacy (la sta già facendo), A8 prova sui telefoni veri. Il limite di spesa sul conto Anthropic c’è già.

## La risposta in breve

- **Per tuo fratello e pochi conoscenti: sì, è pronta.** Va solo riscritta la lista dei passi di quel giorno (punto A1).
- **Per dieci giardinieri sconosciuti: non ancora.** Il cuore regge, ma ci sono circa quindici cose da chiudere prima. Nessuna è enorme: sono lavori da ore, non da settimane. In più ci sono cose che puoi fare solo tu (consulente, Google, Cloudflare).

## Cosa è risultato a posto

- **I conti sono giusti.** Quanto deve un cliente, acconti, totali del mese e dell'anno: provati con centinaia di conti a caso e con due semestri simulati giorno per giorno (oltre 2.000 lavori e 1.600 pagamenti). Zero differenze.
- **Il tempo non rompe niente**: capodanno, 29 febbraio, cambio dell'ora, primo del mese, prova che finisce, Pro che scade.
- **Il salvataggio di tutti i giorni regge.** Chi aggiorna l'app non perde dati.
- **Il server è chiuso bene**: nessuno vede i dati di un altro, nessuno si mette Pro da solo, nessun segreto nel codice.
- **Le schermate tengono**: niente esce dai bordi (anche su telefoni piccoli e col testo grande), tema chiaro e scuro leggibili, un lavoro nuovo in 3 tocchi.
- **Il codice è pulito**: 754 test passano, nessun resto dei codici, la guida corrisponde all'app.

---

## A. Da chiudere PRIMA di dare l'app a sconosciuti

### A1. Tuo fratello ha l'app all'indirizzo vecchio
L'app esiste a due indirizzi: `dimmelo.app` (nuovo) e quello che finisce con `github.io` (vecchio). Lui l'ha installata dal vecchio, e **i suoi dati stanno lì**. Google lascia entrare solo dal nuovo. Con la lista di passi di oggi resterebbe senza Parla, oppure con due app "Dimmelo": una con i dati e una vuota.
**Si sistema** riscrivendo i passi: copia dei dati su file → installa da `dimmelo.app` → rimetti la copia → entra con Google → togli l'app vecchia.

### A2. L'app rallenta col passare dei mesi — ✅ CHIUSO il 28/12
È il problema più importante trovato dalla simulazione. Su un telefono medio: dopo 6 mesi ogni tocco aspetta 1,4 secondi e i Conti si aprono in 3; dopo un anno 3,5 e 9 secondi; dopo tre anni non si usa più.
La causa è **una riga sola** (per ogni pagamento ricerca tra tutti i lavori). Provata la correzione: a 6 mesi si torna a 0,4 secondi, con gli stessi identici risultati.

### A3. Prova gratis infinita — ✅ CHIUSO il 28/12 (vale dopo aver pubblicato il server)
Chi finisce la prova può toccare "Elimina account", rientrare con lo stesso Google e avere altri 30 giorni. Così si azzera anche il suo tetto di spesa.
**Fatto**: all’eliminazione resta solo un’impronta (niente email, niente nome) con la fine della prova e l’eventuale Pro pagato; la spesa del mese resta contata. Al rientro si riusa e si cancella. **Da dire al consulente privacy**: dopo "Elimina account" resta questa impronta, per non regalare prove infinite.

### A4. Qualcuno può farti spendere più del tetto — ✅ CHIUSO il 28/12 (vale dopo aver pubblicato il server)
Tre porte aperte sul server: richieste mandate tutte insieme passano prima che il conto si aggiorni; alcuni strumenti a pagamento di Anthropic passano senza essere contati; il tetto di 30 € è unico per tutti, quindi sei persone in prova possono spegnere Parla anche a chi paga.
**Fatto**: la chiamata si segna prima di farla (30 richieste insieme con tetto 3: ne passano 3); passano solo gli attrezzi dell’app; chi prova ha tetti suoi: **2 € a testa** e **10 € tutte le prove insieme** al mese (`TETTO_PERSONA_PROVA_EURO` e `TETTO_PROVE_EURO` in `server/wrangler.toml`). Chi paga resta a 5 € a testa e non viene più fermato dalle prove. **Tu**: metti un limite di spesa mensile anche dentro il conto Anthropic, come rete di sicurezza.

### A5. La copia online può fare danni in tre casi — ✅ CHIUSO il 28/12 (vale dopo aver pubblicato server e app)
- Un telefono nuovo può coprire la copia online con una **vuota** senza chiedere, se sul vecchio c'erano solo clienti di rubrica, note, preventivi o spese (il conteggio guarda solo i lavori).
- Alla domanda "Quali dati tengo?", scegliendo "quelli di questo telefono" l'app dice che l'altra copia resta: **non è vero**, sparisce al salvataggio dopo.
- Se la copia è troppo grossa (basta un **logo fatto da una foto**) o la sessione è scaduta, la copia online **si ferma in silenzio**: l'utente crede di essere al sicuro e non lo è.
**Fatto**:
- si conta tutto (clienti di rubrica, "mi deve da prima", note, preventivi, spese); un telefono vuoto non copre mai una copia, nemmeno con "forza", e lo rifiuta anche il server;
- scegliendo "quelli di questo telefono" la copia dell’altro resta sul server **30 giorni** e si riprende da Impostazioni › Assistente vocale › "Riprendi i dati dell’altro telefono";
- online non sale più la foto grande del logo e il Profilo non è ripetuto (con un logo da foto: da 506.000 a 5.000 caratteri nella prova);
- quando la copia non sale si legge "Copia online: ferma dal…" col motivo, e compare un avviso (subito se è troppo grande, dopo due giorni negli altri casi);
- se il server non riconosce più il telefono, l’app lo dice subito e chiede di rientrare;
- un ripristino che non riesce (telefono pieno, o telefono che non salva) lo dice e non cambia niente; l’app continua a salvare.

### A6. Una promessa non vera a chi paga — ✅ CHIUSO il 28/12 (vale dopo aver pubblicato il server)
L'app dice "preventivi completi, quanti ne vuoi". Il server ne lascia fare circa **5 al mese** anche a un Pro, per un tetto vecchio rimasto a 10 chiamate.
**Deciso dal titolare: 100 al mese.** Sul server il tetto è 200 chiamate (ogni preventivo completo sono due: la domanda e la stima). App e guida dicono "fino a 100 al mese". A chi non è entrato l’app non promette più le 2 stime.
Stessa cosa in piccolo: a chi non è entrato l'app promette "2 stime veloci al mese", ma senza entrare sono zero.

### A7. Privacy e Termini
La schermata "Entra" non ha nessun rimando a privacy e Termini, ma i dati dei clienti salgono al server 4 secondi dopo l'entrata. Nella pagina Privacy c'è ancora "presto disponibili".
**Tu**: la bozza va al consulente (è in `documenti/informativa-privacy-BOZZA.md`). **Io**: poi metto i due rimandi sotto il tasto di Google.

### A8. Entrare con Google non è mai stato provato su un telefono vero
Dentro l'app installata la finestrella di Google potrebbe non aprirsi, soprattutto su iPhone e aprendo il link da Instagram o Facebook. Va provato a mano su: Android con Chrome, un Samsung col suo browser, un iPhone.

### A9. Quattro sbagli nei soldi, ai bordi — ✅ CHIUSO il 28/12
- Un preventivo **con IVA** accettato a voce diventa un lavoro **senza IVA** (1.220 € → 1.000 €).
- Nella riga del preventivo, "1.200" viene letto **1,20 €**.
- Regime **ordinario**: a inizio anno dice "tasse circa 0 €". Il forfettario è giusto.
- Piano del mese: alcuni numeri arrivano all'assistente col nome sbagliato (per esempio "incassato" che in realtà sono i lavori fatti).

### A10. Tasti e istruzioni — ✅ CHIUSO il 28/12
- "Segnala un problema" apre WhatsApp **senza destinatario**: chi non è entrato non raggiunge nessuno.
- Il **QR** della pagina "scarica" porta ancora all'indirizzo vecchio.
- "Cerca aggiornamenti" **senza internet** lascia la pagina bianca finché non torna il campo (i dati restano).
- Il tasto **Indietro** di Android non chiude la schermata "Entra".
- In due istruzioni c'è il **vecchio nome** dell'app ("Lavori e Pagamenti").
- I tasti "Annulla" nel messaggio in basso sono **troppo bassi** per un dito.
**Fatto**: "Segnala un problema" apre WhatsApp sul numero dell’assistenza; "Cerca aggiornamenti" senza internet dice "serve internet" e non tocca niente; Indietro chiude "Entra"; "Dimmelo" nelle due istruzioni; tasti dell’avviso alti 48. **QR**: rifatto per `https://dimmelo.app/scarica/`. "Segnala un problema" ora manda un’email all’assistenza (`EMAIL_ASSISTENZA` in `public/js/05e-piano.js`), non più WhatsApp.

---

## B. Da sistemare presto, ma non fermano la partenza

- ✅ (28/12) **Aggiungere una seconda serie a un cliente cancella la prima**: metti la potatura mensile e spariscono i tagli erba futuri, senza avviso.
- ✅ (28/12) **Eliminare un cliente cambia i conti dei mesi già chiusi** (ricavi e tasse stimate scendono). **Scelta del titolare (28/12)**: i soldi già presi restano nei Conti (i lavori pagati restano nei dati col segno `eliminato` e il nome "Cliente eliminato #1", poi #2, #3…, e non si possono più aprire né cambiare); chi ha pagato tutto si elimina senza domande; se deve ancora dei soldi l'app lo ricorda e chiede.
- ✅ (28/12) **Modificare un preventivo gli cambia la data**, e col piano gratis consuma uno dei 2 del mese.
- ✅ (28/12) **Due costi fissi detti nella stessa frase** prendono lo stesso numero: "Pagata" su uno sposta la scadenza dell'altro.
- ✅ (28/12) **Report con pochi dati**: chi ha appena iniziato vede "le spese sono il 1100%".
- ✅ (28/12) **Email cambiata dal pannello**: chi entra con il Google di quella email prende l'account dell'altro. Il pannello dice che è senza rischi: non è vero.
- ✅ (28/12, non provato su un telefono) **Notifiche ad app chiusa**: possono saltare se l'orologio del telefono è indietro di pochi secondi.
- ✅ (28/12) **Il server con molti utenti**: mancano due "indici" nel database. Con circa 100 utenti e il piano gratuito di Cloudflare il database può fermarsi per un giorno. Da sistemare prima di crescere.
- ✅ (28/12) **Striscia rossa "non riesco a salvare"**: in un caso raro (memoria quasi piena) sparisce anche se i lavori non sono stati salvati.

## C. Minori (circa 40, nei dettagli)
Parole diverse per la stessa cosa, scritte piccole, ore del cronometro che coprono quelle scritte a mano, "ogni mese" dal giorno 31, righe da allineare, e simili. Nessuna fa perdere dati o soldi.

## E. Controllo di tutti i documenti (28/12 sera): cosa resta aperto davvero

Riletti: il report del 21/12, il vecchio piano in HANDOFF, questo rapporto e i titoli di tutti i dettagli. Il report del 21/12 è quasi tutto fatto
(dati al sicuro, account, copia online, nome, dominio, tocco a 48, parole, velocità). Qui sotto **solo quello che non è stato fatto**, da nessuna parte.

**Prima degli sconosciuti (piccole, nel codice):**
- Sotto il tasto di Google mancano i rimandi a privacy e Termini; in Impostazioni › Privacy c'è ancora "presto disponibili" (aspetta il consulente, A7).
- "Elimina account" e notifiche (`7-lancio` M6): **non si cancella, lo dice l'informativa.** Le sveglie non sono legate all'account (servono anche a chi non è entrato): sul server c'è solo l'indirizzo push e le ore. Si tolgono spegnendo le notifiche. Da scrivere nella bozza privacy.
- ✅ (28/12 sera) Le notifiche non si fermano più dopo 7 giorni: il telefono le prepara per **3 mesi** (`GIORNI_SVEGLIE = 90`, server 93 giorni e 600 ore; il server tocca solo le ore cambiate). Oltre i 3 mesi senza aprire l'app si fermano: per andare oltre il server dovrebbe conoscere i lavori. Scelta del titolare: "non voglio che si fermino mai".
- ✅ (28/12 sera) L'app lasciata aperta cerca la versione nuova quando torna davanti, al massimo una volta l'ora (`index.html`). Resta: la versione nuova ricarica la pagina mentre la usi (M1). Scelta del titolare: aggiornare di sottofondo, senza avvisi; un avviso "Novità" solo per le funzioni nuove, più avanti.
- ✅ (28/12 sera, non provato su un Samsung) L'avviso "Apri con Chrome" sta sopra la schermata Entra.
- Dopo il trasloco del fratello: spegnere l'indirizzo vecchio (github.io), se no resta una seconda app per sempre (`7-lancio` S3).

**Server, prima di crescere (oggi non pesano):**
- La password del pannello non ha un limite ai tentativi (`4-server` 14); le sessioni non scadono mai (13).
- Tabelle che crescono e non si svuotano (15): dopo quanto scadono i dati lo decide il titolare col consulente.
- Le sveglie delle notifiche: chiunque può scriverle, e ne partono al massimo 40 al minuto (8). Il pannello scarica tutto a ogni clic (9).
- Pagamento segnato a fine mese: la scadenza salta di qualche giorno (10); togliere un pagamento non cambia la scadenza (11).

**Conti e dati, casi rari (`1-calcoli` M1-M11, `2-dati` M3 M5 M7, `3-sei-mesi` 7-11):**
- Ore scritte a mano e poi cronometro: quelle a mano spariscono; corrette dopo, nei Conti due numeri diversi.
- "Ogni mese" dal giorno 31: un mese resta vuoto e un altro ne ha due.
- "Paga a dicembre" anche quando i mesi scelti sono altri; nel Piano del mese gli acconti contano due volte in "Entra".
- La notifica di fine mese dice "spese" senza i costi dei lavori.
- Lo stesso cliente scritto con maiuscole diverse può nascere doppio (a voce).
- Il numero di un lavoro eliminato può essere riusato dopo aver riaperto l'app.
- Orologio del telefono portato indietro: la prova finita torna attiva sul telefono (il server ferma comunque Parla).
- Lo storico delle Conferme non ha un tetto.

**Schermate (`5-schermate` M1-M10):** "Segna fatto" manca nel foglio del lavoro e in quello del giorno; titolo del foglio tagliato col testo Grande;
righe non allineate nella scheda cliente; alcune scritte piccole; qualche difetto a 320 di larghezza.

**Dal report del 21/12, mai fatto (scelte, non difetti):** "Elimina · tieni premuto" non si può fare col lettore di schermo; tema chiaro con alcuni colori fissi;
effetti pesanti da provare su un telefono economico; peso dell'app (prima versione e dati di prova ancora online, codice non compresso);
stili a strati; un numero di versione dentro i dati.

**Test che mancano (`6-resti`, in fondo):** entrare con Google dal telefono, Ricomincia da zero, PDF del preventivo, salvare un lavoro dal foglio, il tasto Elimina account, `sw-notifiche.js`.

**Documenti:** il report del 21/12, la ricerca del nome e la gara degli assistenti sono in `archivio/`. In `design/` tre file di novembre
(`audit.md`, `states.md`, `NUOVO-LOOK.md`) descrivono il look vecchio: non servono più, ma non danno fastidio. La bozza della privacy va aggiornata
prima di darla al consulente: l'impronta dopo "Elimina account", il "Cliente eliminato" (resta senza nome né telefono), l'email di assistenza.

## D. HANDOFF e documenti (✅ riscritti il 28/12)
HANDOFF.md ha **almeno 25 frasi non più vere**: parla ancora di codici, di Play Store, di "Parla risponde a voce", di pagine tolte. CLAUDE.md dice ancora "nessun server". In MAPPA.md mancano quattro file. Per l'app non cambia niente, ma chi legge dopo viene portato fuori strada. **Va riscritto**, con la tabella che c'è in `dettagli/6-resti.md`.

**Davvero ancora da fare** (tolto il vecchio): pubblicare server e app; provare Google, copia online e tutto il resto su telefono vero; Stripe; privacy e Termini dal consulente; decidere dopo quanto scadono i dati; prezzo definitivo di Pro; decidere se Play Store e i 12 tester esistono ancora.

---

## Cosa puoi fare solo tu

1. **Consulente privacy** (i 12 punti in fondo alla bozza) e **commercialista** (come incassare abbonamenti: l'elenco delle domande è in `dettagli/7-lancio.md`).
2. **Google Cloud**: mettere il consenso "in produzione" e controllare gli indirizzi ammessi.
3. **Cloudflare**: far rimbalzare `www.dimmelo.app` su `dimmelo.app`; capire se il sito si aggiorna da solo a ogni push senza aspettare i test; spostare il server sull'account del dominio.
4. **Anthropic**: un limite di spesa mensile sul conto.
5. **Decidere**: quanti preventivi al mese per un Pro (A6); il prezzo definitivo; se il Play Store è ancora nel piano.
6. **Marchio** "Dimmelo" e un'email di assistenza.
7. Controllare se il progetto su GitHub è pubblico o privato.

## Cosa NON è stato possibile controllare

Telefono vero, server pubblicato, entrata con Google vera, microfono e risposte dell'assistente, WhatsApp e PDF veri, notifiche reali. La simulazione ha usato un computer rallentato 4 volte, non un telefono. Queste cose si provano il giorno con tuo fratello.

## L'ordine che propongo

1. **Un blocco "velocità e soldi"**: A2, A9 e i punti di B sui conti. Sono nel cuore dell'app e hanno già le prove pronte.
2. **Un blocco "server"**: A3, A4, A6 e gli indici.
3. **Un blocco "copia online"**: A5.
4. **Un blocco "tasti e parole"**: A10, il Report con pochi dati, le parole doppie.
5. **Riscrivere HANDOFF**, con dentro i passi giusti per tuo fratello (A1).
6. Poi **Stripe**, e il giorno con tuo fratello per le prove sul telefono vero (A8).
