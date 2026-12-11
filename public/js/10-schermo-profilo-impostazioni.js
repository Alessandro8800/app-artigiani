// Parte 10 di 11: schermo profilo impostazioni
// Qui dentro: Liste personalizzabili, miniature dei calendari, disegno dello schermo, profilo e impostazioni.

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

const tastoTavolozza = () => `<button type="button" class="piu-anello" aria-label="Un altro colore">${minianello}</button>`;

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
    { id: 'meteo', nome: 'Meteo nel calendario', valore: () => meteoAcceso ? `Acceso · ${zonaMeteo.nome} · ${meteoStato === 'ok' ? 'previsioni per 9 giorni' : meteoStato}` : 'Spento', corpo: el => {
      el.innerHTML = `<div class="notifica-testa"><span><strong>Mostra la pioggia nel calendario</strong><small>Caselle azzurre, gocce e millimetri</small></span>
          <button type="button" class="interruttore${meteoAcceso ? ' acceso' : ''}" id="i-meteo-acceso" role="switch" aria-checked="${meteoAcceso}" aria-label="Meteo nel calendario"><i></i></button></div>
        ${meteoAcceso ? '' : '<!--'}<p class="imp-testo">I giorni con pioggia prevista diventano azzurri nel calendario: azzurro chiaro = possibile (da ${String(PIOGGIA_POSSIBILE).replace('.', ',')} mm), azzurro forte = pioggia (da ${PIOGGIA_SICURA} mm), nelle ore di lavoro 7-19.</p>
        <p class="imp-testo">Previsioni per <b>${sicuro(zonaMeteo.nome)}</b>. La città si cambia in Profilo › La tua zona.</p>
        <button type="button" class="secondario" id="i-aggiorna-meteo">Aggiorna le previsioni</button>
        <p class="imp-testo">Previsioni di <b>MET Norway</b> (istituto meteorologico norvegese), gratuite, licenza CC BY 4.0.</p>${meteoAcceso ? '' : '-->'}`;
      $('i-meteo-acceso').onclick = () => { meteoAcceso = !meteoAcceso; tutto(); disegnaImpostazioni(); if (meteoAcceso && meteoStato !== 'ok') caricaMeteo(); };
      if (!meteoAcceso) return;
      $('i-aggiorna-meteo').onclick = caricaMeteo;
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
    { id: 'ritardi', nome: 'Ritardo nei pagamenti', valore: () => `Arancione dopo ${soglie.arancio} giorni · rosso dopo ${soglie.rosso}`, corpo: el => {
      el.innerHTML = contatore('arancio', 'Arancione dopo', `${soglie.arancio} giorni`) + contatore('rosso', 'Rosso dopo', `${soglie.rosso} giorni`) + '<p class="imp-testo">Arancione: è ora di mandare un messaggio leggero. Rosso: è ora di usare il messaggio urgente o di telefonare.</p>';
      el.querySelectorAll('.contatore button').forEach(b => {
        b.onclick = () => {
          const k = b.dataset.k, v = soglie[k] + +b.dataset.d;
          if (v < 1 || (k === 'arancio' && v >= soglie.rosso) || (k === 'rosso' && v <= soglie.arancio) || v > 180) return;
          soglie[k] = v; disegnaImpostazioni();
        };
      });
    } },
    { id: 'messaggi', nome: 'Messaggi per chi deve pagare', valore: () => firma ? `Firmato: ${firma} · ${messaggi.length} modelli` : `${messaggi.length} modelli pronti`, corpo: el => {
      el.innerHTML = `<label class="campo"><span>La tua firma</span><input id="i-firma" class="imp-input" value="${sicuro(firma)}" placeholder="Es. Marco, giardiniere"></label>
        <p class="imp-testo" style="margin-bottom:4px">{nome}, {importo}, {lavoro} e {firma} si scrivono da soli.</p>
        <div class="msg-carosello">
          ${messaggi.map((m, i) => `
            <div class="msg-card${i === messaggioAttivoIdx ? ' msg-card-attiva' : ''}">
              <div class="msg-card-top">
                <span class="msg-card-label">${sicuro(m.nome)}</span>
                <button type="button" class="msg-reset" data-i="${i}" title="Ripristina testo originale" aria-label="Ripristina testo originale">${iconaLinea('ripeti')}</button>
              </div>
              <textarea class="imp-input i-msg-testo" data-i="${i}" rows="4">${sicuro(m.testo)}</textarea>
              <button type="button" class="msg-salva${i === messaggioAttivoIdx ? ' attivo' : ''}" data-i="${i}">${i === messaggioAttivoIdx ? '✓ Attivo' : 'Salva e usa'}</button>
            </div>`).join('')}
        </div>`;
      $('i-firma').onchange = e => { firma = e.target.value.trim(); dbSalva(); disegnaImpostazioni(); };
      el.querySelectorAll('.i-msg-testo').forEach(ta => { ta.oninput = e => { const btn = el.querySelector(`.msg-reset[data-i="${ta.dataset.i}"]`); if (btn) btn.style.opacity = e.target.value ? '1' : '0.4'; }; });
      el.querySelectorAll('.msg-reset').forEach(btn => { btn.onclick = () => { const i = +btn.dataset.i; const ta = el.querySelector(`.i-msg-testo[data-i="${i}"]`); if (ta) { ta.value = MESSAGGI_DEFAULT[i].testo; messaggi[i].testo = MESSAGGI_DEFAULT[i].testo; dbSalva(); } }; });
      el.querySelectorAll('.msg-salva').forEach(btn => { btn.onclick = () => { const i = +btn.dataset.i; const ta = el.querySelector(`.i-msg-testo[data-i="${i}"]`); messaggi[i].testo = (ta?.value || '').trim() || MESSAGGI_DEFAULT[i].testo; messaggioAttivoIdx = i; dbSalva(); disegnaImpostazioni(); }; });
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
    { id: 'costirapidi', nome: 'Costi rapidi', valore: () => `Personale ${costoOrario} €/ora, ${costiNomi().join(', ')}`, corpo: el => {
      el.innerHTML = contatore('orario', 'Personale: costo all\'ora', `${costoOrario} €`) + '<div id="i-rapidi"></div>';
      el.querySelectorAll('[data-k=orario]').forEach(b => { b.onclick = () => { const v = costoOrario + +b.dataset.d; if (v < 1 || v > 200) return; costoOrario = v; disegnaImpostazioni(); }; });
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
      el.insertAdjacentHTML('beforeend', '<p class="imp-testo">I tasti "+" nella parte Costi di un lavoro. Il personale c\'è sempre: ore × costo all\'ora.</p>');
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
    { id: 'durata', nome: 'Durate dei lavori', valore: () => `${DURATE.map(nomeDurata).join(', ')} · di solito ${nomeDurata(durataSolita)}`, corpo: el => {
      const pieno = DURATE.length >= MAX_DURATE;
      el.innerHTML = `${contatore('giornata', 'Ore in una giornata di lavoro', `${oreGiornata} ore`)}
        <p class="imp-testo">Serve a capire quanto è pieno un giorno. Un lavoro più lungo di una giornata continua nei giorni di lavoro dopo.</p>
        <div class="imp-lista">${DURATE.map((o, i) => `<div class="durata-voce">
          <button type="button" class="stella${o === durataSolita ? ' attivo' : ''}" data-s="${i}" aria-label="Già scelta: ${nomeDurata(o)}" aria-pressed="${o === durataSolita}">★</button>
          <button type="button" class="durata-nome" data-m="${i}">${nomeDurata(o)}</button>
          <button type="button" class="togli" data-t="${i}" aria-label="Togli ${nomeDurata(o)}"${DURATE.length <= 1 || o === durataSolita ? ' disabled' : ''}>✕</button></div>`).join('')}
        </div>
        ${durataInModifica ? htmlEditorDurata(durataInModifica) : `<button type="button" class="secondario" id="i-durata-piu"${pieno ? ' disabled' : ''}>${pieno ? `Massimo ${MAX_DURATE} durate` : '+ Aggiungi una durata'}</button>`}
        <p class="imp-testo">★ = quella già scelta quando segni un nuovo lavoro.</p>`;
      const ordina = () => { const v = [...new Set(DURATE)].sort((a, b) => a - b); DURATE.splice(0, DURATE.length, ...v); };
      el.querySelectorAll('[data-k=giornata]').forEach(b => {
        b.onclick = () => { const v = oreGiornata + +b.dataset.d; if (v < 4 || v > 12) return; oreGiornata = v; disegnaImpostazioni(); };
      });
      el.querySelectorAll('.stella').forEach(b => { b.onclick = () => { durataSolita = DURATE[+b.dataset.s]; disegnaImpostazioni(); }; });
      el.querySelectorAll('.durata-nome').forEach(b => {
        b.onclick = () => { const i = +b.dataset.m; durataInModifica = { i, ...durataComeCampi(DURATE[i]) }; disegnaImpostazioni(); };
      });
      el.querySelectorAll('.togli').forEach(b => {
        b.onclick = () => { const i = +b.dataset.t, tolta = DURATE.splice(i, 1)[0]; durataInModifica = null; disegnaImpostazioni(); avvisa(`Tolta: ${nomeDurata(tolta)}`, { etichetta: 'Annulla', fai: () => { DURATE.push(tolta); ordina(); disegnaImpostazioni(); } }); };
      });
      const m = durataInModifica;
      if (m) {
        const leggi = () => { const n = $('dur-n'), g = $('dur-g'); if (n) m.n = n.value; if (g) m.g = g.value; };
        el.querySelectorAll('[data-u]').forEach(b => { b.onclick = () => { leggi(); m.unita = b.dataset.u; disegnaImpostazioni(); }; });
        $('dur-annulla').onclick = () => { durataInModifica = null; disegnaImpostazioni(); };
        $('dur-gm-btn').onclick = () => { leggi(); m.gmAperto = !m.gmAperto; disegnaImpostazioni(); };
        const gm = $('dur-gm');
        if (gm) gm.onchange = () => {
          const v = Math.round(parseFloat(String(gm.value).replace(',', '.')));
          if (v >= 1 && v <= 31) { datiAttivita.giorniMese = v; dbSalva(); avvisa(`Un mese conta ${v} giorni di lavoro`); }
          else avvisa('Scrivi un numero di giorni da 1 a 31');
          disegnaImpostazioni();
        };
        $('dur-ok').onclick = () => {
          leggi();
          const n = parseFloat(String(m.n).replace(',', '.')), g = Math.min(giorniMese() - 1, Math.max(0, Math.floor(parseFloat(m.g) || 0)));
          const ore = oreDaCampi(m.unita, n, g);
          if (!(ore > 0)) return avvisa('Scrivi una durata più grande di zero');
          if (DURATE.some((x, j) => x === ore && j !== m.i)) return avvisa('Questa durata c\'è già');
          if (m.i === 'nuova') DURATE.push(ore);
          else { if (DURATE[m.i] === durataSolita) durataSolita = ore; DURATE[m.i] = ore; }
          ordina(); durataInModifica = null; disegnaImpostazioni();
        };
      }
      const aggiungi = $('i-durata-piu');
      if (aggiungi) aggiungi.onclick = () => { durataInModifica = { i: 'nuova', unita: 'ore', n: '', g: 0 }; disegnaImpostazioni(); };
    } },
    // (24/11) "Tasse" spostata dentro "Il nome della tua attività", sotto l'IVA
  ]],
  ['Notifiche', [
    { id: 'vibrazione', nome: 'Vibrazione', valore: () => vibrazioneAttiva ? 'Attiva' : 'Disattivata', corpo: el => {
      el.innerHTML = `<p class="imp-testo">Il telefono vibra quando segni un lavoro fatto o un pagamento, quando elimini qualcosa e quando l'assistente ha capito quello che hai detto. Su iPhone la vibrazione non c'è.</p>
        <div class="notifica"><div class="notifica-testa"><span><strong>Vibrazione</strong></span>
          <button type="button" class="interruttore${vibrazioneAttiva ? ' acceso' : ''}" id="vib-toggle" role="switch" aria-checked="${vibrazioneAttiva}"><i></i></button></div></div>`;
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
          ${ANTHROPIC_KEY ? `<p class="imp-testo">${conCodice() ? 'Sul telefono c’è ancora la chiave vecchia: con il codice non serve più.' : 'Per ora l’assistente usa la chiave vecchia (…' + sicuro(ANTHROPIC_KEY.slice(-4)) + '). Quando metti il codice, usa quello.'}</p><button type="button" class="secondario" id="i-chiave-vecchia">Togli la chiave vecchia</button>` : ''}`;
        $('i-chiave').onclick = () => apriChiaveAI('impostazioni');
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
        <button class="salva" id="i-esporta">Salva una copia</button>
        <button class="secondario" id="i-carica">Ripristina da una copia</button>
        ${SUL_COMPUTER ? '<button class="secondario" id="i-demo">Carica dati di prova</button>' : ''}`;
      $('i-esporta').onclick = esportaCopia;
      $('i-carica').onclick = () => $('i-ripristina').click();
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
        <p class="imp-testo">Le frasi che dici a Parla e le richieste di preventivo passano da un piccolo server e arrivano all'assistente (Claude), solo per essere capite. <b>Non vengono salvate.</b></p>
        <p class="imp-testo">Il server tiene solo dei <b>conteggi</b>: quante frasi e quanti preventivi al giorno, e quanto costano. Servono per i limiti e per far funzionare bene l'assistente.</p>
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

const VOCI_PROFILO = [
  VOCE_DATI_ATT,
  GRUPPI_IMP.flatMap(g => g[1]).find(v => v.id === 'zona'),
];

function disegnaCorrente() {
  if ($('vista-profilo') && !$('vista-profilo').hidden) disegnaProfilo();
  else disegnaImpostazioni();
}

let rigaApertaProfilo = null;
// ======== PROFILO ========
function disegnaProfilo() {
  const conDone = VOCI_PROFILO.filter(v => v.done).length;
  const completati = VOCI_PROFILO.filter(v => v.done && v.done()).length;
  const progEl = $('profilo-progresso');
  if (progEl) progEl.innerHTML = `${completati} di ${conDone} completati`;
  const freccina = '<svg class="freccina" width="20" height="20" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $('profilo-elenco').innerHTML = VOCI_PROFILO.map(r => `
    <div class="imp-r${r.id === rigaApertaProfilo ? ' aperta' : ''}">
      <button type="button" class="imp-testa" data-id="${r.id}" aria-expanded="${r.id === rigaApertaProfilo}">
        <span><strong>${r.nome}</strong><small>${sicuro(r.valore())}</small></span>${freccina}
      </button>
      ${r.id === rigaApertaProfilo ? `<div class="imp-corpo" id="prc-${r.id}"></div>` : ''}
    </div>`).join('');
  $('profilo-elenco').querySelectorAll('.imp-testa').forEach(b => {
    b.onclick = () => { rigaApertaProfilo = rigaApertaProfilo === b.dataset.id ? null : b.dataset.id; disegnaProfilo(); if (rigaApertaProfilo) setTimeout(() => { const c = document.getElementById('prc-' + rigaApertaProfilo); if (c) c.closest('.imp-r')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); };
  });
  // Sotto: "Il lavoro" e "Personalizza" (senza ripetere le voci già in "Per l'assistente")
  const giaSopra = VOCI_PROFILO.map(v => v.id);
  const gruppi = GRUPPI_IMP.filter(([t]) => GRUPPI_NEL_PROFILO.includes(t))
    .map(([t, righe]) => [t, righe.filter(r => !giaSopra.includes(r.id))]);
  $('profilo-gruppi').innerHTML = htmlGruppiImp(gruppi, rigaApertaProfilo, 'prc-');
  $('profilo-gruppi').querySelectorAll('.imp-testa').forEach(b => {
    b.onclick = () => { rigaApertaProfilo = rigaApertaProfilo === b.dataset.id ? null : b.dataset.id; disegnaProfilo(); if (rigaApertaProfilo) setTimeout(() => { const c = document.getElementById('prc-' + rigaApertaProfilo); if (c) c.closest('.imp-r')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); };
  });
  const r = [...VOCI_PROFILO, ...gruppi.flatMap(g => g[1])].find(x => x.id === rigaApertaProfilo);
  if (r) r.corpo($('prc-' + r.id));
}

function _nascondiTutti() {
  ['calendario','clienti','conti','preventivi','impostazioni','profilo'].forEach(v => {
    const el = $('vista-' + v); if (el) el.hidden = true;
  });
  document.querySelectorAll('.barra button').forEach(x => x.classList.remove('attiva'));
}

function apriProfilo() {
  rigaApertaProfilo = null;
  _nascondiTutti();
  $('vista-profilo').hidden = false;
  disegnaProfilo();
  window.scrollTo(0, 0);
}

function apriImpostazioni(tornare) {
  rigaAperta = null;
  _nascondiTutti();
  $('vista-impostazioni').hidden = false;
  const btn = $('imp-torna-btn');
  btn.hidden = false;
  btn.onclick = typeof tornare === 'function' ? tornare : tornaAlCalendario;
  const label = $('imp-torna-label');
  if (label) label.textContent = 'Indietro';   // (24/11) solo "Indietro", senza dire dove
  disegnaImpostazioni();
  window.scrollTo(0, 0);
}

function tornaAlCalendario() {
  _nascondiTutti();
  $('vista-calendario').hidden = false;
  const primo = document.querySelector('.barra button[data-vista="calendario"]');
  if (primo) primo.classList.add('attiva');
  window.scrollTo(0, 0);
}

// (24/11) Questi gruppi stanno nel Profilo (te e il tuo lavoro); nelle Impostazioni resta solo l'app
const GRUPPI_NEL_PROFILO = ['Il lavoro', 'Personalizza'];

// I gruppi a righe che si aprono (stesso disegno in Impostazioni e Profilo)
function htmlGruppiImp(gruppi, aperta, prefisso) {
  const freccina = '<svg class="freccina" width="20" height="20" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const chkSvg = ok => ok
    ? '<svg class="imp-h-chk" width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--foglia)" stroke-width="2.5"/><path d="M8 12l3 3 5-5" fill="none" stroke="var(--foglia)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg class="imp-h-chk imp-h-chk-no" width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--linea)" stroke-width="1.8" stroke-dasharray="4 3"/></svg>';
  return gruppi.map(([titolo, righe]) => {
    const haCheck = righe.some(r => r.done);
    const tuttiOk = haCheck && righe.filter(r => r.done).every(r => r.done());
    return `<div class="imp-gruppo righe">
      <h2 class="${haCheck ? 'imp-h2-chk' : ''}">${titolo}${haCheck ? chkSvg(tuttiOk) : ''}</h2>
      ${righe.map(r => `
      <div class="imp-r${r.id === aperta ? ' aperta' : ''}">
        <button type="button" class="imp-testa" data-id="${r.id}" aria-expanded="${r.id === aperta}"><span><strong>${r.nome}</strong><small>${sicuro(r.valore())}</small></span>${freccina}</button>
        ${r.id === aperta ? `<div class="imp-corpo" id="${prefisso}${r.id}"></div>` : ''}
      </div>`).join('')}
    </div>`;
  }).join('');
}

// ======== IMPOSTAZIONI ========
function disegnaImpostazioni() {
  dbSalva();   // ogni modifica alle Impostazioni passa di qui: salvo subito sul telefono
  // Molte voci, dopo una modifica, ridisegnano "le impostazioni": se sono aperte nel Profilo, ridisegno quello
  if ($('vista-profilo') && !$('vista-profilo').hidden) return disegnaProfilo();
  const solaApp = GRUPPI_IMP.filter(([t]) => !GRUPPI_NEL_PROFILO.includes(t));
  $('i-elenco').innerHTML = htmlGruppiImp(solaApp, rigaAperta, 'ic-');
  $('i-elenco').querySelectorAll('.imp-testa').forEach(b => { b.onclick = () => { rigaAperta = rigaAperta === b.dataset.id ? null : b.dataset.id; disegnaImpostazioni(); if (rigaAperta) setTimeout(() => { const c = document.getElementById('ic-' + rigaAperta); if (c) c.closest('.imp-r')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); }; });
  const r = solaApp.flatMap(g => g[1]).find(x => x.id === rigaAperta);
  if (r) r.corpo($('ic-' + r.id));
}

// Copia dei dati: un file da salvare o mandare a sé stessi
// (4/12) Versione 2: dentro c'è TUTTO quello che è salvato sul telefono ("archivio"): anche preventivi, prezzi del
// questionario, Profilo, note rapide, spese che si ripetono, conferme. Prima mancavano e con un ripristino si perdevano.
// Le parti della versione 1 restano, così anche una copia nuova si legge come prima.
// (7/12) Ogni quanto ricordare la copia: una settimana. Serve solo quando ci sono già dei lavori veri.
const GIORNI_COPIA = 7;
function copiaDaFare() {
  if (lavori.filter(l => !l.iniziale && !l.memo).length < 3) return null;
  if (!ultimaCopia) return { giorni: null };
  const g = Math.round((OGGI - daIso(ultimaCopia)) / 86400000);
  return g >= GIORNI_COPIA ? { giorni: g } : null;
}
async function datiDellaCopia() {
  let archivio = [];
  try { archivio = await ARCHIVIO.leggiTutto(); } catch (e) {}
  return { versione: 2, salvato: new Date().toISOString(), lavori, pagamenti, extra, spese, impostazioni: { TIPI, TIPI_SPESA, SPESE_STELLE, COSTI_RAPIDI, costoOrario, LAVORI_COMUNI, LAVORI_STELLE, giorniLavoro, soglie, durataSolita, coloriMiei, DURATE, oreGiornata }, archivio };
}
// (7/12) Sul telefono la copia si manda subito dove vuoi (WhatsApp a te stesso, Drive, email) con il menu
// "Condividi". Il file è un .txt perché Android non lascia condividere i .json; dentro è lo stesso.
// Se il telefono non sa condividere file, si scarica nei Download come prima.
async function esportaCopia() {
  dbSalva();
  const testo = JSON.stringify(await datiDellaCopia());
  const nome = `copia-lavori-${tra(0)}`;
  let come = '';
  try {
    const file = new File([testo], nome + '.txt', { type: 'text/plain' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Copia dei dati', text: `Copia dei dati dell'app, ${dataBreve(tra(0))}` });
      come = 'condivisa';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') { avvisa('Copia non salvata'); return; }   // ha chiuso il menu Condividi
  }
  if (!come) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    a.download = nome + '.json';
    a.click(); URL.revokeObjectURL(a.href);
    come = 'scaricata';
  }
  ultimaCopia = tra(0); dbSalva();   // (7/12) prima la data non veniva salvata
  if (!$('vista-impostazioni').hidden) disegnaImpostazioni();
  aggiornaAvvisi();
  avvisa(come === 'condivisa' ? 'Copia salvata' : 'Copia salvata nei Download: mandala a te stesso');
}

// Una domanda con due tasti (Sì / No): restituisce true o false
function chiediConferma({ titolo, testo, si, no = 'Annulla', pericolo = false }) {
  return new Promise(risolvi => {
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box"><h4>${sicuro(titolo)}</h4><p>${sicuro(testo)}</p>
      <button type="button" class="${pericolo ? 'pericolo' : 'salva'}" data-r="1">${sicuro(si)}</button><button type="button" class="secondario" data-r="0">${sicuro(no)}</button></div>`;
    const chiudi = r => { pop.remove(); risolvi(r); };
    pop.onclick = e => { const b = e.target.closest('[data-r]'); if (b) chiudi(b.dataset.r === '1'); else if (e.target === pop) chiudi(false); };
    document.body.appendChild(pop);
  });
}
// (7/12) Come chiediConferma, ma con più scelte (una per riga): restituisce il valore scelto, o null con Annulla
function chiediSceltaTra({ titolo, testo, scelte, no = 'Annulla' }) {
  return new Promise(risolvi => {
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box"><h4>${sicuro(titolo)}</h4>${testo ? `<p>${sicuro(testo)}</p>` : ''}
      ${scelte.map((s, i) => `<button type="button" class="secondario scelta-tra-voce" data-i="${i}"><b>${sicuro(s.testo)}</b>${s.sotto ? `<small>${sicuro(s.sotto)}</small>` : ''}</button>`).join('')}
      <button type="button" class="secondario" data-i="-1">${sicuro(no)}</button></div>`;
    const chiudi = v => { pop.remove(); risolvi(v); };
    pop.onclick = e => { const b = e.target.closest('[data-i]'); if (b) chiudi(+b.dataset.i >= 0 ? scelte[+b.dataset.i].valore : null); else if (e.target === pop) chiudi(null); };
    document.body.appendChild(pop);
  });
}
// (7/12) Scegli l'ora: due rotelle (ore e minuti a passi di 5) che scorrono su e giù, nello stile dell'app.
// Prende il posto dell'orologio del telefono/computer, che era una lista brutta e diversa su ogni telefono.
// Restituisce "HH:MM" o null (Annulla / tocco fuori).
const ORA_RIGA = 52;   // altezza di una riga delle rotelle (uguale al CSS)
function chiediOra(valore, { titolo = 'A che ora?' } = {}) {
  return new Promise(risolvi => {
    const [h0, m0] = /^\d{2}:\d{2}$/.test(valore || '') ? valore.split(':').map(Number) : [8, 0];
    const ore = Array.from({ length: 24 }, (_, i) => i), minuti = Array.from({ length: 12 }, (_, i) => i * 5);
    const colonna = (voci, cls) => `<div class="ora-ruota ${cls}"><div class="ora-ruota-voci">${voci.map((v, i) => `<div class="ora-ruota-voce" data-i="${i}">${String(v).padStart(2, '0')}</div>`).join('')}</div></div>`;
    const pop = document.createElement('div');
    pop.className = 'prev-info-pop';
    pop.innerHTML = `<div class="prev-info-box ora-box"><h4>${sicuro(titolo)}</h4>
      <div class="ora-ruote"><div class="ora-fascia"></div>${colonna(ore, 'ruota-ore')}<b class="ora-due-punti">:</b>${colonna(minuti, 'ruota-minuti')}</div>
      <button type="button" class="salva" data-esito="si">Va bene</button><button type="button" class="secondario" data-esito="no">Annulla</button></div>`;
    document.body.appendChild(pop);
    const [rO, rM] = pop.querySelectorAll('.ora-ruota');
    const indice = r => Math.max(0, Math.min(r.querySelectorAll('.ora-ruota-voce').length - 1, Math.round(r.scrollTop / ORA_RIGA)));
    const evidenzia = r => { const i = indice(r); r.querySelectorAll('.ora-ruota-voce').forEach((v, j) => v.classList.toggle('scelta', j === i)); };
    [rO, rM].forEach(r => {
      r.addEventListener('scroll', () => evidenzia(r), { passive: true });
      r.onclick = e => { const v = e.target.closest('.ora-ruota-voce'); if (v) r.scrollTo({ top: +v.dataset.i * ORA_RIGA, behavior: 'smooth' }); };
    });
    rO.scrollTop = h0 * ORA_RIGA;
    rM.scrollTop = Math.min(11, Math.round(m0 / 5)) * ORA_RIGA;
    evidenzia(rO); evidenzia(rM);
    const chiudi = v => { pop.remove(); risolvi(v); };
    pop.onclick = e => {
      const b = e.target.closest('[data-esito]');
      if (b) chiudi(b.dataset.esito === 'si' ? `${String(ore[indice(rO)]).padStart(2, '0')}:${String(minuti[indice(rM)]).padStart(2, '0')}` : null);
      else if (e.target === pop) chiudi(null);
    };
  });
}
// Ogni <input type="time"> dell'app apre le rotelle: l'ora scelta va nel campo e parte "change" (come per le date)
document.addEventListener('pointerdown', e => { if (e.target.closest('input[type=time]')) e.preventDefault(); }, true);
document.addEventListener('click', e => {
  const inp = e.target.closest('input[type=time]'); if (!inp) return;
  e.preventDefault();
  chiediOra(inp.value).then(v => { if (v) { inp.value = v; inp.dispatchEvent(new Event('change', { bubbles: true })); } });
}, true);
const contaCopia = d => {
  const nomi = new Set([...(d.lavori || []).filter(l => l && !l.memo), ...(d.pagamenti || [])].map(x => x && x.nome).filter(Boolean));   // contati allo stesso modo nella copia e sul telefono
  return `${nomi.size} clienti, ${(d.lavori || []).filter(l => l && !l.memo).length} lavori, ${(d.pagamenti || []).length} pagamenti`;
};
$('i-ripristina').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) ripristinaDaFile(f); };
// (10/12) Usata anche dalla copia arrivata con Condividi (WhatsApp → l'app): vedi leggiCopiaCondivisa
async function ripristinaDaFile(f) {
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.lavori) || !Array.isArray(d.pagamenti)) throw new Error();
    // (7/12) Prima di sostituire tutto, si chiede: si vede di che giorno è la copia e cosa c'è dentro
    const giorno = d.salvato && !isNaN(new Date(d.salvato)) ? new Date(d.salvato).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : 'senza data';
    const ok = await chiediConferma({ titolo: 'Ripristinare questa copia?',
      testo: `Copia del ${giorno}: ${contaCopia(d)}.\n\nPrende il posto di tutto quello che c'è adesso sul telefono (${contaCopia({ lavori, pagamenti })}). Non si può annullare.`,
      si: 'Sì, ripristina', pericolo: true });
    if (!ok) return;
    // Copia completa (versione 2): si rimette tutto com'era e l'app si riapre
    if (Array.isArray(d.archivio) && d.archivio.some(r => r && r.chiave === 'lavori')) {
      await ARCHIVIO.sostituisciTutto(d.archivio.filter(r => r && typeof r.chiave === 'string'));
      avvisa(`Dati ripristinati: ${d.lavori.length} lavori. L'app si riapre…`);
      setTimeout(() => location.reload(), 1200);
      return;
    }
    lavori.splice(0, lavori.length, ...d.lavori);
    pagamentiSostituisci(d.pagamenti);
    Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, d.extra || {});
    const im = d.impostazioni;
    if (im) {
      if (im.TIPI) TIPI.splice(0, TIPI.length, ...im.TIPI);
      if (im.TIPI_SPESA) TIPI_SPESA.splice(0, TIPI_SPESA.length, ...im.TIPI_SPESA);
      if (Array.isArray(d.spese)) speseSostituisci(d.spese);
      if (im.COSTI_RAPIDI) COSTI_RAPIDI.splice(0, COSTI_RAPIDI.length, ...im.COSTI_RAPIDI);
      if (im.costoOrario) costoOrario = im.costoOrario;
      if (im.LAVORI_COMUNI) LAVORI_COMUNI.splice(0, LAVORI_COMUNI.length, ...im.LAVORI_COMUNI);
      if (im.LAVORI_STELLE) LAVORI_STELLE.splice(0, LAVORI_STELLE.length, ...im.LAVORI_STELLE);
      if (im.SPESE_STELLE) SPESE_STELLE.splice(0, SPESE_STELLE.length, ...im.SPESE_STELLE);
      if (Array.isArray(im.giorniLavoro)) im.giorniLavoro.forEach((v, i) => (giorniLavoro[i] = v));
      if (im.soglie) Object.assign(soglie, im.soglie);
      if (im.DURATE) DURATE.splice(0, DURATE.length, ...im.DURATE);
      if (im.oreGiornata) oreGiornata = im.oreGiornata;
      if (typeof im.durataSolita === 'number') durataSolita = im.durataSolita;
      if (im.coloriMiei) coloriMiei.splice(0, coloriMiei.length, ...im.coloriMiei);
    }
    aggiornaTipoAzienda(); dbSalva();   // una copia vecchia può avere ancora il tipo "Fabbrica"
    tutto(); disegnaImpostazioni();
    avvisa(`Dati ripristinati: ${lavori.length} lavori`);
  } catch { avvisa('Questo file non è una copia dei dati: cerca quello che si chiama «copia-lavori-…»'); }
}
async function caricaDatiDemo() {
  try {
    const r = await fetch('./demo-dati.json');
    if (!r.ok) throw new Error();
    const d = await r.json();
    if (!Array.isArray(d.lavori) || !Array.isArray(d.pagamenti)) throw new Error();
    lavori.splice(0, lavori.length, ...d.lavori);
    pagamentiSostituisci(d.pagamenti);
    Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, d.extra || {});
    const im = d.impostazioni;
    if (im) {
      if (im.TIPI) TIPI.splice(0, TIPI.length, ...im.TIPI);
      if (im.TIPI_SPESA) TIPI_SPESA.splice(0, TIPI_SPESA.length, ...im.TIPI_SPESA);
      if (Array.isArray(d.spese)) speseSostituisci(d.spese);
      if (im.COSTI_RAPIDI) COSTI_RAPIDI.splice(0, COSTI_RAPIDI.length, ...im.COSTI_RAPIDI);
      if (im.costoOrario) costoOrario = im.costoOrario;
      if (im.LAVORI_COMUNI) LAVORI_COMUNI.splice(0, LAVORI_COMUNI.length, ...im.LAVORI_COMUNI);
      if (im.LAVORI_STELLE) LAVORI_STELLE.splice(0, LAVORI_STELLE.length, ...im.LAVORI_STELLE);
      if (im.SPESE_STELLE) SPESE_STELLE.splice(0, SPESE_STELLE.length, ...im.SPESE_STELLE);
      if (Array.isArray(im.giorniLavoro)) im.giorniLavoro.forEach((v, i) => (giorniLavoro[i] = v));
      if (im.soglie) Object.assign(soglie, im.soglie);
      if (im.DURATE) DURATE.splice(0, DURATE.length, ...im.DURATE);
      if (im.oreGiornata) oreGiornata = im.oreGiornata;
      if (typeof im.durataSolita === 'number') durataSolita = im.durataSolita;
      if (im.coloriMiei) coloriMiei.splice(0, coloriMiei.length, ...im.coloriMiei);
    }
    aggiornaTipoAzienda(); dbSalva();   // una copia vecchia può avere ancora il tipo "Fabbrica"
    tutto(); disegnaImpostazioni();
    avvisa(`Dati ripristinati: ${lavori.length} lavori`);
  } catch { avvisa('I dati di prova non si sono caricati'); }
}
// ---- Autocompletamento indirizzo (Nominatim / OpenStreetMap — gratuito, nessuna chiave) ----
// La zona usata è quella già impostata per il meteo (Impostazioni → Meteo → usa posizione GPS)
let _doveTimer = null, _doveAbort = null;
const _doveCache = new Map();  // cache in memoria per la sessione

