# Test spinto — rapporto (02/12)

## Come è stato fatto
- **Dove:** solo sul database di prova su `localhost`. I tuoi dati non sono stati toccati.
- **Pulsanti:** uno script ha aperto le schermate e cliccato ogni pulsante visibile, registrando ogni errore con il pulsante che l'ha causato.
- **Testi:** in ogni schermata ho cercato parole che non devono comparire mai (`NaN`, `undefined`, `null`, `[object Object]`, `Invalid Date`).

## Risultati
- **App vuota:** 259 pulsanti cliccati. Nessun errore di programma.
- **App con dati** (24 clienti, 92 lavori, 35 pagamenti, 14 spese, 2 spese ricorrenti, note, voci nell'inbox): circa 1200 pulsanti in due passate. Nessun errore di programma, dopo aver corretto i dati di prova (vedi sotto).
- **Testi:** nessuna parola sbagliata in 6 schermate e 5 viste del calendario.
- **Ricomincia da zero:** riparte vuota e senza errori.

## Bug trovati e sistemati
- **Scheda cliente che non si apriva** se il telefono era salvato come elenco invece che come testo. Il codice ora legge il telefono in entrambi i modi, in 3 punti. Verificato nel browser: la scheda si apre. (Nell'uso normale l'app salva il telefono come testo, quindi il problema si presenta solo con dati in forma sbagliata, per esempio da un backup vecchio.)

## Schermo nero che dura pochissimo: non riprodotto
- Nessuno dei test l'ha fatto comparire.
- Ho controllato i pannelli scuri (overlay): tutti partono nascosti e non restano visibili.
- Due possibili cause, da confermare:
  1. **Apertura dell'app installata:** la schermata di avvio del telefono usa lo sfondo bianco (`background_color` nel manifest), mentre l'app è scura se il telefono è in modalità scura.
  2. **Riavvio o ricaricamento:** per un attimo la pagina è vuota, prima che i dati vengano disegnati.
- Non ho cambiato nulla su queste due cause, perché non posso verificarle senza il telefono.

**Mi serve sapere:**
- Quando succede? (apertura dell'app, cambio schermata, dopo un aggiornamento, quando usi il microfono)
- Il telefono è in modalità chiara o scura?
- L'app è installata o la usi dal browser?
- Un breve video dello schermo aiuta moltissimo.

## Limiti di questo test
- Telefono reale: non testato (lista in `TEST-TELEFONO.md`).
- Parte AI con microfono e chiave vera: non testata.
- Vibrazione: il browser di prova la blocca, non è un difetto dell'app.
- Calcoli dei soldi e degli avvisi: coperti dai test automatici (83 test), non dal test a pulsanti.

## Bug noti non sistemati
- BUG-21 (basso impatto): un ridisegno in più dopo 4 secondi, senza effetti visibili. Vedi `BUGS.md`.

## Salva che non faceva niente (sistemato)
- **Sintomo:** dopo un lavoro salvato, il tasto Salva di un altro lavoro non faceva nulla e non mostrava errori.
- **Causa:** un blocco anti-doppio-clic restava attivo dopo il primo salvataggio. Si azzerava solo aprendo il foglio da un percorso specifico; dall'inbox no.
- **Correzione:** ogni apertura del foglio riabilita Salva. Verificato nel browser (due salvataggi di fila) e con un test.
- Durata e orario dei lavori: verificati salvati e riletti dopo il ricaricamento, sia dal calendario sia con i gesti veri.

## Scenari verificati sui risultati (non solo sugli errori)
Ogni scenario controlla i dati dopo l'azione.
- **Lavoro fatto:** diventa fatto e aumenta il dovuto del cliente del prezzo. OK
- **Incasso:** il dovuto va a zero e il pagamento viene registrato. OK
- **Sollecito:** il testo riporta nome, cifra e numero di lavori corretti. OK
- **Scarta:** il lavoro sparisce; "Annulla" lo rimette. OK
- **Riprogramma:** cambia la data. OK
- **Elimina cliente:** toglie solo i suoi lavori; gli altri restano. OK
- **Spesa:** aggiunta, cambiata, tolta. OK
- **Spesa ricorrente:** la scadenza passata avanza; si può togliere. OK
- **Note rapide:** segnata fatta, annullata, eliminata. OK
- **Cronometro:** parte, si mette in pausa, riprende, si ferma e registra le ore. OK
- **Preventivo:** bozza salvata ed eliminata. OK
- **Calendario:** cambio mese e 5 viste senza errori. OK
- **Testi:** nessuna parola rotta dopo le azioni. OK

## Non coperto
- **Inbox con l'AI** (dettatura e classificazione): serve la chiave e il microfono veri.
- **Modifica di un singolo lavoro già esistente**: il foglio in modalità modifica cambia il cliente.
- **Schermo nero**: non riprodotto (vedi sopra).
