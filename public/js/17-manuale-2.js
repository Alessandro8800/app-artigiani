// Guida completa · capitoli 8-13 (5/12)

capitolo({ id: 'clienti', n: 8, gruppo: 'Tutti i giorni', t: 'Clienti', sotto: 'Elenco, rubrica, scheda del cliente',
  ic: ICONE['persone'], art: [
  { id: 'cli-elenco', t: 'L\'elenco dei clienti', breve: ['In cima: quanto ti devono in tutto.', 'Poi chi ti deve soldi, dal ritardo più grave.', 'Sotto, gli altri clienti.'],
    c: mP('La pagina ' + mT('Clienti') + ' si apre con <b>Ti devono</b>: la somma di tutto quello che i clienti ti devono, divisa per tipo di cliente.')
      + mElenco('Sotto trovi <b>chi ti deve soldi</b>: per ognuno quanto e da quanti giorni. Il colore dice quanto è in ritardo (arancione: messaggio; rosso: telefonata).', 'Accanto a ognuno c\'è un <b>cerchio</b>: toccalo quando ti ha pagato tutto.', 'Più in basso, <b>Altri clienti</b>: quelli che non ti devono niente.')
      + mH('Cercare') + mP('Usa la casella <b>Cerca per cliente o lavoro…</b>: puoi scrivere un pezzo del nome o del lavoro.')
      + mH('In alto a destra') + mTab(['Icona', 'Cosa fa'], ['la rubrica', 'apre l\'elenco di tutti i clienti dalla A alla Z, con la ricerca'], ['il +', 'crea un nuovo cliente: nome, indirizzo, telefono, tipo, colore e note (i lavori si aggiungono dopo)'])
      + mH('Chiamare un cliente al volo') + mP('<b>Tieni premuto</b> sul nome di un cliente: si apre il menu rapido con ' + mT('Chiama') + ', ' + mT('WhatsApp') + ', ' + mT('Portami lì') + ', ' + mT('Apri la scheda') + ' e ' + mT('Nuovo lavoro') + '. Un tocco normale apre la scheda come sempre.'),
    vedi: ['pag-quando', 'sol-colori', 'cli-scheda', 'inizio-gesti'] },
  { id: 'cli-rubrica', t: 'Prendere i clienti dalla rubrica', parole: 'contatti importare telefono', breve: ['Su Android: scegli i contatti, nome e numero si scrivono da soli.', 'Da Impostazioni → Per iniziare, o alla fine della guida.', 'Togli con la X chi non è un cliente.'],
    c: mPassi('Apri ' + mT('Impostazioni') + ' → <b>Per iniziare</b> → ' + mT('Apri') + ' (o "Metti i tuoi clienti" alla fine della guida).', 'Tocca <b>Prendi dalla rubrica</b>: si apre la rubrica del telefono.', 'Scegli i contatti che sono clienti e conferma.', 'Li vedi in elenco: tocca la <b>X</b> accanto a parenti e amici presi per sbaglio.', 'Chi non è in rubrica: scrivi il nome e tocca ' + mT('Aggiungi') + '.')
      + mInfo('L\'app prova a indovinare il tipo dal nome: "Condominio…" diventa Condominio, "srl" o "snc" diventa Azienda.') + mInfo('Se la rubrica si apre ma non arriva nessun contatto: apri <b>Contatti</b>, scegli i clienti, <b>Condividi</b> → <b>Lavori</b>. Oppure ' + mT('Importa da file contatti') + ' con un file .vcf.') + mAtt('La scelta dalla rubrica funziona su Android con Chrome. Su iPhone i clienti si aggiungono a mano o a voce.'),
    vedi: ['pag-prima', 'cli-tipi'] },
  { id: 'cli-nuovo', t: 'Aggiungere un cliente a mano', parole: 'nuovo cliente aggiungere creare', breve: ['In Clienti tocca l\'omino col + in alto a destra.', 'Nome, indirizzo, telefono, tipo, colore, note.', 'Salva: si apre la sua scheda.'],
    c: mPassi('Vai in <b>Clienti</b> e tocca l\'omino col <b>+</b> in alto a destra: si apre <b>Nuovo cliente</b>.', 'Scrivi il <b>nome</b>; se vuoi anche indirizzo e telefono (col + ne aggiungi un altro).', 'Scegli il <b>tipo</b> (Privato, Condominio, Azienda), il <b>colore</b> e scrivi le <b>note</b>.', 'Torna indietro: il cliente si salva da solo e si apre la sua scheda. Da lì, col +, gli segni il primo lavoro.')
      + mInfo('Modifica cliente (la matita nella sua scheda) ha le stesse caselle, più <b>Nei preventivi</b>. Orario e "si ripete" sono del lavoro: si scelgono in Nuovo lavoro.')
      + mAtt('Se esiste già un cliente con quel nome, l\'app lo dice e non lo crea due volte.'),
    vedi: ['cli-scheda', 'cli-rubrica'] },
  { id: 'cli-scheda', t: 'La scheda del cliente', breve: ['Tocca un cliente per aprire la sua scheda.', 'Quanto ti deve, i lavori, i pagamenti, le note.', 'Da qui: pagato, sollecito, nuovo lavoro, modifica.'],
    c: mH('Cosa c\'è') + mTab(['Parte', 'Cosa mostra'], ['In alto', '+ (nuovo lavoro per questo cliente), matita (modifica cliente)'], ['Sotto il nome', 'indirizzo, e ogni numero di telefono con la cornetta (chiama) e il simbolo di WhatsApp (scrivi)'], ['Ti deve', 'quanto ti deve; i tasti ' + mT('Pagato tutto') + ' e ' + mT('Pagato in parte') + '; se è in ritardo, un tasto: ' + mT('Manda il 1° messaggio') + ' o il 2° (arancione) o ' + mT('Chiama') + ' (rosso)'], ['Lavori', 'i suoi lavori; quelli da pagare in evidenza, con quanto ha già dato'], ['Pagamenti', 'ogni pagamento ricevuto, con cosa ha coperto; tocca un pagamento per correggerlo'], ['Costi e guadagno', 'quanto hai speso per lui e quanto ti è rimasto'], ['Note', 'le cose da ricordare su di lui'])
      + mH('Eliminare un cliente') + mP('In fondo alla scheda <b>tieni premuto</b> Elimina cliente: spariscono anche i suoi lavori e pagamenti. Per qualche secondo c\'è ' + mT('Annulla') + '.') + mAtt('Eliminare un cliente toglie i suoi soldi dai conti.'),
    vedi: ['pag-correggi', 'cli-nome', 'sol-whatsapp'] },
  { id: 'cli-tipi', t: 'Tipi di cliente e colori', breve: ['Privato, Condominio, Azienda (e altri, se li aggiungi).', 'Ogni tipo ha il suo colore.', 'Ogni cliente può avere un colore suo.'],
    c: mP('Il tipo serve a dividere i conti ("Ti devono" e i Conti mostrano le parti per tipo) e a dare un colore ai puntini nel calendario. I tipi pronti sono <b>Privato</b>, <b>Condominio</b> e <b>Azienda</b>.')
      + mPassi('I tipi si cambiano in Profilo → <b>Tipi di cliente</b> (anche con il loro colore).', 'Il colore di un singolo cliente si sceglie quando lo crei o in Modifica cliente → Colore del cliente.'),
    vedi: ['cal-puntini', 'cli-condomini'] },
  { id: 'cli-condomini', t: 'Condomini: pagamenti a giugno e dicembre', parole: 'semestrale condominio', breve: ['I condomini di solito pagano due volte l\'anno.', 'L\'app conta il ritardo da giugno e da dicembre.', 'I mesi si possono cambiare per ogni condominio.'],
    c: mP('Un condominio non paga ogni lavoro subito: di solito salda a fine semestre. Per questo, se il cliente è di tipo <b>Condominio</b>, l\'app considera i suoi pagamenti a <b>giugno e dicembre</b>, e non lo segna in ritardo prima.')
      + mPassi('Crea il cliente scegliendo il tipo <b>Condominio</b>: paga a giugno e dicembre da solo.', 'Se paga in altri mesi o a ogni lavoro: quando lo crei da <b>Nuovo lavoro</b>, in Altre opzioni → <b>Paga ogni</b>, scegli i mesi giusti o spegni l\'opzione.') + mInfo('Nel calendario un segno rosso indica il giorno in cui un condominio che non ha pagato diventa da sollecitare.'),
    vedi: ['sol-colori'] },
  { id: 'cli-nome', t: 'Cambiare il nome di un cliente', breve: ['Scheda del cliente → matita → Nome.', 'Il nome cambia ovunque: lavori, pagamenti, preventivi, note.', 'Non si può dare il nome di un altro cliente.'],
    c: mPassi('Apri la scheda del cliente e tocca la <b>matita</b> (Modifica cliente).', 'Cambia il nome e salva.') + mP('Il nuovo nome viene messo su tutti i suoi lavori, pagamenti, preventivi e note.')
      + mAtt('Se esiste già un cliente con quel nome, l\'app dice "Hai già un cliente con questo nome": due clienti non si possono unire cambiando nome.') + mInfo('A voce l\'app riconosce lo stesso cliente scritto in modi diversi ("Rossi Mario", "Mario Rossi", "la signora Pinzan" = "sig.ra Pinzan").'),
    vedi: ['pb-doppio'] },
] });

