// Guida completa · capitoli 14-19 (5/12)

capitolo({ id: 'avvisi', n: 14, gruppo: 'Tutti i giorni', t: 'Avvisi', sotto: 'Le cose che l\'app nota da sola',
  ic: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17v.5"/>', art: [
  { id: 'avv-cosa', t: 'Cosa compare nella riga degli avvisi', breve: ['Una riga sotto il calendario dice cosa c\'è da sistemare.', 'Compare solo quando c\'è qualcosa.', 'Tocca la riga per vedere tutto.'],
    c: mP('Sopra i tasti Conferme, Note e Nuovo, quando serve, compare una riga con le parole: per esempio "<b>2 clienti in ritardo · 1 da segnare</b>". Mostra le due cose più urgenti; il resto è "altri N".')
      + mTab(['Gruppo', 'Quando compare', 'Il tasto'], ['Cronometro', 'il tempo di un lavoro è acceso da troppo', 'Sistema: scegli a che ora avevi finito'], ['Lavori in sospeso', 'lavori di giorni passati non segnati fatti', 'Sistema: apre Rimasti indietro'], ['Senza prezzo', 'lavori fatti senza prezzo (non risulterebbero mai da pagare)', 'Metti prezzo'], ['Non ti hanno pagato', 'clienti oltre la soglia arancione o rossa', 'un solo tasto: Manda il 1° o il 2° messaggio (arancione: WhatsApp col messaggio pronto) o Chiama (rosso: il telefono col numero)'], ['Costi fissi', 'un costo fisso sta per scadere (3 giorni prima se è mensile, 7 se ogni 3 mesi, 15 se annuale) o è scaduto', 'Pagata o Sposta']),
    vedi: ['avv-sistema', 'lav-indietro', 'sol-colori'] },
  { id: 'avv-sistema', t: 'Sistemare o nascondere un avviso', parole: 'togliere x nascondere ignorare', breve: ['Ogni avviso ha i suoi tasti: fanno subito la cosa.', 'Toccando il nome si apre il cliente o il lavoro.', 'Non vuoi farlo ora? La X lo nasconde per 7 giorni.'],
    c: mPassi('Tocca la riga degli avvisi sotto il calendario: si apre il foglio <b>Avvisi</b>, diviso per gruppi.', 'Su ogni avviso tocca il suo tasto (Sistema, Metti prezzo, Manda il 1° messaggio, Chiama, Pagata, Sposta).', 'Quando la cosa è sistemata, l\'avviso sparisce. Quando non ce ne sono più, sparisce anche la riga.')
      + mH('Chi non ti paga') + mElenco('Un solo tasto, quello consigliato: ' + mT('Manda il 1° messaggio') + ' o ' + mT('Manda il 2° messaggio') + ' (arancione) apre WhatsApp con il messaggio già scritto; ' + mT('Chiama') + ' (rosso) apre il telefono con il numero già composto.', 'Toccando il <b>nome</b> si apre la sua scheda, dove ci sono anche la cornetta e WhatsApp.', 'Se manca il numero, l\'avviso lo dice ("manca il numero"): aggiungilo dalla scheda, con la matita.')
      + mH('Nascondere un avviso') + mP('Se per ora non vuoi farci niente, tocca la <b>X</b> a destra: l\'avviso sparisce per <b>7 giorni</b>, poi torna se la cosa non è sistemata. Per qualche secondo c\'è ' + mT('Annulla') + '.')
      + mInfo('Torna prima se la cosa peggiora: per esempio un cliente che passa da arancione a rosso, o un costo fisso che scade.')
      + mInfo('Gli avvisi più urgenti (cronometro, clienti in rosso, costi scaduti) stanno in cima.'), vedi: ['avv-cosa', 'sol-whatsapp'] },
] });

