# Simulazione utente — appunti parziali (3/12/2026, interrotta al giorno 1)

Simulazione su 127.0.0.1, dati di prova azzerati, utente finto Marco. Interrotta per limite d'uso: mancano dicembre–gennaio simulati e il pre-report vero.

- [🟡] Profilo: la partita IVA sbagliata (10 cifre) mostra "Controlla: sono 11 cifre" solo dopo essere passati a un altro campo.


## Giorno 1 — 3 dic 2026 (app vuota)
- [🟡] All'apertura due riquadri uno sopra l'altro: "Inizia da qui" e "Nessun dato · Carica demo (264 lavori)". Il secondo per un utente vero non ha senso (dati inventati mescolati ai suoi). Già nella road map (pulizia).
- [🟠] Per iniziare: scrivo il debito "rossi mario 150 €", poi prendo dalla rubrica "Mario Rossi" → DUE clienti ("Rossi Mario" con il debito e "Mario Rossi" con il telefono). Nome e cognome invertiti non riconosciuti. Il debito non ha il telefono, il sollecito WhatsApp non partirà.
- [🟡] Dopo "Prendi dalla rubrica" il foglio non mostra chi è stato aggiunto: solo un avviso di 2,5 s ("12 clienti aggiunti"). Non vedo se ho preso anche "Mamma" e "Dentista".
- [🟡] Contatti non-clienti (Mamma, Dentista, Franco idraulico) diventano clienti: serve poterli togliere facilmente (vedere in Clienti).
- [💡] Il debito "Da prima dell'app" con "1-3 mesi" viene datato 60 gg fa (4 ott): ok, ma "Più di 3 mesi" = 120 gg: il cliente risulta "in ritardo" subito (giusto).
- [🟡] Clienti presi dalla rubrica: tutti "Privati", anche "Condominio Aurora (amm. Zanetti)" e "Pizzeria Da Gino". Il tipo si potrebbe indovinare dal nome (Condominio…, Pizzeria/Bar/Srl → Azienda).
- [🟡] In Clienti chi non ha mai avuto un lavoro sta sotto "Tutto pagato" ("nessun lavoro fatto"): è strano dire "tutto pagato" a chi non ha mai pagato niente. Meglio una sezione "Senza lavori" o in fondo.
- [🟠] Voce "domani alle 9 taglio erba da mario rossi 60 euro" → l'ora diventa "mattina": le 9 precise si perdono (il lavoro non ha 09:00).
- [🟡] Tasto "Conferme" apre un foglio che si chiama "Tutte le notifiche": due nomi per la stessa cosa.
- [🟡] La carta da confermare mostra "Mario Rossi · taglio erba · domani · Manca: via", ma NON il prezzo (60 €) né l'ora: per confermare devo fidarmi o aprire.
- [🟡] Non c'è "Conferma" diretto: solo "Completa i dati" (perché manca la via). Per un cliente che conosco già, l'indirizzo non dovrebbe bloccare la conferma rapida.
- [🟡] "Completa i dati": "Ce l'hai già? Mario Rossi · Usa questo" anche se il nome è IDENTICO a quello in rubrica: dovrebbe collegarlo da solo.
- [🟡] Nel foglio, il chip "Taglio erba" non si accende anche se "cosa" è "taglio erba" (minuscolo); il lavoro resta salvato in minuscolo.
- [🟡] Sotto il prezzo propone "150 €" e "80,50 €": sono i debiti di Rossi Mario e Giulia, non c'entrano col taglio erba.
- [🟠] "Condominio Aurora taglio prato…" → nuovo cliente "Condominio Aurora", separato da "Condominio Aurora (amm. Zanetti)" della rubrica. Il nome della rubrica con aggiunte tra parentesi non viene riconosciuto.
- [🟠] "la Pinzan vuole un preventivo per piantare 10 lavande" → diventa un LAVORO "preventivo per piantare 10 lavande" messo su sabato 5 dicembre (data inventata). Una richiesta di preventivo dovrebbe andare in Preventivi o diventare un promemoria "fare preventivo".
- [🟠] Confermare a voce costa tanti tocchi: ogni lavoro nuovo ha solo "Completa i dati" (manca la via) → apri foglio → Conferma. 8 voci dette = ~20 tocchi la sera.
- [🟡] "ehm... niente, scusa" → salvata come nota "Da controllare (risposta AI incompleta)". Le frasi vuote/annullate andrebbero ignorate.
- [🟡] "Bortolin mi ha pagato" (Bortolin non deve niente e non ha detto quanto) → carta "importo da controllare"; premendo Ricevuto: "Controlla l'importo e premi di nuovo Ricevuto". Meglio dire subito "Bortolin non ti deve niente: quanto ti ha dato?".
- [🟡] La carta della nota mostra "Nota Villa Toffolo · gio 3 dic", il testo ("chiamare per le rose") si vede solo aprendo.
- [✅] Bene: "ho preso 150 euro da rossi mario" → pagamento al cliente giusto (quello col debito). "oggi 3 ore da ferraro, raccolta foglie, 90" → lavoro con le ore subito, senza conferma.

## Giorno 1 sera — Preventivi
- [✅] Schermata di benvenuto in Preventivi: chiara, ci sta tutta nello schermo.
- [🔴] Controllo Profilo prima dei prezzi: scrivo il nome, tocco "Partita IVA" e scrivo → la partita IVA SPARISCE. Appena un campo diventa giusto la lista si ridisegna (la riga diventa una spunta), i campi sotto salgono, il tocco finisce nel posto sbagliato e la tastiera si chiude. Succede a ogni campo. (`qCollega` → `onchange` → `disegnaQ()` in 12-questionario-prezzi.js)

## Corretto il 4/12/2026 (prima di rifare la simulazione)
- 🔴 Controllo Profilo: i campi restano fermi mentre scrivi; spunta e "Controlla" si aggiornano senza ridisegnare. P.IVA: avviso mentre scrivi ("ora 12").
- Ora detta resta precisa ("alle 9" → 9:00; "alle 3" → 15:00); sulla carta e nel foglio si vede "Alle 9:00".
- Nomi: "rossi mario" = "Mario Rossi", "Condominio Aurora" = "Condominio Aurora (amm. Zanetti)", "Pinzan" = "sig.ra Pinzan" (`nomeChiave`, `trovaCliente`). Cliente già tuo collegato da solo, senza "Usa questo".
- Rubrica in "Per iniziare": elenco di chi è stato preso con la X; tipo indovinato dal nome (Condominio…, Pizzeria/Ristorante/Bar/Srl → Azienda).
- Conferme: la via non blocca più ("Senza via: la aggiungi quando vuoi"); sulla carta anche ora e prezzo; titolo "Conferme". "Vai" grigio senza via, toccandolo apre il lavoro.
- "Fammi il preventivo per … <lavoro>" → va in Preventivi e lo prepara (con il controllo Profilo se serve). "X vuole un preventivo" / "ricordami il preventivo" → promemoria di oggi.
- Frasi vuote ("ehm… niente, scusa") → "Non ho segnato niente". "Mi ha pagato" senza cifra: propone tutto quello che deve, oppure dice "non ti deve niente: quanto ti ha dato?".
- Lavoro detto con la maiuscola come i Lavori più comuni (il tasto si accende); i prezzi proposti non usano più i debiti di prima dell'app.
- Clienti senza lavori fatti: sezione "Altri clienti", non più "Tutto pagato".
- Da guardare nella prossima simulazione: un riquadro di avviso vuoto (bordo arancione, senza testo) visto per un attimo in basso aprendo "Prima di tutto".