capitolo({ id: 'pagamenti', n: 9, gruppo: 'I soldi', t: 'Pagamenti e chi ti deve', sotto: 'Incassi, acconti, correzioni',
  ic: ICONE['pagamento'], art: [
  { id: 'pag-quando', t: 'Quando un cliente ti paga', parole: 'pagato incasso soldi', breve: ['Tre modi: <b>a voce</b>, dal cerchio in <b>Clienti</b>, da <b>Nuovo</b>.', 'Se non dici per quale lavoro, copre prima il più vecchio.', 'Ogni pagamento si può correggere o togliere.'],
    c: mH('Modo 1 · A voce') + mPassi('Tocca ' + mT('Parla') + ' e di\': "Rossi mi ha pagato 100 euro".', 'Il pagamento è segnato subito: in basso leggi "Rossi Mario: 100 € pagati", con ' + mT('Annulla') + '.', 'Copre prima il lavoro più vecchio da pagare (o quello che hai detto).') + mP('Se il cliente non ti deve niente, o la cifra è molto più alta di quanto deve, il pagamento aspetta in ' + mT('Conferme') + ': lì scegli <b>Per quale lavoro?</b> e confermi.')
      + mVoce('la De Luca mi ha pagato', 'senza cifra: tutto quello che deve') + mVoce('Romano mi ha pagato il taglio prato in contanti, 250', 'la nota "in contanti" resta sul pagamento')
      + mH('Modo 2 · Dalla pagina Clienti') + mP('Accanto a chi ti deve soldi c\'è un <b>cerchio</b>: toccalo e il cliente risulta pagato <b>per tutto</b>. Ha pagato solo una parte? Apri la scheda → ' + mT('Pagato in parte') + '.')
      + mH('Modo 3 · Da Nuovo') + mP(mT('Nuovo') + ' → <b>Pagamento</b>: scegli il cliente dall\'elenco e scrivi quanto ti ha dato. (Se nessuno ti deve soldi, la voce è grigia.)')
      + mInfo('Ogni soldo ricevuto va segnato, anche in contanti: è così che l\'app sa chi ti deve ancora.'),
    faq: [['Perché è ancora arancione dopo che ha pagato?', 'Perché deve ancora qualcosa su altri lavori: nella scheda vedi quali.']], vedi: ['pag-parte', 'pag-calcolo', 'pag-correggi'] },
  { id: 'pag-parte', t: 'Pagato in parte e acconti', parole: 'acconto anticipo parte', breve: ['Pagato in parte: una cifra minore del totale.', 'Acconto: soldi dati prima di fare il lavoro.', 'L\'acconto resta messo da parte per quel lavoro.'],
    c: mH('Pagato in parte') + mPassi('Apri la scheda del cliente.', 'Tocca ' + mT('Pagato in parte') + ', scrivi la cifra.', 'In <b>Per quale lavoro?</b> scegli il lavoro, o lascia Dal più vecchio.', 'Tocca ' + mT('Segna pagato') + '.')
      + mAtt('Non si può segnare più di quanto ti deve: l\'app scrive "È più di quanto deve".')
      + mH('Acconto') + mVoce('la Fabbri mi ha dato un acconto di 100') + mP('Se il cliente ha un solo lavoro da fare, l\'acconto va subito su quello. Se ne ha di più, va in Conferme: scegli per quale lavoro (ti mostra solo quelli ancora da fare). L\'acconto resta legato a quel lavoro e lo vedi sulla sua carta nella scheda. Quando il lavoro sarà fatto, il cliente ti dovrà il prezzo meno l\'acconto.')
      + mInfo('Se l\'acconto è più alto del prezzo del lavoro, la parte in più copre gli altri lavori. Se il lavoro viene eliminato, l\'acconto torna a coprire il lavoro più vecchio da pagare.'),
    vedi: ['conf-lavoro', 'pag-calcolo'] },
  { id: 'pag-calcolo', t: 'Come si calcola quanto ti deve', breve: ['Prezzi dei lavori fatti, meno quello che ha pagato.', 'I lavori da fare non contano (tranne gli acconti).', 'Il ritardo conta dal lavoro più vecchio non pagato.'],
    c: mTab(['Conta', 'Non conta'], ['lavori segnati Fatto, con il loro prezzo', 'lavori ancora da fare'], ['debiti segnati all\'inizio (da prima dell\'app)', 'promemoria'], ['meno i pagamenti ricevuti', 'gli acconti messi da parte per lavori da fare'])
      + mH('Quale lavoro viene pagato prima') + mTab(['Se…', 'Il pagamento…'], ['scegli un lavoro', 'va su quel lavoro'], ['la cifra è uguale al prezzo di un lavoro da pagare', 'va su quel lavoro, da solo'], ['non dici niente', 'copre prima il lavoro più vecchio, poi il successivo'], ['è un acconto per un lavoro da fare', 'resta messo da parte per quel lavoro'])
      + mP('Il <b>ritardo</b> sono i giorni passati dal lavoro più vecchio ancora da pagare. Per i condomini conta dal mese di pagamento (giugno o dicembre).'),
    vedi: ['sol-colori', 'cli-condomini'] },
  { id: 'pag-correggi', t: 'Correggere o togliere un pagamento', parole: 'sbagliato errore modificare eliminare', breve: ['Scheda del cliente → Pagamenti → tocca il pagamento.', 'Cambi cifra, giorno, nota, lavoro → Salva.', 'Per toglierlo: tieni premuto Elimina. C\'è sempre Annulla.'],
    c: mPassi('Apri la scheda del cliente.', 'Nella parte <b>Pagamenti</b> tocca il pagamento sbagliato (se non lo vedi, tocca Mostra altri).', 'Si apre il foglio <b>Pagamento</b>: cambia <b>Quanto</b>, <b>Giorno</b>, <b>Nota</b> o <b>Per quale lavoro</b>.', 'Tocca ' + mT('Salva') + '. Compare "Pagamento corretto" con Annulla.')
      + mH('Toglierlo del tutto') + mP('Nello stesso foglio <b>tieni premuto</b> Elimina: il pagamento sparisce e il cliente torna a doverti quella cifra. Per qualche secondo c\'è ' + mT('Annulla') + '.')
      + mOk('Esempio: Ferrari ti deve 1.070 €. Per sbaglio segni 15.000 €: ora risulta "ha dato 13.930 € in più". Correggi a 150: ti deve 920 €. Tutto torna.'),
    vedi: ['pag-piu', 'conf-annulla'] },
  { id: 'pag-piu', t: 'Chi ti ha dato soldi in più', breve: ['Se un cliente paga più di quanto deve, la differenza resta.', 'Nella scheda vedi "ha dato X € in più".', 'Coprirà i prossimi lavori.'],
    c: mP('Capita che un cliente paghi in anticipo, o arrotondi. La differenza non si perde: nella sua scheda compare <b>ha dato X € in più</b>, e coprirà da sola i prossimi lavori fatti.')
      + mInfo('Se la cifra più alta è un errore, correggila: ' + mL('pag-correggi', 'Correggere o togliere un pagamento') + '.'), vedi: ['conf-cifre'] },
  { id: 'pag-prima', t: 'Debiti di prima dell\'app', parole: 'inizio vecchi debiti', breve: ['Chi ti doveva soldi prima di usare l\'app.', 'Si segnano in Impostazioni → Per iniziare.', 'Contano come un lavoro già fatto.'],
    c: mPassi('Apri ' + mT('Impostazioni') + ' → <b>Per iniziare</b> → ' + mT('Apri') + '.', 'Al passo 1 prendi i clienti (dalla rubrica o scritti), poi ' + mT('Avanti') + '.', 'Al passo 2, <b>Da incassare</b>, accendi l’interruttore accanto a chi deve ancora pagarti e scrivi quanto.', 'In "da quanto" scegli Da poco, 1–3 mesi o Più di 3 mesi: serve a capire chi è già in ritardo.', 'Poi ' + mT('Salva') + '.')
      + mInfo('Nei messaggi di sollecito questi debiti si chiamano "i lavori già svolti", non "da prima dell\'app".'), vedi: ['cli-rubrica'] },
  { id: 'pag-rifiutate', t: 'Cifre che l\'app non accetta', breve: ['Negative, zero, lettere, oltre un milione: rifiutate.', 'Nei prezzi si accetta "80", "80,50", "1.200".', 'Così un errore di battitura non rovina i conti.'],
    c: mTab(['Scrivi', 'Succede'], ['80 · 80,50 · 1.200 · 1.200,50', 'va bene'], ['-50', 'rifiutato: "Scrivi quanto ti ha dato"'], ['0 o vuoto', 'rifiutato'], ['lettere', 'rifiutato'], ['più di un milione', 'rifiutato']),
    vedi: ['conf-cifre'] },
] });

