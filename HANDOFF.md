# Handoff — app-artigiani

Leggi questo file prima di toccare il codice.

## Regole di lavoro

- Spiegazioni in italiano semplice: il titolare non sa programmare.
- Il codice è diviso in file: `public/js/` (comportamento), `public/css/stili.css` (stili), `index.html` (struttura). Vedi `MAPPA.md`.
- Prima di ogni commit: `npm test` e `npm run build` devono passare.
- Nessun `git push` finché il titolare non lo chiede esplicitamente.
- Per cambiamenti grandi, il titolare vuole prima le proposte e poi il codice.
- Dati solo sul telefono, letti e scritti solo tramite `public/js/dati/00-archivio.js` (oggi Dexie). Niente server per ora.

## Cos'è l'app

PWA per un giardiniere (artigiano che lavora da solo). Parte vuota, senza dati di esempio.
Pubblicazione: push su `main` → GitHub Pages. Sul telefono: "Aggiorna app" nella barra rossa.
Sviluppo in locale: `http://127.0.0.1:5173` (server `vite` già avviato dal titolare).

## Trappole da ricordare

- **`$` esiste solo dopo metà dello script.** Codice che gira al caricamento prima di quella riga non può usare `$`, `soglie`, `NOTIFICHE` o altre `const` definite più in basso: blocca tutta l'app. Usa `document.getElementById` oppure una funzione chiamata dopo.
- **Anti-flash:** non chiamare `disegnaCorrente()` da `oninput`, `onchange` o `onclick`. Aggiorna solo il DOM necessario. Le animazioni di comparsa non devono partire da trasparente (`apri` ora scorre soltanto).
- **Specificità CSS:** le regole più avanti nel file vincono su quelle precedenti. Se una modifica non si vede, cerca un'altra regola dello stesso elemento.
- **Calendario a rotella:** la striscia deve essere `position: relative` (riferimento per i calcoli). Le caselle devono essere `position: relative` (riferimento per i pallini). Se la vista è nascosta quando si disegna, la larghezza è zero: il centraggio si ripete con `ResizeObserver`.
- **Giorni della settimana:** `NOMI_GIORNI` parte da lunedì. Per l'indice usa `(dt.getDay() + 6) % 7`, non `getDay()`.

## Dati salvati

Il database è in `public/js/dati/00-archivio.js`. Il salvataggio è in `05-salvataggio-e-note-rapide.js`, diviso per argomento: `dbSalvaLavori`, `dbSalvaSoldi`, `dbSalvaNote`, `dbSalvaInbox`, `dbSalvaPreventivi`, `dbSalvaImpostazioni`. `dbSalva()` le chiama tutte.

Salvati: lavori (con dentro i dati dei clienti), pagamenti, spese, spese stellate, spese ricorrenti, note rapide, inbox, storico, preventivi, zona, cronometro, stelle lavori, `datiAttivita`, impostazioni (durate, ore della giornata, costi rapidi, costo orario con la chiave `impostazioniLavoro`).

**Non cambiare i nomi delle 21 chiavi:** i dati già salvati sul telefono si ritrovano solo con quei nomi.

## Calendario (prima pagina)

- Cinque viste (`templateCalendario`): `mensile` (predefinita), `per-settimane`, `agenda`, `rotella`, `anno`. Si scelgono da Impostazioni. Scegliendone una si parte dal mese di oggi.
- **Pallini** (`puntiGiorno`, usata da tutte le viste): rossi = pagamenti in scadenza, blu = lavori da fare (o colore del cliente se ne ha uno), arancio = note, grigi = lavori fatti. Massimo 12, poi `+N`.
- **Pagamento rosso:** compare il giorno in cui il cliente diventa rosso (primo lavoro non pagato + `soglie.rosso` + 1 giorni), come l'avviso.
- **Giorno di oggi:** cornice arancione da 1 px, angoli arrotondati, senza riempimento.
- **Giorno selezionato:** cornice arancione, senza sfondo pieno.
- **Mensile:** tasto "‹ Anno" sopra la griglia se il mese è stato aperto dal calendario Anno.
- **Agenda:** una settimana alla volta, lineetta a sinistra del giorno scelto, lavori a destra. Il tasto in fondo mostra il mese intero.
- **Rotella:** tutto l'anno, centrata su oggi all'apertura, con effetto a fisarmonica (il centro più grande).
- **Anno:** 12 mesi con i giorni colorati per intensità.
- **Riquadro in cima alla home ("Prossimo giorno"):** mostra un giorno alla volta con i suoi lavori, cambiabile con lo scorrimento orizzontale. Lo stesso riquadro mostra gli avvisi di pagamento del giorno.

## Barra sotto il calendario

Quattro icone grigie. Si accendono (colore + numero) solo quando c'è qualcosa.
- Avvisi: rosso.
- Conferme: verde.
- Note: arancione.
- Nuovo (+): sempre grigio, apre "Cosa vuoi aggiungere?" (Nuovo lavoro, Nota, Spesa, Pagamento, Sposta lavoro).

## Scheda Clienti

- In alto a destra: Rubrica e Nuovo, con lo stile delle icone del calendario.
- Riepilogo: "Ti devono" con il totale e, sotto, i tipi che devono soldi (solo quelli con importo).
- Lista: "Da sollecitare" (arancione o rosso), "In regola", "Tutto pagato". Ogni gruppo è diviso per tipo.
- Cliente con colore: bordo sinistro di quel colore.
- Ricerca fissa in alto.

## Durate lavori e limiti

- Durate in ore, scelte come ore, giorni o mesi (mesi + giorni in più). Massimo 10 durate.
- Un mese = `giorniMese()` giorni di lavoro, default 24, impostabile con ⚙ accanto a "mesi". Salvato in `datiAttivita.giorniMese`.
- Liste di personalizza con massimo 30 voci: Tipi di cliente, Lavori comuni, Tipi di spesa.

## Cose aperte

- **Costi dentro un lavoro:** da spostare nel livello dati (passo B, pezzo rimasto).
- **calcolaAvvisi:** da dividere in calcolo e disegno (passo B, pezzo rimasto).
- **Rotella:** il titolo del mese sopra non cambia mentre si gira. Non va oltre l'anno.
- **Scadenze pagamento:** non considera i clienti semestrali (come l'avviso).
- **Form spesa manuale:** mancano le stelle sui costi rapidi nel form "Nuova spesa" non cliente.
- **Da rifinire:** dimensioni di Conti, Preventivi e della barra in basso.
- **Chiave AI nel telefono:** da spostare sul server con Supabase (passo E). Per ora accettato.
- **Verifica sul telefono:** da fare, vedi `TEST-TELEFONO.md`.
- **Errori noti:** elenco in `BUGS.md` (vecchio controllo, da rifare sul codice attuale).

## Come provare nel browser

- Dati di prova: aggiungi lavori con `id >= 99900` e rimuovili prima di finire (`lavori.splice` + `dbSalva()` + `tutto()`).
- Per un telefono simulato usa il preset `mobile` del browser, poi `desktop` quando finisci.
- Controlla la sintassi con `node --check` sullo script estratto dal file.