async function _nomFetch(q, bounded, signal) {
  const { lat, lon } = zonaMeteo;
  const dl = 0.72, dL = 1.04;   // box ~80 km: copre tutta la provincia e confinanti
  const vb = `${lon-dL},${lat+dl},${lon+dL},${lat-dl}`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=it&limit=5&addressdetails=1&viewbox=${vb}&bounded=${bounded}`;
  const r = await fetch(url, { signal, headers: { 'Accept-Language': 'it,en' } });
  return r.json();
}

// Vie mentre scrivi: Photon (OpenStreetMap, gratis) capisce le parole a metà ("via garib") e mette
// per prime quelle vicine alla tua zona. Restituisce testi pronti: "Via Garibaldi 5, Conegliano".
// Numero civico in fondo: "via Roma 12", "12/a", "12 bis", "12a"
const RE_CIVICO = /^(.*\D)[\s,]+(\d{1,4}\s*(?:[\/\-]?\s*[a-z]{1,3}|bis|ter)?)\s*$/i;

async function _photonVie(q, signal) {
  const { lat, lon } = zonaMeteo;
  // Con il civico: cerco la VIA vicina senza numero, poi rimetto il numero scritto.
  // (Molti civici non sono sulle mappe: cercandoli si perderebbe il numero o uscirebbero paesi lontani.)
  const mc = q.match(RE_CIVICO);
  const civico = mc ? mc[2].replace(/\s+/g, '') : '';
  const cerca = mc ? mc[1].trim() : q;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(cerca)}&limit=10&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&location_bias_scale=0.5&bbox=6.6,35.4,18.6,47.1`;
  const r = await fetchConTempo(url, { signal });   // (9/12) se Photon non risponde, si passa a Nominatim
  if (!r.ok) throw new Error(r.status);
  const testi = [];
  for (const f of (await r.json()).features) {
    const p = f.properties;
    if (p.countrycode !== 'IT') continue;
    // Solo strade vere (niente fermate dell'autobus, che OpenStreetMap mette tra le "highway")
    const STRADE = ['residential', 'primary', 'secondary', 'tertiary', 'unclassified', 'living_street', 'pedestrian', 'service', 'track', 'trunk', 'road', 'primary_link', 'secondary_link', 'tertiary_link'];
    if (p.osm_key === 'highway' && !STRADE.includes(p.osm_value)) continue;
    const via = p.osm_key === 'highway' ? p.name : p.street;    // una strada, oppure un indirizzo con la sua via
    const paese = p.city || p.town || p.village || p.district || p.county || '';
    if (!via) continue;
    const numero = civico || p.housenumber || '';   // il numero scritto vale sempre di più
    const t = [via + (numero ? ' ' + numero : ''), paese].filter(Boolean).join(', ');
    if (!testi.includes(t)) testi.push(t);
  }
  return testi.slice(0, 5);
}

