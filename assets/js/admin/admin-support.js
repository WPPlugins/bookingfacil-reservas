/**
 * Gestión de Tickets de Soporte y Ayuda para Propietarios
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const escapeHtml = window.bookingFacilEscapeHtml || function (text) {
    if (!text) return '';
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  };

  // Elementos DOM
  const supportForm = document.getElementById('wp-booking-support-form');
  const supportFeedback = document.getElementById('wp-booking-support-feedback');
  const supportSubmitBtn = document.getElementById('wp-booking-support-submit');
  const historyContainer = document.getElementById('wp-booking-tickets-history-container');

  // Variables de estado local para los tickets y filtros
  let allTickets = [];
  let currentFilter = 'pending'; // 'pending', 'resolved', 'all'

  // Inicializar cargando los tickets existentes
  loadSupportTickets();

  // Configurar controladores de eventos para las pestañas de filtrado rápido
  const filterBtns = document.querySelectorAll('.wp-booking-filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', function () {
      filterBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentFilter = this.getAttribute('data-filter');
      applyFilterAndRender();
    });
  });

  // Evento Submit de Formulario
  if (supportForm) {
    supportForm.addEventListener('submit', function (e) {
      e.preventDefault();

      // Inputs
      const typeInput = document.getElementById('wp-booking-support-type');
      const subjectInput = document.getElementById('wp-booking-support-subject');
      const messageInput = document.getElementById('wp-booking-support-message');
      const type = typeInput.value;
      const subject = subjectInput.value.trim();
      const message = messageInput.value.trim();
      if (!type || !subject || !message) {
        showFeedback('Todos los campos son obligatorios.', 'error');
        return;
      }

      // Deshabilitar botón de envío y cambiar texto
      const originalBtnHtml = supportSubmitBtn.innerHTML;
      supportSubmitBtn.disabled = true;
      supportSubmitBtn.innerHTML = 'Enviando consulta... <span class="wp-booking-admin-spinner wbf-style-7333d768"></span>';
      hideFeedback();
      const payload = {
        type,
        subject,
        message
      };
      bookingFacilAdminFetch('support/tickets', 'POST', payload).then(data => {
        supportSubmitBtn.disabled = false;
        supportSubmitBtn.innerHTML = originalBtnHtml;
        if (data.success) {
          showFeedback(data.message || 'Tu consulta fue enviada con éxito.', 'success');
          // Resetear campos del formulario
          subjectInput.value = '';
          messageInput.value = '';
          // Recargar el historial
          loadSupportTickets();
        } else {
          showFeedback(data.message || 'Ocurrió un error al enviar tu consulta.', 'error');
        }
      }).catch(err => {
        supportSubmitBtn.disabled = false;
        supportSubmitBtn.innerHTML = originalBtnHtml;
        showFeedback('Error de comunicación con el servidor de soporte. Intentá de nuevo.', 'error');
      });
    });
  }

  // Función para obtener y listar los tickets
  function loadSupportTickets() {
    if (!historyContainer) return;
    historyContainer.innerHTML = `
            <div class="wbf-style-86691b1f">
                Cargando historial de consultas... <span class="wp-booking-admin-spinner wbf-style-7333d768"></span>
            </div>
        `;
    bookingFacilAdminFetch('support/tickets', 'GET').then(data => {
      if (data.success && data.tickets) {
        allTickets = data.tickets || [];
        applyFilterAndRender();
      } else {
        renderEmptyHistory(data.message || 'Error al cargar el historial de soporte.');
      }
    }).catch(err => {
      renderEmptyHistory('Error de comunicación con el servidor central SaaS.');
    });
  }

  // Filtrar localmente en base al filtro seleccionado y renderizar
  function applyFilterAndRender() {
    let filtered = allTickets;
    if (currentFilter === 'pending') {
      filtered = allTickets.filter(t => t.status !== 'resolved');
    } else if (currentFilter === 'resolved') {
      filtered = allTickets.filter(t => t.status === 'resolved');
    }
    renderTicketsList(filtered);
  }

  // Renderizar la lista de tarjetas de tickets
  function renderTicketsList(tickets) {
    if (!historyContainer) return;
    historyContainer.innerHTML = '';
    if (tickets.length === 0) {
      let emptyMsg = 'No tenés consultas o reportes registrados en este sitio.';
      if (currentFilter === 'pending') {
        emptyMsg = 'No tenés consultas pendientes.';
      } else if (currentFilter === 'resolved') {
        emptyMsg = 'No tenés consultas resueltas.';
      }
      historyContainer.innerHTML = `
                <p class="wbf-style-218f8576">
                    ${emptyMsg}
                </p>
            `;
      return;
    }
    const typeLabels = {
      question: 'Consulta',
      error_report: 'Reporte de Error',
      feature_request: 'Mejora / Sugerencia'
    };
    const statusLabels = {
      open: 'Abierto',
      in_progress: 'En Proceso',
      resolved: 'Resuelto'
    };
    tickets.forEach(ticket => {
      const card = document.createElement('div');
      card.className = 'wp-booking-ticket-card';
      // Colapsado por defecto si está Resuelto (resolved)
      if (ticket.status === 'resolved') {
        card.classList.add('collapsed');
      }
      card.style.marginBottom = '15px';
      const createdDate = new Date(ticket.createdAt).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      const typeLabel = typeLabels[ticket.type] || ticket.type;
      const statusLabel = statusLabels[ticket.status] || ticket.status;
      let replyHtml = '';
      if (ticket.reply) {
        const repliedDate = new Date(ticket.repliedAt).toLocaleDateString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        replyHtml = `
                    <div class="wp-booking-ticket-reply-box">
                        <div class="wp-booking-ticket-reply-header">
                            <span>🛡️ Respuesta del Soporte (SaaS)</span>
                            <span class="wbf-style-9ad0e7eb">${repliedDate}</span>
                        </div>
                        <div class="wp-booking-ticket-reply-content">${escapeHtml(ticket.reply)}</div>
                    </div>
                `;
      }
      card.innerHTML = `
                <div class="wp-booking-ticket-header">
                    <h3 class="wp-booking-ticket-subject">
                        <span class="wp-booking-ticket-toggle-icon">▼</span>
                        ${escapeHtml(ticket.subject)}
                    </h3>
                    <span class="wp-booking-ticket-badge wp-booking-ticket-badge-${ticket.status}">${statusLabel}</span>
                </div>
                <div class="wp-booking-ticket-body">
                    <div class="wp-booking-ticket-meta">
                        <span><strong>Tipo:</strong> ${typeLabel}</span>
                        <span>•</span>
                        <span><strong>Fecha:</strong> ${createdDate}</span>
                    </div>
                    <div class="wp-booking-ticket-message">${escapeHtml(ticket.message)}</div>
                    ${replyHtml}
                </div>
            `;

      // Agregar evento de click para el acordeón
      const header = card.querySelector('.wp-booking-ticket-header');
      header.addEventListener('click', function () {
        card.classList.toggle('collapsed');
      });
      historyContainer.appendChild(card);
    });
  }
  function renderEmptyHistory(message) {
    if (!historyContainer) return;
    historyContainer.innerHTML = `
            <p class="wbf-style-190027d6">
                ❌ ${escapeHtml(message)}
            </p>
        `;
  }

  // Control del Panel de Alertas/Feedback
  function showFeedback(message, type) {
    if (!supportFeedback) return;
    supportFeedback.innerHTML = escapeHtml(message);
    supportFeedback.style.display = 'block';
    if (type === 'success') {
      supportFeedback.style.backgroundColor = 'rgba(34, 197, 94, 0.15)';
      supportFeedback.style.color = '#4ade80';
      supportFeedback.style.border = '1px solid rgba(34, 197, 94, 0.3)';
    } else {
      supportFeedback.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
      supportFeedback.style.color = '#f87171';
      supportFeedback.style.border = '1px solid rgba(239, 68, 68, 0.3)';
    }
  }
  function hideFeedback() {
    if (!supportFeedback) return;
    supportFeedback.style.display = 'none';
    supportFeedback.innerHTML = '';
    supportFeedback.className = '';
  }
});