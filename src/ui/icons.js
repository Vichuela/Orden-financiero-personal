function svg(paths, size = 18, extraClass = '') {
  const cls = extraClass ? ` class="${extraClass}"` : '';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export const icons = {
  brandMark: () =>
    '<svg width="28" height="28" viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#14202B"/><path d="M18 24H44M44 24L37 17M44 24L37 31" stroke="#F6A64E" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M46 40H20M20 40L27 33M20 40L27 47" stroke="#4DC58F" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevronLeft: (size = 20) => svg('<path d="m15 18-6-6 6-6"/>', size),
  chevronRight: (size = 20) => svg('<path d="m9 18 6-6-6-6"/>', size),
  download: (size = 16) =>
    svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>', size),
  upload: (size = 16) =>
    svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>', size),
  arrowRight: (size = 16) =>
    svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', size),
  arrowRightLeft: (size = 18) =>
    svg('<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>', size),
  check: (size = 18) => svg('<path d="M20 6 9 17l-5-5"/>', size),
  checkCircle: (size = 14) =>
    svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', size),
  info: (size = 18) =>
    svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>', size),
  trash: (size = 16) =>
    svg('<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>', size),
  pencil: (size = 16) =>
    svg('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>', size),
  plus: (size = 20) => svg('<path d="M5 12h14"/><path d="M12 5v14"/>', size),
  receipt: (size = 22) =>
    svg('<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/>', size),
  search: (size = 16) =>
    svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', size, 'search-icon'),
  fileSpreadsheet: (size = 16) =>
    svg('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>', size),
  wallet: (size = 21) =>
    svg('<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>', size),
  listOrdered: (size = 21) =>
    svg('<line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>', size),
  x: (size = 20) => svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', size),
};
