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
      });
      div.appendChild(removeBtn);
      previewGrid.appendChild(div);
    });
  }

  // ==========================================
  // SECCIÓN: SERVICIOS DINÁMICOS CON PRECIO
  // ==========================================
  if (addServiceFieldBtn && servicesContainer) {
    addServiceFieldBtn.addEventListener('click', function (e) {
      e.preventDefault();
      addServiceRow('', 0, 'per_stay');
    });
  }
  function toggleServicesHeader() {
    const header = document.getElementById('wp-booking-services-header');
    if (!header || !servicesContainer) return;
    const count = servicesContainer.querySelectorAll('.wp-booking-service-field-row').length;
    header.style.display = count > 0 ? 'grid' : 'none';
  }
  function addServiceRow(name = '', price = 0, chargeType = 'per_stay') {
    if (!servicesContainer) return;
    const globalServices = bookingFacilConfig.global_services || [];
    let optionsHtml = '';
    globalServices.forEach(s => {
      const selected = s === name ? 'selected' : '';
      optionsHtml += `<option value="${s}" ${selected}>${s}</option>`;
    });
    if (name && !globalServices.includes(name)) {
      optionsHtml += `<option value="${name}" selected>${name}</option>`;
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
    row.className = 'wp-booking-service-field-row';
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
            <button type="button" class="button wp-booking-remove-service-field-btn wbf-style-50a86675">&times;</button>
        `;
    row.querySelector('.wp-booking-remove-service-field-btn').addEventListener('click', function () {
      row.remove();
      toggleServicesHeader();
    });
    servicesContainer.appendChild(row);
    toggleServicesHeader();
  }
  function getServicesPayload() {
    const services = [];
    if (!servicesContainer) return services;
    const rows = servicesContainer.querySelectorAll('.wp-booking-service-field-row');
    rows.forEach(row => {
      const nameInput = row.querySelector('.service-name-input');
      const priceInput = row.querySelector('.service-price-input');
      const chargeTypeInput = row.querySelector('.service-charge-type-input');
      if (nameInput && priceInput && chargeTypeInput) {
        services.push({
          name: nameInput.value.trim(),
          price: Number(priceInput.value) || 0,
          chargeType: chargeTypeInput.value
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
        if (unit.services && unit.services.length > 0) {
          unit.services.forEach(s => {
            addServiceRow(s.name, s.price, s.chargeType || 'per_stay');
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
            unit_names: unit.unit_names || []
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
        allowed_checkin_days: allowedCheckinDays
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