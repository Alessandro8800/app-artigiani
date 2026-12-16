// Guida completa · capitoli 1-7 (5/12). Ogni frase d'esempio è tra quelle provate in tests/voci.json o nella gara (prove/gara.js). (7/12) Riscritti Parla e Conferme: il nuovo assistente fa subito, con Annulla.

capitolo({ id: 'inizio', n: 1, gruppo: 'Per cominciare', t: 'Per cominciare', sotto: 'Cos\'è l\'app e i primi passi',
  ic: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', art: [
  { id: 'inizio-cose', t: 'Cos\'è l\'app e cosa fa per te', breve: ['Segna i lavori, chi ti deve soldi e quanto guadagni.', 'Si usa soprattutto <b>parlando</b>: dici, l\'app scrive.', 'È pensata per chi lavora fuori, con le mani occupate.'],
    c: mH('A cosa serve') + mP('L\'app tiene in ordine il tuo lavoro di tutti i giorni, al posto di agende di carta, quaderni e messaggi sparsi:')
      + mElenco('<b>Calendario</b>: i lavori di ogni giorno, con indirizzo, ora e prezzo.', '<b>Clienti</b>: chi ti deve soldi, da quanti giorni, e quando è ora di sollecitarlo.', '<b>Conti</b>: quanto hai incassato e quanto ti resta davvero, tolte le spese.', '<b>Preventivi</b>: li dici a voce e l\'app li prepara con i tuoi prezzi, pronti da mandare.')
      + mH('Come si usa') + mP('Il tasto più importante è ' + mT('Parla') + ', al centro della barra in basso. Invece di scrivere, dici quello che hai fatto: "domani alle 9 taglio prato da Rossi, 100 euro". L\'app lo segna subito e ti dice cosa ha fatto; se hai sbagliato tocchi ' + mT('Annulla') + '. Quello che non è chiaro aspetta in ' + mT('Conferme') + '.')
      + mH('Le cinque pagine') + mTab(['Pagina', 'Cosa trovi'], ['Calendario', 'i tuoi giorni di lavoro e, sotto, i lavori del giorno scelto'], ['Clienti', 'tutti i clienti, in cima chi ti deve soldi'], ['Parla', 'il tasto per dire le cose (non è una pagina: apre l\'ascolto)'], ['Conti', 'incassi, spese e guadagno del mese o dell\'anno'], ['Preventivi', 'i preventivi fatti e quelli da fare'])
      + mInfo('Ogni pagina ha il suo capitolo in questa guida. Se sei all\'inizio, leggi prima ' + mL('parla-come', 'Parlare con l\'app') + ' e ' + mL('conf-come', 'Confermare, modificare, scartare') + '.'),
    faq: [['Serve internet?', 'Per vedere e segnare i lavori no. Serve per Parla (che deve capire la frase), per i preventivi, per cercare un paese e per il meteo.'], ['Costa qualcosa?', 'Per ora l\'app è in prova. L\'assistente vocale funziona con il codice che ti è stato dato (vedi ' + 'Il codice dell\'assistente).']],
    vedi: ['inizio-tutorial', 'parla-come', 'inizio-dati'] },
  { id: 'inizio-tutorial', t: 'La guida della prima volta', breve: ['Parte da sola la prima volta, con l\'app vuota.', 'Mostra i tasti principali e ti chiede le cose essenziali.', 'Si rivede da Impostazioni → Come si usa → Rivedi il tutorial.'],
    c: mH('Cosa fa') + mP('La prima volta che apri l\'app, lo schermo si scurisce e resta acceso un tasto alla volta, con un fumetto che spiega a cosa serve. Si va avanti con ' + mT('Avanti') + ', si torna con ' + mT('Indietro') + ', si esce con ' + mT('Salta') + '. Durante la guida gli altri tasti sono fermi: non puoi toccare niente per sbaglio.')
      + mH('Le tre parti') + mPassi('<b>La visita</b>: Parla, le pagine della barra, il calendario con un lavoro d\'esempio, gli avvisi e i tasti Conferme, Note e Nuovo.', '<b>Raccontami di te</b>: nome dell\'attività (l\'unica cosa obbligatoria), indirizzo, telefono, email; il paese dove lavori e i giorni di lavoro; dopo quanti giorni sollecitare chi non paga; il calendario e il colore che preferisci.', '<b>Tutto pronto</b>: scegli se provare subito il microfono o mettere i tuoi clienti. Puoi fare tutte e due le cose.')
      + mP('Le lineette in alto dicono a che punto sei: 8 passi in tutto, quelli fatti sono colorati.')
      + mOk('Il lavoro "Esempio · Rossi" che vedi nella visita è solo disegnato: non viene salvato e sparisce alla fine.'),
    faq: [['Ho toccato Salta per sbaglio', 'Vai in Impostazioni → Come si usa → Rivedi il tutorial: ricomincia dall\'inizio.'], ['Posso cambiare dopo quello che ho scelto?', 'Sì, tutto: nome, dati, giorni e ritardi nel Profilo (l’omino in alto); colore e calendario in Impostazioni (l’ingranaggio).']],
    vedi: ['inizio-home', 'imp-tutte'] },
  { id: 'inizio-home', t: 'Metterla nella schermata Home', breve: ['Così l\'app si apre dall\'icona, come le altre.', 'Su iPhone serve anche per ricevere le notifiche.', 'Si fa una volta sola.'],
    c: mH('Perché farlo') + mP('L\'app vive nel browser del telefono. Se la metti nella schermata Home, si apre a tutto schermo con la sua icona, non si perde tra le schede del browser e può mandarti le notifiche.')
      + mH('Su Android') + mPassi('Apri Impostazioni → Come si usa → ' + mT('Metti l\'app nella schermata Home') + ' (o tocca l\'invito alla fine della guida).', 'Se il telefono lo permette, compare subito la richiesta <b>Installa</b>: tocca Installa.', 'Se non compare: tocca i <b>tre puntini ⋮</b> del browser in alto a destra → <b>Aggiungi a schermata Home</b> (o <b>Installa app</b>) → conferma.')
      + mH('Su iPhone') + mPassi('Apri l\'app con <b>Safari</b>.', 'Tocca <b>Condividi</b> in basso (il quadrato con la freccia in su).', 'Scorri e tocca <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.', 'Da quel momento apri sempre l\'app dall\'icona.')
      + mInfo('Quando l\'app è già nella schermata Home, l\'invito non compare più.'),
    faq: [['I dati restano se la metto nella Home?', 'Sì: è la stessa app, con gli stessi dati.']], vedi: ['not-permesso', 'inizio-dati'] },
  { id: 'inizio-gesti', t: 'Tocco e tieni premuto: tutti i gesti', parole: 'tenere premuto gesto pressione lunga menu rapido dito', breve: ['Un tocco fa la cosa normale.', 'Tenendo premuto (mezzo secondo) si apre un\'azione in più.', 'Qui tutti i punti dove funziona, e cosa succede.'],
    c: mP('Quasi tutto si fa con un tocco. In alcuni punti, tenendo il dito fermo per un attimo, si apre qualcosa in più. Il telefono vibra per dirti che il gesto è partito. Se il dito si sposta (stai scorrendo), non succede niente.')
      + mH('Dove tenere premuto') + mTab(['Dove', 'Un tocco', 'Tenendo premuto'],
        [mT('Parla'), 'ascolta quello che dici', 'apre la casella per <b>scrivere</b>'],
        ['un cliente, nella pagina Clienti', 'apre la sua scheda', '<b>menu rapido</b>: Chiama, WhatsApp, Portami lì, Apri la scheda, Nuovo lavoro'],
        ['la carta di un lavoro, nel calendario', 'apre il lavoro', '<b>menu rapido</b>: come sopra, più Apri il lavoro'],
        ['il tasto del tempo (▶ ⏸) sulla carta', 'parte, pausa, riprende', '<b>stacco</b>: finisci per oggi, il lavoro continua il giorno dopo'],
        ['Elimina (lavoro, cliente, pagamento, promemoria)', 'ti dice "Tieni premuto per eliminare"', 'il tasto si riempie: quando è pieno, <b>elimina</b> (con Annulla)'],
        ['la rotella del prezzo', 'scorre di cifre intere', 'passi più fini (5 €, 1 €, 0,10 €)'],
        ['le icone Conferme, Note, Nuovo', 'le apre', 'mostra il loro <b>nome</b> per un attimo'])
      + mH('Il menu rapido') + mP('È il modo più veloce per chiamare un cliente, scrivergli o andare da lui, senza aprire la scheda. Se il cliente non ha un numero, la prima voce è <b>Aggiungi il numero</b>; se non c\'è l\'indirizzo, manca Portami lì.')
      + mH('Il tasto Indietro del telefono') + mP('Il gesto (o il tasto) Indietro del telefono chiude la finestra aperta in cima. Se non ce ne sono, torna al calendario; dal calendario esce dall\'app.')
      + mInfo('Per eliminare serve tenere premuto apposta: così non si cancella niente per sbaglio con un tocco.'),
    faq: [['Tengo premuto ma non succede niente', 'Tieni il dito fermo, senza spostarlo, per circa mezzo secondo. Se la vibrazione è accesa, la senti quando il gesto parte.'], ['Mi si apre il menu del telefono (copia, condividi…)', 'Non dovrebbe: se succede, tocca fuori e riprova tenendo il dito sul nome.']],
    vedi: ['parla-scrivi', 'cli-elenco', 'lav-carta', 'tempo-stacco', 'lav-elimina'] },
  { id: 'inizio-dati', t: 'Dove stanno i tuoi dati', breve: ['Clienti, lavori e soldi stanno <b>solo su questo telefono</b>.', 'Le frasi dette a Parla passano dall\'assistente per essere capite, e non vengono salvate (a meno che tu non accenda "Aiutami a migliorare l\'assistente").', 'Salva ogni tanto una copia: se perdi il telefono, la ripristini.'],
    c: mH('Sul telefono') + mP('Tutto quello che segni (clienti, lavori, pagamenti, spese, note, preventivi) resta nella memoria di questo telefono. Non c\'è un account.')
      + mH('Cosa esce dal telefono') + mTab(['Quando', 'Cosa passa', 'Dove'], ['Usi Parla', 'la frase, e i nomi dei clienti per riconoscerli', 'al server e poi all\'assistente (Claude), solo per capirla: non viene salvata'], ['Fai un preventivo', 'la descrizione del lavoro e i tuoi prezzi', 'al server e poi all\'assistente, per scriverlo: non viene salvato'], ['Ogni volta che usi l\'assistente', 'un conteggio: quante frasi, quanto è costato, che tipo di cosa ha fatto', 'al server, legato al tuo codice'], ['Con il codice dell\'assistente', 'quante volte usi i tasti principali, i primi passi fatti, la versione e gli errori dell\'app (mai nomi, cifre o testi)', 'al server, per capire cosa migliorare'], ['"Aiutami a migliorare l\'assistente" acceso', 'le frasi dette a Parla e quello che ha capito', 'al server, per 60 giorni: le legge solo chi ti ha dato l\'app'], ['Notifiche accese', 'solo gli orari delle prossime notifiche', 'al server, che a quell\'ora sveglia il telefono'], ['Cerchi il tuo paese', 'il nome che scrivi', 'OpenStreetMap'], ['Il meteo è acceso', 'la posizione del tuo paese', 'MET Norway (istituto meteorologico norvegese)'])
      + mAtt('<b>Se perdi o cambi telefono, i dati non ti seguono da soli.</b> Salva una copia ogni tanto e mandala a te stesso: vedi ' + mL('dati-copia', 'Salvare una copia') + '.'),
    faq: [['Se cancello il browser perdo tutto?', 'Se cancelli i dati del browser o dei siti, sì. Per questo conviene salvare una copia ogni tanto.'],
      ['Chi vede i miei conteggi?', 'Solo chi ti ha dato l\'app: vede quante frasi e quanti preventivi fai e quanto costano, mai cosa dici né i tuoi clienti.']], vedi: ['dati-copia', 'dati-telefono'] },
  // (10/12) Con il piccolo server ogni persona ha un codice (es. PANDA42) al posto della chiave
  { id: 'inizio-chiave', t: 'Il codice dell’assistente', parole: 'codice chiave attivare assistente credito', breve: ['Parla e i preventivi funzionano con un codice.', 'Te lo dà chi ti ha dato l’app: lo scrivi una volta sola.', 'Funziona su un telefono alla volta.'],
    c: mH('A cosa serve') + mP('L’assistente che capisce le frasi di Parla e scrive i preventivi è un servizio esterno: per usarlo serve un <b>codice</b>, una parola con due numeri (per esempio PANDA42) che ti viene data.')
      + mH('Come si mette') + mPassi('Apri ' + mT('Impostazioni') + ' → <b>Assistente vocale</b> → ' + mT('Metti il codice') + '.', 'Scrivi il codice: maiuscole, minuscole e spazi non contano.', 'Tocca ' + mT('Salva') + '. Se è giusto vedi "Assistente attivo".')
      + mH('Quanto lavora') + mP('Ogni giorno puoi dire all’assistente fino a 150 frasi (molte più di quelle che servono) e fare 10 preventivi al mese. Se finiscono compare <b>"Per oggi basta assistente: domani si riparte"</b>. Intanto i tasti funzionano come sempre e quello che dici a Parla diventa una nota: non si perde niente.')
      + mAtt('Non dare il tuo codice ad altri: se lo mette su un altro telefono, sul tuo l’assistente si spegne.') + mInfo('Senza codice tutto il resto funziona; Parla e i preventivi no.'),
    faq: [['Ho cambiato telefono', 'Rimetti lo stesso codice sul telefono nuovo: funziona lì, e sul vecchio si spegne.'], ['Dice che il codice non va', 'Controlla lettere e numeri. Se ancora non va, chiedi a chi ti ha dato l’app (tasto ' + mT('Segnala') + ').'], ['Come lo tolgo?', 'Impostazioni → Assistente vocale → Togli il codice.']], vedi: ['parla-come', 'prev-voce', 'pb-segnala'] },
] });

