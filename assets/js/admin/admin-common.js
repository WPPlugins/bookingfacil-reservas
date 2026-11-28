/**
/**
 * Lógica base y utilidades de administración comunes.
 *
 * @package bookingfacil-reservas
 */

function bookingFacilInitCommon() {
  // Inicializar Flatpickr globalmente en inputs de tipo date (excepto los que tienen control dedicado)
  if (typeof flatpickr !== 'undefined') {
    flatpickr("input[type='date']:not(#wp-booking-manual-checkin):not(#wp-booking-manual-checkout)", {
      locale: "es",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      allowInput: true
    });
  }

  // Renderizar barra guía paso a paso (solo dentro de pantallas del plugin) y banner Trial/Vencida
  bookingFacilInitSetupGuideBar();
  bookingFacilRenderSaaSTopBanner();
}

function bookingFacilRenderSaaSTopBanner() {
  if (typeof bookingFacilConfig === 'undefined') return;
  // No duplicar en la pantalla de licencia
  const isLicensePage = window.location.search.includes('page=booking-license');
  if (isLicensePage) return;

  const trial = bookingFacilConfig.trial;
  const isTrial = Boolean(trial && trial.isTrial);
  const status = bookingFacilConfig.subscription_status;
  const isInactive = status === 'inactive';

  if (!isTrial && !isInactive) return;
  if (document.getElementById('wbf-saas-top-banner')) return;

  const saasContainer = document.querySelector('.wp-booking-saas-container');
  if (!saasContainer) return;

  const licenseUrl = bookingFacilConfig.license_url
    || (bookingFacilConfig.admin_urls && bookingFacilConfig.admin_urls.license ? bookingFacilConfig.admin_urls.license + '#wp-booking-saas-change-plan-card' : null)
    || (bookingFacilConfig.site_url ? bookingFacilConfig.site_url.replace(/\/?$/, '/') + 'wp-admin/admin.php?page=booking-license#wp-booking-saas-change-plan-card' : 'admin.php?page=booking-license#wp-booking-saas-change-plan-card');

  const banner = document.createElement('div');
  banner.id = 'wbf-saas-top-banner';
  banner.className = 'wbf-saas-top-banner';

  if (isInactive) {
    banner.style.cssText = 'margin: 0 0 20px 0; padding: 14px 20px; border-radius: 10px; background: #18181b; border: 1px solid rgba(239, 68, 68, 0.45); color: #fecaca; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; font-size: 13.5px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);';
    banner.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px; flex: 1 1 300px;">
        <span style="font-size: 20px;">🚨</span>
        <div>
          <strong style="color: #ffffff;">Suscripción Vencida:</strong> 
          La recepción de nuevas reservas online está pausada temporalmente. Tus unidades, tarifas y reservas siguen guardadas; reactivá tu plan para volver a operar.
        </div>
      </div>
      <a href="${licenseUrl}" style="background: #ef4444; color: #ffffff; font-weight: 700; padding: 8px 18px; border-radius: 8px; text-decoration: none; white-space: nowrap; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
        💳 Reactivar Suscripción →
      </a>
    `;
  } else if (isTrial) {
    const bUsed = typeof trial.bookingsUsed === 'number' ? trial.bookingsUsed : 0;
    const bLim = trial.bookingsLimit !== null && trial.bookingsLimit !== undefined ? trial.bookingsLimit : 5;
    const tUsed = typeof trial.ticketsUsed === 'number' ? trial.ticketsUsed : 0;
    const tLim = trial.ticketsLimit !== null && trial.ticketsLimit !== undefined ? trial.ticketsLimit : 10;
    const isBookingsMaxed = bUsed >= bLim;
    const isTicketsMaxed = tUsed >= tLim;
    const isLimitReached = isBookingsMaxed || isTicketsMaxed;

    banner.style.cssText = `margin: 0 0 20px 0; padding: 14px 20px; border-radius: 10px; background: #18181b; border: 1px solid ${isLimitReached ? 'rgba(245, 158, 11, 0.5)' : 'rgba(0, 180, 185, 0.35)'}; color: #f4f4f5; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; font-size: 13.5px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);`;

    banner.innerHTML = `
      <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
        <span style="font-size: 20px;">🧪</span>
        <span>
          <strong style="color: ${isLimitReached ? '#fbbf24' : '#ffffff'};">Período de Prueba Activo:</strong>
          ${isLimitReached ? 'Alcanzaste el tope de prueba (el buscador de disponibilidad y reservas/entradas públicas están pausados). Activá tu plan para reactivarlos sin límites.' : 'Tenés todas las funciones habilitadas con tope inicial de prueba.'}
        </span>
        <span style="background: rgba(9, 9, 11, 0.75); border: 1px solid rgba(255, 255, 255, 0.12); padding: 4px 12px; border-radius: 999px; font-weight: 700; color: ${isBookingsMaxed ? '#ef4444' : '#38bdf8'}; font-size: 12.5px;">
          📅 ${bUsed} / ${bLim} reservas
        </span>
        <span style="background: rgba(9, 9, 11, 0.75); border: 1px solid rgba(255, 255, 255, 0.12); padding: 4px 12px; border-radius: 999px; font-weight: 700; color: ${isTicketsMaxed ? '#ef4444' : '#fbbf24'}; font-size: 12.5px;">
          🎟️ ${tUsed} / ${tLim} entradas QR
        </span>
      </div>
      <a href="${licenseUrl}" style="background: #00b4b9; color: #09090b; font-weight: 800; padding: 8px 18px; border-radius: 8px; text-decoration: none; white-space: nowrap; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
        💳 Activar plan ilimitado →
      </a>
    `;
  }

  saasContainer.insertBefore(banner, saasContainer.firstChild);
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bookingFacilInitCommon);
} else {
  bookingFacilInitCommon();
}

