# Informativa sulla privacy di Dimmelo — BOZZA

**Questa è una bozza del 24/12/2026, scritta guardando cosa fa davvero l'app. Non è un documento legale finito.**
Va fatta controllare da un consulente prima di pubblicarla. Le parti tra parentesi quadre `[…]` sono da completare.
In fondo c'è l'elenco delle cose da chiedere al consulente.

---

## 1. Chi siamo

Dimmelo è un'app per chi lavora nel verde: tiene clienti, lavori, pagamenti e preventivi.

Il titolare del trattamento dei dati è:
`[NOME E COGNOME oppure NOME DELLA DITTA]`, `[INDIRIZZO]`, partita IVA `[…]`.
Per qualsiasi domanda sui tuoi dati scrivi a: `[EMAIL DI CONTATTO]`.

## 2. In breve

- Quello che segni (clienti, lavori, soldi, note, preventivi) sta **sul tuo telefono**.
- Se usi l'app **senza entrare**, dal telefono non esce quasi niente (vedi il punto 5).
- Se **entri con Google**, teniamo sul nostro server il tuo account, una copia di sicurezza dei tuoi dati e alcuni conteggi di come usi l'app.
- Non facciamo pubblicità e non vendiamo i dati a nessuno.
- Puoi cancellare tutto quello che abbiamo online con un tasto dentro l'app.

## 3. Quali dati trattiamo quando entri con Google

**Il tuo account**
- L'indirizzo email e il nome del tuo account Google. La password non la vediamo mai: resta a Google.
- Dal tuo Profilo nell'app: il nome dell'attività, il telefono e la città.
- Che telefono e che browser usi, la versione dell'app e se l'hai installata.
- Il tuo piano (prova gratis, gratis, Pro), le date e i pagamenti dell'abbonamento.
- Un numero a caso che identifica il telefono, per far funzionare l'account su un telefono alla volta.

**La copia di sicurezza dei tuoi dati**
- Una copia di tutto quello che hai segnato nell'app: clienti (nome, telefono, indirizzo, note), lavori, pagamenti, spese, note e preventivi.
- Sale da sola sul nostro server e serve solo a farteli ritrovare se cambi o perdi il telefono.
- Teniamo l'ultima copia e quella precedente. Noi non la apriamo.

**Le frasi dette all'assistente (Parla) e i preventivi**
- La frase che dici o scrivi, con i nomi dei tuoi clienti per riconoscerli, passa dal nostro server e arriva al servizio che la capisce (Claude, di Anthropic).
- Per i preventivi passano la descrizione del lavoro e i tuoi prezzi.
- Il nostro server **non salva** le frasi né i preventivi. `[DA VERIFICARE: per quanto tempo li tiene Anthropic]`
- Solo se accendi "Mi aiuti a migliorare l'assistente?", le tue frasi e quello che l'assistente ha capito restano sul nostro server per **60 giorni**, poi si cancellano da sole. Lo spegni quando vuoi.

**I conteggi d'uso**
- Quante frasi e quanti preventivi fai, quanto costano a noi, che tipo di cosa ha fatto l'assistente (per esempio "nuovo lavoro").
- Quante volte tocchi i tasti principali, quali primi passi hai fatto, gli errori tecnici dell'app.
- Mai nomi, cifre o testi.

**Le segnalazioni**
- Se usi "Segnala un problema", ci arriva quello che scrivi.

**Le notifiche**
- Se accendi le notifiche, il server sa solo a che ora svegliare il telefono. Non sa cosa c'è scritto nella notifica.

## 4. Perché li trattiamo

- Per farti usare l'app e l'assistente, e per riconoscerti quando entri. `[base giuridica: esecuzione del contratto]`
- Per la copia di sicurezza dei tuoi dati. `[esecuzione del contratto]`
- Per gestire la prova gratis, l'abbonamento e i pagamenti. `[contratto e obblighi di legge]`
- Per capire dove l'app si blocca e migliorarla (i conteggi). `[legittimo interesse — DA CONFERMARE]`
- Per migliorare l'assistente con le tue frasi, solo se lo accendi tu. `[consenso]`

## 5. Se usi l'app senza entrare

I tuoi dati restano solo sul telefono. Escono solo queste cose, e solo se usi quella funzione:
- cerchi il tuo paese: il nome che scrivi va a OpenStreetMap (Nominatim) e a Photon (Komoot);
- scrivi l'indirizzo di un cliente o di un lavoro: la via e il paese che scrivi vanno a OpenStreetMap (Nominatim) e a Photon (Komoot), per suggerirti l'indirizzo giusto mentre scrivi. Parte solo il testo dell'indirizzo: mai il nome del cliente, il telefono o altro;
- tieni acceso il meteo: la posizione del tuo paese va a MET Norway (istituto meteorologico norvegese);
- accendi le notifiche: gli orari vanno al nostro server e al servizio di notifiche del tuo telefono;
- tocchi "Portami lì": l'indirizzo del cliente si apre in Google Maps;
- mandi un messaggio o una copia su WhatsApp: si apre WhatsApp, e da lì vale la sua informativa.

## 6. A chi passano i dati

Non li vendiamo e non li diamo a nessuno per farci pubblicità. Per far funzionare l'app usiamo questi fornitori:

