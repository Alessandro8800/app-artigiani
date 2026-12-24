# Revisione 1 — I calcoli e i soldi

Fatta il 24/12/2026 sul ramo `meno-roba`. Solo lettura sul progetto.
Ho letto il codice dei calcoli e ho scritto 14 prove mie (300 conti a caso compresi), lanciate con vitest sui veri file di `public/js/`:
`C:\Users\Ale\AppData\Local\Temp\claude\s\798555539733\scratchpad\revisione\1-calcoli\verifica.test.js`.
I test del progetto passano tutti (52 file, 754 test).

**In una riga:** il cuore dei soldi (quanto deve un cliente, acconti, guadagno, mesi e anni, centesimi) è giusto.
Nessun problema che blocca. Ci sono 4 cose serie ai bordi (preventivi e tasse dell'ordinario, Piano del mese) e una decina di cose minori.

---

## BLOCCA

Nessuno.

---

## SERIO

### S1. Preventivo accettato a voce: il lavoro nasce col prezzo senza IVA e senza bollo
- **Dove:** `public/js/23-attrezzi.js:466` (`prezzo: arrotonda(p.totale || 0)`).
- **Cosa succede (provato):** regime ordinario, preventivo da 1.000 € + IVA 22%. Il foglio dato al cliente dice 1.220 €.
  Dico "Rossi ha accettato, si fa domani": il lavoro in calendario ha prezzo **1.000 €**. Quando Rossi paga 1.220 €,
  l'app segna 220 € "dati in più" e nei Conti mancano 220 € di lavori. Nel forfettario la differenza è il bollo:
  preventivo 302 €, lavoro 300 €.
  (`p.totale` è la somma delle voci; il totale vero lo calcola `totPrev(p)`, usato nell'elenco dei preventivi.)
  Stessa cifra senza IVA anche nell'elenco che legge l'assistente (`23-attrezzi.js:517`).
- **Come si sistema:** usare `arrotonda(totPrev(p))` al posto di `p.totale` in quelle due righe.

### S2. Riga del preventivo: "1.200" scritto a mano diventa 1,20 €
- **Dove:** `public/js/11b-preventivi.js:172` (`parseFloat(e.target.value.replace(',', '.'))`).
  Stesso difetto nelle caselle dei prezzi del questionario: `public/js/12-questionario-prezzi.js:505`.
- **Cosa succede:** nel resto dell'app "1.200" vuol dire milleduecento (`leggiPrezzo`, c'è anche il test). Nella riga
  del preventivo no: "1.200" → 1,20 €; "1.200,50" → 1,20 €. Il totale del preventivo scende di 1.198,80 € e, se non
  se ne accorge, il foglio parte così. (Verificato leggendo: `parseFloat("1.200")` dà 1.2. Non l'ho provato sullo schermo.)
- **Come si sistema:** leggere la casella con `leggiPrezzo` (come fa la rotella in `03b`), e se la cifra non va lasciarla com'era.

### S3. Regime ordinario: nei primi mesi dell'anno le tasse sono quasi zero
- **Dove:** `public/js/20-conti-calcoli.js:47-58` (`tasseOrdinario`) e `:250-252` (`reportMese`).
- **Cosa succede (provato):** il conto è fatto su quello che hai incassato *fino a oggi*, come se l'anno finisse oggi.
  Ordinario, 10 febbraio, 3.000 € incassati: "Tasse del 2027: circa 0 €" e nel Report "di ogni 100 €, 100 a te".
  Esempio a mano: ad aprile con 12.000 € incassati e 2.000 € di spese dice circa il 12%; a dicembre, con 36.000 €
  e 6.000 € di spese, è circa il 20%. Chi mette da parte seguendo l'app, per mezzo anno mette da parte troppo poco.
  Nel forfettario il problema non c'è (la percentuale è sempre la stessa: provato, 3.015 € su 30.000 €).
- **Come si sistema:** nell'ordinario, per l'anno in corso, stimare l'anno intero (incassi e spese fin qui ÷ giorni
  passati × 365) e applicare quella percentuale a quello incassato; oppure scrivere chiaro "sale durante l'anno".

### S4. Il Piano del mese manda all'assistente tre numeri con il nome sbagliato
- **Dove:** `public/js/25-piano-mese.js:68`, `:69`, `:64` (e `:49`).
- **Cosa succede (provato):** dicembre con 3 lavori fatti per 1.200 €, nessuno pagato, 200 € di costi dei lavori e
  100 € di spese dell'attività. All'assistente arriva:
  - `incassato: 1200` → sono i lavori fatti, non i soldi arrivati (qui gli incassi veri sono 0);
  - `spese: 200` e `guadagno: 900` → mancano i 100 € dell'attività, i conti non tornano (1.200 − 200 ≠ 900);
  - `tariffaOraria: 30` → è `costoOrario`, cioè quanto costa un collaboratore all'ora (30 di partenza, anche se lui
    non l'ha mai scelto). La sua tariffa vera sta nel listino (`tariffaOraria()` in `20-conti-calcoli.js:139`);
  - i preventivi arrivano tutti senza nome del cliente (`p.cliente || p.nome`: il campo vero è `clienteNome`).
  L'assistente può quindi scrivere "hai incassato 1.200 €" o "lavori sotto i tuoi 30 € all'ora" su basi sbagliate.
- **Come si sistema:** chiamarli `lavoriFatti€`/`incassato: C.incassato`, `spese: C.costi + C.speseAtt`,
  `tariffaOraria: tariffaOraria()`, `cliente: p.clienteNome`.

---

## MINORE

### M1. "Paga a dicembre" anche quando i mesi scelti sono altri
- **Dove:** `public/js/01-base-conti-e-clienti.js:116`.
- **Provato:** condominio con mesi di pagamento marzo e settembre, lavoro del 15 gennaio. La scadenza calcolata è giusta
  (31 marzo) ma la scritta dice **"paga a dicembre"** (il codice conosce solo giugno, tutto il resto è "dicembre").
- **Sistema:** usare il nome del mese di `k.scadenza` (`fmtMeseNome.format(k.scadenza)`).

### M2. Ore scritte a mano, poi cronometro: le ore a mano spariscono
- **Dove:** `public/js/09c-cronometro.js:178-179` (`registraOre`).
- **Provato:** nel lavoro scrivo "Ore fatte: 5". Il giorno dopo faccio partire il cronometro per 2 ore (o dico "ho fatto 2 ore").
  Risultato: ore del lavoro = **2** (non 7 e non 5). Cambia l'euro all'ora e il costo del collaboratore a ore.
- **Sistema:** se `oreVere` c'è e `cronoOre` no, partire da `oreVere` (cronoOre = oreVere + ore).

### M3. Ore corrette a mano dopo il cronometro: nei Conti due numeri diversi
- **Dove:** `public/js/logica/01-soldi-e-conti.js:121` contro `:112`.
- **Provato:** cronometro 3 ore, poi correggo "Ore fatte" a 5. Nei Conti: "3 h di lavoro" ma "ogni ora" è diviso per 5.
  Anche "Il tuo anno" (ore e giornate) usa le 3.
- **Sistema:** se `oreVere` è diverso dalla somma delle giornate, nel periodo usare `oreVere`.

### M4. Notifica di fine mese: "spese" senza i costi dei lavori
- **Dove:** `public/js/13-notifiche.js:123`.
- **Provato:** "Dicembre: hai guadagnato 700 €" e sotto "1 lavoro per 1.000 €, spese 100 €". Le spese vere sono 300
  (200 dei lavori + 100 dell'attività): chi fa il conto a mente trova 900, non 700.
- **Sistema:** `euro(arrotonda(k.speseAtt + k.costi))`, come la casella "Spese" dei Conti.

### M5. Report, mese senza incassi nell'anno: "scegli il regime" anche se è già scelto
- **Dove:** `public/js/20-conti-calcoli.js:72` e `:251`, scritta in `21-conti-pagina.js:420`.
- **Provato:** forfettario scelto, gennaio, lavori fatti ma ancora nessun pagamento nel 2027: tasse 0, "100 a te" e la nota
  "Le tasse non ci sono: scegli il regime in Profilo". Succede ogni inizio d'anno e a chi ha appena cominciato.
- **Sistema:** nel forfettario la percentuale non dipende dagli incassi (coefficiente × 5 o 15%): usarla sempre.

### M6. Pagamento dal "+": la cifra proposta è arrotondata a 10 centesimi
- **Dove:** `public/js/04-nuove-spese-note-pagamenti.js:204` e `:207` (`Math.round(deve * 10) / 10`).
- **Provato (il conto):** deve 123,44 € → propone 123,40: restano 0,04 € e il cliente resta in "Ti devono".
  Deve 80,55 → propone 80,60: 5 centesimi "in più". Capita solo coi prezzi coi centesimi (es. preventivi con IVA).
- **Sistema:** `arrotonda(deve)` (la rotella è spenta, non serve più il passo da 0,10).

### M7. Piano del mese, "Entra": gli acconti già presi contano due volte
- **Dove:** `public/js/25-piano-mese.js:21-22`.
- **Cosa succede (letto, non provato):** lavoro di gennaio da 1.000 € con 300 € di acconto già ricevuti: "Entra" conta 1.000,
  ma ne entreranno 700.
- **Sistema:** togliere `conto(nome).acconti[l.id]` dal prezzo.

### M8. Lavoro "ogni mese" dal 31: un mese resta vuoto e un altro ne ha due
- **Dove:** `public/js/01-base-conti-e-clienti.js:70` (la domenica passa al lunedì).
- **Provato:** ogni mese dal 31 ottobre 2026 → …31 dicembre, **1 febbraio** (il 31 gennaio è domenica), **1 marzo** (il 28
  febbraio è domenica), 31 marzo. Gennaio non ha il lavoro, marzo ne ha due. La domenica si sposta anche se lui
  lavora la domenica.
- **Sistema:** a fine mese spostare al sabato prima (restare nel mese); guardare `giorniLavoro` invece della sola domenica.

### M9. Costi fissi: "l'app li conta da sola" non è vero
- **Dove:** scritta in `public/js/21-conti-pagina.js:216`; il conto in `02-calendario-e-home.js:82`.
- **Cosa succede (letto):** un costo fisso entra nei Conti solo quando tocca "Pagata" sull'avviso. Se non lo tocca,
  il guadagno resta più alto del vero. L'avviso torna ogni giorno, quindi il danno è piccolo, ma la frase promette altro.
- **Sistema:** cambiare la frase ("ti avvisa alla scadenza: tocchi Pagata e finisce nei Conti").

### M10. Stipendi pagati: cambiano gruppo se togli il dipendente
- **Dove:** `public/js/02-calendario-e-home.js:60` (la spesa nasce senza `fisso`) e `21-conti-pagina.js:161`.
- **Cosa succede (letto):** lo stipendio pagato sta tra i "Costi fissi" solo perché il nome è uguale a un costo fisso
  che esiste. Tolto il dipendente, gli stipendi dei mesi passati passano a "Spese dell'attività". Il totale non cambia.
- **Sistema:** mettere `fisso: r.id` anche nella spesa dello stipendio.

### M11. Calcolo vecchio col cambio dell'ora (non si vede a schermo)
- **Dove:** `public/js/20-conti-calcoli.js:163` (`numeriReport`, il "periodo prima").
- **Provato:** per aprile il periodo prima parte dal 1° marzo invece del 2 (un giorno in più, per l'ora legale).
  Oggi quel numero (`tipiSpesa`, `salita`) non è usato dal Report nuovo, solo da un test. Nessun effetto per l'utente.
- **Sistema:** togliere quel pezzo o contare i giorni con `setDate`.

---

## Controllato e trovato a posto

- **Quanto deve un cliente (`conto`)**: 300 conti a caso con prezzi e pagamenti coi centesimi, pagamenti liberi e
  legati a un lavoro: dovuto e "dato in più" sempre giusti al centesimo, mai un resto strano. 0,10 + 0,20 − 0,30 = 0.
- **Acconti**: restano da parte per il lavoro da fare, poi lo coprono; l'avanzo va ai lavori vecchi (letto + test esistenti).
- **Ritardi**: i giorni si contano bene anche col cambio dell'ora; i semestrali hanno la scadenza giusta, anche a cavallo dell'anno.
- **Conti del mese e dell'anno**: la somma dei 12 mesi fa l'anno (ricavi, guadagno, numero di lavori). 31 dicembre e
  1 gennaio vanno nell'anno giusto; 29 febbraio 2028 dentro febbraio; il mese "indietro di 3" da marzo è dicembre dell'anno prima.
- **Il 1° gennaio**: il Report del mese guarda solo il 1° gennaio, quello di prima tutto dicembre; "Il tuo anno" 2026 è chiuso.
- **"Spese" in alto e le tre tendine sotto** fanno la stessa cifra (stessi lavori, stessi costi).
- **Tasse forfettario**: incassato × 67% × 5 o 15%. **Ordinario**: scaglioni 23/33/43, detrazione, IVA tolta
  dagli incassi, costi dei lavori e spese tolti una volta sola (niente doppioni). Bollo 2 € sopra 77,47 €.
- **Preventivi**: somma delle voci, IVA per aliquota, bollo, numero che riparte ogni anno; un preventivo vecchio tiene il suo regime.
- **Cronometro**: usa l'orologio vero, quindi la notte del cambio d'ora conta le ore giuste (5 in primavera, 7 in autunno
  per 22→4); a cavallo di mezzanotte le ore vanno nel giorno d'inizio; arrotondamento al quarto d'ora giusto (7→15, 23→30, 53→60), minimo un passo.
- **Lavori che si ripetono**: ogni settimana da ottobre ad aprile, tutti a 7 giorni esatti anche coi due cambi d'ora e capodanno.
- **Costi fissi**: dal 31 → 28 febbraio → di nuovo 31 marzo; giorno di paga 31 a febbraio = 28; dicembre → gennaio dell'anno dopo.
  Quanto pesano al mese: 600 l'anno + 30 al mese + 90 ogni 2 mesi = 125 € (giusto).
- **Date**: nel codice dei conti non c'è nessun `toISOString` per fare le date (solo per l'ora di salvataggio e il nome
  del file della copia: di notte, tra mezzanotte e le 2, il file può avere la data di ieri nel nome, niente di più).
  Le date si fanno sempre con `iso()` sull'ora del telefono. A mezzanotte "oggi" si aggiorna (entro 5 minuti o al rientro).
- **`arrotonda`**: il solito limite dei computer (1,005 → 1,00) può spostare 1 centesimo solo in ore × costo all'ora
  con mezzo centesimo esatto. Trascurabile.

## Cosa NON ho controllato

- Niente prove sullo schermo (non ho aperto l'app nel browser): S2 e M6 sono verificati sul conto, non col dito.
- Il server (conteggi, piani, limiti) e la copia online: non sono la mia parte.
- Il foglio PDF/stampa del preventivo e il testo WhatsApp: letti i totali, non guardato il foglio.
- I lavori di più giorni: prezzo e costi vanno tutti nel mese del primo giorno (`l.data`); non ho verificato se è
  quello che il titolare vuole per un cantiere a cavallo di due mesi.
- Le notifiche: ho provato solo i numeri di quella di fine mese, non quando parte.
- Le risposte vere dell'assistente (Piano del mese, preventivi): ho controllato solo i numeri che gli diamo.
