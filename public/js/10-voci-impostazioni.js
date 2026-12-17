// 10-voci-impostazioni.js — Elenchi modificabili e tutte le voci delle Impostazioni (GRUPPI_IMP).

// (16/12) Chi lavora con te: una persona alla volta aperta, le altre chiuse in una riga (nome + tipo e cifra)
let persAperta = null;
function riassuntoPersona(d) {
  if (eDipendente(d)) return 'Dipendente' + (d.stipendio ? ` · ${euro(d.stipendio)} al mese` : '');
  return 'Collaboratore' + (d.tariffa ? ` · ${euro(d.tariffa)} all’ora` : '');
}

// ======== ELENCO DI PAROLE (17/12 sera, prova prove/profilo-tutto) ========
// Ogni riga si scrive direttamente (si salva uscendo); a destra la × per togliere (con Annulla) o perché non si può.
// Con stelle: l'elenco è diviso in "Subito a vista" (massimo 3, la stella) e "Gli altri, dietro ···".
// stelle() = l'elenco dei nomi a vista (vuoto = i primi 3). sinistra(v, i) = un tasto piccolo al posto della stella.
function paroleModificabili(el, { elenco, stelle, segnaposto, rinomina, puoiTogliere, sinistra, onAggiungi, maxVoci, nota = '', azioni = {} }) {
  const S = stelle ? stelle() : null;
  const aVista = S ? (S.filter(v => elenco.includes(v)).slice(0, 3).length ? S.filter(v => elenco.includes(v)).slice(0, 3) : elenco.slice(0, 3)) : null;
  const riga = v => {
    const i = elenco.indexOf(v), m = puoiTogliere(v, i);
    return pParola('parole', i, sicuro(v), S ? pStella('stella', i, aVista.includes(v), sicuro(v)) : (sinistra ? sinistra(v, i) : ''),
      m === true ? pTogli('togli', i, sicuro(v)) : m ? `<span class="usato">${sicuro(m)}</span>` : '');
  };
  const altri = S ? elenco.filter(v => !aVista.includes(v)) : [];
  el.innerHTML = '<div class="p-pagina">'
    + (S ? pGruppo(`Subito a vista · ${aVista.length} di 3`, aVista.map(riga).join('')) + (altri.length ? pGruppo('Gli altri, dietro ···', altri.map(riga).join('')) : '')
      : pGruppo('', elenco.map(riga).join('')))
    + (maxVoci && elenco.length >= maxVoci ? '' : pNuovaParola('parole', segnaposto)) + (nota ? pNota(nota) : '') + '</div>';
  pAttiva(el, {
    ...azioni,
    stella: i => {
      const v = elenco[+i], L = S; if (v == null) return;
      if (!L.filter(x => elenco.includes(x)).length) L.splice(0, L.length, ...aVista);   // prima volta: le 3 di adesso diventano scelte
      const k = L.indexOf(v);
      if (k >= 0) L.splice(k, 1);
      else if (L.filter(x => elenco.includes(x)).length >= 3) return avvisa('A vista ne stanno 3: togline uno prima');
      else L.push(v);
      disegnaImpostazioni();
    },
    togli: i => {
      i = +i; const tolto = elenco[i]; if (tolto == null || puoiTogliere(tolto, i) !== true) return;
      elenco.splice(i, 1); disegnaImpostazioni();
      avvisa(`Tolto: ${tolto}`, { etichetta: 'Annulla', fai: () => { elenco.splice(i, 0, tolto); disegnaImpostazioni(); } });
    },
    rinomina: (k, i, nuovo, inp) => {
      const vecchio = elenco[i]; if (vecchio == null || nuovo === vecchio) return;
      if (!nuovo || elenco.some((v, j) => j !== i && normalizza(v) === normalizza(nuovo))) { inp.value = vecchio; return avvisa(nuovo ? 'Questo nome c\'è già' : 'Scrivi un nome'); }
      elenco[i] = nuovo; rinomina(vecchio, nuovo); disegnaImpostazioni();
    },
    nuova: (k, v, inp) => {
      if (elenco.some(x => normalizza(x) === normalizza(v))) { inp.value = ''; return avvisa('C\'è già'); }
      elenco.push(maiuscola(v)); if (onAggiungi) onAggiungi(maiuscola(v));
      disegnaImpostazioni();
      document.querySelector('#profilo-pagina [data-p-nuova]')?.focus();
    },
  });
}

// Riassunto dei giorni di lavoro: "Lun–Sab", "Lun–Ven", oppure l'elenco
function riassuntoGiorni() {
  const on = giorniLavoro.map((v, i) => v ? i : -1).filter(i => i >= 0);
  const corto = i => NOMI_GIORNI[i].slice(0, 3);
  const consecutivi = on.every((v, k) => k === 0 || v === on[k - 1] + 1);
  if (on.length === 7) return 'Tutti i giorni';
  return consecutivi && on.length > 2 ? `${corto(on[0])}–${corto(on[on.length - 1])}` : on.map(corto).join(', ');
}


// Le righe, divise in gruppi. Ogni riga: nome, valore attuale, e cosa c'è dentro quando si apre.
const _valida = {
  piva:  v => /^\d{11}$/.test(v || ''),
  tel:   v => ((v || '').replace(/\D/g, '').length >= 10),
  email: v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v || ''),
};
// (17/12 sera) Coi pezzi: campi senza scatola; niente ✓ accanto ai campi: se un dato è sbagliato, sotto c'è cosa fare
const VOCE_DATI_ATT = { id: 'dati-attivita', nome: 'Il nome della tua attività', valore: () => datiAttivita.nome || 'Da compilare', done: () => !!(datiAttivita.nome && _valida.piva(datiAttivita.piva) && _valida.tel(datiAttivita.telefono) && _valida.email(datiAttivita.email) && datiAttivita.indirizzo), corpo: el => {
  const A = datiAttivita, cifre = String(A.piva || '').replace(/\D/g, '').length;
  const campo = (nome, id, chiave, attr, sbagliato, aiuto) => pCampo(nome, `<input id="${id}" value="${sicuro(A[chiave])}" ${attr}>`, A[chiave] && sbagliato ? aiuto : '');
  el.innerHTML = '<div class="p-pagina">'
    + campo('Nome o ragione sociale', 'i-att-nome', 'nome', 'placeholder="Es. Mario Rossi Impianti"')
    + campo('Partita IVA', 'i-att-piva', 'piva', 'placeholder="Es. 01234567890" inputmode="numeric"', !_valida.piva(A.piva), `La partita IVA ha 11 cifre: ne hai scritte ${cifre}`)
    + campo('Telefono', 'i-att-tel', 'telefono', 'type="tel" placeholder="Es. 333 1234567"', !_valida.tel(A.telefono), 'Scrivi il numero intero, almeno 10 cifre')
    + campo('Email', 'i-att-email', 'email', 'type="email" placeholder="Es. mario@esempio.it"', !_valida.email(A.email), 'Scrivila così: nome@esempio.it')
    + campo('Indirizzo della sede', 'i-att-indirizzo', 'indirizzo', 'placeholder="Es. Via Roma 12, Conegliano"')
    + pDomanda('att-iva', 'IVA sui preventivi', 'Puoi sceglierne più d’una. "Nessuna" è per il regime forfettario. Se non sai quale, chiedi al commercialista.')
    + pSpunte('iva', [[0, 'Nessuna', 'regime forfettario'], [4, '4%'], [10, '10%'], [22, '22%']], ivaArray())
    + pNota('Nome, partita IVA, telefono ed email compaiono nei tuoi preventivi.') + '</div>';
  // Si scrive nei dati mentre scrivi; uscendo dalla casella si salva e compare l'aiuto se il dato è sbagliato
  [['i-att-nome', 'nome'], ['i-att-piva', 'piva'], ['i-att-tel', 'telefono'], ['i-att-email', 'email'], ['i-att-indirizzo', 'indirizzo']].forEach(([id, k]) => {
    $(id).oninput = e => { A[k] = e.target.value.trim(); };
    $(id).onchange = e => { A[k] = e.target.value.trim(); disegnaImpostazioni(); };
  });
  pAttiva(el, {
    scegli: (c, v) => {
      const k = +v; let arr = ivaArray();
      if (k === 0) arr = [0];
      else { arr = arr.filter(x => x !== 0); arr.includes(k) ? arr.splice(arr.indexOf(k), 1) : arr.push(k); if (!arr.length) arr = [0]; }
      A.iva = arr.sort((a, b) => a - b); A.ivaScelta = true;   // scelta fatta (anche "Nessuna"): serve per poter fare preventivi
      disegnaImpostazioni();
    },
  });
} };