capitolo({ id: 'solleciti', n: 10, gruppo: 'I soldi', t: 'Solleciti', sotto: 'Quando e come chiedere i soldi',
  ic: ICONE['whatsapp'], art: [
  { id: 'sol-colori', t: 'Quando sollecitare: la scaletta', parole: 'ritardo soglia arancione rosso secondo', breve: ['Dopo 7 giorni: il 1° messaggio (arancione).', 'Dopo 14: il 2° messaggio, se il 1° è partito.', 'Dopo 21: telefona (rosso).'],
    c: mTab(['Giorni di ritardo', 'Colore', 'Cosa fare'], ['meno di 7', 'nessuno', 'niente, è presto'], ['più di 7', 'arancione', 'mandare il 1° messaggio, cortese'], ['più di 14', 'arancione', 'mandare il 2° messaggio, con una data per pagare (solo se il 1° è già partito)'], ['più di 21', 'rosso', 'telefonare'], ['5 giorni di lavoro dopo la chiamata', 'rosso', 'se non ha ancora pagato: l’ultimo avviso'])
      + mP('I giorni sono quelli passati dal lavoro più vecchio non pagato. L’app si ricorda quale messaggio hai già mandato a ogni cliente: dopo il 1° non ti disturba più fino al momento del 2°. Quando il cliente paga tutto, si riparte da capo.')
      + mInfo('I giorni si cambiano: ' + mL('sol-giorni', 'Cambiare i giorni di ritardo') + '.'), vedi: ['sol-whatsapp'] },
  { id: 'sol-messaggi', t: 'I messaggi pronti e la firma', breve: ['Tre messaggi col Lei: 1°, 2° e ultimo avviso.', 'Nome, cifra, lavoro e date si scrivono da soli.', 'Si cambiano in Profilo → Chi deve pagare.'],
    c: mP('L’app prepara il messaggio al posto tuo, scritto come un professionista. Nei testi, le parole tra graffe vengono sostituite:') + mTab(['Nel testo', 'Diventa'], ['{nome}', 'il nome del cliente'], ['{importo}', 'quanto ti deve'], ['{lavoro}', '"il lavoro di taglio siepe del 12 novembre", o "i lavori del 3 e del 10 dicembre"'], ['{scadenza}', 'una settimana da oggi, es. "venerdì 23 dicembre"'], ['{inviato}', 'il giorno in cui hai mandato il 1° messaggio'], ['{firma}', 'il tuo nome (se è vuoto, il nome dell’attività)'])
      + mVoce('Buongiorno {nome}, sono {firma}. La contatto per {lavoro}: le ricordo che il saldo di {importo} risulta ancora da pagare…', 'il 1° messaggio')
      + mPassi('Apri Profilo → <b>Chi deve pagare</b>.', 'Scrivi <b>il tuo nome</b> (es. "Marco Bianchi").', 'Se vuoi, cambia un testo: si salva da solo. «↺ Testo di base» rimette quello di partenza.', 'Tocca l’<b>occhio</b> accanto al messaggio per vederlo come arriva su WhatsApp, con un esempio.'),
    vedi: ['sol-whatsapp'] },
  { id: 'sol-whatsapp', t: 'Mandare il sollecito', parole: 'messaggio whatsapp chiamare sollecito ultimo avviso', breve: ['Un solo tasto, quello che l’app consiglia.', 'Manda il 1° / il 2° messaggio: WhatsApp col testo pronto.', 'Rosso: Chiama; poi, se non paga, l’ultimo avviso.'],
    c: mP('Per chi è in ritardo c’è <b>un solo tasto</b>, nel foglio degli <b>Avvisi</b> (gruppo "Non ti hanno pagato") e nella <b>scheda del cliente</b>.')
      + mTab(['Quando', 'Il tasto', 'Cosa fa'], ['dopo 7 giorni', mT('Manda il 1° messaggio'), 'apre WhatsApp sulla chat del cliente, con il messaggio già scritto: controlli e invii'], ['dopo 14 giorni', mT('Manda il 2° messaggio'), 'come sopra, col messaggio più fermo'], ['dopo 21 giorni (con il numero)', mT('Chiama'), 'apre il telefono con il numero già composto'], ['5 giorni di lavoro dopo Chiama, se non ha pagato', mT('Manda l’ultimo avviso'), 'il messaggio formale. L’app non sa se il cliente ha risposto: sa che hai toccato Chiama, e conta solo i giorni in cui lavori'])
      + mInfo('Toccando il tasto, l’app segna che il messaggio è partito (la scheda dice "1° messaggio mandato il…"). Vuoi fare l’altra cosa? Nella scheda, accanto al numero, ci sono sempre la cornetta e il simbolo di WhatsApp.')
      + mAtt('Il prefisso +39 viene aggiunto da solo, una volta sola. Se il cliente ha più numeri, si usa il primo. Senza numero, WhatsApp si apre e scegli tu a chi mandarlo.'), vedi: ['sol-messaggi', 'inizio-gesti'] },
  { id: 'sol-giorni', t: 'Cambiare i giorni di ritardo', breve: ['Profilo → Chi deve pagare.', '1° messaggio, 2° messaggio e telefonata, con − e +.', 'Si sceglie anche nella guida della prima volta.'],
    c: mPassi('Apri Profilo → <b>Chi deve pagare</b> (o "Chi ti deve soldi" nella guida).', 'Con − e + scegli dopo quanti giorni il 1° messaggio, il 2° e la telefonata.') + mInfo('Ogni passo viene dopo quello prima, e il massimo è 180 giorni.'),
    vedi: ['sol-colori'] },
] });