| Fornitore | Per cosa | Cosa vede |
|---|---|---|
| Cloudflare | il nostro server e il database | account, copia di sicurezza, conteggi `[DA VERIFICARE: in che paese sta il database]` |
| Anthropic (Claude) | capire le frasi e scrivere i preventivi | le frasi, i nomi dei clienti, i tuoi prezzi |
| Google | entrare con il tuo account | che sei entrato in Dimmelo |
| Il riconoscimento della voce del telefono (di solito Google, su Android) | trasformare la voce in testo | quello che dici a Parla `[DA VERIFICARE]` |
| OpenStreetMap, Photon, MET Norway | cercare il paese, suggerire gli indirizzi, il meteo | il nome o la posizione del paese; la via e il paese di un indirizzo che scrivi (senza il nome del cliente) |
| GitHub | ospitare le pagine dell'app | l'indirizzo internet di chi apre l'app `[DA VERIFICARE]` |
| `[Stripe, quando ci sarà]` | i pagamenti con carta | i dati del pagamento |

Alcuni di questi fornitori stanno fuori dall'Unione Europea (Stati Uniti). `[DA COMPLETARE: con quali garanzie avviene il trasferimento]`

## 7. Per quanto tempo li teniamo

- **Account e copia di sicurezza**: finché hai l'account. `[DA DECIDERE: dopo quanto tempo senza usarlo si cancella da solo]`
- **Frasi per migliorare l'assistente**: 60 giorni.
- **Conteggi d'uso**: `[DA DECIDERE: oggi non hanno una scadenza]`
- **Pagamenti dell'abbonamento**: `[per gli anni che chiede la legge fiscale — DA CONFERMARE]`

## 8. I tuoi diritti

Puoi chiederci in ogni momento di:
- sapere quali dati abbiamo su di te e averne una copia;
- correggerli;
- cancellarli;
- limitare o fermare alcuni usi;
- portarli altrove.

**Cancellare tutto da solo**: nell'app, Impostazioni › Assistente vocale › *Elimina account e dati online*. Toglie l'account, la copia di sicurezza, le frasi, i conteggi e le segnalazioni. I dati sul tuo telefono restano.

**Avere una copia**: nell'app, Impostazioni › Copia dei dati.

Per tutto il resto scrivi a `[EMAIL DI CONTATTO]`. Rispondiamo entro un mese.
Se pensi che abbiamo sbagliato, puoi rivolgerti al Garante per la protezione dei dati personali (www.garanteprivacy.it).

## 9. I dati dei tuoi clienti

Nell'app scrivi i dati dei **tuoi** clienti (nomi, telefoni, indirizzi). Di quei dati il responsabile verso i tuoi clienti sei tu, come per l'agenda di carta. Noi li teniamo solo per conto tuo, nella copia di sicurezza, e li passiamo all'assistente solo per capire le tue frasi.
`[DA SCRIVERE COL CONSULENTE: l'accordo "responsabile del trattamento" tra Dimmelo e chi usa l'app, da mettere nei Termini]`

## 10. Cookie e memoria del telefono

L'app non usa cookie di pubblicità né di tracciamento. Usa la memoria del telefono solo per farla funzionare: i tuoi dati, le tue scelte, l'account. `[DA VERIFICARE: i cookie che mette Google quando entri]`

## 11. Minori

L'app è pensata per chi lavora. Non è rivolta a chi ha meno di 18 anni. `[DA CONFERMARE]`

## 12. Se questa informativa cambia

Scriviamo qui la data dell'ultima modifica e, se cambia qualcosa di importante, te lo diciamo nell'app.
Ultimo aggiornamento: `[DATA]`.

---

# Per il consulente: cose da decidere o controllare

1. **Chi è il titolare**: persona o ditta, con indirizzo, partita IVA ed email di contatto.
2. **I dati dei clienti dell'artigiano** (punto 9): serve l'accordo da responsabile del trattamento dentro i Termini. È il punto più delicato, perché sul server salgono dati di persone che non usano l'app.
3. **Trasferimento fuori dall'Unione Europea**: Anthropic e Cloudflare. Con quali garanzie, e se vanno firmati i loro accordi sul trattamento dei dati.
4. **Dove sta il database** di Cloudflare e se si può tenerlo in Europa.
5. **La copia di sicurezza non è cifrata** con una chiave dell'utente: sul server è solo compressa. Va bene così, o va cifrata?
6. **La voce**: il testo lo ricava il telefono con il suo riconoscimento vocale (su Android di solito passa da Google). Va detto, e come.
7. **Scadenze** (punto 7): account fermi, conteggi d'uso. Oggi non si cancellano mai da soli.
8. **Pagamenti e "Elimina account"**: oggi il tasto cancella anche i pagamenti dell'abbonamento. Probabilmente per la legge fiscale vanno tenuti: da decidere, poi si corregge il server.
9. **Conteggi d'uso senza consenso**: legittimo interesse va bene, o serve un sì esplicito?
10. **Il pannello del titolare**: vede email, telefono, attività e città di ogni iscritto. Serve dirlo in modo più esplicito?
11. **Servono anche i Termini d'uso** (abbonamento, disdetta, rimborsi, limiti del piano gratis): non sono in questa bozza.
12. **Dove pubblicarla**: una pagina su dimmelo.app, con il link dalla schermata "Entra" e da Impostazioni › Privacy.
