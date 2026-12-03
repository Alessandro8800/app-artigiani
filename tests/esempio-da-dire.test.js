// Schermate vuote: l'esempio "Prova a dire" sparisce dopo 5 volte che l'assistente ha capito (3/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';
import { run, avviaAmbiente } from './ambiente.js';

beforeAll(() => {
  avviaAmbiente();
  // Un localStorage che ricorda davvero (quello dell'ambiente di prova non salva niente)
  run(`(() => { const m = new Map(); globalThis.localStorage = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; })()`);
});

describe('esempio da dire', () => {
  it('all\'inizio c\'è, con la frase e il microfono giusto', () => {
    const h = run(`esempioDaDire('Oggi da Rossi, siepe, 80 euro', 'ai-mic')`);
    expect(h).toContain('Oggi da Rossi, siepe, 80 euro');
    expect(h).toContain("getElementById('ai-mic')");
  });

  it('dopo 4 volte c\'è ancora, dopo 5 sparisce', () => {
    for (let i = 0; i < 4; i++) run(`contaVoceCapita()`);
    expect(run(`esempioDaDire('x', 'ai-mic')`)).not.toBe('');
    run(`contaVoceCapita()`);
    expect(run(`esempioDaDire('x', 'ai-mic')`)).toBe('');
  });

  it('senza esempio il giorno libero mostra solo il titolo', () => {
    const h = run(`vuotoGiorno(tra(0))`);
    expect(h).toContain('Giornata libera');
    expect(h).not.toContain('Prova a dire');
  });

  it('i giorni passati hanno solo la riga', () => {
    expect(run(`vuotoGiorno(tra(-3))`)).toContain('Nessun lavoro in questo giorno');
  });
});