async function _nomCerca(q) {
  if (_doveAbort) _doveAbort.abort();
  _doveAbort = new AbortController();
  const signal = _doveAbort.signal;  // cattura prima che arrivi una nuova chiamata
  const key = normalizza(q) + '|' + zonaMeteo.nome;
  if (_doveCache.has(key)) return _doveCache.get(key);
  let ris = [];
  try { ris = await _photonVie(q, signal); } catch (e) { if (e.name === 'AbortError') throw e; }
  // Riserva: il servizio di prima (vuole il nome quasi intero). Prima qui intorno, poi tutta Italia.
  if (!ris.length) {
    let nom = await _nomFetch(q, 1, signal);
    if (!nom.length) nom = await _nomFetch(q, 0, signal);
    ris = [...new Set(nom.map(_doveFormatta))];
  }
  if (_doveCache.size > 60) _doveCache.delete(_doveCache.keys().next().value);
  _doveCache.set(key, ris);
  return ris;
}

function _doveFormatta(r) {
  const a = r.address || {};
  const via = a.road || a.pedestrian || a.path || '';
  const num = a.house_number || '';
  const loc = a.city || a.town || a.village || a.municipality || '';
  if (via) return [via + (num ? ' ' + num : ''), loc].filter(Boolean).join(', ');
  return r.display_name.split(',').slice(0, 2).join(',').trim();
}

