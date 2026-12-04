# Simulazione — giro 3 (4/12/2026), dal 10 al 12 dicembre simulati

Stessi dati del giro 2 (Marco, 127.0.0.1, assistente vero). Fermata dopo il primo preventivo vero.

## Va bene
- Dopo qualche giorno senza segnare: "2 clienti in ritardo · 3 da segnare"; il foglio Avvisi e "Rimasti indietro" (Fatto, Oggi, Domani, Altro giorno) funzionano.
- Cronometro: Inizia alle 14:05, Fatto alle 16:35 → 2,5 ore segnate sul lavoro.
- Preventivo a voce con i prezzi impostati: chiede la misura del prato (risposte da toccare), poi usa il listino (siepe 90 €, prato 200 m² 37 €, scarti 35 €), etichette verdi "Dal tuo listino", IVA 22% nel totale.
- Messaggio WhatsApp del preventivo ben fatto (voci, imponibile, IVA, totale, note).

## Da sistemare
- [🔴] **WhatsApp al numero sbagliato.** Preventivo: il numero va senza prefisso (`wa.me/3485556677`) → WhatsApp lo legge come estero (34 = Spagna). Solleciti in Clienti: aggiunge sempre "39", anche ai numeri della rubrica che hanno già "+39" → `wa.me/39393331234567`. In tutti e due i casi il messaggio non arriva. Serve un modo unico di scrivere il numero (con 39 una volta sola).
- [🟠] **"Salva e genera PDF" non fa il PDF** e segna il preventivo "Mandato": torna all'elenco con "Preventivo salvato". Il preventivo risulta mandato anche se non è uscito dal telefono ("N da mandare" non lo conta più).
- [🟡] **Due totali diversi:** nell'anteprima "Totale + IVA 22% 197,64 €", nella carta dell'elenco "162 €" (senza IVA). Inoltre "Totale + IVA 22%" si può leggere come "a questo totale aggiungi l'IVA": meglio "Totale con IVA 22%".
- [🟡] Nota del preventivo: "superficie del prato (stimata 200 m²)" anche se i 200 m² li ha detti Marco toccando la risposta.
- [🟡] In "Rimasti indietro", spostando un lavoro a "Domani" non compare nessun avviso (resta quello di prima): meglio "Giulia Bianchi spostata a domani".

## Corretto il 4/12/2026
- 🔴 WhatsApp: `numeroWhatsApp()` unico per preventivi e solleciti (39 una volta sola, anche con "+39"/"0039"; estero lasciato com'è). Provato: `wa.me/390438998877`.
- 🟠 "Salva e genera PDF" salva e apre il documento (Stampa / PDF, WhatsApp). Resta "Bozza"; diventa "Mandato" solo con WhatsApp o Stampa/PDF. Toccando la carta in elenco si riapre il documento.
- 🟡 Un totale solo: "Totale con IVA 22%" nell'anteprima e la stessa cifra sulla carta dell'elenco.
- 🟡 Le misure dette dal giardiniere non sono più "stimate" nella nota; l'assistente non scrive più "Importi senza IVA" nella nota.
- 🟡 "Rimasti indietro": "Giulia Bianchi spostato a domani".
- In più: il cliente nominato nel preventivo scritto ("Preventivo per Pizzeria Da Gino: …") va da solo nel campo Cliente (prima WhatsApp si bloccava con "Aggiungi il nome del cliente").
