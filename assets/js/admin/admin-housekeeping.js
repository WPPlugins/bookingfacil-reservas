(function ($) {
  'use strict';

  $(document).ready(function () {
    // Verificar que estemos en la pantalla de housekeeping
    if ($('#wp-booking-hk-grid-container').length === 0) {
      return;
    }
    const bookingFacilAdminFetch = window.bookingFacilAdminFetch;

    // Elementos de la interfaz
    const searchInput = document.getElementById('wp-booking-hk-search');
    const propertyFilter = document.getElementById('wp-booking-hk-property-filter');
    const statusFilter = document.getElementById('wp-booking-hk-status-filter');
    const loadingDiv = document.getElementById('wp-booking-hk-loading');
    const gridContainer = document.getElementById('wp-booking-hk-grid-container');
    const reloadBtn = document.getElementById('wp-booking-hk-reload-btn');

    // Modal
    const modal = document.getElementById('wp-booking-hk-modal');
    const modalClose = document.getElementById('wp-booking-hk-modal-close');
    const form = document.getElementById('wp-booking-hk-form');
    const feedback = document.getElementById('wp-booking-hk-modal-feedback');

    // Datos en caché
    let allHousekeeping = [];
    let currentFilteredList = [];
    let searchTimeout = null;

    // Cargar Propiedades en el Filtro e Inicializar
    function init() {
      // 1. Obtener propiedades para llenar el selector
      bookingFacilAdminFetch('properties', 'GET').then(data => {
        if (data.success && data.properties) {
          data.properties.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = `🏢 ${p.name}`;
            propertyFilter.appendChild(opt);
          });
        }
        // 2. Cargar listado de housekeeping
        loadHousekeeping();
      }).catch(err => {
        loadHousekeeping(); // Intentar cargar housekeeping de todos modos
      });
    }

    // Cargar listado de Housekeeping
    function loadHousekeeping() {
      loadingDiv.style.display = 'block';
      gridContainer.style.display = 'none';
      const queryParams = {};
      if (propertyFilter.value) queryParams.property_id = propertyFilter.value;
      if (statusFilter.value) queryParams.status = statusFilter.value;
      bookingFacilAdminFetch('housekeeping', 'GET', queryParams).then(data => {
        loadingDiv.style.display = 'none';
        gridContainer.style.display = 'block';
        if (data.success && data.housekeeping) {
          allHousekeeping = data.housekeeping;
          renderHousekeeping(allHousekeeping);
        } else {
          gridContainer.innerHTML = `<div class="wbf-style-d63382f5">⚠️ Error al obtener los estados de limpieza.</div>`;
        }
      }).catch(err => {
        loadingDiv.style.display = 'none';
        gridContainer.style.display = 'block';
        gridContainer.innerHTML = `<div class="wbf-style-d63382f5">⚠️ Error de conexión al servidor: ${err.message}</div>`;
      });
    }

    // Filtrado en vivo por texto buscador
    function filterLocal() {
      const term = searchInput.value.toLowerCase().trim();
      if (!term) {
        renderHousekeeping(allHousekeeping);
        return;
      }
      const filtered = allHousekeeping.filter(hk => {
        const nameMatch = hk.unitName.toLowerCase().includes(term);
        const typeMatch = (hk.unit?.name || '').toLowerCase().includes(term);
        const propertyMatch = (hk.property?.name || '').toLowerCase().includes(term);
        const notesMatch = (hk.notes || '').toLowerCase().includes(term);
        const cleanerMatch = (hk.cleanerName || '').toLowerCase().includes(term);
        return nameMatch || typeMatch || propertyMatch || notesMatch || cleanerMatch;
      });
      renderHousekeeping(filtered);
    }

    // Escuchar eventos de filtros
    propertyFilter.addEventListener('change', loadHousekeeping);
    statusFilter.addEventListener('change', loadHousekeeping);
    reloadBtn.addEventListener('click', loadHousekeeping);

    // Exportación de tareas a PDF mediante Ventana de Impresión optimizada
    const pdfBtn = document.getElementById('wp-booking-hk-pdf-btn');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', function () {
        if (currentFilteredList.length === 0) {
          alert('No hay tareas para exportar.');
          return;
        }
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
          alert('El navegador bloqueó la ventana emergente. Por favor, habilita las ventanas emergentes en este sitio para descargar el PDF.');
          return;
        }
        const cfg = window.bookingFacilConfig || {};
        const propertyConfig = cfg.property_config || {};
        const propertyName = propertyConfig.name || 'Booking Fácil';
        const propertyAddress = [propertyConfig.address, propertyConfig.city, propertyConfig.state].filter(Boolean).join(' - ');
        const propertyPhone = propertyConfig.phone || '';
        const propertyEmail = propertyConfig.email || '';
        const propertyImage = propertyConfig.image || '';
        const today = new Date();
        const todayStr = today.toLocaleDateString() + ' ' + today.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        });
        let tableRowsHtml = '';
        currentFilteredList.forEach(hk => {
          let statusLabel = '';
          switch (hk.status) {
            case 'clean':
              statusLabel = '🟢 Limpia';
              break;
            case 'dirty':
              statusLabel = '🔴 Sucia';
              break;
            case 'cleaning':
              statusLabel = '🟡 En Limpieza';
              break;
            case 'maintenance':
              statusLabel = '🛠️ Mantenimiento';
              break;
          }
          tableRowsHtml += `
                        <tr>
                            <td>${hk.property?.name || '-'}</td>
                            <td>${hk.unit?.name || '-'}</td>
                            <td><strong>${hk.unitName}</strong></td>
                            <td class="status-cell">${statusLabel}</td>
                            <td>${hk.cleanerName || '<span class="empty-val">—</span>'}</td>
                            <td class="notes-cell">${hk.notes || '<span class="empty-val">—</span>'}</td>
                            <td class="signature-cell"></td>
                        </tr>
                    `;
        });
        const html = `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta charset="utf-8">
                        <title>Parte de Limpieza - Booking Fácil</title>
                        <style>
                            body {
                                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                                color: #1a1a1a;
                                padding: 20px;
                                margin: 0;
                            }
                            header {
                                display: flex;
                                justify-content: space-between;
                                align-items: flex-start;
                                border-bottom: 2px solid #e1e1e8;
                                padding-bottom: 15px;
                                margin-bottom: 25px;
                                gap: 15px;
                            }
                            .property-info {
                                display: flex;
                                align-items: center;
                                gap: 12px;
                                flex: 1;
                            }
                            .property-info img {
                                max-width: 60px;
                                max-height: 60px;
                                border-radius: 6px;
                                object-fit: cover;
                                border: 1px solid #e1e1e8;
                            }
                            .property-info h1 {
                                font-size: 20px;
                                font-weight: 700;
                                margin: 0 0 4px 0;
                                color: #111;
                                line-height: 1.2;
                            }
                            .property-info .subtitle {
                                font-size: 13px;
                                color: #555;
                                margin: 0 0 3px 0;
                            }
                            .property-info .contact {
                                font-size: 11px;
                                color: #777;
                                margin: 0;
                            }
                            .date {
                                font-size: 13px;
                                color: #666;
                                text-align: right;
                                white-space: nowrap;
                                margin-top: 4px;
                            }
                            table {
                                width: 100%;
                                border-collapse: collapse;
                                margin-top: 10px;
                                page-break-inside: auto;
                            }
                            tr {
                                page-break-inside: avoid;
                                page-break-after: auto;
                            }
                            th, td {
                                border: 1px solid #ccd0d4;
                                padding: 10px 8px;
                                font-size: 12px;
                                text-align: left;
                            }
                            th {
                                background-color: #f6f7f7;
                                font-weight: 600;
                            }
                            .status-cell {
                                white-space: nowrap;
                            }
                            .empty-val {
                                color: #bbb;
                            }
                            .notes-cell {
                                max-width: 250px;
                                word-break: break-word;
                            }
                            .signature-cell {
                                width: 120px;
                            }
                            @media print {
                                body {
                                    padding: 0;
                                }
                                header {
                                    border-bottom: 1px solid #111;
                                }
                                th {
                                    background-color: #eaeaea !important;
                                    -webkit-print-color-adjust: exact;
                                    print-color-adjust: exact;
                                }
                            }
                        </style>
                    </head>
                    <body>
                        <header>
                            <div class="property-info">
                                ${propertyImage ? `<img src="${propertyImage}" alt="${propertyName}">` : ''}
                                <div>
                                    <h1>${propertyName}</h1>
                                    <p class="subtitle">🧹 Parte Diario de Limpieza y Housekeeping</p>
                                    ${propertyAddress ? `<p class="contact">📍 ${propertyAddress}</p>` : ''}
                                    ${propertyPhone || propertyEmail ? `<p class="contact">${propertyPhone ? '📞 ' + propertyPhone : ''}${propertyPhone && propertyEmail ? ' | ' : ''}${propertyEmail ? '✉️ ' + propertyEmail : ''}</p>` : ''}
                                </div>
                            </div>
                            <div class="date">
                                <strong>Fecha de Emisión:</strong><br>${todayStr}
                            </div>
                        </header>

                        <table>
                            <thead>
                                <tr>
                                    <th>Propiedad</th>
                                    <th>Categoría</th>
                                    <th>Unidad</th>
                                    <th>Estado</th>
                                    <th>Mucama Asignada</th>
                                    <th>Notas / Novedades</th>
                                    <th>Firma Conforme</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRowsHtml}
                            </tbody>
                        </table>

                        <footer class="wbf-style-4bd1ce56">
                            Reporte oficial de housekeeping. Las tareas completadas deben registrarse en el sistema al finalizar la jornada.
                        </footer>

                    </body>
                    </html>
                `;
        printWindow.onload = function () {
          printWindow.print();
          setTimeout(function () {
            printWindow.close();
          }, 500);
        };
        printWindow.document.write(html);
        printWindow.document.close();
      });
    }
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(filterLocal, 300);
    });

    // Renderizar la grilla de Housekeeping
    function renderHousekeeping(list) {
      currentFilteredList = list;
      gridContainer.innerHTML = '';
      if (list.length === 0) {
        gridContainer.innerHTML = `
                    <div class="wbf-style-f488c23d">
                        <span class="wbf-style-bfed7092">🧹</span>
                        <p class="wbf-style-c5473f66">No se encontraron unidades físicas</p>
                        <p class="wbf-style-7d8c3176">Define nombres de unidades en "Unidades Habitacionales" para verlas aquí reflejadas, o cambia los filtros de búsqueda.</p>
                    </div>
                `;
        return;
      }

      // Agrupar por Propiedad y Alojamiento
      const groups = {};
      list.forEach(hk => {
        const propName = hk.property?.name || 'Propiedad Desconocida';
        const unitTypeName = hk.unit?.name || 'Alojamiento';
        const propKey = `prop_${hk.propertyId}`;
        const typeKey = `type_${hk.accommodationUnitId}`;
        if (!groups[propKey]) {
          groups[propKey] = {
            name: propName,
            types: {}
          };
        }
        if (!groups[propKey].types[typeKey]) {
          groups[propKey].types[typeKey] = {
            name: unitTypeName,
            items: []
          };
        }
        groups[propKey].types[typeKey].items.push(hk);
      });

      // Renderizar Grupos
      for (const propId in groups) {
        const prop = groups[propId];
        const propSection = document.createElement('div');
        propSection.style.marginBottom = '35px';
        const propTitle = document.createElement('h2');
        propTitle.style.fontSize = '18px';
        propTitle.style.fontWeight = '700';
        propTitle.style.color = '#ffffff';
        propTitle.style.borderBottom = '1px solid rgba(255,255,255,0.1)';
        propTitle.style.paddingBottom = '8px';
        propTitle.style.marginBottom = '20px';
        propTitle.textContent = `🏢 ${prop.name}`;
        propSection.appendChild(propTitle);
        for (const typeId in prop.types) {
          const type = prop.types[typeId];
          const typeSubtitle = document.createElement('h3');
          typeSubtitle.style.fontSize = '14px';
          typeSubtitle.style.fontWeight = '600';
          typeSubtitle.style.color = '#00b4b9';
          typeSubtitle.style.marginBottom = '12px';
          typeSubtitle.textContent = `🚪 Categoria: ${type.name}`;
          propSection.appendChild(typeSubtitle);
          const grid = document.createElement('div');
          grid.style.display = 'grid';
          grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(260px, 1fr))';
          grid.style.gap = '15px';
          grid.style.marginBottom = '25px';
          type.items.forEach(hk => {
            const card = document.createElement('div');
            card.className = 'wp-booking-tab-content';
            card.style.padding = '16px';
            card.style.borderRadius = '8px';
            card.style.border = '1px solid rgba(255,255,255,0.08)';
            card.style.background = 'rgba(255,255,255,0.01)';
            card.style.display = 'flex';
            card.style.flexDirection = 'column';
            card.style.justifyContent = 'space-between';
            card.style.minHeight = '150px';

            // Badge de color del estado
            let badgeColor = '';
            let badgeBg = '';
            let statusText = '';
            let isCleaning = false;
            switch (hk.status) {
              case 'clean':
                badgeColor = '#052e16';
                badgeBg = '#4ade80';
                statusText = 'Limpia';
                break;
              case 'dirty':
                badgeColor = '#450a0a';
                badgeBg = '#f87171';
                statusText = 'Sucia';
                break;
              case 'cleaning':
                badgeColor = '#451a03';
                badgeBg = '#fbbf24';
                statusText = 'En Limpieza';
                isCleaning = true;
                break;
              case 'maintenance':
                badgeColor = '#0f172a';
                badgeBg = '#94a3b8';
                statusText = 'Mantenimiento';
                break;
            }

            // Cabecera de la tarjeta: Nombre + Badge
            const header = document.createElement('div');
            header.style.display = 'flex';
            header.style.justifyContent = 'space-between';
            header.style.alignItems = 'center';
            header.style.marginBottom = '12px';
            const title = document.createElement('strong');
            title.style.fontSize = '15px';
            title.style.color = '#fff';
            title.textContent = hk.unitName;
            header.appendChild(title);
            const badge = document.createElement('span');
            badge.style.padding = '3px 8px';
            badge.style.fontSize = '10px';
            badge.style.fontWeight = '700';
            badge.style.borderRadius = '4px';
            badge.style.textTransform = 'uppercase';
            badge.style.color = badgeColor;
            badge.style.backgroundColor = badgeBg;
            badge.style.display = 'inline-flex';
            badge.style.alignItems = 'center';
            badge.style.gap = '4px';
            if (isCleaning) {
              badge.innerHTML = `<span class="wp-booking-admin-spinner wbf-style-61f25b5b"></span> ${statusText}`;
            } else {
              badge.textContent = statusText;
            }
            header.appendChild(badge);
            card.appendChild(header);

            // Cuerpo: Notas y personal
            const body = document.createElement('div');
            body.style.fontSize = '12px';
            body.style.color = '#a1a1aa';
            body.style.lineHeight = '1.4';
            body.style.marginBottom = '15px';
            let detailText = '';
            if (hk.cleanerName) {
              detailText += `<p class="wbf-style-e5e1d024">👤 <strong>Personal:</strong> ${hk.cleanerName}</p>`;
            }
            if (hk.lastCleanedAt && hk.status === 'clean') {
              const date = new Date(hk.lastCleanedAt);
              detailText += `<p class="wbf-style-dee8b285">⏰ <strong>Limpia desde:</strong> ${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              })}</p>`;
            }
            if (hk.notes) {
              detailText += `<p class="wbf-style-4f44d22b">⚠️ <strong>Nota:</strong> ${hk.notes}</p>`;
            }
            if (!detailText) {
              detailText = '<p class="wbf-style-63fe32af">Sin incidencias registradas</p>';
            }
            body.innerHTML = detailText;
            card.appendChild(body);

            // Pie: Botones de Acción Rápida
            const footer = document.createElement('div');
            footer.style.display = 'flex';
            footer.style.flexWrap = 'wrap';
            footer.style.gap = '6px';
            footer.style.marginTop = 'auto';
            footer.style.width = '100%';

            // Botones contextuales rápidos
            if (hk.status === 'dirty') {
              const cleanQuickBtn = document.createElement('button');
              cleanQuickBtn.type = 'button';
              cleanQuickBtn.className = 'button button-primary';
              cleanQuickBtn.style.padding = '5px 10px';
              cleanQuickBtn.style.fontSize = '11px';
              cleanQuickBtn.style.flex = '1 1 auto';
              cleanQuickBtn.style.minWidth = '0';
              cleanQuickBtn.style.overflow = 'hidden';
              cleanQuickBtn.style.textOverflow = 'ellipsis';
              cleanQuickBtn.style.whiteSpace = 'nowrap';
              cleanQuickBtn.innerHTML = '🧹 Iniciar Limpieza';
              cleanQuickBtn.addEventListener('click', () => {
                updateQuickStatus(hk.accommodationUnitId, hk.unitName, 'cleaning');
              });
              footer.appendChild(cleanQuickBtn);
            } else if (hk.status === 'cleaning') {
              const finishQuickBtn = document.createElement('button');
              finishQuickBtn.type = 'button';
              finishQuickBtn.className = 'button button-primary';
              finishQuickBtn.style.padding = '5px 10px';
              finishQuickBtn.style.fontSize = '11px';
              finishQuickBtn.style.flex = '1 1 auto';
              finishQuickBtn.style.minWidth = '0';
              finishQuickBtn.style.overflow = 'hidden';
              finishQuickBtn.style.textOverflow = 'ellipsis';
              finishQuickBtn.style.whiteSpace = 'nowrap';
              finishQuickBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%) !important';
              finishQuickBtn.innerHTML = '🟢 Completar';
              finishQuickBtn.addEventListener('click', () => {
                updateQuickStatus(hk.accommodationUnitId, hk.unitName, 'clean');
              });
              footer.appendChild(finishQuickBtn);
            }

            // Botón de Actualización Detallada (modal)
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'button';
            editBtn.style.padding = '5px 10px';
            editBtn.style.fontSize = '11px';
            editBtn.style.color = '#a1a1aa';
            editBtn.style.flex = '1 1 auto';
            editBtn.style.minWidth = '0';
            editBtn.style.overflow = 'hidden';
            editBtn.style.textOverflow = 'ellipsis';
            editBtn.style.whiteSpace = 'nowrap';
            editBtn.textContent = '⚙️ Reportar / Notas';
            editBtn.addEventListener('click', () => {
              openModal(hk);
            });
            footer.appendChild(editBtn);
            card.appendChild(footer);
            grid.appendChild(card);
          });
          propSection.appendChild(grid);
        }
        gridContainer.appendChild(propSection);
      }
    }

    // Actualización Rápida (1 click de botones rápidos)
    function updateQuickStatus(accommodationUnitId, unitName, newStatus) {
      const payload = {
        accommodation_unit_id: accommodationUnitId,
        unit_name: unitName,
        status: newStatus
      };
      bookingFacilAdminFetch('housekeeping', 'PUT', payload).then(data => {
        if (data.success) {
          loadHousekeeping();
        } else {
          alert(data.message || 'Error al cambiar estado.');
        }
      }).catch(err => {
        alert('Error de conexión: ' + err.message);
      });
    }

    // Abrir Modal de Reporte
    function openModal(hk) {
      if (!modal || !form) return;
      form.reset();
      if (feedback) {
        feedback.style.display = 'none';
      }
      document.getElementById('wp-booking-hk-unit-id').value = hk.accommodationUnitId;
      document.getElementById('wp-booking-hk-unit-name').value = hk.unitName;
      document.getElementById('wp-booking-hk-lbl-type').textContent = hk.unit?.name || '-';
      document.getElementById('wp-booking-hk-lbl-name').textContent = hk.unitName;
      document.getElementById('wp-booking-hk-status').value = hk.status;
      document.getElementById('wp-booking-hk-cleaner').value = hk.cleanerName || '';
      document.getElementById('wp-booking-hk-notes').value = hk.notes || '';
      modal.style.display = 'flex';
    }

    // Cerrar Modal
    if (modalClose) {
      modalClose.addEventListener('click', () => {
        modal.style.display = 'none';
      });
    }
    window.addEventListener('click', e => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });

    // Submit del Formulario del Modal
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const accommodationUnitId = Number(document.getElementById('wp-booking-hk-unit-id').value);
        const unitName = document.getElementById('wp-booking-hk-unit-name').value;
        const status = document.getElementById('wp-booking-hk-status').value;
        const cleanerName = document.getElementById('wp-booking-hk-cleaner').value.trim();
        const notes = document.getElementById('wp-booking-hk-notes').value.trim();
        if (feedback) {
          feedback.className = 'wp-booking-admin-feedback';
          feedback.style.display = 'block';
          feedback.innerHTML = 'Guardando cambios... <span class="wp-booking-admin-spinner"></span>';
        }
        const payload = {
          accommodation_unit_id: accommodationUnitId,
          unit_name: unitName,
          status: status,
          cleaner_name: cleanerName || null,
          notes: notes || null
        };
        bookingFacilAdminFetch('housekeeping', 'PUT', payload).then(data => {
          if (data.success) {
            if (feedback) {
              feedback.className = 'wp-booking-admin-feedback success';
              feedback.textContent = '¡Estado operativo guardado correctamente!';
            }
            setTimeout(() => {
              modal.style.display = 'none';
              loadHousekeeping();
            }, 1000);
          } else {
            if (feedback) {
              feedback.className = 'wp-booking-admin-feedback error';
              feedback.textContent = data.message || 'Error al guardar los datos.';
            }
          }
        }).catch(err => {
          if (feedback) {
            feedback.className = 'wp-booking-admin-feedback error';
            feedback.textContent = 'Error de conexión: ' + err.message;
          }
        });
      });
    }

    // Iniciar
    init();
  });
})(jQuery);