capitolo({ id: 'parla', n: 2, gruppo: 'Tutti i giorni', t: 'Parla, l\'assistente', sotto: 'Dire le cose invece di scriverle',
  ic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', art: [
  { id: 'parla-come', t: 'Parlare con l\'app', parole: 'microfono voce dire', breve: ['<b>Tocca</b> Parla e di\' quello che hai fatto o devi fare.', 'Quando smetti di parlare, l\'app <b>lo fa subito</b> e in basso ti dice cosa ha fatto.', 'Sbagliato? Tocca <b>Annulla</b>. Se manca qualcosa, va in <b>Conferme</b>.'],
    c: mH('A cosa serve') + mP('Parla è il tasto arancione al centro della barra in basso. Serve a fare le cose <b>senza scrivere</b>: un lavoro, un pagamento, una spesa, un promemoria, le ore. Lo dici come lo diresti a un collega, e l\'app lo mette al suo posto: cliente, giorno, ora, prezzo. Puoi anche fare <b>domande</b>: "cosa ho domani?", "quanto mi deve Bruni?".')
      + mH('Come si fa') + mPassi('<b>Tocca</b> ' + mT('Parla') + ' una volta, senza tenere premuto. Si apre il riquadro <b>Ti ascolto</b>.', 'Parla normalmente. Vedi comparire le parole che ho capito.', 'Quando hai finito, <b>fermati</b>. Compare la barra <b>Salvo tra un attimo</b>: se non avevi finito, continua a parlare e ti ascolto ancora.', 'Allo scadere della barra il riquadro si chiude. In un secondo o due, in basso, leggi cosa ho fatto: per esempio "Rossi: taglio prato lun 14 alle 9 · 100 €".', 'Se è sbagliato, tocca ' + mT('Annulla') + ' su quel messaggio (resta qualche secondo): tutto torna com\'era.')
      + mH('Quando non fa da solo') + mElenco('<b>Se non è sicuro</b> (due clienti simili, più lavori quel giorno, manca il cliente) ti fa una domanda con dei tasti: "Per quale cliente?". Tocca la risposta.', '<b>Se manca una cosa importante</b> (il giorno, la cifra) o una cifra sembra strana, non tira a indovinare: la mette in ' + mT('Conferme') + ' e il messaggio ti dice cosa manca.', '<b>Per cancellare</b> chiede sempre prima: "Cancello…?" Sì o No.', 'Se manca solo il <b>prezzo</b>, il lavoro lo crea lo stesso: il prezzo lo metti dopo.')
      + mInfo('Per <b>annullare</b> mentre parli, tocca la <b>X</b> in alto nel riquadro: non viene salvato niente.')
      + mH('I giorni e le ore') + mTab(['Se dici', 'L\'app capisce'], ['"domani", "dopodomani"', 'il giorno dopo, quello dopo ancora'], ['"lunedì"', 'il prossimo lunedì'], ['"lunedì 14"', 'il 14; se il 14 non è lunedì vince il lunedì, e la carta te lo dice'], ['"il 20"', 'il 20 di questo mese (o del prossimo, se è passato)'], ['"alle 9", "alle 7 e mezza"', '9:00, 7:30'], ['"alle 3 del pomeriggio"', '15:00'], ['"la mattina", "il pomeriggio"', 'solo la parte del giorno, senza ora'], ['"tutto il giorno", "ci vogliono tre giorni"', 'quanto dura il lavoro'])
      + mH('Da sapere') + mOk('<b>Preferisci scrivere?</b> Tieni premuto Parla per mezzo secondo: si apre la casella per scrivere. Vedi ' + mL('parla-scrivi', 'Scrivere invece di parlare') + '.')
      + mAtt('<b>Serve internet</b> per capire la frase. Senza campo, quello che dici finisce in Conferme come nota, così com\'è: lo sistemi dopo. Lo stesso se chiudi l\'app prima che abbia finito.'),
    faq: [['Il telefono mi chiede il microfono', 'Tocca Consenti: lo chiede solo la prima volta. Se hai detto no, vedi "Il permesso del microfono".'], ['Si ferma mentre sto pensando', 'Quando compare "Salvo tra un attimo" continua a parlare: la barra si ferma.'], ['Ho detto il nome sbagliato', 'Tocca Annulla sul messaggio e ridillo. Se Annulla è già sparito, correggi il lavoro dal calendario (vedi "Se capisce male").'], ['Dove vedo cosa ha fatto?', 'Nel messaggio in basso, subito dopo. Poi lo trovi al suo posto: il lavoro nel calendario, il pagamento nella scheda del cliente, la spesa in Conti.']],
    vedi: ['parla-frasi', 'conf-come', 'pb-parla'] },
  { id: 'parla-frasi', t: 'Cosa capisce: tutte le frasi', parole: 'esempi frasi', breve: ['Lavori, pagamenti, spese, promemoria, note, spostamenti, ore, preventivi.', 'E le domande: cosa hai da fare, chi ti deve soldi, quanto hai guadagnato.', 'Gli esempi qui sotto sono tutti provati.'],
    c: mP('Questi sono esempi veri. Puoi dirli con parole tue: l\'importante è che ci siano chi, cosa e (se serve) quando e quanto.')
      + mHIc('lavoro', 'Un lavoro') + mVoce('domani alle 9 taglio prato da Rossi, 100 euro', 'Rossi, domani 9:00, taglio prato, 100 €') + mVoce('domani taglio prato', 'manca il cliente: ti chiede "Per quale cliente?"') + mVoce('giovedì alle 3 potatura siepe a Villa Verdi, 120', 'giovedì alle 15:00 (dalle 1 alle 6 è pomeriggio)') + mVoce('lunedì Belvedere sfalcio aree comuni, tutto il giorno, 300 euro', 'dura una giornata') + mVoce('il 20 all\'agriturismo Le Querce impianto irrigazione, ci vogliono tre giorni, 1500 euro', 'lavoro di tre giorni')
      + mHIc('ripete', 'Un lavoro che si ripete') + mVoce('da martedì taglio prato dalla Bianchi ogni due settimane, 80 euro', 'va in Conferme: lì scegli fino a quando, poi mette in calendario anche le volte dopo')
      + mHIc('pagamento', 'Un pagamento') + mVoce('Marco Rossi mi ha pagato 100 euro') + mVoce('la De Luca mi ha pagato', 'senza cifra: tutto quello che deve') + mVoce('la Fabbri mi ha dato un acconto di 100', 'acconto: va sul suo prossimo lavoro; se ne ha più di uno, in Conferme scegli quale') + mVoce('Bruni mi ha dato la metà di quello che deve') + mVoce('Romano mi ha pagato il taglio prato in contanti, 250', '"in contanti" resta come nota')
      + mHIc('spesa', 'Spese e costi') + mVoce('speso 60 euro di gasolio e 25 di filo per decespugliatore', 'due spese in una frase') + mVoce('ho comprato concime per Villa Verdi, 40 euro', 'costo del lavoro di Villa Verdi') + mVoce('ogni mese pago 45 euro di assicurazione del furgone', 'diventa un costo fisso')
      + mHIc('promemoria', 'Promemoria e note') + mVoce('ricordami venerdì di chiamare il Belvedere per il bilancio', 'promemoria per venerdì') + mVoce('nota cliente Romano: il cancello si apre col codice 1234, attenzione al cane', 'nella scheda di Romano') + mVoce('la Mancini vuole un preventivo per l\'irrigazione del giardino dietro', 'promemoria, non un preventivo')
      + mHIc('sposta', 'Spostare, cambiare, cancellare') + mVoce('piove, sposta Villa Verdi a lunedì', 'se Villa Verdi ha più lavori, ti chiede quale') + mVoce('sposta Rossi a lunedì 14', 'se il 14 non è lunedì, ti chiede quale dei due') + mVoce('il lavoro di domani di Rossi mettilo alle 8') + mVoce('metti Rossi blu', 'il colore del cliente') + mVoce('ho sbagliato l\'indirizzo di Ferrari, è via Mazzini 3 a Parma', 'cambia l\'indirizzo del cliente, anche sui suoi lavori') + mVoce('Bruni ha un nuovo numero, 347 123 4567', 'cambia il telefono; "anche questo numero" lo aggiunge') + mVoce('cancella il promemoria di chiamare il Belvedere', 'prima chiede "Cancello…?"')
      + mHIc('ore', 'Le ore') + mVoce('inizio da Rossi', 'parte il cronometro') + mVoce('pausa pranzo') + mVoce('riprendo') + mVoce('ho finito da Rossi', 'ferma il cronometro e segna fatto') + mVoce('oggi dalla Bianchi 6 ore, domani continuo', 'segna 6 ore, il lavoro continua')
      + mHIc('preventivo', 'Un preventivo') + mVoce('fammi il preventivo per Villa Verdi: taglio della siepe di lauro e potatura di tre ulivi', '"fammi il preventivo" = preventivo; "vuole un preventivo" = promemoria')
      + mHIc('domanda', 'Le domande') + mVoce('cosa ho domani?', 'l\'elenco dei lavori') + mVoce('quanto mi deve Bruni?') + mVoce('chi mi deve ancora dei soldi?', 'l\'elenco, con quanto deve ognuno') + mVoce('quanto ho guadagnato a novembre?', 'guadagno, incassi e spese del mese')
      + mP('La risposta compare scritta in una finestrella: tocca <b>Ok</b> per chiuderla.')
      + mInfo('Frasi vuote come "ehm… niente" o "lascia perdere" non segnano niente.'),
    vedi: ['parla-insieme', 'parla-male'] },
  { id: 'parla-insieme', t: 'Dire più cose insieme', breve: ['Puoi dire due o tre cose nella stessa frase.', 'Le fa tutte insieme, e il messaggio in basso le elenca.', 'Annulla le toglie tutte: poi ridici solo quelle giuste.'],
    c: mP('Non serve toccare Parla per ogni cosa. Se dici più cose di seguito, l\'assistente le separa.') + mVoce('speso 60 euro di gasolio e 25 di filo per decespugliatore', 'diventano due spese') + mVoce('Rossi mi ha pagato 100 euro, e domani vado dalla Bianchi per la siepe', 'un pagamento e un lavoro')
      + mP('Il messaggio in basso le elenca tutte, separate da un puntino: "Rossi: 100 € pagati · Bianchi: siepe mar 9".') + mInfo('Annulla toglie <b>tutto</b> quello che hai detto in quella frase. Se solo una cosa era sbagliata, puoi anche lasciare le altre e correggere quella dal calendario o dalla scheda del cliente.'),
    vedi: ['conf-come'] },
  { id: 'parla-scrivi', t: 'Scrivere invece di parlare', parole: 'tastiera scrivere casella', breve: ['<b>Tieni premuto</b> Parla per mezzo secondo.', 'Si apre la casella per scrivere, sotto il calendario.', 'Funziona come a voce: lo fa subito, con Annulla.'],
    c: mH('Come si fa') + mPassi('Tieni il dito su ' + mT('Parla') + ' finché il telefono vibra (mezzo secondo).', 'Si apre la casella <b>Scrivi un messaggio…</b> sotto il calendario.', 'Scrivi come parleresti: "domani da Rossi taglio prato 100".', 'Tocca la freccia per mandare.')
      + mP('Nel riquadro di ascolto c\'è anche la scritta <b>Scrivi invece di parlare</b>: dopo che hai usato il gesto tre volte sparisce, perché ormai lo conosci.')
      + mInfo('Dalla casella puoi tornare al microfono con il tasto piccolo accanto.'),
    vedi: ['parla-come'] },
  { id: 'parla-prev', t: 'Parla nei Preventivi', breve: ['Nella pagina Preventivi, Parla prepara un preventivo.', 'Altrove prepara lavori, pagamenti e il resto.', 'Anche "fammi il preventivo…" detto altrove funziona.'],
    c: mP('Il tasto Parla cambia lavoro a seconda di dove sei. Nella pagina ' + mT('Preventivi') + ' quello che dici diventa un preventivo: descrivi il lavoro e l\'app lo prepara con i tuoi prezzi.') + mVoce('prepara un preventivo per Ferrari, abbattimento di un pino di 15 metri vicino alla casa')
      + mP('Prima del primo preventivo l\'app ti chiede i tuoi prezzi: vedi ' + mL('prev-prezzi', 'I tuoi prezzi') + '.'), vedi: ['prev-voce'] },
  { id: 'parla-male', t: 'Se capisce male', breve: ['Subito dopo: tocca <b>Annulla</b> sul messaggio in basso.', 'Più tardi: correggi la cosa al suo posto (calendario, cliente, Conti).', 'Le cifre strane e le cose incerte vanno in Conferme.'],
    c: mH('Subito dopo') + mP('Leggi il messaggio in basso: dice cosa ho fatto. Se è sbagliato, tocca ' + mT('Annulla') + ' finché c\'è (qualche secondo): tutto torna com\'era. Poi ridillo meglio.')
      + mH('Se Annulla è già sparito') + mTab(['Cosa ho fatto', 'Dove correggerlo'], ['Un lavoro', 'tocca il lavoro nel calendario → matita, o eliminalo tenendo premuto Elimina'], ['Un pagamento', 'scheda del cliente → Pagamenti → tocca il pagamento'], ['Una spesa', 'pagina Conti → la spesa'], ['Una nota su un cliente', 'scheda del cliente, nelle note'])
      + mH('Quello che va in Conferme') + mP('Se mancava qualcosa o una cifra era strana, la cosa aspetta in ' + mT('Conferme') + ': lì correggi con la <b>matita</b>, confermi o tocchi <b>Scarta</b>.')
      + mH('Gli errori più comuni') + mTab(['Succede', 'Cosa fare'], ['Ha scritto un nome simile ma sbagliato', 'Annulla e ridillo più chiaro, o correggi il nome nel lavoro'], ['Il giorno non è quello giusto', 'sposta il lavoro, anche a voce: "sposta Rossi a giovedì"'], ['Ha preso un promemoria per un preventivo (o il contrario)', '"fammi il preventivo" fa un preventivo; "vuole un preventivo" un promemoria'], ['Cifra molto più alta del dovuto', 'non la segna: va in Conferme, e il messaggio dice quanto ti deve davvero'])
      + mOk('L\'app riconosce anche "Rossi Mario" e "Mario Rossi" come la stessa persona.'),
    vedi: ['conf-come', 'conf-cifre', 'conf-annulla'] },
  { id: 'parla-permesso', t: 'Il permesso del microfono', parole: 'consenti autorizzazioni bloccato', breve: ['La prima volta il telefono chiede il microfono: tocca <b>Consenti</b>.', 'Se hai detto no, Parla scrive "Microfono bloccato".', 'Si sblocca dalle impostazioni del browser.'],
    c: mH('La prima volta') + mP('Quando tocchi Parla la prima volta, il telefono chiede se l\'app può usare il microfono. Tocca <b>Consenti</b> (o "Consenti mentre usi l\'app").')
      + mH('Se hai toccato "Non consentire"') + mP('Parla mostra <b>Microfono bloccato</b>. Per sbloccarlo:')
      + mPassi('Nel browser tocca il <b>lucchetto</b> (o i tre puntini) accanto all\'indirizzo.', 'Apri <b>Autorizzazioni</b> (o Impostazioni sito) → <b>Microfono</b>.', 'Scegli <b>Consenti</b> e riapri l\'app.')
      + mInfo('Se l\'app è nella schermata Home, il permesso si trova anche in Impostazioni del telefono → App → il browser (o l\'app) → Autorizzazioni → Microfono.'),
    vedi: ['pb-parla'] },
] });

