# Simulazione — giro 4 (4/12/2026), dal 15 dicembre al 8 gennaio simulati

Stessi dati (Marco, 127.0.0.1, assistente vero).

## Va bene
- Voce: 5 frasi su 5, anche due spese in una frase ("120 di gasolio e 18 di filo"); "glicine finito, 2 ore" segna fatto con 2 ore.
- Sollecito WhatsApp dalla scheda: `wa.me/393331234567` (prima `39393…`), "Chiama" con +39.
- Conti di dicembre: incassati 130 €, 6 lavori fatti per 960 €, spese 138 €, guadagno all'ora 53 €.
- Gennaio: "6 clienti in ritardo · 2 da segnare", condominio Aurora in ritardo dopo la scadenza di dicembre.

## Corretto subito (era rotto da una mia correzione)
- [🔴] La scheda di un cliente che deve soldi non si apriva (errore in `tastiSollecito`, il numero per "Chiama" era sparito con la correzione di WhatsApp). Sistemato e coperto da un controllo automatico.

## Da sistemare
- [🟠] **Numero dei preventivi nel nuovo anno:** il primo del 2027 sarebbe "2027/004" (il contatore continua quello del 2026). Di solito si riparte da 2027/001.
- [🟠] **La nota del cliente non va sulla scheda:** "nota cliente Villa Toffolo: il cancello si apre col codice 4521, attenzione al cane" finisce nelle Note rapide come "[Villa Toffolo] …"; aprendo la scheda di Villa Toffolo il codice non c'è. Quando sei davanti al cancello lo cerchi lì.
- [🟡] **Testo del sollecito sbagliato:** "ti ricordo il pagamento di 150 € per 2 lavori", ma i 150 € sono solo il debito vecchio: il taglio erba da 60 € l'ha già pagato. Il cliente può rispondere "ma ho pagato!".
- [🟡] **Conti:** "In media ti pagano dopo — Nessun pagamento in questo periodo" anche se a dicembre ci sono stati due pagamenti (130 €).
- [🟡] **Schermo piccolo (360 px) con testo "Grande":** la testata di Clienti e di Conti e il tasto "Elimina" dei preventivi escono dal bordo di 8–16 px. Da guardare sul telefono vero.

## Corretto il 4/12/2026
- 🟠 Numero dei preventivi: riparte ogni anno (`nuovoNumeroPrev`): il primo del 2027 è 2027/001.
- 🟠 "Nota cliente …" per un cliente già tuo va nella sua scheda ("Nota salvata nella scheda di Villa Toffolo"); il codice del cancello si vede aprendo Villa Toffolo.
- 🟡 Pagamenti: se la cifra è esattamente il prezzo di un lavoro fatto e non pagato, paga quel lavoro (`registraPagamento`). "Rossi mi ha dato 60 €" paga il taglio erba: il sollecito dice "150 € per i lavori già fatti" e non più "per 2 lavori" (e mai "per da prima dell'app").
- 🟡 Conti: era la stessa causa (i pagamenti coprivano il debito vecchio, nessun lavoro di dicembre risultava pagato). La scritta ora dice "Nessun lavoro del periodo ancora pagato del tutto".
- 🟡 Telefono stretto con testo "Grande": i tasti della carta del preventivo si dividono lo spazio e il totale resta su una riga. Clienti e Conti, misurati a pagina ferma, stanno già dentro (prima avevo misurato durante l'animazione).
