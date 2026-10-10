/**
 * Script de Administración: Módulo Camping, Parcelas y Dormis
 * Booking Fácil
 */

document.addEventListener('DOMContentLoaded', function () {
    const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
    const escapeHtml = window.bookingFacilEscapeHtml || function(str) { return str || ''; };

    // Elementos DOM principales
    const tableBody = document.getElementById('wp-booking-camping-table-body');
    const paginationContainer = document.getElementById('wp-booking-camping-pagination');
    const searchInput = document.getElementById('wp-booking-camping-search');
    const searchClearBtn = document.getElementById('wp-booking-camping-search-clear');
    const refreshBtn = document.getElementById('wp-booking-camping-btn-refresh');
    const addStayBtn = document.getElementById('wp-booking-camping-btn-add');
    const reportBtn = document.getElementById('wp-booking-camping-btn-report');
    const filterTabs = document.querySelectorAll('.wp-booking-tab-btn');

    // KPI elements
    const kpiActiveCount = document.getElementById('wp-booking-kpi-active-count');
    const kpiDebtCount = document.getElementById('wp-booking-kpi-debt-count');
    const kpiTotalDebt = document.getElementById('wp-booking-kpi-total-debt');
    const kpiTodayCollected = document.getElementById('wp-booking-kpi-today-collected');

    // Modal 1: Alta / Edición
    const stayModal = document.getElementById('wp-booking-camping-stay-modal');
    const stayModalClose = document.getElementById('wp-booking-camping-modal-close');
    const stayModalCancel = document.getElementById('wp-booking-cs-btn-cancel');
    const stayForm = document.getElementById('wp-booking-camping-stay-form');
    const stayModalTitle = document.getElementById('wp-booking-camping-modal-title');

    // Modal 2: Pago / Extensión
    const payModal = document.getElementById('wp-booking-camping-pay-modal');
    const payModalClose = document.getElementById('wp-booking-camping-pay-close');
    const payModalCancel = document.getElementById('wp-booking-pay-btn-cancel');
    const payForm = document.getElementById('wp-booking-camping-pay-form');
    const paySummary = document.getElementById('wp-booking-pay-summary');
    const payHistoryList = document.getElementById('wp-booking-pay-history-list');

    // Modal 3: Reporte de ingresos
    const reportModal = document.getElementById('wp-booking-camping-report-modal');
    const reportModalClose = document.getElementById('wp-booking-camping-report-close');
    const repBtnFilter = document.getElementById('wp-booking-rep-btn-filter');
    const repBtnPrint = document.getElementById('wp-booking-rep-btn-print');

    // Modal 4: Confirmación Finalizar / Reactivar
    const settleModal = document.getElementById('wp-booking-camping-settle-modal');
    const settleModalTitle = document.getElementById('wp-booking-settle-modal-title');
    const settleModalClose = document.getElementById('wp-booking-settle-modal-close');
    const settleBtnCancel = document.getElementById('wp-booking-settle-btn-cancel');
    const settleBtnConfirm = document.getElementById('wp-booking-settle-btn-confirm');
    const settleTargetInfo = document.getElementById('wp-booking-settle-target-info');
    const settleQuestion = document.getElementById('wp-booking-settle-question');
    const settleDesc = document.getElementById('wp-booking-settle-desc');
    const settleDebtAlert = document.getElementById('wp-booking-settle-debt-alert');
    const settleDebtMsg = document.getElementById('wp-booking-settle-debt-msg');
    const settleReversibility = document.getElementById('wp-booking-settle-reversibility');
    let pendingSettleStay = null;
    let pendingSettleWillSettle = false;

    // Estado local
    let currentStatus = 'active';
    let currentSearch = '';
    let currentPage = 1;
    let searchDebounce = null;
    let loadedStays = [];
    let currentPropertyId = (window.bookingFacilConfig && window.bookingFacilConfig.defaultPropertyId) || '';

    // Formateador de moneda
    function formatMoney(amount) {
        const num = Number(amount) || 0;
        return '$' + num.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }

    // 1. CARGA DE LISTADO DE PARCELAS
    function loadStays(page = 1) {
        currentPage = page;
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="wp-booking-camping-loading" style="text-align:center; padding: 30px;">
                        Cargando parcelas... <span class="wp-booking-admin-spinner"></span>
                    </td>
                </tr>
            `;
        }

        const queryParams = {
            page: currentPage,
            limit: 25,
            status: currentStatus,
            search: currentSearch,
            propertyId: currentPropertyId
        };

        bookingFacilAdminFetch('camping/stays', 'GET', queryParams)
            .then(data => {
                if (data && data.success) {
                    loadedStays = data.stays || [];
                    renderTable(loadedStays);
                    renderPagination(data.page, data.totalPages);
                    updateKpis(data.metrics);
                } else {
                    renderEmpty(data.message || 'Error al cargar los datos.');
                }
            })
            .catch(err => {
                console.error('[Camping] Error cargando parcelas:', err);
                renderEmpty('No se pudo conectar con el servidor.');
            });
    }

    // Actualizar KPIs de la cabecera
    function updateKpis(metrics) {
        if (!metrics) return;
        if (kpiActiveCount) kpiActiveCount.textContent = metrics.activeCount || 0;
        if (kpiDebtCount) kpiDebtCount.textContent = metrics.debtCount || 0;
        if (kpiTotalDebt) kpiTotalDebt.textContent = formatMoney(metrics.totalDebtAmount);
        if (kpiTodayCollected) kpiTodayCollected.textContent = formatMoney(metrics.totalCollectedToday);
    }

    // 2. RENDERIZADO DE LA TABLA ESTILO PLANILLA
    function renderTable(stays) {
        if (!tableBody) return;
        if (!stays || stays.length === 0) {
            renderEmpty('No se encontraron registros de parcelas con los filtros actuales.');
            return;
        }

        const today = new Date().toISOString().slice(0, 10);
        let html = '';

        stays.forEach(stay => {
            const isSettled = Boolean(stay.isSettled);
            const isDebt = Number(stay.balanceDue) > 0 || (stay.paidUntilDate < today && !isSettled);
            const rowClass = isSettled ? 'wp-row-settled' : (isDebt ? 'wp-row-debt' : 'wp-row-ok');

            // Badge de Parcela vs Dormis
            const isDormis = (stay.parcelNumber || '').toLowerCase().includes('dormi');
            const parcelBadgeClass = isDormis ? 'wp-badge-dormis' : 'wp-badge-parcela';

            // Badge de estado
            let statusBadge = '';
            if (isSettled) {
                statusBadge = '<span class="wp-badge-status wp-badge-status-settled">🏁 Finalizada</span>';
            } else if (isDebt) {
                statusBadge = '<span class="wp-badge-status wp-badge-status-debt">⚠️ Debe / Vencido</span>';
            } else {
                statusBadge = '<span class="wp-badge-status wp-badge-status-active">🟢 Al Día</span>';
            }

            // Teléfono / WhatsApp
            let phoneHtml = '-';
            if (stay.phone) {
                const cleanPhone = stay.phone.replace(/[^0-9]/g, '');
                phoneHtml = `<a href="https://wa.me/${cleanPhone}" target="_blank" class="wp-whatsapp-link" title="Contactar por WhatsApp">📱 ${escapeHtml(stay.phone)}</a>`;
            }

            // Matrícula
            let plateHtml = '-';
            if (stay.vehiclePlate) {
                plateHtml = `<span class="wp-badge-plate">${escapeHtml(stay.vehiclePlate)}</span>`;
                if (stay.vehicleBrand) {
                    plateHtml += ` <small style="color:#64748b;">(${escapeHtml(stay.vehicleBrand)})</small>`;
                }
            } else if (stay.vehicleBrand) {
                plateHtml = escapeHtml(stay.vehicleBrand);
            }

            // Procedencia
            const locationParts = [stay.residenceCity, stay.residenceProvince].filter(Boolean);
            const locationStr = locationParts.join(', ') || '-';

            // Personas
            const personasStr = `${stay.adultsCount || 1} May.` + (Number(stay.childrenCount) > 0 ? ` / ${stay.childrenCount} Men.` : '');

            // Fechas
            const isDateExpired = stay.paidUntilDate < today && !isSettled;
            const paidUntilColor = isDateExpired ? 'wp-text-danger' : 'wp-text-success';

            // Finanzas
            const total = Number(stay.totalAmount) || 0;
            const paid = Number(stay.paidAmount) || 0;
            const due = Number(stay.balanceDue) || 0;
            const duePillClass = due > 0 ? 'wp-balance-pill-debt' : 'wp-balance-pill-zero';

            html += `
                <tr class="${rowClass}" data-id="${stay.id}">
                    <td class="wbf-col-parcela">
                        <span class="${parcelBadgeClass}">${escapeHtml(stay.parcelNumber)}</span>
                        ${stay.sector ? `<div style="font-size:11px; color:#64748b; margin-top:2px;">📍 ${escapeHtml(stay.sector)}</div>` : ''}
                    </td>
                    <td class="wbf-col-estado">
                        ${statusBadge}
                    </td>
                    <td class="wbf-col-titular">
                        <span class="wp-guest-name wp-strike-text">${escapeHtml(stay.guestName)}</span>
                        <div class="wp-guest-meta">
                            <span>DNI: <strong>${escapeHtml(stay.documentNumber)}</strong></span>
                            <span>•</span>
                            ${phoneHtml}
                        </div>
                        <div style="font-size:11px; color:#94a3b8; margin-top:2px;">🏠 ${escapeHtml(locationStr)}</div>
                    </td>
                    <td class="wbf-col-vehiculo wp-strike-text">
                        ${plateHtml}
                    </td>
                    <td class="wbf-col-personas wp-strike-text">
                        👥 ${personasStr}
                    </td>
                    <td class="wbf-col-periodo wp-period-text wp-strike-text">
                        <div>Entrada: <strong>${stay.entryDate}</strong></div>
                        <div class="${paidUntilColor}">Pago hasta: <strong>${stay.paidUntilDate}</strong></div>
                        ${stay.discountNotes ? `<div style="font-size:11px; color:#854d0e;">🏷️ ${escapeHtml(stay.discountNotes)}</div>` : ''}
                    </td>
                    <td class="wbf-col-financiero wp-finance-block">
                        <div>Tarifa: <strong>${formatMoney(stay.dailyRate)}/día</strong></div>
                        <div>Pagado: <strong style="color:#16a34a;">${formatMoney(paid)}</strong> de ${formatMoney(total)}</div>
                        <div style="margin-top:2px;">
                            Saldo: <span class="wp-balance-pill ${duePillClass}">${formatMoney(due)}</span>
                        </div>
                    </td>
                    <td class="wbf-col-acciones">
                        <div class="wp-row-actions">
                            <button type="button" class="button wp-btn-pay" data-action="pay" data-id="${stay.id}" title="Registrar pago adicional">
                                💵 Cobrar
                            </button>
                            <button type="button" class="button wp-btn-settle ${isSettled ? 'wp-btn-settled-active' : ''}" data-action="toggle-settle" data-id="${stay.id}" title="${isSettled ? 'Reactivar estadía' : 'Finalizar estadía (Check-out)'}">
                                ${isSettled ? '↩ Reactivar' : '🏁 Finalizar'}
                            </button>
                            <button type="button" class="button" data-action="edit" data-id="${stay.id}" title="Editar datos" style="padding: 2px 6px; height: 28px;">
                                ✏️
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });

        tableBody.innerHTML = html;
        bindRowActions();
    }

    function renderEmpty(message) {
        if (!tableBody) return;
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 36px; color: #64748b;">
                    <p style="font-size: 15px; margin: 0 0 8px 0;">⛺ ${escapeHtml(message)}</p>
                    <button type="button" class="button button-primary" id="wp-booking-empty-btn-add">
                        ➕ Registrar Nuevo Ingreso
                    </button>
                </td>
            </tr>
        `;
        const emptyBtn = document.getElementById('wp-booking-empty-btn-add');
        if (emptyBtn) emptyBtn.addEventListener('click', openAddModal);
    }

    function renderPagination(page, totalPages) {
        if (!paginationContainer) return;
        if (!totalPages || totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let html = '<div class="tablenav-pages" style="display:flex; gap:6px; align-items:center;">';
        if (page > 1) {
            html += `<button type="button" class="button" data-page="${page - 1}">◀ Anterior</button>`;
        }
        html += `<span class="paging-input" style="font-size:13px; color:#64748b;">Página <strong>${page}</strong> de <strong>${totalPages}</strong></span>`;
        if (page < totalPages) {
            html += `<button type="button" class="button" data-page="${page + 1}">Siguiente ▶</button>`;
        }
        html += '</div>';

        paginationContainer.innerHTML = html;
        paginationContainer.querySelectorAll('button[data-page]').forEach(btn => {
            btn.addEventListener('click', function () {
                loadStays(Number(this.getAttribute('data-page')));
            });
        });
    }

    // 3. ACCIONES EN FILA (COBRAR, TACHAR, EDITAR)
    function bindRowActions() {
        if (!tableBody) return;

        // Botón Cobrar
        tableBody.querySelectorAll('button[data-action="pay"]').forEach(btn => {
            btn.addEventListener('click', function () {
                const stayId = Number(this.getAttribute('data-id'));
                const stay = loadedStays.find(s => s.id === stayId);
                if (stay) openPayModal(stay);
            });
        });

        // Botón Finalizar / Reactivar con Popup de Confirmación
        tableBody.querySelectorAll('button[data-action="toggle-settle"]').forEach(btn => {
            btn.addEventListener('click', function () {
                const stayId = Number(this.getAttribute('data-id'));
                const stay = loadedStays.find(s => s.id === stayId);
                if (stay) openSettleModal(stay);
            });
        });

        // Botón Editar
        tableBody.querySelectorAll('button[data-action="edit"]').forEach(btn => {
            btn.addEventListener('click', function () {
                const stayId = Number(this.getAttribute('data-id'));
                const stay = loadedStays.find(s => s.id === stayId);
                if (stay) openEditModal(stay);
            });
        });
    }

    // 4. MODAL ALTA / EDICIÓN
    function openAddModal() {
        if (!stayModal) return;
        stayForm.reset();
        document.getElementById('wp-booking-cs-id').value = '';
        if (stayModalTitle) stayModalTitle.textContent = '⛺ Registrar Ingreso de Parcela';

        const today = new Date().toISOString().slice(0, 10);
        document.getElementById('wp-booking-cs-entry').value = today;
        document.getElementById('wp-booking-cs-paid-until').value = today;
        document.getElementById('wp-booking-cs-adults').value = '1';
        document.getElementById('wp-booking-cs-children').value = '0';
        document.getElementById('wp-booking-cs-rate').value = '';
        document.getElementById('wp-booking-cs-total').value = '';

        const initialPayEl = document.getElementById('wp-booking-cs-initial-pay');
        if (initialPayEl) {
            initialPayEl.disabled = false;
            initialPayEl.value = '';
        }

        stayModal.style.display = 'flex';
    }

    function openEditModal(stay) {
        if (!stayModal) return;
        document.getElementById('wp-booking-cs-id').value = stay.id;
        if (stayModalTitle) stayModalTitle.textContent = `✏️ Editar Parcela ${stay.parcelNumber}`;

        document.getElementById('wp-booking-cs-parcel').value = stay.parcelNumber || '';
        document.getElementById('wp-booking-cs-sector').value = stay.sector || '';
        document.getElementById('wp-booking-cs-dni').value = stay.documentNumber || '';
        document.getElementById('wp-booking-cs-name').value = stay.guestName || '';
        document.getElementById('wp-booking-cs-phone').value = stay.phone || '';
        document.getElementById('wp-booking-cs-city').value = stay.residenceCity || '';
        document.getElementById('wp-booking-cs-province').value = stay.residenceProvince || '';
        document.getElementById('wp-booking-cs-veh-brand').value = stay.vehicleBrand || '';
        document.getElementById('wp-booking-cs-veh-plate').value = stay.vehiclePlate || '';
        document.getElementById('wp-booking-cs-adults').value = stay.adultsCount || 1;
        document.getElementById('wp-booking-cs-children').value = stay.childrenCount || 0;
        document.getElementById('wp-booking-cs-entry').value = stay.entryDate || '';
        document.getElementById('wp-booking-cs-paid-until').value = stay.paidUntilDate || '';
        document.getElementById('wp-booking-cs-rate').value = stay.dailyRate || 0;
        document.getElementById('wp-booking-cs-total').value = stay.totalAmount || 0;
        document.getElementById('wp-booking-cs-initial-pay').value = stay.paidAmount || 0;
        document.getElementById('wp-booking-cs-initial-pay').disabled = true; // No modificar pago inicial en edición
        document.getElementById('wp-booking-cs-discount').value = stay.discountNotes || '';
        document.getElementById('wp-booking-cs-notes').value = stay.notes || '';

        stayModal.style.display = 'flex';
    }

    // Modal de confirmación para Finalizar o Reactivar
    function openSettleModal(stay) {
        if (!settleModal) return;
        pendingSettleStay = stay;
        pendingSettleWillSettle = !stay.isSettled;

        if (settleTargetInfo) {
            settleTargetInfo.innerHTML = `📍 Parcela: <strong>${escapeHtml(stay.parcelNumber || '')}</strong> · Titular: <strong>${escapeHtml(stay.guestName || '')}</strong>`;
        }

        if (pendingSettleWillSettle) {
            if (settleModalTitle) settleModalTitle.innerHTML = '🏁 Finalizar Estadía de Parcela';
            if (settleQuestion) settleQuestion.innerHTML = '<strong>¿Qué significa Finalizar la estadía?</strong>';
            if (settleDesc) settleDesc.textContent = 'Indica el check-out o salida del pasajero del predio. La parcela quedará liberada para nuevos ingresos y este registro pasará al listado de estadías finalizadas.';
            
            const due = Number(stay.balanceDue) || 0;
            if (due > 0 && settleDebtAlert) {
                settleDebtAlert.style.display = 'block';
                if (settleDebtMsg) {
                    settleDebtMsg.innerHTML = `Esta parcela registra un <strong>saldo adeudado de ${formatMoney(due)}</strong>. Puedes finalizarla igualmente y el monto continuará registrado en el historial.`;
                }
            } else if (settleDebtAlert) {
                settleDebtAlert.style.display = 'none';
            }

            if (settleReversibility) {
                settleReversibility.innerHTML = `<p>🔄 <strong>¿Se puede volver atrás?</strong> Sí, es totalmente reversible. Podrás reactivar esta estadía en cualquier momento desde la pestaña "Finalizadas".</p>`;
            }
            if (settleBtnConfirm) {
                settleBtnConfirm.innerHTML = '🏁 Sí, Finalizar Estadía';
                settleBtnConfirm.className = 'button button-primary';
            }
        } else {
            if (settleModalTitle) settleModalTitle.innerHTML = '↩ Reactivar Estadía de Parcela';
            if (settleQuestion) settleQuestion.innerHTML = '<strong>¿Qué significa Reactivar la estadía?</strong>';
            if (settleDesc) settleDesc.textContent = 'La parcela volverá al estado "Activa en Predio", figurando nuevamente entre las parcelas ocupadas del camping.';
            if (settleDebtAlert) settleDebtAlert.style.display = 'none';
            if (settleReversibility) {
                settleReversibility.innerHTML = `<p>🔄 <strong>¿Se puede volver atrás?</strong> Sí, podrás volver a finalizarla cuando el pasajero desocupe la parcela.</p>`;
            }
            if (settleBtnConfirm) {
                settleBtnConfirm.innerHTML = '↩ Sí, Reactivar Estadía';
                settleBtnConfirm.className = 'button button-primary';
            }
        }

        settleModal.style.display = 'flex';
    }

    // Autocompletado inteligente de Huéspedes desde CRM (DNI y Nombre)
    const dniInput = document.getElementById('wp-booking-cs-dni');
    const dniResults = document.getElementById('wp-booking-cs-dni-results');
    const nameInput = document.getElementById('wp-booking-cs-name');
    const nameResults = document.getElementById('wp-booking-cs-name-results');

    function applySelectedGuestToForm(g) {
        console.log('[Camping] Aplicando datos del huésped seleccionado:', g);
        if (dniInput) dniInput.value = g.documentNumber || dniInput.value;
        if (nameInput) nameInput.value = g.name || '';
        const phoneEl = document.getElementById('wp-booking-cs-phone');
        if (phoneEl && g.phone) phoneEl.value = g.phone;
        const cityEl = document.getElementById('wp-booking-cs-city');
        if (cityEl && g.residenceCity) cityEl.value = g.residenceCity;
        const provEl = document.getElementById('wp-booking-cs-province');
        if (provEl && g.residenceCountry) provEl.value = g.residenceCountry;
        hideCampingGuestDropdowns();
    }

    function hideCampingGuestDropdowns() {
        if (dniResults) dniResults.style.display = 'none';
        if (nameResults) nameResults.style.display = 'none';
    }

    function renderCampingGuestDropdown(resultsEl, guests) {
        if (!resultsEl) return;
        if (!guests || guests.length === 0) {
            resultsEl.style.display = 'none';
            return;
        }
        let html = '';
        guests.slice(0, 6).forEach(g => {
            const doc = g.documentNumber ? `DNI: ${escapeHtml(g.documentNumber)}` : 'Sin doc';
            const contact = [g.phone, g.residenceCity].filter(Boolean).map(escapeHtml).join(' · ');
            html += `
                <div class="wp-booking-camping-dropdown-item" data-id="${g.id}">
                    <strong>${escapeHtml(g.name)}</strong>
                    <small>${doc} ${contact ? '· ' + contact : ''}</small>
                </div>
            `;
        });
        resultsEl.innerHTML = html;
        resultsEl.style.display = 'block';

        resultsEl.querySelectorAll('.wp-booking-camping-dropdown-item').forEach(item => {
            item.addEventListener('click', function () {
                const id = Number(this.getAttribute('data-id'));
                const selected = guests.find(g => g.id === id);
                if (selected) applySelectedGuestToForm(selected);
            });
        });
    }

    // Listener para DNI
    if (dniInput) {
        let dniDebounce = null;
        dniInput.addEventListener('input', function (e) {
            const val = e.target.value.trim();
            if (val.length < 2) {
                if (dniResults) dniResults.style.display = 'none';
                return;
            }
            clearTimeout(dniDebounce);
            dniDebounce = setTimeout(() => {
                console.log('[Camping] Buscando pasajero por DNI:', val);
                bookingFacilAdminFetch('guests', 'GET', { search: val, limit: 6 })
                    .then(res => {
                        console.log('[Camping] Pasajeros encontrados por DNI:', res);
                        if (res && res.success && Array.isArray(res.guests)) {
                            renderCampingGuestDropdown(dniResults, res.guests);
                            const exact = res.guests.find(g => g.documentNumber && g.documentNumber.toLowerCase() === val.toLowerCase());
                            if (exact && !nameInput.value) {
                                applySelectedGuestToForm(exact);
                            }
                        } else {
                            if (dniResults) dniResults.style.display = 'none';
                        }
                    })
                    .catch(err => {
                        console.error('[Camping] Error al buscar por DNI:', err);
                        if (dniResults) dniResults.style.display = 'none';
                    });
            }, 250);
        });
    }

    // Listener para Nombre
    if (nameInput) {
        let nameDebounce = null;
        nameInput.addEventListener('input', function (e) {
            const val = e.target.value.trim();
            if (val.length < 2) {
                if (nameResults) nameResults.style.display = 'none';
                return;
            }
            clearTimeout(nameDebounce);
            nameDebounce = setTimeout(() => {
                console.log('[Camping] Buscando pasajero por Nombre:', val);
                bookingFacilAdminFetch('guests', 'GET', { search: val, limit: 6 })
                    .then(res => {
                        console.log('[Camping] Pasajeros encontrados por Nombre:', res);
                        if (res && res.success && Array.isArray(res.guests)) {
                            renderCampingGuestDropdown(nameResults, res.guests);
                        } else {
                            if (nameResults) nameResults.style.display = 'none';
                        }
                    })
                    .catch(err => {
                        console.error('[Camping] Error al buscar por Nombre:', err);
                        if (nameResults) nameResults.style.display = 'none';
                    });
            }, 250);
        });
    }

    document.addEventListener('click', function (e) {
        if (!e.target.closest('.wp-booking-autocomplete-wrapper')) {
            hideCampingGuestDropdowns();
        }
    });

    // Función común para desplegar errores detallados y trazables
    function showDetailedError(actionText, res, defaultMsg) {
        let msg = (res && res.message) ? res.message : (defaultMsg || 'Error al procesar la operación.');
        if (res && res.error) {
            msg += `\n\n📌 Detalle técnico:\n${res.error}`;
        }
        if (res && res.code) {
            msg += ` [Código: ${res.code}]`;
        }
        console.error(`[Camping] ${actionText}:`, res);
        alert(msg);
    }

    if (stayForm) {
        stayForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const stayId = document.getElementById('wp-booking-cs-id').value;
            const submitBtn = document.getElementById('wp-booking-cs-btn-submit');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Guardando...';

            const payload = {
                propertyId: currentPropertyId || '',
                parcelNumber: document.getElementById('wp-booking-cs-parcel').value,
                sector: document.getElementById('wp-booking-cs-sector').value,
                guestName: document.getElementById('wp-booking-cs-name').value,
                documentType: 'DNI',
                documentNumber: document.getElementById('wp-booking-cs-dni').value,
                phone: document.getElementById('wp-booking-cs-phone').value,
                residenceCity: document.getElementById('wp-booking-cs-city').value,
                residenceProvince: document.getElementById('wp-booking-cs-province').value,
                vehicleBrand: document.getElementById('wp-booking-cs-veh-brand').value,
                vehiclePlate: document.getElementById('wp-booking-cs-veh-plate').value,
                adultsCount: document.getElementById('wp-booking-cs-adults').value,
                childrenCount: document.getElementById('wp-booking-cs-children').value,
                entryDate: document.getElementById('wp-booking-cs-entry').value,
                paidUntilDate: document.getElementById('wp-booking-cs-paid-until').value,
                dailyRate: document.getElementById('wp-booking-cs-rate').value,
                totalAmount: document.getElementById('wp-booking-cs-total').value,
                initialPaymentAmount: document.getElementById('wp-booking-cs-initial-pay').value,
                paymentMethod: document.getElementById('wp-booking-cs-method').value,
                discountNotes: document.getElementById('wp-booking-cs-discount').value,
                notes: document.getElementById('wp-booking-cs-notes').value
            };

            const endpoint = stayId ? `camping/stays/${stayId}` : 'camping/stays';
            const method = stayId ? 'PUT' : 'POST';

            bookingFacilAdminFetch(endpoint, method, payload)
                .then(res => {
                    submitBtn.disabled = false;
                    submitBtn.textContent = '💾 Guardar Ingreso';
                    if (res && res.success) {
                        stayModal.style.display = 'none';
                        loadStays(currentPage);
                    } else {
                        showDetailedError('Error al guardar ingreso de parcela', res, 'Error al guardar el registro.');
                    }
                })
                .catch(err => {
                    submitBtn.disabled = false;
                    submitBtn.textContent = '💾 Guardar Ingreso';
                    console.error('[Camping] Error de red / proxy al guardar:', err);
                    alert(`Error de conexión con el servidor.\n\nDetalle técnico: ${err.message || 'Sin respuesta'}`);
                });
        });
    }

    // 5. MODAL REGISTRAR PAGO / EXTENDER
    function openPayModal(stay) {
        if (!payModal) return;
        payForm.reset();
        document.getElementById('wp-booking-pay-stay-id').value = stay.id;
        document.getElementById('wp-booking-pay-date').value = new Date().toISOString().slice(0, 10);
        
        // Resumen
        const due = Number(stay.balanceDue) || 0;
        paySummary.innerHTML = `
            <div><strong>${escapeHtml(stay.parcelNumber)}</strong> — ${escapeHtml(stay.guestName)}</div>
            <div style="margin-top: 4px;">
                Total: <strong>${formatMoney(stay.totalAmount)}</strong> | 
                Pagado: <strong>${formatMoney(stay.paidAmount)}</strong> | 
                <span style="color:#dc2626; font-weight:700;">Deuda Actual: ${formatMoney(due)}</span>
            </div>
        `;

        // Sugerir saldo o tarifa diaria
        document.getElementById('wp-booking-pay-amount').value = due > 0 ? due : (Number(stay.dailyRate) || 0);

        // Renderizar historial de pagos previos
        let histHtml = '';
        if (stay.payments && stay.payments.length > 0) {
            stay.payments.forEach(p => {
                histHtml += `
                    <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #e2e8f0; font-size:12px;">
                        <span>📅 ${p.paymentDate} (${escapeHtml(p.paymentMethod)})</span>
                        <strong style="color:#16a34a;">${formatMoney(p.amount)}</strong>
                        <span style="color:#64748b;">${escapeHtml(p.notes || '-')}</span>
                    </div>
                `;
            });
        } else {
            histHtml = '<div style="font-size:12px; color:#94a3b8;">No hay pagos previos registrados.</div>';
        }
        payHistoryList.innerHTML = histHtml;

        payModal.style.display = 'flex';
    }

    if (payForm) {
        payForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const stayId = document.getElementById('wp-booking-pay-stay-id').value;
            const submitBtn = payForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Procesando...';

            const payload = {
                amount: document.getElementById('wp-booking-pay-amount').value,
                paymentMethod: document.getElementById('wp-booking-pay-method').value,
                paymentDate: document.getElementById('wp-booking-pay-date').value,
                paidUntilDate: document.getElementById('wp-booking-pay-until-date').value || null,
                notes: document.getElementById('wp-booking-pay-notes').value,
                registeredBy: 'Recepción'
            };

            bookingFacilAdminFetch(`camping/stays/${stayId}/payments`, 'POST', payload)
                .then(res => {
                    submitBtn.disabled = false;
                    submitBtn.textContent = '💵 Registrar Pago en Caja';
                    if (res && res.success) {
                        payModal.style.display = 'none';
                        loadStays(currentPage);
                    } else {
                        showDetailedError('Error al registrar pago en camping', res, 'Error al procesar el pago.');
                    }
                })
                .catch(err => {
                    submitBtn.disabled = false;
                    submitBtn.textContent = '💵 Registrar Pago en Caja';
                    console.error('[Camping] Error de red / proxy al procesar pago:', err);
                    alert(`Error de conexión al procesar el pago.\n\nDetalle técnico: ${err.message || 'Sin respuesta'}`);
                });
        });
    }

    // 6. MODAL REPORTE DE INGRESOS
    function openReportModal() {
        if (!reportModal) return;
        reportModal.style.display = 'flex';
        fetchRevenueReport();
    }

    function fetchRevenueReport() {
        const from = document.getElementById('wp-booking-rep-date-from').value;
        const to = document.getElementById('wp-booking-rep-date-to').value;

        const tableBodyRep = document.getElementById('wp-booking-rep-table-body');
        tableBodyRep.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px;">Consultando ingresos...</td></tr>';

        bookingFacilAdminFetch('camping/reports/revenue', 'GET', { dateFrom: from, dateTo: to, propertyId: currentPropertyId })
            .then(res => {
                if (res && res.success) {
                    renderRevenueReport(res);
                } else {
                    tableBodyRep.innerHTML = `<tr><td colspan="6" style="text-align:center;">${escapeHtml(res.message || 'Error al cargar reporte.')}</td></tr>`;
                }
            })
            .catch(() => {
                tableBodyRep.innerHTML = '<tr><td colspan="6" style="text-align:center;">Error de conexión.</td></tr>';
            });
    }

    function renderRevenueReport(data) {
        document.getElementById('wp-booking-rep-total-revenue').textContent = formatMoney(data.totalRevenue);
        document.getElementById('wp-booking-rep-count').textContent = data.paymentsCount || 0;

        // Desglose por método con iconos
        const methodsWrap = document.getElementById('wp-booking-rep-methods-wrap');
        let methodsHtml = '';
        const methodIcons = {
            'efectivo': '💵',
            'transferencia': '🏦',
            'debito': '💳',
            'credito': '💳',
            'mercadopago': '📱'
        };
        if (data.byMethod) {
            for (const [m, amt] of Object.entries(data.byMethod)) {
                const icon = methodIcons[m.toLowerCase()] || '💰';
                methodsHtml += `<div class="wp-method-tag">${icon} <span>${escapeHtml(m.toUpperCase())}:</span> <strong>${formatMoney(amt)}</strong></div>`;
            }
        }
        methodsWrap.innerHTML = methodsHtml;

        // Tabla de detalle
        const tableBodyRep = document.getElementById('wp-booking-rep-table-body');
        if (!data.payments || data.payments.length === 0) {
            tableBodyRep.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">No se registraron cobros en el rango seleccionado.</td></tr>';
            return;
        }

        let html = '';
        data.payments.forEach(p => {
            const stay = p.stay || {};
            const icon = methodIcons[(p.paymentMethod || '').toLowerCase()] || '💵';
            html += `
                <tr>
                    <td><strong>${p.paymentDate}</strong></td>
                    <td><span class="wp-badge-parcela">${escapeHtml(stay.parcelNumber || '-')}</span></td>
                    <td>${escapeHtml(stay.guestName || '-')} <small style="color:#71717a;">(DNI: ${escapeHtml(stay.documentNumber || '-')})</small></td>
                    <td><span style="font-size:12px; font-weight:600; color:#d4d4d8;">${icon} ${escapeHtml((p.paymentMethod || '').toUpperCase())}</span></td>
                    <td><strong style="color:#4ade80; font-size:14px;">${formatMoney(p.amount)}</strong></td>
                    <td style="color:#a1a1aa;">${escapeHtml(p.notes || '-')}</td>
                </tr>
            `;
        });
        tableBodyRep.innerHTML = html;
    }

    // 7. EVENTOS GENERALES
    if (addStayBtn) addStayBtn.addEventListener('click', openAddModal);
    if (stayModalClose) stayModalClose.addEventListener('click', () => stayModal.style.display = 'none');
    if (stayModalCancel) stayModalCancel.addEventListener('click', () => stayModal.style.display = 'none');

    if (payModalClose) payModalClose.addEventListener('click', () => payModal.style.display = 'none');
    if (payModalCancel) payModalCancel.addEventListener('click', () => payModal.style.display = 'none');

    if (reportBtn) reportBtn.addEventListener('click', openReportModal);
    if (reportModalClose) reportModalClose.addEventListener('click', () => reportModal.style.display = 'none');
    if (repBtnFilter) repBtnFilter.addEventListener('click', fetchRevenueReport);
    if (repBtnPrint) repBtnPrint.addEventListener('click', () => window.print());

    // Listeners Modal Confirmación Finalizar / Reactivar
    if (settleBtnConfirm) {
        settleBtnConfirm.addEventListener('click', function () {
            if (!pendingSettleStay) return;
            const stayId = pendingSettleStay.id;
            const willSettle = pendingSettleWillSettle;

            settleBtnConfirm.disabled = true;
            settleBtnConfirm.textContent = 'Guardando...';

            bookingFacilAdminFetch(`camping/stays/${stayId}/settle`, 'PATCH', {
                settled: willSettle,
                settledBy: 'Recepción'
            }).then(res => {
                settleBtnConfirm.disabled = false;
                settleModal.style.display = 'none';
                if (res && res.success) {
                    loadStays(currentPage);
                } else {
                    showDetailedError('Error al finalizar estadía de camping', res, 'Error al actualizar el estado de la parcela.');
                }
            }).catch(err => {
                settleBtnConfirm.disabled = false;
                settleModal.style.display = 'none';
                console.error('[Camping] Error de red al finalizar estadía:', err);
                alert(`Error al comunicarse con el servidor.\n\nDetalle técnico: ${err.message || 'Sin respuesta'}`);
            });
        });
    }
    if (settleModalClose) settleModalClose.addEventListener('click', () => settleModal.style.display = 'none');
    if (settleBtnCancel) settleBtnCancel.addEventListener('click', () => settleModal.style.display = 'none');

    if (refreshBtn) refreshBtn.addEventListener('click', () => loadStays(currentPage));

    // Búsqueda en tiempo real
    if (searchInput) {
        searchInput.addEventListener('input', function (e) {
            clearTimeout(searchDebounce);
            searchDebounce = setTimeout(() => {
                currentSearch = e.target.value.trim();
                loadStays(1);
            }, 350);
        });
    }

    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', function () {
            searchInput.value = '';
            currentSearch = '';
            loadStays(1);
        });
    }

    // Pestañas de Filtro
    filterTabs.forEach(tab => {
        tab.addEventListener('click', function () {
            filterTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentStatus = this.getAttribute('data-status');
            loadStays(1);
        });
    });

    // Clicks en KPIs como filtros rápidos
    const kpiFilterActive = document.getElementById('wp-booking-kpi-filter-active');
    if (kpiFilterActive) {
        kpiFilterActive.addEventListener('click', function () {
            filterTabs.forEach(t => t.classList.remove('active'));
            const activeTab = document.querySelector('.wp-booking-tab-btn[data-status="active"]');
            if (activeTab) activeTab.classList.add('active');
            currentStatus = 'active';
            loadStays(1);
        });
    }

    const kpiFilterDebt = document.getElementById('wp-booking-kpi-filter-debt');
    if (kpiFilterDebt) {
        kpiFilterDebt.addEventListener('click', function () {
            filterTabs.forEach(t => t.classList.remove('active'));
            const debtTab = document.querySelector('.wp-booking-tab-btn[data-status="debt"]');
            if (debtTab) debtTab.classList.add('active');
            currentStatus = 'debt';
            loadStays(1);
        });
    }

    // Iniciar carga
    loadStays(1);
});
