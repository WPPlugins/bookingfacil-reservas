/**
 * Script de Administración: Gestión de Eventos y Entradas
 * Booking Fácil
 */

document.addEventListener('DOMContentLoaded', function () {
    const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
    const escapeHtml = window.bookingFacilEscapeHtml || function (str) { return str || ''; };

    // === Elementos principales ===
    const tableBody = document.getElementById('wp-booking-events-table-body');
    const paginationContainer = document.getElementById('wp-booking-events-pagination');
    const searchInput = document.getElementById('wp-booking-events-search');
    const searchClearBtn = document.getElementById('wp-booking-events-search-clear');
    const refreshBtn = document.getElementById('wp-booking-events-btn-refresh');
    const addEventBtn = document.getElementById('wp-booking-events-btn-add');
    const filterTabs = document.querySelectorAll('.wp-booking-tab-btn');

    // Modal evento
    const eventModal = document.getElementById('wp-booking-event-modal');
    const eventModalClose = document.getElementById('wp-booking-event-modal-close');
    const eventBtnCancel = document.getElementById('wp-booking-event-btn-cancel');
    const eventForm = document.getElementById('wp-booking-event-form');
    const eventModalTitle = document.getElementById('wp-booking-event-modal-title');
    const eventFormError = document.getElementById('wp-booking-event-form-error');

    // Modal tipos de entrada
    const ttModal = document.getElementById('wp-booking-ticket-types-modal');
    const ttModalClose = document.getElementById('wp-booking-tt-modal-close');
    const ttTableBody = document.getElementById('wp-booking-tt-table-body');
    const ttForm = document.getElementById('wp-booking-tt-form');
    const ttFormTitle = document.getElementById('wp-booking-tt-form-title');
    const ttFormError = document.getElementById('wp-booking-tt-form-error');
    const ttBtnReset = document.getElementById('wp-booking-tt-btn-reset');
    const ttEventName = document.getElementById('wp-booking-tt-event-name');
    const ttIsMultiple = document.getElementById('wp-booking-tt-is-multiple');
    const ttMultipleWrap = document.getElementById('wp-booking-tt-multiple-wrap');
    const ttAttendeesPerTicket = document.getElementById('wp-booking-tt-attendees-per-ticket');
    const ttAddCustomFieldBtn = document.getElementById('wp-booking-tt-add-custom-field');
    const ttCustomFieldsContainer = document.getElementById('wp-booking-tt-custom-fields-container');
    let currentCustomFields = [];

    // Modal órdenes
    const ordersModal = document.getElementById('wp-booking-event-orders-modal');
    const ordersModalClose = document.getElementById('wp-booking-orders-modal-close');
    const ordersBtnClose = document.getElementById('wp-booking-orders-btn-close');
    const ordersTableBody = document.getElementById('wp-booking-orders-table-body');
    const ordersPagination = document.getElementById('wp-booking-orders-pagination');
    const orderTicketsBody = document.getElementById('wp-booking-order-tickets-body');
    const ordersEventName = document.getElementById('wp-booking-orders-event-name');
    const ordersSearchInput = document.getElementById('wp-booking-orders-search');
    const ordersStatusSel = document.getElementById('wp-booking-orders-status');
    const ordersCountEl = document.getElementById('wp-booking-orders-count');
    const orderDetailHead = document.getElementById('wp-booking-order-detail-head');

    // Modal reporte
    const reportModal = document.getElementById('wp-booking-event-report-modal');
    const reportModalClose = document.getElementById('wp-booking-report-modal-close');
    const reportBtnClose = document.getElementById('wp-booking-report-btn-close');
    const reportEventName = document.getElementById('wp-booking-report-event-name');
    const reportBody = document.getElementById('wp-booking-report-body');

    // === Estado local ===
    let currentStatus = '';
    let currentSearch = '';
    let currentPage = 1;
    let searchDebounce = null;
    let loadedEvents = [];
    let currentTrial = (window.bookingFacilConfig && window.bookingFacilConfig.trial) || null;
    let currentEvent = null;       // evento abierto en modal de tipos
    let currentOrdersEvent = null; // evento abierto en modal de órdenes
    let ordersPage = 1;
    let loadedOrders = [];
    let ordersSearchText = '';
    let ordersStatusValue = '';
    let ordersSearchDebounce = null;
    let selectedOrderId = null;
    let mpConnected = true; // se actualiza con mp/oauth/status al iniciar

    // Vincula pares de fechas: el "fin" no puede ser anterior al "inicio".
    // Si el inicio cambia por encima del fin cargado, el fin se reajusta.
    function linkDateRange(startId, endId) {
        const s = document.getElementById(startId);
        const e = document.getElementById(endId);
        if (!s || !e) return;
        const sync = () => {
            e.min = s.value || '';
            if (e.value && s.value && e.value < s.value) e.value = s.value;
        };
        s.addEventListener('change', sync);
        s.addEventListener('input', sync);
        s._syncRange = sync; // reutilizable al precargar valores en el modal
    }
    linkDateRange('wp-booking-event-start-at', 'wp-booking-event-end-at');
    linkDateRange('wp-booking-event-sales-start', 'wp-booking-event-sales-end');

    // Consultar una vez si el owner tiene Mercado Pago conectado (para el aviso
    // en el modal de tipos: las entradas pagas solo se venden online con MP).
    const ttMpWarning = document.getElementById('wp-booking-tt-mp-warning');
    bookingFacilAdminFetch('mp/oauth/status', 'GET')
        .then(data => {
            mpConnected = !!(data && data.connected);
        })
        .catch(() => { /* si falla, asumimos conectado para no molestar */ });

    // === Galería de imágenes (wp.media, máx 6 — la 1ª es la portada) ===
    const MAX_EVENT_IMAGES = 6;
    const selectImagesBtn = document.getElementById('wp-booking-event-select-images');
    const imagesPreview = document.getElementById('wp-booking-event-images-preview');
    const galleryJsonInput = document.getElementById('wp-booking-event-gallery-json');
    let selectedEventImages = [];

    function updateEventImagesPreview() {
        if (!imagesPreview || !galleryJsonInput) return;
        imagesPreview.innerHTML = '';
        galleryJsonInput.value = JSON.stringify(selectedEventImages);
        selectedEventImages.forEach((url, index) => {
            const div = document.createElement('div');
            div.className = 'wp-booking-event-img-thumb' + (index === 0 ? ' is-cover' : '');
            div.style.backgroundImage = `url('${url}')`;
            if (index === 0) {
                const tag = document.createElement('span');
                tag.className = 'wp-booking-event-img-cover-tag';
                tag.textContent = 'Portada';
                div.appendChild(tag);
            }
            const removeBtn = document.createElement('span');
            removeBtn.className = 'wp-booking-event-img-remove';
            removeBtn.innerHTML = '&times;';
            removeBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                selectedEventImages.splice(index, 1);
                updateEventImagesPreview();
            });
            div.appendChild(removeBtn);
            imagesPreview.appendChild(div);
        });
    }

    if (selectImagesBtn) {
        selectImagesBtn.addEventListener('click', function (e) {
            e.preventDefault();
            const mediaUploader = wp.media({
                title: `Seleccionar Imágenes del Evento (Máx. ${MAX_EVENT_IMAGES})`,
                button: { text: 'Usar estas imágenes' },
                multiple: 'add',
                library: { type: 'image' }
            });
            mediaUploader.on('select', function () {
                mediaUploader.state().get('selection').toJSON().forEach(attachment => {
                    if (!selectedEventImages.includes(attachment.url) && selectedEventImages.length < MAX_EVENT_IMAGES) {
                        selectedEventImages.push(attachment.url);
                    }
                });
                updateEventImagesPreview();
            });
            mediaUploader.open();
        });
    }

    // === Documentos y Enlaces Descargables (PDF / Imagen / Link) ===
    const addAttachmentFileBtn = document.getElementById('wp-booking-event-add-attachment-file');
    const addAttachmentLinkBtn = document.getElementById('wp-booking-event-add-attachment-link');
    const attachmentsListEl = document.getElementById('wp-booking-event-attachments-list');
    const attachmentsJsonInput = document.getElementById('wp-booking-event-attachments-json');
    let selectedEventAttachments = [];

    function updateEventAttachmentsList() {
        if (!attachmentsListEl || !attachmentsJsonInput) return;
        attachmentsJsonInput.value = JSON.stringify(selectedEventAttachments);
        if (!selectedEventAttachments.length) {
            attachmentsListEl.innerHTML = '<span class="wp-booking-hint" style="font-style:italic;">No hay documentos ni enlaces agregados aún.</span>';
            return;
        }
        attachmentsListEl.innerHTML = selectedEventAttachments.map((att, idx) => {
            const icon = att.type === 'pdf' ? '📄' : (att.type === 'image' ? '🖼️' : '🔗');
            const isLink = att.type === 'link';
            return `
                <div class="wp-booking-event-att-row" data-index="${idx}" style="display:flex; gap:8px; align-items:center; margin-bottom:8px; background:rgba(0,0,0,0.2); padding:8px 10px; border-radius:6px; border:1px solid rgba(255,255,255,0.06);">
                    <span style="font-size:16px; width:24px; text-align:center;">${icon}</span>
                    <input type="text" class="wp-booking-att-title" data-index="${idx}" placeholder="Título visible (ej: Ficha Médica / Reglamento)" value="${escapeHtml(att.title || '')}" style="flex:1;" />
                    <input type="text" class="wp-booking-att-url" data-index="${idx}" placeholder="https://..." value="${escapeHtml(att.url || '')}" ${isLink ? '' : 'readonly'} style="flex:1.2; ${isLink ? '' : 'color:#888;'}" />
                    ${att.url ? `<a href="${escapeHtml(att.url)}" target="_blank" rel="noopener noreferrer" class="button button-small" title="Probar enlace">↗</a>` : ''}
                    <button type="button" class="button button-small wp-booking-att-remove" data-index="${idx}" style="color:#f87171;" title="Eliminar">&times;</button>
                </div>`;
        }).join('');
    }

    if (attachmentsListEl) {
        attachmentsListEl.addEventListener('input', function (e) {
            const idx = Number(e.target.dataset.index);
            if (isNaN(idx) || !selectedEventAttachments[idx]) return;
            if (e.target.classList.contains('wp-booking-att-title')) {
                selectedEventAttachments[idx].title = e.target.value;
                if (attachmentsJsonInput) attachmentsJsonInput.value = JSON.stringify(selectedEventAttachments);
            } else if (e.target.classList.contains('wp-booking-att-url')) {
                selectedEventAttachments[idx].url = e.target.value;
                if (attachmentsJsonInput) attachmentsJsonInput.value = JSON.stringify(selectedEventAttachments);
            }
        });

        attachmentsListEl.addEventListener('click', function (e) {
            const removeBtn = e.target.closest('.wp-booking-att-remove');
            if (removeBtn) {
                const idx = Number(removeBtn.dataset.index);
                if (!isNaN(idx) && selectedEventAttachments[idx]) {
                    selectedEventAttachments.splice(idx, 1);
                    updateEventAttachmentsList();
                }
            }
        });
    }

    if (addAttachmentFileBtn) {
        addAttachmentFileBtn.addEventListener('click', function (e) {
            e.preventDefault();
            const mediaUploader = wp.media({
                title: 'Seleccionar Documento del Evento (PDF o Imagen)',
                button: { text: 'Usar este archivo' },
                multiple: false,
            });
            mediaUploader.on('select', function () {
                const attachment = mediaUploader.state().get('selection').first().toJSON();
                if (attachment && attachment.url) {
                    const isPdf = attachment.subtype === 'pdf' || (attachment.url && attachment.url.toLowerCase().endsWith('.pdf'));
                    selectedEventAttachments.push({
                        id: 'att_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                        title: attachment.title || attachment.filename || 'Documento adjunto',
                        url: attachment.url,
                        type: isPdf ? 'pdf' : 'image',
                    });
                    updateEventAttachmentsList();
                }
            });
            mediaUploader.open();
        });
    }

    if (addAttachmentLinkBtn) {
        addAttachmentLinkBtn.addEventListener('click', function (e) {
            e.preventDefault();
            selectedEventAttachments.push({
                id: 'att_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                title: '',
                url: '',
                type: 'link',
            });
            updateEventAttachmentsList();
        });
    }

    const STATUS_LABELS = {
        draft: 'Borrador',
        published: 'Publicado',
        cancelled: 'Cancelado',
        finished: 'Finalizado',
    };
    const STATUS_CLASSES = {
        draft: 'wp-booking-badge-draft',
        published: 'wp-booking-badge-published',
        cancelled: 'wp-booking-badge-cancelled',
        finished: 'wp-booking-badge-finished',
    };

    function formatDateTime(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return String(dateStr);
        return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
            ' ' + d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    }

    function formatMoney(amount) {
        const num = Number(amount) || 0;
        return '$' + num.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    }

    function toLocalInputValue(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function statusBadge(status) {
        const label = STATUS_LABELS[status] || status || '-';
        const cls = STATUS_CLASSES[status] || '';
        return `<span class="wp-booking-event-badge ${cls}">${escapeHtml(label)}</span>`;
    }

    // === 1. LISTADO DE EVENTOS ===
    function loadEvents(page = 1) {
        currentPage = page;
        tableBody.innerHTML = `
            <tr><td colspan="8" class="wp-booking-events-loading" style="text-align:center;padding:30px;">
                Cargando eventos... <span class="wp-booking-admin-spinner"></span>
            </td></tr>`;

        const queryParams = { page: currentPage, limit: 25 };
        if (currentStatus) queryParams.status = currentStatus;
        if (currentSearch) queryParams.search = currentSearch;

        bookingFacilAdminFetch('events', 'GET', queryParams)
            .then(data => {
                if (data && data.success) {
                    loadedEvents = data.events || [];
                    if (data.trial) currentTrial = data.trial;
                    renderTable(loadedEvents);
                    renderPagination(data.page, data.totalPages);
                } else {
                    renderEmpty((data && data.message) || 'Error al cargar los eventos.');
                }
            })
            .catch(err => {
                console.error('[Events] Error cargando eventos:', err);
                renderEmpty('No se pudo conectar con el servidor.');
            });
    }

    function renderEmpty(message) {
        tableBody.innerHTML = `<tr><td colspan="8" class="wp-booking-events-empty">${escapeHtml(message)}</td></tr>`;
        paginationContainer.innerHTML = '';
    }

    function renderTable(events) {
        if (!events.length) {
            renderEmpty('No hay eventos para mostrar. Creá el primero con "Nuevo Evento".');
            return;
        }
        tableBody.innerHTML = events.map(ev => {
            const trialCap = (currentTrial && currentTrial.isTrial && currentTrial.ticketsLimit !== null) ? Number(currentTrial.ticketsLimit) : null;
            const effCap = ev.effectiveCapacity !== undefined && ev.effectiveCapacity !== null
                ? ev.effectiveCapacity
                : (trialCap !== null && ev.totalCapacity ? Math.min(Number(ev.totalCapacity), trialCap) : (ev.totalCapacity || trialCap));
            const isCappedByTrial = trialCap !== null && (!ev.totalCapacity || Number(ev.totalCapacity) > trialCap);
            const capHtml = effCap
                ? `${escapeHtml(String(ev.soldTickets || 0))} / ${escapeHtml(String(effCap))}${isCappedByTrial ? `<br><small style="color:#fbbf24;font-size:11px;">(tope prueba: ${escapeHtml(String(trialCap))})</small>` : ''}`
                : `${escapeHtml(String(ev.soldTickets || 0))}`;
            const canDelete = (ev.soldTickets || 0) === 0;
            const thumb = ev.image
                ? `<div class="wp-booking-event-thumb" style="background-image:url('${escapeHtml(ev.image)}');"></div>`
                : `<div class="wp-booking-event-thumb wp-booking-event-thumb--empty">🎪</div>`;
            return `
            <tr data-event-id="${ev.id}">
                <td class="wp-booking-events-thumb-col">${thumb}</td>
                <td><strong>${escapeHtml(ev.name)}</strong></td>
                <td>${escapeHtml(formatDateTime(ev.startAt))}</td>
                <td>${escapeHtml(ev.venueName || '-')}</td>
                <td>${statusBadge(ev.status)}</td>
                <td>${capHtml}</td>
                <td>${formatMoney(ev.revenue)}</td>
                <td class="wp-booking-events-actions">
                    <button type="button" class="button wp-booking-ev-btn-edit" data-id="${ev.id}" title="Editar">✏️</button>
                    <button type="button" class="button wp-booking-ev-btn-types" data-id="${ev.id}" title="Tipos de entrada">🎟️</button>
                    <button type="button" class="button wp-booking-ev-btn-orders" data-id="${ev.id}" title="Órdenes">📋</button>
                    <button type="button" class="button wp-booking-ev-btn-report" data-id="${ev.id}" title="Reporte">📊</button>
                    ${ev.status === 'published' ? `<button type="button" class="button wp-booking-ev-btn-shortcode" data-id="${ev.id}" title="Copiar shortcode">🔗</button>` : ''}
                    ${canDelete ? `<button type="button" class="button wp-booking-ev-btn-delete" data-id="${ev.id}" title="Eliminar">🗑️</button>` : ''}
                </td>
            </tr>`;
        }).join('');
    }

    function renderPagination(page, totalPages) {
        if (!totalPages || totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }
        let html = '';
        for (let i = 1; i <= totalPages; i++) {
            html += `<button type="button" class="button wp-booking-page-btn${i === page ? ' active' : ''}" data-page="${i}">${i}</button>`;
        }
        paginationContainer.innerHTML = html;
    }

    // === 2. MODAL EVENTO ===
    function openEventModal(ev) {
        eventForm.reset();
        eventFormError.style.display = 'none';
        document.getElementById('wp-booking-event-id').value = ev ? ev.id : '';
        document.getElementById('wp-booking-event-name').value = ev ? ev.name : '';
        // Descripción (wp_editor): el ID usa underscores (WP no permite guiones).
        // Escribir tanto el textarea como TinyMCE para cubrir modo Visual y Código.
        const descVal = ev ? (ev.description || '') : '';
        const descTa = document.getElementById('wpbooking_event_description');
        if (descTa) descTa.value = descVal;
        const descEditor = window.tinymce ? tinymce.get('wpbooking_event_description') : null;
        if (descEditor) {
            // El contenido puede venir en formato "post" de WP (saltos \n en vez de
            // <p>). switchEditors.wpautop los convierte a párrafos para el modo
            // Visual — igual que WP al cambiar de la pestaña Código a Visual.
            const visualDesc = (window.switchEditors && switchEditors.wpautop)
                ? switchEditors.wpautop(descVal)
                : descVal;
            descEditor.setContent(visualDesc);
        }
        document.getElementById('wp-booking-event-venue-name').value = ev ? (ev.venueName || '') : '';
        document.getElementById('wp-booking-event-venue-address').value = ev ? (ev.venueAddress || '') : '';
        document.getElementById('wp-booking-event-start-at').value = ev ? toLocalInputValue(ev.startAt) : '';
        document.getElementById('wp-booking-event-end-at').value = ev ? toLocalInputValue(ev.endAt) : '';
        document.getElementById('wp-booking-event-sales-start').value = ev ? toLocalInputValue(ev.salesStartAt) : '';
        document.getElementById('wp-booking-event-sales-end').value = ev ? toLocalInputValue(ev.salesEndAt) : '';
        // Refrescar los min de los pares de fechas con los valores precargados.
        ['wp-booking-event-start-at', 'wp-booking-event-sales-start'].forEach((id) => {
            const el = document.getElementById(id);
            if (el && el._syncRange) el._syncRange();
        });
        const capInput = document.getElementById('wp-booking-event-total-capacity');
        const trialCap = (currentTrial && currentTrial.isTrial && currentTrial.ticketsLimit !== null) ? Number(currentTrial.ticketsLimit) : null;
        if (capInput) {
            if (trialCap !== null) {
                capInput.max = String(trialCap);
                capInput.placeholder = `Máx. ${trialCap} en prueba`;
                capInput.value = ev && ev.totalCapacity ? Math.min(Number(ev.totalCapacity), trialCap) : String(trialCap);
            } else {
                capInput.removeAttribute('max');
                capInput.placeholder = 'Vacío = ilimitado';
                capInput.value = ev && ev.totalCapacity ? ev.totalCapacity : '';
            }
        }
        document.getElementById('wp-booking-event-max-free').value = ev ? (ev.maxFreeTicketsPerEmail || 1) : 1;
        document.getElementById('wp-booking-event-require-doc').checked = ev ? !!ev.requireHolderDocument : false;
        document.getElementById('wp-booking-event-status').value = ev ? ev.status : 'draft';
        document.getElementById('wp-booking-event-video-url').value = ev ? (ev.videoUrl || '') : '';
        document.getElementById('wp-booking-event-latitude').value = ev && ev.latitude !== null && ev.latitude !== undefined ? ev.latitude : '';
        document.getElementById('wp-booking-event-longitude').value = ev && ev.longitude !== null && ev.longitude !== undefined ? ev.longitude : '';

        // Galería: viene como JSON string del backend; si no hay galería pero sí portada, la usamos.
        let galleryArr = [];
        try { galleryArr = ev && ev.gallery ? JSON.parse(ev.gallery) : []; } catch (e) { galleryArr = []; }
        if (!galleryArr.length && ev && ev.image) galleryArr = [ev.image];
        selectedEventImages = galleryArr;
        updateEventImagesPreview();

        // Documentos / Enlaces adjuntos
        let attsArr = [];
        if (ev && ev.attachments) {
            if (Array.isArray(ev.attachments)) attsArr = ev.attachments;
            else {
                try { attsArr = JSON.parse(ev.attachments); } catch (e) { attsArr = []; }
            }
        }
        selectedEventAttachments = Array.isArray(attsArr) ? attsArr : [];
        updateEventAttachmentsList();

        eventModalTitle.textContent = ev ? 'Editar Evento' : 'Nuevo Evento';
        eventModal.style.display = 'flex';
    }

    function closeEventModal() {
        eventModal.style.display = 'none';
    }

    function showEventError(msg) {
        eventFormError.textContent = msg;
        eventFormError.style.display = 'block';
    }

    // datetime-local → ISO UTC interpretando el valor en la TZ del navegador
    // del admin. Así el backend guarda el instante correcto sin importar la TZ
    // del proceso Node (producción puede correr en UTC).
    function isoLocal(id) {
        const v = document.getElementById(id).value;
        if (!v) return null;
        const d = new Date(v);
        return isNaN(d.getTime()) ? null : d.toISOString();
    }

    function getEventDescription() {
        // wp.editor.getContent resuelve el contenido tanto en modo Visual como Código.
        if (window.wp && wp.editor && typeof wp.editor.getContent === 'function') {
            return (wp.editor.getContent('wpbooking_event_description') || '').trim() || null;
        }
        const mce = window.tinymce ? tinymce.get('wpbooking_event_description') : null;
        if (mce) return (mce.getContent() || '').trim() || null;
        const ta = document.getElementById('wpbooking_event_description');
        return ta ? (ta.value.trim() || null) : null;
    }

    eventForm.addEventListener('submit', function (e) {
        e.preventDefault();
        eventFormError.style.display = 'none';

        const id = document.getElementById('wp-booking-event-id').value;
        const payload = {
            name: document.getElementById('wp-booking-event-name').value.trim(),
            description: getEventDescription(),
            venueName: document.getElementById('wp-booking-event-venue-name').value.trim() || null,
            venueAddress: document.getElementById('wp-booking-event-venue-address').value.trim() || null,
            startAt: isoLocal('wp-booking-event-start-at'),
            endAt: isoLocal('wp-booking-event-end-at'),
            salesStartAt: isoLocal('wp-booking-event-sales-start'),
            salesEndAt: isoLocal('wp-booking-event-sales-end'),
            totalCapacity: document.getElementById('wp-booking-event-total-capacity').value || null,
            maxFreeTicketsPerEmail: Number(document.getElementById('wp-booking-event-max-free').value) || 1,
            requireHolderDocument: document.getElementById('wp-booking-event-require-doc').checked,
            status: document.getElementById('wp-booking-event-status').value,
            gallery: selectedEventImages,
            attachments: selectedEventAttachments,
            videoUrl: document.getElementById('wp-booking-event-video-url').value.trim() || null,
            latitude: document.getElementById('wp-booking-event-latitude').value !== '' ? document.getElementById('wp-booking-event-latitude').value : null,
            longitude: document.getElementById('wp-booking-event-longitude').value !== '' ? document.getElementById('wp-booking-event-longitude').value : null,
        };

        if (!payload.name || !payload.startAt) {
            showEventError('El nombre y la fecha de inicio son obligatorios.');
            return;
        }

        const saveBtn = document.getElementById('wp-booking-event-btn-save');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Guardando...';

        const endpoint = id ? `events/${id}` : 'events';
        const method = id ? 'PUT' : 'POST';

        bookingFacilAdminFetch(endpoint, method, payload)
            .then(data => {
                if (data && data.success) {
                    closeEventModal();
                    loadEvents(currentPage);
                } else {
                    showEventError((data && data.message) || 'No se pudo guardar el evento.');
                }
            })
            .catch(err => {
                console.error('[Events] Error guardando evento:', err);
                showEventError('No se pudo conectar con el servidor.');
            })
            .finally(() => {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Guardar Evento';
            });
    });

    // === 3. TIPOS DE ENTRADA ===
    function openTicketTypesModal(eventId) {
        ttFormError.style.display = 'none';
        bookingFacilAdminFetch(`events/${eventId}`, 'GET')
            .then(data => {
                if (!data || !data.success) {
                    alert((data && data.message) || 'No se pudo cargar el evento.');
                    return;
                }
                currentEvent = data.event;
                ttEventName.textContent = currentEvent.name + ' — ' + formatDateTime(currentEvent.startAt);
                renderTicketTypes(currentEvent.ticketTypes || []);
                resetTtForm();
                if (ttMpWarning) ttMpWarning.style.display = mpConnected ? 'none' : 'block';
                ttModal.style.display = 'flex';
            })
            .catch(err => {
                console.error('[Events] Error cargando tipos:', err);
                alert('No se pudo conectar con el servidor.');
            });
    }

    const ttCapacityBar = document.getElementById('wp-booking-tt-capacity-bar');

    function renderCapacityBar(types) {
        if (!currentEvent) return;
        const total = Number(currentEvent.totalCapacity) || 0;
        const assigned = types.reduce((sum, t) => sum + (Number(t.capacity) || 0), 0);
        const unlimitedCount = types.filter(t => !t.capacity).length;

        if (!total) {
            ttCapacityBar.style.display = 'block';
            ttCapacityBar.className = 'wp-booking-tt-capacity-bar wp-booking-tt-capacity-unlimited';
            ttCapacityBar.innerHTML = `🎟️ <strong>Cupo del evento: ilimitado</strong>` +
                (assigned ? ` — Asignado a tipos: <strong>${assigned}</strong>` : '') +
                (unlimitedCount ? ` — ${unlimitedCount} tipo(s) sin límite propio` : '');
            return;
        }

        const remaining = total - assigned;
        const pct = Math.min(100, Math.round((assigned / total) * 100));
        const stateCls = remaining <= 0 ? 'is-full' : (remaining <= total * 0.2 ? 'is-low' : 'is-ok');
        ttCapacityBar.style.display = 'block';
        ttCapacityBar.className = 'wp-booking-tt-capacity-bar ' + stateCls;
        ttCapacityBar.innerHTML = `
            <div class="wp-booking-tt-capacity-info">
                <span>Cupo del evento: <strong>${total}</strong></span>
                <span>Asignado: <strong>${assigned}</strong></span>
                <span>Restante: <strong>${remaining > 0 ? remaining : 0}</strong></span>
                ${unlimitedCount ? `<span class="wp-booking-tt-capacity-note">${unlimitedCount} tipo(s) sin límite propio</span>` : ''}
            </div>
            <div class="wp-booking-tt-capacity-track">
                <div class="wp-booking-tt-capacity-fill" style="width:${pct}%"></div>
            </div>
            ${remaining <= 0 ? '<div class="wp-booking-tt-capacity-warn">⚠️ Cupo total ya asignado a los tipos.</div>' : ''}`;
    }

    // Preview en vivo: al escribir el cupo del formulario, la barra proyecta
    // el asignado incluyendo el tipo en edición/alta (sin guardar todavía).
    const ttCapacityInput = document.getElementById('wp-booking-tt-capacity');
    if (ttCapacityInput) {
        ttCapacityInput.addEventListener('input', function () {
            if (!currentEvent) return;
            const editingId = Number(document.getElementById('wp-booking-tt-id').value) || null;
            const newCap = Number(this.value) || 0;
            const projected = (currentEvent.ticketTypes || []).map(t =>
                editingId && t.id === editingId ? { ...t, capacity: newCap || null } : t
            );
            if (!editingId && newCap > 0) projected.push({ capacity: newCap });
            renderCapacityBar(projected);
        });
    }

    if (ttIsMultiple) {
        ttIsMultiple.addEventListener('change', function () {
            if (ttMultipleWrap) ttMultipleWrap.style.display = this.checked ? 'block' : 'none';
        });
    }

    function renderCustomFieldsEditor() {
        if (!ttCustomFieldsContainer) return;
        if (!currentCustomFields.length) {
            ttCustomFieldsContainer.innerHTML = '<div style="font-size:12px;color:#94a3b8;font-style:italic;padding:4px 0;">Sin campos adicionales. Solo se solicitará Nombre y DNI del asistente.</div>';
            return;
        }
        ttCustomFieldsContainer.innerHTML = currentCustomFields.map(function (field, fIdx) {
            return `
                <div class="wp-booking-custom-field-row" data-idx="${fIdx}">
                    <div class="wp-booking-cf-top-row">
                        <input type="text" class="regular-text wp-booking-cf-label" placeholder="Nombre del campo (ej: Año de nacimiento, Talle)" value="${escapeHtml(field.label || '')}">
                        <select class="wp-booking-cf-type">
                            <option value="text" ${field.type === 'text' ? 'selected' : ''}>Texto</option>
                            <option value="number" ${field.type === 'number' ? 'selected' : ''}>Número</option>
                            <option value="select" ${field.type === 'select' ? 'selected' : ''}>Opciones</option>
                        </select>
                        <label class="wp-booking-cf-req-label">
                            <input type="checkbox" class="wp-booking-cf-required" ${field.required !== false ? 'checked' : ''}> Obligatorio
                        </label>
                        <button type="button" class="wp-booking-cf-delete" title="Eliminar campo">&times;</button>
                    </div>
                    <div class="wp-booking-cf-options-wrap" style="display:${field.type === 'select' ? 'flex' : 'none'};">
                        <span>Opciones (separadas por coma):</span>
                        <input type="text" class="regular-text wp-booking-cf-options" placeholder="Ej: S, M, L, XL, XXL" value="${escapeHtml((field.options || []).join(', '))}">
                    </div>
                </div>
            `;
        }).join('');
    }

    if (ttAddCustomFieldBtn) {
        ttAddCustomFieldBtn.addEventListener('click', function () {
            const newId = 'cf_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
            currentCustomFields.push({ id: newId, label: '', type: 'text', required: true, options: [] });
            renderCustomFieldsEditor();
        });
    }

    if (ttCustomFieldsContainer) {
        ttCustomFieldsContainer.addEventListener('input', function (e) {
            const row = e.target.closest('.wp-booking-custom-field-row');
            if (!row) return;
            const idx = Number(row.dataset.idx);
            if (e.target.classList.contains('wp-booking-cf-label')) {
                currentCustomFields[idx].label = e.target.value;
            } else if (e.target.classList.contains('wp-booking-cf-options')) {
                currentCustomFields[idx].options = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
            }
        });
        ttCustomFieldsContainer.addEventListener('change', function (e) {
            const row = e.target.closest('.wp-booking-custom-field-row');
            if (!row) return;
            const idx = Number(row.dataset.idx);
            if (e.target.classList.contains('wp-booking-cf-type')) {
                currentCustomFields[idx].type = e.target.value;
                const optWrap = row.querySelector('.wp-booking-cf-options-wrap');
                if (optWrap) optWrap.style.display = e.target.value === 'select' ? 'flex' : 'none';
            } else if (e.target.classList.contains('wp-booking-cf-required')) {
                currentCustomFields[idx].required = e.target.checked;
            }
        });
        ttCustomFieldsContainer.addEventListener('click', function (e) {
            const delBtn = e.target.closest('.wp-booking-cf-delete');
            if (!delBtn) return;
            const row = delBtn.closest('.wp-booking-custom-field-row');
            if (!row) return;
            const idx = Number(row.dataset.idx);
            currentCustomFields.splice(idx, 1);
            renderCustomFieldsEditor();
        });
    }

    function renderTicketTypes(types) {
        renderCapacityBar(types);
        if (!types.length) {
            ttTableBody.innerHTML = `<tr><td colspan="6" class="wp-booking-events-empty">Sin tipos de entrada. Creá el primero abajo.</td></tr>`;
            return;
        }
        const sorted = [...types].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        ttTableBody.innerHTML = sorted.map(t => {
            const multBadge = (t.attendeesPerTicket || 1) > 1
                ? `<span style="display:inline-block;font-size:11px;background:#dbeafe;color:#1e40af;padding:1px 5px;border-radius:4px;margin-left:4px;">👥 ${t.attendeesPerTicket} pers./entrada</span>`
                : '';
            const customBadge = t.customFields && t.customFields.length > 0
                ? `<span style="display:inline-block;font-size:11px;background:#f3e8ff;color:#6b21a8;padding:1px 5px;border-radius:4px;margin-left:4px;">📋 ${t.customFields.length} campos</span>`
                : '';
            return `
            <tr>
                <td><strong>${escapeHtml(t.name)}</strong>${multBadge}${customBadge}${t.description ? `<br><small>${escapeHtml(t.description)}</small>` : ''}</td>
                <td>${Number(t.price) > 0 ? formatMoney(t.price) : 'Gratis'}</td>
                <td>${t.capacity ? t.capacity : 'Ilimitado'}</td>
                <td>${t.maxPerOrder || 10}</td>
                <td>${t.isActive ? '✅' : '⛔'}</td>
                <td>
                    <button type="button" class="button wp-booking-tt-btn-edit" data-id="${t.id}">✏️</button>
                    <button type="button" class="button wp-booking-tt-btn-delete" data-id="${t.id}">🗑️</button>
                </td>
            </tr>`;
        }).join('');
    }

    function resetTtForm() {
        ttForm.reset();
        document.getElementById('wp-booking-tt-id').value = '';
        document.getElementById('wp-booking-tt-max-per-order').value = 10;
        document.getElementById('wp-booking-tt-sort').value = 0;
        document.getElementById('wp-booking-tt-active').checked = true;
        if (ttIsMultiple) ttIsMultiple.checked = false;
        if (ttMultipleWrap) ttMultipleWrap.style.display = 'none';
        if (ttAttendeesPerTicket) ttAttendeesPerTicket.value = 2;
        currentCustomFields = [];
        renderCustomFieldsEditor();
        ttFormTitle.textContent = 'Nuevo tipo de entrada';
        ttFormTitle.classList.remove('editing');
        ttFormError.style.display = 'none';
    }

    function showTtError(msg) {
        ttFormError.textContent = msg;
        ttFormError.style.display = 'block';
    }

    function reloadCurrentEventTypes() {
        if (!currentEvent) return;
        bookingFacilAdminFetch(`events/${currentEvent.id}`, 'GET').then(data => {
            if (data && data.success) {
                currentEvent = data.event;
                renderTicketTypes(currentEvent.ticketTypes || []);
            }
        });
    }

    ttForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!currentEvent) return;
        ttFormError.style.display = 'none';

        const typeId = document.getElementById('wp-booking-tt-id').value;
        const payload = {
            name: document.getElementById('wp-booking-tt-name').value.trim(),
            description: document.getElementById('wp-booking-tt-desc').value.trim() || null,
            price: Number(document.getElementById('wp-booking-tt-price').value) || 0,
            capacity: document.getElementById('wp-booking-tt-capacity').value || null,
            maxPerOrder: Number(document.getElementById('wp-booking-tt-max-per-order').value) || 10,
            sortOrder: Number(document.getElementById('wp-booking-tt-sort').value) || 0,
            isActive: document.getElementById('wp-booking-tt-active').checked,
            attendeesPerTicket: (ttIsMultiple && ttIsMultiple.checked) ? Math.max(2, parseInt(ttAttendeesPerTicket.value, 10) || 2) : 1,
            customFields: currentCustomFields.filter(f => f.label.trim()),
        };
        if (!payload.name) {
            showTtError('El nombre del tipo de entrada es obligatorio.');
            return;
        }

        // No dejar superar el cupo total del evento con la suma de tipos
        const eventCap = Number(currentEvent.totalCapacity) || 0;
        if (eventCap > 0 && payload.capacity) {
            const editingId = Number(typeId) || null;
            const assigned = (currentEvent.ticketTypes || [])
                .filter(t => t.id !== editingId)
                .reduce((sum, t) => sum + (Number(t.capacity) || 0), 0);
            if (assigned + Number(payload.capacity) > eventCap) {
                const remaining = eventCap - assigned;
                showTtError(`Supera la capacidad del evento. Ya hay ${assigned} asignadas de ${eventCap}; te quedan ${remaining} para este tipo.`);
                return;
            }
        }

        // El máximo por orden no puede superar el cupo propio del tipo
        if (payload.capacity && payload.maxPerOrder > Number(payload.capacity)) {
            showTtError(`El máximo por orden (${payload.maxPerOrder}) no puede superar el cupo del tipo (${payload.capacity}).`);
            return;
        }

        const endpoint = typeId ? `events/ticket-types/${typeId}` : `events/${currentEvent.id}/ticket-types`;
        const method = typeId ? 'PUT' : 'POST';

        bookingFacilAdminFetch(endpoint, method, payload)
            .then(data => {
                if (data && data.success) {
                    resetTtForm();
                    reloadCurrentEventTypes();
                    loadEvents(currentPage);
                } else {
                    showTtError((data && data.message) || 'No se pudo guardar el tipo de entrada.');
                }
            })
            .catch(err => {
                console.error('[Events] Error guardando tipo:', err);
                showTtError('No se pudo conectar con el servidor.');
            });
    });

    // === 4. ÓRDENES ===
    function openOrdersModal(eventId, page = 1) {
        const ev = loadedEvents.find(e => e.id === eventId);
        currentOrdersEvent = ev || { id: eventId, name: 'Evento #' + eventId };
        ordersEventName.textContent = currentOrdersEvent.name;
        ordersSearchText = '';
        ordersStatusValue = '';
        selectedOrderId = null;
        if (ordersSearchInput) ordersSearchInput.value = '';
        if (ordersStatusSel) ordersStatusSel.value = '';
        if (ordersCountEl) ordersCountEl.textContent = '';
        orderDetailHead.innerHTML = '<p class="wp-booking-events-empty">Seleccioná una orden para ver sus entradas.</p>';
        orderTicketsBody.innerHTML = '';
        ordersModal.style.display = 'flex';
        loadOrders(eventId, page);
    }

    function loadOrders(eventId, page = 1) {
        ordersPage = page;
        const params = { page, limit: 10 };
        if (ordersSearchText) params.search = ordersSearchText;
        if (ordersStatusValue) params.status = ordersStatusValue;
        ordersTableBody.innerHTML = `<tr><td colspan="5" class="wp-booking-events-loading" style="text-align:center;padding:20px;">Cargando órdenes...</td></tr>`;
        bookingFacilAdminFetch(`events/${eventId}/orders`, 'GET', params)
            .then(data => {
                if (data && data.success) {
                    loadedOrders = data.orders || [];
                    renderOrders(loadedOrders);
                    renderOrdersPagination(data.page, data.totalPages);
                    if (selectedOrderId) {
                        const updatedSel = loadedOrders.find(o => o.id === selectedOrderId);
                        if (updatedSel) renderOrderTickets(updatedSel);
                    }
                    if (ordersCountEl) {
                        const filtered = ordersSearchText || ordersStatusValue ? ' (filtrado)' : '';
                        ordersCountEl.textContent = `${data.total} orden(es)${filtered}`;
                    }
                } else {
                    ordersTableBody.innerHTML = `<tr><td colspan="5" class="wp-booking-events-empty">${escapeHtml((data && data.message) || 'Error al cargar órdenes.')}</td></tr>`;
                }
            })
            .catch(err => {
                console.error('[Events] Error cargando órdenes:', err);
                ordersTableBody.innerHTML = `<tr><td colspan="5" class="wp-booking-events-empty">No se pudo conectar con el servidor.</td></tr>`;
            });
    }

    function renderOrders(orders) {
        if (!orders.length) {
            ordersTableBody.innerHTML = `<tr><td colspan="5" class="wp-booking-events-empty">Sin órdenes para mostrar.</td></tr>`;
            ordersPagination.innerHTML = '';
            return;
        }
        const orderStatusBadge = { paid: '✅ Paga', pending: '⏳ Pendiente', cancelled: '❌ Cancelada' };
        const methodBadge = { mercadopago: '💳 MP', free: '🆓 Gratis', cash: '💵 Efectivo', transfer: '🏦 Transf.', courtesy: '🎁 Cortesía', other: '🏷️ Otro' };
        ordersTableBody.innerHTML = orders.map(o => `
            <tr data-order-id="${o.id}" class="wp-booking-order-row${o.id === selectedOrderId ? ' selected' : ''}" style="cursor:pointer;">
                <td>${o.id}</td>
                <td>
                    <strong>${escapeHtml(o.buyerName)}</strong><br>
                    <small class="wp-booking-order-email">${escapeHtml(o.buyerEmail)}</small>
                </td>
                <td>${(o.tickets || []).length}</td>
                <td>${formatMoney(o.totalAmount)}</td>
                <td>${orderStatusBadge[o.status] || escapeHtml(o.status)}<br><small class="wp-booking-order-method">${methodBadge[o.paymentMethod] || escapeHtml(o.paymentMethod || '')}${o.paymentNote ? ` (${escapeHtml(o.paymentNote)})` : ''}</small></td>
            </tr>`).join('');
    }

    function renderOrderTickets(order) {
        selectedOrderId = order.id;
        ordersTableBody.querySelectorAll('.wp-booking-order-row').forEach(r => {
            r.classList.toggle('selected', Number(r.dataset.orderId) === order.id);
        });

        const orderStatusBadge = { paid: '✅ Paga', pending: '⏳ Pendiente', cancelled: '❌ Cancelada' };
        const methodBadge = { mercadopago: '💳 Mercado Pago', free: '🆓 Gratis', cash: '💵 Efectivo', transfer: '🏦 Transferencia', courtesy: '🎁 Cortesía', other: '🏷️ Otro' };
        const hasUsed = (order.tickets || []).some(t => t.status === 'used');
        const canConfirm = order.status === 'pending';
        const canCancel = order.status !== 'cancelled' && !hasUsed;
        const actionsHtml = (canConfirm || canCancel)
            ? `<div class="wp-booking-order-detail-actions">
                ${canConfirm ? `<button type="button" class="button wp-booking-order-btn-confirm" data-id="${order.id}" title="Confirmar pago y enviar QR">✅ Confirmar pago</button>` : ''}
                ${canCancel ? `<button type="button" class="button wp-booking-order-btn-cancel" data-id="${order.id}" title="Cancelar orden">❌ Cancelar orden</button>` : ''}
               </div>`
            : '';
        const statusNoticeHtml = order.status === 'pending'
            ? `<div class="wp-booking-order-notice-pending">⏳ <strong>Pago pendiente:</strong> si ya recibiste o verificaste el pago, podés confirmarlo manualmente para activar las entradas y enviar los QR por email al comprador.</div>`
            : (order.status === 'cancelled'
                ? `<div class="wp-booking-order-notice-cancelled">❌ <strong>Orden cancelada:</strong> anulación definitiva, no puede revertirse a pendiente ni confirmarse.</div>`
                : '');
        orderDetailHead.innerHTML = `
            <div class="wp-booking-order-detail-title"><span>Orden #${order.id} <small>${escapeHtml(formatDateTime(order.createdAt))}</small></span>
                ${actionsHtml}
            </div>
            <div class="wp-booking-order-detail-meta">
                <div><strong>${escapeHtml(order.buyerName)}</strong>${order.buyerDocument ? ` · DNI ${escapeHtml(order.buyerDocument)}` : ''}</div>
                <div>${escapeHtml(order.buyerEmail)}${order.buyerPhone ? ` · 📞 ${escapeHtml(order.buyerPhone)}` : ''}</div>
                <div>${orderStatusBadge[order.status] || escapeHtml(order.status)} · ${methodBadge[order.paymentMethod] || escapeHtml(order.paymentMethod || '')} · ${formatMoney(order.totalAmount)}</div>
                ${order.paymentNote ? `<div style="margin-top:6px; padding:4px 8px; background:rgba(255,255,255,0.06); border-radius:6px; display:inline-block; font-size:12px;">📝 <strong>Ref / Nota:</strong> ${escapeHtml(order.paymentNote)}</div>` : ''}
            </div>
            ${statusNoticeHtml}`;

        const tickets = order.tickets || [];
        if (!tickets.length) {
            orderTicketsBody.innerHTML = `<tr><td colspan="6" class="wp-booking-events-empty">La orden no tiene entradas.</td></tr>`;
            return;
        }
        const ticketStatusBadge = { issued: '🎫 Emitida', used: '✔️ Usada', cancelled: '❌ Cancelada' };
        orderTicketsBody.innerHTML = tickets.map(t => {
            const attBadge = (t.attendeeIndex && Number(t.attendeeIndex) > 0)
                ? `<span style="font-size:11px;color:#2563eb;margin-left:4px;">(Integrante ${Number(t.attendeeIndex) + 1})</span>`
                : '';
            let extraHtml = '<span style="color:#94a3b8;">—</span>';
            if (t.customData && Object.keys(t.customData).length > 0) {
                extraHtml = Object.entries(t.customData).map(([k, v]) => `<div><strong style="color:#64748b;">${escapeHtml(k)}:</strong> ${escapeHtml(String(v))}</div>`).join('');
            }
            return `
            <tr>
                <td><code>${escapeHtml(t.code)}</code></td>
                <td>${escapeHtml((t.ticketType && t.ticketType.name) || '-')}${attBadge}</td>
                <td><strong>${escapeHtml(t.holderName || '-')}</strong></td>
                <td>${escapeHtml(t.holderDocument || '-')}</td>
                <td style="font-size:12px;">${extraHtml}</td>
                <td>${ticketStatusBadge[t.status] || escapeHtml(t.status)}</td>
            </tr>`;
        }).join('');
    }

    function renderOrdersPagination(page, totalPages) {
        if (!totalPages || totalPages <= 1) {
            ordersPagination.innerHTML = '';
            return;
        }
        let html = `<button type="button" class="button wp-booking-order-page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>« Anterior</button>`;
        for (let i = 1; i <= totalPages; i++) {
            html += `<button type="button" class="button wp-booking-order-page-btn${i === page ? ' active' : ''}" data-page="${i}">${i}</button>`;
        }
        html += `<button type="button" class="button wp-booking-order-page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>Siguiente »</button>`;
        ordersPagination.innerHTML = html;
    }

    // === 4b. REPORTE DEL EVENTO ===
    function openReportModal(eventId) {
        const ev = loadedEvents.find(e => e.id === eventId);
        reportEventName.textContent = ev ? ev.name : 'Evento #' + eventId;
        reportBody.innerHTML = '<p class="wp-booking-events-loading" style="text-align:center;padding:30px;">Generando reporte...</p>';
        reportModal.style.display = 'flex';
        bookingFacilAdminFetch(`events/${eventId}/report`, 'GET')
            .then(data => {
                if (data && data.success) {
                    renderReport(data);
                } else {
                    reportBody.innerHTML = `<p class="wp-booking-events-empty">${escapeHtml((data && data.message) || 'Error al generar el reporte.')}</p>`;
                }
            })
            .catch(err => {
                console.error('[Events] Error en reporte:', err);
                reportBody.innerHTML = '<p class="wp-booking-events-empty">No se pudo conectar con el servidor.</p>';
            });
    }

    function renderReport(data) {
        const t = data.totals || {};
        const cap = data.event && data.event.totalCapacity;
        const byType = data.byType || [];
        const byDay = data.byDay || [];
        const maxDayTickets = Math.max(1, ...byDay.map(d => d.tickets));

        const cards = [
            { label: 'Entradas vendidas', value: t.sold ?? 0, icon: '🎫' },
            { label: 'Restan por vender', value: t.remaining != null ? t.remaining : '∞', icon: '📦' },
            { label: 'Ocupación', value: t.occupancyPct != null ? t.occupancyPct + '%' : '—', icon: '📈' },
            { label: 'Recaudado', value: formatMoney(t.revenue || 0), icon: '💰' },
            { label: 'Check-ins', value: t.used ?? 0, icon: '🚪' },
            { label: 'Órdenes (pagas)', value: t.paidOrders ?? 0, icon: '🧾' },
        ];

        const typeRows = byType.map(x => `
            <tr>
                <td><strong>${escapeHtml(x.name)}</strong>${x.isActive ? '' : ' <small>(inactivo)</small>'}</td>
                <td>${formatMoney(x.price)}</td>
                <td>${x.sold}</td>
                <td>${x.used}</td>
                <td>${x.remaining != null ? x.remaining : '∞'}</td>
                <td>${formatMoney(x.revenue)}</td>
            </tr>`).join('');

        const dayBars = byDay.length ? byDay.map(d => `
            <div class="wp-booking-report-day">
                <span class="wp-booking-report-day-label">${escapeHtml(formatDateShort(d.day))}</span>
                <div class="wp-booking-report-bar wp-booking-report-bar-day">
                    <span style="width:${Math.round((d.tickets / maxDayTickets) * 100)}%"></span>
                </div>
                <span class="wp-booking-report-day-num">${d.tickets} 🎫 · ${formatMoney(d.revenue)}</span>
            </div>`).join('') : '<p class="wp-booking-events-empty">Sin ventas registradas todavía.</p>';

        reportBody.innerHTML = `
            <div class="wp-booking-report-cards">
                ${cards.map(c => `
                    <div class="wp-booking-report-card">
                        <div class="wp-booking-report-card-icon">${c.icon}</div>
                        <div class="wp-booking-report-card-value">${c.value}</div>
                        <div class="wp-booking-report-card-label">${c.label}</div>
                    </div>`).join('')}
            </div>

            ${cap ? `<div class="wp-booking-report-progress">
                <div class="wp-booking-report-progress-track">
                    <span style="width:${Math.min(100, t.occupancyPct || 0)}%"></span>
                </div>
                <small>${t.sold} de ${cap} entradas vendidas${t.pendingOrders ? ` · ${t.pendingOrders} orden(es) pendiente(s)` : ''}</small>
            </div>` : `<p style="color:#a1a1aa;font-size:13px;">Cupo del evento: ilimitado.${t.pendingOrders ? ` · ${t.pendingOrders} orden(es) pendiente(s)` : ''}</p>`}

            <div class="wp-booking-report-grid">
                <div class="wp-booking-report-col">
                    <h4 class="wp-booking-tt-form-title">Ventas por tipo de entrada</h4>
                    <div class="wp-booking-events-table-wrap">
                        <table class="wp-booking-admin-table widefat striped wp-booking-tt-table">
                            <thead>
                                <tr>
                                    <th>Tipo</th><th>Precio</th><th>Vendidas</th><th>Usadas</th><th>Restan</th><th>Recaudado</th>
                                </tr>
                            </thead>
                            <tbody>${typeRows || '<tr><td colspan="6" class="wp-booking-events-empty">Sin tipos de entrada.</td></tr>'}</tbody>
                        </table>
                    </div>
                </div>
                <div class="wp-booking-report-col">
                    <h4 class="wp-booking-tt-form-title">Ventas por día</h4>
                    <div class="wp-booking-report-chart">${dayBars}</div>
                </div>
            </div>`;
    }

    function formatDateShort(iso) {
        const d = new Date(iso + 'T00:00:00');
        return isNaN(d) ? iso : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
    }

    // === 5. EVENTOS / LISTENERS ===
    filterTabs.forEach(btn => {
        btn.addEventListener('click', function () {
            filterTabs.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentStatus = this.dataset.status;
            loadEvents(1);
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', function () {
            currentSearch = this.value.trim();
            searchClearBtn.style.display = currentSearch ? 'inline-block' : 'none';
            clearTimeout(searchDebounce);
            searchDebounce = setTimeout(() => loadEvents(1), 400);
        });
    }
    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', function () {
            searchInput.value = '';
            currentSearch = '';
            this.style.display = 'none';
            loadEvents(1);
        });
    }
    if (refreshBtn) refreshBtn.addEventListener('click', () => loadEvents(currentPage));
    if (addEventBtn) addEventBtn.addEventListener('click', () => openEventModal(null));

    eventModalClose.addEventListener('click', closeEventModal);
    eventBtnCancel.addEventListener('click', closeEventModal);
    ttModalClose.addEventListener('click', () => { ttModal.style.display = 'none'; });
    ttBtnReset.addEventListener('click', resetTtForm);
    ordersModalClose.addEventListener('click', () => { ordersModal.style.display = 'none'; });
    ordersBtnClose.addEventListener('click', () => { ordersModal.style.display = 'none'; });
    reportModalClose.addEventListener('click', () => { reportModal.style.display = 'none'; });
    reportBtnClose.addEventListener('click', () => { reportModal.style.display = 'none'; });

    // Cierre de modales al clickear el fondo
    [eventModal, ttModal, ordersModal, reportModal].forEach(modal => {
        modal.addEventListener('click', function (e) {
            if (e.target === modal) modal.style.display = 'none';
        });
    });

    // Delegación: acciones de la tabla de eventos
    tableBody.addEventListener('click', function (e) {
        const editBtn = e.target.closest('.wp-booking-ev-btn-edit');
        const typesBtn = e.target.closest('.wp-booking-ev-btn-types');
        const ordersBtn = e.target.closest('.wp-booking-ev-btn-orders');
        const deleteBtn = e.target.closest('.wp-booking-ev-btn-delete');

        const reportBtn = e.target.closest('.wp-booking-ev-btn-report');
        const shortcodeBtn = e.target.closest('.wp-booking-ev-btn-shortcode');
        if (shortcodeBtn) {
            const code = `[booking_facil_event id="${shortcodeBtn.dataset.id}"]`;
            const done = () => {
                shortcodeBtn.textContent = '✓';
                setTimeout(() => { shortcodeBtn.textContent = '🔗'; }, 1500);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(done).catch(() => { prompt('Copiá el shortcode:', code); });
            } else {
                prompt('Copiá el shortcode:', code);
            }
            return;
        }
        if (editBtn) {
            const ev = loadedEvents.find(x => x.id === Number(editBtn.dataset.id));
            if (ev) openEventModal(ev);
        } else if (reportBtn) {
            openReportModal(Number(reportBtn.dataset.id));
        } else if (typesBtn) {
            openTicketTypesModal(Number(typesBtn.dataset.id));
        } else if (ordersBtn) {
            openOrdersModal(Number(ordersBtn.dataset.id));
        } else if (deleteBtn) {
            const ev = loadedEvents.find(x => x.id === Number(deleteBtn.dataset.id));
            if (ev && confirm(`¿Eliminar el evento "${ev.name}"? Esta acción no se puede deshacer.`)) {
                bookingFacilAdminFetch(`events/${ev.id}`, 'DELETE')
                    .then(data => {
                        if (data && data.success) {
                            loadEvents(currentPage);
                        } else {
                            alert((data && data.message) || 'No se pudo eliminar el evento.');
                        }
                    })
                    .catch(err => {
                        console.error('[Events] Error eliminando:', err);
                        alert('No se pudo conectar con el servidor.');
                    });
            }
        }
    });

    // Delegación: paginado de eventos
    paginationContainer.addEventListener('click', function (e) {
        const btn = e.target.closest('.wp-booking-page-btn');
        if (btn) loadEvents(Number(btn.dataset.page));
    });

    // Delegación: acciones de tipos de entrada
    ttTableBody.addEventListener('click', function (e) {
        const editBtn = e.target.closest('.wp-booking-tt-btn-edit');
        const deleteBtn = e.target.closest('.wp-booking-tt-btn-delete');

        if (editBtn && currentEvent) {
            const t = (currentEvent.ticketTypes || []).find(x => x.id === Number(editBtn.dataset.id));
            if (t) {
                document.getElementById('wp-booking-tt-id').value = t.id;
                document.getElementById('wp-booking-tt-name').value = t.name;
                document.getElementById('wp-booking-tt-desc').value = t.description || '';
                document.getElementById('wp-booking-tt-price').value = t.price;
                document.getElementById('wp-booking-tt-capacity').value = t.capacity || '';
                document.getElementById('wp-booking-tt-max-per-order').value = t.maxPerOrder || 10;
                document.getElementById('wp-booking-tt-sort').value = t.sortOrder || 0;
                document.getElementById('wp-booking-tt-active').checked = !!t.isActive;
                const isMult = (t.attendeesPerTicket || 1) > 1;
                if (ttIsMultiple) ttIsMultiple.checked = isMult;
                if (ttMultipleWrap) ttMultipleWrap.style.display = isMult ? 'block' : 'none';
                if (ttAttendeesPerTicket) ttAttendeesPerTicket.value = t.attendeesPerTicket && t.attendeesPerTicket > 1 ? t.attendeesPerTicket : 2;
                currentCustomFields = Array.isArray(t.customFields) ? JSON.parse(JSON.stringify(t.customFields)) : [];
                renderCustomFieldsEditor();
                ttFormTitle.textContent = `Editando: ${t.name}`;
                ttFormTitle.classList.add('editing');
            }
        } else if (deleteBtn) {
            if (confirm('¿Eliminar este tipo de entrada? Solo es posible si no tiene ventas.')) {
                bookingFacilAdminFetch(`events/ticket-types/${deleteBtn.dataset.id}`, 'DELETE')
                    .then(data => {
                        if (data && data.success) {
                            reloadCurrentEventTypes();
                            loadEvents(currentPage);
                        } else {
                            alert((data && data.message) || 'No se pudo eliminar el tipo.');
                        }
                    })
                    .catch(err => {
                        console.error('[Events] Error eliminando tipo:', err);
                        alert('No se pudo conectar con el servidor.');
                    });
            }
        }
    });

    // Delegación: click en orden → muestra sus entradas; paginado de órdenes
    ordersTableBody.addEventListener('click', function (e) {
        const row = e.target.closest('.wp-booking-order-row');
        if (!row) return;
        const orderId = Number(row.dataset.orderId);
        const order = loadedOrders.find(o => o.id === orderId);
        if (order) renderOrderTickets(order);
    });

    ordersPagination.addEventListener('click', function (e) {
        const btn = e.target.closest('.wp-booking-order-page-btn');
        if (btn && !btn.disabled && currentOrdersEvent) loadOrders(currentOrdersEvent.id, Number(btn.dataset.page));
    });

    // Delegación: confirmar pago o cancelar orden desde el panel de detalle
    orderDetailHead.addEventListener('click', function (e) {
        const confirmBtn = e.target.closest('.wp-booking-order-btn-confirm');
        if (confirmBtn) {
            const orderId = Number(confirmBtn.dataset.id);
            const order = loadedOrders.find(o => o.id === orderId);
            if (!order || order.status !== 'pending') return;
            const msg = `¿Confirmar pago de la orden #${orderId} de ${order.buyerName} (${formatMoney(order.totalAmount)})? Se activarán sus ${(order.tickets || []).length} entrada(s) y se enviará automáticamente el email con los códigos QR a ${order.buyerEmail}.`;
            if (!confirm(msg)) return;
            confirmBtn.disabled = true;
            confirmBtn.textContent = '⏳ Confirmando...';
            bookingFacilAdminFetch(`events/orders/${orderId}/confirm`, 'POST', {})
                .then(data => {
                    if (data && data.success) {
                        loadOrders(currentOrdersEvent.id, ordersPage);
                        loadEvents(currentPage);
                    } else {
                        alert((data && data.message) || 'No se pudo confirmar la orden.');
                        confirmBtn.disabled = false;
                        confirmBtn.textContent = '✅ Confirmar pago';
                    }
                })
                .catch(err => {
                    console.error('[Events] Error confirmando orden:', err);
                    alert('No se pudo conectar con el servidor.');
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = '✅ Confirmar pago';
                });
            return;
        }

        const cancelBtn = e.target.closest('.wp-booking-order-btn-cancel');
        if (!cancelBtn) return;
        const orderId = Number(cancelBtn.dataset.id);
        const order = loadedOrders.find(o => o.id === orderId);
        if (!order) return;
        const warn = order.status === 'paid'
            ? `La orden #${orderId} está PAGA (${formatMoney(order.totalAmount)}). Cancelarla anula sus entradas de forma definitiva — la devolución del dinero se gestiona aparte. ¿Continuar?`
            : `¿Cancelar la orden #${orderId}? Sus entradas quedarán anuladas de forma definitiva y liberarán cupo.`;
        if (!confirm(warn)) return;
        cancelBtn.disabled = true;
        cancelBtn.textContent = '⏳ Cancelando...';
        bookingFacilAdminFetch(`events/orders/${orderId}/cancel`, 'POST', {})
            .then(data => {
                if (data && data.success) {
                    selectedOrderId = null;
                    loadOrders(currentOrdersEvent.id, ordersPage);
                    orderDetailHead.innerHTML = '<p class="wp-booking-events-empty">Orden cancelada. Seleccioná otra orden.</p>';
                    orderTicketsBody.innerHTML = '';
                    loadEvents(currentPage); // refresca vendidas/recaudado de la tabla
                } else {
                    alert((data && data.message) || 'No se pudo cancelar la orden.');
                    cancelBtn.disabled = false;
                    cancelBtn.textContent = '❌ Cancelar orden';
                }
            })
            .catch(err => {
                console.error('[Events] Error cancelando orden:', err);
                alert('No se pudo conectar con el servidor.');
                cancelBtn.disabled = false;
                cancelBtn.textContent = '❌ Cancelar orden';
            });
    });

    if (ordersSearchInput) {
        ordersSearchInput.addEventListener('input', function () {
            ordersSearchText = this.value.trim();
            clearTimeout(ordersSearchDebounce);
            ordersSearchDebounce = setTimeout(() => {
                if (currentOrdersEvent) loadOrders(currentOrdersEvent.id, 1);
            }, 400);
        });
    }
    if (ordersStatusSel) {
        ordersStatusSel.addEventListener('change', function () {
            ordersStatusValue = this.value;
            if (currentOrdersEvent) loadOrders(currentOrdersEvent.id, 1);
        });
    }

    // Exportar inscripciones a Excel (CSV con filtros actuales aplicados)
    const ordersExportBtn = document.getElementById('wp-booking-btn-export-orders');
    if (ordersExportBtn) {
        ordersExportBtn.addEventListener('click', function () {
            if (!currentOrdersEvent) return;
            const btn = this;
            btn.disabled = true;
            const originalText = btn.textContent;
            btn.textContent = '⏳ Generando...';
            const params = {};
            if (ordersSearchText) params.search = ordersSearchText;
            if (ordersStatusValue) params.status = ordersStatusValue;
            bookingFacilAdminFetch(`events/${currentOrdersEvent.id}/export`, 'GET', params)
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
                    console.error('[Events] Error exportando:', err);
                    alert('No se pudo conectar con el servidor.');
                })
                .finally(() => {
                    btn.disabled = false;
                    btn.textContent = originalText;
                });
        });
    }

    // Impresión / PDF de la lista de asistentes (documento propio, A4 horizontal).
    // Trae TODOS los tickets del evento (sin paginar) desde el endpoint de asistentes.
    const ordersPrintBtn = document.getElementById('wp-booking-btn-print-orders');
    if (ordersPrintBtn) {
        ordersPrintBtn.addEventListener('click', function () {
            if (!currentOrdersEvent) return;
            const btn = this;
            btn.disabled = true;
            const originalText = btn.textContent;
            btn.textContent = '⏳ Generando...';
            bookingFacilAdminFetch(`events/${currentOrdersEvent.id}/attendees`, 'GET')
                .then(data => {
                    if (data && data.success) {
                        printAttendeesList(data.event || currentOrdersEvent, data.attendees || [], data.stats || null);
                    } else {
                        alert((data && data.message) || 'No se pudo generar la lista.');
                    }
                })
                .catch(err => {
                    console.error('[Events] Error imprimiendo:', err);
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

            const tt = a.ticketType || {};
            const isMult = (Number(tt.attendeesPerTicket) || 1) > 1;
            const multBadge = isMult
                ? `<br><small style="color:#0284c7;font-weight:600;">(Integrante ${(Number(a.attendeeIndex) || 0) + 1}/${tt.attendeesPerTicket})</small>`
                : '';

            let customDataHtml = '—';
            if (a.customData && typeof a.customData === 'object' && Object.keys(a.customData).length > 0) {
                const cfDefs = Array.isArray(tt.customFields) ? tt.customFields : [];
                const cfMap = new Map(cfDefs.map(cf => [cf.id, cf.label]));
                const items = Object.entries(a.customData)
                    .filter(([_, v]) => v !== undefined && v !== null && String(v).trim() !== '')
                    .map(([k, v]) => `<strong>${esc(cfMap.get(k) || k)}:</strong> ${esc(v)}`);
                if (items.length > 0) {
                    customDataHtml = `<div style="font-size:11px;line-height:1.3;">${items.join('<br>')}</div>`;
                }
            }

            return `<tr class="state-${a.state}">
                <td><code>${esc(a.code)}</code></td>
                <td>${esc(tt.name || '-')}${multBadge}</td>
                <td><strong>${esc(a.holderName || '-')}</strong></td>
                <td>${esc(a.holderDocument || '-')}</td>
                <td>${customDataHtml}</td>
                <td class="st-${a.state}">${esc(stateLabels[a.state] || a.state)}</td>
                <td>${checkin}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="7" class="empty">Este evento todavía no tiene entradas emitidas.</td></tr>';

        const now = new Date();
        const stamp = now.toLocaleDateString('es-AR') + ' ' + timeStr(now);
        const w = window.open('', '_blank');
        if (!w) {
            alert('Por favor habilite los popups en su navegador para imprimir la lista.');
            return;
        }
        w.document.open();
        w.document.write(`<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>Asistentes - ${esc(event.name)} - ${esc(propName)}</title>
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
      <div class="subtitle">🎟️ ${esc(event.name)} — Lista de asistentes</div>
    </div>
    <div class="meta">Generado el ${stamp}<br>${esc((window.bookingFacilConfig && window.bookingFacilConfig.admin_user) || '')}</div>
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
    <thead><tr><th>Código</th><th>Tipo</th><th>Titular</th><th>DNI</th><th>Datos extras</th><th>Estado</th><th>Ingreso</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer"><span>Booking Fácil</span><span>Lista generada desde Órdenes y Asistentes</span></div>
<script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };<\/script>
</body></html>`);
        w.document.close();
    }

    // === 6. CARGA MANUAL DE ASISTENTE (puerta / cortesía) ===
    const manualModal = document.getElementById('wp-booking-manual-order-modal');
    const manualModalClose = document.getElementById('wp-booking-manual-modal-close');
    const manualBtnCancel = document.getElementById('wp-booking-mo-btn-cancel');
    const manualForm = document.getElementById('wp-booking-manual-order-form');
    const manualTicketsBox = document.getElementById('wp-booking-mo-tickets');
    const manualAddTicketBtn = document.getElementById('wp-booking-mo-add-ticket');
    const manualPaymentSel = document.getElementById('wp-booking-mo-payment');
    const manualTotalEl = document.getElementById('wp-booking-mo-total');
    const manualErrorEl = document.getElementById('wp-booking-mo-form-error');
    const manualSuccessEl = document.getElementById('wp-booking-mo-success');
    const manualEventName = document.getElementById('wp-booking-manual-event-name');
    const btnManualOrder = document.getElementById('wp-booking-btn-manual-order');
    let manualTypes = [];

    function moCardHtml() {
        const typeOptions = manualTypes
            .filter(t => t.isActive)
            .map(t => {
                const isMult = Number(t.attendeesPerTicket) > 1;
                const multBadge = isMult ? ` (${t.attendeesPerTicket} pers.)` : '';
                const priceTxt = Number(t.price) > 0 ? formatMoney(t.price) : 'Gratis';
                return `<option value="${t.id}" data-price="${t.price}">${escapeHtml(t.name)} — ${priceTxt}${multBadge}</option>`;
            })
            .join('');

        return `
            <div class="wp-booking-mo-ticket-card">
                <div class="wp-booking-mo-card-header">
                    <select class="wp-booking-mo-type" required>
                        <option value="">— Seleccionar tipo de entrada —</option>${typeOptions}
                    </select>
                    <button type="button" class="button wp-booking-mo-remove" title="Quitar entrada">✕</button>
                </div>
                <div class="wp-booking-mo-attendees-box"></div>
            </div>`;
    }

    function renderCardAttendees(cardEl) {
        const sel = cardEl.querySelector('.wp-booking-mo-type');
        const box = cardEl.querySelector('.wp-booking-mo-attendees-box');
        if (!sel || !box) return;

        const tid = sel.value;
        if (!tid) {
            box.innerHTML = '';
            return;
        }

        const tt = manualTypes.find(t => String(t.id) === String(tid));
        if (!tt) {
            box.innerHTML = '';
            return;
        }

        const count = Math.max(1, Number(tt.attendeesPerTicket) || 1);
        const requireDoc = !!(currentOrdersEvent && currentOrdersEvent.requireHolderDocument);
        const customFields = Array.isArray(tt.customFields) ? tt.customFields : [];

        const buyerNameEl = document.getElementById('wp-booking-mo-name');
        const buyerDocEl = document.getElementById('wp-booking-mo-document');
        const buyerName = buyerNameEl ? buyerNameEl.value.trim() : '';
        const buyerDoc = buyerDocEl ? buyerDocEl.value.trim() : '';

        let attHtml = '';
        for (let i = 0; i < count; i++) {
            const isMultiple = count > 1;
            const initName = (i === 0 && buyerName) ? buyerName : '';
            const initDoc = (i === 0 && buyerDoc) ? buyerDoc : '';

            let cfHtml = '';
            if (customFields.length > 0) {
                const cfCols = customFields.map(cf => {
                    const reqAttr = cf.required ? 'required' : '';
                    const reqMark = cf.required ? ' *' : '';
                    let inputHtml = '';
                    if (cf.type === 'select') {
                        const opts = (cf.options || []).map(o => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('');
                        inputHtml = `<select class="wp-booking-mo-cf-input" data-field-id="${escapeHtml(cf.id)}" ${reqAttr}>
                            <option value="">— Seleccionar —</option>
                            ${opts}
                        </select>`;
                    } else if (cf.type === 'number') {
                        inputHtml = `<input type="number" class="wp-booking-mo-cf-input" data-field-id="${escapeHtml(cf.id)}" placeholder="${escapeHtml(cf.label)}" ${reqAttr} />`;
                    } else {
                        inputHtml = `<input type="text" class="wp-booking-mo-cf-input" data-field-id="${escapeHtml(cf.id)}" placeholder="${escapeHtml(cf.label)}" ${reqAttr} />`;
                    }
                    return `<div>
                        <label>${escapeHtml(cf.label)}${reqMark}</label>
                        ${inputHtml}
                    </div>`;
                }).join('');
                cfHtml = `<div class="wp-booking-mo-custom-fields-grid">${cfCols}</div>`;
            }

            attHtml += `
                <div class="wp-booking-mo-att-card" data-att-idx="${i}">
                    ${isMultiple ? `<div class="wp-booking-mo-att-title">👤 Integrante ${i + 1}${i === 0 ? ' (Titular principal)' : ''}</div>` : ''}
                    <div class="wp-booking-form-row-2">
                        <div class="wp-booking-form-col">
                            <label>Nombre y Apellido *</label>
                            <input type="text" class="wp-booking-mo-att-name" value="${escapeHtml(initName)}" placeholder="Ej: Juan Pérez" required />
                        </div>
                        <div class="wp-booking-form-col">
                            <label>DNI ${requireDoc ? '*' : '(opcional)'}</label>
                            <input type="text" class="wp-booking-mo-att-doc" value="${escapeHtml(initDoc)}" placeholder="Ej: 30.492.662" ${requireDoc ? 'required' : ''} />
                        </div>
                    </div>
                    ${cfHtml}
                </div>`;
        }

        box.innerHTML = attHtml;
    }

    function moUpdateTotal() {
        let sum = 0;
        manualTicketsBox.querySelectorAll('.wp-booking-mo-type').forEach(sel => {
            const opt = sel.options[sel.selectedIndex];
            if (opt && opt.dataset.price) sum += Number(opt.dataset.price) || 0;
        });
        const isCourtesy = manualPaymentSel.value === 'courtesy';
        manualTotalEl.textContent = isCourtesy ? '$0 (cortesía)' : formatMoney(sum);
    }

    function moUpdatePaymentMethod() {
        const val = manualPaymentSel.value;
        const noteRow = document.getElementById('wp-booking-mo-note-row');
        const noteLabel = document.getElementById('wp-booking-mo-note-label');
        const noteInput = document.getElementById('wp-booking-mo-note');
        if (noteRow) {
            if (val === 'transfer' || val === 'other') {
                noteRow.style.display = 'flex';
                if (val === 'transfer') {
                    if (noteLabel) noteLabel.textContent = '🏦 Nro. Comprobante / Referencia de Transferencia (opcional)';
                    if (noteInput) noteInput.placeholder = 'Ej: Nro de comprobante 482910 o alias origen...';
                } else {
                    if (noteLabel) noteLabel.textContent = '🏷️ Detalle / Referencia del Pago (opcional)';
                    if (noteInput) noteInput.placeholder = 'Ej: Cheque diferido, cupón posnet, etc...';
                }
            } else {
                noteRow.style.display = 'none';
            }
        }
        moUpdateTotal();
    }

    function moAddRow() {
        manualTicketsBox.insertAdjacentHTML('beforeend', moCardHtml());
        moUpdateTotal();
    }

    function openManualOrderModal() {
        if (!currentOrdersEvent) return;
        manualForm.reset();
        manualTicketsBox.innerHTML = '';
        manualErrorEl.style.display = 'none';
        manualSuccessEl.style.display = 'none';
        manualEventName.textContent = currentOrdersEvent.name;

        const isTrialBlocked = !!(currentTrial && currentTrial.isTrial && currentTrial.ticketsLimit !== null && (currentTrial.ticketsUsed || 0) >= currentTrial.ticketsLimit);
        const moTrialAlert = document.getElementById('wp-booking-mo-trial-alert');
        const moSaveBtn = document.getElementById('wp-booking-mo-btn-save');
        if (moTrialAlert) {
            if (isTrialBlocked) {
                moTrialAlert.innerHTML = `⚠️ <strong>Límite de prueba alcanzado:</strong> Has emitido <strong>${currentTrial.ticketsUsed} de ${currentTrial.ticketsLimit} entradas</strong> permitidas en el período de prueba. Para emitir nuevas entradas manuales o por venta online, activá tu plan de suscripción en el menú Licencia.`;
                moTrialAlert.style.display = 'block';
                if (moSaveBtn) moSaveBtn.disabled = true;
            } else {
                moTrialAlert.style.display = 'none';
                if (moSaveBtn) moSaveBtn.disabled = false;
            }
        }
        const noteRow = document.getElementById('wp-booking-mo-note-row');
        const noteInput = document.getElementById('wp-booking-mo-note');
        if (noteInput) noteInput.value = '';
        if (noteRow) noteRow.style.display = 'none';

        manualModal.style.display = 'flex';

        // Traer el evento fresco para tipos y flags (requireHolderDocument)
        bookingFacilAdminFetch(`events/${currentOrdersEvent.id}`, 'GET')
            .then(data => {
                if (data && data.success) {
                    currentOrdersEvent.requireHolderDocument = data.event.requireHolderDocument;
                    manualTypes = data.event.ticketTypes || [];
                    if (!manualTypes.some(t => t.isActive)) {
                        manualErrorEl.textContent = 'Este evento no tiene tipos de entrada activos.';
                        manualErrorEl.style.display = 'block';
                        return;
                    }
                    moAddRow();
                }
            });
    }

    btnManualOrder.addEventListener('click', openManualOrderModal);
    manualModalClose.addEventListener('click', () => { manualModal.style.display = 'none'; });
    manualBtnCancel.addEventListener('click', () => { manualModal.style.display = 'none'; });
    manualModal.addEventListener('click', function (e) {
        if (e.target === manualModal) manualModal.style.display = 'none';
    });
    manualAddTicketBtn.addEventListener('click', moAddRow);
    manualPaymentSel.addEventListener('change', moUpdatePaymentMethod);

    manualTicketsBox.addEventListener('click', function (e) {
        const removeBtn = e.target.closest('.wp-booking-mo-remove');
        if (removeBtn) {
            const card = removeBtn.closest('.wp-booking-mo-ticket-card');
            if (card) {
                card.remove();
                if (manualTicketsBox.querySelectorAll('.wp-booking-mo-ticket-card').length === 0) {
                    moAddRow();
                }
                moUpdateTotal();
            }
        }
    });

    manualTicketsBox.addEventListener('change', function (e) {
        if (e.target.classList.contains('wp-booking-mo-type')) {
            const card = e.target.closest('.wp-booking-mo-ticket-card');
            if (card) renderCardAttendees(card);
            moUpdateTotal();
        }
    });

    manualForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!currentOrdersEvent) return;
        manualErrorEl.style.display = 'none';
        manualSuccessEl.style.display = 'none';

        const cards = manualTicketsBox.querySelectorAll('.wp-booking-mo-ticket-card');
        if (!cards.length) {
            manualErrorEl.textContent = 'Agregá al menos una entrada.';
            manualErrorEl.style.display = 'block';
            return;
        }

        const tickets = [];

        for (let c = 0; c < cards.length; c++) {
            const card = cards[c];
            const typeSel = card.querySelector('.wp-booking-mo-type');
            const tid = typeSel ? typeSel.value : '';
            if (!tid) {
                manualErrorEl.textContent = 'Seleccioná el tipo de entrada para todas las entradas.';
                manualErrorEl.style.display = 'block';
                return;
            }
            const tt = manualTypes.find(t => String(t.id) === String(tid));
            const typeName = tt ? tt.name : `Entrada #${c + 1}`;

            const attEls = card.querySelectorAll('.wp-booking-mo-att-card');
            const attendees = [];

            for (let a = 0; a < attEls.length; a++) {
                const attEl = attEls[a];
                const name = (attEl.querySelector('.wp-booking-mo-att-name')?.value || '').trim();
                const doc = (attEl.querySelector('.wp-booking-mo-att-doc')?.value || '').trim();
                const attLabel = attEls.length > 1 ? `Integrante ${a + 1} de "${typeName}"` : `Titular de "${typeName}"`;

                if (!name) {
                    manualErrorEl.textContent = `El nombre para ${attLabel} es obligatorio.`;
                    manualErrorEl.style.display = 'block';
                    return;
                }
                if (currentOrdersEvent && currentOrdersEvent.requireHolderDocument && !doc) {
                    manualErrorEl.textContent = `El DNI para ${attLabel} es obligatorio.`;
                    manualErrorEl.style.display = 'block';
                    return;
                }

                const customData = {};
                const cfInputs = attEl.querySelectorAll('.wp-booking-mo-cf-input');
                for (let f = 0; f < cfInputs.length; f++) {
                    const inp = cfInputs[f];
                    const fid = inp.getAttribute('data-field-id');
                    const val = inp.value.trim();
                    const cfDef = (tt && tt.customFields) ? tt.customFields.find(x => x.id === fid) : null;
                    const cfLabel = cfDef ? cfDef.label : fid;

                    if (inp.hasAttribute('required') && !val) {
                        manualErrorEl.textContent = `El campo "${cfLabel}" es obligatorio para ${attLabel}.`;
                        manualErrorEl.style.display = 'block';
                        return;
                    }
                    if (val) {
                        customData[fid] = val;
                    }
                }

                attendees.push({
                    holderName: name,
                    holderDocument: doc || null,
                    customData: customData,
                });
            }

            const first = attendees[0] || { holderName: '', holderDocument: null, customData: {} };
            tickets.push({
                ticketTypeId: Number(tid),
                holderName: first.holderName,
                holderDocument: first.holderDocument,
                customData: first.customData,
                attendees: attendees,
            });
        }

        const isTrialBlocked = !!(currentTrial && currentTrial.isTrial && currentTrial.ticketsLimit !== null && (currentTrial.ticketsUsed || 0) >= currentTrial.ticketsLimit);
        if (isTrialBlocked) {
            manualErrorEl.textContent = 'Alcanzaste el límite de entradas del período de prueba. Activá tu plan pago para emitir más entradas.';
            manualErrorEl.style.display = 'block';
            return;
        }

        const noteInput = document.getElementById('wp-booking-mo-note');
        const paymentNote = noteInput ? (noteInput.value.trim() || null) : null;

        const payload = {
            buyer: {
                name: document.getElementById('wp-booking-mo-name').value.trim(),
                email: document.getElementById('wp-booking-mo-email').value.trim(),
                phone: document.getElementById('wp-booking-mo-phone').value.trim() || null,
                document: document.getElementById('wp-booking-mo-document').value.trim() || null,
            },
            tickets,
            paymentMethod: manualPaymentSel.value,
            paymentNote: paymentNote,
        };

        if (!confirm(`¿Emitir orden manual como PAGA para ${payload.buyer.name} (${payload.buyer.email})? Se generarán las entradas y se enviarán los códigos QR por email.`)) {
            return;
        }

        const saveBtn = document.getElementById('wp-booking-mo-btn-save');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Registrando...';

        bookingFacilAdminFetch(`events/${currentOrdersEvent.id}/manual-order`, 'POST', payload)
            .then(data => {
                if (data && data.success) {
                    const codes = (data.tickets || []).map(t => `<code>${escapeHtml(t.code)}</code>`).join(' ');
                    manualSuccessEl.innerHTML = `✅ Orden #${data.order.id} registrada — ${data.tickets.length} entrada(s): ${codes}`;
                    manualSuccessEl.style.display = 'block';
                    manualTicketsBox.innerHTML = '';
                    manualForm.reset();
                    moAddRow();
                    loadOrders(currentOrdersEvent.id, ordersPage);
                    loadEvents(currentPage);
                } else {
                    manualErrorEl.textContent = (data && data.message) || 'No se pudo registrar la carga.';
                    manualErrorEl.style.display = 'block';
                }
            })
            .catch(err => {
                console.error('[Events] Error en carga manual:', err);
                manualErrorEl.textContent = 'No se pudo conectar con el servidor.';
                manualErrorEl.style.display = 'block';
            })
            .finally(() => {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Registrar y generar entradas';
            });
    });

    // === INICIO ===
    loadEvents(1);
});