capitolo({ id: 'notifiche', n: 15, gruppo: 'Impostazioni e dati', t: 'Notifiche', sotto: 'Cosa arriva sul telefono e quando',
  ic: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0"/>', art: [
  { id: 'not-momenti', t: 'I quattro momenti', parole: 'notifica mattina sera report mese', breve: ['La mattina: la tua giornata. La sera: cosa resta da chiudere.', 'Il 1° del mese: il report del mese finito.', 'Al momento giusto: promemoria con l\'ora, cronometro dimenticato.'],
    c: mTab(['Momento', 'Quando', 'Cosa dice'], ['La tua giornata', 'la mattina (7:00)', 'i lavori di oggi, il primo con indirizzo, i promemoria, la pioggia, i costi fissi in scadenza'], ['Chiudi la giornata', 'la sera (19:00)', 'lavori non segnati, cose in Conferme, cronometro acceso, i lavori di domani'], ['Report del mese', 'il 1° del mese (8:00)', 'quanto hai guadagnato, il confronto col mese prima, chi ti deve, preventivi senza risposta, la copia dei dati'], ['Al momento giusto', 'senza ora fissa', 'un promemoria all\'ora che hai detto; il cronometro acceso da 9 ore'])
      + mH('Toccando la notifica') + mElenco('La tua giornata → il calendario su oggi; con "Portami da …" parte il navigatore.', 'Chiudi la giornata → le cose da sistemare; con "Tutto fatto" segni fatti i lavori di oggi (con Annulla).', 'Report → Conti sul mese finito.')
      + mOk('<b>Niente da dire, niente notifica</b>: una sera senza cose da chiudere, o un giorno senza lavori, non arriva niente. Al massimo due notifiche fisse al giorno.'),
    vedi: ['not-ore', 'not-limiti'] },
  { id: 'not-ore', t: 'Cambiare ore, giorni e contenuto', breve: ['Impostazioni → Notifiche.', 'Tocca l\'ora (con la matita) per cambiarla.', 'Tocca le voci per scegliere cosa includere.'],
    c: mPassi('Apri ' + mT('Impostazioni') + ' → <b>Notifiche</b>.', 'Ogni momento ha un interruttore per accenderlo o spegnerlo.', 'Tocca l\'<b>ora</b>: si apre "A che ora?". Con − e + sposti di un quarto d\'ora, o tocchi un\'ora pronta; sotto scegli i giorni. Salva.', 'Tocca le voci sotto ogni momento (Lavori di oggi, Pioggia, Domani…) per includerle o toglierle.')
      + mInfo('Se non scegli i giorni, valgono i tuoi giorni di lavoro.') + mP('In fondo c\'è ' + mT('Mandami una prova') + ': manda subito una notifica vera, per vedere com\'è.'), vedi: ['not-permesso'] },
  { id: 'not-permesso', t: 'Il permesso del telefono', breve: ['Il telefono deve dare il permesso, una volta.', 'L\'app lo chiede al primo lavoro per domani ("Te lo ricordo domattina?").', 'In Impostazioni → Notifiche vedi se è dato o bloccato.'],
    c: mP('In cima a Impostazioni → Notifiche c\'è lo stato:') + mTab(['Vedi', 'Vuol dire'], ['Notifiche attive su questo telefono', 'tutto a posto'], ['Notifiche da attivare', 'tocca Mandami una prova: il telefono chiede il permesso'], ['Il telefono blocca le notifiche', 'vanno sbloccate a mano (sotto)'], ['Su iPhone serve un passo in più', 'metti l\'app nella schermata Home e aprila dall\'icona'])
      + mH('Sbloccarle') + mPassi('Impostazioni del telefono → <b>App</b>.', 'Scegli l\'app (o il browser, se non l\'hai messa nella Home).', '<b>Notifiche</b> → <b>Consenti</b>.'),
    vedi: ['inizio-home', 'pb-notifiche'] },
  { id: 'not-limiti', t: 'Perché a volte non arrivano', breve: ['Per ora arrivano con l\'app aperta o in sottofondo.', 'Ad app chiusa, all\'ora giusta, arriveranno con un prossimo aggiornamento.', 'Niente notifica se non c\'è niente da dire.'],
    c: mH('Come funziona oggi') + mP('Le notifiche sono scritte dal telefono con i tuoi dati. Oggi partono quando l\'app è aperta o lasciata in sottofondo, e con "Mandami una prova". Per farle arrivare all\'ora esatta anche ad app chiusa serve un piccolo servizio che faccia da sveglia: arriverà con un prossimo aggiornamento, e manderà solo la sveglia, mai i nomi dei tuoi clienti.')
      + mH('Altri motivi') + mElenco('Quel giorno è un giorno di riposo (o non è tra i giorni scelti).', 'Non c\'era niente da dire (nessun lavoro, niente da chiudere).', 'Il momento è spento in Impostazioni → Notifiche.', 'Il telefono blocca le notifiche, o è in modalità Non disturbare / risparmio energetico.', 'Su iPhone l\'app non è nella schermata Home.'),
    vedi: ['pb-notifiche'] },
] });