// Exponer funciones globales seguras en el namespace de window
window.bookingFacilEscapeHtml = function (str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
};
window.bookingFacilFormatDate = function (dateStr) {
  if (!dateStr) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return dateStr;
  const cleanStr = dateStr.substring(0, 10);
  const parts = cleanStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};
window.bookingFacilSetDateValue = function (inputId, val) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input._flatpickr) {
    input._flatpickr.setDate(val);
  } else {
    input.value = val;
  }
};
window.bookingFacilAdminFetch = function (endpoint, method, bodyData) {
  if (typeof bookingFacilConfig === 'undefined') {
    return Promise.reject(new Error('Configuración no definida.'));
  }
  const url = bookingFacilConfig.ajax_url;
  const params = new URLSearchParams();
  params.append('action', 'booking_facil_proxy');
  params.append('_wpnonce', bookingFacilConfig.proxy_nonce);
  params.append('endpoint', endpoint);
  const resolvedMethod = method ? method.toUpperCase() : 'GET';
  params.append('method', resolvedMethod);

  // Si es GET y bodyData es un objeto, agregar sus propiedades a la query string
  if (resolvedMethod === 'GET') {
    const queryParams = bodyData && typeof bodyData === 'object' ? {
      ...bodyData
    } : {};

    // Inyectar configuraciones de housekeeping de forma transparente en consultas a este endpoint
    if (endpoint === 'housekeeping' && bookingFacilConfig.hk_settings) {
      queryParams.auto_dirty_checkin = bookingFacilConfig.hk_settings.auto_dirty_checkin;
      queryParams.auto_dirty_checkout = bookingFacilConfig.hk_settings.auto_dirty_checkout;
      queryParams.auto_dirty_night = bookingFacilConfig.hk_settings.auto_dirty_night;
    }
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== null && value !== undefined) {
        params.append(key, value);
      }
    }
  }
  const fetchOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  if (bodyData && resolvedMethod !== 'GET') {
    fetchOptions.body = JSON.stringify(bodyData);
  }
  return fetch(`${url}?${params.toString()}`, fetchOptions)
    .then(res => res.json())
    .then(data => {
      if (
        resolvedMethod !== 'GET' &&
        endpoint !== 'validate-key' &&
        data &&
        data.success !== false
      ) {
        window.dispatchEvent(
          new CustomEvent('bf:wp-setup-progress-changed', {
            detail: { endpoint: endpoint, method: resolvedMethod },
          })
        );
      }
      return data;
    });
};

/**
 * Barra GPS de puesta en marcha (exclusiva para las pantallas internas del plugin Booking Fácil).
 * Reutiliza el snapshot en sessionStorage y revalida al detectar guardados/cambios.
 */
