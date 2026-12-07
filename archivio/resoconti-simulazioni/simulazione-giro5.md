# Simulazione — giro 5 (4/12/2026): i pezzi mai toccati

Stessi dati (Marco, 127.0.0.1, assistente vero). Regola del giro: mi fermo sui gravi, li correggo e vado avanti.

## Gravi trovati e già corretti
- [🔴] **La copia dei dati non salvava tutto.** Mancavano preventivi, prezzi del questionario, Profilo (nome, P.IVA, IVA), note rapide, spese che si ripetono, conferme. Con un ripristino si perdevano. Ora la copia (versione 2) contiene tutte le 21 parti salvate sul telefono e il ripristino le rimette tutte e riapre l'app. Provato: copia → "Ricomincia da zero" → ripristino → tornano 10 lavori, 3 preventivi, nota rapida, Profilo con IVA 22%, prezzi, codice del cancello. Le copie vecchie (versione 1) si leggono come prima.
- [🔴] **Alcune scelte del Profilo si perdevano a ogni apertura:** giorni in cui lavori, tipi di cliente, tipi di spesa, lavori più comuni, giorni di ritardo (arancione/rosso), colori. Non erano salvate da nessuna parte. Provato prima: cambiate, app riaperta, tornate come all'inizio. Ora sono salvate insieme alle altre impostazioni del lavoro (stessa chiave, nessuna chiave nuova).
- [🟠] **Preventivo mandato e poi cambiato restava "Mandato"** (errore mio del giro 3): ora con una modifica torna "Bozza", perché la versione nuova non l'hai ancora mandata.

## Medi e piccoli
- [🟡] Corretto: "ci vogliono tre giorni" / "2 giornate" ora sono tre/due giornate intere (prima 2 ore).
- [🟡] **"Ogni mese pago 45 € di assicurazione"** diventa una spesa sola chiamata "assicurazione furgone, ogni mese", non una spesa che si ripete ogni mese (le spese ripetute a voce non ci sono).
- [🟡] **"Elimina lavoro"**: un tocco fa partire 5 secondi con "Annulla, non eliminare" (voluto), ma il tasto non lo dice; "Elimina cliente" invece dice "tieni premuto". Due modi diversi per la stessa cosa.

## Va bene
- Elimina cliente tenendo premuto, con Annulla che lo rimette.
- Promemoria a voce ("ricordami venerdì di comprare il concime") → promemoria di venerdì 11.
- Acconto ("mi ha dato un acconto di 300") registrato; "stacco, domani continuo" salta il sabato quando non lavori.
- "Vuole anche la potatura dei due ulivi" → propone di aggiungerla al lavoro già in agenda.
