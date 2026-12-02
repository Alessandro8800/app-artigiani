# Vocabolario dei pezzi — regole uguali in tutta l'app

Scelte del titolare il 2/12/2026 dalla pagina `prove/vocabolario.html`, più due regole aggiunte insieme.
Ogni schermata nuova o rifatta segue queste regole. Si applicano una schermata alla volta,
partendo dal Calendario.

Gli stili che applicano le regole sono nel blocco **"VOCABOLARIO (02/12)"** in fondo a `public/css/stili.css`.

## Le regole

| # | Pezzo | Regola | Scelta |
|---|---|---|---|
| 1 | Bottone principale | Arancione pieno, **rettangolo arrotondato** (angoli `--raggio`, 14 px), come i campi da scrivere. Uno solo per schermata. | B |
| 2 | Bottoni secondari | **Scuri** con bordo sottile, icona arancione, testo chiaro. Stessi angoli del principale. | A |
| 3 | Fatto / Pagato | **Cerchio** senza scritta: vuoto = da fare, pieno = fatto o pagato. Il cerchio si usa solo per gli stati. | A |
| 4 | Icone | **Solo a linea**, ovunque. Niente emoji. | A |
| 5 | Chiudere un foglio | **X in alto a destra**. La freccia a sinistra resta solo per "indietro" (scheda cliente, dettaglio lavoro). | A |
| 6 | Margini ai lati | **20 px** in tutte le schermate (`.gutter`). Da verificare sul telefono vero: se nomi o cifre vanno a capo, si torna a 16. | B |
| 7 | Riquadri coi numeri | **Scuri**, con una lineetta colorata a sinistra che dice il significato. | C |
| 8 | Icone sotto "Parla" | **Solo icone**. Nei primi giorni (prime 10 aperture) hanno il nome sotto; tenendo il dito sopra compare il nome. | A + aiuto |
| 9 | Parole | Si dice sempre **"lavoro"** ("Nuovo lavoro"). In Conti un solo numero per il guadagno: **"Guadagno"**. | A |

## Regole aggiunte

**10. Ogni colore ha un solo significato, in tutta l'app.**
- Arancione = l'azione da fare, lo stato "fatto", le note e le conferme (colore dell'app).
- Giallo/ambra = **ti devono soldi** (non ancora in ritardo), o un avviso da controllare che non è urgente.
- Rosso = **sei in ritardo** (pagamento scaduto, avviso urgente).
- Verde = **soldi entrati**.
- Blu = lavori da fare nel calendario (o il colore scelto per quel cliente).
- Grigio = fatto / passato / niente da fare.

**11. Tutto quello che si tocca è grande almeno 48 px** (`--tocco`), pensando ai guanti.
Il disegno può essere più piccolo (es. il cerchio di "Fatto"), ma l'area che si tocca no.
Le azioni che toccano i soldi ("Pagato") mostrano subito **"Annulla"** per qualche secondo.

## Da ricordare

- Il tema chiaro segue le stesse regole e va provato all'aperto, al sole.
- Stato per schermata:
  - [x] Calendario (2/12)
  - [x] Clienti (2/12): Messaggio e Chiama scuri con icona, Pagato = cerchio di Fatto, ricerca con angoli 14
  - [x] Conti (2/12): riquadri scuri con lineetta, spese grigie, "Guadagno" al posto di "Utile" e "Margine netto" (anche nel dettaglio lavoro e nella scheda cliente)
  - [x] Preventivi (2/12): WhatsApp, Annulla, Elimina scuri; bozza grigia; avviso senza emoji. Il bottone "Salva" ha angoli 14 e niente alone ovunque
  - [x] Fogli (2/12): emoji sostituite con icone a linea (`iconaLinea()` in 01-base), scelte e campi con angoli 14, microfono scuro, prezzo/IVA/note senza giallo, X piccole con area 48
- I **chip di scelta** (Taglio erba, 50 €, Oggi/Domani…) restano a **pillola**: pillola = qualcosa da scegliere, rettangolo = azione.
- Decisi il 2/12: i **tondi con le iniziali** dei clienti restano così per ora (eccezione alla regola 3); la **barra rossa "Aggiorna app"** resta così perché in futuro verrà tolta.