capitolo({ id: 'impostazioni', n: 16, gruppo: 'Impostazioni e dati', t: 'Profilo e impostazioni', sotto: 'Ogni scelta, una per una',
  ic: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', art: [
  { id: 'imp-attivita', t: 'I dati della tua attività', parole: 'partita iva telefono email indirizzo tasse', breve: ['Profilo (l’omino in alto) → Il nome della tua attività.', 'Nome, partita IVA, telefono, email, indirizzo, IVA.', 'Vanno sui preventivi e nei messaggi.'],
    c: mPassi('Tocca l’<b>omino</b> in alto a destra del calendario: si apre il ' + mT('Profilo') + '.', 'Apri <b>Il nome della tua attività</b>.', 'Compila: nome o ragione sociale, partita IVA, telefono, email, indirizzo della sede. Una spunta verde dice che il campo è a posto.', 'Scegli l\'<b>IVA sui preventivi</b> (Nessuna, 4%, 10%, 22%: anche più d\'una). Tasse e INPS sono nella voce <b>Tasse e contributi</b>.')
      + mInfo('In cima al Profilo, "Per l\'assistente" dice quante cose mancano: più è completo, meglio lavorano i preventivi.'), vedi: ['prev-numeri', 'conti-tasse'] },
  { id: 'imp-lavoro', t: 'Il tuo lavoro: zona, giorni, tipi, durate', breve: ['Nel Profilo: "Il lavoro" e "Personalizza".', 'Zona, giorni, tipi di cliente, ritardi, messaggi.', 'Lavori comuni, costi rapidi, tipi di spesa, durate, cronometro.'],
    c: mTab(['Voce (Profilo)', 'A cosa serve'], ['La tua zona', 'il paese dove lavori: per il navigatore, i suggerimenti delle vie e il meteo'], ['Giorni in cui lavoro', 'i giorni di riposo restano grigi e senza notifiche'], ['Chi lavora con te', 'se lavori con altre persone: i collaboratori (costo all\'ora) e chi è dipendente (stipendio, costo vero, giorno di paga)'], ['Tipi di cliente', 'Privato, Condominio, Azienda (e i loro colori)'], ['Ritardo nei pagamenti', 'dopo quanti giorni arancione e rosso'], ['Messaggi per chi deve pagare', 'i modelli dei solleciti e la tua firma'], ['Lavori più comuni', 'i lavori pronti da toccare (Taglio erba, Potatura, Taglio siepe…)'], ['Costi rapidi', 'i materiali pronti e il costo all\'ora del personale'], ['Tipi di spesa dell\'attività', 'le categorie delle spese generali'], ['Giornata di lavoro', 'quante ore fa una giornata: serve a capire quanto è pieno un giorno'], ['Cronometro', 'come arrotondare le ore quando lo fermi (al minuto, 5, 15, 30 minuti o all\'ora)']),
    vedi: ['imp-tutte'] },
  { id: 'imp-aspetto', t: 'Aspetto: tema, colore, testo', breve: ['Impostazioni (l’ingranaggio) → Come appare.', 'Tema chiaro, scuro o automatico; 7 colori; testo più grande.', 'La vibrazione si spegne in Notifiche.'],
    c: mTab(['Voce (Impostazioni)', 'Scelte'], ['Tema', 'Automatico (come il telefono), Chiaro, Scuro'], ['Colore dell\'app', 'Arancio, Foglia, Mare, Lavanda, Grafite, oppure Altro (un colore scelto da te)'], ['Grandezza del testo', 'Piccolo, Normale, Grande'], ['Vista del calendario', 'Mese, Settimane, Rotella, Agenda, Anno'], ['Meteo', 'acceso o spento (di base spento), gelo, vento forte'], ['Vibrazione', 'il telefono vibra a Fatto, Pagato, Elimina (su iPhone non c\'è)']),
    vedi: ['cal-viste'] },
  { id: 'imp-tutte', t: 'Tutte le impostazioni, una per una', parole: 'impostazioni profilo dove si trova', breve: ['Due posti: Impostazioni (ingranaggio) e Profilo (omino).', 'Impostazioni: l\'app. Profilo: tu e il tuo lavoro.', 'Questa tabella dice dove trovare ogni cosa.'],
    c: mH('Impostazioni (l’ingranaggio)') + mTab(['Gruppo', 'Voci'], ['Come appare', 'Tema · Colore dell\'app · Grandezza del testo · Vista del calendario · Meteo'], ['Notifiche', 'Vibrazione · Notifiche'], ['I tuoi dati', 'Assistente vocale · Per iniziare · Copia dei dati · Ricomincia da zero'], ['Aiuto e informazioni', 'Come si usa (Guida completa, tutorial, schermata Home) · Segnala un problema · Privacy · Versione dell’app'])
      + mH('Profilo (l’omino)') + mTab(['Gruppo', 'Voci'], ['Per l\'assistente', 'Il nome della tua attività · La tua zona'], ['Il lavoro', 'La tua zona · Giorni in cui lavoro · Chi lavora con te · Tipi di cliente · Ritardo nei pagamenti · Messaggi per chi deve pagare'], ['Personalizza', 'Lavori più comuni · Costi rapidi · Tipi di spesa dell\'attività · Giornata di lavoro · Cronometro'])
      + mOk('Ogni modifica si salva da sola, appena la fai.'), vedi: ['imp-attivita', 'imp-lavoro', 'imp-aspetto'] },
] });

