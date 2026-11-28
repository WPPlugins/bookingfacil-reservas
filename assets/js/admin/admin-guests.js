/**
 * CRM y Fichas de Clientes / Huéspedes.
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const bookingFacilFormatDate = window.bookingFacilFormatDate;
  const escapeHtml = window.bookingFacilEscapeHtml;

  // Elementos DOM
  const searchInput = document.getElementById('wp-booking-guests-search');
  const dateFromInput = document.getElementById('wp-booking-guests-date-from');
  const dateToInput = document.getElementById('wp-booking-guests-date-to');
  const clearBtn = document.getElementById('wp-booking-guests-clear-btn');
  const exportBtn = document.getElementById('wp-booking-guests-export-btn');
  const tableBody = document.getElementById('wp-booking-guests-table-tbody');
  const paginationContainer = document.getElementById('wp-booking-guests-pagination');
  const detailPanel = document.getElementById('wp-booking-guests-detail-panel');
  const addGuestBtn = document.getElementById('wp-booking-guests-add-btn');

  // Elementos del Modal
  const guestModal = document.getElementById('wp-booking-guest-modal');
  const guestModalClose = document.getElementById('wp-booking-guest-modal-close');
  const guestForm = document.getElementById('wp-booking-guest-form');
  const guestFeedback = document.getElementById('wp-booking-guest-modal-feedback');
  const guestModalTitle = document.getElementById('wp-booking-guest-modal-title');
  const guestSubmitBtn = document.getElementById('wp-booking-guest-submit-btn');

  // Estado del Módulo
  let currentPage = 1;
  let currentSearch = '';
  let currentDateFrom = '';
  let currentDateTo = '';
  let selectedGuestId = null;
  let loadedGuests = [];

  // Cargar Huéspedes al inicio
  loadGuests(1);

  // Eventos de Búsqueda con Debounce
  let searchDebounceTimeout;
  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      clearTimeout(searchDebounceTimeout);
      searchDebounceTimeout = setTimeout(() => {
        currentSearch = e.target.value.trim();
        loadGuests(1);
      }, 400);
    });
  }
  if (dateFromInput) {
    dateFromInput.addEventListener('change', function (e) {
      currentDateFrom = e.target.value;
      loadGuests(1);
    });
  }
  if (dateToInput) {
    dateToInput.addEventListener('change', function (e) {
      currentDateTo = e.target.value;
      loadGuests(1);
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (searchInput) searchInput.value = '';
      if (dateFromInput) dateFromInput.value = '';
      if (dateToInput) dateToInput.value = '';
      currentSearch = '';
      currentDateFrom = '';
      currentDateTo = '';
      loadGuests(1);
    });
  }
  if (exportBtn) {
    exportBtn.addEventListener('click', function () {
      exportAllGuests();
    });
  }

  // Cargar Listado de Huéspedes
  function loadGuests(page = 1) {
    currentPage = page;
    if (tableBody) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="wbf-style-416e33cc">
                        Buscando huéspedes... <span class="wp-booking-admin-spinner wbf-style-7333d768"></span>
                    </td>
                </tr>
            `;
    }
    const queryParams = {
      page: currentPage,
      limit: 10,
      search: currentSearch,
      date_from: currentDateFrom,
      date_to: currentDateTo
    };
    bookingFacilAdminFetch('guests', 'GET', queryParams).then(data => {
      if (data.success && data.guests) {
        loadedGuests = data.guests;
        renderGuestsTable(data.guests);
        renderPagination(data.pagination);
      } else {
        renderEmptyTable(data.message || 'Error al obtener los huéspedes.');
      }
    }).catch(err => {
      renderEmptyTable('Error de conexión con el servidor SaaS.');
    });
  }
  function renderGuestsTable(guests) {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    if (guests.length === 0) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="wbf-style-fe69b506">
                        No se encontraron huéspedes registrados.
                    </td>
                </tr>
            `;
      return;
    }
    guests.forEach(g => {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      if (selectedGuestId == g.id) {
        tr.style.background = 'rgba(34, 113, 177, 0.08)';
      }
      const docStr = [g.documentType, g.documentNumber].filter(Boolean).join(' ') || '-';
      const phoneStr = g.phone || '-';
      const cleanPhone = g.phone ? String(g.phone).replace(/[^\d]/g, '') : '';
      const mailto = g.email ? `mailto:${encodeURIComponent(g.email)}` : '#';
      const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';
      tr.innerHTML = `
                <td class="wbf-style-58400512">${escapeHtml(g.name)}</td>
                <td><a href="${mailto}" title="Enviar email" class="wp-booking-guest-email-link wbf-style-8a3b180f" data-email="${escapeHtml(g.email || '')}">${escapeHtml(g.email || '')}</a></td>
                <td>${escapeHtml(phoneStr)}</td>
                <td>${escapeHtml(docStr)}</td>
                <td class="wbf-style-cdd8ca06"><span class="wbf-style-302ff5ec">${g.bookings_count}</span></td>
                <td onclick="event.stopPropagation();" class="wbf-style-1c7cd41b">
                    <div class="wbf-style-6b815899">
                        <button type="button" class="button button-small wp-booking-guest-action-btn wbf-style-12e56f17" data-id="${g.id}" data-action="detail">
                            📄 Ficha
                        </button>
                        <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" title="Abrir WhatsApp" class="wp-booking-guests-link ${cleanPhone ? 'wp-booking-guests-whatsapp' : 'wp-booking-guests-link-disabled'}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="${cleanPhone ? '#25d366' : '#6b7280'}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.087.535 4.049 1.475 5.762L0 24l6.395-1.676A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.804 9.804 0 01-5.003-1.368l-.36-.214-3.712.973.991-3.617-.235-.373A9.797 9.797 0 012.182 12C2.182 6.59 6.59 2.182 12 2.182c5.41 0 9.818 4.408 9.818 9.818 0 5.41-4.408 9.818-9.818 9.818z"/></svg>
                        </a>
                        <a href="${mailto}" title="Enviar email" class="wp-booking-guests-link ${g.email ? 'wp-booking-guests-email' : 'wp-booking-guests-link-disabled'}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${g.email ? '#93c5fd' : '#6b7280'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="2,4 12,13 22,4"/></svg>
                        </a>
                    </div>
                </td>
            `;

      // Fila clickeable para abrir la ficha de detalles
      tr.addEventListener('click', () => {
        selectGuestRow(g.id);
      });
      tableBody.appendChild(tr);
    });

    // Vincular los eventos de los botones "Ficha"
    document.querySelectorAll('.wp-booking-guest-action-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        selectGuestRow(id);
      });
    });
  }
  function selectGuestRow(id) {
    selectedGuestId = id;
    loadGuestsTableHighlight();
    loadGuestDetails(id);
  }
  function loadGuestsTableHighlight() {
    if (!tableBody) return;
    const rows = tableBody.querySelectorAll('tr');
    loadedGuests.forEach((g, idx) => {
      if (rows[idx]) {
        if (g.id == selectedGuestId) {
          rows[idx].style.background = 'rgba(34, 113, 177, 0.08)';
        } else {
          rows[idx].style.background = '';
        }
      }
    });
  }
  function renderEmptyTable(message) {
    if (!tableBody) return;
    tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="wbf-style-f10ca45d">
                    ⚠️ ${message}
                </td>
            </tr>
        `;
  }

  // Renderizar Paginador
  function renderPagination(pag) {
    if (!paginationContainer || !pag) return;
    paginationContainer.innerHTML = '';
    if (pag.pages <= 1) return;
    const info = document.createElement('span');
    info.style.color = '#a1a1aa';
    info.textContent = `Mostrando página ${pag.page} de ${pag.pages} (${pag.total} huéspedes)`;
    paginationContainer.appendChild(info);
    const btnsGroup = document.createElement('div');
    btnsGroup.style.display = 'flex';
    btnsGroup.style.gap = '6px';

    // Botón Anterior
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'button';
    prevBtn.textContent = '◀';
    prevBtn.disabled = pag.page <= 1;
    prevBtn.addEventListener('click', () => {
      loadGuests(pag.page - 1);
    });
    btnsGroup.appendChild(prevBtn);

    // Botón Siguiente
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'button';
    nextBtn.textContent = '▶';
    nextBtn.disabled = pag.page >= pag.pages;
    nextBtn.addEventListener('click', () => {
      loadGuests(pag.page + 1);
    });
    btnsGroup.appendChild(nextBtn);
    paginationContainer.appendChild(btnsGroup);
  }

  // Cargar Detalle Lateral del Huésped
  function loadGuestDetails(id) {
    if (!detailPanel) return;
    detailPanel.innerHTML = `
            <div class="wp-booking-tab-content wbf-style-8551eddf">
                <span class="wp-booking-admin-spinner"></span>
                <p class="wbf-style-7ee8629f">Cargando ficha del cliente...</p>
            </div>
        `;
    bookingFacilAdminFetch(`guests/${id}`, 'GET').then(data => {
      if (data.success && data.guest) {
        renderGuestDetailsCard(data.guest, data.stats, data.bookings || [], data.camping_stays || []);
      } else {
        detailPanel.innerHTML = `<div class="wp-booking-admin-feedback error">Error cargando ficha: ${data.message}</div>`;
      }
    }).catch(err => {
      detailPanel.innerHTML = `<div class="wp-booking-admin-feedback error">Error al conectar con el servidor SaaS.</div>`;
    });
  }
  function renderGuestDetailsCard(guest, stats, bookings, campingStays = []) {
    if (!detailPanel) return;

    // Renderizado del historial de reservas
    let historyRows = '';
    if (bookings.length > 0) {
      bookings.forEach(b => {
        const checkinStr = bookingFacilFormatDate(b.checkin);
        const checkoutStr = bookingFacilFormatDate(b.checkout);
        const totalStr = '$' + Number(b.totalPrice).toLocaleString('es-AR', {
          maximumFractionDigits: 0
        });
        let statusColor = '#a1a1aa';
        let statusLabel = 'Pendiente';
        if (b.status === 'confirmed') {
          statusColor = '#4ade80';
          statusLabel = 'Confirmada';
        } else if (b.status === 'cancelled') {
          statusColor = '#f87171';
          statusLabel = 'Cancelada';
        } else if (b.status === 'blocked') {
          statusColor = '#fb923c';
          statusLabel = 'Bloqueo';
        }
        historyRows += `
                    <tr class="wbf-style-62b75090">
                        <td class="wbf-style-04595134">${escapeHtml(b.unit ? b.unit.name : 'Cabaña')}</td>
                        <td class="wbf-style-881f2ed2">${checkinStr} a ${checkoutStr}</td>
                        <td class="wbf-style-5ed972aa">${totalStr}</td>
                        <td class="wbf-style-21b51e81"><span class="wp-booking-guest-status wp-booking-status-${b.status || 'pending'}">${statusLabel}</span></td>
                    </tr>
                `;
      });
    }
    // Estadías de camping / parcelas
    campingStays.forEach(c => {
      const label = `⛺ Parcela ${c.parcel_number}${c.sector ? ' (' + c.sector + ')' : ''}`;
      const totalStr = '$' + Number(c.paid_amount || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 });
      const statusLabel = c.is_settled ? 'Finalizada' : (Number(c.balance_due) > 0 ? 'Con saldo' : 'En predio');
      const statusClass = c.is_settled ? 'cancelled' : (Number(c.balance_due) > 0 ? 'pending_payment' : 'confirmed');
      historyRows += `
                    <tr class="wbf-style-62b75090">
                        <td class="wbf-style-04595134">${escapeHtml(label)}</td>
                        <td class="wbf-style-881f2ed2">${bookingFacilFormatDate(c.entry_date)} a ${bookingFacilFormatDate(c.exit_date)}</td>
                        <td class="wbf-style-5ed972aa">${totalStr}</td>
                        <td class="wbf-style-21b51e81"><span class="wp-booking-guest-status wp-booking-status-${statusClass}">${statusLabel}</span></td>
                    </tr>
                `;
    });
    if (!historyRows) {
      historyRows = '<tr><td colspan="4" class="wbf-style-79a08ee3">No tiene estadías registradas.</td></tr>';
    }
    detailPanel.innerHTML = `
            <div class="wp-booking-tab-content wbf-style-b518a390">
                <!-- Header de Acciones de la Ficha -->
                <div class="wbf-style-8fa31e4f">
                    <h3 class="wbf-style-63b44d21">👤 Ficha de Cliente</h3>
                    <div class="wbf-style-6cf25222">
                        <button type="button" class="button button-small wbf-style-db117290" id="wp-booking-guest-edit-action">✏️ Editar</button>
                        <button type="button" class="button button-small wbf-style-db117290" id="wp-booking-guest-export-action">📊 Exportar Excel</button>
                        <button type="button" class="button button-small wbf-style-0a810ace" id="wp-booking-guest-delete-action">❌ Borrar</button>
                    </div>
                </div>

                <!-- Datos de contacto -->
                <h2 class="wbf-style-6b5b5988">${escapeHtml(guest.name)}</h2>
                <p class="wbf-style-8ecfe317">📧 <a href="mailto:${encodeURIComponent(guest.email || '')}" class="wbf-style-8a3b180f">${escapeHtml(guest.email || '')}</a></p>
                <p class="wbf-style-74cc2592">📞 ${guest.phone ? `<a href="https://wa.me/${String(guest.phone).replace(/[^\d]/g, '')}" target="_blank" rel="noopener noreferrer" class="wbf-style-8a3b180f">${escapeHtml(guest.phone)}</a>` : escapeHtml('Sin teléfono')}</p>
                <div class="wbf-style-4afa978c">
                    <span class="wbf-style-d192ae5a">
                        🪪 ${escapeHtml(guest.documentType || 'DNI')}: ${escapeHtml(guest.documentNumber || 'Sin número')}
                    </span>
                </div>

                <!-- Métricas -->
                <div class="wbf-style-cc4bc18f">
                    <div class="wbf-style-895b8e70">
                        <span class="wbf-style-08bffce6">Estadías / Noches</span>
                        <strong class="wbf-style-e0117e65">${stats.completed_stays} / ${stats.total_nights}</strong>
                    </div>
                    <div class="wbf-style-5d3f2757">
                        <span class="wbf-style-39cd6cdd">Consumo Total</span>
                        <strong class="wbf-style-011bd1b0">$${Number(stats.total_spent).toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}</strong>
                    </div>
                </div>

                <!-- Notas y Preferencias -->
                <div class="wbf-style-32381ea9">
                    <h4 class="wbf-style-3b73cd79">Notas de Preferencia / Alertas</h4>
                    <div class="wbf-style-69bdcae3">
                        ${escapeHtml(guest.notes || 'No se han registrado notas internas para este cliente.')}
                    </div>
                </div>

                <!-- Historial de reservas -->
                <div class="wbf-style-102b7f89">
                    <h4 class="wbf-style-f522a0ca">Historial de Estadías</h4>
                    <div class="wbf-style-51266ced">
                        <table class="wbf-style-6011e75e">
                            <thead>
                                <tr class="wbf-style-db32cb95">
                                    <th class="wbf-style-e0e35471">Unidad</th>
                                    <th class="wbf-style-e0e35471">Fechas</th>
                                    <th class="wbf-style-5b13c86c">Monto</th>
                                    <th class="wbf-style-189fca0d">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${historyRows}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

    // Registrar listeners de click para editar, exportar y eliminar
    const editAct = document.getElementById('wp-booking-guest-edit-action');
    const exportAct = document.getElementById('wp-booking-guest-export-action');
    const deleteAct = document.getElementById('wp-booking-guest-delete-action');
    if (editAct) {
      editAct.addEventListener('click', () => {
        openGuestModal('edit', guest);
      });
    }
    if (exportAct) {
      exportAct.addEventListener('click', () => {
        exportGuestSheet(guest, stats, bookings, campingStays);
      });
    }
    if (deleteAct) {
      deleteAct.addEventListener('click', () => {
        if (confirm(`¿Estás seguro de que deseas eliminar permanentemente la ficha de ${guest.name}? Las reservas existentes serán desvinculadas pero no eliminadas.`)) {
          deleteGuest(guest.id);
        }
      });
    }
  }

  // Modal abrir/cerrar
  if (addGuestBtn) {
    addGuestBtn.addEventListener('click', () => {
      openGuestModal('create');
    });
  }
  if (guestModalClose) {
    guestModalClose.addEventListener('click', () => {
      if (guestModal) guestModal.style.display = 'none';
    });
  }
  window.addEventListener('click', e => {
    if (e.target === guestModal) {
      guestModal.style.display = 'none';
    }
  });
  function openGuestModal(mode, data = null) {
    if (!guestModal || !guestForm) return;

    // Limpiar
    guestForm.reset();
    if (guestFeedback) {
      guestFeedback.style.display = 'none';
      guestFeedback.className = 'wp-booking-admin-feedback';
    }
    if (mode === 'create') {
      if (guestModalTitle) guestModalTitle.textContent = 'Registrar Nuevo Huésped';
      if (guestSubmitBtn) guestSubmitBtn.textContent = '💾 Guardar Perfil de Huésped';
      document.getElementById('wp-booking-guest-id').value = '';
      document.getElementById('wp-booking-guest-email').disabled = false;
    } else if (mode === 'edit' && data) {
      if (guestModalTitle) guestModalTitle.textContent = 'Editar Perfil de Huésped';
      if (guestSubmitBtn) guestSubmitBtn.textContent = '💾 Actualizar Perfil';
      document.getElementById('wp-booking-guest-id').value = data.id;
      document.getElementById('wp-booking-guest-name').value = data.name;
      document.getElementById('wp-booking-guest-email').value = data.email || '';
      document.getElementById('wp-booking-guest-email').disabled = false; // Permitimos edición
      document.getElementById('wp-booking-guest-phone').value = data.phone || '';
      document.getElementById('wp-booking-guest-doc-type').value = data.documentType || 'DNI';
      document.getElementById('wp-booking-guest-doc-num').value = data.documentNumber || '';
      document.getElementById('wp-booking-guest-notes').value = data.notes || '';
    }
    guestModal.style.display = 'flex';
  }

  // Submit del Formulario
  if (guestForm) {
    guestForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const id = document.getElementById('wp-booking-guest-id').value;
      const name = document.getElementById('wp-booking-guest-name').value.trim();
      const email = document.getElementById('wp-booking-guest-email').value.trim();
      const phone = document.getElementById('wp-booking-guest-phone').value.trim();
      const documentType = document.getElementById('wp-booking-guest-doc-type').value;
      const documentNumber = document.getElementById('wp-booking-guest-doc-num').value.trim();
      const notes = document.getElementById('wp-booking-guest-notes').value.trim();
      if (guestFeedback) {
        guestFeedback.className = 'wp-booking-admin-feedback';
        guestFeedback.style.display = 'block';
        guestFeedback.innerHTML = 'Procesando datos... <span class="wp-booking-admin-spinner"></span>';
      }
      if (!email && !documentNumber) {
        if (guestFeedback) {
          guestFeedback.className = 'wp-booking-admin-feedback error';
          guestFeedback.textContent = 'Ingresá al menos el correo electrónico o el número de documento.';
        }
        return;
      }
      const isEdit = !!id;
      const method = isEdit ? 'PUT' : 'POST';
      const endpoint = isEdit ? `guests/${id}` : 'guests';
      // El proxy de WordPress pisa el campo `email` con el correo del propietario, por eso el email del huésped viaja como `guest_email`
      const payload = {
        name,
        email,
        guest_email: email,
        phone: phone || null,
        documentType: documentType || null,
        documentNumber: documentNumber || null,
        notes: notes || null
      };
      bookingFacilAdminFetch(endpoint, method, payload).then(data => {
        if (data.success) {
          if (guestFeedback) {
            guestFeedback.className = 'wp-booking-admin-feedback success';
            guestFeedback.textContent = isEdit ? '¡Perfil actualizado con éxito!' : '¡Huésped registrado con éxito!';
          }
          setTimeout(() => {
            if (guestModal) guestModal.style.display = 'none';
            loadGuests(currentPage);
            if (isEdit && selectedGuestId == id) {
              loadGuestDetails(id);
            }
          }, 1000);
        } else {
          if (guestFeedback) {
            guestFeedback.className = 'wp-booking-admin-feedback error';
            guestFeedback.textContent = data.message || 'Error en la petición.';
          }
        }
      }).catch(err => {
        if (guestFeedback) {
          guestFeedback.className = 'wp-booking-admin-feedback error';
          guestFeedback.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }

  // Borrar Huésped
  function deleteGuest(id) {
    bookingFacilAdminFetch(`guests/${id}`, 'DELETE').then(data => {
      if (data.success) {
        // Reset details panel
        if (detailPanel) {
          detailPanel.innerHTML = `
                            <div class="wp-booking-tab-content wbf-style-961cf0e7">
                                <span class="wbf-style-67e4068e">👤</span>
                                <p class="wbf-style-11fd2675">Ficha Técnica del Cliente</p>
                                <p class="wbf-style-7f3bae9b">Selecciona un huésped de la lista de la izquierda para ver su historial, estadísticas de noches, consumos acumulados y notas de preferencia.</p>
                            </div>
                        `;
        }
        selectedGuestId = null;
        loadGuests(1);
      } else {
        alert('Error al borrar: ' + data.message);
      }
    }).catch(err => {
      alert('Error de conexión al intentar borrar.');
    });
  }

  // === Exportaciones a Excel ===
  function getXlsx() {
    return window.XLSX;
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 100);
  }
  function exportWorkbook(workbook, filename) {
    const XLSX = getXlsx();
    if (XLSX) {
      const data = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array'
      });
      const blob = new Blob([data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      downloadBlob(blob, filename);
    } else {
      alert('No se pudo cargar la librería de exportación a Excel. Revisa tu conexión.');
    }
  }
  function exportAllGuests() {
    exportBtn.disabled = true;
    exportBtn.textContent = 'Exportando...';
    bookingFacilAdminFetch('guests', 'GET', {
      export: 1,
      search: currentSearch,
      date_from: currentDateFrom,
      date_to: currentDateTo
    }).then(data => {
      exportBtn.disabled = false;
      exportBtn.textContent = 'Exportar a Excel';
      if (!data.success || !data.guests) {
        alert('Error al exportar: ' + (data.message || 'Respuesta inválida'));
        return;
      }
      const XLSX = getXlsx();
      if (!XLSX) {
        alert('No se pudo cargar la librería de exportación a Excel. Revisa tu conexión.');
        return;
      }
      const rows = [['Nombre', 'Email', 'Teléfono', 'Tipo Documento', 'Número Documento', 'Estadías', 'Notas']];
      data.guests.forEach(g => {
        rows.push([g.name || '', g.email || '', g.phone || '', g.documentType || '', g.documentNumber || '', g.bookings_count || 0, g.notes || '']);
      });
      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Huéspedes');
      exportWorkbook(workbook, `huéspedes-${new Date().toISOString().split('T')[0]}.xlsx`);
    }).catch(err => {
      exportBtn.disabled = false;
      exportBtn.textContent = 'Exportar a Excel';
      alert('Error de conexión al exportar: ' + err.message);
    });
  }
  function exportGuestSheet(guest, stats, bookings, campingStays = []) {
    const XLSX = getXlsx();
    if (!XLSX) {
      alert('No se pudo cargar la librería de exportación a Excel. Revisa tu conexión.');
      return;
    }
    const workbook = XLSX.utils.book_new();

    // Hoja: Datos del cliente
    const datosRows = [['Campo', 'Valor'], ['Nombre', guest.name || ''], ['Email', guest.email || ''], ['Teléfono', guest.phone || ''], ['Documento', `${guest.documentType || ''} ${guest.documentNumber || ''}`.trim()], ['Estadías completadas', stats.completed_stays || 0], ['Noches totales', stats.total_nights || 0], ['Consumo total', stats.total_spent || 0], ['Notas', guest.notes || '']];
    const datosSheet = XLSX.utils.aoa_to_sheet(datosRows);
    XLSX.utils.book_append_sheet(workbook, datosSheet, 'Datos');

    // Hoja: Estadías
    const estadiasRows = [['Reserva ID', 'Unidad', 'Check-in', 'Check-out', 'Estado', 'Noches', 'Monto Estadía']];
    bookings.forEach(b => {
      const checkin = new Date(b.checkin);
      const checkout = new Date(b.checkout);
      const noches = Math.ceil(Math.abs(checkout - checkin) / (1000 * 60 * 60 * 24));
      estadiasRows.push([b.id, b.unit ? b.unit.name : 'Cabaña', b.checkin, b.checkout, b.status, noches || 0, Number(b.totalPrice) || 0]);
    });
    campingStays.forEach(c => {
      estadiasRows.push([`Camping #${c.id}`, `Parcela ${c.parcel_number}${c.sector ? ' (' + c.sector + ')' : ''}`, c.entry_date, c.exit_date, c.is_settled ? 'finalizada' : 'en predio', c.nights || 0, Number(c.paid_amount) || 0]);
    });
    const estadiasSheet = XLSX.utils.aoa_to_sheet(estadiasRows);
    XLSX.utils.book_append_sheet(workbook, estadiasSheet, 'Estadías');

    // Hoja: Consumos extras
    const consumosRows = [['Reserva ID', 'Fecha', 'Concepto', 'Precio Unitario', 'Cantidad', 'Total']];
    bookings.forEach(b => {
      if (b.extraCharges && b.extraCharges.length > 0) {
        b.extraCharges.forEach(c => {
          consumosRows.push([b.id, c.date_added || c.dateAdded, c.concept, Number(c.price) || 0, Number(c.quantity) || 0, Number(c.amount) || 0]);
        });
      }
    });
    if (consumosRows.length === 1) {
      consumosRows.push(['No hay consumos extras registrados', '', '', '', '', '']);
    }
    const consumosSheet = XLSX.utils.aoa_to_sheet(consumosRows);
    XLSX.utils.book_append_sheet(workbook, consumosSheet, 'Consumos');

    // Hoja: Pagos
    const pagosRows = [['Reserva ID', 'Fecha', 'Método', 'Monto', 'Referencia', 'Notas']];
    bookings.forEach(b => {
      if (b.payments && b.payments.length > 0) {
        b.payments.forEach(p => {
          pagosRows.push([b.id, p.payment_date || p.paymentDate, p.payment_method || p.paymentMethod, Number(p.amount) || 0, p.reference_number || p.referenceNumber || '', p.notes || '']);
        });
      }
    });
    if (pagosRows.length === 1) {
      pagosRows.push(['No hay pagos registrados', '', '', '', '', '']);
    }
    const pagosSheet = XLSX.utils.aoa_to_sheet(pagosRows);
    XLSX.utils.book_append_sheet(workbook, pagosSheet, 'Pagos');
    const safeName = String(guest.name || 'cliente').replace(/[^a-zA-Z0-9\-_]/g, ' ');
    exportWorkbook(workbook, `ficha-${safeName}-${new Date().toISOString().split('T')[0]}.xlsx`);
  }
});