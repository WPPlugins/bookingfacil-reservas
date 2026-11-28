/**
 * Booking Fácil — Frontend de Eventos
 * Lista/detalle de eventos + modal de compra (tipos → datos → confirmación → QR).
 * Requiere frontend-common.js (helpers + proxy) y qrcode.min.js (QR en pantalla).
 */
(function () {
  'use strict';

  var f = window.bookingFacilFrontend || {};
  var cfg = window.bookingFacilConfig || {};
  var esc = f.escapeHtml || function (s) { return String(s == null ? '' : s); };

  // Cada línea de la descripción del tipo se muestra como un beneficio (•).
  function renderTypeFeatures(desc) {
    if (!desc) return '';
    var lines = String(desc).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return '';
    if (lines.length === 1) return '<small>' + esc(lines[0]) + '</small>';
    return '<span class="wbf-type-features">' +
      lines.map(function (l) { return '<small class="wbf-type-feature">• ' + esc(l) + '</small>'; }).join('') +
      '</span>';
  }
  var money = f.formatMoney || function (n) { return '$' + n; };
  var api = f.bookingFacilFetch;

  function sanitizeHtml(rawHtml) {
    if (!rawHtml) return '';
    return String(rawHtml)
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/on\w+="[^"]*"/gi, '')
      .replace(/on\w+='[^']*'/gi, '')
      .replace(/javascript:[^"']*/gi, '');
  }

  var modal = null;
  var modalBody = null;
  var detailModal = null;
  var detailBody = null;
  var currentEvent = null;
  var paymentsEnabled = true;
  var selections = {}; // ticketTypeId -> qty
  var buyerData = null;  // {name,email,phone,document} — persiste entre pasos
  var holdersData = [];  // [{ticketTypeId, holderName, holderDocument}]
  var turnstileWidgetId = null;
  var turnstileToken = null;

  // GET con query params extra (bookingFacilFetch no los admite y el proxy
  // valida el endpoint sin '?'; los $_GET extra se reenvían al backend).
  function apiGet(endpoint, extraParams) {
    var proxy = window.bookingFacilProxy;
    if (!proxy || !api) return Promise.reject(new Error('Plugin no inicializado.'));
    var params = new URLSearchParams();
    params.append('action', 'booking_facil_proxy');
    params.append('_wpnonce', proxy.nonce);
    params.append('endpoint', endpoint);
    params.append('method', 'GET');
    Object.keys(extraParams || {}).forEach(function (k) { params.append(k, extraParams[k]); });
    return f.fetchWithTimeout(proxy.ajax_url + '?' + params.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, 15000).then(function (res) {
      return res.json().then(function (d) { return { ok: res.ok, data: d, status: res.status }; });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.data.message || 'Error en el servidor.');
      return r.data;
    });
  }

  function fmtDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' +
      d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
  }

  function eventMinPrice(ev) {
    var prices = (ev.ticketTypes || []).map(function (t) { return Number(t.price); }).filter(function (p) { return !isNaN(p); });
    return prices.length ? Math.min.apply(Math, prices) : null;
  }

  // ============================
  // Modal
  // ============================

  function openModal() {
    if (modal) {
      modal.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal() {
    if (modal) {
      modal.style.display = 'none';
      // Mantener bloqueado el scroll si el modal de detalle sigue abierto debajo.
      if (!detailModal || detailModal.style.display === 'none') {
        document.body.style.overflow = '';
      }
    }
    if (window.turnstile && turnstileWidgetId !== null) {
      try { window.turnstile.reset(turnstileWidgetId); } catch (e) { }
    }
    turnstileToken = null;
  }

  function setModalContent(html) {
    if (modalBody) modalBody.innerHTML = html;
  }

  function showModalLoading(evName) {
    setModalContent(
      '<div class="wbf-m-head"><h2>' + esc(evName || 'Evento') + '</h2></div>' +
      '<div class="wbf-m-loading"><span class="wp-booking-qr-spinner"></span> Cargando disponibilidad…</div>'
    );
    openModal();
  }

  function showModalError(msg) {
    setModalContent(
      '<div class="wbf-m-head"><h2>😕 Ups</h2></div>' +
      '<p class="wbf-m-error">' + esc(msg) + '</p>'
    );
  }

  // ============================
  // Modal de DETALLE del evento (desde la lista)
  // El HTML viene del server vía AJAX (mismo render que el shortcode single).
  // ============================

  function openDetailModal() {
    if (detailModal) {
      detailModal.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    }
  }

  function closeDetailModal() {
    if (detailModal) {
      detailModal.style.display = 'none';
      if (detailBody) detailBody.innerHTML = '';
      // Si el modal de compra sigue abierto encima, mantener el scroll bloqueado.
      if (!modal || modal.style.display === 'none') {
        document.body.style.overflow = '';
      }
    }
  }

  function openEventDetail(eventId) {
    if (!detailModal || !detailBody) {
      // Sin modal de detalle en la página (p. ej. solo widget single) → ir directo a compra.
      openEventPurchase(eventId);
      return;
    }
    var proxy = window.bookingFacilProxy;
    if (!proxy) return;
    detailBody.innerHTML = '<div class="wbf-m-loading"><span class="wp-booking-qr-spinner"></span> Cargando evento…</div>';
    openDetailModal();

    var params = new URLSearchParams();
    params.append('action', 'booking_facil_event_detail');
    params.append('_wpnonce', proxy.nonce);
    params.append('event_id', eventId);

    f.fetchWithTimeout(proxy.ajax_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    }, 15000)
      .then(function (res) { return res.json(); })
      .then(function (d) {
        if (!d || !d.success || !d.data || !d.data.html) {
          throw new Error((d && d.data && d.data.message) || 'No se pudo cargar el evento.');
        }
        detailBody.innerHTML = d.data.html;
      })
      .catch(function (err) {
        detailBody.innerHTML = '<p class="wbf-m-error">' + esc(err.message || 'No se pudo cargar el evento.') + '</p>';
      });
  }

  // ============================
  // Paso 1 — Tipos y cantidad
  // ============================

  function typeMaxSelectable(type) {
    var max = Number(type.maxPerOrder) || 99;
    // Entradas gratis: también rige el límite por email del evento.
    if (Number(type.price) <= 0 && currentEvent && currentEvent.maxFreeTicketsPerEmail) {
      max = Math.min(max, Number(currentEvent.maxFreeTicketsPerEmail));
    }
    if (type.available !== null && type.available !== undefined) {
      max = Math.min(max, Math.max(0, Number(type.available)));
    }
    return max;
  }

  function selectedTotalQty() {
    return Object.keys(selections).reduce(function (s, k) { return s + selections[k]; }, 0);
  }

  function selectedTotalAmount() {
    if (!currentEvent) return 0;
    return (currentEvent.ticketTypes || []).reduce(function (s, t) {
      return s + (selections[t.id] || 0) * Number(t.price);
    }, 0);
  }

  function renderStepTypes() {
    var ev = currentEvent;
    var types = ev.ticketTypes || [];
    var hasPaid = types.some(function (t) { return Number(t.price) > 0; });

    var html = '<div class="wbf-m-head">' +
      '<h2>' + esc(ev.name) + '</h2>' +
      '<div class="wbf-m-subtitle">📅 ' + esc(fmtDateTime(ev.startAt)) + (ev.venueName ? ' · 📍 ' + esc(ev.venueName) : '') + '</div>' +
      '</div>';

    if (ev.description) {
      html += '<div class="wbf-m-description" style="margin: 8px 0 12px; font-size: 13px; color: #a1a1aa; line-height: 1.5;">' +
        sanitizeHtml(ev.description) +
        '</div>';
    }

    if (ev.attachments && Array.isArray(ev.attachments) && ev.attachments.length) {
      html += '<div class="wbf-m-attachments" style="margin: 10px 0 14px; padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">' +
        '<div style="font-size: 12px; font-weight: 700; color: #f4f4f5; margin-bottom: 6px;">📄 Documentos y Enlaces Descargables</div>' +
        '<div style="display: flex; flex-direction: column; gap: 6px;">';
      ev.attachments.forEach(function (att) {
        var icon = att.type === 'pdf' ? '📄' : (att.type === 'image' ? '🖼️' : '🔗');
        var act = att.type === 'link' ? 'Abrir enlace ↗' : 'Descargar ⬇';
        html += '<a href="' + esc(att.url) + '" target="_blank" rel="noopener noreferrer" style="display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; background: rgba(0,0,0,0.2); border-radius: 6px; text-decoration: none; color: #00b4b9; font-size: 12px; font-weight: 600;">' +
          '<span>' + icon + ' <span style="color:#e4e4e7;">' + esc(att.title || 'Documento adjunto') + '</span></span>' +
          '<span style="font-size: 11px; text-decoration: underline;">' + act + '</span>' +
          '</a>';
      });
      html += '</div></div>';
    }

    if (!paymentsEnabled && hasPaid) {
      html += '<div class="wbf-m-warn">⚠️ La venta online de entradas pagas no está disponible para este evento. Solo podés registrar entradas gratuitas.</div>';
    }

    if (!types.length) {
      html += '<p class="wbf-m-error">Este evento aún no tiene entradas configuradas.</p>';
      setModalContent(html);
      return;
    }

    html += '<div class="wbf-types">';
    types.forEach(function (t) {
      var max = typeMaxSelectable(t);
      var qty = selections[t.id] || 0;
      var soldOut = (t.available !== null && t.available !== undefined && Number(t.available) <= 0);
      var blocked = soldOut || (!paymentsEnabled && Number(t.price) > 0);
      html += '<div class="wbf-type-row' + (blocked ? ' is-blocked' : '') + '" data-type-id="' + t.id + '">' +
        '<div class="wbf-type-info">' +
        '<strong>' + esc(t.name) + '</strong>' +
        renderTypeFeatures(t.description) +
        '<small class="wbf-type-meta">' +
        (t.available !== null && t.available !== undefined
          ? (soldOut ? 'Agotado' : 'Quedan ' + Number(t.available))
          : 'Disponible') +
        ' · Máx. ' + (Number(t.maxPerOrder) || '-') + ' por compra' +
        (Number(t.price) <= 0 && ev.maxFreeTicketsPerEmail ? ' · Máx. ' + Number(ev.maxFreeTicketsPerEmail) + ' gratis por email' : '') +
        '</small>' +
        '</div>' +
        '<div class="wbf-type-side">' +
        '<span class="wbf-type-price">' + (Number(t.price) > 0 ? money(Number(t.price)) : 'Gratis') + '</span>' +
        '<div class="wbf-stepper">' +
        '<button type="button" class="wbf-step-btn" data-act="minus" data-type="' + t.id + '"' + (qty <= 0 ? ' disabled' : '') + '>−</button>' +
        '<span class="wbf-step-val">' + qty + '</span>' +
        '<button type="button" class="wbf-step-btn" data-act="plus" data-type="' + t.id + '"' + (blocked || qty >= max ? ' disabled' : '') + '>+</button>' +
        '</div>' +
        '</div>' +
        '</div>';
    });
    html += '</div>';

    var total = selectedTotalAmount();
    var qtyTotal = selectedTotalQty();
    var totalDisplay = qtyTotal === 0 ? '$0' : (total > 0 ? money(total) : 'Gratis');
    html += '<div class="wbf-m-footer">' +
      '<div class="wbf-m-total">Total: <strong>' + totalDisplay + '</strong></div>' +
      '<button type="button" class="wbf-btn wbf-btn-primary" id="wbf-ev-continue"' + (qtyTotal === 0 ? ' disabled' : '') + '>Continuar →</button>' +
      '</div>';

    setModalContent(html);

    modalBody.querySelectorAll('.wbf-step-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-type');
        var type = (currentEvent.ticketTypes || []).find(function (t) { return String(t.id) === tid; });
        if (!type) return;
        var max = typeMaxSelectable(type);
        var qty = selections[tid] || 0;
        if (btn.getAttribute('data-act') === 'plus' && qty < max) selections[tid] = qty + 1;
        if (btn.getAttribute('data-act') === 'minus' && qty > 0) selections[tid] = qty - 1;
        renderStepTypes();
      });
    });

    var cont = document.getElementById('wbf-ev-continue');
    if (cont) cont.addEventListener('click', renderStepBuyer);
  }

  // ============================
  // Paso 2 — Datos del comprador + titulares
  // ============================

  function holderRows() {
    var rows = [];
    (currentEvent.ticketTypes || []).forEach(function (t) {
      var qty = selections[t.id] || 0;
      var count = Math.max(1, Number(t.attendeesPerTicket) || 1);
      var cFields = Array.isArray(t.customFields) ? t.customFields : [];
      for (var unit = 1; unit <= qty; unit++) {
        for (var a = 0; a < count; a++) {
          rows.push({
            typeId: t.id,
            typeName: t.name,
            unit: unit,
            attendeeIndex: a,
            attendeesCount: count,
            customFields: cFields
          });
        }
      }
    });
    return rows;
  }

  function renderStepBuyer() {
    var ev = currentEvent;
    var rows = holderRows();
    var needsDoc = !!ev.requireHolderDocument;

    var html = '<div class="wbf-m-head">' +
      '<h2>' + esc(ev.name) + '</h2>' +
      '<div class="wbf-m-subtitle">' + rows.length + ' entrada(s) · Total: <strong>' + (selectedTotalAmount() > 0 ? money(selectedTotalAmount()) : 'Gratis') + '</strong></div>' +
      '</div>';

    var bd = buyerData || {};
    html += '<div class="wbf-form-sec"><h4>👤 Datos del comprador</h4>' +
      '<div class="wbf-form-grid">' +
      '<div class="wbf-field"><label>Nombre y apellido *</label><input type="text" id="wbf-buyer-name" autocomplete="name" value="' + esc(bd.name || '') + '"></div>' +
      '<div class="wbf-field"><label>Email *</label><input type="email" id="wbf-buyer-email" autocomplete="email" placeholder="Recibís las entradas aquí" value="' + esc(bd.email || '') + '"></div>' +
      '<div class="wbf-field"><label>Teléfono</label><input type="tel" id="wbf-buyer-phone" autocomplete="tel" value="' + esc(bd.phone || '') + '"></div>' +
      '<div class="wbf-field"><label>DNI</label><input type="text" id="wbf-buyer-doc" inputmode="numeric" value="' + esc(bd.document || '') + '"></div>' +
      '</div></div>';

    html += '<div class="wbf-form-sec"><h4>🎫 Titular de cada entrada ' +
      '<button type="button" class="wbf-link-btn" id="wbf-use-my-data">usar mis datos</button></h4>' +
      '<div class="wbf-holders">';
    rows.forEach(function (r, idx) {
      var hd = holdersData[idx] || {};
      var tagText = r.attendeesCount > 1
        ? esc(r.typeName) + ' · Entrada ' + r.unit + ' · Integrante ' + (r.attendeeIndex + 1) + (r.attendeeIndex === 0 ? ' (Titular)' : '')
        : esc(r.typeName) + ' #' + r.unit;

      html += '<div class="wbf-holder-card" data-idx="' + idx + '" data-type-id="' + r.typeId + '" data-unit="' + r.unit + '" data-att-idx="' + r.attendeeIndex + '">' +
        '<div class="wbf-holder-card-head"><span class="wbf-holder-tag">' + tagText + '</span></div>' +
        '<div class="wbf-holder-card-grid' + (needsDoc ? '' : ' no-doc') + '">' +
        '<div class="wbf-holder-field"><label>Nombre y apellido *</label><input type="text" class="wbf-holder-name" placeholder="Nombre completo" value="' + esc(hd.holderName || '') + '"></div>' +
        (needsDoc ? '<div class="wbf-holder-field"><label>DNI *</label><input type="text" class="wbf-holder-doc" placeholder="Número de DNI" inputmode="numeric" value="' + esc(hd.holderDocument || '') + '"></div>' : '') +
        '</div>';

      // Renderizar campos adicionales
      if (r.customFields && r.customFields.length > 0) {
        html += '<div class="wbf-holder-custom-grid' + (r.customFields.length > 1 ? '' : ' single-col') + '">';
        r.customFields.forEach(function (cf) {
          var savedVal = (hd.customData && hd.customData[cf.id]) || '';
          html += '<div class="wbf-holder-field"><label>' + esc(cf.label) + (cf.required ? ' *' : '') + '</label>';
          if (cf.type === 'select') {
            html += '<select class="wbf-holder-custom" data-field-id="' + esc(cf.id) + '" data-required="' + (cf.required ? '1' : '0') + '" data-label="' + esc(cf.label) + '">' +
              '<option value="">Seleccionar...</option>' +
              (cf.options || []).map(function (opt) {
                return '<option value="' + esc(opt) + '"' + (savedVal === opt ? ' selected' : '') + '>' + esc(opt) + '</option>';
              }).join('') +
              '</select>';
          } else if (cf.type === 'number') {
            html += '<input type="number" class="wbf-holder-custom" data-field-id="' + esc(cf.id) + '" data-required="' + (cf.required ? '1' : '0') + '" data-label="' + esc(cf.label) + '" placeholder="' + esc(cf.label) + '" value="' + esc(savedVal) + '">';
          } else {
            html += '<input type="text" class="wbf-holder-custom" data-field-id="' + esc(cf.id) + '" data-required="' + (cf.required ? '1' : '0') + '" data-label="' + esc(cf.label) + '" placeholder="' + esc(cf.label) + '" value="' + esc(savedVal) + '">';
          }
          html += '</div>';
        });
        html += '</div>';
      }

      html += '</div>';
    });
    html += '</div></div>';

    html += '<div class="wbf-m-footer">' +
      '<button type="button" class="wbf-btn wbf-btn-ghost" id="wbf-ev-back">← Volver</button>' +
      '<button type="button" class="wbf-btn wbf-btn-primary" id="wbf-ev-to-confirm">Continuar →</button>' +
      '</div><div class="wbf-m-error" id="wbf-ev-error" style="display:none"></div>';

    setModalContent(html);

    var useMine = document.getElementById('wbf-use-my-data');
    if (useMine) {
      useMine.addEventListener('click', function () {
        var name = document.getElementById('wbf-buyer-name').value.trim();
        var doc = document.getElementById('wbf-buyer-doc').value.trim();
        modalBody.querySelectorAll('.wbf-holder-row').forEach(function (row, i) {
          if (i === 0 || !row.querySelector('.wbf-holder-name').value) {
            row.querySelector('.wbf-holder-name').value = name;
            var d = row.querySelector('.wbf-holder-doc');
            if (d) d.value = doc;
          }
        });
      });
    }

    document.getElementById('wbf-ev-back').addEventListener('click', renderStepTypes);
    document.getElementById('wbf-ev-to-confirm').addEventListener('click', function () {
      var errEl = document.getElementById('wbf-ev-error');
      var name = document.getElementById('wbf-buyer-name').value.trim();
      var email = document.getElementById('wbf-buyer-email').value.trim();
      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errEl.textContent = 'Completá nombre y un email válido del comprador.';
        errEl.style.display = 'block';
        return;
      }
      var missing = false;
      modalBody.querySelectorAll('.wbf-holder-row').forEach(function (row) {
        if (!row.querySelector('.wbf-holder-name').value.trim()) missing = true;
        var d = row.querySelector('.wbf-holder-doc');
        if (d && !d.value.trim()) missing = true;
      });
      if (missing) {
        errEl.textContent = 'Completá el titular' + (needsDoc ? ' y DNI' : '') + ' de todas las entradas.';
        errEl.style.display = 'block';
        return;
      }

      var customError = null;
      modalBody.querySelectorAll('.wbf-holder-custom').forEach(function (input) {
        if (customError) return;
        var req = input.getAttribute('data-required') === '1';
        if (req && !input.value.trim()) {
          var lbl = input.getAttribute('data-label') || 'campo';
          customError = 'El campo "' + lbl + '" es obligatorio.';
        }
      });
      if (customError) {
        errEl.textContent = customError;
        errEl.style.display = 'block';
        return;
      }

      errEl.style.display = 'none';

      // Persistir en estado: el paso 3 reemplaza el DOM del formulario.
      buyerData = {
        name: name,
        email: email,
        phone: document.getElementById('wbf-buyer-phone').value.trim(),
        document: document.getElementById('wbf-buyer-doc').value.trim()
      };
      holdersData = [];
      modalBody.querySelectorAll('.wbf-holder-row').forEach(function (row) {
        var d = row.querySelector('.wbf-holder-doc');
        var cData = {};
        row.querySelectorAll('.wbf-holder-custom').forEach(function (cInput) {
          var fId = cInput.getAttribute('data-field-id');
          if (fId) cData[fId] = cInput.value.trim();
        });
        holdersData.push({
          ticketTypeId: Number(row.getAttribute('data-type-id')),
          unit: Number(row.getAttribute('data-unit')),
          attendeeIndex: Number(row.getAttribute('data-att-idx')),
          holderName: row.querySelector('.wbf-holder-name').value.trim(),
          holderDocument: d ? d.value.trim() : null,
          customData: cData
        });
      });
      renderStepConfirm();
    });
  }

  // ============================
  // Paso 3 — Confirmación + pago
  // ============================

  function collectOrderPayload() {
    if (!buyerData || !holdersData.length) throw new Error('Datos incompletos.');
    var cleanUrl = new URL(window.location.href);
    ['ticket_status', 'order_id', 'order_token'].forEach(function (k) { cleanUrl.searchParams.delete(k); });

    var ticketPayload = [];
    (currentEvent.ticketTypes || []).forEach(function (t) {
      var qty = selections[t.id] || 0;
      for (var u = 1; u <= qty; u++) {
        var unitHolders = holdersData.filter(function (h) {
          return h.ticketTypeId === t.id && h.unit === u;
        });
        var main = unitHolders[0] || { holderName: '', holderDocument: null, customData: {} };
        ticketPayload.push({
          ticketTypeId: t.id,
          holderName: main.holderName,
          holderDocument: main.holderDocument,
          customData: main.customData,
          attendees: unitHolders.map(function (uh) {
            return {
              holderName: uh.holderName,
              holderDocument: uh.holderDocument,
              customData: uh.customData
            };
          })
        });
      }
    });

    return {
      buyer: {
        name: buyerData.name,
        email: buyerData.email,
        phone: buyerData.phone,
        document: buyerData.document
      },
      tickets: ticketPayload,
      success_url: cleanUrl.toString(),
      captcha_token: turnstileToken || undefined
    };
  }

  function renderStepConfirm() {
    var ev = currentEvent;
    var total = selectedTotalAmount();

    var html = '<div class="wbf-m-head">' +
      '<h2>Confirmar' + (total > 0 ? ' y pagar' : ' registro') + '</h2>' +
      '<div class="wbf-m-subtitle">' + esc(ev.name) + ' · ' + esc(fmtDateTime(ev.startAt)) + '</div>' +
      '</div>';

    html += '<div class="wbf-summary">';
    (ev.ticketTypes || []).forEach(function (t) {
      var qty = selections[t.id] || 0;
      if (!qty) return;
      html += '<div class="wbf-summary-row"><span>' + qty + ' × ' + esc(t.name) + '</span><strong>' + (Number(t.price) * qty > 0 ? money(Number(t.price) * qty) : 'Gratis') + '</strong></div>';
    });
    html += '<div class="wbf-summary-row wbf-summary-total"><span>Total</span><strong>' + (total > 0 ? money(total) : 'Gratis') + '</strong></div></div>';

    html += '<div class="wbf-m-note">📧 Las entradas llegan al email del comprador' + (total > 0 ? ' una vez acreditado el pago' : '') + '.</div>';

    if (total > 0) {
      html += '<div class="wbf-m-note">💳 El pago se procesa de forma segura con <strong>Mercado Pago</strong>.</div>';
    }

    if (cfg.turnstile_sitekey) {
      html += '<div id="wbf-ev-turnstile" class="wbf-turnstile-box"></div>';
    }

    html += '<div class="wbf-m-error" id="wbf-ev-error" style="display:none"></div>' +
      '<div class="wbf-m-footer">' +
      '<button type="button" class="wbf-btn wbf-btn-ghost" id="wbf-ev-back2">← Volver</button>' +
      '<button type="button" class="wbf-btn wbf-btn-pay" id="wbf-ev-submit">' +
      (total > 0 ? '💳 Pagar ' + money(total) : '✓ Confirmar registro') +
      '</button></div>';

    setModalContent(html);

    // Turnstile invisible — se ejecuta al confirmar (mismo patrón que el checkout de reservas).
    if (cfg.turnstile_sitekey && window.turnstile) {
      try {
        turnstileWidgetId = window.turnstile.render('#wbf-ev-turnstile', {
          sitekey: cfg.turnstile_sitekey,
          size: 'invisible',
          execution: 'execute',
          callback: function (token) {
            turnstileToken = token;
            submitOrder();
          },
          'error-callback': function () {
            turnstileToken = null;
            restoreSubmitBtn();
          },
          'expired-callback': function () { turnstileToken = null; }
        });
      } catch (e) { /* si falla el render, el backend decide */ }
    }

    document.getElementById('wbf-ev-back2').addEventListener('click', renderStepBuyer);
    document.getElementById('wbf-ev-submit').addEventListener('click', submitOrder);
  }

  function restoreSubmitBtn() {
    var btn = document.getElementById('wbf-ev-submit');
    if (btn) {
      btn.disabled = false;
      btn.textContent = selectedTotalAmount() > 0 ? '💳 Pagar ' + money(selectedTotalAmount()) : '✓ Confirmar registro';
    }
  }

  function submitOrder() {
    var btn = document.getElementById('wbf-ev-submit');
    if (!btn) return;

    // Captcha pendiente: ejecutar el desafío invisible; el callback re-invoca submitOrder.
    if (cfg.turnstile_sitekey && window.turnstile && turnstileWidgetId !== null && !turnstileToken) {
      btn.disabled = true;
      btn.textContent = 'Verificando…';
      try {
        window.turnstile.execute(turnstileWidgetId);
      } catch (e) {
        doSubmitOrder();
      }
      return;
    }
    doSubmitOrder();
  }

  function doSubmitOrder() {
    var btn = document.getElementById('wbf-ev-submit');
    var errEl = document.getElementById('wbf-ev-error');
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = 'Procesando…';

    var payload;
    try {
      payload = collectOrderPayload();
    } catch (e) {
      if (errEl) {
        errEl.textContent = 'Faltan datos de la compra. Volvé y completá el formulario.';
        errEl.style.display = 'block';
      }
      restoreSubmitBtn();
      return;
    }
    api('events-public/' + currentEvent.id + '/orders', 'POST', payload)
      .then(function (data) {
        if (data.paymentUrl) {
          window.location.href = data.paymentUrl;
          return;
        }
        if (data.order && data.order.status === 'paid') {
          renderSuccess(data.tickets || [], data.order);
          return;
        }
        renderSuccess([], data.order || {});
      })
      .catch(function (err) {
        if (errEl) {
          errEl.textContent = err.message || 'No se pudo procesar la orden. Intentá nuevamente.';
          errEl.style.display = 'block';
        }
        restoreSubmitBtn();
        if (window.turnstile && turnstileWidgetId !== null) {
          try { window.turnstile.reset(turnstileWidgetId); } catch (e) { }
          turnstileToken = null;
        }
        // La disponibilidad pudo cambiar — refrescar el evento.
        api('events-public/' + currentEvent.id, 'GET').then(function (d) {
          if (d.event) {
            currentEvent = d.event;
            paymentsEnabled = !!d.paymentsEnabled;
          }
        }).catch(function () { });
      });
  }

  // ============================
  // Resultado — entradas con QR
  // ============================

  function renderQRCodes(tickets) {
    if (typeof QRCode === 'undefined') return;
    modalBody.querySelectorAll('.wbf-qr-box').forEach(function (box) {
      var code = box.getAttribute('data-code');
      if (!code) return;
      try {
        new QRCode(box, { text: code, width: 140, height: 140, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
      } catch (e) { }
    });
  }

  function renderSuccess(tickets, order) {
    var ev = currentEvent;
    var html = '<div class="wbf-m-success">' +
      '<div class="wbf-success-icon">✓</div>' +
      '<h2>¡Entradas confirmadas!</h2>' +
      '<p>' + esc(ev.name) + ' · ' + esc(fmtDateTime(ev.startAt)) + '</p>' +
      '<p class="wbf-m-note">📧 Enviamos las entradas a <strong>' + esc(order && order.buyerEmail ? order.buyerEmail : 'tu email') + '</strong>. También podés capturar los QR aquí abajo.</p>' +
      '<div class="wbf-qr-grid">';
    tickets.forEach(function (tk) {
      html += '<div class="wbf-qr-item">' +
        '<div class="wbf-qr-box" data-code="' + esc(tk.code) + '"></div>' +
        '<strong>' + esc(tk.code) + '</strong>' +
        '<small>' + esc(tk.holderName || '') + '</small>' +
        '</div>';
    });
    html += '</div>' +
      '<div class="wbf-m-footer"><button type="button" class="wbf-btn wbf-btn-primary" id="wbf-ev-done">Listo</button></div>' +
      '</div>';

    setModalContent(html);
    renderQRCodes(tickets);
    var done = document.getElementById('wbf-ev-done');
    if (done) done.addEventListener('click', function () { closeModal(); window.location.reload(); });
  }

  // ============================
  // Retorno de Mercado Pago
  // ============================

  function pollOrderStatus(orderId, token, attemptsLeft) {
    apiGet('events-public/orders/' + orderId, { token: token })
      .then(function (d) {
        var order = d.order || {};
        if (order.status === 'paid') {
          renderOrderPaid(d);
        } else if (attemptsLeft > 0) {
          setModalContent(
            '<div class="wbf-m-success"><div class="wbf-m-loading"><span class="wp-booking-qr-spinner"></span>' +
            ' Estamos acreditando tu pago…</div></div>'
          );
          setTimeout(function () { pollOrderStatus(orderId, token, attemptsLeft - 1); }, 3000);
        } else {
          setModalContent(
            '<div class="wbf-m-success"><div class="wbf-success-icon">⏳</div>' +
            '<h2>Pago en acreditación</h2>' +
            '<p>Tu pago está siendo procesado por Mercado Pago. Las entradas llegan a tu email apenas se acredite.</p></div>'
          );
        }
      })
      .catch(function (err) {
        setModalContent('<div class="wbf-m-head"><h2>😕 No pudimos consultar tu orden</h2></div><p class="wbf-m-error">' + esc(err.message) + '</p>');
      });
  }

  function renderOrderPaid(data) {
    var order = data.order || {};
    var ev = data.event || {};
    var tickets = data.tickets || [];
    var html = '<div class="wbf-m-success">' +
      '<div class="wbf-success-icon">✓</div>' +
      '<h2>¡Pago acreditado!</h2>' +
      '<p>' + esc(ev.name || '') + '</p>' +
      '<p class="wbf-m-note">📧 Enviamos las entradas a <strong>' + esc(order.buyerEmail || 'tu email') + '</strong>.</p>' +
      '<div class="wbf-qr-grid">';
    tickets.forEach(function (tk) {
      html += '<div class="wbf-qr-item">' +
        '<div class="wbf-qr-box" data-code="' + esc(tk.code) + '"></div>' +
        '<strong>' + esc(tk.code) + '</strong>' +
        '<small>' + esc(tk.holderName || '') + (tk.ticketType ? ' · ' + esc(tk.ticketType.name) : '') + '</small>' +
        '</div>';
    });
    html += '</div>' +
      '<div class="wbf-m-footer"><button type="button" class="wbf-btn wbf-btn-primary" id="wbf-ev-done">Listo</button></div></div>';
    setModalContent(html);
    renderQRCodes(tickets);
    var done = document.getElementById('wbf-ev-done');
    if (done) done.addEventListener('click', closeModal);
  }

  function handleMpReturn() {
    var params = new URLSearchParams(window.location.search);
    var status = params.get('ticket_status');
    var orderId = params.get('order_id');
    var token = params.get('order_token');
    if (!status || !orderId || !token) return;

    // Limpiar params de la URL para no reprocesar en refresh
    var cleanUrl = new URL(window.location.href);
    ['ticket_status', 'order_id', 'order_token', 'payment_id', 'collection_id', 'collection_status', 'external_reference', 'preference_id', 'payment_type'].forEach(function (k) {
      cleanUrl.searchParams.delete(k);
    });
    try { window.history.replaceState({}, '', cleanUrl.toString()); } catch (e) { }

    if (!modal) return;
    openModal();

    if (status === 'success') {
      setModalContent('<div class="wbf-m-loading"><span class="wp-booking-qr-spinner"></span> Verificando tu pago…</div>');
      pollOrderStatus(orderId, token, 5);
    } else if (status === 'pending') {
      setModalContent(
        '<div class="wbf-m-success"><div class="wbf-success-icon">⏳</div>' +
        '<h2>Pago pendiente</h2>' +
        '<p>Mercado Pago está procesando tu pago. Cuando se acredite, las entradas llegan a tu email.</p></div>'
      );
    } else {
      // failure: si la orden sigue pending, ofrecer reintentar
      apiGet('events-public/orders/' + orderId, { token: token })
        .then(function (d) {
          var order = d.order || {};
          var retry = order.status === 'pending' && order.paymentUrl
            ? '<a class="wbf-btn wbf-btn-pay" href="' + esc(order.paymentUrl) + '">Reintentar pago</a>' : '';
          setModalContent(
            '<div class="wbf-m-success"><div class="wbf-success-icon wbf-icon-fail">✕</div>' +
            '<h2>El pago no se completó</h2>' +
            '<p>No te preocupes: no se generó ningún cargo confirmado.</p>' +
            '<div class="wbf-m-footer">' + retry + '</div></div>'
          );
        })
        .catch(function () {
          setModalContent('<div class="wbf-m-success"><div class="wbf-success-icon wbf-icon-fail">✕</div><h2>El pago no se completó</h2><p>Podés intentar comprar nuevamente.</p></div>');
        });
    }
  }

  // ============================
  // Abrir compra de un evento
  // ============================

  function openEventPurchase(eventId) {
    showModalLoading();
    api('events-public/' + eventId, 'GET')
      .then(function (d) {
        if (!d.event) throw new Error('Evento no disponible.');
        currentEvent = d.event;
        paymentsEnabled = !!d.paymentsEnabled;
        selections = {};
        buyerData = null;
        holdersData = [];

        if (currentEvent.saleState === 'scheduled') {
          var opens = currentEvent.salesStartAt ? fmtDateTime(currentEvent.salesStartAt) : '';
          setModalContent(
            '<div class="wbf-m-head"><h2>' + esc(currentEvent.name) + '</h2></div>' +
            '<p class="wbf-m-note">🕐 La venta de entradas abre el <strong>' + esc(opens) + '</strong>.</p>'
          );
          return;
        }
        if (currentEvent.saleState === 'closed' || currentEvent.salesPausedByLimit) {
          var closedMsg = currentEvent.salesPausedByLimit
            ? '🎟️ La emisión automática de entradas online se encuentra aguardando habilitación en el panel del organizador. Por favor, comunicate directamente con la organización del evento para consultar disponibilidad.'
            : 'La venta de entradas ya cerró.';
          setModalContent(
            '<div class="wbf-m-head"><h2>' + esc(currentEvent.name) + '</h2></div>' +
            '<p class="wbf-m-note">' + esc(closedMsg) + '</p>'
          );
          return;
        }
        renderStepTypes();
      })
      .catch(function (err) {
        showModalError(err.message || 'No se pudo cargar el evento.');
      });
  }

  // ============================
  // Boot
  // ============================

  document.addEventListener('DOMContentLoaded', function () {
    modal = document.getElementById('wbf-events-modal');
    modalBody = document.getElementById('wbf-events-modal-body');
    detailModal = document.getElementById('wbf-event-detail-modal');
    detailBody = document.getElementById('wbf-event-detail-modal-body');

    if (detailModal) {
      var detailClose = detailModal.querySelector('.wbf-event-detail-close');
      if (detailClose) detailClose.addEventListener('click', closeDetailModal);
      detailModal.addEventListener('click', function (e) {
        if (e.target === detailModal) closeDetailModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        // El modal de compra tiene prioridad (está encima); si está cerrado, cierra el detalle.
        if (modal && modal.style.display !== 'none') return;
        if (detailModal.style.display !== 'none') closeDetailModal();
      });
    }

    if (modal) {
      var closeBtn = modal.querySelector('.wbf-events-modal-close');
      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.style.display !== 'none') closeModal();
      });
    }

    document.addEventListener('click', function (e) {
      // Botón "Conseguir entradas / Registrarme" — dentro del detalle (página o modal).
      var buyBtn = e.target.closest('.wbf-event-buy-btn');
      if (buyBtn && !buyBtn.disabled) {
        var buyId = buyBtn.getAttribute('data-event-id');
        if (buyId) openEventPurchase(buyId);
        return;
      }
      // Cards de la lista: CTA o click en cualquier parte de la card → detalle.
      var cta = e.target.closest('.wbf-event-cta');
      var card = e.target.closest('.wbf-event-card--clickable');
      var trigger = cta || card;
      if (!trigger) return;
      var eventId = trigger.getAttribute('data-event-id');
      if (eventId) openEventDetail(eventId);
    });

    // Galería del detalle: flechas, dots y thumbs (delegado — el detalle es estático).
    document.addEventListener('click', function (e) {
      var gbtn = e.target.closest('.wbf-ev-gnav, .wbf-ev-gdot, .wbf-ev-gthumb');
      if (!gbtn) return;
      var gal = gbtn.closest('.wbf-event-gallery');
      if (!gal) return;
      var count = gal.querySelectorAll('.wbf-ev-gthumb').length;
      if (!count) return;
      var idx = Number(gal.getAttribute('data-index')) || 0;
      if (gbtn.classList.contains('wbf-ev-gprev')) idx = (idx - 1 + count) % count;
      else if (gbtn.classList.contains('wbf-ev-gnext')) idx = (idx + 1) % count;
      else idx = Number(gbtn.getAttribute('data-index')) || 0;
      gal.setAttribute('data-index', String(idx));
      var thumb = gal.querySelector('.wbf-ev-gthumb[data-index="' + idx + '"]');
      var main = gal.querySelector('.wbf-event-gallery-main');
      if (thumb && main) main.style.backgroundImage = thumb.style.backgroundImage;
      gal.querySelectorAll('.wbf-ev-gthumb, .wbf-ev-gdot').forEach(function (el) {
        el.classList.toggle('active', Number(el.getAttribute('data-index')) === idx);
      });
    });

    handleMpReturn();
  });
})();
