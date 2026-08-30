/**
 * Gestión de Licencia SaaS, Activación y Suscripción.
 *
 * @package bookingfacil-reservas
 */

function bookingFacilInitLicenseModule() {
  // Vincular utilidades comunes
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  if (document.getElementById('wp-booking-saas-activation-screen')) {
    initSaaSActivation();
  } else if (document.getElementById('wp-booking-saas-change-plan-plans-container')) {
    initSaaSPlanChange();
  } else {}
  function initSaaSActivation() {
    if (typeof bookingFacilAdminFetch !== 'function') {
      return;
    }
    const plansContainer = document.getElementById('wp-booking-saas-plans-container');
    const form = document.getElementById('wp-booking-saas-subscribe-form');
    const ownerNameInput = document.getElementById('wp-booking-saas-owner-name');
    const ownerEmailInput = document.getElementById('wp-booking-saas-owner-email');
    const mpPayerEmailInput = document.getElementById('wp-booking-saas-mp-payer-email');
    const ownerPhoneInput = document.getElementById('wp-booking-saas-owner-phone');
    const propertyNameInput = document.getElementById('wp-booking-saas-property-name');
    const wpUrlInput = document.getElementById('wp-booking-saas-wp-url');
    const businessInvoiceCheckbox = document.getElementById('wp-booking-saas-business-invoice');
    const billingNameInput = document.getElementById('wp-booking-saas-billing-name');
    const taxConditionInput = document.getElementById('wp-booking-saas-tax-condition');
    const documentTypeInput = document.getElementById('wp-booking-saas-document-type');
    const documentNumberInput = document.getElementById('wp-booking-saas-document-number');
    const billingProvinceInput = document.getElementById('wp-booking-saas-billing-province');
    const billingCityInput = document.getElementById('wp-booking-saas-billing-city');
    const billingAddressInput = document.getElementById('wp-booking-saas-billing-address');
    const promocodeInput = document.getElementById('wp-booking-saas-promocode');
    const applyPromoBtn = document.getElementById('wp-booking-saas-apply-promo-btn');
    const promoFeedback = document.getElementById('wp-booking-saas-promo-feedback');
    const paymentMethodGroup = document.getElementById('wp-booking-saas-activation-method-group');
    const submitBtn = document.getElementById('wp-booking-saas-submit-btn');
    const subscribeFeedback = document.getElementById('wp-booking-saas-subscribe-feedback');
    let plans = [];
    let selectedPlan = null;
    let appliedPromoCode = null;
    let billingCycle = 'monthly';
    function bookingFacilResetLicense() {
      const cfg = window.bookingFacilConfig || {};
      const nonce = cfg.reset_license_nonce;
      if (!nonce) {
        return Promise.resolve();
      }
      const formData = new URLSearchParams();
      formData.append('action', 'booking_facil_reset_license');
      formData.append('nonce', nonce);
      return fetch(cfg.ajax_url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData
      }).then(r => r.json()).then(data => {
        return data;
      }).catch(err => {
        return {
          success: false,
          message: err && err.message ? err.message : 'Error limpiando licencia.'
        };
      });
    }

    // Helper para normalizar CUIT/DNI (solo dígitos)
    function cleanTaxNumber(value) {
      return String(value || '').replace(/\D/g, '');
    }

    // Checkbox "Factura con CUIT/empresa"
    if (businessInvoiceCheckbox && taxConditionInput && documentTypeInput && documentNumberInput) {
      businessInvoiceCheckbox.addEventListener('change', e => {
        const isBusiness = e.target.checked;
        if (isBusiness) {
          taxConditionInput.value = 'responsable_inscripto';
          documentTypeInput.value = 'CUIT';
          documentNumberInput.placeholder = 'Ej. 20301234561';
        } else {
          taxConditionInput.value = 'consumidor_final';
          documentTypeInput.value = 'DNI';
          documentNumberInput.placeholder = 'Ej. 30123456';
        }
      });
    }

    // Autocompletar Razón Social/Nombre para facturar con el nombre del titular
    if (ownerNameInput && billingNameInput) {
      ownerNameInput.addEventListener('input', e => {
        if (!billingNameInput.value.trim() || billingNameInput.dataset.autoFilled === 'true') {
          billingNameInput.value = e.target.value.trim();
          billingNameInput.dataset.autoFilled = billingNameInput.value ? 'true' : 'false';
        }
      });
      billingNameInput.addEventListener('input', () => {
        billingNameInput.dataset.autoFilled = 'false';
      });
    }
    bookingFacilAdminFetch('plans', 'GET').then(data => {
      if (data.success && Array.isArray(data.plans) && data.plans.length > 0) {
        plans = data.plans;
        renderPlans(plans);
        if (submitBtn) submitBtn.disabled = false;
      } else {
        const errMsg = data && data.message ? data.message : 'El servidor no devolvió planes disponibles.';
        renderPlansUnavailable(errMsg);
      }
    }).catch(err => {
      renderPlansUnavailable('No se pudo conectar con el servidor de licencias: ' + (err && err.message ? err.message : 'error desconocido'));
    });
    function renderPlans(plansList) {
      if (!plansContainer) return;
      plansContainer.innerHTML = '';
      plansList.forEach(plan => {
        const card = document.createElement('div');
        card.className = 'wp-booking-saas-plan-card';
        card.dataset.planId = plan.id;
        const priceValue = billingCycle === 'annual' ? plan.annualPrice || plan.price * 12 : plan.price;
        const priceFormatted = new Intl.NumberFormat('es-AR', {
          style: 'currency',
          currency: 'ARS',
          maximumFractionDigits: 0
        }).format(priceValue);
        const period = billingCycle === 'annual' ? '/año' : '/mes';
        const discountBadge = billingCycle === 'annual' && plan.annualDiscount ? `<div class="wbf-style-92d2fa0f">Ahorrá ${plan.annualDiscount}%</div>` : '';
        card.innerHTML = `
                    <div class="wp-booking-saas-plan-header">
                        <h3 class="wp-booking-saas-plan-name">
                            Plan ${plan.name}
                            <span class="wp-booking-saas-plan-badge wbf-style-224b51a7">Seleccionado</span>
                        </h3>
                        <div class="wp-booking-saas-plan-price-box">
                            <span class="wp-booking-saas-plan-price">${priceFormatted}</span>
                            <span class="wp-booking-saas-plan-period">${period}</span>
                            ${discountBadge}
                        </div>
                    </div>
                    <div class="wp-booking-saas-plan-features">
                        <div class="wp-booking-saas-plan-feature-item">
                            <span>🏠</span>
                            <span>Tipos de unidad habitacional diferente: <strong>${plan.maxUnits === null ? 'Ilimitado' : 'Hasta ' + plan.maxUnits}</strong></span>
                        </div>
                        <div class="wp-booking-saas-plan-feature-item">
                            <span>🔑</span>
                            <span>Cantidad de cabañas/habitaciones físicas en total: <strong>${plan.maxTotalRooms === null ? 'Ilimitado' : 'Hasta ' + plan.maxTotalRooms}</strong></span>
                        </div>
                        <div class="wp-booking-saas-plan-feature-item">
                            <span>⚡</span>
                            <span>Generación de API Key y activación automática al instante.</span>
                        </div>
                    </div>
                `;
        card.addEventListener('click', () => {
          selectPlan(plan.id);
        });
        plansContainer.appendChild(card);
      });
      const planToSelect = selectedPlan ? selectedPlan.id : (plansList.find(p => p.name.toLowerCase() === 'emprendedor') || plansList[0])?.id;
      if (planToSelect) {
        selectPlan(planToSelect);
      }
    }
    function renderPlansUnavailable(message) {
      plans = [];
      selectedPlan = null;
      if (plansContainer) {
        plansContainer.innerHTML = '';
        const alert = document.createElement('div');
        alert.setAttribute('role', 'alert');
        alert.textContent = `⚠️ ${message} Los planes se mostrarán cuando el servidor vuelva a estar online. Por favor intenta nuevamente dentro de unos minutos. Muchas gracias`;
        alert.style.cssText = 'display:block; width:100%; box-sizing:border-box; padding:16px; background:#3b1217; color:#fecaca; border:1px solid #ef4444; border-radius:8px; font-size:13px; font-weight:600; line-height:1.5;';
        plansContainer.appendChild(alert);
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Planes no disponibles';
      }
    }
    function selectPlan(planId) {
      selectedPlan = plans.find(p => p.id === parseInt(planId));
      const cards = plansContainer.querySelectorAll('.wp-booking-saas-plan-card');
      cards.forEach(c => {
        c.classList.remove('selected');
        const badge = c.querySelector('.wp-booking-saas-plan-badge');
        if (badge) badge.style.display = 'none';
      });
      const selectedCSSCard = plansContainer.querySelector(`.wp-booking-saas-plan-card[data-plan-id="${planId}"]`);
      if (selectedCSSCard) {
        selectedCSSCard.classList.add('selected');
        const badge = selectedCSSCard.querySelector('.wp-booking-saas-plan-badge');
        if (badge) badge.style.display = 'inline-block';
      }
      updateSubmitButtonText();
    }
    const billingCycleRadios = document.getElementsByName('saas_billing_cycle');
    billingCycleRadios.forEach(radio => {
      radio.addEventListener('change', e => {
        billingCycle = e.target.value;
        document.getElementById('label-billing-monthly').classList.toggle('checked', billingCycle === 'monthly');
        document.getElementById('label-billing-monthly').style.background = billingCycle === 'monthly' ? '#00b4b9' : 'transparent';
        document.getElementById('label-billing-monthly').style.color = billingCycle === 'monthly' ? '#000000' : '#a1a1aa';
        document.getElementById('label-billing-annual').classList.toggle('checked', billingCycle === 'annual');
        document.getElementById('label-billing-annual').style.background = billingCycle === 'annual' ? '#00b4b9' : 'transparent';
        document.getElementById('label-billing-annual').style.color = billingCycle === 'annual' ? '#000000' : '#a1a1aa';
        renderPlans(plans);
      });
    });
    function updateSubmitButtonText() {
      if (!submitBtn) return;
      if (appliedPromoCode) {
        submitBtn.textContent = '✨ Activar mi Plan Gratis';
        return;
      }
      submitBtn.textContent = 'Activar suscripción';
    }
    if (applyPromoBtn && promocodeInput) {
      applyPromoBtn.addEventListener('click', e => {
        e.preventDefault();
        const code = promocodeInput.value.trim();
        if (!promoFeedback) {
          return;
        }
        if (!code) {
          promoFeedback.className = 'wp-booking-saas-feedback error';
          promoFeedback.style.cssText = 'display:block !important; visibility:visible !important; opacity:1 !important; margin-top:8px;';
          promoFeedback.innerHTML = '❌ Ingresá un código antes de aplicar.';
          return;
        }
        applyPromoBtn.disabled = true;
        applyPromoBtn.textContent = 'Validando...';
        promoFeedback.className = '';
        promoFeedback.style.display = 'none';
        promoFeedback.innerHTML = '';
        bookingFacilResetLicense().then(() => {
          return bookingFacilAdminFetch('promocodes/validate', 'POST', {
            code: code
          });
        }).then(data => {
          applyPromoBtn.disabled = false;
          applyPromoBtn.textContent = 'Aplicar';
          if (data.success && data.promocode) {
            appliedPromoCode = code.toUpperCase();
            promoFeedback.className = 'wp-booking-saas-feedback success';
            promoFeedback.style.cssText = 'display:block !important; visibility:visible !important; opacity:1 !important; margin-top:8px;';
            promoFeedback.innerHTML = `✅ Cupón válido: ¡Plan ${data.promocode.planName} con ${data.promocode.freeDays} días GRATIS!`;
            const targetPlan = plans.find(p => p.name.toLowerCase() === data.promocode.planName.toLowerCase());
            if (targetPlan) {
              selectPlan(targetPlan.id);
            }
            if (paymentMethodGroup) paymentMethodGroup.style.display = 'none';
            updateSubmitButtonText();
          } else {
            appliedPromoCode = null;
            promoFeedback.className = 'wp-booking-saas-feedback error';
            promoFeedback.style.cssText = 'display:block !important; visibility:visible !important; opacity:1 !important; margin-top:8px;';
            promoFeedback.innerHTML = `❌ ${data.message || 'Cupón inválido, expirado o sin usos disponibles.'}`;
            if (paymentMethodGroup) paymentMethodGroup.style.display = 'block';
            updateSubmitButtonText();
          }
        }).catch(err => {
          applyPromoBtn.disabled = false;
          applyPromoBtn.textContent = 'Aplicar';
          appliedPromoCode = null;
          promoFeedback.className = 'wp-booking-saas-feedback error';
          promoFeedback.style.cssText = 'display:block !important; visibility:visible !important; opacity:1 !important; margin-top:8px;';
          promoFeedback.innerHTML = `❌ Error de conexión al validar código: ${err && err.message ? err.message : 'No se pudo contactar al servidor.'}`;
          if (paymentMethodGroup) paymentMethodGroup.style.display = 'block';
          updateSubmitButtonText();
        });
      });
    } else {}
    const resetLicenseBtn = document.getElementById('wp-booking-saas-reset-license-btn');
    const resetFeedback = document.getElementById('wp-booking-saas-reset-feedback');
    if (resetLicenseBtn) {
      resetLicenseBtn.addEventListener('click', () => {
        const confirmReset = window.confirm('¿Estás seguro de reiniciar la licencia? Esto borrará la API key guardada en este sitio. Las reservas y datos del servidor no se borran.');
        if (!confirmReset) return;
        resetLicenseBtn.disabled = true;
        resetLicenseBtn.textContent = 'Reiniciando...';
        if (resetFeedback) resetFeedback.style.display = 'none';
        bookingFacilResetLicense().then(data => {
          if (data && data.success) {
            if (resetFeedback) {
              resetFeedback.className = 'wp-booking-saas-feedback success';
              resetFeedback.style.cssText = 'display:block !important; visibility:visible !important; opacity:1 !important; margin-top:8px;';
              resetFeedback.textContent = data.message || 'Licencia reiniciada. Recargando...';
            }
            setTimeout(() => window.location.reload(), 1500);
          } else {
            throw new Error(data && data.message ? data.message : 'Error al reiniciar la licencia.');
          }
        }).catch(err => {
          if (resetFeedback) {
            resetFeedback.className = 'wp-booking-saas-feedback error';
            resetFeedback.style.cssText = 'display:block !important; visibility:visible !important; opacity:1 !important; margin-top:8px;';
            resetFeedback.textContent = '❌ ' + (err && err.message ? err.message : 'Error desconocido.');
          }
          resetLicenseBtn.disabled = false;
          resetLicenseBtn.textContent = 'Reiniciar licencia';
        });
      });
    }
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (!selectedPlan) {
          alert('Por favor selecciona un plan de suscripción.');
          return;
        }
        const name = ownerNameInput.value.trim();
        const email = ownerEmailInput.value.trim();
        const phone = ownerPhoneInput ? ownerPhoneInput.value.trim() : '';
        const propertyName = propertyNameInput.value.trim();
        const wpUrl = wpUrlInput.value.trim();
        if (!wpUrl) {
          alert('La URL del Sitio WordPress es requerida para activar la suscripción.');
          wpUrlInput.focus();
          return;
        }

        // Datos fiscales para facturación ARCA/AFIP
        const billingName = billingNameInput ? billingNameInput.value.trim() : name;
        const taxCondition = taxConditionInput ? taxConditionInput.value : 'consumidor_final';
        const documentType = documentTypeInput ? documentTypeInput.value : 'DNI';
        const documentNumber = documentNumberInput ? cleanTaxNumber(documentNumberInput.value) : '';
        const billingProvince = billingProvinceInput ? billingProvinceInput.value.trim() : '';
        const billingCity = billingCityInput ? billingCityInput.value.trim() : '';
        const billingAddress = billingAddressInput ? billingAddressInput.value.trim() : '';

        // Validaciones de datos fiscales (sólo si hay pago real, no para cupones)
        if (!appliedPromoCode) {
          if (!billingName || billingName.length < 2) {
            alert('Apellido y Nombre / Razón Social para facturar es requerido.');
            if (billingNameInput) billingNameInput.focus();
            return;
          }
          if (documentType === 'CUIT' || documentType === 'CUIL') {
            if (documentNumber.length !== 11) {
              alert('El CUIT/CUIL debe tener 11 dígitos.');
              if (documentNumberInput) documentNumberInput.focus();
              return;
            }
          } else if (documentType === 'DNI') {
            if (documentNumber.length < 6 || documentNumber.length > 10) {
              alert('El DNI parece inválido.');
              if (documentNumberInput) documentNumberInput.focus();
              return;
            }
          }
          if (!billingProvince) {
            alert('La provincia del domicilio fiscal es requerida.');
            if (billingProvinceInput) billingProvinceInput.focus();
            return;
          }
          if (!billingCity) {
            alert('La localidad del domicilio fiscal es requerida.');
            if (billingCityInput) billingCityInput.focus();
            return;
          }
        }
        submitBtn.disabled = true;
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Procesando registro...';
        subscribeFeedback.className = '';
        subscribeFeedback.innerHTML = '';
        const mpPayerEmail = mpPayerEmailInput ? mpPayerEmailInput.value.trim() : '';
        const payload = {
          name,
          email,
          contactEmail: mpPayerEmail || email,
          mpPayerEmail: mpPayerEmail || undefined,
          phone,
          propertyName,
          wpUrl,
          success_url: window.location.href,
          planId: selectedPlan.id,
          billingCycle: billingCycle,
          promocode: appliedPromoCode || undefined,
          method: appliedPromoCode ? undefined : 'mercadopago',
          billingName,
          taxCondition,
          documentType,
          documentNumber,
          billingProvince,
          billingCity,
          billingAddress
        };
        bookingFacilResetLicense().then(() => {
          return bookingFacilAdminFetch('subscribe', 'POST', payload);
        }).then(data => {
          if (data.success) {
            const apiKey = data.apiKey;
            const isActivated = data.activated;
            const paymentUrl = data.payment_url;
            const cfgObj = window.bookingFacilConfig || {};
            const ajaxPayload = new URLSearchParams();
            ajaxPayload.append('action', 'booking_facil_save_api_key');
            ajaxPayload.append('api_key', apiKey);
            ajaxPayload.append('nonce', cfgObj.save_api_key_nonce);
            fetch(cfgObj.ajax_url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
              },
              body: ajaxPayload
            }).then(ajaxRes => ajaxRes.json()).then(ajaxData => {
              if (ajaxData.success) {
                if (isActivated) {
                  subscribeFeedback.className = 'wp-booking-saas-feedback success';
                  subscribeFeedback.innerHTML = '✅ ¡Suscripción y Licencia activadas con éxito! Recargando...';
                  setTimeout(() => {
                    window.location.reload();
                  }, 1500);
                } else if (paymentUrl) {
                  subscribeFeedback.className = 'wp-booking-saas-feedback success';
                  subscribeFeedback.innerHTML = '💳 Redirigiendo a Mercado Pago para completar la suscripción...';
                  setTimeout(() => {
                    window.location.href = paymentUrl;
                  }, 1500);
                }
              } else {
                throw new Error('No se pudo almacenar la Clave API en WordPress.');
              }
            }).catch(err => {
              submitBtn.disabled = false;
              submitBtn.textContent = originalText;
              subscribeFeedback.className = 'wp-booking-saas-feedback error';
              subscribeFeedback.innerHTML = '❌ Error local: ' + err.message;
            });
          } else {
            throw new Error(data.message || 'Error al procesar la activación.');
          }
        }).catch(err => {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
          subscribeFeedback.className = 'wp-booking-saas-feedback error';
          subscribeFeedback.innerHTML = '❌ Error: ' + err.message;
        });
      });
    }
  }
  function initSaaSPlanChange() {
    if (typeof bookingFacilAdminFetch !== 'function') {
      return;
    }
    const plansContainer = document.getElementById('wp-booking-saas-change-plan-plans-container');
    const controlsContainer = document.getElementById('wp-booking-saas-change-plan-controls');
    const paymentGroup = document.getElementById('wp-booking-saas-change-plan-payment-group');
    const confirmBtn = document.getElementById('wp-booking-saas-confirm-change-plan-btn');
    const feedbackContainer = document.getElementById('wp-booking-saas-change-plan-feedback');
    let plans = [];
    let currentPlan = null;
    let currentBillingCycle = 'monthly';
    let selectedPlan = null;
    let billingCycle = 'monthly';
    let currentLimits = null;
    let hasPreapproval = false;
    bookingFacilAdminFetch('validate-key', 'POST').then(validateData => {
      if (!validateData.success) throw new Error(validateData.message || 'API Key no válida.');
      currentLimits = validateData.limits;
      currentPlan = validateData.plan;
      currentBillingCycle = validateData.billing_cycle === 'annual' ? 'annual' : 'monthly';
      hasPreapproval = !!validateData.mp_preapproval_id;
      billingCycle = currentBillingCycle;
      updateBillingCycleUI();
      return bookingFacilAdminFetch('plans', 'GET');
    }).then(data => {
      if (data.success && data.plans && data.plans.length > 0) {
        plans = data.plans;
        renderChangePlans(plans);
      } else {
        throw new Error('No se encontraron planes configurados.');
      }
    }).catch(err => {
      if (plansContainer) {
        plansContainer.innerHTML = `
                    <div class="wbf-style-f8e478ac">
                        ❌ Error al cargar planes: ${err.message}
                    </div>
                `;
      }
    });
    function renderChangePlans(plansList) {
      if (!plansContainer) return;
      plansContainer.innerHTML = '';
      const currentPlanObj = plansList.find(p => p.name.toLowerCase() === currentPlan.toLowerCase());
      const currentPrice = (currentPlanObj && hasPreapproval) ? Number(currentBillingCycle === 'annual' ? currentPlanObj.annualPrice || currentPlanObj.price * 12 : currentPlanObj.price) : 0;
      plansList.forEach(plan => {
        const card = document.createElement('div');
        card.className = 'wp-booking-saas-plan-card';
        card.dataset.planId = plan.id;
        const isExactPlanCycle = plan.name.toLowerCase() === currentPlan.toLowerCase() && billingCycle === currentBillingCycle;
        const isCurrentActiveWithPayment = isExactPlanCycle && hasPreapproval;
        const isCurrentOnPromo = isExactPlanCycle && !hasPreapproval;
        const priceValue = billingCycle === 'annual' ? plan.annualPrice || plan.price * 12 : plan.price;
        const priceFormatted = new Intl.NumberFormat('es-AR', {
          style: 'currency',
          currency: 'ARS',
          maximumFractionDigits: 0
        }).format(priceValue);
        const period = billingCycle === 'annual' ? '/año' : '/mes';
        const isDowngrade = hasPreapproval && Number(priceValue) < currentPrice;
        const isUpgrade = !hasPreapproval || Number(priceValue) >= currentPrice;
        const discountBadge = billingCycle === 'annual' && plan.annualDiscount ? `<div class="wbf-style-92d2fa0f">Ahorrá ${plan.annualDiscount}%</div>` : '';
        let isBlocked = false;
        let blockReason = '';
        if (isDowngrade && currentLimits) {
          const unitsExceeded = plan.maxUnits !== null && currentLimits.currentUnits > plan.maxUnits;
          const roomsExceeded = plan.maxTotalRooms !== null && currentLimits.currentTotalRooms > plan.maxTotalRooms;
          if (unitsExceeded || roomsExceeded) {
            isBlocked = true;
            blockReason = `Excedes límites de este plan: `;
            if (unitsExceeded) blockReason += `Tipos de Unidad (${currentLimits.currentUnits}/${plan.maxUnits}) `;
            if (roomsExceeded) blockReason += `Habitaciones totales (${currentLimits.currentTotalRooms}/${plan.maxTotalRooms})`;
          }
        }
        if (isBlocked) {
          card.classList.add('blocked');
          card.style.opacity = '0.5';
          card.style.cursor = 'not-allowed';
        }

        let currentBadge = '';
        if (isCurrentActiveWithPayment) {
          currentBadge = '<span class="wp-booking-saas-plan-badge current wbf-style-12af7ab6">Plan Actual (Activo)</span>';
        } else if (isCurrentOnPromo) {
          currentBadge = '<span class="wp-booking-saas-plan-badge promo wbf-style-12af7ab6" style="background:#7c3aed;color:#ffffff;">Plan en Prueba / Cupón</span>';
        }

        card.innerHTML = `
                    <div class="wp-booking-saas-plan-header">
                        <h3 class="wp-booking-saas-plan-name">
                            Plan ${plan.name}
                            ${currentBadge}
                            <span class="wp-booking-saas-plan-badge selected-badge" style="display: none;">Seleccionado</span>
                        </h3>
                        <div class="wp-booking-saas-plan-price-box">
                            <span class="wp-booking-saas-plan-price">${priceFormatted}</span>
                            <span class="wp-booking-saas-plan-period">${period}</span>
                            ${discountBadge}
                        </div>
                    </div>
                    <div class="wp-booking-saas-plan-features">
                        <div class="wp-booking-saas-plan-feature-item">
                            <span>🏠</span>
                            <span>Tipos de unidad habitacional diferente: <strong>${plan.maxUnits === null ? 'Ilimitado' : 'Hasta ' + plan.maxUnits}</strong></span>
                        </div>
                        <div class="wp-booking-saas-plan-feature-item">
                            <span>🔑</span>
                            <span>Cantidad de cabañas/habitaciones físicas en total: <strong>${plan.maxTotalRooms === null ? 'Ilimitado' : 'Hasta ' + plan.maxTotalRooms}</strong></span>
                        </div>
                        ${isBlocked ? `
                        <div class="wbf-style-917647ed">
                            ⚠️ ${blockReason}
                        </div>
                        ` : ''}
                    </div>
                `;
        if (!isCurrentActiveWithPayment && !isBlocked) {
          card.addEventListener('click', () => {
            selectChangePlan(plan.id, isUpgrade);
          });
        } else if (isCurrentActiveWithPayment) {
          card.style.border = '2px solid #e7f4ec';
          card.style.cursor = 'default';
        }
        plansContainer.appendChild(card);
      });
    }
    function selectChangePlan(planId, isUpgrade) {
      selectedPlan = plans.find(p => p.id === parseInt(planId));
      const cards = plansContainer.querySelectorAll('.wp-booking-saas-plan-card');
      cards.forEach(c => {
        c.classList.remove('selected');
        const badge = c.querySelector('.selected-badge');
        if (badge) badge.style.display = 'none';
      });
      const selectedCSSCard = plansContainer.querySelector(`.wp-booking-saas-plan-card[data-plan-id="${planId}"]`);
      if (selectedCSSCard) {
        selectedCSSCard.classList.add('selected');
        const badge = selectedCSSCard.querySelector('.selected-badge');
        if (badge) badge.style.display = 'inline-block';
      }
      if (controlsContainer) {
        controlsContainer.style.display = 'block';
      }
      if (isUpgrade) {
        if (paymentGroup) paymentGroup.style.display = 'block';
        if (confirmBtn) {
          confirmBtn.textContent = `💳 Activar Suscripción a Plan ${selectedPlan.name} (${billingCycle === 'annual' ? 'Anual' : 'Mensual'})`;
        }
      } else {
        if (paymentGroup) paymentGroup.style.display = 'none';
        if (confirmBtn) {
          confirmBtn.textContent = `⬇️ Confirmar Cambio a Plan ${selectedPlan.name} ${billingCycle === 'annual' ? 'Anual' : 'Mensual'} (Gratuito)`;
        }
      }
      feedbackContainer.style.display = 'none';
      feedbackContainer.innerHTML = '';
    }
    function updateBillingCycleUI() {
      const monthlyRadio = document.querySelector('input[name="saas_change_billing_cycle"][value="monthly"]');
      const annualRadio = document.querySelector('input[name="saas_change_billing_cycle"][value="annual"]');
      if (monthlyRadio) monthlyRadio.checked = billingCycle === 'monthly';
      if (annualRadio) annualRadio.checked = billingCycle === 'annual';
      document.getElementById('label-change-billing-monthly').classList.toggle('checked', billingCycle === 'monthly');
      document.getElementById('label-change-billing-monthly').style.background = billingCycle === 'monthly' ? '#00b4b9' : 'transparent';
      document.getElementById('label-change-billing-monthly').style.color = billingCycle === 'monthly' ? '#000000' : '#a1a1aa';
      document.getElementById('label-change-billing-annual').classList.toggle('checked', billingCycle === 'annual');
      document.getElementById('label-change-billing-annual').style.background = billingCycle === 'annual' ? '#00b4b9' : 'transparent';
      document.getElementById('label-change-billing-annual').style.color = billingCycle === 'annual' ? '#000000' : '#a1a1aa';
    }
    const billingCycleRadios = document.getElementsByName('saas_change_billing_cycle');
    billingCycleRadios.forEach(radio => {
      radio.addEventListener('change', e => {
        billingCycle = e.target.value;
        updateBillingCycleUI();
        selectedPlan = null;
        if (controlsContainer) controlsContainer.style.display = 'none';
        if (paymentGroup) paymentGroup.style.display = 'none';
        renderChangePlans(plans);
      });
    });
    function updateUpgradeButtonText() {
      if (!confirmBtn || !selectedPlan) return;
      confirmBtn.textContent = 'Activar suscripción';
    }
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (!selectedPlan) return;
        confirmBtn.disabled = true;
        const originalText = confirmBtn.textContent;
        confirmBtn.textContent = 'Procesando cambio de plan...';
        feedbackContainer.style.display = 'none';
        feedbackContainer.className = '';
        feedbackContainer.innerHTML = '';
        const currentPlanObj = plans.find(p => p.name.toLowerCase() === currentPlan.toLowerCase());
        const currentPrice = (currentPlanObj && hasPreapproval) ? Number(currentBillingCycle === 'annual' ? currentPlanObj.annualPrice || currentPlanObj.price * 12 : currentPlanObj.price) : 0;
        const targetPrice = Number(billingCycle === 'annual' ? selectedPlan.annualPrice || selectedPlan.price * 12 : selectedPlan.price);
        const isUpgrade = !hasPreapproval || targetPrice >= currentPrice;
        const selectedMethod = isUpgrade ? 'mercadopago' : undefined;
        const payload = {
          newPlanId: selectedPlan.id,
          method: selectedMethod,
          billingCycle: billingCycle,
          success_url: window.location.href
        };
        bookingFacilAdminFetch('change-plan', 'POST', payload).then(data => {
          if (data.success) {
            if (data.activated) {
              feedbackContainer.className = 'wp-booking-saas-feedback success';
              feedbackContainer.innerHTML = `✅ ${data.message || 'Plan actualizado con éxito.'}`;
              feedbackContainer.style.display = 'block';
              setTimeout(() => {
                const url = new URL(window.location.href);
                url.searchParams.set('force_check', '1');
                window.location.href = url.toString();
              }, 1500);
            } else if (data.payment_url) {
              feedbackContainer.className = 'wp-booking-saas-feedback success';
              feedbackContainer.innerHTML = '💳 Redirigiendo a Mercado Pago para completar el pago...';
              feedbackContainer.style.display = 'block';
              setTimeout(() => {
                window.location.href = data.payment_url;
              }, 1500);
            }
          } else {
            throw new Error(data.message || 'Error en respuesta del servidor.');
          }
        }).catch(err => {
          confirmBtn.disabled = false;
          confirmBtn.textContent = originalText;
          feedbackContainer.className = 'wp-booking-saas-feedback error';
          feedbackContainer.innerHTML = `❌ Error: ${err.message}`;
          feedbackContainer.style.display = 'block';
        });
      });
    }
  }
  const cancelBtn = document.getElementById('wp-booking-cancel-subscription-btn');
  const subFeedback = document.getElementById('wp-booking-subscription-feedback');
  function showSubFeedback(type, message) {
    if (!subFeedback) return;
    subFeedback.style.display = 'block';
    subFeedback.style.background = type === 'success' ? '#e7f4ec' : '#fbeae5';
    subFeedback.style.color = type === 'success' ? '#0e6231' : '#b32d2e';
    subFeedback.innerHTML = message;
  }
  if (cancelBtn) {
    cancelBtn.addEventListener('click', function () {
      if (!confirm('¿Estás seguro de CANCELAR tu suscripción?\n\nEsta acción es irreversible. No se realizarán más cobros recurrentes. Tu servicio seguirá activo hasta la fecha de vencimiento ya pagada.')) return;
      cancelBtn.disabled = true;
      cancelBtn.textContent = 'Cancelando...';
      bookingFacilAdminFetch('subscribe/cancel', 'POST', {}).then(data => {
        if (data.success) {
          showSubFeedback('success', '✅ ' + data.message);
          cancelBtn.style.display = 'none';
          setTimeout(() => {
            const url = new URL(window.location.href);
            url.searchParams.set('force_check', '1');
            window.location.href = url.toString();
          }, 3000);
        } else {
          showSubFeedback('error', '❌ ' + (data.message || 'Error al cancelar'));
          cancelBtn.disabled = false;
          cancelBtn.textContent = '❌ Cancelar Suscripción';
        }
      }).catch(err => {
        showSubFeedback('error', '❌ Error de conexión. Intenta nuevamente.');
        cancelBtn.disabled = false;
        cancelBtn.textContent = '❌ Cancelar Suscripción';
      });
    });
  }

  // Control de modales legales embebidos en la página de licencia
  function bookingFacilOpenModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }
  window.bookingFacilOpenModal = bookingFacilOpenModal;
  function bookingFacilCloseModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = '';
  }
  window.bookingFacilCloseModal = bookingFacilCloseModal;
  document.addEventListener('click', function (e) {
    ['wbf-modal-terminos', 'wbf-modal-privacidad'].forEach(function (id) {
      var modal = document.getElementById(id);
      if (modal && e.target === modal) {
        bookingFacilCloseModal(id);
      }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      bookingFacilCloseModal('wbf-modal-terminos');
      bookingFacilCloseModal('wbf-modal-privacidad');
    }
  });
  document.addEventListener('click', function (e) {
    var openBtn = e.target.closest('.wbf-modal-open');
    if (openBtn && openBtn.dataset.modal) {
      e.preventDefault();
      bookingFacilOpenModal(openBtn.dataset.modal);
      return;
    }
    var closeBtn = e.target.closest('.wbf-modal-close');
    if (closeBtn && closeBtn.dataset.modal) {
      e.preventDefault();
      bookingFacilCloseModal(closeBtn.dataset.modal);
    }
  });
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bookingFacilInitLicenseModule);
} else {
  bookingFacilInitLicenseModule();
}