capitolo({ id: 'conti', n: 11, gruppo: 'I soldi', t: 'Conti', sotto: 'Quanto guadagni davvero',
  ic: ICONE['conti'], art: [
  { id: 'conti-periodo', t: 'Mese e anno', breve: ['In alto a destra scegli Mese o Anno.', 'Con le frecce vai avanti e indietro.', 'Nel grafico tocca una barra per andare a quel mese.'],
    c: mPassi('Apri ' + mT('Conti') + ' dalla barra in basso.', 'In alto scegli <b>Mese</b> o <b>Anno</b>.', 'Con le frecce ‹ › passi al periodo prima o dopo (non oltre quello di oggi).')
      + mP('Nel grafico <b>Guadagno, mese per mese</b> tocca una barra: la pagina passa a quel mese. La barra del mese in corso è a righe, perché il mese non è finito.')
      + mInfo('Il report di inizio mese (notifica) apre Conti direttamente sul mese appena finito.'), vedi: ['conti-numeri'] },
  { id: 'conti-numeri', t: 'Cosa vuol dire ogni numero', parole: 'guadagno incassare spese utile ricavi', breve: ['Il numero grande: quanto hai guadagnato, spese già tolte.', 'Nel mese in corso conta fino a oggi.', 'Sotto: chi ti deve soldi e quanto hai speso.'],
    c: mTab(['Numero', 'Cosa vuol dire'], ['Hai guadagnato (il numero grande)', 'lavori fatti − costi dei lavori − spese. Nel mese in corso: fino a oggi'], ['Lavori', 'la somma dei prezzi dei lavori segnati Fatto'], ['Da incassare', 'quanto ti devono oggi, in tutto. Toccalo per andare ai Clienti'], ['Spese', 'le spese dell\'attività del periodo. Toccalo per vederle'], ['Lavori fatti, ore, ogni ora', 'quanti lavori, quante ore e quanto guadagni in una tua ora (la <b>i</b> spiega il conto)'])
      + mInfo('Il guadagno toglie solo i costi che hai segnato: se un lavoro non ha costi, l\'app non ne inventa.')
      + mH('Le altre parti') + mElenco('<b>Tasse</b>: quanto mettere da parte, vedi ' + mL('conti-tasse', 'Le tasse') + '.', '<b>Guadagno, mese per mese</b>: il grafico.', '<b>Spese</b> e <b>Costi fissi</b>: le prime 3, poi Mostra altri (vedi ' + mL('spe-fissi', 'Costi fissi') + ').', '<b>Report avanzato</b>: vedi ' + mL('conti-report', 'Il report avanzato') + '.'),
    vedi: ['conti-traguardo', 'conti-tasse', 'pb-conti'] },
  { id: 'conti-traguardo', t: 'Il traguardo del mese e il riquadro d\'oro', parole: 'obiettivo record medaglia oro', breve: ['Nel mese in corso una barra ti dice quanto manca.', 'Il mese da battere è lo stesso dell\'anno scorso.', 'Quando lo superi il riquadro diventa d\'oro.'],
    c: mP('Sotto il numero grande, nel mese in corso, c\'è la barra: <b>"Ti mancano 1.302 € per fare come novembre"</b>.')
      + mTab(['Il mese da battere', 'Quando'], ['lo stesso mese dell\'anno scorso', 'se quel mese avevi lavorato (il lavoro va a stagioni)'], ['il mese prima', 'se l\'anno scorso quel mese non c\'era lavoro'])
      + mH('Quando lo superi') + mP('Il riquadro diventa <b>d\'oro</b>, con la medaglia, e il telefono vibra una volta. Il traguardo dopo è il tuo <b>mese migliore</b> degli ultimi 12. Superato anche quello: <b>Nuovo record!</b>')
      + mH('Un mese finito') + mP('Nessun confronto scritto: lo dice il grafico. Solo se è una bella notizia compare una riga: "Il tuo mese migliore dell\'anno" o "Sopra la tua media".'),
    vedi: ['conti-numeri'] },
  { id: 'conti-tasse', t: 'Le tasse', parole: 'tasse forfettario ordinario regime scalino irpef 85000 inps inail contributi', breve: ['In Conti vedi circa quante tasse ti toccano quest’anno.', 'Il regime lo scegli in Profilo → La tua attività.', 'È una stima per darti una direzione: il conto vero lo fa il commercialista.'],
    c: mP('In ' + mT('Conti') + ' la riga <b>Tasse</b> ti dice circa quanto mettere da parte quest’anno, per i soldi arrivati fin qui,, cioè circa quale parte di quello che incassi va in tasse (nell’ordinario anche lo <b>scalino</b> in cui sei).')
      + mH('Il regime') + mPassi('Apri il ' + mT('Profilo') + ' → <b>La tua attività</b>.', 'Sotto i tuoi dati, in <b>Regime</b>, scegli Forfettario o Ordinario.', 'Forfettario: scegli anche se hai la partita IVA da meno di 5 anni (tasse al 5%) o da più (15%).')
      + mInfo('<b>Forfettario</b>: il 5% o il 15% sul 67% di quello che incassi. <b>Ordinario</b>: gli scalini del 23, 33 e 43% su quello che incassi meno le spese. Finché non scegli, l’app fa tutti e due i conti e tiene la cifra più alta.')
      + mH('INPS, INAIL e contributi') + mP('Non sono nel conto delle tasse. Se li paghi, mettili tra le <b>spese</b> o i <b>costi fissi</b>: così entrano nel guadagno come tutte le altre spese.')
      + mH('Il tetto del forfettario') + mP('Se nell’anno ti avvicini a <b>85.000 €</b> incassati, la riga te lo dice: sopra quella cifra si esce dal forfettario. Parlane col commercialista.') + mP('Nel ' + mT('Report avanzato') + ' trovi anche <b>di ogni 100 € che incassi</b>, quanti sono tuoi e quanti vanno in tasse.')
      + mAtt('È solo un aiuto per non spendere soldi che serviranno: non sostituisce il commercialista.'), vedi: ['conti-numeri', 'spe-fissi'] },
  { id: 'conti-ore', t: 'Ore e guadagno all\'ora', breve: ['Le ore vengono dal cronometro, da "Ore fatte" o da inizio e fine del lavoro.', 'Un lavoro senza ore non conta nell\'euro all\'ora.', 'Dopo "Fatto" l\'app ti chiede quanto ci hai messo.'],
    c: mTab(['Numero', 'Da dove viene'], ['Ore di lavoro', 'prima il cronometro; poi le <b>Ore fatte</b> scritte da te; poi la fine meno l\'inizio, se li hai messi nell\'<b>Orario</b>'], ['Ogni ora', 'il guadagno dei lavori con le ore, diviso per le loro ore'])
      + mP('Se un lavoro fatto non ha le ore, non conta nell\'euro all\'ora: sotto i numeri l\'app ti dice quanti sono. Dopo <b>Fatto</b> ti chiede <b>Quanto ci hai messo?</b>: tocca <b>Metti le ore</b>.')
      + mP('Se il cronometro va e non avevi messo inizio e fine, li mette lui.')
      + mInfo('Per avere numeri veri usa il cronometro: ' + mL('tempo-crono', 'Contare le ore col cronometro') + '.'), vedi: ['tempo-crono', 'conti-report'] },
  { id: 'conti-report', t: 'Il report avanzato', parole: 'report analisi clienti migliori rendono preventivi inverno anno record', breve: ['In fondo a Conti: Report avanzato ›. Si apre dopo 10 lavori fatti con il prezzo.', 'In cima: com’è andato il mese e al massimo 2 cose da fare.', 'Poi 6 tappe, ognuna con una frase; i grafici sotto Vedi i numeri.'],
    c: mPassi('In ' + mT('Conti') + ' scorri in fondo e tocca <b>Report avanzato ›</b>.', 'Il mese è quello che guardi nei Conti: per un altro mese, cambialo lì.', 'Leggi la frase in cima; per i dettagli tocca <b>Vedi i numeri</b> sotto una tappa.')
      + mTab(['Parte', 'Cosa ti dice'], ['In cima', 'se stai andando bene rispetto a un tuo mese normale, e le 2 cose più urgenti da fare (con Vedi ›)'], ['Di ogni 100 € che fai', 'quanto va in spese dei lavori, dell’attività, costi fissi e tasse, e quanto resta a te'], ['Dove guadagni', 'quanto ti rende un’ora di lavoro, per tipo di lavoro e per cliente, rispetto alla tua tariffa'], ['Dove spendi', 'le 2 voci più alte delle spese dei lavori, dell’attività e dei costi fissi, rispetto al mese prima'], ['Su cosa puntare', 'cosa fare di più e dove alzare il prezzo'], ['Da tenere d’occhio', 'i soldi fermi per fascia (quanti clienti e quanti euro) e i 3 clienti che ti fanno aspettare di più'], ['Il tuo anno', 'numeri, record e curiosità dell’anno (2027, 2028…), con le frecce per gli anni prima. Si apre dopo un anno di app'])
      + mInfo('Le frasi le sceglie l’app dai tuoi numeri, senza internet. Un consiglio compare solo con abbastanza dati: per esempio su un lavoro fatto almeno 3 volte con le ore. La linea tratteggiata nei grafici all’ora è la tua tariffa, presa dal listino dei preventivi.'),
    vedi: ['conti-ore', 'prev-stati'] },
] });

