# Revisione 5 — L'app come la vede l'utente (provata dal vivo)

Provata il 24/12/2026 su `http://127.0.0.9:5174/` nel browser incorporato, grandezza telefono 375x812, poi 320x640, tema scuro e chiaro, testo Normale e Grande. Dati di esempio (15 clienti, 264 lavori). Senza account (Google lì è bloccato); i piani visti con `piano-finto`.

**In breve: nessun problema che BLOCCA. 5 problemi SERI, tutti piccoli da sistemare. Il resto sono rifiniture.**
L'app regge: nessuna schermata esce dai bordi, nessun errore JavaScript nuovo, i percorsi principali stanno nei 3 tocchi, i messaggi di errore si capiscono, gli stati vuoti sono spiegati.

---

## SERIO

### S1. Il tasto Indietro di Android non chiude la schermata "Entra"
- **Schermata:** "Entra" (quella con "Entra con Google" e "Non ora").
- **Come ci si arriva:** senza account, da Clienti (o da un'altra pagina) tocca **Parla**. Si apre "Entra". Premi Indietro del telefono.
- **Cosa succede:** "Entra" resta aperta; sotto, la pagina cambia (da Clienti torna a Calendario). Se eri già sul Calendario, Indietro **esce dall'app**. Verificato dal vivo (`passiStoria` passa da 1 a 0 e `#entra` resta visibile).
- **Dove:** `public/js/11-gesti-e-animazioni.js:9` — in `SEL_SOPRA` manca `#entra`; apertura in `public/js/05d-account.js:55-63`.
- **Come si sistema:** aggiungere `#entra:not([hidden])` a `SEL_SOPRA` (e, nel `popstate`, chiuderla con `chiudiEntra()`), come per gli altri fogli.

### S2. Nelle istruzioni c'è ancora il vecchio nome dell'app
- **Schermata A:** Impostazioni → Notifiche, quando sono bloccate dal telefono. Si legge: "Impostazioni del telefono → App → **Lavori e Pagamenti** (o Chrome) → Notifiche → Consenti."
  **Dove:** `public/js/13-notifiche.js:387`.
- **Schermata B:** Per iniziare → "Metti l'app sul telefono" (istruzioni iPhone): "tocca Condividi e poi **Lavori**".
  **Dove:** `public/js/09b-per-iniziare.js:131`.
- **Cosa succede:** sul telefono l'app si chiama "Dimmelo" (`vite.config.ts:34-35`). Chi cerca "Lavori e Pagamenti" tra le app non la trova, e le notifiche restano spente.
- **Come si sistema:** scrivere "Dimmelo" in tutti e due i punti (per B controllare anche la frase: su iPhone il tasto è "Aggiungi a Home").

### S3. I tasti dentro il messaggio in basso ("Annulla", "Metti le ore") sono bassi
- **Schermata:** il messaggio che esce in basso dopo Fatto, Pagato, Elimina.
- **Come ci si arriva:** Calendario → carta di un lavoro → **Fatto** (esce "…fatto. Quanto ci hai messo? / Metti le ore / Annulla"); oppure Clienti → **Pagato**.
- **Cosa si vede:** i tasti misurano circa 76–107 x 34–36 px, zona che sente il dito circa 77x35. È l'unica rete di sicurezza dopo un Pagato o un Elimina sbagliato, e dura pochi secondi.
- **Cosa dovrebbe essere:** alti almeno 48 (regola 11, la stessa applicata in `public/css/08-ultime-regole.css:701-710` agli altri tasti piccoli).
- **Dove:** tasti con classe `avviso-azione` / `avviso-azione2` (creati dalla funzione dei messaggi in basso; nei CSS non c'è una regola che ne alzi la zona di tocco: `grep avviso-azione public/css` non trova niente).
- **Come si sistema:** aggiungerli alla riga `08-ultime-regole.css:706-708` (riquadro invisibile da 48) oppure `min-height: 48px`.

### S4. Privacy: "Informativa completa e termini: presto disponibili"
- **Schermata:** Impostazioni → Privacy, ultima riga.
- **Cosa succede:** con account Google, copia online e abbonamento a pagamento in arrivo, l'informativa e i termini devono esserci prima di far pagare qualcuno. (La bozza c'è già nel progetto: manca il collegamento.)
- **Come si sistema:** quando il consulente l'ha controllata, mettere il collegamento al posto della frase. Finché è per il fratello soltanto, non ferma niente.

### S5. Report avanzato con pochi dati: numeri che non si capiscono
- **Schermata:** Conti → Report avanzato (visto con `piano-finto` = `prova`), mese quasi vuoto (dicembre nei dati di esempio: 1 lavoro da 80 €, spese 880 €).
- **Cosa si vede:** "1100", "Le spese sono il 1100%", "A te −808 € · −1010 su 100".
- **Perché conta:** è proprio la situazione di chi ha appena iniziato a usare l'app (primi giorni del mese, una spesa grossa). Il primo sguardo al Report "Pro" dà numeri assurdi.
- **Dove:** la pagina del Report (`public/js/21-conti-pagina.js` e il file del report avanzato): le percentuali non hanno un tetto né una frase per "troppo presto per dirlo".
- **Come si sistema:** quando i lavori del periodo sono pochi (o le spese superano l'incasso) scrivere una frase ("Questo mese hai speso più di quanto hai incassato") al posto di percentuali oltre 100 e di "−1010 su 100".

---

## MINORE

### M1. "Segna fatto" non c'è nel foglio del lavoro né nel foglio del giorno
- **Come ci si arriva:** Calendario → tocca un giorno passato (es. 5 giugno) → tocca un lavoro non fatto.
- **Cosa si vede:** Giorno, Orario, Con chi?, Prezzo, Costi, Cosa c'è da fare, Note, Elimina lavoro. Nessun tasto per segnarlo fatto. Per segnarlo: Avvisi → "Sistema", oppure la spunta sulla carta in home (solo oggi/domani), oppure tenere premuto / trascinare la riga (gesto che non si vede).
- **Nota:** è una scelta del titolare del 16/12 (`public/js/08-lavori-e-conti.js:192`: tolto dall'Orario). La segnalo solo perché, per un lavoro di ieri visto dal calendario, la strada non si vede. Se si vuole: una riga "Segna come fatto" in fondo al foglio del lavoro, sopra Elimina.

### M2. Scheda cliente: valore e freccia non allineati a destra nelle righe Pagamenti / Lavori
- **Dove:** `public/css/08-ultime-regole.css:53` (`#scheda .cl-tendine .pr-nome { flex: 1; }`) eredita `max-width: 58%` da `04-schermate-dicembre.css:962`.
- **Come si sistema:** aggiungere `max-width: none` in quella regola.

### M3. Titolo del foglio del lavoro tagliato su schermi stretti o testo Grande
- **Come ci si arriva:** apri un lavoro con descrizione lunga, a 320 px o con testo Grande.
- **Cosa si vede:** "Pulizia foglie au…" (`h2#l-titolo`, una riga sola con i puntini). A 375 px con testo Normale ci sta. Subito dopo una modifica, la scritta "Salvato" gli toglie altro spazio (visto una volta "Pulizia fo…").
- **Come si sistema:** lasciarlo andare su due righe (il testo intero c'è comunque nella riga "Cosa c'è da fare", che però a 320+Grande è tagliata anche lei).

### M4. La stessa cosa chiamata con più nomi
- Lavori passati non segnati: "35 **da segnare**" (striscia in home, `02-calendario-e-home.js:114`), "**Lavori in sospeso**" (`02-calendario-e-home.js:18,162`), "**Rimasti indietro**" (`index.html:624`, `09b-per-iniziare.js:244`). Sceglierne uno.
- Chi non ha pagato: "Chi deve pagare" (Profilo), "Da sollecitare" (Clienti), "clienti in ritardo" (striscia), "Non ti hanno pagato" (Avvisi).
- "**Da incassare**" (`09b-per-iniziare.js:124`, `21-conti-pagina.js:3`) contro "Ti devono" del vocabolario.
- "**Tolta:** …" (`08-lavori-e-conti.js:623`, `11b-preventivi.js:175`) contro "eliminato/a" usato altrove.
- "Bozze" (`11b-preventivi.js:630`) contro "da mandare".
- "Mostra altri 8" / "Mostra tutti (13)" / "Vedi tutti (35)" / "Mostra altri (8)": quattro forme per lo stesso tasto.
- "Cambia spesa" contro "Modifica cliente".
- Abbonamento dice "Impostazioni → Assistente vocale → **Elimina account**" (`05e-piano.js:245`) ma il tasto si chiama "**Elimina account e dati online**" (`10-voci-impostazioni.js:695`).

### M5. Simboli scritti nel testo (il vocabolario, punti 21.2 e 21.3, li vieta)
"→ Parte di lavoro" (riga di un pagamento: anche la frase è poco chiara), "13 clienti ›", "Vedi ›", "+ Aggiungi un costo", "+ Aggiungi una spesa dell'attività" (`21-conti-pagina.js:196,204,218`, `08-lavori-e-conti.js:224,557,598`, `03-foglio-lavoro.js:509`, `11b-preventivi.js:358`, `09b-per-iniziare.js:134`), le frecce "→" nei percorsi di Notifiche e Abbonamento.

### M6. Modifica di un pagamento già fatto
- **Come ci si arriva:** scheda cliente → Pagamenti → tocca un pagamento ("Pagamento del 24 dic").
- **Cosa si vede:** c'è un tasto **Salva** (altrove le modifiche si salvano da sole, vocabolario 19); l'importo è scritto "30,5" e non "30,50"; "Elimina pagamento" è senza l'icona del cestino che hanno gli altri Elimina.

### M7. Preventivo, editor
- L'importo con i centesimi compare col punto: "80.5" (`public/js/11b-preventivi.js:161`, `value="${v.importo || ''}"`). Dovrebbe essere "80,50".
- "Scarta il preventivo" in fondo finisce sotto il cerchio di Parla (zona di tocco alta 34).

### M8. Tasti e scritte piccoli (oltre a S3)
- Rubrica: lettere dell'alfabeto 40x20, testo 11 px.
- Interruttori 52x32 (`public/css/01-base.css:691`).
- Report avanzato: "Vedi ›" 48x20, "Vedi i numeri" 100x24, testi 11–12,5 px.
- "Cerca aggiornamenti" in fondo alle Impostazioni: zona di tocco alta 37.
- Meteo in home: zona di tocco alta 31–39 (il riquadro invisibile da 48 di `08-ultime-regole.css:707` qui non arriva a 48 in altezza).
- Conti → Anno: colonne del grafico larghe 24–40.
- Scritte a 11–13 px: barra in basso (11), iniziali dei giorni (11), "Pagato" sotto la spunta (11), giorni del meteo (11,5–12), sottotitoli (13). Sono dentro la scala del vocabolario, ma sotto i 14 px chiesti per chi ha 50-60 anni.

### M9. A 320 px di larghezza
Nessuna schermata esce dai bordi. Tagliati coi puntini: in Clienti "da 163 giorni …" (sparisce "· 2 lavori"), il segnaposto "Cerca un cliente o una v…", "Bloccate dal telefono" in Impostazioni, la riga dei dati in Profilo. Giorni del calendario larghi 37. Accettabile, si legge tutto il necessario.

### M10. Altre piccole cose
- Spesa → "Giorno" usa il campo data del telefono, non il calendario dell'app (regola 27 del vocabolario: un calendario solo).
- Calendario di "Sposta": il riquadro non ha il fondo della carta, galleggia sul foglio sfocato.
- Foglio del lavoro: "Cosa c'è da fare —" quando è vuoto, mentre le altre righe dicono "Nessuno / Nessuna".
- Scheda cliente → tendina Lavori: ripete l'intestazione "Lavori 80 €".
- Nuovo lavoro: il tasto "+" accanto a Telefono non ha nome per chi usa la lettura dello schermo (`aria-label`).
- "Segnala un problema · 2 errori annotati" sta nell'elenco principale delle Impostazioni: all'utente "errori annotati" non dice niente.
- Esci ed Elimina account stanno sotto "Assistente vocale": chi li cerca guarda in "Abbonamento" o "I tuoi dati". (La ricerca delle Impostazioni con "account" aiuta.)
- Schermata Entra: "Non ora" bianco sottolineato (altrove i tasti di testo sono verdi).
- Home: quando i lavori di oggi sono tutti fatti, "Oggi" sparisce e compare "Domani" con Inizia/Fatto sui lavori di domani: facile segnare fatto un lavoro di domani per sbaglio.
- Il messaggio in basso copre per qualche secondo i tasti Vai/Inizia/Fatto della carta.
- Guida, ricerca: "chiave" trova "Note su un cliente" (parola dentro un testo), "Pro" trova 25 articoli (trova anche "promemoria", "problema"). Poco male.

### Sospetto, non verificato
- Profilo: aprendo "Chi deve pagare" con "Giorni in cui lavoro" aperta sopra, per due volte la riga aperta è finita 190 px sopra lo schermo (bisognava scorrere in su); alla terza prova e con i comandi diretti è andata bene (`rigaInCima`, `public/js/10b-profilo-e-impostazioni.js:54-59`). Da riprovare sul telefono vero.

---

## Controllato e a posto

- **Bordi:** `scrollWidth > innerWidth` mai vero, su tutte le schermate, a 375 e a 320, con testo Normale e Grande.
- **Tema chiaro:** giro completo di 20 schermate con misura del contrasto: nessun testo sotto soglia. Tema scuro: a posto.
- **Console:** nessun errore JavaScript dell'app durante il giro. Solo righe del browser di prova (script di Vite bloccato, vibrazione prima del primo tocco).
- **Nuovo lavoro a mano:** Nuovo → Nuovo lavoro → nome → Salva = 3 tocchi più il nome. Senza nome: "Scrivi il nome del cliente" in rosso sopra Salva. "Via " già scritto nell'indirizzo non viene salvato se resta vuoto.
- **Fatto** dalla carta (messaggio con "Metti le ore" e "Annulla"); **pagamento parziale** con messaggi chiari ("Scrivi quanto ti ha dato (es. 100)", "È più di quanto deve (80 €)"); **Pagato tutto** con Annulla.
- **Menu del lavoro** (tieni premuto / trascina): Segna come fatto, Sposta, Chiama, WhatsApp, Portami lì, Apri il lavoro, Apri la scheda, Nuovo lavoro — tutto chiaro.
- **Clienti:** ricerca (anche per via), messaggio quando non trova, Rubrica, Ordina, totali coerenti (Privati + Aziende + Condomini = Ti devono).
- **Conti:** Mese/Anno, spesa (aggiungi, controlli, elimina tenendo premuto + Annulla). Report avanzato chiuso senza account, aperto con la prova.
- **Preventivi:** nuovo, modifica, vista completa, Accettato/Rifiutato, Elimina, elenco vuoto spiegato.
- **Note, Conferme, Avvisi:** stati vuoti spiegati; aggiungi/elimina nota.
- **Profilo:** tutte le 12 voci. **Impostazioni:** tutte le voci; **Abbonamento** nei 5 stati (senza account, prova, Pro, prova finita, bloccato) e pagina "Passa a Pro". "Ricomincia da zero" è in fondo, sopra "Cerca aggiornamenti" (non toccato).
- **Ricerca nelle Impostazioni** (lente): "pagamento", "iva", "logo", "tasse", "colore", "disdire" trovano la voce giusta; parola sconosciuta: "Niente con «…». Prova con un'altra parola."
- **Guida:** elenco, ricerca (con messaggio quando non trova), articolo, Indietro un passo alla volta.
- **Indietro di Android:** chiude un foglio alla volta dappertutto, tranne "Entra" (S1).
- **Meteo** in home (striscia di 6 giorni), **"Dimmelo"** col puntino arancione.
- **Parla senza account:** apre "Entra", come deciso.

## Non controllato (non si poteva)

- Entrare con Google davvero, Parla e microfono, l'assistente, le Conferme piene, i preventivi fatti dall'assistente.
- WhatsApp veri, PDF scaricato, notifiche vere.
- Abbonamento con un account Pro vero (elenco pagamenti, Disdici): visto solo il disegno con `piano-finto`.
- Telefono vero: tastiera che copre i campi, gesti col dito, vibrazione.
- Cronometro (Inizia/Pausa/Fine) e questionario dei prezzi oltre la prima domanda: non percorsi fino in fondo.
- "Rivedi la guida iniziale", vista settimana del calendario: non aperti.

## Pulizia fatta nella scheda di prova

- Tolti: cliente "PROVA Uno" con il suo lavoro e i 2 pagamenti, la nota, la spesa e il preventivo di prova. Ora: 264 lavori, 34 spese, 0 preventivi, 0 note, come all'inizio; "Ti devono" 11.148 €.
- Rimessi: tema Scuro, colore Foglia, testo Normale; `piano-finto` tolto.
- Unica traccia rimasta: nel registro errori della scheda la riga "Non caricato: client" è salita da 9 a 11 volte (la scrive l'app a ogni ricarica nel browser di prova; non è un errore dell'app). Non ho usato "Cancella gli errori annotati".
- Nessun file del progetto toccato.
