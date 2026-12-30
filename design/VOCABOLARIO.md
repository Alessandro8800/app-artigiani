# Vocabolario dei pezzi — regole uguali in tutta l'app

Scelte del titolare il 2/12/2026 dalla pagina `prove/vocabolario.html`, più due regole aggiunte insieme.
Ogni schermata nuova o rifatta segue queste regole. Si applicano una schermata alla volta,
partendo dal Calendario.

Gli stili che applicano le regole sono nel blocco **"VOCABOLARIO (02/12)"** di `public/css/02-nuovo-look.css`.
**Dal 19/12 gli stili sono divisi in 8 file** (`public/css/01-base.css` … `08-ultime-regole.css`), caricati in ordine da `index.html`:
vince la regola scritta più in basso, quindi l'ordine dei file non si cambia. Quando qui si dice "in fondo a `stili.css`" vuol dire negli ultimi file.
**Se una regola vecchia contraddice la 24 o la 27, vale la più nuova.**

## Le regole

| # | Pezzo | Regola | Scelta |
|---|---|---|---|
| 1 | Bottone principale | Arancione pieno, **rettangolo arrotondato** (angoli `--raggio`, 10 px dal 3/12), come i campi da scrivere. Uno solo per schermata. | B |
| 2 | Bottoni secondari | **Scuri** con bordo sottile, icona arancione, testo chiaro. Stessi angoli del principale. | A |
| 3 | Fatto / Pagato | ~~Cerchio vuoto = da fare~~ → dal 18/12 **la spunta di Fatto** (`CF_SEGNO`, sempre a linea), mai un cerchio vuoto: vale per ogni cosa da spuntare. Prima: **Cerchio** senza scritta: vuoto = da fare, pieno = fatto o pagato. Il cerchio si usa solo per gli stati. Dentro c'è sempre la spunta accennata; toccandolo salta, si riempie e la spunta si disegna (Pagato in Clienti, Fatto nella carta: dal 9/12 uguali). | A |
| 4 | Icone | **Solo a linea**, ovunque. Niente emoji. | A |
| 5 | Chiudere un foglio | **X in alto a destra**. La freccia a sinistra resta solo per "indietro" (scheda cliente, dettaglio lavoro). | A |
| 6 | Margini ai lati | **20 px** in tutte le schermate (`.gutter`). Da verificare sul telefono vero: se nomi o cifre vanno a capo, si torna a 16. | B |
| 7 | Riquadri coi numeri | **Scuri**, con una lineetta colorata a sinistra che dice il significato. | C |
| 8 | Sotto il calendario | ~~Solo icone~~ → dal 3/12: **riga degli avvisi con le parole** (solo se c'è qualcosa) e **3 tasti col nome**: Conferme, Note, Nuovo. | B (3/12) |
| 9 | Parole | Si dice sempre **"lavoro"** ("Nuovo lavoro"). In Conti un solo numero per il guadagno: **"Guadagno"**. | A |

## Regole aggiunte

**10. Ogni colore ha un solo significato, in tutta l'app.**
- Arancione = l'azione da fare, lo stato "fatto", le note e le conferme (colore dell'app).
- Giallo/ambra = **ti devono soldi** (non ancora in ritardo), o un avviso da controllare che non è urgente.
- Rosso = **attenzione**: sei in ritardo (pagamento scaduto, avviso urgente) **oppure stai cancellando** (Elimina). Mai altro.
- Verde = **soldi entrati**.
- Blu = lavori da fare nel calendario (o il colore scelto per quel cliente).
- Grigio = fatto / passato / niente da fare.

**11. Tutto quello che si tocca è grande almeno 48 px** (`--tocco`), pensando ai guanti. (21/12) Vale anche dove più sotto c'è scritto 44: le scelte (chip), Elimina e i tasti del giorno sono a 48; i tasti piccoli per disegno (icone in alto, colori, scritte da toccare, X) restano uguali a vedersi ma la zona che sente il dito è 48 (regole in fondo a `08-ultime-regole.css`).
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
| **tondo grande** | — | **Solo il tasto Parla** al centro della barra (64): unica eccezione voluta, perché è l'unica azione principale (scelta B del 3/12, `prove/tasto-parla.html`). Non usarlo per altro. |

