# 3 — Sei mesi di uso vero (simulazione eseguita)

Revisore: simulazione nel tempo. Data: 24/12/2026. Codice guardato: ramo `meno-roba`, commit `50cf40e`.
Il progetto non è stato toccato (`git status` uguale a prima). Tutti i miei file sono in
`C:\Users\Ale\AppData\Local\Temp\claude\s\798555539733\scratchpad\revisione\sei-mesi\`.

## In due righe

- **I conti tornano sempre**: in due semestri simulati giorno per giorno (2.000 lavori, 1.700 pagamenti) non c'è un euro di differenza fra l'app e la somma a mano, e l'app non è mai andata in errore.
- **L'app però rallenta con i mesi, e tanto**: a 6 mesi su un telefono medio ogni tocco costa circa 1,4 secondi e aprire i Conti 3 secondi; a un anno 3,5 e 9 secondi. La causa è una riga sola. È la cosa da sistemare prima di tutto.

## Come ho fatto

1. **Simulazione giorno per giorno** (vitest, app vera caricata con `tests/ambiente.js`, orologio finto, database finto in memoria). Un "giardiniere" con numeri a caso ma ripetibili usa le funzioni vere dell'app: lavori a voce (attrezzo `nuovo_lavoro`) e a mano (`salva()` del foglio), `segna_fatto`, pagamenti (`pagamento`, `registraPagamento`, "Pagato tutto"), acconti prima del lavoro, spese, costi di un lavoro, costi fissi e il loro tasto "Pagata", note, preventivi con risposta, 5 serie che si ripetono, un cliente rinominato, una ripetizione cambiata, 2 clienti eliminati.
   - **Caso A**: 4 gennaio → 30 giugno 2027. Alla fine: 1.008 lavori (950 fatti), 51 clienti, 802 pagamenti, 77 spese, 27 preventivi, 4 costi fissi.
   - **Caso B**: 1 ottobre 2027 → 31 marzo 2028 (cambio dell'ora due volte, cambio d'anno, 29 febbraio). Alla fine: 1.058 lavori (1.003 fatti), 52 clienti, 878 pagamenti, 83 spese, 25 preventivi.
2. **Velocità in un browser vero** (Chromium con schermo da telefono, sull'indirizzo di prova già acceso `127.0.0.9:5174`, telefono vuoto ogni volta, mai `localhost`): ci ho caricato i dati usciti dal caso B, anche ripetuti per arrivare a 1, 2 e 3 anni. Ogni misura due volte: PC normale, e PC **frenato 4 volte** (il modo standard di Chrome per imitare un telefono medio).
3. **Prove mirate**: piani nel tempo, date difficili, liste che crescono, peso del logo.

Avviso sui numeri: i tempi presi dentro vitest sono circa **13 volte più alti** del vero (l'ambiente finto rallenta l'accesso ai dati). Nel rapporto uso solo i tempi del browser. La forma della crescita è la stessa nei due casi.

---

## PROBLEMI

### 1. L'app rallenta al quadrato con i mesi di uso
- **Gravità**: BLOCCA (non il primo giorno: blocca il "regge sei mesi?". La correzione è piccola.)
- **Dove**: `public/js/logica/01-soldi-e-conti.js:40` (`const perId = id => lavori.find(...)`), usata alle righe 45 e 56. Peggiorato da `contiDi(...)` che rifà `giorniDiPagamento()` a ogni chiamata (`disegnaConti` la chiama circa 22 volte, `reportMese` circa 27).
- **Cosa succede**: per ogni pagamento l'app scorre tutto l'elenco dei lavori, e lo rifà per ogni cliente e per ogni riga dei Conti. Quasi tutti i pagamenti hanno il lavoro attaccato (nel caso B 732 su 878), quindi il costo cresce come lavori × pagamenti. Misure nel browser, in millisecondi:

| Dati | Dopo ogni tocco (`tutto()`) | Aprire Conti (mese) | Report del mese | Clienti | Prima di ogni frase a Parla |
|---|---|---|---|---|---|
| 3 mesi (544 lavori, 418 pagamenti) — PC | 74 | 145 | 168 | 8 | — |
| 6 mesi (1.067 / 878) — PC | 197 | 468 | 474 | 24 | 16 |
| 6 mesi — **telefono medio** (freno 4×) | **1.410** | **3.123** | **2.797** | 158 | 91 |
| 1 anno (2.077 / 1.756) — PC | 665 | 1.684 | 1.573 | 78 | 56 |
| 1 anno — **telefono medio** | **3.467** | **8.929** | **8.104** | 396 | 292 |
| 2 anni (4.097 / 3.512) — telefono medio | 12.121 | 23.702 | 27.068 | 1.125 | 1.022 |
| 3 anni (6.117 / 5.268) — PC | 4.122 | 10.027 | 12.268 | 464 | 451 |
| 3 anni — telefono medio | 21.007 | 48.840 | 59.335 | 2.415 | 2.628 |

  Raddoppiando i dati i tempi fanno circa ×3,5–4: è la crescita al quadrato. `tutto()` parte dopo ogni tocco che cambia un dato (segnare fatto, salvare un lavoro, un pagamento): a 6 mesi il fratello aspetterebbe più di un secondo a ogni spunta.
  La nota in HANDOFF ("81 ms con 2.100 lavori") e la prova `prove/giro/dati.mjs` usano pagamenti senza lavoro attaccato: per questo non l'avevano visto.
- **Come si sistema**: in `conto()` preparare una volta sola la tabella numero→lavoro (una riga). L'ho provata nel browser sostituendo solo quella riga: **stessi identici risultati** per tutti i clienti (dovuto, giorni, acconti, saldati) e tempi:

| Dati, telefono medio | Dopo ogni tocco | Conti (mese) | Report del mese |
|---|---|---|---|
| 6 mesi | 430 | 765 | 934 |
| 1 anno | 746 | 1.554 | 1.914 |
| 2 anni | 1.327 | 2.862 | 3.613 |
| 3 anni | 2.563 | 6.115 | 6.542 |

  Con la riga corretta la crescita torna lineare, ma resta pesante dopo un anno: serve anche il secondo passo, cioè calcolare `giorniDiPagamento()` una volta per schermata (o tenerlo in memoria finché i dati non cambiano) invece di 22–27 volte.

### 2. Un logo preso da una foto riempie da solo la copia online, e quando la copia è troppo grande nessuno lo dice
- **Gravità**: SERIO
- **Dove**: `public/js/10-voci-impostazioni.js:89` e `:206` (logo 512 px + originale 1.200 px, JPEG 0,9, dentro `datiAttivita`); `public/js/10c-copia-dei-dati.js` `datiDellaCopia()` (mette `datiAttivita` due volte: in `impostazioni` e in `archivio`); `public/js/10f-copia-online.js:76-78` (il motivo `copia_grande` torna indietro e basta); `server/src/account.js:61` e `:231` (limite 1.500.000).
- **Cosa succede**: misurato nel browser su un telefono vuoto. Copia online senza logo: 2.487 caratteri. Con un logo disegnato (scritta su fondo bianco): 93.551. Con un'immagine "tipo foto" di prova (macchie e grana): originale 525.311 + logo 96.303 caratteri, **copia online 1.249.515** con zero lavori. Caso peggiore (solo rumore): 2.801.447, rifiutata subito. Le immagini sono contate due volte e non si comprimono. Una foto vera molto dettagliata supera il limite da sola; una media ci arriva vicino e poi bastano i lavori.
  Quando il server rifiuta (prova eseguita con risposta 413 finta): `mandaCopiaOnline()` restituisce `copia_grande`, **nessun avviso a schermo**, la riga "Copia online" in Impostazioni continua a mostrare la data vecchia ("il 5 gennaio alle 11:00"). L'utente crede di avere la copia e non ce l'ha più aggiornata. `copia_grande` non è gestito in nessun file di `public/js`.
  Nota: le mie immagini sono costruite, non foto vere. Il conto preciso va rifatto con due o tre loghi veri.
- **Come si sistema**: non mandare `logoOrig` nella copia online (o tenerlo a 800 px / qualità 0,8), non ripetere `datiAttivita` due volte, e quando la copia viene rifiutata dirlo in Impostazioni ("La copia online non riesce da X giorni").

### 3. Una seconda serie per lo stesso cliente cancella in silenzio la prima
- **Gravità**: SERIO
- **Dove**: `public/js/03c-calendario-del-foglio.js:210` (`togliRipetuti(nome)` prima di `generaSerie`); stessa cosa a voce in `public/js/03d-frase-dettata-e-conferme.js:754`.
- **Cosa succede**: eseguito in tutti e due i casi. "Mario Rossi" ha il taglio erba ogni settimana per un anno (53 lavori). Mesi dopo gli aggiungo una potatura ogni mese: i **44 tagli erba futuri spariscono** (da 44 a 0), restano 12 potature. Nessun avviso, nessuna domanda. Un giardiniere con un cliente che ha due lavori ricorrenti diversi perde la prima serie dal calendario.
- **Come si sistema**: togliere solo i ripetuti della stessa serie (stesso lavoro), oppure chiedere "Sostituisco la serie che c'è già?".

### 4. Eliminare un cliente cambia i conti e le tasse dei mesi già chiusi
- **Gravità**: SERIO
- **Dove**: `public/js/07-clienti.js:658-667` (`eliminaCliente` toglie tutti i suoi lavori e pagamenti).
- **Cosa succede**: eseguito 4 volte. Esempio (caso A, 10 giugno): elimino "Hans Müller" (16 lavori, 14 pagamenti). Maggio, mese chiuso: ricavi da 23.752,12 a 23.167,59 €. Anno: ricavi da 116.784,34 a 114.939,92 €, incassato da 102.639,82 a 100.994,93 €, **tasse stimate da 10.315 a 10.150 €**. Quei soldi sono stati incassati davvero: dopo l'eliminazione l'app ne mostra meno. C'è solo "Annulla" nell'avviso per pochi secondi. In più resta in giro 1 preventivo del cliente eliminato (visto 2 volte su 4).
- **Come si sistema**: per un cliente con lavori fatti o pagamenti, "eliminare" dovrebbe nasconderlo dall'elenco e tenere lo storico (o almeno dirlo chiaro: "Spariscono anche 1.644 € già incassati dai conti").

### 5. Due costi fissi detti nella stessa frase prendono lo stesso numero: "Pagata" sposta quello sbagliato
- **Gravità**: SERIO
- **Dove**: `public/js/08-lavori-e-conti.js:450` (`id: String(Date.now())`).
- **Cosa succede**: eseguito. Frase "ogni mese pago 25 di telefono e 320 di rata del furgone": i due costi fissi nascono nello stesso millisecondo con lo stesso numero (`1831104000002` tutti e due). Tocco "Pagata" sulla rata: la spesa "Rata furgone 320 €" viene scritta, ma la scadenza che avanza è quella del **telefono** (→ 10 febbraio); la rata resta "Scade oggi · 320 €". Se la ritocchi la paghi due volte, e il telefono salta un mese.
- **Come si sistema**: numero unico vero (un contatore, come `nuovoIdLavoro`) e in `riparaDati` rinumerare i doppioni già esistenti.

### 6. Modificare un preventivo gli cambia la data (e consuma i 2 del mese)
- **Gravità**: SERIO
- **Dove**: `public/js/11b-preventivi.js:205` (`data: tra(0)` anche quando si modifica); effetto sul conteggio in `public/js/05e-piano.js:114`.
- **Cosa succede**: eseguito. Due preventivi fatti a febbraio; il 1° marzo li apro e correggo una cifra: la loro data diventa 2027-03-01 (il numero resta). Un preventivo già mandato al cliente cambia data senza dirlo. Sul piano gratis in più `preventiviDelMese` va a 2 e il prossimo preventivo veloce di marzo viene fermato, senza averne fatto nessuno.
- **Come si sistema**: in modifica tenere la data che c'era.

### 7. Stesso cliente scritto con maiuscole diverse = cliente doppio
- **Gravità**: MINORE (ma HANDOFF dice che l'app rifiuta il doppione: non è vero in questo punto)
- **Dove**: `public/js/03c-calendario-del-foglio.js:169` (`salva()`: c'è solo il suggerimento "Ce l'hai già?").
- **Cosa succede**: eseguito. Con "Condominio Le Rose" esistente, scrivo a mano "condominio le rose" nel foglio Nuovo lavoro: nasce un secondo cliente (47 → 48), anche sul piano gratis oltre il limite. I suoi lavori e i suoi soldi finiscono divisi in due schede. A voce invece viene riunito bene (visto: "Mario Verdi → mario verdi", "Rossi Mario → Mario Rossi"), e il rinomina rifiuta il doppione anche con maiuscole diverse.
- **Come si sistema**: in `salva()` usare lo stesso confronto senza maiuscole che usa il rinomina.

### 8. Orologio del telefono portato indietro: la prova finita torna attiva
- **Gravità**: MINORE
- **Dove**: `public/js/05e-piano.js` (`pianoAdesso`).
- **Cosa succede**: eseguito. Se "finita" è stato solo dedotto dal telefono (senza rete), rimettere l'orologio a un mese prima fa tornare "prova" e sblocca i clienti. Se il server ha già detto "finita", resta finita. Le chiamate vere a Parla le controlla comunque il server.
- **Come si sistema**: ricordare il giorno più avanti mai visto e non tornare indietro da lì.

### 9. "+1 mese" pagato il 31 dà qualche giorno in più
- **Gravità**: MINORE (a favore dell'utente)
- **Dove**: `server/src/admin.js:247-249` (`setUTCMonth(+mesi)`).
- **Cosa succede**: eseguito con la stessa formula. Dal 31/1/2027 → 3/3/2027; 31/3 → 1/5; 31/8 → 1/10; 29/2/2028 + 12 mesi → 1/3/2029.
- **Come si sistema**: fermarsi all'ultimo giorno del mese, come fa già `piuMesi` nell'app.

### 10. Lo storico delle Conferme non ha un tetto
- **Gravità**: MINORE
- **Dove**: `public/js/03d-frase-dettata-e-conferme.js:561`, `public/js/04-nuove-spese-note-pagamenti.js:337` e `:354`.
- **Cosa succede**: eseguito. 300 conferme = 300 righe, 58.991 caratteri (circa 197 l'una), salvate e mandate nella copia. Nei due semestri simulati le conferme sono state poche (5 nel caso B), quindi cresce piano; ma non si ferma mai.
- **Come si sistema**: tenere le ultime 50 per tipo.

### 11. Giorno diverso fra due pezzi del server nelle prime ore dopo mezzanotte
- **Gravità**: MINORE — sospetto, non verificato (letto nel codice, non eseguito sul server vero)
- **Dove**: `server/src/account.js` (`pianoPerApp` usa il giorno UTC) contro `server/src/index.js` (`oggi()` usa l'ora di Roma).
- **Cosa succede**: fra mezzanotte e l'1 o le 2 il piano può risultare ancora quello del giorno prima.
- **Come si sistema**: usare `oggi()` di Roma in tutti e due.

---

## Cosa ho controllato e va bene

**1. Coerenza (eseguito, casi A e B)**
- Conti di ogni mese (numero lavori, ricavi, costi, spese dell'attività, utile, incassato) contro la somma a mano: **0 differenze** su 6 + 6 mesi, e sull'anno intero.
- Crediti per cliente (fatti − pagati = dovuto − in più − acconti): **0 differenze** su 51 e 52 clienti; 0 pagamenti rimasti senza cliente. Totale "ti devono" a fine caso A: 12.551,07 €; caso B: 14.888,51 €.
- Report dell'anno uguale ai Conti (ricavi 130.135,64 € in tutti e due i punti nel caso A).
- **Cambio d'anno**: il 31/12/2027 "ti devono" 11.817,58 €; il 1/1/2028 11.889,58 € (98 lavori del 2027 non pagati, 44 clienti), **a schermo c'è**. L'anno nuovo parte da 0 ricavi; il 2027 resta consultabile (68.501,08 € di ricavi, 506 lavori, tasse stimate 5.689 €). Numeri dei preventivi: 2027/001, 2027/002, poi 2028/001.
- Chiudere e riaprire l'app (salva → rilegge): dati identici, niente da "riparare".
- Nessun "NaN" o "undefined" a schermo, 0 eccezioni dell'app in tutta la simulazione, nessun lavoro doppio dalle serie.
- Rinomina del cliente: lavori (54), pagamenti (13), dovuto (350 €), ripetuti (33) passano tutti al nome nuovo; niente resta sul vecchio.
- Una differenza di 300 € "anno contro somma dei mesi" comparsa nei miei controlli era un difetto del mio controllo (guardavo l'anno fino a dicembre e i mesi fino a giugno): un costo fisso pagato in anticipo prende la data della scadenza, che era nel mese dopo. Non è un errore dell'app; però vuol dire che **una spesa pagata prima della scadenza compare nei conti del mese dopo**.

**Date difficili (eseguito)**
- Cambio dell'ora (31/10/2027 e 26/3/2028): oggi/ieri/domani/+7/−7 giusti a ogni ora provata, anche alle 02:30. Serie settimanale attraverso i due cambi: sempre mercoledì, sempre 7 giorni. Giorni di ritardo giusti (8 e 10).
- Serie mensile dal 31: 29/2, 31/3, **1/5**, 31/5, 30/6 … 30/11, **1/1/2029**. Va quasi sempre all'ultimo giorno, ma due volte scivola al 1° del mese dopo (aprile e dicembre saltati). Piccola stranezza, MINORE.
- Costo fisso mensile dal 31: 28/2 (o 29/2), 31/3, 30/4, 31/5 … giusto. Annuale dal 29 febbraio: 28/2 negli anni normali, 29/2 nel 2032.

**4. Cose che scadono o si accumulano (eseguito)**
- Registro errori: 45 errori → ne restano 30 (4.411 caratteri). Tocchi contati: 70 giorni → ne restano 31. Frasi: 200 → ne restano 80 (12.481 caratteri). Avvisi nascosti: si puliscono (100 vecchi → 1).
- Uso di Parla: il 31/3 alle 23:50 40 richieste, il 1/4 alle 00:05 riparte da 0.
- Primo del mese, 11 volte: preventivi del mese 0, uso 0, il report dice "Ancora nessun lavoro fatto", Conti/Clienti si disegnano, il mese chiuso è completo.
- localStorage: circa 1.700 caratteri a 6 mesi, non cresce (limite 5 MB lontanissimo). I dati veri stanno in IndexedDB.
- Note: non crescono in modo preoccupante (18 in 6 mesi, anche quelle fatte restano).

**3. Peso della copia (misurato; 2 e 3 anni con i dati ripetuti)**

| Dati | File della copia (testo) | Copia che sale online (compressa) | Online senza compressione |
|---|---|---|---|
| 5 settimane (325 lavori) | 166.366 | 22.707 | 221.923 |
| 6 mesi (1.060 lavori) | 581.000 | 77.100 | 776.000 |
| 1 anno | 1.120.310 | 141.895 | circa 1.494.000 |
| 2 anni | 2.198.246 | 270.843 | oltre il limite |
| 3 anni | 3.276.182 | 399.891 | oltre il limite |

- Compressa cresce di circa 130.000 caratteri l'anno: il limite di 1.500.000 arriva dopo **circa 11 anni** per questo giardiniere (senza logo-foto: vedi problema 2).
- Se il telefono non sa comprimere (browser molto vecchi: l'app allora manda la copia in chiaro, `10f-copia-online.js:34`) il limite arriva **a circa un anno**. Su Android con Chrome recente non succede.
- La copia contiene i lavori due volte (in cima e dentro `archivio`): senza il doppione peserebbe circa la metà (41.651 contro 77.463 a 6 mesi).
- Database sul telefono: 272.000 caratteri a 6 mesi (la riga dei lavori 181.000). Salvare costa 1–5 ms a 6 mesi e 23 ms a 3 anni su telefono medio: va bene.

**5. Piani nel tempo (eseguito)**
- Prova: 31 giorni pieni in tutti i casi (iscritto il 31/1 → fino al 2/3; il 2/12 → 1/1; il 30/1/2028 → 29/2). L'ultimo giorno è ancora "prova, finisce oggi"; alle 00:01 del giorno dopo "finita" e Parla è fermo.
- Limite 20 clienti con 47 già presenti: nessun dato sparisce, i clienti che ci sono si usano normalmente (a voce e a mano), il cliente nuovo è rifiutato da tutte e tre le strade, rinominare è permesso, eliminandone uno resta bloccato (47 > 20). Il report avanzato è chiuso.
- 2 preventivi al mese: fermo fino alle 23:59 del 28/2, libero alle 00:01 del 1/3 (ma vedi problema 6).
- Pro che scade: l'ultimo giorno è ancora Pro, il giorno dopo no, anche senza rete. Pro disdetto resta Pro fino alla data. Pro scaduto con prova allungata → torna "prova". Un altro account sullo stesso telefono non eredita il piano.

## Cosa NON sono riuscito a eseguire

- **Telefono vero**: i tempi "telefono medio" sono un PC frenato 4 volte. Su un Android economico possono essere peggiori, su uno recente migliori. L'ordine di grandezza e la crescita sono affidabili.
- **Tre anni giorno per giorno**: impossibile proprio per il problema 1. Per 1, 2 e 3 anni ho ripetuto i sei mesi veri (stessi 52 clienti): un utente che in tre anni arriva a 150 clienti avrebbe tempi diversi.
- **Vista "Agenda" del calendario**: nell'ambiente finto dà errore (limite dell'ambiente, non dell'app); le altre viste sì. Nel browser `tutto()` gira senza errori.
- **Server vero**: nessuna chiamata. Le regole del piano lato server le ho provate caricando `pianoDi` e la formula del pagamento, non l'intero giro; il rifiuto "copia troppo grande" con una risposta finta.
- **Limiti veri di spazio di IndexedDB** sul telefono, e la ricerca a schermo dentro la pagina Clienti con tastiera vera.
- **Loghi veri**: ho usato immagini costruite.

## File delle prove

Nella cartella `sei-mesi\`: `lib.js`, `lungo.test.js`, `piani.test.js`, `varie.test.js`, `scala.test.js`, `profilo.test.js`, `browser.mjs`, `browser-scala.mjs`, `browser-logo.mjs`; risultati in `risultati-sei-mesi-A.json`, `risultati-sei-mesi-B.json`, `risultati-piani.json`, `risultati-varie.json`, `risultati-browser-scala.json`, `risultati-logo.json`, `profilo.json`.
