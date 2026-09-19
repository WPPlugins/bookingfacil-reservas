/**
 * Ficha de Detalle de Unidad Habitacional del Frontend.
 *
 * @package bookingfacil-reservas
 */

(function () {
  function initBookingDetail() {
    // Vincular namespace global
    const f = window.bookingFacilFrontend;
    if (!f) return;
    window.bookingFacilRenderDetailView = function (unit, allUnits) {
      console.log('[BookingFacil] Renderizando vista de detalle para unidad:', unit ? unit.name : null, unit);
      const cfg = window.bookingFacilConfig || {};
      if (cfg.status === 'paused') {
        return;
      }
      const currentSearchData = f.currentSearchData;

      // El script de Cloudflare Turnstile se encola ahora desde PHP con wp_enqueue_script.

      const propertyId = currentSearchData.propertyId;
      const checkin = currentSearchData.checkin;
      const checkout = currentSearchData.checkout;
      const nights = currentSearchData.nights;
      const checkinFmt = currentSearchData.checkinFormatted;
      const checkoutFmt = currentSearchData.checkoutFormatted;
      const placeholderUrl = cfg.placeholder_url || '';
      const images = unit.images && unit.images.length > 0 ? unit.images : [placeholderUrl];
      const isUnitAvailable = unit.available !== false && (unit.available_count === null || unit.available_count > 0) && unit.has_full_coverage !== false && Number(unit.total_price) > 0;
      const basePriceFormatted = isUnitAvailable ? f.formatMoney(unit.total_price) : '$0';
      const servicesIncluded = (unit.services || []).filter(s => Number(s.price) === 0);
      const servicesOptional = (unit.services || []).filter(s => Number(s.price) > 0);
      const galleryDotsHtml = images.length > 1 ? images.map((_, i) => `<button type="button" class="wp-booking-gallery-dot ${i === 0 ? 'active' : ''}" data-index="${i}" aria-label="Ir a foto ${i + 1}"></button>`).join('') : '';
      const galleryThumbsHtml = images.length > 1 ? images.map((img, i) => `<div class="wp-booking-gallery-thumb ${i === 0 ? 'active' : ''}" data-index="${i}" data-bg="${f.escapeHtml(img)}"></div>`).join('') : '';
      const galleryNavHtml = images.length > 1 ? `<button type="button" class="wp-booking-gallery-nav wp-booking-gallery-prev" aria-label="Foto anterior">&#8249;</button>
         <button type="button" class="wp-booking-gallery-nav wp-booking-gallery-next" aria-label="Foto siguiente">&#8250;</button>
         <div class="wp-booking-gallery-dots">${galleryDotsHtml}</div>` : '';
      const includedHtml = servicesIncluded.length > 0 ? `<div>
          <h4 class="wbf-style-2faf3d2c">✅ Incluido</h4>
          <div class="wp-booking-services-grid">
            ${servicesIncluded.map(s => `
              <div class="wp-booking-service-item-included">
                <span class="service-icon">✅</span>
                <span>${f.escapeHtml(s.name)}</span>
              </div>`).join('')}
          </div>
        </div>` : '';
      const optionalHtml = servicesOptional.length > 0 ? `<div class="wp-booking-optional-section" data-mt="${servicesIncluded.length > 0 ? '16px' : '0'}">
          <h4 class="wbf-style-2faf3d2c">➕ Servicios Opcionales</h4>
          <div class="wp-booking-services-grid">
            ${servicesOptional.map(s => {
        const priceNum = Number(s.price);
        const priceStr = f.formatMoney(priceNum);
        const chargeType = s.chargeType || 'per_stay';
        let suffix = ' (único)';
        if (chargeType === 'per_night') suffix = ' / noche'; else if (chargeType === 'per_guest') suffix = ' / huésped'; else if (chargeType === 'per_guest_per_night') suffix = ' / huésped / noche';
        return `<label class="wp-booking-service-item-optional" data-price="${priceNum}" data-name="${f.escapeHtml(s.name)}">
                      <input type="checkbox" class="wp-booking-service-checkbox" value="${priceNum}" data-name="${f.escapeHtml(s.name)}" data-charge-type="${chargeType}" />
                      <span>${f.escapeHtml(s.name)}</span>
                      <span class="wp-booking-service-price">${priceStr}${suffix}</span>
                    </label>`;
      }).join('')}
          </div>
        </div>` : '';
      const videoHtml = unit.video_url ? `<a href="${f.escapeHtml(unit.video_url)}" target="_blank" rel="noopener noreferrer" class="wp-booking-video-link">🎥 Ver video de la unidad</a>` : '';
      const showBranding = !window.bookingFacilConfig || window.bookingFacilConfig.show_branding !== false;
      const brandingBadgeHtml = showBranding ? `
                <div class="wp-booking-powered-by wp-booking-powered-by--detail">
                  <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=detail_modal" target="_blank" rel="nofollow noopener" title="Conocé Booking Fácil - Software de Reservas Directas" aria-label="Conocer el software de reservas Booking Fácil (se abre en una nueva pestaña)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>
                    <span>Motor de reservas provisto por <strong>Booking Fácil</strong></span>
                  </a>
                </div>` : '';
      const detailHtml = `
      <div class="wp-booking-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="wp-booking-detail-title">
        <button type="button" class="wp-booking-modal-close" id="wp-booking-modal-close-btn" aria-label="Cerrar modal">&times;</button>
        <div class="wp-booking-detail-view">
          <div class="wp-booking-detail-nav">
            <button type="button" class="wp-booking-btn-back" id="wp-booking-back-to-results">← Volver a resultados</button>
            <span class="wbf-style-1c67d6f3">📍 Resultado de búsqueda para <strong>${checkinFmt}</strong> al <strong>${checkoutFmt}</strong> · ${nights} noche(s)</span>
          </div>

          <div class="wp-booking-detail-header">
            <h2 id="wp-booking-detail-title">${f.escapeHtml(unit.name)}</h2>
            <div class="wp-booking-detail-capacity">👥 Capacidad: ${f.escapeHtml(unit.capacity.adults)} adultos, ${f.escapeHtml(unit.capacity.children)} niños</div>
          </div>

        <div class="wp-booking-detail-layout">
          <div class="wp-booking-detail-left">
            <div class="wp-booking-gallery" id="wp-booking-gallery-${unit.id}">
              <div class="wp-booking-gallery-main" id="wp-booking-gallery-main" data-main-bg="${f.escapeHtml(images[0])}"></div>
              ${galleryNavHtml}
            </div>
            ${images.length > 1 ? `<div class="wp-booking-gallery-thumbnails" id="wp-booking-gallery-thumbs">${galleryThumbsHtml}</div>` : ''}
            ${videoHtml}

            <p class="wp-booking-detail-desc">${f.escapeHtml(unit.description || '')}</p>

            <div class="wp-booking-detail-services" id="wp-booking-services-section">
              ${includedHtml}
              ${optionalHtml}
            </div>
          </div>

          <div class="wp-booking-detail-sidebar">
            <div class="wp-booking-detail-summary">
              <div class="wp-booking-detail-dates">
                <div class="wp-booking-date-box">
                  <label>Entrada</label>
                  <span>${checkinFmt}</span>
                </div>
                <div class="wp-booking-date-box">
                  <label>Salida</label>
                  <span>${checkoutFmt}</span>
                </div>
              </div>
              <div class="wp-booking-nights-badge">🌙 ${nights} noche(s)</div>

              <div class="wp-booking-price-breakdown" id="wp-booking-price-breakdown">
                <div class="wp-booking-price-line">
                  <span>Precio base (${nights} noche(s))</span>
                  <span>${basePriceFormatted}</span>
                </div>
              </div>

              <div class="wp-booking-price-total">
                <span class="label">Total estimado</span>
                <span class="amount" id="wp-booking-detail-total">${basePriceFormatted}</span>
              </div>

              <div>
                ${isUnitAvailable
                  ? '<span class="wp-booking-availability-badge">✓ Disponible</span>'
                  : '<span class="wp-booking-availability-badge" style="background:#fef2f2;color:#dc2626;border:1px solid #fecaca;">❌ Sin disponibilidad</span>'
                }
              </div>
            </div>

            <div class="wp-booking-detail-form">
              <h4>📋 Completar Reserva</h4>
              <form id="wp-booking-detail-booking-form">
                <input type="hidden" id="wp-detail-property-id" value="${propertyId}" />
                <input type="hidden" id="wp-detail-unit-id" value="${unit.id}" />
                <input type="hidden" id="wp-detail-base-price" value="${unit.total_price}" />

                <div class="wp-booking-form-group">
                  <label for="wp_detail_guest_name">Nombre y Apellido *</label>
                  <input type="text" id="wp_detail_guest_name" name="guest_name" required placeholder="Ej: Juan García" />
                </div>

                <div class="wp-booking-form-row">
                  <div class="wp-booking-form-group">
                    <label for="wp_detail_guest_email">Correo Electrónico *</label>
                    <input type="email" id="wp_detail_guest_email" name="guest_email" required placeholder="juan@email.com" />
                  </div>
                  <div class="wp-booking-form-group">
                    <label for="wp_detail_guest_phone">WhatsApp / Teléfono *</label>
                    <input type="tel" id="wp_detail_guest_phone" name="guest_phone" required placeholder="+549..." />
                  </div>
                </div>

                <div class="wp-booking-form-group">
                  <label for="wp_detail_quantity">Cantidad de unidades</label>
                  <input type="number" id="wp_detail_quantity" name="quantity" min="1" max="${unit.available_count}" value="1" class="wbf-style-68e74797" />
                </div>

                <div class="wp-booking-form-group wbf-style-b0473a88">
                   <label for="wp_detail_coupon_code">¿Tienes un cupón de descuento?</label>
                   <div class="wbf-style-bd797b65">
                     <input type="text" id="wp_detail_coupon_code" placeholder="Ej: VERANO2026" class="wbf-style-904b887d" />
                     <button type="button" class="wp-booking-btn wbf-style-9eaddeed" id="wp-booking-apply-coupon-btn">Aplicar</button>
                   </div>
                   <div id="wp-booking-coupon-status" class="wbf-style-cb28ed93"></div>
                 </div>

                <div class="wp-booking-form-group">
                  <label>Método de Pago *</label>
                  <div class="wp-booking-payment-options" id="wp-booking-detail-payment-options">
                    <!-- Cargador dinamico de pagos -->
                  </div>
                </div>

                <div id="wp-booking-turnstile-container" class="wbf-style-85c56607"></div>
                <div id="wp-booking-detail-msg" class="wbf-style-6f817063"></div>

                ${!isUnitAvailable ? `
                  <div class="wp-booking-alert-unavailable" style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;padding:12px;border-radius:8px;font-size:13px;margin-bottom:12px;line-height:1.4;">
                    ⚠️ No es posible reservar: algunas fechas de la estadía no cuentan con tarifas configuradas o no tienen cupo disponible. Por favor, selecciona otras fechas.
                  </div>
                  <button type="button" class="wp-booking-btn wp-booking-btn-submit" id="wp-booking-detail-submit" disabled style="opacity:0.45;cursor:not-allowed;background:#94a3b8;border-color:#94a3b8;">
                    ❌ Sin disponibilidad
                  </button>
                ` : `
                  <button type="submit" class="wp-booking-btn wp-booking-btn-submit" id="wp-booking-detail-submit">
                    🚀 Confirmar Reserva
                  </button>
                `}
                ${brandingBadgeHtml}
              </form>
            </div>
          </div>
        </div>
      </div>
      </div>
    `;
      let detailContainer = document.getElementById('wp-booking-unit-detail');
      if (!detailContainer) {
        detailContainer = document.createElement('div');
        detailContainer.id = 'wp-booking-unit-detail';
        document.body.appendChild(detailContainer);
      } else if (detailContainer.parentElement !== document.body) {
        document.body.appendChild(detailContainer);
      }
      detailContainer.innerHTML = detailHtml;
      const mainGallery = detailContainer.querySelector('#wp-booking-gallery-main');
      if (mainGallery) {
        mainGallery.style.backgroundImage = "url('" + mainGallery.dataset.mainBg + "')";
        mainGallery.style.height = '100%';
      }
      detailContainer.querySelectorAll('.wp-booking-gallery-thumb').forEach(el => {
        el.style.backgroundImage = "url('" + el.dataset.bg + "')";
      });
      detailContainer.querySelectorAll('.wp-booking-optional-section').forEach(el => {
        el.style.marginTop = el.dataset.mt;
      });
      detailContainer.style.display = 'flex';
      void detailContainer.offsetHeight;
      detailContainer.classList.add('is-active');
      document.body.classList.add('wp-booking-modal-open');
      const dialogEl = detailContainer.querySelector('.wp-booking-detail-dialog');
      if (dialogEl) dialogEl.scrollTop = 0;

      // Disparar eventos de comercio electrónico GA4 en dataLayer (Paso 2 y 3)
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'view_item',
          ecommerce: {
            currency: 'ARS',
            value: Number(unit.total_price) || 0,
            items: [{
              item_id: String(unit.id),
              item_name: unit.name,
              price: Number(unit.total_price) || 0,
              quantity: 1
            }]
          }
        });
        window.dataLayer.push({
          event: 'begin_checkout',
          ecommerce: {
            currency: 'ARS',
            value: Number(unit.total_price) || 0,
            items: [{
              item_id: String(unit.id),
              item_name: unit.name,
              price: Number(unit.total_price) || 0,
              quantity: 1
            }]
          }
        });
      } catch (e) {}

      // Inicializar el desafío invisible de Turnstile
      let turnstileWidgetId = null;
      window.bookingFacilCaptchaToken = null;
      window.bookingFacilCaptchaSubmitPending = null;
      window.bookingFacilCaptchaErrorPending = null;
      function initTurnstile() {
        const cfg = window.bookingFacilConfig || {};
        if (window.turnstile && cfg.turnstile_sitekey) {
          try {
            turnstileWidgetId = window.turnstile.render('#wp-booking-turnstile-container', {
              sitekey: cfg.turnstile_sitekey,
              size: 'invisible',
              execution: 'execute',
              callback: function (token) {
                window.bookingFacilCaptchaToken = token;
                if (window.bookingFacilCaptchaSubmitPending) {
                  window.bookingFacilCaptchaSubmitPending();
                  window.bookingFacilCaptchaSubmitPending = null;
                }
              },
              'error-callback': function (err) {
                if (window.bookingFacilCaptchaErrorPending) {
                  window.bookingFacilCaptchaErrorPending();
                  window.bookingFacilCaptchaErrorPending = null;
                }
              }
            });
          } catch (e) { }
        } else if (cfg.turnstile_sitekey) {
          setTimeout(initTurnstile, 300);
        }
      }
      initTurnstile();

      // Slider
      let currentImgIndex = 0;
      const galleryMain = document.getElementById('wp-booking-gallery-main');
      const dots = detailContainer.querySelectorAll('.wp-booking-gallery-dot');
      const thumbs = detailContainer.querySelectorAll('.wp-booking-gallery-thumb');
      function goToImage(idx) {
        currentImgIndex = (idx + images.length) % images.length;
        if (galleryMain) galleryMain.style.backgroundImage = `url('${images[currentImgIndex]}')`;
        dots.forEach((d, i) => d.classList.toggle('active', i === currentImgIndex));
        thumbs.forEach((t, i) => t.classList.toggle('active', i === currentImgIndex));
      }
      const prevBtn = detailContainer.querySelector('.wp-booking-gallery-prev');
      const nextBtn = detailContainer.querySelector('.wp-booking-gallery-next');
      if (prevBtn) prevBtn.addEventListener('click', () => goToImage(currentImgIndex - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => goToImage(currentImgIndex + 1));
      dots.forEach(dot => dot.addEventListener('click', () => goToImage(Number(dot.getAttribute('data-index')))));
      thumbs.forEach(thumb => thumb.addEventListener('click', () => goToImage(Number(thumb.getAttribute('data-index')))));

      // Recalculo
      const basePrice = unit.total_price;
      const totalEl = document.getElementById('wp-booking-detail-total');
      const breakdownEl = document.getElementById('wp-booking-price-breakdown');
      function recalcPrice(skipRenderPaymentOpts = false) {
        const qtyInput = detailContainer.querySelector('#wp_detail_quantity');
        const qty = qtyInput ? Math.max(1, Number(qtyInput.value) || 1) : 1;
        const checkboxes = detailContainer.querySelectorAll('.wp-booking-service-checkbox:checked');
        let extras = 0;
        const extraLines = [];
        const totalGuests = (currentSearchData.adults || 0) + (currentSearchData.children || 0);
        checkboxes.forEach(cb => {
          const p = Number(cb.value);
          const chargeType = cb.getAttribute('data-charge-type') || 'per_stay';
          const name = cb.getAttribute('data-name');
          let calculatedPrice = p;
          let explanation = '';
          if (chargeType === 'per_night') {
            calculatedPrice = p * nights;
            explanation = ` (${f.formatMoney(p)} × ${nights} noches)`;
          } else if (chargeType === 'per_guest') {
            calculatedPrice = p * totalGuests;
            explanation = ` (${f.formatMoney(p)} × ${totalGuests} huéspedes)`;
          } else if (chargeType === 'per_guest_per_night') {
            calculatedPrice = p * totalGuests * nights;
            explanation = ` (${f.formatMoney(p)} × ${totalGuests} huéspedes × ${nights} noches)`;
          }
          extras += calculatedPrice;
          const priceStr = f.formatMoney(calculatedPrice);
          extraLines.push({
            name: name + explanation,
            price: calculatedPrice,
            priceStr
          });
        });

        // Calcular suplemento por ocupación si está habilitado
        let occupancyChargeTotal = 0;
        let cleanBasePriceQty = 0;
        let occupancyExplanation = '';
        if (unit.price_occupancy_enabled && unit.breakdown && Array.isArray(unit.breakdown)) {
          let sumBase = 0;
          let sumOccupancy = 0;
          unit.breakdown.forEach(day => {
            sumBase += Number(day.base_price) || 0;
            sumOccupancy += Number(day.extra_occupancy_price) || 0;
          });
          cleanBasePriceQty = sumBase * qty;
          occupancyChargeTotal = sumOccupancy * qty;
          if (occupancyChargeTotal > 0) {
            const requestedAdults = Number(currentSearchData.adults) || 2;
            const requestedChildren = Number(currentSearchData.children) || 0;
            const baseGuests = Number(unit.base_guests) || 2;
            let extraAdultsCount = 0;
            let extraChildrenCount = 0;
            if (requestedAdults > baseGuests) {
              extraAdultsCount = requestedAdults - baseGuests;
              extraChildrenCount = requestedChildren;
            } else {
              const remainingQuota = baseGuests - requestedAdults;
              if (requestedChildren > remainingQuota) {
                extraChildrenCount = requestedChildren - remainingQuota;
              }
            }
            const detailsParts = [];
            if (extraAdultsCount > 0) {
              detailsParts.push(`${extraAdultsCount} ad. extra`);
            }
            if (extraChildrenCount > 0) {
              detailsParts.push(`${extraChildrenCount} niño(s) extra`);
            }
            occupancyExplanation = `Suplemento ocupación (${detailsParts.join(', ')} × ${nights} noches)`;
          }
        } else {
          cleanBasePriceQty = basePrice * qty;
          occupancyChargeTotal = 0;
        }
        const subtotalReal = unit.price_occupancy_enabled && unit.breakdown && Array.isArray(unit.breakdown) ? cleanBasePriceQty + occupancyChargeTotal : basePrice * qty;
        const totalBaseConExtras = subtotalReal + extras;
        const dailyBreakdownHtml = unit.breakdown && Array.isArray(unit.breakdown) ? f.renderDailyBreakdown(unit.breakdown, currentSearchData.checkin, qty) : '';

        // Calcular descuento por cupón si hay alguno aplicado
        let discountAmount = 0;
        if (appliedCoupon) {
          if (appliedCoupon.discount_type === 'percentage') {
            discountAmount = totalBaseConExtras * (Number(appliedCoupon.discount_value) / 100);
          } else {
            discountAmount = Number(appliedCoupon.discount_value);
          }
          discountAmount = Math.min(discountAmount, totalBaseConExtras);
          discountAmount = Math.round(discountAmount * 100) / 100;
        }
        const totalNetoConCupon = Math.max(0, totalBaseConExtras - discountAmount);
        if (!skipRenderPaymentOpts) {
          let selectedVal = 'destino';
          const selectedRadio = detailContainer.querySelector('input[name="detail_payment_method"]:checked');
          if (selectedRadio) {
            selectedVal = selectedRadio.value;
          }
          f.renderPaymentOptions(totalNetoConCupon, '#wp-booking-detail-payment-options', 'detail_payment_method');
          const newRadio = detailContainer.querySelector(`input[name="detail_payment_method"][value="${selectedVal}"]`);
          if (newRadio) {
            newRadio.checked = true;
          } else {
            const firstRadio = detailContainer.querySelector('input[name="detail_payment_method"]');
            if (firstRadio) firstRadio.checked = true;
          }
        }
        const finalSelectedRadio = detailContainer.querySelector('input[name="detail_payment_method"]:checked');
        if (!finalSelectedRadio) return;
        const methodVal = finalSelectedRadio.value;
        const totalFinalVal = Number(finalSelectedRadio.getAttribute('data-total')) || totalNetoConCupon;
        const payNowVal = Number(finalSelectedRadio.getAttribute('data-pay-now')) || totalNetoConCupon;
        const totalFinalStr = f.formatMoney(totalFinalVal);
        const payNowStr = f.formatMoney(payNowVal);
        if (totalEl) totalEl.textContent = totalFinalStr;
        if (breakdownEl) {
          let html = `
          <div class="wp-booking-price-line">
            <span>Precio base (${nights} noche(s)${qty > 1 ? ' × ' + qty + ' uds' : ''})</span>
            <span>${f.formatMoney(cleanBasePriceQty)}</span>
          </div>
          ${dailyBreakdownHtml}
        `;
          if (occupancyChargeTotal > 0) {
            html += `
            <div class="wp-booking-price-line wbf-style-e51313ca">
              <span>+ ${occupancyExplanation}</span>
              <span>${f.formatMoney(occupancyChargeTotal)}</span>
            </div>
          `;
          }
          extraLines.forEach(ex => {
            html += `
            <div class="wp-booking-price-line wbf-style-e51313ca">
              <span>+ Extra: ${ex.name}</span>
              <span>${ex.priceStr}</span>
            </div>
          `;
          });

          // Desglose del Cupón de Descuento
          if (discountAmount > 0) {
            html += `
            <div class="wp-booking-price-line wbf-style-c873c5ef">
              <span>🎁 Descuento Cupón (${appliedCoupon.code})</span>
              <span>-${f.formatMoney(discountAmount)}</span>
            </div>
          `;
          }
          const diff = totalFinalVal - totalNetoConCupon;
          if (diff < 0) {
            html += `
            <div class="wp-booking-price-line wbf-style-9c30aa6a">
              <span>🎁 Descuento por forma de pago</span>
              <span>${f.formatMoney(diff)}</span>
            </div>
          `;
          } else if (diff > 0) {
            html += `
            <div class="wp-booking-price-line wbf-style-42b073e3">
              <span>⚡ Recargo por forma de pago</span>
              <span>+${f.formatMoney(diff)}</span>
            </div>
          `;
          }
          if (methodVal === 'destino') {
            html += `
            <div class="wp-booking-price-line wbf-style-ad4cc887">
              <span>A abonar en destino</span>
              <span>${totalFinalStr}</span>
            </div>
            <div class="wp-booking-price-line wbf-style-679492c9">
              <span>A pagar hoy online</span>
              <span>$0</span>
            </div>
          `;
          } else if (methodVal.endsWith('_total')) {
            html += `
            <div class="wp-booking-price-line wbf-style-9d7f06a5">
              <span>Pagar hoy (100%)</span>
              <span>${payNowStr}</span>
            </div>
          `;
          } else if (methodVal.endsWith('_parcial')) {
            html += `
            <div class="wp-booking-price-line wbf-style-9d7f06a5">
              <span>Seña a pagar hoy</span>
              <span>${payNowStr}</span>
            </div>
            <div class="wp-booking-price-line wbf-style-679492c9">
              <span>Saldo a pagar en destino</span>
              <span>${f.formatMoney(totalFinalVal - payNowVal)}</span>
            </div>
          `;
          }
          breakdownEl.innerHTML = html;
        }
      }
      detailContainer.addEventListener('change', function (e) {
        if (e.target.classList.contains('wp-booking-service-checkbox')) {
          const label = e.target.closest('.wp-booking-service-item-optional');
          if (label) label.classList.toggle('checked', e.target.checked);
          recalcPrice(false);
        } else if (e.target.name === 'detail_payment_method') {
          recalcPrice(true);
        }
      });
      const qtyInputEl = detailContainer.querySelector('#wp_detail_quantity');
      if (qtyInputEl) {
        const debouncedRecalc = f.debounce(recalcPrice, 400);
        qtyInputEl.addEventListener('input', debouncedRecalc);
        qtyInputEl.addEventListener('change', recalcPrice);
      }
      function closeDetailModal(reopenResults = false) {
        detailContainer.classList.remove('is-active');
        setTimeout(() => {
          detailContainer.style.display = 'none';
        }, 300);

        if (reopenResults) {
          const resultsModal = document.getElementById('wp-booking-results-modal');
          if (resultsModal && resultsModal.querySelector('.wp-booking-results-dialog')) {
            resultsModal.style.display = 'flex';
            void resultsModal.offsetHeight;
            resultsModal.classList.add('is-active');
            document.body.classList.add('wp-booking-modal-open');
            return;
          }
        }
        document.body.classList.remove('wp-booking-modal-open');
      }
      const backBtn = document.getElementById('wp-booking-back-to-results');
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          closeDetailModal(true);
        });
      }
      const modalCloseBtn = document.getElementById('wp-booking-modal-close-btn');
      if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', function () {
          closeDetailModal(false);
        });
      }
      detailContainer.addEventListener('click', function (e) {
        if (e.target === detailContainer) {
          closeDetailModal(false);
        }
      });
      const handleEscKey = function (e) {
        if (e.key === 'Escape' && detailContainer.classList.contains('is-active')) {
          closeDetailModal(false);
          document.removeEventListener('keydown', handleEscKey);
        }
      };
      document.addEventListener('keydown', handleEscKey);
      const detailForm = document.getElementById('wp-booking-detail-booking-form');
      const detailMsg = document.getElementById('wp-booking-detail-msg');
      const detailSubmitBtn = document.getElementById('wp-booking-detail-submit');
      if (detailForm) {
        detailForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const guestName = document.getElementById('wp_detail_guest_name').value.trim();
          const guestEmail = document.getElementById('wp_detail_guest_email').value.trim();
          const guestPhone = document.getElementById('wp_detail_guest_phone').value.trim();
          const qtyVal = Number(document.getElementById('wp_detail_quantity').value) || 1;
          const paymentMethod = detailForm.querySelector('input[name="detail_payment_method"]:checked').value;
          const checkedBoxes = detailForm.querySelectorAll('.wp-booking-service-checkbox:checked');
          const extraServices = [];
          checkedBoxes.forEach(cb => {
            extraServices.push({
              name: cb.getAttribute('data-name'),
              price: Number(cb.value),
              chargeType: cb.getAttribute('data-charge-type') || 'per_stay'
            });
          });
          const sendBookingRequest = () => {
            const payload = {
              property_id: propertyId,
              unit_id: unit.id,
              guest_name: guestName,
              guest_email: guestEmail,
              guest_phone: guestPhone,
              checkin: checkin,
              checkout: checkout,
              payment_method: paymentMethod,
              quantity: qtyVal,
              extra_services: extraServices,
              adults: Number(currentSearchData.adults) || 2,
              children: Number(currentSearchData.children) || 0,
              success_url: window.location.href,
              ...(appliedCoupon ? {
                coupon_code: appliedCoupon.code
              } : {}),
              ...(window.bookingFacilCaptchaToken ? {
                captcha_token: window.bookingFacilCaptchaToken
              } : {})
            };
            if (detailMsg) {
              detailMsg.style.display = 'block';
              detailMsg.style.backgroundColor = '#f0f0f1';
              detailMsg.style.color = '#50575e';
              detailMsg.textContent = 'Procesando tu reserva...';
            }
            if (detailSubmitBtn) {
              detailSubmitBtn.disabled = true;
              detailSubmitBtn.textContent = 'Procesando...';
            }
            f.bookingFacilFetch('bookings', 'POST', payload).then(data => {
              // Disparar evento de conversión final purchase en dataLayer (Paso 4)
              try {
                window.dataLayer = window.dataLayer || [];
                window.dataLayer.push({
                  event: 'purchase',
                  ecommerce: {
                    transaction_id: String(data.booking_id),
                    value: Number(data.total_price || unit.total_price || 0),
                    currency: 'ARS',
                    payment_type: paymentMethod,
                    items: [{
                      item_id: String(unit.id),
                      item_name: unit.name,
                      price: Number(data.total_price || unit.total_price || 0),
                      quantity: Number(qtyVal) || 1
                    }]
                  }
                });
              } catch (e) {}

              const isMp = paymentMethod.indexOf('mercadopago') === 0;
              const isQr = paymentMethod === 'mercadopago_qr';
              if (isMp && data.payment_url) {
                if (isQr) {
                  if (detailMsg) {
                    detailMsg.className = 'success';
                    detailMsg.style.backgroundColor = '#e7f4ec';
                    detailMsg.style.color = '#0e6231';
                    detailMsg.style.textAlign = 'center';
                    detailMsg.style.padding = '30px 20px';
                    detailMsg.innerHTML = `
                      <strong class="wbf-style-b441ec34">¡Reserva registrada!</strong>
                      <span class="wbf-style-51b4da53">Escaneá el QR con tu celular para pagar.</span>
                      <div id="wp-booking-detail-qr-container" class="wbf-style-c7bff3f6"></div>
                      <a href="${f.escapeHtml(data.payment_url)}" target="_blank" class="wp-booking-btn wbf-style-763cd96b">Pagar ahora</a>
                      <div id="wp-booking-detail-qr-status" class="wbf-style-935792a7">
                        <span class="wp-booking-qr-spinner"></span>
                        <span>Esperando confirmación de pago...</span>
                      </div>
                    `;
                  }
                  if (typeof QRCode !== 'undefined') {
                    new QRCode(document.getElementById('wp-booking-detail-qr-container'), {
                      text: data.payment_url,
                      width: 256,
                      height: 256,
                      colorDark: '#000000',
                      colorLight: '#ffffff',
                      correctLevel: QRCode.CorrectLevel.H
                    });
                  } else { }
                  f.pollBookingStatus(data.booking_id, function (booking) {
                    const currentUrl = new URL(window.location.href);
                    currentUrl.searchParams.set('booking_status', 'success');
                    currentUrl.searchParams.set('booking_id', data.booking_id);
                    currentUrl.searchParams.set('guest_name', guestName);
                    currentUrl.searchParams.set('total_price', booking.total_price || data.total_price || 0);
                    currentUrl.searchParams.set('payment_method', paymentMethod);
                    window.location.href = currentUrl.toString();
                  }, function (errMsg) {
                    const statusDiv = document.getElementById('wp-booking-detail-qr-status');
                    if (statusDiv) {
                      statusDiv.innerHTML = `<span class="wp-booking-ic-446724fb">${f.escapeHtml(errMsg)}</span>`;
                    }
                  });
                } else {
                  if (detailMsg) {
                    detailMsg.style.backgroundColor = '#e7f4ec';
                    detailMsg.style.color = '#0e6231';
                    detailMsg.innerHTML = `<strong>¡Reserva registrada!</strong><br>Redirigiendo a Mercado Pago...`;
                  }
                  if (f.isSafeUrl(data.payment_url)) {
                    setTimeout(() => {
                      window.location.href = data.payment_url;
                    }, 1500);
                  } else {
                    if (detailMsg) {
                      detailMsg.style.backgroundColor = '#fbeae5';
                      detailMsg.style.color = '#b32d2e';
                      detailMsg.textContent = 'Error: URL de pago inválida. Contacte al administrador.';
                    }
                  }
                }
              } else {
                if (detailMsg) {
                  detailMsg.style.backgroundColor = '#e7f4ec';
                  detailMsg.style.color = '#0e6231';
                  detailMsg.innerHTML = `<strong>🎉 ¡Reserva Exitosa!</strong><br>Código: #${f.escapeHtml(data.booking_id)}<br>Redirigiendo a la confirmación...`;
                }
                detailForm.reset();
                if (detailSubmitBtn) {
                  detailSubmitBtn.disabled = false;
                  detailSubmitBtn.textContent = '🚀 Confirmar Reserva';
                }
                setTimeout(() => {
                  const currentUrl = new URL(window.location.href);
                  currentUrl.searchParams.set('booking_status', 'success');
                  currentUrl.searchParams.set('booking_id', data.booking_id);
                  currentUrl.searchParams.set('guest_name', guestName);
                  currentUrl.searchParams.set('total_price', data.total_price || 0);
                  currentUrl.searchParams.set('payment_method', paymentMethod);
                  window.location.href = currentUrl.toString();

                  // Resetear captcha token
                  window.bookingFacilCaptchaToken = null;
                  if (window.turnstile && turnstileWidgetId !== null) {
                    window.turnstile.reset('#wp-booking-turnstile-container');
                  }
                }, 1000);
              }
            }).catch(err => {
              if (detailMsg) {
                detailMsg.style.backgroundColor = '#fbeae5';
                detailMsg.style.color = '#b32d2e';
                detailMsg.textContent = `Error: ${err.message}`;
              }
              if (detailSubmitBtn) {
                detailSubmitBtn.disabled = false;
                detailSubmitBtn.textContent = '🚀 Confirmar Reserva';
              }

              // Resetear captcha si falló para que puedan intentar de nuevo
              window.bookingFacilCaptchaToken = null;
              if (window.turnstile && turnstileWidgetId !== null) {
                window.turnstile.reset('#wp-booking-turnstile-container');
              }
            });
          };

          // Si es pago en destino, requerimos validación de captcha
          const cfg = window.bookingFacilConfig || {};
          if (paymentMethod === 'destino' && cfg.turnstile_sitekey) {
            if (window.bookingFacilCaptchaToken) {
              sendBookingRequest();
            } else {
              if (detailMsg) {
                detailMsg.style.display = 'block';
                detailMsg.style.backgroundColor = '#f0f0f1';
                detailMsg.style.color = '#50575e';
                detailMsg.textContent = 'Verificando seguridad...';
              }
              if (detailSubmitBtn) {
                detailSubmitBtn.disabled = true;
                detailSubmitBtn.textContent = 'Verificando...';
              }
              window.bookingFacilCaptchaSubmitPending = sendBookingRequest;
              window.bookingFacilCaptchaErrorPending = () => {
                if (detailMsg) {
                  detailMsg.style.backgroundColor = '#fbeae5';
                  detailMsg.style.color = '#b32d2e';
                  detailMsg.textContent = 'Error al verificar la seguridad. Intenta nuevamente.';
                }
                if (detailSubmitBtn) {
                  detailSubmitBtn.disabled = false;
                  detailSubmitBtn.textContent = '🚀 Confirmar Reserva';
                }
              };
              if (window.turnstile) {
                window.turnstile.execute('#wp-booking-turnstile-container');
              } else {
                window.bookingFacilCaptchaErrorPending();
              }
            }
          } else {
            sendBookingRequest();
          }
        });
      }

      // Lógica de Cupón de Descuento
      let appliedCoupon = null;
      const applyCouponBtn = document.getElementById('wp-booking-apply-coupon-btn');
      const couponStatus = document.getElementById('wp-booking-coupon-status');
      if (applyCouponBtn) {
        applyCouponBtn.addEventListener('click', function () {
          const couponInputEl = document.getElementById('wp_detail_coupon_code');
          const code = couponInputEl ? couponInputEl.value.trim().toUpperCase() : '';
          if (!code) {
            appliedCoupon = null;
            if (couponStatus) {
              couponStatus.style.display = 'none';
              couponStatus.innerHTML = '';
            }
            recalcPrice(false);
            return;
          }

          // Obtener el precio total actual antes del cupón para validación
          const qtyInput = detailContainer.querySelector('#wp_detail_quantity');
          const qty = qtyInput ? Math.max(1, Number(qtyInput.value) || 1) : 1;
          const checkboxes = detailContainer.querySelectorAll('.wp-booking-service-checkbox:checked');
          let extras = 0;
          const totalGuests = (currentSearchData.adults || 0) + (currentSearchData.children || 0);
          checkboxes.forEach(cb => {
            const p = Number(cb.value);
            const chargeType = cb.getAttribute('data-charge-type') || 'per_stay';
            let calculatedPrice = p;
            if (chargeType === 'per_night') {
              calculatedPrice = p * nights;
            } else if (chargeType === 'per_guest') {
              calculatedPrice = p * totalGuests;
            } else if (chargeType === 'per_guest_per_night') {
              calculatedPrice = p * totalGuests * nights;
            }
            extras += calculatedPrice;
          });
          let occupancyChargeTotal = 0;
          let cleanBasePriceQty = 0;
          if (unit.price_occupancy_enabled && unit.breakdown && Array.isArray(unit.breakdown)) {
            let sumBase = 0;
            let sumOccupancy = 0;
            unit.breakdown.forEach(day => {
              sumBase += Number(day.base_price) || 0;
              sumOccupancy += Number(day.extra_occupancy_price) || 0;
            });
            cleanBasePriceQty = sumBase * qty;
            occupancyChargeTotal = sumOccupancy * qty;
          } else {
            cleanBasePriceQty = basePrice * qty;
          }
          const currentTotalPriceBeforeCoupon = cleanBasePriceQty + occupancyChargeTotal + extras;
          applyCouponBtn.disabled = true;
          applyCouponBtn.textContent = 'Aplicando...';
          if (couponStatus) {
            couponStatus.style.display = 'block';
            couponStatus.style.color = '#71717a';
            couponStatus.textContent = 'Validando cupón...';
          }
          const payload = {
            code: code,
            checkin: checkin,
            checkout: checkout,
            total_price: currentTotalPriceBeforeCoupon
          };
          f.bookingFacilFetch('properties/' + propertyId + '/coupons/validate', 'POST', payload).then(data => {
            applyCouponBtn.disabled = false;
            applyCouponBtn.textContent = 'Aplicar';
            if (data.success) {
              appliedCoupon = data;
              if (couponStatus) {
                couponStatus.style.color = '#22c55e';
                couponStatus.textContent = `✓ Cupón '${data.code}' aplicado correctamente.`;
              }
              recalcPrice(false);
            } else {
              appliedCoupon = null;
              if (couponStatus) {
                couponStatus.style.color = '#ef4444';
                couponStatus.textContent = `❌ ${data.message || 'Cupón inválido.'}`;
              }
              recalcPrice(false);
            }
          }).catch(err => {
            applyCouponBtn.disabled = false;
            applyCouponBtn.textContent = 'Aplicar';
            appliedCoupon = null;
            if (couponStatus) {
              couponStatus.style.color = '#ef4444';
              couponStatus.textContent = '❌ Cupón no válido.';
            }
            recalcPrice(false);
          });
        });
      }
      recalcPrice(false);
      if (f.paymentSettingsPromise) {
        f.paymentSettingsPromise.then(() => {
          recalcPrice(false);
        }).catch(() => {});
      }
    };
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookingDetail);
  } else {
    initBookingDetail();
  }
})();