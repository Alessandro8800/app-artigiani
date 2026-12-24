# Inventario: tutto quello che l'app fa, pagina per pagina

**A cosa serve.** È la lista di controllo per il nuovo aspetto ("meno roba, più calma"). Quando una pagina viene rifatta, niente deve sparire per sbaglio.
**Come si usa.** Si apre la pagina rifatta sul telefono di prova (indirizzo 127.0.0.x) e si scorre la sua lista. Si mette **[x]** su una cosa quando la pagina nuova la ha ancora **e** funziona.
**Cosa vuol dire "prova".** Alla fine di una riga, *(prova: …)* dice quale prova automatica la controlla già: `percorsi` = le prove fisse (`npm run percorsi`), `nome.test` = un file in `tests/`. Una riga senza *(prova)* va controllata a mano.
**Dove sta.** Sotto ogni titolo c'è il file e il nome (id o funzione) che disegna la pagina, così si ritrova nel codice.
**Le parole "solo se…"** dicono quando una cosa compare. Vanno controllate anche loro.
Fatto il 17/12/2026 leggendo il codice (non provando l'app). Le cose dubbie sono in fondo, in **Dubbi**.

---

## 1. Schermate principali

### 1.1 Calendario (la prima pagina)
`index.html` › `#vista-calendario`; `02-calendario-e-home.js` (disegnaTestata, disegnaCalendario, disegnaAgenda, cartaLavoro, cartaMemo); `09d-avvisi-home.js` (disegnaAvvisiHome); `09-meteo-e-zona.js`; `11-gesti-e-animazioni.js`.

In alto
- [x] Titolo con la data di oggi
- [x] Icona Profilo (apre il Profilo)
- [x] Icona Impostazioni (apre le Impostazioni)

Strisce in cima (`#avvisi-home`)
- [ ] Cronometro dimenticato acceso: casella "ora di fine" con i tasti Finito, Stacco, "Sto ancora lavorando" *(prova: cronometro.test)*
- [ ] "Hai già usato l'app su un altro telefono?" con "Come fare" e X — solo se l'app è vuota, non hai mai fatto una copia e hai visto la guida
- [x] "Salva una copia dei tuoi dati" con "Manda a me su WhatsApp" — solo se servono (almeno 3 lavori, ultima copia più vecchia di 7 giorni) *(prova: copia.test)*
- [ ] "Inizia da qui" con Inizia e X — solo senza clienti, se non l'hai chiusa e hai visto la guida; la X dice "Lo ritrovi in Impostazioni › Per iniziare"

Il calendario
- [x] Frecce mese prima / mese dopo (nella scelta dei mesi o degli anni cambiano anno)
- [x] Tocco sul nome del mese: griglia dei 12 mesi
- [x] Tocco sull'anno: griglia di 6 anni (da 2 anni fa)
- [ ] Scorrere col dito di lato: cambia mese
- [x] Pallini sotto i giorni, al massimo 3 più "+": pagamenti in rosso, lavori col colore del cliente, note in arancione, lavori fatti in grigio *(prova: avvisi.test, giorno rosso dei condomini)*
- [x] Giorni di riposo in grigio
- [x] Oggi evidenziato
- [x] Tocco su un giorno: apre il Pannello del giorno (2.22)
- [ ] Le altre viste, scelte in Impostazioni › Vista del calendario: Per settimane, Rotella, Agenda ("Mostra il mese intero" / "Torna alla settimana"), Anno (tocco su un mese, poi "‹ Anno")

Barra dell'assistente (sotto il calendario)
- [ ] Matita: apre la casella per scrivere all'assistente (Invio o freccia = manda; il tasto torna "Parla")
- [ ] Sagoma "sta preparando" mentre l'assistente lavora
- [x] Riga degli avvisi (`#av-btn`): al massimo 2 frasi più "altri N"; dice "urgenti" se c'è qualcosa di grave; apre il foglio Avvisi (2.1)
- [x] Tasto Conferme con il numerino (apre 2.6)
- [x] Tasto Note con il numerino (apre 2.2)
- [x] Tasto Nuovo (apre 2.5)
- [ ] Nelle prime 10 aperture le icone hanno il nome scritto sotto; tenendo premuta un'icona compare il nome

Il giorno sotto il calendario (`#agenda`)
- [x] Di partenza mostra il prossimo giorno con lavori
- [x] Titolo del giorno con il tasto meteo — solo se il meteo è acceso e c'è la zona *(prova: meteo.test)*
- [ ] Tocco sul meteo: striscia dei prossimi giorni; un giorno della striscia cambia il giorno mostrato; nota con il nome della zona
- [ ] Avvisi di quel giorno (pagamenti in rosso)
- [x] Promemoria come carte-nota: tocco = apre il Promemoria (2.18); cerchio = fatto, con Annulla
- [x] Carte dei lavori, in ordine di ora. Ogni carta mostra: nome, etichetta del tipo di cliente, "giorno X di Y" (lavori di più giorni), prezzo, ora · cosa, indirizzo, ultima riga della nota, riga del cronometro
- [x] Tasto **Vai**: apre il navigatore; senza indirizzo è grigio e apre il lavoro con "Manca l'indirizzo"
- [x] Tasto **▶** cronometro: Inizia / Pausa / Riprendi; tenuto premuto = stacco per oggi; nessun messaggio al tocco *(prova: cronometro.test)*
- [x] Tasto **Fatto** con animazione: senza prezzo chiede il prezzo (2.21); poi messaggio con Annulla; poi "Quanto ci hai messo?" con "Metti le ore" se mancano le ore; si salva subito *(prova: percorsi "Segna fatto", "Chiudo e riapro")*
- [x] Tocco sulla carta: apre la Scheda del lavoro (2.17)
- [x] Carta tenuta premuta: un solo menu, il menu rapido (2.28), che in cima ha Segna come fatto e Sposta *(prova: menu-rapido.test)*
- [ ] Giorno vuoto: "Giornata libera" / "Nessun lavoro" più "Prova a dire «…»"; la frase sparisce dopo 5 frasi capite; toccarla accende il microfono *(prova: esempio-da-dire.test)*
- [ ] Giorni passati vuoti: solo "Nessun lavoro in questo giorno." *(prova: esempio-da-dire.test)*
- [ ] Scorrere di lato la carta del giorno: giorno dopo / giorno prima
- [ ] Il lavoro appena salvato si illumina un attimo

### 1.2 Barra in basso e cose comuni a tutte le pagine
`index.html` › `.barra`; `11-gesti-e-animazioni.js`; `06-assistente-ai.js`.
- [ ] Cinque tasti: Calendario, Clienti, **Parla** (al centro), Conti, Preventivi
- [ ] Parla: tocco = microfono (2.11); in Preventivi = microfono del preventivo
- [ ] Parla tenuto premuto mezzo secondo: casella per scrivere
- [ ] Pallino arancione su Calendario quando il cronometro è acceso
- [ ] Cambiando pagina, la pagina entra di lato
- [ ] Indietro del telefono: chiude la finestra più in alto, poi la pagina di una voce del Profilo, poi torna al Calendario
- [ ] Ogni foglio si chiude trascinandolo giù dalla parte alta
- [ ] Messaggio in basso (`avvisa`): con un tasto (es. Annulla) resta 5-10 secondi con la barretta del tempo; col dito sopra il tempo si ferma
- [ ] Eliminare = tenere premuto 1,3 secondi; un tocco breve dice "Tieni premuto per eliminare"
- [ ] Le caselle delle cifre: tastiera più fino a 3 cifre pronte (la rotella è spenta)
- [ ] Ogni casella di data apre il calendario dell'app (2.15)
- [ ] Elenchi lunghi: 3 righe più "Mostra altri" *(prova: elenchi.test)*
- [ ] Le schede che si salvano da sole mostrano "Salvato"
- [ ] Vibrazione nei momenti giusti (vedi 4.6)

### 1.3 Clienti
`index.html` › `#vista-clienti`; `07-clienti.js` (disegnaClienti).
*(17/12 sera, come la prova `prove/clienti-tutto`: "Ti devono" senza riquadro, righe a linea, Pagato = la spunta di Fatto, ordine in un foglio dal basso.)*
- [x] Icona Rubrica (apre 2.26)
- [x] Icona Nuovo cliente (apre 2.13)
- [x] "Ti devono" con il totale che scende contando *(prova: percorsi "Clienti: Rossi c'è e deve 30 €")*
- [x] Totali per tipo (Privati, Condomini, Aziende)
- [x] Casella Cerca (nome o indirizzo)
- [x] Sezione "Da sollecitare"
- [x] Icona filtri accanto: menu "Ordina chi ti deve" con 4 ordini, ricordato sul telefono; icona colorata se l'ordine non è quello di partenza — solo con più di 1 cliente che deve
- [x] Sezione "In regola" (con il conto)
- [x] Sezione "Tutto pagato" (per tipo)
- [x] Sezione "Altri clienti" (per tipo)
- [x] Ogni riga: tondo con le iniziali nel colore del cliente, ritardo scritto, numero di lavori, cifra
- [x] Tasto **Pagato** sulla riga, con animazione: paga tutto, messaggio con Annulla *(prova: soldi.test)*
- [x] Testo quando non ci sono clienti, e quando la ricerca non trova niente
- [x] Cliente tenuto premuto: menu rapido (2.28)
- [x] Tocco su un cliente: Scheda cliente (2.24)

### 1.4 Conti
*(17/12 sera: rifatta coi pezzi come `prove/conti-tutto`: niente scatole, alone in cima del colore scelto, oro col traguardo superato, rosso in perdita; sotto la cifra "già incassati X"; il costo fisso è una pagina con "‹ Conti")*
`index.html` › `#vista-conti` (k-prima, k-dopo, k-tipo, k-nome); `21-conti-pagina.js` (disegnaConti); calcoli in `20-conti-calcoli.js` *(prova: conti-calcoli.test, soldi.test)*.
- [x] Scelta Mese / Anno
- [x] Frecce periodo prima / dopo (la freccia avanti si ferma al periodo di oggi) e nome del periodo
- [x] Senza lavori fatti: invito "Qui vedrai quanto guadagni" con "Vai al calendario", e sotto solo Spese e costi fissi
- [x] Riquadro grande: "Al [giorno] hai guadagnato" / "A [mese] hai guadagnato" / "Nel [anno]…", cifra grande (rossa se in perdita), riga "Lavori X · costi e spese già tolti"
- [x] Mese in corso: barra verso il traguardo ("Ti mancano X per fare come [mese]")
- [x] Traguardo superato: riquadro d'oro con medaglia, vibra una volta, "Hai superato [mese] di X", poi traguardo del mese migliore o "Nuovo record!"
- [x] Mese finito: "Il tuo mese migliore dell'anno" o "Sopra la tua media" — solo se è vero
- [x] Anno: "Più del [anno prima] (allo stesso giorno): +X" — solo se è vero
- [x] Carta "Da incassare" con numero di clienti › (porta a Clienti)
- [x] Carta "Spese" con "Vedi ›" (scorre alle spese)
- [x] Riquadro "Tasse e INPS del [anno]": circa X, tasse · INPS · IVA, "su X incassati"; tocco = pagina Tasse e INPS (2.29) — solo se nell'anno c'è un incasso
- [x] Riga "Prossima: [data] … tra N giorni" con la cifra INPS; tocco = Tasse e INPS
- [x] Avviso del tetto (vicino al limite del forfettario) — solo se serve
- [x] Senza risposte niente cifra: riga "Tasse e INPS · Vuoi sapere quanto mettere da parte? · 3 domande" (apre Profilo › Tasse e contributi)
- [x] Riga: lavori fatti · ore di lavoro · euro ogni ora
- [x] "i" su "ogni ora": spiegazione (con le ore di chi era con te, se lavori con altri)
- [x] Nota "N lavori senza ore non contano nell’euro all’ora" — solo se ci sono
- [x] Grafico "Guadagno, mese per mese" (6 mesi o 12); tocco su una colonna = va a quel mese; i mesi futuri non si toccano
- [x] Carta Spese: "i" con spiegazione Spese / Costi fissi
- [x] Elenco spese del periodo (3 più "Mostra altri"); tocco = apre la spesa (2.19)
- [x] "+ Aggiungi una spesa" (apre 2.19 vuota) *(prova: percorsi "Spesa dell'attività", "Conti: si apre e mostra le spese")*
- [x] Elenco costi fissi con "prossima: [data]" e "X/mese|trimestre|anno"
- [x] "+ Aggiungi un costo fisso": modulo con nome, importo, Ogni quanto (Mensile, Trimestrale, Annuale), Prossima scadenza (data), Categoria (Mezzi, Ufficio, Personale, Altro), Annulla / Salva
- [x] Errori del modulo: "Scrivi il nome del costo", "Scrivi l'importo", "Scegli la data di scadenza"
- [x] Costo fisso già salvato: si apre lo stesso modulo, si salva da solo, con Elimina (messaggio con Annulla) e Chiudi
- [x] Rata INPS tra i costi fissi: nota "Questo lo tiene in ordine l'app…"
- [x] Stipendio di un dipendente tra i costi fissi: al tocco "Lo stipendio si cambia in Profilo › Chi lavora con te"
- [x] In fondo "Report avanzato ›" (apre 2.30) — solo dopo 10 lavori fatti con il prezzo; prima un riquadro sfocato "Si apre dopo 10 lavori fatti · Ne mancano N"

### 1.5 Preventivi
*(17/12 sera: rifatta coi pezzi come `prove/preventivi-tutto`: righe al posto delle carte, campi a linea, foglio bianco com'è nel PDF con sotto Manda su WhatsApp pieno e le righe Scarica il PDF · Stampa · Modifica; "Scrivi il preventivo" sotto il titolo, Parla è quello grande in basso)*
`index.html` › `#vista-preventivi` (prev-corpo, prev-bar, prev-hint-pill); `11b-preventivi.js` (disegnaPreventivi) *(prova: percorsi "Preventivo…", questionario.test)*.

Prima volta
- [x] Benvenuto "Preventivi con i tuoi prezzi, in un minuto" con i 3 passi
- [x] "Imposta i prezzi" (apre 2.31) e "Salta per ora"

Elenco
- [x] Tasto prezzi in alto: "Imposta prezzi" finché non li hai messi, poi solo l'icona; apre 2.31
- [x] Barra in basso: Parla, casella "Scrivi il preventivo", freccia per prepararlo
- [x] Il cliente nominato nella frase va da solo nel campo Cliente
- [x] Senza testo: "Descrivi prima il lavoro da fare"
- [x] Prima del primo preventivo, se mancano i tuoi dati (nome, P.IVA, telefono, indirizzo, IVA) si apre "Prima di tutto" e dopo si continua *(prova: questionario.test)*
- [x] Assistente non attivo: si apre "Attiva l'assistente" (2.10)
- [x] Mentre prepara: puntini sulla freccia
- [x] Errore: "Il preventivo non si è preparato…" con il motivo
- [x] L'assistente può fare una domanda (es. i metri) con risposte da toccare più "Non so" *(prova: questionario.test)*
- [x] Nessun preventivo: "Nessun preventivo", come si fa, "Prova a dire «…»"
- [x] Con meno di 3 preventivi: riga "Tocca Parla e descrivi il lavoro…"
- [x] Titolo "N preventivi" e "N da mandare"
- [x] Ogni riga: cliente, numero, data, prime 2 voci (+N), totale con IVA, Bozza / Mandato / Accettato / Rifiutato; divise in Da mandare, Aspettano risposta, Accettati, Rifiutati (chiusi, "Mostra")
- [x] "Il cliente ha risposto?" Accettato / Rifiutato — solo se mandato e senza risposta; messaggio con Annulla
- [x] Tocco sull'etichetta dell'esito: la toglie (con Annulla)
- [x] Tenendo premuta la riga: WhatsApp, Apri, Modifica, Elimina (messaggio con Annulla) — anche dentro il preventivo
- [x] Tocco sulla carta: apre il preventivo intero

Anteprima (dopo che l'assistente l'ha preparato, o con Modifica)
- [x] "Indietro" (salva come bozza se ci sono voci)
- [x] Cliente (cerca o aggiungi, con suggerimenti) e Indirizzo facoltativo
- [x] Voci: descrizione, importo, ✕; etichetta "Dal tuo listino" / "Stima · controlla" / "Stima corretta da te"
- [x] Scelta dell'IVA per voce — solo se hai più di un'IVA
- [x] "+ Aggiungi voce"; microfono per cambiare le voci a voce
- [x] Totale (con IVA se c'è); nota dell'assistente
- [x] "Offerta valida per N giorni"
- [x] Pagamento e Tempi dei lavori con la spunta di Fatto, spuntati compare il campo
- [x] "Salva e scarica PDF"; "Scarta il preventivo" tenendo premuto
- [x] Dopo il salvataggio, se hai corretto una stima: "Metto X a Y tra i tuoi prezzi?" con Sì *(prova: questionario.test)*

Preventivo intero
- [x] "Tutti i preventivi" per tornare
- [x] Avviso "Aggiungi nome e P.IVA…" — solo se mancano
- [x] Il documento: tua attività, P.IVA, telefono, email, indirizzo, numero, data, validità, cliente (modificabile), voci, imponibile, IVA, totale, frase del forfettario, note/pagamento/tempi
- [x] "Scarica PDF" (senza internet: messaggio con "Stampa")
- [x] "Manda su WhatsApp" (senza cliente: "Aggiungi il nome del cliente prima di inviare"); da lì diventa "mandato"
- [x] Icona Stampa

### 1.6 Impostazioni (l'elenco)
`index.html` › `#vista-impostazioni`; `10b-profilo-e-impostazioni.js` (disegnaImpostazioni); voci in `10-voci-impostazioni.js` (GRUPPI_IMP).
- [x] Tasto Indietro
- [x] Gruppi: Come appare, Notifiche, I tuoi dati, Aiuto (le voci sono nel capitolo 4)
- [x] Ogni voce: nome e valore di adesso; *(17/12 sera)* si apre in una pagina sua con "‹ Impostazioni" (come il Profilo); l'indietro del telefono torna all'elenco. Vibrazione ha l'interruttore sulla riga; Per iniziare, Guida completa, Rivedi il tutorial e Metti l'app nella schermata Home fanno subito la cosa
- [x] ~~Segno "fatto" per gruppo~~ *(17/12 sera: tolto; il valore arancione dice cosa manca)*
- [x] Casella nascosta per scegliere il file della copia (`i-ripristina`)

### 1.7 Profilo (l'elenco)
`index.html` › `#vista-profilo`; `10b-profilo-e-impostazioni.js` (GRUPPI_PROFILO, VOCI_PROFILO, apriPaginaProfilo).
- [ ] Tasto Indietro
- [ ] Carta della tua attività: iniziali, nome (o "La tua attività"), sotto telefono · indirizzo oppure "Da compilare" in arancione; tocco = pagina La tua attività (3.1)
- [ ] Gruppo "Il lavoro": Giorni in cui lavoro, Chi deve pagare, Tasse e contributi, La tua zona
- [ ] Gruppo "Altro": Chi lavora con te, Tipi di cliente, Lavori più comuni, Costi rapidi, Tipi di spesa, Giornata di lavoro, Cronometro
- [ ] Le voci non messe in nessun gruppo compaiono lo stesso
- [ ] Righe "nome · valore ›"; valore arancione se la voce non è completa
- [ ] Ogni voce si apre in una pagina sua con "‹ Profilo"; l'indietro del telefono torna all'elenco, allo stesso punto
- [ ] Da Conti si arriva dritti alla pagina Tasse e contributi

---

## 2. Fogli e finestre

### 2.1 Avvisi
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: righe nei gruppi col numero accanto, a destra un tasto scritto e la ✕; niente più pallino e frecce; vuoto con la spunta di Fatto)*
`index.html` › `#avvisi-foglio`; `09d-avvisi-home.js` (disegnaAvvisi) *(prova: avvisi.test, avvisi-nascosti.test, solleciti.test)*.
- [ ] Gruppi in quest'ordine: Cronometro, Non ti hanno pagato, Costi fissi, Lavori in sospeso, Senza prezzo
- [ ] 3 per gruppo più "Mostra altri"
- [ ] Tocco sul testo: apre la cosa (lavoro, cliente, costo)
- [ ] Tasti secondo l'avviso: Sistema, Metti prezzo, Chiama o WhatsApp col messaggio giusto del sollecito, Pagata/Pagato e Sposta per i costi fissi, Paga (dipendente)
- [ ] Senza numero di telefono: lo dice *(prova: avvisi-nascosti.test)*
- [ ] X: nasconde per 7 giorni, con Annulla; torna prima se diventa rosso *(prova: avvisi-nascosti.test)*
- [ ] Costi fissi avvisati 3 / 7 / 15 giorni prima (mensile / trimestrale / annuale) *(prova: avvisi.test)*
- [ ] Vuoto: "✓ Nessun avviso"
- [ ] Tocco fuori: chiude

### 2.2 Note rapide
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: righe con la spunta di Fatto, la ✕ per eliminare, "+ Nuova nota" scritto)*
`index.html` › `#note-rapide`; `05b-note-rapide.js`.
- [ ] Elenco delle note
- [ ] Spunta = fatta (se legata a un promemoria segna anche quello), con Annulla
- [ ] Tocco sul testo: modifica titolo e testo; si salva con la ✓; una sola nota aperta alla volta
- [ ] X = elimina (toglie anche il promemoria), con Annulla
- [ ] "Nuova nota" in basso
- [ ] Testo quando è vuota
- [ ] Il numerino sul tasto Note si aggiorna
- [ ] Una frase "ricordami…" detta a Parla finisce sempre qui (con promemoria se dice un giorno), con Annulla

### 2.3 Nuova nota
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: campo a linea, "Dove la metto?" a barra divisa Solo nota · Cliente · Lavoro · Giorno, clienti e lavori a righe, i giorni a barra)*
`index.html` › `#nn-pop`; `04-nuove-spese-note-pagamenti.js` *(prova: doppioni.test)*.
- [ ] Casella del testo
- [ ] "Dove la metto?": Solo nota (di partenza) / A un cliente / A un lavoro / A un giorno
- [ ] A un cliente: cerca, primi 3 più "Mostra tutti", con segno lavoro / deve / ultimo
- [ ] A un lavoro: cerca, i 2 più vicini a oggi, "Mostra altri" fino a 10, poi tutti
- [ ] A un giorno: Oggi, Domani, Dopodomani, Altro giorno (calendario); titolo facoltativo
- [ ] Aperta dal Pannello del giorno: parte da "A un giorno" su quel giorno
- [ ] Salva spento finché manca il testo; messaggi d'errore; messaggio dopo il salvataggio
- [ ] Tocco fuori: chiude

