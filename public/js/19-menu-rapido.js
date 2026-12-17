// ======== MENU RAPIDO (6/12, idea del titolare) ========
// Tenendo premuto su un cliente (pagina Clienti) o sulla carta di un lavoro (calendario) si apre un menu piccolo:
// Chiama, WhatsApp, Portami lì, Apri il lavoro, Apri la scheda, Nuovo lavoro. Niente tasti in più sulle righe:
// l'elenco resta pulito. Il gesto è spiegato nella guida completa (articolo "Tenere premuto").

const IC_MENU = {
  tel: '<path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 006.5 6.5l1.5-2 4 1.5V19a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  wa: IC_WHATSAPP.replace(/^<svg[^>]*>|<\/svg>$/g, ''),   // (6/12) il simbolo di WhatsApp, come nella scheda
  vai: '<path d="M3 11l18-8-8 18-2-8z"/>',
  apri: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/>',
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
  ok: '<path d="M4 12.5l5 5L20 6.5"/>',
  dafare: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  modifica: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  cestino: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  sposta: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M10 15h5M13 13l2 2-2 2"/>',
};
function vociMenuRapido(nome, lavoro = null) {
  const c = datiCliente(nome), tel = primoTel(c.tel), dove = (lavoro && lavoro.dove) || c.dove;
  const voci = [];
  // (17/12 sera, prova prove/home-tutto) Un solo menu tenendo premuta la carta: in cima Fatto e Sposta (prima stavano in un menu a parte)
  if (lavoro && !lavoro.memo) {
    if (lavoro.fatto) voci.push({ ic: 'dafare', t: 'Rimetti da fare', sotto: lavoro.cosa || 'Lavoro', fai: () => { lavoroSegnaFatto(lavoro, false); tutto(); avvisa(`${lavoro.nome}: di nuovo da fare`); } });
    else voci.push({ ic: 'ok', t: 'Segna come fatto', sotto: lavoro.prezzo ? euro(lavoro.prezzo) + ' da incassare' : 'ti chiedo il prezzo', fai: () => { const c = document.querySelector(`#agenda .lavoro[data-id="${lavoro.id}"]`) || document.createElement('div'); c.dataset.id = lavoro.id; segnaFatto(c); } });
    if (!lavoro.fatto) voci.push({ ic: 'sposta', t: 'Sposta', sotto: 'Scegli il giorno nuovo', fai: () => apriCalSposta(lavoro.id) });
  }
  if (tel) {
    voci.push({ ic: 'tel', t: 'Chiama', sotto: tel, link: 'tel:' + cifreTel(c.tel) });
    voci.push({ ic: 'wa', t: 'WhatsApp', sotto: 'Scrivigli un messaggio', link: `https://wa.me/${numeroWhatsApp(tel)}` });
  } else voci.push({ ic: 'tel', t: 'Aggiungi il numero', sotto: 'Non ha ancora un telefono', fai: () => { apriScheda(nome); setTimeout(() => $('s-modifica')?.click(), 250); } });
  if (dove) voci.push({ ic: 'vai', t: 'Portami lì', sotto: dove, link: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(indirizzoCompleto(dove))}&travelmode=driving` });
  if (lavoro) voci.push({ ic: 'apri', t: 'Apri il lavoro', sotto: `${nomeGiorno(lavoro.data)} · ${lavoro.cosa || 'lavoro'}`, fai: () => apriLavoro(lavoro.id) });
  voci.push({ ic: 'persona', t: 'Apri la scheda', sotto: 'Lavori, pagamenti, note', fai: () => apriScheda(nome) });
  voci.push({ ic: 'piu', t: 'Nuovo lavoro', sotto: `Per ${nome}`, fai: () => apriFoglio(null, nome) });
  return voci;
}
function apriMenuRapido(nome, lavoro = null, vociDate = null) {   // (17/12 sera) vociDate: un menu già pronto (es. un preventivo)
  if (!nome) return;
  let el = $('menu-rapido');
  if (!el) {
    el = document.createElement('div'); el.id = 'menu-rapido'; el.className = 'foglio-sfondo';
    el.addEventListener('click', e => { if (e.target === el) chiudiMenuRapido(); });
    document.body.appendChild(el);
  }
  const voci = vociDate || vociMenuRapido(nome, lavoro);
  el.innerHTML = `<div class="foglio mr-foglio" role="dialog" aria-modal="true" aria-labelledby="mr-tit">
    <header class="f-testa gutter"><h2 id="mr-tit">${sicuro(nome)}</h2><button class="chiudi" id="mr-chiudi" aria-label="Chiudi"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></header>
    <div class="mr-voci gutter">${voci.map((v, i) => {
      const dentro = `<span class="mr-ic${v.ic === 'wa' ? ' wa' : v.ic === 'ok' ? ' accento' : v.rosso ? ' rosso' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC_MENU[v.ic]}</svg></span><span class="mr-tx"><b${v.rosso ? ' class="rosso"' : ''}>${sicuro(v.t)}</b><small>${sicuro(v.sotto || '')}</small></span>`;
      return v.link ? `<a class="mr-voce" href="${sicuro(v.link)}"${v.link.startsWith('http') ? ' target="_blank" rel="noopener"' : ''} data-i="${i}">${dentro}</a>` : `<button type="button" class="mr-voce" data-i="${i}">${dentro}</button>`;
    }).join('')}</div></div>`;
  el.hidden = false; document.body.classList.add('bloccato');
  $('mr-chiudi').onclick = chiudiMenuRapido;
  el.querySelectorAll('.mr-voce').forEach(b => {
    b.onclick = () => { const v = voci[+b.dataset.i]; vibra(); chiudiMenuRapido(); if (v.fai) setTimeout(v.fai, 150); };   // i link (telefono, WhatsApp, Maps) li apre il telefono
  });
}
function chiudiMenuRapido() {
  const el = $('menu-rapido'); if (el) el.hidden = true;
  if ([...document.querySelectorAll('.foglio-sfondo')].every(x => x.hidden)) document.body.classList.remove('bloccato');
}

// ---- Il gesto: dito fermo per mezzo secondo. Se il dito si sposta (stai scorrendo), non succede niente ----
const DOVE_MENU_RAPIDO = [
  { sel: '#vista-clienti button.cl-apri[data-nome]', apri: el => apriMenuRapido(el.dataset.nome) },
  { sel: '#prev-corpo .pv-riga[data-id]', apri: el => apriMenuPrev(+el.dataset.id) },   // (17/12 sera) i preventivi
  { sel: '#agenda .lavoro[data-id] .testo', apri: el => { const l = lavoroDaId(el.closest('.lavoro').dataset.id); if (l && !l.memo) apriMenuRapido(l.nome, l); } },
];
{
  let timer = 0, lungo = false, x0 = 0, y0 = 0;
  const trova = t => { for (const d of DOVE_MENU_RAPIDO) { const el = t.closest && t.closest(d.sel); if (el) return { d, el }; } return null; };
  document.addEventListener('pointerdown', e => {
    const f = trova(e.target); if (!f) return;
    lungo = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(timer);
    timer = setTimeout(() => { timer = 0; lungo = true; vibra(); f.d.apri(f.el); }, 550);
  }, true);
  document.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) { clearTimeout(timer); timer = 0; } }, true);
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { clearTimeout(timer); timer = 0; }, true));
  // dopo il tenere premuto, il tocco che segue non apre la scheda o il lavoro
  document.addEventListener('click', e => { if (lungo && trova(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); lungo = false; } }, true);
  document.addEventListener('contextmenu', e => { if (trova(e.target)) e.preventDefault(); });
}
