document.addEventListener('DOMContentLoaded', function () {
  const container = document.getElementById('wp-booking-subscription-payments-wrap');
  if (!container) return;
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  if (typeof bookingFacilAdminFetch !== 'function') {
    return;
  }
  const loadingEl = document.getElementById('wp-booking-subscription-payments-loading');
  const tableWrap = document.getElementById('wp-booking-subscription-payments-table-wrap');
  const tableBody = document.querySelector('#wp-booking-subscription-payments-table tbody');
  const emptyEl = document.getElementById('wp-booking-subscription-payments-empty');
  const feedbackEl = document.getElementById('wp-booking-subscription-payments-feedback');
  function showFeedback(type, message) {
    if (!feedbackEl) return;
    feedbackEl.className = 'wp-booking-saas-feedback ' + type;
    feedbackEl.textContent = message;
    feedbackEl.style.display = 'block';
    setTimeout(() => {
      feedbackEl.style.display = 'none';
    }, 5000);
  }
  function formatCurrency(amount, currency) {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency || 'ARS'
    }).format(Number(amount));
  }
  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('es-AR');
  }
  function base64ToBlob(base64, contentType) {
    const byteCharacters = atob(base64);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, {
      type: contentType || 'application/pdf'
    });
  }
  function downloadBase64Pdf(filename, base64) {
    const blob = base64ToBlob(base64, 'application/pdf');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  function handleDownload(invoiceId, btn) {
    btn.disabled = true;
    btn.textContent = 'Descargando...';
    bookingFacilAdminFetch('owner/invoices/' + invoiceId + '/download', 'GET', {
      format: 'base64'
    }).then(data => {
      btn.disabled = false;
      btn.textContent = 'Descargar';
      if (data.success && data.base64) {
        downloadBase64Pdf(data.filename || 'factura.pdf', data.base64);
      } else {
        showFeedback('error', data.message || 'Error al descargar la factura.');
      }
    }).catch(err => {
      btn.disabled = false;
      btn.textContent = 'Descargar';
      showFeedback('error', 'Error de red al descargar la factura.');
    });
  }
  function handleResend(invoiceId, btn) {
    if (!confirm('¿Enviar la factura por correo nuevamente?')) return;
    btn.disabled = true;
    btn.textContent = 'Reenviando...';
    bookingFacilAdminFetch('owner/invoices/' + invoiceId + '/resend', 'POST').then(data => {
      btn.disabled = false;
      btn.textContent = 'Reenviar';
      if (data.success) {
        showFeedback('success', 'Factura reenviada correctamente.');
      } else {
        showFeedback('error', data.message || 'Error al reenviar la factura.');
      }
    }).catch(err => {
      btn.disabled = false;
      btn.textContent = 'Reenviar';
      showFeedback('error', 'Error de red al reenviar la factura.');
    });
  }
  function renderPayments(payments) {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    if (!Array.isArray(payments) || payments.length === 0) {
      if (tableWrap) tableWrap.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';
    payments.forEach(p => {
      const tr = document.createElement('tr');
      const inv = p.invoice;
      let invoiceCell = '<span class="wp-booking-invoice-badge pending">Pendiente</span>';
      let actionsCell = '-';
      if (inv) {
        if (inv.status === 'approved') {
          invoiceCell = '<span class="wp-booking-invoice-badge approved">' + inv.type + ' N° ' + inv.number + '</span>';
          actionsCell = `
                        <div class="wp-booking-invoice-actions">
                            <button type="button" data-action="download" data-invoice-id="${inv.id}">Descargar</button>
                            <button type="button" data-action="resend" data-invoice-id="${inv.id}">Reenviar</button>
                        </div>
                    `;
        } else if (inv.status === 'error') {
          invoiceCell = '<span class="wp-booking-invoice-badge error">Error al generar factura</span>';
          actionsCell = `<a href="admin.php?page=booking-support" class="wp-booking-saas-btn-primary" style="font-size:12px; padding: 5px 10px;">Reportar a soporte</a>`;
        }
      } else {
        invoiceCell = '<span class="wp-booking-invoice-badge pending">Factura no generada</span>';
        actionsCell = `<a href="admin.php?page=booking-support" class="wp-booking-saas-btn-primary" style="font-size:12px; padding: 5px 10px;">Reportar a soporte</a>`;
      }
      tr.innerHTML = `
                <td>${formatDate(p.paymentDate)}</td>
                <td>${p.billingCycle === 'annual' ? 'Anual' : 'Mensual'}</td>
                <td>${formatCurrency(p.amount, p.currency)}</td>
                <td>${p.paymentMethod || 'Mercado Pago'}</td>
                <td>${invoiceCell}</td>
                <td>${actionsCell}</td>
            `;
      tableBody.appendChild(tr);
    });
    tableWrap.style.display = 'block';
    tableBody.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', function () {
        const invoiceId = parseInt(this.dataset.invoiceId, 10);
        const action = this.dataset.action;
        if (action === 'download') {
          handleDownload(invoiceId, this);
        } else if (action === 'resend') {
          handleResend(invoiceId, this);
        }
      });
    });
  }
  function loadPayments() {
    bookingFacilAdminFetch('owner/payments', 'GET').then(data => {
      if (loadingEl) loadingEl.style.display = 'none';
      if (data.success && Array.isArray(data.payments)) {
        renderPayments(data.payments);
      } else {
        if (loadingEl) loadingEl.textContent = 'No se pudieron cargar los pagos.';
      }
    }).catch(err => {
      if (loadingEl) loadingEl.textContent = 'Error al cargar los pagos.';
    });
  }
  function handleSyncPayments(btn) {
    if (btn) {
      btn.disabled = true;
      btn.dataset.origText = btn.textContent;
      btn.textContent = 'Sincronizando...';
    }
    showFeedback('notice', 'Consultando pagos en Mercado Pago y enviando a ARCA...');
    bookingFacilAdminFetch('owner/sync-payments', 'POST').then(data => {
      if (btn) {
        btn.disabled = false;
        btn.textContent = btn.dataset.origText || '🔄 Sincronizar Pagos';
      }
      if (data.success) {
        showFeedback('success', data.message || 'Sincronización completada.');
        loadPayments();
      } else {
        showFeedback('error', data.message || 'Error al sincronizar pagos.');
      }
    }).catch(err => {
      if (btn) {
        btn.disabled = false;
        btn.textContent = btn.dataset.origText || '🔄 Sincronizar Pagos';
      }
      showFeedback('error', 'Error de conexión al sincronizar pagos.');
    });
  }
  const headerSyncBtn = document.getElementById('wp-booking-sync-payments-header-btn');
  const emptySyncBtn = document.getElementById('wp-booking-sync-payments-btn');
  if (headerSyncBtn) {
    headerSyncBtn.addEventListener('click', function () {
      handleSyncPayments(this);
    });
  }
  if (emptySyncBtn) {
    emptySyncBtn.addEventListener('click', function () {
      handleSyncPayments(this);
    });
  }
  loadPayments();
});