### 2.4 Nuovo pagamento
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: chi ti deve a righe, la cifra grande a linea col €, le cifre pronte sotto)*
`index.html` › `#np-pop`; `04-nuove-spese-note-pagamenti.js`.
- [ ] "Chi ti ha pagato": solo chi deve, in ordine di ritardo; la lista si apre da sola
- [ ] Importo: mette da solo quanto deve; cifre pronte (tutto / metà)
- [ ] Salva spento finché mancano dati; messaggi d'errore
- [ ] Nessun messaggio dopo il salvataggio *(prova: percorsi "Pagamento: Rossi paga 50 €")*

### 2.5 Cosa vuoi aggiungere? (tasto Nuovo)
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: righe come il menu della carta, le spente grigie col perché)*
`index.html` › `#scegli-pop`; apriSceltaAggiungi *(prova: doppioni.test)*.
- [ ] Nuovo lavoro (apre 2.12)
- [ ] Nota (apre 2.3)
- [ ] Spesa dell'attività (apre 2.19)
- [ ] Costo di un lavoro: grigia con "Nessun lavoro"; poi "Di quale lavoro?" con 6 lavori più "Mostra tutti"; apre i Costi del lavoro
- [ ] Pagamento: grigia con "Nessuno ti deve soldi"; apre 2.4
- [ ] Sposta: grigia se non c'è niente; "Quale lavoro sposti?", poi carta nelle Conferme e calendario 2.9
- [ ] Toccando Nuovo il messaggio in basso sparisce

