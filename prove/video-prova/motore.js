// Motore comune dei video di prova. Ogni cosa è un'animazione lunga 15 secondi sullo stesso orologio:
// così si può fermare, far ripartire e saltare a un secondo preciso (vaiA).
const DURA = 15, MORBIDO = 'cubic-bezier(.2, .8, .2, 1)', SCATTO = 'cubic-bezier(.3, 1.4, .5, 1)', DRITTO = 'linear', DENTRO = 'cubic-bezier(.6, 0, .2, 1)';
const el = id => document.getElementById(id);
const palco = () => el('palco');
function an(e, passi) {
  const k = passi.map(([t, stile, curva]) => ({ offset: Math.min(1, Math.max(0, t / DURA)), easing: curva || MORBIDO, ...stile }));
  if (k[0].offset > 0) k.unshift({ ...k[0], offset: 0 });
  if (k[k.length - 1].offset < 1) k.push({ ...k[k.length - 1], offset: 1 });
  return e.animate(k, { duration: DURA * 1000, iterations: Infinity, fill: 'both' });
}
const GIU = { opacity: 0, transform: 'translateY(16px)' }, SU = { opacity: 1, transform: 'none' }, VIA = { opacity: 0, transform: 'translateY(-12px)' };
// una scritta che entra una parola alla volta
function scritta(id, da, a, passo = .11) {
  const p = typeof id === 'string' ? el(id) : id;
  const parole = [...p.childNodes].filter(n => n.nodeType === 3).flatMap(n => { const s = n.textContent.split(' ').filter(Boolean).map((w, i, tutte) => { const b = document.createElement('b'); b.textContent = w + (i < tutte.length - 1 ? ' ' : ''); return b; }); n.replaceWith(...s); return s; });
  parole.forEach((b, i) => an(b, [[da + i * passo, GIU], [da + i * passo + .4, SU], [a, SU], [a + .3, VIA]]));
  return p;
}
// un blocco intero che entra e poi esce
function entra(e, da, a, daDove = GIU, curva) { e = typeof e === 'string' ? el(e) : e; return an(e, [[da, daDove, curva], [da + .45, SU], [a, SU], [a + .3, VIA]]); }
// le schermate esistono in più colori dell'app: tema('arancio' | 'blu' | 'viola'); senza, il verde
let FOTO = '../pagina-presentazione/img/';
function tema(c) { FOTO = 'img-' + c + '/'; document.querySelectorAll('[data-foto]').forEach(i => i.style.backgroundImage = `url(${FOTO}${i.dataset.foto}.jpg)`); }
document.querySelectorAll('[data-foto]').forEach(i => i.style.backgroundImage = `url(${FOTO}${i.dataset.foto}.jpg)`);
// un ritaglio vero di una schermata. Misure della schermata in punti (larga 410, alta 842); largo = larghezza sul palco.
function ritaglio({ foto, x = 0, y, w = 410, h, largo, sx, su, raggio = 8, ombra = true }) {
  const d = document.createElement('div'), f = largo / w;
  d.className = 'ritaglio' + (ombra ? ' ombra' : '');
  Object.assign(d.style, { width: largo + 'px', height: h * f + 'px', left: sx + 'px', top: su + 'px', borderRadius: raggio + 'px', backgroundImage: `url(${FOTO}${foto}.jpg)`, backgroundSize: 410 * f + 'px auto', backgroundPosition: `${-x * f}px ${-y * f}px` });
  palco().appendChild(d); return d;
}
// un numero che sale (o scende) tra due secondi
const conti = [];
const punti = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
function conta(e, da, a, n0, n1, dopo = ' €') { conti.push({ e: typeof e === 'string' ? el(e) : e, da, a, n0, n1, dopo }); }
// il cartello finale
function finale(frase, da = 13.1) {
  const f = document.createElement('div'); f.className = 'fine';
  f.innerHTML = '<h1><svg viewBox="0 0 24 24" fill="none" stroke="#7fd49a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9M12 9c0-4 3-6 7-6 0 4-3 6-7 6ZM12 14c0-3-2-5-6-5 0 3 2 5 6 5Z"/></svg>Dimmelo</h1><em>L’agenda a voce dei giardinieri</em><p></p><span>Provala gratis · link nel profilo</span>';
  f.querySelector('p').textContent = frase; palco().appendChild(f);
  // sale dal basso, come l'erba
  an(f, [[da, { opacity: 1, clipPath: 'inset(100% 0 0 0)' }, DENTRO], [da + .45, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], [14.85, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], [15, { opacity: 0, clipPath: 'inset(0 0 0 0)' }]]);
  erba({ dentro: f, da: da + .35, alta: 70, n: 64 });
  [...f.querySelectorAll(':scope > :not(.prato)')].forEach((c, i) => an(c, [[da + .25 + i * .18, { opacity: 0, transform: 'translateY(18px) scale(.96)' }, SCATTO], [da + .7 + i * .18, { opacity: 1, transform: 'none' }], [14.85, { opacity: 1, transform: 'none' }]]));
}
// un prato in fondo: i fili crescono, ondeggiano e (se vuoi) vengono tagliati da sinistra a destra
let seme = 7; const caso = () => (seme = seme * 16807 % 2147483647) / 2147483647;
function erba({ dentro = palco(), da = 0, fino = 14.9, taglia = null, alta = 54, n = 60, z = 3, colore = ['#2f7a45', '#3f9a58', '#7fd49a', '#245c36'] } = {}) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', `0 0 360 ${alta}`); s.setAttribute('class', 'prato');
  s.style.cssText = `position:absolute;left:0;bottom:-2px;width:360px;height:${alta}px;z-index:${z};overflow:visible;pointer-events:none;opacity:1;margin:0`;
  for (let i = 0; i < n; i++) {
    const x = (i + caso()) * 360 / n, h = alta * (.4 + caso() * .6), l = 2.5 + caso() * 3, piega = (caso() - .5) * 16, p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x - l} ${alta} Q${x - l / 2 + piega / 3} ${alta - h * .5} ${x + piega} ${alta - h} Q${x + l / 2 + piega / 3} ${alta - h * .5} ${x + l} ${alta} Z`);
    p.setAttribute('fill', colore[i % colore.length]); p.style.transformBox = 'fill-box'; p.style.transformOrigin = '50% 100%'; s.appendChild(p);
    const t = da + caso() * .5, o = 3 + caso() * 6, passi = [[t, { transform: 'scaleY(0) rotate(0deg)' }, SCATTO], [t + .55, { transform: `scaleY(1) rotate(${o}deg)` }, 'ease-in-out']];
    const stop = taglia === null ? fino : taglia + x / 360 * .7;
    for (let k = t + 1.6, j = 0; k < stop - .1; k += 1.05, j++) passi.push([k, { transform: `scaleY(1) rotate(${j % 2 ? o : -o}deg)` }, 'ease-in-out']);
    if (taglia !== null) { passi.push([stop, { transform: 'scaleY(1) rotate(0deg)' }, 'ease-in']); passi.push([stop + .12, { transform: 'scaleY(.28) rotate(0deg)' }]); }
    an(p, passi);
  }
  dentro.appendChild(s); return s;
}
// foglie che scendono piano: dietro (z basso) o davanti e sfocate (z alto)
function foglie({ n = 6, da = 0, a = 13, z = 0, sfoca = 0, colore = '#7fd49a', opaco = .5 } = {}) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'), lato = 12 + caso() * 22, x = caso() * 340, t0 = da + caso() * Math.max(.1, a - da - 4), t1 = Math.min(a, t0 + 4 + caso() * 3), dx = (caso() - .5) * 220, giro = (caso() - .5) * 540;
    d.style.cssText = `left:${x}px;top:-50px;width:${lato}px;height:${lato}px;border-radius:0 100% 0 100%;background:${colore};z-index:${z};filter:blur(${sfoca}px);opacity:0;pointer-events:none`;
    palco().insertBefore(d, palco().firstChild);
    an(d, [[t0, { opacity: 0, transform: 'translate(0, 0) rotate(0deg)' }, DRITTO], [t0 + .4, { opacity: opaco, transform: `translate(${dx * .06}px, 40px) rotate(${giro * .06}deg)` }, DRITTO], [t1, { opacity: opaco, transform: `translate(${dx}px, 720px) rotate(${giro}deg)` }, DRITTO], [t1 + .05, { opacity: 0, transform: `translate(${dx}px, 720px) rotate(${giro}deg)` }]]);
  }
}
// da chiamare per ultima: orologio, comandi, misura del palco
function parti(prossimo) {
  const orologio = an(palco(), [[0, { outlineOffset: '0px' }], [15, { outlineOffset: '0px' }]]);
  (function giro() { const t = ((orologio.currentTime || 0) % (DURA * 1000)) / 1000; for (const c of conti) { const p = Math.max(0, Math.min(1, (t - c.da) / (c.a - c.da))), m = 1 - Math.pow(1 - p, 3); c.e.textContent = punti(c.n0 + (c.n1 - c.n0) * m) + c.dopo; } requestAnimationFrame(giro); })();
  const adatta = () => palco().style.setProperty('--zoom', Math.min((innerHeight - 70) / 640, innerWidth / 360).toFixed(3));
  addEventListener('resize', adatta); adatta();
  const tutte = () => document.getAnimations();
  const c = document.createElement('div'); c.className = 'comandi';
  c.innerHTML = '<a href="index.html">Tutti</a><button type="button" id="capo">Da capo</button><button type="button" id="ferma">Ferma</button>' + (prossimo ? `<a href="${prossimo}">Il prossimo</a>` : '') + '<span>P: nasconde i tasti</span>';
  document.body.appendChild(c);
  el('capo').onclick = () => tutte().forEach(a => { a.currentTime = 0; a.play(); });
  el('ferma').onclick = e => { const ferme = e.target.textContent === 'Riparti'; tutte().forEach(a => ferme ? a.play() : a.pause()); e.target.textContent = ferme ? 'Ferma' : 'Riparti'; };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'p') document.body.classList.toggle('pulito'); });
  window.vaiA = s => tutte().forEach(a => { a.pause(); a.currentTime = s * 1000; });
}
