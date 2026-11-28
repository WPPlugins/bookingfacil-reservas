/**
 * Centro de Reportes — PIN gate + pestañas (Resumen / Alojamientos / Camping / Eventos)
 * Datos via wp_ajax_booking_facil_reports_gate (verificación server-side).
 */
(function () {
    'use strict';

    const cfg = window.bookingFacilReports || {};
    const ajaxUrl = cfg.ajax_url || (window.bookingFacilConfig && window.bookingFacilConfig.ajax_url) || ajaxurl;
    const nonce = cfg.nonce || '';

    const $ = id => document.getElementById(id);
    const gate = $('wp-booking-reports-gate');
    const content = $('wp-booking-reports-content');
    const headerActions = $('wp-booking-reports-header-actions');
    const gateTitle = $('wp-booking-reports-gate-title');
    const gateDesc = $('wp-booking-reports-gate-desc');
    const gateUnlock = $('wp-booking-reports-gate-unlock');
    const gateSetup = $('wp-booking-reports-gate-setup');
    const gateError = $('wp-booking-reports-gate-error');
    const loading = $('wp-booking-reports-loading');
    const pinInput = $('wp-booking-reports-pin-input');

    let currentTab = 'summary';
    const cache = {}; // `${tab}|${from}|${to}` → data

    // ---------- helpers ----------
    function gateCall(op, extra) {
        const params = new URLSearchParams({ action: 'booking_facil_reports_gate', _wpnonce: nonce, op, ...extra });
        return fetch(ajaxUrl, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params })
            .then(r => r.json());
    }

    function reportsFetch(endpoint, params) {
        const q = new URLSearchParams({ action: 'booking_facil_reports_gate', _wpnonce: nonce, op: 'fetch', endpoint, ...params });
        return fetch(`${ajaxUrl}?${q.toString()}`, { credentials: 'same-origin' }).then(r => r.json());
    }

    function escapeHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
    }

    function formatMoney(n) {
        const v = Number(n) || 0;
        return '$' + v.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }

    function formatDateDMY(s) {
        if (!s) return '-';
        const parts = String(s).substring(0, 10).split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : s;
    }

    const METHOD_LABELS = {
        efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta',
        mercadopago: 'Mercado Pago', cash: 'Efectivo', transfer: 'Transferencia',
        free: 'Gratuita', courtesy: 'Cortesía', other: 'Otro', otro: 'Otro',
        destino: 'En destino',
    };
    const methodLabel = m => METHOD_LABELS[m] || m;

    function showGateError(msg) {
        gateError.textContent = msg;
        gateError.style.display = msg ? 'block' : 'none';
    }

    function showGate(mode) {
        content.style.display = 'none';
        headerActions.style.display = 'none';
        gate.style.display = 'flex';
        gateUnlock.style.display = mode === 'unlock' ? 'flex' : 'none';
        gateSetup.style.display = mode === 'setup' ? 'flex' : 'none';
        showGateError('');
        if (mode === 'setup') {
            gateTitle.textContent = '🔐 Creá el PIN de Reportes';
            gateDesc.textContent = 'Antes de entrar por primera vez, definí un PIN de 4 a 8 dígitos. Va a pedirse cada vez que alguien quiera ver los reportes.';
        } else {
            gateTitle.textContent = '🔐 Zona protegida';
            gateDesc.textContent = 'Ingresá el PIN de reportes para ver la información financiera.';
            setTimeout(() => pinInput && pinInput.focus(), 50);
        }
    }

    function showContent() {
        gate.style.display = 'none';
        content.style.display = 'block';
        headerActions.style.display = 'flex';
        loadCurrentTab();
    }

    function getRange() {
        return {
            dateFrom: $('wp-booking-reports-date-from').value,
            dateTo: $('wp-booking-reports-date-to').value,
        };
    }

    // ---------- renders ----------
    function kpiCard(title, value, subtitle, accent) {
        return `<div class="wp-rep-kpi" style="${accent ? `border-color:${accent};` : ''}">
            <div class="wp-rep-kpi-title">${escapeHtml(title)}</div>
            <div class="wp-rep-kpi-value">${escapeHtml(value)}</div>
            <div class="wp-rep-kpi-sub">${escapeHtml(subtitle)}</div>
        </div>`;
    }

    function methodChips(byMethod) {
        const entries = Object.entries(byMethod || {});
        if (!entries.length) return '';
        return `<div class="wp-rep-methods">${entries.map(([m, v]) =>
            `<span class="wp-rep-method-chip">${escapeHtml(methodLabel(m))}: <strong>${formatMoney(v)}</strong></span>`
        ).join('')}</div>`;
    }

    function paymentsTable(payments, cols) {
        if (!payments || !payments.length) return '<p class="wp-rep-empty">No hay cobros registrados en el período.</p>';
        return `<table class="wp-rep-table"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${payments.join('')}</tbody></table>`;
    }

    function renderAccommodation(d) {
        const debt = d.debtSummary || {};
        const rows = (d.payments || []).map(p => `<tr>
            <td>${formatDateDMY(p.paymentDate)}</td>
            <td><strong>${escapeHtml(p.guestName)}</strong><br><small>#${p.bookingId}</small></td>
            <td>${escapeHtml(p.unitName)}</td>
            <td>${formatDateDMY(p.checkin)} → ${formatDateDMY(p.checkout)}</td>
            <td>${escapeHtml(methodLabel(p.paymentMethod))}</td>
            <td class="wp-rep-num"><strong>${formatMoney(p.amount)}</strong></td>
        </tr>`);

        const debtRows = (debt.debtBookings || []).map(b => `<tr>
            <td><strong>${escapeHtml(b.guestName)}</strong><br><small>#${b.bookingId}</small></td>
            <td>${escapeHtml(b.unitName)}</td>
            <td>${formatDateDMY(b.checkin)} → ${formatDateDMY(b.checkout)}</td>
            <td class="wp-rep-num">${formatMoney(b.totalPrice)}</td>
            <td class="wp-rep-num">${formatMoney(b.totalPaid)}</td>
            <td class="wp-rep-num wp-rep-debt"><strong>${formatMoney(b.balance)}</strong></td>
        </tr>`);

        return `
            <div class="wp-booking-reports-kpis">
                ${kpiCard('Cobrado en el período', formatMoney(d.totalRevenue), `${d.paymentsCount || 0} cobros`)}
                ${kpiCard('Reservas con saldo', String(debt.debtCount || 0), 'con deuda pendiente', 'rgba(248,113,113,0.5)')}
                ${kpiCard('Total adeudado', formatMoney(debt.totalDebt || 0), 'saldos abiertos de reservas', 'rgba(248,113,113,0.5)')}
            </div>
            ${methodChips(d.byMethod)}
            <h3 class="wp-rep-section-title">💵 Cobros del período</h3>
            ${paymentsTable(rows, ['Fecha', 'Huésped / Reserva', 'Unidad', 'Estadía', 'Medio', 'Importe'])}
            <h3 class="wp-rep-section-title">⚠️ Reservas con saldo pendiente</h3>
            ${paymentsTable(debtRows, ['Huésped / Reserva', 'Unidad', 'Estadía', 'Total', 'Pagado', 'Saldo'])}
        `;
    }

    function renderCamping(d) {
        const debt = d.debtSummary || {};
        const rows = (d.payments || []).map(p => `<tr>
            <td>${formatDateDMY(p.paymentDate)}</td>
            <td><strong>${escapeHtml(p.stay ? p.stay.guestName : '-')}</strong><br><small>${escapeHtml(p.stay ? p.stay.parcelNumber : '')}</small></td>
            <td>${escapeHtml(methodLabel(p.paymentMethod))}</td>
            <td>${escapeHtml(p.notes || '')}</td>
            <td class="wp-rep-num"><strong>${formatMoney(p.amount)}</strong></td>
        </tr>`);

        const debtRows = (debt.debtStays || []).map(s => `<tr>
            <td>${escapeHtml(s.parcelNumber)}</td>
            <td><strong>${escapeHtml(s.guestName)}</strong></td>
            <td>${formatDateDMY(s.entryDate)} → ${formatDateDMY(s.paidUntilDate)}</td>
            <td class="wp-rep-num">${formatMoney(s.totalAmount)}</td>
            <td class="wp-rep-num">${formatMoney(s.paidAmount)}</td>
            <td class="wp-rep-num wp-rep-debt"><strong>${formatMoney(s.balanceDue)}</strong></td>
        </tr>`);

        return `
            <div class="wp-booking-reports-kpis">
                ${kpiCard('Cobrado en el período', formatMoney(d.totalRevenue), `${d.paymentsCount || 0} cobros`)}
                ${kpiCard('Parcelas con saldo', String(debt.debtCount || 0), 'estadías activas debiendo', 'rgba(248,113,113,0.5)')}
                ${kpiCard('Total adeudado', formatMoney(debt.totalDebt || 0), 'saldo acumulado por cobrar', 'rgba(248,113,113,0.5)')}
            </div>
            ${methodChips(d.byMethod)}
            <h3 class="wp-rep-section-title">💵 Cobros del período</h3>
            ${paymentsTable(rows, ['Fecha', 'Titular / Parcela', 'Medio', 'Detalle', 'Importe'])}
            <h3 class="wp-rep-section-title">⚠️ Parcelas con saldo pendiente</h3>
            ${paymentsTable(debtRows, ['Parcela', 'Titular', 'Ingreso → Pago hasta', 'Total', 'Pagado', 'Saldo'])}
        `;
    }

    function renderEvents(d) {
        const pending = d.pendingSummary || {};
        const evRows = (d.byEvent || []).map(e => `<tr>
            <td><strong>${escapeHtml(e.eventName)}</strong></td>
            <td>${formatDateDMY(e.startAt)}</td>
            <td class="wp-rep-num">${e.orders}</td>
            <td class="wp-rep-num"><strong>${formatMoney(e.revenue)}</strong></td>
        </tr>`);

        const orderRows = (d.orders || []).map(o => `<tr>
            <td>${formatDateDMY(o.paidAt)}</td>
            <td><strong>${escapeHtml(o.buyerName)}</strong><br><small>${escapeHtml(o.buyerEmail || '')}</small></td>
            <td>${escapeHtml(o.eventName)}</td>
            <td>${escapeHtml(methodLabel(o.paymentMethod))}</td>
            <td class="wp-rep-num"><strong>${formatMoney(o.totalAmount)}</strong></td>
        </tr>`);

        return `
            <div class="wp-booking-reports-kpis">
                ${kpiCard('Cobrado en el período', formatMoney(d.totalRevenue), `${d.ordersCount || 0} órdenes pagas`)}
                ${kpiCard('Eventos con ventas', String((d.byEvent || []).length), 'en el período')}
                ${kpiCard('Órdenes pendientes', String(pending.pendingCount || 0), `${formatMoney(pending.totalPending || 0)} por confirmar`, 'rgba(251,191,36,0.5)')}
            </div>
            ${methodChips(d.byMethod)}
            <h3 class="wp-rep-section-title">🎪 Ventas por evento</h3>
            ${paymentsTable(evRows, ['Evento', 'Fecha', 'Órdenes', 'Recaudado'])}
            <h3 class="wp-rep-section-title">💵 Órdenes cobradas del período</h3>
            ${paymentsTable(orderRows, ['Fecha de cobro', 'Comprador', 'Evento', 'Medio', 'Importe'])}
        `;
    }

    function renderSummary(parts) {
        const acc = parts.accommodation, camp = parts.camping, ev = parts.events;
        const accTotal = acc ? acc.totalRevenue : 0;
        const campTotal = camp ? camp.totalRevenue : 0;
        const evTotal = ev ? ev.totalRevenue : 0;
        const grand = (accTotal || 0) + (campTotal || 0) + (evTotal || 0);

        const debtTotal = (acc && acc.debtSummary ? acc.debtSummary.totalDebt : 0) + (camp && camp.debtSummary ? camp.debtSummary.totalDebt : 0);
        const debtCount = (acc && acc.debtSummary ? acc.debtSummary.debtCount : 0) + (camp && camp.debtSummary ? camp.debtSummary.debtCount : 0);

        // Métodos combinados
        const merged = {};
        [acc, camp, ev].forEach(d => {
            if (!d || !d.byMethod) return;
            Object.entries(d.byMethod).forEach(([m, v]) => {
                const label = methodLabel(m);
                merged[label] = (merged[label] || 0) + v;
            });
        });
        const methodRows = Object.entries(merged).sort((a, b) => b[1] - a[1]);

        $('wp-rep-summary-cards').innerHTML = `
            ${kpiCard('Total cobrado', formatMoney(grand), 'todas las áreas', 'rgba(0,180,185,0.6)')}
            ${kpiCard('🛏️ Alojamientos', formatMoney(accTotal), acc ? `${acc.paymentsCount || 0} cobros` : 'sin datos')}
            ${kpiCard('⛺ Camping', formatMoney(campTotal), camp ? `${camp.paymentsCount || 0} cobros` : 'sin datos')}
            ${kpiCard('🎪 Eventos', formatMoney(evTotal), ev ? `${ev.ordersCount || 0} órdenes` : 'sin datos')}
            ${kpiCard('⚠️ Total adeudado', formatMoney(debtTotal), `${debtCount} cuentas abiertas`, 'rgba(248,113,113,0.5)')}
        `;

        $('wp-rep-summary-detail').innerHTML = `
            <h3 class="wp-rep-section-title">Cobrado por medio de pago (todas las áreas)</h3>
            ${methodRows.length ? `<table class="wp-rep-table"><thead><tr><th>Medio</th><th class="wp-rep-num">Importe</th></tr></thead><tbody>
                ${methodRows.map(([m, v]) => `<tr><td>${escapeHtml(m)}</td><td class="wp-rep-num"><strong>${formatMoney(v)}</strong></td></tr>`).join('')}
            </tbody></table>` : '<p class="wp-rep-empty">Sin cobros en el período.</p>'}
        `;
    }

    // ---------- carga ----------
    const ENDPOINTS = {
        accommodation: 'reports/accommodation-revenue',
        camping: 'camping/reports/revenue',
        events: 'reports/events-revenue',
    };

    function loadTab(tab) {
        const { dateFrom, dateTo } = getRange();
        const key = `${tab}|${dateFrom}|${dateTo}`;
        const bodyEl = $(`wp-rep-${tab}-body`);

        if (cache[key]) {
            if (bodyEl) bodyEl.innerHTML = cache[key];
            return Promise.resolve();
        }

        loading.style.display = 'block';
        return reportsFetch(ENDPOINTS[tab], { dateFrom, dateTo }).then(res => {
            loading.style.display = 'none';
            if (res && res.success && res.data && res.data.success !== false) {
                const html = tab === 'accommodation' ? renderAccommodation(res.data)
                    : tab === 'camping' ? renderCamping(res.data)
                    : renderEvents(res.data);
                cache[key] = html;
                if (bodyEl) bodyEl.innerHTML = html;
            } else if (res && res.data && res.data.locked) {
                showGate('unlock');
            } else {
                const msg = (res && res.data && res.data.message) || 'No se pudo generar el reporte.';
                if (bodyEl) bodyEl.innerHTML = `<p class="wp-rep-empty">⚠️ ${escapeHtml(msg)}</p>`;
            }
        }).catch(() => {
            loading.style.display = 'none';
            if (bodyEl) bodyEl.innerHTML = '<p class="wp-rep-empty">⚠️ Error de conexión al consultar el reporte.</p>';
        });
    }

    function loadSummary() {
        const { dateFrom, dateTo } = getRange();
        const key = `summary|${dateFrom}|${dateTo}`;
        if (cache[key]) {
            $('wp-rep-summary-cards').innerHTML = cache[key].cards;
            $('wp-rep-summary-detail').innerHTML = cache[key].detail;
            return Promise.resolve();
        }
        loading.style.display = 'block';
        return Promise.all([
            reportsFetch(ENDPOINTS.accommodation, { dateFrom, dateTo }),
            reportsFetch(ENDPOINTS.camping, { dateFrom, dateTo }),
            reportsFetch(ENDPOINTS.events, { dateFrom, dateTo }),
        ]).then(([accR, campR, evR]) => {
            loading.style.display = 'none';
            if ([accR, campR, evR].some(r => r && r.data && r.data.locked)) { showGate('unlock'); return; }
            const acc = accR && accR.success ? accR.data : null;
            const camp = campR && campR.success ? campR.data : null;
            const ev = evR && evR.success ? evR.data : null;
            renderSummary({ accommodation: acc, camping: camp, events: ev });
            cache[key] = { cards: $('wp-rep-summary-cards').innerHTML, detail: $('wp-rep-summary-detail').innerHTML };
        }).catch(() => {
            loading.style.display = 'none';
            $('wp-rep-summary-detail').innerHTML = '<p class="wp-rep-empty">⚠️ Error de conexión al consultar los reportes.</p>';
        });
    }

    function loadCurrentTab() {
        if (currentTab === 'summary') return loadSummary();
        return loadTab(currentTab);
    }

    // ---------- impresión ----------
    function printReport() {
        const { dateFrom, dateTo } = getRange();
        const panel = document.querySelector('.wp-rep-panel.active');
        if (!panel || !panel.innerHTML.trim()) {
            alert('Primero consultá el reporte para poder imprimirlo.');
            return;
        }
        const titles = { summary: 'Resumen General', accommodation: 'Ingresos de Alojamientos', camping: 'Ingresos de Camping', events: 'Ingresos de Eventos' };
        const win = window.open('', '_blank');
        if (!win) { alert('Por favor habilite los popups en su navegador para imprimir el reporte.'); return; }
        win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>Reporte — ${titles[currentTab]} ${formatDateDMY(dateFrom)} al ${formatDateDMY(dateTo)}</title>
<style>
body{font-family:Arial,Helvetica,sans-serif;color:#111;padding:24px;font-size:12px;}
h2{margin:0 0 4px;} .meta{color:#555;margin-bottom:16px;}
.wp-rep-kpi{display:inline-block;border:1px solid #ccc;border-radius:8px;padding:10px 14px;margin:0 8px 8px 0;min-width:130px;}
.wp-rep-kpi-title{font-size:10px;text-transform:uppercase;color:#666;letter-spacing:.5px;}
.wp-rep-kpi-value{font-size:18px;font-weight:800;} .wp-rep-kpi-sub{font-size:10px;color:#888;}
.wp-rep-methods{margin:8px 0;} .wp-rep-method-chip{display:inline-block;border:1px solid #ddd;border-radius:14px;padding:3px 10px;margin:0 6px 6px 0;font-size:11px;}
table{width:100%;border-collapse:collapse;margin:6px 0 18px;font-size:11px;}
th,td{border:1px solid #ddd;padding:5px 7px;text-align:left;vertical-align:top;}
th{background:#f1f5f9;} .wp-rep-num{text-align:right;} .wp-rep-debt{color:#b91c1c;}
.wp-rep-section-title{margin:14px 0 6px;font-size:13px;}
small{color:#777;}
</style></head><body>
<div class="meta"><h2>📊 Reporte — ${titles[currentTab]}</h2><p>Período: <strong>${formatDateDMY(dateFrom)}</strong> al <strong>${formatDateDMY(dateTo)}</strong> · Generado ${formatDateDMY(new Date().toISOString().substring(0, 10))}</p></div>
${panel.innerHTML}
<script>window.onload=function(){window.print();}<\/script></body></html>`);
        win.document.close();
    }

    // ---------- eventos UI ----------
    document.querySelectorAll('.wp-rep-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.wp-rep-tab').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.wp-rep-panel').forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            currentTab = btn.dataset.tab;
            $(`wp-rep-panel-${currentTab}`).classList.add('active');
            loadCurrentTab();
        });
    });

    $('wp-booking-reports-btn-load').addEventListener('click', () => {
        Object.keys(cache).forEach(k => delete cache[k]);
        loadCurrentTab();
    });

    document.querySelectorAll('.wp-rep-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const today = new Date();
            const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            let from = new Date(), to = new Date();
            switch (btn.dataset.preset) {
                case 'today': break;
                case 'yesterday': from.setDate(from.getDate() - 1); to = new Date(from); break;
                case 'week': from.setDate(from.getDate() - 6); break;
                case 'month': from = new Date(today.getFullYear(), today.getMonth(), 1); break;
                case 'last-month':
                    from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                    to = new Date(today.getFullYear(), today.getMonth(), 0);
                    break;
            }
            $('wp-booking-reports-date-from').value = iso(from);
            $('wp-booking-reports-date-to').value = iso(to);
            Object.keys(cache).forEach(k => delete cache[k]);
            loadCurrentTab();
        });
    });

    $('wp-booking-reports-btn-print').addEventListener('click', printReport);

    // ---------- PIN: desbloqueo ----------
    function tryUnlock() {
        const pin = pinInput.value.trim();
        if (!pin) { showGateError('Ingresá el PIN.'); return; }
        showGateError('');
        gateCall('unlock', { pin }).then(res => {
            if (res && res.success) {
                pinInput.value = '';
                showContent();
            } else {
                showGateError((res && res.data && res.data.message) || 'PIN incorrecto.');
                pinInput.select();
            }
        }).catch(() => showGateError('Error de conexión. Intentá de nuevo.'));
    }
    $('wp-booking-reports-btn-unlock').addEventListener('click', tryUnlock);
    pinInput.addEventListener('keydown', e => { if (e.key === 'Enter') tryUnlock(); });

    // ---------- PIN: setup inicial ----------
    $('wp-booking-reports-btn-set-pin').addEventListener('click', () => {
        const p1 = $('wp-booking-reports-pin-new').value.trim();
        const p2 = $('wp-booking-reports-pin-confirm').value.trim();
        if (!/^\d{4,8}$/.test(p1)) { showGateError('El PIN debe ser numérico de 4 a 8 dígitos.'); return; }
        if (p1 !== p2) { showGateError('Los PIN no coinciden.'); return; }
        showGateError('');
        gateCall('set_pin', { pin: p1 }).then(res => {
            if (res && res.success) showContent();
            else showGateError((res && res.data && res.data.message) || 'No se pudo guardar el PIN.');
        }).catch(() => showGateError('Error de conexión. Intentá de nuevo.'));
    });

    // ---------- PIN: bloquear ----------
    $('wp-booking-reports-btn-lock').addEventListener('click', () => {
        gateCall('lock', {}).then(() => showGate('unlock'));
    });

    // ---------- PIN: cambiar ----------
    const pinModal = $('wp-booking-reports-pin-modal');
    $('wp-booking-reports-btn-change-pin').addEventListener('click', () => {
        pinModal.style.display = 'flex';
        $('wp-booking-reports-pin-error').style.display = 'none';
    });
    const closePinModal = () => { pinModal.style.display = 'none'; };
    $('wp-booking-reports-pin-modal-close').addEventListener('click', closePinModal);
    $('wp-booking-reports-pin-cancel').addEventListener('click', closePinModal);
    pinModal.addEventListener('click', e => { if (e.target === pinModal) closePinModal(); });

    $('wp-booking-reports-pin-save').addEventListener('click', () => {
        const cur = $('wp-booking-reports-pin-current').value.trim();
        const p1 = $('wp-booking-reports-pin-new2').value.trim();
        const p2 = $('wp-booking-reports-pin-confirm2').value.trim();
        const errEl = $('wp-booking-reports-pin-error');
        const fail = m => { errEl.textContent = m; errEl.style.display = 'block'; };
        if (!/^\d{4,8}$/.test(p1)) { fail('El nuevo PIN debe ser numérico de 4 a 8 dígitos.'); return; }
        if (p1 !== p2) { fail('Los PIN nuevos no coinciden.'); return; }
        errEl.style.display = 'none';
        gateCall('set_pin', { pin: p1, currentPin: cur }).then(res => {
            if (res && res.success) {
                closePinModal();
                alert('✅ PIN actualizado correctamente.');
            } else {
                fail((res && res.data && res.data.message) || 'No se pudo actualizar el PIN.');
            }
        }).catch(() => fail('Error de conexión. Intentá de nuevo.'));
    });

    // ---------- arranque ----------
    gateCall('status', {}).then(res => {
        if (res && res.success) {
            if (!res.data.pinConfigured) showGate('setup');
            else if (res.data.unlocked) showContent();
            else showGate('unlock');
        } else {
            showGate('unlock');
            showGateError('No se pudo verificar el estado de la zona.');
        }
    }).catch(() => {
        showGate('unlock');
        showGateError('Error de conexión al verificar el acceso.');
    });
})();