capitolo({ id: 'dati', n: 17, gruppo: 'Impostazioni e dati', t: 'I tuoi dati', sotto: 'Copia, ripristino, cambio telefono',
  ic: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', art: [
  { id: 'dati-copia', t: 'Salvare una copia', parole: 'backup copia salvare whatsapp', breve: ['Una volta a settimana, in cima a Oggi: Manda a me su WhatsApp.', 'Scegli WhatsApp, la chat con te stesso, Invia.', 'Se perdi il telefono, con la copia riprendi tutto.'],
    c: mPassi('Quando la copia ha più di 7 giorni, in cima a ' + mT('Oggi') + ' compare <b>Salva una copia dei tuoi dati</b>. Tocca ' + mT('Manda a me su WhatsApp') + ' (lo stesso tasto c’è in ' + mT('Impostazioni') + ' → <b>Copia dei dati</b>).', 'Nella lista che si apre tocca <b>WhatsApp</b>.', 'Scegli la chat con <b>te stesso</b> e tocca <b>Invia</b>.')
      + mP('Nella copia c’è tutto: clienti, lavori, pagamenti, spese, note, preventivi, prezzi e impostazioni. Appena l’hai fatta, l’avviso sparisce per una settimana.')
      + mInfo('Gli aggiornamenti dell’app non toccano i dati. La copia serve se il telefono si rompe, si perde o lo cambi.'),
    vedi: ['dati-ripristina', 'dati-telefono'] },
  { id: 'dati-ripristina', t: 'Rimettere i dati da una copia', parole: 'ripristinare ripristino telefono nuovo whatsapp', breve: ['Apri WhatsApp, tieni premuto il file copia-lavori → Condividi → questa app.', 'L’app ti dice di che giorno è la copia e cosa c’è dentro.', 'Solo se confermi prende il posto dei dati di adesso.'],
    c: mPassi('Apri <b>WhatsApp</b> e la chat dove hai mandato la copia.', 'Tieni premuto il file <b>copia-lavori-…</b> e tocca <b>Condividi</b>.', 'Scegli <b>questa app</b>: si apre da sola e ti mostra il giorno della copia e quanti clienti, lavori e pagamenti ha.', 'Tocca ' + mT('Sì, rimetti i miei dati') + ': l’app si riapre con i dati della copia.')
      + mInfo('Su un telefono nuovo, con l’app vuota, in cima a Oggi trovi <b>Hai già usato l’app su un altro telefono?</b> con questi passi. Se il file ce l’hai altrove: ' + mT('Impostazioni') + ' → <b>Copia dei dati</b> → ' + mT('Rimetti i dati da una copia') + ' → <b>Cerca il file nel telefono</b>.')
      + mAtt('Tutto quello che hai segnato dopo la copia si perde. Se hai dubbi, prima salva una copia di adesso.'), vedi: ['dati-copia'] },
  { id: 'dati-telefono', t: 'Cambiare telefono', breve: ['Sul vecchio: salva una copia e mandala a te stesso.', 'Sul nuovo: apri l\'app e ripristina la copia.', 'Rimetti il codice dell\'assistente.'],
    c: mPassi('Sul telefono vecchio: in cima a Oggi (o Impostazioni → Copia dei dati) tocca ' + mT('Manda a me su WhatsApp') + ' e mandala a te stesso.', 'Sul telefono nuovo: apri l’app (e mettila nella schermata Home).', 'Apri WhatsApp, tieni premuto il file della copia → Condividi → questa app → ' + mT('Sì, rimetti i miei dati') + '.', 'Rimetti il codice dell\'assistente: Impostazioni → Assistente vocale → Metti il codice (sul telefono vecchio smette di funzionare).'),
    vedi: ['inizio-chiave', 'inizio-home'] },
  { id: 'dati-zero', t: 'Ricominciare da zero', breve: ['Impostazioni → Ricomincia da zero.', 'Toglie tutto: clienti, lavori, soldi, note, preventivi.', 'Non si può annullare.'],
    c: mPassi('Se vuoi tenere qualcosa, prima ' + mL('dati-copia', 'salva una copia') + '.', 'Apri ' + mT('Impostazioni') + ' → <b>Ricomincia da zero</b>.', 'Tocca il tasto rosso, poi toccalo <b>di nuovo</b> entro 4 secondi per confermare.', 'L\'app si riapre vuota, come la prima volta, con la guida.')
      + mAtt('Non si può annullare.') + mInfo('Il codice dell\'assistente resta: si toglie a parte.'), vedi: ['dati-copia'] },
] });

