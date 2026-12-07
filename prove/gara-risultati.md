# Gara vecchio contro nuovo assistente — 7/12/2026

## Gara 4: il nuovo FA le cose subito (7/12 notte)

Ora lavori, pagamenti, spese e note li fa subito con Annulla; se manca un dato va in Da confermare con il motivo;
cancellare chiede prima; risponde alle domande sui soldi. 52 frasi (43 con risultato atteso + 9 nuove).

| | Nuovo, gara 4 |
|---|---|
| Frasi giuste (su 43) | 42 (*) |
| Tempo totale 52 frasi | 64,7 s |
| Tempo medio per frase | **1,2 s** |
| Frase più lenta | 3,0 s ("domani taglio prato": prima chiede "Per quale cliente?") |
| Frasi con una sola chiamata | 43 su 52 |
| Costo 52 frasi | 0,043 $ (~0,08 centesimi a frase) |

(*) "sposta Ferrari a martedì 12" (il 12 è sabato): ora chiede quale giorno; nella gara il tasto finto sceglie la prima
risposta, che era il giorno dove già si trovava. Giusto che chieda.
In Da confermare, con il motivo: "ogni due settimane" (serve fino a quando), "Ferrari mi ha pagato 15.000" (non deve
niente), "Bruni mi ha dato meno 30" (cifra da controllare), "Erba e Verde vuole anche il diserbo" (manca il giorno).
Frasi nuove: "chi mi deve ancora dei soldi?" 1,3 s con l'elenco; "quanto ho guadagnato a novembre?" 2,7 s (i numeri
erano mescolati: corretta la spiegazione dei campi in `conti_periodo`); "cancella il promemoria di chiamare il Belvedere"
→ chiede "Cancello…?" e poi cancella.
Dopo la gara i dati di prova sono tornati identici (controllato), a parte una casella "costi" vuota: corretto.

**Preventivo con Sonnet** (Villa Verdi: siepe di lauro 30 m + 3 ulivi): 2,0 s, ~0,5 centesimi, prezzi dal questionario,
note giuste (smaltimento escluso, misure da verificare).

---

## Gara 3: il nuovo reso veloce (7/12 sera) — VINCE IL NUOVO

Cambiato nel nuovo: (1) riceve subito clienti e lavori da 7 giorni fa a 14 avanti (`contestoPerAI`), così non deve cercarli;
(2) dopo aver FATTO qualcosa il giro finisce: l'avviso lo scrive l'app, niente seconda chiamata; (3) Haiku risponde senza
ragionare prima (`thinking: disabled`); più alcune regole ("un lavoro detto è sempre nuovo", "niente ragionamenti scritti").

| | Vecchio (gare 1-2) | Nuovo, ragionamento spento (scelto) | Nuovo, ragionamento leggero |
|---|---|---|---|
| Frasi giuste (su 43) | 43 | 42 (*) | 42 |
| Tempo totale 49 frasi | ~82 s | **65,8 s** | 71,6 s |
| Tempo medio per frase | 1,7 s | **1,3 s** | 1,5 s |
| Frase più lenta | 3,5 s | **2,8 s** | 4,7 s |
| Frasi con una sola chiamata | tutte | 41 su 49 | 44 su 49 |
| Costo 49 frasi | 0,031 $ | 0,035 $ | 0,035 $ |

(*) L'unico "errore": "ricordami venerdì…" ha scritto la data giusta (2026-12-11) invece della parola "venerdì". È giusto.
Il ragionamento leggero ha spostato tutti e due i lavori di Villa Verdi invece di uno.
Le 6 frasi nuove: "domani taglio prato" ora chiede **"Per quale cliente?"**; "metti Rossi blu" in 0,9 s; "cosa ho domani?" 1,4 s.
Tempi misurati dal computer con internet di casa: sul telefono in campagna qualcosa in più.
Resta: la risposta a "quanto mi deve Bruni?" (manca l'attrezzo dei soldi).

---

Fatta con `prove/gara.js` su 127.0.0.1 (demo, oggi = 4/12/2026), Haiku 5.5 vero, chiave del titolare.
49 frasi: le 43 di `tests/voci.json` (con il risultato atteso) + 6 cose che il vecchio non sapeva fare.

## Risultato

| | Vecchio | Nuovo (1ª gara) | Nuovo (2ª gara, istruzioni corrette) |
|---|---|---|---|
| Frasi giuste (su 43) | 43 | 38 | **43** |
| Costo totale 49 frasi | 0,031 $ | 0,035 $ | 0,035 $ |
| Costo per frase | ~0,07 centesimi | ~0,07 centesimi | ~0,075 centesimi |
| Tempo medio per frase | 1,7 s | 3,4 s | 3,2 s (al massimo 7 s) |

Stima per una persona: 20 frasi al giorno → circa **0,40 $ al mese** con il nuovo (0,35 $ con il vecchio).
La cache non entra in gioco (istruzioni + attrezzi sono circa 3.600 token, sotto il minimo di Haiku): va bene così.

## Cosa sbagliava il nuovo nella 1ª gara (corretto nelle istruzioni degli attrezzi)
- "ogni due settimane": mancava il campo `ripeti` in `nuovo_lavoro` → aggiunto.
- "la Mancini vuole un preventivo": faceva il preventivo invece della nota → descrizione più chiara.
- "si ricomincia, forza al lavoro": rispondeva a chiacchiere → esempi nel cronometro (`tempo`).
- "ho finito da Rossi": cercava un lavoro di oggi e faceva una domanda → ora è `tempo` fine come prima.
- "oggi 6 ore, domani continuo": aggiungeva una nota in più → "non ripetere con una nota".

## Le 6 frasi nuove (il vecchio le metteva tutte come nota)
- "metti Rossi blu" → fatto, con Annulla. ✔
- "cosa ho domani?" → "Domani non hai lavori in programma." ✔
- "il lavoro di domani di Rossi mettilo alle 8" → Rossi domani non ha lavori: non cambia niente e lo dice. ✔ (il vecchio lo spostava a caso)
- "quanto mi deve Bruni?" → non sa rispondere: **manca l'attrezzo dei soldi** (pagamenti e debiti). Da fare.
- "domani taglio prato" (senza cliente) → nota senza cliente. **Dovrebbe chiedere "per chi?"**. Da fare.
- "ho finito dai Verdi, segnalo fatto" → nella 2ª gara va nel cronometro (fine) invece di segnare fatto: accettabile, ma da rivedere.

## Da ricordare
- Quando ci sono più lavori ("sposta Villa Verdi a lunedì") il nuovo chiede quale: giusto, ma ci mette 6-9 s.
- "sposta Ferrari a martedì 12" (il 12 è sabato): ha spostato a martedì 8 e l'ha detto. Meglio chiedere.
- "Bruni mi ha dato meno 30 euro": ha messo 30 € come pagamento (il vecchio lasciava l'importo vuoto). Va in Da confermare, quindi si vede.
