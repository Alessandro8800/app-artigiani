// (11/12) Gli altri test caricano tutti i file uniti in uno solo: un file tagliato a metà (una funzione
// iniziata in un file e finita nel successivo) lì non si vede, ma sul telefono blocca l'app.
// Qui ogni file di index.html si legge da solo, come fa il telefono.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const indice = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
const file = [...indice.matchAll(/<script src="\.\/(js\/[^"]+)"><\/script>/g)].map(m => m[1]);

describe('ogni file dell\'app sta in piedi da solo', () => {
  it('index.html carica i file dell\'app', () => { expect(file.length).toBeGreaterThan(20); });
  for (const f of file) {
    it(f, () => {
      const codice = fs.readFileSync(path.join(process.cwd(), 'public', f), 'utf8');
      expect(() => new vm.Script(codice, { filename: f })).not.toThrow();
    });
  }
});