capitolo({ id: 'problemi', n: 18, gruppo: 'Aiuto', t: 'Problemi comuni', sotto: 'Cosa fare quando qualcosa non va',
  ic: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17v.5"/>', art: [
  { id: 'pb-parla', t: 'Parla non mi sente', parole: 'microfono non funziona', breve: ['Controlla il permesso del microfono.', 'Serve internet.', 'Tocca, non tenere premuto.'],
    c: mTab(['Vedi', 'Cosa fare'], ['"Microfono bloccato"', 'dai il permesso: vedi ' + mL('parla-permesso', 'Il permesso del microfono')], ['si apre la casella per scrivere', 'hai tenuto premuto: per parlare basta un tocco'], ['ascolta ma non capisce niente', 'parla più vicino, senza rumori forti; controlla di avere campo'], ['dice che manca la chiave', 'vedi ' + mL('inizio-chiave', 'La chiave dell\'assistente')], ['si chiude subito', 'chiudi e riapri l\'app; se continua, prova a scrivere tenendo premuto Parla'])
      + mInfo('Il riconoscimento della voce lo fa il telefono (Chrome su Android, Safari su iPhone): con il browser aggiornato funziona meglio.'), vedi: ['parla-come'] },
  { id: 'pb-notifiche', t: 'Le notifiche non arrivano', breve: ['Controlla lo stato in Impostazioni → Notifiche.', 'Prova "Mandami una prova".', 'Per ora arrivano con l\'app aperta o in sottofondo.'],
    c: mPassi('Apri Impostazioni → <b>Notifiche</b> e leggi lo stato in cima.', 'Tocca ' + mT('Mandami una prova') + ': se arriva, il telefono è a posto.', 'Se è bloccato, sbloccalo: ' + mL('not-permesso', 'Il permesso del telefono') + '.') + mP('Se la prova arriva ma le altre no, leggi ' + mL('not-limiti', 'Perché a volte non arrivano') + '.'),
    vedi: ['not-limiti'] },
  { id: 'pb-segnala', t: 'Segnalare un problema', parole: 'errore bug problema aiuto assistenza segnala', breve: ['Impostazioni → Segnala un problema.', 'Scrivi cosa è successo e tocca Manda su WhatsApp.', 'Parte anche un riassunto tecnico, senza nomi né cifre.'],
    c: mPassi('Apri ' + mT('Impostazioni') + ' → <b>Segnala un problema</b>.', 'Se vuoi, scrivi cosa è successo: cosa hai toccato, cosa ti aspettavi.', 'Tocca ' + mT('Manda su WhatsApp') + ' e scegli a chi mandarlo.')
      + mP('Se qualcosa si rompe mentre usi l’app, in basso compare <b>"Qualcosa non è andato"</b> con il tasto ' + mT('Segnala') + ': ti porta qui.')
      + mH('Cosa parte') + mTab(['Parte', 'Non parte'], ['versione dell’app e tipo di telefono', 'nomi dei clienti'], ['quanti clienti, lavori e pagamenti hai', 'indirizzi e numeri di telefono'], ['il controllo dei dati e gli ultimi errori', 'prezzi, pagamenti e cifre'])
      + mInfo('Tocca <b>Vedi cosa parte</b> per leggere il testo prima di mandarlo. Gli errori restano annotati solo sul telefono: non parte niente se non tocchi tu.'),
    vedi: ['pb-aggiorna', 'inizio-dati'] },
  { id: 'pb-aggiorna', t: 'Non vedo gli ultimi aggiornamenti', parole: 'aggiorna app versione', breve: ['L’app si aggiorna da sola.', 'Se una novità non compare: Impostazioni → Versione dell’app → Aggiorna app.', 'I tuoi dati restano.'],
    c: mP('Di solito non devi fare niente: la versione nuova arriva da sola la volta dopo che apri l’app.')
      + mPassi('Se una novità non compare, apri ' + mT('Impostazioni') + ' → <b>Versione dell’app</b>.', 'Lì vedi la data della versione che hai. Tocca ' + mT('Aggiorna app') + ': l’app prende la versione nuova e si riapre.') + mOk('I tuoi dati non vengono toccati.'),
    vedi: [] },
  { id: 'pb-doppio', t: 'Un cliente compare due volte', breve: ['Di solito il nome è scritto in due modi diversi.', 'L\'app riconosce molti casi da sola.', 'Se no, cambia nome a uno dei due.'],
    c: mP('L\'app riconosce come la stessa persona "Rossi Mario" e "Mario Rossi", "la signora Pinzan" e "sig.ra Pinzan", "Condominio Aurora" e "Condominio Aurora (amm. Zanetti)". Ma se un nome è scritto davvero diverso, nascono due clienti.')
      + mPassi('Controlla quale dei due ha i lavori e i pagamenti giusti.', 'Se l\'altro è vuoto o quasi, eliminalo (tieni premuto Elimina cliente nella sua scheda).', 'Da ora, quando parli, usa il nome come è scritto.') + mAtt('Due clienti non si possono unire cambiando il nome: l\'app dice "Hai già un cliente con questo nome".'),
    vedi: ['cli-nome'] },
  { id: 'pb-navigatore', t: 'Il navigatore va nel posto sbagliato', breve: ['Scrivi la via con il paese.', 'Imposta il paese dove lavori nel Profilo.', 'Correggi l\'indirizzo nel lavoro.'],
    c: mP(mT('Vai') + ' apre Google Maps con l\'indirizzo del lavoro. Se la via non ha il paese, l\'app aggiunge il paese dove lavori (Profilo → La tua zona). Se il paese non è impostato o il cliente è in un altro paese, Maps può sbagliare.')
      + mPassi('Apri il lavoro → matita.', 'Scrivi l\'indirizzo completo: "Via Roma 12, Conegliano".'), vedi: ['lav-carta', 'imp-lavoro'] },
  { id: 'pb-fatto', t: 'Ho segnato fatto per sbaglio', breve: ['Subito: tocca Annulla in basso.', 'Dopo: apri il lavoro e tocca il tasto dello stato.', 'Torna "da fare".'],
    c: mPassi('Se c\'è ancora il messaggio in basso, tocca ' + mT('Annulla') + '.', 'Altrimenti apri il lavoro toccando la sua carta.', 'Tocca il tasto dello stato (Fatto): torna "da fare".') + mInfo('Finché un lavoro è "da fare", il cliente non te lo deve.'),
    vedi: ['lav-carta'] },
  { id: 'pb-pdf', t: 'Il PDF non si scarica', breve: ['Serve internet.', 'Guarda nella cartella Download.', 'Riprova, o manda il riepilogo su WhatsApp.'],
    c: mElenco('Per creare il PDF serve internet (l\'app scarica lo strumento che lo crea).', 'Il file arriva nei <b>Download</b> del telefono: aprili dall\'app File o dalle notifiche.', 'Se non arriva, chiudi e riapri il preventivo e tocca di nuovo Scarica PDF.', 'Nel frattempo puoi mandare il riepilogo con il tasto WhatsApp, o stampare con l\'icona della stampante.'),
    vedi: ['prev-pdf'] },
  { id: 'pb-conti', t: 'I conti non mi tornano', breve: ['Controlla i lavori senza prezzo e quelli non segnati fatti.', 'Controlla come contano le spese grosse.', 'Ricorda: costi stimati e "Incassato" sono cose diverse.'],
    c: mTab(['Controlla', 'Perché'], ['lavori fatti senza prezzo (avviso "Senza prezzo")', 'valgono zero nei conti'], ['lavori finiti ma non segnati Fatto', 'non contano finché non li segni'], ['spese grosse segnate "Una volta"', 'pesano tutte su un mese: forse vanno "Divise in mesi"'], ['"Guadagno (stimato)"', 'per i lavori senza costi segnati l\'app stima i costi con la media'], ['Incassato diverso da Lavori fatti', 'è normale: uno sono i soldi ricevuti, l\'altro il valore del lavoro'], ['il periodo in alto', 'stai guardando il mese (o l\'anno) giusto?']),
    vedi: ['conti-numeri', 'spe-divisa'] },
] });

