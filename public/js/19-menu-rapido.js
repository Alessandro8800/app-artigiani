// ======== MENU RAPIDO (6/12, idea del titolare) ========
// Tenendo premuto su un cliente (pagina Clienti) o sulla carta di un lavoro (calendario) si apre un menu piccolo:
// Chiama, WhatsApp, Portami lì, Apri il lavoro, Apri la scheda, Nuovo lavoro. Niente tasti in più sulle righe:
// l'elenco resta pulito. Il gesto è spiegato nella guida completa (articolo "Tenere premuto").

const IC_MENU = {   // (18/12) dal pacchetto (00b-icone.js)
  tel: ICONE.telefono, wa: ICONE.whatsapp, vai: ICONE.vai, apri: ICONE.calendario, persona: ICONE.persona, piu: ICONE.piu,
  ok: ICONE.ok, dafare: ICONE.annulla, modifica: ICONE.modifica, cestino: ICONE.elimina, sposta: ICONE.sposta,
};
function vociMenuRapido(nome, lavoro = null) {
  const c = datiCliente(nome), tel = primoTel(c.tel), dove = (lavoro && lavoro.dove) || c.dove;
  const voci = [];
  // (17/12 sera, prova prove/home-tutto) Un solo menu tenendo premuta la carta: in cima Fatto e Sposta (prima stavano in un menu a parte)
  if (lavoro && !lavoro.memo) {
    if (lavoro.fatto) voci.push({ ic: 'dafare', t: 'Rimetti da fare', sotto: lavoro.cosa || 'Lavoro', fai: () => { if (typeof fermaSegnare === 'function' && fermaSegnare()) return; lavoroSegnaFatto(lavoro, false); tutto(); avvisa(`${lavoro.nome}: di nuovo da fare`); } });
    else voci.push({ ic: 'ok', t: 'Segna come fatto', sotto: lavoro.prezzo ? 'poi ti deve ' + euro(lavoro.prezzo) : 'ti chiedo il prezzo', fai: () => { const c = document.querySelector(`#agenda .lavoro[data-id="${lavoro.id}"]`) || document.createElement('div'); c.dataset.id = lavoro.id; segnaFatto(c); } });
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
    <header class="f-testa gutter"><h2 id="mr-tit">${sicuro(nome)}</h2><button class="chiudi" id="mr-chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['chiudi']}</svg></button></header>
    <div class="mr-voci gutter">${voci.map((v, i) => {
      const dentro = `<span class="mr-ic${v.ic === 'wa' ? ' wa' : v.ic === 'ok' ? ' accento' : v.rosso ? ' rosso' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC_MENU[v.ic]}</svg></span><span class="mr-tx"><b${v.rosso ? ' class="rosso"' : ''}>${sicuro(v.t)}</b><small>${sicuro(v.sotto || '')}</small></span>`;
      return v.link ? `<a class="mr-voce" href="${sicuro(v.link)}"${v.link.startsWith('http') ? ' target="_blank" rel="noopener"' : ''} data-i="${i}">${dentro}</a>` : `<button type="button" class="mr-voce" data-i="${i}">${dentro}</button>`;
    }).join('')}</div></div>`;
  el.hidden = false; document.body.classList.add('bloccato');
  $('mr-chiudi').onclick = chiudiMenuRapido;
  el.querySelectorAll('.mr-voce').forEach(b => {
    const v = voci[+b.dataset.i];
    // (19/12, controllo) le voci rosse (Elimina) si tengono premute, come in tutta l'app: prima bastava un tocco
    if (v.rosso && v.fai && typeof tieniPremutoPer === 'function') { tieniPremutoPer(b, () => { chiudiMenuRapido(); setTimeout(v.fai, 150); }); return; }
    b.onclick = () => { vibra(); chiudiMenuRapido(); if (v.fai) setTimeout(v.fai, 150); };   // i link (telefono, WhatsApp, Maps) li apre il telefono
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