capitolo({ id: 'conferme', n: 3, gruppo: 'Tutti i giorni', t: 'Conferme', sotto: 'Le cose da controllare',
  ic: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', art: [
  { id: 'conf-perche', t: 'Cosa finisce in Conferme', breve: ['Quasi tutto quello che dici a Parla si fa subito.', 'In Conferme va solo quello che non è sicuro: manca un dato o una cifra è strana.', 'Lì lo vedi, lo completi e decidi tu.'],
    c: mP('L\'assistente fa subito le cose chiare. Quando invece manca qualcosa (il giorno di un lavoro, quanto hai speso) o una cifra sembra sbagliata, non tira a indovinare: la mette in ' + mT('Conferme') + ', il tasto sotto il calendario con il numero di cose in attesa. Il messaggio in basso ti dice già cosa manca.')
      + mTab(['Esempio', 'Perché va in Conferme'], ['"la Bianchi vuole anche il diserbo"', 'manca il giorno'], ['"taglio prato dalla Bianchi ogni due settimane"', 'devi scegliere fino a quando'], ['"Ferrari mi ha pagato 15.000"', 'ti deve molto meno: cifra da controllare'], ['"Bruni mi ha dato meno 30"', 'cifra poco chiara'], ['una frase detta senza internet', 'non si è potuta capire: resta come nota'])
      + mP('Quando confermi, la cosa va al suo posto: il lavoro nel calendario, il pagamento nei clienti, la spesa nei conti.') + mInfo('Le cose in Conferme restano lì anche se chiudi l\'app: le ritrovi quando vuoi. La sera, se ne restano, la notifica "Chiudi la giornata" te lo ricorda.'),
    vedi: ['conf-come'] },
  { id: 'conf-come', t: 'Confermare, modificare, scartare', breve: ['Tocca ' + 'Conferme' + ' sotto il calendario.', 'Su ogni carta: ✓ Conferma, la matita per correggere, Scarta.', 'Le carte sono divise per tipo.'],
    c: mH('Come si fa') + mPassi('Tocca ' + mT('Conferme') + ' sotto il calendario. Il numero dice quante cose aspettano.', 'Le carte sono divise in sezioni: <b>Nuovi lavori</b>, <b>Pagamenti</b>, <b>Costi</b>, <b>Note</b>, <b>Da spostare</b>.', 'Leggi la carta: cliente, cosa, giorno, ora, prezzo.', 'Se è giusta tocca ' + mT('✓ Conferma') + '. La carta sparisce e la cosa va al suo posto.')
      + mH('Correggere prima di confermare') + mP('Tocca la <b>matita</b> in alto a destra sulla carta: si aprono i campi da cambiare (cliente, giorno, prezzo…). Poi conferma.')
      + mH('Buttare una carta') + mP('Tocca <b>Scarta</b>: la carta sparisce senza salvare niente.')
      + mInfo('Un lavoro senza via si può confermare lo stesso: la carta scrive "Senza via: la aggiungi quando vuoi".') + mOk('Toccare due volte di fila Conferma non crea due lavori: la seconda volta viene ignorata.'),
    faq: [['Ho confermato una cosa sbagliata', 'Vedi "Annullare dopo aver confermato".'], ['Dove vanno le note?', 'Una nota con un giorno diventa un promemoria nel calendario; una nota su un cliente va nella sua scheda.']],
    vedi: ['conf-lavoro', 'conf-annulla', 'parla-male'] },
  { id: 'conf-lavoro', t: '"Per quale lavoro?"', parole: 'acconto costo lavoro scegli', breve: ['Su pagamenti e costi l\'app chiede a quale lavoro si riferiscono.', 'Se l\'hai detto, è già scelto.', 'Per un acconto o un costo la scelta è obbligatoria.'],
    c: mH('Sui pagamenti') + mP('Sotto la carta di un pagamento trovi <b>Per quale lavoro?</b> con i lavori del cliente. Tocca quello giusto, oppure lascia <b>Dal più vecchio</b>: il pagamento coprirà prima il lavoro più vecchio da pagare.')
      + mP('Se dici "acconto", vedi solo i lavori ancora da fare, e devi sceglierne uno: l\'acconto resta messo da parte per quel lavoro.')
      + mH('Sui costi') + mP('Un costo ("ho comprato concime per Villa Verdi") va sui costi di un lavoro, così sai quanto ti è rimasto. Se nella frase hai detto il lavoro, è già scelto; se no, sceglilo tu prima di confermare.')
      + mAtt('Senza scelta, un acconto o un costo non si conferma: l\'app evidenzia il riquadro e te lo chiede.'),
    vedi: ['pag-calcolo', 'pag-parte', 'spe-lavoro'] },
  { id: 'conf-cifre', t: 'Le cifre che sembrano sbagliate', breve: ['Se la cifra è molto più alta di quanto ti devono, l\'app si ferma.', 'Te lo dice e aspetta un secondo tocco.', 'Senza cifra, usa quanto ti devono.'],
    c: mP('Capita di dire "millecinquecento" e voler dire "centocinquanta", o che il microfono senta male.')
      + mTab(['Caso', 'Cosa fa l\'app'], ['Il pagamento è molto più alto del dovuto', 'scrive per esempio "Ferrari ti deve 1.070 €, non 15.000 €: se è giusto premi di nuovo" e aspetta'], ['Il cliente non ti deve niente', 'te lo dice prima di registrare'], ['"mi ha pagato" senza cifra', 'usa quanto ti deve (o quanto resta su quel lavoro)'], ['Cifre senza senso (negative, zero, lettere)', 'non le registra mai'])
      + mInfo('Se la cifra alta è giusta (per esempio un cliente che paga in anticipo più lavori), tocca di nuovo il tasto: la differenza resta come "dato in più".'),
    vedi: ['pag-piu', 'pag-rifiutate'] },
  { id: 'conf-annulla', t: 'Annullare dopo aver confermato', breve: ['Per qualche secondo in basso compare <b>Annulla</b>.', 'Passato quel momento, correggi direttamente la cosa.', 'Niente si perde senza che tu lo veda.'],
    c: mP('Dopo ogni conferma importante compare un messaggio in basso con ' + mT('Annulla') + '. Toccalo e tutto torna com\'era.')
      + mInfo('Le cose che fai <b>col dito</b> e che vedi già (avviare il tempo, salvare una spesa o un preventivo) non hanno il messaggio: sarebbe solo rumore. Il messaggio compare quando c\'è da annullare, quando parli a ' + mT('Parla') + ' o se manca qualcosa.')
      + mH('Se Annulla è sparito') + mTab(['Cosa hai confermato', 'Dove correggerlo'], ['Un lavoro', 'tocca il lavoro nel calendario → Modifica, o eliminalo tenendo premuto'], ['Un pagamento', 'scheda del cliente → Pagamenti → tocca il pagamento'], ['Una spesa', 'pagina Conti → la spesa'], ['Un promemoria', 'tocca la sua carta nel calendario']),
    vedi: ['pag-correggi', 'lav-elimina'] },
] });