### 2.6 Conferme
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: ogni cosa capita è una riga senza riquadro, "Manca: …" in giallo, Conferma / Completa i dati e Scarta scritti)*
`index.html` › `#ai-inbox`; apriInbox('tutto') in `06-assistente-ai.js` / `03d` *(prova: attrezzi.test, simulazione-correzioni.test)*.
- [ ] Sezioni: Nuovi lavori, Note, Da spostare, Costi, Pagamenti
- [ ] Vuota: "Niente da confermare."
- [ ] Nuovo lavoro con dati mancanti: "Manca: nome, giorno, via", tasto "Completa i dati" (apre 2.7), Scarta
- [ ] "Senza via: la aggiungi quando vuoi"
- [ ] Cliente che ha già un lavoro: "Aggiungi a [giorno]" / Nuovo lavoro / Scarta
- [ ] Lavoro che si ripete: "Fino a quando?" *(prova: fino-a.test)*
- [ ] Pagamento: "✓ Ricevuto" se da verificare; matita = cliente e importo; "Per quale lavoro?" (Dal più vecchio, i lavori da pagare, acconti); avviso se la cifra è troppo alta (si preme di nuovo); Annulla
- [ ] Costo: Descrizione, Importo, Tipo (Personale / Di un cliente), cerca cliente, per quale lavoro; "ogni mese" = costo fisso
- [ ] Da spostare: Pianifica / Scegli il giorno (apre 2.9)
- [ ] Nota: Cliente / Nota; con un giorno diventa promemoria
- [ ] "✓ Conferma" e Scarta con animazione; una carta già decisa non si tocca più
- [ ] Tasto matita in alto (`ai-inbox-edit`) — di solito nascosto
- [ ] Tocco fuori: chiude

