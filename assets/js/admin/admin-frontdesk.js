/**
 * Front Desk / Operativa del Día
 * Booking Fácil SaaS - 100% acorde a los estándares de WordPress.org (Cero estilos inline)
 */

(function () {
    'use strict';

    let currentDate = getTodayString();
    let fpInstance = null;
    let overviewData = null;
    const fdBookings = {};

    function getTodayString() {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function formatDateDisplay(dateStr) {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function formatCurrency(amount) {
        return new Intl.NumberFormat('es-AR', {
            style: 'currency',
            currency: 'ARS',
            maximumFractionDigits: 0
        }).format(amount || 0);
    }

    // Usar la función oficial de petición del plugin: bookingFacilAdminFetch
    function apiCall(endpoint, method, data) {
        if (typeof window.bookingFacilAdminFetch === 'function') {
            return window.bookingFacilAdminFetch(endpoint, method || 'GET', data)
                .then(res => {
                    if (res && res.success) {
                        return res.data || res;
                    }
                    throw new Error(res && res.message ? res.message : (res && res.data && res.data.message ? res.data.message : 'Error en la petición.'));
                });
        }

        // Fallback robusto si admin-common aún no cargó
        return new Promise((resolve, reject) => {
            const formData = new FormData();
            formData.append('action', 'booking_facil_proxy');
            formData.append('endpoint', endpoint);
            formData.append('method', method || 'GET');
            formData.append('_wpnonce', bookingFacilConfig.proxy_nonce);

            if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
                formData.append('body', JSON.stringify(data));
            }

            let url = bookingFacilConfig.ajax_url;
            if (method === 'GET' && data && typeof data === 'object') {
                const searchParams = new URLSearchParams(data);
                url += (url.includes('?') ? '&' : '?') + searchParams.toString();
            }

            fetch(url, {
                method: 'POST',
                body: formData
            })
                .then(r => r.json())
                .then(res => {
                    if (res && res.success) {
                        resolve(res.data || res);
                    } else {
                        reject(new Error(res && res.data && res.data.message ? res.data.message : (res && res.message ? res.message : 'Error en la petición.')));
                    }
                })
                .catch(err => reject(err));
        });
    }

    // Carga de datos de la operativa del día
    function fetchDailyOverview(dateStr) {
        const checkinsGrid = document.getElementById('wp-booking-fd-checkins-grid');
        const checkoutsGrid = document.getElementById('wp-booking-fd-checkouts-grid');
        const stayingGrid = document.getElementById('wp-booking-fd-staying-grid');
        const hkGrid = document.getElementById('wp-booking-fd-hk-grid');

        if (checkinsGrid) checkinsGrid.innerHTML = '<p class="wp-booking-fd-placeholder-text">⏳ Actualizando llegadas...</p>';
        if (checkoutsGrid) checkoutsGrid.innerHTML = '<p class="wp-booking-fd-placeholder-text">⏳ Actualizando salidas...</p>';
        if (stayingGrid) stayingGrid.innerHTML = '<p class="wp-booking-fd-placeholder-text">⏳ Actualizando ocupación...</p>';
        if (hkGrid) hkGrid.innerHTML = '<p class="wp-booking-fd-placeholder-text">⏳ Actualizando housekeeping...</p>';

        // Se pasa endpoint limpio y parámetros en el bodyData de GET
        apiCall('frontdesk/daily-overview', 'GET', { date: dateStr })
            .then(data => {
                overviewData = data;
                renderOverview(data);
            })
            .catch(err => {
                console.error('[FrontDesk] Error al cargar daily-overview:', err);
                if (checkinsGrid) {
                    checkinsGrid.innerHTML = `<p class="wp-booking-fd-error-text">❌ Error al cargar los datos: ${escapeHtml(err.message)}</p>`;
                }
            });
    }

    // Renderizado general
    function renderOverview(data) {
        overviewData = data;
        // 1. KPIs Superiores
        const kpis = data.kpis || {};
        document.getElementById('wp-booking-fd-kpi-checkins').textContent = kpis.checkins_count || 0;
        document.getElementById('wp-booking-fd-kpi-checkouts').textContent = kpis.checkouts_count || 0;
        document.getElementById('wp-booking-fd-kpi-staying').textContent = kpis.staying_count || 0;
        document.getElementById('wp-booking-fd-kpi-pending-collect').textContent = formatCurrency(kpis.pending_to_collect || 0);

        document.getElementById('wp-booking-fd-checkins-badge').textContent = kpis.checkins_count || 0;
        document.getElementById('wp-booking-fd-checkouts-badge').textContent = kpis.checkouts_count || 0;
        document.getElementById('wp-booking-fd-staying-badge').textContent = kpis.staying_count || 0;

        if (kpis.housekeeping) {
            document.getElementById('wp-booking-hk-count-clean').textContent = kpis.housekeeping.clean || 0;
            document.getElementById('wp-booking-hk-count-dirty').textContent = kpis.housekeeping.dirty || 0;
            document.getElementById('wp-booking-hk-count-cleaning').textContent = kpis.housekeeping.cleaning || 0;
            const occEl = document.getElementById('wp-booking-hk-count-occupied');
            if (occEl) occEl.textContent = kpis.housekeeping.occupied || 0;
            const vacEl = document.getElementById('wp-booking-hk-count-vacant');
            if (vacEl) vacEl.textContent = kpis.housekeeping.vacant || 0;
        }

        // 2. Banner de Reservas Sin Asignar
        renderUnassignedBanner(data.unassigned || []);

        // 3. Llegadas (Check-ins)
        renderCheckins(data.checkins || []);

        // 4. Salidas (Check-outs)
        renderCheckouts(data.checkouts || []);

        // 5. En Estancia
        renderStaying(data.staying || []);

        // 6. Housekeeping Express
        renderHousekeeping(data.housekeeping || []);
    }

    // ⚠️ RENDER: BANNER DE RESERVAS SIN ASIGNAR
    function renderUnassignedBanner(unassignedList) {
        const banner = document.getElementById('wp-booking-unassigned-banner');
        const badge = document.getElementById('wp-booking-unassigned-count-badge');
        const list = document.getElementById('wp-booking-unassigned-list');

        if (!unassignedList || unassignedList.length === 0) {
            banner.classList.remove('visible');
            return;
        }

        badge.textContent = unassignedList.length;
        banner.classList.add('visible');

        list.innerHTML = unassignedList.map(b => {
            const daysText = b.days_until_checkin <= 0
                ? '¡Llega HOY!'
                : b.days_until_checkin === 1
                ? 'Llega MAÑANA'
                : `Llega en ${b.days_until_checkin} días`;

            const options = (b.available_unit_names || []).map(u => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('');

            return `
                <div class="wp-booking-unassigned-card">
                    <div class="wp-booking-unassigned-card-header">
                        <span class="wp-booking-unassigned-guest">#${b.id} • ${escapeHtml(b.guest_name)}</span>
                        <span class="wp-booking-unassigned-urgent-badge">${daysText}</span>
                    </div>
                    <div class="wp-booking-unassigned-dates">
                        📅 ${formatDateDisplay(b.checkin)} al ${formatDateDisplay(b.checkout)} • <strong>${escapeHtml(b.unit_name)}</strong>
                    </div>
                    <div class="wp-booking-unassigned-action-row">
                        <select class="wp-booking-unassigned-select" id="select-assign-${b.id}">
                            <option value="">-- Seleccionar Cabaña/Hab --</option>
                            ${options}
                        </select>
                        <button type="button" class="button button-primary wp-booking-btn-assign wp-booking-btn-assign-action" data-booking-id="${b.id}">
                            Asignar
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Eventos de asignación
        list.querySelectorAll('.wp-booking-btn-assign').forEach(btn => {
            btn.addEventListener('click', function () {
                const bookingId = this.getAttribute('data-booking-id');
                const sel = document.getElementById(`select-assign-${bookingId}`);
                const unitName = sel ? sel.value : '';
                if (!unitName) {
                    alert('Por favor selecciona una cabaña o habitación física.');
                    return;
                }
                this.disabled = true;
                this.textContent = 'Guardando...';

                apiCall('frontdesk/assign-unit', 'POST', {
                    booking_id: parseInt(bookingId, 10),
                    assigned_unit_name: unitName
                })
                    .then(() => {
                        fetchDailyOverview(currentDate);
                    })
                    .catch(err => {
                        alert('Error al asignar unidad: ' + err.message);
                        this.disabled = false;
                        this.textContent = 'Asignar';
                    });
            });
        });
    }

    // 📥 RENDER: LLEGADAS DE HOY
    function renderCheckins(checkins) {
        const grid = document.getElementById('wp-booking-fd-checkins-grid');
        if (!checkins || checkins.length === 0) {
            grid.innerHTML = '<p class="wp-booking-fd-placeholder-text">No hay llegadas programadas para esta fecha.</p>';
            return;
        }

        grid.innerHTML = checkins.map(b => {
            const hasDebt = b.balance > 0;
            const unitLabel = b.assigned_unit_name
                ? `<span class="wp-booking-fd-unit-badge">🔑 ${escapeHtml(b.assigned_unit_name)}</span>`
                : `<span class="wp-booking-fd-unit-badge unassigned">⚠️ Sin Cabaña</span>`;

            let hkPill = '';
            if (b.assigned_unit_name) {
                const hkClass = b.housekeeping_status || 'clean';
                const hkTexts = { clean: '🟢 Limpia', dirty: '🔴 Sucia', cleaning: '🟡 En limpieza', maintenance: '🛠️ Mant.' };
                hkPill = `<span class="wp-booking-hk-status-pill ${hkClass}">${hkTexts[hkClass] || hkClass}</span>`;
            }

            const waTpl = overviewData && overviewData.whatsapp_templates ? overviewData.whatsapp_templates : null;
            const waLink = (typeof window.bookingFacilBuildWhatsappUrl === 'function')
                ? (window.bookingFacilBuildWhatsappUrl(b.guest_phone, 'arrival', {
                    guestName: b.guest_name,
                    propertyName: b.property_name,
                    unitName: b.assigned_unit_name || b.unit_name
                }, waTpl) || '#')
                : '#';
            const cleanPhone = waLink !== '#';

            return `
                <div class="wp-booking-fd-card">
                    <div class="wp-booking-fd-card-header">
                        <div>${unitLabel} ${hkPill}</div>
                        <span class="wp-booking-fd-booking-id-tag">#${b.id}</span>
                    </div>

                    <div>
                        <div class="wp-booking-fd-guest-name">${escapeHtml(b.guest_name)}</div>
                        <div class="wp-booking-fd-guest-meta">
                            <span>👥 ${b.adults} adultos${b.children ? `, ${b.children} niños` : ''} • ${escapeHtml(b.unit_name)}</span>
                            <span>📞 ${escapeHtml(b.guest_phone || 'Sin teléfono')}</span>
                        </div>
                    </div>

                    <div class="wp-booking-fd-financial-row">
                        <span>Total: <strong>${formatCurrency(b.total_price_general)}</strong></span>
                        <span>Saldo: <span class="wp-booking-fd-balance-tag ${hasDebt ? 'has-debt' : 'paid'}">
                            ${hasDebt ? formatCurrency(b.balance) : '✅ Pagado'}
                        </span></span>
                    </div>

                    <div class="wp-booking-fd-actions">
                        ${b.is_checked_in
                            ? '<span class="wp-booking-fd-status-registered">✅ Ingreso Registrado</span>'
                            : `<button type="button" class="button button-checkin-ok wp-booking-fd-btn-checkin" 
                                data-booking-id="${b.id}" 
                                data-guest="${escapeHtml(b.guest_name)}" 
                                data-unit="${escapeHtml(b.assigned_unit_name || b.unit_name)}">
                                🛎️ Registrar Check-in
                               </button>`
                        }

                        ${hasDebt ? `
                            <button type="button" class="button button-secondary wp-booking-fd-btn-collect" 
                                data-booking-id="${b.id}" 
                                data-guest="${escapeHtml(b.guest_name)}" 
                                data-balance="${b.balance}">
                                💵 Cobrar Saldo
                            </button>
                        ` : ''}

                        ${cleanPhone ? `
                            <a href="${waLink}" target="_blank" class="button button-whatsapp">
                                💬 WhatsApp
                            </a>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        // Eventos de Check-in
        grid.querySelectorAll('.wp-booking-fd-btn-checkin').forEach(btn => {
            btn.addEventListener('click', function () {
                const bookingId = this.getAttribute('data-booking-id');
                const guestName = this.getAttribute('data-guest') || '';
                const unitName = this.getAttribute('data-unit') || '';

                const confirmMsg = `¿Confirmar check-in de la reserva #${bookingId}?\n\n` +
                    (guestName ? `👤 Huésped: ${guestName}\n` : '') +
                    (unitName ? `🏠 Cabaña / Unidad: ${unitName}\n` : '') +
                    `\nEl huésped se trasladará a la sección "Huéspedes en Estancia".`;

                if (!confirm(confirmMsg)) {
                    return;
                }

                this.disabled = true;
                this.textContent = 'Registrando...';
                apiCall('frontdesk/checkin', 'POST', { booking_id: parseInt(bookingId, 10) })
                    .then(() => fetchDailyOverview(currentDate))
                    .catch(err => {
                        alert('Error al registrar check-in: ' + err.message);
                        this.disabled = false;
                        this.textContent = '🛎️ Registrar Check-in';
                    });
            });
        });

        // Eventos de Cobro
        grid.querySelectorAll('.wp-booking-fd-btn-collect').forEach(btn => {
            btn.addEventListener('click', function () {
                const bookingId = this.getAttribute('data-booking-id');
                const guest = this.getAttribute('data-guest');
                const balance = parseFloat(this.getAttribute('data-balance')) || 0;
                openCollectModal(bookingId, guest, balance);
            });
        });
    }

    // 📤 RENDER: SALIDAS DE HOY
    function renderCheckouts(checkouts) {
        const grid = document.getElementById('wp-booking-fd-checkouts-grid');
        if (!checkouts || checkouts.length === 0) {
            grid.innerHTML = '<p class="wp-booking-fd-placeholder-text">No hay salidas programadas para esta fecha.</p>';
            return;
        }

        grid.innerHTML = checkouts.map(b => {
            const hasDebt = b.balance > 0;
            const unitLabel = b.assigned_unit_name
                ? `<span class="wp-booking-fd-unit-badge">🔑 ${escapeHtml(b.assigned_unit_name)}</span>`
                : `<span class="wp-booking-fd-unit-badge unassigned">${escapeHtml(b.unit_name)}</span>`;

            const waTpl = overviewData && overviewData.whatsapp_templates ? overviewData.whatsapp_templates : null;
            const waLink = (typeof window.bookingFacilBuildWhatsappUrl === 'function')
                ? (window.bookingFacilBuildWhatsappUrl(b.guest_phone, 'departure', {
                    guestName: b.guest_name,
                    propertyName: b.property_name,
                    unitName: b.assigned_unit_name || b.unit_name
                }, waTpl) || '#')
                : '#';
            const cleanPhone = waLink !== '#';

            return `
                <div class="wp-booking-fd-card">
                    <div class="wp-booking-fd-card-header">
                        <div>${unitLabel}</div>
                        <span class="wp-booking-fd-booking-id-tag">#${b.id}</span>
                    </div>

                    <div>
                        <div class="wp-booking-fd-guest-name">${escapeHtml(b.guest_name)}</div>
                        <div class="wp-booking-fd-guest-meta">
                            <span>Ingreso: ${formatDateDisplay(b.checkin)} • Salida: ${formatDateDisplay(b.checkout)}</span>
                            <span>📞 ${escapeHtml(b.guest_phone || 'Sin teléfono')}</span>
                        </div>
                    </div>

                    <div class="wp-booking-fd-financial-row">
                        <span>Total: <strong>${formatCurrency(b.total_price_general)}</strong></span>
                        <span>Saldo: <span class="wp-booking-fd-balance-tag ${hasDebt ? 'has-debt' : 'paid'}">
                            ${hasDebt ? `⚠️ Debe ${formatCurrency(b.balance)}` : '✅ Saldado'}
                        </span></span>
                    </div>

                    <div class="wp-booking-fd-actions">
                        ${b.is_checked_out
                            ? '<span class="wp-booking-fd-status-checkout-registered">🏁 Estadía Finalizada</span>'
                            : `<button type="button" class="button button-checkout-ok wp-booking-fd-btn-finish" data-booking-id="${b.id}">
                                🏁 Finalizar
                               </button>`
                        }

                        ${cleanPhone ? `
                            <a href="${waLink}" target="_blank" class="button button-whatsapp">
                                💬 Despedida
                            </a>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        registerFinishButtons(grid, checkouts);
    }

    // 🏡 RENDER: EN ESTANCIA
    function renderStaying(staying) {
        const grid = document.getElementById('wp-booking-fd-staying-grid');
        if (!staying || staying.length === 0) {
            grid.innerHTML = '<p class="wp-booking-fd-placeholder-text">No hay huéspedes en estancia en esta fecha.</p>';
            return;
        }

        grid.innerHTML = staying.map(b => {
            const hasDebt = b.balance > 0;
            const unitLabel = b.assigned_unit_name
                ? `<span class="wp-booking-fd-unit-badge">🔑 ${escapeHtml(b.assigned_unit_name)}</span>`
                : `<span class="wp-booking-fd-unit-badge unassigned">${escapeHtml(b.unit_name)}</span>`;

            const isTodayArrival = b.checkin === currentDate;
            const todayBadge = isTodayArrival
                ? '<span class="wp-booking-fd-staying-today-badge">🟢 Ingresó Hoy</span>'
                : '';

            const waTpl = overviewData && overviewData.whatsapp_templates ? overviewData.whatsapp_templates : null;
            const waLink = (typeof window.bookingFacilBuildWhatsappUrl === 'function')
                ? (window.bookingFacilBuildWhatsappUrl(b.guest_phone, 'staying', {
                    guestName: b.guest_name,
                    propertyName: b.property_name,
                    unitName: b.assigned_unit_name || b.unit_name
                }, waTpl) || '#')
                : '#';
            const cleanPhone = waLink !== '#';

            return `
                <div class="wp-booking-fd-card">
                    <div class="wp-booking-fd-card-header">
                        <div>${unitLabel} ${todayBadge}</div>
                        <span class="wp-booking-fd-booking-id-tag">#${b.id}</span>
                    </div>

                    <div>
                        <div class="wp-booking-fd-guest-name">${escapeHtml(b.guest_name)}</div>
                        <div class="wp-booking-fd-guest-meta">
                            <span>Desde: ${formatDateDisplay(b.checkin)} hasta ${formatDateDisplay(b.checkout)}</span>
                            <span>👥 ${b.adults} adultos${b.children ? `, ${b.children} niños` : ''} • ${escapeHtml(b.unit_name)}</span>
                            ${b.guest_phone ? `<span>📞 ${escapeHtml(b.guest_phone)}</span>` : ''}
                        </div>
                    </div>

                    <div class="wp-booking-fd-financial-row">
                        <span>Total: <strong>${formatCurrency(b.total_price_general)}</strong></span>
                        <span>Saldo: <span class="wp-booking-fd-balance-tag ${hasDebt ? 'has-debt' : 'paid'}">
                            ${hasDebt ? formatCurrency(b.balance) : '✅ Pagado'}
                        </span></span>
                    </div>

                    <div class="wp-booking-fd-actions">
                        ${hasDebt ? `
                            <button type="button" class="button button-secondary wp-booking-fd-btn-collect" 
                                data-booking-id="${b.id}" 
                                data-guest="${escapeHtml(b.guest_name)}" 
                                data-balance="${b.balance}">
                                💵 Cobrar Saldo
                            </button>
                        ` : ''}

                        ${cleanPhone ? `
                            <a href="${waLink}" target="_blank" class="button button-whatsapp">
                                💬 WhatsApp
                            </a>
                        ` : ''}

                        <button type="button" class="button wp-booking-fd-btn-finish" data-booking-id="${b.id}" title="Cerrar la estadía (incluye salida anticipada)">
                            🏁 Finalizar
                        </button>

                        ${isTodayArrival ? `
                            <button type="button" class="button wp-booking-fd-btn-undo-checkin" 
                                data-booking-id="${b.id}" 
                                data-guest="${escapeHtml(b.guest_name)}"
                                title="Revertir si se registró por error">
                                ↩️ Deshacer Check-in
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        registerFinishButtons(grid, staying);

        // Eventos de Cobro en Estancia
        grid.querySelectorAll('.wp-booking-fd-btn-collect').forEach(btn => {
            btn.addEventListener('click', function () {
                const bookingId = this.getAttribute('data-booking-id');
                const guest = this.getAttribute('data-guest');
                const balance = parseFloat(this.getAttribute('data-balance')) || 0;
                openCollectModal(bookingId, guest, balance);
            });
        });

        // Eventos para Deshacer Check-in
        grid.querySelectorAll('.wp-booking-fd-btn-undo-checkin').forEach(btn => {
            btn.addEventListener('click', function () {
                const bookingId = this.getAttribute('data-booking-id');
                const guestName = this.getAttribute('data-guest') || '';

                if (!confirm(`¿Deseas anular el ingreso de la reserva #${bookingId} (${guestName})?\n\nLa reserva volverá a la sección de "Llegadas Previstas".`)) {
                    return;
                }

                this.disabled = true;
                this.textContent = 'Revirtiendo...';
                apiCall('frontdesk/undo-checkin', 'POST', { booking_id: parseInt(bookingId, 10) })
                    .then(() => fetchDailyOverview(currentDate))
                    .catch(err => {
                        alert('Error al revertir check-in: ' + err.message);
                        this.disabled = false;
                        this.textContent = '↩️ Deshacer Check-in';
                    });
            });
        });
    }

    // 🧹 RENDER: HOUSEKEEPING EXPRESS
    function renderHousekeeping(housekeepingList) {
        const grid = document.getElementById('wp-booking-fd-hk-grid');
        if (!housekeepingList || housekeepingList.length === 0) {
            grid.innerHTML = '<p class="wp-booking-fd-placeholder-text">No hay unidades físicas configuradas.</p>';
            return;
        }

        grid.innerHTML = housekeepingList.map(hk => {
            const occStatus = hk.occupancy_status || (
                (hk.activity_today && hk.activity_today.includes('Ocupada')) ? 'occupied' :
                (hk.activity_today && hk.activity_today.includes('Llega')) ? 'arriving' :
                (hk.activity_today && hk.activity_today.includes('Sale')) ? 'departing' : 'vacant'
            );

            let occBadge = '';
            let activityClass = '';
            let activityHtml = '';

            if (occStatus === 'occupied') {
                occBadge = '<span class="wp-booking-hk-occ-badge occupied">🏡 Ocupada</span>';
                activityClass = 'occ-occupied';
                activityHtml = `👤 <strong>${escapeHtml(hk.guest_name ? `Ocupada (${hk.guest_name})` : hk.activity_today)}</strong>`;
            } else if (occStatus === 'arriving') {
                occBadge = '<span class="wp-booking-hk-occ-badge arriving">📥 Llega Hoy</span>';
                activityClass = 'occ-arriving';
                activityHtml = `📥 <strong>${escapeHtml(hk.activity_today)}</strong>`;
            } else if (occStatus === 'departing') {
                occBadge = '<span class="wp-booking-hk-occ-badge departing">📤 Sale Hoy</span>';
                activityClass = 'occ-departing';
                activityHtml = `📤 <strong>${escapeHtml(hk.activity_today)}</strong>`;
            } else {
                occBadge = '<span class="wp-booking-hk-occ-badge vacant">✨ Libre</span>';
                activityClass = 'occ-vacant';
                activityHtml = `✨ Disponible`;
            }

            return `
                <div class="wp-booking-fd-hk-item ${hk.status} occ-${occStatus}">
                    <div class="wp-booking-fd-hk-header">
                        <div class="wp-booking-fd-hk-title-group">
                            <span class="wp-booking-fd-hk-name">${escapeHtml(hk.unit_name)}</span>
                            <span class="wp-booking-fd-hk-cat">${escapeHtml(hk.unit_category)}</span>
                        </div>
                        <div class="wp-booking-fd-hk-badges">
                            ${occBadge}
                        </div>
                    </div>

                    <div class="wp-booking-fd-hk-activity ${activityClass}">
                        ${activityHtml}
                    </div>

                    <div class="wp-booking-fd-hk-controls">
                        <button type="button" class="wp-booking-fd-hk-btn ${hk.status === 'clean' ? 'selected-clean' : ''}" 
                            data-unit-id="${hk.accommodation_unit_id}" data-name="${escapeHtml(hk.unit_name)}" data-status="clean">
                            🟢 Limpia
                        </button>
                        <button type="button" class="wp-booking-fd-hk-btn ${hk.status === 'cleaning' ? 'selected-cleaning' : ''}" 
                            data-unit-id="${hk.accommodation_unit_id}" data-name="${escapeHtml(hk.unit_name)}" data-status="cleaning">
                            🟡 Limp.
                        </button>
                        <button type="button" class="wp-booking-fd-hk-btn ${hk.status === 'dirty' ? 'selected-dirty' : ''}" 
                            data-unit-id="${hk.accommodation_unit_id}" data-name="${escapeHtml(hk.unit_name)}" data-status="dirty">
                            🔴 Sucia
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Eventos de cambio rápido de Housekeeping
        grid.querySelectorAll('.wp-booking-fd-hk-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const unitId = this.getAttribute('data-unit-id');
                const unitName = this.getAttribute('data-name');
                const newStatus = this.getAttribute('data-status');

                apiCall('housekeeping', 'PUT', {
                    accommodation_unit_id: parseInt(unitId, 10),
                    unit_name: unitName,
                    status: newStatus,
                    notes: `Actualizado desde Front Desk (${newStatus})`
                })
                    .then(() => fetchDailyOverview(currentDate))
                    .catch(err => alert('Error al actualizar estado de limpieza: ' + err.message));
            });
        });
    }

    // Modal de Cobro Rápido
    // 🏁 FINALIZAR ESTADÍA (mismo flujo para Salidas Previstas y Huéspedes en Estancia)
    function registerFinishButtons(grid, bookings) {
        bookings.forEach(b => { fdBookings[b.id] = b; });
        grid.querySelectorAll('.wp-booking-fd-btn-finish').forEach(btn => {
            btn.addEventListener('click', function () {
                const b = fdBookings[this.getAttribute('data-booking-id')];
                if (b) openFinishModal(b);
            });
        });
    }

    let finishingBooking = null;

    function openFinishModal(b) {
        const modal = document.getElementById('wp-booking-fd-finish-modal');
        if (!modal) return;
        finishingBooking = b;
        const today = getTodayString();
        const balance = Number(b.balance) || 0;

        document.getElementById('wp-booking-fd-finish-details').innerHTML = `
            <p><strong>Reserva:</strong> #${b.id}</p>
            <p><strong>Huésped:</strong> ${escapeHtml(b.guest_name)}</p>
            <p><strong>Unidad:</strong> ${escapeHtml(b.assigned_unit_name || b.unit_name)}</p>
            <p><strong>Estadía prevista:</strong> ${formatDateDisplay(b.checkin)} al ${formatDateDisplay(b.checkout)}</p>
        `;

        const debtAlert = document.getElementById('wp-booking-fd-finish-debt-alert');
        const collectBtn = document.getElementById('wp-booking-fd-finish-collect');
        const confirmBtn = document.getElementById('wp-booking-fd-finish-confirm');
        if (balance > 0) {
            debtAlert.innerHTML = `⚠️ <strong>El huésped adeuda ${formatCurrency(balance)}.</strong> Podés cobrarlo ahora o finalizar igualmente: la reserva quedará con deuda y seguirá visible en Reservas, vista "Con deuda".`;
            debtAlert.classList.add('visible');
            collectBtn.classList.remove('wp-booking-fd-is-hidden');
            confirmBtn.textContent = '🏁 Finalizar de todos modos';
        } else {
            debtAlert.classList.remove('visible');
            collectBtn.classList.add('wp-booking-fd-is-hidden');
            confirmBtn.textContent = '🏁 Finalizar';
        }

        // Salida anticipada: solo si hoy es posterior al ingreso y anterior a la salida prevista
        const shortenWrap = document.getElementById('wp-booking-fd-finish-shorten-wrap');
        const shortenInput = document.getElementById('wp-booking-fd-finish-shorten');
        shortenInput.checked = false;
        if (b.checkin < today && b.checkout > today) {
            document.getElementById('wp-booking-fd-finish-shorten-text').textContent =
                `El huésped se va antes de lo previsto: acortar la reserva hasta hoy (${formatDateDisplay(today)}) y recalcular el total. Las noches no usadas dejan de cobrarse.`;
            shortenWrap.classList.add('visible');
        } else {
            shortenWrap.classList.remove('visible');
        }

        confirmBtn.disabled = false;
        modal.classList.add('visible');
    }

    function closeFinishModal() {
        const modal = document.getElementById('wp-booking-fd-finish-modal');
        if (modal) modal.classList.remove('visible');
        finishingBooking = null;
    }

    function confirmFinishStay() {
        if (!finishingBooking) return;
        const b = finishingBooking;
        const confirmBtn = document.getElementById('wp-booking-fd-finish-confirm');
        const shorten = document.getElementById('wp-booking-fd-finish-shorten-wrap').classList.contains('visible') &&
            document.getElementById('wp-booking-fd-finish-shorten').checked;

        confirmBtn.disabled = true;
        const originalLabel = confirmBtn.textContent;
        confirmBtn.textContent = 'Finalizando...';

        apiCall('frontdesk/checkout', 'POST', { booking_id: parseInt(b.id, 10), shorten_to_today: shorten })
            .then(res => {
                closeFinishModal();
                // Informar al operador la situación económica final cuando corresponde
                if (res && Number(res.balance) > 0) {
                    alert(`Estadía finalizada.\n\nSaldo pendiente de cobro: ${formatCurrency(res.balance)}.\nLa reserva queda en Reservas, vista "Con deuda".`);
                } else if (res && Number(res.credit) > 0) {
                    alert(`Estadía finalizada.\n\nEl huésped pagó ${formatCurrency(res.credit)} más que el nuevo total: corresponde devolver o acreditar ese importe.`);
                }
                fetchDailyOverview(currentDate);
            })
            .catch(err => {
                alert('No se pudo finalizar la estadía: ' + err.message);
                confirmBtn.disabled = false;
                confirmBtn.textContent = originalLabel;
            });
    }

    function openCollectModal(bookingId, guestName, balance) {
        const modal = document.getElementById('wp-booking-fd-collect-modal');
        const details = document.getElementById('wp-booking-fd-collect-details');
        const amountInput = document.getElementById('wp-booking-fd-collect-amount');
        const bookingIdInput = document.getElementById('wp-booking-fd-collect-booking-id');

        bookingIdInput.value = bookingId;
        amountInput.value = balance;
        details.innerHTML = `
            <p><strong>Reserva:</strong> #${bookingId}</p>
            <p><strong>Huésped:</strong> ${escapeHtml(guestName)}</p>
            <p><strong>Saldo pendiente:</strong> <span class="wp-booking-fd-balance-debt">${formatCurrency(balance)}</span></p>
        `;

        modal.classList.add('visible');
    }

    function closeCollectModal() {
        const modal = document.getElementById('wp-booking-fd-collect-modal');
        if (modal) modal.classList.remove('visible');
    }

    // Inicialización al cargar el DOM
    document.addEventListener('DOMContentLoaded', function () {
        const dateInput = document.getElementById('wp-booking-fd-date-picker');
        if (dateInput && window.flatpickr) {
            fpInstance = flatpickr(dateInput, {
                dateFormat: 'Y-m-d',
                altInput: true,
                altFormat: 'j F Y',
                defaultDate: currentDate,
                locale: window.flatpickr.l10ns.es || {},
                onChange: function (selectedDates, dateStr) {
                    if (dateStr) {
                        currentDate = dateStr;
                        updateDateNavButtons();
                        fetchDailyOverview(currentDate);
                    }
                }
            });
        }

        // Navegación de fechas
        document.getElementById('wp-booking-fd-today')?.addEventListener('click', function () {
            currentDate = getTodayString();
            if (fpInstance) fpInstance.setDate(currentDate);
            updateDateNavButtons();
            fetchDailyOverview(currentDate);
        });

        document.getElementById('wp-booking-fd-prev-day')?.addEventListener('click', function () {
            const d = new Date(currentDate + 'T12:00:00');
            d.setDate(d.getDate() - 1);
            currentDate = d.toISOString().split('T')[0];
            if (fpInstance) fpInstance.setDate(currentDate);
            updateDateNavButtons();
            fetchDailyOverview(currentDate);
        });

        document.getElementById('wp-booking-fd-next-day')?.addEventListener('click', function () {
            const d = new Date(currentDate + 'T12:00:00');
            d.setDate(d.getDate() + 1);
            currentDate = d.toISOString().split('T')[0];
            if (fpInstance) fpInstance.setDate(currentDate);
            updateDateNavButtons();
            fetchDailyOverview(currentDate);
        });

        document.getElementById('wp-booking-fd-refresh-btn')?.addEventListener('click', function () {
            fetchDailyOverview(currentDate);
        });

        document.getElementById('wp-booking-print-btn')?.addEventListener('click', function () {
            window.print();
        });

        // Cerrar modal
        document.getElementById('wp-booking-fd-finish-close')?.addEventListener('click', closeFinishModal);
        document.getElementById('wp-booking-fd-finish-cancel')?.addEventListener('click', closeFinishModal);
        document.getElementById('wp-booking-fd-finish-confirm')?.addEventListener('click', confirmFinishStay);
        document.getElementById('wp-booking-fd-finish-collect')?.addEventListener('click', function () {
            if (!finishingBooking) return;
            const b = finishingBooking;
            closeFinishModal();
            openCollectModal(b.id, b.guest_name, Number(b.balance) || 0);
        });
        document.getElementById('wp-booking-fd-collect-close')?.addEventListener('click', closeCollectModal);
        document.getElementById('wp-booking-fd-collect-cancel')?.addEventListener('click', closeCollectModal);

        // Formulario de cobro
        document.getElementById('wp-booking-fd-collect-form')?.addEventListener('submit', function (e) {
            e.preventDefault();
            const bookingId = document.getElementById('wp-booking-fd-collect-booking-id').value;
            const amount = parseFloat(document.getElementById('wp-booking-fd-collect-amount').value);
            const method = document.getElementById('wp-booking-fd-collect-method').value;
            const ref = document.getElementById('wp-booking-fd-collect-reference').value;

            const submitBtn = document.getElementById('wp-booking-fd-collect-submit');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Procesando...';

            apiCall(`bookings/${bookingId}/payments`, 'POST', {
                amount: amount,
                payment_method: method,
                reference_number: ref || null,
                notes: 'Cobro registrado en mostrador (Front Desk)'
            })
                .then(() => {
                    closeCollectModal();
                    submitBtn.disabled = false;
                    submitBtn.textContent = '✅ Confirmar Cobro';
                    fetchDailyOverview(currentDate);
                })
                .catch(err => {
                    alert('Error al registrar pago: ' + err.message);
                    submitBtn.disabled = false;
                    submitBtn.textContent = '✅ Confirmar Cobro';
                });
        });

        function updateDateNavButtons() {
            const todayBtn = document.getElementById('wp-booking-fd-today');
            if (todayBtn) {
                if (currentDate === getTodayString()) {
                    todayBtn.classList.add('active-date-btn');
                } else {
                    todayBtn.classList.remove('active-date-btn');
                }
            }
        }

        // Carga inicial
        fetchDailyOverview(currentDate);
    });

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
})();