function bookingFacilInitSetupGuideBar() {
  if (typeof bookingFacilConfig === 'undefined') return;

  const container = document.querySelector('.wp-booking-saas-container');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const currentPage = params.get('page') || '';
  if (currentPage === 'booking-wizard') return;

  const SNAPSHOT_KEY = 'bf_wp_wizard_snapshot_v1';
  const MINIMIZED_KEY = 'bf_wp_guide_bar_minimized';
  const SNAPSHOT_TTL_MS = 5 * 60 * 1000;

  const PAGE_TO_STEP = {
    'booking-license': 'license',
    'booking-config': 'property',
    'booking-services': 'services',
    'booking-units': 'units',
    'booking-rates': 'rates',
    'booking-payments': 'payments',
    'booking-integration': 'integration',
    'booking-events': 'events',
    'booking-camping': 'camping',
  };

  const STEP_META = {
    license: { title: 'Licencia SaaS y Conexión Central', ctaLabel: 'Configurar Licencia', urlKey: 'license', help: 'Ingresá tu Clave API de Booking Fácil para vincular tu sitio.' },
    property: { title: 'Perfil e Información del Complejo', ctaLabel: 'Editar Perfil', urlKey: 'config', help: 'Cargá nombre, ubicación, teléfono/WhatsApp y email de avisos.' },
    services: { title: 'Servicios y Comodidades', ctaLabel: 'Cargar Servicios', urlKey: 'services', help: 'Cargá primero tus servicios (Wi-Fi, pileta, cochera) y guardá la lista antes de crear unidades.' },
    units: { title: 'Unidades Habitacionales', ctaLabel: 'Gestionar Unidades', urlKey: 'units', help: 'Creá tus cabañas, habitaciones o departamentos con su capacidad y servicios.' },
    rates: { title: 'Tarifas y Estadías Mínimas', ctaLabel: 'Ajustar Tarifas', urlKey: 'rates', help: 'Asigná precios por temporada o verificá el precio base de cada unidad.' },
    camping: { title: 'Tarifas y Gestión de Camping', ctaLabel: 'Ir a Camping', urlKey: 'camping', help: 'Configurá tarifas de acampantes/parcelas para empezar a registrar ingresos.' },
    events: { title: 'Eventos y Entradas QR', ctaLabel: 'Gestionar Eventos', urlKey: 'events', help: 'Creá y publicá tu evento con tipos de entrada habilitados.' },
    payments: { title: 'Métodos de Pago y Cobranzas', ctaLabel: 'Configurar Pagos', urlKey: 'payments', help: 'Habilitá Mercado Pago, Transferencia Bancaria o Pago en Destino.' },
    integration: { title: 'Publicación del Buscador en tu Web', ctaLabel: 'Ver Shortcodes', urlKey: 'integration', help: 'Publicá una página con el shortcode para que tus clientes reserven online.' },
  };

  let barEl = null;
  let currentSnapshot = null;
  let recentlyCompleted = null;
  let justCompletedAll = false;
  let isChecking = false;
  let debounceTimer = null;

  function getWizardUrl(tab) {
    const baseUrl = bookingFacilConfig.wizard_url
      || (bookingFacilConfig.admin_urls && bookingFacilConfig.admin_urls.wizard)
      || (bookingFacilConfig.site_url ? bookingFacilConfig.site_url.replace(/\/?$/, '/') + 'wp-admin/admin.php?page=booking-wizard' : 'admin.php?page=booking-wizard');
    return tab ? baseUrl + '&tab=' + encodeURIComponent(tab) : baseUrl;
  }

  function getStepHref(stepId) {
    const meta = STEP_META[stepId];
    if (meta && bookingFacilConfig.admin_urls && bookingFacilConfig.admin_urls[meta.urlKey]) {
      return bookingFacilConfig.admin_urls[meta.urlKey];
    }
    return 'admin.php?page=booking-' + stepId;
  }

  function isMinimized() {
    try {
      return sessionStorage.getItem(MINIMIZED_KEY) === '1';
    } catch {
      return false;
    }
  }

  function setMinimized(val) {
    try {
      if (val) {
        sessionStorage.setItem(MINIMIZED_KEY, '1');
      } else {
        sessionStorage.removeItem(MINIMIZED_KEY);
      }
    } catch {
      // Ignorar errores de sessionStorage
    }
  }

  function readSnapshot() {
    try {
      const raw = sessionStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.steps) || !parsed.updatedAt) return null;
      if (Date.now() - parsed.updatedAt > SNAPSHOT_TTL_MS) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function parseServicesCount(rawServices) {
    let list = rawServices;
    if (typeof list === 'string') {
      try { list = JSON.parse(list); } catch { list = []; }
    }
    if (!Array.isArray(list)) return 0;
    return list.filter(function (item) {
      if (typeof item === 'string') return item.trim().length > 0;
      return item && typeof item.name === 'string' && item.name.trim().length > 0;
    }).length;
  }

  function ensureBarNode() {
    if (barEl && barEl.parentNode) return barEl;
    barEl = document.createElement('div');
    barEl.id = 'wbf-setup-guide-bar';
    const saasBanner = document.getElementById('wbf-saas-top-banner');
    if (saasBanner && saasBanner.nextSibling) {
      container.insertBefore(barEl, saasBanner.nextSibling);
    } else if (saasBanner) {
      container.appendChild(barEl);
    } else {
      container.insertBefore(barEl, container.firstChild);
    }
    return barEl;
  }

  function removeBar() {
    if (barEl && barEl.parentNode) {
      barEl.parentNode.removeChild(barEl);
    }
    barEl = null;
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  function createLink(href, className, text) {
    const a = createEl('a', className, text);
    a.href = href;
    return a;
  }

  function renderProfileIntroBar() {
    const host = ensureBarNode();
    while (host.firstChild) host.removeChild(host.firstChild);

    if (isMinimized()) {
      host.className = 'wbf-guide-bar-min';
      const pill = createEl('div', 'wbf-guide-bar-min__pill');
      pill.appendChild(createEl('span', 'wbf-guide-bar-min__score', '🚀 Asistente pendiente'));
      pill.appendChild(createLink(getWizardUrl('perfil'), 'wbf-guide-bar__btn-primary', 'Configurar →'));
      const expandBtn = createEl('button', 'wbf-guide-bar__btn-secondary', 'Expandir');
      expandBtn.type = 'button';
      expandBtn.addEventListener('click', function () {
        setMinimized(false);
        renderGuide();
      });
      pill.appendChild(expandBtn);
      host.appendChild(pill);
      return;
    }

    host.className = 'wbf-guide-bar';
    const left = createEl('div', 'wbf-guide-bar__left');
    left.appendChild(createEl('span', 'wbf-guide-bar__pill', '🚀 Paso 1 · Asistente'));
    const copy = createEl('div', 'wbf-guide-bar__copy');
    copy.appendChild(createEl('div', 'wbf-guide-bar__title', '¿Empezando con Booking Fácil?'));
    copy.appendChild(createEl('div', 'wbf-guide-bar__desc', 'Elegí tus actividades en el Asistente para activar tu guía paso a paso de puesta en marcha.'));
    left.appendChild(copy);

    const actions = createEl('div', 'wbf-guide-bar__actions');
    actions.appendChild(createLink(getWizardUrl('perfil'), 'wbf-guide-bar__btn-primary', 'Abrir Asistente →'));
    const minBtn = createEl('button', 'wbf-guide-bar__btn-icon', '—');
    minBtn.type = 'button';
    minBtn.title = 'Minimizar guía';
    minBtn.setAttribute('aria-label', 'Minimizar guía');
    minBtn.addEventListener('click', function () {
      setMinimized(true);
      renderGuide();
    });
    actions.appendChild(minBtn);

    host.appendChild(left);
    host.appendChild(actions);
  }

  function renderGuide() {
    const profile = bookingFacilConfig.wizard_profile || {};
    if (!profile.completed_at) {
      renderProfileIntroBar();
      return;
    }

    const snapshot = currentSnapshot || readSnapshot();
    if (!snapshot) {
      return;
    }

    const pendingCount = typeof snapshot.pendingCount === 'number' ? snapshot.pendingCount : 0;
    const score = typeof snapshot.score === 'number' ? snapshot.score : 0;
    if (pendingCount === 0 && !justCompletedAll) {
      removeBar();
      return;
    }

    const host = ensureBarNode();
    while (host.firstChild) host.removeChild(host.firstChild);

    const steps = Array.isArray(snapshot.steps) ? snapshot.steps : [];
    const nextStep = steps.find(function (s) { return !s.completed && !s.blocked; }) || steps.find(function (s) { return !s.completed; }) || null;
    const currentStepId = PAGE_TO_STEP[currentPage] || '';
    const currentStepIdx = currentStepId ? steps.findIndex(function (s) { return s.id === currentStepId; }) : -1;
    const currentStep = currentStepIdx >= 0 ? steps[currentStepIdx] : null;

    // 1. Celebración al 100% recién alcanzado
    if (pendingCount === 0 && justCompletedAll) {
      host.className = 'wbf-guide-bar wbf-guide-bar--celebration';
      const left = createEl('div', 'wbf-guide-bar__left');
      left.appendChild(createEl('span', 'wbf-guide-bar__pill wbf-guide-bar__pill--success', '✓ 100% listo'));
      const copy = createEl('div', 'wbf-guide-bar__copy');
      copy.appendChild(createEl('div', 'wbf-guide-bar__title', '¡Puesta en marcha completa! Tu negocio ya está listo para operar.'));
      copy.appendChild(createEl('div', 'wbf-guide-bar__desc', 'Todos los pasos esenciales están configurados.'));
      left.appendChild(copy);

      const actions = createEl('div', 'wbf-guide-bar__actions');
      actions.appendChild(createLink(getWizardUrl('salud'), 'wbf-guide-bar__btn-primary', 'Ver Asistente →'));
      const closeBtn = createEl('button', 'wbf-guide-bar__btn-icon', '✕');
      closeBtn.type = 'button';
      closeBtn.title = 'Cerrar aviso';
      closeBtn.setAttribute('aria-label', 'Cerrar aviso');
      closeBtn.addEventListener('click', function () {
        justCompletedAll = false;
        removeBar();
      });
      actions.appendChild(closeBtn);

      host.appendChild(left);
      host.appendChild(actions);
      return;
    }

    // 2. Minimizada
    if (isMinimized()) {
      host.className = 'wbf-guide-bar-min';
      const pill = createEl('div', 'wbf-guide-bar-min__pill');
      pill.appendChild(createEl('span', 'wbf-guide-bar-min__score', '🚀 Guía ' + score + '% · ' + pendingCount + (pendingCount === 1 ? ' pendiente' : ' pendientes')));
      if (nextStep) {
        pill.appendChild(createEl('span', 'wbf-guide-bar-min__next', 'Sigue: ' + nextStep.title));
        pill.appendChild(createLink(nextStep.href || getStepHref(nextStep.id), 'wbf-guide-bar__btn-primary', 'Ir →'));
      }
      const expandBtn = createEl('button', 'wbf-guide-bar__btn-secondary', 'Expandir');
      expandBtn.type = 'button';
      expandBtn.addEventListener('click', function () {
        setMinimized(false);
        renderGuide();
      });
      pill.appendChild(expandBtn);
      host.appendChild(pill);
      return;
    }

    // 3. Paso recién completado -> puente directo al siguiente paso
    if (recentlyCompleted && recentlyCompleted.nextStep) {
      const next = recentlyCompleted.nextStep;
      host.className = 'wbf-guide-bar wbf-guide-bar--success';
      const left = createEl('div', 'wbf-guide-bar__left');
      left.appendChild(createEl('span', 'wbf-guide-bar__pill wbf-guide-bar__pill--success', '✓ Paso completado (' + snapshot.completed + '/' + snapshot.total + ')'));
      const copy = createEl('div', 'wbf-guide-bar__copy');
      copy.appendChild(createEl('div', 'wbf-guide-bar__title', '✓ ¡Listo! Completaste ' + recentlyCompleted.title));
      copy.appendChild(createEl('div', 'wbf-guide-bar__desc', 'Siguiente paso sugerido: ' + next.title));
      left.appendChild(copy);

      const actions = createEl('div', 'wbf-guide-bar__actions');
      actions.appendChild(createLink(next.href || getStepHref(next.id), 'wbf-guide-bar__btn-primary', 'Seguir con ' + next.title + ' →'));
      actions.appendChild(createLink(getWizardUrl('salud'), 'wbf-guide-bar__btn-secondary', 'Ver lista'));
      const closeBtn = createEl('button', 'wbf-guide-bar__btn-icon', '✕');
      closeBtn.type = 'button';
      closeBtn.title = 'Cerrar aviso';
      closeBtn.setAttribute('aria-label', 'Cerrar aviso');
      closeBtn.addEventListener('click', function () {
        recentlyCompleted = null;
        renderGuide();
      });
      actions.appendChild(closeBtn);

      host.appendChild(left);
      host.appendChild(actions);
      return;
    }

    // 4. Usuario parado dentro de la pantalla de un paso pendiente (no bloqueado)
    if (currentStep && !currentStep.completed && !currentStep.blocked) {
      const meta = STEP_META[currentStep.id] || {};
      host.className = 'wbf-guide-bar';
      const left = createEl('div', 'wbf-guide-bar__left');
      left.appendChild(createEl('span', 'wbf-guide-bar__pill', 'Paso ' + (currentStepIdx + 1) + ' de ' + snapshot.total + ' · En esta pantalla'));
      const copy = createEl('div', 'wbf-guide-bar__copy');
      copy.appendChild(createEl('div', 'wbf-guide-bar__title', 'Estás configurando: ' + (meta.title || currentStep.title)));
      copy.appendChild(createEl('div', 'wbf-guide-bar__desc', meta.help || currentStep.feedbackText || 'Completá esta sección para avanzar al siguiente paso.'));
      left.appendChild(copy);

      const actions = createEl('div', 'wbf-guide-bar__actions');
      const refreshBtn = createEl('button', 'wbf-guide-bar__btn-secondary', isChecking ? 'Verificando…' : '↻ Verificar');
      refreshBtn.type = 'button';
      refreshBtn.disabled = isChecking;
      refreshBtn.addEventListener('click', function () {
        void checkWizardGuideSnapshot(true);
      });
      actions.appendChild(refreshBtn);
      actions.appendChild(createLink(getWizardUrl('salud'), 'wbf-guide-bar__btn-secondary', 'Ver Asistente'));
      const minBtn = createEl('button', 'wbf-guide-bar__btn-icon', '—');
      minBtn.type = 'button';
      minBtn.title = 'Minimizar guía';
      minBtn.setAttribute('aria-label', 'Minimizar guía');
      minBtn.addEventListener('click', function () {
        setMinimized(true);
        renderGuide();
      });
      actions.appendChild(minBtn);

      host.appendChild(left);
      host.appendChild(actions);
      return;
    }

    // 5. En otra pantalla del plugin mientras faltan pasos
    host.className = 'wbf-guide-bar';
    const left = createEl('div', 'wbf-guide-bar__left');
    left.appendChild(createEl('span', 'wbf-guide-bar__pill', '🚀 ' + snapshot.completed + '/' + snapshot.total + ' · ' + score + '%'));
    const copy = createEl('div', 'wbf-guide-bar__copy');
    copy.appendChild(createEl('div', 'wbf-guide-bar__title', nextStep ? 'Siguiente paso: ' + nextStep.title : 'Avanzá con tu puesta en marcha'));
    const nextMeta = nextStep ? (STEP_META[nextStep.id] || {}) : {};
    copy.appendChild(createEl('div', 'wbf-guide-bar__desc', nextMeta.help || (nextStep && nextStep.feedbackText) || ('Faltan ' + pendingCount + ' pasos para completar la guía.')));
    left.appendChild(copy);

    const actions = createEl('div', 'wbf-guide-bar__actions');
    if (nextStep) {
      actions.appendChild(createLink(nextStep.href || getStepHref(nextStep.id), 'wbf-guide-bar__btn-primary', (nextStep.ctaLabel || nextMeta.ctaLabel || 'Completar ahora') + ' →'));
    }
    actions.appendChild(createLink(getWizardUrl('salud'), 'wbf-guide-bar__btn-secondary', 'Ver pasos'));
    const minBtn = createEl('button', 'wbf-guide-bar__btn-icon', '—');
    minBtn.type = 'button';
    minBtn.title = 'Minimizar guía';
    minBtn.setAttribute('aria-label', 'Minimizar guía');
    minBtn.addEventListener('click', function () {
      setMinimized(true);
      renderGuide();
    });
    actions.appendChild(minBtn);

    host.appendChild(left);
    host.appendChild(actions);
  }

  async function checkWizardGuideSnapshot(detectDelta) {
    if (isChecking) return;
    isChecking = true;
    if (barEl) renderGuide();

    const prevStepsMap = {};
    let prevPending = currentSnapshot ? currentSnapshot.pendingCount : null;
    if (currentSnapshot && Array.isArray(currentSnapshot.steps)) {
      currentSnapshot.steps.forEach(function (s) {
        prevStepsMap[s.id] = Boolean(s.completed);
      });
    }

    try {
      const profile = Object.assign(
        { accommodation: true, events: false, camping: false, completed_at: '' },
        bookingFacilConfig.wizard_profile || {}
      );
      if (!profile.completed_at) return;

      const order = ['license', 'property'];
      if (profile.accommodation) order.push('services', 'units', 'rates');
      if (profile.camping) order.push('camping');
      if (profile.events) order.push('events');
      if (profile.accommodation || profile.events) order.push('payments');
      order.push('integration');

      const form = new FormData();
      form.append('action', 'booking_facil_wizard_check_status');
      form.append('nonce', bookingFacilConfig.wizard_nonce || '');
      const localRes = await fetch(bookingFacilConfig.ajax_url, { method: 'POST', body: form });
      const localJson = await localRes.json();
      const localData = localJson && localJson.success ? localJson.data : null;

      const stateMap = {};
      if (localData && localData.property) {
        const p = localData.property;
        stateMap.property = {
          completed: Boolean(p.name && p.name.trim().length > 1 && p.email && p.email.trim().length > 3 && (p.phone || p.city || p.address)),
          blocked: false,
        };
      } else {
        stateMap.property = { completed: false, blocked: false };
      }

      const needsEventsOnly = profile.events && !profile.accommodation;
      const pages = localData && localData.pages ? localData.pages : {};
      stateMap.integration = {
        completed: needsEventsOnly ? Boolean(pages.hasEventsPage || pages.hasBookingPage) : Boolean(pages.hasBookingPage),
        blocked: false,
      };

      let hasLicense = false;
      if (typeof window.bookingFacilAdminFetch === 'function' && bookingFacilConfig.has_api_key) {
        try {
          const lic = await window.bookingFacilAdminFetch('validate-key', 'POST', {});
          hasLicense = Boolean(lic && (lic.valid === true || lic.status === 'active' || lic.status === 'trial'));
        } catch {
          hasLicense = false;
        }
      }
      stateMap.license = { completed: hasLicense, blocked: false };

      if (!hasLicense) {
        ['services', 'units', 'rates', 'camping', 'events', 'payments'].forEach(function (id) {
          stateMap[id] = { completed: false, blocked: true, blockedLabel: 'Se habilita al activar tu Licencia SaaS' };
        });
      } else {
        let primaryProp = null;
        let unitsList = [];
        if (profile.accommodation || profile.camping) {
          try {
            const propRes = await window.bookingFacilAdminFetch('properties', 'GET', {});
            if (propRes && propRes.success && Array.isArray(propRes.properties) && propRes.properties.length > 0) {
              primaryProp = propRes.properties[0];
              unitsList = Array.isArray(primaryProp.units) ? primaryProp.units : [];
            }
          } catch {
            unitsList = [];
          }
        }

        if (profile.accommodation) {
          const srvCount = Math.max(
            primaryProp ? parseServicesCount(primaryProp.services) : 0,
            localData && typeof localData.servicesCount === 'number' ? localData.servicesCount : 0
          );
          stateMap.services = { completed: srvCount > 0, blocked: false };
          stateMap.units = { completed: unitsList.length > 0, blocked: false };
          if (unitsList.length === 0) {
            stateMap.rates = { completed: false, blocked: true, blockedLabel: 'Se habilita al crear tu primera unidad' };
          } else {
            const today = new Date().toISOString().split('T')[0];
            const readyCount = unitsList.filter(function (u) {
              const bp = parseFloat(u.basePrice || u.base_price || u.price || 0);
              const rates = Array.isArray(u.rates) ? u.rates : [];
              return bp > 0 || rates.some(function (r) {
                const end = r && r.endDate ? String(r.endDate).split('T')[0] : '';
                return r && (end >= today || !end) && parseFloat(r.price || 0) > 0;
              });
            }).length;
            stateMap.rates = { completed: readyCount === unitsList.length, blocked: false };
          }
        }

        if (profile.camping) {
          try {
            const staysRes = await window.bookingFacilAdminFetch('camping/stays', 'GET', { page: 1, limit: 1 });
            const cPrice = primaryProp && primaryProp.settings && primaryProp.settings.camping ? Number(primaryProp.settings.camping.priceAdult || 0) : 0;
            const hasStays = Boolean(staysRes && staysRes.success && Array.isArray(staysRes.stays) && staysRes.stays.length > 0);
            stateMap.camping = { completed: cPrice > 0 || hasStays, blocked: false };
          } catch {
            stateMap.camping = { completed: false, blocked: false };
          }
        }

        if (profile.events) {
          try {
            const evRes = await window.bookingFacilAdminFetch('events', 'GET', { page: 1, limit: 25 });
            const evList = evRes && evRes.success && Array.isArray(evRes.events) ? evRes.events : [];
            stateMap.events = { completed: evList.some(function (e) { return e.status === 'published'; }), blocked: false };
          } catch {
            stateMap.events = { completed: false, blocked: false };
          }
        }

        if (profile.accommodation || profile.events) {
          try {
            const payRes = await window.bookingFacilAdminFetch('owner/payment-settings', 'GET', {});
            const pCfg = payRes?.payment_methods_config || payRes?.methods || {};
            const hasD = pCfg.destino ? Boolean(pCfg.destino.enabled) : Boolean(pCfg.cash && pCfg.cash.enabled);
            const hasT = pCfg.transferencia ? Boolean(pCfg.transferencia.enabled) : Boolean(pCfg.bank_transfer && pCfg.bank_transfer.enabled);
            const hasM = Boolean(payRes?.mp_connected || payRes?.mp_oauth_connected || (pCfg.mercadopago && pCfg.mercadopago.enabled));
            stateMap.payments = { completed: hasD || hasT || hasM, blocked: false };
          } catch {
            stateMap.payments = { completed: false, blocked: false };
          }
        }
      }

      const stepsSummary = order.map(function (id) {
        const meta = STEP_META[id] || {};
        const st = stateMap[id] || { completed: false, blocked: false };
        return {
          id: id,
          title: meta.title || id,
          ctaLabel: meta.ctaLabel || 'Configurar',
          href: getStepHref(id),
          completed: Boolean(st.completed),
          blocked: Boolean(st.blocked),
          blockedLabel: st.blockedLabel || '',
        };
      });

      const completedCount = stepsSummary.filter(function (s) { return s.completed; }).length;
      const pendingCount = stepsSummary.length - completedCount;
      const score = stepsSummary.length > 0 ? Math.round((completedCount / stepsSummary.length) * 100) : 100;

      const nextSnapshot = {
        updatedAt: Date.now(),
        score: score,
        total: stepsSummary.length,
        completed: completedCount,
        pendingCount: pendingCount,
        profile: profile,
        steps: stepsSummary,
      };

      if (detectDelta && Object.keys(prevStepsMap).length > 0) {
        const currentPageStepId = PAGE_TO_STEP[currentPage] || '';
        const newlyDone = stepsSummary.find(function (s) {
          return prevStepsMap[s.id] === false && s.completed && (!currentPageStepId || s.id === currentPageStepId);
        }) || stepsSummary.find(function (s) {
          return prevStepsMap[s.id] === false && s.completed;
        });

        const nextAction = stepsSummary.find(function (s) { return !s.completed && !s.blocked; }) || stepsSummary.find(function (s) { return !s.completed; }) || null;

        if (prevPending !== null && prevPending > 0 && pendingCount === 0) {
          justCompletedAll = true;
          recentlyCompleted = null;
        } else if (newlyDone) {
          recentlyCompleted = { title: newlyDone.title, nextStep: nextAction };
        }
      }

      currentSnapshot = nextSnapshot;
      try {
        sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify(nextSnapshot));
      } catch {
        // Ignorar
      }

      if (typeof bookingFacilConfig.wizard_pending_count !== 'number' || bookingFacilConfig.wizard_pending_count !== pendingCount) {
        bookingFacilConfig.wizard_pending_count = pendingCount;
        const syncForm = new FormData();
        syncForm.append('action', 'booking_facil_wizard_sync_state');
        syncForm.append('nonce', bookingFacilConfig.wizard_nonce || '');
        syncForm.append('pending_count', String(pendingCount));
        void fetch(bookingFacilConfig.ajax_url, { method: 'POST', body: syncForm });
      }
    } finally {
      isChecking = false;
      renderGuide();
    }
  }

  // Inicialización
  const profile = bookingFacilConfig.wizard_profile || {};
  if (!profile.completed_at) {
    renderProfileIntroBar();
    return;
  }

  currentSnapshot = readSnapshot();
  if (currentSnapshot) {
    renderGuide();
  } else {
    const serverPending = bookingFacilConfig.wizard_pending_count;
    const isStepPage = Boolean(PAGE_TO_STEP[currentPage]);
    if (serverPending === null || serverPending === undefined || Number(serverPending) > 0 || isStepPage) {
      void checkWizardGuideSnapshot(false);
    }
  }

  const scheduleRevalidate = function () {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      try { sessionStorage.removeItem(SNAPSHOT_KEY); } catch { /* noop */ }
      void checkWizardGuideSnapshot(true);
    }, 450);
  };

  window.addEventListener('bf:wp-setup-progress-changed', scheduleRevalidate);

  // Escuchar formularios locales de WP que guardan por admin-ajax propio (ej. Servicios / Config / Licencia)
  ['wp-booking-global-services-form', 'wp-booking-config-form', 'wp-booking-license-form'].forEach(function (formId) {
    const f = document.getElementById(formId);
    if (f) {
      f.addEventListener('submit', function () {
        setTimeout(scheduleRevalidate, 900);
      });
    }
  });
}