capitolo({ id: 'calendario', n: 4, gruppo: 'Tutti i giorni', t: 'Il calendario', sotto: 'Viste, puntini, giorni di riposo',
  ic: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', art: [
  { id: 'cal-viste', t: 'Le quattro viste (e l\'anno)', parole: 'mensile settimane rotella agenda', breve: ['Mese, Settimane, Rotella, Agenda: scegli quella che ti piace.', 'Si cambia in Impostazioni → Vista del calendario.', 'La scelta resta anche quando riapri l\'app.'],
    c: mTab(['Vista', 'Com\'è', 'Per chi'], ['Mese', 'tutto il mese a griglia, con i puntini dei lavori', 'chi vuole vedere il mese intero'], ['Settimane', 'le settimane una sotto l\'altra, con i nomi dei clienti', 'chi pianifica settimana per settimana'], ['Rotella', 'una striscia di giorni da far scorrere col dito', 'chi guarda soprattutto oggi e domani'], ['Agenda', 'l\'elenco dei giorni con i lavori, uno sotto l\'altro', 'chi preferisce una lista'])
      + mP('C\'è anche la vista <b>Anno · Report</b>, con i dodici mesi: si sceglie dallo stesso posto e serve a guardare l\'andamento dell\'anno. Toccando un mese si apre quel mese.')
      + mH('Come si cambia') + mPassi('Apri ' + mT('Impostazioni') + ' → <b>Vista del calendario</b>.', 'Scorri le anteprime e tocca ' + mT('Usa questo') + ' su quella che preferisci.'),
    vedi: ['cal-puntini', 'cal-giorno'] },
  { id: 'cal-puntini', t: 'Puntini e colori', breve: ['Un puntino sotto il giorno = in quel giorno ci sono lavori.', 'Il colore è quello del cliente.', 'Il giorno di oggi è nel cerchio colorato.'],
    c: mTab(['Vedi', 'Vuol dire'], ['il numero nel cerchio colorato', 'oggi'], ['puntini sotto il numero', 'lavori di quel giorno, col colore di ciascun cliente'], ['numero grigio', 'giorno di riposo (vedi Giorni di riposo)'], ['un segno rosso', 'il giorno in cui un cliente che non ha pagato diventa "rosso" (è ora di telefonargli)'], ['casella azzurra, con una goccia', 'pioggia prevista (solo se il meteo è acceso)'])
      + mP('Il colore di un cliente si sceglie nella sua scheda (Modifica) o quando lo crei. Se non scegli, si usa il colore del tipo di cliente (Privato, Condominio, Azienda).'),
    vedi: ['cli-tipi', 'cal-pioggia'] },
  { id: 'cal-giorno', t: 'Il foglio del giorno', breve: ['Tocca un giorno: sotto il calendario vedi i suoi lavori.', 'Prima i promemoria, poi i lavori in ordine di ora.', 'Da lì apri, sposti, inizi o segni fatto.'],
    c: mP('Toccando un giorno del calendario, la parte sotto mostra quel giorno: il titolo con la data, quanti lavori e quanti promemoria, e le loro carte.')
      + mElenco('I <b>promemoria</b> stanno in cima, con la cornice colorata e un cerchio da toccare quando li hai fatti.', 'I <b>lavori</b> seguono in ordine di ora, ognuno con ' + mT('Vai') + ', ' + mT('Inizia') + ' e ' + mT('Fatto') + '.', 'Se il giorno è libero vedi "Giornata libera", con un esempio di frase da dire.')
      + mInfo('All\'apertura dell\'app il calendario mostra il primo giorno, da oggi in poi, che ha qualcosa da fare.'),
    vedi: ['lav-carta', 'promo-giorno'] },
  { id: 'cal-riposo', t: 'Giorni di riposo', breve: ['Di solito la domenica.', 'Si scelgono nel Profilo → Giorni in cui lavoro.', 'In quei giorni non ti propongo lavori e niente notifiche.'],
    c: mP('I giorni in cui non lavori hanno il numero grigio nel calendario. Servono a tre cose:') + mElenco('quando l\'app sceglie da sola un giorno per un lavoro, salta i giorni di riposo;', 'i lavori che si ripetono, se cadono di domenica, passano al lunedì;', 'le notifiche della mattina e della sera non arrivano nei giorni di riposo (se non hai scelto diversamente).')
      + mH('Come si cambiano') + mPassi('Apri il ' + mT('Profilo') + ' (l’omino in alto) → <b>Giorni in cui lavoro</b>.', 'Tocca i giorni per accenderli o spegnerli.'),
    vedi: ['not-ore'] },
  { id: 'cal-pioggia', t: 'Il meteo', parole: 'meteo pioggia tempo gelo vento previsioni', breve: ['Di base è spento.', 'Acceso, il tempo è nel titolo del giorno, sotto il calendario.', 'Toccalo per oggi e i 5 giorni dopo, nella tua zona.'],
    c: mH('Come si accende') + mPassi('Impostazioni → <b>Meteo</b> → accendi <b>Mostra il tempo</b>.', 'Se non hai ancora scelto il tuo paese, te lo chiede lì.')
      + mTab(['Vedi', 'Vuol dire'], ['grigio, es. "0°–9°"', 'niente pioggia: temperatura minima e massima'], ['azzurro, es. "13–18"', 'pioggia vera dalle 13 alle 18, nelle ore di lavoro (7-19)'], ['freccina', 'tocca: si apre la striscia di oggi e dei 5 giorni dopo; tocca un giorno per andarci'])
      + mP('Nel calendario non ci sono segni. Oltre i 5 giorni il tempo non si mostra: le previsioni sarebbero poco sicure.')
      + mP('A scelta, in Impostazioni → Meteo: <b>gelo</b> (mattina sotto zero) e <b>vento forte</b>.')
      + mInfo('Le previsioni sono di MET Norway (istituto meteorologico norvegese), gratuite. Servono internet e la tua zona.') + mP('Piove? Sposta i lavori a voce: ' + mL('lav-sposta', 'Spostare un lavoro') + '.'),
    vedi: ['lav-sposta', 'imp-tutte'] },
] });

