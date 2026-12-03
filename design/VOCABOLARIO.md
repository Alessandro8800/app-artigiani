# Vocabolario dei pezzi — regole uguali in tutta l'app

Scelte del titolare il 2/12/2026 dalla pagina `prove/vocabolario.html`, più due regole aggiunte insieme.
Ogni schermata nuova o rifatta segue queste regole. Si applicano una schermata alla volta,
partendo dal Calendario.

Gli stili che applicano le regole sono nel blocco **"VOCABOLARIO (02/12)"** in fondo a `public/css/stili.css`.

## Le regole

| # | Pezzo | Regola | Scelta |
|---|---|---|---|
| 1 | Bottone principale | Arancione pieno, **rettangolo arrotondato** (angoli `--raggio`, 10 px dal 3/12), come i campi da scrivere. Uno solo per schermata. | B |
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
- Rosso = **attenzione**: sei in ritardo (pagamento scaduto, avviso urgente) **oppure stai cancellando** (Elimina). Mai altro.
- Verde = **soldi entrati**.
- Blu = lavori da fare nel calendario (o il colore scelto per quel cliente).
- Grigio = fatto / passato / niente da fare.

**11. Tutto quello che si tocca è grande almeno 48 px** (`--tocco`), pensando ai guanti.
Il disegno può essere più piccolo (es. il cerchio di "Fatto"), ma l'area che si tocca no.
Le azioni che toccano i soldi ("Pagato") **e quelle che cancellano** ("Elimina") mostrano subito **"Annulla"** per qualche secondo.

## 18. Angoli: una scala sola (scelta B il 3/12 dalla pagina `prove/angoli.html`)

Prima c'erano 17 raggi diversi e il 41% delle forme era tondo pieno. Ora solo questi valori (variabili in `stili.css`):

| Raggio | Variabile | Dove |
|---|---|---|
| **0** (dritto) | — | Righe degli elenchi, strisce dentro un riquadro (come "OGGI"), separatori, ciò che tocca il bordo dello schermo. |
| **3** | — | Barrette dei grafici e delle tracce (Conti, cursori). |
| **6** | `--r-tag` | Etichette piccole: "Azienda", "da 55 giorni", "giorno 2 di 3", "In arrivo". |
| **10** | `--raggio` | Bottoni di tutte le famiglie, campi da scrivere, chip, barra di scelta, giorni del calendario. |
| **12** | `--r-carta` | Carte dentro un riquadro: il lavoro sotto il calendario, gli avvisi, le opzioni grandi. |
| **16** | `--r-box` | Riquadri della schermata: calendario, Parla, Conti, clienti, impostazioni, barra in basso. |
| **20** | `--r-foglio` | Gli angoli in alto dei fogli che salgono dal basso e le finestre al centro. |
| **tondo pieno** | — | Solo: cerchio di Fatto/Pagato, iniziali dei clienti, numeretti (29), interruttori, pallini dei colori, il tondino "i". |

**Tondi annidati:** dentro un riquadro l'angolo interno = esterno − margine (riquadro 16 con margine 4 → dentro 12).
Se il conto viene troppo piccolo, si usa il raggio della famiglia (bottoni 10).
**Niente pillole** per etichette, chip, barra in basso e cursori. Le regole sono nel blocco **"ANGOLI (03/12)"** in fondo a `stili.css`.

## 19. Salvare (scelta il 3/12)

- **Cose nuove** (lavoro, spesa, pagamento, nota, costo fisso): un solo tasto principale **"Salva"**, sempre visibile in fondo
  (mai da cercare scorrendo). La X in alto chiude.
