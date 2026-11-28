/**
 * Lógica del Buscador de Disponibilidad del Frontend.
 *
 * @package bookingfacil-reservas
 */

(function () {
  function initBookingSearch() {
    // Vincular namespace global
    const f = window.bookingFacilFrontend;
    if (!f) return;
    // MAPA DE ICONOS SVG PARA AMENIDADES EN TARJETAS (MONOCROMÁTICOS B&W - 44 AMENITIES)
    const AMENITY_ICONS = {
      // 1. Conectividad y Climatización
      'wifi': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>',
      'laptop': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"></path></svg>',
      'wind': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"></path><path d="M9.6 4.6A2 2 0 1 1 11 8H2"></path><path d="M12.6 19.4A2 2 0 1 0 14 16H2"></path></svg>',
      'flame': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>',
      'fireplace': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h16"></path><path d="M4 21V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"></path><path d="M9 21v-6a3 3 0 0 1 6 0v6"></path><path d="M12 11a1.5 1.5 0 0 1 1.5 1.5c0 1-1.5 2.5-1.5 2.5s-1.5-1.5-1.5-2.5A1.5 1.5 0 0 1 12 11z"></path></svg>',
      'fan': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z"></path><circle cx="12" cy="12" r="2"></circle></svg>',
      'shower-head': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 4 2.5 2.5"></path><path d="M13.5 6.5a4.95 4.95 0 0 0-7 7L11 18l7-7-4.5-4.5Z"></path><path d="m15 5 6-1-1 6"></path><path d="M4 10v.01"></path><path d="M7 13v.01"></path><path d="M10 16v.01"></path><path d="M13 19v.01"></path></svg>',
      'zap': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',

      // 2. Exteriores y Recreación
      'waves': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path></svg>',
      'sun': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>',
      'bath': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1C4.7 2.5 4 3.2 4 4v2"></path><path d="M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3a1 1 0 0 1 1-1Z"></path><path d="M6 12V8a2 2 0 0 1 2-2h1"></path></svg>',
      'grill': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c2.76 0 5-2.24 5-5H7c0 2.76 2.24 5 5 5z"></path><path d="M7 12v3a5 5 0 0 0 10 0v-3"></path><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
      'fire': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 3 4 4 4 8a6 6 0 0 1-12 0c0-4 3-5 4-8 1 2 2 3 4 0z"></path></svg>',
      'trees': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10v.2A3 3 0 0 1 8.9 16v5"></path><path d="M14 14v.2a3 3 0 0 0 1.1 5.8H16"></path><path d="M4 18v3"></path><circle cx="8" cy="8" r="5"></circle><path d="M16 16a5 5 0 0 0 3-8.8A5 5 0 0 0 13 4"></path></svg>',
      'mountain': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"></path></svg>',
      'anchor': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"></circle><line x1="12" y1="22" x2="12" y2="8"></line><path d="M5 12H2a10 10 0 0 0 20 0h-3"></path></svg>',
      'smile': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>',
      'activity': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>',

      // 3. Cocina y Gastronomía
      'cooking-pot': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"></path><path d="M20 12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6"></path><path d="M10 8h4"></path><path d="M12 2v2"></path><path d="m8 4 2 4"></path><path d="m16 4-2 4"></path></svg>',
      'flame-single': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="3"></circle></svg>',
      'refrigerator': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"></path><path d="M3 10h18"></path><path d="M7 6v1"></path><path d="M7 14v3"></path></svg>',
      'wine': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M7 10h10"></path><path d="M12 15v7"></path><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"></path></svg>',
      'microwave': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="15" x="2" y="4" rx="2"></rect><rect width="10" height="9" x="5" y="7" rx="1"></rect><path d="M18 8h.01"></path><path d="M18 12h.01"></path><path d="M18 16h.01"></path></svg>',
      'coffee': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"></path><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"></path><line x1="6" x2="6" y1="2" y2="4"></line><line x1="10" x2="10" y1="2" y2="4"></line><line x1="14" x2="14" y1="2" y2="4"></line></svg>',
      'utensils': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"></path><path d="M15 11v11"></path><path d="M5 2v14a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V2"></path><path d="M9 22V2"></path></svg>',
      'sandwich': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"></path><path d="M3 11h18"></path></svg>',
      'croissant': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4.6 13.4 1.8 1.8a4 4 0 0 0 5.6 0l4.6-4.6a4 4 0 0 0 0-5.6l-1.8-1.8"></path><path d="m2 16 1.4-1.4"></path><path d="m22 8-1.4 1.4"></path></svg>',

      // 4. Estacionamiento y Accesibilidad
      'car': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="12" x="3" y="6" rx="2"></rect><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle><path d="M5 14h14"></path></svg>',
      'parking-circle': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9 17V7h4a3 3 0 0 1 0 6H9"></path></svg>',
      'truck': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"></path><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"></path><circle cx="7.5" cy="17.5" r="2.5"></circle><circle cx="17.5" cy="17.5" r="2.5"></circle></svg>',
      'plug-zap': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m13 2-2 2.5h3L12 7"></path><path d="M10 14v-3"></path><path d="M14 14v-3"></path><path d="M11 19c-1.7 0-3-1.3-3-3v-2h8v2c0 1.7-1.3 3-3 3Z"></path><path d="M12 19v3"></path></svg>',
      'accessibility': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="4" r="1"></circle><path d="m18 19 1-7-6 1"></path><path d="m5 8 3-3 5.5 3-2.36 3.5"></path><path d="M4.24 14.5a5 5 0 0 0 6.88 6"></path><path d="M13.76 17.5a5 5 0 0 0-6.88-6"></path></svg>',
      'home': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>',

      // 5. Camping y Glamping
      'tent': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 20-7-14-7 14h14z"></path><path d="m12 6 4 14"></path><path d="M7.5 17h9"></path></svg>',
      'plug': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"></path><path d="M9 8V2"></path><path d="M15 8V2"></path><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"></path></svg>',
      'faucet': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h10a4 4 0 0 1 4 4v4"></path><path d="M17 17h4"></path><path d="M10 9v4"></path><path d="M7 6h6"></path><path d="M10 6V3"></path></svg>',
      'bath-shared': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3a1 1 0 0 1 1-1Z"></path><path d="M6 12V5a2 2 0 0 1 2-2h1"></path></svg>',
      'shirt': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path></svg>',
      'table': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"></path><path d="M4 6v12"></path><path d="M20 6v12"></path><path d="M2 14h20"></path></svg>',
      'store': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"></path><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"></path><path d="M2 7h20"></path></svg>',
      'campfire': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 19-8-6"></path><path d="m6 19 8-6"></path><path d="M12 3a4 4 0 0 0-3 6.5C10 11 12 13 12 15c0-2 2-4 3-5.5A4 4 0 0 0 12 3z"></path></svg>',

      // 6. Políticas, Bienestar y Seguridad
      'paw': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="17" r="3"></circle><circle cx="6" cy="11" r="2"></circle><circle cx="18" cy="11" r="2"></circle><circle cx="9" cy="6" r="1.5"></circle><circle cx="15" cy="6" r="1.5"></circle></svg>',
      'bed': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"></path><path d="M2 8h18a2 2 0 0 1 2 2v10"></path><path d="M2 17h20"></path><path d="M6 8v9"></path></svg>',
      'sparkles': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path></svg>',
      'washing-machine': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3"></path><path d="M17 6h.01"></path><rect width="18" height="20" x="3" y="2" rx="2"></rect><circle cx="12" cy="13" r="5"></circle><path d="M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5"></path></svg>',
      'shield-check': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path></svg>',
      'lock': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
      'tv': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="15" x="2" y="7" rx="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>',
      'briefcase': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>',

      // 7. Básicos y Extras
      'bell': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>',
      'bike': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path></svg>',
      'check': '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
    };

    function getAmenityIcon(serviceName) {
      if (!serviceName) return AMENITY_ICONS.check;
      const globalServices = (window.bookingFacilConfig && window.bookingFacilConfig.global_services) || [];
      const norm = serviceName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

      // 1. Buscar coincidencia exacta en configuración de servicios del alojamiento
      const matched = globalServices.find(s => {
        const sName = typeof s === 'object' && s !== null ? s.name : s;
        return sName && sName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === norm;
      });

      if (matched && typeof matched === 'object' && matched.icon && AMENITY_ICONS[matched.icon]) {
        return AMENITY_ICONS[matched.icon];
      }

      // 2. Fallback heurístico inteligente
      if (norm.includes('fibra') || norm.includes('remoto') || norm.includes('oficina') || norm.includes('laptop')) return AMENITY_ICONS['laptop'];
      if (norm.includes('wifi') || norm.includes('internet')) return AMENITY_ICONS['wifi'];
      if (norm.includes('aire') || norm.includes('acondicionado') || norm.includes('clima')) return AMENITY_ICONS['wind'];
      if (norm.includes('leña') || norm.includes('salamandra') || norm.includes('chimenea') || norm.includes('hogar')) return AMENITY_ICONS['fireplace'];
      if (norm.includes('calefacc') || norm.includes('radiador') || norm.includes('estufa')) return AMENITY_ICONS['flame'];
      if (norm.includes('ventilador')) return AMENITY_ICONS['fan'];
      if (norm.includes('agua caliente') || norm.includes('termotanque') || norm.includes('caldera')) return AMENITY_ICONS['shower-head'];
      if (norm.includes('generador') || norm.includes('electrogeno')) return AMENITY_ICONS['zap'];

      if (norm.includes('climatizada')) return AMENITY_ICONS['sun'];
      if (norm.includes('piscina') || norm.includes('pileta') || norm.includes('natatorio')) return AMENITY_ICONS['waves'];
      if (norm.includes('jacuzzi') || norm.includes('hidromasaje')) return AMENITY_ICONS['bath'];
      if (norm.includes('horno de barro') || norm.includes('asador criollo')) return AMENITY_ICONS['fire'];
      if (norm.includes('parrilla') || norm.includes('asador') || norm.includes('barbacoa')) return AMENITY_ICONS['grill'];
      if (norm.includes('jardin') || norm.includes('parque') || norm.includes('arbol')) return AMENITY_ICONS['trees'];
      if (norm.includes('rio') || norm.includes('lago') || norm.includes('bajada') || norm.includes('costa') || norm.includes('playa')) return AMENITY_ICONS['anchor'];
      if (norm.includes('vista') || norm.includes('sierra') || norm.includes('montana') || norm.includes('balcon') || norm.includes('terraza')) return AMENITY_ICONS['mountain'];
      if (norm.includes('juego') || norm.includes('plaza') || norm.includes('hamaca')) return AMENITY_ICONS['smile'];
      if (norm.includes('cancha') || norm.includes('futbol') || norm.includes('tenis') || norm.includes('padel') || norm.includes('deporte')) return AMENITY_ICONS['activity'];

      if (norm.includes('cocina completa') || norm.includes('horno')) return AMENITY_ICONS['cooking-pot'];
      if (norm.includes('anafe') || norm.includes('hornalla')) return AMENITY_ICONS['flame-single'];
      if (norm.includes('frigobar') || norm.includes('minibar')) return AMENITY_ICONS['wine'];
      if (norm.includes('heladera') || norm.includes('freezer')) return AMENITY_ICONS['refrigerator'];
      if (norm.includes('microonda')) return AMENITY_ICONS['microwave'];
      if (norm.includes('pava') || norm.includes('cafetera') || norm.includes('cafe')) return AMENITY_ICONS['coffee'];
      if (norm.includes('vajilla') || norm.includes('cubierto') || norm.includes('olla')) return AMENITY_ICONS['utensils'];
      if (norm.includes('tostador') || norm.includes('licuadora')) return AMENITY_ICONS['sandwich'];
      if (norm.includes('desayuno')) return AMENITY_ICONS['croissant'];

      if (norm.includes('techada') || norm.includes('cubierta') || norm.includes('cochera')) return AMENITY_ICONS['car'];
      if (norm.includes('estacionamiento')) return AMENITY_ICONS['parking-circle'];
      if (norm.includes('motorhome') || norm.includes('casilla') || norm.includes('lancha') || norm.includes('camion')) return AMENITY_ICONS['truck'];
      if (norm.includes('electrico') || norm.includes('wallbox') || norm.includes('cargador')) return AMENITY_ICONS['plug-zap'];
      if (norm.includes('movilidad') || norm.includes('reducida') || norm.includes('rampa') || norm.includes('accesib')) return AMENITY_ICONS['accessibility'];
      if (norm.includes('planta baja') || norm.includes('sin escalera')) return AMENITY_ICONS['home'];

      if (norm.includes('carpa') || norm.includes('camping') || norm.includes('glamping') || norm.includes('parcela')) return AMENITY_ICONS['tent'];
      if (norm.includes('enchufe') || norm.includes('tomacorriente') || norm.includes('electricidad')) return AMENITY_ICONS['plug'];
      if (norm.includes('canilla') || norm.includes('grifo')) return AMENITY_ICONS['faucet'];
      if (norm.includes('compartido') || norm.includes('vestuario')) return AMENITY_ICONS['bath-shared'];
      if (norm.includes('fogon') || norm.includes('fogata')) return AMENITY_ICONS['campfire'];
      if (norm.includes('proveeduria') || norm.includes('kiosco') || norm.includes('almacen')) return AMENITY_ICONS['store'];
      if (norm.includes('lavadero') || norm.includes('lavarropa')) return AMENITY_ICONS['washing-machine'];
      if (norm.includes('mesa') || norm.includes('banco')) return AMENITY_ICONS['table'];

      if (norm.includes('mascota') || norm.includes('pet') || norm.includes('perro') || norm.includes('gato')) return AMENITY_ICONS['paw'];
      if (norm.includes('sabana') || norm.includes('toalla') || norm.includes('blanca') || norm.includes('ropa')) return AMENITY_ICONS['bed'];
      if (norm.includes('limpieza') || norm.includes('mucama')) return AMENITY_ICONS['sparkles'];
      if (norm.includes('seguridad') || norm.includes('vigilancia') || norm.includes('porton') || norm.includes('camara')) return AMENITY_ICONS['shield-check'];
      if (norm.includes('caja fuerte') || norm.includes('caja de seguridad')) return AMENITY_ICONS['lock'];
      if (norm.includes('tv') || norm.includes('smart') || norm.includes('cable') || norm.includes('streaming') || norm.includes('televis')) return AMENITY_ICONS['tv'];
      if (norm.includes('escritorio') || norm.includes('trabajo')) return AMENITY_ICONS['briefcase'];

      if (norm.includes('recepcion') || norm.includes('atencion') || norm.includes('conserje')) return AMENITY_ICONS['bell'];
      if (norm.includes('bici')) return AMENITY_ICONS['bike'];

      return AMENITY_ICONS.check;
    }

    function getBrandingBadgeHtml(campaign) {
      if (window.bookingFacilConfig && window.bookingFacilConfig.show_branding === false) {
        return '';
      }
      return `
        <div class="wp-booking-powered-by wp-booking-powered-by--modal">
          <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=${campaign}" target="_blank" rel="nofollow noopener" title="Conocé Booking Fácil - Software de Reservas Directas" aria-label="Conocer el software de reservas Booking Fácil (se abre en una nueva pestaña)">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>
            <span>Motor de reservas provisto por <strong>Booking Fácil</strong></span>
          </a>
        </div>
      `;
    }

    function initCardSliders(container) {
      if (!container) return;
      container.querySelectorAll('.wp-booking-card-media-slider').forEach(slider => {
        if (slider.dataset.sliderInitialized) return;
        slider.dataset.sliderInitialized = 'true';

        const imgEl = slider.querySelector('.wp-booking-card-image');
        let images = [];
        try {
          images = JSON.parse(slider.dataset.images || '[]');
        } catch(e) {}
        if (images.length <= 1) return;

        let currentIndex = 0;
        const prevBtn = slider.querySelector('.wp-booking-slider-prev');
        const nextBtn = slider.querySelector('.wp-booking-slider-next');
        const curSpan = slider.querySelector('.wp-booking-slider-cur');
        const dots = slider.querySelectorAll('.wp-booking-slider-dot');

        function showSlide(idx) {
          currentIndex = (idx + images.length) % images.length;
          imgEl.style.backgroundImage = `url('${images[currentIndex]}')`;
          if (curSpan) curSpan.textContent = currentIndex + 1;
          dots.forEach((dot, dIdx) => {
            dot.classList.toggle('active', dIdx === (currentIndex % dots.length));
          });
        }

        if (prevBtn) {
          prevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            showSlide(currentIndex - 1);
          });
        }
        if (nextBtn) {
          nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            showSlide(currentIndex + 1);
          });
        }
        dots.forEach(dot => {
          dot.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            showSlide(parseInt(dot.dataset.index, 10));
          });
        });
      });
    }

    // Inicializar sliders en catálogo si está presente en el DOM inicial
    initCardSliders(document);

    // Inicializar Flatpickr en el buscador principal si existen los elementos
    if (typeof flatpickr !== 'undefined') {
      flatpickr.localize(flatpickr.l10ns.es);
      const searchDates = document.getElementById('search_dates');
      const searchCheckin = document.getElementById('search_checkin');
      const searchCheckout = document.getElementById('search_checkout');
      if (searchDates && searchCheckin && searchCheckout) {
        const todayVal = searchCheckin.value || new Date().toISOString().split('T')[0];
        const tomorrowVal = searchCheckout.value || new Date(Date.now() + 86400000).toISOString().split('T')[0];
        const searchDatesFp = flatpickr(searchDates, {
          mode: 'range',
          dateFormat: 'Y-m-d',
          altInput: true,
          altFormat: 'd/m/Y',
          altInputClass: 'wp-booking-dates-input wp-booking-dates-input--with-left-icon flatpickr-input',
          minDate: 'today',
          defaultDate: [todayVal, tomorrowVal],
          showMonths: window.innerWidth > 768 ? 2 : 1,
          onChange: function (selectedDates) {
            if (selectedDates.length === 2) {
              const checkinVal = searchDatesFp.formatDate(selectedDates[0], 'Y-m-d');
              const checkoutVal = searchDatesFp.formatDate(selectedDates[1], 'Y-m-d');
              searchCheckin.value = checkinVal;
              searchCheckout.value = checkoutVal;
            }
          },
          onClose: function (selectedDates) {
            if (selectedDates.length === 2) {
              const checkinVal = searchDatesFp.formatDate(selectedDates[0], 'Y-m-d');
              const checkoutVal = searchDatesFp.formatDate(selectedDates[1], 'Y-m-d');
              searchCheckin.value = checkinVal;
              searchCheckout.value = checkoutVal;
            } else if (selectedDates.length === 1) {
              // Rango incompleto: forzar check-out para el día siguiente
              const checkinVal = searchDatesFp.formatDate(selectedDates[0], 'Y-m-d');
              const nextDay = new Date(selectedDates[0]);
              nextDay.setDate(nextDay.getDate() + 1);
              const checkoutVal = searchDatesFp.formatDate(nextDay, 'Y-m-d');
              searchCheckin.value = checkinVal;
              searchCheckout.value = checkoutVal;

              // Forzar visualmente el rango en Flatpickr
              searchDatesFp.setDate([selectedDates[0], nextDay], false);
            }
          }
        });

        // Asegurar valores iniciales consistentes
        if (searchDatesFp.selectedDates.length === 2) {
          searchCheckin.value = searchDatesFp.formatDate(searchDatesFp.selectedDates[0], 'Y-m-d');
          searchCheckout.value = searchDatesFp.formatDate(searchDatesFp.selectedDates[1], 'Y-m-d');
        }
      }
    } else { }
    const searchForm = document.getElementById('wp-booking-search-form');
    const searchResultsDiv = document.getElementById('wp-booking-search-results');
    const searchWrapper = document.getElementById('wp-booking-search-wrapper');
    const toggleFiltersBtn = document.getElementById('wp-booking-toggle-advanced-filters');
    const filtersPanel = document.getElementById('wp-booking-advanced-filters-panel');
    if (toggleFiltersBtn && filtersPanel) {
      toggleFiltersBtn.addEventListener('click', function () {
        const isOpen = filtersPanel.classList.contains('is-open');
        filtersPanel.classList.toggle('is-open', !isOpen);
        toggleFiltersBtn.classList.toggle('is-active', !isOpen);
      });
    }

    // Inicializar controles Stepper (+ / -) para Adultos y Niños
    document.querySelectorAll('.wp-booking-stepper').forEach(stepper => {
      const targetId = stepper.getAttribute('data-target');
      const min = parseInt(stepper.getAttribute('data-min'), 10) || 0;
      const max = parseInt(stepper.getAttribute('data-max'), 10) || 20;
      const input = document.getElementById(targetId);
      const display = stepper.querySelector('.wp-booking-stepper-val');
      const minusBtn = stepper.querySelector('.wp-booking-stepper-btn--minus');
      const plusBtn = stepper.querySelector('.wp-booking-stepper-btn--plus');

      const updateState = (val) => {
        if (input) input.value = val;
        if (display) display.textContent = val;
        if (minusBtn) {
          minusBtn.disabled = val <= min;
          minusBtn.classList.toggle('is-disabled', val <= min);
        }
        if (plusBtn) {
          plusBtn.disabled = val >= max;
          plusBtn.classList.toggle('is-disabled', val >= max);
        }
      };

      if (input) {
        let initialVal = parseInt(input.value, 10);
        if (isNaN(initialVal)) initialVal = min;
        updateState(initialVal);
      }

      if (minusBtn) {
        minusBtn.addEventListener('click', function (e) {
          e.preventDefault();
          const cur = parseInt(input ? input.value : (display ? display.textContent : min), 10) || min;
          if (cur > min) {
            updateState(cur - 1);
          }
        });
      }

      if (plusBtn) {
        plusBtn.addEventListener('click', function (e) {
          e.preventDefault();
          const cur = parseInt(input ? input.value : (display ? display.textContent : min), 10) || min;
          if (cur < max) {
            updateState(cur + 1);
          }
        });
      }
    });

    // Función para formatear fechas a español (DD/MM/YYYY)
    function formatDate(dateStr) {
      if (!dateStr) return '';
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }

    // Función para calcular noches entre dos fechas string YYYY-MM-DD
    function calcNights(checkin, checkout) {
      const d1 = new Date(checkin);
      const d2 = new Date(checkout);
      return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    }
    if (searchForm && searchResultsDiv && searchWrapper) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();

        // Ocultar ficha de detalle si estaba visible
        const detailContainer = document.getElementById('wp-booking-unit-detail');
        if (detailContainer) detailContainer.style.display = 'none';
        const propertyId = searchWrapper.getAttribute('data-property-id');
        const propertyName = searchWrapper.getAttribute('data-property-name') || '';
        const checkin = document.getElementById('search_checkin').value;
        const checkout = document.getElementById('search_checkout').value;
        const adults = document.getElementById('search_adults').value;
        const children = document.getElementById('search_children').value;

        // Filtros avanzados
        const priceMinInput = document.getElementById('filter_price_min');
        const priceMaxInput = document.getElementById('filter_price_max');
        const priceMin = priceMinInput && priceMinInput.value ? Number(priceMinInput.value) : undefined;
        const priceMax = priceMaxInput && priceMaxInput.value ? Number(priceMaxInput.value) : undefined;
        const selectedServices = [];
        const serviceCheckboxes = document.querySelectorAll('.wp-booking-filter-service-checkbox:checked');
        serviceCheckboxes.forEach(function (cb) {
          selectedServices.push(cb.value);
        });

        // Guardar datos de búsqueda en el namespace global para compartirlos con la vista de detalle
        f.currentSearchData = {
          propertyId,
          checkin,
          checkout,
          nights: calcNights(checkin, checkout),
          checkinFormatted: formatDate(checkin),
          checkoutFormatted: formatDate(checkout),
          adults: Number(adults),
          children: Number(children)
        };
        const submitBtn = searchForm.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.dataset.origText = submitBtn.innerHTML;
          submitBtn.innerHTML = '<span>🔍 Buscando...</span>';
        }
        searchResultsDiv.innerHTML = '';
        searchResultsDiv.style.display = 'none';

        const payload = {
          checkin,
          checkout,
          adults: Number(adults),
          children: Number(children),
          priceMin: priceMin,
          priceMax: priceMax,
          services: selectedServices.length > 0 ? selectedServices : undefined
        };

        const resetSubmitBtn = () => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = submitBtn.dataset.origText || '🔍 Buscar';
          }
        };

        // Contenedor modal para resultados
        let resultsModal = document.getElementById('wp-booking-results-modal');
        if (!resultsModal) {
          resultsModal = document.createElement('div');
          resultsModal.id = 'wp-booking-results-modal';
          document.body.appendChild(resultsModal);
        } else if (resultsModal.parentElement !== document.body) {
          document.body.appendChild(resultsModal);
        }

        const closeResultsModal = () => {
          resultsModal.classList.remove('is-active');
          document.body.classList.remove('wp-booking-modal-open');
          setTimeout(() => {
            resultsModal.style.display = 'none';
          }, 300);
        };

        f.bookingFacilFetch(`properties/${propertyId}/search`, 'POST', payload).then(data => {
          resetSubmitBtn();
          console.log('[BookingFacil Search] Respuesta de backend:', data);
          console.log('[BookingFacil Search] Sugerencia recibida:', data ? data.suggestion : null);
          const nights = f.currentSearchData.nights;
          const checkinFmt = f.currentSearchData.checkinFormatted;
          const checkoutFmt = f.currentSearchData.checkoutFormatted;

          if (!data.success || !Array.isArray(data.results) || data.results.length === 0) {
            let availableUnitsHtml = '';
            if (Array.isArray(data.available_units_ranges) && data.available_units_ranges.length > 0) {
              const cfg = window.bookingFacilConfig || {};
              const placeholderUrl = cfg.placeholder_url || '';

              const unitsCards = data.available_units_ranges.map(unit => {
                const thumb = unit.thumb || placeholderUrl;
                const minNightsBadge = unit.min_nights > 1 ? `<span class="wp-booking-range-meta-pill wp-booking-range-meta-pill--warning">🌙 Mínimo: ${parseInt(unit.min_nights, 10)} noches</span>` : '';

                const chipsHtml = (unit.ranges || []).map(r => {
                  const priceTxt = r.price_from ? `<span class="wp-booking-range-price-pill">Desde ${f.formatMoney(r.price_from)}/noche</span>` : '';
                  return `
                    <button type="button" class="wp-booking-range-chip-btn" data-checkin="${f.escapeHtml(r.suggested_checkin)}" data-checkout="${f.escapeHtml(r.suggested_checkout)}" title="Consultar disponibilidad en este período">
                      <span>📅 ${f.escapeHtml(r.label)}</span>
                      ${priceTxt}
                      <span>➔</span>
                    </button>
                  `;
                }).join('');

                return `
                  <div class="wp-booking-range-unit-card">
                    <div class="wp-booking-range-unit-thumb" data-thumb="${f.escapeHtml(thumb)}"></div>
                    <div class="wp-booking-range-unit-info">
                      <div class="wp-booking-range-unit-header">
                        <h3 class="wp-booking-range-unit-name">${f.escapeHtml(unit.name)}</h3>
                      </div>
                      <div class="wp-booking-range-unit-meta">
                        <span class="wp-booking-range-meta-pill">👥 Hasta ${(parseInt(unit.capacity.adults, 10) || 0) + (parseInt(unit.capacity.children, 10) || 0)} personas</span>
                        ${minNightsBadge}
                      </div>
                      <div class="wp-booking-range-chips-list">
                        ${chipsHtml}
                      </div>
                    </div>
                  </div>
                `;
              }).join('');

              availableUnitsHtml = `
                <div class="wp-booking-available-ranges-section">
                  <div class="wp-booking-available-ranges-title">
                    <span>🗓️</span>
                    <span>Temporadas y fechas disponibles para tu grupo:</span>
                  </div>
                  <p class="wp-booking-available-ranges-desc">
                    Elige una temporada para consultar disponibilidad y tarifas de forma inmediata:
                  </p>
                  <div class="wp-booking-available-ranges-grid">
                    ${unitsCards}
                  </div>
                </div>
              `;
            }

            const defaultMsg = 'No se encontraron unidades disponibles para las fechas y capacidad seleccionadas.';
            const isPausedByLimit = Boolean(data.booking_paused_by_limit);
            const showDetailMsg = !isPausedByLimit && data.message && data.message.trim() !== defaultMsg;
            const headerTitle = isPausedByLimit
              ? '🔄 Motor de reservas online en actualización'
              : '🔍 Resultados de Disponibilidad';

            const cfg = window.bookingFacilConfig || {};
            const rawPhone = (cfg.whatsapp_number || cfg.property_phone || '').replace(/\D/g, '');
            const waText = encodeURIComponent(`Hola! Quería consultar disponibilidad y tarifa del ${checkinFmt} al ${checkoutFmt} (${adults} adultos${Number(children) > 0 ? `, ${children} niños` : ''}). En la web indica que el calendario online está aguardando confirmación en el panel de recepción.`);
            const waBtnHtml = (isPausedByLimit && rawPhone)
              ? `<a href="https://wa.me/${rawPhone}?text=${waText}" target="_blank" rel="noopener noreferrer" style="background: #16a34a; color: #fff; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 13px 22px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.25);"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.41a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24zm4.52 11.64c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.72 4.31 3.81.6.26 1.07.42 1.44.54.61.19 1.16.17 1.6.1.49-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.18-.48-.3z"/></svg><span>Consultar tarifa por WhatsApp →</span></a>`
              : '';

            const closeBtnHtml = isPausedByLimit
              ? `<button type="button" class="wp-booking-btn-modify-search" id="wp-booking-modify-search-btn" style="background: transparent; color: #334155; border: 1.5px solid #cbd5e1; padding: 13px 24px; border-radius: 10px; font-weight: 700; font-size: 0.92rem; cursor: pointer; transition: all 0.15s ease;">Cerrar</button>`
              : `<button type="button" class="wp-booking-btn wp-booking-btn-submit wp-booking-btn-modify-search" id="wp-booking-modify-search-btn">Modificar Búsqueda</button>`;

            const boxContentHtml = isPausedByLimit
              ? `
                <div style="background: linear-gradient(135deg, rgba(14, 165, 233, 0.08), rgba(16, 185, 129, 0.08)); border: 1px solid rgba(14, 165, 233, 0.28); border-radius: 14px; padding: 18px 20px; text-align: left; margin-bottom: 16px;">
                  <div style="font-size: 1rem; font-weight: 800; color: #0284c7; display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                    <span>ℹ️</span>
                    <span>¡Las unidades siguen disponibles para reservar!</span>
                  </div>
                  <p style="margin: 0; font-size: 0.9rem; color: #475569; line-height: 1.55;">
                    En este momento el calendario de reservas automáticas se encuentra aguardando confirmación en el panel de recepción del establecimiento. Por favor, comunicate directamente para consultar tu tarifa.
                  </p>
                </div>
              `
              : `
                <p class="wp-booking-no-results-title">⚠️ ${defaultMsg}</p>
                ${showDetailMsg ? `<p class="wp-booking-no-results-detail">${f.escapeHtml(data.message)}</p>` : ''}
                ${availableUnitsHtml}
                <p class="wp-booking-no-results-hint">Prueba seleccionando otras fechas o reduciendo la cantidad de personas.</p>
              `;

            resultsModal.innerHTML = `
              <div class="wp-booking-results-dialog" role="dialog" aria-modal="true" style="${isPausedByLimit ? 'max-width: 680px;' : ''}">
                <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
                <div class="wp-booking-results-header">
                  <h2>${headerTitle}</h2>
                  <div class="wp-booking-results-subtitle">📍 Fechas: <strong>${f.escapeHtml(checkinFmt)}</strong> al <strong>${f.escapeHtml(checkoutFmt)}</strong> · ${parseInt(nights, 10) || 1} noche(s)</div>
                </div>
                <div class="wp-booking-no-results-box">
                  ${boxContentHtml}
                  <div style="margin-top: 18px; display: flex; gap: 12px; align-items: center; justify-content: center; flex-wrap: wrap;">
                    ${waBtnHtml}
                    ${closeBtnHtml}
                  </div>
                </div>
                ${getBrandingBadgeHtml('results_modal_ranges')}
              </div>
            `;
            resultsModal.style.display = 'flex';
            void resultsModal.offsetHeight;
            resultsModal.classList.add('is-active');
            document.body.classList.add('wp-booking-modal-open');

            // Asignar background-image de miniaturas en JS limpio
            resultsModal.querySelectorAll('.wp-booking-range-unit-thumb').forEach(el => {
              if (el.dataset.thumb) {
                el.style.backgroundImage = "url('" + el.dataset.thumb + "')";
              }
            });

            const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
            if (cBtn) cBtn.addEventListener('click', closeResultsModal);
            const mBtn = resultsModal.querySelector('#wp-booking-modify-search-btn');
            if (mBtn) mBtn.addEventListener('click', closeResultsModal);

            // Clic en chips de fechas de temporadas
            resultsModal.querySelectorAll('.wp-booking-range-chip-btn').forEach(sugBtn => {
              sugBtn.addEventListener('click', function () {
                const sugCheckin = this.getAttribute('data-checkin');
                const sugCheckout = this.getAttribute('data-checkout');
                const searchDates = document.getElementById('search_dates');
                const searchCheckin = document.getElementById('search_checkin');
                const searchCheckout = document.getElementById('search_checkout');

                if (searchCheckin) searchCheckin.value = sugCheckin;
                if (searchCheckout) searchCheckout.value = sugCheckout;
                if (searchDates && searchDates._flatpickr) {
                  searchDates._flatpickr.setDate([sugCheckin, sugCheckout], true);
                }
                closeResultsModal();

                if (form) {
                  form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                }
              });
            });
            return;
          }

          const allUnits = (data.results || []).filter(unit => !unit.is_paused);
          if (allUnits.length === 0) {
            resultsModal.innerHTML = `
              <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
                <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
                <div class="wp-booking-results-header">
                  <h2>🔍 Resultados de Disponibilidad</h2>
                  <div class="wp-booking-results-subtitle">📍 Fechas: <strong>${f.escapeHtml(checkinFmt)}</strong> al <strong>${f.escapeHtml(checkoutFmt)}</strong> · ${parseInt(nights, 10) || 1} noche(s)</div>
                </div>
                <div class="wp-booking-no-results-box">
                  <p class="wp-booking-no-results-title">⚠️ No hay unidades disponibles en este momento.</p>
                  <button type="button" class="wp-booking-btn wp-booking-btn-submit wp-booking-btn-modify-search" id="wp-booking-modify-search-btn">Modificar Búsqueda</button>
                </div>
                ${getBrandingBadgeHtml('results_modal_empty')}
              </div>
            `;
            resultsModal.style.display = 'flex';
            void resultsModal.offsetHeight;
            resultsModal.classList.add('is-active');
            document.body.classList.add('wp-booking-modal-open');

            const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
            if (cBtn) cBtn.addEventListener('click', closeResultsModal);
            const mBtn = resultsModal.querySelector('#wp-booking-modify-search-btn');
            if (mBtn) mBtn.addEventListener('click', closeResultsModal);
            return;
          }

          const cfg = window.bookingFacilConfig || {};
          const isPaused = cfg.status === 'paused';
          const whatsappNumber = cfg.whatsapp_number || '';
          let html = '';
          allUnits.forEach(unit => {
            const placeholderUrl = cfg.placeholder_url || '';
            const unitImages = Array.isArray(unit.images) && unit.images.length > 0 ? unit.images : (placeholderUrl ? [placeholderUrl] : []);
            const firstThumb = unitImages[0] || '';
            const hasPrice = !isPaused && Number(unit.total_price) > 0;
            const priceFormatted = hasPrice ? f.formatMoney(unit.total_price) : 'Consultar tarifa';
            const unitDescription = unit.description && unit.description.length > 180 ? unit.description.substring(0, 180) + '...' : unit.description || '';
            const whatsappMessage = encodeURIComponent(`Hola, me interesa consultar la disponibilidad de la unidad "${unit.name}" en "${propertyName}".`);
            const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
            const actionButton = isPaused || !hasPrice ? `<a href="${f.escapeHtml(whatsappUrl)}" target="_blank" class="wp-booking-btn wp-booking-btn-whatsapp">💬 Consultar WhatsApp</a>` : `<button type="button" class="wp-booking-btn wp-booking-btn-book wp-booking-view-detail" data-unit-index="${allUnits.indexOf(unit)}">Ver detalle →</button>`;
            const priceMeta = hasPrice ? `<small class="wbf-style-611f81d0">Total · ${parseInt(nights, 10) || 1} noche(s) · ${f.escapeHtml(checkinFmt)}→${f.escapeHtml(checkoutFmt)}</small>` : '';

            // Especificaciones de la unidad
            const specs = [];
            const bedrooms = unit.bedrooms !== undefined && unit.bedrooms !== null ? parseInt(unit.bedrooms, 10) : 0;
            const bathrooms = unit.bathrooms !== undefined && unit.bathrooms !== null ? parseInt(unit.bathrooms, 10) : 0;
            const adults = unit.capacity ? (parseInt(unit.capacity.adults, 10) || 0) : 0;
            const children = unit.capacity ? (parseInt(unit.capacity.children, 10) || 0) : 0;
            const totalGuests = adults + children;

            if (bedrooms > 0) {
              specs.push(`🛏️ ${bedrooms} dorm.`);
            }
            if (totalGuests > 0) {
              specs.push(`👥 Hasta ${totalGuests} huéspedes`);
            }
            if (bathrooms > 0) {
              specs.push(`🚿 ${bathrooms} baño${bathrooms > 1 ? 's' : ''}`);
            }
            const specsLine = specs.length > 0 ? `<div class="wp-booking-card-specs">${specs.join(' · ')}</div>` : '';

            // Highlight diferencial
            const highlight = unit.highlight_feature || unit.highlightFeature;
            const highlightHtml = highlight ? `<div class="wp-booking-card-highlight"><span class="wp-booking-card-highlight-icon">✨</span><span>${f.escapeHtml(highlight)}</span></div>` : '';

            // Amenidades destacadas (hasta 4 con icono SVG)
            let featList = [];
            const rawFeat = unit.featured_services || unit.featuredServices;
            if (rawFeat) {
              try {
                featList = typeof rawFeat === 'string' ? JSON.parse(rawFeat) : rawFeat;
              } catch(e) {}
            }
            const unitServices = Array.isArray(unit.services) ? unit.services : [];
            const starred = unitServices.filter(s => s.featured || (Array.isArray(featList) && featList.includes(s.name)));
            const displayedServices = starred.length > 0 ? starred : unitServices.slice(0, 4);
            const top4 = displayedServices.slice(0, 4);
            const remainingCount = unitServices.length - top4.length;

            let amenitiesHtml = '';
            if (top4.length > 0) {
              amenitiesHtml = `
                <div class="wp-booking-card-amenities">
                  ${top4.map(s => `
                    <span class="wp-booking-card-amenity-badge" title="${f.escapeHtml(s.name)}">
                      ${getAmenityIcon(s.name)}
                      <span>${f.escapeHtml(s.name)}</span>
                    </span>
                  `).join('')}
                  ${remainingCount > 0 ? `<span class="wp-booking-card-amenity-badge wp-booking-card-amenity-badge--more">+${remainingCount} más</span>` : ''}
                </div>
              `;
            }

            // Slider de medios
            const hasMultiplePhotos = unitImages.length > 1;
            const sliderMediaHtml = `
              <div class="wp-booking-card-media-slider" data-images="${f.escapeHtml(JSON.stringify(unitImages))}">
                <div class="wp-booking-card-image" data-thumb="${f.escapeHtml(firstThumb)}">
                  ${unit.video_url ? '<span class="wp-booking-video-badge">🎥 Video</span>' : ''}
                  ${hasMultiplePhotos ? `
                    <button type="button" class="wp-booking-slider-btn wp-booking-slider-prev" aria-label="Foto anterior">‹</button>
                    <button type="button" class="wp-booking-slider-btn wp-booking-slider-next" aria-label="Foto siguiente">›</button>
                    <div class="wp-booking-slider-counter">📷 <span class="wp-booking-slider-cur">1</span>/${unitImages.length}</div>
                    <div class="wp-booking-slider-dots">
                      ${unitImages.slice(0, 5).map((_, i) => `<span class="wp-booking-slider-dot ${i === 0 ? 'active' : ''}" data-index="${i}"></span>`).join('')}
                    </div>
                  ` : ''}
                </div>
              </div>
            `;

            html += `
              <div class="wp-booking-card wp-booking-card--modern" data-unit-index="${allUnits.indexOf(unit)}">
                ${sliderMediaHtml}
                <div class="wp-booking-card-content">
                  <h3 class="wp-booking-card-title">${f.escapeHtml(unit.name)}</h3>
                  ${specsLine}
                  ${highlightHtml}
                  <p class="wp-booking-card-desc">${f.escapeHtml(unitDescription)}</p>
                  ${amenitiesHtml}
                  <div class="wp-booking-card-footer">
                    <div class="wp-booking-card-price-box">
                      <span class="wp-booking-price">${priceFormatted}</span>
                      ${priceMeta}
                    </div>
                    ${actionButton}
                  </div>
                </div>
              </div>
            `;
          });

          // Disparar evento de comercio electrónico GA4 en dataLayer (Paso 1: Búsqueda)
          try {
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({
              event: 'view_search_results',
              booking_search: {
                checkin: checkin,
                checkout: checkout,
                nights: nights,
                adults: Number(adults),
                children: Number(children),
                results_count: allUnits.length
              },
              ecommerce: {
                items: allUnits.map((u, idx) => ({
                  item_id: String(u.id),
                  item_name: u.name,
                  price: Number(u.total_price) || 0,
                  index: idx + 1
                }))
              }
            });
          } catch (e) {}

          const gridModifier = allUnits.length === 1 ? 'wp-booking-grid--1' : allUnits.length === 2 ? 'wp-booking-grid--2' : 'wp-booking-grid--many';

          resultsModal.innerHTML = `
            <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
              <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
              <div class="wp-booking-results-header">
                <h2>🏨 Alojamientos disponibles (${allUnits.length})</h2>
                <div class="wp-booking-results-subtitle">📍 Fechas: <strong>${f.escapeHtml(checkinFmt)}</strong> al <strong>${f.escapeHtml(checkoutFmt)}</strong> · ${parseInt(nights, 10) || 1} noche(s) · ${parseInt(adults, 10) || 1} adultos, ${parseInt(children, 10) || 0} niños</div>
              </div>
              <div class="wp-booking-grid ${gridModifier}" id="wp-booking-modal-grid">
                ${html}
              </div>
              ${getBrandingBadgeHtml('results_modal')}
            </div>
          `;

          resultsModal.querySelectorAll('.wp-booking-card-image').forEach(el => {
            el.style.backgroundImage = "url('" + el.dataset.thumb + "')";
          });

          // Inicializar carruseles de fotos en cada tarjeta
          initCardSliders(resultsModal);

          resultsModal.style.display = 'flex';
          void resultsModal.offsetHeight;
          resultsModal.classList.add('is-active');
          document.body.classList.add('wp-booking-modal-open');

          const dialogEl = resultsModal.querySelector('.wp-booking-results-dialog');
          if (dialogEl) dialogEl.scrollTop = 0;

          // Evento cerrar modal
          const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
          if (cBtn) cBtn.addEventListener('click', closeResultsModal);

          resultsModal.addEventListener('click', function (ev) {
            if (ev.target === resultsModal) {
              closeResultsModal();
            }
          });

          // Evento al hacer click en una tarjeta o botón de ver detalle
          resultsModal.querySelectorAll('.wp-booking-view-detail, .wp-booking-card').forEach(el => {
            el.addEventListener('click', function (ev) {
              ev.stopPropagation();
              if (isPaused) return;
              const btn = ev.currentTarget.classList.contains('wp-booking-view-detail') ? ev.currentTarget : ev.currentTarget.querySelector('.wp-booking-view-detail');
              if (!btn) return;
              const idx = Number(btn.getAttribute('data-unit-index'));
              const unit = allUnits[idx];
              if (unit && typeof window.bookingFacilRenderDetailView === 'function') {
                console.log('[BookingFacil] Clic en Ver Detalle para unidad:', unit.name, unit);
                try {
                  window.bookingFacilRenderDetailView(unit, allUnits);
                  resultsModal.classList.remove('is-active');
                  resultsModal.style.display = 'none';
                } catch (err) {
                  console.error('[BookingFacil] Error al ejecutar window.bookingFacilRenderDetailView:', err);
                }
              } else {
                console.warn('[BookingFacil] No se encontró window.bookingFacilRenderDetailView o la unidad no existe:', unit);
              }
            });
          });
        }).catch(err => {
          resetSubmitBtn();
          resultsModal.innerHTML = `
            <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
              <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
              <div class="wp-booking-results-header">
                <h2>❌ Error en la búsqueda</h2>
              </div>
              <div class="wp-booking-no-results-box wp-booking-search-error-box">
                <p class="wp-booking-no-results-title">No se pudo conectar con el servidor para consultar disponibilidad. Por favor intente nuevamente.</p>
                <button type="button" class="wp-booking-btn wp-booking-btn-submit wp-booking-btn-modify-search wp-booking-btn-retry" id="wp-booking-modify-search-btn">Reintentar</button>
              </div>
            </div>
          `;
          resultsModal.style.display = 'flex';
          void resultsModal.offsetHeight;
          resultsModal.classList.add('is-active');
          document.body.classList.add('wp-booking-modal-open');

          const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
          if (cBtn) cBtn.addEventListener('click', closeResultsModal);
          const mBtn = resultsModal.querySelector('#wp-booking-modify-search-btn');
          if (mBtn) mBtn.addEventListener('click', closeResultsModal);
        });
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookingSearch);
  } else {
    initBookingSearch();
  }
})();