capitolo({ id: 'lavori', n: 5, gruppo: 'Tutti i giorni', t: 'I lavori', sotto: 'Creare, spostare, segnare fatto',
  ic: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', art: [
  { id: 'lav-crea', t: 'Creare un lavoro (a voce o a mano)', parole: 'nuovo lavoro aggiungere', breve: ['A voce: tocca Parla e dillo.', 'A mano: Nuovo → Nuovo lavoro.', 'Dalla scheda di un cliente: il + in alto.'],
    c: mH('A voce (il più veloce)') + mVoce('domani alle 9 taglio prato da Rossi, 100 euro') + mP('Il lavoro entra subito nel calendario; il messaggio in basso lo ripete, con ' + mT('Annulla') + '. Se non dici il giorno, va in ' + mT('Conferme') + ' e lì lo scegli. Se non dici il prezzo, lo metti dopo.')
      + mH('A mano') + mPassi('Sotto il calendario tocca ' + mT('Nuovo') + ' → <b>Nuovo lavoro</b>.', '<b>Cliente</b>: cerca tra i tuoi clienti, oppure scrivi un nome nuovo (con telefono, indirizzo, tipo e colore).', '<b>Cosa c\'è da fare</b>: scrivi, o tocca uno dei lavori più comuni.', '<b>Quando</b>: scegli il giorno; in <b>Durata e ora</b> quanto dura (tocca un numero da 1 a 24, o scrivilo; "ore" cambia in giorni o mesi) e, se serve, a che ora (<b>Alle…</b>).', '<b>Prezzo</b>: gira la rotella, o toccala per scrivere la cifra con la tastiera.', '<b>Si ripete</b> e <b>Note</b>, se servono. Poi ' + mT('Salva') + '.')
      + mH('Da un cliente') + mP('Nella scheda del cliente tocca il <b>+</b> in alto: il foglio si apre col cliente già scelto.')
      + mInfo('Il prezzo si può lasciare vuoto e mettere dopo: quando segni il lavoro fatto senza prezzo, compare l\'avviso "Senza prezzo".'),
    faq: [['Posso scrivere "1.200"?', 'Sì: 1.200 e 1.200,50 vengono letti come milleduecento.']], vedi: ['lav-carta', 'lav-ripeti', 'lav-prezzo'] },
  { id: 'lav-carta', t: 'La carta del lavoro: Vai, Inizia, Fatto', breve: ['Ogni lavoro del giorno ha la sua carta.', 'Vai apre il navigatore, Inizia conta le ore, Fatto chiude il lavoro.', 'Tocca la carta per aprire il lavoro.'],
    c: mP('In alto: il nome del cliente e il prezzo. Sotto: l\'ora e cosa c\'è da fare, poi l\'indirizzo. In fondo tre tasti:')
      + mTab(['Tasto', 'Cosa fa'], [mT('Vai'), 'apre il navigatore (Google Maps) fino all\'indirizzo. Se la via non ha il paese, usa il paese dove lavori.'], [mT('Inizia'), 'fa partire il cronometro del lavoro (vedi Tempo e ore).'], [mT('Fatto'), 'il lavoro è finito: da quel momento il cliente te lo deve pagare. Per qualche secondo c\'è Annulla.'])
      + mInfo('Senza indirizzo, ' + mT('Vai') + ' è grigio: toccandolo si apre il lavoro per scrivere la via.') + mOk('Toccare Fatto più volte di fila non fa danni: il lavoro risulta fatto una volta sola.')
      + mH('Tenendo premuto sulla carta') + mP('Tieni il dito sulla parte scritta della carta (nome, ora, indirizzo): si apre il <b>menu rapido</b> con Chiama, WhatsApp, Portami lì, Apri il lavoro, Apri la scheda e Nuovo lavoro. Comodo per avvisare "arrivo tra 10 minuti".'),
    vedi: ['tempo-crono', 'lav-modifica', 'inizio-gesti'] },
  { id: 'lav-modifica', t: 'Modificare un lavoro', breve: ['Tocca la carta del lavoro per aprirlo.', 'Tocca la matita per cambiare i campi.', 'Le modifiche si salvano da sole.'],
    c: mPassi('Tocca la carta del lavoro (sulla parte scritta, non sui tasti).', 'Si apre il lavoro: tocca la <b>matita</b> (Modifica).', 'Cambia quello che serve nelle tendine: <b>Cosa c\'è da fare</b>, <b>Prezzo</b>, <b>Orario</b> (ora di inizio e fine, durata), <b>Costi</b>. Il giorno si cambia col tasto <b>Sposta</b> in alto.', 'Le modifiche si salvano da sole: vedi la spia <b>Salvato</b>.')
      + mP('Dal lavoro aperto puoi anche ' + mT('Segna fatto') + ', aggiungere una ' + mT('Nuova spesa') + ' per quel lavoro, o scrivere note.'),
    vedi: ['lav-sposta', 'lav-elimina'] },
  { id: 'lav-sposta', t: 'Spostare un lavoro', parole: 'pioggia rimandare cambiare giorno', breve: ['A voce: "piove, sposta Villa Verdi a lunedì".', 'A mano: Nuovo → Sposta.', 'Oppure apri il lavoro e tocca Sposta in alto.'],
    c: mH('A voce') + mVoce('piove, sposta Villa Verdi a lunedì') + mVoce('sposta Rossi a lunedì 14') + mP('Lo sposta subito, con ' + mT('Annulla') + '. Se il cliente ha più lavori, ti chiede quale con dei tasti. Se il giorno e il numero non coincidono ("martedì 12" quando il 12 è sabato), ti chiede quale dei due giorni volevi.')
      + mH('A mano') + mPassi('Tocca ' + mT('Nuovo') + ' → <b>Sposta</b>.', 'Scegli il lavoro da spostare.', 'Scegli il nuovo giorno.')
      + mP('Oppure apri il lavoro e tocca <b>Sposta</b> in alto: si apre il calendario, tocca il giorno nuovo.') + mInfo('Dopo lo spostamento compare "spostato a …" con il nuovo giorno.'),
    vedi: ['lav-indietro', 'cal-pioggia'] },
  { id: 'lav-giorni', t: 'Lavori di più giorni', breve: ['Per i cantieri che durano più giorni.', 'Scegli una durata lunga e poi i giorni nel "Quando".', 'A voce: "ci vogliono tre giorni".'],
    c: mPassi('Nel foglio del lavoro, in <b>Durata e ora</b>, scegli una durata più lunga di una giornata (per esempio 2 giorni).', 'Nel <b>Quando</b> scegli tutti i giorni: l\'app ti dice quanti ne mancano ("Scegli ancora 1 giorno").', 'Salva: la carta compare in ognuno dei giorni, con scritto "giorno 1 di 2".')
      + mVoce('il 20 all\'agriturismo Le Querce impianto irrigazione, ci vogliono tre giorni, 1500 euro') + mInfo('Il prezzo è per tutto il lavoro, non per ogni giorno. Le ore di ogni giornata contano nel giorno in cui le hai fatte.'),
    vedi: ['tempo-stacco', 'lav-prezzo'] },
  { id: 'lav-ripeti', t: 'Lavori che si ripetono', parole: 'ogni settimana ogni due settimane fisso ricorrente', breve: ['Per i clienti fissi: ogni settimana, ogni 2 settimane, ogni mese.', 'Scegli fino a quando: 1 mese, 3 mesi, fine ottobre, un anno o un giorno tuo.', 'Le domeniche passano al lunedì.'],
    c: mH('A mano') + mP('Nel foglio del lavoro, <b>Si ripete</b>: scegli Ogni settimana, Ogni 2 settimane, Ogni mese (o Ogni anno). Sotto compare <b>Fino a quando?</b>: Per 1 mese, Per 3 mesi, Fino a fine ottobre, Per un anno, oppure Altro giorno…. Salvando, l\'app crea le volte fino a quel giorno.')
      + mH('A voce') + mVoce('da martedì taglio prato dalla Bianchi ogni due settimane, 80 euro', 'in Conferme scegli fino a quando, poi Conferma')
      + mInfo('Ogni volta è un lavoro a sé: puoi spostarne una, segnarla fatta o toglierla senza toccare le altre.') + mInfo('Se ridici "ogni 2 settimane" per lo stesso cliente, le volte nuove prendono il posto di quelle vecchie ancora da fare.') + mAtt('Se una volta cade di domenica, viene spostata al lunedì.'),
    vedi: ['cli-condomini'] },
  { id: 'lav-prezzo', t: 'Prezzo, durata e ora', breve: ['Il prezzo si gira sulla rotella o si scrive.', 'La durata serve a capire quanto è pieno il giorno.', 'L\'ora, se serve, è un\'ora precisa.'],
    c: mH('Prezzo') + mP('La rotella del prezzo si fa scorrere col dito; tenendo premuta una cifra, i passi diventano più fini. Toccandola puoi scrivere la cifra con la tastiera (anche con i centesimi: 80,50).')
      + mH('Durata') + mP('Le durate pronte sono 1 ora, 2 ore, 4 ore, 1 giornata e 2 giorni. Una giornata vale 8 ore. Si cambiano in Profilo → <b>Durate dei lavori</b>.')
      + mH('Ora') + mTab(['Scegli', 'Sulla carta'], ['Alle… (un\'ora precisa)', 'l\'orologio con l\'ora, e i lavori in ordine di ora'], ['Nessuna ora', 'nessun orologio']),
    vedi: ['imp-lavoro'] },
  { id: 'lav-indietro', t: 'Lavori rimasti indietro', parole: 'sospeso non fatto passato', breve: ['Sono lavori di giorni passati non segnati Fatto.', 'Compaiono negli avvisi: "da segnare".', 'Li segni fatti o li sposti a oggi, domani o un altro giorno.'],
    c: mP('Se un lavoro di un giorno passato non è segnato fatto, l\'app non sa se l\'hai fatto o no. Lo mette nella riga degli avvisi, nel gruppo <b>Lavori in sospeso</b>.')
      + mPassi('Tocca la riga degli avvisi sotto il calendario.', 'Su un lavoro in sospeso tocca ' + mT('Sistema') + ': si apre <b>Rimasti indietro</b>.', 'Per ogni lavoro: segnalo fatto, oppure <b>Sposta a</b> Oggi, Domani o Altro giorno.')
      + mInfo('Anche i promemoria passati e non fatti finiscono qui.'), vedi: ['avv-cosa'] },
  { id: 'lav-elimina', t: 'Eliminare un lavoro', breve: ['Apri il lavoro e <b>tieni premuto</b> Elimina.', 'Un tocco solo non elimina: ti dice di tenere premuto.', 'Per 5 secondi c\'è Annulla.'],
    c: mPassi('Apri il lavoro toccando la sua carta.', '<b>Tieni premuto</b> il tasto Elimina (il cestino) finché non si riempie.', 'Il lavoro sparisce; in basso compare ' + mT('Annulla') + ' per 5 secondi.')
      + mInfo('Se al lavoro era legato un acconto, l\'acconto non si perde: torna a coprire il lavoro più vecchio ancora da pagare.') + mAtt('Eliminare un lavoro fatto cambia quanto ti deve il cliente e i conti del mese.'),
    vedi: ['conf-annulla'] },
] });

