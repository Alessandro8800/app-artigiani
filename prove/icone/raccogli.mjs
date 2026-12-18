// Raccoglie tutti i disegni <svg> scritti a mano nell'app (index.html e public/js) → prove/icone/oggi.json
// Uso: node prove/icone/raccogli.mjs
import fs from 'fs';
const file = ['index.html', ...fs.readdirSync('public/js').filter(f => f.endsWith('.js')).map(f => 'public/js/' + f)];
const visti = new Map();
for (const f of file) {
  const righe = fs.readFileSync(f, 'utf8').split(/\r?\n/);
  righe.forEach((r, i) => {
    for (const m of r.matchAll(/<svg[\s\S]*?<\/svg>/g)) {
      let svg = m[0].replace(/\\"/g, '"').replace(/\$\{[^}]*\}/g, '');
      const dentro = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').trim();
      if (!dentro || dentro.length < 8) continue;
      // un po' di contesto: aria-label, title o testo vicino
      const vicino = r.slice(Math.max(0, m.index - 140), m.index + m[0].length + 140).replace(/<svg[\s\S]*?<\/svg>/g, '·');
      const et = (vicino.match(/aria-label="([^"]{2,40})"/) || vicino.match(/>([A-Za-zÀ-ú][^<>${}]{2,30})</) || [])[1] || '';
      const k = dentro.replace(/\s+/g, ' ');
      if (!visti.has(k)) visti.set(k, { svg, dove: [], et: new Set() });
      const v = visti.get(k); v.dove.push(`${f.replace('public/js/', '')}:${i + 1}`); if (et) v.et.add(et.trim());
    }
  });
}
const out = [...visti.values()].map(v => ({ svg: v.svg, dove: v.dove, et: [...v.et].slice(0, 4) }));
fs.writeFileSync('prove/icone/oggi.json', JSON.stringify(out, null, 1));
console.log('disegni diversi:', out.length, '· usi:', out.reduce((t, v) => t + v.dove.length, 0));
