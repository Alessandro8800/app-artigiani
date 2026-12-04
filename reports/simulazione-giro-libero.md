# Giro libero — 4 dicembre 2026

Prova a mano sui pezzi nuovi (pagamenti per lavoro, acconti, promemoria, costi, PDF),
facendo l'utente distratto, quello strano e quello che tocca tutto di corsa.
Data finta: `?oggi=2026-12-04` su 127.0.0.1, con i dati demo.

## Problemi gravi trovati (tutti sistemati)

| # | Cosa | Effetto | Stato |
|---|------|---------|-------|
| 1 | La versione pubblicata 4f0c50f trasformava in promemoria 23 lavori demo che avevano una nota | Lavori spariti dai conti, comparivano come promemoria | Sistemato: all'apertura l'app li rimette a posto. Il testo della nota di quei lavori è perso: ricaricare la demo lo riporta |
| 2 | Spese senza "modo" contate ogni mese | Costi gonfiati nei Conti | Sistemato: senza modo = spesa una volta sola |
| 3 | Un pagamento sbagliato (15.000 invece di 150) non si poteva correggere | Conti sbagliati per sempre | Sistemato: tocco sul pagamento nella scheda cliente → correggi o elimina, con Annulla |
| 4 | "Pagato in parte" accettava "-50" | Il debito del cliente saliva | Sistemato: cifre negative, zero, lettere o oltre un milione rifiutate ovunque (+ test fisso) |

## Problemi piccoli sistemati

- Agenda: il giorno mostrato all'apertura ora conta anche i promemoria.
- I promemoria non finiscono più nei conti del cliente.
- In Conferme, un pagamento registrato ha il suo "Annulla".

## Conti controllati a mano

- Novembre: 20 lavori, 3.952 € incassabili, 340 € di spese, 3.612 € di utile → uguale al calcolo a mano.
- Acconto più grande del lavoro: funziona. Lavoro cancellato: l'acconto torna a coprire il debito più vecchio.
- Costo per un cliente senza lavori: va nelle spese generali.
- Correzione pagamento: 1.070 → 0 dopo 15.000 sbagliati → 920 dopo correzione a 150 → Annulla torna a 15.000 → eliminato torna a 1.070. Tutto giusto.

## Stress

- 997 lavori, 456 pagamenti, 46 clienti (4 anni di lavoro): ridisegno completo 52 ms, Clienti 9 ms, Conti 11 ms.
- Nome cliente lunghissimo (100+ lettere) e indirizzo lunghissimo: niente esce dallo schermo.
- 8 tocchi rapidissimi su "fatto": il lavoro risulta fatto una volta, nessuna copia.
- Nessun "NaN" o "undefined" visibile in pagina, nessun errore in console.

## Verifiche finali

- Copione: 17/17 passi ok.
- Test automatici: 225/225.
- Build: ok.

## Verdetto

Pronta per una **prima versione di prova** da dare al fratello giardiniere.
I giri di simulazione 5, 6 e questo giro libero non hanno lasciato errori gravi aperti;
quelli trovati oggi erano su pezzi appena aggiunti e sono coperti da test.

Da tenere d'occhio nella prova vera: il riconoscimento della voce con nomi e frasi sue
(l'unica parte che le prove registrate non possono garantire al 100%), e togliere
il tasto "Carica demo" prima di consegnarla.