- **Modificare una cosa che c'è già** (dettaglio lavoro, Modifica cliente, una spesa o un costo fisso già salvati, Impostazioni,
  Profilo): **nessun tasto Salva**. Ogni cambio si salva da solo e compare per un attimo **"Salvato"** nella testa
  (`segnaSalvato()` in `05-salvataggio-e-note-rapide.js`; le zone hanno l'attributo `data-autosalva`).
- **Le azioni che non sono "salvare"** tengono il loro verbo: "Pagato tutto", "Segna pagato", "Segna fatto", "Inizia", "Conferma"
  (cose dette a voce da confermare), "Salva e genera PDF".

## Famiglie di bottoni (scelte il 2/12 dalla pagina `prove/bottoni.html`: 3B 4C 6A 7A)

Ogni bottone dell'app appartiene a **una sola** di queste famiglie. Niente bottoni "a parte".
Gli stili sono nel blocco **"FAMIGLIE DI BOTTONI (02/12)"** in fondo a `public/css/stili.css`.

| # | Famiglia | Come è fatta | Dove |
|---|---|---|---|
| 12 | **Principale** | Arancione pieno, alto 52, angoli 10, scritta 17 grassetto. Uno per schermata. | Salva, Parla, Conferma, Aggiungi |
| 13 | **Secondario** | Scuro (`--carta`) con bordo sottile, alto 48, angoli 10, scritta chiara 15, icona arancione. | Messaggio, Chiama, Annulla, Nuova nota |
| 14 | **Barra di scelta** | Una barra scura con bordo, divisa in 2–3 pezzi alti 44; quello scelto è arancione pieno. Solo per **impostazioni con 2–3 voci fisse**. Con 4 voci o più si usa un elenco. | Tema, Grandezza del testo, Mese/Anno, Mattina/Pomeriggio, A un cliente / A un giorno |
| 15 | **Bottone con sola icona** | Quadrato 48 con angoli 10, scuro con bordo (è il secondario senza scritta). Icona bianca = normale, arancione = l'azione da fare (pieno arancione se è l'invio), rossa = elimina. | X dei fogli, modifica, microfono, invio, mese prima/dopo, − / + |
| 16 | **Scritta che si tocca** | Scritta arancione 15 grassetto, con freccia, area alta 48. Sempre **in un angolo** (Indietro in alto a sinistra, "Vedi tutti" a destra di un titolo), mai in mezzo al contenuto. | Indietro, Vedi tutti, Salta |
| 17 | **Elimina** | Come il secondario, ma con icona e scritta **rosse**. Solo **in fondo ai fogli**, mai vicino alle cifre rosse dei ritardi. Dopo il tocco compare "Annulla" (o una conferma). | Elimina lavoro, Elimina cliente, Elimina preventivo |

Restano come sono (non sono bottoni da famiglia):
- il **cerchio** di Fatto/Pagato (regola 3);
- le **pillole** (chip) dei suggerimenti che riempiono un campo: Taglio erba, 50 €, Oggi/Domani;
- le **righe** degli elenchi che si toccano per aprire (clienti, lavori, impostazioni) e i giorni del calendario;
- gli **interruttori** acceso/spento, i pallini del colore dell'app, i tondi con le iniziali, la barra in basso;
- la **barra rossa "Aggiorna app"** (verrà tolta).

## Da ricordare

- Il tema chiaro segue le stesse regole e va provato all'aperto, al sole.
- Stato per schermata:
  - [x] Calendario (2/12)
  - [x] Clienti (2/12): Messaggio e Chiama scuri con icona, Pagato = cerchio di Fatto, ricerca con angoli 14
  - [x] Conti (2/12): riquadri scuri con lineetta, spese grigie, "Guadagno" al posto di "Utile" e "Margine netto" (anche nel dettaglio lavoro e nella scheda cliente)
  - [x] Preventivi (2/12): WhatsApp, Annulla, Elimina scuri; bozza grigia; avviso senza emoji. Il bottone "Salva" ha angoli 14 e niente alone ovunque
  - [x] Fogli (2/12): emoji sostituite con icone a linea (`iconaLinea()` in 01-base), scelte e campi con angoli 14, microfono scuro, prezzo/IVA/note senza giallo, X piccole con area 48
  - [x] Famiglie di bottoni (2/12, regole 12-17) su tutta l'app. Conteggio con tutti i fogli aperti: da 109 aspetti diversi a 94; quelli rimasti sono righe, giorni del calendario, chip, pallini dei colori, interruttori e la barra in basso (non sono bottoni da famiglia), più le differenze volute di fondo (`--fondo-tasto`). Cambiati anche: Tema "Automatico" al posto di "Come il telefono"; "Elimina cliente" e "Elimina lavoro" in fondo ai fogli; frecce e spunte scritte (← ↷ ✓ ↺) sostituite da icone a linea.
  - [x] Carta del lavoro sotto il calendario (3/12, versione B di `prove/carta-lavoro-2.html`, al posto della A): "OGGI" in una striscia più scura con a destra quanti lavori e quanto valgono; ogni lavoro è una carta con la lineetta del colore del cliente a sinistra; sopra nome e prezzo, poi ora · lavoro, poi indirizzo; sotto un rettangolo diviso in tre, alto 48: **Vai** (apre il navigatore fino all'indirizzo; spento se non c'è), **Inizia** / tempo che scorre / Riprendi, **Fatto** col cerchietto. Stili nel blocco "CARTA DEL LAVORO (03/12)" in fondo a `stili.css`.
  - [x] Angoli (3/12, regola 18): scala unica applicata a tutta l'app; conteggio da 17 raggi diversi a 11.
  - [ ] Da decidere: il tondino "i" dei Preventivi (22 px, dentro le scritte) e il tasto unità "ore/giorni" della durata restano come sono.
- I **chip** (Taglio erba, 50 €, Oggi/Domani…) restano a **pillola**: pillola = un suggerimento che riempie un campo. Le **impostazioni** con 2–3 voci fisse usano invece la **barra di scelta** (regola 14).
- Decisi il 2/12: i **tondi con le iniziali** dei clienti restano così per ora (eccezione alla regola 3); la **barra rossa "Aggiorna app"** resta così perché in futuro verrà tolta.
