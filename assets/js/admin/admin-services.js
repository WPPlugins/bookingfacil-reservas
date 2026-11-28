/**
/**
 * Gestión de Servicios.
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  // Vincular utilidades comunes
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const cfg = window.bookingFacilConfig || {};

  // Elementos DOM
  const formGlobalServices = document.getElementById('wp-booking-global-services-form');
  const globalServicesList = document.getElementById('wp-booking-global-services-list');
  const addGlobalServiceBtn = document.getElementById('wp-booking-add-global-service-btn');
  const feedbackGlobalServices = document.getElementById('wp-booking-global-services-feedback');
  let allUnits = [];
  let currentPropertyId = null;

  // Cargar si estamos en la vista de servicios
  if (document.getElementById('wp-booking-global-services-form')) {
    loadGlobalServices();
  }
  function loadGlobalServices() {
    if (!globalServicesList) return;
    globalServicesList.innerHTML = 'Cargando servicios y estado de uso... <span class="wp-booking-admin-spinner"></span>';
    bookingFacilAdminFetch('properties', 'GET').then(data => {
      if (data.success && data.properties && data.properties.length > 0) {
        const property = data.properties[0];
        currentPropertyId = property.id;
        allUnits = property.units || [];
        if (Array.isArray(property.services) && property.services.length > 0) {
          if (window.bookingFacilConfig) {
            window.bookingFacilConfig.global_services = property.services;
          }
        }
      }
      renderGlobalServicesList();
    }).catch(err => {
      renderGlobalServicesList();
    });
  }

  // Catálogo completo de iconos monocromáticos en blanco y negro (Lucide/Feather, licencia MIT)
  // Organizado en 7 categorías temáticas para alojamientos
  const HOTEL_ICON_GROUPS = [
    {
      category: '1. Conectividad y Climatización',
      icons: {
        'wifi': {
          label: 'Wi-Fi / Internet',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>'
        },
        'laptop': {
          label: 'Wi-Fi Alta Velocidad / Home Office',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"></path></svg>'
        },
        'wind': {
          label: 'Aire Acondicionado (Frío/Calor)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"></path><path d="M9.6 4.6A2 2 0 1 1 11 8H2"></path><path d="M12.6 19.4A2 2 0 1 0 14 16H2"></path></svg>'
        },
        'flame': {
          label: 'Calefacción / Radiadores',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>'
        },
        'fireplace': {
          label: 'Hogar a leña / Salamandra',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h16"></path><path d="M4 21V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"></path><path d="M9 21v-6a3 3 0 0 1 6 0v6"></path><path d="M12 11a1.5 1.5 0 0 1 1.5 1.5c0 1-1.5 2.5-1.5 2.5s-1.5-1.5-1.5-2.5A1.5 1.5 0 0 1 12 11z"></path></svg>'
        },
        'fan': {
          label: 'Ventilador (Techo / Pie)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z"></path><circle cx="12" cy="12" r="2"></circle></svg>'
        },
        'shower-head': {
          label: 'Agua caliente 24 hs',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 4 2.5 2.5"></path><path d="M13.5 6.5a4.95 4.95 0 0 0-7 7L11 18l7-7-4.5-4.5Z"></path><path d="m15 5 6-1-1 6"></path><path d="M4 10v.01"></path><path d="M7 13v.01"></path><path d="M10 16v.01"></path><path d="M13 19v.01"></path></svg>'
        },
        'zap': {
          label: 'Generador / Grupo electrógeno',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>'
        }
      }
    },
    {
      category: '2. Exteriores y Recreación',
      icons: {
        'waves': {
          label: 'Piscina / Pileta al aire libre',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path></svg>'
        },
        'sun': {
          label: 'Piscina climatizada / Solarium',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>'
        },
        'bath': {
          label: 'Jacuzzi / Hidromasaje',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1C4.7 2.5 4 3.2 4 4v2"></path><path d="M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3a1 1 0 0 1 1-1Z"></path><path d="M6 12V8a2 2 0 0 1 2-2h1"></path></svg>'
        },
        'grill': {
          label: 'Parrilla / Asador individual',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c2.76 0 5-2.24 5-5H7c0 2.76 2.24 5 5 5z"></path><path d="M7 12v3a5 5 0 0 0 10 0v-3"></path><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>'
        },
        'fire': {
          label: 'Horno de barro / Asador criollo',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 3 4 4 4 8a6 6 0 0 1-12 0c0-4 3-5 4-8 1 2 2 3 4 0z"></path></svg>'
        },
        'trees': {
          label: 'Jardín / Parque amplio',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10v.2A3 3 0 0 1 8.9 16v5"></path><path d="M14 14v.2a3 3 0 0 0 1.1 5.8H16"></path><path d="M4 18v3"></path><circle cx="8" cy="8" r="5"></circle><path d="M16 16a5 5 0 0 0 3-8.8A5 5 0 0 0 13 4"></path></svg>'
        },
        'mountain': {
          label: 'Deck / Balcón con vista panorámica',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"></path></svg>'
        },
        'anchor': {
          label: 'Bajada / Acceso a río o lago',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"></circle><line x1="12" y1="22" x2="12" y2="8"></line><path d="M5 12H2a10 10 0 0 0 20 0h-3"></path></svg>'
        },
        'smile': {
          label: 'Juegos infantiles / Plaza',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>'
        },
        'activity': {
          label: 'Cancha deportiva (Fútbol/Tenis/Pádel)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>'
        }
      }
    },
    {
      category: '3. Cocina y Gastronomía',
      icons: {
        'cooking-pot': {
          label: 'Cocina completa con horno',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"></path><path d="M20 12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6"></path><path d="M10 8h4"></path><path d="M12 2v2"></path><path d="m8 4 2 4"></path><path d="m16 4-2 4"></path></svg>'
        },
        'flame-single': {
          label: 'Anafe / Hornalla eléctrica o gas',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="3"></circle></svg>'
        },
        'refrigerator': {
          label: 'Heladera con freezer',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"></path><path d="M3 10h18"></path><path d="M7 6v1"></path><path d="M7 14v3"></path></svg>'
        },
        'wine': {
          label: 'Frigobar / Minibar',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M7 10h10"></path><path d="M12 15v7"></path><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"></path></svg>'
        },
        'microwave': {
          label: 'Microondas',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="15" x="2" y="4" rx="2"></rect><rect width="10" height="9" x="5" y="7" rx="1"></rect><path d="M18 8h.01"></path><path d="M18 12h.01"></path><path d="M18 16h.01"></path></svg>'
        },
        'coffee': {
          label: 'Cafetera / Pava eléctrica',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"></path><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"></path><line x1="6" x2="6" y1="2" y2="4"></line><line x1="10" x2="10" y1="2" y2="4"></line><line x1="14" x2="14" y1="2" y2="4"></line></svg>'
        },
        'utensils': {
          label: 'Vajilla y utensilios de cocina',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"></path><path d="M15 11v11"></path><path d="M5 2v14a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V2"></path><path d="M9 22V2"></path></svg>'
        },
        'sandwich': {
          label: 'Tostadora / Licuadora',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"></path><path d="M3 11h18"></path></svg>'
        },
        'croissant': {
          label: 'Desayuno incluido / Opcional',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4.6 13.4 1.8 1.8a4 4 0 0 0 5.6 0l4.6-4.6a4 4 0 0 0 0-5.6l-1.8-1.8"></path><path d="m2 16 1.4-1.4"></path><path d="m22 8-1.4 1.4"></path></svg>'
        }
      }
    },
    {
      category: '4. Estacionamiento y Accesibilidad',
      icons: {
        'car': {
          label: 'Cochera techada / Cubierta',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="12" x="3" y="6" rx="2"></rect><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle><path d="M5 14h14"></path></svg>'
        },
        'parking-circle': {
          label: 'Estacionamiento en el predio',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9 17V7h4a3 3 0 0 1 0 6H9"></path></svg>'
        },
        'truck': {
          label: 'Apto vehículos grandes / Motorhome',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"></path><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"></path><circle cx="7.5" cy="17.5" r="2.5"></circle><circle cx="17.5" cy="17.5" r="2.5"></circle></svg>'
        },
        'plug-zap': {
          label: 'Cargador para vehículo eléctrico',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m13 2-2 2.5h3L12 7"></path><path d="M10 14v-3"></path><path d="M14 14v-3"></path><path d="M11 19c-1.7 0-3-1.3-3-3v-2h8v2c0 1.7-1.3 3-3 3Z"></path><path d="M12 19v3"></path></svg>'
        },
        'accessibility': {
          label: 'Accesible movilidad reducida / Rampa',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="4" r="1"></circle><path d="m18 19 1-7-6 1"></path><path d="m5 8 3-3 5.5 3-2.36 3.5"></path><path d="M4.24 14.5a5 5 0 0 0 6.88 6"></path><path d="M13.76 17.5a5 5 0 0 0-6.88-6"></path></svg>'
        },
        'home': {
          label: 'Planta baja / Sin escaleras',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>'
        }
      }
    },
    {
      category: '5. Camping y Glamping',
      icons: {
        'tent': {
          label: 'Parcela con sombra / Carpa / Glamping',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 20-7-14-7 14h14z"></path><path d="m12 6 4 14"></path><path d="M7.5 17h9"></path></svg>'
        },
        'plug': {
          label: 'Tomacorriente en parcela (220V)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"></path><path d="M9 8V2"></path><path d="M15 8V2"></path><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"></path></svg>'
        },
        'faucet': {
          label: 'Agua corriente en parcela',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h10a4 4 0 0 1 4 4v4"></path><path d="M17 17h4"></path><path d="M10 9v4"></path><path d="M7 6h6"></path><path d="M10 6V3"></path></svg>'
        },
        'bath-shared': {
          label: 'Baños y vestuarios compartidos',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3a1 1 0 0 1 1-1Z"></path><path d="M6 12V5a2 2 0 0 1 2-2h1"></path></svg>'
        },
        'shirt': {
          label: 'Sector de piletas para lavado',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path></svg>'
        },
        'table': {
          label: 'Mesas y bancos fijos',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"></path><path d="M4 6v12"></path><path d="M20 6v12"></path><path d="M2 14h20"></path></svg>'
        },
        'store': {
          label: 'Proveeduría / Kiosco en predio',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"></path><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"></path><path d="M2 7h20"></path></svg>'
        },
        'campfire': {
          label: 'Fogón / Zona de fogata',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 19-8-6"></path><path d="m6 19 8-6"></path><path d="M12 3a4 4 0 0 0-3 6.5C10 11 12 13 12 15c0-2 2-4 3-5.5A4 4 0 0 0 12 3z"></path></svg>'
        }
      }
    },
    {
      category: '6. Políticas, Bienestar y Seguridad',
      icons: {
        'paw': {
          label: 'Pet Friendly / Acepta mascotas',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="17" r="3"></circle><circle cx="6" cy="11" r="2"></circle><circle cx="18" cy="11" r="2"></circle><circle cx="9" cy="6" r="1.5"></circle><circle cx="15" cy="6" r="1.5"></circle></svg>'
        },
        'bed': {
          label: 'Ropa blanca (Sábanas y toallas)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"></path><path d="M2 8h18a2 2 0 0 1 2 2v10"></path><path d="M2 17h20"></path><path d="M6 8v9"></path></svg>'
        },
        'sparkles': {
          label: 'Servicio de limpieza diario/intermedio',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path></svg>'
        },
        'washing-machine': {
          label: 'Lavarropas / Lavadero',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3"></path><path d="M17 6h.01"></path><rect width="18" height="20" x="3" y="2" rx="2"></rect><circle cx="12" cy="13" r="5"></circle><path d="M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5"></path></svg>'
        },
        'shield-check': {
          label: 'Seguridad 24 hs / Predio cerrado',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path></svg>'
        },
        'lock': {
          label: 'Caja de seguridad / Caja fuerte',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>'
        },
        'tv': {
          label: 'Smart TV / Cable / Streaming',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="15" x="2" y="7" rx="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>'
        },
        'briefcase': {
          label: 'Espacio de trabajo dedicado',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>'
        }
      }
    },
    {
      category: '7. Básicos y Extras',
      icons: {
        'bell': {
          label: 'Recepción 24 hs / Atención',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>'
        },
        'bike': {
          label: 'Bicicletas de paseo',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path></svg>'
        },
        'check': {
          label: 'Comodidad General (Check)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
        }
      }
    }
  ];

  // Aplanador rápido para búsqueda por clave
  const HOTEL_ICONS = {};
  HOTEL_ICON_GROUPS.forEach(g => {
    Object.assign(HOTEL_ICONS, g.icons);
  });

  function getIconSvg(iconKey) {
    return HOTEL_ICONS[iconKey] ? HOTEL_ICONS[iconKey].svg : HOTEL_ICONS.check.svg;
  }

  function buildCustomIconDropdownHtml(selectedKey) {
    const current = HOTEL_ICONS[selectedKey] || HOTEL_ICONS.check;
    let optionsHtml = '';

    HOTEL_ICON_GROUPS.forEach(group => {
      optionsHtml += `<div class="wp-booking-icon-group-title">${group.category}</div>`;
      for (const key in group.icons) {
        const iconData = group.icons[key];
        const isSelected = key === selectedKey ? 'is-selected' : '';
        optionsHtml += `
          <div class="wp-booking-icon-option ${isSelected}" data-key="${key}" data-label="${iconData.label.toLowerCase()}">
            <span class="wp-booking-icon-svg">${iconData.svg}</span>
            <span class="wp-booking-icon-label">${iconData.label}</span>
          </div>
        `;
      }
    });

    return `
      <div class="wp-booking-icon-picker-dropdown">
        <button type="button" class="wp-booking-icon-picker-trigger" title="Haz clic para elegir un ícono">
          <span class="wp-booking-icon-picker-current-svg">${current.svg}</span>
          <span class="wp-booking-icon-picker-current-label">${current.label}</span>
          <span class="wp-booking-icon-picker-arrow">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </span>
        </button>
        <input type="hidden" class="global-service-icon-select" value="${selectedKey}" />
        <div class="wp-booking-icon-picker-menu">
          <div class="wp-booking-icon-picker-search-wrap">
            <input type="text" class="wp-booking-icon-picker-search" placeholder="🔍 Buscar ícono (ej. wifi, piscina, auto)..." />
          </div>
          <div class="wp-booking-icon-picker-options">
            ${optionsHtml}
          </div>
        </div>
      </div>
    `;
  }

  function matchDefaultIcon(name) {
    if (!name) return 'check';
    const norm = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    // Conectividad y clima
    if (norm.includes('fibra') || norm.includes('remoto') || norm.includes('oficina') || norm.includes('laptop')) return 'laptop';
    if (norm.includes('wifi') || norm.includes('internet')) return 'wifi';
    if (norm.includes('aire') || norm.includes('acondicionado') || norm.includes('clima')) return 'wind';
    if (norm.includes('leña') || norm.includes('salamandra') || norm.includes('chimenea') || norm.includes('hogar')) return 'fireplace';
    if (norm.includes('calefacc') || norm.includes('radiador') || norm.includes('estufa')) return 'flame';
    if (norm.includes('ventilador')) return 'fan';
    if (norm.includes('agua caliente') || norm.includes('termotanque') || norm.includes('caldera')) return 'shower-head';
    if (norm.includes('generador') || norm.includes('electrogeno')) return 'zap';

    // Exteriores y recreación
    if (norm.includes('climatizada')) return 'sun';
    if (norm.includes('piscina') || norm.includes('pileta') || norm.includes('natatorio')) return 'waves';
    if (norm.includes('jacuzzi') || norm.includes('hidromasaje')) return 'bath';
    if (norm.includes('horno de barro') || norm.includes('asador criollo')) return 'fire';
    if (norm.includes('parrilla') || norm.includes('asador') || norm.includes('barbacoa')) return 'grill';
    if (norm.includes('jardin') || norm.includes('parque') || norm.includes('arbol')) return 'trees';
    if (norm.includes('rio') || norm.includes('lago') || norm.includes('bajada') || norm.includes('costa') || norm.includes('playa')) return 'anchor';
    if (norm.includes('vista') || norm.includes('sierra') || norm.includes('montana') || norm.includes('balcon') || norm.includes('terraza')) return 'mountain';
    if (norm.includes('juego') || norm.includes('plaza') || norm.includes('hamaca')) return 'smile';
    if (norm.includes('cancha') || norm.includes('futbol') || norm.includes('tenis') || norm.includes('padel') || norm.includes('deporte')) return 'activity';

    // Cocina
    if (norm.includes('cocina completa') || norm.includes('horno')) return 'cooking-pot';
    if (norm.includes('anafe') || norm.includes('hornalla')) return 'flame-single';
    if (norm.includes('frigobar') || norm.includes('minibar')) return 'wine';
    if (norm.includes('heladera') || norm.includes('freezer')) return 'refrigerator';
    if (norm.includes('microonda')) return 'microwave';
    if (norm.includes('pava') || norm.includes('cafetera') || norm.includes('cafe')) return 'coffee';
    if (norm.includes('vajilla') || norm.includes('cubierto') || norm.includes('olla')) return 'utensils';
    if (norm.includes('tostador') || norm.includes('licuadora')) return 'sandwich';
    if (norm.includes('desayuno')) return 'croissant';

    // Estacionamiento
    if (norm.includes('techada') || norm.includes('cubierta') || norm.includes('cochera')) return 'car';
    if (norm.includes('estacionamiento')) return 'parking-circle';
    if (norm.includes('motorhome') || norm.includes('casilla') || norm.includes('lancha') || norm.includes('camion')) return 'truck';
    if (norm.includes('electrico') || norm.includes('wallbox') || norm.includes('cargador')) return 'plug-zap';
    if (norm.includes('movilidad') || norm.includes('reducida') || norm.includes('rampa') || norm.includes('accesib')) return 'accessibility';
    if (norm.includes('planta baja') || norm.includes('sin escalera')) return 'home';

    // Camping
    if (norm.includes('carpa') || norm.includes('camping') || norm.includes('glamping') || norm.includes('parcela')) return 'tent';
    if (norm.includes('enchufe') || norm.includes('tomacorriente') || norm.includes('electricidad')) return 'plug';
    if (norm.includes('canilla') || norm.includes('grifo')) return 'faucet';
    if (norm.includes('compartido') || norm.includes('vestuario')) return 'bath-shared';
    if (norm.includes('fogon') || norm.includes('fogata')) return 'campfire';
    if (norm.includes('proveeduria') || norm.includes('kiosco') || norm.includes('almacen')) return 'store';
    if (norm.includes('lavadero') || norm.includes('lavarropa')) return 'washing-machine';
    if (norm.includes('mesa') || norm.includes('banco')) return 'table';

    // Políticas y seguridad
    if (norm.includes('mascota') || norm.includes('pet') || norm.includes('perro') || norm.includes('gato')) return 'paw';
    if (norm.includes('sabana') || norm.includes('toalla') || norm.includes('blanca') || norm.includes('ropa')) return 'bed';
    if (norm.includes('limpieza') || norm.includes('mucama')) return 'sparkles';
    if (norm.includes('seguridad') || norm.includes('vigilancia') || norm.includes('porton') || norm.includes('camara')) return 'shield-check';
    if (norm.includes('caja fuerte') || norm.includes('caja de seguridad')) return 'lock';
    if (norm.includes('tv') || norm.includes('smart') || norm.includes('cable') || norm.includes('streaming') || norm.includes('televis')) return 'tv';
    if (norm.includes('escritorio') || norm.includes('trabajo')) return 'briefcase';

    // Extras
    if (norm.includes('recepcion') || norm.includes('atencion') || norm.includes('conserje')) return 'bell';
    if (norm.includes('bici')) return 'bike';

    return 'check';
  }

  function renderGlobalServicesList() {
    if (!globalServicesList) return;
    globalServicesList.innerHTML = '';
    const cfgObj = window.bookingFacilConfig || {};
    const services = cfgObj.global_services || [];
    if (services.length === 0) {
      globalServicesList.innerHTML = '<div class="wp-booking-empty-services-msg" style="padding: 24px 16px; color: #94a3b8; font-size: 13px; text-align: center;">No hay servicios configurados todavía. Haz clic en el botón de abajo para agregar el primero.</div>';
      return;
    }
    services.forEach(s => {
      addGlobalServiceRow(s);
    });
  }

  function addGlobalServiceRow(serviceData = '') {
    if (!globalServicesList) return;

    const emptyMsg = globalServicesList.querySelector('.wp-booking-empty-services-msg');
    if (emptyMsg) emptyMsg.remove();

    let name = '';
    let iconKey = 'check';

    if (typeof serviceData === 'string') {
      name = serviceData;
      iconKey = matchDefaultIcon(name);
    } else if (serviceData && typeof serviceData === 'object') {
      name = serviceData.name || '';
      iconKey = serviceData.icon || matchDefaultIcon(name);
    }

    const row = document.createElement('div');
    row.className = 'wp-booking-global-service-row';

    const unitsUsing = [];
    if (name) {
      const nameLower = name.trim().toLowerCase();
      allUnits.forEach(unit => {
        if (unit.services && unit.services.some(s => s.name && s.name.trim().toLowerCase() === nameLower)) {
          unitsUsing.push(unit.name);
        }
      });
    }
    const isInUse = unitsUsing.length > 0;

    let removeBtnHtml = '';
    let badgeHtml = '';
    if (isInUse) {
      const unitsListStr = unitsUsing.join(', ');
      badgeHtml = `
        <span class="wp-booking-badge-in-use wbf-style-888a4b70" 
              title="Este servicio está en uso en: ${unitsListStr}">
              En uso 🔒
        </span>
      `;
      removeBtnHtml = `
        <button type="button" class="button wp-booking-remove-global-service-btn wbf-style-2d21a262" disabled 
                title="No se puede eliminar porque está en uso en: ${unitsListStr}">&times;</button>
      `;
    } else {
      removeBtnHtml = `
        <button type="button" class="button wp-booking-remove-global-service-btn wbf-style-60e59e80">&times;</button>
      `;
    }

    const iconPickerHtml = buildCustomIconDropdownHtml(iconKey);

    row.innerHTML = `
      <div class="wp-booking-col-icon">
        ${iconPickerHtml}
      </div>
      <div class="wp-booking-col-name">
        <input type="text" class="global-service-name-input wbf-style-49cdf874" value="${name}" placeholder="Ej: Pileta climatizada" required ${isInUse ? 'readonly' : ''} style="width: 100%; height: 40px; border-radius: 6px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12); color: #fff; padding: 0 12px; box-sizing: border-box;" />
      </div>
      <div class="wp-booking-col-actions" style="display: flex; gap: 8px; justify-content: flex-end; align-items: center;">
        ${badgeHtml}
        ${removeBtnHtml}
      </div>
    `;

    // Interactividad del Custom Dropdown
    const dropdown = row.querySelector('.wp-booking-icon-picker-dropdown');
    const trigger = dropdown.querySelector('.wp-booking-icon-picker-trigger');
    const hiddenInput = dropdown.querySelector('.global-service-icon-select');
    const currentSvg = dropdown.querySelector('.wp-booking-icon-picker-current-svg');
    const currentLabel = dropdown.querySelector('.wp-booking-icon-picker-current-label');
    const searchInput = dropdown.querySelector('.wp-booking-icon-picker-search');
    const optionsContainer = dropdown.querySelector('.wp-booking-icon-picker-options');
    const options = optionsContainer.querySelectorAll('.wp-booking-icon-option');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.contains('is-open');
      // Cerrar otros dropdowns abiertos
      document.querySelectorAll('.wp-booking-icon-picker-dropdown.is-open').forEach(d => {
        if (d !== dropdown) d.classList.remove('is-open');
      });
      dropdown.classList.toggle('is-open', !isOpen);
      if (!isOpen) {
        searchInput.value = '';
        options.forEach(opt => opt.style.display = 'flex');
        optionsContainer.querySelectorAll('.wp-booking-icon-group-title').forEach(t => t.style.display = 'block');
        setTimeout(() => searchInput.focus(), 60);
      }
    });

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.toLowerCase().trim();
      options.forEach(opt => {
        const label = opt.getAttribute('data-label') || '';
        const key = opt.getAttribute('data-key') || '';
        if (!q || label.includes(q) || key.includes(q)) {
          opt.style.display = 'flex';
        } else {
          opt.style.display = 'none';
        }
      });

      // Ocultar títulos de categoría si no hay opciones visibles
      optionsContainer.querySelectorAll('.wp-booking-icon-group-title').forEach(title => {
        let sibling = title.nextElementSibling;
        let hasVisible = false;
        while (sibling && !sibling.classList.contains('wp-booking-icon-group-title')) {
          if (sibling.style.display !== 'none') {
            hasVisible = true;
            break;
          }
          sibling = sibling.nextElementSibling;
        }
        title.style.display = hasVisible ? 'block' : 'none';
      });
    });

    searchInput.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    options.forEach(opt => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = opt.getAttribute('data-key');
        if (HOTEL_ICONS[key]) {
          hiddenInput.value = key;
          currentSvg.innerHTML = HOTEL_ICONS[key].svg;
          currentLabel.textContent = HOTEL_ICONS[key].label;
          options.forEach(o => o.classList.remove('is-selected'));
          opt.classList.add('is-selected');
        }
        dropdown.classList.remove('is-open');
      });
    });

    // Auto-sugerencia inteligente al escribir el nombre si el ícono sigue en 'check'
    const nameInput = row.querySelector('.global-service-name-input');
    if (nameInput && !isInUse) {
      nameInput.addEventListener('input', () => {
        if (hiddenInput.value === 'check') {
          const suggestedKey = matchDefaultIcon(nameInput.value);
          if (suggestedKey !== 'check' && HOTEL_ICONS[suggestedKey]) {
            hiddenInput.value = suggestedKey;
            currentSvg.innerHTML = HOTEL_ICONS[suggestedKey].svg;
            currentLabel.textContent = HOTEL_ICONS[suggestedKey].label;
            options.forEach(o => {
              o.classList.toggle('is-selected', o.getAttribute('data-key') === suggestedKey);
            });
          }
        }
      });
    }

    if (!isInUse) {
      row.querySelector('.wp-booking-remove-global-service-btn').addEventListener('click', () => {
        row.remove();
        if (globalServicesList.querySelectorAll('.wp-booking-global-service-row').length === 0) {
          globalServicesList.innerHTML = '<div class="wp-booking-empty-services-msg" style="padding: 24px 16px; color: #94a3b8; font-size: 13px; text-align: center;">No hay servicios configurados todavía. Haz clic en el botón de abajo para agregar el primero.</div>';
        }
      });
    }
    globalServicesList.appendChild(row);
  }

  // Cerrar dropdowns si se hace clic fuera
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.wp-booking-icon-picker-dropdown')) {
      document.querySelectorAll('.wp-booking-icon-picker-dropdown.is-open').forEach(d => {
        d.classList.remove('is-open');
      });
    }
  });

  if (addGlobalServiceBtn) {
    addGlobalServiceBtn.addEventListener('click', e => {
      e.preventDefault();
      addGlobalServiceRow('');
    });
  }

  if (formGlobalServices) {
    formGlobalServices.addEventListener('submit', function (e) {
      e.preventDefault();
      const rows = globalServicesList.querySelectorAll('.wp-booking-global-service-row');
      const services = [];
      const cfgObj = window.bookingFacilConfig || {};
      const formData = new FormData();
      formData.append('action', 'booking_facil_save_global_services');
      formData.append('nonce', cfgObj.save_global_services_nonce);

      rows.forEach((row, index) => {
        const nameInput = row.querySelector('.global-service-name-input');
        const iconSelect = row.querySelector('.global-service-icon-select');
        const val = nameInput ? nameInput.value.trim() : '';
        const icon = iconSelect ? iconSelect.value : 'check';
        if (val) {
          formData.append(`services[${index}][name]`, val);
          formData.append(`services[${index}][icon]`, icon);
          services.push({ name: val, icon });
        }
      });

      if (feedbackGlobalServices) {
        feedbackGlobalServices.className = 'wp-booking-admin-feedback';
        feedbackGlobalServices.style.display = 'block';
        feedbackGlobalServices.style.backgroundColor = '#f0f0f1';
        feedbackGlobalServices.style.color = '#50575e';
        feedbackGlobalServices.innerHTML = 'Guardando servicios... <span class="wp-booking-admin-spinner"></span>';
      }

      const saveAjax = fetch(cfgObj.ajax_url, {
        method: 'POST',
        body: formData
      }).then(res => res.json());

      const saveSaas = currentPropertyId
        ? bookingFacilAdminFetch(`properties/${currentPropertyId}`, 'PUT', { services }).catch(() => null)
        : Promise.resolve(null);

      Promise.all([saveAjax, saveSaas]).then(([data]) => {
        if (data && data.success) {
          if (feedbackGlobalServices) {
            feedbackGlobalServices.className = 'wp-booking-admin-feedback success';
            feedbackGlobalServices.style.backgroundColor = '#e7f4ec';
            feedbackGlobalServices.style.color = '#0e6231';
            feedbackGlobalServices.textContent = '¡Servicios guardados con éxito!';
          }
          cfgObj.global_services = services;
          setTimeout(() => {
            feedbackGlobalServices.style.display = 'none';
          }, 2000);
        } else {
          if (feedbackGlobalServices) {
            feedbackGlobalServices.className = 'wp-booking-admin-feedback error';
            feedbackGlobalServices.style.backgroundColor = '#fbeae5';
            feedbackGlobalServices.style.color = '#b32d2e';
            feedbackGlobalServices.textContent = (data.data && data.data.message) ? data.data.message : 'Error al guardar.';
          }
        }
      }).catch(err => {
        if (feedbackGlobalServices) {
          feedbackGlobalServices.className = 'wp-booking-admin-feedback error';
          feedbackGlobalServices.style.backgroundColor = '#fbeae5';
          feedbackGlobalServices.style.color = '#b32d2e';
          feedbackGlobalServices.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }
});