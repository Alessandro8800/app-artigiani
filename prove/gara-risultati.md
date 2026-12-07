# Gara vecchio contro nuovo assistente — 7/12/2026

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