capitolo({ id: 'tempo', n: 6, gruppo: 'Tutti i giorni', t: 'Tempo e ore', sotto: 'Il cronometro e le ore lavorate',
  ic: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', art: [
  { id: 'tempo-crono', t: 'Contare le ore col cronometro', parole: 'inizia cronometro ore', breve: ['Sulla carta del lavoro tocca ▶ Inizia.', 'Il tempo corre anche ad app chiusa.', 'Fatto ferma il tempo e chiude il lavoro.'],
    c: mPassi('Arrivato dal cliente, sulla carta del lavoro tocca ' + mT('▶ Inizia') + '.', 'Il tempo corre: un pallino sul tasto Calendario ti ricorda che c\'è un cronometro acceso. Puoi chiudere l\'app, il tempo continua.', 'Finito il lavoro, tocca ' + mT('Fatto') + ': il cronometro si ferma e le ore vengono segnate sul lavoro.')
      + mVoce('inizio da Rossi', 'lo stesso, a voce') + mVoce('ho finito da Rossi')
      + mH('Ore e minuti') + mP('Le ore si leggono sempre in ore e minuti, per esempio <b>6 h 45 min</b>. Nel lavoro, in <b>Ore fatte</b>, ci sono due caselle: <b>ore</b> e <b>min</b>. Lì puoi correggerle a mano.')
      + mH('Arrotondare') + mP('Quando fermi il cronometro, le ore si arrotondano al più vicino. Di base al <b>quarto d\'ora</b>: 6 h 52 min diventano 6 h 45 min, 6 h 53 min diventano 7 h. Si cambia in Profilo → Personalizza → <b>Cronometro</b>: al minuto, a 5 minuti, al quarto d\'ora, alla mezz\'ora o all\'ora.')
      + mInfo('Le ore vere servono nei Conti, per sapere quanto guadagni all\'ora.'), vedi: ['tempo-stacco', 'conti-ore'] },
  { id: 'tempo-stacco', t: 'Pausa, stacco e fine', breve: ['Pausa: il tempo si ferma e riprende dopo.', 'Stacco (dito premuto): finisci per oggi, il lavoro continua.', 'Fatto: lavoro finito.'],
    c: mTab(['Vuoi…', 'Fai', 'Succede'], ['fermarti un attimo (pranzo)', 'tocca ⏸ sulla carta, o di\' "pausa pranzo"', 'il tempo si ferma; ▶ o "riprendo" lo fa ripartire'], ['finire per oggi, ma il lavoro non è finito', 'tieni premuto il tasto del tempo (stacco), o di\' "oggi dalla Bianchi 6 ore, domani continuo"', 'le ore di oggi restano segnate; il lavoro continua il prossimo giorno di lavoro'], ['chiudere il lavoro', 'tocca Fatto, o di\' "ho finito da Rossi"', 'tempo fermo, ore segnate, lavoro fatto'])
      + mInfo('Per i cantieri di più giorni, ogni giornata viene segnata a parte: nei Conti le ore contano nel giorno in cui le hai fatte.'),
    vedi: ['lav-giorni'] },
  { id: 'tempo-voce', t: 'Ore dette a voce', breve: ['Se non hai usato il cronometro, dillo a fine giornata.', '"ho lavorato 8 ore da Rossi".', 'Le ore vanno sul lavoro di quel cliente.'],
    c: mVoce('oggi dalla Bianchi 6 ore, domani continuo', '6 ore segnate oggi; il lavoro resta da finire') + mVoce('ho lavorato 8 ore da Rossi', '8 ore sul lavoro di Rossi')
      + mInfo('Vale anche per i giorni prima: "ieri ho fatto 8 ore da Rossi", "l\'altro ieri…" o "lunedì…" (il lunedì appena passato) segna le ore su quel giorno. Se non dici il cliente e quel giorno avevi più lavori, l\'app ti chiede su quale segnarle. Se Rossi quel giorno non aveva lavori, ci sposta il suo prossimo lavoro (con Annulla per rimetterlo).'),
    vedi: ['tempo-crono'] },
  { id: 'tempo-dimenticato', t: 'Il cronometro dimenticato acceso', breve: ['Se il tempo resta acceso troppo, l\'app te lo chiede.', 'Scegli a che ora avevi finito.', 'Dopo 9 ore arriva anche una notifica.'],
    c: mP('Capita di dimenticare il cronometro acceso e accorgersene la sera. Quando riapri l\'app, se il tempo è acceso da troppo, in cima compare l\'avviso <b>cronometro ancora acceso</b> con ' + mT('Sistema') + ': scegli a che ora avevi finito davvero, e le ore vengono segnate giuste.')
      + mInfo('Con le notifiche accese, dopo 9 ore arriva "Il tempo da … corre ancora. Hai finito?", con i tasti Ferma ora e Continua.'),
    vedi: ['not-momenti'] },
] });