function _doveAvviaAutocomplete() {
  const input = $('f-dove');
  const wrap = $('campo-dove');
  const nascondi = () => wrap.querySelector('.dove-suggerimenti')?.remove();

  input.addEventListener('input', () => {
    clearTimeout(_doveTimer);
    nascondi();
    const q = input.value.trim();
    if (q.length < 3) return;
    _doveTimer = setTimeout(async () => {
      try {
        const ris = await _nomCerca(q);
        nascondi();
        if (!ris.length) return;
        const sg = document.createElement('div');
        sg.className = 'dove-suggerimenti';
        ris.forEach(r => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'dove-suggerimento';
          btn.textContent = r; // già pronto, con il paese: così anche Maps la trova giusta
          btn.onmousedown = e => e.preventDefault();
          btn.onclick = () => { input.value = btn.textContent; nascondi(); };
          sg.appendChild(btn);
        });
        wrap.appendChild(sg);
      } catch { /* abort o rete assente */ }
    }, 300);
  });

  input.addEventListener('blur', () => setTimeout(nascondi, 150));
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) nascondi(); });
}

// Converte data/ora in linguaggio naturale italiano in {data: 'AAAA-MM-GG', ora: 'HH:MM'}
function parsaDataOra(testo) {
  if (!testo) return { data: null, ora: null };
  const basso = testo.toLowerCase();
  const adesso = new Date();
  let data = null, ora = null, passata = null;
  const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const RE_MESI = MESI.join('|');
  // Ora ("alle 9", "alle 14:30") — ma non "al 25 novembre", che è una data
  const mOra = basso.match(new RegExp(`alle?\\s+(\\d{1,2})(?::(\\d{2}))?\\b(?!\\s*°?\\s*(?:${RE_MESI}))`));
  if (mOra && +mOra[1] <= 23) {
    ora = mOra[1].padStart(2, '0') + ':' + (mOra[2] || '00').padStart(2, '0');
  }   // (7/12) "mattina"/"pomeriggio" da soli non danno un'ora
  // Formato HH:MM diretto
  if (!ora) { const mHM = basso.match(/\b(\d{1,2}):(\d{2})\b/); if (mHM) ora = mHM[1].padStart(2,'0') + ':' + mHM[2]; }
  // Data
  const oggiMezzanotte = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate());
  const GIORNI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, quindici: 15 };
  // Date assolute: "25 novembre", "1° dicembre", "primo dicembre"
  // anche "22 di novembre"
  let mData = basso.match(new RegExp(`\\b(\\d{1,2}|primo)\\s*°?\\s+(?:di\\s+)?(${RE_MESI})\\b`));
  // "22/11", "il 22-11" (solo se il testo è proprio una data, non una frase intera)
  const mNum = basso.trim().match(/^(?:il\s+|per il\s+)?(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*\d{2,4})?$/);
  if (!mData && mNum && +mNum[2] >= 1 && +mNum[2] <= 12) mData = [null, mNum[1], MESI[+mNum[2] - 1]];
  // "il 22", "il giorno 22" → il prossimo 22 (questo mese, o il mese dopo se è già passato)
  // "22 di questo mese" → questo mese; "5 del mese prossimo" / "5 del prossimo mese" → il mese dopo
  const mGiorno = basso.trim().match(/^(?:per\s+)?(?:il\s+)?(?:giorno\s+)?(\d{1,2})(?:\s+(?:di|del)?\s*(questo mese|mese corrente|mese prossimo|prossimo mese))?$/);
  if (!mData && mGiorno && +mGiorno[1] >= 1 && +mGiorno[1] <= 31) {
    const g = +mGiorno[1], quale = mGiorno[2] || '';
    const d = new Date(adesso.getFullYear(), adesso.getMonth() + (quale.includes('prossimo') ? 1 : 0), g);
    if (!quale && d < oggiMezzanotte) d.setMonth(d.getMonth() + 1);
    if (d.getDate() === g) mData = [null, String(g), MESI[d.getMonth()], d.getFullYear()];
  }
  // "tra 3 giorni", "fra una settimana", "tra due settimane"
  const mTra = basso.match(/\b(?:tra|fra)\s+(\d{1,2}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici)\s+(giorn[oi]|settiman[ae])\b/);
  const prossimaSett = /\b(?:prossima settimana|settimana prossima)\b/.test(basso);
  if (mData) {
    const giorno = mData[1] === 'primo' ? 1 : parseInt(mData[1], 10);
    const mese = MESI.indexOf(mData[2]);
    const d = new Date(mData[3] || adesso.getFullYear(), mese, giorno);
    if (d.getMonth() === mese) {                                   // scarta date impossibili (31 aprile)
      if (d < oggiMezzanotte) {
        // Già passata quest'anno. Se è passata da poco (meno di 4 mesi: "20 ottobre" detto il 21 novembre)
        // è quasi certamente un errore: lo segnalo con "passata". Altrimenti vale l'anno prossimo ("3 gennaio").
        if (oggiMezzanotte - d <= 120 * 86400000) passata = iso(d);
        d.setFullYear(d.getFullYear() + 1);
      }
      data = iso(d);
    }
  } else if (mTra) {
    const n = NUMERI[mTra[1]] || parseInt(mTra[1], 10);
    const d = new Date(oggiMezzanotte);
    d.setDate(d.getDate() + (mTra[2].startsWith('settiman') ? n * 7 : n));
    data = iso(d);
  } else if (prossimaSett) {
    // "lunedì della prossima settimana" → quel giorno nella settimana dopo; da sola → tra 7 giorni
    const i = GIORNI.findIndex(g => basso.includes(g));
    const d = new Date(oggiMezzanotte);
    if (i >= 0) {
      const lunediProssimo = (8 - d.getDay()) % 7 || 7;              // giorni che mancano a lunedì prossimo
      d.setDate(d.getDate() + lunediProssimo + ((i + 6) % 7));       // lunedì = 0 … domenica = 6
    } else {
      d.setDate(d.getDate() + 7);
    }
    data = iso(d);
  } else if (basso.includes('oggi')) {
    data = iso(adesso);
  } else if (basso.includes('dopodomani')) {
    const d = new Date(adesso); d.setDate(d.getDate() + 2); data = iso(d);
  } else if (basso.includes('domani')) {
    const d = new Date(adesso); d.setDate(d.getDate() + 1); data = iso(d);
  } else {
    for (let i = 0; i < GIORNI.length; i++) {
      if (basso.includes(GIORNI[i])) {
        const d = new Date(adesso);
        const diff = (i - d.getDay() + 7) % 7 || 7;
        d.setDate(d.getDate() + diff);
        data = iso(d);
        break;
      }
    }
  }
  return { data, ora, passata };
}

