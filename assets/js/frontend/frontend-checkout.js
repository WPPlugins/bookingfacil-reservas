/**
 * Lógica de Checkout de Reservas (Modal Clásico) y Página de Agradecimiento.
 *
 * @package bookingfacil-reservas
 */

(function () {
  function initBookingCheckout() {
    // Vincular namespace global
    const f = window.bookingFacilFrontend;
    if (!f) return;
    const modal = document.getElementById('wp-booking-modal');
    const closeButton = document.querySelector('.wp-booking-modal-close');
    const form = document.getElementById('wp-booking-form');
    const msgDiv = document.getElementById('wp-booking-form-msg');
    const submitBtn = form ? form.querySelector('.wp-booking-btn-submit') : null;
    const checkinInput = document.getElementById('booking_facil_checkin');
    const checkoutInput = document.getElementById('wp-booking-checkout');
    const quantityInput = document.getElementById('booking_facil_quantity');
    const adultsInput = document.getElementById('booking_facil_adults');
    const childrenInput = document.getElementById('booking_facil_children');
    const quoteSummary = document.getElementById('wp-booking-quote-summary');
    const availabilityResult = document.getElementById('wp-booking-availability-result');
    const step1 = document.getElementById('wp-booking-step-1');
    const step2 = document.getElementById('wp-booking-step-2');
    const checkAvailabilityBtn = document.getElementById('wp-booking-check-availability');
    const backStep1Btn = document.getElementById('wp-booking-back-step-1');
    let currentQuoteData = null;
    let turnstileWidgetId = null;
    let turnstileToken = null;
    let turnstileReadyPromise = null;
    let pendingCaptchaSubmit = false;
    function initCheckoutTurnstile() {
      const cfg = window.bookingFacilConfig || {};
      const container = document.getElementById('wp-booking-turnstile-container');
      if (!container || !cfg.turnstile_sitekey) {
        return Promise.resolve();
      }
      if (turnstileWidgetId !== null && window.turnstile) {
        return Promise.resolve();
      }
      if (turnstileReadyPromise) return turnstileReadyPromise;
      turnstileReadyPromise = new Promise(function (resolve) {
        function renderWidget() {
          if (!window.turnstile) {
            setTimeout(renderWidget, 300);
            return;
          }
          try {
            turnstileWidgetId = window.turnstile.render('#wp-booking-turnstile-container', {
              sitekey: cfg.turnstile_sitekey,
              size: 'invisible',
              execution: 'execute',
              callback: function (token) {
                turnstileToken = token;
                if (pendingCaptchaSubmit && form) {
                  pendingCaptchaSubmit = false;
                  form.requestSubmit();
                }
              },
              'error-callback': function (error) {
                turnstileToken = null;
              }
            });
            resolve();
          } catch (error) {
            resolve();
          }
        }
        renderWidget();
      });
      return turnstileReadyPromise;
    }
    function loadCheckoutTurnstileScript() {
      const cfg = window.bookingFacilConfig || {};
      if (!cfg.turnstile_sitekey) return;
      // El script de Turnstile se encola ahora desde PHP con wp_enqueue_script.
      initCheckoutTurnstile();
    }

    // Referencias a las instancias de Flatpickr del modal (se inicializan al abrir)
    let modalCheckinFp = null;
    let modalCheckoutFp = null;
    function initModalDatepickers() {
      if (typeof flatpickr === 'undefined' || !checkinInput || !checkoutInput) {
        return;
      }
      checkinInput.disabled = false;
      checkoutInput.disabled = false;
      checkinInput.readOnly = false;
      checkoutInput.readOnly = false;
      checkinInput.removeAttribute('readonly');
      checkoutInput.removeAttribute('readonly');
      flatpickr.localize(flatpickr.l10ns.es);
      const today = new Date();
      const tomorrow = new Date();
      tomorrow.setDate(today.getDate() + 1);

      // Destruir instancias previas para evitar duplicados si el modal se reabre
      if (modalCheckinFp && typeof modalCheckinFp.destroy === 'function') {
        modalCheckinFp.destroy();
      }
      if (modalCheckoutFp && typeof modalCheckoutFp.destroy === 'function') {
        modalCheckoutFp.destroy();
      }
      modalCheckinFp = flatpickr(checkinInput, {
        dateFormat: 'Y-m-d',
        altInput: true,
        altInputClass: 'wp-booking-date-picker-input',
        altFormat: 'd/m/Y',
        allowInput: true,
        clickOpens: true,
        disableMobile: true,
        minDate: 'today',
        onReady: function (selectedDates, dateStr, instance) {
          if (instance.altInput) {
            instance.altInput.readOnly = false;
            instance.altInput.removeAttribute('readonly');
            instance.altInput.disabled = false;
          }
        },
        onChange: function (selectedDates) {
          if (selectedDates.length > 0 && modalCheckoutFp) {
            const nextDay = new Date(selectedDates[0]);
            nextDay.setDate(nextDay.getDate() + 1);
            modalCheckoutFp.set('minDate', nextDay);
            if (modalCheckoutFp.selectedDates.length > 0 && modalCheckoutFp.selectedDates[0] <= selectedDates[0]) {
              modalCheckoutFp.setDate(nextDay);
            }
          }
        }
      });
      modalCheckoutFp = flatpickr(checkoutInput, {
        dateFormat: 'Y-m-d',
        altInput: true,
        altInputClass: 'wp-booking-date-picker-input',
        altFormat: 'd/m/Y',
        allowInput: true,
        clickOpens: true,
        disableMobile: true,
        minDate: tomorrow,
        onReady: function (selectedDates, dateStr, instance) {
          if (instance.altInput) {
            instance.altInput.readOnly = false;
            instance.altInput.removeAttribute('readonly');
            instance.altInput.disabled = false;
          }
        },
        onChange: function () {}
      });
      [modalCheckinFp, modalCheckoutFp].forEach(function (instance) {
        if (instance && instance.altInput) {
          instance.altInput.disabled = false;
          instance.altInput.readOnly = false;
          instance.altInput.removeAttribute('readonly');
          instance.altInput.style.pointerEvents = 'auto';
          instance.altInput.style.cursor = 'pointer';
          instance.altInput.addEventListener('click', function () {
            instance.open();
          });
        }
        if (instance && instance._input) {
          instance._input.disabled = false;
          instance._input.readOnly = false;
          instance._input.style.pointerEvents = 'auto';
          instance._input.addEventListener('click', function () {
            instance.open();
          });
        }
      });
    }
    const urlParams = new URLSearchParams(window.location.search);
    const bookingStatus = urlParams.get('booking_status');

    // Si estamos en la página de éxito
    if (bookingStatus === 'success') {
      f.paymentSettingsPromise.then(() => {
        renderThanksPage();
      }).catch(() => {
        renderThanksPage();
      });
      return;
    }
    function renderThanksPage() {
      const bookingId = f.escapeHtml(urlParams.get('booking_id') || '0');
      const guestName = f.escapeHtml(urlParams.get('guest_name') || 'Huésped');
      const totalPrice = urlParams.get('total_price') || '0';
      const paymentMethod = urlParams.get('payment_method') || 'destino';
      const container = document.querySelector('.wp-booking-container');
      const priceFormatted = f.formatMoney(Number(totalPrice));

      // Disparar evento de conversión final purchase en dataLayer (Página de Gracias)
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'purchase',
          ecommerce: {
            transaction_id: String(bookingId),
            value: Number(totalPrice) || 0,
            currency: 'ARS',
            payment_type: paymentMethod
          }
        });
      } catch (e) {}

      if (!container) return;
      let paymentText = 'Pago en Destino (Al ingresar)';
      if (paymentMethod === 'mercadopago' || paymentMethod === 'mercadopago_total') {
        paymentText = 'Tarjeta / Mercado Pago (Pago 100% Online)';
      } else if (paymentMethod === 'mercadopago_parcial') {
        paymentText = 'Tarjeta / Mercado Pago (Seña Online)';
      } else if (paymentMethod === 'transferencia' || paymentMethod === 'transferencia_total') {
        paymentText = 'Transferencia Bancaria (Pago 100%)';
      } else if (paymentMethod === 'transferencia_parcial') {
        paymentText = 'Transferencia Bancaria (Seña)';
      }
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('booking_status');
      cleanUrl.searchParams.delete('booking_id');
      cleanUrl.searchParams.delete('guest_name');
      cleanUrl.searchParams.delete('total_price');
      cleanUrl.searchParams.delete('payment_method');
      let paymentMethodFriendly = 'pago en destino';
      if (paymentMethod.indexOf('transferencia') === 0) {
        paymentMethodFriendly = 'transferencia bancaria';
      } else if (paymentMethod.indexOf('mercadopago') === 0) {
        paymentMethodFriendly = 'Mercado Pago';
      }
      const cfg = window.bookingFacilConfig || {};
      const whatsappPhone = cfg.whatsapp_number || '';
      const waMessage = `Hola, mi nombre es ${guestName}. Confirmo que realicé mi reserva #${bookingId} con método: ${paymentMethodFriendly}. ¡Muchas gracias!`;
      const whatsappUrl = whatsappPhone ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(waMessage)}` : '';
      const steps = cfg.booking_steps || [];
      let stepsHtml = '';
      steps.forEach((step, idx) => {
        const titleHtml = step.link ? `<a href="${f.escapeHtml(step.link)}" target="_blank" rel="noopener noreferrer" class="wbf-style-d1930091">${f.escapeHtml(step.title)}</a>` : f.escapeHtml(step.title);
        stepsHtml += `
        <div class="wp-booking-step-item">
          <div class="wp-booking-step-num">${idx + 1}</div>
          <div class="wp-booking-step-content">
            <label>${titleHtml}</label>
            <p>${f.escapeHtml(step.text)}</p>
          </div>
        </div>
      `;
      });
      let bankDetailsHtml = '';
      if (paymentMethod.indexOf('transferencia') === 0 && f.paymentSettings.transferencia && f.paymentSettings.transferencia.instructions) {
        const formattedInstructions = f.escapeHtml(f.paymentSettings.transferencia.instructions).replace(/\n/g, '<br>');
        bankDetailsHtml = `
        <div class="wp-booking-bank-details-card wbf-style-47026f98">
          <h4 class="wbf-style-473165bb">🏦 Datos Bancarios para Transferir</h4>
          <div class="wbf-style-1b5e056f">
            ${formattedInstructions}
          </div>
          <p class="wbf-style-ffd6c75b">Por favor, realiza la transferencia del importe y envíanos el comprobante.</p>
        </div>
      `;
      }
      const showBranding = !window.bookingFacilConfig || window.bookingFacilConfig.show_branding !== false;
      const brandingBadgeHtml = showBranding ? `
        <div class="wp-booking-powered-by wp-booking-powered-by--voucher">
          <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=voucher_thanks" target="_blank" rel="nofollow noopener" title="Conocé Booking Fácil - Software de Reservas Directas" aria-label="Conocer el software de reservas Booking Fácil (se abre en una nueva pestaña)">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>
            <span>Tecnología de reserva por <strong>Booking Fácil</strong></span>
          </a>
        </div>
      ` : '';
      container.innerHTML = `
      <div class="wp-booking-thanks-view wbf-style-e4243705">
        <div class="wp-booking-thanks-icon wbf-style-97e72092">✓</div>
        <h1 class="wbf-style-46602049">¡Reserva Confirmada! 🎉</h1>
        <p class="wp-booking-thanks-subtitle wbf-style-6c287ab6">
          ¡Hola <strong>${guestName}</strong>! Muchas gracias por elegirnos. Tu solicitud de reserva se ha registrado de manera exitosa y hemos bloqueado las fechas solicitadas para ti.
        </p>
 
        <div class="wp-booking-thanks-card wbf-style-8178889c">
          <h3 class="wbf-style-694744ab">Detalle de la Reserva</h3>
          <div class="wp-booking-thanks-row wbf-style-cdc93c49">
            <span class="label wbf-style-9d42f9c2">Código de Reserva:</span>
            <span class="value"><strong class="wp-booking-thanks-code wbf-style-3d724506">#${bookingId}</strong></span>
          </div>
          <div class="wp-booking-thanks-row wbf-style-cdc93c49">
            <span class="label wbf-style-9d42f9c2">Método de Pago:</span>
            <span class="value wbf-style-db117290">${paymentText}</span>
          </div>
          <div class="wp-booking-thanks-row wbf-style-c71e5874">
            <span class="label wbf-style-9d42f9c2">Importe a Abonar:</span>
            <span class="value wbf-style-2b968db0">${priceFormatted} ARS</span>
          </div>
        </div>

        ${bankDetailsHtml}
 
        <div class="wp-booking-steps wbf-style-bb9c2227">
          <h3 class="wbf-style-694744ab">¿Qué sucede ahora?</h3>
          ${stepsHtml}
        </div>
 
        <div class="wp-booking-thanks-actions wbf-style-4bd8424a">
          <a href="${cleanUrl.toString()}" class="wp-booking-btn wp-booking-btn-book wbf-style-8354e9b3">🏠 Volver al inicio</a>
          ${whatsappUrl ? `<a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="wp-booking-btn wp-booking-btn-whatsapp wbf-style-86c5f3c7">💬 Enviar WhatsApp</a>` : ''}
        </div>

        ${brandingBadgeHtml}
      </div>
    `;
      container.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }

    // Abrir modal clasico (Delegacion de Eventos)
    document.addEventListener('click', function (e) {
      const button = e.target.closest('.wp-booking-open-modal');
      if (button) {
        e.preventDefault();
        const propertyId = button.getAttribute('data-property-id');
        const unitId = button.getAttribute('data-unit-id');
        const unitName = button.getAttribute('data-unit-name');
        const unitServicesRaw = button.getAttribute('data-unit-services');
        document.getElementById('wp-booking-property-id').value = propertyId;
        document.getElementById('wp-booking-unit-id').value = unitId;
        document.getElementById('wp-booking-selected-property-name').textContent = unitName;

        // Renderizar servicios adicionales de la unidad
        const extraServicesGroup = document.getElementById('wp-booking-extra-services-group');
        const extraServicesList = document.getElementById('wp-booking-extra-services-list');
        if (extraServicesGroup && extraServicesList) {
          extraServicesList.innerHTML = '';
          let hasServices = false;
          if (unitServicesRaw) {
            try {
              const services = JSON.parse(unitServicesRaw);
              if (Array.isArray(services) && services.length > 0) {
                services.forEach(function (service, index) {
                  const name = typeof service === 'string' ? service : service.name || '';
                  const price = typeof service === 'object' ? Number(service.price || 0) : 0;
                  const isFree = price === 0;
                  const priceText = isFree ? '(Incluido)' : '+' + f.formatMoney(price);
                  const checkedAttr = isFree ? 'checked disabled' : '';
                  const labelClass = isFree ? 'wbf-style-25c4043f wp-booking-service-included' : 'wbf-style-25c4043f';
                  const inputId = 'wp-booking-extra-service-' + index;
                  const serviceHtml = `
                    <label for="${inputId}" class="${labelClass}">
                      <input type="checkbox" id="${inputId}" name="extra_services[]" class="wp-booking-extra-service-checkbox wbf-style-8bf43a96" value="${f.escapeHtml(name)}" data-price="${price}" ${checkedAttr} />
                      <span class="wbf-style-49cdf874">${f.escapeHtml(name)} <small class="wbf-style-79300c79">${priceText}</small></span>
                    </label>
                  `;
                  extraServicesList.insertAdjacentHTML('beforeend', serviceHtml);
                  hasServices = true;
                });
              }
            } catch (err) {}
          }
          extraServicesGroup.style.display = hasServices ? 'block' : 'none';
        }
        const searchCheckin = document.getElementById('search_checkin');
        const searchCheckout = document.getElementById('search_checkout');
        const modalCheckin = document.getElementById('booking_facil_checkin');
        const modalCheckout = document.getElementById('wp-booking-checkout');
        if (modal) {
          modal.style.display = 'flex';
        }
        turnstileToken = null;
        pendingCaptchaSubmit = false;
        loadCheckoutTurnstileScript();

        // Resetear pasos: mostrar paso 1, ocultar paso 2
        if (step1) step1.style.display = 'block';
        if (step2) step2.style.display = 'none';
        if (msgDiv) {
          msgDiv.style.display = 'none';
          msgDiv.className = '';
          msgDiv.textContent = '';
        }
        if (document.getElementById('booking_facil_quantity')) {
          document.getElementById('booking_facil_quantity').value = 1;
        }
        if (adultsInput) adultsInput.value = '2';
        if (childrenInput) childrenInput.value = '0';
        if (quoteSummary) {
          quoteSummary.style.display = 'none';
          quoteSummary.innerHTML = '';
        }
        if (availabilityResult) {
          availabilityResult.innerHTML = '';
        }
        if (availabilityResult) availabilityResult.style.display = 'none';

        // Inicializar flatpickr en el modal justo al abrir (evita problemas con inputs ocultos)
        initModalDatepickers();

        // Copiar fechas del buscador si existen, a través de flatpickr
        if (searchCheckin && searchCheckin.value && modalCheckinFp) {
          modalCheckinFp.setDate(searchCheckin.value);
        }
        if (searchCheckout && searchCheckout.value && modalCheckoutFp) {
          modalCheckoutFp.setDate(searchCheckout.value);
        }
      }
    });
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        if (modal) modal.style.display = 'none';
      });
    }
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) {
          modal.style.display = 'none';
        }
      });
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const propertyId = document.getElementById('wp-booking-property-id').value;
        const unitId = document.getElementById('wp-booking-unit-id').value;
        const guestName = document.getElementById('booking_facil_guest_name').value;
        const guestEmail = document.getElementById('booking_facil_guest_email').value;
        const guestPhone = document.getElementById('booking_facil_guest_phone').value;
        const checkin = document.getElementById('booking_facil_checkin').value;
        const checkout = document.getElementById('wp-booking-checkout').value;
        const quantity = document.getElementById('booking_facil_quantity').value;
        const selectedPaymentRadio = form.querySelector('input[name="payment_method"]:checked');
        if (!selectedPaymentRadio) {
          alert('Por favor, selecciona un método de pago.');
          return;
        }
        const paymentMethod = selectedPaymentRadio.value;
        const extraServices = [];
        form.querySelectorAll('.wp-booking-extra-service-checkbox:checked').forEach(function (cb) {
          extraServices.push({
            name: cb.value,
            price: Number(cb.getAttribute('data-price')) || 0
          });
        });
        const payload = {
          property_id: propertyId,
          unit_id: unitId,
          guest_name: guestName,
          guest_email: guestEmail,
          guest_phone: guestPhone,
          checkin: checkin,
          checkout: checkout,
          payment_method: paymentMethod,
          quantity: quantity,
          adults: adultsInput ? Number(adultsInput.value) : 2,
          children: childrenInput ? Number(childrenInput.value) : 0,
          extra_services: extraServices,
          success_url: window.location.href
        };
        if (msgDiv) {
          msgDiv.style.display = 'block';
          msgDiv.className = '';
          msgDiv.style.backgroundColor = '#f0f0f1';
          msgDiv.style.color = '#50575e';
          msgDiv.textContent = 'Procesando tu reserva...';
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Procesando...';
        }

        // El backend exige Turnstile para pago en destino. Obtener token antes de enviar.
        const cfg = window.bookingFacilConfig || {};
        if (paymentMethod === 'destino' && cfg.turnstile_sitekey && !turnstileToken) {
          pendingCaptchaSubmit = true;
          if (msgDiv) msgDiv.textContent = 'Verificando seguridad...';
          initCheckoutTurnstile().then(function () {
            if (window.turnstile && turnstileWidgetId !== null) {
              window.turnstile.execute(turnstileWidgetId);
            } else {
              pendingCaptchaSubmit = false;
              if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Confirmar Reserva';
              }
              if (msgDiv) msgDiv.textContent = 'No se pudo inicializar la verificación de seguridad.';
            }
          });
          return;
        }
        if (turnstileToken) {
          payload.captcha_token = turnstileToken;
        }
        f.bookingFacilFetch('bookings', 'POST', payload).then(data => {
          if (msgDiv) {
            msgDiv.className = 'success';
            msgDiv.style.backgroundColor = '#e7f4ec';
            msgDiv.style.color = '#0e6231';
          }
          const isMp = paymentMethod.indexOf('mercadopago') === 0;
          const isQr = paymentMethod === 'mercadopago_qr';
          if (isMp && data.payment_url) {
            if (isQr) {
              if (msgDiv) {
                msgDiv.className = 'success';
                msgDiv.style.backgroundColor = '#e7f4ec';
                msgDiv.style.color = '#0e6231';
                msgDiv.style.textAlign = 'center';
                msgDiv.style.padding = '30px 20px';
                msgDiv.innerHTML = `
                  <strong class="wbf-style-b441ec34">¡Reserva registrada!</strong>
                  <span class="wbf-style-51b4da53">Escaneá el QR con tu celular para pagar.</span>
                  <div id="wp-booking-qr-container" class="wbf-style-c7bff3f6"></div>
                  <a href="${f.escapeHtml(data.payment_url)}" target="_blank" class="wp-booking-btn wbf-style-763cd96b">Pagar ahora</a>
                  <div id="wp-booking-qr-status" class="wbf-style-935792a7">
                    <span class="wp-booking-qr-spinner"></span>
                    <span>Esperando confirmación de pago...</span>
                  </div>
                `;
              }
              if (typeof QRCode !== 'undefined') {
                new QRCode(document.getElementById('wp-booking-qr-container'), {
                  text: data.payment_url,
                  width: 256,
                  height: 256,
                  colorDark: '#000000',
                  colorLight: '#ffffff',
                  correctLevel: QRCode.CorrectLevel.H
                });
              } else {}
              f.pollBookingStatus(data.booking_id, function (booking) {
                const currentUrl = new URL(window.location.href);
                currentUrl.searchParams.set('booking_status', 'success');
                currentUrl.searchParams.set('booking_id', data.booking_id);
                currentUrl.searchParams.set('guest_name', guestName);
                currentUrl.searchParams.set('total_price', booking.total_price || data.total_price || 0);
                currentUrl.searchParams.set('payment_method', paymentMethod);
                window.location.href = currentUrl.toString();
              }, function (errMsg) {
                const statusDiv = document.getElementById('wp-booking-qr-status');
                if (statusDiv) {
                  statusDiv.innerHTML = `<span class="wp-booking-ic-446724fb">${f.escapeHtml(errMsg)}</span>`;
                }
              });
            } else {
              if (msgDiv) {
                msgDiv.innerHTML = `<strong>¡Reserva registrada!</strong><br>Redirigiendo a Mercado Pago para abonar la seña...`;
              }
              if (f.isSafeUrl(data.payment_url)) {
                setTimeout(() => {
                  window.location.href = data.payment_url;
                }, 1500);
              } else {
                if (msgDiv) {
                  msgDiv.className = 'error';
                  msgDiv.style.backgroundColor = '#fbeae5';
                  msgDiv.style.color = '#b32d2e';
                  msgDiv.textContent = 'Error: URL de pago inválida. Contacte al administrador.';
                }
              }
            }
          } else {
            if (msgDiv) {
              msgDiv.style.backgroundColor = '#e7f4ec';
              msgDiv.style.color = '#0e6231';
              msgDiv.innerHTML = `<strong>🎉 ¡Reserva Exitosa!</strong><br>Código de reserva: #${f.escapeHtml(data.booking_id)}<br>Redirigiendo a la confirmación...`;
            }
            form.reset();
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = 'Confirmar y Continuar';
            }
            setTimeout(() => {
              const currentUrl = new URL(window.location.href);
              currentUrl.searchParams.set('booking_status', 'success');
              currentUrl.searchParams.set('booking_id', data.booking_id);
              currentUrl.searchParams.set('guest_name', guestName);
              currentUrl.searchParams.set('total_price', data.total_price || 0);
              currentUrl.searchParams.set('payment_method', paymentMethod);
              window.location.href = currentUrl.toString();
            }, 1000);
          }
        }).catch(error => {
          if (msgDiv) {
            msgDiv.className = 'error';
            msgDiv.style.backgroundColor = '#fbeae5';
            msgDiv.style.color = '#b32d2e';
            msgDiv.textContent = `Error: ${error.message}`;
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Confirmar y Continuar';
          }
        });
      });
    }
    function getSelectedExtraServices() {
      const services = [];
      if (!form) return services;
      form.querySelectorAll('.wp-booking-extra-service-checkbox:checked').forEach(function (cb) {
        services.push({
          name: cb.value,
          price: Number(cb.getAttribute('data-price')) || 0
        });
      });
      return services;
    }
    function calculateExtraServicesTotal() {
      const qty = Number(quantityInput ? quantityInput.value : 1) || 1;
      return getSelectedExtraServices().reduce(function (sum, srv) {
        return sum + srv.price * qty;
      }, 0);
    }
    function renderServicesList() {
      const extraServicesList = document.getElementById('wp-booking-extra-services-list');
      const extraServicesGroup = document.getElementById('wp-booking-extra-services-group');
      if (!extraServicesList || !extraServicesGroup) return;

      // La lista ya se inyectó al abrir el modal. Solo re-renderizamos si cambia la selección.
      // No es necesario re-renderizar, los checkboxes mantienen su estado.
      extraServicesGroup.style.display = extraServicesList.children.length > 0 ? 'block' : 'none';
    }
    function renderPaymentOptionsAndSummary() {
      if (!currentQuoteData) return;
      const basePrice = currentQuoteData.total_price;
      const servicesTotal = calculateExtraServicesTotal();
      const totalWithServices = basePrice + servicesTotal;
      const qty = Number(quantityInput ? quantityInput.value : 1) || 1;
      f.renderPaymentOptions(totalWithServices, '#wp-booking-form .wp-booking-payment-options', 'payment_method', function () {
        updateModalQuoteText(totalWithServices, qty, currentQuoteData.nights);
      });
      updateModalQuoteText(totalWithServices, qty, currentQuoteData.nights);
    }
    window.bookingFacilUpdateQuote = function () {
      if (!checkinInput || !checkoutInput || !quantityInput || !quoteSummary || !availabilityResult || !step1 || !step2) return;
      const checkin = checkinInput.value;
      const checkout = checkoutInput.value;
      const qty = quantityInput.value;
      const adults = adultsInput ? adultsInput.value : '2';
      const children = childrenInput ? childrenInput.value : '0';
      const propertyId = document.getElementById('wp-booking-property-id').value;
      const unitId = document.getElementById('wp-booking-unit-id').value;
      if (!checkin || !checkout || !qty || !propertyId || !unitId) {
        availabilityResult.style.display = 'block';
        availabilityResult.style.backgroundColor = '#fff8e1';
        availabilityResult.style.border = '1px solid #ffb300';
        availabilityResult.style.borderRadius = '4px';
        availabilityResult.style.padding = '12px';
        availabilityResult.style.color = '#b25e00';
        availabilityResult.innerHTML = '⚠️ Completá las fechas de entrada y salida para consultar disponibilidad.';
        return;
      }
      if (new Date(checkin) >= new Date(checkout)) {
        availabilityResult.style.display = 'block';
        availabilityResult.style.backgroundColor = '#fbeae5';
        availabilityResult.style.border = '1px solid #f5c6cb';
        availabilityResult.style.borderRadius = '4px';
        availabilityResult.style.padding = '12px';
        availabilityResult.style.color = '#b32d2e';
        availabilityResult.innerHTML = '⚠️ La fecha de salida debe ser posterior a la fecha de entrada.';
        return;
      }
      availabilityResult.style.display = 'block';
      availabilityResult.style.backgroundColor = '#eef3f6';
      availabilityResult.style.border = '1px solid #d0dee5';
      availabilityResult.style.borderRadius = '4px';
      availabilityResult.style.padding = '12px';
      availabilityResult.style.color = '#2c3338';
      availabilityResult.innerHTML = '🔍 Consultando disponibilidad y tarifas...';
      const payload = {
        property_id: propertyId,
        unit_id: unitId,
        checkin: checkin,
        checkout: checkout,
        quantity: qty,
        adults: Number(adults),
        children: Number(children)
      };
      f.bookingFacilFetch('bookings/check-quote', 'POST', payload).then(data => {
        if (!data.success) {
          availabilityResult.style.backgroundColor = '#fbeae5';
          availabilityResult.style.border = '1px solid #f5c6cb';
          availabilityResult.style.color = '#b32d2e';
          availabilityResult.innerHTML = `⚠️ Error al consultar: ${f.escapeHtml(data.message)}`;
          return;
        }
        if (!data.available) {
          availabilityResult.style.backgroundColor = '#fbeae5';
          availabilityResult.style.border = '1px solid #f5c6cb';
          availabilityResult.style.color = '#b32d2e';
          const reasonMsg = data.has_full_coverage === false
            ? 'No existen tarifas configuradas para todas las noches de la estadía.'
            : `Disponibilidad: ${f.escapeHtml(data.available_count)} unidad(es).`;
          availabilityResult.innerHTML = `⚠️ <strong>No hay disponibilidad</strong> para las fechas seleccionadas. ${reasonMsg}`;
          return;
        }
        currentQuoteData = data;

        // Mostrar paso 2 y ocultar paso 1
        step1.style.display = 'none';
        step2.style.display = 'block';
        availabilityResult.style.backgroundColor = '#e7f4ec';
        availabilityResult.style.border = '1px solid #c3e6cb';
        availabilityResult.style.color = '#0e6231';
        availabilityResult.innerHTML = `✅ <strong>Disponibilidad confirmada:</strong> ${f.escapeHtml(data.available_count)} unidad(es) disponible(s) para ${data.nights} noche(s).`;
        renderServicesList();
        renderPaymentOptionsAndSummary();
        if (f.paymentSettingsPromise) {
          f.paymentSettingsPromise.then(() => {
            renderPaymentOptionsAndSummary();
          }).catch(() => {});
        }
        if (submitBtn) submitBtn.disabled = false;
      }).catch(err => {
        availabilityResult.style.backgroundColor = '#fbeae5';
        availabilityResult.style.border = '1px solid #f5c6cb';
        availabilityResult.style.color = '#b32d2e';
        availabilityResult.innerHTML = `⚠️ ${f.escapeHtml(err.message || 'Error al consultar disponibilidad.')}`;
      });
    };
    function updateModalQuoteText(basePrice, qty, nights) {
      const selectedRadio = document.querySelector('#wp-booking-form input[name="payment_method"]:checked');
      if (!selectedRadio) return;
      const totalVal = Number(selectedRadio.getAttribute('data-total')) || basePrice;
      const payNowVal = Number(selectedRadio.getAttribute('data-pay-now')) || basePrice;
      const method = selectedRadio.value;
      const servicesTotal = calculateExtraServicesTotal();
      const servicesFormatted = servicesTotal > 0 ? f.formatMoney(servicesTotal) : null;
      const totalFormatted = f.formatMoney(totalVal);
      const payNowFormatted = f.formatMoney(payNowVal);
      const dailyBreakdownHtml = currentQuoteData && currentQuoteData.breakdown && Array.isArray(currentQuoteData.breakdown) ? f.renderDailyBreakdown(currentQuoteData.breakdown, checkinInput ? checkinInput.value : '', qty) : '';
      let detailsHtml = `<strong>Resumen del Presupuesto:</strong><br>`;
      detailsHtml += `• Período: ${nights} noche(s) × ${qty} unidad(es)<br>`;
      detailsHtml += dailyBreakdownHtml;
      if (servicesFormatted) {
        detailsHtml += `• Servicios adicionales: <strong>${servicesFormatted}</strong><br>`;
      }
      if (method === 'destino') {
        detailsHtml += `• Importe Total: <strong>${totalFormatted}</strong> (Se abona al ingresar)<br>`;
        detailsHtml += `• A pagar hoy: <strong>$0</strong><br>`;
      } else if (method === 'transferencia_total') {
        detailsHtml += `• Importe Total: <strong>${totalFormatted}</strong> (Con descuento/recargo aplicado)<br>`;
        detailsHtml += `• A transferir hoy (100%): <strong class="wbf-style-4f57bb05">${payNowFormatted}</strong><br>`;
      } else if (method === 'transferencia_parcial') {
        const pct = f.paymentSettings.transferencia.parcial.percentage || 50;
        detailsHtml += `• Importe Total de la estadía: <strong>${totalFormatted}</strong><br>`;
        detailsHtml += `• Seña a transferir hoy (${pct}%): <strong class="wbf-style-4f57bb05">${payNowFormatted}</strong><br>`;
        detailsHtml += `• Saldo restante en destino: <strong>${f.formatMoney(totalVal - payNowVal)}</strong><br>`;
      } else if (method === 'mercadopago_total') {
        detailsHtml += `• Importe Total: <strong>${totalFormatted}</strong> (Con descuento/recargo aplicado)<br>`;
        detailsHtml += `• A abonar online hoy (100%): <strong class="wbf-style-4f57bb05">${payNowFormatted}</strong><br>`;
      } else if (method === 'mercadopago_parcial') {
        const pct = f.paymentSettings.mercadopago.parcial.percentage || 50;
        detailsHtml += `• Importe Total de la estadía: <strong>${totalFormatted}</strong><br>`;
        detailsHtml += `• Seña a abonar online hoy (${pct}%): <strong class="wbf-style-4f57bb05">${payNowFormatted}</strong><br>`;
        detailsHtml += `• Saldo restante en destino: <strong>${f.formatMoney(totalVal - payNowVal)}</strong><br>`;
      }
      detailsHtml += `• Disponibilidad: <span class="wbf-style-de0c8a5f">✓ Disponible</span>`;
      quoteSummary.style.display = 'block';
      quoteSummary.innerHTML = detailsHtml;
    }
    if (checkAvailabilityBtn) {
      checkAvailabilityBtn.addEventListener('click', function () {
        window.bookingFacilUpdateQuote();
      });
    }
    if (backStep1Btn) {
      backStep1Btn.addEventListener('click', function () {
        step1.style.display = 'block';
        step2.style.display = 'none';
        if (availabilityResult) {
          availabilityResult.innerHTML = '';
          availabilityResult.style.display = 'none';
        }
        if (submitBtn) submitBtn.disabled = true;
      });
    }

    // Recalcular presupuesto al cambiar servicios adicionales
    if (form) {
      form.addEventListener('change', function (e) {
        if (e.target.classList.contains('wp-booking-extra-service-checkbox')) {
          renderPaymentOptionsAndSummary();
        }
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookingCheckout);
  } else {
    initBookingCheckout();
  }
})();