capitolo({ id: 'spese', n: 12, gruppo: 'I soldi', t: 'Spese e costi', sotto: 'Attività, lavori, costi fissi',
  ic: ICONE['spesa'], art: [
  { id: 'spe-attivita', t: 'Spese dell\'attività', parole: 'carburante gasolio benzina spesa categoria', breve: ['Le spese generali: carburante, attrezzi, telefono…', 'A voce: "speso 60 euro di gasolio".', 'O da Nuovo → Spesa → Dell\'attività.'],
    c: mVoce('speso 120 euro di benzina') + mVoce('speso 60 euro di gasolio e 25 di filo per decespugliatore', 'due spese')
      + mH('A mano') + mPassi(mT('Nuovo') + ' → <b>Spesa</b>, in alto tocca <b>Dell\'attività</b>.', 'Tocca la categoria (Carburante, Attrezzi nuovi, Telefono…), scrivi il nome (es. tosaerba nuovo) e quanto.', 'Salva: la ritrovi in Conti, nelle spese del periodo.')
      + mInfo('Una spesa dell\'attività conta una volta sola, nel suo giorno. Quelle che si ripetono (assicurazione, telefono, abbonamenti) vanno nei ' + mL('spe-fissi', 'Costi fissi') + '.')
      + mInfo('Le categorie sono tue: in Profilo → <b>Categorie spese dell\'attività</b> ne aggiungi quante vuoi, le rinomini o le togli. Toccando una spesa in Conti la correggi; per toglierla tieni premuto Elimina.'),
    vedi: ['spe-fissi', 'spe-lavoro', 'spe-dove'] },
  { id: 'spe-lavoro', t: 'Spese di un lavoro', parole: 'materiale concime costo lavoro terra noleggio', breve: ['Il materiale comprato per un lavoro.', 'Va nei Costi del lavoro: così sai quanto ti è rimasto.', 'A voce: "ho comprato concime per Villa Verdi, 40 euro".'],
    c: mVoce('ho comprato concime per Villa Verdi, 40 euro') + mVoce('per il lavoro di Villa Verdi sull\'impianto di irrigazione ho comprato tubi per 40 euro', 'lavoro già scelto')
      + mP('Va subito sui costi del lavoro di quel cliente più vicino a oggi (o di quello che hai detto); il messaggio in basso dice quale, con ' + mT('Annulla') + '.')
      + mH('A mano') + mPassi(mT('Nuovo') + ' → <b>Spesa</b>, in alto tocca <b>Di un lavoro</b>.', 'Tocca il lavoro (prima quelli di oggi e dei giorni vicini), scrivi cos\'è (o tocca Terra, Concime…) e quanto. Per più spese sullo stesso lavoro tocca + Aggiungi un’altra spesa.', 'Salva: va nei Costi di quel lavoro.') + mP('Dal lavoro aperto, in <b>Costi</b>, c\'è anche ' + mT('+ Aggiungi un costo') + '.')
      + mInfo('Le spese dei lavori non hanno categorie: scrivi solo cos\'è (terra, noleggio, smaltimento…). Nei Conti contano quando il lavoro è fatto.'), vedi: ['spe-lavoratore', 'spe-dove'] },
  { id: 'spe-lavoratore', t: 'Il collaboratore', breve: ['Per chi ti aiuta su un lavoro e lo paghi tu.', 'Si sceglie nel lavoro, in Con chi?.', 'Ore × euro all’ora: va nei costi di quel lavoro.'],
    c: mPassi('Prima mettilo in Profilo → <b>Chi lavora con te</b>, col suo costo all’ora.', 'Nel lavoro, in <b>Con chi?</b> (sotto l’orario), tocca il suo nome: va bene anche prima di mettere l’orario.', 'In <b>Costi</b> compare da solo. Quando le ore del lavoro ci sono (inizio e fine, o il cronometro) diventa un costo: ore × il suo costo all’ora. Senza ore, niente costo.', 'Se ha lavorato meno di te, tocca il suo nome nei Costi e scrivi le sue ore: 2 = due ore, 2,30 = due ore e mezza. Il costo all’ora lì non si cambia.')
      + mInfo('Se poi nel Profilo cambi il suo costo all’ora, i lavori già fatti restano col costo di allora: il nuovo vale per i lavori che scegli da lì in poi. Lo stesso per stipendio e tasse di un dipendente: i mesi già pagati non cambiano.')
      + mInfo('Collaboratori e dipendenti si trovano e si cambiano in Profilo → <b>Chi lavora con te</b>. Un collaboratore nuovo parte da 30 € all’ora.')
      + mInfo('I <b>dipendenti</b> non sono un costo del lavoro (li paghi a mese): si scelgono anche loro in <b>Con chi?</b>, e hanno un angolino bianco. Nomi e costi delle persone si cambiano solo in Profilo → Chi lavora con te.'),
    vedi: ['spe-lavoro'] },
  { id: 'spe-dove', t: 'Dove spendi', parole: 'spese categorie barra conti dove spendo', breve: ['In Conti, sotto il grafico: Spese dei lavori, Spese dell\'attività, Costi fissi.', 'Ognuna ha il suo colore: bianco, grigio, grigio scuro.', 'Tocca una riga per vedere le categorie e ogni spesa.'],
    c: mPassi('Apri ' + mT('Conti') + ': sotto il grafico c\'è <b>Spese di …</b> col totale, e tre righe.', '<b>Spese dei lavori</b>: ogni costo messo sui lavori fatti (le prime 3, poi Mostra altri). Toccandone uno si apre il lavoro.', '<b>Spese dell\'attività</b>: le categorie dalla più cara, ognuna col suo totale. Tocca una categoria per vedere ogni spesa.', '<b>Costi fissi</b>: le categorie dei costi fissi. Dentro una categoria trovi i costi fissi (toccandoli li cambi) e quelli già pagati nel periodo.')
      + mInfo('La casella <b>Spese</b> in alto è la somma delle tre. La barra coi tre colori, per vedere dove spendi di più, è nel <b>Report avanzato</b>, in “Di ogni 100 € che fai”. Le categorie si cambiano in Profilo → <b>Lavori e spese</b>.'), vedi: ['spe-attivita', 'spe-lavoro', 'spe-fissi'] },
  { id: 'spe-fissi', t: 'Costi fissi', parole: 'assicurazione commercialista ricorrente scadenza', breve: ['Le spese che tornano: assicurazione, commercialista…', 'Ogni mese, ogni 3 mesi o ogni anno.', 'Prima della scadenza compare un avviso.'],
    c: mVoce('ogni mese pago 45 euro di assicurazione del furgone') + mVoce('ogni anno pago 300 euro di commercialista')
      + mH('A mano') + mPassi('In ' + mT('Conti') + ' → <b>Costi fissi</b> → aggiungi.', 'Si può fare anche da Spesa → Costo fisso. Tocca la categoria (le scegli in Profilo → Lavori e spese → Costi fissi), scrivi il nome e l\'importo, poi quando si paga: Ogni mese, Ogni 3 mesi o Personalizzato (da 1 mese a 1 anno), e la prossima scadenza.', 'Salva.')
      + mH('Alla scadenza') + mP('Qualche giorno prima (3 se lo paghi ogni mese, 7 ogni 3 mesi, 15 ogni anno), nella riga degli avvisi compare <b>Costi fissi</b>: "Tra N giorni · 45 €". Tocca ' + mT('Pagata') + ': diventa una spesa e la scadenza passa alla volta dopo. Oppure ' + mT('Sposta') + ' per cambiare la data.')
      + mInfo('Con le notifiche accese, la mattina della scadenza te lo ricorda anche "La tua giornata".')
      + mH('Lo stipendio dei dipendenti') + mP('Se in Profilo → <b>Chi lavora con te</b> hai un dipendente con stipendio, tasse e contributi e giorno di paga, il suo stipendio compare da solo tra i costi fissi. Il giorno prima compare l\'avviso <b>Paga Marco</b> (o il giorno stesso, se hai tolto «Avvisami il giorno prima»): tocca ' + mT('Pagato') + ' e stipendio più tasse vanno tra le spese del mese.')
      + mInfo('Lo stipendio si cambia in Profilo → Chi lavora con te, non nei costi fissi. Nei Conti, «ogni ora» conta solo le tue ore (stipendi e collaboratori sono già tolti).'), vedi: ['avv-cosa'] },
] });