### 2.7 Completa i dati del lavoro
Dentro le Conferme (`03d-frase-dettata-e-conferme.js`).
- [ ] Indietro / Conferma
- [ ] Campi che mancano evidenziati
- [ ] "↑ Verifica il giorno suggerito"

### 2.8 Storico
`index.html` › `#storico`; apriStorico *(prova: storico.test)*.
- [ ] Si apre con "Vedi storico" quando le Conferme sono aperte su una sola categoria
- [ ] Voci in attesa con Conferma / Scarta
- [ ] Voci già decise con Rivedi

### 2.9 Sposta (scegli il giorno nuovo)
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: il calendario senza riquadri come la home)*
`index.html` › `#ripr-pop`.
- [ ] Nome del lavoro e data vecchia
- [ ] Calendario con frecce mese prima / dopo
- [ ] Niente giorni passati né lo stesso giorno
- [ ] Tasto "Conferma [giorno]"
- [ ] Usato anche per spostare la scadenza di un costo fisso (da Avvisi)

### 2.10 Attiva l'assistente
**Tolto il 24/12 notte**: niente più codici né chiavi, si entra con Google (schermata Entra, `05d-account.js`).
- [ ] Casella per il codice (es. PANDA42) oppure la chiave
- [ ] Tasto Incolla
- [ ] "Salva e parla" / Salva
- [ ] "Controllo…" mentre verifica
- [ ] Errori: codice sbagliato, spento, troppi tentativi, niente internet
- [ ] Riga del motivo (perché si è aperta)

### 2.11 Ti ascolto (microfono)
`index.html` › `#mic-box`; avviaMicrofono in `06-assistente-ai.js` *(prova: frasi.test, attrezzi.test)*.
- [ ] Frase d'esempio
- [ ] Testo che compare mentre parli
- [ ] Etichetta di cosa ha capito (lavoro, pagamento…)
- [ ] Barra del silenzio: "Quando hai finito, salvo da solo" / "Salvo tra un attimo"
- [ ] 8 secondi senza parlare: "Non ho sentito niente"
- [ ] X = annulla senza salvare
- [ ] Toccare di nuovo Parla = salva subito
- [ ] "Scrivi invece di parlare" (sparisce dopo 3 volte che hai tenuto premuto Parla)
- [ ] "Microfono bloccato" con le istruzioni
- [ ] Dopo: "N voci da confermare", note salvate, "Non ho capito bene: salvato come nota", "Niente internet"
- [ ] Assistente nuovo: fa subito con Annulla, oppure "Da confermare: …", oppure finestrella di risposta con Ok; "Non ho segnato niente" per frasi vuote

### 2.12 Nuovo lavoro
`index.html` › `#foglio`; `03-foglio-lavoro.js` (apriFoglio), `03b`, `03c` (salva) *(prova: percorsi "Nuovo lavoro", foglio.test, fino-a.test, costi.test)*.
- [ ] Bozza ripresa: "Ripreso quello che avevi scritto" con Svuota (dura 24 ore)
- [ ] Nome con "Ce l'hai già?" (3 trovati, "Usa questo"); poi cliente scelto con Cambia
- [ ] Indirizzo (parte con "Via "; indirizzi suggeriti) — nascosto se il cliente noto ha già l'indirizzo
- [ ] Telefono con "+" fino a 3 — nascosto per un cliente noto
- [x] "Cosa c'è da fare" con i lavori comuni: 3 principali, "···" per gli altri; tocco aggiunge / toglie
- [x] Prezzo: casella più 3 cifre pronte (ultima volta / solito)
- [x] Data: "Altro giorno" più i 3 giorni migliori con quanto sono pieni e la pioggia
- [x] "Più giorni": apre subito il calendario da–a; intervalli con ✕, "Scegli/Cambia i giorni", "Scegli ancora N giorni"
- [x] Orario: "Nessuna ora" / "Alle…", poi "Fine…" (la fine deve venire dopo l'inizio); "(ogni giorno)" nei lavori di più giorni
- [ ] "Con chi?" — solo se lavori con dipendenti e c'è l'ora
- [x] Costi: "+ Collaboratore" (nome, lista ▾, "+ Nuova persona", ore, minuti, € all'ora), costi rapidi "+", "+ Altro", ✕
- [x] "Altre opzioni": Tipo cliente
- [ ] "Paga ogni" N mesi — solo per un Condominio nuovo
- [x] "Si ripete": 6 scelte con "prossima il…", Personalizzato col calendario, "Fino a quando?", nota
- [ ] Colore del cliente: matita per modificare/togliere i colori, "+" apre la tavolozza (2.16), al massimo 7
- [x] Note
- [x] Salva (diventa "Salvato"); errori: nome, prezzo, giorni, fino a quando; messaggio "(+N ripetuti)"
- [ ] Microfono del foglio (`f-micro`, "Prova tu: scrivi una frase") — vedi Dubbi

### 2.13 Nuovo cliente
Stesso foglio `#foglio` (03).
*(17/12 sera: campi a linea, il + per un altro numero in fondo al campo telefono, Tipo a barra divisa.)*
- [x] Nome, indirizzo, telefoni
- [x] Tipo, colore, note già aperti
- [x] Salva; nome già usato = errore *(prova: inizio.test, nomi doppi)*
- [x] Dopo il salvataggio si apre la Scheda cliente

### 2.14 Modifica cliente
Stesso foglio `#foglio` (03) *(prova: percorsi "Modifica cliente")*.
- [x] Si salva da solo ("Salvato"), niente tasto Salva
- [x] "Nei preventivi › Cliente impegnativo": interruttore con la % in più *(prova: questionario.test)*
- [ ] "Si ripete"
- [x] Nome non valido: torna quello di prima
- [x] Cambiare il nome aggiorna lavori, pagamenti, preventivi, note, cronometro

### 2.15 Scegli il giorno (calendario dell'app)
`index.html` › `.q-pop`; scegliGiorno.
- [ ] Frecce, mese e anno
- [ ] "Deseleziona tutto" — solo quando si scelgono più giorni
- [ ] Tocco fuori: chiude

### 2.16 Tavolozza dei colori
`index.html` › `#pal-pop`; apriTavolozza in `03-foglio-lavoro.js` *(prova: colore-app.test)*.
- [ ] Anello dei colori, grigi al centro
- [ ] Indietro / Salva
- [ ] Usata per: colore del cliente, colore dei tipi di cliente, "Altro" colore dell'app

### 2.17 Scheda del lavoro
`index.html` › `#lavoro`; `08-lavori-e-conti.js` (disegnaLavoro).

Lavoro da fare (modo modifica)
- [x] Riga del cliente "Scheda cliente ›" (ferma se sei arrivato dalla scheda)
- [x] Riga Giorno (apre Sposta) — solo se non è fatto
- [x] Prezzo / Costi / Guadagno
- [x] Tendina Orario: inizio, fine; "Ore fatte" / "Quanto ci hai messo?" con ore, minuti, scelte pronte, "Dal cronometro"; "Con chi?" con ore d'orologio e ore di lavoro *(prova: cronometro.test, costi.test)*
- [x] Tendina Prezzo: cambiandolo propone "Anche nei prossimi N? Sì, tutti"
- [x] Tendina Costi: righe, ✕ con Annulla, Totale costi, "+ Collaboratore", costi rapidi, "+ Altro"
- [x] Tendina Cosa c'è da fare
- [x] Tendina Note
- [x] "Elimina lavoro · tieni premuto", con Annulla
- [x] Si salva da solo; le tendine aperte restano aperte; si può aprire dritta su Costi, Prezzo o Ore

Lavoro fatto (modo resoconto, dalla Scheda cliente)
- [x] Soldi e voci dei costi
- [x] Data
- [x] Pagamento: "pagato dopo N giorni" / "da incassare"
- [x] Durata: in ore con "€ all'ora", in giorni con "€ al giorno" (lavori di più giorni), oppure "+ Metti le ore"
- [x] Giornate, note
- [x] Modifica, Rimetti da fare, Elimina (tieni premuto)

### 2.18 Promemoria
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: campi a linea, il giorno come riga, "Segna come fatto" con la spunta di Fatto, Elimina tenendo premuto scritto in rosso)*
`index.html` › `#memo-pop`; apriMemo.
- [ ] Cosa ricordare
- [ ] Dettagli (si salvano da soli)
- [ ] Giorno con Sposta
- [ ] Fatto / Rimetti da fare, con Annulla
- [ ] "Elimina promemoria · tieni premuto", con Annulla

### 2.19 Spesa (nuova o da cambiare)
`index.html` › `#spesa-pop`; apriSpesa in `08-lavori-e-conti.js` *(prova: percorsi "Spesa dell'attività")*.
- [x] "Cos’è" scritto a mano (es. "Carburante furgone"); sotto, le spese veloci: 3 più "···"
- [x] Quanto, con cifre pronte
- [x] Nota
- [x] Giorno
- [x] "Come la conto": Una volta / Ogni mese / Ogni anno / Divisa in mesi (− + mesi, quota al mese)
- [x] Spesa nuova: solo Salva (si esce con la X), con errore se manca qualcosa
- [x] Spesa esistente: si salva da sola; "Elimina spesa" con Annulla

### 2.20 Rimasti indietro
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: la spunta di Fatto a sinistra, "Sposta" scritto a destra che apre la barra Oggi · Domani · Altro giorno)*
`index.html` › `#indietro-pop` *(prova: avvisi.test, lavori rimasti indietro)*.
- [ ] Elenco dei lavori passati non segnati
- [ ] Fatto
- [ ] "Sposta a": Oggi / Domani / Altro giorno

