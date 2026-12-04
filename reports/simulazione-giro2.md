# Simulazione — giro 2 (4/12/2026), fermata alla prima settimana

Utente finto Marco, dati di prova azzerati su 127.0.0.1, assistente vero. Giorni simulati: 4–9 dicembre 2026.

## Va bene
- Per iniziare: debito "rossi mario" + rubrica "Mario Rossi" = un cliente solo; X per togliere "Mamma"; condominio e pizzeria col tipo giusto.
- Profilo e questionario: campi stabili; prezzi di partenza che seguono la tariffa (35 €/ora).
- Assistente: 6 frasi su 6 capite (ore precise 8:00 e 14:00, condominio collegato al nome della rubrica, costo legato al cliente).
- Conferme: ogni carta mostra giorno, ora e prezzo; "Conferma" diretto senza via. "Vai" grigio senza via.
- Fatto con Annulla; "finito dalla De Nardi, 5 ore" → fatto con 5 ore; "Rossi mi ha dato 60 €" → pagato, resta il debito vecchio di 150 €.

## Da sistemare
- [🔴] **Doppio tocco su "Conferma" = lavoro doppio.** Mentre la carta sparisce il tasto si può ancora toccare: Pizzeria Da Gino e Villa Toffolo sono finiti due volte in agenda (due pallini nel calendario). Coi guanti il doppio tocco è facile. Poi "sposta la Toffolo a venerdì" ne ha spostato uno solo.
- [🟠] **"Oggi" non cambia se l'app resta aperta dopo mezzanotte.** La data di oggi si legge solo all'apertura (`OGGI` in 01). Su Android l'app resta spesso in memoria: il mattino dopo il calendario mostra ancora ieri, e "domani" detto a voce finisce sul giorno sbagliato. Al rientro nell'app (`visibilitychange`) la data va riletta.
- [🟡] "Villa Toffolo spostato": l'avviso non dice dove (meglio "spostato a venerdì 11").
- [🟡] "mercoledì Villa Toffolo raccolta foglie tutto il giorno" → durata 2 ore (quella solita): "tutto il giorno" dovrebbe diventare una giornata intera.
- [🟡] Questionario, prova finale: le voci arrotondate una per una non tornano col totale ("Lavoro 32 € · Minimo 19 €" = 51, totale 50).
- [🟡] Questionario, regole: "Arrotondo a 5 €" è già acceso di partenza; chi lo tocca pensando di accenderlo lo spegne.

## Corretto il 4/12/2026
- 🔴 Doppio tocco su "Conferma": la carta che sta sparendo non si tocca più (`cartaGiaFatta`, `pointer-events: none`). Provato: 3 tocchi di fila = 1 lavoro.
- 🟠 "Oggi" dopo mezzanotte: `aggiornaOggi()` rilegge la data quando rientri nell'app e ogni 5 minuti; se guardavi oggi passi al giorno nuovo. Provato: dal 4 al 5 dicembre, "domani" = 6.
- 🟡 "Spostato a venerdì 11 dicembre".
- 🟡 "tutto il giorno" / "una giornata" = le ore della tua giornata; "mezza giornata" = metà.
- 🟡 Prova del questionario: voci in euro interi che tornano col totale (l'arrotondamento va sulla voce del lavoro).
- 🟡 "Arrotondo a 5 €" spento di partenza.
