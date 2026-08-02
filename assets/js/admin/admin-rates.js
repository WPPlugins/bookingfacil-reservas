/**
 * Gestión de Tarifas y Disponibilidad (Seasons).
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  // Vincular utilidades comunes
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const bookingFacilFormatDate = window.bookingFacilFormatDate;
  const bookingFacilSetDateValue = window.bookingFacilSetDateValue;
  const escapeHtml = window.bookingFacilEscapeHtml;

  // Elementos DOM y Variables
  const ratesUnitSelect = document.getElementById('wp-booking-rates-unit-select');
  const ratesTableBody = document.getElementById('wp-booking-rates-list');
  const addRateBtn = document.getElementById('wp-booking-add-rate-btn');
  const cloneRatesBtn = document.getElementById('wp-booking-clone-rates-btn');
  const rateModal = document.getElementById('wp-booking-rate-modal');
  const closeRateModalBtn = document.getElementById('wp-booking-rate-modal-close');
  const formRate = document.getElementById('wp-booking-rate-form');
  const feedbackRate = document.getElementById('wp-booking-rate-feedback');

  // Suplementos por Ocupación en Tarifa
  const rateOccupancyPricesContainer = document.getElementById('wp-booking-rate-occupancy-prices');
  const rateExtraAdultPriceInput = document.getElementById('wp-booking-rate-extra-adult-price');
  const rateExtraChildPriceInput = document.getElementById('wp-booking-rate-extra-child-price');

  // Elementos del Modal de Clonación
  const cloneModal = document.getElementById('wp-booking-clone-modal');
  const closeCloneModalBtn = document.getElementById('wp-booking-clone-modal-close');
  const formClone = document.getElementById('wp-booking-clone-form');
  const feedbackClone = document.getElementById('wp-booking-clone-feedback');
  const cloneTargetSelect = document.getElementById('wp-booking-clone-target-select');
  let ratesLoadedUnits = [];
  let currentUnitPriceOccupancyEnabled = false;

  // Cargar si estamos en la vista de tarifas
  if (document.getElementById('wp-booking-rates-unit-select')) {
    loadRatesTab();
  }
  function loadRatesTab() {
    if (!ratesUnitSelect) return;
    ratesUnitSelect.innerHTML = '<option value="">Cargando unidades...</option>';
    if (addRateBtn) addRateBtn.style.display = 'none';
    if (cloneRatesBtn) cloneRatesBtn.style.display = 'none';
    if (ratesTableBody) ratesTableBody.innerHTML = '<tr><td colspan="7">Cargando...</td></tr>';
    bookingFacilAdminFetch('properties', 'GET').then(data => {
      if (!data.success) {
        if (ratesTableBody) ratesTableBody.innerHTML = '<tr><td colspan="7">' + escapeHtml(data.message || 'Error al conectar con el servidor. Reintenta más tarde.') + '</td></tr>';
        return;
      }
      if (!data.properties || data.properties.length === 0) {
        ratesUnitSelect.innerHTML = '<option value="">No hay unidades configuradas</option>';
        if (ratesTableBody) ratesTableBody.innerHTML = '<tr><td colspan="7">Por favor configura tu API Key y Unidades primero.</td></tr>';
        return;
      }
      const property = data.properties[0];
      ratesLoadedUnits = property.units || [];
      ratesUnitSelect.innerHTML = '<option value="">Seleccione una unidad...</option>';
      ratesLoadedUnits.forEach(u => {
        const opt = document.createElement('option');
        opt.value = u.id;
        opt.textContent = u.name;
        ratesUnitSelect.appendChild(opt);
      });
      if (ratesTableBody) ratesTableBody.innerHTML = '<tr><td colspan="7">Seleccione una unidad habitacional para ver sus tarifas temporales.</td></tr>';
    }).catch(err => {
      if (ratesTableBody) ratesTableBody.innerHTML = `<tr><td colspan="7" class="wbf-style-6af87cde">Error: ${err.message}</td></tr>`;
    });
  }
  if (ratesUnitSelect) {
    ratesUnitSelect.addEventListener('change', function () {
      const unitId = this.value;
      if (!unitId) {
        currentUnitPriceOccupancyEnabled = false;
        if (addRateBtn) addRateBtn.style.display = 'none';
        if (cloneRatesBtn) cloneRatesBtn.style.display = 'none';
        if (ratesTableBody) ratesTableBody.innerHTML = '<tr><td colspan="7">Seleccione una unidad habitacional para ver sus tarifas temporales.</td></tr>';
        return;
      }
      const unitObj = ratesLoadedUnits.find(u => u.id == unitId);
      currentUnitPriceOccupancyEnabled = unitObj ? !!unitObj.price_occupancy_enabled : false;
      if (addRateBtn) addRateBtn.style.display = 'inline-block';
      if (cloneRatesBtn) cloneRatesBtn.style.display = 'inline-block';
      loadRatesForUnit(unitId);
    });
  }
  function setupRateInventoryLimit() {
    const unitId = ratesUnitSelect.value;
    const unitObj = ratesLoadedUnits.find(u => u.id == unitId);
    const inventoryInput = document.getElementById('wp-booking-rate-inventory');
    if (!inventoryInput) return;
    if (unitObj && unitObj.inventory) {
      const maxVal = Number(unitObj.inventory);
      inventoryInput.setAttribute('max', maxVal);
      const desc = inventoryInput.parentNode.querySelector('.description');
      if (desc) {
        desc.innerHTML = `Número total de cabañas/habitaciones de este tipo físicas que puedes alquilar en este rango (Máximo disponible en esta unidad: <strong>${maxVal}</strong>).`;
      }
    } else {
      inventoryInput.removeAttribute('max');
      const desc = inventoryInput.parentNode.querySelector('.description');
      if (desc) {
        desc.textContent = 'Número total de cabañas/habitaciones de este tipo físicas que puedes alquilar en este rango.';
      }
    }
  }
  function loadRatesForUnit(unitId) {
    if (!ratesTableBody) return;
    ratesTableBody.innerHTML = '<tr><td colspan="7">Cargando tarifas... <span class="wp-booking-admin-spinner"></span></td></tr>';
    bookingFacilAdminFetch(`units/${unitId}/rates`, 'GET').then(data => {
      if (!data.success || !data.rates || data.rates.length === 0) {
        ratesTableBody.innerHTML = '<tr><td colspan="7">No hay tarifas especiales cargadas para este período. Se usará el precio base por defecto.</td></tr>';
        return;
      }
      ratesTableBody.innerHTML = '';
      data.rates.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
                        <td><strong>${bookingFacilFormatDate(r.startDate)}</strong></td>
                        <td><strong>${bookingFacilFormatDate(r.endDate)}</strong></td>
                        <td>$${new Intl.NumberFormat('es-AR').format(r.price)} ARS</td>
                        <td>${r.inventory} unidad(es)</td>
                        <td>${currentUnitPriceOccupancyEnabled ? '$' + new Intl.NumberFormat('es-AR').format(r.extraAdultPrice || 0) + ' ARS' : '-'}</td>
                        <td>${currentUnitPriceOccupancyEnabled ? '$' + new Intl.NumberFormat('es-AR').format(r.extraChildPrice || 0) + ' ARS' : '-'}</td>
                        <td class="wbf-style-3e22b634">
                            <button type="button" class="button button-small wp-booking-edit-rate-btn" 
                                data-id="${r.id}" 
                                data-start="${r.startDate}" 
                                data-end="${r.endDate}" 
                                data-price="${r.price}" 
                                data-inventory="${r.inventory}"
                                data-extra-adult="${r.extraAdultPrice || 0}"
                                data-extra-child="${r.extraChildPrice || 0}">Editar</button>
                            <button type="button" class="button button-small wp-booking-clone-rate-btn" 
                                data-price="${r.price}" 
                                data-inventory="${r.inventory}"
                                data-extra-adult="${r.extraAdultPrice || 0}"
                                data-extra-child="${r.extraChildPrice || 0}">Clonar</button>
                            <button type="button" class="button button-small button-link-delete wp-booking-delete-rate-btn wbf-style-ea55bad1" data-id="${r.id}">Eliminar</button>
                        </td>
                    `;
        ratesTableBody.appendChild(tr);
      });
      document.querySelectorAll('.wp-booking-edit-rate-btn').forEach(btn => {
        btn.addEventListener('click', function () {
          const rateId = this.getAttribute('data-id');
          const start = this.getAttribute('data-start');
          const end = this.getAttribute('data-end');
          const price = this.getAttribute('data-price');
          const inventory = this.getAttribute('data-inventory');
          const extraAdult = this.getAttribute('data-extra-adult') || 0;
          const extraChild = this.getAttribute('data-extra-child') || 0;
          document.getElementById('wp-booking-rate-id').value = rateId;
          bookingFacilSetDateValue('wp-booking-rate-start-date', start);
          bookingFacilSetDateValue('wp-booking-rate-end-date', end);
          document.getElementById('wp-booking-rate-price').value = price;
          document.getElementById('wp-booking-rate-inventory').value = inventory;
          setupRateInventoryLimit();

          // Mostrar/ocultar y rellenar suplementos de ocupación
          if (rateOccupancyPricesContainer) {
            rateOccupancyPricesContainer.style.display = currentUnitPriceOccupancyEnabled ? 'block' : 'none';
          }
          if (rateExtraAdultPriceInput) {
            rateExtraAdultPriceInput.value = extraAdult;
          }
          if (rateExtraChildPriceInput) {
            rateExtraChildPriceInput.value = extraChild;
          }
          const modalTitle = rateModal.querySelector('h2');
          if (modalTitle) modalTitle.textContent = 'Editar Rango de Tarifa y Disponibilidad';
          const submitBtn = formRate.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.textContent = '💾 Actualizar Tarifa y Disponibilidad';
          if (feedbackRate) feedbackRate.style.display = 'none';
          if (rateModal) rateModal.style.display = 'flex';
        });
      });
      document.querySelectorAll('.wp-booking-delete-rate-btn').forEach(btn => {
        btn.addEventListener('click', function () {
          const rateId = this.getAttribute('data-id');
          if (confirm('¿Estás seguro de que deseas eliminar este rango de tarifas?')) {
            bookingFacilAdminFetch(`units/rates/${rateId}`, 'DELETE').then(resData => {
              if (resData.success) {
                loadRatesForUnit(unitId);
              } else {
                alert('Error: ' + resData.message);
              }
            }).catch(err => {
              alert('Error de conexión: ' + err.message);
            });
          }
        });
      });

      // Event listeners para botones de clonar
      document.querySelectorAll('.wp-booking-clone-rate-btn').forEach(btn => {
        btn.addEventListener('click', function () {
          const price = this.getAttribute('data-price');
          const inventory = this.getAttribute('data-inventory');
          const extraAdult = this.getAttribute('data-extra-adult') || 0;
          const extraChild = this.getAttribute('data-extra-child') || 0;

          // Limpiar formulario
          if (formRate) formRate.reset();
          document.getElementById('wp-booking-rate-id').value = '';
          setupRateInventoryLimit();

          // Precargar datos de la tarifa a clonar (excepto fechas)
          document.getElementById('wp-booking-rate-price').value = price;
          document.getElementById('wp-booking-rate-inventory').value = inventory;

          // Mostrar/ocultar y rellenar suplementos de ocupación
          if (rateOccupancyPricesContainer) {
            rateOccupancyPricesContainer.style.display = currentUnitPriceOccupancyEnabled ? 'block' : 'none';
          }
          if (rateExtraAdultPriceInput) {
            rateExtraAdultPriceInput.value = extraAdult;
          }
          if (rateExtraChildPriceInput) {
            rateExtraChildPriceInput.value = extraChild;
          }

          // Cambiar título y texto del botón
          const modalTitle = rateModal.querySelector('h2');
          if (modalTitle) modalTitle.textContent = 'Clonar Rango de Tarifa y Disponibilidad';
          const submitBtn = formRate.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.textContent = '💾 Clonar Tarifa y Disponibilidad';

          // Limpiar feedback
          if (feedbackRate) feedbackRate.style.display = 'none';
          if (rateModal) rateModal.style.display = 'flex';

          // Enfocar el primer campo de fecha para que el usuario ingrese el nuevo rango
          const firstDateInput = document.getElementById('wp-booking-rate-start-date');
          if (firstDateInput) {
            setTimeout(() => firstDateInput.focus(), 100);
          }
        });
      });
    }).catch(err => {
      ratesTableBody.innerHTML = `<tr><td colspan="7" class="wbf-style-6af87cde">Error al conectar con el servidor: ${err.message}</td></tr>`;
    });
  }
  if (addRateBtn) {
    addRateBtn.addEventListener('click', () => {
      if (formRate) formRate.reset();
      document.getElementById('wp-booking-rate-id').value = '';
      setupRateInventoryLimit();

      // Resetear y mostrar/ocultar inputs de ocupación
      if (rateOccupancyPricesContainer) {
        rateOccupancyPricesContainer.style.display = currentUnitPriceOccupancyEnabled ? 'block' : 'none';
      }
      if (rateExtraAdultPriceInput) {
        rateExtraAdultPriceInput.value = 0;
      }
      if (rateExtraChildPriceInput) {
        rateExtraChildPriceInput.value = 0;
      }
      const modalTitle = rateModal.querySelector('h2');
      if (modalTitle) modalTitle.textContent = 'Definir Rango de Tarifa y Disponibilidad';
      const submitBtn = formRate.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.textContent = '💾 Registrar Tarifa y Disponibilidad';
      if (feedbackRate) feedbackRate.style.display = 'none';
      if (rateModal) rateModal.style.display = 'flex';
    });
  }
  if (closeRateModalBtn) {
    closeRateModalBtn.addEventListener('click', () => {
      if (rateModal) rateModal.style.display = 'none';
    });
  }
  if (rateModal) {
    rateModal.addEventListener('click', e => {
      if (e.target === rateModal) rateModal.style.display = 'none';
    });
  }
  if (formRate) {
    formRate.addEventListener('submit', function (e) {
      e.preventDefault();
      const unitId = ratesUnitSelect.value;
      if (!unitId) return;
      const rateId = document.getElementById('wp-booking-rate-id').value;
      const startDate = document.getElementById('wp-booking-rate-start-date').value;
      const endDate = document.getElementById('wp-booking-rate-end-date').value;
      const price = document.getElementById('wp-booking-rate-price').value;
      const inventory = document.getElementById('wp-booking-rate-inventory').value;
      const unitObj = ratesLoadedUnits.find(u => u.id == unitId);
      const maxInventory = unitObj ? Number(unitObj.inventory) : null;
      const inventoryVal = Number(inventory);
      if (maxInventory !== null && inventoryVal > maxInventory) {
        alert(`No puedes ingresar una cantidad de unidades (${inventoryVal}) superior al inventario total configurado para esta unidad habitacional (${maxInventory}).`);
        return;
      }
      const extraAdult = rateExtraAdultPriceInput ? Number(rateExtraAdultPriceInput.value) || 0 : 0;
      const extraChild = rateExtraChildPriceInput ? Number(rateExtraChildPriceInput.value) || 0 : 0;
      const payload = {
        startDate,
        endDate,
        price,
        inventory,
        extra_adult_price: extraAdult,
        extra_child_price: extraChild
      };
      const isEdit = !!rateId;
      const endpoint = isEdit ? `units/rates/${rateId}` : `units/${unitId}/rates`;
      const method = isEdit ? 'PUT' : 'POST';
      if (feedbackRate) {
        feedbackRate.className = 'wp-booking-admin-feedback';
        feedbackRate.style.display = 'block';
        feedbackRate.style.backgroundColor = '#f0f0f1';
        feedbackRate.style.color = '#50575e';
        feedbackRate.innerHTML = 'Guardando rango... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch(endpoint, method, payload).then(data => {
        if (data.success) {
          if (feedbackRate) {
            feedbackRate.className = 'wp-booking-admin-feedback success';
            feedbackRate.style.backgroundColor = '#e7f4ec';
            feedbackRate.style.color = '#0e6231';
            feedbackRate.textContent = isEdit ? '¡Rango de tarifa actualizado con éxito!' : '¡Rango de tarifa registrado con éxito!';
          }
          setTimeout(() => {
            rateModal.style.display = 'none';
            loadRatesForUnit(unitId);
          }, 1000);
        } else {
          if (feedbackRate) {
            feedbackRate.className = 'wp-booking-admin-feedback error';
            feedbackRate.style.backgroundColor = '#fbeae5';
            feedbackRate.style.color = '#b32d2e';
            feedbackRate.textContent = data.message || 'Error al guardar el rango.';
          }
        }
      }).catch(err => {
        if (feedbackRate) {
          feedbackRate.className = 'wp-booking-admin-feedback error';
          feedbackRate.style.backgroundColor = '#fbeae5';
          feedbackRate.style.color = '#b32d2e';
          feedbackRate.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }

  // ==========================================
  // CLONACIÓN DE TARIFAS
  // ==========================================
  if (cloneRatesBtn) {
    cloneRatesBtn.addEventListener('click', () => {
      const sourceUnitId = ratesUnitSelect.value;
      if (!sourceUnitId) return;
      if (formClone) formClone.reset();
      if (feedbackClone) feedbackClone.style.display = 'none';
      if (cloneTargetSelect) {
        cloneTargetSelect.innerHTML = '<option value="">Seleccione la unidad de destino...</option>';
        ratesLoadedUnits.forEach(u => {
          if (Number(u.id) !== Number(sourceUnitId)) {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            cloneTargetSelect.appendChild(opt);
          }
        });
      }
      if (cloneModal) cloneModal.style.display = 'flex';
    });
  }
  if (closeCloneModalBtn) {
    closeCloneModalBtn.addEventListener('click', () => {
      if (cloneModal) cloneModal.style.display = 'none';
    });
  }
  if (cloneModal) {
    cloneModal.addEventListener('click', e => {
      if (e.target === cloneModal) cloneModal.style.display = 'none';
    });
  }
  if (formClone) {
    formClone.addEventListener('submit', function (e) {
      e.preventDefault();
      const sourceUnitId = ratesUnitSelect.value;
      const targetUnitId = cloneTargetSelect.value;
      if (!sourceUnitId || !targetUnitId) return;
      if (!confirm('¿Estás seguro de que deseas clonar las tarifas? Las tarifas existentes en la unidad de destino se perderán permanentemente.')) {
        return;
      }
      const payload = {
        target_unit_id: targetUnitId
      };
      if (feedbackClone) {
        feedbackClone.className = 'wp-booking-admin-feedback';
        feedbackClone.style.display = 'block';
        feedbackClone.style.backgroundColor = '#f0f0f1';
        feedbackClone.style.color = '#50575e';
        feedbackClone.innerHTML = 'Clonando tarifas... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch(`units/${sourceUnitId}/rates/clone`, 'POST', payload).then(data => {
        if (data.success) {
          if (feedbackClone) {
            feedbackClone.className = 'wp-booking-admin-feedback success';
            feedbackClone.style.backgroundColor = '#e7f4ec';
            feedbackClone.style.color = '#0e6231';
            feedbackClone.textContent = data.message || 'Tarifas clonadas con éxito.';
          }
          setTimeout(() => {
            cloneModal.style.display = 'none';
          }, 1000);
        } else {
          if (feedbackClone) {
            feedbackClone.className = 'wp-booking-admin-feedback error';
            feedbackClone.style.backgroundColor = '#fbeae5';
            feedbackClone.style.color = '#b32d2e';
            feedbackClone.textContent = data.message || 'Error al clonar las tarifas.';
          }
        }
      }).catch(err => {
        if (feedbackClone) {
          feedbackClone.className = 'wp-booking-admin-feedback error';
          feedbackClone.style.backgroundColor = '#fbeae5';
          feedbackClone.style.color = '#b32d2e';
          feedbackClone.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }
});