capitolo({ id: 'promemoria', n: 7, gruppo: 'Tutti i giorni', t: 'Promemoria e note', sotto: 'Ricordarsi le cose, appunti',
  ic: '<path d="M16 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V8z"/><path d="M16 3v5h5M7 13h10M7 17h6"/>', art: [
  { id: 'promo-giorno', t: 'I promemoria con un giorno', parole: 'ricordami ricordare', breve: ['"Ricordami venerdì di chiamare il Belvedere".', 'Compare come carta-nota in cima a quel giorno.', 'Con un\'ora, arriva anche una notifica a quell\'ora.'],
    c: mVoce('ricordami venerdì di chiamare il Belvedere per il bilancio') + mVoce('ricordami che domenica devo chiamare il Belvedere')
      + mP('Il promemoria compare nel calendario quel giorno, in cima, con la cornice colorata e senza prezzo: così non lo confondi con un lavoro.')
      + mInfo('Se dici anche l\'ora ("alle 15 chiama Mancini") e le notifiche sono accese, alle 15 arriva la notifica.') + mP('"La Mancini vuole un preventivo" diventa un promemoria; "fammi il preventivo per la Mancini" un preventivo.'),
    vedi: ['promo-fatto', 'not-momenti'] },
  { id: 'promo-note', t: 'Le note veloci', breve: ['Il tasto Note sotto il calendario.', 'Appunti per un cliente o per un giorno.', 'Si scrivono o si dicono.'],
    c: mPassi('Tocca ' + mT('Note') + ' sotto il calendario: vedi le tue note.', 'Per una nuova: ' + mT('Nuovo') + ' → <b>Nota</b>, oppure dalla pagina delle note.', 'Scegli se è per un cliente, per un lavoro o per un giorno, e scrivi.')
      + mP('Una nota con un giorno diventa un promemoria nel calendario; una nota su un cliente va nella sua scheda.'), vedi: ['promo-cliente'] },
  { id: 'promo-cliente', t: 'Note su un cliente', breve: ['Codici, cani, chiavi, preferenze: tutto nella scheda.', 'A voce: "nota cliente Romano: …".', 'Le vedi ogni volta che apri il cliente.'],
    c: mVoce('nota cliente Romano: il cancello si apre col codice 1234, attenzione al cane') + mP('La nota va nella scheda del cliente, nella parte delle note, e la ritrovi ogni volta che lo apri. Puoi anche scriverla dalla scheda: Modifica cliente → Note.'),
    vedi: ['cli-scheda'] },
  { id: 'promo-fatto', t: 'Segnare fatto un promemoria', breve: ['Tocca il cerchio sulla sua carta.', 'Sparisce dalle cose da fare.', 'Se resta indietro, finisce tra i lavori rimasti indietro.'],
    c: mP('Ogni promemoria ha un cerchio a destra: toccalo quando hai fatto la cosa. Se un promemoria di un giorno passato non è segnato, finisce tra i ' + mL('lav-indietro', 'lavori rimasti indietro') + ', dove lo segni o lo sposti.')
      + mInfo('Dalla notifica di un promemoria con l\'ora puoi toccare direttamente Fatto.'), vedi: ['lav-indietro'] },
] });