capitolo({ id: 'preventivi', n: 13, gruppo: 'I soldi', t: 'Preventivi', sotto: 'Con i tuoi prezzi, in un minuto',
  ic: ICONE['preventivo'], art: [
  { id: 'prev-prezzi', t: 'I tuoi prezzi (il questionario)', parole: 'listino prezzi questionario', breve: ['Prima del primo preventivo, l\'app ti chiede i prezzi.', 'Prezzo all\'ora, minimo, viaggio e i lavori che fai di più.', 'Più è completo, più i preventivi sono giusti.'],
    c: mH('Prima: i dati per il preventivo') + mP('Un preventivo deve avere i tuoi dati. Se mancano, l\'app li chiede: nome, partita IVA, telefono, indirizzo e l\'IVA da usare.')
      + mH('Poi: i prezzi') + mPassi('Nella pagina Preventivi tocca ' + mT('Imposta i prezzi') + ' (poi diventa una piccola icona).', 'Rispondi: quanto chiedi all\'ora, il minimo per un intervento, il costo del viaggio.', 'Scegli i lavori che fai di più (tra i 12 più comuni, quelli del tuo profilo, o "Un lavoro che non c\'è").', 'Per ogni lavoro: il prezzo e come lo conti (a lavoro, al metro, all\'ora…).', 'Aggiungi, se vuoi, quanto in più per i lavori difficili, le voci extra e le tue regole.', 'Alla fine l\'app ti mostra 3 preventivi di prova calcolati con i tuoi prezzi: controlla che tornino.')
      + mInfo('Quando correggi a mano una voce stimata, l\'app ti propone di metterla nel listino: la prossima volta è già giusta.'),
    vedi: ['prev-voce', 'imp-attivita'] },
  { id: 'prev-voce', t: 'Fare un preventivo a voce', breve: ['Nella pagina Preventivi tocca Parla e descrivi il lavoro.', 'L\'app scrive le voci con i tuoi prezzi.', 'Può farti una domanda (per esempio i metri).'],
    c: mPassi('Apri ' + mT('Preventivi') + ' e tocca ' + mT('Parla') + ' (o di\' "fammi il preventivo…" da qualunque pagina).', 'Descrivi il lavoro e per chi.', 'Se manca un dato importante (es. quanti metri), l\'app ti fa <b>una</b> domanda.', 'Arriva la bozza: voci, quantità, prezzi e totale.')
      + mVoce('fammi il preventivo per Villa Verdi: taglio della siepe di lauro e potatura di tre ulivi') + mVoce('prepara un preventivo per Ferrari, abbattimento di un pino di 15 metri vicino alla casa')
      + mTab(['Etichetta sulla voce', 'Vuol dire'], ['Dal tuo listino', 'prezzo preso dai tuoi prezzi'], ['Stima · controlla', 'prezzo stimato: controllalo prima di mandare']),
    vedi: ['prev-voci', 'parla-prev'] },
  { id: 'prev-voci', t: 'Controllare e correggere le voci', breve: ['Prima di mandare, controlla ogni voce.', 'Tocca Modifica per cambiare descrizione, quantità, prezzi.', 'Un preventivo modificato torna Bozza.'],
    c: mPassi('Apri il preventivo e tocca ' + mT('Modifica') + '.', 'Cambia le voci: descrizione, quantità, prezzo; togli o aggiungi.', 'Salva. Il totale si ricalcola da solo, con l\'IVA scelta.') + mAtt('Se il preventivo era già "Mandato" e lo modifichi, torna <b>Bozza</b>: va rimandato.'),
    vedi: ['prev-stati'] },
  { id: 'prev-pdf', t: 'Scaricare il PDF', parole: 'pdf stampa scarica', breve: ['Tocca Scarica PDF: il file va nei Download.', 'Ha i tuoi dati, le voci, il totale, le condizioni.', 'C\'è anche l\'icona per stampare.'],
    c: mPassi('Apri il preventivo.', 'Tocca ' + mT('Scarica PDF') + ' (o ' + mT('Salva e scarica PDF') + ' da una bozza nuova).', 'Il file arriva nei <b>Download</b> del telefono, pronto da mandare o stampare.')
      + mP('Nel PDF: i tuoi dati in cima, il cliente, le voci, imponibile, IVA e totale, e le condizioni (validità dell\'offerta, tempi, pagamento).') + mInfo('La prima volta serve internet: l\'app scarica lo strumento che crea il PDF.'),
    vedi: ['prev-whatsapp', 'pb-pdf'] },
  { id: 'prev-whatsapp', t: 'Mandarlo su WhatsApp', breve: ['Tocca WhatsApp sul preventivo.', 'Si apre la chat del cliente con il riepilogo.', 'Il preventivo diventa "Mandato".'],
    c: mPassi('Apri il preventivo e tocca ' + mT('WhatsApp') + '.', 'Si apre WhatsApp (sulla chat del cliente, se c\'è il suo numero) con il riepilogo del preventivo.', 'Invia. Se vuoi mandare anche il file, allega il PDF scaricato.') + mInfo('Dopo l\'invio il preventivo è segnato <b>Mandato</b>. Se dopo 7 giorni non c\'è risposta, lo trovi nel report di inizio mese.'),
    vedi: ['prev-stati', 'prev-pdf'] },
  { id: 'prev-stati', t: 'Bozza, Mandato, Accettato, Rifiutato', parole: 'stato accettato rifiutato risposta', breve: ['Bozza: preparato, non ancora mandato.', 'Mandato: uscito dal telefono (WhatsApp o stampa).', 'Quando il cliente risponde, tocca Accettato o Rifiutato.'],
    c: mTab(['Etichetta', 'Vuol dire'], ['Bozza', 'preparato ma non ancora mandato'], ['Mandato', 'mandato su WhatsApp o stampato'], ['Accettato', 'il cliente ha detto sì'], ['Rifiutato', 'il cliente ha detto no'])
      + mP('Sotto un preventivo mandato compare <b>"Il cliente ha risposto?"</b> con ' + mT('Accettato') + ' e ' + mT('Rifiutato') + '. Ti sei sbagliato? Tocca l’etichetta per togliere la risposta.')
      + mInfo('Le risposte servono al ' + mL('conti-report', 'report avanzato') + ': ti dice quanti preventivi diventano lavori e quali aspettano da più di 2 settimane.')
      + mP('Se modifichi un preventivo mandato, torna Bozza. Per toglierne uno, ' + mT('Elimina') + '.'), vedi: ['prev-numeri', 'conti-report'] },
  { id: 'prev-numeri', t: 'Numerazione e IVA', breve: ['I numeri sono per anno: 2026/001, 2026/002…', 'Ogni anno si riparte da 001.', 'L\'IVA si sceglie nei dati dell\'attività.'],
    c: mP('Ogni preventivo prende il numero successivo dell\'anno: <b>2026/001</b>, <b>2026/002</b>… Dal primo gennaio si riparte da 001.')
      + mH('IVA') + mP('Nel Profilo → <b>Il nome della tua attività</b> scegli l\'IVA da usare: Nessuna (regime forfettario), 4%, 10% o 22% (anche più d\'una). Nel preventivo vedi imponibile, IVA e totale.'),
    vedi: ['imp-attivita'] },
] });
