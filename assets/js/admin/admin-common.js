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
  return fetch(`${url}?${params.toString()}`, fetchOptions).then(res => res.json());
};