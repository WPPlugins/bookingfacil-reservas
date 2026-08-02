/**
 * Gestión de Cupones de Descuento
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const bookingFacilFormatDate = window.bookingFacilFormatDate;
  const escapeHtml = window.bookingFacilEscapeHtml;
  const setDateValue = window.bookingFacilSetDateValue;

  // Elementos DOM
  const tableBody = document.getElementById('wp-booking-coupons-list');
  const addCouponBtn = document.getElementById('wp-booking-add-coupon-btn');

  // Elementos del Modal
  const couponModal = document.getElementById('wp-booking-coupon-modal');
  const couponModalClose = document.getElementById('wp-booking-coupon-modal-close');
  const couponCancelBtn = document.getElementById('wp-booking-coupon-cancel-btn');
  const couponForm = document.getElementById('wp-booking-coupon-form');
  const couponFeedback = document.getElementById('wp-booking-coupon-feedback');
  const couponModalTitle = document.getElementById('wp-booking-coupon-modal-title');
  const propertyIdHidden = document.getElementById('wp-booking-coupon-property-id');
  const couponIdInput = document.getElementById('wp-booking-coupon-id');

  // Campos del Formulario
  const couponCodeInput = document.getElementById('wp-booking-coupon-code');
  const couponTypeSelect = document.getElementById('wp-booking-coupon-type');
  const couponValueInput = document.getElementById('wp-booking-coupon-value');
  const couponMinAmountInput = document.getElementById('wp-booking-coupon-min-amount');
  const couponStartDateInput = document.getElementById('wp-booking-coupon-start-date');
  const couponEndDateInput = document.getElementById('wp-booking-coupon-end-date');
  const couponExpiresInput = document.getElementById('wp-booking-coupon-expires');
  const couponMaxUsesInput = document.getElementById('wp-booking-coupon-max-uses');
  const couponActiveCheckbox = document.getElementById('wp-booking-coupon-active');

  // Estado local
  let loadedCoupons = [];
  const propertyId = propertyIdHidden ? propertyIdHidden.value : '1';

  // Inicializar Flatpickr en los inputs correspondientes
  if (typeof flatpickr !== 'undefined') {
    flatpickr(".wp-booking-flatpickr", {
      locale: "es",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      allowInput: true
    });
  }

  // Cargar cupones de descuento al iniciar
  loadCoupons();
  function openModal() {
    couponModal.style.display = 'flex';
    couponModal.style.alignItems = 'center';
    couponModal.style.justifyContent = 'center';
  }

  // Evento Abrir Modal Nuevo
  if (addCouponBtn) {
    addCouponBtn.addEventListener('click', function () {
      resetCouponForm();
      couponModalTitle.textContent = 'Crear Nuevo Cupón';
      openModal();
    });
  }

  // Eventos Cerrar Modal
  if (couponModalClose) {
    couponModalClose.addEventListener('click', closeModal);
  }
  if (couponCancelBtn) {
    couponCancelBtn.addEventListener('click', closeModal);
  }
  window.addEventListener('click', function (e) {
    if (e.target === couponModal) {
      closeModal();
    }
  });
  function closeModal() {
    couponModal.style.display = 'none';
    resetCouponForm();
  }
  function resetCouponForm() {
    couponForm.reset();
    couponIdInput.value = '';
    setDateValue('wp-booking-coupon-start-date', '');
    setDateValue('wp-booking-coupon-end-date', '');
    setDateValue('wp-booking-coupon-expires', '');
    couponActiveCheckbox.checked = true;
    couponFeedback.style.display = 'none';
    couponFeedback.className = '';
    couponFeedback.innerHTML = '';
  }

  // Cargar cupones desde la API SaaS
  function loadCoupons() {
    if (tableBody) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="wbf-style-416e33cc">
                        Cargando cupones de descuento... <span class="wp-booking-admin-spinner wbf-style-7333d768"></span>
                    </td>
                </tr>
            `;
    }
    const endpoint = `properties/${propertyId}/coupons`;
    bookingFacilAdminFetch(endpoint, 'GET').then(data => {
      if (data.success && data.coupons) {
        loadedCoupons = data.coupons;
        renderCouponsTable(loadedCoupons);
      } else {
        renderEmptyTable(data.message || 'Error al obtener los cupones.');
      }
    }).catch(err => {
      renderEmptyTable('Error de conexión con el servidor SaaS.');
    });
  }
  function renderCouponsTable(coupons) {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    if (coupons.length === 0) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="wbf-style-416e33cc">
                        No se encontraron cupones de descuento registrados.
                    </td>
                </tr>
            `;
      return;
    }
    coupons.forEach(coupon => {
      const tr = document.createElement('tr');

      // Código
      const tdCode = document.createElement('td');
      tdCode.innerHTML = `<strong class="wbf-style-bc854d9d">${escapeHtml(coupon.code)}</strong>`;

      // Tipo
      const tdType = document.createElement('td');
      tdType.textContent = coupon.discountType === 'percentage' ? 'Porcentual' : 'Monto Fijo';

      // Descuento
      const tdValue = document.createElement('td');
      if (coupon.discountType === 'percentage') {
        tdValue.textContent = `${Number(coupon.discountValue)}%`;
      } else {
        tdValue.textContent = `$${Number(coupon.discountValue).toLocaleString('es-AR', {
          minimumFractionDigits: 2
        })}`;
      }

      // Min Compra
      const tdMin = document.createElement('td');
      tdMin.textContent = coupon.minBookingAmount && Number(coupon.minBookingAmount) > 0 ? `$${Number(coupon.minBookingAmount).toLocaleString('es-AR', {
        minimumFractionDigits: 2
      })}` : 'Ninguno';

      // Validez Reservas (startDate / endDate)
      const tdDates = document.createElement('td');
      if (coupon.startDate || coupon.endDate) {
        const startStr = coupon.startDate ? bookingFacilFormatDate(coupon.startDate) : 'Cualquiera';
        const endStr = coupon.endDate ? bookingFacilFormatDate(coupon.endDate) : 'Cualquiera';
        tdDates.textContent = `${startStr} al ${endStr}`;
      } else {
        tdDates.textContent = 'Sin Restricción';
      }

      // Vencimiento (expiresAt)
      const tdExpires = document.createElement('td');
      tdExpires.textContent = coupon.expiresAt ? bookingFacilFormatDate(coupon.expiresAt) : 'Nunca';

      // Usos
      const tdUses = document.createElement('td');
      const limitStr = coupon.maxUses ? `/ ${coupon.maxUses}` : '(Ilimitado)';
      tdUses.textContent = `${coupon.usedCount} ${limitStr}`;

      // Estado
      const tdState = document.createElement('td');
      if (coupon.active) {
        tdState.innerHTML = `<span class="wbf-style-e4ff1c90">Activo</span>`;
      } else {
        tdState.innerHTML = `<span class="wbf-style-d9110d01">Inactivo</span>`;
      }

      // Acciones
      const tdActions = document.createElement('td');
      tdActions.style.display = 'flex';
      tdActions.style.gap = '6px';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'button button-secondary button-small';
      editBtn.textContent = 'Editar';
      editBtn.addEventListener('click', () => openEditModal(coupon));
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'button button-link-delete button-small';
      deleteBtn.style.color = '#f87171';
      deleteBtn.textContent = 'Eliminar';
      deleteBtn.addEventListener('click', () => handleDeleteCoupon(coupon.id, coupon.code));
      tdActions.appendChild(editBtn);
      tdActions.appendChild(deleteBtn);
      tr.appendChild(tdCode);
      tr.appendChild(tdType);
      tr.appendChild(tdValue);
      tr.appendChild(tdMin);
      tr.appendChild(tdDates);
      tr.appendChild(tdExpires);
      tr.appendChild(tdUses);
      tr.appendChild(tdState);
      tr.appendChild(tdActions);
      tableBody.appendChild(tr);
    });
  }
  function renderEmptyTable(message) {
    if (!tableBody) return;
    tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="wbf-style-f5e5fabc">
                    ❌ ${escapeHtml(message)}
                </td>
            </tr>
        `;
  }

  // Abrir Modal en modo Edición
  function openEditModal(coupon) {
    resetCouponForm();
    couponModalTitle.textContent = `Editar Cupón: ${coupon.code}`;
    couponIdInput.value = coupon.id;
    couponCodeInput.value = coupon.code;
    couponTypeSelect.value = coupon.discountType;
    couponValueInput.value = coupon.discountValue;
    couponMinAmountInput.value = coupon.minBookingAmount || '';
    setDateValue('wp-booking-coupon-start-date', coupon.startDate || '');
    setDateValue('wp-booking-coupon-end-date', coupon.endDate || '');
    setDateValue('wp-booking-coupon-expires', coupon.expiresAt || '');
    couponMaxUsesInput.value = coupon.maxUses || '';
    couponActiveCheckbox.checked = coupon.active;
    openModal();
  }

  // Guardar Cupón (Crear o Editar)
  if (couponForm) {
    couponForm.addEventListener('submit', function (e) {
      e.preventDefault();

      // Mostrar estado de carga en el botón
      const saveBtn = document.getElementById('wp-booking-coupon-save-btn');
      const originalBtnText = saveBtn.textContent;
      saveBtn.disabled = true;
      saveBtn.textContent = 'Guardando...';
      couponFeedback.style.display = 'none';
      couponFeedback.className = '';
      couponFeedback.innerHTML = '';
      const couponId = couponIdInput.value;
      const code = couponCodeInput.value.trim().toUpperCase();
      const discountType = couponTypeSelect.value;
      const discountValue = parseFloat(couponValueInput.value);
      const minBookingAmount = couponMinAmountInput.value ? parseFloat(couponMinAmountInput.value) : null;
      const startDate = couponStartDateInput.value || null;
      const endDate = couponEndDateInput.value || null;
      const expiresAt = couponExpiresInput.value || null;
      const maxUses = couponMaxUsesInput.value ? parseInt(couponMaxUsesInput.value) : null;
      const active = couponActiveCheckbox.checked;
      const payload = {
        code,
        discountType,
        discountValue,
        minBookingAmount,
        startDate,
        endDate,
        expiresAt,
        maxUses,
        active
      };
      let endpoint = `properties/${propertyId}/coupons`;
      let method = 'POST';
      if (couponId) {
        endpoint += `/${couponId}`;
        method = 'PUT';
      }
      bookingFacilAdminFetch(endpoint, method, payload).then(data => {
        saveBtn.disabled = false;
        saveBtn.textContent = originalBtnText;
        if (data.success) {
          showFeedback('Cupón guardado correctamente.', 'success');
          setTimeout(() => {
            closeModal();
            loadCoupons();
          }, 800);
        } else {
          showFeedback(data.message || 'Error al guardar el cupón.', 'error');
        }
      }).catch(err => {
        saveBtn.disabled = false;
        saveBtn.textContent = originalBtnText;
        showFeedback('Error de conexión con el servidor SaaS.', 'error');
      });
    });
  }

  // Eliminar Cupón
  function handleDeleteCoupon(id, code) {
    if (!confirm(`¿Está seguro de que desea eliminar permanentemente el cupón '${code}'?`)) {
      return;
    }
    const endpoint = `properties/${propertyId}/coupons/${id}`;
    bookingFacilAdminFetch(endpoint, 'DELETE').then(data => {
      if (data.success) {
        loadCoupons();
      } else {
        alert(data.message || 'Error al eliminar el cupón.');
      }
    }).catch(err => {
      alert('Error de conexión al eliminar el cupón.');
    });
  }
  function showFeedback(message, type) {
    couponFeedback.style.display = 'block';
    if (type === 'success') {
      couponFeedback.className = 'notice notice-success is-dismissible wbf-own-notice';
      couponFeedback.style.background = 'rgba(34,197,94,0.1)';
      couponFeedback.style.borderLeft = '4px solid #22c55e';
      couponFeedback.style.color = '#4ade80';
    } else {
      couponFeedback.className = 'notice notice-error is-dismissible wbf-own-notice';
      couponFeedback.style.background = 'rgba(239,68,68,0.1)';
      couponFeedback.style.borderLeft = '4px solid #ef4444';
      couponFeedback.style.color = '#f87171';
    }
    couponFeedback.style.padding = '10px';
    couponFeedback.style.borderRadius = '6px';
    couponFeedback.style.marginBottom = '15px';
    couponFeedback.innerHTML = `<p class="wbf-style-46dcee64">${escapeHtml(message)}</p>`;
  }
});