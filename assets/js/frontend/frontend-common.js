/**
 * Lógica base y utilidades comunes del frontend.
 *
 * @package bookingfacil-reservas
 */

// Comprobar si existe el objeto de configuración del plugin
if (typeof bookingFacilConfig === 'undefined') {}

// Verificar que el proxy esté disponible
if (typeof bookingFacilProxy === 'undefined') {}

// Namespace global para frontend
window.bookingFacilFrontend = window.bookingFacilFrontend || {
  paymentSettings: {
    destino: {
      enabled: true
    },
    transferencia: {
      enabled: false,
      instructions: ''
    },
    mercadopago: {
      enabled: false,
      publicKey: '',
      accessToken: ''
    }
  }
};

// 1. escapeHtml
window.bookingFacilFrontend.escapeHtml = function (str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
};

// 2. formatMoney
window.bookingFacilFrontend.formatMoney = function (amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0
  }).format(amount);
};

// Helpers de fecha
window.bookingFacilFrontend.formatDate = function (dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = String(dateStr).split('-');
  if (!y || !m || !d) return String(dateStr);
  return `${d}/${m}/${y}`;
};
window.bookingFacilFrontend.addDays = function (dateStr, days) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

// Renderiza un desglose por noche a partir del array breakdown
window.bookingFacilFrontend.renderDailyBreakdown = function (breakdown, checkin, qty) {
  if (!Array.isArray(breakdown) || breakdown.length === 0) return '';
  const f = window.bookingFacilFrontend;
  const qtyNum = Number(qty) || 1;
  let html = '<div class="wp-booking-daily-breakdown"><strong>Desglose por noche:</strong><ul>';
  breakdown.forEach((day, idx) => {
    const date = day.date || f.addDays(checkin, idx);
    const base = Number(day.base_price) || 0;
    const occ = Number(day.extra_occupancy_price) || 0;
    const totalDay = (base + occ) * qtyNum;
    const hasRate = day.has_rate !== false && totalDay > 0;
    const priceDisplay = hasRate ? f.formatMoney(totalDay) : '<span style="color:#ef4444;font-weight:600;">Sin tarifa</span>';
    html += `<li><span>${f.formatDate(date)}</span><span>${priceDisplay}</span></li>`;
  });
  html += '</ul></div>';
  return html;
};

// 3. debounce
window.bookingFacilFrontend.debounce = function (fn, wait) {
  let t;
  return function () {
    const ctx = this,
      args = arguments;
    clearTimeout(t);
    t = setTimeout(() => fn.apply(ctx, args), wait || 400);
  };
};

// 4. isSafeUrl
window.bookingFacilFrontend.isSafeUrl = function (url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (e) {
    return false;
  }
};

// 5. fetchWithTimeout
window.bookingFacilFrontend.fetchWithTimeout = function (url, options, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs || 15000);
  return fetch(url, {
    ...options,
    signal: controller.signal
  }).finally(() => clearTimeout(timeoutId));
};

// 6. bookingFacilFetch (via proxy admin-ajax)
window.bookingFacilFrontend.bookingFacilFetch = function (endpoint, method, bodyData) {
  const proxy = typeof bookingFacilProxy !== 'undefined' ? bookingFacilProxy : window.bookingFacilProxy;
  const url = proxy ? proxy.ajax_url : '';
  const params = new URLSearchParams();
  params.append('action', 'booking_facil_proxy');
  params.append('_wpnonce', proxy ? proxy.nonce : '');
  params.append('endpoint', endpoint);
  params.append('method', method || 'GET');
  const fetchOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  if (bodyData && method && method !== 'GET') {
    fetchOptions.body = JSON.stringify(bodyData);
  }
  const targetUrl = `${url}?${params.toString()}`;
  return window.bookingFacilFrontend.fetchWithTimeout(targetUrl, fetchOptions, 15000).then(res => res.json().then(d => ({
    ok: res.ok,
    data: d,
    status: res.status
  }))).then(({
    ok,
    data,
    status
  }) => {
    if (!ok) throw new Error(data.message || 'Error en el servidor.');
    return data;
  });
};

