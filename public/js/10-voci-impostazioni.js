// 10-voci-impostazioni.js — Elenchi modificabili e tutte le voci delle Impostazioni (GRUPPI_IMP).

// (16/12) Chi lavora con te: una persona alla volta aperta, le altre chiuse in una riga (nome + tipo e cifra)
let persAperta = null;
const FRECCIA_PERS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function riassuntoPersona(d) {
  if (eDipendente(d)) return 'Dipendente' + (d.stipendio ? ` · ${euro(d.stipendio)}/mese` : '');
  return 'Collaboratore' + (d.tariffa ? ` · ${euro(d.tariffa)}/h` : '');
}

// ======== ELENCO MODIFICABILE (personalizza) ========
function listaModificabile(el, elenco, { rinomina, puoiTogliere, segnaposto, extraBtn, maxVoci, onAggiungi }) {
  const pieno = maxVoci && elenco.length >= maxVoci;
  el.innerHTML = '<div class="imp-lista">' + elenco.map((v, i) => {
    const motivo = puoiTogliere(v, i);
    const extra = extraBtn ? extraBtn(v, i) : '';
    return `<div class="imp-voce">${extra}<input value="${sicuro(v)}" data-i="${i}" aria-label="Modifica ${sicuro(v)}"><button type="button" data-i="${i}" aria-label="Togli ${sicuro(v)}"${motivo === true ? '' : ` disabled title="${sicuro(motivo)}"`}>✕</button></div>`;
  }).join('') + (pieno ? '' : `<div class="imp-voce"><input placeholder="${segnaposto}" data-nuovo="1" aria-label="${segnaposto}"><button type="button" class="aggiungi">Aggiungi</button></div>`) + '</div>';
  el.querySelectorAll('input[data-i]').forEach(inp => {
    inp.onchange = () => {
      const i = +inp.dataset.i, nuovo = inp.value.trim(), vecchio = elenco[i];
      if (!nuovo || elenco.some((v, j) => j !== i && normalizza(v) === normalizza(nuovo))) { inp.value = vecchio; return avvisa(nuovo ? 'Questo nome c\'è già' : 'Scrivi un nome'); }
      elenco[i] = nuovo; rinomina(vecchio, nuovo); disegnaImpostazioni();
    };
  });
  el.querySelectorAll('button[data-i]').forEach(b => {
    b.onclick = () => {
      const i = +b.dataset.i, tolto = elenco[i];
      elenco.splice(i, 1); disegnaImpostazioni();
      avvisa(`Tolto: ${tolto}`, { etichetta: 'Annulla', fai: () => { elenco.splice(i, 0, tolto); disegnaImpostazioni(); } });
    };
  });
  if (pieno) return;
  const nuovoInp = el.querySelector('input[data-nuovo]');
  const aggiungi = () => {
    const v = nuovoInp.value.trim();
    if (!v) return nuovoInp.focus();
    if (elenco.some(x => normalizza(x) === normalizza(v))) return avvisa('C\'è già');
    elenco.push(maiuscola(v));
    if (onAggiungi) onAggiungi(maiuscola(v));
    disegnaImpostazioni();
  };
  el.querySelector('.aggiungi').onclick = aggiungi;
  nuovoInp.onkeydown = e => { if (e.key === 'Enter') aggiungi(); };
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
const VOCE_DATI_ATT = { id: 'dati-attivita', nome: 'Il nome della tua attività', valore: () => datiAttivita.nome || 'Da compilare', done: () => !!(datiAttivita.nome && _valida.piva(datiAttivita.piva) && _valida.tel(datiAttivita.telefono) && _valida.email(datiAttivita.email) && datiAttivita.indirizzo), corpo: el => {
  const ivaOpzioni = [{ k: 0, label: 'Nessuna (regime forfettario)' }, { k: 4, label: '4%' }, { k: 10, label: '10%' }, { k: 22, label: '22%' }];
  const ck = v => `<span class="campo-ck${v ? ' fatto' : ''}">✓</span>`;
  el.innerHTML = `
    <label class="campo"><span>Nome o ragione sociale ${ck(datiAttivita.nome)}</span><input id="i-att-nome" class="imp-input" value="${sicuro(datiAttivita.nome)}" placeholder="Es. Mario Rossi Impianti"></label>
    <label class="campo"><span>Partita IVA ${ck(_valida.piva(datiAttivita.piva))}</span><input id="i-att-piva" class="imp-input" value="${sicuro(datiAttivita.piva)}" placeholder="Es. 01234567890" inputmode="numeric"></label>
    <label class="campo"><span>Telefono ${ck(_valida.tel(datiAttivita.telefono))}</span><input id="i-att-tel" class="imp-input" type="tel" value="${sicuro(datiAttivita.telefono)}" placeholder="Es. 333 1234567"></label>
    <label class="campo"><span>Email ${ck(_valida.email(datiAttivita.email))}</span><input id="i-att-email" class="imp-input" type="email" value="${sicuro(datiAttivita.email)}" placeholder="Es. mario@esempio.it"></label>
    <label class="campo"><span>Indirizzo sede ${ck(datiAttivita.indirizzo)}</span><input id="i-att-indirizzo" class="imp-input" value="${sicuro(datiAttivita.indirizzo)}" placeholder="Es. Via Roma 12, Conegliano"></label>
    <p class="imp-testo" style="margin-top:12px">IVA sui preventivi <small>(puoi sceglierne più d'una)</small></p>
    <div class="iva-toggle-lista" id="i-att-iva-tog">
      ${[{k:0,label:'Nessuna'},{k:4,label:'4%'},{k:10,label:'10%'},{k:22,label:'22%'}].map(o => `<button type="button" class="iva-tog${ivaArray().includes(o.k) ? ' attivo' : ''}" data-iva="${o.k}">${o.label}</button>`).join('')}
    </div>
    <p class="imp-testo">Nome, P.IVA, telefono ed email appaiono nel preventivo. Per l'IVA chiedi al tuo commercialista. Tasse e INPS sono nella voce "Tasse e contributi".</p>`;
  const _spunta = (input, valido) => {
    const ck = input.closest('.campo')?.querySelector('.campo-ck');
    if (!ck) return;
    const era = ck.classList.contains('fatto');
    if (valido && !era) { ck.classList.remove('fatto'); void ck.offsetWidth; ck.classList.add('fatto'); }
    else if (!valido && era) ck.classList.remove('fatto');
    const p = $('profilo-progresso');
    if (p) p.textContent = `${VOCI_PROFILO.filter(v => v.done?.()).length} di ${VOCI_PROFILO.filter(v => v.done).length} completati`;
  };
  $('i-att-nome').oninput      = e => { datiAttivita.nome      = e.target.value.trim(); _spunta(e.target, !!datiAttivita.nome); };
  $('i-att-piva').oninput      = e => { datiAttivita.piva      = e.target.value.trim(); _spunta(e.target, _valida.piva(datiAttivita.piva)); };
  $('i-att-tel').oninput       = e => { datiAttivita.telefono  = e.target.value.trim(); _spunta(e.target, _valida.tel(datiAttivita.telefono)); };
  $('i-att-email').oninput     = e => { datiAttivita.email     = e.target.value.trim(); _spunta(e.target, _valida.email(datiAttivita.email)); };
  $('i-att-indirizzo').oninput = e => { datiAttivita.indirizzo = e.target.value.trim(); _spunta(e.target, !!datiAttivita.indirizzo); };
  $('i-att-nome').onchange      = e => { datiAttivita.nome      = e.target.value.trim(); dbSalva(); };
  $('i-att-piva').onchange      = e => { datiAttivita.piva      = e.target.value.trim(); dbSalva(); };
  $('i-att-tel').onchange       = e => { datiAttivita.telefono  = e.target.value.trim(); dbSalva(); };
  $('i-att-email').onchange     = e => { datiAttivita.email     = e.target.value.trim(); dbSalva(); };
  $('i-att-indirizzo').onchange = e => { datiAttivita.indirizzo = e.target.value.trim(); dbSalva(); };
  $('i-att-iva-tog').querySelectorAll('.iva-tog').forEach(btn => {
    btn.onclick = () => {
      const k = +btn.dataset.iva;
      let arr = ivaArray();
      if (k === 0) { arr = [0]; }
      else { arr = arr.filter(x => x !== 0); arr.includes(k) ? arr.splice(arr.indexOf(k), 1) : arr.push(k); if (!arr.length) arr = [0]; }
      arr.sort((a,b) => a-b);
      datiAttivita.iva = arr; datiAttivita.ivaScelta = true; dbSalva();   // scelta fatta (anche "Nessuna"): serve per poter fare preventivi
      $('i-att-iva-tog').querySelectorAll('.iva-tog').forEach(b => b.classList.toggle('attivo', arr.includes(+b.dataset.iva)));
    };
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
    { id: 'zona', nome: 'La tua zona', valore: () => zonaScelta ? zonaMeteo.nome : 'Non ancora scelta', done: () => !!zonaScelta, corpo: el => {
      const dett = z => z.dettaglio ? ` (${sicuro(z.dettaglio)})` : '';
      // Conferma ben visibile per 20 secondi dopo la scelta; poi resta la riga "Adesso: …"
      const appena = zonaConferma && Date.now() - zonaConferma.quando < 20000;
      el.innerHTML = `<p class="imp-testo">Il paese o la città dove lavori di solito. Serve per le vie (se dici "via Roma 12" senza paese, Maps la cerca qui), per i suggerimenti degli indirizzi e per il meteo.</p>
        ${appena ? `<div class="zona-ok">✓ Zona impostata: <b>${sicuro(zonaConferma.nome)}</b>${dett(zonaConferma)}</div>`
          : zonaScelta ? `<p class="imp-testo">Adesso: <b>${sicuro(zonaMeteo.nome)}</b>${dett(zonaMeteo)}</p>` : ''}
        <input id="i-zona" class="imp-input" placeholder="Scrivi la città, es. Roma, Milano..." autocomplete="off" autocapitalize="words" enterkeyhint="done">
        <div class="zona-risultati" id="i-zona-risultati" hidden></div>
        <button type="button" class="secondario" id="i-zona-gps">Usa dove sono adesso</button>`;
      const box = $('i-zona-risultati');
      let trovati = [], timer = null, giro = 0;
      const scegli = z => { impostaZona(z); disegnaCorrente(); };
      const mostra = (html) => { box.hidden = !html; box.innerHTML = html || ''; };
      // Ricerca mentre scrivi: dalla 3ª lettera, aspetta che smetti un attimo di scrivere
      $('i-zona').oninput = () => {
        clearTimeout(timer);
        const t = $('i-zona').value.trim();
        if (t.length < 3) { trovati = []; return mostra(''); }
        timer = setTimeout(async () => {
          const mio = ++giro;
          mostra('<p class="imp-testo">Cerco…</p>');
          try {
            let r = await cercaZonaRapida(t);
            if (!r.length) r = await cercaZona(t);          // riserva: l'altro servizio, con il nome intero
            if (mio !== giro) return;                       // nel frattempo hai scritto altro
            trovati = r;
            if (!r.length) return mostra('<p class="imp-testo">Non trovo questo paese. Scrivilo per intero (es. Conegliano) e controlla come è scritto.</p>');
            mostra(r.map((z, i) => `<button type="button" data-i="${i}"><strong>${sicuro(z.nome)}</strong><small>${sicuro(z.dettaglio)}</small></button>`).join(''));
            box.querySelectorAll('button').forEach(b => { b.onclick = () => scegli(trovati[+b.dataset.i]); });
          } catch (e) { if (mio === giro) mostra('<p class="imp-testo">Serve internet per cercare il paese.</p>'); }
        }, 300);
      };
      $('i-zona').onkeydown = e => { if (e.key === 'Enter' && trovati.length) scegli(trovati[0]); }; // Invio = il primo
      $('i-zona-gps').onclick = () => {
        if (!navigator.geolocation) return avvisa('Questo telefono non dà la posizione');
        const b = $('i-zona-gps');
        b.disabled = true; b.innerHTML = '<span class="zona-gira"></span> Cerco dove sei…';
        const ripristina = () => { b.disabled = false; b.textContent = 'Usa dove sono adesso'; };
        navigator.geolocation.getCurrentPosition(async p => {
          try { scegli(await zonaDaPosizione(p.coords.latitude.toFixed(4), p.coords.longitude.toFixed(4))); }
          catch (e) { scegli({ nome: 'La tua zona', lat: p.coords.latitude, lon: p.coords.longitude }); }
        }, err => {
          ripristina();
          avvisa(err && err.code === 1 ? 'Permesso posizione negato: scrivi il paese' : 'Posizione non trovata: scrivi il paese');
        }, { timeout: 15000, maximumAge: 300000 });
      };
    } },
    { id: 'giorni', nome: 'Giorni in cui lavoro', valore: riassuntoGiorni, done: () => true, corpo: el => {
      el.innerHTML = `<div class="giorni-sett">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((g, i) => `<button type="button" class="${giorniLavoro[i] ? 'attivo' : ''}" data-i="${i}" aria-pressed="${giorniLavoro[i]}" aria-label="${NOMI_GIORNI[i]}">${g}</button>`).join('')}</div>
        <p class="imp-testo">I giorni spenti non te li propongo quando segni un lavoro. Dal calendario puoi sceglierli lo stesso.</p>`;
      el.querySelectorAll('.giorni-sett button').forEach(b => {
        b.onclick = () => {
          const i = +b.dataset.i;
          if (giorniLavoro[i] && giorniLavoro.filter(Boolean).length === 1) return avvisa('Almeno un giorno deve restare acceso');
          giorniLavoro[i] = !giorniLavoro[i]; disegnaImpostazioni();
        };
      });
    } },
    // (16/12, scelta del titolare) Chi lavora con te: interruttore principale + persone a ore (collaboratori) o dipendenti.
    // Con "No" nell'app non compare niente di persone (niente "+ Personale" nei costi)
    { id: 'persone', nome: 'Chi lavora con te', valore: () => !lavoriConAltri() ? 'Lavori da solo' : (DIPENDENTI.filter(d => d.nome).map(d => d.nome).join(', ') || 'Nessuno ancora'), corpo: el => {
      const si = lavoriConAltri();
      const campoEuro = (k, campo, val, etich, unita) => `<label class="pers-campo"><span>${etich}</span><span class="dip-tar"><input data-d="${k}" data-c="${campo}" inputmode="decimal" value="${val != null ? String(val).replace('.', ',') : ''}" placeholder="0" aria-label="${etich}"><span>${unita}</span></span></label>`;
      el.innerHTML = `<div class="notifica-testa"><span><strong>Lavori con altre persone?</strong><small>Collaboratori o dipendenti</small></span>
          <button type="button" class="interruttore${si ? ' acceso' : ''}" id="i-con-altri" role="switch" aria-checked="${si}" aria-label="Lavori con altre persone?"><i></i></button></div>`
        + (!si ? '<p class="imp-testo">Lavori da solo: nell\'app non compare niente di persone. Puoi cambiarlo quando vuoi.</p>'
        : DIPENDENTI.map((d, k) => k !== persAperta
          // (16/12, scelta del titolare) chiusa: solo nome e tipo con la cifra; si tocca per aprirla
          ? `<button type="button" class="pers-riassunto" data-apri="${k}"><span><strong>${sicuro(d.nome || 'Senza nome')}</strong><small>${riassuntoPersona(d)}</small></span>${FRECCIA_PERS}</button>`
          : `<div class="pers-card">
            <button type="button" class="pers-chiudi" aria-label="Chiudi">${FRECCIA_PERS}</button>
            <div class="dip-riga"><input class="dip-nome" data-d="${k}" value="${sicuro(d.nome)}" placeholder="Nome" autocapitalize="words" autocomplete="off" aria-label="Nome"><button type="button" class="togli" data-d="${k}" aria-label="Togli ${sicuro(d.nome)}">✕</button></div>
            <div class="chips piccoli"><button type="button" class="chip${eDipendente(d) ? '' : ' attivo'}" data-tipo="ore" data-d="${k}" aria-pressed="${!eDipendente(d)}">Collaboratore</button><button type="button" class="chip${eDipendente(d) ? ' attivo' : ''}" data-tipo="dip" data-d="${k}" aria-pressed="${eDipendente(d)}">Dipendente</button></div>
            ${eDipendente(d)
              ? campoEuro(k, 'stipendio', d.stipendio, 'Stipendio al mese', '€') + campoEuro(k, 'costoMese', d.costoMese, 'Quanto ti costa al mese', '€')
                + `<label class="pers-campo"><span>Giorno di paga</span><span class="dip-tar"><input data-d="${k}" data-c="giornoPaga" inputmode="numeric" value="${d.giornoPaga || ''}" placeholder="10" aria-label="Giorno di paga"><span>del mese</span></span></label>`
                + '<small class="nota-campo">Il costo vero (con tasse e contributi) te lo dice il commercialista.</small>'
              : campoEuro(k, 'tariffa', d.tariffa, 'Costo all\'ora', '€/h')}
          </div>`).join('') + '<button type="button" class="pers-aggiungi" id="dip-aggiungi">+ Aggiungi una persona</button>'
          // (16/12) tolto "Quando lavorate insieme": chi ha lavorato e come contano le ore si sceglie sul lavoro
          );
      $('i-con-altri').onclick = () => { conAltri = !si; dbSalva(); disegnaImpostazioni(); };
      if (!si) return;
      el.querySelectorAll('[data-apri]').forEach(b => { b.onclick = () => { persAperta = +b.dataset.apri; disegnaImpostazioni(); }; });
      el.querySelectorAll('.pers-chiudi').forEach(b => { b.onclick = () => { persAperta = null; disegnaImpostazioni(); }; });
      $('dip-aggiungi').onclick = () => {
        DIPENDENTI.push({ nome: '', tipo: 'ore', tariffa: costoOrario, nuovo: true }); persAperta = DIPENDENTI.length - 1; disegnaImpostazioni();
        const n = [...document.querySelectorAll('.dip-nome')].pop(); if (n) { n.focus(); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      };
      // riga nuova lasciata senza nome: sparisce
      el.querySelectorAll('.dip-nome').forEach(i => { i.addEventListener('blur', () => setTimeout(() => {
        const d = DIPENDENTI[+i.dataset.d], a = document.activeElement;
        if (!d || !d.nuovo || d.nome || i.value.trim() || (a && a.dataset && a.dataset.d === i.dataset.d)) return;
        DIPENDENTI.splice(+i.dataset.d, 1); dbSalva(); disegnaImpostazioni();
      }, 150)); });
      el.querySelectorAll('.dip-nome').forEach(i => { i.onchange = () => { const d = DIPENDENTI[+i.dataset.d], n = maiuscola(i.value.trim().replace(/ +/g, ' ')); if (n) { d.nome = n; i.value = n; delete d.nuovo; dbSalva(); return; } if (d.nuovo) DIPENDENTI.splice(+i.dataset.d, 1); dbSalva(); disegnaImpostazioni(); }; });
      el.querySelectorAll('[data-tipo]').forEach(b => { b.onclick = () => { const d = DIPENDENTI[+b.dataset.d]; d.tipo = b.dataset.tipo; dbSalva(); disegnaImpostazioni(); }; });
      el.querySelectorAll('.pers-campo input').forEach(i => { i.onchange = () => {
        const d = DIPENDENTI[+i.dataset.d], c = i.dataset.c;
        if (c === 'giornoPaga') { const g = Math.round(+String(i.value).replace(',', '.')); if (g >= 1 && g <= 31) d.giornoPaga = g; else avvisa('Scrivi un giorno da 1 a 31'); }
        else { const v = leggiImporto(i.value); if (v > 0) d[c] = v; else if (!String(i.value).trim()) delete d[c]; }
        dbSalva();
      }; });
      el.querySelectorAll('.pers-card .togli').forEach(b => { b.onclick = () => { const k = +b.dataset.d, via = DIPENDENTI.splice(k, 1)[0]; persAperta = null; dbSalva(); disegnaImpostazioni(); avvisa(`Tolto: ${via.nome || 'persona'}`, { etichetta: 'Annulla', fai: () => { DIPENDENTI.splice(k, 0, via); dbSalva(); disegnaImpostazioni(); } }); }; });
    } },
    { id: 'tipi', nome: 'Tipi di cliente', valore: () => TIPI.join(', '), done: () => TIPI.length > 0, corpo: el => {
      // Migrazione v2: resetta i colori default se l'utente non li ha ancora personalizzati
      if (!datiAttivita.TIPI_COLORI || (datiAttivita.TIPI_COLORI_V || 0) < 2) {
        datiAttivita.TIPI_COLORI = { Privato: '#aaaaaa', Condominio: '#3b82c4', Azienda: '#8a5cc7' };
        datiAttivita.TIPI_COLORI_V = 2;
        dbSalva();
      }
      const _palette = ['#aaaaaa', '#3b82c4', '#8a5cc7', '#3d9a5b', '#d64545', '#d4b11f', '#e05591', '#5c8a3d', '#3d7a8a', '#c47b3b'];
      TIPI.forEach(v => { if (!datiAttivita.TIPI_COLORI[v]) { const usati = Object.values(datiAttivita.TIPI_COLORI); datiAttivita.TIPI_COLORI[v] = _palette.find(c => !usati.includes(c)) || _palette[TIPI.indexOf(v) % _palette.length]; } });
      listaModificabile(el, TIPI, {
        segnaposto: 'Nuovo tipo, es. Ufficio',
        maxVoci: 30,
        rinomina: (v, n) => {
          if (datiAttivita.TIPI_COLORI[v] !== undefined) { datiAttivita.TIPI_COLORI[n] = datiAttivita.TIPI_COLORI[v]; delete datiAttivita.TIPI_COLORI[v]; }
          lavori.forEach(l => { if (l.tipo === v) lavoroAggiorna(l, { tipo: n }); }); tutto();
        },
        puoiTogliere: v => {
          if (TIPI.length === 1) return 'Serve almeno un tipo';
          const quanti = clientiConosciuti().filter(c => c.tipo === v).length;
          return quanti ? `Lo usano ${quanti} clienti` : true;
        },
        extraBtn: (v) => {
          const col = datiAttivita.TIPI_COLORI[v] || '#888';
          return `<button type="button" class="tipo-col-dot" data-tipo="${sicuro(v)}" style="background:${col}" aria-label="Cambia colore ${sicuro(v)}"></button>`;
        },
        onAggiungi: (v) => {
          const usati = Object.values(datiAttivita.TIPI_COLORI);
          datiAttivita.TIPI_COLORI[v] = _palette.find(c => !usati.includes(c)) || _palette[TIPI.length % _palette.length];
          dbSalva();
        },
      });
      el.querySelectorAll('.tipo-col-dot').forEach(b => {
        b.onclick = () => {
          apriTavolozza(c => { datiAttivita.TIPI_COLORI[b.dataset.tipo] = c; dbSalva(); disegnaImpostazioni(); });
        };
      });
      el.insertAdjacentHTML('beforeend', '<p class="imp-testo">Il primo è quello già scelto. Un tipo usato da qualche cliente non si può togliere.</p>');
    } },
    // (16/12, scelta del titolare) "Chi deve pagare": i giorni e i messaggi dei solleciti in una voce sola, come una scaletta
    // (prima erano due voci, "Ritardo nei pagamenti" e "Messaggi per chi deve pagare"). L'occhio mostra il messaggio come arriva.
    { id: 'solleciti', nome: 'Chi deve pagare', valore: () => `${soglie.arancio} · ${sogliaSecondo()} · ${soglie.rosso} giorni${firma ? ' · firmato ' + firma : ''}`, corpo: el => {
      const passi = k => `<span class="sol-passi"><button type="button" data-k="${k}" data-d="-1" aria-label="Meno">−</button><b>${k === 'secondo' ? sogliaSecondo() : soglie[k]}</b><button type="button" data-k="${k}" data-d="1" aria-label="Più">+</button></span>`;
      const occhio = id => `<button type="button" class="sol-occhio${_anteprimaSoll.has(id) ? ' on' : ''}" data-occhio="${id}" aria-label="${_anteprimaSoll.has(id) ? 'Torna al testo' : 'Guarda come arriva'}">${_anteprimaSoll.has(id) ? OCCHIO_CHIUSO : OCCHIO_APERTO}</button>`;
      const testo = (m, i) => _anteprimaSoll.has(m.id)
        ? `<div class="sol-chat"><div class="sol-fumetto">${sicuro(anteprimaMessaggio(m.testo))}</div></div><small class="nota-campo">Esempio: Rossi, ${euro(120)}. Tocca l’occhio per tornare al testo.</small>`
        : `<textarea class="imp-input i-msg-testo" data-i="${i}" aria-label="Testo: ${sicuro(m.nome)}">${sicuro(m.testo)}</textarea><div class="sol-sotto"><button type="button" class="msg-reset" data-i="${i}">↺ Testo di base</button></div>`;
      const passo = (colore, tit, sotto, k, m, i) => `<div class="sol-passo"><span class="sol-pall ${colore}"></span>
        <div class="sol-testa"><div><b>${tit}</b>${m ? occhio(m.id) : ''}<small>${sotto}</small></div>${k ? passi(k) : ''}</div>${m ? testo(m, i) : ''}</div>`;
      const M = id => messaggi.find(m => m.id === id), I = id => messaggi.findIndex(m => m.id === id);
      el.innerHTML = `<label class="campo"><span>Il tuo nome (firma)</span><input id="i-firma" class="imp-input" value="${sicuro(firma)}" placeholder="Es. Marco Bianchi"></label>
        <p class="imp-testo">Le parole tra graffe le scrive l'app ${tastoInfo('Le parole tra graffe', '{nome} il cliente · {lavoro} il lavoro con la data · {importo} quanto deve · {scadenza} tra una settimana · {inviato} il giorno del 1° messaggio · {firma} il tuo nome')}</p>
        <div class="sol-scala">
          ${passo('', '1° messaggio', `dopo ${soglie.arancio} giorni`, 'arancio', M('primo'), I('primo'))}
          ${passo('', '2° messaggio', `dopo ${sogliaSecondo()} giorni, se il 1° è partito`, 'secondo', M('secondo'), I('secondo'))}
          ${passo('rosso', 'Telefona', `dopo ${soglie.rosso} giorni: sulla carta del cliente compare Chiama`, 'rosso')}
          ${passo('grigio', 'Ultimo avviso', `se dopo la telefonata non paga, ${GIORNI_DOPO_CHIAMATA} giorni di lavoro dopo`, null, M('ultimo'), I('ultimo'))}
        </div>`;
      el.querySelectorAll('.sol-passi button').forEach(b => {
        b.onclick = () => {
          const k = b.dataset.k, v = (k === 'secondo' ? sogliaSecondo() : soglie[k]) + +b.dataset.d;
          const s = { ...soglie, secondo: sogliaSecondo(), [k]: v };
          if (v < 1 || v > 180 || !(s.arancio < s.secondo && s.secondo < s.rosso)) return;   // ogni passo dopo quello prima
          Object.assign(soglie, s); disegnaImpostazioni();
        };
      });
      el.querySelectorAll('[data-occhio]').forEach(b => { b.onclick = () => { const id = b.dataset.occhio; _anteprimaSoll.has(id) ? _anteprimaSoll.delete(id) : _anteprimaSoll.add(id); disegnaImpostazioni(); }; });
      $('i-firma').onchange = e => { firma = e.target.value.trim(); dbSalva(); disegnaImpostazioni(); };
      // Il testo si salva appena esci dalla casella; la casella si allunga quanto il testo (il messaggio si legge intero)
      const allunga = ta => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
      el.querySelectorAll('.i-msg-testo').forEach(ta => { allunga(ta); ta.oninput = () => allunga(ta); ta.onchange = () => { const i = +ta.dataset.i; messaggi[i].testo = ta.value.trim() || MESSAGGI_DEFAULT[i].testo; ta.value = messaggi[i].testo; allunga(ta); dbSalva(); }; });
      el.querySelectorAll('.msg-reset').forEach(btn => { btn.onclick = () => { const i = +btn.dataset.i; messaggi[i].testo = MESSAGGI_DEFAULT[i].testo; dbSalva(); disegnaImpostazioni(); }; });
    } },
  ]],
  ['Personalizza', [
    { id: 'comuni', nome: 'Lavori più comuni', valore: () => LAVORI_COMUNI.join(', ') || 'Nessuno', corpo: el => {
      listaModificabile(el, LAVORI_COMUNI, {
        segnaposto: 'Nuovo lavoro, es. Semina prato',
        maxVoci: 30,
        rinomina: (vecchio, nuovo) => { const i = LAVORI_STELLE.indexOf(vecchio); if (i >= 0) LAVORI_STELLE[i] = nuovo; },
        puoiTogliere: () => true,
        extraBtn: v => {
          const on = LAVORI_STELLE.includes(v);
          return `<button type="button" class="stella${on ? ' on' : ''}" data-stella="${sicuro(v)}" aria-label="${on ? 'Togli principale' : 'Imposta principale'}">★</button>`;
        },
      });
      el.querySelectorAll('.stella[data-stella]').forEach(b => {
        b.onclick = () => {
          const v = b.dataset.stella, i = LAVORI_STELLE.indexOf(v);
          if (i >= 0) { LAVORI_STELLE.splice(i, 1); }
          else {
            if (LAVORI_STELLE.length >= 3) avvisa('Al massimo 3 preferiti: togline uno prima');
            else LAVORI_STELLE.push(v);
          }
          disegnaImpostazioni();
        };
      });
      el.insertAdjacentHTML('beforeend', '<p class="imp-testo">★ = compare subito nel form (max 3). Gli altri si vedono con ···.</p>');
    } },
    { id: 'costirapidi', nome: 'Costi rapidi', valore: () => costiNomi().join(', '), corpo: el => {
      // (15/12) Tolto "Personale: costo all'ora": ogni persona ha il suo costo in "Chi ti aiuta" (di base 30 €)
      el.innerHTML = '<div id="i-rapidi"></div>';   // (16/12) Chi ti aiuta è andato in "Chi lavora con te"
      listaModificabile($('i-rapidi'), COSTI_RAPIDI, { segnaposto: 'Nuovo costo, es. Sale', rinomina: (v, n) => { lavori.forEach(l => ((l.costi && l.costi.voci) || []).forEach(x => { if (x.tipo === v) x.tipo = n; })); const s = costiStelle(), i = s.indexOf(v); if (i >= 0) s[i] = n; }, puoiTogliere: () => true,
        extraBtn: v => `<button type="button" class="stella${costiStelle().includes(v) ? ' on' : ''}" data-stellacosto="${sicuro(v)}" aria-label="Imposta principale">★</button>` });
      el.querySelectorAll('.stella[data-stellacosto]').forEach(b => {
        b.onclick = () => {
          const v = b.dataset.stellacosto, s = costiStelle(), i = s.indexOf(v);
          if (i >= 0) s.splice(i, 1);
          else if (s.length >= 3) return avvisa('Al massimo 3 preferiti: togline uno prima');
          else s.push(v);
          dbSalva(); disegnaImpostazioni();
        };
      });
      el.insertAdjacentHTML('beforeend', '<p class="imp-testo">I tasti "+" nella parte Costi di un lavoro. Le persone e il loro costo sono in <b>Chi lavora con te</b>.</p>');
    } },
    { id: 'tipispesa', nome: 'Tipi di spesa dell\'attività', valore: () => TIPI_SPESA.join(', '), corpo: el => {
      listaModificabile(el, TIPI_SPESA, {
        segnaposto: 'Nuovo tipo, es. Furgone',
        maxVoci: 30,
        rinomina: (v, n) => { speseRinominaTipo(v, n); const i = SPESE_STELLE.indexOf(v); if (i >= 0) SPESE_STELLE[i] = n; },
        puoiTogliere: () => TIPI_SPESA.length > 1 || 'Serve almeno un tipo',
        extraBtn: v => {
          const on = SPESE_STELLE.includes(v);
          return `<button type="button" class="stella${on ? ' on' : ''}" data-stellaspesa="${sicuro(v)}" aria-label="${on ? 'Togli principale' : 'Imposta principale'}">★</button>`;
        },
      });
      el.querySelectorAll('.stella[data-stellaspesa]').forEach(b => {
        b.onclick = () => {
          const v = b.dataset.stellaspesa, i = SPESE_STELLE.indexOf(v);
          if (i >= 0) SPESE_STELLE.splice(i, 1);
          else { if (SPESE_STELLE.length >= 3) avvisa('Al massimo 3 preferiti: togline uno prima'); else SPESE_STELLE.push(v); }
          disegnaImpostazioni();
        };
      });
      el.insertAdjacentHTML('beforeend', '<p class="imp-testo">★ = compare subito nella finestra spese (max 3). Gli altri si vedono con ···.</p>');
    } },
    // (16/12, scelta del titolare) Tolta "Durate dei lavori": la scelta della durata non c'è più. Resta solo quante ore fa una giornata
    { id: 'giornata', nome: 'Giornata di lavoro', valore: () => oreGiornata + ' ore', corpo: el => {
      el.innerHTML = contatore('giornata', 'Ore in una giornata di lavoro', oreGiornata + ' ore')
        + '<p class="imp-testo">Serve a capire quanto è pieno un giorno nel calendario.</p>';
      el.querySelectorAll('[data-k=giornata]').forEach(b => {
        b.onclick = () => { const v = oreGiornata + +b.dataset.d; if (v < 4 || v > 12) return; oreGiornata = v; disegnaImpostazioni(); };
      });
    } },
    // (15/12) Come il cronometro arrotonda le ore quando lo fermi
    { id: 'cronometro', nome: 'Cronometro', valore: () => (ARROTONDA_OPZ.find(o => o[0] === arrotondaCrono) || ARROTONDA_OPZ[0])[1], corpo: el => {
      const es = arrotondaOre(6 + 52 / 60);
      el.innerHTML = `<p class="imp-testo">Quando fermi il cronometro, le ore si arrotondano. Per esempio 6 h 52 min diventano <b>${fmtDurata(es)}</b>.</p>
        <div class="chips">${ARROTONDA_OPZ.map(([n, t]) => `<button type="button" class="chip${n === arrotondaCrono ? ' attivo' : ''}" data-arr="${n}" aria-pressed="${n === arrotondaCrono}">${t}</button>`).join('')}</div>
        <p class="imp-testo">Vale per le prossime volte. Le ore già segnate restano come sono: si cambiano nel lavoro.</p>`;
      el.querySelectorAll('[data-arr]').forEach(b => { b.onclick = () => { arrotondaCrono = +b.dataset.arr; dbSalva(); disegnaImpostazioni(); }; });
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
