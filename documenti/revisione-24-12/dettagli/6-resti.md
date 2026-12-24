# Revisione 6 — Pezzi lasciati in giro (codice e documenti)

Data: 24/12/2026. Ramo `meno-roba` (ultimo salvataggio `50cf40e`), 50 salvataggi più avanti di `main`.
Sola lettura: non ho cambiato niente nel progetto. I miei script sono in `revisione/resti/`.

## In breve

- **Nessun problema che BLOCCA** nella mia parte.
- **4 problemi SERI** (2 sono promesse scritte nell'app che non sono vere, 2 sono nei documenti).
- Il codice è **pulito**: niente nomi doppi tra i file, niente `console.log`, niente `TODO`, niente resti dei codici o della chiave. Una sola costante inutile.
- La guida dentro l'app è **quasi tutta aggiornata** (Abbonamento, Ricomincia da zero in fondo, niente codici, stima veloce, Privacy ci sono). Trovati 3 punti sbagliati.
- **HANDOFF.md è il vero disordine**: almeno 25 frasi vecchie, alcune che oggi farebbero sbagliare chi lo legge.
- `npm test`: **754 test, tutti passati** (52 file). HANDOFF dice ancora 623.

---

## Problemi SERI

### S1 — "Preventivi completi, quanti ne vuoi" non è vero: il server ne lascia passare 10 chiamate al mese anche a chi paga
- **Gravità**: SERIO
- **Dove**: `server/src/index.js:178` (`if (p.n >= preventiviMese) → limite_preventivi`), `server/wrangler.toml` (`PREVENTIVI_MESE = "10"`); la promessa è in `public/js/05e-piano.js:174` (`PRO_DENTRO`), `05e-piano.js:146` e `:220`, e nella guida `public/js/16-manuale-1.js:58`.
- **Cosa succede**: il server conta 1 "preventivo" per ogni chiamata a Sonnet (`index.js:204`). Un preventivo completo con la domanda in mezzo sono 2 chiamate; il Piano del mese è 1. Un cliente Pro che fa il Piano del mese + 5 preventivi con la domanda, al sesto vede "i preventivi di questo mese sono finiti". Ha pagato per "quanti ne vuoi".
- **In più la guida si contraddice**: `16-manuale-1.js:51` dice "10 preventivi al mese", `16-manuale-1.js:58` dice "quanti ne vuoi".
- **Come si sistema**: decidere il numero vero per Pro (alzare `PREVENTIVI_MESE`, o non contarlo per chi è Pro: resta comunque il tetto di 5 € a persona) e scrivere lo stesso numero nella pagina Pro e nella guida. HANDOFF riga 26 lo aveva già tra le cose "da decidere quando serve": serve adesso.

### S2 — Chi non è entrato NON può fare "2 stime veloci al mese", ma l'app glielo dice
- **Gravità**: SERIO (piccolo da sistemare, ma è una promessa falsa sulla prima cosa che legge un utente nuovo)
- **Dove**: `public/js/05e-piano.js:231` (Abbonamento da non entrato: "Stai usando l'app gratis, senza account: l'app a mano, fino a 20 clienti e 2 stime veloci al mese"), `05e-piano.js:146-147` ("Senza entrare hai 2 stime veloci al mese"), guida `16-manuale-1.js:59` ("Chi usa l'app senza entrare ha gli stessi limiti del gratis").
- **Cosa succede**: tocco "Prima la provo", apro Impostazioni › Abbonamento, leggo "2 stime veloci al mese", vado in Preventivi e scrivo il lavoro → `generaPreventivo` (`11b-preventivi.js:78`) apre la schermata Entra ("Per i preventivi scritti da soli, entra"). Senza account le stime sono zero (il server vuole il gettone).
- **Come si sistema**: per chi è "fuori" togliere le stime veloci dalla frase (resta "l'app a mano, fino a 20 clienti") e correggere la riga della guida.

### S3 — "Il giorno col fratello" (HANDOFF 374-380): nella lista manca il passaggio a dimmelo.app, ma Google funziona solo lì
- **Gravità**: SERIO (documento, ma è la lista che si seguirà col telefono in mano)
- **Dove**: `HANDOFF.md:374-380` contro `HANDOFF.md:254-255`, `:279`, `:291`.
- **Cosa succede**: la riga 279 dice che Google accetta solo `https://dimmelo.app`; le righe 254-255 dicono che il fratello ha l'app sull'indirizzo vecchio (github.io) e che i dati sono legati all'indirizzo. La lista dei 6 passi dice: pubblica server → pubblica app → "lui tocca Entra con Google". Seguendola sul suo telefono (indirizzo vecchio) il tasto di Google non si carica; intanto il server nuovo ha già spento il suo codice → **resta senza Parla**. Mancano i passi: installare da dimmelo.app, rimettere la copia lì, poi entrare.
- **Non verificato**: non posso vedere l'elenco degli indirizzi ammessi su Google Cloud. Se il titolare ha aggiunto anche l'indirizzo vecchio, il problema non c'è.
- **Come si sistema**: riscrivere la lista con i passi nell'ordine vero (copia → server → app → apri dimmelo.app e installa → rimetti la copia → Entra con Google → Pro dal pannello → prova), oppure aggiungere l'indirizzo vecchio su Google Cloud.

### S4 — HANDOFF.md non è più "solo quello che serve oggi": troppe frasi vecchie, alcune pericolose
- **Gravità**: SERIO (per chi lavora dopo: il file è la prima cosa che si legge)
- **Dove**: vedi la tabella del punto 1. Le più pericolose:
  - `:10` "main = 43162f8" → il vero `main` è `688a5c6`.
  - `:156` "Con il codice passa dal server" e `:255` "Anche il codice dell'assistente va rimesso" e `:278` "Chi ha un codice continua a usarlo (Ho un codice)" → i codici non esistono più (`:358-372`).
  - `:260` "con Google e con l'email (codice di 6 cifre)" → deciso solo Google (`:275`).
  - `:311` "Il piano si vede solo in Impostazioni › Assistente vocale" → ora è in Abbonamento (`:340`).
  - `:124` "Abbonamento: il Play Store… consiglio partire col suo sistema" e `:132` "Guscio Android" → contro `:231` ("non lo store") e `:313` ("Stripe, non Google Play").
  - `:69-73` "Parla risponde a voce" (fatto) → tolto (`:215-222`).
  - `:298` pagina "Codici" e `vecchia.html` → tolte (`:367`).
- **Come si sistema**: una passata sola: togliere i blocchi superati (1a-1d, punti 4-9 del piano, "Account: scelte fatte", "Server degli account", "Entra con Google") e lasciare un solo capitolo "Com'è oggi" + un solo elenco "Da fare".

---

## 1. HANDOFF.md riga per riga: cosa è vero oggi

Stato: **fatto** = è nel codice, il documento è vecchio · **da fare** = manca davvero · **titolare** = serve una sua scelta o una sua azione.

| Riga | Cosa dice | Stato vero | Dove l'ho controllato |
|---|---|---|---|
| 10 | Pubblicato `main = 43162f8` | **Vecchio**: `main` = `688a5c6` (20/12) | `git rev-parse main` |
| 20-21 | Prova sul telefono vero (PDF, gesti, microfono, app aperta due volte, WhatsApp del Piano, notifiche) | **da fare** (titolare, col telefono) | non si può fare dal computer |
| 22-23 | Primo Piano del mese vero, 1° gennaio 2027 | **da fare** (titolare legge) | `25-piano-mese.js` c'è |
| 24 | Impressioni del fratello | **da fare** (titolare) | — |
| 26-27 | Il Piano conta come 1 dei 10 preventivi | **titolare, urgente**: vedi S1 | `server/src/index.js:178, 204` |
| 28 | Chi aveva il Report aperto con soglia 10 lo rivede chiuso | **titolare** (ancora così) | `21-conti-pagina.js` `reportAperto` |
| 30 | Titolo "Il piano verso il Play Store" | **Contraddice** le righe 231 e 313 (niente store, Stripe) | HANDOFF stesso |
| 42 | Pubblicare il server (tetto a persona, filtri) | **da fare** (titolare, `wrangler deploy`) | il codice c'è: `index.js:39, 28-29` |
| 43-44 | Guardare nel pannello se il costo a frase è sceso | **da fare** dopo la pubblicazione | — |
| 45 | "Il server non sa se la richiesta viene dall'app… punto 5" | **fatto in parte**: ora serve il gettone dell'account (`chiChiama`) | `server/src/index.js:134` |
| 55 | "Nella scheda 127.0.0.9 è rimasto attivo un codice di prova" | **Vecchio**: i codici si tolgono da soli all'avvio | `05c-chiamate-assistente.js:11` |
| 56, 63-66 | Haiku scrive una riga di spiegazione: lasciata così | **deciso**, niente da fare | — |
| 64 | "`contaVoceCapita` non la chiama più nessuno: da togliere" | **fatto** (la riga 66 lo dice già: riga 64 da togliere) | usata in `23-attrezzi.js` |
| 69-73 | Voce: `mostraRispostaAI`, interruttore "Parla risponde a voce", `aspetto.voce`; "da provare la voce di Android" | **Tolto tutto** il 24/12 (righe 215-222). Blocco da cancellare | nessuna traccia nel codice; un test lo controlla (`tests/attrezzi.test.js:424`) |
| 74 | "Salvato con git il 21/12, non pubblicato" | ancora vero (50 salvataggi non pubblicati) | `git rev-list --count main..meno-roba` |
| 75-77 | 1d "Le parole da dire": guida corta, prima la prova | **fatto**: `PAROLE_PARLA`, "Cosa posso dire?", pagina guida con "Le parole che contano" | `23-attrezzi.js`, `16-manuale-1.js` |
| 89 | "oggi un solo dato rovinato ferma tutta l'app" | **Vecchio**: la riga 94-96 dice che è stato sistemato (`riparaDati`) | `05-salvataggio.js:18-21` |
| 90 | Non provato sul telefono vero (memoria piena) | **da fare** (telefono) | — |
| 105-106 | Velocità di `tutto()` da misurare sul telefono vero | **da fare** (telefono) | — |
| 113-114 | "Ricomincia da zero cancellava il codice (ora resta, come promesso)" | **Vecchio e contrario**: ora esce anche dall'account (riga 365, confermato dal titolare) | `05-salvataggio.js:172-180` (`localStorage.clear()`) |
| 115-116 | "Resta nella guida: a chi chiedere il codice… 'Per ora l'app è in prova'" | **fatto**: quelle frasi non ci sono più nella guida | cercato in `public/js/1[4-8]-*.js` |
| 117 | Non verificati a schermo: colori dei puntini, "Scegli l'ora"/"Nessuna ora", "Importa da file contatti" | **da fare** (non l'ho verificato nemmeno io) | — |
| 119-122 | Decisioni: nome, dominio, per chi è, prezzo, account Google | **fatte quasi tutte**: nome Dimmelo (250), dimmelo.app (253), solo giardinieri (79), Google organizzazione 3farminfo (276), prezzi dal pannello (base 10 €/mese, 99 €/anno in `05e-piano.js:15`). Resta: **prezzo definitivo** (titolare) | — |
| 124-125 | Punto 5: iscrizione vera, via la chiave, **dati che scadono**; abbonamento col Play Store | Iscrizione e chiave: **fatto**. Dati che scadono: **da fare** (la bozza privacy dice "account fermi e conteggi senza scadenza"). Play Store: **superato** (Stripe) | `documenti/informativa-privacy-BOZZA.md` |
| 127 | Punto 6: copia automatica online | **fatto** (scritta, non pubblicata, non provata col server vero) | `10f-copia-online.js`, `tests/copia-online.test.js` |
| 129-130 | Punto 7: informativa, consensi, cancellare i propri dati, scheda store | Cancellare i dati: **fatto** (`eliminaAccount`). Informativa: **bozza**, serve il consulente (**titolare**). Consensi: **da fare**. Scheda store: superata | `10f-copia-online.js:134` |
| 132-134 | Punti 8-9: guscio Android, 12 tester, pubblicità | **titolare**: da decidere se esistono ancora (riga 231 dice "non lo store") | — |
| 156 | "Con il **codice** passa dal server Cloudflare" | **Vecchio**: si passa col gettone dell'account | `05c-chiamate-assistente.js` |
| 185 | "Non cambiare i nomi delle 21 chiavi" | da ricontare (non l'ho contato: l'elenco è in `05-salvataggio.js:15`) | — |
| 189 | localStorage: `anthropic_key`, `uso-ai`… | **Vecchio**: `anthropic_key` non c'è più. Ci sono in più: `account`, `piano`, `dispositivo`, `entra-vista`, lo stato della copia online, `profilo-mandato` | grep su `public/js` |
| 196 | "623 test al 21/12" | **Vecchio**: 754 test | `npm test` |
| 197 | `npm run percorsi` (10 passi) | giusto: 10 passi | `prove/giro/percorsi.mjs` |
| 213 | Pagina di presentazione: "mancano nome, numero WhatsApp, email, foto vera" | **in parte fatto**: numero ed email ci sono (`prove/pagina-presentazione/index.html:280-281`). Foto vera: **titolare** | — |
| 246 | Conto di fine lavoro: non parte dal cronometro né dalla scheda; non ricorda se è già stato mandato | **da fare** (se il titolare lo vuole) | — |
| 247 | Conto: non provato sul telefono vero | **da fare** (telefono) | — |
| 248 | Ordine: nome e dominio, account, prova gratis + Stripe, pagina online, dieci giardinieri | 1-2 **fatti**; prova gratis **fatta**; **Stripe da fare**; pagina online e giardinieri **da fare** | — |
| 254 | Collegare con "Cloudflare Pages" | **Contraddice** la riga 264 (è un Worker `app-artigiani` con `wrangler deploy --assets`) | HANDOFF stesso |
| 255 | "Anche il codice dell'assistente va rimesso" | **Vecchio** | — |
| 256 | "Da fare dopo: account (Google + email con codice), copia online, assistente senza codice" | **fatto** (solo Google) | — |
| 260-263 | Entra "con Google e con l'email"; "il suo codice diventa il suo account"; "da decidere: un telefono per volta" | **Vecchio**: solo Google; codici spariti; un telefono per volta è **deciso e fatto** | `05d-account.js:2`, guida `16-manuale-1.js:48` |
| 269 | "Manca chi spedisce le email" | **non serve più** (email spenta, solo per i test) | — |
| 270 | "Mancano: schermata Entra, copia online, Parla col gettone, Google, paginetta utenti" | **tutto fatto** | `index.html:556`, `05d`, `10f`, `server/src/admin.js` |
| 271 | Spostare il server sull'account Cloudflare del dominio | **da fare / titolare**. L'app punta ancora a `dettalo-assistente.dettalo-assistente.workers.dev` (`05c-chiamate-assistente.js:8`) | — |
| 273 | Entra con Google: non pubblicato, **non provato con Google vero** | **da fare** (si può solo su dimmelo.app dopo la pubblicazione) | — |
| 278 | "#entra… non se c'è già un codice"; "Chi ha un codice continua a usarlo (Ho un codice)" | **Vecchio**: "Ho un codice" non esiste più | cercato: nessuna traccia |
| 280 | "Mancano: paginetta utenti, limite gratis di frasi, copia online, Elimina account" | **tutto fatto** | `server/src/admin.js`, `index.js:161-166`, `10f` |
| 287 | Copia online: non provata col server vero né il ripristino su un secondo telefono | **da fare** | — |
| 289-290 | Informativa legale: manca; bozza con 12 punti per il consulente | **titolare** (consulente) | `documenti/informativa-privacy-BOZZA.md` c'è |
| 291 | Il primo utente si sposta su dimmelo.app | **da fare** (vedi S3) | — |
| 298 | Pannello con pagina "Codici"; quella di prima in `vecchia.html` | **Vecchio**: tolte tutte e due | `server/pubblico/` ha solo `index.html` |
| 302 | Manca Stripe; l'informativa deve dire di attività, telefono, città, numeri d'uso | Stripe **da fare**; la pagina Privacy dell'app lo dice già (`10-voci-impostazioni.js:743`) | — |
| 303, 306, 333 | Server e app non pubblicati | **da fare** (titolare) | — |
| 311 | "Il piano si vede solo in Impostazioni › Assistente vocale" | **Vecchio**: ora in Abbonamento. Stesso errore nel commento `05e-piano.js:3` | `10-voci-impostazioni.js:679` |
| 328 | Piani: non provato col server pubblicato né sul telefono | **da fare** | — |
| 334 | Stripe | **da fare** | `vaiAPagare` oggi apre WhatsApp |
| 335 | Piano del mese conta come preventivo anche per il gratis | niente da fare (col gratis il Report è chiuso) | — |
| 337, 340-347 | Voce Abbonamento "FATTO il 25/12" | fatto; **la data è sbagliata**: oggi è il 24/12 e il salvataggio è del 24/12 16:58 (stesso "25/12" nei commenti del codice) | `git log` |
| 348 | Rimborsi e recesso: da decidere col consulente | **titolare** | — |
| 368 | Tabella `codici` vecchia lasciata nel database | deciso, niente da fare | — |
| 374-380 | Il giorno col fratello | **da fare**, e la lista va corretta (S3). Al passo 1 il tasto si chiama "Manda la copia a me su WhatsApp" | `10-voci-impostazioni.js:702` |
| 386 | Non provato col server pubblicato né sul telefono | **da fare** | — |

### Contraddizioni tra documenti e codice

**CLAUDE.md**
- Regola 4: "Dati solo sul telefono… **Nessun server per ora**" → il server c'è (assistente, account, piani, copia online). Il titolo dell'app è ancora "App artigiani", il nome è Dimmelo.
- "`public/css/stili.css` — gli stili" → gli stili sono in 8 file `01…08`; `stili.css` serve solo alle pagine di prova.

**MAPPA.md**
- Mancano i file: `00b-icone.js`, `10f-copia-online.js`, `server/src/account.js`, `server/src/admin.js`, la cartella `documenti/`, `public/vendor/`, `public/fonts/`.
- "*Dexie* (da internet)" → è dentro l'app dal 10/12 (`public/vendor/dexie.min.js`).
- `01b-pezzi.js`: nomina `pRiquadro`, che non esiste.
- `23-attrezzi.js`: "spegnerlo: localStorage assistenteNuovo = 0" e "risposta a voce (`mostraRispostaAI`, `perVoce`)" → tolti tutti e due.
- `24-misure.js`: "mandate solo se il fratello dice sì" → i conteggi partono per tutti quelli che sono entrati; solo le frasi chiedono il sì.
- "i testi dei 19 capitoli" → i capitoli sono 19 (giusto), le pagine 110 (HANDOFF dice 100).
- `server/`: "la paginetta del titolare con le statistiche" → ora è il pannello completo (utenti, abbonamenti, analisi).

---

## 2. Codice morto e resti

**Controllato e a posto**
- **Nomi doppi tra i file** (`const`/`let`/`function`/`class` a livello alto, 52 file, 1460 nomi): **nessun doppione**.
- **Script di `index.html`**: 52 file, tutti esistono, ordine coerente.
- **`console.log`, `debugger`, `TODO`, `FIXME`**: zero in `public/js`, `index.html`, `server/src`, `scarica` (ci sono solo due `console.warn` voluti in `05-salvataggio.js`).
- **Resti dei codici e della chiave** (`X-Codice`, `anthropic_key`, `STRUDEL`, `PANDA`, `apriChiaveAI`, `#chiave-pop`, `conCodice`, `/attiva`, `controllaCodice`, `frasiOk`): **puliti**. Restano solo, voluti: la pulizia all'avvio (`05c:11`), `X-Codice` tra le intestazioni ammesse dal server per le app vecchie (`server/src/index.js:59`), la colonna `codice` nelle tabelle (documentata).
- **Attrezzi delle domande e voce**: tolti del tutto, con test che lo controllano.
- **File in `public/`**: tutti usati (caratteri, Dexie, html2pdf, QR, dati di prova, icone).
- **Strumenti di prova** (`prove/aiuti.js`, `copione.js`, `gara.js`, `prove/giro/*.mjs`): nessun richiamo a cose tolte.
- **Rimandi della guida** (`mL('…')`, `vedi: […]`, `apriManuale('…')`): 110 pagine, **nessun rimando rotto**, nessun id doppio.

**Resti trovati (tutti MINORE)**

| Dove | Cosa | Come si sistema |
|---|---|---|
| `public/js/23-attrezzi.js:564` | `istruzioniAttrezzi`: costante che nessuno usa (il commento dice "per i test", ma i test non la usano) | toglierla |
| `public/js/10b-profilo-e-impostazioni.js:171` | `'voce-risposte'` nel gruppo Avvisi: la voce non esiste più (non fa danni, viene saltata) | toglierla dalla lista |
| `public/js/10-voci-impostazioni.js:756-762` + `10b:248` | La voce `info` ("Versione dell'app" col tasto "Aggiorna app") non si può più aprire: è in `IMP_FUORI`, non compare nemmeno nella ricerca. Il tasto vero è "Cerca aggiornamenti" in fondo | togliere la voce e la sua riga in `PAROLE_CERCA` |
| `index.html:259` e `:365` | `id="nr-footer"` e `id="f-prezzo-drum"`: nessuno li cerca | togliere gli id (o lasciare) |
| `public/css/01…08` | circa 30 classi che nessuno usa più (su 2.100): `prev-card-*`, `prev-bozza-badge`, `kc-tasse-*`, `pers-*`, `costo-testa`, `cat-nota-*`… (stima automatica, da ricontrollare prima di togliere) | pulizia quando capita |
| `public/js/05e-piano.js:3` | commento: "il piano si vede solo in Impostazioni › Assistente vocale" → ora Abbonamento | correggere |
| `public/js/11b-preventivi.js:89` | commento: "la chiave sbagliata si toglie in chiamaClaude" → non c'è più nessuna chiave | togliere |
| `public/js/24-misure.js:8` | commento: "questo file si carica per ultimo" → dopo c'è `25-piano-mese.js` | correggere |
| `07-clienti.js:221` e `:229`, `06-assistente-ai.js:854`, `08-lavori-e-conti.js:510`, `00-registro-errori.js:4`, `14-guida.js:6`, `15-manuale.js:2` | commenti con posti e nomi vecchi ("Impostazioni › Conto al cliente", "Impostazioni › Cronometro", "Profilo › Ritardo nei pagamenti", "Impostazioni › Assistenza", "Impostazioni → Come si usa") | solo commenti: quando capita |
| `05e-piano.js`, `10-voci-impostazioni.js:678`, `10b:177`, HANDOFF 337 | date "25/12" su lavoro fatto il 24/12 | correggere la data |

**Chiavi di localStorage**: tutte quelle scritte vengono anche lette. `server-assistente` e `piano-finto` sono solo lette (servono alle prove; `piano-finto` vale solo su 127.0.0.x: controllato, `05e-piano.js:44`).

---

## 3. La guida dentro l'app

**Controllato e a posto**
- Impostazioni → **Abbonamento**: la pagina `inizio-piano` descrive la riga "Il tuo piano", "Passa a Pro", "Disdici l'abbonamento" (due tocchi), "Ci ho ripensato: resto in Pro", "I tuoi pagamenti": **tutto come nell'app** (`05e-piano.js:226-257`).
- **Ricomincia da zero**: la tabella `imp-…` la mette "In fondo a tutto"; la pagina `dati-zero` dice dei due tocchi in 4 secondi e che si esce dall'account: giusto.
- **Niente codici**: nella guida la parola "codice" resta solo come parola di ricerca e nel "codice del cancello". La pagina `inizio-chiave` è "Entrare con Google".
- **Stima veloce / preventivo completo**: nella tabella di `inizio-piano`, uguale alla pagina Pro.
- **Privacy**: `inizio-dati` e Impostazioni › Privacy dicono le stesse cose; il rimando tra le due funziona.
- "Cerca aggiornamenti", "Segnala un problema", "Rivedi la guida iniziale", "Per iniziare", "Copia dei dati", "Manda la copia a me su WhatsApp", "Rimetti i dati da una copia", "Torna a com'era prima": nomi uguali all'app.
- Messaggio "Sei dentro" e "per oggi basta assistente: domani si riparte": uguali all'app.

**Punti dove la guida è sbagliata o indietro**

| Gravità | Dove | Cosa | Come si sistema |
|---|---|---|---|
| SERIO | `16-manuale-1.js:51` contro `:58` | "10 preventivi al mese" contro "quanti ne vuoi" (vedi S1) | un numero solo, quello vero |
| SERIO | `16-manuale-1.js:59` | "Chi usa l'app senza entrare ha gli stessi limiti del gratis": senza entrare i preventivi non si fanno proprio (vedi S2) | dirlo |
| MINORE | `18-manuale-3.js:49` | nella tabella delle Impostazioni la riga "In fondo a tutto · Ricomincia da zero" sta **prima** di "Aiuto"; nell'app è dopo | spostare la riga in fondo alla tabella |
| MINORE | `17-manuale-2.js:180` (`prev-voce`) | "l'app ti fa una domanda": col gratis non la fa. Non c'è il rimando a `inizio-piano` | aggiungere mezza riga o il rimando |
| MINORE | `05e-piano.js:245` | "Impostazioni → Assistente vocale → Elimina account": il tasto si chiama "Elimina account e dati online" | usare il nome intero |

**Non controllato**: non ho riletto una per una tutte le 110 pagine contro lo schermo (calendario, clienti, conti, notifiche): ho controllato i rimandi, i nomi delle voci di Impostazioni e Profilo e le pagine toccate dalle ultime modifiche.

---

## 4. Testi a schermo

**Controllato e a posto**: nessuna "AI", "backup", "login", "demo", "tutorial", "token", "database" a schermo (cercato nelle scritte di tutti i file, commenti esclusi). Nessun "perchè", "pò", "E'", "qual'è". Apostrofi: curvi quasi ovunque nei testi nuovi.

**Trovati (tutti MINORE)**

| Dove | Cosa | Come si sistema |
|---|---|---|
| `05e-piano.js:132`, `:150`, `10-voci-impostazioni.js:681` | Chi ha **pagato Pro e poi ha smesso** (o ha disdetto), alla scadenza legge "**Prova** finita · Parla è fermo" e, toccando Parla, "La **prova gratis** è finita". Non era in prova. Il server lo sa (`eraPro` in `server/src/account.js:84`) ma l'app non lo usa | se `eraPro`: "Dimmelo Pro è finito · Parla è fermo" |
| `10-voci-impostazioni.js:745-749`, `13-notifiche.js:390` | a schermo "un piccolo **server**", "il server sa solo…"; nella guida la stessa cosa è "un nostro computer" | scegliere una parola (la guida è più semplice) |
| `05c-chiamate-assistente.js:40` | "hai già fatto i **preventivi gratis** di questo mese": le parole decise sono "stime veloci" | "hai già fatto le stime veloci di questo mese" |
| vari | "**piano**" vuol dire due cose: "Il tuo piano" (abbonamento) e "il piano del mese" (Report). In `05e-piano.js:149` stanno nella stessa frase: "Per il Report e il piano del mese serve Dimmelo Pro" | da decidere col titolare; basta "Piano del mese" sempre con la maiuscola |
| Impostazioni | la voce si chiama "**Assistente vocale**", il tasto "**Parla**", nei messaggi "l'**assistente**": tre nomi per una cosa. Dentro "Assistente vocale" oggi ci sono account, copia online ed Esci: il nome non dice più cosa c'è | da decidere col titolare (es. "Account e Parla") |
| `10-voci-impostazioni.js:681` | con l'account fermato ("bloccato") la riga Assistente vocale dice "Attivo" | "Fermato" |
| `scarica/index.html:95` | "Con questo **browser** l'app funziona a metà" (la regola dice niente "browser" a schermo) | "Con questa app per internet…" o lasciare: è la pagina per installare |
| guida e app | frecce miste: "Impostazioni **›** Copia dei dati" nell'app, "Impostazioni **→** Copia dei dati" nella guida | una sola |

---

## 5. Test

`npm test`: **52 file, 754 test, tutti passati** in 6 secondi.

**Le 10 parti più rischiose senza nessun test** (cercato per nome nelle cartelle `tests/` e `server/test/`):

1. **Entrare con Google dal telefono** (`05d-account.js`: `entraConGoogle`, `apriEntra`, `esciAccount`). Il server ha i suoi test, l'app no. E non è mai stato provato con Google vero.
2. **Ricomincia da zero** (`ricominciaDaZero`, `05-salvataggio.js:172`): cancella tutto e non ha un test.
3. **Riparare i dati rovinati** all'apertura (`riparaDati`): nessun test lo nomina (potrebbe essere toccato di passaggio da `dati-al-sicuro`: non verificato).
4. **Rimettere tutti i dati** (`ARCHIVIO.sostituisciTutto`, `tornaAPrimaDelRipristino`): la strada che usa la copia online per sovrascrivere il telefono.
5. **Fare un preventivo** (`generaPreventivo`, `avviaGeneraPreventivo`): la lettura della risposta dell'assistente e la strada "senza domanda" del gratis. I conti (bollo, IVA) invece sono coperti.
6. **PDF, Stampa e WhatsApp del preventivo** (html2pdf): nessun test; è anche tra le cose da provare sul telefono.
7. **Salvare un lavoro dal foglio** (`salva` in `03c`, ripetizioni e spostamenti dal calendario del foglio): coperto solo dalle prove dei percorsi, non dai test.
8. **Elimina account e dati online** lato telefono (`eliminaAccount`, `10f-copia-online.js:134`): il server è coperto, il tasto no.
9. **`public/sw-notifiche.js`** (tocco sulla notifica, sveglia dal server, "Condividi" della copia): nessun test.
10. **Disegno delle schermate** (`disegnaClienti`, `apriScheda`, `disegnaReport`, `disegnaImpostazioni`, `segnaMarchio`): nessun test diretto; le guardano solo foto e percorsi, che non girano con `npm test`.

In più: il limite dei preventivi per chi è Pro (S1) non ha un test che dica quanto deve essere.

---

## 6. Git: cosa c'è e cosa non dovrebbe esserci

**Non salvato con git** (`git status`): `PUBBLICA-CONTATTI.bat`, `centro-sposta.png`, `salvato.png`, `prove/collaudo-esempi/`, `prove/foto-solleciti/`, `prove/revisione-occhi-nuovi/`. Sono proprio quelli che HANDOFF (riga 203) dice di **non** salvare: giusto. MINORE: non sono in `.gitignore`, quindi un "aggiungi tutto" li prenderebbe → aggiungerli a `.gitignore`.

**Niente di importante fuori da git**: tutto il codice, i test, il server, `documenti/` sono salvati. 50 salvataggi non pubblicati (voluto).

**Segreti**: nessuno salvato. `.env`, `server/.dev.vars`, `server/.wrangler/` sono ignorati (non li ho aperti). In chiaro ci sono solo cose pubbliche: l'ID di Google e la chiave pubblica delle notifiche.

**Salvato ma discutibile (MINORE)**
- `prove/video-prova/` (27 foto, circa 6 MB) e `design/ispirazioni/` (fino a 1,3 MB l'una): pesano ma non entrano nell'app pubblicata.
- `prove/pagina-presentazione/index.html:280-281` e `public/js/05e-piano.js:16`: **numero di telefono ed email personali del titolare** dentro il repository e dentro l'app. È una scelta (il pagamento via WhatsApp), ma se il repository su GitHub è pubblico li vede chiunque: da sapere.
- `reports/` e `research_notes/` (ricerca sul nome): salvati, non nominati in MAPPA.

---

## Cosa NON sono riuscito a controllare

- Niente a schermo: solo lettura del codice e script. Non ho aperto la scheda di prova.
- L'elenco degli indirizzi ammessi su Google Cloud (per S3).
- Come si aggiorna dimmelo.app dopo un push (HANDOFF 264 dice "costruito da `main`": se è automatico o a mano non è scritto; `pubblica.yml` pubblica solo su GitHub Pages).
- Le 110 pagine della guida una per una (vedi punto 3).
- Il conto delle "21 chiavi" del database.
- Le classi CSS morte sono una stima automatica.