// 7. loadOwnerPaymentSettings
window.bookingFacilFrontend.loadOwnerPaymentSettings = function () {
  return window.bookingFacilFrontend.bookingFacilFetch('owner/payment-settings', 'GET').then(data => {
    console.log('[BookingFacil Frontend] payment-settings recibidas del servidor:', data);
    if (data.success && data.payment_methods_config) {
      window.bookingFacilFrontend.paymentSettings = data.payment_methods_config;
      console.log('[BookingFacil Frontend] paymentSettings asignadas:', window.bookingFacilFrontend.paymentSettings);
    }
  }).catch(err => {
    console.error('[BookingFacil Frontend] Error en loadOwnerPaymentSettings:', err);
  });
};

// 8. renderPaymentOptions
window.bookingFacilFrontend.renderPaymentOptions = function (basePrice, containerSelector, inputName, onChange) {
  const container = document.querySelector(containerSelector);
  if (!container) {
    return;
  }
  const paymentSettings = window.bookingFacilFrontend.paymentSettings;
  const formatMoney = window.bookingFacilFrontend.formatMoney;
  let html = '';
  let hasSelected = false;

  const isTotalOptionActive = function (totalObj) {
    if (!totalObj) return true;
    if (totalObj.enabled === false || totalObj.enabled === 0 || totalObj.enabled === 'false' || totalObj.enabled === '0') {
      return false;
    }
    return true;
  };

  // 1. Pago en Destino
  if (paymentSettings.destino && paymentSettings.destino.enabled) {
    const priceFmt = formatMoney(basePrice);
    const checked = !hasSelected ? 'checked' : '';
    const activeClass = checked ? 'active' : '';
    if (checked) hasSelected = true;
    html += `
      <label class="wp-booking-payment-label ${activeClass}">
        <input type="radio" name="${inputName}" value="destino" data-total="${basePrice}" data-pay-now="${basePrice}" ${checked} class="wbf-style-2a85bc40" />
        <div class="wp-booking-payment-selector">
          <div class="wp-booking-payment-radio-circle"></div>
        </div>
        <div class="wp-booking-payment-info">
          <div class="wp-booking-payment-header">
            <span class="wp-booking-payment-title">🏨 Pago en Destino</span>
          </div>
          <span class="wp-booking-payment-desc">Abone el total del alojamiento al ingresar al establecimiento.</span>
        </div>
        <div class="wp-booking-payment-pricing">
          <span class="wp-booking-payment-price-label">Total a pagar</span>
          <span class="wp-booking-payment-price-value">${priceFmt}</span>
          <span class="wp-booking-payment-price-subtext">Abonar al llegar</span>
        </div>
      </label>
    `;
  }

  // 2. Transferencia Bancaria
  if (paymentSettings.transferencia && paymentSettings.transferencia.enabled) {
    const isTransferTotalEnabled = isTotalOptionActive(paymentSettings.transferencia.total);
    console.log('[BookingFacil Frontend] Transferencia total habilitada?:', isTransferTotalEnabled, paymentSettings.transferencia.total);
    if (isTransferTotalEnabled) {
      const disc = (paymentSettings.transferencia.total && paymentSettings.transferencia.total.discount) || 0;
      const surc = (paymentSettings.transferencia.total && paymentSettings.transferencia.total.surcharge) || 0;
      const total = basePrice * (1 - disc / 100 + surc / 100);
      const totalFmt = formatMoney(total);
      let badge = '';
      if (disc > 0) badge = `<span class="wp-booking-badge-discount">🏷️ -${disc}% desc.</span>`;
      if (surc > 0) badge = `<span class="wp-booking-badge-surcharge">⚡ +${surc}% rec.</span>`;
      const checked = !hasSelected ? 'checked' : '';
      const activeClass = checked ? 'active' : '';
      if (checked) hasSelected = true;
      html += `
        <label class="wp-booking-payment-label ${activeClass}">
          <input type="radio" name="${inputName}" value="transferencia_total" data-total="${total}" data-pay-now="${total}" ${checked} class="wbf-style-2a85bc40" />
          <div class="wp-booking-payment-selector">
            <div class="wp-booking-payment-radio-circle"></div>
          </div>
          <div class="wp-booking-payment-info">
            <div class="wp-booking-payment-header">
              <span class="wp-booking-payment-title">🏦 Transferencia Bancaria (100%)</span>
              ${badge ? `<div class="wp-booking-payment-badge-container wbf-style-e6938bc0">${badge}</div>` : ''}
            </div>
            <span class="wp-booking-payment-desc">Pague el total de la reserva mediante transferencia bancaria.</span>
          </div>
          <div class="wp-booking-payment-pricing">
            <span class="wp-booking-payment-price-label">Total a transferir</span>
            <span class="wp-booking-payment-price-value">${totalFmt}</span>
            <span class="wp-booking-payment-price-subtext">Transferir hoy</span>
          </div>
        </label>
      `;
    }
    if (paymentSettings.transferencia.parcial && paymentSettings.transferencia.parcial.enabled) {
      const pct = paymentSettings.transferencia.parcial.percentage || 50;
      const pDisc = paymentSettings.transferencia.parcial.discount || 0;
      const pSurc = paymentSettings.transferencia.parcial.surcharge || 0;
      const payNow = basePrice * (pct / 100) * (1 - pDisc / 100 + pSurc / 100);
      const payNowFmt = formatMoney(payNow);
      const rest = basePrice - basePrice * (pct / 100);
      const restFmt = formatMoney(rest);
      let pBadge = '';
      if (pDisc > 0) pBadge = `<span class="wp-booking-badge-discount">🏷️ -${pDisc}% desc. seña</span>`;
      if (pSurc > 0) pBadge = `<span class="wp-booking-badge-surcharge">⚡ +${pSurc}% rec. seña</span>`;
      const checkedParcial = !hasSelected ? 'checked' : '';
      const activeClassParcial = checkedParcial ? 'active' : '';
      if (checkedParcial) hasSelected = true;
      html += `
        <label class="wp-booking-payment-label ${activeClassParcial}">
          <input type="radio" name="${inputName}" value="transferencia_parcial" data-total="${basePrice}" data-pay-now="${payNow}" ${checkedParcial} class="wbf-style-2a85bc40" />
          <div class="wp-booking-payment-selector">
            <div class="wp-booking-payment-radio-circle"></div>
          </div>
          <div class="wp-booking-payment-info">
            <div class="wp-booking-payment-header">
              <span class="wp-booking-payment-title">🏦 Transferencia Bancaria (Seña ${pct}%)</span>
              ${pBadge ? `<div class="wp-booking-payment-badge-container wbf-style-e6938bc0">${pBadge}</div>` : ''}
            </div>
            <span class="wp-booking-payment-desc">Reserve abonando el ${pct}% hoy y pague el saldo al ingresar.</span>
          </div>
          <div class="wp-booking-payment-pricing">
            <span class="wp-booking-payment-price-label">Seña hoy</span>
            <span class="wp-booking-payment-price-value">${payNowFmt}</span>
            <span class="wp-booking-payment-price-subtext">Saldo en destino: ${restFmt}</span>
          </div>
        </label>
      `;
    }
  }

  // 3. Mercado Pago
  if (paymentSettings.mercadopago && paymentSettings.mercadopago.enabled) {
    const isMpTotalEnabled = isTotalOptionActive(paymentSettings.mercadopago.total);
    console.log('[BookingFacil Frontend] Mercado Pago total habilitado?:', isMpTotalEnabled, paymentSettings.mercadopago.total);
    if (isMpTotalEnabled) {
      const disc = (paymentSettings.mercadopago.total && paymentSettings.mercadopago.total.discount) || 0;
      const surc = (paymentSettings.mercadopago.total && paymentSettings.mercadopago.total.surcharge) || 0;
      const total = basePrice * (1 - disc / 100 + surc / 100);
      const totalFmt = formatMoney(total);
      let badge = '';
      if (disc > 0) badge = `<span class="wp-booking-badge-discount">🏷️ -${disc}% desc.</span>`;
      if (surc > 0) badge = `<span class="wp-booking-badge-surcharge">⚡ +${surc}% rec.</span>`;
      const checked = !hasSelected ? 'checked' : '';
      const activeClass = checked ? 'active' : '';
      if (checked) hasSelected = true;
      html += `
        <label class="wp-booking-payment-label ${activeClass}">
          <input type="radio" name="${inputName}" value="mercadopago_total" data-total="${total}" data-pay-now="${total}" ${checked} class="wbf-style-2a85bc40" />
          <div class="wp-booking-payment-selector">
            <div class="wp-booking-payment-radio-circle"></div>
          </div>
          <div class="wp-booking-payment-info">
            <div class="wp-booking-payment-header">
              <span class="wp-booking-payment-title">💳 Mercado Pago (100% Online)</span>
              ${badge ? `<div class="wp-booking-payment-badge-container wbf-style-e6938bc0">${badge}</div>` : ''}
            </div>
            <span class="wp-booking-payment-desc">Pague de forma segura con tarjeta o dinero en cuenta de Mercado Pago.</span>
          </div>
          <div class="wp-booking-payment-pricing">
            <span class="wp-booking-payment-price-label">Total a pagar</span>
            <span class="wp-booking-payment-price-value">${totalFmt}</span>
            <span class="wp-booking-payment-price-subtext">Pagar online</span>
          </div>
        </label>
      `;
    }
    if (paymentSettings.mercadopago.parcial && paymentSettings.mercadopago.parcial.enabled) {
      const pct = paymentSettings.mercadopago.parcial.percentage || 50;
      const pDisc = paymentSettings.mercadopago.parcial.discount || 0;
      const pSurc = paymentSettings.mercadopago.parcial.surcharge || 0;
      const payNow = basePrice * (pct / 100) * (1 - pDisc / 100 + pSurc / 100);
      const payNowFmt = formatMoney(payNow);
      const rest = basePrice - basePrice * (pct / 100);
      const restFmt = formatMoney(rest);
      let pBadge = '';
      if (pDisc > 0) pBadge = `<span class="wp-booking-badge-discount">🏷️ -${pDisc}% desc. seña</span>`;
      if (pSurc > 0) pBadge = `<span class="wp-booking-badge-surcharge">⚡ +${pSurc}% rec. seña</span>`;
      const checkedParcial = !hasSelected ? 'checked' : '';
      const activeClassParcial = checkedParcial ? 'active' : '';
      if (checkedParcial) hasSelected = true;
      html += `
        <label class="wp-booking-payment-label ${activeClassParcial}">
          <input type="radio" name="${inputName}" value="mercadopago_parcial" data-total="${basePrice}" data-pay-now="${payNow}" ${checkedParcial} class="wbf-style-2a85bc40" />
          <div class="wp-booking-payment-selector">
            <div class="wp-booking-payment-radio-circle"></div>
          </div>
          <div class="wp-booking-payment-info">
            <div class="wp-booking-payment-header">
              <span class="wp-booking-payment-title">💳 Mercado Pago (Seña ${pct}% Online)</span>
              ${pBadge ? `<div class="wp-booking-payment-badge-container wbf-style-e6938bc0">${pBadge}</div>` : ''}
            </div>
            <span class="wp-booking-payment-desc">Pague online la seña del ${pct}% hoy y el saldo al ingresar.</span>
          </div>
          <div class="wp-booking-payment-pricing">
            <span class="wp-booking-payment-price-label">Seña hoy</span>
            <span class="wp-booking-payment-price-value">${payNowFmt}</span>
            <span class="wp-booking-payment-price-subtext">Saldo en destino: ${restFmt}</span>
          </div>
        </label>
      `;
    }

    // 4. Mercado Pago con QR
    if (isMpTotalEnabled) {
      const disc = (paymentSettings.mercadopago.total && paymentSettings.mercadopago.total.discount) || 0;
      const surc = (paymentSettings.mercadopago.total && paymentSettings.mercadopago.total.surcharge) || 0;
      const total = basePrice * (1 - disc / 100 + surc / 100);
      const totalFmt = formatMoney(total);
      const qrChecked = !hasSelected ? 'checked' : '';
      const qrActiveClass = qrChecked ? 'active' : '';
      if (qrChecked) hasSelected = true;
      html += `
        <label class="wp-booking-payment-label ${qrActiveClass}">
          <input type="radio" name="${inputName}" value="mercadopago_qr" data-total="${total}" data-pay-now="${total}" ${qrChecked} class="wbf-style-2a85bc40" />
          <div class="wp-booking-payment-selector">
            <div class="wp-booking-payment-radio-circle"></div>
          </div>
          <div class="wp-booking-payment-info">
            <div class="wp-booking-payment-header">
              <span class="wp-booking-payment-title">📱 Mercado Pago con QR</span>
            </div>
            <span class="wp-booking-payment-desc">Escaneá el QR con tu celular para pagar con Mercado Pago.</span>
          </div>
          <div class="wp-booking-payment-pricing">
            <span class="wp-booking-payment-price-label">Total a pagar</span>
            <span class="wp-booking-payment-price-value">${totalFmt}</span>
            <span class="wp-booking-payment-price-subtext">Escanear QR</span>
          </div>
        </label>
      `;
    }
  }

  // Mostrar datos bancarios si está habilitada la transferencia
  let bankDetailsHtml = '';
  if (paymentSettings.transferencia && paymentSettings.transferencia.enabled && paymentSettings.transferencia.instructions) {
    const instructions = window.bookingFacilFrontend.escapeHtml(paymentSettings.transferencia.instructions).replace(/\n/g, '<br>');
    bankDetailsHtml = `
      <div class="wp-booking-bank-details wp-booking-ic-5295074d">
        <h4 class="wp-booking-ic-c249bc7e">🏦 Datos bancarios para transferir</h4>
        <div class="wp-booking-ic-b8b3850a">${instructions}</div>
      </div>
    `;
  }
  container.innerHTML = html + bankDetailsHtml;
  function toggleBankDetails() {
    const bankDetails = container.querySelector('.wp-booking-bank-details');
    if (!bankDetails) return;
    const selected = container.querySelector(`input[name="${inputName}"]:checked`);
    const showTransfer = selected && String(selected.value).indexOf('transferencia') === 0;
    bankDetails.style.display = showTransfer ? 'block' : 'none';
  }
  const radioInputs = container.querySelectorAll(`input[name="${inputName}"]`);
  radioInputs.forEach(radio => {
    radio.addEventListener('change', function () {
      container.querySelectorAll('.wp-booking-payment-label').forEach(lbl => {
        lbl.classList.remove('active');
      });
      const activeLabel = this.closest('.wp-booking-payment-label');
      if (activeLabel) {
        activeLabel.classList.add('active');
      }
      toggleBankDetails();
      if (typeof onChange === 'function') {
        onChange(this.value);
      }
    });
  });
  toggleBankDetails();
};