const GRUPPI_IMP = [
  ['Come appare', [
    { id: 'tema', nome: 'Tema', valore: () => TEMI[tema], corpo: el => {
      el.innerHTML = '<div class="segmenti"></div>';
      segmenti(el.firstChild, TEMI, tema, k => {
        tema = k;
        if (k === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = k;
        coloreBarraTelefono();
        ricordaAspetto();
        disegnaImpostazioni();
      });
    } },
    { id: 'accento', nome: 'Colore dell\'app', valore: nomeAccento, corpo: el => {
      // (7/12) 5 colori pronti + il sesto cerchio "Altro" (arcobaleno) che apre la scelta dei colori del telefono
      const mio = accento === 'mio' && accentoMio;
      el.innerHTML = `<div class="accenti">${Object.entries(ACCENTI).map(([k, [n, h, sat]]) =>
        `<button type="button" class="${k === accento ? 'attivo' : ''}" data-k="${k}" style="--c:hsl(${h} ${sat}% 40%)"><i>${k === accento ? '✓' : ''}</i>${n}</button>`).join('')}
        <button type="button" class="accento-mio ${mio ? 'attivo' : ''}" data-k="mio" aria-label="Altro colore"${mio ? ` style="--c:hsl(${accentoMio[0]} ${accentoMio[1]}% ${accentoMio[2]}%)"` : ''}>${mio ? '<i>✓</i>' : `<i class="giro-colori">${minianello}</i>`}Altro</button></div>
        <p class="imp-testo">È il colore dei tasti e delle cose scelte. Tocca "Altro" per sceglierne uno tuo. I colori delle etichette dei clienti non cambiano.</p>`;
      el.querySelectorAll('.accenti button:not(.accento-mio)').forEach(b => { b.onclick = () => { accento = b.dataset.k; applicaAccento(); ricordaAspetto(); disegnaImpostazioni(); }; });
      // (7/12) "Altro" apre la stessa tavolozza delle etichette dei clienti (anello di barre + Salva)
      el.querySelector('.accento-mio').onclick = () => apriTavolozza(c => {
        accentoMio = accentoDaColore(c); accento = 'mio'; applicaAccento(); ricordaAspetto(); disegnaImpostazioni();
      });
    } },
    { id: 'testo', nome: 'Grandezza del testo', valore: () => TESTI[testo][0], corpo: el => {
      el.innerHTML = '<div class="segmenti"></div>';
      segmenti(el.firstChild, TESTI, testo, k => { testo = k; document.documentElement.style.fontSize = (TESTI[k][1] * 100) + '%'; ricordaAspetto(); disegnaImpostazioni(); });
    } },
    { id: 'calendario-vista', nome: 'Vista del calendario', valore: () => TEMPLATE_CAL[templateCalendario], corpo: el => {
      const tpl = Object.keys(TEMPLATE_CAL);
      let idx = tpl.indexOf(templateCalendario);
      const mp = mappaGiorni();
      const aa = meseVisto.getFullYear(), mm = meseVisto.getMonth();

      // ======== MINIATURE DEI CALENDARI (impostazioni) ========
      function miniMensile() {
        const quanti = new Date(aa, mm + 1, 0).getDate();
        const vuoti = (new Date(aa, mm, 1).getDay() + 6) % 7;
        const nome = maiuscola(new Intl.DateTimeFormat('it-IT', { month: 'long' }).format(meseVisto));
        let h = `<div class="mini-mens"><div class="mini-mens-testa">${nome}</div><div class="mini-mens-griglia">`;
        for (const g of ['L','M','M','G','V','S','D']) h += `<div class="mini-g-nome">${g}</div>`;
        for (let i = 0; i < vuoti; i++) h += '<div></div>';
        for (let n = 1; n <= quanti; n++) {
          const s = iso(new Date(aa, mm, n));
          const lavs = (mp[s]?.lavori || []).slice(0, 3);
          h += `<div class="mini-g${s === tra(0) ? ' oggi' : ''}"><span>${n}</span><div class="mini-pallini">${lavs.map(v => { const c = prendiExtra(v.l.nome).colore; return `<i${c ? ` style="background:${c}"` : ''}></i>`; }).join('')}</div></div>`;
        }
        return h + '</div></div>';
      }

      function miniPerSettimane() {
        const quanti = new Date(aa, mm + 1, 0).getDate();
        const vuoti = (new Date(aa, mm, 1).getDay() + 6) % 7;
        const days = Array(vuoti).fill(null).concat(Array.from({length: quanti}, (_, i) => i + 1));
        while (days.length % 7) days.push(null);
        const weeks = [];
        for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
        let h = '<div class="mini-sett">';
        for (const wk of weeks.slice(0, 5)) {
          h += '<div class="mini-sett-riga">';
          for (const n of wk) {
            if (!n) { h += '<div class="mini-sett-g"></div>'; continue; }
            const s = iso(new Date(aa, mm, n));
            const lavs = (mp[s]?.lavori || []).slice(0, 2);
            h += `<div class="mini-sett-g"><span>${n}</span>${lavs.map(v => { const c = prendiExtra(v.l.nome).colore; const bg = c ? `${c}40` : 'var(--foglia-chiara)'; const fg = c || 'var(--foglia)'; return `<div class="mini-sett-blocco" style="background:${bg};color:${fg}">${v.l.nome.slice(0,3)}</div>`; }).join('')}</div>`;
          }
          h += '</div>';
        }
        return h + '</div>';
      }

      function miniAgenda() {
        let h = '<div class="mini-agenda">';
        for (let i = 0; i < 7; i++) {
          const s = tra(i);
          const lavs = (mp[s]?.lavori || []);
          const dt = daIso(s);
          const gg = NOMI_GIORNI[(dt.getDay() + 6) % 7].slice(0, 3);
          h += `<div class="mini-agenda-riga">
            <div class="mini-agenda-data"><span>${gg}</span><b>${dt.getDate()}</b></div>
            <div class="mini-agenda-lavori">${lavs.slice(0, 2).map(v => { const c = prendiExtra(v.l.nome).colore || 'var(--foglia)'; return `<div class="mini-agenda-lavoro" style="border-color:${c}">${sicuro(v.l.nome)}</div>`; }).join('') || '<div style="font-size:8px;color:var(--testo-2)">Libero</div>'}</div>
          </div>`;
          if (h.split('mini-agenda-riga').length > 5) break;
        }
        return h + '</div>';
      }

      function miniAnno() {
        const anno = meseVisto.getFullYear();
        let h = '<div class="mini-anno-g">';
        for (let m2 = 0; m2 < 12; m2++) {
          const nm = new Intl.DateTimeFormat('it-IT', { month: 'short' }).format(new Date(anno, m2, 1)).slice(0,3);
          const qm = new Date(anno, m2 + 1, 0).getDate();
          const vm = (new Date(anno, m2, 1).getDay() + 6) % 7;
          h += `<div class="mini-anno-mese"><div class="mini-anno-nome">${nm}</div><div class="mini-anno-griglia">`;
          for (let i = 0; i < vm; i++) h += '<div class="mini-anno-cella"></div>';
          for (let n = 1; n <= qm; n++) {
            const s = iso(new Date(anno, m2, n));
            const cnt = (mp[s]?.lavori || []).length;
            const op = cnt === 0 ? 0.08 : Math.min(0.2 + cnt * 0.25, 1);
            h += `<div class="mini-anno-cella" style="background:var(--foglia);opacity:${op}"></div>`;
          }
          h += '</div></div>';
        }
        return h + '</div>';
      }

      function miniRotella() {
        let h = '<div class="mini-rot">';
        const mp = mappaGiorni();
        for (let i = -3; i <= 3; i++) {
          const s = tra(i);
          const dt = daIso(s);
          const gg = NOMI_GIORNI[(dt.getDay() + 6) % 7].slice(0, 2);
          const n = dt.getDate();
          const t = Math.min(Math.abs(i) / 3.5, 1);
          const sc = (1 - t * 0.32).toFixed(2);
          const op = (1 - t * 0.5).toFixed(2);
          h += `<div class="mini-rot-g${i === 0 ? ' scelto' : ''}" style="transform:scale(${sc});opacity:${op}"><span>${gg}</span><b>${n}</b></div>`;
        }
        return h + '</div>';
      }
      const builders = { mensile: miniMensile, 'per-settimane': miniPerSettimane, rotella: miniRotella, agenda: miniAgenda, anno: miniAnno };

      // ======== DISEGNO DELLO SCHERMO ========
      function render() {
        const id = tpl[idx];
        el.innerHTML = `<div class="cal-car">
          <div class="cal-car-anteprima">${builders[id]()}</div>
          <div class="cal-car-nav">
            <button type="button" class="cal-car-nav-btn" id="cc-prec" aria-label="Vista prima" ${idx === 0 ? 'disabled' : ''}>${iconaLinea('indietro')}</button>
            <div class="cal-car-dots">${tpl.map((_, i) => `<span class="${i === idx ? 'attivo' : ''}"></span>`).join('')}</div>
            <button type="button" class="cal-car-nav-btn" id="cc-succ" aria-label="Vista dopo" ${idx === tpl.length - 1 ? 'disabled' : ''}>${iconaLinea('avanti')}</button>
          </div>
          <div class="cal-car-nome">${TEMPLATE_CAL[id]}</div>
          <button type="button" class="cal-car-scegli${id === templateCalendario ? ' attivo' : ''}" id="cc-scegli">
            ${id === templateCalendario ? 'In uso' : 'Usa questo'}
          </button>
        </div>`;
        el.querySelector('#cc-prec').onclick = () => { if (idx > 0) { idx--; render(); } };
        el.querySelector('#cc-succ').onclick = () => { if (idx < tpl.length - 1) { idx++; render(); } };
        el.querySelector('#cc-scegli').onclick = () => { templateCalendario = id; tornaAnno = false; meseVisto = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1); tutto(); disegnaImpostazioni(); };
        // swipe
        const ap = el.querySelector('.cal-car-anteprima');
        let sx = null;
        ap.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        ap.addEventListener('touchend', e => {
          if (sx === null) return;
          const dx = e.changedTouches[0].clientX - sx;
          if (Math.abs(dx) > 40) { if (dx < 0 && idx < tpl.length - 1) idx++; else if (dx > 0 && idx > 0) idx--; render(); }
          sx = null;
        });
      }
      render();
    } },
    // (12/12) Meteo rifatto: spento di base, solo con la zona del Profilo, gelo e vento a scelta. Il credito a MET Norway sta qui
    { id: 'meteo', nome: 'Meteo', valore: () => !meteoAcceso ? 'Spento' : !zonaScelta ? 'Acceso · manca la tua zona' : `Acceso · ${zonaMeteo.nome}${meteoStato === 'non disponibile' ? ' · non risponde' : ''}`, corpo: el => {
      const inter = (id, acceso, titolo, sotto) => `<div class="notifica-testa"><span><strong>${titolo}</strong><small>${sotto}</small></span>
          <button type="button" class="interruttore${acceso ? ' acceso' : ''}" id="${id}" role="switch" aria-checked="${acceso}" aria-label="${titolo}"><i></i></button></div>`;
      el.innerHTML = inter('i-meteo-acceso', meteoAcceso, 'Mostra il tempo', 'Previsioni di MET Norway (istituto meteorologico norvegese) · <a href="https://creativecommons.org/licenses/by/4.0/deed.it" target="_blank" rel="noopener">CC BY 4.0</a>')
        + (!meteoAcceso ? '' : !zonaScelta
          ? `<p class="imp-testo">Per il meteo serve <b>la tua zona</b>: scrivi il paese dove lavori di solito.</p><div id="i-meteo-zona"></div>`
          : `<p class="imp-testo">Meteo di <b>${sicuro(zonaMeteo.nome)}</b> (si cambia in Profilo › La tua zona). Lo vedi nel titolo del giorno, sotto il calendario: toccalo per i prossimi 5 giorni.</p>
            ${meteoStato === 'non disponibile' ? '<p class="imp-testo">Adesso il servizio non risponde: riprovo tra qualche minuto.</p>' : ''}
            ${inter('i-meteo-gelo', meteoGelo, 'Avvisa anche col gelo', 'Mattina sotto zero')}
            ${inter('i-meteo-vento', meteoVento, 'Avvisa anche col vento forte', 'Oltre 30 km/h nelle ore di lavoro')}`);
      $('i-meteo-acceso').onclick = () => { meteoAcceso = !meteoAcceso; if (!meteoAcceso) meteoStrisciaAperta = false; tutto(); disegnaImpostazioni(); if (meteoAcceso) caricaMeteo(true); };
      if (!meteoAcceso) return;
      if (!zonaScelta) { GRUPPI_IMP.flatMap(g => g[1]).find(v => v.id === 'zona').corpo($('i-meteo-zona')); $('i-meteo-zona').querySelector('p.imp-testo')?.remove(); return; }   // (12/12) senza la spiegazione doppia
      $('i-meteo-gelo').onclick = () => { meteoGelo = !meteoGelo; tutto(); disegnaImpostazioni(); };
      $('i-meteo-vento').onclick = () => { meteoVento = !meteoVento; tutto(); disegnaImpostazioni(); };
    } },
  ]],
  ['Il lavoro', [
    // (17/12 sera) Coi pezzi: la spiegazione nella "i", il paese scelto sotto il campo, i paesi trovati come righe
    { id: 'zona', nome: 'La tua zona', valore: () => zonaScelta ? zonaMeteo.nome : 'Non ancora scelta', done: () => !!zonaScelta, corpo: el => {
      const nelProfilo = !!el.closest('#profilo-pagina');   // nel Meteo la domanda c'è già
      const dett = z => z.dettaglio ? ` · ${sicuro(z.dettaglio)}` : '';
      // Conferma per 20 secondi dopo la scelta; poi resta "Adesso: …"
      const appena = zonaConferma && Date.now() - zonaConferma.quando < 20000;
      const ora = appena ? `Fatto, ora è <b>${sicuro(zonaConferma.nome)}</b>${dett(zonaConferma)}` : zonaScelta ? `Adesso: <b>${sicuro(zonaMeteo.nome)}</b>${dett(zonaMeteo)}` : '';
      el.innerHTML = '<div class="p-pagina">'
        + (nelProfilo ? pDomanda('zona', 'Dove lavori di solito?', 'Il paese o la città. Serve per le vie (se dici "via Roma 12" senza paese, Maps la cerca qui), per gli indirizzi suggeriti e per il meteo.') : '')
        + pCampo('Il paese', '<input id="i-zona" placeholder="Scrivi il paese, es. Conegliano" autocomplete="off" autocapitalize="words" enterkeyhint="done">', ora)
        + '<div class="p-gruppo" id="i-zona-risultati" style="margin-top:8px" hidden></div>'
        + pTasto('Usa dove sono adesso', { tipo: 'bordo', icona: P_ICONA.posizione, attr: 'id="i-zona-gps"' }) + '</div>';
      const box = $('i-zona-risultati');
      let trovati = [], timer = null, giro = 0;
      const scegli = z => { impostaZona(z); disegnaCorrente(); };
      const mostra = html => { box.hidden = !html; box.innerHTML = html || ''; };
      // Ricerca mentre scrivi: dalla 3ª lettera, aspetta che smetti un attimo di scrivere
      $('i-zona').oninput = () => {
        clearTimeout(timer);
        const t = $('i-zona').value.trim();
        if (t.length < 3) { trovati = []; return mostra(''); }
        timer = setTimeout(async () => {
          const mio = ++giro;
          mostra(pNota('Cerco…'));
          try {
            let r = await cercaZonaRapida(t);
            if (!r.length) r = await cercaZona(t);          // riserva: l'altro servizio, con il nome intero
            if (mio !== giro) return;                       // nel frattempo hai scritto altro
            trovati = r;
            if (!r.length) return mostra(pNota('Non trovo questo paese. Scrivilo per intero (es. Conegliano) e controlla come è scritto.'));
            mostra(r.map((z, i) => pRigaDue({ nome: sicuro(z.nome), sotto: sicuro(z.dettaglio), attr: `data-i="${i}"` })).join(''));
            box.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => scegli(trovati[+b.dataset.i]); });
          } catch (e) { if (mio === giro) mostra(pNota('Serve internet per cercare il paese.')); }
        }, 300);
      };
      $('i-zona').onkeydown = e => { if (e.key === 'Enter' && trovati.length) scegli(trovati[0]); }; // Invio = il primo
      $('i-zona-gps').onclick = () => {
        if (!navigator.geolocation) return avvisa('Questo telefono non dà la posizione');
        const b = $('i-zona-gps');
        b.disabled = true; b.innerHTML = '<span class="zona-gira"></span> Cerco dove sei…';
        const ripristina = () => { b.disabled = false; b.innerHTML = P_ICONA.posizione + 'Usa dove sono adesso'; };
        navigator.geolocation.getCurrentPosition(async p => {
          try { scegli(await zonaDaPosizione(p.coords.latitude.toFixed(4), p.coords.longitude.toFixed(4))); }
          catch (e) { scegli({ nome: 'La tua zona', lat: p.coords.latitude, lon: p.coords.longitude }); }
        }, err => {
          ripristina();
          avvisa(err && err.code === 1 ? 'Permesso posizione negato: scrivi il paese' : 'Posizione non trovata: scrivi il paese');
        }, { timeout: 15000, maximumAge: 300000 });
      };
    } },
    // (17/12 sera, scelta del titolare) I 7 tastini Lun Mar Mer… (come la sveglia del telefono), se ne accendono quanti vuoi
    { id: 'giorni', nome: 'Giorni in cui lavoro', valore: riassuntoGiorni, done: () => true, corpo: el => {
      el.innerHTML = '<div class="p-pagina">' + pTasti('giorni', NOMI_GIORNI.map((n, i) => [i, n.slice(0, 3), n]), giorniLavoro.map((v, i) => v ? i : -1).filter(i => i >= 0))
        + pNota('I giorni spenti non te li propongo quando segni un lavoro. Dal calendario puoi sceglierli lo stesso.') + '</div>';
      pAttiva(el, { scegli: (k, v) => {
        const i = +v;
        if (giorniLavoro[i] && giorniLavoro.filter(Boolean).length === 1) return avvisa('Almeno un giorno deve restare acceso');
        giorniLavoro[i] = !giorniLavoro[i]; disegnaImpostazioni();
      } });
    } },
    // (16/12, scelta del titolare) Chi lavora con te: interruttore principale + persone a ore (collaboratori) o dipendenti.
    // Con "No" nell'app non compare niente di persone (niente "+ Personale" nei costi).
    // (17/12 sera) Le persone sono righe come nella rubrica (nome sopra, cosa fa sotto); ognuna apre la sua pagina (sottoPagina)
    { id: 'persone', nome: 'Chi lavora con te', valore: () => !lavoriConAltri() ? 'Da solo' : (n => n === 1 ? '1 persona' : n ? n + ' persone' : 'Nessuno ancora')(DIPENDENTI.length),
      sottoPagina: () => persAperta != null && DIPENDENTI[persAperta] ? { torna: 'Chi lavora con te', titolo: sicuro(DIPENDENTI[persAperta].nome) || 'Nuova persona', chiudi: () => {
        const d = DIPENDENTI[persAperta]; if (d && d.nuovo && !d.nome) DIPENDENTI.splice(persAperta, 1);   // nuova lasciata senza nome: sparisce
        persAperta = null; dbSalva();
      } } : null,
      corpo: el => {
      const si = lavoriConAltri(), k = persAperta, d = k != null ? DIPENDENTI[k] : null;
      if (si && d) {
        const dip = eDipendente(d);
        const euroCampo = (c, nome, unita) => pCampo(nome, `<span class="euro"><input data-c="${c}" inputmode="decimal" value="${d[c] != null ? String(d[c]).replace('.', ',') : ''}" placeholder="0" aria-label="${nome}"><em>${unita}</em></span>`);
        el.innerHTML = '<div class="p-pagina">'
          + pCampo('Nome', `<input id="pers-nome" value="${sicuro(d.nome)}" placeholder="Es. Marco" autocapitalize="words" autocomplete="off">`)
          + pDomanda('pers-tipo', 'Come lavora con te?', 'Il collaboratore lo paghi a ore: lo aggiungi nei Costi del lavoro. Il dipendente ha lo stipendio ogni mese: va da solo tra i costi fissi.')
          + pScelte('tipo', [['ore', 'Collaboratore', 'a ore'], ['dip', 'Dipendente', 'a mese']], dip ? 'dip' : 'ore')
          + (dip ? euroCampo('stipendio', 'Stipendio al mese', '€') + euroCampo('costoMese', 'Quanto ti costa al mese', '€, con tasse e contributi')
              + pNumero('paga', 'Giorno di paga', d.giornoPaga ? `${d.giornoPaga} del mese` : 'Da scegliere')
              + pNota('Il costo vero, con tasse e contributi, te lo dice il commercialista.')
            : euroCampo('tariffa', 'Costo all’ora', '€ all’ora'))
          + pTasto(`Togli ${sicuro(d.nome) || 'questa persona'}`, { tipo: 'elimina', attr: 'data-p-azione="togli"' }) + '</div>';
        $('pers-nome').onchange = e => {
          const n = maiuscola(e.target.value.trim().replace(/ +/g, ' '));
          if (n) { d.nome = n; delete d.nuovo; } else if (!d.nuovo) { e.target.value = d.nome; return avvisa('Scrivi un nome'); }
          disegnaImpostazioni();
        };
        el.querySelectorAll('input[data-c]').forEach(i => { i.onchange = () => {
          const v = leggiImporto(i.value); if (v > 0) d[i.dataset.c] = v; else if (!String(i.value).trim()) delete d[i.dataset.c];
          dbSalva();
        }; });
        pAttiva(el, {
          scegli: (c, v) => { d.tipo = v; disegnaImpostazioni(); },
          piu: (c, dd) => { const g = d.giornoPaga ? d.giornoPaga + dd : 10; if (g >= 1 && g <= 31) d.giornoPaga = g; disegnaImpostazioni(); },
          togli: () => {
            const via = DIPENDENTI.splice(k, 1)[0]; persAperta = null; disegnaImpostazioni(); window.scrollTo(0, 0);
            avvisa(`Tolto: ${via.nome || 'persona'}`, { etichetta: 'Annulla', fai: () => { DIPENDENTI.splice(k, 0, via); disegnaImpostazioni(); } });
          },
        });
        return;
      }
      el.innerHTML = '<div class="p-pagina">'
        + pRigaDue({ nome: 'Lavori con altre persone?', sotto: 'Collaboratori o dipendenti', apre: false, destra: pInterr('altri', si, 'Lavori con altre persone?') })
        + (!si ? pNota('Lavori da solo: nell’app non compare niente di persone. Puoi cambiarlo quando vuoi.')
          : pGruppo('Le persone', DIPENDENTI.map((p, i) => pRigaDue({ nome: sicuro(p.nome) || 'Senza nome', sotto: riassuntoPersona(p), attr: `data-p-azione="apri" data-v="${i}"` })).join('')
            + pAggiungi('Aggiungi una persona', 'aggiungi'), 'style="margin-top:24px"'))
        + '</div>';
      pAttiva(el, {
        interr: () => { conAltri = !si; disegnaImpostazioni(); },
        apri: i => { persAperta = +i; disegnaImpostazioni(); window.scrollTo(0, 0); },
        aggiungi: () => {
          DIPENDENTI.push({ nome: '', tipo: 'ore', tariffa: costoOrario, nuovo: true }); persAperta = DIPENDENTI.length - 1;
          disegnaImpostazioni(); window.scrollTo(0, 0); $('pers-nome')?.focus();
        },
      });
    } },
    { id: 'tipi', nome: 'Tipi di cliente', valore: () => `${TIPI.length} ${TIPI.length === 1 ? 'tipo' : 'tipi'}`, done: () => TIPI.length > 0, corpo: el => {
      // Migrazione v2: resetta i colori default se l'utente non li ha ancora personalizzati
      if (!datiAttivita.TIPI_COLORI || (datiAttivita.TIPI_COLORI_V || 0) < 2) {
        datiAttivita.TIPI_COLORI = { Privato: '#aaaaaa', Condominio: '#3b82c4', Azienda: '#8a5cc7' };
        datiAttivita.TIPI_COLORI_V = 2;
        dbSalva();
      }
      const _palette = ['#aaaaaa', '#3b82c4', '#8a5cc7', '#3d9a5b', '#d64545', '#d4b11f', '#e05591', '#5c8a3d', '#3d7a8a', '#c47b3b'];
      TIPI.forEach(v => { if (!datiAttivita.TIPI_COLORI[v]) { const usati = Object.values(datiAttivita.TIPI_COLORI); datiAttivita.TIPI_COLORI[v] = _palette.find(c => !usati.includes(c)) || _palette[TIPI.indexOf(v) % _palette.length]; } });
      // (17/12 sera) Elenco di parole: a sinistra il pallino del colore; a destra quanti clienti lo usano (allora non si toglie)
      paroleModificabili(el, {
        elenco: TIPI, segnaposto: 'Aggiungi un tipo', maxVoci: 30, nota: 'Il primo è quello già scelto per un cliente nuovo.',
        sinistra: (v, i) => `<button type="button" class="p-mini" data-p-azione="colore" data-v="${i}" aria-label="Colore di ${sicuro(v)}"><i class="p-pallino" style="background:${datiAttivita.TIPI_COLORI[v] || '#888'}"></i></button>`,
        rinomina: (v, n) => {
          if (datiAttivita.TIPI_COLORI[v] !== undefined) { datiAttivita.TIPI_COLORI[n] = datiAttivita.TIPI_COLORI[v]; delete datiAttivita.TIPI_COLORI[v]; }
          lavori.forEach(l => { if (l.tipo === v) lavoroAggiorna(l, { tipo: n }); }); tutto();
        },
        puoiTogliere: v => {
          if (TIPI.length === 1) return '';
          const quanti = clientiConosciuti().filter(c => c.tipo === v).length;
          return quanti ? (quanti === 1 ? '1 cliente' : `${quanti} clienti`) : true;
        },
        onAggiungi: v => {
          const usati = Object.values(datiAttivita.TIPI_COLORI);
          datiAttivita.TIPI_COLORI[v] = _palette.find(c => !usati.includes(c)) || _palette[TIPI.length % _palette.length];
        },
        azioni: { colore: i => { const v = TIPI[+i]; apriTavolozza(c => { datiAttivita.TIPI_COLORI[v] = c; disegnaImpostazioni(); }); } },
      });
    } },
    // (17/12) Rifatta coi soli pezzi della vetrina (prove/pezzi, 01b-pezzi.js): firma, poi la scaletta di messaggi compressi.
    // Ogni messaggio si apre toccandolo (uno per volta): giorni con − e +, "Il testo" con l'occhio (come arriva su WhatsApp)
    // e "Testo di base" solo se il testo è cambiato. La "i" spiega le parole tra graffe.
    { id: 'solleciti', nome: 'Chi deve pagare', valore: () => `${soglie.arancio} · ${sogliaSecondo()} · ${soglie.rosso} giorni`, corpo: el => {
      const I = id => messaggi.findIndex(m => m.id === id);
      const passi = [
        { id: 'primo', tit: '1° messaggio', quando: `dopo ${soglie.arancio} giorni`, k: 'arancio', giorni: soglie.arancio },
        { id: 'secondo', tit: '2° messaggio', quando: `dopo ${sogliaSecondo()} giorni`, k: 'secondo', giorni: sogliaSecondo(), nota: 'Parte solo se il 1° è partito.' },
        { id: 'chiama', tit: 'Telefona', quando: `dopo ${soglie.rosso} giorni`, k: 'rosso', giorni: soglie.rosso, colore: 'rosso',
          descr: 'Sulla carta del cliente compare "Chiama". Se dopo la telefonata non paga, arriva l’ultimo avviso.' },
        { id: 'ultimo', tit: 'Ultimo avviso', quando: 'dopo Chiama', colore: 'grigio', nota: `Parte ${GIORNI_DOPO_CHIAMATA} giorni di lavoro dopo la telefonata, se non ha ancora pagato.` },
      ];
      const messaggio = p => {
        const i = I(p.id), m = messaggi[i];
        let dentro = p.k ? pNumero(p.k, 'Dopo quanti giorni', p.giorni) : '';
        if (m) dentro += pTestoMessaggio({ chiave: p.id, testo: sicuro(m.testo), fumetto: sicuro(anteprimaMessaggio(m.testo)), cambiato: m.testo !== MESSAGGI_DEFAULT[i].testo });
        else if (p.descr) dentro += `<p class="descrive">${p.descr}</p>`;
        if (p.nota) dentro += pNota(p.nota);
        return pMessaggio({ chiave: p.id, titolo: p.tit, quando: p.quando, colore: p.colore || '', anteprima: m ? sicuro(anteprimaMessaggio(m.testo)) : p.descr, dentro });
      };
      el.innerHTML = `<div class="p-pagina">`
        + pCampo('Il tuo nome (firma)', `<input id="i-firma" value="${sicuro(firma)}" placeholder="Es. Marco Bianchi" autocomplete="name">`)
        + pGruppo('', pDomanda('sol-graffe', 'Quando e cosa mandare', 'Nei messaggi, le parole tra graffe le scrive l’app: {nome} il cliente · {lavoro} il lavoro con la data · {importo} quanto deve · {scadenza} tra una settimana · {inviato} il giorno del 1° messaggio · {firma} il tuo nome.')
          + `<div class="p-messaggi">${passi.map(messaggio).join('')}</div>`, 'style="margin-top:28px"')
        + `</div>`;
      $('i-firma').onchange = e => { firma = e.target.value.trim(); dbSalva(); disegnaImpostazioni(); };
      pAttiva(el, {
        ridisegna: disegnaImpostazioni,
        piu: (k, d) => {   // ogni passo dopo quello prima, da 1 a 180 giorni
          const v = (k === 'secondo' ? sogliaSecondo() : soglie[k]) + d;
          const s = { ...soglie, secondo: sogliaSecondo(), [k]: v };
          if (v < 1 || v > 180 || !(s.arancio < s.secondo && s.secondo < s.rosso)) return;
          Object.assign(soglie, s); disegnaImpostazioni();
        },
        // Il testo si salva appena esci dalla casella; vuoto = torna quello di base
        testo: (id, v) => { const i = I(id); if (i < 0) return; messaggi[i].testo = v.trim() || MESSAGGI_DEFAULT[i].testo; dbSalva(); disegnaImpostazioni(); },
        base: id => { const i = I(id); if (i < 0) return; messaggi[i].testo = MESSAGGI_DEFAULT[i].testo; dbSalva(); disegnaImpostazioni(); },
      });
    } },
  ]],
  ['Personalizza', [
    // (17/12 sera) Gli elenchi di parole: "Subito a vista" (la stella, massimo 3) e "Gli altri, dietro ···"
    { id: 'comuni', nome: 'Lavori più comuni', valore: () => `${LAVORI_COMUNI.length} lavori`, corpo: el => {
      paroleModificabili(el, {
        elenco: LAVORI_COMUNI, stelle: () => LAVORI_STELLE, segnaposto: 'Aggiungi un lavoro', maxVoci: 30,
        rinomina: (vecchio, nuovo) => { const i = LAVORI_STELLE.indexOf(vecchio); if (i >= 0) LAVORI_STELLE[i] = nuovo; },
        puoiTogliere: () => true,
      });
    } },
    { id: 'costirapidi', nome: 'Costi rapidi', valore: () => `${costiNomi().length} costi`, corpo: el => {
      // (15/12) Ogni persona ha il suo costo in "Chi lavora con te"
      paroleModificabili(el, {
        elenco: COSTI_RAPIDI, stelle: costiStelle, segnaposto: 'Aggiungi un costo',
        rinomina: (v, n) => { lavori.forEach(l => ((l.costi && l.costi.voci) || []).forEach(x => { if (x.tipo === v) x.tipo = n; })); const s = costiStelle(), i = s.indexOf(v); if (i >= 0) s[i] = n; },
        puoiTogliere: () => true,
        nota: 'Sono i tasti nei Costi di un lavoro. Le persone e il loro costo sono in Chi lavora con te.',
      });
    } },
    { id: 'tipispesa', nome: 'Tipi di spesa dell\'attività', valore: () => `${TIPI_SPESA.length} tipi`, corpo: el => {
      paroleModificabili(el, {
        elenco: TIPI_SPESA, stelle: () => SPESE_STELLE, segnaposto: 'Aggiungi un tipo', maxVoci: 30,
        rinomina: (v, n) => { speseRinominaTipo(v, n); const i = SPESE_STELLE.indexOf(v); if (i >= 0) SPESE_STELLE[i] = n; },
        puoiTogliere: () => TIPI_SPESA.length > 1 || '',
      });
    } },
    // (16/12, scelta del titolare) Tolta "Durate dei lavori": la scelta della durata non c'è più. Resta solo quante ore fa una giornata
    { id: 'giornata', nome: 'Giornata di lavoro', valore: () => oreGiornata + ' ore', corpo: el => {
      el.innerHTML = '<div class="p-pagina">' + pNumero('giornata', 'Ore in una giornata', oreGiornata + ' ore')
        + pNota('Serve a capire quanto è pieno un giorno nel calendario.') + '</div>';
      pAttiva(el, { piu: (k, d) => { const v = oreGiornata + d; if (v < 4 || v > 12) return; oreGiornata = v; disegnaImpostazioni(); } });
    } },
    // (15/12) Come il cronometro arrotonda le ore quando lo fermi. (17/12 sera) L'esempio sotto la domanda cambia con la scelta
    { id: 'cronometro', nome: 'Cronometro', valore: () => (ARROTONDA_OPZ.find(o => o[0] === arrotondaCrono) || ARROTONDA_OPZ[0])[1], corpo: el => {
      const es = arrotondaOre(6 + 52 / 60);
      el.innerHTML = '<div class="p-pagina">'
        + pDomanda('crono', 'Quando fermi il cronometro, come arrotondo le ore?', 'Vale per le prossime volte. Le ore già segnate restano come sono: si cambiano nel lavoro.', `Per esempio 6 h 52 min diventano <b>${fmtDurata(es)}</b>`)
        + pScelte('arr', ARROTONDA_OPZ, arrotondaCrono) + '</div>';
      pAttiva(el, { scegli: (k, v) => { arrotondaCrono = +v; disegnaImpostazioni(); } });
    } },
    // (24/11) "Tasse" spostata dentro "Il nome della tua attività", sotto l'IVA
  ]],
  ['Notifiche', [
    { id: 'vibrazione', nome: 'Vibrazione', valore: () => vibrazioneAttiva ? 'Attiva' : 'Disattivata', corpo: el => {
      el.innerHTML = `<p class="imp-testo">Il telefono vibra quando segni un lavoro fatto o un pagamento, quando elimini qualcosa e quando l'assistente ha capito quello che hai detto. Su iPhone la vibrazione non c'è.</p>
        <div class="notifica"><div class="notifica-testa"><span><strong>Vibrazione</strong></span>
          <button type="button" class="interruttore${vibrazioneAttiva ? ' acceso' : ''}" id="vib-toggle" role="switch" aria-label="Vibrazione" aria-checked="${vibrazioneAttiva}"><i></i></button></div></div>`;
      el.querySelector('#vib-toggle').onclick = () => { vibrazioneAttiva = !vibrazioneAttiva; ricordaAspetto(); if (vibrazioneAttiva) vibra(); disegnaImpostazioni(); };
    } },
    // (4/12) Rifatta da zero: quattro momenti (13-notifiche.js)
    { id: 'notifiche', nome: 'Notifiche', valore: () => riassuntoNotifiche(), corpo: el => disegnaNotificheImp(el) },
  ]],
  ['I tuoi dati', [
    // (10/12) Con il piccolo server si mette il CODICE (es. PANDA42); senza server, la chiave come prima
    { id: 'chiave-ai', nome: serverAssistente() ? 'Assistente vocale' : 'Chiave dell\'assistente vocale',
      valore: () => conCodice() ? `Attivo · ${ASSISTENTE_CODICE}` : ANTHROPIC_KEY ? (serverAssistente() ? 'Con la chiave vecchia · metti il codice' : `Salvata · …${ANTHROPIC_KEY.slice(-4)}`) : serverAssistente() ? 'Da attivare' : 'Nessuna chiave',
      done: () => assistenteAttivo(), corpo: el => {
      const u = usoAI();   // (7/12) quante volte l'assistente ha lavorato questo mese
      // (10/12) Col server si chiede sempre il codice; la chiave vecchia, se c'è, si può togliere (col codice non serve più)
      if (serverAssistente()) {
        el.innerHTML = `<p class="imp-testo">${conCodice() ? `L'assistente è attivo con il codice <b>${sicuro(ASSISTENTE_CODICE)}</b>.` : 'Metti qui il codice per attivare l\'assistente: te lo dà chi ti ha dato l\'app.'}</p>
          ${conCodice() ? `<div class="imp-riga"><span>Questo mese l’assistente ha lavorato</span><span>${u.richieste === 1 ? '1 volta' : u.richieste + ' volte'}</span></div>` : ''}
          <button type="button" class="salva" id="i-chiave">${conCodice() ? 'Cambia codice' : 'Metti il codice'}</button>
          ${conCodice() ? '<button type="button" class="secondario" id="i-chiave-togli">Togli il codice</button>' : ''}
          ${ANTHROPIC_KEY ? `<p class="imp-testo">${conCodice() ? 'Sul telefono c’è ancora la chiave vecchia: con il codice non serve più.' : 'Per ora l’assistente usa la chiave vecchia (…' + sicuro(ANTHROPIC_KEY.slice(-4)) + '). Quando metti il codice, usa quello.'}</p><button type="button" class="secondario" id="i-chiave-vecchia">Togli la chiave vecchia</button>` : ''}
          ${conCodice() && typeof aiutaFrasi === 'function' ? `<div class="notifica" style="margin-top:12px"><div class="notifica-testa"><span><strong>Aiutami a migliorare l'assistente</strong><small>Le frasi che dici a Parla, con quello che ha capito, arrivano a chi ti ha dato l'app per 60 giorni. Servono a correggere dove sbaglia.</small></span>
            <button type="button" class="interruttore${aiutaFrasi() ? ' acceso' : ''}" id="i-aiuta" role="switch" aria-label="Aiutami a migliorare l'assistente" aria-checked="${aiutaFrasi()}"><i></i></button></div></div>` : ''}`;
        $('i-chiave').onclick = () => apriChiaveAI('impostazioni');
        // (16/12) Le frasi per migliorare l'assistente: si spegne e si accende qui (24-misure.js)
        if ($('i-aiuta')) $('i-aiuta').onclick = () => { scegliAiutaFrasi(!aiutaFrasi()); disegnaImpostazioni(); };
        if ($('i-chiave-togli')) $('i-chiave-togli').onclick = () => { togliCodice(); avvisa('Codice tolto'); disegnaImpostazioni(); };
        if ($('i-chiave-vecchia')) $('i-chiave-vecchia').onclick = () => { ANTHROPIC_KEY = ''; try { localStorage.removeItem('anthropic_key'); } catch (e) {} avvisa('Chiave vecchia tolta'); disegnaImpostazioni(); };
        return;
      }
      el.innerHTML = `<p class="imp-testo">Serve all'assistente vocale per capire quello che dici. Resta salvata solo su questo telefono.</p>
        ${ANTHROPIC_KEY ? `<div class="imp-riga"><span>Questo mese l’assistente ha lavorato</span><span>${u.richieste === 1 ? '1 volta' : u.richieste + ' volte'}</span></div>` : ''}
        <button type="button" class="salva" id="i-chiave">${ANTHROPIC_KEY ? 'Cambia chiave' : 'Metti la chiave'}</button>
        ${ANTHROPIC_KEY ? '<button type="button" class="secondario" id="i-chiave-togli">Togli la chiave</button>' : ''}`;
      $('i-chiave').onclick = () => apriChiaveAI('impostazioni');
      if ($('i-chiave-togli')) $('i-chiave-togli').onclick = () => {
        ANTHROPIC_KEY = ''; try { localStorage.removeItem('anthropic_key'); } catch(e){}
        avvisa('Chiave tolta'); disegnaImpostazioni();
      };
    } },
    { id: 'inizio', nome: 'Per iniziare', valore: () => 'Clienti dalla rubrica e pagamenti da incassare', corpo: el => {
      el.innerHTML = '<p class="imp-testo">Per prendere i clienti dalla rubrica del telefono e segnare i pagamenti da incassare da prima di usare l\x27app.</p><button type="button" class="salva" id="i-inizio">Apri</button>';
      $('i-inizio').onclick = apriInizio;
    } },
    { id: 'copia', nome: 'Copia dei dati', valore: () => (ultimaCopia ? `Ultima copia: ${nomeGiorno(ultimaCopia).toLowerCase()}` : 'Nessuna copia salvata') + (datiProtetti ? ' · dati protetti' : ''), corpo: el => {
      el.innerHTML = `<p class="imp-testo">Clienti, lavori e pagamenti restano solo su questo telefono. Se lo perdi o lo cambi, li riprendi solo da una copia. Tocca <b>Salva una copia</b> e mandala a te stesso (WhatsApp, Drive o email): una volta a settimana te lo ricordo io.</p>
        <button class="salva" id="i-esporta">Manda la copia a me su WhatsApp</button>
        <button class="secondario" id="i-carica">Rimetti i dati da una copia</button>
        ${SUL_COMPUTER ? '<button class="secondario" id="i-demo">Carica dati di prova</button>' : ''}`;
      $('i-esporta').onclick = mandaCopia;
      $('i-carica').onclick = rimettiCopia;
      if ($('i-demo')) $('i-demo').onclick = caricaDatiDemo;   // (7/12) solo sul computer: cancella i dati veri
    } },
    { id: 'cancella', nome: 'Ricomincia da zero', valore: () => 'Cancella tutto quello che hai inserito', corpo: el => {
      el.innerHTML = `<p class="imp-testo">Toglie da questo telefono <b>tutto</b>: clienti (anche quelli presi dalla rubrica), lavori, pagamenti, spese, note, promemoria, notifiche da confermare e preventivi. Poi l'app si riapre vuota, come la prima volta. Non si può annullare: se vuoi tenere qualcosa, prima salva una copia.</p>
        <p class="imp-testo">Il codice dell'assistente resta (si toglie da "Assistente vocale").</p>
        <button class="pericolo" id="i-cancella">Ricomincia da zero</button>`;
      let pronto = false, t;
      $('i-cancella').onclick = async () => {
        if (!pronto) { pronto = true; $('i-cancella').classList.add('conferma'); $('i-cancella').textContent = 'Tocca di nuovo per cancellare tutto'; t = setTimeout(() => { pronto = false; if ($('i-cancella')) disegnaImpostazioni(); }, 4000); return; }
        clearTimeout(t);
        $('i-cancella').disabled = true; $('i-cancella').textContent = 'Cancello…';
        await ricominciaDaZero();
      };
    } },
  ]],
  ['Aiuto e informazioni', [
    // (6/12) Tutto quello che si spiega sta nella guida completa: qui solo i tasti (niente doppioni da tenere aggiornati)
    { id: 'guida', nome: 'Come si usa', valore: () => 'Guida completa · tutorial', corpo: el => {
      el.innerHTML = `<button type="button" class="salva" id="i-manuale">Guida completa</button>
        <button type="button" class="secondario" id="i-guida">Rivedi il tutorial</button>
        ${appInstallata() ? '' : '<button type="button" class="secondario" id="i-home">Metti l\'app nella schermata Home</button>'}`;
      $('i-guida').onclick = () => { rigaAperta = null; tornaAlCalendario(); setTimeout(avviaGuida, 250); };   // (5/12)
      $('i-manuale').onclick = () => apriManuale();   // (5/12) il manuale
      if ($('i-home')) $('i-home').onclick = mettiInHome;
    } },
    // (7/12) Segnala un problema: il corpo è in 22-segnala.js
    { id: 'contatti', nome: 'Segnala un problema', valore: () => { const n = leggiRegistro().filter(x => x.tipo !== 'rete').length; return n ? `Problemi o idee · ${n === 1 ? '1 errore annotato' : n + ' errori annotati'}` : 'Problemi, domande o idee'; }, corpo: el => disegnaSegnala(el) },
    { id: 'privacy', nome: 'Privacy', valore: () => 'I lavori restano su questo telefono', corpo: el => {
      // (11/12) Detto com'è davvero, col piccolo server: frasi non salvate, solo conteggi e orari delle notifiche
      el.innerHTML = `<p class="imp-testo">Clienti, lavori e soldi restano <b>solo su questo telefono</b>: niente account, niente pubblicità.</p>
        <p class="imp-testo">Le frasi che dici a Parla e le richieste di preventivo passano da un piccolo server e arrivano all'assistente (Claude), per essere capite. <b>Non vengono salvate</b>, a meno che tu non accenda <b>Aiutami a migliorare l'assistente</b> (Impostazioni › Assistente vocale): allora le frasi, con quello che ha capito, restano sul server per 60 giorni e le legge solo chi ti ha dato l'app, per correggere dove sbaglia.</p>
        <p class="imp-testo">Il server tiene dei <b>conteggi</b>: quante frasi e quanti preventivi al giorno e quanto costano, quante volte usi i tasti principali (per esempio Fatto, Pagamento, Cronometro), i primi passi fatti, la versione dell'app e gli errori dell'app. <b>Mai nomi dei clienti, cifre o testi.</b> Servono a capire cosa migliorare. Se usi "Segnala un problema", quello che scrivi arriva anche lì.</p>
        <p class="imp-testo">Per le notifiche ad app chiusa il server sa solo <b>a che ora</b> svegliare il telefono, non cosa c'è scritto.</p>
        <button type="button" class="secondario" id="i-privacy-guida">Cosa esce dal telefono, nel dettaglio</button>
        <span class="imp-in-arrivo">Informativa completa e termini: presto disponibili</span>`;
      $('i-privacy-guida').onclick = () => apriManuale('inizio-dati');
    } },
    // (7/12) La versione e il tasto "Aggiorna app" (prima erano in una striscia rossa sopra il calendario)
    { id: 'info', nome: 'Versione dell\'app', valore: () => versioneApp() || 'Informazioni', corpo: el => {
      el.innerHTML = `<div class="imp-riga"><span>Versione</span><span>${versioneApp() || '—'}</span></div><div class="imp-riga"><span>Meteo</span><span>MET Norway, CC BY 4.0</span></div>
        <p class="imp-testo">L'app si aggiorna da sola. Se una novità non compare, tocca qui: scarica l'ultima versione e si riapre. I tuoi dati restano.</p>
        <button type="button" class="secondario" id="i-aggiorna">Aggiorna app</button>`;
      $('i-aggiorna').onclick = aggiornaApp;
    } },
  ]],
];
