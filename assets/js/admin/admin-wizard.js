/**
 * Controlador JavaScript del Asistente de Configuración y Puesta en Marcha (Wizard) - Booking Fácil
 * @package bookingfacil-reservas
 */

(function () {
  'use strict';

  const cfg = window.bookingFacilConfig || {};
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;

  const SNAPSHOT_KEY = 'bf_wp_wizard_snapshot_v1';

  // Pestañas y paneles
  const tabPerfil = document.getElementById('wp-booking-wizard-tab-perfil');
  const tabSalud = document.getElementById('wp-booking-wizard-tab-salud');
  const tabPerfilCheck = document.getElementById('wp-booking-wizard-tab-perfil-check');
  const tabBadge = document.getElementById('wp-booking-wizard-tab-badge');
  const panelPerfil = document.getElementById('wp-booking-wizard-panel-perfil');
  const panelSalud = document.getElementById('wp-booking-wizard-panel-salud');

  // Formulario de perfil (Tab 1)
  const profileForm = document.getElementById('wp-booking-wizard-profile-form');
  const chkAccommodation = document.getElementById('wp-booking-profile-accommodation');
  const chkEvents = document.getElementById('wp-booking-profile-events');
  const chkCamping = document.getElementById('wp-booking-profile-camping');
  const profileError = document.getElementById('wp-booking-wizard-profile-error');
  const saveProfileBtn = document.getElementById('wp-booking-wizard-save-profile-btn');

  // Elementos del Hero (Tab 2)
  const fillBar = document.getElementById('wp-booking-wizard-progress-fill');
  const percentText = document.getElementById('wp-booking-wizard-percent-text');
  const statusTitle = document.getElementById('wp-booking-wizard-status-title');
  const statusDesc = document.getElementById('wp-booking-wizard-status-desc');
  const statCompleted = document.getElementById('wp-booking-wizard-stat-completed');
  const statTotal = document.getElementById('wp-booking-wizard-stat-total');
  const statPending = document.getElementById('wp-booking-wizard-stat-pending');
  const continueBtn = document.getElementById('wp-booking-wizard-continue-btn');
  const previewWrapper = document.getElementById('wp-booking-wizard-live-preview-wrapper');
  const previewLink = document.getElementById('wp-booking-wizard-preview-link');
  const goFrontdeskBtn = document.getElementById('wp-booking-wizard-go-frontdesk-btn');
  const refreshBtn = document.getElementById('wp-booking-wizard-refresh-btn');

  // Listas y acordeones
  const pendingSection = document.getElementById('wp-booking-wizard-pending-section');
  const pendingPill = document.getElementById('wp-booking-wizard-pending-pill');
  const pendingList = document.getElementById('wp-booking-wizard-pending-list');
  const completedDetails = document.getElementById('wp-booking-wizard-completed-details');
  const completedSummaryText = document.getElementById('wp-booking-wizard-completed-summary-text');
  const completedList = document.getElementById('wp-booking-wizard-completed-list');
  const advancedDetails = document.getElementById('wp-booking-wizard-advanced-details');
  const autoCreateBtn = document.getElementById('wp-booking-wizard-auto-create-page-btn');
  const integrationFeedback = document.getElementById('wp-booking-wizard-integration-feedback');

  // Tarjetas indexadas por step ID
  const stepCards = {
    license: document.getElementById('wp-booking-wizard-step-license'),
    property: document.getElementById('wp-booking-wizard-step-property'),
    services: document.getElementById('wp-booking-wizard-step-services'),
    units: document.getElementById('wp-booking-wizard-step-units'),
    rates: document.getElementById('wp-booking-wizard-step-rates'),
    camping: document.getElementById('wp-booking-wizard-step-camping'),
    events: document.getElementById('wp-booking-wizard-step-events'),
    payments: document.getElementById('wp-booking-wizard-step-payments'),
    integration: document.getElementById('wp-booking-wizard-step-integration'),
  };

  const STEP_META = {
    license: { title: 'Licencia SaaS y Conexión Central', ctaLabel: 'Configurar Licencia', urlKey: 'license' },
    property: { title: 'Perfil e Información del Complejo', ctaLabel: 'Editar Perfil', urlKey: 'config' },
    services: { title: 'Servicios y Comodidades', ctaLabel: 'Cargar Servicios', urlKey: 'services' },
    units: { title: 'Unidades Habitacionales', ctaLabel: 'Gestionar Unidades', urlKey: 'units' },
    rates: { title: 'Tarifas y Estadías Mínimas', ctaLabel: 'Ajustar Tarifas', urlKey: 'rates' },
    camping: { title: 'Tarifas y Gestión de Camping', ctaLabel: 'Ir a Camping', urlKey: 'camping' },
    events: { title: 'Eventos y Entradas QR', ctaLabel: 'Gestionar Eventos', urlKey: 'events' },
    payments: { title: 'Métodos de Pago y Cobranzas', ctaLabel: 'Configurar Pagos', urlKey: 'payments' },
    integration: { title: 'Publicación del Buscador en tu Web', ctaLabel: 'Ver Shortcodes', urlKey: 'integration' },
  };

  let profile = {
    accommodation: cfg.wizard_profile ? Boolean(cfg.wizard_profile.accommodation) : true,
    events: cfg.wizard_profile ? Boolean(cfg.wizard_profile.events) : false,
    camping: cfg.wizard_profile ? Boolean(cfg.wizard_profile.camping) : false,
    completed_at: cfg.wizard_profile && cfg.wizard_profile.completed_at ? String(cfg.wizard_profile.completed_at) : '',
  };

  let stepStates = {};
  let isRunningDiagnostic = false;
  let lastSyncedPending = typeof cfg.wizard_pending_count === 'number' ? cfg.wizard_pending_count : null;
  let lastFocusRun = 0;

  function getStepHref(stepId) {
    const meta = STEP_META[stepId];
    if (meta && cfg.admin_urls && cfg.admin_urls[meta.urlKey]) {
      return cfg.admin_urls[meta.urlKey];
    }
    return 'admin.php?page=booking-' + stepId;
  }

  function getActiveOrder(currentProfile) {
    const order = ['license', 'property'];
    if (currentProfile.accommodation) {
      order.push('services', 'units', 'rates');
    }
    if (currentProfile.camping) {
      order.push('camping');
    }
    if (currentProfile.events) {
      order.push('events');
    }
    if (currentProfile.accommodation || currentProfile.events) {
      order.push('payments');
    }
    order.push('integration');
    return order;
  }

  function parseServicesCount(rawServices) {
    let list = rawServices;
    if (typeof list === 'string') {
      try {
        list = JSON.parse(list);
      } catch {
        list = [];
      }
    }
    if (!Array.isArray(list)) return 0;
    return list.filter(function (item) {
      if (typeof item === 'string') return item.trim().length > 0;
      return item && typeof item.name === 'string' && item.name.trim().length > 0;
    }).length;
  }

  function setInlineNotice(type, text) {
    if (!integrationFeedback) return;
    integrationFeedback.classList.remove('wbf-is-hidden', 'is-success', 'is-error');
    if (!text) {
      integrationFeedback.classList.add('wbf-is-hidden');
      integrationFeedback.textContent = '';
      return;
    }
    integrationFeedback.classList.add(type === 'error' ? 'is-error' : 'is-success');
    integrationFeedback.textContent = text;
  }

  function switchTab(nextTab) {
    if (!tabPerfil || !tabSalud || !panelPerfil || !panelSalud) return;
    const isPerfil = nextTab === 'perfil';

    tabPerfil.setAttribute('aria-selected', isPerfil ? 'true' : 'false');
    tabPerfil.tabIndex = isPerfil ? 0 : -1;
    tabSalud.setAttribute('aria-selected', isPerfil ? 'false' : 'true');
    tabSalud.tabIndex = isPerfil ? -1 : 0;

    panelPerfil.hidden = !isPerfil;
    panelSalud.hidden = isPerfil;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', nextTab);
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignorar si no soporta URL API
    }
  }

  function updateChoiceCardsVisual() {
    [chkAccommodation, chkEvents, chkCamping].forEach(function (chk) {
      if (!chk) return;
      const card = chk.closest('.wp-booking-wizard-choice-card');
      if (card) {
        card.classList.toggle('is-selected', chk.checked);
      }
    });
  }

  function setStepResult(stepId, data) {
    stepStates[stepId] = {
      id: stepId,
      completed: Boolean(data.completed),
      isError: Boolean(data.isError),
      blocked: Boolean(data.blocked),
      blockedLabel: data.blockedLabel || '',
      badgeText: data.badgeText || '',
      feedbackText: data.feedbackText || '',
      isPromo: Boolean(data.isPromo),
    };
  }

  function applyCardVisual(cardEl, st, stepNumber, isNext) {
    if (!cardEl || !st) return;

    const badge = cardEl.querySelector('.wp-booking-wizard-badge');
    const feedback = cardEl.querySelector('.wp-booking-wizard-card-feedback');
    const numEl = cardEl.querySelector('.wp-booking-wizard-step-num');
    const blockedNote = cardEl.querySelector('.wp-booking-wizard-blocked-note');
    const ctaLinks = cardEl.querySelectorAll('.wp-booking-wizard-step-cta');

    cardEl.classList.remove(
      'wp-booking-step-completed',
      'wp-booking-step-pending',
      'wp-booking-step-error',
      'wp-booking-step-next',
      'wp-booking-step-blocked'
    );

    if (numEl) {
      numEl.textContent = typeof stepNumber === 'number' ? String(stepNumber) : '';
      numEl.classList.toggle('is-next', Boolean(isNext));
    }

    if (st.completed) {
      cardEl.classList.add('wp-booking-step-completed');
      if (badge) {
        if (st.isPromo) {
          badge.className = 'wp-booking-wizard-badge wp-booking-badge-promo';
          badge.textContent = st.badgeText || '🎁 Cupón / Prueba';
        } else {
          badge.className = 'wp-booking-wizard-badge wp-booking-badge-completed';
          badge.textContent = '✅ ' + (st.badgeText || 'Configurado');
        }
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-success';
        feedback.textContent = st.feedbackText || 'Listo para operar.';
      }
    } else if (st.blocked) {
      cardEl.classList.add('wp-booking-step-blocked');
      if (badge) {
        badge.className = 'wp-booking-wizard-badge wp-booking-badge-blocked';
        badge.textContent = 'Requiere paso anterior';
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-warning';
        feedback.textContent = st.feedbackText || st.blockedLabel || 'Completá el paso anterior.';
      }
    } else if (isNext) {
      cardEl.classList.add('wp-booking-step-next');
      if (badge) {
        badge.className = 'wp-booking-wizard-badge wp-booking-badge-next';
        badge.textContent = 'Siguiente paso';
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback ' + (st.isError ? 'wp-booking-wizard-feedback-error' : 'wp-booking-wizard-feedback-warning');
        feedback.textContent = st.feedbackText || 'Completá este paso para continuar.';
      }
    } else if (st.isError) {
      cardEl.classList.add('wp-booking-step-error');
      if (badge) {
        badge.className = 'wp-booking-wizard-badge wp-booking-badge-error';
        badge.textContent = '❌ ' + (st.badgeText || 'Requiere Atención');
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-error';
        feedback.textContent = st.feedbackText || 'Error de configuración.';
      }
    } else {
      cardEl.classList.add('wp-booking-step-pending');
      if (badge) {
        badge.className = 'wp-booking-wizard-badge wp-booking-badge-pending';
        badge.textContent = '⚠️ ' + (st.badgeText || 'Pendiente');
      }
      if (feedback) {
        feedback.className = 'wp-booking-wizard-card-feedback wp-booking-wizard-feedback-warning';
        feedback.textContent = st.feedbackText || 'Acción requerida.';
      }
    }

    // Mostrar nota de bloqueo o botones CTA según corresponda
    if (blockedNote) {
      if (st.blocked) {
        blockedNote.textContent = st.blockedLabel || 'Se habilita al completar el paso anterior';
        blockedNote.classList.remove('wbf-is-hidden');
      } else {
        blockedNote.textContent = '';
        blockedNote.classList.add('wbf-is-hidden');
      }
    }

    ctaLinks.forEach(function (linkEl) {
      linkEl.classList.toggle('wbf-is-hidden', Boolean(st.blocked));
      linkEl.classList.toggle('button-primary', Boolean(isNext && !st.blocked));
      linkEl.classList.toggle('button-secondary', !isNext || Boolean(st.blocked));
    });

    if (cardEl.dataset.step === 'integration' && autoCreateBtn) {
      if (st.blocked) {
        autoCreateBtn.classList.add('wbf-is-hidden');
      }
    }
  }

  function renderRatesBreakdown(unitsList) {
    const ratesBreakdownEl = document.getElementById('wp-booking-wizard-rates-breakdown');
    if (!ratesBreakdownEl) return;

    while (ratesBreakdownEl.firstChild) {
      ratesBreakdownEl.removeChild(ratesBreakdownEl.firstChild);
    }

    if (!Array.isArray(unitsList) || unitsList.length === 0) {
      ratesBreakdownEl.classList.add('wbf-is-hidden');
      return;
    }

    const table = document.createElement('table');
    table.className = 'wp-booking-wizard-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['Unidad Habitacional', 'Precio Base', 'Tarifas por Fecha', 'Estado', 'Acción'].forEach(function (col) {
      const th = document.createElement('th');
      th.textContent = col;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const today = new Date().toISOString().split('T')[0];
    const ratesUrl = getStepHref('rates');

    unitsList.forEach(function (u) {
      const basePrice = parseFloat(u.basePrice || u.base_price || u.price || 0);
      const rates = Array.isArray(u.rates) ? u.rates : [];
      const activeRates = rates.filter(function (r) {
        if (!r) return false;
        const end = r.endDate ? String(r.endDate).split('T')[0] : '';
        return (end >= today || !end) && parseFloat(r.price || 0) > 0;
      });
      const expiredRates = rates.filter(function (r) {
        if (!r || !r.endDate) return false;
        return String(r.endDate).split('T')[0] < today;
      });

      const hasActiveRates = activeRates.length > 0;
      const hasOnlyExpired = expiredRates.length > 0 && activeRates.length === 0;

      const tr = document.createElement('tr');

      // Columna Unidad
      const tdName = document.createElement('td');
      const nameDiv = document.createElement('div');
      nameDiv.className = 'wp-booking-wizard-unit-name';
      const iconSpan = document.createElement('span');
      iconSpan.textContent = '🏠';
      const strongName = document.createElement('strong');
      strongName.textContent = u.name || 'Unidad';
      nameDiv.appendChild(iconSpan);
      nameDiv.appendChild(document.createTextNode(' '));
      nameDiv.appendChild(strongName);
      tdName.appendChild(nameDiv);
      tr.appendChild(tdName);

      // Columna Precio Base
      const tdBase = document.createElement('td');
      if (basePrice > 0) {
        tdBase.textContent = '$' + new Intl.NumberFormat('es-AR').format(basePrice);
      } else {
        const muted = document.createElement('span');
        muted.className = 'wp-booking-wizard-muted';
        muted.textContent = 'Sin definir';
        tdBase.appendChild(muted);
      }
      tr.appendChild(tdBase);

      // Columna Tarifas por Fecha
      const tdRates = document.createElement('td');
      if (hasActiveRates) {
        tdRates.textContent = activeRates.length + ' vigente(s)';
      } else if (hasOnlyExpired) {
        const expSpan = document.createElement('span');
        expSpan.className = 'wp-booking-wizard-expired-text';
        expSpan.textContent = expiredRates.length + ' vencida(s) ⚠️';
        tdRates.appendChild(expSpan);
      } else {
        const zeroSpan = document.createElement('span');
        zeroSpan.className = 'wp-booking-wizard-muted';
        zeroSpan.textContent = '0 reglas';
        tdRates.appendChild(zeroSpan);
      }
      tr.appendChild(tdRates);

      // Columna Estado
      const tdStatus = document.createElement('td');
      const stSpan = document.createElement('span');
      let actionLabel = '＋ Asignar';
      if (hasActiveRates || basePrice > 0) {
        stSpan.className = 'wp-booking-wizard-unit-status-ready';
        stSpan.textContent = '✅ Vigente';
        actionLabel = 'Ver Tarifas';
      } else if (hasOnlyExpired) {
        stSpan.className = 'wp-booking-wizard-unit-status-pending';
        stSpan.textContent = '🔴 Vencidas';
        actionLabel = '＋ Actualizar';
      } else {
        stSpan.className = 'wp-booking-wizard-unit-status-pending';
        stSpan.textContent = '⚠️ Sin Precio';
        actionLabel = '＋ Asignar';
      }
      tdStatus.appendChild(stSpan);
      tr.appendChild(tdStatus);

      // Columna Acción
      const tdAction = document.createElement('td');
      const aLink = document.createElement('a');
      aLink.href = ratesUrl;
      aLink.className = 'wp-booking-wizard-mini-btn';
      aLink.textContent = actionLabel + ' →';
      tdAction.appendChild(aLink);
      tr.appendChild(tdAction);

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    ratesBreakdownEl.appendChild(table);
    ratesBreakdownEl.classList.remove('wbf-is-hidden');
  }

  async function syncPendingCount(pendingCount) {
    if (lastSyncedPending === pendingCount) return;
    lastSyncedPending = pendingCount;
    try {
      const form = new FormData();
      form.append('action', 'booking_facil_wizard_sync_state');
      form.append('nonce', cfg.wizard_nonce || '');
      form.append('pending_count', String(pendingCount));
      await fetch(cfg.ajax_url, { method: 'POST', body: form });
    } catch {
      // Silencioso
    }
  }

  function saveSnapshot(activeOrder, score, completedCount, pendingCount) {
    try {
      const stepsSummary = activeOrder.map(function (id) {
        const st = stepStates[id] || {};
        const meta = STEP_META[id] || {};
        return {
          id: id,
          title: meta.title || id,
          ctaLabel: meta.ctaLabel || 'Configurar',
          href: getStepHref(id),
          completed: Boolean(st.completed),
          blocked: Boolean(st.blocked),
          blockedLabel: st.blockedLabel || '',
          feedbackText: st.feedbackText || '',
        };
      });

      const payload = {
        updatedAt: Date.now(),
        score: score,
        total: activeOrder.length,
        completed: completedCount,
        pendingCount: pendingCount,
        profile: profile,
        steps: stepsSummary,
      };
      sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar errores de sessionStorage
    }
  }

  function renderRoadmap() {
    const activeOrder = getActiveOrder(profile);
    const activeSet = new Set(activeOrder);

    // Ocultar tarjetas que no corresponden al perfil actual
    Object.keys(stepCards).forEach(function (id) {
      const el = stepCards[id];
      if (!el) return;
      el.hidden = !activeSet.has(id);
    });

    const pendingSteps = [];
    const completedSteps = [];

    activeOrder.forEach(function (id) {
      const st = stepStates[id];
      if (!st) return;
      if (st.completed) {
        completedSteps.push(st);
      } else {
        pendingSteps.push(st);
      }
    });

    const nextStep =
      pendingSteps.find(function (s) { return !s.blocked; }) ||
      pendingSteps[0] ||
      null;

    // Reordenar DOM de pendientes y completados
    if (pendingList) {
      pendingSteps.forEach(function (st, idx) {
        const card = stepCards[st.id];
        if (!card) return;
        applyCardVisual(card, st, idx + 1, Boolean(nextStep && nextStep.id === st.id));
        pendingList.appendChild(card);
      });
    }

    if (completedList) {
      completedSteps.forEach(function (st) {
        const card = stepCards[st.id];
        if (!card) return;
        applyCardVisual(card, st, null, false);
        completedList.appendChild(card);
      });
    }

    const total = activeOrder.length;
    const completedCount = completedSteps.length;
    const pendingCount = pendingSteps.length;
    const score = total > 0 ? Math.round((completedCount / total) * 100) : 100;

    if (pendingSection) {
      pendingSection.hidden = pendingCount === 0;
    }
    if (pendingPill) {
      pendingPill.textContent = pendingCount + (pendingCount === 1 ? ' por hacer' : ' por hacer');
    }

    if (completedDetails) {
      completedDetails.hidden = completedCount === 0;
      completedDetails.open = pendingCount === 0;
    }
    if (completedSummaryText) {
      completedSummaryText.textContent = completedCount + (completedCount === 1 ? ' paso completado' : ' pasos completados');
    }
    if (advancedDetails) {
      advancedDetails.open = pendingCount === 0;
    }

    // Actualizar Hero
    if (fillBar) fillBar.style.width = score + '%';
    if (percentText) percentText.textContent = score + '%';
    if (statCompleted) statCompleted.textContent = String(completedCount);
    if (statTotal) statTotal.textContent = String(total);
    if (statPending) statPending.textContent = String(pendingCount);

    if (tabBadge) {
      tabBadge.classList.remove('wbf-is-hidden', 'is-done');
      if (pendingCount === 0) {
        tabBadge.textContent = '100%';
        tabBadge.classList.add('is-done');
      } else {
        tabBadge.textContent = pendingCount + (pendingCount === 1 ? ' pendiente' : ' pendientes');
      }
    }

    if (continueBtn) {
      if (nextStep) {
        const meta = STEP_META[nextStep.id] || {};
        continueBtn.href = getStepHref(nextStep.id);
        continueBtn.textContent = 'Continuar: ' + (meta.ctaLabel || meta.title || 'Configurar') + ' →';
        continueBtn.classList.remove('wbf-is-hidden');
      } else {
        continueBtn.classList.add('wbf-is-hidden');
      }
    }

    if (goFrontdeskBtn) {
      goFrontdeskBtn.classList.toggle('wbf-is-hidden', score < 100);
    }

    if (score === 100) {
      if (statusTitle) statusTitle.textContent = '🎉 ¡Felicitaciones! Tu negocio está 100% listo';
      if (statusDesc) statusDesc.textContent = 'Todos los pasos esenciales están configurados. Ya podés operar y recibir reservas online.';
      if (previewWrapper) {
        const integrationDone = Boolean(stepStates.integration && stepStates.integration.completed);
        previewWrapper.classList.toggle('wbf-is-hidden', !integrationDone);
      }
    } else if (completedCount === 0) {
      if (statusTitle) statusTitle.textContent = '¡Empecemos a configurar tu sitio!';
      if (statusDesc) statusDesc.textContent = 'Completá el Paso 1 y la guía te llevará automáticamente al siguiente módulo.';
      if (previewWrapper) previewWrapper.classList.add('wbf-is-hidden');
    } else {
      if (statusTitle) statusTitle.textContent = 'Avanzá con tu puesta en marcha (' + score + '%)';
      if (statusDesc) statusDesc.textContent = 'Te faltan ' + pendingCount + (pendingCount === 1 ? ' paso esencial' : ' pasos esenciales') + ' para completar la configuración.';
      if (previewWrapper) previewWrapper.classList.add('wbf-is-hidden');
    }

    saveSnapshot(activeOrder, score, completedCount, pendingCount);
    void syncPendingCount(pendingCount);
  }

  async function runDiagnostic() {
    if (isRunningDiagnostic) return;
    isRunningDiagnostic = true;

    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = '⏳ Analizando...';
    }

    try {
      // 1. Diagnóstico local de WordPress
      let localData = null;
      try {
        const form = new FormData();
        form.append('action', 'booking_facil_wizard_check_status');
        form.append('nonce', cfg.wizard_nonce || '');

        const res = await fetch(cfg.ajax_url, {
          method: 'POST',
          body: form,
        });
        const json = await res.json();
        if (json && json.success && json.data) {
          localData = json.data;
          if (json.data.profile) {
            profile = json.data.profile;
          }
        }
      } catch (e) {
        console.error('[BookingFacil Wizard] Error al consultar datos locales:', e);
      }

      // Evaluar Perfil del Complejo
      if (localData && localData.property) {
        const p = localData.property;
        const hasName = Boolean(p.name && p.name.trim().length > 1);
        const hasEmail = Boolean(p.email && p.email.trim().length > 3);
        const hasContact = Boolean(p.phone || p.city || p.address);

        if (hasName && hasEmail && hasContact) {
          setStepResult('property', {
            completed: true,
            badgeText: 'Configurado',
            feedbackText: 'Establecimiento: "' + p.name + '". Datos de contacto cargados.',
          });
        } else {
          const missing = [];
          if (!hasName) missing.push('nombre');
          if (!hasEmail) missing.push('email de notificaciones');
          if (!hasContact) missing.push('teléfono/ubicación');
          setStepResult('property', {
            completed: false,
            badgeText: 'Incompleto',
            feedbackText: 'Falta configurar: ' + missing.join(', ') + '.',
          });
        }
      } else {
        setStepResult('property', {
          completed: false,
          badgeText: 'Pendiente',
          feedbackText: 'Cargá los datos de contacto y ubicación del establecimiento.',
        });
      }

      // Evaluar Integración Web
      if (localData && localData.pages) {
        const needsEventsOnly = profile.events && !profile.accommodation;
        const hasPublishedPage = needsEventsOnly
          ? Boolean(localData.pages.hasEventsPage || localData.pages.hasBookingPage)
          : Boolean(localData.pages.hasBookingPage);

        if (hasPublishedPage) {
          if (previewLink && localData.pages.bookingPageUrl) {
            previewLink.href = localData.pages.bookingPageUrl;
          }
          if (autoCreateBtn) autoCreateBtn.classList.add('wbf-is-hidden');
          const firstTitle = localData.pages.pagesFound && localData.pages.pagesFound[0]
            ? localData.pages.pagesFound[0].title
            : 'Página publicada';
          setStepResult('integration', {
            completed: true,
            badgeText: 'Publicado',
            feedbackText: 'Shortcode detectado en: "' + firstTitle + '".',
          });
        } else {
          if (autoCreateBtn && !needsEventsOnly) {
            autoCreateBtn.classList.remove('wbf-is-hidden');
          } else if (autoCreateBtn) {
            autoCreateBtn.classList.add('wbf-is-hidden');
          }
          setStepResult('integration', {
            completed: false,
            badgeText: 'Sin Publicar',
            feedbackText: needsEventsOnly
              ? 'Insertá el shortcode de eventos o el widget de Elementor en una página pública.'
              : 'No se detectó el shortcode [booking_facil_search] en ninguna página pública.',
          });
        }
      }

      // 2. Validaciones remotas SaaS
      let hasValidLicense = false;
      if (typeof bookingFacilAdminFetch === 'function') {
        try {
          const licRes = await bookingFacilAdminFetch('validate-key', 'POST', {});
          if (licRes && (licRes.valid === true || licRes.status === 'active' || licRes.status === 'trial')) {
            hasValidLicense = true;
            const planName = licRes.plan ? String(licRes.plan).toUpperCase() : 'ACTIVO';
            let daysRemaining = null;
            if (licRes.expires_at) {
              const now = new Date();
              const exp = new Date(licRes.expires_at + 'T23:59:59');
              daysRemaining = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            }
            const hasPromo = Boolean(licRes.promocode_id || licRes.status === 'trial' || !licRes.mp_preapproval_id);

            if (hasPromo && typeof daysRemaining === 'number') {
              if (daysRemaining > 0) {
                const dayLabel = daysRemaining === 1 ? '1 día restante' : daysRemaining + ' días restantes';
                setStepResult('license', {
                  completed: true,
                  isPromo: true,
                  badgeText: '🎁 Promo: ' + dayLabel,
                  feedbackText: 'Plan ' + planName + ' activo en período promocional (' + dayLabel + ').',
                });
              } else {
                hasValidLicense = false;
                setStepResult('license', {
                  completed: false,
                  isError: true,
                  badgeText: 'Cupón Vencido',
                  feedbackText: 'Tu período de prueba finalizó. Contratá un plan para reactivar el servicio.',
                });
              }
            } else {
              const cycleText = licRes.billing_cycle === 'annual' ? 'Anual' : 'Mensual';
              setStepResult('license', {
                completed: true,
                badgeText: 'Plan ' + planName + ' Activo',
                feedbackText: 'Suscripción vinculada correctamente (' + cycleText + '). Servicio al día.',
              });
            }
          } else {
            setStepResult('license', {
              completed: false,
              isError: true,
              badgeText: 'Licencia Inválida',
              feedbackText: 'Ingresá tu Clave API de Booking Fácil para conectar el sitio.',
            });
          }
        } catch {
          setStepResult('license', {
            completed: false,
            isError: true,
            badgeText: 'Sin Conexión',
            feedbackText: 'Ingresá tu Clave API de Booking Fácil para vincular el plugin.',
          });
        }

        if (!hasValidLicense) {
          ['services', 'units', 'rates', 'camping', 'events', 'payments'].forEach(function (id) {
            setStepResult(id, {
              completed: false,
              blocked: true,
              blockedLabel: 'Se habilita al activar tu Licencia SaaS',
              feedbackText: 'Primero vinculá tu Clave API en el paso Licencia SaaS.',
            });
          });
          renderRatesBreakdown([]);
        } else {
          // Consultar propiedad/unidades si usa Alojamiento o Camping
          let primaryProperty = null;
          let unitsList = [];
          if (profile.accommodation || profile.camping) {
            try {
              const propRes = await bookingFacilAdminFetch('properties', 'GET', {});
              if (propRes && propRes.success && Array.isArray(propRes.properties) && propRes.properties.length > 0) {
                primaryProperty = propRes.properties[0];
                unitsList = Array.isArray(primaryProperty.units) ? primaryProperty.units : [];
              }
            } catch {
              unitsList = [];
            }
          }

          // Módulo Alojamiento: Servicios -> Unidades -> Tarifas
          if (profile.accommodation) {
            const remoteServicesCount = primaryProperty ? parseServicesCount(primaryProperty.services) : 0;
            const localServicesCount = localData && typeof localData.servicesCount === 'number' ? localData.servicesCount : 0;
            const totalServices = Math.max(remoteServicesCount, localServicesCount);

            if (totalServices > 0) {
              setStepResult('services', {
                completed: true,
                badgeText: 'Configurado',
                feedbackText: totalServices + ' servicio(s) cargado(s) en tu catálogo, listos para asignar a tus unidades.',
              });
            } else {
              setStepResult('services', {
                completed: false,
                badgeText: 'Recomendado antes de Unidades',
                feedbackText: unitsList.length === 0
                  ? 'Cargá primero los servicios de tu alojamiento (Wi-Fi, pileta, desayuno, cochera) para asignarlos al crear tus unidades.'
                  : 'Todavía no guardaste servicios en tu catálogo (Wi-Fi, desayuno, cochera).',
              });
            }

            if (unitsList.length > 0) {
              let totalRooms = 0;
              let readyUnitsCount = 0;
              const today = new Date().toISOString().split('T')[0];

              unitsList.forEach(function (u) {
                const count = parseInt(u.inventory || u.roomsCount || 1, 10);
                totalRooms += isNaN(count) ? 1 : count;
                const basePrice = parseFloat(u.basePrice || u.base_price || u.price || 0);
                const rates = Array.isArray(u.rates) ? u.rates : [];
                const hasActiveRates = rates.some(function (r) {
                  if (!r) return false;
                  const end = r.endDate ? String(r.endDate).split('T')[0] : '';
                  return (end >= today || !end) && parseFloat(r.price || 0) > 0;
                });
                if (basePrice > 0 || hasActiveRates) {
                  readyUnitsCount++;
                }
              });

              const unitWord = unitsList.length === 1 ? '1 tipo de unidad creado' : unitsList.length + ' tipos de unidad creados';
              const roomWord = totalRooms === 1 ? '1 unidad física' : totalRooms + ' unidades físicas';
              setStepResult('units', {
                completed: true,
                badgeText: 'Configurado',
                feedbackText: unitWord + ' (' + roomWord + ' en total).',
              });

              renderRatesBreakdown(unitsList);

              if (readyUnitsCount === unitsList.length) {
                setStepResult('rates', {
                  completed: true,
                  badgeText: 'Todas Listas (' + readyUnitsCount + '/' + unitsList.length + ')',
                  feedbackText: 'Todas tus unidades tienen tarifas vigentes o precio base asignado.',
                });
              } else if (readyUnitsCount > 0) {
                const missingUnits = unitsList.length - readyUnitsCount;
                setStepResult('rates', {
                  completed: false,
                  badgeText: 'Parcial (' + readyUnitsCount + '/' + unitsList.length + ' listas)',
                  feedbackText: 'Tenés ' + missingUnits + ' unidad(es) sin precio asignado para cotizar online.',
                });
              } else {
                setStepResult('rates', {
                  completed: false,
                  isError: true,
                  badgeText: 'Sin Precios',
                  feedbackText: 'Ninguna unidad tiene precio base ni tarifas de temporada cargadas.',
                });
              }
            } else {
              renderRatesBreakdown([]);
              setStepResult('units', {
                completed: false,
                isError: true,
                badgeText: 'Sin Unidades',
                feedbackText: 'Creá tu primera cabaña, habitación o departamento.',
              });
              setStepResult('rates', {
                completed: false,
                blocked: true,
                blockedLabel: 'Se habilita al crear tu primera unidad',
                feedbackText: 'Requiere al menos una unidad creada para asignar tarifas.',
              });
            }
          }

          // Módulo Camping
          if (profile.camping) {
            try {
              const staysRes = await bookingFacilAdminFetch('camping/stays', 'GET', { page: 1, limit: 1 });
              const campingPrice = primaryProperty && primaryProperty.settings && primaryProperty.settings.camping
                ? Number(primaryProperty.settings.camping.priceAdult || 0)
                : 0;
              const hasStays = Boolean(staysRes && staysRes.success && Array.isArray(staysRes.stays) && staysRes.stays.length > 0);

              if (campingPrice > 0 || hasStays) {
                setStepResult('camping', {
                  completed: true,
                  badgeText: 'Operativo',
                  feedbackText: 'Tarifas y gestión de camping configuradas correctamente.',
                });
              } else {
                setStepResult('camping', {
                  completed: false,
                  badgeText: 'Pendiente',
                  feedbackText: 'Configurá tus tarifas o registrá tu primera estadía en el módulo Camping.',
                });
              }
            } catch {
              setStepResult('camping', {
                completed: false,
                badgeText: 'Pendiente',
                feedbackText: 'Ingresá a Camping para configurar los valores por persona y parcela.',
              });
            }
          }

          // Módulo Eventos
          if (profile.events) {
            try {
              const evRes = await bookingFacilAdminFetch('events', 'GET', { page: 1, limit: 25 });
              const eventsList = evRes && evRes.success && Array.isArray(evRes.events) ? evRes.events : [];
              const published = eventsList.filter(function (ev) { return ev.status === 'published'; });

              if (published.length > 0) {
                setStepResult('events', {
                  completed: true,
                  badgeText: published.length + ' Publicado(s)',
                  feedbackText: published.length + ' evento(s) publicado(s) listo(s) para vender entradas QR.',
                });
              } else if (eventsList.length > 0) {
                setStepResult('events', {
                  completed: false,
                  badgeText: 'En Borrador',
                  feedbackText: 'Tenés eventos en borrador. Publicalos para habilitar la venta de entradas.',
                });
              } else {
                setStepResult('events', {
                  completed: false,
                  isError: true,
                  badgeText: 'Sin Eventos',
                  feedbackText: 'Creá y publicá tu primer evento para comenzar a vender entradas QR.',
                });
              }
            } catch {
              setStepResult('events', {
                completed: false,
                badgeText: 'Pendiente',
                feedbackText: 'No pudimos verificar tus eventos. Revisalos desde la sección Eventos.',
              });
            }
          }

          // Métodos de Pago (aplica si usa Alojamiento o Eventos)
          if (profile.accommodation || profile.events) {
            try {
              const payRes = await bookingFacilAdminFetch('owner/payment-settings', 'GET', {});
              const pCfg = payRes?.payment_methods_config || payRes?.methods || {};
              const hasDestino = pCfg.destino ? Boolean(pCfg.destino.enabled) : Boolean(pCfg.cash && pCfg.cash.enabled);
              const hasTransfer = pCfg.transferencia ? Boolean(pCfg.transferencia.enabled) : Boolean(pCfg.bank_transfer && pCfg.bank_transfer.enabled);
              const hasMP = Boolean(payRes?.mp_connected || payRes?.mp_oauth_connected || (pCfg.mercadopago && pCfg.mercadopago.enabled));

              if (hasMP || hasTransfer) {
                const activeMethods = [];
                if (hasMP) activeMethods.push('Mercado Pago');
                if (hasTransfer) activeMethods.push('Transferencia');
                if (hasDestino) activeMethods.push('Pago en Destino');
                setStepResult('payments', {
                  completed: true,
                  badgeText: 'Configurado',
                  feedbackText: 'Métodos activos: ' + activeMethods.join(', ') + '.',
                });
              } else if (hasDestino) {
                setStepResult('payments', {
                  completed: true,
                  badgeText: 'Solo en Destino',
                  feedbackText: 'Activo Pago en Destino. Sugerencia: sumá Transferencia o Mercado Pago para señas online.',
                });
              } else {
                setStepResult('payments', {
                  completed: false,
                  isError: true,
                  badgeText: 'Sin Medios de Pago',
                  feedbackText: 'Activá al menos un medio de cobro (Mercado Pago, Transferencia o Pago en Destino).',
                });
              }
            } catch {
              setStepResult('payments', {
                completed: false,
                badgeText: 'Pendiente',
                feedbackText: 'No se pudieron verificar los métodos de pago.',
              });
            }
          }
        }
      }

      renderRoadmap();
    } finally {
      isRunningDiagnostic = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = '↻ Actualizar';
      }
    }
  }

  // Listeners de Tabs (click y teclado)
  if (tabPerfil && tabSalud) {
    tabPerfil.addEventListener('click', function () {
      switchTab('perfil');
    });
    tabSalud.addEventListener('click', function () {
      switchTab('salud');
    });

    const handleTabKeys = function (event) {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(event.key) === -1) return;
      event.preventDefault();
      let next = 'perfil';
      if (event.key === 'End') next = 'salud';
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        next = tabPerfil.getAttribute('aria-selected') === 'true' ? 'salud' : 'perfil';
      }
      switchTab(next);
      (next === 'perfil' ? tabPerfil : tabSalud).focus();
    };
    tabPerfil.addEventListener('keydown', handleTabKeys);
    tabSalud.addEventListener('keydown', handleTabKeys);
  }

  // Listeners de checkboxes del perfil
  [chkAccommodation, chkEvents, chkCamping].forEach(function (chk) {
    if (chk) {
      chk.addEventListener('change', updateChoiceCardsVisual);
    }
  });

  // Guardado de Perfil (Tab 1 -> avanza automático a Tab 2)
  if (profileForm) {
    profileForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const nextAcc = Boolean(chkAccommodation && chkAccommodation.checked);
      const nextEv = Boolean(chkEvents && chkEvents.checked);
      const nextCamp = Boolean(chkCamping && chkCamping.checked);

      if (profileError) {
        profileError.hidden = true;
        profileError.textContent = '';
      }

      if (!nextAcc && !nextEv && !nextCamp) {
        if (profileError) {
          profileError.textContent = 'Seleccioná al menos una actividad: alojamiento, eventos o camping.';
          profileError.hidden = false;
        }
        return;
      }

      if (saveProfileBtn) {
        saveProfileBtn.disabled = true;
        saveProfileBtn.textContent = 'Guardando perfil…';
      }

      try {
        const form = new FormData();
        form.append('action', 'booking_facil_wizard_save_profile');
        form.append('nonce', cfg.wizard_nonce || '');
        form.append('accommodation', nextAcc ? '1' : '0');
        form.append('events', nextEv ? '1' : '0');
        form.append('camping', nextCamp ? '1' : '0');

        const res = await fetch(cfg.ajax_url, { method: 'POST', body: form });
        const json = await res.json();

        if (!json || !json.success || !json.data || !json.data.profile) {
          throw new Error((json && json.data && json.data.message) || 'No se pudo guardar el perfil.');
        }

        profile = json.data.profile;
        if (window.bookingFacilConfig) {
          window.bookingFacilConfig.wizard_profile = profile;
        }
        if (tabPerfilCheck) {
          tabPerfilCheck.textContent = '✓ ';
        }
        try {
          sessionStorage.removeItem(SNAPSHOT_KEY);
        } catch {
          // Ignorar
        }

        switchTab('salud');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        await runDiagnostic();
      } catch (err) {
        if (profileError) {
          profileError.textContent = err && err.message ? err.message : 'Error de conexión al guardar el perfil.';
          profileError.hidden = false;
        }
      } finally {
        if (saveProfileBtn) {
          saveProfileBtn.disabled = false;
          saveProfileBtn.textContent = 'Guardar y ver pasos →';
        }
      }
    });
  }

  // Creación rápida de página de reservas en 1 clic (sin alert nativo)
  if (autoCreateBtn) {
    autoCreateBtn.addEventListener('click', async function () {
      autoCreateBtn.disabled = true;
      autoCreateBtn.textContent = '⏳ Creando página...';
      setInlineNotice('', '');

      try {
        const form = new FormData();
        form.append('action', 'booking_facil_wizard_create_page');
        form.append('nonce', cfg.wizard_nonce || '');

        const res = await fetch(cfg.ajax_url, {
          method: 'POST',
          body: form,
        });
        const json = await res.json();

        if (json && json.success && json.data) {
          setInlineNotice('success', '¡Listo! Se creó y publicó la página de Reservas exitosamente.');
          await runDiagnostic();
        } else {
          setInlineNotice('error', (json && json.data && json.data.message) || 'No se pudo crear la página automática.');
        }
      } catch (e) {
        console.error('[BookingFacil Wizard] Error al crear página:', e);
        setInlineNotice('error', 'Error de conexión al intentar crear la página.');
      } finally {
        autoCreateBtn.disabled = false;
        autoCreateBtn.textContent = '✨ Crear Página en 1 Clic';
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', function () {
      void runDiagnostic();
    });
  }

  // Auto-refrescar al recuperar el foco (throttle 5 segundos)
  const refreshOnFocus = function () {
    if (document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (now - lastFocusRun < 5000) return;
    lastFocusRun = now;
    void runDiagnostic();
  };
  window.addEventListener('focus', refreshOnFocus);
  document.addEventListener('visibilitychange', refreshOnFocus);

  // Ejecutar diagnóstico inicial al cargar la pantalla
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      void runDiagnostic();
    });
  } else {
    void runDiagnostic();
  }
})();