**Tondi annidati:** dentro un riquadro l'angolo interno = esterno − margine (riquadro 16 con margine 4 → dentro 12).
Se il conto viene troppo piccolo, si usa il raggio della famiglia (bottoni 10).
**Niente pillole** per etichette, chip, barra in basso e cursori. Le regole sono nel blocco **"ANGOLI (03/12)"** in fondo a `stili.css`.

## 19. Salvare (scelta il 3/12)

- **Cose nuove** (lavoro, spesa, pagamento, nota, costo fisso): un solo tasto principale **"Salva"**, sempre visibile in fondo
  (mai da cercare scorrendo). La X in alto chiude.
- **Modificare una cosa che c'è già** (dettaglio lavoro, Modifica cliente, una spesa o un costo fisso già salvati, Impostazioni,
  Profilo): **nessun tasto Salva**. Ogni cambio si salva da solo e compare per un attimo **"Salvato"** nella testa
  (`segnaSalvato()` in `05-salvataggio.js`; le zone hanno l'attributo `data-autosalva`).
- **Le azioni che non sono "salvare"** tengono il loro verbo: "Pagato tutto", "Segna pagato", "Segna fatto", "Inizia", "Conferma"
  (cose dette a voce da confermare), "Salva e genera PDF".

## 20. Testi: una scala sola (3/12)

Prima c'erano 23 grandezze diverse, tutte fisse in pixel: per questo "Grandezza del testo" nelle Impostazioni non cambiava niente.
Ora ogni testo usa uno di questi 8 gradini (variabili in `stili.css`, blocco **"TESTI (03/12)"**), in misure relative:
Piccolo / Normale / Grande (90% / 100% / 112%) li cambiano tutti insieme.

| Gradino | Variabile | Dove |
|---|---|---|
| 13 (era 11 fino al 30/12: il titolare non vuole scritte sotto 13) | `--t-xs` | Etichette minime: giorni della settimana, "da 55 giorni", nomi nel calendario a settimane |
| 13 | `--t-s` | Sottotesti, spiegazioni, date |
| 15 | `--t-m` | Testo normale, tasti secondari |
| 17 | `--t-l` | Nomi nelle righe, tasto principale, **campi da scrivere** (mai sotto 17: l'iPhone ingrandisce la pagina sotto 16) |
| 20 | `--t-xl` | Titoli delle sezioni |
| 24 | `--t-2xl` | Titoli delle schermate e dei fogli |
| 30 | `--t-3xl` | Cifre importanti |
| 40 | `--t-4xl` | La cifra grande di Conti |

Le cifre hanno tutte la stessa larghezza (così in colonna stanno dritte). Restano in pixel solo le miniature delle anteprime nelle Impostazioni.
Mai scrivere `font-size: 14px`: si usa sempre un gradino.

## 21. Le parole (scelte il 3/12 dalla pagina `prove/testi.html`)

1. **Una cosa, una parola sola, ovunque.** Decise: **Azienda** (non più "Fabbrica"; i dati vecchi si aggiornano da soli
   con `aggiornaTipoAzienda()`), **Sposta** (non "Riprogramma"), **Ti devono** (non "Da incassare"), **eliminato**
   (non "annullato", "scartato", "rimosso"), **salvato** (non "registrato", "aggiunto").
2. **Sui tasti un verbo**, senza "+" scritti davanti: il + è un'icona (`iconaLinea('piu')`).
3. **Niente simboli dentro le parole**: ✓ ⚠️ 🔄 › → ↻ diventano icone a linea. Per un percorso si scrive "Impostazioni › Per iniziare".
4. **Niente parole da ufficio o da informatico**: AI, demo, browser, scenario, una tantum, stagionalità, stellare, elemento.
5. **Numeri come li dice una persona**: "8 h 3 min" (`fmtDurata`), "5 €/m" e "5,5 €/m", "€/ora", "7 giorni", "−61,10 €", "1–3 mesi".
6. **Quando qualcosa non va, dire cosa fare**: "Scrivi il prezzo così: 80 oppure 80,50", non "Prezzo non valido".
7. **Scritte corte senza punto finale; spiegazioni intere col punto.** Maiuscola solo all'inizio.
8. **Mai note per noi dentro l'app** ("servono per Google Play", "zona di prova").

Dove serve una spiegazione si usa il **tondino "i"** (`prev-info-btn` + `apriPrevInfo`), non una parentesi lunga.

## 22. Barra in basso (scelta C il 3/12, pagine `prove/barra-2.html` e `prove/home-c.html`)

Piatta, attaccata al fondo, larga tutto lo schermo, **5 posti**: Calendario, Clienti, **Parla** (al centro, quadrato arancione rialzato),
Conti, Preventivi. La scheda attiva ha la **lineetta arancione** sul bordo in alto. Parla fa la cosa giusta per la schermata:
in Preventivi fa il preventivo, altrove va all'assistente. Il Parla grande sotto il calendario e in Preventivi non c'è più;
"Scrivi invece di parlare" è dentro il riquadro di ascolto (in Preventivi: "Scrivi il preventivo"). Blocco "BARRA IN BASSO (03/12)".

## 23. Attese e tempi (scelta il 9/12 dalla pagina `prove/strisce-e-tempi.html`)

Ogni striscia, barra o animazione di attesa appartiene a **una sola di tre famiglie**. Una nuova attesa si sceglie da qui, non si inventa.

| Famiglia | Quando | Come si vede | Tempi |
|---|---|---|---|
| **A — "sta per succedere da solo"** | l'app farà una cosa tra poco, se non tocchi niente | lineetta sottile **arancione** che si riempie | silenzio del microfono: la barra ha sempre il suo posto (il riquadro non salta) e parte solo quando il telefono dice che la frase è finita (dopo **0,15 s**; se restano parole in sospeso, dopo **1,4 s**), si riempie in **0,8 s** (`PAUSA_MS`, `PAUSA_LUNGA_MS`, `BARRA_MS`). Avviso con **Annulla**: da 5 a 10 s secondo la lunghezza del testo; avviso senza tasti: da 2,5 a 6 s (`durataAvviso`). **Col dito sopra l'avviso il tempo si ferma** |
| **B — "sto lavorando"** | l'app aspetta qualcosa (l'AI, un file) | righe grigie con una luce che passa, oppure una rotellina piccola **dentro il bottone** | compare solo dopo **0,3 s** (se finisce prima, non si vede niente); se compare resta almeno **0,5 s**; dopo **10 s** aggiunge "Ci metto più del solito: c’è poco campo?" (`sagomaAI`) |
| **C — "pericoloso"** | eliminare qualcosa | "tieni premuto": il bottone si riempie di **rosso** | **1,3 s** (`tieniPremutoPer`); poi sempre Annulla |

Regole comuni:
- **Un solo ritmo**: tutto ciò che gira o pulsa in giro continuo dura **1,2 s** a giro (respiro del Parla, onde, luce delle righe grigie).
  La rotellina piccola gira in 0,8 s.
- Passaggi tra schermate e fogli: **0,15–0,3 s**. Mai più lenti.
- Niente barre "finte" che si riempiono senza un motivo; niente due attese della stessa cosa nello stesso momento.
- Se un tempo sembra sbagliato al telefono, si cambia il numero qui **e** nel codice, insieme.

Da dove vengono i numeri: Nielsen (0,1 s sembra immediato, 1 s non interrompe il pensiero, 10 s è il limite dell'attenzione);
Material Design e Apple (indicatori di attesa mostrati solo dopo un attimo e tenuti abbastanza da non lampeggiare; transizioni 150–300 ms);
assistenti vocali (fine frase dopo 0,5–1 s di silenzio); WCAG 2.2.1 (un messaggio a tempo si deve poter fermare: per questo il dito lo ferma).

## 24. Meno roba, più calma (scelta il 16/12)

Il titolare la vuole come strada per tutta l'app. Il modello è la pagina `prove/profilo-prima-dopo/` ("la grafica è bellissima, questo volevo").
È nata dalla revisione a occhi nuovi in `prove/revisione-occhi-nuovi/`, con le foto di tutte le schermate e i consigli.
Il tema principale è lo **scuro**: le prove si fanno lì.
Se una regola qui sotto contraddice una regola più vecchia, vale questa. Si applica **una schermata alla volta**, senza fretta.

1. **Si toglie, non si aggiunge.** Prima di mettere una cosa nuova si chiede: "posso toglierne una?".
2. **Righe, non scatole.** Un elenco è fatto di righe separate da una **linea sottile** (`--linea`), senza bordo intorno e senza ombra.
   Al massimo **2 riquadri** per schermata, mai uno dentro l'altro. Il riquadro si tiene per la cosa più importante (es. "La tua attività", "Ti deve 60 €").
3. **Mostra il valore, non il cassetto.** Ogni riga ha il nome a sinistra, il **valore in grigio a destra** e la freccia ›.
   ~~Toccandola si apre una pagina sua. Niente righe che si aprono in giù.~~ Dal 18/12 (regola 27): la riga **si apre sotto, a tendina**, una alla volta, con la freccia ›; la freccia ↗ solo per le righe che portano in un'altra schermata.
4. **Il grassetto è raro.** I nomi delle righe sono a peso normale (500). Il grassetto (700) si usa solo per i titoli delle pagine, le cifre importanti e i nomi che contano (il cliente, la ditta).
5. **Titoli di gruppo piccoli e grigi**: 13, peso 600, `--testo-3`, niente MAIUSCOLO. Tra un gruppo e l'altro 32 di spazio; dentro un gruppo le righe sono attaccate (alte almeno 56).
6. **L'arancione nel testo** si usa solo per due cose: quello che **manca davvero** ("Da fare", "Da scegliere") e le scritte che si toccano ("Cambia il testo", "Indietro").
7. **Niente frasi che spiegano lo schermo**, niente contatori del tipo "0 di 3 completati". Se una cosa ha bisogno di spiegazione si cambia la cosa. Al massimo una riga grigia corta.
8. **Il vuoto non si mostra.** Caselle con "—", grafici con un solo mese, tasti spenti, liste vuote: si nascondono finché non c'è qualcosa.
9. **Le cose rare dietro "Altro"**, in fondo. Quello che si usa ogni giorno sta in alto.
10. **Un solo tasto pieno per schermata** (regola 1). Una scelta già fatta non sembra un tasto pieno: ha il bordo o la spunta.
11. **Far vedere com'è davvero**: i messaggi già riempiti come arrivano su WhatsApp (nome e cifra d'esempio), mai parole tra {graffe} davanti all'utente.
12. **Un tipo di risposta per ogni cosa (17/12).** Per rispondere a una domanda con 2-3 risposte corte (anche con una riga piccola sotto, es. "Sì · tasse al 5%") si usa la **barra divisa in parti**; solo se le risposte sono troppo lunghe per stare affiancate si usano **righe con la spunta**. Un **numero piccolo** (giorni, percentuali) si cambia con **− e +**; una **cifra grande** (euro all’anno) si **scrive** nel campo. Vetrina: `prove/pezzi/`.

Stato:
- [x] Profilo: tutto rifatto coi pezzi (17/12, ramo `meno-roba`, come la prova `prove/profilo-tutto`): elenco coi nomi mai a capo e valori corti, tutte le 12 pagine, la persona di "Chi lavora con te" in una pagina sua
- [x] Impostazioni: rifatte coi pezzi (17/12 sera, ramo `meno-roba`, come la prova `prove/impostazioni-tutto`): elenco come il Profilo, ogni voce una pagina; Notifiche com'erano ma nello stile nuovo
- [x] Clienti: rifatti coi pezzi (17/12 sera, ramo `meno-roba`, come la prova `prove/clienti-tutto`): elenco a righe con Pagato = la spunta di Fatto, ordine in un foglio, scheda senza riquadri con l'alone in cima, pagamento, Nuovo/Modifica cliente coi campi a linea, rubrica e menu rapido a righe
- [x] Prima pagina e lavoro: rifatti coi pezzi (17/12 sera, ramo `meno-roba`, come la prova `prove/home-tutto`): calendario, avvisi e Conferme/Note/Nuovo senza scatole, carte senza riquadro (lineetta del colore, Vai · Inizia · Fatto), promemoria con la spunta di Fatto, un solo menu tenendo premuta la carta; Nuovo lavoro coi campi a linea, i giorni a barra con Altro giorno e Più giorni, l'ora a barra; il lavoro a righe che aprono una pagina sua; nel lavoro fatto la Durata in ore o in giorni
- [x] Conti: rifatti coi pezzi (17/12 sera, come la prova `prove/conti-tutto`): il guadagno come cifra grande con l'alone in cima (colore scelto, oro col traguardo superato, rosso in perdita), colonne e righe con le linee sottili, grafico senza scatola, Tasse e INPS e Report come pagine senza riquadri; Spesa con "Cos’è" scritto a mano e le spese veloci sotto, solo Salva; costo fisso come pagina coi campi a linea e le barre divise
- [x] Preventivi: rifatti coi pezzi (17/12 sera, come la prova `prove/preventivi-tutto`): righe al posto delle carte coi tre tasti, divise in Da mandare / Aspettano risposta / Accettati / Rifiutati, il menu tenendo premuta la riga (come la carta della home); nuovo preventivo coi campi a linea, voci a righe, totale grande, Pagamento e Tempi con la spunta di Fatto, Scarta tenendo premuto; preventivo intero col foglio bianco, Manda su WhatsApp pieno e le righe sotto, Elimina tenendo premuto
- [x] Finestre piccole: rifatte coi pezzi (17/12 sera, come la prova `prove/finestre-tutto`): Avvisi, Cosa vuoi aggiungere, Note rapide, Nuova nota, Nuovo pagamento, Conferme, Sposta, Promemoria, Rimasti indietro e Quanto ti deve con righe senza riquadri, un tasto scritto per riga, la spunta di Fatto (`CF_SEGNO` in `01-base-conti-e-clienti.js`), le scelte a barra
- [x] Guida, Questionario prezzi, Per iniziare, Notifiche (19/12, prova `prove/schermate-minori`)
- [x] Tutte le schermate col nuovo stile (19/12): Profilo, Impostazioni, Clienti, Conti, Preventivi e scheda del lavoro anche a tendine (regola 27)

## 27. Tendine e linea luminosa (scelte dal 18/12 al 19/12, prove `profilo-nuovo`, `impostazioni-tendine`, `clienti-nuovo`, `conti-preventivi-nuovo`, `lavoro-nuovo`)

- **La linea che sfuma ai lati con la luce sotto** è il segno dell'app: sotto la riga aperta, sotto la casella che stai usando e sotto la carta della cifra importante ("Ti devono", il guadagno, "Aspettano risposta", il prezzo del lavoro fatto).
- **Tendine**: Profilo, Impostazioni, scheda cliente (Pagamenti, Lavori), Conti (Spese dei lavori, Spese dell'attività, Costi fissi, con sotto la barra dritta nei tre colori), Preventivi (Già decisi), scheda del lavoro (Orario, Prezzo, Costi, Cosa c'è da fare, Note), pagine della Guida. Una aperta alla volta, la riga aperta sale in cima, il totale scritto sulla riga ("810 € · 5"), dentro "Vedi tutte" scritto invece del riquadro "Mostra altri".
- **Frecce**: › = si apre sotto; ↗ = porta in un'altra schermata (es. Guida completa, Report avanzato, "Rispondi nel Profilo").
- **Caselle a linea**, tutte uguali: niente riquadro, solo la linea sotto con le estremità appena rialzate; quando la tocchi la linea diventa arancio con la luce piccola sotto. Vale anche per Cerca.
- **Si salva da solo** nelle modifiche (Modifica cliente, scheda del lavoro, Profilo): niente Salva, si esce con Indietro; un cliente nuovo nasce quando scrivi il nome.
- **Elimina** sempre in fondo, rosso, col cestino e "· tieni premuto" (regola 26); Ricomincia da zero è l'ultima riga del suo gruppo, in rosso.
- **Finestre piccole** (Quanto ti deve?, Nuova spesa, Scegli il giorno, Sposta…) compaiono **al centro del telefono** (19/12 sera, il titolare: "lo voglio ovunque nel mezzo"). Solo i fogli grandi salgono dal basso.
- **Un solo calendario per scegliere un giorno**, con conferma: tocchi il giorno, poi il tasto "Sposta a Dom 20 dic" (scelta del titolare il 19/12).
- **L'indietro del telefono** torna sempre di un passo: dal lavoro aperto dal giorno torna al giorno, dalla scheda cliente aperta dal lavoro torna al lavoro.

## 28. Elenchi, stelle e scelte (19/12 sera, il titolare)

- **Elenchi lunghi**: 3 righe e poi "Mostra altri" (lavori della Spesa, spese dei lavori nei Conti, spese di una categoria).
- **Le stelle**: in ogni elenco del Profilo (Lavori più comuni, Spese dell'attività, Spese dei lavori, Costi fissi) al massimo **5 con la stella**, che si vedono subito come tasti; le altre dietro **"··· Altri N"**.
- **Aggiungere una parola**: nelle caselle "Aggiungi…" appena scrivi compare a destra un **tondo arancio con la freccia →** (mai la scritta "Aggiungi"); va anche l'Invio.
- **Scelte da accendere/spegnere** (es. "Avvisami il giorno prima"): il pallino con la spunta di Fatto a sinistra della scritta; spento come Fatto da fare, acceso come Fatto toccato.
- **"✓ salvato"** piccolo, arancio, sulla riga a destra, solo quando hai finito di scrivere (tocchi fuori, Invio, casella dopo).
- **Cerca** sempre come nei Clienti: lente a sinistra, una sola linea sotto.
- **Scelte a barra** (2 o 3 riquadri in fila): Di un lavoro / Dell'attività / Costo fisso; Forfettario / Ordinario; Ogni mese / Ogni 3 mesi / Personalizzato.
- **Personalizzato** apre al centro una finestrella con i 12 riquadri piccoli dei mesi (da "1 mese" a "1 anno"), come il calendario.
- **Categorie in cima** nei moduli di spesa e costo fisso, a tasti che vanno a capo.

## 25. Un solo pacchetto di icone (scelto il 18/12 dalla pagina `prove/icone/`)

- Tutte le icone vengono da **`public/js/00b-icone.js`**: icone **Lucide** (gratuite, licenza ISC: la nota resta in cima al file), a linea, spessore 2, punte tonde.
- **Un disegno per ogni significato**: si usa `icona(nome)` (l'icona intera) o `ICONE[nome]` (solo il disegno, dentro un `<svg>` già pronto). `iconaLinea()` resta per i nomi vecchi.
- **Il nome "Dimmelo"** si scrive sempre con la D grande e il **puntino della i arancione** (`#ff7e3d`, come il punto del logo). Lo fa l'app da sola (`segnaMarchio`, stile `.marchio-i`): basta scrivere "Dimmelo" nel testo. La scritta grande (apertura, schermata Entra) è `.marchio`.
- **WhatsApp** è il logo vero (Simple Icons), ma **dello stesso colore** delle altre icone: niente verde.
- Coppie che non si confondono: Spesa (scontrino con l'euro) / Costo fisso (frecce che tornano) / Costo di un lavoro (monete); Nuovo lavoro (calendario col +) / Sposta (calendario con le frecce).
- Un'icona nuova si prende da Lucide e si aggiunge al file, mai disegnata a mano. Restano fuori: la spunta di Fatto (`CF_SEGNO`), il logo dell'app, la medaglia dei Conti.

## 26. Solo 5 tipi di tasto (scelti il 18/12 dalla pagina `prove/tasti/`)

1. **Pieno**: arancione, largo, uno solo per pagina, in fondo. Spento = grigio.
2. **Scritto**: parola arancione (con icona se aiuta), senza scatola né bordo, alto 44. Da solo in fondo sta al centro. Eccezione: accanto a una barra di Scelta (Altro giorno / Più giorni sotto i 3 giorni) resta a casella, scritta dritta al centro.
3. **Elimina**: rosso, sempre col cestino e "· tieni premuto", in fondo e al centro, mai in un riquadro.
4. **Scelta**: barra divisa (2-4 voci) o chip; la scelta ha il contorno arancione.
5. **Solo icona**: ✕, indietro, matita, +, filtri: senza cornice né quadrato.
- Mai due Pieni vicini. Pannello del giorno: Nuovo lavoro e Nuova nota su una riga, Sposta al centro sotto.
- Gli stili stanno nel blocco **TASTI UGUALI** di `public/css/07-tasti-e-pagine.css`.

## Famiglie di bottoni (scelte il 2/12 dalla pagina `prove/bottoni.html`: 3B 4C 6A 7A)

Ogni bottone dell'app appartiene a **una sola** di queste famiglie. Niente bottoni "a parte".
Gli stili sono nel blocco **"FAMIGLIE DI BOTTONI (02/12)"** di `public/css/03-regole-comuni.css`.

| # | Famiglia | Come è fatta | Dove |
|---|---|---|---|
| 12 | **Principale** | Arancione pieno, alto 52, angoli 10, scritta 17 grassetto. Uno per schermata. | Salva, Parla, Conferma, Aggiungi |
| 13 | **Secondario** | Scuro (`--carta`) con bordo sottile, alto 48, angoli 10, scritta chiara 15, icona arancione. | Messaggio, Chiama, Annulla, Nuova nota |
| 14 | **Barra di scelta** | Una barra scura con bordo, divisa in 2–3 pezzi alti 44; quello scelto è arancione pieno. Solo per **impostazioni con 2–3 voci fisse**. Con 4 voci o più si usa un elenco. Unica eccezione (9/12): "Dove la metto?" della nota, 4 voci corte in 2 righe. | Tema, Grandezza del testo, Mese/Anno, Solo nota / A un cliente / A un lavoro / A un giorno |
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
  - [x] Tasti con icona in alto (3/12, famiglia 15): Profilo, Impostazioni, Rubrica, Nuovo cliente, Indietro/+/Modifica della scheda cliente
    tutti uguali (48, fondo scuro, icona 22 con linea 2). Bianchi; arancioni solo per "nuovo". Rubrica ora disegnata come rubrica con la persona.
  - [ ] Da decidere: il tondino "i" dei Preventivi (22 px, dentro le scritte) e il tasto unità "ore/giorni" della durata restano come sono.
- I **chip** (Taglio erba, 50 €, Oggi/Domani…) restano a **pillola**: pillola = un suggerimento che riempie un campo. Le **impostazioni** con 2–3 voci fisse usano invece la **barra di scelta** (regola 14).
- Decisi il 2/12: i **tondi con le iniziali** dei clienti restano così per ora (eccezione alla regola 3); la **barra rossa "Aggiorna app"** resta così perché in futuro verrà tolta.