### 2.21 Quanto ti deve?
*(17/12 sera: rifatta coi pezzi come `prove/finestre-tutto`, stile nel blocco "FINESTRE PICCOLE COI PEZZI" di `stili.css`: la cifra grande a linea, le cifre pronte, Segna fatto pieno e sotto "Senza prezzo, lo metto dopo")*
`index.html` › `#prezzo-pop`.
- [ ] Casella del prezzo
- [ ] Senza prezzo
- [ ] Segna fatto

### 2.22 Pannello del giorno
`index.html` › `#giorno-panel`.
- [ ] Promemoria e lavori del giorno, con ore di inizio e fine e ✓ se fatti
- [ ] Tocco = apre il lavoro
- [ ] Carta trascinata di lato = menu
- [ ] In fondo: Nuovo lavoro / Nuova nota / Sposta
- [ ] Vista Sposta: lavori con "Sposta"; in un giorno vuoto "Da programmare" (Metti qui) e "Già programmati" (Sposta qui); Indietro

### 2.23 Per iniziare
`index.html` › `#inizio`; `09b-per-iniziare.js` (apriInizio) *(prova: inizio.test)*.
- [ ] Passo 1: "Prendi dalla rubrica" (con i messaggi per Samsung / Chrome e "Apri con Chrome")
- [ ] "Importa da file contatti" (.vcf)
- [ ] "O scrivi un nome" con Aggiungi
- [ ] Clienti presi, con ✕
- [ ] Passo 2 "Da incassare": interruttore per cliente, Quanto, Da quanto (Da poco / 1–3 mesi / Più di 3 mesi)
- [ ] Indietro / Salva
- [ ] I contatti condivisi verso l'app dal telefono arrivano qui

