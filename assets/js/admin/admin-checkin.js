/**
 * Script de Administración: Check-in de Entradas (puerta del evento)
 * Booking Fácil
 *
 * Escaneo QR via API nativa BarcodeDetector (Chrome/Edge/Safari móvil).
 * Si el navegador no la soporta, queda el ingreso manual de código.
 */

document.addEventListener('DOMContentLoaded', function () {
    const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
    const escapeHtml = window.bookingFacilEscapeHtml || function (str) { return str || ''; };

    const codeInput = document.getElementById('wp-booking-checkin-code');
    const lookupBtn = document.getElementById('wp-booking-checkin-btn-lookup');
    const cameraBtn = document.getElementById('wp-booking-checkin-btn-camera');
    const cameraBox = document.getElementById('wp-booking-checkin-camera-box');
    const cameraHint = document.getElementById('wp-booking-checkin-camera-hint');
    const video = document.getElementById('wp-booking-checkin-video');
    const resultBox = document.getElementById('wp-booking-checkin-result');
    const recentBody = document.getElementById('wp-booking-checkin-recent-body');

    let mediaStream = null;
    let scanTimer = null;
    let pendingCode = null;   // código cargado esperando confirmación
    let pendingHolder = '';   // nombre del titular para el mensaje de confirmación
    let pendingMethod = 'code'; // cómo llegó el código: 'qr' (cámara), 'code' (manual), 'list' (botón asistente)
    let lastScan = { code: '', at: 0 };
    let recentEmpty = true;

    const METHOD_ICONS = { qr: '📷', code: '⌨️', list: '⚡' };
    const METHOD_LABELS = { qr: 'QR escaneado', code: 'Código manual', list: 'Acceso rápido (lista)' };
    const adminUser = (window.bookingFacilConfig && window.bookingFacilConfig.admin_user) || '';

    const eventSelect = document.getElementById('wp-booking-checkin-event');
    const attendeesSection = document.getElementById('wp-booking-checkin-attendees');
    const attendeesBody = document.getElementById('wp-booking-checkin-attendees-body');
    const attendeesHint = document.getElementById('wp-booking-checkin-attendees-hint');
    const attendeeSearch = document.getElementById('wp-booking-checkin-attendee-search');
    const attendeeCounts = document.getElementById('wp-booking-checkin-attendee-counts');
    const occupancyLabel = document.getElementById('wp-booking-checkin-occupancy-label');
    const occupancyPct = document.getElementById('wp-booking-checkin-occupancy-pct');
    const progressBar = document.getElementById('wp-booking-checkin-progress-bar');
    const attendeesPager = document.getElementById('wp-booking-checkin-attendees-pager');
    let selectedEventId = '';
    let attendeesData = [];   // lista completa del evento (se filtra en vivo)
    let attendeesStats = null;
    let attendeePage = 1;
    let attendeesEvent = null; // datos del evento para la cabecera del impreso
    const ATTENDEE_PAGE_SIZE = 50;

    // Códigos enmascarados en las tablas: el operador puede reconocerlos
    // pero nadie puede copiar un código completo mirando la pantalla.
    function maskCode(code) {
        const c = String(code || '');
        if (c.length < 8) return '••••••';
        return c.slice(0, 6) + '••••' + c.slice(-3);
    }

    const STATE_MESSAGES = {
        ok: 'Entrada válida. Confirmá el ingreso.',
        order_not_paid: 'La orden todavía no está pagada.',
        already_used: 'Esta entrada YA FUE UTILIZADA.',
        cancelled: 'La entrada u orden fue cancelada.',
        event_inactive: 'El evento no está publicado/activo.',
        wrong_event: 'Esta entrada es de OTRO evento.',
    };

    // Cargar eventos publicados para el selector de puerta.
    // Auto-selecciona el evento en curso hoy (o el más próximo) para evitar errores.
    function loadDoorEvents() {
        if (!eventSelect) return;
        bookingFacilAdminFetch('events', 'GET', { status: 'published', limit: 200 })
            .then(data => {
                const events = (data && data.events) || [];
                const now = Date.now();
                const DAY = 24 * 60 * 60 * 1000;
                events.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

                eventSelect.innerHTML = '<option value="">🌐 Todos los eventos</option>';
                let autoId = '';
                events.forEach(ev => {
                    const start = new Date(ev.startAt).getTime();
                    const end = ev.endAt ? new Date(ev.endAt).getTime() : start + DAY;
                    const opt = document.createElement('option');
                    opt.value = ev.id;
                    const dateLabel = new Date(ev.startAt).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
                    opt.textContent = `${ev.name} — ${dateLabel} hs`;
                    eventSelect.appendChild(opt);
                    // En curso ahora, o el más próximo a futuro si todavía no elegimos uno en curso.
                    if (!autoId && start <= now && now <= end) autoId = String(ev.id);
                    else if (!autoId && start > now) autoId = String(ev.id);
                });
                selectedEventId = autoId;
                eventSelect.value = autoId;
                loadRecentCheckins(); // recargar filtrada por el evento auto-seleccionado
                loadAttendees();
            })
            .catch(() => {
                eventSelect.innerHTML = '<option value="">🌐 Todos los eventos</option>';
            });
    }

    if (eventSelect) {
        eventSelect.addEventListener('change', function () {
            selectedEventId = this.value;
            loadRecentCheckins();
            loadAttendees();
        });
    }
    loadDoorEvents();

    // === Asistentes del evento seleccionado + tasa de ingreso ===
    const ATTENDEE_STATES = {
        waiting: { label: 'Pendiente', cls: 'waiting' },
        used: { label: 'Ingresó', cls: 'used' },
        not_paid: { label: 'Sin pagar', cls: 'not-paid' },
        cancelled: { label: 'Cancelada', cls: 'cancelled' },
    };

    function attendeeStateBadge(a) {
        const s = ATTENDEE_STATES[a.state] || ATTENDEE_STATES.waiting;
        let extra = '';
        let title = '';
        if (a.state === 'used' && a.checkedInAt) {
            extra = ' ' + new Date(a.checkedInAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
            if (a.checkinMethod) extra += ' ' + (METHOD_ICONS[a.checkinMethod] || '');
            title = ` title="${escapeHtml((METHOD_LABELS[a.checkinMethod] || '') + (a.checkedInBy ? ' · ' + a.checkedInBy : ''))}"`;
        }
        return `<span class="wp-booking-attendee-badge wp-booking-attendee-${s.cls}"${title}>${a.state === 'used' ? '✓ ' : ''}${s.label}${extra}</span>`;
    }

    function renderAttendees() {
        if (!attendeesBody) return;
        const q = (attendeeSearch && attendeeSearch.value || '').trim().toLowerCase();
        const filtered = q
            ? attendeesData.filter(a =>
                (a.holderName || '').toLowerCase().includes(q) ||
                (a.holderDocument || '').toLowerCase().includes(q) ||
                (a.code || '').toLowerCase().includes(q))
            : attendeesData;

        // Paginación del render: el vector completo queda en memoria para la
        // búsqueda instantánea por DNI, pero solo se dibuja una página de filas.
        const totalPages = Math.max(1, Math.ceil(filtered.length / ATTENDEE_PAGE_SIZE));
        if (attendeePage > totalPages) attendeePage = totalPages;
        const pageRows = filtered.slice((attendeePage - 1) * ATTENDEE_PAGE_SIZE, attendeePage * ATTENDEE_PAGE_SIZE);

        attendeesBody.innerHTML = '';
        if (filtered.length === 0) {
            attendeesBody.innerHTML = `<tr><td colspan="6" class="wp-booking-events-empty">${q ? 'Sin resultados para esa búsqueda.' : 'Este evento todavía no tiene entradas emitidas.'}</td></tr>`;
        } else {
            pageRows.forEach(a => {
                // Sin QR ni código en mano: el operador puede validar desde la fila.
                const actionBtn = a.state === 'waiting'
                    ? `<button type="button" class="wp-booking-attendee-action-btn wp-booking-attendee-checkin" data-code="${escapeHtml(a.code)}">✓ Ingresar</button>`
                    : `<button type="button" class="wp-booking-attendee-action-btn" data-code="${escapeHtml(a.code)}">Ver</button>`;
                const row = document.createElement('tr');
                row.className = 'wp-booking-attendee-row wp-booking-attendee-row-' + (ATTENDEE_STATES[a.state] || ATTENDEE_STATES.waiting).cls;
                row.innerHTML = `
                    <td>${escapeHtml(a.holderName || '-')}</td>
                    <td>${escapeHtml(a.holderDocument || '-')}</td>
                    <td>${escapeHtml((a.ticketType || {}).name || '-')}</td>
                    <td><code title="Código oculto por seguridad">${escapeHtml(maskCode(a.code))}</code></td>
                    <td>${attendeeStateBadge(a)}</td>
                    <td>${actionBtn}</td>`;
                attendeesBody.appendChild(row);
            });
        }

        // Contadores por estado
        if (attendeeCounts) {
            const c = { waiting: 0, used: 0, not_paid: 0, cancelled: 0 };
            attendeesData.forEach(a => { if (c[a.state] !== undefined) c[a.state]++; });
            attendeeCounts.innerHTML =
                `<span class="wp-booking-attendee-badge wp-booking-attendee-waiting">${c.waiting} pendientes</span>` +
                `<span class="wp-booking-attendee-badge wp-booking-attendee-used">✓ ${c.used} ingresados</span>` +
                (c.not_paid ? `<span class="wp-booking-attendee-badge wp-booking-attendee-not-paid">${c.not_paid} sin pagar</span>` : '') +
                (c.cancelled ? `<span class="wp-booking-attendee-badge wp-booking-attendee-cancelled">${c.cancelled} canceladas</span>` : '');
        }

        renderAttendeePager(filtered.length, totalPages);
    }

    function renderAttendeePager(total, totalPages) {
        if (!attendeesPager) return;
        if (total <= ATTENDEE_PAGE_SIZE) {
            attendeesPager.innerHTML = total > 0 ? `<span class="wp-booking-checkin-pager-info">${total} asistentes</span>` : '';
            return;
        }
        const from = (attendeePage - 1) * ATTENDEE_PAGE_SIZE + 1;
        const to = Math.min(attendeePage * ATTENDEE_PAGE_SIZE, total);
        attendeesPager.innerHTML = `
            <button type="button" class="button wp-booking-checkin-pager-btn" data-page="${attendeePage - 1}" ${attendeePage <= 1 ? 'disabled' : ''}>« Anterior</button>
            <span class="wp-booking-checkin-pager-info">Mostrando ${from}–${to} de ${total} · Página ${attendeePage}/${totalPages}</span>
            <button type="button" class="button wp-booking-checkin-pager-btn" data-page="${attendeePage + 1}" ${attendeePage >= totalPages ? 'disabled' : ''}>Siguiente »</button>`;
    }

    function renderOccupancy() {
        if (!attendeesStats) return;
        const s = attendeesStats;
        if (occupancyLabel) occupancyLabel.textContent = `${s.used} / ${s.valid} ingresados`;
        if (occupancyPct) occupancyPct.textContent = `${s.usedPct}%`;
        if (progressBar) progressBar.style.width = s.usedPct + '%';
    }

    function loadAttendees() {
        if (!attendeesSection) return;
        if (!selectedEventId) {
            attendeesSection.style.display = 'none';
            if (attendeesHint) attendeesHint.style.display = 'block';
            return;
        }
        attendeesSection.style.display = 'block';
        if (attendeesHint) attendeesHint.style.display = 'none';
        if (attendeesBody) {
            attendeesBody.innerHTML = '<tr><td colspan="6" class="wp-booking-events-empty">Cargando asistentes…</td></tr>';
        }
        bookingFacilAdminFetch(`events/${selectedEventId}/attendees`, 'GET')
            .then(data => {
                if (data && data.success) {
                    attendeesData = data.attendees || [];
                    attendeesStats = data.stats || null;
                    attendeesEvent = data.event || null;
                    attendeePage = 1;
                    renderAttendees();
                    renderOccupancy();
                }
            })
            .catch(err => console.error('[Checkin] Error cargando asistentes:', err));
    }

    // Tras confirmar un ingreso, marcar la fila en caliente sin recargar todo.
    function markAttendeeUsed(code) {
        const a = attendeesData.find(x => (x.code || '').toUpperCase() === String(code).toUpperCase());
        if (!a) return;
        a.state = 'used';
        a.checkedInAt = new Date().toISOString();
        a.checkinMethod = pendingMethod;
        a.checkedInBy = adminUser;
        if (attendeesStats) {
            attendeesStats.waiting = Math.max(0, attendeesStats.waiting - 1);
            attendeesStats.used += 1;
            attendeesStats.usedPct = attendeesStats.valid > 0 ? Math.round((attendeesStats.used / attendeesStats.valid) * 100) : 0;
        }
        renderAttendees();
        renderOccupancy();
    }

    if (attendeeSearch) {
        attendeeSearch.addEventListener('input', function () { attendeePage = 1; renderAttendees(); });
    }

    if (attendeesPager) {
        attendeesPager.addEventListener('click', function (e) {
            const btn = e.target.closest('.wp-booking-checkin-pager-btn');
            if (!btn || btn.disabled || !btn.dataset.page) return;
            attendeePage = Number(btn.dataset.page) || 1;
            renderAttendees();
        });
    }

    // Respaldo offline: exportar la lista a Excel antes de ir a la puerta.
    // Si no hay conexión en el ingreso, se busca por DNI/nombre en el archivo.
    const checkinExportBtn = document.getElementById('wp-booking-checkin-btn-export');
    if (checkinExportBtn) {
        checkinExportBtn.addEventListener('click', function () {
            if (!selectedEventId) return;
            const btn = this;
            btn.disabled = true;
            const originalText = btn.textContent;
            btn.textContent = '⏳ Generando...';
            bookingFacilAdminFetch(`events/${selectedEventId}/export`, 'GET')
                .then(data => {
                    if (data && data.success && data.csv) {
                        const blob = new Blob([data.csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = data.filename || 'asistentes.csv';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                    } else {
                        alert((data && data.message) || 'No se pudo generar la exportación.');
                    }
                })
                .catch(err => {
                    console.error('[Checkin] Error exportando:', err);
                    alert('No se pudo conectar con el servidor.');
                })
                .finally(() => {
                    btn.disabled = false;
                    btn.textContent = originalText;
                });
        });
    }

    // Impresión / PDF de la lista de asistentes (respaldo para puerta).
    // Refresca los datos antes de imprimir para incluir ingresos de otras bocas.
    const checkinPrintBtn = document.getElementById('wp-booking-checkin-btn-print');
    if (checkinPrintBtn) {
        checkinPrintBtn.addEventListener('click', function () {
            if (!selectedEventId) return;
            const btn = this;
            btn.disabled = true;
            const originalText = btn.textContent;
            btn.textContent = '⏳ Generando...';
            bookingFacilAdminFetch(`events/${selectedEventId}/attendees`, 'GET')
                .then(data => {
                    if (data && data.success) {
                        printAttendeesList(data.event || attendeesEvent || {}, data.attendees || [], data.stats || null);
                    } else {
                        alert((data && data.message) || 'No se pudo generar la lista.');
                    }
                })
                .catch(err => {
                    console.error('[Checkin] Error imprimiendo:', err);
                    alert('No se pudo conectar con el servidor.');
                })
                .finally(() => {
                    btn.disabled = false;
                    btn.textContent = originalText;
                });
        });
    }

    function printAttendeesList(event, attendees, stats) {
        const esc = v => escapeHtml(String(v === undefined || v === null ? '' : v));
        const cfg = (window.bookingFacilConfig && window.bookingFacilConfig.property_config) || {};
        const propName = cfg.name || 'Booking Fácil';
        const methodLabels = { qr: '📷 QR', code: '⌨️ Código', list: '⚡ Acceso rápido' };
        const stateLabels = { waiting: 'Pendiente', used: 'Ingresó', not_paid: 'Sin pagar', cancelled: 'Cancelada' };
        const timeStr = d => new Date(d).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        const eventDate = event.startAt
            ? new Date(event.startAt).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) +
            ' ' + timeStr(event.startAt) + ' hs'
            : '';
        const venue = [event.venueName, event.venueAddress].filter(Boolean).join(' — ');

        // Ordenar: pendientes primero, luego ingresados, luego el resto.
        const order = { waiting: 0, used: 1, not_paid: 2, cancelled: 3 };
        const sorted = [...attendees].sort((a, b) => (order[a.state] ?? 9) - (order[b.state] ?? 9));

        const rows = sorted.map(a => {
            const checkin = a.state === 'used' && a.checkedInAt
                ? `${timeStr(a.checkedInAt)} hs${a.checkinMethod ? ' · ' + (methodLabels[a.checkinMethod] || a.checkinMethod) : ''}${a.checkedInBy ? ' · ' + esc(a.checkedInBy) : ''}`
                : '—';
            return `<tr class="state-${a.state}">
                <td><code>${esc(a.code)}</code></td>
                <td>${esc((a.ticketType || {}).name || '-')}</td>
                <td><strong>${esc(a.holderName || '-')}</strong></td>
                <td>${esc(a.holderDocument || '-')}</td>
                <td class="st-${a.state}">${esc(stateLabels[a.state] || a.state)}</td>
                <td>${checkin}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="6" class="empty">Este evento todavía no tiene entradas emitidas.</td></tr>';

        const now = new Date();
        const stamp = now.toLocaleDateString('es-AR') + ' ' + timeStr(now);
        const w = window.open('', '_blank');
        if (!w) {
            alert('Por favor habilite los popups en su navegador para imprimir la lista.');
            return;
        }
        w.document.open();
        w.document.write(`<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>Asistentes - ${esc(event.name || 'Evento')} - ${esc(propName)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1f2937; padding: 24px; font-size: 12px; line-height: 1.4; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px; margin-bottom: 14px; }
  .header h1 { font-size: 20px; color: #1e3a8a; }
  .header .subtitle { color: #374151; font-size: 14px; font-weight: 600; margin-top: 2px; }
  .header .meta { text-align: right; color: #6b7280; font-size: 11px; }
  .event-info { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; color: #374151; }
  .stats { display: flex; gap: 18px; margin-bottom: 12px; font-size: 12px; }
  .stats span { background: #f3f4f6; border-radius: 6px; padding: 4px 10px; }
  .stats .used { background: #dcfce7; color: #166534; font-weight: 700; }
  .stats .waiting { background: #fef3c7; color: #92400e; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  thead th { text-align: left; font-size: 10px; text-transform: uppercase; color: #6b7280; border-bottom: 2px solid #e5e7eb; padding: 6px 5px; }
  tbody td { padding: 6px 5px; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
  tbody tr { page-break-inside: avoid; }
  code { font-family: monospace; font-size: 11px; }
  .st-used { color: #166534; font-weight: 700; }
  .st-waiting { color: #92400e; }
  .st-not_paid { color: #b45309; }
  .st-cancelled { color: #9ca3af; text-decoration: line-through; }
  tr.state-used { background: #f0fdf4; }
  td.empty { text-align: center; color: #9ca3af; padding: 24px; }
  .footer { margin-top: 18px; border-top: 1px solid #e5e7eb; padding-top: 8px; font-size: 10px; color: #9ca3af; display: flex; justify-content: space-between; }
  @media print { body { padding: 0; } @page { size: A4 landscape; margin: 12mm; } thead { display: table-header-group; } }
</style></head><body>
  <div class="header">
    <div>
      <h1>${esc(propName)}</h1>
      <div class="subtitle">🎟️ ${esc(event.name || 'Evento')} — Lista de asistentes</div>
    </div>
    <div class="meta">Generado el ${stamp}<br>${esc(adminUser)}</div>
  </div>
  <div class="event-info">
    📅 <strong>${esc(eventDate)}</strong>${venue ? ` &nbsp;·&nbsp; 📍 ${esc(venue)}` : ''}
  </div>
  <div class="stats">
    <span class="used">✓ ${stats ? stats.used : 0} ingresados</span>
    <span class="waiting">${stats ? stats.waiting : 0} pendientes</span>
    ${stats && stats.not_paid ? `<span>${stats.not_paid} sin pagar</span>` : ''}
    ${stats && stats.cancelled ? `<span>${stats.cancelled} canceladas</span>` : ''}
    <span>Total: <strong>${stats ? stats.total : attendees.length}</strong> entradas</span>
    ${stats ? `<span>Ocupación puerta: <strong>${stats.usedPct}%</strong></span>` : ''}
  </div>
  <table>
    <thead><tr><th>Código</th><th>Tipo</th><th>Titular</th><th>DNI</th><th>Estado</th><th>Ingreso</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer"><span>Booking Fácil</span><span>Lista de asistentes para control en puerta</span></div>
<script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };<\/script>
</body></html>`);
        w.document.close();
    }

    // Validación desde la lista: persona sin QR/código → se busca por nombre o DNI
    // y se le da ingreso desde la fila (pasa por el mismo preview + confirmar).
    if (attendeesBody) {
        attendeesBody.addEventListener('click', function (e) {
            const btn = e.target.closest('.wp-booking-attendee-action-btn');
            if (!btn || !btn.dataset.code) return;
            lookupCode(btn.dataset.code, 'list');
            resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    }

    // Carga los ingresos ya confirmados (persistidos) del evento seleccionado.
    function loadRecentCheckins() {
        if (!recentBody) return;
        bookingFacilAdminFetch('events/checkins', 'GET', selectedEventId ? { eventId: selectedEventId, limit: 30 } : { limit: 30 })
            .then(data => {
                const list = (data && data.checkins) || [];
                recentBody.innerHTML = '';
                recentEmpty = list.length === 0;
                if (recentEmpty) {
                    recentBody.innerHTML = '<tr><td colspan="5" class="wp-booking-events-empty">Todavía no hay ingresos registrados' + (selectedEventId ? ' en este evento' : '') + '.</td></tr>';
                    return;
                }
                list.forEach(t => {
                    const time = t.checkedInAt
                        ? new Date(t.checkedInAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                        : '-';
                    const row = document.createElement('tr');
                    row.dataset.code = t.code;
                    row.innerHTML = `
                        <td>${time}</td>
                        <td><code>${escapeHtml(maskCode(t.code))}</code></td>
                        <td>${escapeHtml(t.holderName || '-')}</td>
                        <td>${escapeHtml((t.event || {}).name || '-')}</td>
                        <td class="wp-booking-checkin-ok-text" title="${escapeHtml(METHOD_LABELS[t.checkinMethod] || '')}${t.checkedInBy ? ' · ' + escapeHtml(t.checkedInBy) : ''}">Ingreso OK ${METHOD_ICONS[t.checkinMethod] || ''}</td>`;
                    recentBody.appendChild(row);
                });
            })
            .catch(() => { /* silencioso — la tabla sigue mostrando las de la sesión */ });
    }
    loadRecentCheckins();

    function beep(ok) {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = ok ? 880 : 220;
            gain.gain.value = 0.08;
            osc.start();
            osc.stop(ctx.currentTime + (ok ? 0.12 : 0.35));
        } catch (e) { /* sin audio */ }
    }

    function renderResult(html, cls) {
        resultBox.className = 'wp-booking-checkin-result ' + cls;
        resultBox.innerHTML = html;
    }

    function addRecent(code, holder, eventName, ok, message) {
        if (recentEmpty) {
            recentBody.innerHTML = '';
            recentEmpty = false;
        }
        // Si el mismo código ya está listado (sesión o persistido), se quita y
        // sube al tope con el resultado más reciente — evita filas duplicadas.
        Array.from(recentBody.querySelectorAll('tr')).forEach(tr => {
            if (tr.dataset.code && tr.dataset.code === code) tr.remove();
        });
        const time = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const row = document.createElement('tr');
        row.dataset.code = code;
        row.innerHTML = `
            <td>${time}</td>
            <td><code>${escapeHtml(maskCode(code))}</code></td>
            <td>${escapeHtml(holder || '-')}</td>
            <td>${escapeHtml(eventName || '-')}</td>
            <td class="${ok ? 'wp-booking-checkin-ok-text' : 'wp-booking-checkin-err-text'}">${escapeHtml(message)}</td>`;
        recentBody.prepend(row);
        while (recentBody.children.length > 15) recentBody.removeChild(recentBody.lastChild);
    }

    function renderTicketPreview(ticket, state) {
        const event = ticket.event || {};
        const type = ticket.ticketType || {};
        const stateMsg = STATE_MESSAGES[state] || state;
        const isOk = state === 'ok';
        renderResult(`
            <div class="wp-booking-checkin-ticket">
                <div class="wp-booking-checkin-state ${isOk ? 'ok' : 'err'}">${escapeHtml(stateMsg)}</div>
                <p><strong>${escapeHtml(ticket.holderName || 'Sin titular')}</strong>
                ${ticket.holderDocument ? `<br>DNI: ${escapeHtml(ticket.holderDocument)}` : ''}</p>
                <p><code>${escapeHtml(ticket.code)}</code> — ${escapeHtml(type.name || '')}</p>
                <p class="wp-booking-checkin-event">${escapeHtml(event.name || '')}</p>
                ${state === 'already_used' && ticket.checkedInAt ? `<p class="wp-booking-checkin-used-at">⏱️ Ingresó: ${new Date(ticket.checkedInAt).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} hs</p>` : ''}
                ${isOk ? `<button type="button" id="wp-booking-checkin-confirm" class="button button-primary wp-booking-checkin-confirm-btn">✔️ Confirmar ingreso</button>` : ''}
            </div>`, isOk ? 'wp-booking-checkin-ok' : 'wp-booking-checkin-err');
    }

    function lookupCode(code, method) {
        if (!code) return;
        pendingCode = null;
        pendingHolder = '';
        pendingMethod = method || 'code';
        renderResult('<p>Buscando entrada... <span class="wp-booking-admin-spinner"></span></p>', 'wp-booking-checkin-idle');

        bookingFacilAdminFetch(`events/checkin/${encodeURIComponent(code)}`, 'GET', selectedEventId ? { eventId: selectedEventId } : {})
            .then(data => {
                if (data && data.success && data.ticket) {
                    renderTicketPreview(data.ticket, data.checkinState);
                    if (data.checkinState === 'ok') {
                        pendingCode = code;
                        pendingHolder = data.ticket.holderName || '';
                    } else {
                        beep(false);
                        let msg = STATE_MESSAGES[data.checkinState] || 'Rechazada';
                        // Si ya fue utilizada, mostrar a qué hora ingresó (dato clave en puerta).
                        if (data.checkinState === 'already_used' && data.ticket.checkedInAt) {
                            const used = new Date(data.ticket.checkedInAt);
                            msg = 'Ya ingresó a las ' + used.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
                        }
                        addRecent(code, data.ticket.holderName, (data.ticket.event || {}).name, false, msg);
                    }
                } else {
                    beep(false);
                    renderResult(`<div class="wp-booking-checkin-state err">${escapeHtml((data && data.message) || 'Entrada no encontrada.')}</div>`, 'wp-booking-checkin-err');
                    addRecent(code, null, null, false, (data && data.message) || 'No encontrada');
                }
            })
            .catch(err => {
                console.error('[Checkin] Error buscando entrada:', err);
                renderResult('<div class="wp-booking-checkin-state err">Error de conexión.</div>', 'wp-booking-checkin-err');
            });
    }

    function confirmCheckin(code) {
        renderResult('<p>Confirmando ingreso... <span class="wp-booking-admin-spinner"></span></p>', 'wp-booking-checkin-idle');
        bookingFacilAdminFetch('events/checkin', 'POST', { code, eventId: selectedEventId || undefined, method: pendingMethod, operator: adminUser })
            .then(data => {
                if (data && data.success) {
                    const t = data.ticket || {};
                    beep(true);
                    renderResult(`
                        <div class="wp-booking-checkin-ticket">
                            <div class="wp-booking-checkin-state ok">✔️ INGRESO CONFIRMADO</div>
                            <p><strong>${escapeHtml(t.holderName || '')}</strong></p>
                            <p><code>${escapeHtml(t.code || code)}</code> — ${escapeHtml((t.ticketType || {}).name || '')}</p>
                            <p class="wp-booking-checkin-event">${escapeHtml((t.event || {}).name || '')}</p>
                        </div>`, 'wp-booking-checkin-ok');
                    addRecent(code, t.holderName, (t.event || {}).name, true, 'Ingreso OK ' + (METHOD_ICONS[pendingMethod] || ''));
                    markAttendeeUsed(code); // actualizar lista de asistentes + barra en caliente
                } else {
                    beep(false);
                    renderResult(`<div class="wp-booking-checkin-state err">${escapeHtml((data && data.message) || 'No se pudo confirmar.')}</div>`, 'wp-booking-checkin-err');
                    addRecent(code, null, null, false, (data && data.message) || 'Rechazada');
                }
                pendingCode = null;
                pendingHolder = '';
                codeInput.value = '';
                codeInput.focus();
            })
            .catch(err => {
                console.error('[Checkin] Error confirmando:', err);
                pendingCode = null;
                pendingHolder = '';
                renderResult('<div class="wp-booking-checkin-state err">Error de conexión.</div>', 'wp-booking-checkin-err');
            });
    }

    // === Ingreso manual ===
    lookupBtn.addEventListener('click', () => lookupCode(codeInput.value.trim().toUpperCase(), 'code'));
    codeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            lookupCode(this.value.trim().toUpperCase(), 'code');
        }
    });

    // Delegación: botón "Confirmar ingreso" dentro del resultado
    resultBox.addEventListener('click', function (e) {
        if (e.target.closest('#wp-booking-checkin-confirm') && pendingCode) {
            if (!confirm(`¿Confirmar ingreso de la entrada ${pendingCode}${pendingHolder ? ' de ' + pendingHolder : ''}? Se marcará como UTILIZADA y esta acción no se puede deshacer.`)) {
                return;
            }
            confirmCheckin(pendingCode);
        }
    });

    // === Cámara (BarcodeDetector) ===
    function stopCamera() {
        if (scanTimer) { clearInterval(scanTimer); scanTimer = null; }
        if (mediaStream) {
            mediaStream.getTracks().forEach(t => t.stop());
            mediaStream = null;
        }
        cameraBox.style.display = 'none';
        cameraBtn.textContent = '📷 Activar cámara';
    }

    async function startCamera() {
        if (!('BarcodeDetector' in window)) {
            cameraHint.style.display = 'block';
            return;
        }
        try {
            const detector = new BarcodeDetector({ formats: ['qr_code'] });
            mediaStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            video.srcObject = mediaStream;
            await video.play();
            cameraBox.style.display = 'block';
            cameraBtn.textContent = '⏹️ Detener cámara';

            scanTimer = setInterval(async () => {
                if (!mediaStream) return;
                try {
                    const codes = await detector.detect(video);
                    if (codes.length > 0) {
                        const raw = String(codes[0].rawValue || '').trim();
                        // El QR puede contener el código directo o una URL con ?code=BF-XXXX
                        const match = raw.match(/(BF-[A-Za-z0-9]+)/i);
                        const code = (match ? match[1] : raw).toUpperCase();
                        const now = Date.now();
                        if (code && (code !== lastScan.code || now - lastScan.at > 3000)) {
                            lastScan = { code, at: now };
                            codeInput.value = code;
                            lookupCode(code, 'qr');
                        }
                    }
                } catch (e) { /* frame sin QR legible */ }
            }, 400);
        } catch (err) {
            console.error('[Checkin] No se pudo acceder a la cámara:', err);
            cameraHint.textContent = 'No se pudo acceder a la cámara. Revisá los permisos del navegador.';
            cameraHint.style.display = 'block';
            stopCamera();
        }
    }

    cameraBtn.addEventListener('click', function () {
        if (mediaStream) {
            stopCamera();
        } else {
            cameraHint.style.display = 'none';
            cameraHint.textContent = 'Este navegador no soporta lectura de QR nativa. Usá el ingreso manual.';
            startCamera();
        }
    });

    codeInput.focus();
});