capitolo({ id: 'glossario', n: 19, gruppo: 'Aiuto', t: 'Parole dell\'app', sotto: 'Cosa vuol dire ogni parola',
  ic: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z"/><path d="M4 19.5V21h16"/>', art: [
  { id: 'glossario-parole', t: 'Glossario', parole: 'significato parola', breve: ['Le parole che trovi nell\'app, in ordine.', 'Ognuna con una spiegazione breve.', 'Tocca i collegamenti per saperne di più.'],
    c: mTab(['Parola', 'Vuol dire'],
      ['Acconto', 'soldi dati prima di fare un lavoro; restano messi da parte per quel lavoro'],
      ['Avvisi', 'la riga sotto il calendario con le cose da sistemare'],
      ['Bozza', 'preventivo preparato ma non ancora mandato'],
      ['Carta', 'il riquadro di un lavoro o di un promemoria'],
      ['Conferme', 'dove aspetta quello che hai detto a Parla quando manca qualcosa o una cifra è strana'],
      ['Costi del lavoro', 'quello che hai speso per un lavoro (materiale, personale)'],
      ['Costi fissi', 'spese che tornano: assicurazione, commercialista…'],
      ['Cronometro', 'conta le ore di un lavoro (Inizia / Fatto)'],
      ['Dal più vecchio', 'il pagamento copre prima il lavoro più vecchio da pagare'],
      ['Giornata', 'le ore di un giorno di lavoro (di base 8)'],
      ['Incassato', 'i soldi ricevuti davvero nel periodo'],
      ['Lavori in sospeso', 'lavori di giorni passati non segnati fatti'],
      ['Mandato', 'preventivo uscito dal telefono'],
      ['Promemoria', 'una cosa da ricordare in un giorno, senza prezzo'],
      ['Quanto ti resta', 'il guadagno: lavori fatti meno costi e spese'],
      ['Ritardo', 'giorni passati dal lavoro più vecchio non pagato'],
      ['Soglia arancione / rossa', 'dopo quanti giorni è ora di un messaggio / di una telefonata'],
      ['Spese', 'le spese dell\'attività, non legate a un lavoro'],
      ['Stacco', 'finire per oggi: le ore restano, il lavoro continua'],
      ['Ti devono', 'quanto ti devono i clienti, in tutto']),
    vedi: ['inizio-cose'] },
] });