// Estrae un indirizzo da testo libero (note vocali) — usata dall'AI quando elabora nuovi clienti
// Tema, colore e grandezza del testo scelti nelle Impostazioni: ora si ricordano (prima si perdevano a ogni apertura)
function ricordaAspetto() { try { localStorage.setItem('aspetto', JSON.stringify({ tema, accento, accentoMio, testo, vibrazione: vibrazioneAttiva })); } catch (e) {} }
// (7/12) Colore "Altro": dal colore della tavolozza ("hsl(h, s%, l%)" o un grigio "#rrggbb") teniamo tinta, vivacità
// e luce, ma la luce resta tra 28 e 45: le scritte bianche sui tasti si leggono sempre (nel tema scuro la decide l'app)
function accentoDaColore(c) {
  let h = 0, s = 0, l = 30;
  const m = String(c).match(/hsl\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/);
  if (m) { h = +m[1]; s = +m[2]; l = +m[3]; }
  else if (/^#[0-9a-f]{6}$/i.test(c)) {
    const n = parseInt(c.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    l = (max + min) / 2 * 100;
    if (d) { s = d / (1 - Math.abs(max + min - 1)) * 100; h = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
  }
  return [Math.round(h), Math.round(s), Math.round(Math.min(45, Math.max(28, l)))];
}
// Vibrazione leggera e breve (Fatto, Pagato, Elimina, pressione lunga). Si spegne da Impostazioni → Vibrazione.
function vibra(ms = 12) { if (vibrazioneAttiva && navigator.vibrate) navigator.vibrate(ms); }
// Due colpi brevi = fatto, pagato (come la conferma dei telefoni). Uno più lungo = stai eliminando.
function vibraConferma() { vibra([18, 60, 28]); }
function vibraElimina() { vibra(40); }
try {
  const a = JSON.parse(localStorage.getItem('aspetto') || '{}');
  if (typeof a.vibrazione === 'boolean') vibrazioneAttiva = a.vibrazione;
  if (Array.isArray(a.accentoMio) && a.accentoMio.length === 3) accentoMio = a.accentoMio;
  if (ACCENTI[a.accento] || (a.accento === 'mio' && accentoMio)) accento = a.accento;
  // (7/12) Terracotta e Ottanio tolti: chi li aveva li ritrova come colore "Altro", identici
  else if (a.accento === 'terracotta') { accento = 'mio'; accentoMio = [16, 50, 30]; }
  else if (a.accento === 'ottanio') { accento = 'mio'; accentoMio = [186, 45, 30]; }
  if (TEMI[a.tema]) { tema = a.tema; if (tema !== 'auto') document.documentElement.dataset.theme = tema; }
  if (TESTI[a.testo]) { testo = a.testo; document.documentElement.style.fontSize = (TESTI[testo][1] * 100) + '%'; }
} catch (e) {}
applicaAccento();
// (7/12) La barra in alto del telefono prende il colore dello sfondo dell'app (prima era il verde della prima versione)
function coloreBarraTelefono() {
  const m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
  const c = getComputedStyle(document.documentElement).getPropertyValue('--sfondo').trim();
  if (c) m.setAttribute('content', c);
}
coloreBarraTelefono();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', coloreBarraTelefono);
// Tasto Salva: al tocco manda un'onda di luce (solo un effetto, non cambia cosa fa il tasto)
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.salva');
  if (!b || b.disabled) return;
  b.classList.remove('premuto'); void b.offsetWidth; b.classList.add('premuto');
});
