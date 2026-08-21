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

  let currentPassengersData = [];
  let currentEstablishment = null;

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

    tbody.innerHTML = '<tr><td colspan="10" class="wp-booking-pb-loading">Consultando registros... <span class="wp-booking-admin-spinner"></span></td></tr>';

    const params = {
      date_from: dateFromInput ? dateFromInput.value : '',
      date_to: dateToInput ? dateToInput.value : '',
      filter_type: filterTypeSelect ? filterTypeSelect.value : 'checkin',
      search: searchInput ? searchInput.value.trim() : ''
    };

    bookingFacilAdminFetch('passenger-book', 'GET', params).then(res => {
      if (!res.success) {
        tbody.innerHTML = `<tr><td colspan="10" class="wp-booking-pb-error">Error: ${escapeHtml(res.message || 'No se pudo cargar el libro.')}</td></tr>`;
        return;
      }

      currentPassengersData = res.passengers || [];
      currentEstablishment = res.establishment || {};

      if (statTotal) statTotal.textContent = res.stats?.total_passengers || 0;
      if (statAdults) statAdults.textContent = res.stats?.total_adults || 0;
      if (statMinors) statMinors.textContent = res.stats?.total_minors || 0;
      if (statBookings) statBookings.textContent = res.stats?.total_bookings || 0;

      renderPassengerTable(currentPassengersData);
    }).catch(err => {
      tbody.innerHTML = `<tr><td colspan="10" class="wp-booking-pb-error">Error de conexión con el servidor.</td></tr>`;
    });
  }

  function renderPassengerTable(passengers) {
    if (!tbody) return;

    if (!passengers || passengers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" class="wp-booking-pb-no-data">
        <em>No se encontraron registros de pasajeros para el rango y filtros seleccionados.</em>
      </td></tr>`;
      return;
    }

    tbody.innerHTML = passengers.map(p => {
      const inDate = bookingFacilFormatDate ? bookingFacilFormatDate(p.checkin_date) : p.checkin_date;
      const outDate = bookingFacilFormatDate ? bookingFacilFormatDate(p.checkout_date) : p.checkout_date;
      const minorBadge = p.is_minor ? `<span class="wp-booking-pb-minor-badge">👶 Menor (${escapeHtml(p.relationship || 'A cargo')})</span>` : '<span class="wp-booking-pb-mayor">Mayor</span>';
      const docBadge = `${escapeHtml(p.document_type || 'DNI')} <strong>${escapeHtml(p.document_number || '-')}</strong>`;
      const addressText = [p.residence_address, p.residence_city, p.residence_country].filter(Boolean).map(escapeHtml).join(', ') || '-';
      const procDestText = `${escapeHtml(p.origin_city || 'S/D')} ➔ ${escapeHtml(p.destination_city || 'S/D')}`;

      return `<tr class="wp-booking-pb-row">
        <td class="wp-booking-pb-cell-nowrap"><strong>${inDate}</strong></td>
        <td class="wp-booking-pb-cell-nowrap">${outDate}</td>
        <td class="wp-booking-pb-cell"><strong class="wp-booking-pb-unit">${escapeHtml(p.unit_name)}</strong></td>
        <td class="wp-booking-pb-cell">
          <strong>${escapeHtml(p.full_name)}</strong>
          ${p.is_primary ? '<span class="wp-booking-pb-primary-badge">Titular</span>' : ''}
        </td>
        <td class="wp-booking-pb-cell-nowrap">${docBadge}</td>
        <td class="wp-booking-pb-cell">${escapeHtml(p.nationality || 'Argentina')}</td>
        <td class="wp-booking-pb-cell"><span class="wp-booking-pb-address">${addressText}</span></td>
        <td class="wp-booking-pb-cell"><span class="wp-booking-pb-small">${procDestText}</span></td>
        <td class="wp-booking-pb-cell">${minorBadge}</td>
        <td class="wp-booking-pb-cell wp-booking-pb-cell-note">${escapeHtml(p.notes || '-')}</td>
      </tr>`;
    }).join('');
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
      const addressText = [p.residence_address, p.residence_city, p.residence_country].filter(Boolean).map(escapeHtml).join(', ') || '-';
      const minorText = p.is_minor ? `Menor (${p.relationship || 'A cargo'})` : 'Mayor';

      return `<tr>
        <td class="text-center">${idx + 1}</td>
        <td>${inDate}</td>
        <td>${outDate}</td>
        <td><strong>${escapeHtml(p.unit_name)}</strong></td>
        <td><strong>${escapeHtml(p.full_name)}</strong></td>
        <td>${escapeHtml(p.document_type || 'DNI')} ${escapeHtml(p.document_number || '-')}</td>
        <td>${escapeHtml(p.nationality || 'Argentina')}</td>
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
            margin: 12mm;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #111827;
            background: #fff;
            padding: 15px;
            font-size: 11px;
            line-height: 1.3;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
            margin-bottom: 12px;
        }
        .header h1 {
            font-size: 18px;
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
            font-size: 10px;
            color: #4b5563;
            line-height: 1.4;
            text-align: right;
        }
        .period-banner {
            background: #f3f4f6;
            border: 1px solid #d1d5db;
            padding: 6px 10px;
            border-radius: 4px;
            margin-bottom: 12px;
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            font-weight: 600;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
            margin-bottom: 20px;
        }
        th, td {
            border: 1px solid #9ca3af;
            padding: 5px 6px;
            text-align: left;
            vertical-align: middle;
        }
        th {
            background-color: #e5e7eb;
            font-weight: 700;
            text-transform: uppercase;
            font-size: 9px;
        }
        .text-center { text-align: center; }
        .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 40px;
            page-break-inside: avoid;
        }
        .sign-box {
            width: 250px;
            border-top: 1px solid #000;
            text-align: center;
            padding-top: 6px;
            font-size: 10px;
            color: #374151;
        }
        .footer-legal {
            margin-top: 25px;
            font-size: 8.5px;
            color: #6b7280;
            border-top: 1px dashed #d1d5db;
            padding-top: 6px;
            display: flex;
            justify-content: space-between;
        }
        .wp-booking-pb-p-address {
            font-size: 10px;
            color: #4b5563;
            margin-top: 2px;
        }
        .wp-booking-pb-p-col-num {
            width: 24px;
        }
        .wp-booking-pb-p-col-date {
            width: 65px;
        }
        .wp-booking-pb-p-col-unit {
            width: 90px;
        }
        .wp-booking-pb-p-col-doc {
            width: 100px;
        }
        .wp-booking-pb-p-col-nat {
            width: 75px;
        }
        .wp-booking-pb-p-col-proc {
            width: 110px;
        }
        .wp-booking-pb-p-col-minor {
            width: 85px;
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
                <th class="wp-booking-pb-p-col-unit">Unidad / Hab.</th>
                <th>Nombre y Apellido Completo</th>
                <th class="wp-booking-pb-p-col-doc">Documento</th>
                <th class="wp-booking-pb-p-col-nat">Nacionalidad</th>
                <th>Domicilio Real / Ciudad</th>
                <th class="wp-booking-pb-p-col-proc">Procedencia / Destino</th>
                <th class="wp-booking-pb-p-col-minor">Menor / Vínculo</th>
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
      'Ingreso',
      'Egreso',
      'Unidad / Habitacion',
      'Nombre y Apellido',
      'Tipo Documento',
      'Numero Documento',
      'Nacionalidad',
      'Domicilio Real',
      'Ciudad Residencia',
      'Pais Residencia',
      'Procedencia',
      'Destino Posterior',
      'Es Menor',
      'Vinculo / Tutor',
      'Titular Reserva',
      'Telefono Titular',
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
      escapeCsv(p.nationality),
      escapeCsv(p.residence_address),
      escapeCsv(p.residence_city),
      escapeCsv(p.residence_country),
      escapeCsv(p.origin_city),
      escapeCsv(p.destination_city),
      escapeCsv(p.is_minor ? 'SI' : 'NO'),
      escapeCsv(p.relationship || ''),
      escapeCsv(p.titular_name),
      escapeCsv(p.titular_phone),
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