// 10. pollBookingStatus: consulta el estado de una reserva cada intervalo y ejecuta callback cuando se confirma
window.bookingFacilFrontend.pollBookingStatus = function (bookingId, onConfirmed, onError, options = {}) {
  const interval = options.interval || 5000;
  const maxAttempts = options.maxAttempts || 180; // 15 minutos por defecto (180 * 5s)
  let attempts = 0;
  let timer = null;
  const f = window.bookingFacilFrontend;
  const check = function () {
    attempts++;
    if (attempts > maxAttempts) {
      clearInterval(timer);
      if (onError) onError('Si ya abonaste, tu reserva se confirmará automáticamente. Podés cerrar esta ventana y revisar tu email. Si el pago falló, contactate con el alojamiento.');
      return;
    }
    f.bookingFacilFetch(`bookings/${bookingId}/status`, 'GET').then(data => {
      if (data.success && data.booking) {
        if (data.booking.status === 'confirmed') {
          clearInterval(timer);
          if (onConfirmed) onConfirmed(data.booking);
        }
      }
    }).catch(err => {});
  };
  timer = setInterval(check, interval);
  check();
  return timer;
};

// Inicializar de forma inmediata la carga de metodos de pago
window.bookingFacilFrontend.paymentSettingsPromise = window.bookingFacilFrontend.loadOwnerPaymentSettings();

// Inicializar countdown de reconexión cuando el servidor está caído
(function () {
  const countdownEls = document.querySelectorAll('.wp-booking-retry-countdown');
  if (!countdownEls.length) return;
  const retryBtns = document.querySelectorAll('.wp-booking-retry-now');
  let remaining = 10;
  let interval = null;
  function doReload() {
    if (interval) clearInterval(interval);
    window.location.reload();
  }
  retryBtns.forEach(function (btn) {
    btn.addEventListener('click', doReload);
  });
  interval = setInterval(function () {
    remaining--;
    countdownEls.forEach(function (el) {
      el.textContent = remaining;
    });
    if (remaining <= 0) {
      doReload();
    }
  }, 1000);
})();