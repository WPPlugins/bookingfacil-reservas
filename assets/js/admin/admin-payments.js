/**
 * Gestión de Métodos de Pago y Pasarelas (MercadoPago OAuth).
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  // Vincular utilidades comunes
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
  }

  // Elementos DOM
  const formPayments = document.getElementById('wp-booking-payment-methods-form');
  const feedbackPayments = document.getElementById('wp-booking-payment-feedback');

  // Cargar si estamos en la vista de métodos de pago
  if (document.getElementById('wp-booking-payment-methods-form')) {
    loadPaymentSettings();
  }
  function setupPaymentToggles() {
    const payTransferEnabled = document.getElementById('wp-booking-pay-transfer-enabled');
    const payTransferPanel = document.getElementById('wp-booking-pay-transfer-panel');
    const payTransferTotalEnabled = document.getElementById('wp-booking-pay-transfer-total-enabled');
    const payTransferTotalPanel = document.getElementById('wp-booking-pay-transfer-total-panel');
    const payTransferParcialEnabled = document.getElementById('wp-booking-pay-transfer-parcial-enabled');
    const payTransferParcialPanel = document.getElementById('wp-booking-pay-transfer-parcial-panel');
    const payMpEnabled = document.getElementById('wp-booking-pay-mp-enabled');
    const payMpPanel = document.getElementById('wp-booking-pay-mp-panel');
    const payMpTotalEnabled = document.getElementById('wp-booking-pay-mp-total-enabled');
    const payMpTotalPanel = document.getElementById('wp-booking-pay-mp-total-panel');
    const payMpParcialEnabled = document.getElementById('wp-booking-pay-mp-parcial-enabled');
    const payMpParcialPanel = document.getElementById('wp-booking-pay-mp-parcial-panel');
    if (payTransferEnabled && payTransferPanel) {
      payTransferEnabled.addEventListener('change', function () {
        payTransferPanel.style.display = this.checked ? 'block' : 'none';
      });
    }
    if (payTransferTotalEnabled && payTransferTotalPanel) {
      payTransferTotalEnabled.addEventListener('change', function () {
        payTransferTotalPanel.style.display = this.checked ? 'block' : 'none';
        if (!this.checked && payTransferParcialEnabled && !payTransferParcialEnabled.checked) {
          alert('Debes mantener al menos una modalidad activa en Transferencia Bancaria (Pago Completo o Pago Parcial).');
          this.checked = true;
          payTransferTotalPanel.style.display = 'block';
        }
      });
    }
    if (payTransferParcialEnabled && payTransferParcialPanel) {
      payTransferParcialEnabled.addEventListener('change', function () {
        payTransferParcialPanel.style.display = this.checked ? 'block' : 'none';
        if (!this.checked && payTransferTotalEnabled && !payTransferTotalEnabled.checked) {
          alert('Debes mantener al menos una modalidad activa en Transferencia Bancaria (Pago Completo o Pago Parcial).');
          this.checked = true;
          payTransferParcialPanel.style.display = 'block';
        }
      });
    }
    if (payMpEnabled && payMpPanel) {
      payMpEnabled.addEventListener('change', function () {
        payMpPanel.style.display = this.checked ? 'block' : 'none';
      });
    }
    if (payMpTotalEnabled && payMpTotalPanel) {
      payMpTotalEnabled.addEventListener('change', function () {
        payMpTotalPanel.style.display = this.checked ? 'block' : 'none';
        if (!this.checked && payMpParcialEnabled && !payMpParcialEnabled.checked) {
          alert('Debes mantener al menos una modalidad activa en Mercado Pago (Pago Completo o Pago Parcial).');
          this.checked = true;
          payMpTotalPanel.style.display = 'block';
        }
      });
    }

    // MP-OAuth: Botón Conectar con Mercado Pago
    const mpConnectBtn = document.getElementById('wp-booking-mp-connect-btn');
    if (mpConnectBtn) {
      mpConnectBtn.addEventListener('click', function () {
        mpConnectBtn.disabled = true;
        mpConnectBtn.textContent = 'Redirigiendo...';

        // Usar el proxy para obtener la URL de conexión
        const mpEmail = mpConnectBtn.dataset.mpEmail || mpConnectBtn.dataset.contactEmail || '';
        bookingFacilAdminFetch('mp/oauth/connect', 'GET', {
          mp_email: mpEmail
        }).then(data => {
          if (data.success && data.authUrl) {
            window.location.href = data.authUrl;
          } else {
            alert('No se pudo iniciar la conexión con Mercado Pago: ' + (data.message || 'Error desconocido'));
            mpConnectBtn.disabled = false;
            mpConnectBtn.textContent = '🔗 Conectar con Mercado Pago';
          }
        }).catch(err => {
          alert('Error al conectar con Mercado Pago. Intenta nuevamente.');
          mpConnectBtn.disabled = false;
          mpConnectBtn.textContent = '🔗 Conectar con Mercado Pago';
        });
      });
    }

    // MP-OAuth: Botón Desconectar
    const mpDisconnectBtn = document.getElementById('wp-booking-mp-disconnect-btn');
    if (mpDisconnectBtn) {
      mpDisconnectBtn.addEventListener('click', function () {
        if (!confirm('¿Estás seguro de desconectar tu cuenta de Mercado Pago?')) return;
        mpDisconnectBtn.disabled = true;
        bookingFacilAdminFetch('mp/oauth/disconnect', 'POST', {}).then(data => {
          if (data.success) {
            updateMpOAuthUI(false, null);
            loadPaymentSettings();
          } else {
            alert('Error: ' + (data.message || 'No se pudo desconectar'));
            mpDisconnectBtn.disabled = false;
          }
        }).catch(err => {
          alert('Error al desconectar Mercado Pago.');
          mpDisconnectBtn.disabled = false;
        });
      });
    }

    // MP Manual: Botón Probar conexión
    const mpTestBtn = document.getElementById('wp-booking-mp-test-btn');
    const mpTestFeedback = document.getElementById('wp-booking-mp-test-feedback');
    if (mpTestBtn) {
      mpTestBtn.addEventListener('click', function () {
        const publicKey = document.getElementById('wp-booking-pay-mp-public-key').value.trim();
        const accessToken = document.getElementById('wp-booking-pay-mp-access-token').value.trim();
        if (mpTestFeedback) {
          mpTestFeedback.style.display = 'none';
          mpTestFeedback.className = '';
          mpTestFeedback.textContent = '';
        }
        if (!accessToken) {
          if (mpTestFeedback) {
            mpTestFeedback.style.display = 'block';
            mpTestFeedback.style.background = 'rgba(220, 38, 38, 0.1)';
            mpTestFeedback.style.border = '1px solid rgba(220, 38, 38, 0.3)';
            mpTestFeedback.style.color = '#fca5a5';
            mpTestFeedback.textContent = 'Completá el Access Token antes de probar.';
          }
          return;
        }
        mpTestBtn.disabled = true;
        mpTestBtn.textContent = 'Probando...';
        testMpCredentials(accessToken, publicKey).then(data => {
          mpTestBtn.disabled = false;
          mpTestBtn.textContent = '🔌 Probar conexión';
          if (!mpTestFeedback) return;
          mpTestFeedback.style.display = 'block';
          if (data.success) {
            const account = data.data && data.data.account ? data.data.account : {};
            const accountInfo = [account.nickname, account.first_name, account.last_name, account.email].filter(Boolean).join(' · ') || `Cuenta #${account.id || ''}`;
            mpTestFeedback.style.background = 'rgba(5, 150, 105, 0.1)';
            mpTestFeedback.style.border = '1px solid rgba(5, 150, 105, 0.3)';
            mpTestFeedback.style.color = '#6ee7b7';
            mpTestFeedback.innerHTML = `<strong>✅ Conexión exitosa.</strong><br><span class="wbf-style-5eb41087">${escapeHtml(data.data && data.data.message ? data.data.message : '')} ${escapeHtml(accountInfo)}</span>`;
          } else {
            mpTestFeedback.style.background = 'rgba(220, 38, 38, 0.1)';
            mpTestFeedback.style.border = '1px solid rgba(220, 38, 38, 0.3)';
            mpTestFeedback.style.color = '#fca5a5';
            mpTestFeedback.textContent = '❌ ' + (data.data && data.data.message ? data.data.message : 'No se pudo verificar la conexión.');
          }
        }).catch(err => {
          mpTestBtn.disabled = false;
          mpTestBtn.textContent = '🔌 Probar conexión';
          if (mpTestFeedback) {
            mpTestFeedback.style.display = 'block';
            mpTestFeedback.style.background = 'rgba(220, 38, 38, 0.1)';
            mpTestFeedback.style.border = '1px solid rgba(220, 38, 38, 0.3)';
            mpTestFeedback.style.color = '#fca5a5';
            mpTestFeedback.textContent = 'Error al comunicarse con el servidor: ' + (err && err.message ? err.message : 'Error desconocido');
          }
        });
      });
    }
    if (payMpParcialEnabled && payMpParcialPanel) {
      payMpParcialEnabled.addEventListener('change', function () {
        payMpParcialPanel.style.display = this.checked ? 'block' : 'none';
        if (!this.checked && payMpTotalEnabled && !payMpTotalEnabled.checked) {
          alert('Debes mantener al menos una modalidad activa en Mercado Pago (Pago Completo o Pago Parcial).');
          this.checked = true;
          payMpParcialPanel.style.display = 'block';
        }
      });
    }

    // Validación dinámica en tiempo real de "Pago en Destino"
    const payDestinoEnabled = document.getElementById('wp-booking-pay-destino-enabled');
    if (payDestinoEnabled) {
      payDestinoEnabled.addEventListener('change', function () {
        const isTransferActive = payTransferEnabled && payTransferEnabled.checked;
        const isMpActive = payMpEnabled && payMpEnabled.checked;
        if (!this.checked && !isTransferActive && !isMpActive) {
          alert('Debes mantener al menos un método de pago activo (Transferencia Bancaria o Mercado Pago) antes de poder desactivar Pago en Destino.');
          this.checked = true;
        }
      });
    }
  }
  function updateMpOAuthUI(connected, expiresAt) {
    const disconnectedDiv = document.getElementById('wp-booking-mp-oauth-disconnected');
    const connectedDiv = document.getElementById('wp-booking-mp-oauth-connected');
    const expiresLabel = document.getElementById('wp-booking-mp-oauth-expires');
    const disconnectBtn = document.getElementById('wp-booking-mp-disconnect-btn');
    if (connected) {
      if (disconnectedDiv) disconnectedDiv.style.display = 'none';
      if (connectedDiv) connectedDiv.style.display = 'block';
      if (disconnectBtn) disconnectBtn.style.display = 'inline-block';
      if (expiresLabel && expiresAt) {
        const d = new Date(expiresAt);
        const formatted = d.toLocaleDateString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        });
        expiresLabel.textContent = `Token válido hasta: ${formatted}`;
      }
    } else {
      if (disconnectedDiv) disconnectedDiv.style.display = 'block';
      if (connectedDiv) connectedDiv.style.display = 'none';
      if (disconnectBtn) disconnectBtn.style.display = 'none';
    }
  }
  function updateWpUrlWarning(hasWpUrl, config) {
    const warning = document.getElementById('wp-booking-missing-wpurl-warning');
    if (!warning) return;
    const mpEnabled = !!config.mercadopago?.enabled;
    const transferEnabled = !!config.transferencia?.enabled;
    if (!hasWpUrl && (mpEnabled || transferEnabled)) {
      warning.style.display = 'block';
    } else {
      warning.style.display = 'none';
    }
  }
  function updateMpManualUI(connected, expiresAt) {
    const connectedDiv = document.getElementById('wp-booking-mp-manual-connected');
    const expiresLabel = document.getElementById('wp-booking-mp-manual-expires');
    if (connected) {
      if (connectedDiv) connectedDiv.style.display = 'block';
      if (expiresLabel && expiresAt) {
        const d = new Date(expiresAt);
        const formatted = d.toLocaleDateString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        });
        expiresLabel.textContent = `Token válido hasta: ${formatted}`;
      }
    } else {
      if (connectedDiv) connectedDiv.style.display = 'none';
    }
  }
  function loadPaymentSettings() {
    if (!formPayments) return;
    setupPaymentToggles();
    bookingFacilAdminFetch('owner/payment-settings', 'GET').then(data => {
      if (data.success && data.payment_methods_config) {
        const config = data.payment_methods_config;

        // 1. Pago en Destino
        const payDestino = document.getElementById('wp-booking-pay-destino-enabled');
        if (payDestino) payDestino.checked = config.destino ? !!config.destino.enabled : true;

        // 2. Transferencia
        const payTransfer = document.getElementById('wp-booking-pay-transfer-enabled');
        const payTransferPanel = document.getElementById('wp-booking-pay-transfer-panel');
        if (config.transferencia) {
          if (payTransfer) payTransfer.checked = !!config.transferencia.enabled;
          if (payTransferPanel) payTransferPanel.style.display = config.transferencia.enabled ? 'block' : 'none';
          document.getElementById('wp-booking-pay-transfer-instructions').value = config.transferencia.instructions || '';
          const payTransferTotal = document.getElementById('wp-booking-pay-transfer-total-enabled');
          const payTransferTotalPanel = document.getElementById('wp-booking-pay-transfer-total-panel');
          if (config.transferencia.total) {
            const isTotalEnabled = config.transferencia.total.enabled !== false;
            if (payTransferTotal) payTransferTotal.checked = isTotalEnabled;
            if (payTransferTotalPanel) payTransferTotalPanel.style.display = isTotalEnabled ? 'block' : 'none';
            document.getElementById('wp-booking-pay-transfer-total-discount').value = config.transferencia.total.discount || 0;
            document.getElementById('wp-booking-pay-transfer-total-surcharge').value = config.transferencia.total.surcharge || 0;
          } else {
            if (payTransferTotal) payTransferTotal.checked = true;
            if (payTransferTotalPanel) payTransferTotalPanel.style.display = 'block';
          }
          const payTransferParcial = document.getElementById('wp-booking-pay-transfer-parcial-enabled');
          const payTransferParcialPanel = document.getElementById('wp-booking-pay-transfer-parcial-panel');
          if (config.transferencia.parcial) {
            if (payTransferParcial) payTransferParcial.checked = !!config.transferencia.parcial.enabled;
            if (payTransferParcialPanel) payTransferParcialPanel.style.display = config.transferencia.parcial.enabled ? 'block' : 'none';
            document.getElementById('wp-booking-pay-transfer-parcial-percentage').value = config.transferencia.parcial.percentage || 50;
            document.getElementById('wp-booking-pay-transfer-parcial-discount').value = config.transferencia.parcial.discount || 0;
            document.getElementById('wp-booking-pay-transfer-parcial-surcharge').value = config.transferencia.parcial.surcharge || 0;
          }
        }

        // 3. Mercado Pago
        const payMp = document.getElementById('wp-booking-pay-mp-enabled');
        const payMpPanel = document.getElementById('wp-booking-pay-mp-panel');
        if (config.mercadopago) {
          if (payMp) payMp.checked = !!config.mercadopago.enabled;
          if (payMpPanel) payMpPanel.style.display = config.mercadopago.enabled ? 'block' : 'none';
          document.getElementById('wp-booking-pay-mp-public-key').value = config.mercadopago.publicKey || '';
          const mpTokenInput = document.getElementById('wp-booking-pay-mp-access-token');
          if (mpTokenInput) {
            if (config.mercadopago.accessToken) {
              mpTokenInput.value = config.mercadopago.accessToken;
              mpTokenInput.placeholder = 'Clave guardada. Ingresa una nueva para sobreescribir.';
            } else {
              mpTokenInput.value = '';
              mpTokenInput.placeholder = 'APP_USR-xxxxxx-xxxxxx...';
            }
          }
          updateMpOAuthUI(data.mp_oauth_connected, data.mp_token_expires_at);
          updateMpManualUI(data.mp_connected, data.mp_token_expires_at);
          updateWpUrlWarning(data.has_wp_url, config);
          const payMpTotal = document.getElementById('wp-booking-pay-mp-total-enabled');
          const payMpTotalPanel = document.getElementById('wp-booking-pay-mp-total-panel');
          if (config.mercadopago.total) {
            const isMpTotalEnabled = config.mercadopago.total.enabled !== false;
            if (payMpTotal) payMpTotal.checked = isMpTotalEnabled;
            if (payMpTotalPanel) payMpTotalPanel.style.display = isMpTotalEnabled ? 'block' : 'none';
            document.getElementById('wp-booking-pay-mp-total-discount').value = config.mercadopago.total.discount || 0;
            document.getElementById('wp-booking-pay-mp-total-surcharge').value = config.mercadopago.total.surcharge || 0;
          } else {
            if (payMpTotal) payMpTotal.checked = true;
            if (payMpTotalPanel) payMpTotalPanel.style.display = 'block';
          }
          const payMpParcial = document.getElementById('wp-booking-pay-mp-parcial-enabled');
          const payMpParcialPanel = document.getElementById('wp-booking-pay-mp-parcial-panel');
          if (config.mercadopago.parcial) {
            if (payMpParcial) payMpParcial.checked = !!config.mercadopago.parcial.enabled;
            if (payMpParcialPanel) payMpParcialPanel.style.display = config.mercadopago.parcial.enabled ? 'block' : 'none';
            document.getElementById('wp-booking-pay-mp-parcial-percentage').value = config.mercadopago.parcial.percentage || 50;
            document.getElementById('wp-booking-pay-mp-parcial-discount').value = config.mercadopago.parcial.discount || 0;
            document.getElementById('wp-booking-pay-mp-parcial-surcharge').value = config.mercadopago.parcial.surcharge || 0;
          }
        }
      }
    }).catch(err => {});
  }
  function getPaymentConfig() {
    const destinoEnabled = document.getElementById('wp-booking-pay-destino-enabled').checked;
    const transferEnabled = document.getElementById('wp-booking-pay-transfer-enabled').checked;
    const mpEnabled = document.getElementById('wp-booking-pay-mp-enabled').checked;
    const transferTotalChecked = document.getElementById('wp-booking-pay-transfer-total-enabled') ? document.getElementById('wp-booking-pay-transfer-total-enabled').checked : true;
    const mpTotalChecked = document.getElementById('wp-booking-pay-mp-total-enabled') ? document.getElementById('wp-booking-pay-mp-total-enabled').checked : true;
    return {
      destino: {
        enabled: destinoEnabled
      },
      transferencia: {
        enabled: transferEnabled,
        instructions: document.getElementById('wp-booking-pay-transfer-instructions').value.trim(),
        total: {
          enabled: transferTotalChecked,
          discount: Number(document.getElementById('wp-booking-pay-transfer-total-discount').value) || 0,
          surcharge: Number(document.getElementById('wp-booking-pay-transfer-total-surcharge').value) || 0
        },
        parcial: {
          enabled: document.getElementById('wp-booking-pay-transfer-parcial-enabled').checked,
          percentage: Number(document.getElementById('wp-booking-pay-transfer-parcial-percentage').value) || 50,
          discount: Number(document.getElementById('wp-booking-pay-transfer-parcial-discount').value) || 0,
          surcharge: Number(document.getElementById('wp-booking-pay-transfer-parcial-surcharge').value) || 0
        }
      },
      mercadopago: {
        enabled: mpEnabled,
        publicKey: document.getElementById('wp-booking-pay-mp-public-key').value.trim(),
        accessToken: document.getElementById('wp-booking-pay-mp-access-token').value.trim(),
        total: {
          enabled: mpTotalChecked,
          discount: Number(document.getElementById('wp-booking-pay-mp-total-discount').value) || 0,
          surcharge: Number(document.getElementById('wp-booking-pay-mp-total-surcharge').value) || 0
        },
        parcial: {
          enabled: document.getElementById('wp-booking-pay-mp-parcial-enabled').checked,
          percentage: Number(document.getElementById('wp-booking-pay-mp-parcial-percentage').value) || 50,
          discount: Number(document.getElementById('wp-booking-pay-mp-parcial-discount').value) || 0,
          surcharge: Number(document.getElementById('wp-booking-pay-mp-parcial-surcharge').value) || 0
        }
      }
    };
  }
  function testMpCredentials(accessToken, publicKey) {
    const isMasked = !accessToken || accessToken.includes('...') || /^\*+/.test(accessToken);
    if (isMasked) {
      return bookingFacilAdminFetch('mp/test', 'POST', {});
    }
    const wpConfig = window.bookingFacilConfig || {};
    const ajaxUrl = wpConfig.ajax_url || '/wp-admin/admin-ajax.php';
    const nonce = wpConfig.mp_test_nonce || '';
    const formData = new FormData();
    formData.append('action', 'booking_facil_mp_test_credentials');
    formData.append('public_key', publicKey || '');
    formData.append('access_token', accessToken);
    formData.append('nonce', nonce);
    return fetch(ajaxUrl, {
      method: 'POST',
      body: formData,
      credentials: 'same-origin'
    }).then(res => res.json());
  }
  function savePaymentSettings() {
    const config = getPaymentConfig();
    console.log('[BookingFacil Admin] Configuración de pagos a guardar:', config);
    if (config.transferencia.enabled && !config.transferencia.total.enabled && !config.transferencia.parcial.enabled) {
      alert('Debes habilitar al menos una opción en Transferencia Bancaria: Pago Completo (100%) o Pago Parcial (Seña).');
      return;
    }
    if (config.mercadopago.enabled && !config.mercadopago.total.enabled && !config.mercadopago.parcial.enabled) {
      alert('Debes habilitar al menos una opción en Mercado Pago: Pago Completo (100%) o Pago Parcial (Seña).');
      return;
    }
    if (feedbackPayments) {
      feedbackPayments.className = 'wp-booking-admin-feedback';
      feedbackPayments.style.display = 'block';
      feedbackPayments.innerHTML = 'Guardando configuración de pagos... <span class="wp-booking-admin-spinner"></span>';
    }
    bookingFacilAdminFetch('owner/payment-settings', 'POST', {
      payment_methods_config: config
    }).then(data => {
      console.log('[BookingFacil Admin] Respuesta de guardado:', data);
      if (data.success) {
        if (feedbackPayments) {
          feedbackPayments.className = 'wp-booking-admin-feedback success';
          feedbackPayments.textContent = '¡Métodos de pago actualizados con éxito!';
        }
        setTimeout(() => {
          feedbackPayments.style.display = 'none';
          loadPaymentSettings();
        }, 2000);
      } else {
        if (feedbackPayments) {
          feedbackPayments.className = 'wp-booking-admin-feedback error';
          feedbackPayments.textContent = data.message || 'Error al guardar.';
        }
      }
    }).catch(err => {
      if (feedbackPayments) {
        feedbackPayments.className = 'wp-booking-admin-feedback error';
        feedbackPayments.textContent = 'Error de conexión con el VPS: ' + err.message;
      }
    });
  }
  if (formPayments) {
    formPayments.addEventListener('submit', function (e) {
      e.preventDefault();
      const config = getPaymentConfig();
      if (!config.destino.enabled && !config.transferencia.enabled && !config.mercadopago.enabled) {
        alert('Error: Debes habilitar al menos un método de pago (Pago en Destino, Transferencia Bancaria o Mercado Pago) para recibir reservas.');
        document.getElementById('wp-booking-pay-destino-enabled').checked = true;
        return;
      }
      if (config.mercadopago.enabled && config.mercadopago.accessToken) {
        testMpCredentials(config.mercadopago.accessToken).then(data => {
          if (data.success) {
            savePaymentSettings();
          } else {
            const proceed = confirm('⚠️ Las credenciales de Mercado Pago no parecen válidas.\n\n' + (data.data && data.data.message ? data.data.message : 'No se pudo conectar con Mercado Pago.') + '\n\n¿Guardar igual?');
            if (proceed) {
              savePaymentSettings();
            }
          }
        }).catch(err => {
          const proceed = confirm('⚠️ No se pudo verificar la conexión con Mercado Pago.\n¿Guardar igual?');
          if (proceed) {
            savePaymentSettings();
          }
        });
        return;
      }
      savePaymentSettings();
    });
  }
});