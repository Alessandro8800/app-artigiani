# Handoff — app-artigiani

Leggi questo file prima di toccare il codice. Le regole di lavoro sono in `CLAUDE.md`, la mappa del codice in `MAPPA.md`.
Come funzionano i pezzi nel dettaglio (calendario, cronometro, condomini, preventivi, simulazioni) e la storia delle scelte
grafiche: `archivio/HANDOFF-storia.md`. Le scelte grafiche valide oggi: `design/VOCABOLARIO.md`.

## Dove siamo (7/12/2026, sera)

**L'app è stata consegnata al fratello del titolare (giardiniere) il 7/12/2026.** È l'unico utente. Ora si raccolgono le
sue impressioni (cosa usa, cosa lo blocca, cosa scrive ancora su carta) e le sue segnalazioni da "Segnala un problema".

Versione pubblicata: `d3ef83f`. Dopo, salvato e **non pubblicato**: `1691c88` (Ripristina mostra tutti i file) e il riordino
dei documenti.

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
- **Ore dette a voce per un giorno passato.** "Ieri ho fatto 8 ore da Rossi" finisce su oggi. Serve: l'assistente riporta
  il giorno (`data`), `segnaOreDette` (`09`) lo usa al posto di `tra(0)` e trova il lavoro di quel giorno (anche se già
  Fatto); lo stacco continua dal giorno dopo quello detto. Test in `tests/cronometro.test.js`.
- **"Ogni 2 settimane" messo a dicembre si ripete per 12 mesi**, anche d'inverno.
- **"Metti prezzo" negli avvisi** apre il lavoro, poi servono 2 tocchi per arrivare al prezzo: aprire subito il prezzo.
- **Avviso "Lavori in sospeso" dei promemoria**: titolo tagliato e sotto la stessa frase (la carta è già corretta in `cartaMemo`).
- **Preventivi mai provati con l'assistente vero**: controllare che i prezzi tornino con quelli del questionario.
- **Ripristino diretto da WhatsApp**: l'app tra le scelte di Condividi ("Condividi → Lavori → Ripristinare?"). Solo con l'app installata.
- **Colore della barra del telefono**: nel manifest (`vite.config.ts`) `theme_color` è ancora il verde vecchio `#1f6f43`.

### Più avanti (da decidere dopo la prova)
- **Server** (Cloudflare Workers, gratis): chiave dell'assistente fuori dal telefono con limite al giorno, e notifiche
  all'ora giusta ad app chiusa. Obbligatorio prima di un secondo utente. Piani vecchi: `archivio/ARCHITETTURA.md`, `archivio/PIANO-DATI.md`.
- **Copia automatica / account** (Supabase): solo se la copia a mano pesa, o con un secondo artigiano.
- **Errori automatici** (Sentry): solo con più utenti.
- **"Parla" dall'icona dell'app** (scorciatoia Android): prima una proposta.
- **Doppioni da riunire** (prima una proposta): due fogli "Nuova spesa" (`ns-pop` dal "+", `spesa-pop` da Conti) e tre modi
  di scrivere una nota.
- **File per Oneclick** (commercialista): solo dopo aver verificato che importa Excel/CSV.
- Idee: abbonamento, iscrizione con Google, dettatura senza parole chiave, colore per tipo di cliente.

### Ordine nel codice (a giri piccoli, sempre con i test)
- Costi dentro un lavoro: spostarli nel livello dati (`public/js/dati/`).
- `calcolaAvvisi` (`02`): dividere il calcolo dal disegno.
- BUG-21 (accettato): "cancella tutto" in Impostazioni ridisegna dopo 4 secondi se si chiude la riga prima.

## Trappole da ricordare

- **Gli script si caricano in ordine** (vedi `index.html`) e una funzione definita più avanti **sostituisce** quella con lo
  stesso nome definita prima. Oggi (7/12) non ce ne sono doppie: non crearne.
- **`$`** è definita in `02-calendario-e-home.js`: il codice che gira al caricamento prima di lei non può usarla
  (né `soglie`, `NOTIFICHE` o altre `const` definite dopo): blocca tutta l'app. Usa `document.getElementById`.
- **Anti-flash:** non chiamare `disegnaCorrente()` da `oninput`, `onchange` o `onclick`. Aggiorna solo il DOM necessario.
- **CSS:** le regole più in basso in `stili.css` vincono. Se una modifica non si vede, cerca un'altra regola dello stesso elemento.
- **Giorni della settimana:** `NOMI_GIORNI` parte da lunedì: indice `(dt.getDay() + 6) % 7`, non `getDay()`.
- **Modifiche con node/sed:** gli apostrofi dentro stringhe JS tra apici singoli si rompono (usare ’ o l'Edit), e le
  barre `\` delle espressioni regolari si perdono. Dopo, `node --check public/js/<file>.js`.

## Dati salvati

- Database: `public/js/dati/00-archivio.js` (Dexie). Salvataggio in `05-salvataggio-e-note-rapide.js`, diviso per argomento
  (`dbSalvaLavori`, `dbSalvaSoldi`, `dbSalvaNote`, `dbSalvaInbox`, `dbSalvaPreventivi`, `dbSalvaImpostazioni`); `dbSalva()` le chiama tutte.
- **Non cambiare i nomi delle 21 chiavi**: i dati già sul telefono si ritrovano solo con quei nomi. I campi nuovi si
  aggiungono dentro le chiavi esistenti (es. `ultimaCopia`, `avvisiNascosti`, `guida` dentro `impostazioniLavoro`; `fisco` dentro `datiAttivita`).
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
- Test: `npm test` (294 al 7/12). Costruzione: `npm run build`.
- Pubblicazione: `git push` su `main` → GitHub Pages; sul telefono Impostazioni › Versione dell'app › Aggiorna app.