/**
 * Construye URL oficial de WhatsApp desde plantilla editable (Llegada, En Estadía, Despedida)
 * preservando emojis UTF-8, saltos de línea (%0A) y enlaces.
 */
window.bookingFacilBuildWhatsappUrl = function (phone, mode, vars, overrideTemplates) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone) return null;

  const defaults = {
    arrival: '¡Hola {huesped}! 👋 Te esperamos hoy en {establecimiento}.\nTu unidad asignada es: {unidad}.\n¿A qué hora calculan llegar aproximadamente?',
    staying: '¡Hola {huesped}! 😊 Esperamos que estés disfrutando tu estadía en {establecimiento}.\nSi necesitás cualquier asistencia, estamos a tu disposición.',
    departure: '¡Hola {huesped}! 🙌 Muchas gracias por visitarnos en {establecimiento}.\n¡Esperamos que hayas disfrutado tu estadía y que tengas un excelente regreso! 🚗✨'
  };

  const localTemplates = (window.bookingFacilConfig && window.bookingFacilConfig.whatsapp_templates) || {};
  const source = (overrideTemplates && typeof overrideTemplates === 'object' && overrideTemplates[mode])
    ? overrideTemplates
    : localTemplates;

  const rawTpl = typeof source[mode] === 'string' && source[mode].trim()
    ? source[mode].trim()
    : (defaults[mode] || defaults.departure);

  const info = vars || {};
  const guest = String(info.guestName || 'huésped').trim();
  const property = String(info.propertyName || 'nuestro establecimiento').trim();
  const unit = String(info.unitName || 'tu unidad').trim();

  const text = rawTpl
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\{huesped\}/gi, guest)
    .replace(/\{establecimiento\}/gi, property)
    .replace(/\{unidad\}/gi, unit);

  return 'https://api.whatsapp.com/send?phone=' + cleanPhone + '&text=' + encodeURIComponent(text);
};