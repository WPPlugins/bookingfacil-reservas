/**
 * Gestión de Unidades Habitacionales (Alojamientos) - CRUD.
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  // Vincular utilidades comunes
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const escapeHtml = window.bookingFacilEscapeHtml;
  const bookingFacilConfig = window.bookingFacilConfig || {};

  // Elementos DOM y Variables
  const modalProp = document.getElementById('wp-booking-prop-modal');
  const openAddPropBtn = document.getElementById('wp-booking-add-prop-btn');
  const closePropBtn = modalProp ? modalProp.querySelector('.wp-booking-admin-modal-close') : null;
  const formProp = document.getElementById('wp-booking-prop-form');
  const feedbackProp = document.getElementById('wp-booking-prop-feedback');
  const savePropBtn = formProp ? formProp.querySelector('button[type="submit"]') : null;

  // Tarifas por Ocupación
  const priceOccupancyEnabledCheckbox = document.getElementById('wp-booking-prop-price-occupancy-enabled');
  const occupancyDetailsContainer = document.getElementById('wp-booking-prop-occupancy-details');
  const baseGuestsInput = document.getElementById('wp-booking-prop-base-guests');
  const occupancyHelpBtn = document.getElementById('wp-booking-occupancy-help-btn');
  const occupancyHelpCard = document.getElementById('wp-booking-occupancy-help-card');

  if (occupancyHelpBtn && occupancyHelpCard) {
    occupancyHelpBtn.addEventListener('click', function (e) {
      e.preventDefault();
      const isHidden = occupancyHelpCard.style.display === 'none' || occupancyHelpCard.style.display === '';
      occupancyHelpCard.style.display = isHidden ? 'block' : 'none';
      occupancyHelpBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
    });
  }

  // Pausar unidad
  const isPausedCheckbox = document.getElementById('wp-booking-prop-is-paused');
  if (priceOccupancyEnabledCheckbox && occupancyDetailsContainer) {
    priceOccupancyEnabledCheckbox.addEventListener('change', function () {
      occupancyDetailsContainer.style.display = this.checked ? 'block' : 'none';
    });
  }

  // Integración wp.media (Multimedia)
  const selectImagesBtn = document.getElementById('wp-booking-select-images-btn');
  const previewGrid = document.getElementById('wp-booking-images-preview-grid');
  const imagesJsonInput = document.getElementById('wp-booking-prop-images-json');
  let selectedImages = [];

  // Servicios Dinámicos con Precio
  const addServiceFieldBtn = document.getElementById('wp-booking-add-service-field-btn');
  const servicesContainer = document.getElementById('wp-booking-services-list-container');

  // Unidades Físicas e Inventario
  const propInventoryInput = document.getElementById('wp-booking-prop-inventory');
  let allUnits = [];
  function clearModalFeedback() {
    if (feedbackProp) {
      feedbackProp.style.display = 'none';
      feedbackProp.className = 'wp-booking-admin-feedback';
      feedbackProp.textContent = '';
    }
  }
  function getIcalUrl(tokenOrId) {
    if (!tokenOrId) return 'Se generará automáticamente al guardar la unidad';
    const cfg = window.bookingFacilConfig || {};
    if (cfg.ical_base_url) {
      return cfg.ical_base_url + tokenOrId + '.ics';
    }
    return '';
  }

  // Cargar si estamos en la vista de alojamientos
  if (document.getElementById('wp-booking-accommodations-list')) {
    loadAccommodations();
  }

  // ==========================================
  // SECCIÓN: INTEGRACIÓN wp.media (MULTIMEDIA)
  // ==========================================
  if (selectImagesBtn) {
    selectImagesBtn.addEventListener('click', function (e) {
      e.preventDefault();
      const mediaUploader = wp.media({
        title: 'Seleccionar Fotos de la Unidad Habitacional (Máx. 5)',
        button: {
          text: 'Usar estas fotos'
        },
        multiple: 'add',
        library: {
          type: 'image'
        }
      });
      mediaUploader.on('select', function () {
        const attachments = mediaUploader.state().get('selection').toJSON();
        attachments.forEach(attachment => {
          const url = attachment.url;
          if (!selectedImages.includes(url) && selectedImages.length < 5) {
            selectedImages.push(url);
          }
        });
        updateImagesPreview();
      });
      mediaUploader.open();
    });
  }
  function updateImagesPreview() {
    if (!previewGrid || !imagesJsonInput) return;
    previewGrid.innerHTML = '';
    imagesJsonInput.value = JSON.stringify(selectedImages);
    selectedImages.forEach((url, index) => {
      const div = document.createElement('div');
      div.style.position = 'relative';
      div.style.width = '80px';
      div.style.height = '60px';
      div.style.borderRadius = '4px';
      div.style.border = '1px solid #ccd0d4';
      div.style.backgroundImage = `url('${url}')`;
      div.style.backgroundSize = 'cover';
      div.style.backgroundPosition = 'center';
      const removeBtn = document.createElement('span');
      removeBtn.innerHTML = '&times;';
      removeBtn.style.position = 'absolute';
      removeBtn.style.top = '-5px';
      removeBtn.style.right = '-5px';
      removeBtn.style.background = '#dc3232';
      removeBtn.style.color = '#fff';
      removeBtn.style.borderRadius = '50%';
      removeBtn.style.width = '16px';
      removeBtn.style.height = '16px';
      removeBtn.style.lineHeight = '14px';
      removeBtn.style.textAlign = 'center';
      removeBtn.style.cursor = 'pointer';
      removeBtn.style.fontWeight = 'bold';
      removeBtn.style.fontSize = '12px';
      removeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        selectedImages.splice(index, 1);
        updateImagesPreview();
        if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
      });
      div.appendChild(removeBtn);
      previewGrid.appendChild(div);
    });
    if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
  }

  // =================================  // ==========================================
  // ==========================================
  // MAPA DE ICONOS SVG PARA AMENIDADES (MONOCROMÁTICOS B&W - 44 AMENITIES)
  // ==========================================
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

    // 1. Buscar coincidencia exacta en configuración de servicios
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

  // ==========================================
  // VISTA PREVIA EN VIVO DE LA CARD (MOCKUP)
  // ==========================================
  function updateLiveCardPreview() {
    const mockupEl = document.getElementById('wp-booking-card-mockup');
    const tipsEl = document.getElementById('wp-booking-preview-tips');
    if (!mockupEl) return;

    const name = document.getElementById('wp-booking-prop-name')?.value?.trim() || 'Nombre de la Unidad';
    const bedrooms = document.getElementById('wp-booking-prop-bedrooms')?.value;
    const bathrooms = document.getElementById('wp-booking-prop-bathrooms')?.value;
    const adults = parseInt(document.getElementById('wp-booking-prop-adults')?.value, 10) || 0;
    const children = parseInt(document.getElementById('wp-booking-prop-children')?.value, 10) || 0;
    const totalGuests = adults + children;
    const totalEl = document.getElementById('wp-booking-prop-capacity-total');
    if (totalEl) {
      totalEl.textContent = `Capacidad total: ${totalGuests} persona${totalGuests !== 1 ? 's' : ''}` +
        (adults > 0 ? ` (hasta ${adults} adulto${adults !== 1 ? 's' : ''}${children > 0 ? `; ${children} plaza${children !== 1 ? 's' : ''} solo para niños` : ''})` : '');
    }
    const highlight = document.getElementById('wp-booking-prop-highlight')?.value?.trim();

    // Imagen principal y slider indicator
    const hasImages = Array.isArray(selectedImages) && selectedImages.length > 0;
    const mainImg = hasImages ? selectedImages[0] : '';
    const photosCount = hasImages ? selectedImages.length : 0;

    let mediaHtml = '';
    if (hasImages) {
      const dotsHtml = photosCount > 1
        ? `<div class="wp-booking-mockup-dots">${selectedImages.slice(0, 5).map((_, i) => `<span class="wp-booking-mockup-dot ${i === 0 ? 'active' : ''}"></span>`).join('')}</div>`
        : '';
      const badgeHtml = photosCount > 1
        ? `<div class="wp-booking-mockup-counter">📷 1/${photosCount}</div>`
        : '';
      mediaHtml = `
        <div class="wp-booking-mockup-media" style="background-image: url('${mainImg}');">
          ${badgeHtml}
          ${dotsHtml}
        </div>
      `;
    } else {
      mediaHtml = `
        <div class="wp-booking-mockup-media wp-booking-mockup-media--empty">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.4;margin-bottom:6px;"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path></svg>
          <span>Sin fotos cargadas</span>
        </div>
      `;
    }

    // Fila de especificaciones (Dorms · Huéspedes · Baños)
    const specs = [];
    if (bedrooms && parseInt(bedrooms, 10) > 0) {
      specs.push(`🛏️ ${bedrooms} dorm.`);
    }
    if (totalGuests > 0) {
      specs.push(`👥 Hasta ${totalGuests} huéspedes`);
    }
    if (bathrooms && parseInt(bathrooms, 10) > 0) {
      specs.push(`🚿 ${bathrooms} baño${parseInt(bathrooms, 10) > 1 ? 's' : ''}`);
    }
    const specsHtml = specs.length > 0
      ? `<div class="wp-booking-mockup-specs">${specs.join(' · ')}</div>`
      : `<div class="wp-booking-mockup-specs wp-booking-mockup-specs--placeholder">Capacidad y distribución</div>`;

    // Amenidades destacadas
    const allServices = typeof getServicesPayload === 'function' ? getServicesPayload() : [];
    const starred = allServices.filter(s => s.featured);
    const displayedServices = starred.length > 0 ? starred : allServices.slice(0, 4);
    const top4 = displayedServices.slice(0, 4);
    const remainingCount = displayedServices.length - 4;

    let amenitiesHtml = '';
    if (top4.length > 0) {
      amenitiesHtml = `
        <div class="wp-booking-mockup-amenities">
          ${top4.map(s => `
            <span class="wp-booking-mockup-amenity" title="${s.name}">
              ${getAmenityIcon(s.name)}
              <span class="wp-booking-mockup-amenity-name">${s.name}</span>
            </span>
          `).join('')}
          ${remainingCount > 0 ? `<span class="wp-booking-mockup-amenity wp-booking-mockup-amenity--more">+${remainingCount}</span>` : ''}
        </div>
      `;
    }

    // Highlight diferencial
    let highlightHtml = '';
    if (highlight) {
      highlightHtml = `
        <div class="wp-booking-mockup-highlight">
          <span class="wp-booking-mockup-highlight-icon">✨</span>
          <span class="wp-booking-mockup-highlight-text">${escapeHtml(highlight)}</span>
        </div>
      `;
    }

    mockupEl.innerHTML = `
      <div class="wp-booking-mockup-card">
        ${mediaHtml}
        <div class="wp-booking-mockup-body">
          <h4 class="wp-booking-mockup-title">${escapeHtml(name)}</h4>
          ${specsHtml}
          ${highlightHtml}
          ${amenitiesHtml}
          <div class="wp-booking-mockup-footer">
            <div class="wp-booking-mockup-price">
              <span class="wp-booking-mockup-price-sub">Tarifa estimada</span>
              <span class="wp-booking-mockup-price-val">$ -- / noche</span>
            </div>
            <div class="wp-booking-mockup-btn">Ver Disponibilidad ➔</div>
          </div>
        </div>
      </div>
    `;

    // Consejos dinámicos de conversión
    if (tipsEl) {
      const tips = [];
      if (photosCount === 0) {
        tips.push('⚠️ <strong>Fotos:</strong> Sube al menos 3 a 5 fotos de buena calidad. Las unidades con fotos reservan hasta 4x más.');
      } else if (photosCount < 3) {
        tips.push('💡 <strong>Fotos:</strong> Tienes solo ' + photosCount + ' foto(s). Te recomendamos agregar más ángulos para generar confianza.');
      }

      if (!bedrooms) {
        tips.push('💡 <strong>Dormitorios:</strong> Indica la cantidad de dormitorios para que los viajeros filtren con precisión.');
      }

      if (!highlight) {
        tips.push('💡 <strong>Diferencial:</strong> Agrega un atributo único (ej: <em>"Vista al lago"</em>, <em>"Parrilla propia"</em>, <em>"Hidromasaje privado"</em>) para llamar la atención.');
      }

      if (starred.length === 0) {
        tips.push('⭐ <strong>Servicios:</strong> Marca hasta 4 servicios con la estrella (⭐) para destacar sus iconos en la tarjeta.');
      }

      if (tips.length === 0) {
        tipsEl.innerHTML = '<div class="wp-booking-tip-item wp-booking-tip-item--success">✨ ¡Felicidades! La tarjeta de esta unidad tiene todos los elementos clave para atraer reservas.</div>';
      } else {
        tipsEl.innerHTML = tips.map(t => `<div class="wp-booking-tip-item">${t}</div>`).join('');
      }
    }
  }

  // Listeners reactivos para el Mockup
  ['wp-booking-prop-name', 'wp-booking-prop-bedrooms', 'wp-booking-prop-bathrooms', 'wp-booking-prop-adults', 'wp-booking-prop-children'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateLiveCardPreview);
    }
  });
  const highlightInput = document.getElementById('wp-booking-prop-highlight');
  if (highlightInput) {
    highlightInput.addEventListener('input', function() {
      const countEl = document.getElementById('wp-booking-prop-highlight-count');
      if (countEl) countEl.textContent = `${this.value.length}/60`;
      updateLiveCardPreview();
    });
  }

  // ==========================================
  // SECCIÓN: SERVICIOS DINÁMICOS CON PRECIO
  // ==========================================
  if (addServiceFieldBtn && servicesContainer) {
    addServiceFieldBtn.addEventListener('click', function (e) {
      e.preventDefault();
      addServiceRow('', 0, 'per_stay', false);
    });
  }
  function toggleServicesHeader() {
    const header = document.getElementById('wp-booking-services-header');
    if (!header || !servicesContainer) return;
    const count = servicesContainer.querySelectorAll('.wp-booking-service-field-row').length;
    header.style.display = count > 0 ? 'grid' : 'none';
  }
  function addServiceRow(name = '', price = 0, chargeType = 'per_stay', featured = false) {
    if (!servicesContainer) return;
    const globalServices = bookingFacilConfig.global_services || [];
    let optionsHtml = '';
    let found = false;
    globalServices.forEach(s => {
      const sName = typeof s === 'object' && s !== null ? s.name : s;
      const selected = sName === name ? 'selected' : '';
      if (sName === name) found = true;
      optionsHtml += `<option value="${escapeHtml(sName)}" ${selected}>${escapeHtml(sName)}</option>`;
    });
    if (name && !found) {
      optionsHtml += `<option value="${escapeHtml(name)}" selected>${escapeHtml(name)}</option>`;
    }
    const chargeTypes = [{
      value: 'per_stay',
      label: 'Por estancia (único)'
    }, {
      value: 'per_night',
      label: 'Por noche (diario)'
    }, {
      value: 'per_guest',
      label: 'Por huésped'
    }, {
      value: 'per_guest_per_night',
      label: 'Por huésped por noche'
    }];
    let chargeTypeOptionsHtml = '';
    chargeTypes.forEach(t => {
      const selected = t.value === chargeType ? 'selected' : '';
      chargeTypeOptionsHtml += `<option value="${t.value}" ${selected}>${t.label}</option>`;
    });
    const row = document.createElement('div');
    row.className = 'wp-booking-service-field-row wp-booking-service-field-row--with-featured';
    row.innerHTML = `
            <select class="service-name-input" required>
                ${optionsHtml}
            </select>
            <select class="service-charge-type-input" required>
                ${chargeTypeOptionsHtml}
            </select>
            <div class="wp-booking-price-input-wrapper">
                <span class="wp-booking-price-input-symbol">$</span>
                <input type="number" class="service-price-input" value="${price}" placeholder="0 = Incluido" min="0" required />
            </div>
            <label class="wp-booking-service-featured-label" title="Marcar para mostrar icono en la tarjeta de búsqueda (máx. 4)">
                <input type="checkbox" class="service-featured-input" ${featured ? 'checked' : ''} />
                <span class="wp-booking-star-icon">⭐</span>
            </label>
            <button type="button" class="button wp-booking-remove-service-field-btn wbf-style-50a86675">&times;</button>
        `;
    row.querySelector('.wp-booking-remove-service-field-btn').addEventListener('click', function () {
      row.remove();
      toggleServicesHeader();
      if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
    });
    row.querySelectorAll('input, select').forEach(el => {
      el.addEventListener('change', () => {
        if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
      });
    });
    servicesContainer.appendChild(row);
    toggleServicesHeader();
    if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
  }
  function getServicesPayload() {
    const services = [];
    if (!servicesContainer) return services;
    const rows = servicesContainer.querySelectorAll('.wp-booking-service-field-row');
    rows.forEach(row => {
      const nameInput = row.querySelector('.service-name-input');
      const priceInput = row.querySelector('.service-price-input');
      const chargeTypeInput = row.querySelector('.service-charge-type-input');
      const featuredInput = row.querySelector('.service-featured-input');
      if (nameInput && priceInput && chargeTypeInput) {
        services.push({
          name: nameInput.value.trim(),
          price: Number(priceInput.value) || 0,
          chargeType: chargeTypeInput.value,
          featured: featuredInput ? featuredInput.checked : false
        });
      }
    });
    return services;
  }

  // ==========================================
  // SECCIÓN: CRUD Y LÍMITES
  // ==========================================
  if (propInventoryInput) {
    propInventoryInput.addEventListener('input', function () {
      const limits = bookingFacilConfig.limits;
      const limitHelp = document.getElementById('wp-booking-inventory-limit-help');
      if (limits && limits.maxTotalRooms !== null && limits.maxTotalRooms !== undefined) {
        const currentUnitId = document.getElementById('wp-booking-prop-id').value;
        const isEdit = currentUnitId !== '';
        const currentUnit = isEdit ? allUnits.find(u => u.id == currentUnitId) : null;
        const currentUnitInv = currentUnit ? Number(currentUnit.inventory) || 0 : 0;
        const otherUnitsRooms = limits.currentTotalRooms - currentUnitInv;
        const available = limits.maxTotalRooms - otherUnitsRooms;
        const maxVal = Math.max(1, available);
        const val = parseInt(this.value, 10) || 1;
        if (val > maxVal) {
          this.value = maxVal;
          if (limitHelp) {
            limitHelp.innerHTML = `<strong class="wbf-style-ecc5dd78">⚠️ Límite del plan superado. Cantidad ajustada al máximo permitido (${maxVal}).</strong>`;
          }
        } else {
          if (limitHelp) {
            limitHelp.style.color = '#a1a1aa';
            limitHelp.innerHTML = `Disponibles para asignar: <strong>${available}</strong> de <strong>${limits.maxTotalRooms}</strong> unidades totales del plan.`;
          }
        }
      }
      const qty = Math.max(1, parseInt(this.value) || 1);
      generateUnitNameInputs(qty);
    });
  }
  function generateUnitNameInputs(qty, existingNames = []) {
    const container = document.getElementById('wp-booking-prop-unit-names-container');
    const wrapper = document.getElementById('wp-booking-prop-unit-names-wrapper');
    if (!container || !wrapper) return;
    wrapper.style.display = 'block';
    const currentNames = [];
    container.querySelectorAll('.wp-booking-prop-unit-name-input').forEach(input => {
      currentNames.push(input.value.trim());
    });
    container.innerHTML = '';
    for (let i = 0; i < qty; i++) {
      let val = '';
      if (existingNames && existingNames[i] !== undefined) {
        val = existingNames[i];
      } else if (currentNames[i] !== undefined && currentNames[i] !== '') {
        val = currentNames[i];
      } else {
        val = `Unidad ${i + 1}`;
      }
      const group = document.createElement('div');
      group.className = 'wp-booking-dynamic-unit-name-input-group';
      group.innerHTML = `
                <span>Unidad ${i + 1}:</span>
                <input type="text" class="wp-booking-prop-unit-name-input" data-index="${i}" value="${val}" required />
            `;
      container.appendChild(group);
    }
  }
  if (openAddPropBtn) {
    openAddPropBtn.addEventListener('click', () => {
      const limits = bookingFacilConfig.limits;
      if (limits && limits.maxUnits !== null && limits.maxUnits !== undefined) {
        if (limits.currentUnits >= limits.maxUnits) {
          alert(`Límite del Plan Excedido:\n\nTu plan actual te permite crear un máximo de ${limits.maxUnits} tipos de unidades habitacionales.\n\nPor favor, actualiza tu plan en la sección de Licencia.`);
          return;
        }
      }
      clearModalFeedback();
      if (formProp) {
        formProp.reset();
        document.getElementById('wp-booking-prop-id').value = '';
        document.getElementById('wp-booking-prop-video').value = '';
        document.getElementById('wp-booking-modal-title').textContent = 'Agregar Unidad Habitacional';
        const inventoryInput = document.getElementById('wp-booking-prop-inventory');
        const limitHelp = document.getElementById('wp-booking-inventory-limit-help');
        if (inventoryInput) {
          inventoryInput.value = 1;
          if (limits && limits.maxTotalRooms !== null && limits.maxTotalRooms !== undefined) {
            const available = limits.maxTotalRooms - limits.currentTotalRooms;
            const maxVal = Math.max(1, available);
            inventoryInput.setAttribute('max', maxVal);
            if (limitHelp) {
              limitHelp.style.display = 'block';
              limitHelp.innerHTML = `Disponibles para asignar: <strong>${available}</strong> de <strong>${limits.maxTotalRooms}</strong> unidades totales del plan.`;
              limitHelp.style.color = available <= 0 ? '#ef4444' : '#a1a1aa';
            }
          } else {
            inventoryInput.removeAttribute('max');
            if (limitHelp) limitHelp.style.display = 'none';
          }
        }
        generateUnitNameInputs(1);
        if (isPausedCheckbox) isPausedCheckbox.checked = false;
        selectedImages = [];
        updateImagesPreview();
        if (servicesContainer) {
          servicesContainer.innerHTML = '';
          toggleServicesHeader();
        }

        // Resetear dormitorios, baños y diferencial
        const bedroomsInput = document.getElementById('wp-booking-prop-bedrooms');
        const bathroomsInput = document.getElementById('wp-booking-prop-bathrooms');
        const highlightInput = document.getElementById('wp-booking-prop-highlight');
        const highlightCount = document.getElementById('wp-booking-prop-highlight-count');
        if (bedroomsInput) bedroomsInput.value = '';
        if (bathroomsInput) bathroomsInput.value = '';
        if (highlightInput) highlightInput.value = '';
        if (highlightCount) highlightCount.textContent = '0/60';

        // Resetear tarifas por ocupación
        if (priceOccupancyEnabledCheckbox) {
          priceOccupancyEnabledCheckbox.checked = false;
        }
        if (occupancyDetailsContainer) {
          occupancyDetailsContainer.style.display = 'none';
        }
        if (baseGuestsInput) baseGuestsInput.value = 2;
        if (occupancyHelpCard) occupancyHelpCard.style.display = 'none';
        if (occupancyHelpBtn) occupancyHelpBtn.setAttribute('aria-expanded', 'false');

        // Resetear reglas de reserva e iCal
        const minNightsInput = document.getElementById('wp-booking-prop-min-nights');
        const maxNightsInput = document.getElementById('wp-booking-prop-max-nights');
        const bufferDaysInput = document.getElementById('wp-booking-prop-buffer-days');
        const icalExportInput = document.getElementById('wp-booking-prop-ical-export-url');
        if (minNightsInput) minNightsInput.value = 1;
        if (maxNightsInput) maxNightsInput.value = '';
        if (bufferDaysInput) bufferDaysInput.value = 0;
        if (icalExportInput) icalExportInput.value = 'Se generará automáticamente al guardar la unidad';
        document.querySelectorAll('.wp-booking-checkin-day').forEach(cb => {
          cb.checked = true;
        });

        if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
      }
      if (modalProp) modalProp.style.display = 'flex';
    });
  }
  if (closePropBtn) {
    closePropBtn.addEventListener('click', () => {
      if (modalProp) modalProp.style.display = 'none';
    });
  }
  if (modalProp) {
    modalProp.addEventListener('click', e => {
      if (e.target === modalProp) modalProp.style.display = 'none';
    });
  }
  function renderLimitsBanner() {
    const bannerContainer = document.getElementById('wp-booking-limits-banner');
    if (!bannerContainer || !bookingFacilConfig.limits) return;
    const limits = bookingFacilConfig.limits;
    const currUnits = limits.currentUnits;
    const maxUnits = limits.maxUnits;
    const currRooms = limits.currentTotalRooms;
    const maxRooms = limits.maxTotalRooms;
    const hasUnitsLimit = maxUnits !== null && maxUnits !== undefined;
    const hasRoomsLimit = maxRooms !== null && maxRooms !== undefined;
    const pctUnits = hasUnitsLimit ? Math.min(100, currUnits / maxUnits * 100) : 0;
    const pctRooms = hasRoomsLimit ? Math.min(100, currRooms / maxRooms * 100) : 0;
    const remainingUnits = hasUnitsLimit ? maxUnits - currUnits : 'Ilimitado';
    const remainingRooms = hasRoomsLimit ? maxRooms - currRooms : 'Ilimitado';
    const unitsBarColorClass = pctUnits >= 90 ? 'danger' : pctUnits >= 75 ? 'warning' : '';
    const roomsBarColorClass = pctRooms >= 90 ? 'danger' : pctRooms >= 75 ? 'warning' : '';
    const unitsText = hasUnitsLimit ? `${currUnits} de ${maxUnits} contratados` : `${currUnits} creados (Ilimitado)`;
    const roomsText = hasRoomsLimit ? `${currRooms} de ${maxRooms} contratados` : `${currRooms} creados (Ilimitado)`;
    const unitsRemainingText = hasUnitsLimit ? remainingUnits <= 0 ? '⚠️ Has alcanzado el límite. <a href="?page=wp-booking-license" class="wbf-style-dae9d879">Mejorar Plan de Pago</a>' : `Quedan ${remainingUnits} tipos de unidad disponibles.` : 'Sin límite de tipos de unidad.';
    const roomsRemainingText = hasRoomsLimit ? remainingRooms <= 0 ? '⚠️ Has alcanzado el límite. <a href="?page=wp-booking-license" class="wbf-style-dae9d879">Mejorar Plan de Pago</a>' : `Quedan ${remainingRooms} habitaciones/cabañas físicas disponibles.` : 'Sin límite de habitaciones/cabañas físicas.';
    bannerContainer.innerHTML = `
            <div class="wp-booking-limits-banner-container">
                <h3 class="wp-booking-limits-banner-title">
                    📊 Uso del Plan y Capacidad Disponible
                </h3>
                <div class="wp-booking-limits-grid">
                    <div class="wp-booking-limit-item">
                        <div class="wp-booking-limit-label-row">
                            <span>Tipos de Unidad Habitacional</span>
                            <strong>${unitsText}</strong>
                        </div>
                        ${hasUnitsLimit ? `
                        <div class="wp-booking-limit-bar-bg">
                            <div class="wp-booking-limit-bar-fill ${unitsBarColorClass}" data-width="${pctUnits}"></div>
                        </div>
                        ` : ''}
                        <span class="wp-booking-limit-remaining">${unitsRemainingText}</span>
                    </div>
                    <div class="wp-booking-limit-item">
                        <div class="wp-booking-limit-label-row">
                            <span>Cabañas/Habitaciones Físicas Totales</span>
                            <strong>${roomsText}</strong>
                        </div>
                        ${hasRoomsLimit ? `
                        <div class="wp-booking-limit-bar-bg">
                            <div class="wp-booking-limit-bar-fill ${roomsBarColorClass}" data-width="${pctRooms}"></div>
                        </div>
                        ` : ''}
                        <span class="wp-booking-limit-remaining">${roomsRemainingText}</span>
                    </div>
                </div>
            </div>
        `;
    bannerContainer.style.display = 'block';
    bannerContainer.querySelectorAll('.wp-booking-limit-bar-fill').forEach(el => {
      el.style.width = el.dataset.width + '%';
    });
  }
  function loadAccommodations() {
    const container = document.getElementById('wp-booking-accommodations-list');
    if (!container) return;
    container.innerHTML = '<tr><td colspan="5">Cargando unidades... <span class="wp-booking-admin-spinner"></span></td></tr>';
    bookingFacilAdminFetch('properties', 'GET').then(data => {
      if (!data.success) {
        container.innerHTML = '<tr><td colspan="5">' + escapeHtml(data.message || 'Error al conectar con el servidor. Reintenta más tarde.') + '</td></tr>';
        return;
      }
      if (!data.properties || data.properties.length === 0) {
        container.innerHTML = '<tr><td colspan="5">No hay unidades configuradas.</td></tr>';
        return;
      }
      const property = data.properties[0];
      const units = property.units || [];
      allUnits = units;
      if (bookingFacilConfig.limits) {
        bookingFacilConfig.limits.currentUnits = units.length;
        bookingFacilConfig.limits.currentTotalRooms = units.reduce((acc, u) => acc + (Number(u.inventory) || 0), 0);
      }
      renderLimitsBanner();
      const propIdHidden = document.getElementById('wp-booking-property-id-hidden');
      if (propIdHidden) propIdHidden.value = property.id;
      if (units.length === 0) {
        container.innerHTML = '<tr><td colspan="6">No tienes unidades habitacionales creadas. ¡Crea el primer departamento o cabaña!</td></tr>';
        return;
      }
      container.innerHTML = '';
      units.forEach(unit => {
        const cfg = window.bookingFacilConfig || {};
        const placeholderUrl = cfg.placeholder_url || '';
        const thumb = unit.images && unit.images.length > 0 ? unit.images[0] : placeholderUrl;
        let servicesText = 'Ninguno';
        if (unit.services && unit.services.length > 0) {
          servicesText = unit.services.map(s => {
            return s.price === 0 ? `${s.name} (Gratis)` : `${s.name} (+$${s.price})`;
          }).join(', ');
        }
        const minN = unit.minNights !== undefined && unit.minNights !== null ? unit.minNights : unit.min_nights !== undefined && unit.min_nights !== null ? unit.min_nights : 1;
        const maxN = unit.maxNights !== undefined && unit.maxNights !== null ? unit.maxNights : unit.max_nights !== undefined && unit.max_nights !== null ? unit.max_nights : null;
        const bufD = unit.bufferDays !== undefined && unit.bufferDays !== null ? unit.bufferDays : unit.buffer_days !== undefined && unit.buffer_days !== null ? unit.buffer_days : 0;
        const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        let checkinDaysText = 'Todos';
        const checkinDaysVal = unit.allowedCheckinDays !== undefined && unit.allowedCheckinDays !== null ? unit.allowedCheckinDays : unit.allowed_checkin_days;
        if (checkinDaysVal) {
          try {
            const parsed = typeof checkinDaysVal === 'string' ? JSON.parse(checkinDaysVal) : checkinDaysVal;
            if (Array.isArray(parsed) && parsed.length > 0 && parsed.length < 7) {
              checkinDaysText = parsed.map(d => dayNames[Number(d)]).filter(Boolean).join(', ');
            }
          } catch { }
        }
        const maxText = maxN ? `${maxN} noc.` : 'Sin límite';
        const rulesCellHtml = `
                        <div class="wp-booking-ic-8dc3f546">
                            <div>🌙 <strong>Estadía:</strong> ${minN} a ${maxText}</div>
                            <div>🧹 <strong>Buffer:</strong> ${bufD} día(s)</div>
                            <div>📅 <strong>Ingreso:</strong> <span class="wp-booking-ic-f4d594cb">${checkinDaysText}</span></div>
                        </div>
                    `;
        const pausedBadge = unit.is_paused ? '<span class="wp-booking-ic-d078a16d">Pausada</span>' : '';
        const tr = document.createElement('tr');
        tr.innerHTML = `
                        <td><div class="wp-booking-prop-thumbnail" data-thumb="${thumb}"></div></td>
                        <td><strong>${unit.name}</strong>${pausedBadge}<br><small class="wbf-style-9d42f9c2">${unit.description.substring(0, 80)}...</small></td>
                        <td>${unit.capacity.adults} adultos, ${unit.capacity.children} niños</td>
                        <td>${rulesCellHtml}</td>
                        <td><small class="wbf-style-86185fe6">${servicesText}</small></td>
                        <td class="wbf-style-0ca50382">
                            <div class="wbf-style-3e22b634">
                                <button type="button" class="button button-small wp-booking-edit-unit" data-id="${unit.id}">Editar</button>
                                <button type="button" class="button button-small wp-booking-clone-unit" data-id="${unit.id}">Clonar</button>
                                <button type="button" class="button button-link-delete button-small wp-booking-delete-unit wbf-style-ea55bad1" data-id="${unit.id}">Eliminar</button>
                            </div>
                        </td>
                    `;
        tr.querySelectorAll('[data-thumb]').forEach(el => {
          el.style.backgroundImage = "url('" + el.dataset.thumb + "')";
        });
        container.appendChild(tr);
      });
      registerUnitActions(units);
    }).catch(err => {
      container.innerHTML = `<tr><td colspan="5" class="wbf-style-6af87cde">Error de conexión con el VPS: ${err.message}</td></tr>`;
    });
  }
  function registerUnitActions(units) {
    document.querySelectorAll('.wp-booking-edit-unit').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const unit = units.find(u => u.id == id);
        if (!unit) return;
        clearModalFeedback();
        document.getElementById('wp-booking-prop-id').value = unit.id;
        document.getElementById('wp-booking-prop-name').value = unit.name;
        document.getElementById('wp-booking-prop-desc').value = unit.description;
        document.getElementById('wp-booking-prop-video').value = unit.video_url || '';
        document.getElementById('wp-booking-prop-adults').value = unit.capacity.adults;
        document.getElementById('wp-booking-prop-children').value = unit.capacity.children;
        if (isPausedCheckbox) {
          isPausedCheckbox.checked = Boolean(unit.is_paused);
        }

        // Cargar dormitorios, baños y diferencial
        const bedroomsInput = document.getElementById('wp-booking-prop-bedrooms');
        const bathroomsInput = document.getElementById('wp-booking-prop-bathrooms');
        const highlightInput = document.getElementById('wp-booking-prop-highlight');
        const highlightCount = document.getElementById('wp-booking-prop-highlight-count');
        if (bedroomsInput) {
          bedroomsInput.value = unit.bedrooms !== undefined && unit.bedrooms !== null ? unit.bedrooms : '';
        }
        if (bathroomsInput) {
          bathroomsInput.value = unit.bathrooms !== undefined && unit.bathrooms !== null ? unit.bathrooms : '';
        }
        const hlText = unit.highlight_feature || unit.highlightFeature || '';
        if (highlightInput) highlightInput.value = hlText;
        if (highlightCount) highlightCount.textContent = `${hlText.length}/60`;

        const inventoryInput = document.getElementById('wp-booking-prop-inventory');
        const limitHelp = document.getElementById('wp-booking-inventory-limit-help');
        const limits = bookingFacilConfig.limits;
        if (inventoryInput) {
          const currentUnitInv = Number(unit.inventory) || 0;
          inventoryInput.value = currentUnitInv;
          if (limits && limits.maxTotalRooms !== null && limits.maxTotalRooms !== undefined) {
            const otherUnitsRooms = limits.currentTotalRooms - currentUnitInv;
            const available = limits.maxTotalRooms - otherUnitsRooms;
            const maxVal = Math.max(1, available);
            inventoryInput.setAttribute('max', maxVal);
            if (limitHelp) {
              limitHelp.style.display = 'block';
              limitHelp.innerHTML = `Disponibles para asignar: <strong>${available}</strong> de <strong>${limits.maxTotalRooms}</strong> unidades totales del plan (incluyendo las ${currentUnitInv} de esta unidad).`;
              limitHelp.style.color = '#a1a1aa';
            }
          } else {
            inventoryInput.removeAttribute('max');
            if (limitHelp) limitHelp.style.display = 'none';
          }
        }
        generateUnitNameInputs(unit.inventory || 1, unit.unit_names || []);
        selectedImages = Array.isArray(unit.images) ? [...unit.images] : [];
        updateImagesPreview();
        if (servicesContainer) servicesContainer.innerHTML = '';
        
        let featServicesList = [];
        const rawFeat = unit.featured_services || unit.featuredServices;
        if (rawFeat) {
          try {
            featServicesList = typeof rawFeat === 'string' ? JSON.parse(rawFeat) : rawFeat;
          } catch(e) {}
        }

        if (unit.services && unit.services.length > 0) {
          unit.services.forEach(s => {
            const isFeatured = Boolean(s.featured) || (Array.isArray(featServicesList) && featServicesList.includes(s.name));
            addServiceRow(s.name, s.price, s.chargeType || 'per_stay', isFeatured);
          });
        }

        // Cargar tarifas por ocupación
        const hasOccupancyPrice = !!unit.price_occupancy_enabled;
        if (priceOccupancyEnabledCheckbox) {
          priceOccupancyEnabledCheckbox.checked = hasOccupancyPrice;
        }
        if (occupancyDetailsContainer) {
          occupancyDetailsContainer.style.display = hasOccupancyPrice ? 'block' : 'none';
        }
        if (baseGuestsInput) {
          baseGuestsInput.value = unit.base_guests !== undefined ? unit.base_guests : 2;
        }

        // Cargar reglas avanzadas de reserva e iCal
        const minNightsInput = document.getElementById('wp-booking-prop-min-nights');
        const maxNightsInput = document.getElementById('wp-booking-prop-max-nights');
        const bufferDaysInput = document.getElementById('wp-booking-prop-buffer-days');
        const icalExportInput = document.getElementById('wp-booking-prop-ical-export-url');
        const minVal = unit.minNights !== undefined && unit.minNights !== null ? unit.minNights : unit.min_nights !== undefined && unit.min_nights !== null ? unit.min_nights : 1;
        const maxVal = unit.maxNights !== undefined && unit.maxNights !== null ? unit.maxNights : unit.max_nights !== undefined && unit.max_nights !== null ? unit.max_nights : '';
        const bufferVal = unit.bufferDays !== undefined && unit.bufferDays !== null ? unit.bufferDays : unit.buffer_days !== undefined && unit.buffer_days !== null ? unit.buffer_days : 0;
        if (minNightsInput) minNightsInput.value = minVal;
        if (maxNightsInput) maxNightsInput.value = maxVal;
        if (bufferDaysInput) bufferDaysInput.value = bufferVal;
        let allowedDays = [0, 1, 2, 3, 4, 5, 6];
        const checkinDaysVal = unit.allowedCheckinDays !== undefined && unit.allowedCheckinDays !== null ? unit.allowedCheckinDays : unit.allowed_checkin_days;
        if (checkinDaysVal) {
          try {
            const parsed = typeof checkinDaysVal === 'string' ? JSON.parse(checkinDaysVal) : checkinDaysVal;
            if (Array.isArray(parsed)) allowedDays = parsed.map(Number);
          } catch { }
        }
        document.querySelectorAll('.wp-booking-checkin-day').forEach(cb => {
          cb.checked = allowedDays.includes(Number(cb.value));
        });
        if (icalExportInput) {
          const tokenOrId = unit.icalToken || unit.ical_token || unit.id;
          icalExportInput.value = getIcalUrl(tokenOrId);
        }
        document.getElementById('wp-booking-modal-title').textContent = 'Editar Unidad Habitacional';
        if (typeof updateLiveCardPreview === 'function') updateLiveCardPreview();
        modalProp.style.display = 'flex';
      });
    });
    document.querySelectorAll('.wp-booking-delete-unit').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        if (confirm('¿Estás seguro de que deseas eliminar esta unidad habitacional?')) {
          bookingFacilAdminFetch(`units/${id}`, 'DELETE').then(data => {
            if (data.success) {
              loadAccommodations();
            } else {
              alert('Error: ' + data.message);
            }
          }).catch(err => {
            alert('Error de conexión: ' + err.message);
          });
        }
      });
    });
    document.querySelectorAll('.wp-booking-clone-unit').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const unit = units.find(u => u.id == id);
        if (!unit) return;
        const limits = bookingFacilConfig.limits;
        if (limits) {
          if (limits.maxUnits !== null && limits.maxUnits !== undefined && limits.currentUnits >= limits.maxUnits) {
            alert(`Límite del Plan Excedido:\n\nNo puedes clonar esta unidad porque alcanzarías o superarías el límite de ${limits.maxUnits} tipos de unidades habitacionales.\n\nPor favor, actualiza tu plan.`);
            return;
          }
          if (limits.maxTotalRooms !== null && limits.maxTotalRooms !== undefined) {
            const nextTotalRooms = limits.currentTotalRooms + (Number(unit.inventory) || 1);
            if (nextTotalRooms > limits.maxTotalRooms) {
              alert(`Límite del Plan Excedido:\n\nNo puedes clonar esta unidad con cantidad ${unit.inventory || 1} porque tu total sería ${nextTotalRooms}, superando el límite de ${limits.maxTotalRooms} unidades físicas del plan.\n\nPor favor, actualiza tu plan.`);
              return;
            }
          }
        }
        if (confirm(`¿Deseas duplicar/clonar la unidad "${unit.name}"?`)) {
          const payload = {
            property_id: unit.propertyId,
            name: `${unit.name} (Copia)`,
            description: unit.description,
            images: unit.images,
            video_url: unit.video_url,
            services: unit.services,
            capacity_adults: unit.capacity.adults,
            capacity_children: unit.capacity.children,
            inventory: unit.inventory || 1,
            unit_names: unit.unit_names || [],
            bedrooms: unit.bedrooms !== undefined && unit.bedrooms !== null ? unit.bedrooms : null,
            bathrooms: unit.bathrooms !== undefined && unit.bathrooms !== null ? unit.bathrooms : null,
            highlight_feature: unit.highlight_feature || unit.highlightFeature || null,
            featured_services: unit.featured_services || unit.featuredServices || []
          };
          bookingFacilAdminFetch('units', 'POST', payload).then(data => {
            if (data.success) {
              loadAccommodations();
            } else {
              alert('Error al duplicar: ' + data.message);
            }
          }).catch(err => {
            alert('Error de conexión: ' + err.message);
          });
        }
      });
    });
  }
  if (formProp) {
    formProp.addEventListener('submit', function (e) {
      e.preventDefault();
      const id = document.getElementById('wp-booking-prop-id').value;
      const propertyId = document.getElementById('wp-booking-property-id-hidden').value;
      const name = document.getElementById('wp-booking-prop-name').value;
      const description = document.getElementById('wp-booking-prop-desc').value;
      const videoUrl = document.getElementById('wp-booking-prop-video').value;
      const adults = document.getElementById('wp-booking-prop-adults').value;
      const children = document.getElementById('wp-booking-prop-children').value;
      const services = getServicesPayload();
      const inventory = document.getElementById('wp-booking-prop-inventory').value;
      const bedroomsVal = document.getElementById('wp-booking-prop-bedrooms')?.value;
      const bathroomsVal = document.getElementById('wp-booking-prop-bathrooms')?.value;
      const highlightVal = document.getElementById('wp-booking-prop-highlight')?.value;
      const featuredServices = services.filter(s => s.featured).map(s => s.name);
      const limits = bookingFacilConfig.limits;
      if (limits) {
        const invVal = Number(inventory) || 1;
        const isEdit = id !== '';
        if (!isEdit && limits.maxUnits !== null && limits.maxUnits !== undefined && limits.currentUnits >= limits.maxUnits) {
          alert(`Límite del Plan Excedido:\n\nTu plan te permite crear hasta ${limits.maxUnits} tipos de unidades habitacionales.\n\nPor favor, actualiza tu plan.`);
          return;
        }
        if (limits.maxTotalRooms !== null && limits.maxTotalRooms !== undefined) {
          const currentUnit = isEdit ? allUnits.find(u => u.id == id) : null;
          const currentUnitInv = currentUnit ? Number(currentUnit.inventory) || 0 : 0;
          const otherUnitsRooms = limits.currentTotalRooms - currentUnitInv;
          const nextTotalRooms = otherUnitsRooms + invVal;
          if (nextTotalRooms > limits.maxTotalRooms) {
            alert(`Límite del Plan Excedido:\n\nNo puedes guardar esta unidad con cantidad ${invVal} porque tu total sería ${nextTotalRooms}, superando el límite de ${limits.maxTotalRooms} unidades físicas del plan.\n\nPor favor reduce la cantidad.`);
            return;
          }
        }
      }
      const unitNames = [];
      document.querySelectorAll('.wp-booking-prop-unit-name-input').forEach(input => {
        unitNames.push(input.value.trim() || `Unidad ${Number(input.dataset.index) + 1}`);
      });
      const minNightsVal = Number(document.getElementById('wp-booking-prop-min-nights')?.value) || 1;
      const maxNightsVal = document.getElementById('wp-booking-prop-max-nights')?.value ? Number(document.getElementById('wp-booking-prop-max-nights').value) : null;
      const bufferDaysVal = Number(document.getElementById('wp-booking-prop-buffer-days')?.value) || 0;
      const allowedCheckinDays = [];
      document.querySelectorAll('.wp-booking-checkin-day:checked').forEach(cb => {
        allowedCheckinDays.push(Number(cb.value));
      });
      const payload = {
        property_id: propertyId,
        name,
        description,
        images: selectedImages,
        video_url: videoUrl && videoUrl.trim() ? videoUrl.trim() : null,
        services,
        capacity_adults: adults,
        capacity_children: children,
        inventory: Number(inventory) || 1,
        unit_names: unitNames,
        price_occupancy_enabled: priceOccupancyEnabledCheckbox ? priceOccupancyEnabledCheckbox.checked : false,
        base_guests: baseGuestsInput ? Number(baseGuestsInput.value) || 2 : 2,
        is_paused: isPausedCheckbox ? isPausedCheckbox.checked : false,
        min_nights: minNightsVal,
        max_nights: maxNightsVal,
        buffer_days: bufferDaysVal,
        allowed_checkin_days: allowedCheckinDays,
        bedrooms: bedroomsVal !== '' && bedroomsVal !== null && bedroomsVal !== undefined ? Number(bedroomsVal) : null,
        bathrooms: bathroomsVal !== '' && bathroomsVal !== null && bathroomsVal !== undefined ? Number(bathroomsVal) : null,
        highlight_feature: highlightVal && highlightVal.trim() ? highlightVal.trim() : null,
        featured_services: featuredServices
      };
      const isEdit = id !== '';
      const endpoint = isEdit ? `units/${id}` : 'units';
      const method = isEdit ? 'PUT' : 'POST';
      const saveBtnOriginalHtml = savePropBtn ? savePropBtn.innerHTML : '';
      if (savePropBtn) {
        savePropBtn.disabled = true;
        savePropBtn.innerHTML = '<span class="wp-booking-admin-spinner wp-booking-ic-067f5e23"></span> Guardando...';
      }
      if (feedbackProp) {
        feedbackProp.className = 'wp-booking-admin-feedback';
        feedbackProp.style.display = 'block';
        feedbackProp.textContent = 'Guardando unidad...';
      }
      bookingFacilAdminFetch(endpoint, method, payload).then(data => {
        if (savePropBtn) {
          savePropBtn.disabled = false;
          savePropBtn.innerHTML = saveBtnOriginalHtml;
        }
        if (data.success) {
          const savedUnit = data.unit || {};
          const tokenOrId = savedUnit.icalToken || savedUnit.ical_token || savedUnit.id || id;
          if (tokenOrId) {
            if (savedUnit.id) document.getElementById('wp-booking-prop-id').value = savedUnit.id;
            const icalExportInput = document.getElementById('wp-booking-prop-ical-export-url');
            if (icalExportInput) {
              icalExportInput.value = getIcalUrl(tokenOrId);
            }
          }
          if (feedbackProp) {
            feedbackProp.className = 'wp-booking-admin-feedback success';
            feedbackProp.textContent = '¡Unidad habitacional guardada con éxito!';
          }
          setTimeout(() => {
            modalProp.style.display = 'none';
            loadAccommodations();
          }, 1000);
        } else {
          if (feedbackProp) {
            feedbackProp.className = 'wp-booking-admin-feedback error';
            feedbackProp.textContent = data.message || 'Error al guardar.';
          }
        }
      }).catch(err => {
        if (savePropBtn) {
          savePropBtn.disabled = false;
          savePropBtn.innerHTML = saveBtnOriginalHtml;
        }
        if (feedbackProp) {
          feedbackProp.className = 'wp-booking-admin-feedback error';
          feedbackProp.textContent = 'Error de conexión: ' + (err && err.message ? err.message : 'Error desconocido.');
        }
      });
    });
  }

  // Botón para copiar enlace iCal
  const copyIcalBtn = document.getElementById('wp-booking-copy-ical-btn');
  if (copyIcalBtn) {
    copyIcalBtn.addEventListener('click', function (e) {
      e.preventDefault();
      const input = document.getElementById('wp-booking-prop-ical-export-url');
      if (input && input.value && input.value.startsWith('http')) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(input.value).then(() => {
            alert('📋 ¡Enlace iCal copiado al portapapeles!');
          }).catch(() => {
            input.select();
            document.execCommand('copy');
            alert('📋 ¡Enlace iCal copiado al portapapeles!');
          });
        } else {
          input.select();
          document.execCommand('copy');
          alert('📋 ¡Enlace iCal copiado al portapapeles!');
        }
      } else {
        alert('Guarda primero la unidad habitacional para generar su enlace iCal de exportación.');
      }
    });
  }
});