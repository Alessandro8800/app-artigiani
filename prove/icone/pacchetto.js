// Il pacchetto di icone proposto (18/12). Un solo disegno per ogni significato.
// Regole: griglia 24×24, solo linea (niente pieni), spessore 2, punte e angoli tondi.
// Quando il titolare lo approva diventa public/js/01a-icone.js, con icona(nome).
const ICONE = {
  // ── Muoversi
  chiudi: '<path d="M6 6l12 12M18 6L6 18"/>',
  indietro: '<path d="M15 5l-7 7 7 7"/>',
  avanti: '<path d="M9 5l7 7-7 7"/>',
  giu: '<path d="M5 9l7 7 7-7"/>',
  su: '<path d="M5 15l7-7 7 7"/>',
  altro: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  apri: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',

  // ── Fare
  piu: '<path d="M12 5v14M5 12h14"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  modifica: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  elimina: '<path d="M4 7h16M10 3h4M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  cerca: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  filtri: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  ripeti: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/>',
  scarica: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  stampa: '<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><path d="M7 14h10v6H7z"/>',
  copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  manda: '<path d="M21 3L10 14M21 3l-6.5 18-4.5-7-7-4.5z"/>',
  impostazioni: '<path d="M19 10.4h2.2v3.2H19l-.9 2.3 1.6 1.6-2.3 2.3-1.6-1.6-2.3.9v2.2h-3.2v-2.2l-2.3-.9-1.6 1.6-2.3-2.3 1.6-1.6-.9-2.3H2.8v-3.2H5l.9-2.3-1.6-1.6 2.3-2.3 1.6 1.6 2.3-.9V2.8h3.2V5l2.3.9 1.6-1.6 2.3 2.3-1.6 1.6z"/><circle cx="12" cy="12" r="3"/>',

  // ── Giorni e lavori
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  'nuovo-lavoro': '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v5M9.5 15.5h5"/>',
  sposta: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8.5 15h7M13 12.5l2.5 2.5-2.5 2.5"/>',
  'piu-giorni': '<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M3 12h14M7 5v4M13 5v4M7 3h12a2 2 0 0 1 2 2v11"/>',
  orario: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cronometro: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2 2M10 2.5h4M12 2.5V6"/>',
  inizia: '<path d="M8 5.5v13l10.5-6.5z"/>',
  pausa: '<path d="M9 5v14M15 5v14"/>',
  'da-fare': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
  vai: '<path d="M20.5 3.5L3 10.5l7.5 3 3 7.5z"/>',
  posizione: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',

  // ── Persone
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  persone: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 19a6 6 0 0 0-2.5-4.9"/>',
  'nuovo-cliente': '<circle cx="10" cy="8" r="3.5"/><path d="M3 20a7 7 0 0 1 11.5-5.4M19 13v6M16 16h6"/>',
  rubrica: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 17a3.5 3.5 0 0 1 7 0M3 8h2M3 16h2"/>',
  casa: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  telefono: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  whatsapp: '<path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8 19z"/><path d="M9 9.5c.3 2.4 2.1 4.2 4.5 4.5"/>',
  cellulare: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',

  // ── Soldi
  pagamento: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5h.01M17.5 14.5h.01" stroke-width="2.5"/>',
  spesa: '<path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  'costo-fisso': '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/><path d="M14 9.6a2.8 2.8 0 1 0 0 4.8M9 11.3h3.5M9 12.7h3.5"/>',
  prezzo: '<path d="M3 12V4h8l10 10-8 8z"/><path d="M7.5 7.5h.01" stroke-width="3"/>',
  preventivo: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M13.8 12a2.6 2.6 0 1 0 0 4M9 13.3h3.3M9 14.7h3.3"/>',
  tasse: '<path d="M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
  conti: '<path d="M6 20v-7M12 20V5M18 20v-10"/>',
  crescita: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',

  // ── Avvisi, note, aiuto
  avviso: '<path d="M12 4L2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
  notifica: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  nota: '<path d="M5 4h14v10l-6 6H5z"/><path d="M13 20v-6h6M8.5 9h7"/>',
  aiuto: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  segnala: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  privacy: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  stella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  occhio: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'occhio-no': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  microfono: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  tastiera: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10.3 10h.01M13.7 10h.01M17 10h.01M8 14h8"/>',

  // ── Meteo
  sole: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  nuvola: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 17.8 9 4.5 4.5 0 0 1 17.5 18z"/>',
  pioggia: '<path d="M7 15a4 4 0 0 1-.6-8A6 6 0 0 1 17.8 6 4.5 4.5 0 0 1 17.5 15z"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3"/>',
};
const icona = (nome, cl = '') => `<svg class="ic${cl ? ' ' + cl : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[nome] || ''}</svg>`;
