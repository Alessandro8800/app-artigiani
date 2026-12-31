// 09d-avvisi-home.js — Avvisi in cima alla prima pagina e "Fatto" su un lavoro senza prezzo.

// Avvisi in cima alla prima pagina: copia dei dati e note da sistemare
// ======== AVVISI IN HOME (lavori indietro) ========
function disegnaAvvisiHome() {
  // Primo accesso: visibile finché non c'è nessun cliente o finché l'utente non lo chiude con la X
  const vuota = (!clientiConosciuti().length && !inizioChiuso && GUIDA.vista)   // (5/12) prima c'è la guida
    ? `<div class="banner"><span><strong>Inizia da qui</strong><small>Prendi i clienti dalla rubrica e segna i pagamenti da ricevere.</small></span><button type="button" class="salva" id="b-inizio">Inizia</button><button type="button" class="banner-x" id="b-inizio-x" aria-label="Chiudi, lo ritrovi in Impostazioni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">${ICONE['chiudi']}</svg></button></div>` : '';
  // (12/12, scelta A in prove/copia.html) Il promemoria della copia, in cima a Oggi: sparisce appena l'hai fatta
  // (18/12) con la X si rimanda di una settimana (la copia resta in Impostazioni › Copia dei dati)
  let copiaRimandata = ''; try { copiaRimandata = localStorage.getItem('copia-rimandata') || ''; } catch (e) {}
  const rimandataDaPoco = copiaRimandata && (OGGI - daIso(copiaRimandata)) / 86400000 < GIORNI_COPIA;
  const dc = GUIDA.vista && !rimandataDaPoco ? copiaDaFare() : null;
  const copiaHtml = dc ? `<div class="banner banner-copia"><span><strong>Salva una copia dei tuoi dati</strong><small>${dc.giorni == null ? 'Non l’hai ancora mai fatta' : `L’ultima è di ${dc.giorni} giorni fa`}. Se perdi il telefono, con la copia riprendi tutto.</small></span><button type="button" class="salva" id="b-copia">Manda a me su WhatsApp</button><button type="button" class="banner-x" id="b-copia-x" aria-label="Chiudi, te lo ricordo tra una settimana"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">${ICONE['chiudi']}</svg></button></div>` : '';
  // Telefono nuovo (app vuota, mai fatta una copia qui): come rimettere i dati
  let rimettiChiuso = false; try { rimettiChiuso = localStorage.getItem('rimetti-chiuso') === '1'; } catch (e) {}
  const nuovoTel = GUIDA.vista && !rimettiChiuso && !ultimaCopia && !lavori.some(l => !l.iniziale && !l.memo)
    ? `<div class="banner"><span><strong>Hai già usato l’app su un altro telefono?</strong><small>Rimetti i tuoi dati dalla copia che hai su WhatsApp.</small></span><button type="button" class="salva" id="b-rimetti">Come fare</button><button type="button" class="banner-x" id="b-rimetti-x" aria-label="Chiudi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">${ICONE['chiudi']}</svg></button></div>` : '';
  const demoHtml = false   // (5/12) "Carica demo" tolto dalla home: c'è la guida (resta in Impostazioni › Copia dei dati)
    ? `<div class="banner"><span><strong>Nessun dato</strong><small>Carica i dati di prova per esplorare l'app con 264 lavori di esempio.</small></span><button type="button" class="salva" id="b-demo">Carica i dati di prova</button></div>`
    : '';
  $('avvisi-home').innerHTML = htmlCronometro() + nuovoTel + copiaHtml + vuota + demoHtml;
  collegaCronometro();
  // pallino arancione su "Calendario" nella barra in basso: c'è un lavoro col tempo che scorre
  document.querySelector('.barra button')?.classList.toggle('crono-acceso', !!cronometro && !cronometro.chiedi);
  aggiornaAvvisi();   // anche il cronometro dimenticato conta negli Avvisi
  if ($('b-inizio')) $('b-inizio').onclick = apriInizio;
  if ($('b-inizio-x')) $('b-inizio-x').onclick = () => {
    inizioChiuso = true; dbSalva(); disegnaAvvisiHome();
    avvisa('Lo ritrovi in Impostazioni › Per iniziare');
  };
  if ($('b-demo')) $('b-demo').onclick = caricaDatiDemo;
  if ($('b-copia')) $('b-copia').onclick = mandaCopia;
  if ($('b-copia-x')) $('b-copia-x').onclick = () => {
    try { localStorage.setItem('copia-rimandata', iso(OGGI)); } catch (e) {}
    disegnaAvvisiHome();
    avvisa('Te lo ricordo tra una settimana. La copia è anche in Impostazioni › Copia dei dati');
  };
  if ($('b-rimetti')) $('b-rimetti').onclick = rimettiCopia;
  if ($('b-rimetti-x')) $('b-rimetti-x').onclick = () => { try { localStorage.setItem('rimetti-chiuso', '1'); } catch (e) {} disegnaAvvisiHome(); };
}

