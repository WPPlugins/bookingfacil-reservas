/**
 * Gestión del Libro de Pasajeros (Ley 18.828) en Panel de Administración WordPress
 */

document.addEventListener('DOMContentLoaded', function () {
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const bookingFacilFormatDate = window.bookingFacilFormatDate;
  const escapeHtml = window.bookingFacilEscapeHtml || function (s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  const dateFromInput = document.getElementById('wp-booking-pb-date-from');
  const dateToInput = document.getElementById('wp-booking-pb-date-to');
  const filterTypeSelect = document.getElementById('wp-booking-pb-filter-type');
  const sourceSelect = document.getElementById('wp-booking-pb-source');
  const searchInput = document.getElementById('wp-booking-pb-search');
  const filterBtn = document.getElementById('wp-booking-pb-filter-btn');
  const printBtn = document.getElementById('wp-booking-pb-print-btn');
  const exportCsvBtn = document.getElementById('wp-booking-pb-export-csv-btn');
  const presetBtns = document.querySelectorAll('.wp-booking-pb-preset');
  const tbody = document.getElementById('wp-booking-pb-tbody');

  const statTotal = document.getElementById('wp-booking-pb-stat-total');
  const statAdults = document.getElementById('wp-booking-pb-stat-adults');
  const statMinors = document.getElementById('wp-booking-pb-stat-minors');
  const statBookings = document.getElementById('wp-booking-pb-stat-bookings');

  const modal = document.getElementById('wp-booking-pb-modal');
  const modalForm = document.getElementById('wp-booking-pb-modal-form');
  const modalTitle = document.getElementById('wp-booking-pb-modal-title');
  const addBtn = document.getElementById('wp-booking-pb-add-btn');
  const modalCloseBtn = document.getElementById('wp-booking-pb-modal-close');
  const modalCancelBtn = document.getElementById('wp-booking-pb-modal-cancel');
  const isMinorCheckbox = document.getElementById('wp-booking-pb-is-minor');
  const relationshipGroup = document.getElementById('wp-booking-pb-relationship-group');

  function openCreateModal() {
    if (!modal) return;
    if (modalForm) modalForm.reset();
    const idInput = document.getElementById('wp-booking-pb-id');
    if (idInput) idInput.value = '';
    if (modalTitle) modalTitle.innerHTML = '➕ Asentar Pasajero en Libro Oficial';

    // Usar bookingFacilSetDateValue para que Flatpickr muestre la fecha correctamente
    var todayStr = new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(new Date().getDate()).padStart(2, '0');
    bookingFacilSetDateValue('wp-booking-pb-checkin', todayStr);
    bookingFacilSetDateValue('wp-booking-pb-checkout', '');
    const countryInput = document.getElementById('wp-booking-pb-country');
    if (countryInput) countryInput.value = 'Argentina';
    const nationalityInput = document.getElementById('wp-booking-pb-nationality');
    if (nationalityInput) nationalityInput.value = 'Argentina';
    const adultsInput = document.getElementById('wp-booking-pb-adults-count');
    if (adultsInput) adultsInput.value = '1';
    const childrenInput = document.getElementById('wp-booking-pb-children-count');
    if (childrenInput) childrenInput.value = '0';

    if (relationshipGroup) relationshipGroup.style.display = 'none';

    modal.style.display = 'flex';
  }

  function safeDateToYMD(val) {
    if (!val) return '';
    // Extraer directamente YYYY-MM-DD del string sin crear Date (evita timezone)
    var str = String(val);
    var match = str.match(/(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    // Fallback: usar UTC para evitar desfase
    try {
      var d = new Date(val);
      if (!isNaN(d.getTime())) {
        var y = d.getUTCFullYear();
        var m = String(d.getUTCMonth() + 1).padStart(2, '0');
        var day = String(d.getUTCDate()).padStart(2, '0');
        return y + '-' + m + '-' + day;
      }
    } catch (e) {}
    return '';
  }

  function openEditModal(p) {
    if (!modal || !p) return;
    console.log('[BookingFacil] Abriendo edición de pasajero:', p);
    if (modalForm) modalForm.reset();
    if (modalTitle) modalTitle.innerHTML = '✏️ Editar Pasajero del Libro Oficial';

    const idInput = document.getElementById('wp-booking-pb-id');
    if (idInput) idInput.value = p.id || '';

    const fullnameInput = document.getElementById('wp-booking-pb-fullname');
    if (fullnameInput) fullnameInput.value = p.full_name || '';

    const unitInput = document.getElementById('wp-booking-pb-unit-name');
    if (unitInput) unitInput.value = p.unit_name || '';

    // Usar bookingFacilSetDateValue para que Flatpickr muestre la fecha correctamente
    var checkinVal = safeDateToYMD(p.checkin_date) || safeDateToYMD(p.checkin_at) || safeDateToYMD(p.checkin) || '';
    var checkoutVal = safeDateToYMD(p.checkout_date) || safeDateToYMD(p.checkout_at) || safeDateToYMD(p.checkout) || '';
    console.log('[BookingFacil] Fechas a setear:', checkinVal, checkoutVal);
    bookingFacilSetDateValue('wp-booking-pb-checkin', checkinVal);
    bookingFacilSetDateValue('wp-booking-pb-checkout', checkoutVal);

    const doctypeInput = document.getElementById('wp-booking-pb-doctype');
    if (doctypeInput) doctypeInput.value = p.document_type || 'DNI';

    const docnumInput = document.getElementById('wp-booking-pb-docnumber');
    if (docnumInput) docnumInput.value = p.document_number || '';

    const phoneInput = document.getElementById('wp-booking-pb-phone');
    if (phoneInput) phoneInput.value = p.phone || '';

    const natInput = document.getElementById('wp-booking-pb-nationality');
    if (natInput) natInput.value = p.nationality || 'Argentina';

    const addrInput = document.getElementById('wp-booking-pb-address');
    if (addrInput) addrInput.value = p.residence_address || '';

    const cityInput = document.getElementById('wp-booking-pb-city');
    if (cityInput) cityInput.value = p.residence_city || '';

    const provInput = document.getElementById('wp-booking-pb-province');
    if (provInput) provInput.value = p.residence_province || '';

    const countryInput = document.getElementById('wp-booking-pb-country');
    if (countryInput) countryInput.value = p.residence_country || 'Argentina';

    const vBrandInput = document.getElementById('wp-booking-pb-vehicle-brand');
    if (vBrandInput) vBrandInput.value = p.vehicle_brand || '';

    const vPlateInput = document.getElementById('wp-booking-pb-vehicle-plate');
    if (vPlateInput) vPlateInput.value = p.vehicle_plate || '';

    const adultsInput = document.getElementById('wp-booking-pb-adults-count');
    if (adultsInput) adultsInput.value = (p.adults_count !== null && p.adults_count !== undefined) ? p.adults_count : 1;

    const childrenInput = document.getElementById('wp-booking-pb-children-count');
    if (childrenInput) childrenInput.value = (p.children_count !== null && p.children_count !== undefined) ? p.children_count : 0;

    const originInput = document.getElementById('wp-booking-pb-origin');
    if (originInput) originInput.value = p.origin_city || '';

    const destInput = document.getElementById('wp-booking-pb-destination');
    if (destInput) destInput.value = p.destination_city || '';

    const minorInput = document.getElementById('wp-booking-pb-is-minor');
    if (minorInput) minorInput.checked = !!p.is_minor;

    const relInput = document.getElementById('wp-booking-pb-relationship');
    if (relInput) relInput.value = p.relationship || '';

    if (relationshipGroup) {
      relationshipGroup.style.display = p.is_minor ? 'block' : 'none';
    }

    const notesInput = document.getElementById('wp-booking-pb-notes');
    if (notesInput) notesInput.value = p.notes || '';

    modal.style.display = 'flex';
  }

  function closeModal() {
    if (modal) {
      modal.style.display = 'none';
      if (modalForm) modalForm.reset();
      const idInput = document.getElementById('wp-booking-pb-id');
      if (idInput) idInput.value = '';
    }
  }

  if (isMinorCheckbox) {
    isMinorCheckbox.addEventListener('change', function () {
      if (relationshipGroup) {
        relationshipGroup.style.display = this.checked ? 'block' : 'none';
      }
    });
  }

  if (modalForm) {
    modalForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const submitBtn = document.getElementById('wp-booking-pb-modal-submit');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Guardando...';
      }

      const passengerId = document.getElementById('wp-booking-pb-id')?.value;
      const isEdit = !!passengerId;

      const payload = {
        full_name: document.getElementById('wp-booking-pb-fullname')?.value || '',
        unit_name: document.getElementById('wp-booking-pb-unit-name')?.value || '',
        checkin_at: document.getElementById('wp-booking-pb-checkin')?.value || '',
        checkout_at: document.getElementById('wp-booking-pb-checkout')?.value || null,
        document_type: document.getElementById('wp-booking-pb-doctype')?.value || 'DNI',
        document_number: document.getElementById('wp-booking-pb-docnumber')?.value || '',
        phone: document.getElementById('wp-booking-pb-phone')?.value || '',
        nationality: document.getElementById('wp-booking-pb-nationality')?.value || 'Argentina',
        residence_address: document.getElementById('wp-booking-pb-address')?.value || '',
        residence_city: document.getElementById('wp-booking-pb-city')?.value || '',
        residence_province: document.getElementById('wp-booking-pb-province')?.value || '',
        residence_country: document.getElementById('wp-booking-pb-country')?.value || 'Argentina',
        vehicle_brand: document.getElementById('wp-booking-pb-vehicle-brand')?.value || '',
        vehicle_plate: document.getElementById('wp-booking-pb-vehicle-plate')?.value || '',
        adults_count: parseInt(document.getElementById('wp-booking-pb-adults-count')?.value || '1', 10),
        children_count: parseInt(document.getElementById('wp-booking-pb-children-count')?.value || '0', 10),
        origin_city: document.getElementById('wp-booking-pb-origin')?.value || '',
        destination_city: document.getElementById('wp-booking-pb-destination')?.value || '',
        is_minor: document.getElementById('wp-booking-pb-is-minor')?.checked || false,
        relationship: document.getElementById('wp-booking-pb-relationship')?.value || '',
        notes: document.getElementById('wp-booking-pb-notes')?.value || '',
      };

      const endpoint = isEdit ? `passengers/${passengerId}` : 'passengers';
      const method = isEdit ? 'PUT' : 'POST';

      console.log('[BookingFacil] Enviando pasajero manual:', { isEdit, passengerId, endpoint, method, payload });

      bookingFacilAdminFetch(endpoint, method, payload).then(res => {
        console.log('[BookingFacil] Respuesta servidor al guardar pasajero:', res);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = '💾 Guardar en Libro';
        }
        if (res && (res.success === true || res.data?.success === true)) {
          closeModal();
          loadPassengerBook();
        } else {
          const errMsg = res.message || res.data?.message || res.details || res.error || (typeof res === 'string' ? res : 'No se pudo guardar el pasajero.');
          console.error('[BookingFacil] Error al guardar pasajero:', { respuesta: res, mensaje: errMsg });
          alert('Error: ' + errMsg);
        }
      }).catch(err => {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = '💾 Guardar en Libro';
        }
        console.error('[BookingFacil] Error de red / comunicación al guardar pasajero:', err);
        alert('Error de conexión con el servidor: ' + (err.message || 'Sin respuesta.'));
      });
    });
  }

  if (addBtn) addBtn.addEventListener('click', openCreateModal);
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
  }

  function setDatePreset(range) {
    const now = new Date();
    let from = new Date();
    let to = new Date();

    if (range === 'today') {
      from = now;
      to = now;
    } else if (range === 'yesterday') {
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      to = from;
    } else if (range === 'week') {
      const dayOfWeek = now.getDay(); // 0 is Sunday
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
      to = new Date(now.getFullYear(), now.getMonth(), from.getDate() + 6);
    } else if (range === 'month') {
      from = new Date(now.getFullYear(), now.getMonth(), 1);
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (range === 'last_month') {
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      to = new Date(now.getFullYear(), now.getMonth(), 0);
    }

    const formatISO = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    if (dateFromInput) dateFromInput.value = formatISO(from);
    if (dateToInput) dateToInput.value = formatISO(to);

    loadPassengerBook();
  }

  function loadPassengerBook() {
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="12" class="wp-booking-pb-loading">Consultando registros... <span class="wp-booking-admin-spinner"></span></td></tr>';

    const params = {
      date_from: dateFromInput ? dateFromInput.value : '',
      date_to: dateToInput ? dateToInput.value : '',
      filter_type: filterTypeSelect ? filterTypeSelect.value : 'checkin',
      source: sourceSelect ? sourceSelect.value : 'all',
      search: searchInput ? searchInput.value.trim() : ''
    };

    bookingFacilAdminFetch('passenger-book', 'GET', params).then(res => {
      if (!res.success) {
        tbody.innerHTML = `<tr><td colspan="12" class="wp-booking-pb-error">Error: ${escapeHtml(res.message || 'No se pudo cargar el libro.')}</td></tr>`;
        return;
      }

      currentPassengersData = res.passengers || [];
      currentEstablishment = res.establishment || {};

      if (statTotal) statTotal.textContent = res.stats?.total_passengers || 0;
      if (statAdults) statAdults.textContent = res.stats?.total_adults || 0;
      if (statMinors) statMinors.textContent = res.stats?.total_minors || 0;
      if (statBookings) statBookings.textContent = (res.stats?.total_bookings || 0) + (res.stats?.total_camping || 0);

      renderPassengerTable(currentPassengersData);
    }).catch(err => {
      tbody.innerHTML = `<tr><td colspan="12" class="wp-booking-pb-error">Error de conexión con el servidor.</td></tr>`;
    });
  }

  function renderPassengerTable(passengers) {
    if (!tbody) return;

    if (!passengers || passengers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" class="wp-booking-pb-no-data">
        <em>No se encontraron registros de pasajeros para el rango y filtros seleccionados.</em>
      </td></tr>`;
      return;
    }

    tbody.innerHTML = passengers.map(p => {
      const inDate = bookingFacilFormatDate ? bookingFacilFormatDate(p.checkin_date) : p.checkin_date;
      const outDate = bookingFacilFormatDate ? bookingFacilFormatDate(p.checkout_date) : p.checkout_date;
      
      let ocupantesBadge = '';
      if (p.is_minor) {
        ocupantesBadge = `<span class="wp-booking-pb-minor-badge">👶 Menor (${escapeHtml(p.relationship || 'A cargo')})</span>`;
      } else {
        const ad = p.adults_count || 1;
        const ch = p.children_count || 0;
        if (ad > 1 || ch > 0) {
          ocupantesBadge = `<span class="wp-booking-pb-mayor" style="font-weight:700;">👥 ${ad} May. / ${ch} Men.</span>`;
        } else {
          ocupantesBadge = '<span class="wp-booking-pb-mayor">Mayor</span>';
        }
      }

      const docBadge = `${escapeHtml(p.document_type || 'DNI')} <strong>${escapeHtml(p.document_number || '-')}</strong>`;
      
      const phoneText = p.phone ? `<a href="tel:${escapeHtml(p.phone)}" style="color:#008080; text-decoration:none; font-weight:600;">📞 ${escapeHtml(p.phone)}</a>` : '<span style="color:#a1a1aa;">-</span>';
      
      let vehicleBadge = '<span style="color:#a1a1aa;">-</span>';
      if (p.vehicle_brand || p.vehicle_plate) {
        vehicleBadge = `
          <div style="font-size:11px; line-height:1.2;">
            ${p.vehicle_brand ? `<span style="font-weight:600; color:#18181b;">🚗 ${escapeHtml(p.vehicle_brand)}</span><br>` : ''}
            ${p.vehicle_plate ? `<span style="background:#e4e4e7; color:#18181b; padding:1px 5px; border-radius:3px; font-family:monospace; font-weight:700; font-size:10px; border:1px solid #d4d4d8;">${escapeHtml(p.vehicle_plate)}</span>` : ''}
          </div>
        `;
      }

      const addressParts = [p.residence_address, p.residence_city, p.residence_province, p.residence_country].filter(Boolean);
      const addressText = addressParts.map(escapeHtml).join(', ') || '-';
      const procDestText = `${escapeHtml(p.origin_city || 'S/D')} ➔ ${escapeHtml(p.destination_city || 'S/D')}`;
      const manualBadge = p.is_camping ? '<span class="wp-booking-pb-manual-badge">⛺ Camping</span>' : (p.is_manual ? '<span class="wp-booking-pb-manual-badge">Manual</span>' : (p.is_primary ? '<span class="wp-booking-pb-primary-badge">Titular</span>' : ''));

      let actionsHtml = '-';
      if (p.is_manual && p.id) {
        actionsHtml = `
          <button type="button" class="wp-booking-pb-btn-action wp-booking-pb-btn-edit" data-id="${p.id}" title="Editar Pasajero">✏️</button>
          <button type="button" class="wp-booking-pb-btn-action wp-booking-pb-btn-delete" data-id="${p.id}" title="Eliminar Pasajero">🗑️</button>
        `;
      } else if (p.is_camping) {
        actionsHtml = '<span style="color: #71717a; font-size: 10px;">Se edita en Camping</span>';
      } else if (p.booking_id) {
        actionsHtml = `<span style="color: #71717a; font-size: 10px;">Reserva #${p.booking_id}</span>`;
      }

      return `<tr class="wp-booking-pb-row">
        <td class="wp-booking-pb-cell-nowrap"><strong>${inDate}</strong></td>
        <td class="wp-booking-pb-cell-nowrap">${outDate || '-'}</td>
        <td class="wp-booking-pb-cell"><strong class="wp-booking-pb-unit">${escapeHtml(p.unit_name)}</strong></td>
        <td class="wp-booking-pb-cell">
          <strong>${escapeHtml(p.full_name)}</strong>
          ${manualBadge}
        </td>
        <td class="wp-booking-pb-cell-nowrap">${docBadge}</td>
        <td class="wp-booking-pb-cell">${phoneText}</td>
        <td class="wp-booking-pb-cell">${vehicleBadge}</td>
        <td class="wp-booking-pb-cell"><span class="wp-booking-pb-address">${addressText}</span></td>
        <td class="wp-booking-pb-cell"><span class="wp-booking-pb-small">${procDestText}</span></td>
        <td class="wp-booking-pb-cell">${ocupantesBadge}</td>
        <td class="wp-booking-pb-cell wp-booking-pb-cell-note">${escapeHtml(p.notes || '-')}</td>
        <td class="wp-booking-pb-cell-actions">${actionsHtml}</td>
      </tr>`;
    }).join('');
  }

  if (tbody) {
    tbody.addEventListener('click', function (e) {
      const editBtn = e.target.closest('.wp-booking-pb-btn-edit');
      if (editBtn) {
        const id = editBtn.getAttribute('data-id');
        const p = currentPassengersData.find(item => String(item.id) === String(id));
        if (p) openEditModal(p);
        return;
      }

      const deleteBtn = e.target.closest('.wp-booking-pb-btn-delete');
      if (deleteBtn) {
        const id = deleteBtn.getAttribute('data-id');
        if (confirm('¿Desea eliminar este registro del Libro de Pasajeros?')) {
          console.log('[BookingFacil] Eliminando pasajero ID:', id);
          bookingFacilAdminFetch(`passengers/${id}`, 'DELETE').then(res => {
            console.log('[BookingFacil] Respuesta al eliminar pasajero:', res);
            if (res && (res.success === true || res.data?.success === true)) {
              loadPassengerBook();
            } else {
              const errMsg = res.message || res.data?.message || res.details || res.error || 'No se pudo eliminar el registro.';
              console.error('[BookingFacil] Error al eliminar pasajero:', { respuesta: res, error: errMsg });
              alert('Error: ' + errMsg);
            }
          }).catch(err => {
            console.error('[BookingFacil] Error de red al eliminar pasajero:', err);
            alert('Error de conexión con el servidor: ' + (err.message || ''));
          });
        }
      }
    });
  }

  function printOfficialPassengerBook() {
    if (!currentPassengersData || currentPassengersData.length === 0) {
      alert('No hay registros de pasajeros para imprimir en este período.');
      return;
    }

    const est = currentEstablishment || {};
    const dateFrom = dateFromInput ? dateFromInput.value : '';
    const dateTo = dateToInput ? dateToInput.value : '';
    const nowStr = new Date().toLocaleString('es-AR');

    const printWin = window.open('', '_blank');
    if (!printWin) {
      alert('Por favor habilite los popups en su navegador para imprimir el libro.');
      return;
    }

    const rowsHtml = currentPassengersData.map((p, idx) => {
      const inDate = bookingFacilFormatDate ? bookingFacilFormatDate(p.checkin_date) : p.checkin_date;
      const outDate = bookingFacilFormatDate ? bookingFacilFormatDate(p.checkout_date) : p.checkout_date;
      const addressText = [p.residence_address, p.residence_city, p.residence_province, p.residence_country].filter(Boolean).map(escapeHtml).join(', ') || '-';
      
      let minorText = 'Mayor';
      if (p.is_minor) {
        minorText = `Menor (${p.relationship || 'A cargo'})`;
      } else if ((p.adults_count || 1) > 1 || (p.children_count || 0) > 0) {
        minorText = `${p.adults_count || 1} May. / ${p.children_count || 0} Men.`;
      }

      const vehicleText = [p.vehicle_brand, p.vehicle_plate].filter(Boolean).map(escapeHtml).join(' - ') || '-';

      return `<tr>
        <td class="text-center">${idx + 1}</td>
        <td>${inDate}</td>
        <td>${outDate}</td>
        <td><strong>${escapeHtml(p.unit_name)}</strong></td>
        <td><strong>${escapeHtml(p.full_name)}</strong></td>
        <td>${escapeHtml(p.document_type || 'DNI')} ${escapeHtml(p.document_number || '-')}</td>
        <td>${escapeHtml(p.phone || '-')}</td>
        <td>${vehicleText}</td>
        <td>${addressText}</td>
        <td>${escapeHtml(p.origin_city || '-')} / ${escapeHtml(p.destination_city || '-')}</td>
        <td>${minorText}</td>
        <td>${escapeHtml(p.notes || '-')}</td>
      </tr>`;
    }).join('');

    const htmlContent = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Libro de Pasajeros - ${escapeHtml(est.legal_name || est.name || 'Establecimiento')}</title>
    <style>
        @page {
            size: landscape;
            margin: 10mm;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #111827;
            background: #fff;
            padding: 12px;
            font-size: 10.5px;
            line-height: 1.3;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #000;
            padding-bottom: 8px;
            margin-bottom: 10px;
        }
        .header h1 {
            font-size: 17px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: -0.5px;
        }
        .header h2 {
            font-size: 13px;
            font-weight: 600;
            color: #374151;
            margin-top: 2px;
        }
        .meta-legal {
            font-size: 9.5px;
            color: #4b5563;
            line-height: 1.4;
            text-align: right;
        }
        .period-banner {
            background: #f3f4f6;
            border: 1px solid #d1d5db;
            padding: 6px 10px;
            border-radius: 4px;
            margin-bottom: 10px;
            display: flex;
            justify-content: space-between;
            font-size: 10.5px;
            font-weight: 600;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9.5px;
            margin-bottom: 16px;
        }
        th, td {
            border: 1px solid #9ca3af;
            padding: 4px 5px;
            text-align: left;
            vertical-align: middle;
        }
        th {
            background-color: #e5e7eb;
            font-weight: 700;
            text-transform: uppercase;
            font-size: 8.5px;
        }
        .text-center { text-align: center; }
        .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 30px;
            page-break-inside: avoid;
        }
        .sign-box {
            width: 240px;
            border-top: 1px solid #000;
            text-align: center;
            padding-top: 5px;
            font-size: 9.5px;
            color: #374151;
        }
        .footer-legal {
            margin-top: 20px;
            font-size: 8px;
            color: #6b7280;
            border-top: 1px dashed #d1d5db;
            padding-top: 5px;
            display: flex;
            justify-content: space-between;
        }
        .wp-booking-pb-p-address {
            font-size: 9.5px;
            color: #4b5563;
            margin-top: 2px;
        }
        .wp-booking-pb-p-col-num {
            width: 22px;
        }
        .wp-booking-pb-p-col-date {
            width: 60px;
        }
        .wp-booking-pb-p-col-unit {
            width: 80px;
        }
        .wp-booking-pb-p-col-doc {
            width: 85px;
        }
        .wp-booking-pb-p-col-phone {
            width: 80px;
        }
        .wp-booking-pb-p-col-veh {
            width: 90px;
        }
        .wp-booking-pb-p-col-proc {
            width: 90px;
        }
        .wp-booking-pb-p-col-minor {
            width: 75px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1>LIBRO DE PASAJEROS / REGISTRO DE HUÉSPEDES</h1>
            <h2>${escapeHtml(est.legal_name || est.name || 'Establecimiento Turístico')}</h2>
            <div class="wp-booking-pb-p-address">
                ${escapeHtml(est.address || '')} ${est.city ? ' - ' + escapeHtml(est.city) : ''} ${est.province ? '(' + escapeHtml(est.province) + ')' : ''}
            </div>
        </div>
        <div class="meta-legal">
            <div><strong>${escapeHtml(est.document_type || 'CUIT')}:</strong> ${escapeHtml(est.document_number || 'S/D')}</div>
            <div><strong>Cond. Tributaria:</strong> ${escapeHtml(est.tax_condition || 'Monotributo')}</div>
            <div><strong>Marco Legal:</strong> Ley Nacional de Hotelería N.º 18.828</div>
        </div>
    </div>

    <div class="period-banner">
        <span><strong>Período Auditado:</strong> ${dateFrom} al ${dateTo}</span>
        <span><strong>Total Pasajeros Asentados:</strong> ${currentPassengersData.length}</span>
        <span><strong>Fecha de Emisión:</strong> ${nowStr}</span>
    </div>

    <table>
        <thead>
            <tr>
                <th class="text-center wp-booking-pb-p-col-num">#</th>
                <th class="wp-booking-pb-p-col-date">Ingreso</th>
                <th class="wp-booking-pb-p-col-date">Egreso</th>
                <th class="wp-booking-pb-p-col-unit">Unidad / Parc.</th>
                <th>Nombre y Apellido Completo</th>
                <th class="wp-booking-pb-p-col-doc">Documento</th>
                <th class="wp-booking-pb-p-col-phone">Teléfono</th>
                <th class="wp-booking-pb-p-col-veh">Vehículo</th>
                <th>Domicilio Real / Prov.</th>
                <th class="wp-booking-pb-p-col-proc">Proced. / Destino</th>
                <th class="wp-booking-pb-p-col-minor">Ocupantes</th>
                <th>Observaciones</th>
            </tr>
        </thead>
        <tbody>
            ${rowsHtml}
        </tbody>
    </table>

    <div class="signatures">
        <div class="sign-box">
            Firma y Sello Recepción / Administrador
        </div>
        <div class="sign-box">
            Firma Inspector / Autoridad de Control
        </div>
    </div>

    <div class="footer-legal">
        <span>Documento oficial de control hotelero según Ley 18.828 y Ley 26.061 de Protección Integral de los Derechos de Niñas, Niños y Adolescentes.</span>
        <span>Generado electrónicamente por BookingFacil PMS</span>
    </div>
</body>
</html>
    `;

    printWin.onload = function () {
      setTimeout(() => { printWin.print(); }, 400);
    };
    printWin.document.open();
    printWin.document.write(htmlContent);
    printWin.document.close();
  }

  function exportPassengerBookCSV() {
    if (!currentPassengersData || currentPassengersData.length === 0) {
      alert('No hay datos para exportar.');
      return;
    }

    const headers = [
      'Fecha Ingreso',
      'Fecha Egreso',
      'Habitacion / Parcela / Unidad',
      'Nombre Completo',
      'Tipo Documento',
      'Numero DNI / Documento',
      'Telefono',
      'Vehiculo Marca / Modelo',
      'Vehiculo Patente / Dominio',
      'Cantidad Mayores',
      'Cantidad Menores',
      'Domicilio',
      'Localidad',
      'Provincia',
      'Pais',
      'Nacionalidad',
      'Procedencia',
      'Destino Posterior',
      'Es Menor',
      'Vinculo / Tutor',
      'Titular Reserva',
      'Email Titular',
      'Observaciones'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = currentPassengersData.map(p => [
      escapeCsv(p.checkin_date),
      escapeCsv(p.checkout_date),
      escapeCsv(p.unit_name),
      escapeCsv(p.full_name),
      escapeCsv(p.document_type),
      escapeCsv(p.document_number),
      escapeCsv(p.phone),
      escapeCsv(p.vehicle_brand),
      escapeCsv(p.vehicle_plate),
      escapeCsv(p.adults_count !== null && p.adults_count !== undefined ? p.adults_count : (p.is_minor ? 0 : 1)),
      escapeCsv(p.children_count !== null && p.children_count !== undefined ? p.children_count : (p.is_minor ? 1 : 0)),
      escapeCsv(p.residence_address),
      escapeCsv(p.residence_city),
      escapeCsv(p.residence_province),
      escapeCsv(p.residence_country),
      escapeCsv(p.nationality),
      escapeCsv(p.origin_city),
      escapeCsv(p.destination_city),
      escapeCsv(p.is_minor ? 'SI' : 'NO'),
      escapeCsv(p.relationship || ''),
      escapeCsv(p.titular_name),
      escapeCsv(p.titular_email),
      escapeCsv(p.notes || '')
    ].join(';'));

    // UTF-8 BOM para apertura correcta en Microsoft Excel en español
    const csvContent = '\uFEFF' + headers.join(';') + '\r\n' + rows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Libro_Pasajeros_${dateFromInput.value || 'desde'}_al_${dateToInput.value || 'hasta'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Event Listeners
  if (filterBtn) filterBtn.addEventListener('click', loadPassengerBook);
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(loadPassengerBook, 350);
    });
  }
  if (filterTypeSelect) filterTypeSelect.addEventListener('change', loadPassengerBook);
  if (sourceSelect) sourceSelect.addEventListener('change', loadPassengerBook);
  if (printBtn) printBtn.addEventListener('click', printOfficialPassengerBook);
  if (exportCsvBtn) exportCsvBtn.addEventListener('click', exportPassengerBookCSV);

  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const range = btn.getAttribute('data-range');
      if (range) setDatePreset(range);
    });
  });

  // Carga inicial
  loadPassengerBook();
});
