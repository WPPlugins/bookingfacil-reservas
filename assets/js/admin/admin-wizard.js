/**
 * Controlador JavaScript del Asistente de Configuración (Wizard) - Booking Fácil
 * @package bookingfacil-reservas
 */

(function () {
  'use strict';

  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const escapeHtml = window.bookingFacilEscapeHtml || function(text) {
    if (text === null || text === undefined) return '';
    const d = document.createElement('div');
    d.textContent = String(text);
    return d.innerHTML;
  };

  // Elementos del DOM
  const fillBar = document.getElementById('wp-booking-wizard-progress-fill');
  const percentText = document.getElementById('wp-booking-wizard-percent-text');
  const statusTitle = document.getElementById('wp-booking-wizard-status-title');
  const statusDesc = document.getElementById('wp-booking-wizard-status-desc');
  const statCompleted = document.getElementById('wp-booking-wizard-stat-completed');
  const statPending = document.getElementById('wp-booking-wizard-stat-pending');
  const previewWrapper = document.getElementById('wp-booking-wizard-live-preview-wrapper');
  const previewLink = document.getElementById('wp-booking-wizard-preview-link');
  const refreshBtn = document.getElementById('wp-booking-wizard-refresh-btn');
  const autoCreateBtn = document.getElementById('wp-booking-wizard-auto-create-page-btn');

  // Tarjetas de pasos
  const stepLicense = document.getElementById('wp-booking-wizard-step-license');
  const stepProperty = document.getElementById('wp-booking-wizard-step-property');
  const stepUnits = document.getElementById('wp-booking-wizard-step-units');
  const stepPayments = document.getElementById('wp-booking-wizard-step-payments');
  const stepRates = document.getElementById('wp-booking-wizard-step-rates');
  const stepIntegration = document.getElementById('wp-booking-wizard-step-integration');

  let state = {
    license: false,
    property: false,
    units: false,
    payments: false,
    rates: false,
    integration: false,
  };

  function updateStepUI(stepEl, isCompleted, badgeText, feedbackText, isError, isPromo) {
    if (!stepEl) return;
    const badge = stepEl.querySelector('.wp-booking-wizard-badge');
    const feedback = stepEl.querySelector('.wp-booking-wizard-card-feedback');

    stepEl.classList.remove('wp-booking-step-completed', 'wp-booking-step-pending', 'wp-booking-step-error');

    if (isCompleted) {
      stepEl.classList.add('wp-booking-step-completed');
      if (badge) {
        if (isPromo) {
          badge.className = 'wp-booking-wizard-badge wp-booking-badge-promo';
          badge.innerHTML = badgeText || '🎁 Cupón / Prueba';
        } else {
          badge.className = 'wp-booking-wizard-badge wp-booking-badge-completed';
          badge.innerHTML = '✅ ' + (badgeText || 'Completado');
        }
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-success';
        feedback.textContent = feedbackText || 'Listo para operar.';
      }
    } else if (isError) {
      stepEl.classList.add('wp-booking-step-error');
      if (badge) {
        badge.className = 'wp-booking-wizard-badge wp-booking-badge-error';
        badge.innerHTML = '❌ ' + (badgeText || 'Requiere Atención');
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-error';
        feedback.textContent = feedbackText || 'Error de configuración.';
      }
    } else {
      stepEl.classList.add('wp-booking-step-pending');
      if (badge) {
        badge.className = 'wp-booking-wizard-badge wp-booking-badge-pending';
        badge.innerHTML = '⚠️ ' + (badgeText || 'Pendiente');
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-warning';
        feedback.textContent = feedbackText || 'Acción requerida.';
      }
    }
  }

  function calculateOverallProgress() {
    let score = 0;
    let completedCount = 0;

    if (state.license) {
      score += 20;
      completedCount++;
    }
    if (state.property) {
      score += 15;
      completedCount++;
    }
    if (state.units) {
      score += 25;
      completedCount++;
    }
    if (state.payments) {
      score += 15;
      completedCount++;
    }
    if (state.rates) {
      score += 10;
      completedCount++;
    }
    if (state.integration) {
      score += 15;
      completedCount++;
    }

    const pendingCount = 6 - completedCount;

    if (fillBar) fillBar.style.width = score + '%';
    if (percentText) percentText.textContent = score + '%';
    if (statCompleted) statCompleted.textContent = completedCount;
    if (statPending) statPending.textContent = pendingCount;

    if (score === 100) {
      if (statusTitle) statusTitle.textContent = '🎉 ¡Felicitaciones! Tu alojamiento está 100% listo';
      if (statusDesc) statusDesc.textContent = 'Todos los pasos esenciales están configurados. Tus visitantes ya pueden buscar y reservar online.';
      if (previewWrapper) previewWrapper.style.display = 'inline-flex';
    } else if (score >= 60) {
      if (statusTitle) statusTitle.textContent = `🚀 ¡Casi listo! (${score}% completado)`;
      if (statusDesc) statusDesc.textContent = `Te faltan solo ${pendingCount} paso(s) para activar completamente las reservas online.`;
      if (previewWrapper) previewWrapper.style.display = 'none';
    } else {
      if (statusTitle) statusTitle.textContent = `⚙️ Puesta en Marcha en Proceso (${score}%)`;
      if (statusDesc) statusDesc.textContent = 'Completá los pasos destacados a continuación para comenzar a recibir reservas.';
      if (previewWrapper) previewWrapper.style.display = 'none';
    }
  }

  async function runDiagnostic() {
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = '⏳ Analizando...';
    }

    // 1. Obtener diagnóstico local de WordPress
    let localData = null;
    try {
      const form = new FormData();
      form.append('action', 'booking_facil_wizard_check_status');
      form.append('nonce', bookingFacilConfig.wizard_nonce || '');

      const res = await fetch(bookingFacilConfig.ajax_url, {
        method: 'POST',
        body: form,
      });
      const json = await res.json();
      if (json.success && json.data) {
        localData = json.data;
      }
    } catch (e) {
      console.error('[BookingFacil Wizard] Error al consultar datos locales:', e);
    }

    // Validar Paso 2: Perfil del Complejo
    if (localData && localData.property) {
      const p = localData.property;
      const hasName = !!(p.name && p.name.trim().length > 1);
      const hasEmail = !!(p.email && p.email.trim().length > 3);
      const hasContact = !!(p.phone || p.city || p.address);

      if (hasName && hasEmail && hasContact) {
        state.property = true;
        updateStepUI(stepProperty, true, 'Configurado', `Establecimiento: "${p.name}". Datos de contacto cargados.`);
      } else {
        state.property = false;
        let missing = [];
        if (!hasName) missing.push('nombre');
        if (!hasEmail) missing.push('email de notificaciones');
        if (!hasContact) missing.push('teléfono/ubicación');
        updateStepUI(stepProperty, false, 'Incompleto', `Falta configurar: ${missing.join(', ')}.`);
      }
    } else {
      state.property = false;
      updateStepUI(stepProperty, false, 'Pendiente', 'Cargá los datos de contacto y ubicación del establecimiento.');
    }

    // Validar Paso 6: Integración Web
    if (localData && localData.pages) {
      if (localData.pages.hasBookingPage) {
        state.integration = true;
        if (previewLink && localData.pages.bookingPageUrl) {
          previewLink.href = localData.pages.bookingPageUrl;
        }
        if (autoCreateBtn) autoCreateBtn.style.display = 'none';
        updateStepUI(stepIntegration, true, 'Publicado', `Buscador detectado en: "${localData.pages.pagesFound[0]?.title || 'Página de Reservas'}".`);
      } else {
        state.integration = false;
        if (autoCreateBtn) autoCreateBtn.style.display = 'inline-block';
        updateStepUI(stepIntegration, false, 'Sin Publicar', 'No se detectó el shortcode [booking_facil_search] en ninguna página pública.');
      }
    }

    // 2. Consultar validaciones remotas del SaaS
    if (typeof bookingFacilAdminFetch === 'function') {
      // Validar Paso 1: Licencia SaaS
      try {
        const licRes = await bookingFacilAdminFetch('validate-key', 'POST', {});
        if (licRes && (licRes.valid === true || licRes.status === 'active' || licRes.status === 'trial')) {
          const planName = licRes.plan ? licRes.plan.toUpperCase() : 'ACTIVO';

          // Calcular días restantes de vencimiento / prueba
          let daysRemaining = null;
          if (licRes.expires_at) {
            const now = new Date();
            const exp = new Date(licRes.expires_at + 'T23:59:59');
            const diffTime = exp.getTime() - now.getTime();
            daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          }

          const hasPromo = !!(licRes.promocode_id || licRes.status === 'trial' || !licRes.mp_preapproval_id);

          if (hasPromo && typeof daysRemaining === 'number') {
            if (daysRemaining > 0) {
              state.license = true;
              const dayLabel = daysRemaining === 1 ? '1 día restante' : `${daysRemaining} días restantes`;
              updateStepUI(
                stepLicense,
                true,
                `🎁 Promo: ${dayLabel}`,
                `Estás activo con un cupón promocional (Plan: ${planName}). Te quedan ${dayLabel} de prueba gratuita. Recordá contratar un plan antes del vencimiento para continuar operando sin interrupciones.`,
                false,
                true
              );
            } else {
              state.license = false;
              updateStepUI(
                stepLicense,
                false,
                'Cupón Vencido',
                'Tu período de prueba con cupón promocional ha finalizado. Contratá un plan para reanudar el servicio.',
                true
              );
            }
          } else {
            state.license = true;
            const cycleText = licRes.billing_cycle === 'annual' ? 'Anual' : 'Mensual';
            updateStepUI(
              stepLicense,
              true,
              `Plan ${planName} Activo`,
              `Suscripción de pago vinculada correctamente (${cycleText}). Servicio al día.`
            );
          }
        } else {
          state.license = false;
          updateStepUI(stepLicense, false, 'Licencia Inválida', 'Ingresá una clave API válida de Booking Fácil.', true);
        }
      } catch (err) {
        state.license = false;
        updateStepUI(stepLicense, false, 'Sin Conexión', 'No se pudo verificar la clave API con el servidor.', true);
      }

      // Validar Paso 3: Unidades Habitacionales y Paso 5: Tarifas
      try {
        const propRes = await bookingFacilAdminFetch('properties', 'GET', {});
        let unitsList = [];
        if (propRes && propRes.success && Array.isArray(propRes.properties) && propRes.properties.length > 0) {
          unitsList = propRes.properties[0].units || [];
        } else if (Array.isArray(propRes)) {
          unitsList = propRes;
        }

        const ratesBreakdownEl = document.getElementById('wp-booking-wizard-rates-breakdown');

        if (unitsList.length > 0) {
          state.units = true;
          let totalRooms = 0;
          let readyUnitsCount = 0;
          let tableRowsHtml = '';

          unitsList.forEach(u => {
            const count = parseInt(u.inventory || u.roomsCount || 1, 10);
            totalRooms += isNaN(count) ? 1 : count;
            const basePrice = parseFloat(u.basePrice || u.base_price || u.price || 0);
            const rates = Array.isArray(u.rates) ? u.rates : [];
            const today = new Date().toISOString().split('T')[0];

            // Separar tarifas vigentes de las vencidas
            const activeRates = rates.filter(r => {
              if (!r) return false;
              const end = r.endDate ? String(r.endDate).split('T')[0] : '';
              return (end >= today || !end) && parseFloat(r.price || 0) > 0;
            });
            const expiredRates = rates.filter(r => {
              if (!r || !r.endDate) return false;
              return String(r.endDate).split('T')[0] < today;
            });

            // Evaluar estado real de la unidad
            const hasActiveRates = activeRates.length > 0;
            const hasOnlyExpired = expiredRates.length > 0 && activeRates.length === 0;
            const isUnitReady = basePrice > 0 || hasActiveRates;

            if (isUnitReady) {
              readyUnitsCount++;
            }

            const basePriceFormatted = basePrice > 0
              ? `$${new Intl.NumberFormat('es-AR').format(basePrice)}`
              : '<span style="color:#71717a;">Sin definir</span>';

            let ratesLabel;
            if (hasActiveRates) {
              ratesLabel = `${activeRates.length} vigente(s)`;
            } else if (hasOnlyExpired) {
              ratesLabel = `<span style="color:#fca5a5;">${expiredRates.length} vencida(s) ⚠️</span>`;
            } else {
              ratesLabel = '<span style="color:#71717a;">0 reglas</span>';
            }

            let statusHtml;
            let actionLabel;
            if (hasActiveRates || basePrice > 0) {
              statusHtml = '<span class="wp-booking-wizard-unit-status-ready">✅ Vigente</span>';
              actionLabel = 'Ver Tarifas';
            } else if (hasOnlyExpired) {
              statusHtml = '<span class="wp-booking-wizard-unit-status-pending">🔴 Vencidas</span>';
              actionLabel = '＋ Actualizar';
            } else {
              statusHtml = '<span class="wp-booking-wizard-unit-status-pending">⚠️ Sin Precio</span>';
              actionLabel = '＋ Asignar';
            }

            const ratesUrl = 'admin.php?page=booking-rates';

            tableRowsHtml += `
              <tr>
                <td>
                  <div class="wp-booking-wizard-unit-name">
                    <span>🏠</span> <strong>${escapeHtml(u.name || 'Unidad')}</strong>
                  </div>
                </td>
                <td>${basePriceFormatted}</td>
                <td>${ratesLabel}</td>
                <td>${statusHtml}</td>
                <td>
                  <a href="${ratesUrl}" class="wp-booking-wizard-mini-btn">
                    ${actionLabel} ➔
                  </a>
                </td>
              </tr>
            `;
          });

          // Inyectar tabla de desglose si el elemento existe
          if (ratesBreakdownEl) {
            ratesBreakdownEl.innerHTML = `
              <table class="wp-booking-wizard-table">
                <thead>
                  <tr>
                    <th>Unidad Habitacional</th>
                    <th>Precio Base</th>
                    <th>Tarifas por Fecha</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  ${tableRowsHtml}
                </tbody>
              </table>
            `;
            ratesBreakdownEl.style.display = 'block';
          }

          const unitWord = unitsList.length === 1 ? '1 tipo de unidad creado' : `${unitsList.length} tipos de unidad creados`;
          const roomWord = totalRooms === 1 ? '1 alojamiento/habitación física' : `${totalRooms} alojamientos/habitaciones físicas`;
          updateStepUI(stepUnits, true, 'Configurado', `${unitWord} (${roomWord} en total).`);

          if (readyUnitsCount === unitsList.length) {
            state.rates = true;
            updateStepUI(
              stepRates,
              true,
              `Todas Listas (${readyUnitsCount}/${unitsList.length})`,
              `Excelente: Todas tus unidades (${readyUnitsCount} de ${unitsList.length}) tienen tarifas y disponibilidad asignadas.`
            );
          } else if (readyUnitsCount > 0) {
            state.rates = false;
            const missing = unitsList.length - readyUnitsCount;
            updateStepUI(
              stepRates,
              false,
              `Parcial (${readyUnitsCount}/${unitsList.length} listas)`,
              `Atención: Tenés ${missing} unidad(es) sin precios asignados. Asigná sus tarifas para que puedan reservarse online.`
            );
          } else {
            state.rates = false;
            updateStepUI(
              stepRates,
              false,
              'Sin Precios',
              'Ninguna de tus unidades tiene precios por noche o temporadas configuradas.'
            );
          }
        } else {
          state.units = false;
          state.rates = false;
          if (ratesBreakdownEl) ratesBreakdownEl.style.display = 'none';
          updateStepUI(stepUnits, false, 'Sin Unidades', 'Creá tu primera cabaña, habitación o parcela.');
          updateStepUI(stepRates, false, 'Pendiente', 'Requiere al menos 1 unidad creada.');
        }
      } catch (err) {
        state.units = false;
        state.rates = false;
        updateStepUI(stepUnits, false, 'Error de Carga', 'No se pudieron consultar las unidades.');
        updateStepUI(stepRates, false, 'Pendiente', 'No verificado.');
      }

      // Validar Paso 4: Métodos de Pago
      try {
        const payRes = await bookingFacilAdminFetch('owner/payment-settings', 'GET', {});
        const config = payRes?.payment_methods_config || payRes?.methods || {};
        const hasDestino = config.destino ? !!config.destino.enabled : (config.cash ? !!config.cash.enabled : false);
        const hasTransfer = config.transferencia ? !!config.transferencia.enabled : (config.bank_transfer ? !!config.bank_transfer.enabled : false);
        const hasMP = !!(payRes?.mp_connected || payRes?.mp_oauth_connected || config.mercadopago?.enabled);

        if (hasMP || hasTransfer) {
          state.payments = true;
          let activeMethods = [];
          if (hasMP) activeMethods.push('Mercado Pago');
          if (hasTransfer) activeMethods.push('Transferencia');
          if (hasDestino) activeMethods.push('Pago en Destino');
          updateStepUI(stepPayments, true, 'Automatizado', `Métodos activos: ${activeMethods.join(', ')}. Cobro de señas online activo.`);
        } else if (hasDestino) {
          state.payments = true;
          updateStepUI(
            stepPayments,
            true,
            'Solo en Destino',
            'Método activo: Pago en Destino. 💡 Sugerencia: Habilitá Transferencia Bancaria o Mercado Pago para cobrar señas online y automatizar la confirmación de tus reservas.'
          );
        } else {
          state.payments = false;
          updateStepUI(stepPayments, false, 'Sin Medios de Pago', 'Activá al menos un medio de cobro (Mercado Pago, Transferencia o Pago en Destino).');
        }
      } catch (err) {
        state.payments = false;
        updateStepUI(stepPayments, false, 'Pendiente', 'No se pudieron verificar los métodos de pago.');
      }
    }

    calculateOverallProgress();

    if (refreshBtn) {
      refreshBtn.disabled = false;
      refreshBtn.textContent = '🔄 Actualizar Diagnóstico';
    }
  }

  // Creación rápida de página de reservas en 1 clic
  if (autoCreateBtn) {
    autoCreateBtn.addEventListener('click', async function () {
      autoCreateBtn.disabled = true;
      autoCreateBtn.textContent = '⏳ Creando página...';

      try {
        const form = new FormData();
        form.append('action', 'booking_facil_wizard_create_page');
        form.append('nonce', bookingFacilConfig.wizard_nonce || '');

        const res = await fetch(bookingFacilConfig.ajax_url, {
          method: 'POST',
          body: form,
        });
        const json = await res.json();

        if (json.success && json.data) {
          alert('¡Excelente! Se ha creado y publicado la página de Reservas exitosamente.');
          runDiagnostic();
        } else {
          alert('Error: ' + (json.data?.message || 'No se pudo crear la página automática.'));
        }
      } catch (e) {
        console.error('[BookingFacil Wizard] Error al crear página:', e);
        alert('Error de conexión al intentar crear la página.');
      } finally {
        autoCreateBtn.disabled = false;
        autoCreateBtn.textContent = '✨ Crear Página en 1 Clic';
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', runDiagnostic);
  }

  // Ejecutar diagnóstico inicial
  document.addEventListener('DOMContentLoaded', runDiagnostic);
})();