function spostaLavoro(l, nuovaData) {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (1/1) prova finita: sale il foglio, e non dice "spostato" di una cosa non salvata
  const d = Math.round((daIso(nuovaData) - daIso(l.data)) / 86400000);
  lavoroAggiorna(l, { data: nuovaData });
  if (l.date) lavoroAggiorna(l, { date: l.date.map(g => { const x = daIso(g); x.setDate(x.getDate() + d); return iso(x); }) });
  tutto();
  avvisa(`${l.nome}: spostato a ${nomeGiorno(nuovaData).toLowerCase()}`);
}

function prossimoLavorativo(da) { const d = daIso(da); do d.setDate(d.getDate() + 1); while (!lavorativo(d)); return iso(d); }
let riprogramma = null;   // il giorno in cui si stanno spostando i lavori (null = nessuno)

// ======== Fatto su un lavoro senza prezzo: prima chiede quanto ========
let fattoInAttesa = null;
function chiediPrezzo(carta) {
  const l = lavoroDaId(carta.dataset.id);
  fattoInAttesa = carta;
  $('pp-chi').textContent = `${l.nome} · ${l.cosa || 'Lavoro'}. Senza prezzo non risulta da pagare.`;
  // (24/12, il titolare) Quanto è durato: aiuta a decidere il prezzo. Col cronometro ancora acceso, le ore fino a adesso.
  const c = cronometroDi(l), ore = c ? arrotondaOre((l.cronoOre || 0) + oreCronometro(c)) : oreDelLavoro(l), dur = durataInBreve(l, ore);
  $('pp-durata').hidden = !dur;
  $('pp-durata').innerHTML = dur ? `Durata <b>${dur.split(' · ')[0]}</b>${dur.includes(' · ') ? '<small> · ' + dur.split(' · ').slice(1).join(' · ') + '</small>' : ''}` : '';
  $('pp-importo').value = '';
  $('prezzo-pop').hidden = false;
  const r = creaRotella($('rot-pp')); r.reset(); r.disegna();
  tastoPrezzoFatto();
}
// (19/12) Il tasto dice la cifra che stai segnando: "Segna fatto · 80 €"
function tastoPrezzoFatto() {
  const p = leggiImporto($('pp-importo').value);
  $('pp-salva').textContent = p ? `Segna fatto · ${euro(p)}` : 'Segna fatto';
}
$('pp-importo').addEventListener('change', tastoPrezzoFatto);
$('rot-pp').addEventListener('input', () => setTimeout(tastoPrezzoFatto, 0));
$('rot-pp').addEventListener('pointerup', () => setTimeout(tastoPrezzoFatto, 400));
$('rot-pp').addEventListener('scroll', () => { clearTimeout(tastoPrezzoFatto._t); tastoPrezzoFatto._t = setTimeout(tastoPrezzoFatto, 150); }, true);
$('pp-salva').onclick = () => {
  const p = leggiImporto($('pp-importo').value);
  if (!p) return;
  lavoroDaId(fattoInAttesa.dataset.id).prezzo = p;
  $('prezzo-pop').hidden = true; segnaFatto(fattoInAttesa, true);
};
$('pp-senza').onclick = () => { $('prezzo-pop').hidden = true; segnaFatto(fattoInAttesa, true); };
