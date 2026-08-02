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
        allUnits = property.units || [];
      }
      renderGlobalServicesList();
    }).catch(err => {
      renderGlobalServicesList();
    });
  }
  function renderGlobalServicesList() {
    if (!globalServicesList) return;
    globalServicesList.innerHTML = '';
    const cfgObj = window.bookingFacilConfig || {};
    const services = cfgObj.global_services || [];
    services.forEach(s => {
      addGlobalServiceRow(s);
    });
  }
  function addGlobalServiceRow(name = '') {
    if (!globalServicesList) return;
    const row = document.createElement('div');
    row.className = 'wp-booking-global-service-row';
    row.style.display = 'flex';
    row.style.gap = '10px';
    row.style.alignItems = 'center';
    row.style.marginBottom = '5px';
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
    row.innerHTML = `
            <input type="text" class="global-service-name-input wbf-style-49cdf874" value="${name}" placeholder="Ej: WiFi" required ${isInUse ? 'readonly' : ''} />
            ${badgeHtml}
            ${removeBtnHtml}
        `;
    if (!isInUse) {
      row.querySelector('.wp-booking-remove-global-service-btn').addEventListener('click', () => {
        row.remove();
      });
    }
    globalServicesList.appendChild(row);
  }
  if (addGlobalServiceBtn) {
    addGlobalServiceBtn.addEventListener('click', e => {
      e.preventDefault();
      addGlobalServiceRow('');
    });
  }
  if (formGlobalServices) {
    formGlobalServices.addEventListener('submit', function (e) {
      e.preventDefault();
      const inputs = globalServicesList.querySelectorAll('.global-service-name-input');
      const services = [];
      inputs.forEach(input => {
        const val = input.value.trim();
        if (val) services.push(val);
      });
      if (feedbackGlobalServices) {
        feedbackGlobalServices.className = 'wp-booking-admin-feedback';
        feedbackGlobalServices.style.display = 'block';
        feedbackGlobalServices.style.backgroundColor = '#f0f0f1';
        feedbackGlobalServices.style.color = '#50575e';
        feedbackGlobalServices.innerHTML = 'Guardando servicios... <span class="wp-booking-admin-spinner"></span>';
      }
      const cfgObj = window.bookingFacilConfig || {};
      const formData = new FormData();
      formData.append('action', 'booking_facil_save_global_services');
      formData.append('nonce', cfgObj.save_global_services_nonce);
      services.forEach(s => {
        formData.append('services[]', s);
      });
      fetch(cfgObj.ajax_url, {
        method: 'POST',
        body: formData
      }).then(res => res.json()).then(data => {
        if (data.success) {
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
            feedbackGlobalServices.textContent = data.data.message || 'Error al guardar.';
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