### 2.24 Scheda cliente
`index.html` › `#scheda`; `07-clienti.js` (disegnaScheda) *(prova: soldi.test, solleciti.test)*.
*(17/12 sera: alone sfumato in cima, arancione/rosso/verde secondo il cliente; "Pagato tutto" pieno e "In parte" col bordo; pagamenti e lavori a righe.)*
- [x] In alto: ‹, nome, "+" nuovo lavoro (ricopia l'ultimo lavoro), modifica (apre 2.14)
- [x] Iniziali, tipo, indirizzo, telefoni con Chiama / WhatsApp, si ripete, note
- [x] "Ti deve" con il ritardo
- [x] Pagato tutto (con Annulla)
- [x] Pagato in parte: per quale lavoro, quanto, "Segna pagato", errori
- [x] Acconto già dato
- [x] Riga del sollecito con il tasto del passo giusto (messaggio, Chiama…)
- [x] Oppure "Tutto pagato · ha dato X in più"
- [x] Pagamenti: l'ultimo più "Mostra altri", totale, "→ cosa ha coperto"; tocco = Pagamento (2.25)
- [x] Lavori: resa (Lavori / Costi / Guadagno), nota sui costi; righe da fare e fatte con stato del pagamento e guadagno; tocco = apre il lavoro (resoconto se fatto)
- [x] In fondo "Elimina cliente · tieni premuto", con Annulla

### 2.25 Pagamento (cambiare un pagamento)
`index.html` › `#pag-pop`.
- [x] Quanto, Giorno, Nota, Per quale lavoro
- [x] Salva, con Annulla
- [x] Elimina (tieni premuto), con Annulla

### 2.26 Rubrica
`index.html` › `#rubrica`.
- [x] Cerca
- [x] Lettere A-Z (spente se non c'è nessuno)
- [x] Elenco per lettera col pallino del colore
- [x] Tocco = Scheda cliente

### 2.27 Menu del lavoro (tenere premuta la carta, mezzo secondo)
**Dal 17/12 sera non c'è più**: le sue voci stanno nel menu rapido (2.28). Anche lo scorrimento di lato nel Pannello del giorno apre il menu rapido.
- [x] Segna come fatto / Rimetti da fare (nel menu rapido)
- [x] Sposta (nel menu rapido)
- [x] Chiama, Apri la mappa (= Portami lì), Apri il lavoro (nel menu rapido)
- [x] Annulla (= la X del menu rapido)

### 2.28 Menu rapido (tenere premuto un cliente o una carta)
`#menu-rapido`; `19-menu-rapido.js` *(prova: menu-rapido.test)*.
- [x] Chiama
- [x] WhatsApp (senza numero: per prima cosa "Aggiungi il numero")
- [x] Portami lì (solo con indirizzo)
- [x] Apri il lavoro (dalla carta)
- [x] Apri la scheda
- [x] Nuovo lavoro

### 2.29 Tasse e INPS
`#tasse-pop` (creato da JS); apriTasse in `21-conti-pagina.js`.
- [x] Indietro (anche Esc)
- [x] "Del [anno], per X incassati": circa X, con le righe (tasse, INPS, IVA…)
- [x] Avviso del tetto — solo se serve
- [x] "Le prossime scadenze" (fino a 8): data, cosa, cifra; la prima evidenziata — solo per l'anno in corso
- [x] Nota F24 / sabato-domenica; rate INPS nei costi fissi; IVA il 16
- [x] Nota sulle spese (ordinario), nota "Non sai se sei nel forfettario…"
- [x] "È una stima…"
- [x] "Cambia le risposte ›" / "Rendi la stima precisa ›" (apre Profilo › Tasse e contributi)

### 2.30 Report avanzato
`#report-pop` (creato da JS); apriReport / disegnaReport in `21-conti-pagina.js` *(prova: conti-calcoli.test)*.
- [x] Indietro (anche Esc); scelta Mese / 12 mesi; nome del periodo
- [x] "Su cosa puntare": lavori in euro all'ora (barre, la tua tariffa dal listino), consiglio; "servono almeno 2 lavori dello stesso tipo"; nota sui lavori senza ore
- [x] Clienti migliori per ora (3 più "Mostra altri"; tocco = Scheda cliente), "Rendono poco", consiglio
- [x] Preventivi: quanti diventano lavori (sì / no / in attesa), consigli ("richiama"…)
- [x] "Di ogni 100 € che incassi": barra tuoi / tasse / INPS / IVA, frase, consiglio — solo con incassi quest'anno
- [x] "Dove vanno i soldi": tipi di spesa ora e prima, percentuale sulle entrate, consiglio sul gasolio
- [x] "Da tenere d'occhio": soldi fermi per età (fino a 1 mese, 1-2, più di 2), fino a 3 clienti con Chiama / Apri, mesi senza lavoro con il consiglio di quanto mettere da parte, cliente che vale troppo

### 2.31 I tuoi prezzi (questionario)
`index.html` › `#prev-form`; `12-questionario-prezzi.js` *(prova: questionario.test)*.
- [ ] Passo "Prima di tutto" — solo se mancano i tuoi dati (nome, P.IVA, telefono, indirizzo, IVA); finisce nel Profilo; "Completa i dati che mancano"
- [ ] "Quanto vale un'ora del tuo lavoro?"
- [ ] "Sotto quale cifra non esci?"
- [ ] "Fai pagare il viaggio?"
- [ ] "Quali lavori fai?" (già spuntati quelli del Profilo; "Scegli almeno un lavoro"; Aggiungi)
- [ ] Per ogni lavoro: "come lo fai pagare? / quanto chiedi?" con esempio, "Di solito", "Togli questo lavoro"
- [ ] "Cosa ti fa alzare il prezzo?" (0/10/20/30/50 %)
- [ ] "Cosa aggiungi di solito?"
- [ ] "Le tue regole" (Arrotondo a 5 € / a 10 €, Sconto ai clienti fissi; facoltativo)
- [ ] "La prova": 3 esempi con i tuoi prezzi, "Troppo poco" / "Troppo" per sistemarli
- [ ] Tasti Non so, Salta, Indietro, Avanti, Salva; microfono per dettare
- [ ] Già compilato: si parte dal riepilogo, "Tocca quello che vuoi cambiare"

### 2.32 Spiegazione "i"
apriPrevInfo in `11b-preventivi.js`.
- [ ] Titolo, testo, Chiudi (usata da tutti i tasti "i")

### 2.33 Notifiche: il foglio di un momento
`#nt-pop` (creato da JS); apriTappaNotifica in `13-notifiche.js` *(prova: notifiche.test)*.
- [ ] Titolo e X; tocco fuori chiude
- [ ] Accesa / Spenta
- [ ] A che ora: − / ora / +, ore pronte; tocco sull'ora = la scegli o la scrivi (2.36)
- [ ] "Quanto prima del lavoro" — solo per "Si parte"
- [ ] "In questi giorni" — solo mattina e sera
- [ ] "Cosa ti dico" (le voci da includere)
- [ ] "Come arriva" (suona / in silenzio)
- [ ] Ogni tocco si salva subito

### 2.34 Pausa delle notifiche
`#nt-pop`; apriPausaNotifiche *(prova: notifiche.test)*.
- [ ] Fino a domenica / Una settimana / Due settimane
- [ ] "Oppure scegli il giorno" e "Metti in pausa"

### 2.35 Te lo ricordo domattina?
`#guida-notifiche` (creato da JS); forseChiediNotifiche in `14-guida.js` *(prova: guida.test)*.
- [ ] Solo al primo lavoro segnato per domani, una volta sola
- [ ] "No grazie" / "Sì, avvisami" (poi il telefono chiede il permesso; messaggio di risposta)

### 2.36 Finestre di domanda
`10c-copia-dei-dati.js` (chiediConferma, chiediSceltaTra, chiediOra, mostraPassi).
- [ ] Domanda Sì / Annulla (rossa se è pericolosa)
- [ ] Scelta tra più tasti
- [ ] "A che ora?": casella, Va bene / Annulla; "Scrivi l'ora così: 6:47" *(prova: inizio.test, ore scritte)*
- [ ] Passi numerati con tasti (es. "Ora scegli WhatsApp")

### 2.37 Metti l'app nella schermata Home
mettiInHome in `14-guida.js` (`#guida-home`).
- [ ] Se il telefono lo permette: la sua finestra di installazione; "Va bene: lo ritrovi in Impostazioni › Come si usa" se rifiuti
- [ ] Altrimenti i 3 passi (diversi per iPhone e Android) con "Ho capito"
- [ ] Dopo l'installazione: "Fatto: ora la trovi tra le app del telefono"

---

## 3. Le voci del Profilo

### 3.1 La tua attività ("Il nome della tua attività")

*(17/12 sera, coi pezzi: al posto della ✓ accanto ai campi, sotto il campo sbagliato c'è cosa fare: "La partita IVA ha 11 cifre: ne hai scritte N", "Scrivi il numero intero, almeno 10 cifre", "Scrivila così: nome@esempio.it")*
VOCE_DATI_ATT in `10-voci-impostazioni.js`.
- [x] Nome o ragione sociale, con ✓ quando c'è
- [x] Partita IVA (11 cifre), con ✓
- [x] Telefono (almeno 10 cifre), con ✓
- [x] Email, con ✓
- [x] Indirizzo sede, con ✓
- [x] La ✓ si accende mentre scrivi; si salva uscendo dalla casella
- [x] "IVA sui preventivi": Nessuna, 4%, 10%, 22% (più d'una; "Nessuna" toglie le altre)
- [x] Testo: cosa va nel preventivo, chiedi al commercialista, tasse nella voce "Tasse e contributi"
- [x] Completa solo con tutti e 5 i campi giusti (se no il valore è arancione)

### 3.2 Giorni in cui lavoro
id `giorni`.
- [x] 7 tasti L M M G V S D, accesi / spenti
- [x] "Almeno un giorno deve restare acceso"
- [x] Testo: i giorni spenti non vengono proposti, dal calendario si possono scegliere lo stesso
- [x] Valore: "Lun–Sab", "Tutti i giorni" o l'elenco

### 3.3 Chi deve pagare
id `solleciti` *(prova: solleciti.test)*. Rifatta coi pezzi il 17/12 (ramo `meno-roba`), controllata riga per riga su 127.0.0.9.
- [x] Il tuo nome (firma)
- [x] "i" con le parole tra graffe ({nome}, {lavoro}, {importo}, {scadenza}, {inviato}, {firma}): ora la spiegazione compare sotto "Quando e cosa mandare"
- [x] 1° messaggio: dopo N giorni (− +), testo modificabile, occhio = come arriva su WhatsApp, "Testo di base" (ora compare solo se il testo è cambiato)
- [x] 2° messaggio: dopo N giorni (− +), "Parte solo se il 1° è partito", testo, occhio, Testo di base
- [x] Telefona: dopo N giorni (− +), "sulla carta del cliente compare Chiama"
- [x] Ultimo avviso: 5 giorni di lavoro dopo la telefonata, testo, occhio, Testo di base
- [x] Ogni passo dopo quello prima (1-180 giorni)
- [x] Testo vuoto: torna quello di base; la casella si allunga quanto il testo
- [x] Valore: "7 · 14 · 21 giorni · firmato …"
- [x] Nuovo: ogni messaggio è compresso (titolo, quando, due righe); si apre toccandolo, uno per volta, e si richiude con la freccina in fondo

### 3.4 Tasse e contributi
VOCE_FISCO in `21-conti-pagina.js` *(prova: conti-calcoli.test)*. Rifatta coi pezzi il 17/12 (ramo `meno-roba`), controllata riga per riga su 127.0.0.9.
- [x] Domanda 1 "C'è scritto regime forfettario?": Sì / No / Non lo so, con "i" (senza i numeri davanti alle domande)
- [x] Forfettario: "Meno di 5 anni?" (5% / 15%), con "i"
- [x] Forfettario: "Che lavoro fai?" (67% / 86%), con "i" (righe con la spunta: risposte lunghe)
- [x] Forfettario › "Altre domande" (prima "Per chi ne sa di più"; resta aperto): coefficiente (− +, 40-86%), gestione INPS (Artigiano / Commerciante), sconto 35%, INPS fisso all'anno con "Usa X (il valore dell'anno)", rate INPS nei costi fissi (Sì / No)
- [x] Ordinario: "I prezzi hanno dentro l'IVA?", testo sulle spese (ora nella nota in fondo); "Altre domande": percentuale del commercialista (− +, 5-60%), gestione INPS
- [x] Non lo so: spiegazione "tengo la cifra più alta"
- [x] Piede "È una stima…"
- [x] Errore "Scrivi quanto paghi all'anno"
- [x] Ogni scelta si salva e aggiorna la rata INPS nei costi fissi
- Tolte di proposito: la frase in cima "Servono per dirti, nella pagina Conti…" e "Già pronti per un artigiano…" (regola 24.7: niente frasi che spiegano lo schermo)

### 3.5 La tua zona
id `zona` *(prova: meteo.test)*.
- [x] Testo: a cosa serve (vie, indirizzi, meteo)
- [x] "✓ Zona impostata: …" per 20 secondi, poi "Adesso: …"
- [x] Casella: cerca dalla 3ª lettera, "Cerco…", risultati da toccare, Invio = il primo
- [x] "Non trovo questo paese…", "Serve internet per cercare il paese."
- [x] "Usa dove sono adesso" ("Cerco dove sei…"); errori: telefono senza posizione, permesso negato, posizione non trovata

### 3.6 Chi lavora con te

*(17/12 sera: ogni persona è una riga come nella rubrica e apre la sua pagina "‹ Chi lavora con te"; "Togli …" rosso in fondo, con Annulla)*
id `persone` *(prova: costi.test)*.
- [x] Interruttore "Lavori con altre persone?"; spento = "Lavori da solo: nell'app non compare niente di persone"
- [x] Una persona aperta alla volta; le altre chiuse in una riga (nome · Collaboratore X €/h o Dipendente X €/mese)
- [x] Persona aperta: nome, ✕ (con Annulla), Collaboratore / Dipendente
- [x] Collaboratore: Costo all'ora
- [x] Dipendente: Stipendio al mese, Quanto ti costa al mese, Giorno di paga (1-31, errore se no), nota del commercialista
- [x] "+ Aggiungi una persona"; una riga nuova lasciata senza nome sparisce

### 3.7 Tipi di cliente
id `tipi`.
- [x] Elenco modificabile (nome si cambia scrivendo; ✕ con Annulla; "Aggiungi"; al massimo 30)
- [x] Pallino del colore per ogni tipo (apre la tavolozza)
- [x] Non si toglie se è l'ultimo o se lo usano dei clienti ("Lo usano N clienti")
- [x] Rinominare aggiorna i lavori
- [x] Errori "Questo nome c'è già", "Scrivi un nome"

### 3.8 Lavori più comuni
id `comuni`.
- [x] Elenco modificabile (al massimo 30)
- [x] Stella ★ = principale (al massimo 3, "Al massimo 3 preferiti…")
- [x] Testo: ★ compare subito nel foglio, gli altri con ···

### 3.9 Costi rapidi
id `costirapidi`.
- [x] Elenco modificabile, stella ★ (al massimo 3)
- [x] Rinominare aggiorna i costi dei lavori
- [x] Testo: i tasti "+" nei Costi di un lavoro; le persone sono in "Chi lavora con te"

### 3.10 Tipi di spesa dell'attività
id `tipispesa`.
- [x] Elenco modificabile (almeno uno, al massimo 30), stella ★ (al massimo 3)
- [x] Rinominare aggiorna le spese
- [x] Testo: ★ compare subito nella finestra spese

### 3.11 Giornata di lavoro
id `giornata`.
- [x] "Ore in una giornata di lavoro" − + (da 4 a 12)
- [x] Testo: serve a capire quanto è pieno un giorno

### 3.12 Cronometro
id `cronometro` *(prova: cronometro.test)*.
- [x] Esempio "6 h 52 min diventano …"
- [x] Scelte: Al minuto, A 5 minuti, Al quarto d'ora, Alla mezz'ora, All'ora
- [x] Testo: vale per le prossime volte

---

## 4. Le voci delle Impostazioni

### 4.1 Tema
id `tema`.
- [x] *(17/12 sera)* Solo Scuro / Chiaro, di base Scuro (chi aveva Automatico passa a Scuro); cambia subito anche il colore della barra del telefono

### 4.2 Colore dell'app
id `accento` *(prova: colore-app.test)*.
- [x] 5 colori pronti: Arancio, Foglia, Mare, Lavanda, Grafite, con ✓
- [x] Sesto cerchio "Altro" (apre la tavolozza)
- [x] Testo nella "i": i colori dei clienti non cambiano; sotto, 6 cose dell'app che cambiano colore

### 4.3 Grandezza del testo
id `testo`.
- [x] Piccolo / Normale / Grande

### 4.4 Vista del calendario
id `calendario-vista`.
- [x] *(17/12 sera)* Anteprima FINTA e piena (non i tuoi lavori): Mensile, Per settimane, Rotella, Agenda, Anno · Report
- [x] Frecce, puntini, scorrere col dito
- [x] "Usa questa vista" / "In uso"

### 4.5 Meteo
id `meteo` *(prova: meteo.test)*.
- [x] Interruttore "Mostra il tempo" (spento di base), con il credito MET Norway
- [x] Acceso senza zona: riga "Il paese · Da scegliere" in arancione che porta a Profilo › La tua zona
- [x] Acceso con zona: "Meteo di …", dove si vede
- [x] "Adesso il servizio non risponde" — solo se non risponde
- [x] Interruttori "Avvisa anche col gelo" e "Avvisa anche col vento forte"

### 4.6 Vibrazione
id `vibrazione`.
- [x] Testo: quando vibra; su iPhone non c'è
- [x] Interruttore (accendendolo vibra)

### 4.7 Notifiche
id `notifiche`; disegnaNotificheImp in `13-notifiche.js` *(prova: notifiche.test)*.
- [x] Riga di stato: iPhone (passo in più), non permesse, bloccate (con la strada nelle impostazioni del telefono), da attivare, attive (anche ad app chiusa o no)
- [x] 6 momenti in fila: Cosa c'è oggi, Si parte, Promemoria, Chiudi la giornata, Com'è andato il mese, (tempo dimenticato); spenti in grigio; tocco = foglio 2.33
- [x] "In ferie?" con "Metti in pausa" (2.34); in pausa: "In pausa fino a …" con "Togli la pausa"
- [x] "Ecco cosa ti arriverà domani" con le notifiche vere (o "niente", o "in pausa")
- [x] "Mandami una prova" (chiede anche il permesso)

### 4.8 Assistente vocale
id `chiave-ai` *(prova: chiama-claude.test)*.
- [x] Col codice: "L'assistente è attivo con il codice …" oppure "Metti qui il codice…"
- [x] "Questo mese l'assistente ha lavorato N volte"
- [x] "Metti il codice" / "Cambia codice" (apre 2.10); "Togli il codice"
- [x] Chiave vecchia sul telefono: testo e "Togli la chiave vecchia"
- [x] Interruttore "Aiutami a migliorare l'assistente" (frasi al server per 60 giorni) — solo col codice *(prova: misure.test)*
- [x] Senza server: "Metti la chiave" / "Cambia chiave" / "Togli la chiave"

### 4.9 Per iniziare
id `inizio`.
- [x] Testo e tasto Apri (apre 2.23)

### 4.10 Copia dei dati
id `copia`; `10c-copia-dei-dati.js` *(prova: copia.test)*.
- [x] Valore: "Ultima copia: …" / "Nessuna copia salvata", "· dati protetti"
- [x] "Manda la copia a me su WhatsApp" (le prime 3 volte i passi "Ora scegli WhatsApp"; "Copia salvata", "Copia non salvata")
- [x] "Rimetti i dati da una copia": passi con "Apri WhatsApp" o "Cerca il file nel telefono"
- [x] Prima di rimettere: "Rimettere questa copia?" con data e cosa c'è dentro, "Non si può annullare"
- [x] "Dati ripristinati…", errore "Questo file non è una copia dei dati…"
- [x] "Carica dati di prova" — solo sul computer

### 4.11 Ricomincia da zero
id `cancella`.
- [x] Testo: cosa toglie; si esce anche dall'account (24/12: i codici non ci sono più)
- [x] Tasto rosso: primo tocco "Tocca di nuovo per cancellare tutto" (4 secondi), secondo tocco "Cancello…"

### 4.12 Come si usa (17/12 sera: tre righe del gruppo Aiuto)
id `guida`.
- [x] "Guida completa" (apre 5.4)
- [x] "Rivedi il tutorial" (torna al Calendario e riparte la visita 5.1)
- [x] "Metti l'app nella schermata Home" (2.37) — solo se non è installata

### 4.13 Segnala un problema
id `contatti`; disegnaSegnala in `22-segnala.js` *(prova: segnala.test)*.
- [x] Valore: "N errori annotati" o "Problemi, domande o idee"
- [x] Casella "Cosa è successo?" (facoltativa, si ricorda)
- [x] Controllo dei dati: tutto a posto / cosa non va
- [x] Errori annotati: quanti
- [x] "Vedi cosa parte" / "Nascondi" con il riassunto tecnico
- [x] "Manda su WhatsApp" (parte anche al server)
- [x] "Copia il testo"
- [x] "Cancella gli errori annotati" — solo se ce ne sono

### 4.14 Privacy
id `privacy`.
- [x] I quattro testi (dati sul telefono, frasi, conteggi, notifiche)
- [x] "Cosa esce dal telefono, nel dettaglio" (apre la Guida su quell'articolo)
- [x] "Informativa completa e termini: presto disponibili"

### 4.15 Versione dell'app
id `info`.
- [x] Versione; riga Meteo MET Norway
- [x] "Aggiorna app"

---

## 5. Guida iniziale e Guida completa

### 5.1 Visita guidata
PASSI_GUIDA / avviaGuida in `14-guida.js` (`#guida`).
- [ ] Parte dal Calendario, in cima, con tutto chiuso
- [ ] Passo 1 "Parla" (luce sul tasto)
- [ ] Passo 2 "Le tue pagine" con i numeri 1-4 sulla barra
- [ ] Passo 3 "Il calendario"
- [ ] Passo 3 "Ogni lavoro" con una carta d'esempio (mai salvata): Vai, Inizia, Fatto *(prova: guida.test)*
- [ ] Passo 4 "Da sistemare" con un avviso finto: Avvisi, Conferme, Note, Nuovo; tasto "Ho capito"
- [ ] Avanti, Indietro, Salta ("La ritrovi in Impostazioni › Come si usa")
- [ ] La luce non finisce mai sotto la barra in basso

### 5.2 Raccontami di te
apriRaccontami in `14-guida.js` (`#guida-te`).
- [ ] Lineette dei passi, Indietro, Salta (dal 2° foglio)
- [ ] Foglio 1 "La tua attività": Nome (obbligatorio, accende Avanti), Indirizzo, Telefono, Email; Invio passa al campo dopo
- [ ] Foglio 2 "Dove e quando lavori": paese con ricerca, "✓ paese", giorni di lavoro
- [ ] Foglio 3 "Chi ti deve soldi": 3 soglie − + (messaggio, 2° messaggio, telefonata) con l'esempio in date vere
- [ ] Foglio 4 "Il tuo stile": vista del calendario e colore
- [ ] Ultimo foglio "Tutto pronto!": Prova il microfono, Metti i tuoi clienti, Mettila nella schermata Home (solo se non installata), "Più tardi"

### 5.3 Prova il microfono e Metti i clienti
provaMicrofono, clientiDallaGuida in `14-guida.js`.
- [ ] Assistente non attivo: "L'assistente non è ancora attivo" con dove metterlo
- [ ] "Prova adesso" con la frase da dire; "Basta"
- [ ] "È arrivato in Conferme": luce sul tasto; le Conferme si chiudono da sole quando hai finito
- [ ] "Fatto!" con "Cosa posso dire?" (apre la Guida sull'articolo delle frasi)
- [ ] Dopo: propone i clienti ("Ora i tuoi clienti?") o il microfono, con "Più tardi"
- [ ] Metti i clienti = apre Per iniziare (2.23)

### 5.4 Guida completa
`#manuale`; `15-manuale.js` (apriManuale, disegnaManuale); articoli in `16`, `17`, `18-manuale-*.js` *(prova: manuale.test)*.
- [ ] Testata: indietro con il nome di dove torni (Impostazioni, Guida, argomento) e X
- [ ] Cerca ("acconto", "sposta"…), risultati, "Non trovo niente per…"
- [ ] "Le 10 cose da sapere" con barra "N di 10" / "Tutte lette"; il prossimo da leggere evidenziato
- [ ] "Tutto il resto": 7 argomenti (Parla e Conferme; Calendario e lavori; Clienti e solleciti; Soldi; Preventivi; Impostazioni e dati; Problemi e parole)
- [ ] Argomento: barra "N di M", capitoli con gli articoli (pallino letto / non letto)
- [ ] Articolo: titolo, riassunto, disegno (per alcuni), testo, "Domande frequenti", "Vedi anche" (fino a 3)
- [ ] "Ti è servito?" pollice su / giù (ricordato)
- [ ] Gli articoli letti restano segnati
- [ ] Si apre anche dritta su un articolo (da Privacy, dalla prova del microfono)
- [ ] Indietro del telefono e trascinare di lato tornano indietro

---

## Conteggio

- **Pagine: 75** — 7 schermate principali, 37 fogli e finestre, 12 voci del Profilo, 15 voci delle Impostazioni, 4 parti della guida (5.1-5.4).
- **Funzioni (righe da spuntare): 518** (contate con le righe "- [ ]" di questo file).
- Con una prova automatica indicata: circa 1 pagina su 2; le prove fisse (`percorsi`) coprono solo 10 percorsi (nuovo lavoro, fatto, pagamento, spesa, riapertura, conti, clienti, preventivo, modifica cliente, nomi lunghi).

## Dubbi

Solo cose da capire, senza soluzioni.

1. **Due menu con lo stesso gesto.** Tenendo premuta la carta di un lavoro ci sono due menu: "menu del lavoro" (mezzo secondo, `11-gesti`) e "menu rapido" (0,55 secondi, `19-menu-rapido`). Non è chiaro quale si apre, o se si aprono tutti e due.
2. **Storico quasi irraggiungibile.** Si apre solo da "Vedi storico" con le Conferme aperte su una categoria, cosa che oggi succede solo da "Indietro" di Completa i dati e da Rivedi.
3. **Microfono del foglio Nuovo lavoro** (`f-micro`, "Prova tu: scrivi una frase"): sembra una dettatura finta, non quella vera di Parla.
4. **Tasto matita delle Conferme** (`ai-inbox-edit`) quasi sempre nascosto: non si capisce quando compare.
5. **Sposta (2.9):** nel codice ci sono il nome del mese e dell'anno, ma toccarli non fa niente.
6. **Tasti nel codice ma non nella pagina:** `c-btn-mic`, `c-b-notifiche`, `c-b-paga` sono usati in JS ma non esistono in `index.html`.
7. **Cose spente:** l'avviso "Copia dei dati" nel foglio Avvisi è spento; i dati di prova solo sul computer.
8. **Due modi di scrivere all'assistente:** matita sopra il calendario e Parla tenuto premuto. Vanno tenuti tutti e due?
9. **Rimando sbagliato nel preventivo:** dice "Aggiungi nome e P.IVA in Impostazioni → La tua attività", ma la voce oggi sta nel Profilo.
10. **Gruppi del Profilo:** `GRUPPI_NEL_PROFILO` contiene 'Il lavoro' e 'Personalizza', mentre il Profilo vero mostra 'Il lavoro' e 'Altro' (da `GRUPPI_PROFILO`). Da capire quale dei due comanda (per esempio, cosa resta fuori dalle Impostazioni).
11. **"Lo ritrovi in Impostazioni › Per iniziare":** la voce c'è (gruppo I tuoi dati). Invece "Lo ritrovi in Impostazioni › Come si usa" porta a una voce che apre la guida ma non "Per iniziare": verificare che i rimandi delle X siano giusti.
12. **Notifiche:** nel codice i momenti sono 6 (con "tempo dimenticato"), ma l'elenco dei nomi ne descrive 5 più "Al momento giusto": da controllare sul telefono come si vedono.
13. **Vista Anno del calendario** si chiama "Anno · Report": non è chiaro cosa abbia di "report".
14. **Preventivi:** "Imposta prezzi" e il questionario non hanno prove nei `percorsi`; il PDF senza internet usa la stampa.
