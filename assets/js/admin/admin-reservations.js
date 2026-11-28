/**
 * Gestión de Reservas, Bloqueos, Scheduler, Folios y Pagos Parciales.
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  // Vincular utilidades comunes
  const bookingFacilAdminFetch = window.bookingFacilAdminFetch;
  const bookingFacilFormatDate = window.bookingFacilFormatDate;
  const bookingFacilSetDateValue = window.bookingFacilSetDateValue;
  const escapeHtml = window.bookingFacilEscapeHtml;

  // Elementos DOM
  const toggleListBtn = document.getElementById('wp-booking-toggle-list');
  const toggleCalendarBtn = document.getElementById('wp-booking-toggle-calendar');
  const listView = document.getElementById('wp-booking-reservations-list-view');
  const calendarView = document.getElementById('wp-booking-reservations-calendar-view');
  const searchInput = document.getElementById('wp-booking-search-input');
  const filterStatusSelect = document.getElementById('wp-booking-filter-status-select');
  const filterUnitSelect = document.getElementById('wp-booking-filter-unit-select');
  const filterDateFromInput = document.getElementById('wp-booking-filter-date-from');
  const filterDateToInput = document.getElementById('wp-booking-filter-date-to');
  const viewSelect = document.getElementById('wp-booking-view-select');
  const clearFiltersBtn = document.getElementById('wp-booking-clear-filters-btn');
  const paginationContainer = document.getElementById('wp-booking-reservations-pagination');
  const calPrevBtn = document.getElementById('wp-booking-cal-prev-btn');
  const calNextBtn = document.getElementById('wp-booking-cal-next-btn');
  const calTodayBtn = document.getElementById('wp-booking-cal-today-btn');
  const calZoomBtns = document.querySelectorAll('.wbf-cal-zoom-btn');
  const assignModal = document.getElementById('wp-booking-assign-unit-modal');
  const closeAssignModalBtn = document.getElementById('wp-booking-assign-modal-close');
  const formAssign = document.getElementById('wp-booking-assign-form');
  const feedbackAssign = document.getElementById('wp-booking-assign-feedback');
  const modalBlock = document.getElementById('wp-booking-block-modal');
  const openAddBlockBtn = document.getElementById('wp-booking-add-block-btn');
  const closeBlockBtn = modalBlock ? modalBlock.querySelector('.wp-booking-admin-modal-close') : null;
  const formBlock = document.getElementById('wp-booking-block-form');
  const feedbackBlock = document.getElementById('wp-booking-block-feedback');
  const formAddPayment = document.getElementById('wp-booking-add-payment-form');
  const formAddCharge = document.getElementById('wp-booking-add-charge-form');

  // Modal Reserva Manual Mostrador
  const modalManual = document.getElementById('wp-booking-manual-modal');
  const openAddManualBtn = document.getElementById('wp-booking-add-manual-booking-btn');
  const closeManualBtn = document.getElementById('wp-booking-manual-modal-close');
  const cancelManualBtn = document.getElementById('wp-booking-manual-cancel-btn');
  const formManual = document.getElementById('wp-booking-manual-form');
  const feedbackManual = document.getElementById('wp-booking-manual-feedback');

  const manualGuestSearchInput = document.getElementById('wp-booking-manual-guest-search');
  const manualClearGuestBtn = document.getElementById('wp-booking-manual-clear-guest-btn');
  const manualSearchResults = document.getElementById('wp-booking-manual-search-results');
  const manualGuestIdInput = document.getElementById('wp-booking-manual-guest-id');
  const manualPropertyIdInput = document.getElementById('wp-booking-manual-property-id');
  const manualDocTypeSelect = document.getElementById('wp-booking-manual-doc-type');
  const manualDocNumberInput = document.getElementById('wp-booking-manual-doc-number');
  const manualGuestNameInput = document.getElementById('wp-booking-manual-guest-name');
  const manualGuestEmailInput = document.getElementById('wp-booking-manual-guest-email');
  const manualSendGuestEmailCheck = document.getElementById('wp-booking-manual-send-guest-email');
  const manualGuestPhoneInput = document.getElementById('wp-booking-manual-guest-phone');
  const manualGuestNotesInput = document.getElementById('wp-booking-manual-guest-notes');

  const manualCheckinInput = document.getElementById('wp-booking-manual-checkin');
  const manualCheckoutInput = document.getElementById('wp-booking-manual-checkout');
  const manualAdultsInput = document.getElementById('wp-booking-manual-adults');
  const manualChildrenInput = document.getElementById('wp-booking-manual-children');
  const manualUnitSelect = document.getElementById('wp-booking-manual-unit-id');
  const manualPhysicalUnitSelect = document.getElementById('wp-booking-manual-physical-unit');
  const manualQuantityInput = document.getElementById('wp-booking-manual-quantity');
  const manualServicesWrapper = document.getElementById('wp-booking-manual-services-wrapper');
  const manualServicesList = document.getElementById('wp-booking-manual-services-list');
  const manualQuotePreview = document.getElementById('wp-booking-manual-quote-preview');

  const manualPaymentModeSelect = document.getElementById('wp-booking-manual-payment-mode');
  const manualPaymentDetailsBox = document.getElementById('wp-booking-manual-payment-details-box');
  const manualPayAmountInput = document.getElementById('wp-booking-manual-pay-amount');
  const manualPayMethodSelect = document.getElementById('wp-booking-manual-pay-method');
  const manualPayRefInput = document.getElementById('wp-booking-manual-pay-ref');
  const manualPayNotesInput = document.getElementById('wp-booking-manual-pay-notes');
  const manualSaveBtn = document.getElementById('wp-booking-manual-save-btn');
  const manualPaymentModeHint = document.getElementById('wp-booking-manual-mode-hint');
  const manualPaymentAmountHint = document.getElementById('wp-booking-manual-amount-hint');
  const manualSummaryTotal = document.getElementById('wp-booking-manual-summary-total');
  const manualSummaryPay = document.getElementById('wp-booking-manual-summary-pay');
  const manualSummaryBalance = document.getElementById('wp-booking-manual-summary-balance');
  const manualSummaryBalanceBox = document.getElementById('wp-booking-manual-summary-balance-box');
  const manualZeroWarning = document.getElementById('wp-booking-manual-zero-warning');

  let cachedGuestsList = [];
  let currentManualQuote = null;
  let currentManualForced = false;
  let manualUnitStatus = {};
  const manualUnitCards = document.getElementById('wp-booking-manual-unit-cards');
  let currentManualGrandTotal = 0;
  let manualQuoteDebounce = null;
  let manualGuestSearchDebounce = null;
  let manualCheckinFp = null;
  let manualCheckoutFp = null;

  let allBookings = [];
  let allUnits = [];
  let currentYear = new Date().getFullYear();
  let currentMonth = new Date().getMonth();
  let calWindowMode = 'month'; // '7' | '15' | 'month'
  let calWindowStartDate = null;
  let calResizeDebounce = null;
  const CAL_WINDOW_STORAGE_KEY = 'bf_wp_cal_window_mode';

  function calStartOfDay(d) {
    const dt = new Date(d);
    dt.setHours(0, 0, 0, 0);
    return dt;
  }

  function calAddDays(d, n) {
    const dt = calStartOfDay(d);
    dt.setDate(dt.getDate() + n);
    return dt;
  }

  function calDefaultWindowStart(mode) {
    const today = calStartOfDay(new Date());
    if (mode === '7') return calAddDays(today, -1);
    if (mode === '15') return calAddDays(today, -3);
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }

  function calSyncZoomButtons() {
    calZoomBtns.forEach(btn => {
      const w = btn.getAttribute('data-window');
      btn.classList.toggle('is-active', w === calWindowMode);
    });
  }

  try {
    const savedMode = window.localStorage.getItem(CAL_WINDOW_STORAGE_KEY);
    if (savedMode === '7' || savedMode === '15' || savedMode === 'month') {
      calWindowMode = savedMode;
      if (savedMode !== 'month') {
        calWindowStartDate = calDefaultWindowStart(savedMode);
      }
    }
  } catch (e) {
    // Ignorar errores de almacenamiento
  }
  calSyncZoomButtons();
  let currentKpiFilter = 'all';
  let currentViewFilter = 'important';
  let currentPage = 1;
  const BOOKINGS_PAGE_SIZE = 12;

  // Variable global local del módulo para el folio actual
  let currentFolioData = {
    booking: null,
    payments: [],
    extraCharges: [],
    financials: null
  };
  let lastHousekeepingMap = {};
  const btnExportWhatsApp = document.getElementById('wp-booking-export-whatsapp');
  const btnExportPrint = document.getElementById('wp-booking-export-print');
  if (btnExportWhatsApp) {
    btnExportWhatsApp.addEventListener('click', function () {
      if (!currentFolioData.booking || !currentFolioData.financials) {
        alert('No hay datos de reserva cargados.');
        return;
      }
      sendWhatsAppFolio(currentFolioData.booking, currentFolioData.payments, currentFolioData.extraCharges, currentFolioData.financials);
    });
  }
  if (btnExportPrint) {
    btnExportPrint.addEventListener('click', function () {
      if (!currentFolioData.booking || !currentFolioData.financials) {
        alert('No hay datos de reserva cargados.');
        return;
      }
      printFolioReceipt(currentFolioData.booking, currentFolioData.payments, currentFolioData.extraCharges, currentFolioData.financials);
    });
  }

  // Cargar si estamos en la vista de reservas
  if (document.getElementById('wp-booking-bookings-list')) {
    loadBookings();
  }

  // ==========================================
  // SECCIÓN: RESERVAS, FILTROS Y SCHEDULER
  // ==========================================
  if (toggleListBtn && toggleCalendarBtn && listView && calendarView) {
    toggleListBtn.addEventListener('click', function () {
      toggleListBtn.classList.add('active-view');
      toggleCalendarBtn.classList.remove('active-view');
      toggleListBtn.style.backgroundColor = '#00b4b9';
      toggleListBtn.style.color = '#09090b';
      toggleCalendarBtn.style.backgroundColor = 'transparent';
      toggleCalendarBtn.style.color = '#a1a1aa';
      listView.style.display = 'block';
      calendarView.style.display = 'none';
    });
    toggleCalendarBtn.addEventListener('click', function () {
      toggleCalendarBtn.classList.add('active-view');
      toggleListBtn.classList.remove('active-view');
      toggleCalendarBtn.style.backgroundColor = '#00b4b9';
      toggleCalendarBtn.style.color = '#09090b';
      toggleListBtn.style.backgroundColor = 'transparent';
      toggleListBtn.style.color = '#a1a1aa';
      listView.style.display = 'none';
      calendarView.style.display = 'block';
      renderScheduler();
    });
  }
  const kpiAll = document.getElementById('wp-booking-kpi-all');
  const kpiUnassigned = document.getElementById('wp-booking-kpi-unassigned');
  const kpiPending = document.getElementById('wp-booking-kpi-pending');
  const kpiBlocked = document.getElementById('wp-booking-kpi-blocked');
  const kpiCards = [kpiAll, kpiUnassigned, kpiPending, kpiBlocked];
  function setActiveKpiCard(activeCard, filterName) {
    kpiCards.forEach(card => {
      if (card) card.classList.remove('active-kpi-card');
    });
    if (activeCard) activeCard.classList.add('active-kpi-card');
    currentKpiFilter = filterName;
    filterBookings(true);
  }
  function setViewFilter(viewName) {
    currentViewFilter = viewName;
    currentKpiFilter = 'all';
    if (viewSelect) viewSelect.value = viewName;
    if (filterStatusSelect) filterStatusSelect.value = '';
    setActiveKpiCard(kpiAll, 'all');
  }
  if (kpiAll) kpiAll.addEventListener('click', function () {
    if (filterDateFromInput) filterDateFromInput.value = '';
    if (filterDateToInput) filterDateToInput.value = '';
    if (viewSelect) viewSelect.value = 'important';
    setViewFilter('important');
  });
  if (kpiUnassigned) kpiUnassigned.addEventListener('click', function () {
    if (viewSelect) viewSelect.value = 'all';
    currentViewFilter = 'all';
    if (filterStatusSelect) filterStatusSelect.value = '';
    setActiveKpiCard(kpiUnassigned, 'unassigned');
  });
  if (kpiPending) kpiPending.addEventListener('click', function () {
    if (viewSelect) viewSelect.value = 'all';
    currentViewFilter = 'all';
    if (filterStatusSelect) filterStatusSelect.value = '';
    setActiveKpiCard(kpiPending, 'pending');
  });
  if (kpiBlocked) kpiBlocked.addEventListener('click', function () {
    if (viewSelect) viewSelect.value = 'all';
    currentViewFilter = 'all';
    if (filterStatusSelect) filterStatusSelect.value = 'blocked';
    setActiveKpiCard(kpiBlocked, 'blocked');
  });
  if (viewSelect) viewSelect.addEventListener('change', function () {
    setViewFilter(viewSelect.value);
  });
  if (searchInput) searchInput.addEventListener('input', () => filterBookings(true));
  if (filterStatusSelect) filterStatusSelect.addEventListener('change', () => filterBookings(true));
  if (filterUnitSelect) filterUnitSelect.addEventListener('change', () => filterBookings(true));
  if (filterDateFromInput) filterDateFromInput.addEventListener('change', () => filterBookings(true));
  if (filterDateToInput) filterDateToInput.addEventListener('change', () => filterBookings(true));
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', function () {
      if (searchInput) searchInput.value = '';
      if (filterStatusSelect) filterStatusSelect.value = '';
      if (filterUnitSelect) filterUnitSelect.value = '';
      if (filterDateFromInput) filterDateFromInput.value = '';
      if (filterDateToInput) filterDateToInput.value = '';
      if (viewSelect) viewSelect.value = 'important';
      setViewFilter('important');
    });
  }
  if (calPrevBtn) {
    calPrevBtn.addEventListener('click', function () {
      hideSchedulerPopover();
      if (calWindowMode === 'month') {
        currentMonth--;
        if (currentMonth < 0) {
          currentMonth = 11;
          currentYear--;
        }
      } else {
        const base = calWindowStartDate || calDefaultWindowStart(calWindowMode);
        calWindowStartDate = calAddDays(base, -7);
        currentYear = calWindowStartDate.getFullYear();
        currentMonth = calWindowStartDate.getMonth();
      }
      renderScheduler();
    });
  }
  if (calNextBtn) {
    calNextBtn.addEventListener('click', function () {
      hideSchedulerPopover();
      if (calWindowMode === 'month') {
        currentMonth++;
        if (currentMonth > 11) {
          currentMonth = 0;
          currentYear++;
        }
      } else {
        const base = calWindowStartDate || calDefaultWindowStart(calWindowMode);
        calWindowStartDate = calAddDays(base, 7);
        currentYear = calWindowStartDate.getFullYear();
        currentMonth = calWindowStartDate.getMonth();
      }
      renderScheduler();
    });
  }
  if (calTodayBtn) {
    calTodayBtn.addEventListener('click', function () {
      hideSchedulerPopover();
      const now = new Date();
      currentYear = now.getFullYear();
      currentMonth = now.getMonth();
      if (calWindowMode !== 'month') {
        calWindowStartDate = calDefaultWindowStart(calWindowMode);
      }
      renderScheduler();
    });
  }
  if (calZoomBtns && calZoomBtns.length) {
    calZoomBtns.forEach(btn => {
      btn.addEventListener('click', function () {
        const nextMode = this.getAttribute('data-window');
        if (!nextMode || nextMode === calWindowMode) return;
        hideSchedulerPopover();
        const prevMode = calWindowMode;
        calWindowMode = nextMode;
        calSyncZoomButtons();
        try {
          window.localStorage.setItem(CAL_WINDOW_STORAGE_KEY, calWindowMode);
        } catch (e) {
          // Ignorar errores de almacenamiento
        }
        const now = new Date();
        if (calWindowMode === 'month') {
          if (calWindowStartDate) {
            currentYear = calWindowStartDate.getFullYear();
            currentMonth = calWindowStartDate.getMonth();
          }
        } else {
          if (currentYear === now.getFullYear() && currentMonth === now.getMonth()) {
            calWindowStartDate = calDefaultWindowStart(calWindowMode);
          } else if (prevMode === 'month' || !calWindowStartDate) {
            calWindowStartDate = new Date(currentYear, currentMonth, 1);
          }
        }
        renderScheduler();
      });
    });
  }
  window.addEventListener('resize', function () {
    if (!calendarView || calendarView.style.display === 'none') return;
    if (calResizeDebounce) clearTimeout(calResizeDebounce);
    calResizeDebounce = setTimeout(function () {
      renderScheduler();
    }, 150);
  });
  if (closeAssignModalBtn) {
    closeAssignModalBtn.addEventListener('click', () => {
      if (assignModal) assignModal.style.display = 'none';
    });
  }
  if (assignModal) {
    assignModal.addEventListener('click', e => {
      if (e.target === assignModal) assignModal.style.display = 'none';
    });
  }

  const datesViewBox = document.getElementById('wp-booking-dates-view-box');
  const datesEditBox = document.getElementById('wp-booking-dates-edit-box');
  const toggleDateChangeBtn = document.getElementById('wp-booking-toggle-date-change-btn');
  const cancelDateChangeBtn = document.getElementById('wp-booking-cancel-date-change-btn');
  const applyDateChangeBtn = document.getElementById('wp-booking-apply-date-change-btn');

  function formatStayDateLabel(dateStr) {
    if (!dateStr) return '-';
    const clean = String(dateStr).substring(0, 10);
    if (typeof bookingFacilFormatDate === 'function') {
      return bookingFacilFormatDate(clean);
    }
    return clean;
  }

  function countStayNights(checkin, checkout) {
    try {
      const inDate = new Date(String(checkin).substring(0, 10) + 'T00:00:00');
      const outDate = new Date(String(checkout).substring(0, 10) + 'T00:00:00');
      const nights = Math.round((outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24));
      return nights > 0 ? nights : 0;
    } catch (e) {
      return 0;
    }
  }

  function updateStayDatesLabels(checkin, checkout) {
    const lblIn = document.getElementById('wp-booking-lbl-checkin');
    const lblOut = document.getElementById('wp-booking-lbl-checkout');
    const lblNights = document.getElementById('wp-booking-lbl-nights-count');
    if (lblIn) lblIn.textContent = formatStayDateLabel(checkin);
    if (lblOut) lblOut.textContent = formatStayDateLabel(checkout);
    const nights = countStayNights(checkin, checkout);
    if (lblNights) {
      lblNights.textContent = nights > 0
        ? `${nights} noche${nights !== 1 ? 's' : ''} de estadía`
        : '';
    }
  }

  function hideStayDateEditPanel() {
    if (datesEditBox) {
      datesEditBox.style.display = 'none';
      datesEditBox.classList.add('wp-booking-hidden');
    }
    if (datesViewBox) {
      datesViewBox.style.display = 'block';
      datesViewBox.classList.remove('wp-booking-hidden');
    }
    const changePreview = document.getElementById('wp-booking-change-preview');
    if (changePreview) {
      changePreview.style.display = 'none';
      changePreview.innerHTML = '';
    }
  }

  function showStayDateEditPanel() {
    if (datesViewBox) {
      datesViewBox.style.display = 'none';
      datesViewBox.classList.add('wp-booking-hidden');
    }
    if (datesEditBox) {
      datesEditBox.style.display = 'block';
      datesEditBox.classList.remove('wp-booking-hidden');
    }
    const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
    if (bookingId) simulateBookingChange(bookingId);
  }

  if (toggleDateChangeBtn) {
    toggleDateChangeBtn.addEventListener('click', function (e) {
      e.preventDefault();
      showStayDateEditPanel();
    });
  }
  if (cancelDateChangeBtn) {
    cancelDateChangeBtn.addEventListener('click', function (e) {
      e.preventDefault();
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      const booking = allBookings.find(b => b.id == bookingId);
      if (booking) {
        const cleanCheckin = booking.checkin ? booking.checkin.substring(0, 10) : '';
        const cleanCheckout = booking.checkout ? booking.checkout.substring(0, 10) : '';
        bookingFacilSetDateValue('wp-booking-assign-checkin', cleanCheckin);
        bookingFacilSetDateValue('wp-booking-assign-checkout', cleanCheckout);
        const qtyInput = document.getElementById('wp-booking-assign-qty');
        if (qtyInput) qtyInput.value = booking.quantity || 1;
      }
      hideStayDateEditPanel();
    });
  }
  if (applyDateChangeBtn) {
    applyDateChangeBtn.addEventListener('click', function (e) {
      e.preventDefault();
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      const checkin = document.getElementById('wp-booking-assign-checkin').value;
      const checkout = document.getElementById('wp-booking-assign-checkout').value;
      const qtyInput = document.getElementById('wp-booking-assign-qty');
      const qty = qtyInput ? qtyInput.value : 1;
      if (!bookingId || !checkin || !checkout) return;
      const booking = allBookings.find(b => b.id == bookingId);
      if (!booking) return;
      if (checkin >= checkout) {
        alert('La fecha de check-out debe ser posterior al check-in.');
        return;
      }
      applyDateChangeBtn.disabled = true;
      const originalHtml = applyDateChangeBtn.innerHTML;
      applyDateChangeBtn.innerHTML = 'Aplicando...';
      bookingFacilAdminFetch(`bookings/${bookingId}/dates`, 'PATCH', {
        checkin,
        checkout,
        quantity: Number(qty) || booking.quantity || 1
      }).then(data => {
        applyDateChangeBtn.disabled = false;
        applyDateChangeBtn.innerHTML = originalHtml;
        if (data.success) {
          booking.checkin = checkin;
          booking.checkout = checkout;
          booking.quantity = Number(qty) || 1;
          if (data.booking && data.booking.total_price !== undefined) {
            booking.total_price = data.booking.total_price;
          } else if (data.total_price !== undefined) {
            booking.total_price = data.total_price;
          }
          const qtyLabelEl = document.getElementById('wp-booking-assign-qty-label');
          if (qtyLabelEl) {
            const qNum = Number(booking.quantity || 1);
            qtyLabelEl.innerHTML = qNum > 1
              ? `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:rgba(245,158,11,0.18);color:#fbbf24;border:1px solid rgba(245,158,11,0.35);">${qNum} unidades (Reserva múltiple)</span>`
              : '1 unidad';
          }
          updateStayDatesLabels(checkin, checkout);
          hideStayDateEditPanel();
          loadPhysicalUnitsSelect(booking, checkin, checkout);
          renderBookingsTable();
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback success';
            feedbackAssign.style.display = 'block';
            feedbackAssign.textContent = data.message || 'Estadía y cantidad actualizadas correctamente.';
          }
          bookingFacilAdminFetch(`bookings/${bookingId}/folio`, 'GET').then(folioData => {
            if (folioData.success) {
              updateFolioUI(folioData.financials);
              renderFolioPaymentsTable(folioData.payments);
              renderFolioExtraChargesTable(folioData.extra_charges);
            }
          }).catch(() => { });
        } else {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.style.display = 'block';
            feedbackAssign.textContent = data.message || 'No se pudieron actualizar las fechas.';
          }
        }
      }).catch(err => {
        applyDateChangeBtn.disabled = false;
        applyDateChangeBtn.innerHTML = originalHtml;
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback error';
          feedbackAssign.style.display = 'block';
          feedbackAssign.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }

  // Vincular event listeners del panel interactivo de edición del huésped
  const btnEditGuest = document.getElementById('wp-booking-guest-edit-btn');
  const formEditGuest = document.getElementById('wp-booking-guest-edit-form');
  const btnCancelEditGuest = document.getElementById('wp-booking-guest-edit-cancel');
  const guestViewMode = document.getElementById('wp-booking-guest-view-mode');
  if (btnEditGuest) {
    btnEditGuest.addEventListener('click', () => {
      if (guestViewMode) guestViewMode.style.display = 'none';
      if (formEditGuest) formEditGuest.style.display = 'flex';
    });
  }
  if (btnCancelEditGuest) {
    btnCancelEditGuest.addEventListener('click', () => {
      if (formEditGuest) formEditGuest.style.display = 'none';
      if (guestViewMode) guestViewMode.style.display = 'flex';
    });
  }
  if (formEditGuest) {
    formEditGuest.addEventListener('submit', function (e) {
      e.preventDefault();
      const guestId = document.getElementById('wp-booking-guest-edit-id').value;
      const name = document.getElementById('wp-booking-guest-edit-name').value;
      const email = document.getElementById('wp-booking-guest-edit-email').value;
      const phone = document.getElementById('wp-booking-guest-edit-phone').value;
      const documentType = document.getElementById('wp-booking-guest-edit-doctype').value;
      const documentNumber = document.getElementById('wp-booking-guest-edit-docnumber').value;
      const notes = document.getElementById('wp-booking-guest-edit-notes').value;
      if (!guestId) return;
      const submitBtn = formEditGuest.querySelector('button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) submitBtn.innerHTML = 'Guardando... <span class="wp-booking-admin-spinner"></span>';
      bookingFacilAdminFetch(`guests/${guestId}`, 'PUT', {
        name,
        email,
        phone,
        document_type: documentType,
        document_number: documentNumber,
        notes
      }).then(res => {
        if (submitBtn) submitBtn.innerHTML = originalBtnHtml;
        if (res.success) {
          // Actualizar etiquetas
          document.getElementById('wp-booking-guest-lbl-name').textContent = name;
          document.getElementById('wp-booking-guest-lbl-email').textContent = email;
          document.getElementById('wp-booking-guest-lbl-phone').textContent = phone || 'Sin WhatsApp';
          document.getElementById('wp-booking-guest-lbl-doc').textContent = documentNumber ? `${documentType || 'DNI'}: ${documentNumber}` : 'Sin documento';
          document.getElementById('wp-booking-guest-lbl-notes').textContent = notes || 'Sin notas';

          // Actualizar nombre en la cabecera de detalles
          const assignGuestNameEl = document.getElementById('wp-booking-assign-guest-name');
          if (assignGuestNameEl) assignGuestNameEl.textContent = name;

          // Ocultar formulario
          formEditGuest.style.display = 'none';
          if (guestViewMode) guestViewMode.style.display = 'flex';

          // Recargar reservas del calendario en segundo plano
          loadBookings();
        } else {
          alert('Error al guardar datos del huésped: ' + (res.message || 'Error desconocido'));
        }
      }).catch(err => {
        if (submitBtn) submitBtn.innerHTML = originalBtnHtml;
        alert('Error al guardar cambios del huésped.');
      });
    });
  }

  // === Gestión de Ocupantes / Pasajeros (Ley 18.828) ===
  let cachedBookingOccupants = [];
  let currentBookingPrecheckinToken = null;

  function loadBookingOccupants(bookingId) {
    const tableBody = document.querySelector('#wp-booking-occupants-table tbody');
    const formWrapper = document.getElementById('wp-booking-occupant-form-wrapper');
    const precheckinStatus = document.getElementById('wp-booking-precheckin-status');
    const whatsappBtn = document.getElementById('wp-booking-whatsapp-precheckin-btn');

    if (formWrapper) formWrapper.classList.remove('is-visible');
    if (tableBody) {
      tableBody.innerHTML = '<tr><td colspan="5" class="wp-booking-occupants-loading-cell">Cargando pasajeros... <span class="wp-booking-admin-spinner"></span></td></tr>';
    }

    bookingFacilAdminFetch(`bookings/${bookingId}/guests`, 'GET').then(res => {
      if (!res.success) {
        if (tableBody) tableBody.innerHTML = '<tr><td colspan="5" class="wp-booking-occupants-error-cell">Error al cargar ocupantes.</td></tr>';
        return;
      }

      cachedBookingOccupants = res.guests || [];
      currentBookingPrecheckinToken = res.precheckin_token || null;

      // Actualizar contador de ocupantes registrados vs. reserva
      const booking = allBookings.find(b => b.id == bookingId);
      const counterEl = document.getElementById('wp-booking-occupants-counter');
      if (counterEl && booking) {
        const expectedAdults = Number(booking.adults) || 1;
        const expectedChildren = Number(booking.children) || 0;
        const expectedTotal = expectedAdults + expectedChildren;
        const registeredAdults = cachedBookingOccupants.filter(g => !g.isMinor).length;
        const registeredMinors = cachedBookingOccupants.filter(g => g.isMinor).length;
        const registeredTotal = cachedBookingOccupants.length;

        let counterText = `<span class="wp-booking-occupants-counter-line">Reserva: <strong>${expectedAdults} adulto${expectedAdults !== 1 ? 's' : ''} + ${expectedChildren} menor${expectedChildren !== 1 ? 'es' : ''}</strong>.</span>`;
        counterText += `<span class="wp-booking-occupants-counter-line">Registrados: <strong class="wp-booking-occupants-counter-value">${registeredAdults} adulto${registeredAdults !== 1 ? 's' : ''} + ${registeredMinors} menor${registeredMinors !== 1 ? 'es' : ''}</strong>. `;

        if (registeredTotal < expectedTotal) {
          const missing = expectedTotal - registeredTotal;
          counterText += `<span class="wp-booking-occupants-counter-warning">⚠️ Faltan registrar ${missing}.</span>`;
        } else if (registeredTotal > expectedTotal) {
          const extra = registeredTotal - expectedTotal;
          counterText += `<span class="wp-booking-occupants-counter-ok">✓ Ingresó ${extra} extra (declarados o visita).</span>`;
        } else {
          counterText += `<span class="wp-booking-occupants-counter-ok">✓ Coincide con la reserva.</span>`;
        }

        counterText += '</span>';

        counterEl.innerHTML = counterText;
      }

      if (precheckinStatus) {
        if (res.precheckin_completed_at) {
          const dt = new Date(res.precheckin_completed_at);
          precheckinStatus.innerHTML = `<span class="wp-booking-precheckin-status-completed">✅ Completado online (${dt.toLocaleDateString()})</span>`;
        } else if (res.precheckin_token) {
          precheckinStatus.innerHTML = '<span class="wp-booking-precheckin-status-pending">⏳ Enlace generado (Pendiente)</span>';
        } else {
          precheckinStatus.innerHTML = '<span class="wp-booking-precheckin-status-none">Sin generar</span>';
        }
      }

      if (whatsappBtn) {
        const booking = allBookings.find(b => b.id == bookingId);
        const guestPhone = booking ? (booking.guest_phone || '').replace(/\D/g, '') : '';
        const siteBase = (window.bookingFacilConfig && window.bookingFacilConfig.site_url) ? window.bookingFacilConfig.site_url : window.location.origin + '/';
        const url = currentBookingPrecheckinToken ? `${siteBase}?wbf_precheckin=${currentBookingPrecheckinToken}` : '';
        if (url) {
          const msg = encodeURIComponent(`Hola ${booking?.guest_name || ''}! Para agilizar tu ingreso y cumplir con el registro legal de pasajeros (Ley 18.828), por favor completa los datos de los ocupantes en el siguiente enlace: ${url}`);
          whatsappBtn.href = `https://api.whatsapp.com/send?phone=${guestPhone}&text=${msg}`;
        } else {
          whatsappBtn.href = '#';
        }
      }

      renderOccupantsTable(cachedBookingOccupants, bookingId);
    }).catch(err => {
      if (tableBody) tableBody.innerHTML = '<tr><td colspan="5" class="wp-booking-occupants-error">Error al cargar ocupantes.</td></tr>';
    });
  }

  function renderOccupantsTable(guests, bookingId) {
    const tableBody = document.querySelector('#wp-booking-occupants-table tbody');
    if (!tableBody) return;

    if (!guests || guests.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5" class="wp-booking-occupants-empty-cell">
        <em>No hay acompañantes/ocupantes registrados aún.</em><br>
        <span class="wp-booking-occupants-empty-hint">La Ley 18.828 exige registrar a todos los huéspedes que pernocten. Haga clic en <strong>➕ Agregar Ocupante</strong> o comparta el enlace de Pre-Check-in.</span>
      </td></tr>`;
      return;
    }

    tableBody.innerHTML = guests.map(g => {
      const isTitular = g.isPrimary;
      const minorBadge = g.isMinor ? `<span class="wp-booking-occupant-minor-badge">👶 Menor (${escapeHtml(g.relationship || 'A cargo')})</span>` : `<span class="wp-booking-occupant-major-text">Mayor</span>`;
      const docBadge = `<span class="wp-booking-occupant-doc-text">${escapeHtml(g.documentType || 'DNI')}: <strong>${escapeHtml(g.documentNumber || '-')}</strong></span>`;
      const locationParts = [g.residenceCity, g.residenceProvince, g.nationality || 'Argentina'].filter(Boolean).map(escapeHtml);
      const locationText = locationParts.join(' • ');
      const phoneLine = g.phone ? `<br><small>📞 ${escapeHtml(g.phone)}</small>` : '';
      const vehicleLine = (g.vehicleBrand || g.vehiclePlate) ? `<br><small>🚗 ${escapeHtml(g.vehicleBrand || '')} ${g.vehiclePlate ? '(' + escapeHtml(g.vehiclePlate) + ')' : ''}</small>` : '';

      return `<tr>
        <td>
          <strong>${escapeHtml(g.fullName)}</strong>
          ${isTitular ? '<span class="wp-booking-occupant-titular-badge">Titular</span>' : ''}
          ${phoneLine}
        </td>
        <td>${docBadge}</td>
        <td><span class="wp-booking-occupant-location">${locationText}</span>${vehicleLine}</td>
        <td>${minorBadge}</td>
        <td>
          <button type="button" class="button button-small wp-booking-edit-occ-btn" data-id="${g.id}" title="Editar">✏️</button>
          <button type="button" class="button button-small button-link-delete wp-booking-del-occ-btn" data-id="${g.id}" title="Eliminar">🗑️</button>
        </td>
      </tr>`;
    }).join('');

    tableBody.querySelectorAll('.wp-booking-edit-occ-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const occId = Number(btn.getAttribute('data-id'));
        const occ = cachedBookingOccupants.find(o => o.id === occId);
        if (!occ) return;
        openOccupantForm(occ);
      });
    });

    tableBody.querySelectorAll('.wp-booking-del-occ-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const occId = Number(btn.getAttribute('data-id'));
        if (confirm('¿Desea eliminar a este pasajero de la reserva?')) {
          bookingFacilAdminFetch(`bookings/${bookingId}/guests/${occId}`, 'DELETE').then(res => {
            if (res.success) {
              loadBookingOccupants(bookingId);
            } else {
              alert(res.message || 'Error al eliminar pasajero.');
            }
          });
        }
      });
    });
  }

  function openOccupantForm(occupant) {
    const formWrapper = document.getElementById('wp-booking-occupant-form-wrapper');
    const formTitle = document.getElementById('wp-booking-occupant-form-title');
    const idInput = document.getElementById('wp-booking-occupant-id');
    const nameInput = document.getElementById('wp-booking-occ-name');
    const phoneInput = document.getElementById('wp-booking-occ-phone');
    const docTypeInput = document.getElementById('wp-booking-occ-doctype');
    const docNumInput = document.getElementById('wp-booking-occ-docnum');
    const natInput = document.getElementById('wp-booking-occ-nationality');
    const addrInput = document.getElementById('wp-booking-occ-address');
    const cityInput = document.getElementById('wp-booking-occ-city');
    const provInput = document.getElementById('wp-booking-occ-province');
    const originInput = document.getElementById('wp-booking-occ-origin');
    const destInput = document.getElementById('wp-booking-occ-destination');
    const vBrandInput = document.getElementById('wp-booking-occ-vehicle-brand');
    const vPlateInput = document.getElementById('wp-booking-occ-vehicle-plate');
    const minorInput = document.getElementById('wp-booking-occ-is-minor');
    const relGroup = document.getElementById('wp-booking-occ-relationship-group');
    const relInput = document.getElementById('wp-booking-occ-relationship');
    const notesInput = document.getElementById('wp-booking-occ-notes');

    if (!formWrapper) return;

    if (occupant) {
      if (formTitle) formTitle.textContent = '✏️ Editar Pasajero / Ocupante';
      if (idInput) idInput.value = occupant.id;
      if (nameInput) nameInput.value = occupant.fullName || '';
      if (phoneInput) phoneInput.value = occupant.phone || '';
      if (docTypeInput) docTypeInput.value = occupant.documentType || 'DNI';
      if (docNumInput) docNumInput.value = occupant.documentNumber || '';
      if (natInput) natInput.value = occupant.nationality || 'Argentina';
      if (addrInput) addrInput.value = occupant.residenceAddress || '';
      if (cityInput) cityInput.value = occupant.residenceCity || '';
      if (provInput) provInput.value = occupant.residenceProvince || '';
      if (originInput) originInput.value = occupant.originCity || '';
      if (destInput) destInput.value = occupant.destinationCity || '';
      if (vBrandInput) vBrandInput.value = occupant.vehicleBrand || '';
      if (vPlateInput) vPlateInput.value = occupant.vehiclePlate || '';
      if (minorInput) minorInput.checked = !!occupant.isMinor;
      if (relGroup) relGroup.classList.toggle('is-visible', occupant.isMinor);
      if (relInput) relInput.value = occupant.relationship || '';
      if (notesInput) notesInput.value = occupant.notes || '';
    } else {
      if (formTitle) formTitle.textContent = '➕ Registrar Pasajero / Ocupante';
      if (idInput) idInput.value = '';
      if (nameInput) nameInput.value = '';
      if (phoneInput) phoneInput.value = '';
      if (docTypeInput) docTypeInput.value = 'DNI';
      if (docNumInput) docNumInput.value = '';
      if (natInput) natInput.value = 'Argentina';
      if (addrInput) addrInput.value = '';
      if (cityInput) cityInput.value = '';
      if (provInput) provInput.value = '';
      if (originInput) originInput.value = '';
      if (destInput) destInput.value = '';
      if (vBrandInput) vBrandInput.value = '';
      if (vPlateInput) vPlateInput.value = '';
      if (minorInput) minorInput.checked = false;
      if (relGroup) relGroup.classList.remove('is-visible');
      if (relInput) relInput.value = '';
      if (notesInput) notesInput.value = '';
    }

    formWrapper.classList.add('is-visible');
    if (nameInput) nameInput.focus();
  }

  // Event Listeners de Ocupantes
  const btnAddOccupant = document.getElementById('wp-booking-add-occupant-btn');
  const btnCancelOccupantForm = document.getElementById('wp-booking-occupant-form-cancel');
  const occMinorCheckbox = document.getElementById('wp-booking-occ-is-minor');
  const formOccupant = document.getElementById('wp-booking-occupant-form');
  const btnCopyPrecheckin = document.getElementById('wp-booking-copy-precheckin-btn');

  if (btnAddOccupant) {
    btnAddOccupant.addEventListener('click', () => openOccupantForm(null));
  }
  if (btnCancelOccupantForm) {
    btnCancelOccupantForm.addEventListener('click', () => {
      const formWrapper = document.getElementById('wp-booking-occupant-form-wrapper');
      if (formWrapper) formWrapper.classList.remove('is-visible');
    });
  }
  if (occMinorCheckbox) {
    occMinorCheckbox.addEventListener('change', () => {
      const relGroup = document.getElementById('wp-booking-occ-relationship-group');
      if (relGroup) relGroup.classList.toggle('is-visible', occMinorCheckbox.checked);
    });
  }
  if (btnCopyPrecheckin) {
    btnCopyPrecheckin.addEventListener('click', () => {
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      if (!bookingId) return;

      const ensureTokenAndCopy = (token) => {
        const siteBase = (window.bookingFacilConfig && window.bookingFacilConfig.site_url) ? window.bookingFacilConfig.site_url : window.location.origin + '/';
        const fullUrl = `${siteBase}?wbf_precheckin=${token}`;
        navigator.clipboard.writeText(fullUrl).then(() => {
          const originalText = btnCopyPrecheckin.textContent;
          btnCopyPrecheckin.textContent = '✅ ¡Copiado!';
          setTimeout(() => { btnCopyPrecheckin.textContent = originalText; }, 2000);
        }).catch(() => {
          prompt('Copie el enlace de pre-check-in:', fullUrl);
        });
      };

      if (currentBookingPrecheckinToken) {
        ensureTokenAndCopy(currentBookingPrecheckinToken);
      } else {
        btnCopyPrecheckin.textContent = 'Generando...';
        bookingFacilAdminFetch(`bookings/${bookingId}/precheckin-token`, 'POST').then(res => {
          if (res.success && res.precheckin_token) {
            currentBookingPrecheckinToken = res.precheckin_token;
            ensureTokenAndCopy(res.precheckin_token);
            loadBookingOccupants(bookingId);
          } else {
            alert('Error al generar token de pre-check-in.');
            btnCopyPrecheckin.textContent = '📋 Copiar Enlace';
          }
        });
      }
    });
  }
  if (formOccupant) {
    formOccupant.addEventListener('submit', function (e) {
      e.preventDefault();
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      if (!bookingId) return;

      const occId = document.getElementById('wp-booking-occupant-id').value;
      const isEdit = !!occId;
      const endpoint = isEdit ? `bookings/${bookingId}/guests/${occId}` : `bookings/${bookingId}/guests`;
      const method = isEdit ? 'PUT' : 'POST';

      const payload = {
        fullName: document.getElementById('wp-booking-occ-name').value,
        phone: (document.getElementById('wp-booking-occ-phone') || {}).value || '',
        documentType: document.getElementById('wp-booking-occ-doctype').value,
        documentNumber: document.getElementById('wp-booking-occ-docnum').value,
        nationality: document.getElementById('wp-booking-occ-nationality').value,
        residenceAddress: document.getElementById('wp-booking-occ-address').value,
        residenceCity: (document.getElementById('wp-booking-occ-city') || {}).value || '',
        residenceProvince: (document.getElementById('wp-booking-occ-province') || {}).value || '',
        originCity: document.getElementById('wp-booking-occ-origin').value,
        destinationCity: document.getElementById('wp-booking-occ-destination').value,
        vehicleBrand: (document.getElementById('wp-booking-occ-vehicle-brand') || {}).value || '',
        vehiclePlate: (document.getElementById('wp-booking-occ-vehicle-plate') || {}).value || '',
        isMinor: document.getElementById('wp-booking-occ-is-minor').checked,
        relationship: document.getElementById('wp-booking-occ-relationship').value,
        notes: document.getElementById('wp-booking-occ-notes').value
      };

      const submitBtn = document.getElementById('wp-booking-occupant-form-submit');
      const originalBtnText = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) submitBtn.innerHTML = 'Guardando... <span class="wp-booking-admin-spinner"></span>';

      bookingFacilAdminFetch(endpoint, method, payload).then(res => {
        if (submitBtn) submitBtn.innerHTML = originalBtnText;
        if (res.success) {
          const formWrapper = document.getElementById('wp-booking-occupant-form-wrapper');
          if (formWrapper) formWrapper.classList.remove('is-visible');
          loadBookingOccupants(bookingId);
        } else {
          alert(res.message || 'Error al guardar pasajero.');
        }
      }).catch(err => {
        if (submitBtn) submitBtn.innerHTML = originalBtnText;
        alert('Error de conexión al guardar pasajero.');
      });
    });
  }

  if (formAssign) {
    formAssign.addEventListener('submit', function (e) {
      e.preventDefault();
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      const checkin = document.getElementById('wp-booking-assign-checkin').value;
      const checkout = document.getElementById('wp-booking-assign-checkout').value;
      const qty = document.getElementById('wp-booking-assign-qty').value;
      const assignedUnitName = document.getElementById('wp-booking-assign-physical-unit').value;
      if (!bookingId) return;
      const booking = allBookings.find(b => b.id == bookingId);
      if (!booking) return;
      if (booking.status === 'cancelled') {
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback error';
          feedbackAssign.style.display = 'block';
          feedbackAssign.textContent = 'La reserva está cancelada. No se pueden guardar modificaciones, pero puedes consultar el folio.';
        }
        return;
      }

      // Validar estado de limpieza si se está asignando una unidad física
      if (assignedUnitName) {
        const hkKey = `${booking.accommodation_unit_id}_${assignedUnitName.trim().toLowerCase()}`;
        const hk = lastHousekeepingMap[hkKey];
        if (hk && hk.status !== 'clean') {
          let statusLabel = '';
          switch (hk.status) {
            case 'dirty':
              statusLabel = 'Sucia';
              break;
            case 'cleaning':
              statusLabel = 'En Limpieza';
              break;
            case 'maintenance':
              statusLabel = 'En Mantenimiento';
              break;
          }
          if (!confirm(`⚠️ Advertencia: La unidad "${assignedUnitName}" se encuentra en estado "${statusLabel}".\n¿Estás seguro de asignarla al huésped?`)) {
            return; // Cancelar el submit si el usuario no confirma
          }
        }
      }
      const datesChanged = false;
      if (feedbackAssign) {
        feedbackAssign.className = 'wp-booking-admin-feedback';
        feedbackAssign.style.display = 'block';
        feedbackAssign.innerHTML = 'Guardando cambios... <span class="wp-booking-admin-spinner"></span>';
      }
      const saveStatusAndUnit = () => {
        if (!assignedUnitName) {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback success';
            feedbackAssign.textContent = '¡Estadía guardada con éxito!';
          }
          setTimeout(() => {
            assignModal.style.display = 'none';
            loadBookings();
          }, 1000);
          return Promise.resolve();
        }
        return bookingFacilAdminFetch(`bookings/${bookingId}/status`, 'PATCH', {
          status: 'confirmed',
          assigned_unit_name: assignedUnitName
        }).then(data => {
          if (data.success) {
            if (feedbackAssign) {
              feedbackAssign.className = 'wp-booking-admin-feedback success';
              feedbackAssign.textContent = '¡Estadía y asignación guardadas con éxito!';
            }
            setTimeout(() => {
              assignModal.style.display = 'none';
              loadBookings();
            }, 1000);
          } else {
            if (feedbackAssign) {
              feedbackAssign.className = 'wp-booking-admin-feedback error';
              feedbackAssign.textContent = data.message || 'Error al guardar asignación física.';
            }
          }
        });
      };
      if (datesChanged) {
        bookingFacilAdminFetch(`bookings/${bookingId}/dates`, 'PATCH', {
          checkin,
          checkout,
          quantity: parseInt(qty)
        }).then(data => {
          if (data.success) {
            return saveStatusAndUnit();
          } else {
            if (feedbackAssign) {
              feedbackAssign.className = 'wp-booking-admin-feedback error';
              feedbackAssign.textContent = data.message || 'Error al guardar cambios de estadía.';
            }
          }
        }).catch(err => {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = 'Error de conexión: ' + err.message;
          }
        });
      } else {
        if (!assignedUnitName) {
          alert('Selecciona una unidad física para asignar.');
          if (feedbackAssign) feedbackAssign.style.display = 'none';
          return;
        }
        saveStatusAndUnit().catch(err => {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = 'Error de conexión: ' + err.message;
          }
        });
      }
    });
  }
  const cancelBookingBtn = document.getElementById('wp-booking-cancel-booking-btn');
  if (cancelBookingBtn) {
    cancelBookingBtn.addEventListener('click', function () {
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      if (!bookingId) return;
      if (confirm('¿Estás seguro de que deseas cancelar esta reserva? Esta acción no se puede deshacer.')) {
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback';
          feedbackAssign.style.display = 'block';
          feedbackAssign.innerHTML = 'Cancelando reserva... <span class="wp-booking-admin-spinner"></span>';
        }
        bookingFacilAdminFetch(`bookings/${bookingId}/status`, 'PATCH', {
          status: 'cancelled'
        }).then(data => {
          if (data.success) {
            if (feedbackAssign) {
              feedbackAssign.className = 'wp-booking-admin-feedback success';
              feedbackAssign.textContent = '¡Reserva cancelada correctamente!';
            }
            setTimeout(() => {
              if (assignModal) assignModal.style.display = 'none';
              loadBookings();
            }, 1000);
          } else {
            if (feedbackAssign) {
              feedbackAssign.className = 'wp-booking-admin-feedback error';
              feedbackAssign.textContent = data.message || 'Error al cancelar la reserva.';
            }
          }
        }).catch(err => {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = 'Error de conexión: ' + err.message;
          }
        });
      }
    });
  }
  if (formAddPayment) {
    formAddPayment.addEventListener('submit', function (e) {
      e.preventDefault();
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      const amount = document.getElementById('wp-booking-payment-amount').value;
      const method = document.getElementById('wp-booking-payment-method').value;
      const ref = document.getElementById('wp-booking-payment-ref').value;
      const notes = document.getElementById('wp-booking-payment-notes').value;
      if (!bookingId || !amount) return;
      if (feedbackAssign) {
        feedbackAssign.className = 'wp-booking-admin-feedback';
        feedbackAssign.style.display = 'block';
        feedbackAssign.innerHTML = 'Registrando pago... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch(`bookings/${bookingId}/payments`, 'POST', {
        amount: parseFloat(amount),
        payment_method: method,
        payment_date: new Date().toISOString().split('T')[0],
        reference_number: ref || '',
        notes: notes || ''
      }).then(data => {
        if (data.success) {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback success';
            feedbackAssign.textContent = '¡Pago registrado con éxito!';
          }
          formAddPayment.reset();
          refreshFolioInfo(bookingId);
          loadBookings();
        } else {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = data.message || 'Error al registrar el pago.';
          }
        }
      }).catch(err => {
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback error';
          feedbackAssign.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }
  if (formAddCharge) {
    formAddCharge.addEventListener('submit', function (e) {
      e.preventDefault();
      const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
      const concept = document.getElementById('wp-booking-charge-concept').value;
      const price = document.getElementById('wp-booking-charge-price').value;
      const qty = document.getElementById('wp-booking-charge-qty').value;
      if (!bookingId || !concept || !price) return;
      if (feedbackAssign) {
        feedbackAssign.className = 'wp-booking-admin-feedback';
        feedbackAssign.style.display = 'block';
        feedbackAssign.innerHTML = 'Registrando consumo... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch(`bookings/${bookingId}/extra-charges`, 'POST', {
        concept: concept.trim(),
        price: parseFloat(price),
        quantity: parseInt(qty || 1)
      }).then(data => {
        if (data.success) {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback success';
            feedbackAssign.textContent = '¡Consumo registrado con éxito!';
          }
          formAddCharge.reset();
          document.getElementById('wp-booking-charge-qty').value = '1';
          refreshFolioInfo(bookingId);
          loadBookings();
        } else {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = data.message || 'Error al registrar el consumo.';
          }
        }
      }).catch(err => {
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback error';
          feedbackAssign.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }
  function refreshFolioInfo(bookingId) {
    bookingFacilAdminFetch(`bookings/${bookingId}/folio`, 'GET').then(data => {
      if (data.success) {
        renderFolioPaymentsTable(data.payments);
        renderFolioExtraChargesTable(data.extra_charges);
        updateFolioUI(data.financials);

        // Actualizar la variable local del folio
        currentFolioData.payments = data.payments || [];
        currentFolioData.extraCharges = data.extra_charges || [];
        currentFolioData.financials = data.financials;
        const booking = allBookings.find(b => b.id == bookingId);
        if (booking) {
          booking.total_paid = data.financials.total_paid;
          booking.total_extra_charges = data.financials.total_extra_charges;
          booking.total_price_general = data.financials.total_price_general;
          booking.balance = data.financials.balance;
          booking.status = data.financials.status;
          currentFolioData.booking = booking;
        }
      }
    }).catch(err => { });
  }
  function updateFolioUI(financials) {
    const subtotal = financials.total_price || 0;
    const extras = financials.total_extra_charges || 0;
    const total = financials.total_price_general || 0;
    const paid = financials.total_paid || 0;
    const balance = financials.balance || 0;
    const subtotalEl = document.getElementById('wp-booking-folio-subtotal');
    const extrasEl = document.getElementById('wp-booking-folio-extras');
    const totalEl = document.getElementById('wp-booking-folio-total');
    const paidEl = document.getElementById('wp-booking-folio-paid');
    const balanceEl = document.getElementById('wp-booking-folio-balance');
    const localeOptions = {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    };
    if (subtotalEl) subtotalEl.textContent = '$' + Number(subtotal).toLocaleString('es-AR', localeOptions);
    if (extrasEl) extrasEl.textContent = '$' + Number(extras).toLocaleString('es-AR', localeOptions);
    if (totalEl) totalEl.textContent = '$' + Number(total).toLocaleString('es-AR', localeOptions);
    if (paidEl) paidEl.textContent = '$' + Number(paid).toLocaleString('es-AR', localeOptions);
    if (balanceEl) balanceEl.textContent = '$' + Number(balance).toLocaleString('es-AR', localeOptions);
    const balanceCard = document.getElementById('wp-booking-folio-balance-card');
    const balanceTitle = document.getElementById('wp-booking-folio-balance-title');
    if (balanceCard && balanceTitle) {
      if (balance <= 0) {
        balanceCard.style.background = '#edfaef';
        balanceCard.style.borderColor = '#46b450';
        balanceCard.style.color = '#257a2d';
        balanceTitle.textContent = 'Reserva Saldada';
      } else {
        balanceCard.style.background = '#fcf0f1';
        balanceCard.style.borderColor = '#dc3232';
        balanceCard.style.color = '#a00';
        balanceTitle.textContent = 'Saldo Pendiente';
      }
    }
    const inputAmount = document.getElementById('wp-booking-payment-amount');
    if (inputAmount) {
      inputAmount.value = balance > 0 ? balance.toFixed(2) : '';
      inputAmount.max = balance > 0 ? balance.toFixed(2) : '';
    }
  }
  function renderFolioPaymentsTable(payments) {
    const tableBody = document.querySelector('#wp-booking-folio-payments-table tbody');
    if (!tableBody) return;
    const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
    if (!payments || payments.length === 0) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="wbf-style-c98256b7">No hay pagos registrados.</td>
                </tr>
            `;
      return;
    }
    tableBody.innerHTML = '';
    payments.forEach(p => {
      const tr = document.createElement('tr');
      const methodLabels = {
        efectivo: '💵 Efectivo',
        transferencia: '🏦 Transferencia',
        tarjeta: '💳 Tarjeta',
        mercadopago: '🔵 MercadoPago'
      };
      const methodLabel = methodLabels[p.payment_method] || p.payment_method;
      const refNotes = [p.reference_number, p.notes].filter(Boolean).join(' - ') || '-';
      const dateFormatted = bookingFacilFormatDate(p.payment_date);
      tr.innerHTML = `
                <td class="wbf-style-b106dc46">${dateFormatted}</td>
                <td class="wbf-style-b106dc46">${methodLabel}</td>
                <td class="wbf-style-bb4da12a">${refNotes}</td>
                <td class="wbf-style-2f7c4fb5">$${Number(p.amount).toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}</td>
                <td class="wp-booking-payment-action-cell wbf-style-b7bea1f9"></td>
            `;
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.innerHTML = '🗑️';
      deleteBtn.title = 'Eliminar registro de pago';
      deleteBtn.style.background = 'transparent';
      deleteBtn.style.border = 'none';
      deleteBtn.style.cursor = 'pointer';
      deleteBtn.style.color = '#dc3232';
      deleteBtn.style.padding = '0 5px';
      deleteBtn.style.fontSize = '12px';
      deleteBtn.addEventListener('click', function (e) {
        e.preventDefault();
        handleDeletePayment(bookingId, p.id, p.amount);
      });
      tr.querySelector('.wp-booking-payment-action-cell').appendChild(deleteBtn);
      tableBody.appendChild(tr);
    });
  }
  function handleDeletePayment(bookingId, paymentId, amount) {
    if (!bookingId || !paymentId) return;
    if (confirm(`¿Estás seguro de que deseas eliminar este cobro de $${Number(amount).toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}? El balance y la cuenta corriente se actualizarán inmediatamente.`)) {
      if (feedbackAssign) {
        feedbackAssign.className = 'wp-booking-admin-feedback';
        feedbackAssign.style.display = 'block';
        feedbackAssign.innerHTML = 'Eliminando cobro... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch(`bookings/${bookingId}/payments/${paymentId}`, 'DELETE').then(data => {
        if (data.success) {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback success';
            feedbackAssign.textContent = '¡Cobro eliminado correctamente!';
          }
          refreshFolioInfo(bookingId);
          loadBookings();
        } else {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = data.message || 'Error al eliminar el cobro.';
          }
        }
      }).catch(err => {
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback error';
          feedbackAssign.textContent = 'Error de conexión: ' + err.message;
        }
      });
    }
  }
  function renderFolioExtraChargesTable(charges) {
    const tableBody = document.querySelector('#wp-booking-folio-charges-table tbody');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    if (!charges || charges.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" class="wbf-style-2bca2cea">No hay consumos extras registrados para esta reserva.</td></tr>';
      return;
    }
    const bookingId = document.getElementById('wp-booking-assign-booking-id').value;
    charges.forEach(c => {
      const tr = document.createElement('tr');
      const dateFormatted = bookingFacilFormatDate(c.date_added);
      const priceFormatted = '$' + Number(c.price).toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      const amountFormatted = '$' + Number(c.amount).toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      tr.innerHTML = `
                <td class="wbf-style-3eaa423f">${dateFormatted}</td>
                <td class="wbf-style-c6942dfc">${escapeHtml(c.concept)}</td>
                <td class="wbf-style-8d0115e6">${priceFormatted}</td>
                <td class="wbf-style-99c9503c">${c.quantity}</td>
                <td class="wbf-style-75aadf4a">${amountFormatted}</td>
                <td class="wp-booking-charge-action-cell wbf-style-411294bb"></td>
            `;

      // Botón de eliminar
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'button button-link';
      deleteBtn.style.color = '#dc3232';
      deleteBtn.style.textDecoration = 'none';
      deleteBtn.style.padding = '0';
      deleteBtn.style.minHeight = '0';
      deleteBtn.style.lineHeight = '1';
      deleteBtn.innerHTML = '❌';
      deleteBtn.title = 'Eliminar consumo';
      deleteBtn.addEventListener('click', function () {
        handleDeleteExtraCharge(bookingId, c.id);
      });
      tr.querySelector('.wp-booking-charge-action-cell').appendChild(deleteBtn);
      tableBody.appendChild(tr);
    });
  }
  function handleDeleteExtraCharge(bookingId, chargeId) {
    if (!bookingId || !chargeId) return;
    if (confirm('¿Está seguro de que desea eliminar este consumo extra del folio? El balance se recalculará.')) {
      if (feedbackAssign) {
        feedbackAssign.className = 'wp-booking-admin-feedback';
        feedbackAssign.style.display = 'block';
        feedbackAssign.innerHTML = 'Eliminando consumo... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch(`bookings/${bookingId}/extra-charges/${chargeId}`, 'DELETE').then(data => {
        if (data.success) {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback success';
            feedbackAssign.textContent = '¡Consumo eliminado con éxito!';
          }
          refreshFolioInfo(bookingId);
          loadBookings();
        } else {
          if (feedbackAssign) {
            feedbackAssign.className = 'wp-booking-admin-feedback error';
            feedbackAssign.textContent = data.message || 'Error al eliminar el consumo.';
          }
        }
      }).catch(err => {
        if (feedbackAssign) {
          feedbackAssign.className = 'wp-booking-admin-feedback error';
          feedbackAssign.textContent = 'Error de conexión: ' + err.message;
        }
      });
    }
  }
  function updateBlockQuantityLimits() {
    const selectPropBlock = document.getElementById('wp-booking-block-property-id');
    const qtyInput = document.getElementById('wp-booking-block-quantity');
    const qtyHelp = document.getElementById('wp-booking-block-quantity-help');
    if (!selectPropBlock || !qtyInput || !qtyHelp || !allUnits || allUnits.length === 0) return;
    const selectedUnitId = selectPropBlock.value;
    const unit = allUnits.find(u => u.id == selectedUnitId);
    if (unit) {
      qtyInput.max = unit.inventory || 1;
      qtyHelp.textContent = `Inventario total disponible: ${unit.inventory || 1} unidad(es).`;
      if (Number(qtyInput.value) > Number(qtyInput.max) || !qtyInput.value) {
        qtyInput.value = qtyInput.max;
      }
    }
  }
  const selectPropBlockElement = document.getElementById('wp-booking-block-property-id');
  if (selectPropBlockElement) {
    selectPropBlockElement.addEventListener('change', updateBlockQuantityLimits);
  }
  function loadBookings() {
    const container = document.getElementById('wp-booking-bookings-list');
    const selectPropBlock = document.getElementById('wp-booking-block-property-id');
    if (!container) return;
    container.innerHTML = '<tr><td colspan="7">Cargando historial de reservas... <span class="wp-booking-admin-spinner"></span></td></tr>';
    bookingFacilAdminFetch('properties', 'GET').then(data => {
      if (data.success && data.properties.length > 0) {
        const property = data.properties[0];
        allUnits = property.units || [];
        if (selectPropBlock) {
          selectPropBlock.innerHTML = '';
          allUnits.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            selectPropBlock.appendChild(opt);
          });
        }
        if (filterUnitSelect) {
          const currentVal = filterUnitSelect.value;
          filterUnitSelect.innerHTML = '<option value="">Todas las Unidades</option>';
          allUnits.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            filterUnitSelect.appendChild(opt);
          });
          filterUnitSelect.value = currentVal;
        }
        updateBlockQuantityLimits();
      }
      return bookingFacilAdminFetch('bookings', 'GET');
    }).then(data => {
      if (data.success) {
        allBookings = data.bookings || [];
        const maintenanceBlocks = allBookings.filter(b => b.status === 'blocked' && b.guest_email === 'mantenimiento@housekeeping.local');
        if (maintenanceBlocks.length === 0) { }
        updateKpis();
        filterBookings();
      } else {
        container.innerHTML = `<tr><td colspan="7" class="wbf-style-6af87cde">Error: ${data.message}</td></tr>`;
      }
    }).catch(err => {
      container.innerHTML = `<tr><td colspan="7" class="wbf-style-6af87cde">Error de conexión con el VPS: ${err.message}</td></tr>`;
    });
  }
  function updateKpis() {
    const allCount = allBookings.filter(b => b.status !== 'cancelled').length;
    const unassignedCount = allBookings.filter(b => (b.status === 'confirmed' || b.status === 'pending_payment') && !b.assigned_unit_name).length;
    const pendingCount = allBookings.filter(b => b.status !== 'cancelled' && b.status !== 'blocked' && (b.status === 'pending_payment' || Number(b.balance) > 0)).length;
    const blockedCount = allBookings.filter(b => b.status === 'blocked').length;
    const allCountEl = document.getElementById('wp-booking-kpi-all-count');
    const unassignedCountEl = document.getElementById('wp-booking-kpi-unassigned-count');
    const pendingCountEl = document.getElementById('wp-booking-kpi-pending-count');
    const blockedCountEl = document.getElementById('wp-booking-kpi-blocked-count');
    if (allCountEl) allCountEl.textContent = allCount;
    if (unassignedCountEl) unassignedCountEl.textContent = unassignedCount;
    if (pendingCountEl) pendingCountEl.textContent = pendingCount;
    if (blockedCountEl) blockedCountEl.textContent = blockedCount;
  }
  function getFilteredBookings() {
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const statusFilter = filterStatusSelect ? filterStatusSelect.value : '';
    const unitFilter = filterUnitSelect ? filterUnitSelect.value : '';
    const dateFrom = filterDateFromInput ? filterDateFromInput.value : '';
    const dateTo = filterDateToInput ? filterDateToInput.value : '';
    const hasExplicitBypass = Boolean(query) || Boolean(dateFrom) || Boolean(dateTo) || statusFilter === 'cancelled' || statusFilter === 'blocked' || currentKpiFilter === 'blocked';

    const filtered = allBookings.filter(b => {
      const matchesQuery = !query || (
        (b.guest_name && b.guest_name.toLowerCase().includes(query)) ||
        (b.guest_email && b.guest_email.toLowerCase().includes(query)) ||
        (b.guest_phone && b.guest_phone.toLowerCase().includes(query)) ||
        (b.id && b.id.toString().includes(query))
      );

      const cleanCheckin = b.checkin ? String(b.checkin).substring(0, 10) : '';
      if (dateFrom && (!cleanCheckin || cleanCheckin < dateFrom)) return false;
      if (dateTo && (!cleanCheckin || cleanCheckin > dateTo)) return false;

      // Si el operador selecciona un estado en el desplegable (ej. 'cancelled' o 'confirmed'), se respeta.
      // Si el operador realiza una búsqueda por texto o fechas, se incluye el histórico/canceladas según corresponda.
      // Por defecto en cualquier vista normal, las canceladas se excluyen automáticamente para evitar ruido operativo.
      let matchesStatus = true;
      if (statusFilter) {
        matchesStatus = b.status === statusFilter;
      } else if (!query && !dateFrom && !dateTo) {
        matchesStatus = b.status !== 'cancelled';
      }

      const matchesUnit = !unitFilter || Number(b.accommodation_unit_id) === Number(unitFilter);
      let matchesKpi = true;
      if (currentKpiFilter === 'unassigned') {
        matchesKpi = (b.status === 'confirmed' || b.status === 'pending_payment') && !b.assigned_unit_name;
      } else if (currentKpiFilter === 'pending') {
        matchesKpi = b.status !== 'cancelled' && b.status !== 'blocked' && (b.status === 'pending_payment' || Number(b.balance) > 0);
      } else if (currentKpiFilter === 'blocked') {
        matchesKpi = b.status === 'blocked';
      }
      let matchesView = true;
      if (currentViewFilter === 'important') {
        matchesView = hasExplicitBypass ? true : b.needs_attention;
      } else if (currentViewFilter === 'future') {
        matchesView = b.time_category === 'future';
      } else if (currentViewFilter === 'current') {
        matchesView = b.time_category === 'current';
      } else if (currentViewFilter === 'debt') {
        matchesView = b.time_category === 'past' && b.balance > 0;
      } else if (currentViewFilter === 'history') {
        matchesView = b.is_historical;
      }
      return matchesQuery && matchesStatus && matchesUnit && matchesKpi && matchesView;
    });

    // Ordenamiento por prioridad operativa hotelera unificada
    function getBookingPriorityWeight(b) {
      if (b.status === 'cancelled') return 6;
      if (b.status === 'blocked') return 5;

      const isPast = b.time_category === 'past' || Boolean(b.is_historical);
      const isUnassigned = !b.assigned_unit_name && !isPast;
      const isCurrent = b.time_category === 'current';
      const hasDebt = Number(b.balance || 0) > 0;
      const isFuture = b.time_category === 'future';

      // 1. Sin asignar activas (prioridad máxima para recepción)
      if (isUnassigned) return 1;
      // 2. En curso (alojados actualmente)
      if (isCurrent) return 2;
      // 3. Pasadas con deuda pendiente vencida
      if (isPast && hasDebt) return 3;
      // 4. Futuras asignadas (saldadas o con saldo de seña pendiente, ordenadas por check-in)
      if (isFuture) return 4;
      // 5. Histórico saldado
      return 5;
    }

    const cleanDate = str => (str ? str.substring(0, 10) : '');

    filtered.sort((a, b) => {
      if (currentViewFilter === 'history') {
        const outComp = cleanDate(b.checkout).localeCompare(cleanDate(a.checkout));
        return outComp !== 0 ? outComp : b.id - a.id;
      }

      const weightA = getBookingPriorityWeight(a);
      const weightB = getBookingPriorityWeight(b);

      if (weightA !== weightB) {
        return weightA - weightB;
      }

      const cleanA = cleanDate(a.checkin);
      const cleanB = cleanDate(b.checkin);
      const cleanOutA = cleanDate(a.checkout);
      const cleanOutB = cleanDate(b.checkout);

      if (weightA === 1) {
        // Sin asignar: primero las que ingresan antes; a igualdad, la más reciente (id DESC)
        const dateComp = cleanA.localeCompare(cleanB);
        return dateComp !== 0 ? dateComp : b.id - a.id;
      }

      if (weightA === 2) {
        // En curso: primero las que hacen check-out antes (salidas inmediatas)
        const dateComp = cleanOutA.localeCompare(cleanOutB);
        return dateComp !== 0 ? dateComp : cleanA.localeCompare(cleanB);
      }

      if (weightA === 3) {
        // Pasadas con deuda: mayor importe adeudado primero; si empatan, salida más reciente
        const balanceComp = Number(b.balance || 0) - Number(a.balance || 0);
        if (balanceComp !== 0) return balanceComp;
        return cleanOutB.localeCompare(cleanOutA);
      }

      if (weightA === 4) {
        // Futuras: orden cronológico estricto por fecha de check-in (próximos check-ins primero)
        const dateComp = cleanA.localeCompare(cleanB);
        if (dateComp !== 0) return dateComp;
        const outComp = cleanOutA.localeCompare(cleanOutB);
        return outComp !== 0 ? outComp : a.id - b.id;
      }

      // Histórico / Bloqueos / Canceladas: más recientes primero
      const dateComp = cleanOutB.localeCompare(cleanOutA);
      return dateComp !== 0 ? dateComp : b.id - a.id;
    });

    return filtered;
  }
  function filterBookings(resetPage = true) {
    if (resetPage === true) {
      currentPage = 1;
    }
    renderBookingsTable(getFilteredBookings());
    if (calendarView && calendarView.style.display === 'block') {
      renderScheduler();
    }
  }

  // Impresión / PDF del listado de reservas tal como se está viendo (documento propio, horizontal)
  function printBookingsList() {
    const statusFilter = filterStatusSelect ? filterStatusSelect.value : '';
    const dateFrom = filterDateFromInput ? filterDateFromInput.value : '';
    const dateTo = filterDateToInput ? filterDateToInput.value : '';
    const showBlocks = statusFilter === 'blocked' || currentKpiFilter === 'blocked';
    // Los bloqueos (manuales y de mantenimiento) no forman parte del parte impreso salvo que se filtren explícitamente
    const list = getFilteredBookings().filter(b => showBlocks || b.status !== 'blocked');
    const esc = v => escapeHtml(String(v === undefined || v === null ? '' : v));
    const money = v => '$' + Number(v || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const selText = sel => (sel && sel.selectedOptions && sel.selectedOptions[0]) ? sel.selectedOptions[0].textContent.trim() : '';
    const statusLabels = { confirmed: 'Confirmada', pending_payment: 'Pendiente de pago', cancelled: 'Cancelada', blocked: 'Bloqueo' };
    const kpiLabels = { unassigned: 'Sin asignar', pending: 'Pendientes de pago', blocked: 'Bloqueos' };
    const cfg = (window.bookingFacilConfig && window.bookingFacilConfig.property_config) || {};
    const propName = cfg.name || 'Booking Fácil';

    const filtersDesc = [
      `Vista: ${selText(viewSelect) || 'Activas'}`,
      `Estado: ${selText(filterStatusSelect) || 'Todos los Estados'}`,
      `Unidad: ${selText(filterUnitSelect) || 'Todas las Unidades'}`,
      dateFrom ? `Ingreso desde: ${bookingFacilFormatDate(dateFrom)}` : '',
      dateTo ? `Ingreso hasta: ${bookingFacilFormatDate(dateTo)}` : '',
      currentKpiFilter && currentKpiFilter !== 'all' ? `Indicador: ${kpiLabels[currentKpiFilter] || currentKpiFilter}` : '',
      searchInput && searchInput.value.trim() ? `Búsqueda: "${searchInput.value.trim()}"` : ''
    ].filter(Boolean).join(' · ');

    let totalSum = 0;
    let balanceSum = 0;
    let unassigned = 0;
    const rows = list.map(b => {
      const isActive = b.status === 'confirmed' || b.status === 'pending_payment';
      const needsAssign = isActive && !b.assigned_unit_name;
      if (needsAssign) unassigned++;
      const isCancelled = b.status === 'cancelled';
      const total = Number(b.total_price_general) || Number(b.total_price) || 0;
      const balance = Number(b.balance) || 0;
      if (!isCancelled && b.status !== 'blocked') { totalSum += total; balanceSum += balance; }
      const guests = (b.adults !== undefined && b.adults !== null)
        ? `${b.adults} ad.${Number(b.children) > 0 ? ' + ' + b.children + ' niñ.' : ''}`
        : '-';
      const isBlock = b.status === 'blocked';
      return `<tr class="${isCancelled ? 'cancelled' : ''}">
        <td>#${esc(b.id)}</td>
        <td><strong>${isBlock ? 'Bloqueo de calendario' : esc(b.guest_name)}</strong>${isBlock ? '' : `<br><small>${esc(b.guest_phone || '')}${b.guest_email ? ' · ' + esc(b.guest_email) : ''}</small>`}</td>
        <td>${esc(b.unit_name)}${b.assigned_unit_name ? `<br><small>Asignada: ${esc(b.assigned_unit_name)}</small>` : (needsAssign ? '<br><small class="warn">⚠ Sin asignar</small>' : '')}</td>
        <td>${bookingFacilFormatDate(b.checkin)}</td>
        <td>${bookingFacilFormatDate(b.checkout)}</td>
        <td>${esc(guests)}</td>
        <td>${esc(statusLabels[b.status] || b.status)}</td>
        <td class="num">${isBlock ? '-' : money(total)}</td>
        <td class="num ${balance > 0 ? 'debt' : ''}">${isBlock || isCancelled ? '-' : (balance > 0 ? money(balance) : 'Saldada')}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="9" class="empty">No hay reservas para los filtros aplicados.</td></tr>';

    const now = new Date();
    const stamp = `${bookingFacilFormatDate(getLocalDateString(now))} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const w = window.open('', '_blank');
    if (!w) {
      alert('Por favor habilite los popups en su navegador para imprimir el listado.');
      return;
    }
    w.document.open();
    w.document.write(`<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>Listado de Reservas - ${esc(propName)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1f2937; padding: 24px; font-size: 12px; line-height: 1.4; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px; margin-bottom: 14px; }
  .header h1 { font-size: 20px; color: #1e3a8a; }
  .header .meta { text-align: right; color: #6b7280; font-size: 11px; }
  .filters { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; color: #374151; }
  table { width: 100%; border-collapse: collapse; }
  thead th { text-align: left; font-size: 10px; text-transform: uppercase; color: #6b7280; border-bottom: 2px solid #e5e7eb; padding: 6px 5px; }
  tbody td { padding: 6px 5px; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
  tbody tr { page-break-inside: avoid; }
  tr.cancelled td { color: #9ca3af; text-decoration: line-through; }
  small { color: #6b7280; font-size: 10px; }
  small.warn { color: #b45309; font-weight: 700; }
  .num { text-align: right; white-space: nowrap; }
  th.num { text-align: right; }
  .debt { color: #b91c1c; font-weight: 700; }
  td.empty { text-align: center; color: #9ca3af; padding: 24px; }
  .summary { margin-top: 14px; display: flex; gap: 24px; justify-content: flex-end; font-size: 13px; }
  .summary strong { font-size: 14px; }
  .footer { margin-top: 18px; border-top: 1px solid #e5e7eb; padding-top: 8px; font-size: 10px; color: #9ca3af; display: flex; justify-content: space-between; }
  @media print { body { padding: 0; } @page { size: A4 landscape; margin: 12mm; } thead { display: table-header-group; } }
</style></head><body>
  <div class="header">
    <div><h1>${esc(propName)}</h1><div style="color:#6b7280">Listado de reservas</div></div>
    <div class="meta">Generado el ${stamp}</div>
  </div>
  <div class="filters"><strong>Filtros aplicados:</strong> ${esc(filtersDesc)}</div>
  <table>
    <thead><tr><th>ID</th><th>Huésped</th><th>Alojamiento</th><th>Ingreso</th><th>Egreso</th><th>Personas</th><th>Estado</th><th class="num">Total</th><th class="num">Saldo</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="summary">
    <span>Reservas: <strong>${list.length}</strong></span>
    ${unassigned > 0 ? `<span style="color:#b45309">Sin asignar: <strong>${unassigned}</strong></span>` : ''}
    <span>Total: <strong>${money(totalSum)}</strong></span>
    <span>Pendiente de cobro: <strong class="${balanceSum > 0 ? 'debt' : ''}">${money(balanceSum)}</strong></span>
  </div>
  <div class="footer"><span>Booking Fácil</span><span>${showBlocks ? '' : 'No incluye bloqueos de calendario'}</span></div>
<script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };<\/script>
</body></html>`);
    w.document.close();
  }
  const printListBtn = document.getElementById('wp-booking-print-list-btn');
  if (printListBtn) printListBtn.addEventListener('click', printBookingsList);
  if (paginationContainer) {
    paginationContainer.addEventListener('click', function (e) {
      const btn = e.target.closest('.wp-booking-res-page-btn');
      if (!btn || btn.disabled || !btn.dataset.page) return;
      currentPage = Number(btn.dataset.page) || 1;
      filterBookings(false);
    });
  }

  function renderBookingsPagination(total, totalPages, fromRow, toRow) {
    if (!paginationContainer) return;
    if (total === 0) {
      paginationContainer.innerHTML = '';
      return;
    }
    const infoHtml = `<span class="wp-booking-res-pager-info">Mostrando ${fromRow}–${toRow} de ${total} reserva${total !== 1 ? 's' : ''}</span>`;
    if (totalPages <= 1) {
      paginationContainer.innerHTML = infoHtml;
      return;
    }
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('dots');
      for (let p = Math.max(2, currentPage - 1); p <= Math.min(totalPages - 1, currentPage + 1); p++) pages.push(p);
      if (currentPage < totalPages - 2) pages.push('dots');
      pages.push(totalPages);
    }
    let btnsHtml = `<button type="button" class="button wp-booking-res-page-btn" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''}>« Anterior</button>`;
    pages.forEach(item => {
      if (item === 'dots') {
        btnsHtml += `<span class="wp-booking-res-pager-dots">…</span>`;
      } else {
        btnsHtml += `<button type="button" class="button wp-booking-res-page-btn${item === currentPage ? ' active' : ''}" data-page="${item}">${item}</button>`;
      }
    });
    btnsHtml += `<button type="button" class="button wp-booking-res-page-btn" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''}>Siguiente »</button>`;
    paginationContainer.innerHTML = `${infoHtml}<div class="wp-booking-res-pager-controls">${btnsHtml}</div>`;
  }

  function renderBookingsTable(bookings) {
    const container = document.getElementById('wp-booking-bookings-list');
    if (!container) return;
    if (bookings.length === 0) {
      container.innerHTML = '<tr><td colspan="7">No se encontraron reservas con los filtros aplicados.</td></tr>';
      renderBookingsPagination(0, 1, 0, 0);
      return;
    }
    const total = bookings.length;
    const totalPages = Math.max(1, Math.ceil(total / BOOKINGS_PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    const startIdx = (currentPage - 1) * BOOKINGS_PAGE_SIZE;
    const endIdx = Math.min(startIdx + BOOKINGS_PAGE_SIZE, total);
    const pageRows = bookings.slice(startIdx, endIdx);

    container.innerHTML = '';
    pageRows.forEach(b => {
      let badgeClass = 'pending_payment';
      let statusLabel = 'Pendiente Seña';
      if (b.status === 'confirmed') {
        badgeClass = 'confirmed';
        statusLabel = 'Confirmado';
      } else if (b.status === 'cancelled') {
        badgeClass = 'cancelled';
        statusLabel = 'Cancelado';
      } else if (b.status === 'blocked') {
        badgeClass = 'blocked';
        statusLabel = 'Bloqueo Manual';
      }
      const isBlock = b.status === 'blocked';
      const guestInfo = isBlock ? '<span class="wbf-style-fa80f22a">Bloqueo de Calendario</span>' : `<strong>${b.guest_name}</strong><br><small>${b.guest_email} | ${b.guest_phone}</small>`;
      const displayPrice = Number(b.total_price_general) || Number(b.total_price) || 0;
      const priceText = isBlock ? '-' : `$${new Intl.NumberFormat('es-AR').format(displayPrice)} ARS`;
      const methodLabels = {
        mercadopago: '💳 MP',
        transferencia: '🏦 Transferencia',
        destino: '🏨 Destino'
      };
      const methodText = isBlock ? '-' : methodLabels[b.payment_method] || b.payment_method;
      const assignedText = b.assigned_unit_name ? `<br><small class="wbf-style-b5164773">🔑 Asignado: ${b.assigned_unit_name}</small>` : b.status === 'confirmed' || b.status === 'pending_payment' ? `<br><small class="wbf-style-b42cf74f">⚠️ Sin Asignar</small>` : '';
      let timeBadge = '';
      let balanceBadge = '';
      if (!isBlock) {
        if (b.time_category === 'current') {
          timeBadge = '<br><small class="wbf-style-d593cba5">🔥 En curso</small>';
        } else if (b.time_category === 'future') {
          timeBadge = '<br><small class="wbf-style-e2219216">📅 Próxima</small>';
        } else if (b.time_category === 'past' && b.balance > 0) {
          timeBadge = '<br><small class="wbf-style-d593cba5">⚠️ Vencida con deuda</small>';
        } else if (b.is_historical) {
          timeBadge = '<br><small class="wbf-style-8ad51ba8">📜 Histórico</small>';
        } else if (b.time_category === 'past') {
          timeBadge = '<br><small class="wbf-style-8ad51ba8">📜 Pasada</small>';
        }
        if (b.balance > 0) {
          balanceBadge = `<br><small class="wbf-style-d593cba5">💰 Saldo: $${new Intl.NumberFormat('es-AR').format(b.balance)}</small>`;
        } else if (b.is_paid) {
          balanceBadge = '<br><small class="wbf-style-36a64a88">✅ Saldada</small>';
        }
      }
      let actionButtons = '';
      if (b.status === 'pending_payment' || b.status === 'confirmed' || b.status === 'cancelled') {
        actionButtons = `
                    <button type="button" class="button button-small wp-booking-action-btn wbf-style-48b1bb81" data-id="${b.id}" data-action="manage">⚙️ Gestionar</button>
                `;
      } else if (b.status === 'blocked') {
        actionButtons = `
                    <button type="button" class="button button-small wp-booking-action-btn" data-id="${b.id}" data-action="cancelled">Liberar Fechas</button>
                `;
      } else {
        actionButtons = '<span class="wbf-style-2cd4800b">Sin acciones</span>';
      }
      const qtyBadge = Number(b.quantity) > 1
        ? ` <span style="display:inline-block;background:rgba(0,180,185,0.18);color:#00b4b9;border:1px solid rgba(0,180,185,0.35);padding:1px 6px;border-radius:4px;font-size:11px;font-weight:700;vertical-align:middle;">x${b.quantity} un.</span>`
        : '';
      const tr = document.createElement('tr');
      tr.innerHTML = `
                <td>#${b.id}</td>
                <td><strong>${b.unit_name}</strong>${qtyBadge}${assignedText}</td>
                <td>${guestInfo}</td>
                <td><strong>Desde:</strong> ${bookingFacilFormatDate(b.checkin)}<br><strong>Hasta:</strong> ${bookingFacilFormatDate(b.checkout)}</td>
                <td>${priceText}</td>
                <td><span class="wp-booking-status-badge ${badgeClass}">${statusLabel}</span><br><small class="wbf-style-8ad51ba8">${methodText}</small>${timeBadge}${balanceBadge}</td>
                <td>
                    <div class="wbf-style-e8afafb1">
                        ${actionButtons}
                    </div>
                </td>
            `;
      container.appendChild(tr);
    });
    registerBookingActions();
    renderBookingsPagination(total, totalPages, startIdx + 1, endIdx);
  }
  function registerBookingActions() {
    document.querySelectorAll('.wp-booking-action-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const action = this.getAttribute('data-action');
        if (action === 'manage') {
          openAssignUnitModal(id);
        } else {
          if (confirm(`¿Estás seguro de realizar esta acción (estado: ${action})?`)) {
            bookingFacilAdminFetch(`bookings/${id}/status`, 'PATCH', {
              status: action
            }).then(data => {
              if (data.success) {
                loadBookings();
              } else {
                alert('Error al actualizar estado: ' + data.message);
              }
            }).catch(err => {
              alert('Error de conexión: ' + err.message);
            });
          }
        }
      });
    });
  }
  function openAssignUnitModal(bookingId) {
    const booking = allBookings.find(b => b.id == bookingId);
    if (!booking) return;

    // Inicializar variable local del folio con datos base
    currentFolioData.booking = booking;
    currentFolioData.payments = [];
    currentFolioData.extraCharges = [];
    currentFolioData.financials = {
      total_price: booking.total_price || 0,
      total_extra_charges: booking.total_extra_charges || 0,
      total_price_general: booking.total_price_general || booking.total_price || 0,
      total_paid: booking.total_paid || 0,
      balance: booking.balance || 0
    };
    document.getElementById('wp-booking-assign-booking-id').value = booking.id;
    document.getElementById('wp-booking-assign-guest-name').textContent = booking.guest_name || 'Bloqueo Administrativo';
    document.getElementById('wp-booking-assign-unit-type').textContent = booking.unit_name;
    const qtyLabelEl = document.getElementById('wp-booking-assign-qty-label');
    if (qtyLabelEl) {
      const qNum = Number(booking.quantity || 1);
      qtyLabelEl.innerHTML = qNum > 1
        ? `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:rgba(245,158,11,0.18);color:#fbbf24;border:1px solid rgba(245,158,11,0.35);">${qNum} unidades (Reserva múltiple)</span>`
        : '1 unidad';
    }

    // Preseleccionar el método de cobro según el método de la reserva
    const paymentMethodSelect = document.getElementById('wp-booking-payment-method');
    if (paymentMethodSelect && booking.payment_method) {
      const validMethods = Array.from(paymentMethodSelect.options).map(o => o.value);
      paymentMethodSelect.value = validMethods.includes(booking.payment_method) ? booking.payment_method : 'efectivo';
    }

    // Fechas en modo solo lectura (protegidas contra cambios accidentales)
    const cleanCheckin = booking.checkin ? booking.checkin.substring(0, 10) : '';
    const cleanCheckout = booking.checkout ? booking.checkout.substring(0, 10) : '';
    bookingFacilSetDateValue('wp-booking-assign-checkin', cleanCheckin);
    bookingFacilSetDateValue('wp-booking-assign-checkout', cleanCheckout);
    const qtyHidden = document.getElementById('wp-booking-assign-qty');
    if (qtyHidden) qtyHidden.value = booking.quantity || 1;
    updateStayDatesLabels(cleanCheckin, cleanCheckout);
    hideStayDateEditPanel();

    // Limpiar vista previa de cotización de cambio
    const changePreview = document.getElementById('wp-booking-change-preview');
    if (changePreview) {
      changePreview.style.display = 'none';
      changePreview.innerHTML = '';
    }

    // Ocultar formulario de edición de huésped por defecto y mostrar el modo vista
    const guestEditForm = document.getElementById('wp-booking-guest-edit-form');
    const guestViewDiv = document.getElementById('wp-booking-guest-view-mode');
    if (guestEditForm) guestEditForm.style.display = 'none';
    if (guestViewDiv) guestViewDiv.style.display = 'flex';

    // Restablecer visibilidad del botón de editar por si acaso
    const editBtn = document.getElementById('wp-booking-guest-edit-btn');
    if (editBtn) editBtn.style.display = 'inline-block';

    // Llenar datos básicos del huésped (en base a la reserva en caché)
    const guestLblName = document.getElementById('wp-booking-guest-lbl-name');
    const guestLblEmail = document.getElementById('wp-booking-guest-lbl-email');
    const guestLblPhone = document.getElementById('wp-booking-guest-lbl-phone');
    const guestLblDoc = document.getElementById('wp-booking-guest-lbl-doc');
    const guestLblNotes = document.getElementById('wp-booking-guest-lbl-notes');
    if (guestLblName) guestLblName.textContent = booking.guest_name || '-';
    if (guestLblEmail) guestLblEmail.textContent = booking.guest_email || 'Sin email';
    if (guestLblPhone) guestLblPhone.textContent = booking.guest_phone || 'Sin WhatsApp';
    if (guestLblDoc) guestLblDoc.textContent = 'Cargando documento...';
    if (guestLblNotes) guestLblNotes.textContent = 'Cargando notas...';

    // Consultar el perfil de huésped extendido en caliente para completar DNI, notas internas, etc.
    const guestIdInput = document.getElementById('wp-booking-guest-edit-id');
    if (guestIdInput) guestIdInput.value = '';
    if (booking.guest_id) {
      bookingFacilAdminFetch(`guests/${booking.guest_id}`, 'GET').then(res => {
        if (res.success && res.guest) {
          const g = res.guest;
          // Rellenar formulario de edición
          if (guestIdInput) guestIdInput.value = g.id || '';
          const editName = document.getElementById('wp-booking-guest-edit-name');
          const editEmail = document.getElementById('wp-booking-guest-edit-email');
          const editPhone = document.getElementById('wp-booking-guest-edit-phone');
          const editDocType = document.getElementById('wp-booking-guest-edit-doctype');
          const editDocNumber = document.getElementById('wp-booking-guest-edit-docnumber');
          const editNotes = document.getElementById('wp-booking-guest-edit-notes');
          if (editName) editName.value = g.name || '';
          if (editEmail) editEmail.value = g.email || '';
          if (editPhone) editPhone.value = g.phone || '';
          if (editDocType) editDocType.value = g.document_type || g.documentType || '';
          if (editDocNumber) editDocNumber.value = g.document_number || g.documentNumber || '';
          if (editNotes) editNotes.value = g.notes || '';

          // Actualizar etiquetas visuales de lectura
          if (guestLblName) guestLblName.textContent = g.name || '-';
          if (guestLblEmail) guestLblEmail.textContent = g.email || 'Sin email';
          if (guestLblPhone) guestLblPhone.textContent = g.phone || 'Sin WhatsApp';
          let docText = 'Sin documento';
          const docNum = g.document_number || g.documentNumber;
          if (docNum) {
            docText = `${g.document_type || g.documentType || 'DNI'}: ${docNum}`;
          }
          if (guestLblDoc) guestLblDoc.textContent = docText;
          if (guestLblNotes) guestLblNotes.textContent = g.notes || 'Sin notas';
        } else {
          if (guestLblDoc) guestLblDoc.textContent = 'Sin documento';
          if (guestLblNotes) guestLblNotes.textContent = 'Sin notas';
        }
      }).catch(err => {
        if (guestLblDoc) guestLblDoc.textContent = 'Error al cargar';
        if (guestLblNotes) guestLblNotes.textContent = 'Error al cargar';
      });
    } else {
      if (guestLblDoc) guestLblDoc.textContent = 'Bloqueo Administrativo (N/A)';
      if (guestLblNotes) guestLblNotes.textContent = '-';
      if (editBtn) editBtn.style.display = 'none';
    }
    updateFolioUI(currentFolioData.financials);
    renderFolioPaymentsTable([]);
    renderFolioExtraChargesTable([]);
    bookingFacilAdminFetch(`bookings/${bookingId}/folio`, 'GET').then(data => {
      if (data.success) {
        renderFolioPaymentsTable(data.payments);
        renderFolioExtraChargesTable(data.extra_charges);
        updateFolioUI(data.financials);

        // Guardar datos detallados en variable local del folio
        currentFolioData.payments = data.payments || [];
        currentFolioData.extraCharges = data.extra_charges || [];
        currentFolioData.financials = data.financials;
        booking.total_paid = data.financials.total_paid;
        booking.total_extra_charges = data.financials.total_extra_charges;
        booking.total_price_general = data.financials.total_price_general;
        booking.balance = data.financials.balance;
        booking.status = data.financials.status;
        currentFolioData.booking = booking;
      }
    }).catch(err => { });

    // Cargar pasajeros / ocupantes de la reserva
    loadBookingOccupants(bookingId);

    // Cargar unidades físicas disponibles para la estadía actual
    loadPhysicalUnitsSelect(booking, booking.checkin, booking.checkout);
    const inputCheckin = document.getElementById('wp-booking-assign-checkin');
    const inputCheckout = document.getElementById('wp-booking-assign-checkout');
    const inputQty = document.getElementById('wp-booking-assign-qty');
    if (inputCheckin && inputCheckout && inputQty) {
      const handleInputsChange = () => simulateBookingChange(bookingId);
      inputCheckin.onchange = handleInputsChange;
      inputCheckout.onchange = handleInputsChange;
      inputQty.onchange = handleInputsChange;
      inputQty.oninput = handleInputsChange;
    }
    if (assignModal) assignModal.style.display = 'flex';
  }
  function loadPhysicalUnitsSelect(booking, checkin, checkout) {
    const unitSelect = document.getElementById('wp-booking-assign-physical-unit');
    if (!unitSelect) return;
    unitSelect.innerHTML = '<option value="">Cargando unidades disponibles...</option>';

    // Consultar el estado de limpieza y mantenimiento de las unidades
    bookingFacilAdminFetch('housekeeping', 'GET').then(hkData => {
      const hkMap = {};
      if (hkData.success && hkData.housekeeping) {
        hkData.housekeeping.forEach(hk => {
          hkMap[`${hk.accommodationUnitId}_${hk.unitName.trim().toLowerCase()}`] = hk;
        });
      }
      lastHousekeepingMap = hkMap;
      populatePhysicalUnitsSelect(booking, checkin, checkout, hkMap);
    }).catch(err => {
      lastHousekeepingMap = {};
      // Fallback: poblar sin estados en caso de error de red
      populatePhysicalUnitsSelect(booking, checkin, checkout, {});
    });
  }
  function populatePhysicalUnitsSelect(booking, checkin, checkout, hkMap) {
    const unitSelect = document.getElementById('wp-booking-assign-physical-unit');
    if (!unitSelect) return;
    const unitObj = allUnits.find(u => u.id == booking.accommodation_unit_id);
    if (!unitObj) {
      unitSelect.innerHTML = '<option value="">Error: No se encontró la tipología de alojamiento</option>';
      return;
    }
    let physicalUnits = [];
    try {
      physicalUnits = typeof unitObj.unit_names === 'string' ? JSON.parse(unitObj.unit_names) : unitObj.unit_names || [];
    } catch (e) {
      physicalUnits = [];
    }
    if (physicalUnits.length === 0) {
      const qty = unitObj.inventory || 1;
      for (let i = 1; i <= qty; i++) {
        physicalUnits.push(`Unidad ${i}`);
      }
    }
    const superpositions = allBookings.filter(b => {
      if (b.id == booking.id) return false;
      if (b.accommodation_unit_id != booking.accommodation_unit_id) return false;
      if (b.status !== 'confirmed' && b.status !== 'blocked') return false;
      if (!b.assigned_unit_name) return false;
      return b.checkin < checkout && b.checkout > checkin;
    });
    const occupiedNames = superpositions.map(b => b.assigned_unit_name);
    unitSelect.innerHTML = '';
    let availableCount = 0;
    physicalUnits.forEach(name => {
      const isOccupied = occupiedNames.includes(name);
      const opt = document.createElement('option');
      opt.value = name;
      if (isOccupied) {
        opt.textContent = `${name} (⚠️ OCUPADA)`;
        opt.disabled = true;
        opt.style.color = '#b32d2e';
      } else {
        const hkKey = `${booking.accommodation_unit_id}_${name.trim().toLowerCase()}`;
        const hk = hkMap[hkKey];
        let hkStatusText = 'Disponible';
        if (hk) {
          switch (hk.status) {
            case 'clean':
              hkStatusText = 'Limpia 🟢';
              break;
            case 'dirty':
              hkStatusText = 'Sucia 🔴';
              break;
            case 'cleaning':
              hkStatusText = 'En Limpieza 🟡';
              break;
            case 'maintenance':
              const isCurrentlyAssigned = booking.assigned_unit_name && booking.assigned_unit_name.trim().toLowerCase() === name.trim().toLowerCase();
              if (!isCurrentlyAssigned) {
                opt.disabled = true;
                hkStatusText = 'Mantenimiento 🛠️';
              } else {
                hkStatusText = 'Mantenimiento 🛠️ (Asignada actual)';
              }
              break;
          }
        }
        opt.textContent = `${name} (${hkStatusText})`;
        if (!opt.disabled) {
          availableCount++;
        }
      }
      unitSelect.appendChild(opt);
    });
    if (availableCount === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '❌ Sin disponibilidad (Cruce en todas las unidades)';
      unitSelect.insertBefore(opt, unitSelect.firstChild);
      unitSelect.value = '';
    } else {
      const currentAssigned = booking.assigned_unit_name;
      const hasCurrentAvailable = currentAssigned && !occupiedNames.includes(currentAssigned);
      if (hasCurrentAvailable && checkin === booking.checkin && checkout === booking.checkout) {
        unitSelect.value = currentAssigned;
      } else {
        const firstAvailable = Array.from(unitSelect.options).find(opt => !opt.disabled && opt.value !== '');
        if (firstAvailable) {
          unitSelect.value = firstAvailable.value;
        }
      }
    }
  }
  function simulateBookingChange(bookingId) {
    const checkin = document.getElementById('wp-booking-assign-checkin').value;
    const checkout = document.getElementById('wp-booking-assign-checkout').value;
    const qty = document.getElementById('wp-booking-assign-qty').value;
    const previewEl = document.getElementById('wp-booking-change-preview');
    const submitBtn = formAssign ? formAssign.querySelector('button[type="submit"]') : null;
    if (!checkin || !checkout || !qty) return;
    if (new Date(checkout) <= new Date(checkin)) {
      if (previewEl) {
        previewEl.style.display = 'block';
        previewEl.style.background = 'rgba(220, 50, 50, 0.08)';
        previewEl.style.borderColor = '#dc3232';
        previewEl.style.color = '#fecaca';
        previewEl.innerHTML = '❌ La fecha de check-out debe ser posterior a la de check-in.';
      }
      if (submitBtn) submitBtn.disabled = true;
      return;
    }
    const booking = allBookings.find(b => b.id == bookingId);
    if (!booking) return;
    if (checkin === booking.checkin && checkout === booking.checkout && Number(qty) === Number(booking.quantity)) {
      if (previewEl) previewEl.style.display = 'none';
      if (submitBtn) submitBtn.disabled = false;
      loadPhysicalUnitsSelect(booking, checkin, checkout);
      return;
    }
    if (previewEl) {
      previewEl.style.display = 'block';
      previewEl.style.background = 'rgba(245, 158, 11, 0.08)';
      previewEl.style.borderColor = '#f59e0b';
      previewEl.style.color = '#fef08a';
      previewEl.innerHTML = 'Simulando cotización... <span class="wp-booking-admin-spinner"></span>';
    }
    bookingFacilAdminFetch(`bookings/${bookingId}/quote-change`, 'POST', {
      checkin,
      checkout,
      quantity: parseInt(qty)
    }).then(data => {
      if (data.success) {
        loadPhysicalUnitsSelect(booking, checkin, checkout);
        const localeOptions = {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        };
        const originalPriceStr = '$' + Number(data.original_price).toLocaleString('es-AR', localeOptions);
        const newPriceStr = '$' + Number(data.total_price).toLocaleString('es-AR', localeOptions);
        const diffVal = Number(data.difference);
        const diffStr = (diffVal >= 0 ? '+' : '') + '$' + diffVal.toLocaleString('es-AR', localeOptions);
        if (data.available) {
          previewEl.style.background = 'rgba(70, 180, 80, 0.08)';
          previewEl.style.borderColor = '#46b450';
          previewEl.style.color = '#bbf7d0';
          previewEl.innerHTML = `
                        <strong>✅ ¡Estadía Disponible!</strong> (${data.nights} noche(s))<br>
                        • Alojamiento actual: <strong>${originalPriceStr}</strong><br>
                        • Nueva cotización: <strong>${newPriceStr}</strong><br>
                        • Ajuste de folio: <strong>${diffStr}</strong>
                    `;
          if (submitBtn) submitBtn.disabled = false;
        } else {
          previewEl.style.background = 'rgba(220, 50, 50, 0.08)';
          previewEl.style.borderColor = '#dc3232';
          previewEl.style.color = '#fecaca';
          previewEl.innerHTML = `
                        <strong>⚠️ Sin disponibilidad</strong> para la cantidad solicitada en esas fechas.<br>
                        • Cantidad disponible: <strong>${data.available_count}</strong> unidad(es).
                    `;
          if (submitBtn) submitBtn.disabled = true;
        }
      } else {
        previewEl.style.background = 'rgba(220, 50, 50, 0.08)';
        previewEl.style.borderColor = '#dc3232';
        previewEl.style.color = '#fecaca';
        previewEl.textContent = 'Error: ' + (data.message || 'No se pudo cotizar.');
        if (submitBtn) submitBtn.disabled = true;
      }
    }).catch(err => {
      previewEl.style.background = 'rgba(220, 50, 50, 0.08)';
      previewEl.style.borderColor = '#dc3232';
      previewEl.style.color = '#fecaca';
      previewEl.textContent = 'Error de conexión: ' + err.message;
      if (submitBtn) submitBtn.disabled = true;
    });
  }

  // ==========================================
  // SCHEDULER: TARJETA FLOTANTE Y RENDERIZADOR DEL CALENDARIO
  // ==========================================
  let schedulerPopoverEl = null;

  function formatShortDM(dateStr) {
    if (!dateStr) return '-';
    const parts = String(dateStr).slice(0, 10).split('-');
    if (parts.length !== 3) return String(dateStr);
    return `${parts[2]}/${parts[1]}`;
  }

  function formatDateWithWeekday(dateStr) {
    if (!dateStr) return '-';
    const clean = String(dateStr).slice(0, 10);
    const dt = new Date(clean + 'T00:00:00');
    if (isNaN(dt.getTime())) return bookingFacilFormatDate(clean);
    const wd = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][dt.getDay()];
    return `${wd} ${bookingFacilFormatDate(clean)}`;
  }

  function formatCurrencyAR(amount) {
    const num = Number(amount || 0);
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2
    }).format(num);
  }

  function hideSchedulerPopover() {
    if (schedulerPopoverEl) {
      schedulerPopoverEl.classList.add('is-hidden');
    }
  }

  function ensureSchedulerPopover() {
    if (schedulerPopoverEl && schedulerPopoverEl.parentNode) return schedulerPopoverEl;
    schedulerPopoverEl = document.createElement('div');
    schedulerPopoverEl.id = 'wbf-scheduler-popover';
    schedulerPopoverEl.className = 'wbf-cal-popover is-hidden';
    schedulerPopoverEl.setAttribute('role', 'tooltip');
    document.body.appendChild(schedulerPopoverEl);
    window.addEventListener('scroll', hideSchedulerPopover, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideSchedulerPopover();
    });
    return schedulerPopoverEl;
  }

  function appendPopoverLine(parent, text, className) {
    const div = document.createElement('div');
    if (className) div.className = className;
    div.textContent = text;
    parent.appendChild(div);
    return div;
  }

  function showSchedulerPopover(blockEl, b, unitName, physName) {
    const pop = ensureSchedulerPopover();
    while (pop.firstChild) pop.removeChild(pop.firstChild);

    const isBlock = b.status === 'blocked';
    const isMaintenance = isBlock && b.guest_email === 'mantenimiento@housekeeping.local';
    const isConfirmed = b.status === 'confirmed';

    const head = document.createElement('div');
    head.className = 'wbf-cal-popover__head';
    const badge = document.createElement('span');
    badge.className = 'wbf-cal-popover__badge ' + (
      isMaintenance ? 'is-maintenance' : isBlock ? 'is-blocked' : isConfirmed ? 'is-confirmed' : 'is-pending'
    );
    badge.textContent = isMaintenance
      ? 'Mantenimiento'
      : isBlock
        ? 'Bloqueo manual'
        : isConfirmed
          ? 'Confirmada'
          : 'Pendiente de pago';
    const idTag = document.createElement('span');
    idTag.className = 'wbf-cal-popover__id';
    idTag.textContent = '#' + b.id;
    head.appendChild(badge);
    head.appendChild(idTag);
    pop.appendChild(head);

    const guestWrap = document.createElement('div');
    appendPopoverLine(
      guestWrap,
      isMaintenance ? 'Unidad en Mantenimiento' : isBlock ? 'Bloqueo Administrativo' : (b.guest_name || ('Reserva #' + b.id)),
      'wbf-cal-popover__guest'
    );
    if (!isBlock && b.guest_phone) {
      appendPopoverLine(guestWrap, '📞 ' + b.guest_phone, 'wbf-cal-popover__phone');
    }
    pop.appendChild(guestWrap);

    const meta = document.createElement('div');
    meta.className = 'wbf-cal-popover__meta';
    appendPopoverLine(meta, '🚪 ' + (physName || 'Unidad') + (unitName ? ' · ' + unitName : ''));

    const ci = calStartOfDay(new Date(String(b.checkin).slice(0, 10) + 'T00:00:00'));
    const co = calStartOfDay(new Date(String(b.checkout).slice(0, 10) + 'T00:00:00'));
    const nights = Math.max(1, Math.round((co.getTime() - ci.getTime()) / 86400000));
    const datesRow = document.createElement('div');
    datesRow.appendChild(document.createTextNode(`📅 ${formatDateWithWeekday(b.checkin)} → ${formatDateWithWeekday(b.checkout)} `));
    const nightsSpan = document.createElement('span');
    nightsSpan.className = 'wbf-cal-popover__nights';
    nightsSpan.textContent = `(${nights} ${nights === 1 ? 'noche' : 'noches'})`;
    datesRow.appendChild(nightsSpan);
    meta.appendChild(datesRow);

    if (!isBlock) {
      const adults = Number(b.adults || 1);
      const children = Number(b.children || 0);
      let guestsTxt = `👥 ${adults} ${adults === 1 ? 'adulto' : 'adultos'}`;
      if (children > 0) {
        guestsTxt += ` · ${children} ${children === 1 ? 'menor' : 'menores'}`;
      }
      appendPopoverLine(meta, guestsTxt);
    }
    pop.appendChild(meta);

    if (!isBlock) {
      const total = Number(b.total_price_general ?? b.total_price ?? 0);
      const paid = Number(b.total_paid ?? 0);
      const balance = (b.balance !== undefined && b.balance !== null) ? Number(b.balance) : Math.max(0, total - paid);

      const money = document.createElement('div');
      money.className = 'wbf-cal-popover__money';
      const leftTxt = document.createElement('span');
      leftTxt.textContent = `Total ${formatCurrencyAR(total)}` + (paid > 0 ? ` · Pagó ${formatCurrencyAR(paid)}` : '');
      const balSpan = document.createElement('span');
      balSpan.className = 'wbf-cal-popover__balance ' + (balance <= 0 ? 'is-paid' : 'is-pending');
      balSpan.textContent = balance <= 0 ? '✓ Saldado' : `Saldo ${formatCurrencyAR(balance)}`;
      money.appendChild(leftTxt);
      money.appendChild(balSpan);
      pop.appendChild(money);
    }

    appendPopoverLine(
      pop,
      isMaintenance
        ? 'Gestioná este bloqueo desde Limpieza'
        : isBlock
          ? 'Clic para liberar bloqueo'
          : 'Clic para gestionar esta reserva',
      'wbf-cal-popover__hint'
    );

    pop.classList.remove('is-hidden');
    const rect = blockEl.getBoundingClientRect();
    const popWidth = 280;
    const winW = window.innerWidth || 1200;
    const centerX = rect.left + rect.width / 2;
    const leftPos = Math.max(12, Math.min(winW - popWidth - 12, centerX - popWidth / 2));
    const popHeight = pop.offsetHeight || 190;
    const showAbove = rect.top > popHeight + 20;
    const topPos = showAbove ? (rect.top - popHeight - 10) : (rect.bottom + 10);

    pop.style.left = Math.round(leftPos) + 'px';
    pop.style.top = Math.round(Math.max(12, topPos)) + 'px';
  }

  function renderScheduler() {
    hideSchedulerPopover();
    const container = document.querySelector('.wp-booking-scheduler-container');
    const monthTitle = document.getElementById('wp-booking-cal-month-title');
    const pendingBar = document.getElementById('wp-booking-pending-assignment-bar');
    const pendingList = document.getElementById('wp-booking-pending-assignment-list');
    if (!container) return;

    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const monthNamesShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const daysNamesShort = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const daysNamesWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

    let windowStart;
    let totalDays;
    if (calWindowMode === '7' || calWindowMode === '15') {
      totalDays = calWindowMode === '7' ? 7 : 15;
      windowStart = calStartOfDay(calWindowStartDate || calDefaultWindowStart(calWindowMode));
      calWindowStartDate = windowStart;
    } else {
      windowStart = new Date(currentYear, currentMonth, 1);
      windowStart.setHours(0, 0, 0, 0);
      totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    }
    const windowEndExclusive = calAddDays(windowStart, totalDays);
    const todayObj = calStartOfDay(new Date());

    const visibleDays = [];
    for (let i = 0; i < totalDays; i++) {
      const dateObj = calAddDays(windowStart, i);
      const dayOfWeek = dateObj.getDay();
      visibleDays.push({
        date: dateObj,
        day: dateObj.getDate(),
        month: dateObj.getMonth(),
        year: dateObj.getFullYear(),
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        isToday: dateObj.getTime() === todayObj.getTime(),
        dayShort: daysNamesShort[dayOfWeek],
        dayWeek: daysNamesWeek[dayOfWeek],
        isMonthStart: calWindowMode !== 'month' && (dateObj.getDate() === 1 || i === 0),
        monthShort: monthNamesShort[dateObj.getMonth()]
      });
    }

    if (monthTitle) {
      if (calWindowMode === 'month') {
        monthTitle.textContent = `${monthNames[currentMonth]} ${currentYear}`;
      } else {
        const firstDay = visibleDays[0];
        const lastDay = visibleDays[visibleDays.length - 1];
        if (firstDay.year === lastDay.year && firstDay.month === lastDay.month) {
          monthTitle.textContent = `${monthNames[firstDay.month]} ${firstDay.year}`;
        } else if (firstDay.year === lastDay.year) {
          monthTitle.textContent = `${firstDay.day} ${firstDay.monthShort} — ${lastDay.day} ${lastDay.monthShort} ${firstDay.year}`;
        } else {
          monthTitle.textContent = `${firstDay.day} ${firstDay.monthShort} ${firstDay.year} — ${lastDay.day} ${lastDay.monthShort} ${lastDay.year}`;
        }
      }
    }

    const minCellWidth = calWindowMode === '7' ? 120 : calWindowMode === '15' ? 72 : 42;
    const availWidth = Math.max(0, (container.clientWidth || 0) - 224);
    const cellWidth = availWidth > 0 ? Math.max(minCellWidth, Math.floor(availWidth / totalDays)) : minCellWidth;

    const unassignedBookings = allBookings.filter(b => {
      return (b.status === 'confirmed' || b.status === 'pending_payment') && !b.assigned_unit_name && b.status !== 'cancelled';
    });
    if (pendingBar && pendingList) {
      if (unassignedBookings.length > 0) {
        pendingBar.style.display = 'block';
        pendingList.innerHTML = '';
        unassignedBookings.forEach(b => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pending-badge';
          const icon = b.status === 'confirmed' ? '⚠️' : '⏳';
          btn.innerHTML = `<span>${icon} <strong>#${b.id}</strong>: ${escapeHtml(b.guest_name)} (${escapeHtml(bookingFacilFormatDate(b.checkin))} al ${escapeHtml(bookingFacilFormatDate(b.checkout))})</span>`;
          btn.addEventListener('click', () => openAssignUnitModal(b.id));
          pendingList.appendChild(btn);
        });
      } else {
        pendingBar.style.display = 'none';
      }
    }
    let html = '<div class="wp-booking-scheduler-grid">';
    html += '<div class="wp-booking-scheduler-sidebar">';
    html += '<div class="wp-booking-scheduler-sidebar-header">Unidad Física</div>';
    html += '</div>';
    html += '<div class="wp-booking-scheduler-timeline">';
    html += '<div class="wp-booking-scheduler-header">';
    visibleDays.forEach(dObj => {
      const weekendClass = dObj.isWeekend ? 'weekend' : '';
      const todayClass = dObj.isToday ? 'today' : '';
      const monthTagClass = dObj.isMonthStart ? 'has-month-tag' : '';
      const dayLabel = cellWidth >= 68 ? dObj.dayWeek : dObj.dayShort;
      html += `
                <div class="wp-booking-scheduler-day-header-cell ${weekendClass} ${todayClass} ${monthTagClass}">
                    ${dObj.isMonthStart ? `<span class="wbf-cal-day-month-tag">${dObj.monthShort}</span>` : ''}
                    <span class="wbf-style-584c4645">${dayLabel}</span>
                    <strong>${dObj.day}</strong>
                </div>
            `;
    });
    html += '</div>';
    const sidebar = [];
    const rowsHtml = [];
    const unitFilterVal = filterUnitSelect ? filterUnitSelect.value : '';
    const unitsToRender = unitFilterVal ? allUnits.filter(u => Number(u.id) === Number(unitFilterVal)) : allUnits;
    if (unitsToRender.length === 0) {
      container.innerHTML = '<div class="wbf-style-08976c1b">No hay unidades configuradas.</div>';
      return;
    }
    unitsToRender.forEach(unit => {
      sidebar.push(`
                <div class="wp-booking-scheduler-sidebar-row unit-type-header">
                    ${escapeHtml(unit.name)}
                </div>
            `);
      let headerCells = '<div class="wp-booking-scheduler-cells-row unit-type-header-cells">';
      visibleDays.forEach(dObj => {
        const weekendClass = dObj.isWeekend ? 'weekend' : '';
        headerCells += `<div class="wp-booking-scheduler-day-column ${weekendClass}"></div>`;
      });
      headerCells += '</div>';
      rowsHtml.push(headerCells);
      let physicalUnits = [];
      try {
        physicalUnits = typeof unit.unit_names === 'string' ? JSON.parse(unit.unit_names) : unit.unit_names || [];
      } catch (e) {
        physicalUnits = [];
      }
      if (physicalUnits.length === 0) {
        const qty = unit.inventory || 1;
        for (let i = 1; i <= qty; i++) {
          physicalUnits.push(`Unidad ${i}`);
        }
      }
      const typeBookings = allBookings.filter(b => {
        return Number(b.accommodation_unit_id) === Number(unit.id) && b.status !== 'cancelled';
      });
      const assignmentsByPhysicalUnit = {};
      physicalUnits.forEach(physName => {
        assignmentsByPhysicalUnit[physName] = [];
      });
      const assignedBookings = typeBookings.filter(b => b.assigned_unit_name && physicalUnits.includes(b.assigned_unit_name));
      assignedBookings.forEach(b => {
        assignmentsByPhysicalUnit[b.assigned_unit_name].push(b);
      });
      const unassignedBlocks = typeBookings.filter(b => {
        return b.status === 'blocked' && (!b.assigned_unit_name || !physicalUnits.includes(b.assigned_unit_name));
      });
      const blockUnitsToPlace = [];
      unassignedBlocks.forEach(b => {
        const qty = Math.max(1, Number(b.quantity) || 1);
        for (let q = 0; q < qty; q++) {
          blockUnitsToPlace.push({
            ...b,
            _subIndex: q
          });
        }
      });
      function isDateOverlap(checkinA, checkoutA, checkinB, checkoutB) {
        return checkinA < checkoutB && checkoutA > checkinB;
      }
      function isRowFree(physName, checkin, checkout) {
        const existing = assignmentsByPhysicalUnit[physName] || [];
        return !existing.some(b => isDateOverlap(b.checkin, b.checkout, checkin, checkout));
      }
      blockUnitsToPlace.forEach(block => {
        let placed = false;
        for (let i = 0; i < physicalUnits.length; i++) {
          const physName = physicalUnits[i];
          if (isRowFree(physName, block.checkin, block.checkout)) {
            assignmentsByPhysicalUnit[physName].push(block);
            placed = true;
            break;
          }
        }
        if (!placed && physicalUnits.length > 0) {
          assignmentsByPhysicalUnit[physicalUnits[0]].push(block);
        }
      });
      physicalUnits.forEach(physName => {
        const safeUnitName = escapeHtml(unit.name || '');
        const safePhysName = escapeHtml(physName || '');
        sidebar.push(`
                    <div class="wp-booking-scheduler-sidebar-row physical-unit-row">
                        🚪 ${safePhysName}
                    </div>
                `);
        let cellsHtml = `<div class="wp-booking-scheduler-cells-row" data-unit-id="${unit.id}" data-unit-name="${safePhysName}">`;
        visibleDays.forEach(dObj => {
          const weekendClass = dObj.isWeekend ? 'weekend' : '';
          const todayClass = dObj.isToday ? 'today' : '';
          cellsHtml += `<div class="wp-booking-scheduler-day-column ${weekendClass} ${todayClass}"></div>`;
        });
        const rowBookings = (assignmentsByPhysicalUnit[physName] || []).filter(b => {
          const checkinDate = calStartOfDay(new Date(String(b.checkin).slice(0, 10) + 'T00:00:00'));
          const checkoutDate = calStartOfDay(new Date(String(b.checkout).slice(0, 10) + 'T00:00:00'));
          return checkinDate < windowEndExclusive && checkoutDate > windowStart;
        });
        rowBookings.forEach(b => {
          const checkinDate = calStartOfDay(new Date(String(b.checkin).slice(0, 10) + 'T00:00:00'));
          const checkoutDate = calStartOfDay(new Date(String(b.checkout).slice(0, 10) + 'T00:00:00'));
          const startShowDate = checkinDate < windowStart ? windowStart : checkinDate;
          const endShowDate = checkoutDate > windowEndExclusive ? windowEndExclusive : checkoutDate;
          const startsBefore = checkinDate < windowStart;
          const endsAfter = checkoutDate > windowEndExclusive;
          const startOffsetDays = Math.round((startShowDate.getTime() - windowStart.getTime()) / 86400000);
          const showNights = Math.max(1, Math.round((endShowDate.getTime() - startShowDate.getTime()) / 86400000));
          const totalNights = Math.max(1, Math.round((checkoutDate.getTime() - checkinDate.getTime()) / 86400000));
          const leftOffset = startOffsetDays * cellWidth;
          const width = Math.max(26, showNights * cellWidth - 3);

          let badgeClass = 'pending_payment';
          if (b.status === 'confirmed') badgeClass = 'confirmed';
          if (b.status === 'blocked') {
            badgeClass = b.guest_email === 'mantenimiento@housekeeping.local' ? 'maintenance-block' : 'blocked';
          }
          const isMaintenance = b.status === 'blocked' && b.guest_email === 'mantenimiento@housekeeping.local';
          const isBlock = b.status === 'blocked';
          const rawLabel = isMaintenance
            ? (width < 75 ? '🛠️ Mant.' : '🛠️ Mantenimiento')
            : isBlock
              ? (width < 46 ? '🔒' : width < 85 ? '🔒 Bloq.' : '🔒 Bloqueado')
              : ((b.guest_name && b.guest_name.trim()) ? b.guest_name.trim() : ('#' + b.id));
          const safeLabel = escapeHtml(rawLabel);
          const compactDates = escapeHtml(`${formatShortDM(b.checkin)} → ${formatShortDM(b.checkout)} (${totalNights}n)`);
          const isCompact = width < 70;
          const isSingleLine = width < 125;
          const extraClasses = [
            isCompact ? 'is-compact' : '',
            isSingleLine ? 'is-single-line' : '',
            startsBefore ? 'starts-before' : '',
            endsAfter ? 'ends-after' : ''
          ].filter(Boolean).join(' ');

          cellsHtml += `
                        <div class="wp-booking-scheduler-reservation-block ${badgeClass} ${extraClasses}"
                             tabindex="0"
                             data-left="${leftOffset}" data-width="${width}"
                             data-id="${b.id}"
                             data-unit-label="${safeUnitName}"
                             data-phys-name="${safePhysName}">
                            <span class="block-guest">
                                ${startsBefore ? '<span class="block-arrow">◀</span>' : ''}
                                <span class="block-guest-name">${safeLabel}</span>
                                ${endsAfter ? '<span class="block-arrow">▶</span>' : ''}
                            </span>
                            ${!isSingleLine ? `<span class="block-dates">${compactDates}</span>` : ''}
                        </div>
                    `;
        });
        cellsHtml += '</div>';
        rowsHtml.push(cellsHtml);
      });
    });
    html += rowsHtml.join('');
    html += '</div>';
    html += '</div>';
    container.innerHTML = html;

    const gridEl = container.querySelector('.wp-booking-scheduler-grid');
    if (gridEl) {
      gridEl.style.setProperty('--wbf-cell-width', cellWidth + 'px');
    }

    container.querySelectorAll('[data-left]').forEach(el => {
      el.style.left = el.dataset.left + 'px';
      el.style.width = el.dataset.width + 'px';
    });
    const sidebarContainer = container.querySelector('.wp-booking-scheduler-sidebar');
    if (sidebarContainer) {
      sidebarContainer.innerHTML = '<div class="wp-booking-scheduler-sidebar-header">Unidad Física</div>' + sidebar.join('');
    }
    const totalGridWidth = totalDays * cellWidth;
    const timeline = container.querySelector('.wp-booking-scheduler-timeline');
    if (timeline) {
      const innerWrap = document.createElement('div');
      innerWrap.style.width = totalGridWidth + 'px';
      innerWrap.style.minWidth = '100%';
      while (timeline.firstChild) {
        innerWrap.appendChild(timeline.firstChild);
      }
      timeline.appendChild(innerWrap);
      timeline.addEventListener('scroll', hideSchedulerPopover, { passive: true });
    }
    container.querySelectorAll('.wp-booking-scheduler-cells-row, .wp-booking-scheduler-header').forEach(row => {
      row.style.width = totalGridWidth + 'px';
      row.style.minWidth = totalGridWidth + 'px';
    });
    container.querySelectorAll('.wp-booking-scheduler-reservation-block').forEach(block => {
      const id = block.getAttribute('data-id');
      const unitLabel = block.getAttribute('data-unit-label') || '';
      const physLabel = block.getAttribute('data-phys-name') || '';

      block.addEventListener('mouseenter', function () {
        const booking = allBookings.find(b => b.id == id);
        if (booking) showSchedulerPopover(this, booking, unitLabel, physLabel);
      });
      block.addEventListener('mouseleave', hideSchedulerPopover);
      block.addEventListener('focus', function () {
        const booking = allBookings.find(b => b.id == id);
        if (booking) showSchedulerPopover(this, booking, unitLabel, physLabel);
      });
      block.addEventListener('blur', hideSchedulerPopover);

      block.addEventListener('click', function (e) {
        e.stopPropagation();
        hideSchedulerPopover();
        const booking = allBookings.find(b => b.id == id);
        if (!booking) return;
        if (booking.status === 'blocked') {
          // Bloqueo de mantenimiento: no se puede liberar desde aquí
          if (booking.guest_email === 'mantenimiento@housekeeping.local') {
            alert('🛠️ Esta unidad está en MANTENIMIENTO.\n\nPara liberar este bloqueo, ve a la sección de Limpieza (Housekeeping) y cambia el estado de la unidad.');
            return;
          }
          // Bloqueo manual
          if (confirm('¿Deseas liberar este bloqueo administrativo manual?')) {
            bookingFacilAdminFetch(`bookings/${id}/status`, 'PATCH', {
              status: 'cancelled'
            }).then(data => {
              if (data.success) {
                loadBookings();
              } else {
                alert('Error al liberar: ' + data.message);
              }
            }).catch(err => alert('Error: ' + err.message));
          }
        } else {
          openAssignUnitModal(id);
        }
      });
    });
  }
  if (openAddBlockBtn) {
    openAddBlockBtn.addEventListener('click', () => {
      if (formBlock) formBlock.reset();
      if (modalBlock) modalBlock.style.display = 'flex';
      updateBlockQuantityLimits();
    });
  }
  if (closeBlockBtn) {
    closeBlockBtn.addEventListener('click', () => {
      if (modalBlock) modalBlock.style.display = 'none';
    });
  }
  if (modalBlock) {
    modalBlock.addEventListener('click', e => {
      if (e.target === modalBlock) modalBlock.style.display = 'none';
    });
  }
  if (formBlock) {
    formBlock.addEventListener('submit', function (e) {
      e.preventDefault();
      const unitId = document.getElementById('wp-booking-block-property-id').value;
      const checkin = document.getElementById('wp-booking-block-checkin').value;
      const checkout = document.getElementById('wp-booking-block-checkout').value;
      const quantity = document.getElementById('wp-booking-block-quantity').value;
      const unit = allUnits.find(u => u.id == unitId);
      const propertyId = unit ? unit.propertyId : '1';
      if (unit && Number(quantity) > unit.inventory) {
        alert(`Error: La cantidad de unidades a bloquear (${quantity}) supera el inventario máximo configurado para esta unidad (${unit.inventory}).`);
        return;
      }
      if (feedbackBlock) {
        feedbackBlock.className = 'wp-booking-admin-feedback';
        feedbackBlock.style.display = 'block';
        feedbackBlock.innerHTML = 'Creando bloqueo... <span class="wp-booking-admin-spinner"></span>';
      }
      bookingFacilAdminFetch('bookings/block', 'POST', {
        property_id: propertyId,
        unit_id: unitId,
        checkin,
        checkout,
        quantity: quantity
      }).then(data => {
        if (data.success) {
          if (feedbackBlock) {
            feedbackBlock.className = 'wp-booking-admin-feedback success';
            feedbackBlock.textContent = '¡Fechas bloqueadas correctamente!';
          }
          setTimeout(() => {
            modalBlock.style.display = 'none';
            loadBookings();
          }, 1000);
        } else {
          if (feedbackBlock) {
            feedbackBlock.className = 'wp-booking-admin-feedback error';
            feedbackBlock.textContent = data.message || 'Error al crear bloqueo.';
          }
        }
      }).catch(err => {
        if (feedbackBlock) {
          feedbackBlock.className = 'wp-booking-admin-feedback error';
          feedbackBlock.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }

  // ==========================================
  // RESERVA MANUAL EN MOSTRADOR / WALK-IN
  // ==========================================

  function getLocalDateString(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function loadCachedGuests() {
    bookingFacilAdminFetch('guests', 'GET', { limit: 100 }).then(data => {
      if (data.success && Array.isArray(data.guests)) {
        cachedGuestsList = data.guests;
      } else {
        cachedGuestsList = [];
      }
    }).catch(() => {
      cachedGuestsList = [];
    });
  }

  function getManualSelectedServices() {
    const selected = [];
    if (!manualServicesList) return selected;
    manualServicesList.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
      selected.push({
        name: cb.dataset.name,
        price: Number(cb.dataset.price) || 0,
        chargeType: cb.dataset.chargetype || 'per_stay'
      });
    });
    return selected;
  }

  function calculateExtraServicesTotal(services, nights, totalGuests) {
    let total = 0;
    const items = [];
    services.forEach(s => {
      const p = Number(s.price) || 0;
      const type = s.chargeType || 'per_stay';
      let itemCost = 0;
      let labelDetail = '';
      if (p > 0) {
        if (type === 'per_stay') {
          itemCost = p;
          labelDetail = 'por estadía';
        } else if (type === 'per_night') {
          itemCost = p * nights;
          labelDetail = `${nights} noche(s) × $${p.toLocaleString('es-AR')}`;
        } else if (type === 'per_guest') {
          itemCost = p * totalGuests;
          labelDetail = `${totalGuests} huésped(es) × $${p.toLocaleString('es-AR')}`;
        } else if (type === 'per_guest_per_night') {
          itemCost = p * totalGuests * nights;
          labelDetail = `${totalGuests} huésped(es) × ${nights} noche(s) × $${p.toLocaleString('es-AR')}`;
        }
      }
      total += itemCost;
      items.push({
        name: s.name,
        cost: itemCost,
        labelDetail
      });
    });
    return { total, items };
  }

  function updateManualUnitServicesAndPhysical(unitId) {
    if (!unitId) {
      if (manualServicesWrapper) manualServicesWrapper.style.display = 'none';
      if (manualPhysicalUnitSelect) {
        manualPhysicalUnitSelect.innerHTML = '<option value="">Asignar más tarde (Automático)</option>';
      }
      return;
    }
    const unit = allUnits.find(u => u.id == unitId);
    if (!unit) return;

    if (manualPropertyIdInput) {
      manualPropertyIdInput.value = unit.propertyId || '';
    }

    // Cargar servicios extras configurados
    if (manualServicesWrapper && manualServicesList) {
      let unitServices = [];
      try {
        unitServices = typeof unit.services === 'string' ? JSON.parse(unit.services || '[]') : (unit.services || []);
      } catch (e) {
        unitServices = [];
      }
      const paidServices = unitServices.filter(s => s && s.name);
      if (paidServices.length > 0) {
        manualServicesWrapper.style.display = 'block';
        manualServicesList.innerHTML = '';
        paidServices.forEach(s => {
          const sName = s.name;
          const sPrice = Number(s.price) || 0;
          const sType = s.chargeType || 'per_stay';
          const typeLabel = sType === 'per_night' ? 'por noche' : sType === 'per_guest' ? 'por huésped' : sType === 'per_guest_per_night' ? 'por huésped / noche' : 'por estadía';
          const priceFormatted = sPrice > 0 ? `$${sPrice.toLocaleString('es-AR')} (${typeLabel})` : 'Incluido';

          const itemDiv = document.createElement('div');
          itemDiv.className = 'wp-booking-service-checkbox-item';
          itemDiv.innerHTML = `
            <label>
              <input type="checkbox" data-name="${escapeHtml(sName)}" data-price="${sPrice}" data-chargetype="${escapeHtml(sType)}" class="wp-booking-manual-service-cb" />
              <span><strong>${escapeHtml(sName)}</strong> <small class="text-muted">+${priceFormatted}</small></span>
            </label>
          `;
          itemDiv.querySelector('input').addEventListener('change', () => {
            renderQuoteSummaryFromCurrent();
          });
          manualServicesList.appendChild(itemDiv);
        });
      } else {
        manualServicesWrapper.style.display = 'none';
        manualServicesList.innerHTML = '';
      }
    }

    // Cargar unidades físicas disponibles
    updateManualPhysicalUnitsAvailability();
  }

  function updateManualPhysicalUnitsAvailability() {
    if (!manualPhysicalUnitSelect || !manualUnitSelect) return;
    const unitId = manualUnitSelect.value;
    const unit = allUnits.find(u => u.id == unitId);
    const checkin = manualCheckinInput ? manualCheckinInput.value : '';
    const checkout = manualCheckoutInput ? manualCheckoutInput.value : '';

    manualPhysicalUnitSelect.innerHTML = '<option value="">Asignar más tarde (Automático)</option>';
    if (!unit) return;

    let unitNames = [];
    try {
      unitNames = typeof unit.unit_names === 'string' ? JSON.parse(unit.unit_names || '[]') : (unit.unit_names || []);
    } catch (e) {
      unitNames = [];
    }
    if (!Array.isArray(unitNames) || unitNames.length === 0) {
      const count = Number(unit.inventory) || 1;
      for (let i = 1; i <= count; i++) {
        unitNames.push(`Unidad ${i}`);
      }
    }

    // Detectar cuáles unidades físicas ya están ocupadas en estas fechas
    const occupiedNames = [];
    if (checkin && checkout && allBookings.length > 0) {
      allBookings.forEach(b => {
        if (Number(b.accommodation_unit_id) === Number(unit.id) && b.status !== 'cancelled' && b.assigned_unit_name) {
          if (b.checkin < checkout && b.checkout > checkin) {
            occupiedNames.push(b.assigned_unit_name);
          }
        }
      });
    }

    unitNames.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      const isOccupied = occupiedNames.includes(name);
      if (isOccupied) {
        opt.textContent = `${name} ⚠️ (Ocupada en estas fechas)`;
        opt.disabled = true;
      } else {
        opt.textContent = `🟢 ${name} (Libre)`;
      }
      manualPhysicalUnitSelect.appendChild(opt);
    });
  }

  function refreshAllUnitsAvailabilityAndQuote() {
    if (!manualCheckinInput || !manualCheckoutInput) return;
    const checkin = manualCheckinInput.value;
    const checkout = manualCheckoutInput.value;
    const adults = manualAdultsInput ? Number(manualAdultsInput.value) || 2 : 2;
    const children = manualChildrenInput ? Number(manualChildrenInput.value) || 0 : 0;
    const propertyId = manualPropertyIdInput ? manualPropertyIdInput.value || '1' : '1';

    if (!checkin || !checkout) return;

    if (checkin >= checkout) {
      const inDate = new Date(checkin + 'T00:00:00');
      const nextDay = new Date(inDate);
      nextDay.setDate(nextDay.getDate() + 1);
      manualCheckoutInput.value = getLocalDateString(nextDay);
    }

    const validCheckin = manualCheckinInput.value;
    const validCheckout = manualCheckoutInput.value;

    if (manualQuotePreview) {
      manualQuotePreview.innerHTML = 'Verificando disponibilidad de unidades... <span class="wp-booking-admin-spinner"></span>';
    }

    bookingFacilAdminFetch(`properties/${propertyId}/search`, 'POST', {
      checkin: validCheckin,
      checkout: validCheckout,
      adults,
      children
    }).then(data => {
      const searchResults = data && data.success && Array.isArray(data.results) ? data.results : [];
      const unavailableList = data && Array.isArray(data.unavailable_units) ? data.unavailable_units : [];
      const currentSelectedUnitId = manualUnitSelect ? manualUnitSelect.value : '';
      let hasAvailableSelected = false;

      // Estado por unidad: disponible (con precio) o no disponible (con motivo)
      manualUnitStatus = {};
      allUnits.forEach(u => {
        const match = searchResults.find(r => Number(r.id) === Number(u.id));
        const why = unavailableList.find(x => Number(x.id) === Number(u.id));
        if (match && match.available && match.total_price !== null) {
          manualUnitStatus[u.id] = { available: true, price: Number(match.total_price) };
        } else {
          manualUnitStatus[u.id] = {
            available: false,
            reason: why || { code: 'unknown', overridable: false, message: 'No disponible para las fechas seleccionadas.' }
          };
        }
      });

      if (manualUnitSelect) {
        manualUnitSelect.innerHTML = '';
        allUnits.forEach(u => {
          const st = manualUnitStatus[u.id];
          const opt = document.createElement('option');
          opt.value = u.id;
          opt.textContent = st.available ? `${u.name} — Disponible` : `${u.name} — ${st.reason.message}`;
          manualUnitSelect.appendChild(opt);
          if (st.available && Number(u.id) === Number(currentSelectedUnitId)) hasAvailableSelected = true;
        });

        // Si la unidad actual no está disponible, elegir la primera disponible (el operador puede elegir otra a mano)
        if (!hasAvailableSelected) {
          const firstAvailable = allUnits.find(u => manualUnitStatus[u.id].available);
          if (firstAvailable) {
            manualUnitSelect.value = firstAvailable.id;
          } else if (currentSelectedUnitId && allUnits.some(u => Number(u.id) === Number(currentSelectedUnitId))) {
            manualUnitSelect.value = currentSelectedUnitId;
          } else if (allUnits.length > 0) {
            manualUnitSelect.value = allUnits[0].id;
          }
        } else {
          manualUnitSelect.value = currentSelectedUnitId;
        }

        renderManualUnitCards();
        updateManualUnitServicesAndPhysical(manualUnitSelect.value);
      }

      calculateManualQuote();
    }).catch(() => {
      calculateManualQuote();
    });
  }

  function renderManualUnitCards() {
    if (!manualUnitCards || !manualUnitSelect) return;
    const selectedId = manualUnitSelect.value;
    manualUnitCards.innerHTML = '';
    allUnits.forEach(u => {
      const st = manualUnitStatus[u.id];
      if (!st) return;
      const isSelected = Number(u.id) === Number(selectedId);
      const cap = u.capacity ? u.capacity.adults : u.adultsCapacity || 2;
      const capKids = u.capacity ? u.capacity.children : u.childrenCapacity || 0;
      const card = document.createElement('div');
      card.className = 'wp-booking-unit-card ' + (st.available ? 'is-available' : 'is-unavailable') + (isSelected ? ' is-selected' : '');
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      card.tabIndex = 0;
      card.dataset.unitId = u.id;
      let statusHtml;
      if (st.available) {
        statusHtml = `<span class="wp-booking-unit-card-badge ok">🟢 Disponible</span><span class="wp-booking-unit-card-price">$${st.price.toLocaleString('es-AR')} total</span>`;
      } else {
        const tag = st.reason.overridable ? 'Reservable bajo responsabilidad' : 'No reservable';
        statusHtml = `<span class="wp-booking-unit-card-badge no">🔴 Sin disponibilidad</span>` +
          `<span class="wp-booking-unit-card-reason">${escapeHtml(st.reason.message)}</span>` +
          `<span class="wp-booking-unit-card-hint ${st.reason.overridable ? 'warn' : ''}">${tag}</span>`;
      }
      card.innerHTML = `<div class="wp-booking-unit-card-head"><strong>${escapeHtml(u.name)}</strong><small>👥 ${cap} ad.${capKids ? ' + ' + capKids + ' niños' : ''}</small></div>${statusHtml}`;
      const choose = () => {
        manualUnitSelect.value = u.id;
        manualUnitSelect.dispatchEvent(new Event('change'));
        renderManualUnitCards();
      };
      card.addEventListener('click', choose);
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
      manualUnitCards.appendChild(card);
    });
  }

  function debounceCalculateManualQuote() {
    if (manualQuoteDebounce) clearTimeout(manualQuoteDebounce);
    manualQuoteDebounce = setTimeout(calculateManualQuote, 300);
  }

  function calculateManualQuote() {
    if (!manualQuotePreview || !manualUnitSelect) return;
    const unitId = manualUnitSelect.value;
    const checkin = manualCheckinInput ? manualCheckinInput.value : '';
    const checkout = manualCheckoutInput ? manualCheckoutInput.value : '';
    const adults = manualAdultsInput ? Number(manualAdultsInput.value) || 2 : 2;
    const children = manualChildrenInput ? Number(manualChildrenInput.value) || 0 : 0;
    const quantity = manualQuantityInput ? Number(manualQuantityInput.value) || 1 : 1;

    if (!unitId || !checkin || !checkout) {
      manualQuotePreview.innerHTML = '<div class="wp-booking-quote-empty-msg">Selecciona fechas y unidad habitacional para cotizar automáticamente.</div>';
      if (manualSaveBtn) manualSaveBtn.disabled = true;
      return;
    }

    if (checkin >= checkout) {
      manualQuotePreview.innerHTML = '<div class="wp-booking-quote-error-msg">⚠️ La fecha de check-out debe ser posterior al check-in.</div>';
      if (manualSaveBtn) manualSaveBtn.disabled = true;
      return;
    }

    const unit = allUnits.find(u => u.id == unitId);
    const propertyId = unit ? unit.propertyId : (manualPropertyIdInput ? manualPropertyIdInput.value : '1');
    const extraServices = getManualSelectedServices();

    manualQuotePreview.innerHTML = 'Cotizando estadía... <span class="wp-booking-admin-spinner"></span>';

    bookingFacilAdminFetch('bookings/check-quote', 'POST', {
      property_id: propertyId,
      unit_id: unitId,
      checkin,
      checkout,
      adults,
      children,
      quantity,
      extra_services: extraServices,
      admin_preview: true
    }).then(data => {
      if (data.success) {
        currentManualQuote = data;
        updateManualPhysicalUnitsAvailability();
        renderQuoteSummaryFromCurrent();
      } else {
        manualQuotePreview.innerHTML = `<div class="wp-booking-quote-error-msg">Error al cotizar: ${escapeHtml(data.message || 'Error desconocido')}</div>`;
        if (manualSaveBtn) manualSaveBtn.disabled = true;
      }
    }).catch(err => {
      manualQuotePreview.innerHTML = `<div class="wp-booking-quote-error-msg">Error de conexión: ${escapeHtml(err.message)}</div>`;
      if (manualSaveBtn) manualSaveBtn.disabled = true;
    });
  }

  function renderQuoteSummaryFromCurrent() {
    if (!currentManualQuote || !manualQuotePreview) return;
    const data = currentManualQuote;
    const adults = manualAdultsInput ? Number(manualAdultsInput.value) || 2 : 2;
    const children = manualChildrenInput ? Number(manualChildrenInput.value) || 0 : 0;
    const totalGuests = adults + children;
    const nightsCount = data.nights || 1;
    const baseAccommodation = Number(data.total_price) || 0;

    const selectedServices = getManualSelectedServices();
    const { total: extraServicesTotal, items: extraItems } = calculateExtraServicesTotal(selectedServices, nightsCount, totalGuests);
    const finalGrandTotal = baseAccommodation + extraServicesTotal;

    // Aviso (no bloqueante) para carga de reservas atrasadas
    const checkinVal = manualCheckinInput ? manualCheckinInput.value : '';
    const isPastCheckin = checkinVal && checkinVal < getLocalDateString(new Date());
    const pastNoticeHtml = isPastCheckin
      ? `<div class="wp-booking-quote-past-notice">🕓 Estás cargando una reserva con ingreso anterior a hoy (${escapeHtml(checkinVal.split('-').reverse().join('/'))}). Se registrará como carga atrasada.</div>`
      : '';

    const unav = data.unavailability;
    const forceable = !data.available && !!unav && unav.overridable === true && data.has_full_coverage !== false;
    currentManualForced = forceable;

    const overrideWarningHtml = forceable ? `
      <div class="wp-booking-quote-override-warning">
        <strong>⚠️ Reserva fuera de la disponibilidad validada por el sistema</strong>
        <p>${escapeHtml(unav.message)}</p>
        <p>Podés registrar la reserva de todos modos. Es responsabilidad del operador verificar la disponibilidad real del establecimiento y asignar manualmente a los pasajeros en la reserva (unidad física, fechas o alojamiento alternativo), evitando superposiciones con otras estadías.</p>
      </div>` : '';

    if (data.available || forceable) {
      let extrasHtml = '';
      if (extraItems.length > 0) {
        extrasHtml = '<div class="wp-booking-quote-extras-list">';
        extraItems.forEach(it => {
          extrasHtml += `<p>• ${escapeHtml(it.name)} ${it.labelDetail ? `<small class="text-muted">(${escapeHtml(it.labelDetail)})</small>` : ''}: <strong>+$${it.cost.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</strong></p>`;
        });
        extrasHtml += '</div>';
      }

      manualQuotePreview.innerHTML = pastNoticeHtml + overrideWarningHtml + `
        <div class="wp-booking-quote-card-success">
          <div class="wp-booking-quote-header">
            <strong>${forceable ? '⚠️ Cotización de la estadía' : '✅ ¡Estadía Disponible!'} (${nightsCount} noche${nightsCount !== 1 ? 's' : ''})</strong>
            <span class="wp-booking-badge-success">${forceable ? 'Sin disponibilidad' : 'Disponible'}</span>
          </div>
          <div class="wp-booking-quote-body">
            <p>• Alojamiento (${nightsCount} noche${nightsCount !== 1 ? 's' : ''}): <strong>$${baseAccommodation.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</strong></p>
            ${extrasHtml}
            <div class="wp-booking-quote-total-line">
              <span>Total a Cobrar:</span>
              <strong>$${finalGrandTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>
        </div>
      `;
      currentManualGrandTotal = finalGrandTotal;
      if (manualSaveBtn) manualSaveBtn.disabled = false;
      updateManualPaymentAmount(finalGrandTotal);
      updateManualFinancialSummary();
    } else {
      currentManualGrandTotal = 0;
      const noRates = data.has_full_coverage === false;
      const blockMsg = unav && unav.message ? `<br><small>${escapeHtml(unav.message)}</small>` : '';
      manualQuotePreview.innerHTML = pastNoticeHtml + (!noRates && !forceable && unav ? `
        <div class="wp-booking-quote-card-error">
          <strong>⚠️ No se puede registrar esta reserva</strong>${blockMsg}
        </div>
      ` : noRates ? `
        <div class="wp-booking-quote-card-error">
          <strong>⚠️ No hay tarifas cargadas</strong> para todas las noches seleccionadas.${blockMsg}<br>
          <small>Cargá una tarifa que cubra esas fechas en "Tarifas" para poder registrar la reserva${isPastCheckin ? ' (también aplica a fechas pasadas)' : ''}.</small>
        </div>
      ` : `
        <div class="wp-booking-quote-card-error">
          <strong>⚠️ Sin disponibilidad suficiente</strong> para las fechas solicitadas.<br>
          <small>Capacidad disponible en este período: ${data.available_count !== undefined ? data.available_count : 0} unidad(es).</small>
        </div>
      `);
      if (manualSaveBtn) manualSaveBtn.disabled = true;
      updateManualFinancialSummary();
    }
  }

  function updateManualFinancialSummary() {
    if (!manualSummaryTotal || !manualSummaryPay || !manualSummaryBalance) return;
    const mode = manualPaymentModeSelect ? manualPaymentModeSelect.value : 'full';
    let payAmount = manualPayAmountInput ? Number(manualPayAmountInput.value) || 0 : 0;
    if (mode === 'none') {
      payAmount = 0;
    }
    const total = currentManualGrandTotal || 0;
    const pendingBalance = Math.max(0, total - payAmount);

    manualSummaryTotal.textContent = '$' + total.toLocaleString('es-AR', { minimumFractionDigits: 2 });
    manualSummaryPay.textContent = '$' + payAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 });

    if (pendingBalance <= 0 && total > 0) {
      manualSummaryBalance.textContent = '$0,00 (Saldado)';
      manualSummaryBalance.style.color = '#34d399';
      if (manualSummaryBalanceBox) manualSummaryBalanceBox.style.background = 'rgba(16, 185, 129, 0.12)';
    } else {
      manualSummaryBalance.textContent = '$' + pendingBalance.toLocaleString('es-AR', { minimumFractionDigits: 2 });
      manualSummaryBalance.style.color = (pendingBalance === total && total > 0) ? '#ef4444' : '#f59e0b';
      if (manualSummaryBalanceBox) {
        manualSummaryBalanceBox.style.background = (pendingBalance === total && total > 0) ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)';
      }
    }

    if (manualZeroWarning) {
      if (mode !== 'none' && payAmount <= 0 && total > 0) {
        manualZeroWarning.style.display = 'block';
      } else {
        manualZeroWarning.style.display = 'none';
      }
    }
  }

  function updateManualPaymentAmount(grandTotal, force = false) {
    if (!manualPaymentModeSelect || !manualPayAmountInput) return;
    const mode = manualPaymentModeSelect.value;
    if (mode === 'full') {
      manualPayAmountInput.value = grandTotal > 0 ? grandTotal.toFixed(2) : '0.00';
    } else if (mode === 'partial') {
      const half = Math.round((grandTotal * 0.5) * 100) / 100;
      if (force || !manualPayAmountInput.value || Number(manualPayAmountInput.value) <= 0 || Number(manualPayAmountInput.value) === grandTotal) {
        manualPayAmountInput.value = half > 0 ? half.toFixed(2) : '0.00';
      }
    } else {
      manualPayAmountInput.value = '0.00';
    }
    updateManualFinancialSummary();
  }

  function handleManualPaymentModeChange() {
    if (!manualPaymentModeSelect) return;
    const mode = manualPaymentModeSelect.value;
    const totalFormatted = currentManualGrandTotal > 0 ? '$' + currentManualGrandTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 }) : 'el total';

    if (mode === 'none') {
      if (manualPaymentDetailsBox) manualPaymentDetailsBox.style.display = 'none';
      if (manualPaymentModeHint) {
        manualPaymentModeHint.innerHTML = '⏳ <strong>Sin Pago Ahora:</strong> No se cobra dinero en este momento ($0,00). La estadía quedará con saldo pendiente del 100% para cobrar en el check-in o check-out.';
        manualPaymentModeHint.style.borderLeftColor = '#94a3b8';
      }
      if (manualPayAmountInput) manualPayAmountInput.value = '0.00';
    } else if (mode === 'partial') {
      if (manualPaymentDetailsBox) manualPaymentDetailsBox.style.display = 'block';
      if (manualPaymentModeHint) {
        manualPaymentModeHint.innerHTML = '💳 <strong>Pago Parcial / Seña:</strong> Se registra un anticipo ahora. El saldo restante quedará pendiente en el Folio para cobrar más adelante.';
        manualPaymentModeHint.style.borderLeftColor = '#38bdf8';
      }
      if (manualPaymentAmountHint) {
        manualPaymentAmountHint.textContent = 'Monto cobrado ahora en concepto de seña o adelanto (sugerido 50%, puedes editarlo libremente).';
      }
      updateManualPaymentAmount(currentManualGrandTotal, true);
    } else {
      // full
      if (manualPaymentDetailsBox) manualPaymentDetailsBox.style.display = 'block';
      if (manualPaymentModeHint) {
        manualPaymentModeHint.innerHTML = `💵 <strong>Pago Total:</strong> El huésped abona el 100% de la estadía ahora (${totalFormatted}). El saldo pendiente quedará saldado ($0,00).`;
        manualPaymentModeHint.style.borderLeftColor = '#34d399';
      }
      if (manualPaymentAmountHint) {
        manualPaymentAmountHint.textContent = 'Importe total cobrado en este acto. Se autocompleta con el valor total cotizado de la estadía.';
      }
      updateManualPaymentAmount(currentManualGrandTotal, true);
    }
    updateManualFinancialSummary();
  }

  function selectManualGuest(guest) {
    if (!guest) return;
    if (manualGuestIdInput) manualGuestIdInput.value = guest.id || '';
    if (manualGuestNameInput) manualGuestNameInput.value = guest.name || '';
    if (manualGuestEmailInput) manualGuestEmailInput.value = guest.email || '';
    if (manualGuestPhoneInput) manualGuestPhoneInput.value = guest.phone || '';
    if (manualDocTypeSelect && guest.documentType) manualDocTypeSelect.value = guest.documentType;
    if (manualDocNumberInput) manualDocNumberInput.value = guest.documentNumber || '';
    if (manualGuestNotesInput) manualGuestNotesInput.value = guest.notes || '';

    if (manualGuestSearchInput) {
      manualGuestSearchInput.value = `${guest.name} (${guest.documentNumber ? 'DNI: ' + guest.documentNumber : guest.email})`;
    }
    hideManualSearchResults();
    if (manualClearGuestBtn) manualClearGuestBtn.style.display = 'inline-block';
  }

  function clearManualGuestSelection() {
    if (manualGuestIdInput) manualGuestIdInput.value = '';
    if (manualGuestNameInput) manualGuestNameInput.value = '';
    if (manualGuestEmailInput) manualGuestEmailInput.value = '';
    if (manualGuestPhoneInput) manualGuestPhoneInput.value = '';
    if (manualDocNumberInput) manualDocNumberInput.value = '';
    if (manualGuestNotesInput) manualGuestNotesInput.value = '';
    if (manualGuestSearchInput) manualGuestSearchInput.value = '';
    hideManualSearchResults();
    if (manualClearGuestBtn) manualClearGuestBtn.style.display = 'none';
  }

  function initManualDatePickers() {
    if (typeof flatpickr === 'undefined') return;

    if (manualCheckinInput) {
      if (manualCheckinInput._flatpickr) {
        manualCheckinInput._flatpickr.destroy();
      }
      manualCheckinFp = flatpickr(manualCheckinInput, {
        locale: 'es',
        dateFormat: 'Y-m-d',
        altInput: true,
        altFormat: 'd/m/Y',
        allowInput: false,
        // Sin fecha mínima: los propietarios necesitan cargar reservas atrasadas (fechas anteriores a hoy)
        onChange: function (selectedDates) {
          if (selectedDates.length > 0 && manualCheckoutFp) {
            const nextDay = new Date(selectedDates[0]);
            nextDay.setDate(nextDay.getDate() + 1);
            manualCheckoutFp.set('minDate', nextDay);
            if (!manualCheckoutFp.selectedDates.length || manualCheckoutFp.selectedDates[0] <= selectedDates[0]) {
              manualCheckoutFp.setDate(nextDay, true);
            }
          }
          refreshAllUnitsAvailabilityAndQuote();
        }
      });
    }

    if (manualCheckoutInput) {
      if (manualCheckoutInput._flatpickr) {
        manualCheckoutInput._flatpickr.destroy();
      }
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      manualCheckoutFp = flatpickr(manualCheckoutInput, {
        locale: 'es',
        dateFormat: 'Y-m-d',
        altInput: true,
        altFormat: 'd/m/Y',
        allowInput: false,
        minDate: tomorrow,
        onChange: function (selectedDates) {
          if (selectedDates.length > 0 && manualCheckinFp && manualCheckinFp.selectedDates.length > 0) {
            if (selectedDates[0] <= manualCheckinFp.selectedDates[0]) {
              const nextDay = new Date(manualCheckinFp.selectedDates[0]);
              nextDay.setDate(nextDay.getDate() + 1);
              manualCheckoutFp.setDate(nextDay, true);
            }
          }
          refreshAllUnitsAvailabilityAndQuote();
        }
      });
    }
  }

  function openManualBookingModal() {
    if (formManual) formManual.reset();
    clearManualGuestSelection();
    if (feedbackManual) {
      feedbackManual.style.display = 'none';
      feedbackManual.className = 'wbf-style-3e5d36cc';
      feedbackManual.textContent = '';
    }

    // Inicializar o resetear Flatpickr con bloqueo estricto de fechas
    initManualDatePickers();

    // Fechas por defecto: hoy y mañana (formato local)
    const today = new Date();
    const todayStr = getLocalDateString(today);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const tomorrowStr = getLocalDateString(tomorrow);

    if (manualCheckinFp) {
      manualCheckinFp.setDate(today, false);
    } else if (manualCheckinInput) {
      manualCheckinInput.removeAttribute('min');
      manualCheckinInput.value = todayStr;
    }

    if (manualCheckoutFp) {
      manualCheckoutFp.set('minDate', tomorrow);
      manualCheckoutFp.setDate(tomorrow, false);
    } else if (manualCheckoutInput) {
      manualCheckoutInput.min = tomorrowStr;
      manualCheckoutInput.value = tomorrowStr;
    }

    if (manualAdultsInput) manualAdultsInput.value = 2;
    if (manualChildrenInput) manualChildrenInput.value = 0;
    if (manualQuantityInput) manualQuantityInput.value = 1;
    if (manualPaymentModeSelect) manualPaymentModeSelect.value = 'full';
    currentManualGrandTotal = 0;
    handleManualPaymentModeChange();
    updateManualFinancialSummary();

    loadCachedGuests();
    refreshAllUnitsAvailabilityAndQuote();

    if (modalManual) modalManual.style.display = 'flex';
  }

  function closeManualBookingModal() {
    if (modalManual) modalManual.style.display = 'none';
    hideManualSearchResults();
  }

  // Event Listeners Modal Reserva Manual
  if (openAddManualBtn) {
    openAddManualBtn.addEventListener('click', openManualBookingModal);
  }
  if (closeManualBtn) {
    closeManualBtn.addEventListener('click', closeManualBookingModal);
  }
  if (cancelManualBtn) {
    cancelManualBtn.addEventListener('click', closeManualBookingModal);
  }
  if (modalManual) {
    modalManual.addEventListener('click', e => {
      if (e.target === modalManual) closeManualBookingModal();
    });
  }

  if (manualClearGuestBtn) {
    manualClearGuestBtn.addEventListener('click', clearManualGuestSelection);
  }

  // Si la estadía ya finalizó (carga atrasada), no tiene sentido enviar la confirmación al huésped
  function isManualStayFinished() {
    const out = manualCheckoutInput ? manualCheckoutInput.value : '';
    return !!out && out <= getLocalDateString(new Date());
  }

  if (manualGuestEmailInput && manualSendGuestEmailCheck) {
    manualGuestEmailInput.addEventListener('input', function () {
      if (this.value.trim().length > 0 && !isManualStayFinished()) {
        manualSendGuestEmailCheck.checked = true;
      }
    });
  }

  [manualCheckinInput, manualCheckoutInput].forEach(input => {
    if (input && manualSendGuestEmailCheck) {
      input.addEventListener('change', function () {
        if (isManualStayFinished()) manualSendGuestEmailCheck.checked = false;
      });
    }
  });

  function showManualSearchResults() {
    if (!manualSearchResults) return;
    manualSearchResults.classList.remove('wp-booking-hidden');
    manualSearchResults.style.display = 'block';
  }

  function hideManualSearchResults() {
    if (!manualSearchResults) return;
    manualSearchResults.classList.add('wp-booking-hidden');
    manualSearchResults.style.display = 'none';
  }

  function renderManualGuestResults(list) {
    if (!manualSearchResults) return;
    if (list && list.length > 0) {
      manualSearchResults.innerHTML = '';
      list.slice(0, 8).forEach(g => {
        const item = document.createElement('div');
        item.className = 'wp-booking-guest-search-item';
        const docText = g.documentNumber ? `Doc: ${g.documentNumber}` : 'Sin Doc';
        const contactText = g.phone || g.email || '';
        item.innerHTML = `
          <strong>${escapeHtml(g.name)}</strong>
          <small>${escapeHtml(docText)} | ${escapeHtml(contactText)}</small>
        `;
        item.addEventListener('click', () => {
          selectManualGuest(g);
          hideManualSearchResults();
        });
        manualSearchResults.appendChild(item);
      });
      showManualSearchResults();
    } else {
      manualSearchResults.innerHTML = '<div class="wp-booking-guest-search-empty">No se encontraron huéspedes registrados. Completa los campos para crear uno nuevo.</div>';
      showManualSearchResults();
    }
  }

  if (manualGuestSearchInput && manualSearchResults) {
    manualGuestSearchInput.addEventListener('input', function () {
      const qRaw = this.value.trim();
      const q = qRaw.toLowerCase();
      if (manualGuestSearchDebounce) clearTimeout(manualGuestSearchDebounce);
      if (q.length < 2) {
        hideManualSearchResults();
        return;
      }
      manualGuestSearchDebounce = setTimeout(() => {
        console.log('[Booking Fácil] Buscando huésped en CRM:', qRaw);
        const qNorm = q.replace(/[^a-z0-9]/g, '');
        const localMatches = cachedGuestsList.filter(g => {
          const nameMatch = g.name && g.name.toLowerCase().includes(q);
          const emailMatch = g.email && g.email.toLowerCase().includes(q);
          const phoneMatch = g.phone && (g.phone.toLowerCase().replace(/[^a-z0-9]/g, '').includes(qNorm) || g.phone.includes(qRaw));
          const docMatch = g.documentNumber && (g.documentNumber.toLowerCase().replace(/[^a-z0-9]/g, '').includes(qNorm) || g.documentNumber.includes(qRaw));
          return nameMatch || emailMatch || phoneMatch || docMatch;
        });

        if (localMatches.length > 0) {
          console.log('[Booking Fácil] Huéspedes encontrados en caché:', localMatches.length);
          renderManualGuestResults(localMatches);
        }

        // Búsqueda en backend
        bookingFacilAdminFetch('guests', 'GET', { search: qRaw, limit: 10 })
          .then(data => {
            console.log('[Booking Fácil] Resultados backend búsqueda huéspedes:', data);
            if (data && data.success && Array.isArray(data.guests)) {
              if (data.guests.length > 0) {
                renderManualGuestResults(data.guests);
              } else if (localMatches.length === 0) {
                renderManualGuestResults([]);
              }
            } else if (localMatches.length === 0) {
              renderManualGuestResults([]);
            }
          })
          .catch(err => {
            console.error('[Booking Fácil] Error al buscar huéspedes:', err);
            if (localMatches.length === 0) {
              renderManualGuestResults([]);
            }
          });
      }, 250);
    });

    document.addEventListener('click', e => {
      if (!manualGuestSearchInput.contains(e.target) && !manualSearchResults.contains(e.target)) {
        hideManualSearchResults();
      }
    });
  }

  // Inicializar DatePickers manuales al cargar
  initManualDatePickers();

  if (manualUnitSelect) {
    manualUnitSelect.addEventListener('change', function () {
      renderManualUnitCards();
      updateManualUnitServicesAndPhysical(this.value);
      debounceCalculateManualQuote();
    });
  }

  if (manualCheckinInput) {
    manualCheckinInput.addEventListener('change', function () {
      const todayStr = getLocalDateString(new Date());
      const inVal = this.value || todayStr;
      const inDate = new Date(inVal + 'T00:00:00');
      const nextDay = new Date(inDate);
      nextDay.setDate(nextDay.getDate() + 1);
      const minCheckoutStr = getLocalDateString(nextDay);

      if (manualCheckoutInput) {
        manualCheckoutInput.min = minCheckoutStr;
        if (!manualCheckoutInput.value || manualCheckoutInput.value <= inVal) {
          manualCheckoutInput.value = minCheckoutStr;
        }
      }
      refreshAllUnitsAvailabilityAndQuote();
    });
  }

  if (manualCheckoutInput) {
    manualCheckoutInput.addEventListener('change', function () {
      const todayStr = getLocalDateString(new Date());
      const inVal = manualCheckinInput ? (manualCheckinInput.value || todayStr) : todayStr;
      const inDate = new Date(inVal + 'T00:00:00');
      const nextDay = new Date(inDate);
      nextDay.setDate(nextDay.getDate() + 1);
      const minCheckoutStr = getLocalDateString(nextDay);
      this.min = minCheckoutStr;

      if (!this.value || this.value <= inVal) {
        this.value = minCheckoutStr;
      }
      refreshAllUnitsAvailabilityAndQuote();
    });
  }

  [manualAdultsInput, manualChildrenInput, manualQuantityInput].forEach(el => {
    if (el) el.addEventListener('change', refreshAllUnitsAvailabilityAndQuote);
  });

  if (manualPaymentModeSelect) {
    manualPaymentModeSelect.addEventListener('change', handleManualPaymentModeChange);
  }

  if (manualPayAmountInput) {
    manualPayAmountInput.addEventListener('input', updateManualFinancialSummary);
    manualPayAmountInput.addEventListener('change', updateManualFinancialSummary);
  }

  if (formManual) {
    formManual.addEventListener('submit', function (e) {
      e.preventDefault();
      const guestName = manualGuestNameInput ? manualGuestNameInput.value.trim() : '';
      const guestEmail = manualGuestEmailInput ? manualGuestEmailInput.value.trim() : '';
      const guestPhone = manualGuestPhoneInput ? manualGuestPhoneInput.value.trim() : '';
      const docType = manualDocTypeSelect ? manualDocTypeSelect.value : 'DNI';
      const docNumber = manualDocNumberInput ? manualDocNumberInput.value.trim() : '';
      const guestNotes = manualGuestNotesInput ? manualGuestNotesInput.value.trim() : '';
      const guestId = manualGuestIdInput && manualGuestIdInput.value ? Number(manualGuestIdInput.value) : null;

      const unitId = manualUnitSelect ? manualUnitSelect.value : '';
      const unit = allUnits.find(u => u.id == unitId);
      const propertyId = unit ? unit.propertyId : (manualPropertyIdInput ? manualPropertyIdInput.value : '1');
      const checkin = manualCheckinInput ? manualCheckinInput.value : '';
      const checkout = manualCheckoutInput ? manualCheckoutInput.value : '';
      const adults = manualAdultsInput ? Number(manualAdultsInput.value) || 2 : 2;
      const children = manualChildrenInput ? Number(manualChildrenInput.value) || 0 : 0;
      const quantity = manualQuantityInput ? Number(manualQuantityInput.value) || 1 : 1;
      const assignedUnitName = manualPhysicalUnitSelect && manualPhysicalUnitSelect.value ? manualPhysicalUnitSelect.value : null;

      const extraServices = getManualSelectedServices();
      const paymentMode = manualPaymentModeSelect ? manualPaymentModeSelect.value : 'full';
      const payAmount = manualPayAmountInput ? Number(manualPayAmountInput.value) || 0 : 0;
      const payMethod = manualPayMethodSelect ? manualPayMethodSelect.value : 'efectivo';
      const payRef = manualPayRefInput ? manualPayRefInput.value.trim() : '';
      const payNotes = manualPayNotesInput ? manualPayNotesInput.value.trim() : '';

      if (!unitId || !checkin || !checkout || !guestName || !guestPhone) {
        if (feedbackManual) {
          feedbackManual.className = 'wp-booking-admin-feedback error';
          feedbackManual.style.display = 'block';
          feedbackManual.textContent = 'Por favor complete todos los campos obligatorios (*) marcados.';
        }
        return;
      }

      // Carga atrasada: se permite registrar reservas con ingreso anterior a hoy, previa confirmación
      const todayStr = getLocalDateString(new Date());
      if (checkin < todayStr) {
        const fmt = s => s.split('-').reverse().join('/');
        const stayFinished = checkout <= todayStr;
        const pastMsg = `Estás registrando una reserva con fecha de ingreso anterior a hoy:\n\n` +
          `Check-in: ${fmt(checkin)}  →  Check-out: ${fmt(checkout)}\n` +
          (stayFinished ? `\nLa estadía ya finalizó.` : `\nLa estadía está en curso.`) +
          `\n\n¿Confirmás la carga de esta reserva atrasada?`;
        if (!confirm(pastMsg)) return;
      }

      if (checkout <= checkin) {
        if (feedbackManual) {
          feedbackManual.className = 'wp-booking-admin-feedback error';
          feedbackManual.style.display = 'block';
          feedbackManual.textContent = 'La fecha de check-out debe ser posterior al check-in.';
        }
        return;
      }

      if (currentManualForced) {
        const reasonTxt = currentManualQuote && currentManualQuote.unavailability ? currentManualQuote.unavailability.message : 'La unidad no tiene disponibilidad para el período seleccionado.';
        const forceMsg = `ATENCIÓN: RESERVA SIN DISPONIBILIDAD VALIDADA\n\n` +
          `El sistema indica que esta unidad no está disponible para el período seleccionado:\n• ${reasonTxt}\n\n` +
          `Si continúa, la reserva se registrará de todos modos. Es responsabilidad del operador verificar la disponibilidad real del establecimiento y asignar a los pasajeros en la reserva (unidad física, fechas o alojamiento alternativo) para evitar superposiciones con otras estadías.\n\n` +
          `¿Desea registrar la reserva de todos modos?`;
        if (!confirm(forceMsg)) return;
      }

      if (paymentMode !== 'none' && payAmount <= 0) {
        const totalStr = currentManualGrandTotal > 0 ? '$' + currentManualGrandTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 }) : 'la estadía';
        const msg = `Has seleccionado "${paymentMode === 'full' ? 'Pago Total' : 'Pago Parcial'}", pero el Monto a Cobrar es $0,00.\n\n` +
          `Esto significa que NO se registrará ningún cobro en este momento y el huésped quedará debiendo ${totalStr} como saldo pendiente.\n\n` +
          `¿Deseas confirmar la reserva sin registrar ningún cobro inicial?`;
        if (!confirm(msg)) {
          if (manualPayAmountInput) {
            manualPayAmountInput.focus();
            manualPayAmountInput.select();
          }
          return;
        }
      }

      if (feedbackManual) {
        feedbackManual.className = 'wp-booking-admin-feedback';
        feedbackManual.style.display = 'block';
        feedbackManual.innerHTML = 'Creando y confirmando reserva... <span class="wp-booking-admin-spinner"></span>';
      }

      if (manualSaveBtn) {
        manualSaveBtn.disabled = true;
      }

      const payload = {
        property_id: propertyId,
        unit_id: unitId,
        checkin,
        checkout,
        adults,
        children,
        quantity,
        guest_id: guestId,
        guest_name: guestName,
        guest_email: guestEmail,
        guest_phone: guestPhone,
        guest_document_type: docType,
        guest_document_number: docNumber,
        guest_notes: guestNotes,
        assigned_unit_name: assignedUnitName,
        extra_services: extraServices,
        payment_method: 'destino',
        is_admin_manual: true,
        allow_unavailable: currentManualForced === true,
        send_guest_email: (manualSendGuestEmailCheck && guestEmail.length > 0) ? manualSendGuestEmailCheck.checked : false,
        status: paymentMode === 'none' ? 'pending_payment' : 'confirmed',
        initial_payment: paymentMode !== 'none' && payAmount > 0 ? {
          amount: payAmount,
          paymentMethod: payMethod,
          referenceNumber: payRef || null,
          notes: payNotes || `Cobro en mostrador (${paymentMode === 'full' ? 'Pago Total' : 'Pago Parcial / Seña'})`
        } : null
      };

      bookingFacilAdminFetch('bookings', 'POST', payload).then(data => {
        if (manualSaveBtn) manualSaveBtn.disabled = false;
        if (data.success) {
          if (feedbackManual) {
            feedbackManual.className = 'wp-booking-admin-feedback success';
            feedbackManual.textContent = '¡Reserva creada exitosamente!';
          }
          setTimeout(() => {
            closeManualBookingModal();
            loadBookings();
          }, 1200);
        } else {
          if (feedbackManual) {
            feedbackManual.className = 'wp-booking-admin-feedback error';
            feedbackManual.textContent = data.message || 'Error al crear la reserva.';
          }
        }
      }).catch(err => {
        if (manualSaveBtn) manualSaveBtn.disabled = false;
        if (feedbackManual) {
          feedbackManual.className = 'wp-booking-admin-feedback error';
          feedbackManual.textContent = 'Error de conexión: ' + err.message;
        }
      });
    });
  }
  function getPropertyConfig() {
    const cfg = window.bookingFacilConfig || {};
    const pc = cfg.property_config || {};
    return {
      name: pc.name || 'Booking Fácil',
      address: pc.address || '',
      city: pc.city || '',
      state: pc.state || '',
      phone: pc.phone || '',
      email: pc.email || '',
      image: pc.image || ''
    };
  }
  function sendWhatsAppFolio(booking, payments, extraCharges, financials) {
    const guestPhone = booking.guest_phone ? booking.guest_phone.replace(/[^\d+]/g, '') : '';
    const guestName = booking.guest_name || 'Huésped';
    const bookingId = booking.id;
    const checkin = bookingFacilFormatDate(booking.checkin);
    const checkout = bookingFacilFormatDate(booking.checkout);
    const unitName = booking.unit_name || '';
    const property = getPropertyConfig();
    const locationLine = [property.address, property.city, property.state].filter(Boolean).join(' - ');
    const contactLine = [property.phone, property.email].filter(Boolean).join(' | ');
    const formatCurrency = val => '$' + Number(val).toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    const subtotal = financials.total_price || 0;
    const extras = financials.total_extra_charges || 0;
    const total = financials.total_price_general || 0;
    const paid = financials.total_paid || 0;
    const balance = financials.balance || 0;
    let text = `🏨 *${property.name}*\n`;
    if (locationLine) text += `📍 ${locationLine}\n`;
    if (contactLine) text += `📞 ${contactLine}\n`;
    text += `----------------------------------\n`;
    text += `*Reserva:* #${bookingId}\n`;
    text += `*Huésped:* ${guestName}\n`;
    text += `*Habitación/Unidad:* ${unitName}\n`;
    text += `*Fechas:* ${checkin} al ${checkout}\n`;
    text += `----------------------------------\n`;
    text += `🛌 *Alojamiento:* ${formatCurrency(subtotal)}\n`;
    if (extras > 0) {
      text += `🍽️ *Consumos Extras:* ${formatCurrency(extras)}\n`;
    }
    text += `💰 *Total General:* ${formatCurrency(total)}\n`;
    text += `----------------------------------\n`;
    if (payments && payments.length > 0) {
      text += `💳 *Historial de Pagos:*\n`;
      payments.forEach(p => {
        const methodLabels = {
          efectivo: '💵 Efectivo',
          transferencia: '🏦 Transferencia',
          tarjeta: '💳 Tarjeta',
          mercadopago: '🔵 MercadoPago'
        };
        const method = methodLabels[p.payment_method] || p.payment_method;
        const date = bookingFacilFormatDate(p.payment_date);
        const notes = [p.reference_number, p.notes].filter(Boolean).join(' - ');
        const notesStr = notes ? ` (${notes})` : '';
        text += `- ${date} | ${method}: ${formatCurrency(p.amount)}${notesStr}\n`;
      });
      text += `----------------------------------\n`;
    }
    if (balance <= 0) {
      text += `✅ *Reserva Saldada!*\n`;
    } else {
      text += `💵 *Saldo Pendiente:* ${formatCurrency(balance)}\n`;
    }
    text += `\n_¡Muchas gracias por elegirnos!_`;
    const encodedText = encodeURIComponent(text);
    let url = `https://api.whatsapp.com/send?text=${encodedText}`;
    if (guestPhone) {
      url += `&phone=${guestPhone}`;
    }
    window.open(url, '_blank');
  }
  function printFolioReceipt(booking, payments, extraCharges, financials) {
    const guestName = booking.guest_name || 'Huésped';
    const guestEmail = booking.guest_email || '-';
    const guestPhone = booking.guest_phone || '-';
    const bookingId = booking.id;
    const checkin = bookingFacilFormatDate(booking.checkin);
    const checkout = bookingFacilFormatDate(booking.checkout);
    const qty = booking.quantity || 1;
    const unitName = booking.unit_name || '';
    const property = getPropertyConfig();
    const propertyLocation = [property.address, property.city, property.state].filter(Boolean).join(' - ');
    const propertyContact = [property.phone, property.email].filter(Boolean).join(' | ');
    const subtotal = financials.total_price || 0;
    const extras = financials.total_extra_charges || 0;
    const total = financials.total_price_general || 0;
    const paid = financials.total_paid || 0;
    const balance = financials.balance || 0;
    const formatCurrency = val => '$' + Number(val).toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    let paymentsRows = '';
    if (payments && payments.length > 0) {
      payments.forEach(p => {
        const methodLabels = {
          efectivo: '💵 Efectivo',
          transferencia: '🏦 Transferencia',
          tarjeta: '💳 Tarjeta',
          mercadopago: '🔵 MercadoPago'
        };
        const method = methodLabels[p.payment_method] || p.payment_method;
        const date = bookingFacilFormatDate(p.payment_date);
        const notes = [p.reference_number, p.notes].filter(Boolean).join(' - ') || '-';
        paymentsRows += `
                    <tr>
                        <td>${date}</td>
                        <td>${method}</td>
                        <td class="italic">${notes}</td>
                        <td class="text-right text-success font-bold">${formatCurrency(p.amount)}</td>
                    </tr>
                `;
      });
    } else {
      paymentsRows = `<tr><td colspan="4" class="text-center text-muted">No hay pagos registrados.</td></tr>`;
    }
    let extraChargesRows = '';
    if (extraCharges && extraCharges.length > 0) {
      extraCharges.forEach(c => {
        const date = bookingFacilFormatDate(c.date_added);
        const price = formatCurrency(c.price);
        const amount = formatCurrency(c.amount);
        extraChargesRows += `
                    <tr>
                        <td>${date}</td>
                        <td>${c.concept}</td>
                        <td class="text-right">${price}</td>
                        <td class="text-center">${c.quantity}</td>
                        <td class="text-right font-semibold">${amount}</td>
                    </tr>
                `;
      });
    } else {
      extraChargesRows = `<tr><td colspan="5" class="text-center text-muted">No hay consumos extras registrados.</td></tr>`;
    }
    let nights = '';
    try {
      const inDate = new Date(booking.checkin);
      const outDate = new Date(booking.checkout);
      const diffTime = Math.abs(outDate - inDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      nights = `${diffDays} noche${diffDays !== 1 ? 's' : ''}`;
    } catch (e) { }
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor habilite los popups en su navegador para imprimir el folio.');
      return;
    }
    const htmlContent = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Comprobante de Reserva #${bookingId} - ${guestName}</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #1f2937;
            background-color: #ffffff;
            line-height: 1.5;
            padding: 40px;
            font-size: 14px;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #f3f4f6;
            padding-bottom: 24px;
            margin-bottom: 30px;
        }
        .logo-area h1 {
            font-size: 26px;
            font-weight: 800;
            color: #1e3a8a;
            letter-spacing: -0.5px;
        }
        .logo-area p {
            color: #6b7280;
            font-size: 12px;
            margin-top: 2px;
        }
        .invoice-title {
            text-align: right;
        }
        .invoice-title h2 {
            font-size: 20px;
            font-weight: 700;
            color: #111827;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .invoice-title p {
            font-size: 14px;
            color: #4b5563;
            font-weight: 500;
            margin-top: 4px;
        }
        .details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-bottom: 35px;
        }
        .details-box h3 {
            font-size: 12px;
            text-transform: uppercase;
            color: #9ca3af;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
            font-weight: 700;
        }
        .details-box p {
            font-size: 14px;
            color: #374151;
            margin-bottom: 4px;
        }
        .details-box strong {
            color: #111827;
            font-weight: 600;
        }
        .section-title {
            font-size: 14px;
            font-weight: 700;
            text-transform: uppercase;
            color: #1e3a8a;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 8px;
            margin-bottom: 12px;
            margin-top: 25px;
            letter-spacing: 0.5px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        th {
            background-color: #f8fafc;
            font-weight: 600;
            color: #475569;
            text-transform: uppercase;
            font-size: 11px;
            letter-spacing: 0.5px;
            padding: 10px 12px;
            text-align: left;
            border-bottom: 1px solid #e2e8f0;
        }
        td {
            padding: 10px 12px;
            border-bottom: 1px solid #f1f5f9;
            color: #334155;
            font-size: 13px;
        }
        .text-right {
            text-align: right;
        }
        .text-center {
            text-align: center;
        }
        .text-muted {
            color: #94a3b8;
        }
        .italic {
            font-style: italic;
        }
        .font-semibold {
            font-weight: 500;
        }
        .font-bold {
            font-weight: 600;
        }
        .text-success {
            color: #15803d;
        }
        .financial-summary {
            display: flex;
            justify-content: flex-end;
            margin-top: 30px;
        }
        .summary-card {
            width: 320px;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 16px;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            font-size: 13px;
            color: #475569;
        }
        .summary-row.total {
            border-top: 1px solid #e2e8f0;
            padding-top: 10px;
            margin-top: 6px;
            font-weight: 700;
            font-size: 15px;
            color: #0f172a;
        }
        .summary-row.balance-due {
            margin-top: 10px;
            padding: 10px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 15px;
        }
        .balance-unpaid {
            background-color: #fef2f2;
            border: 1px solid #fecaca;
            color: #991b1b;
        }
        .balance-paid {
            background-color: #f0fdf4;
            border: 1px solid #bbf7d0;
            color: #166534;
        }
        .footer {
            margin-top: 60px;
            border-top: 1px solid #e5e7eb;
            padding-top: 20px;
            text-align: center;
            color: #9ca3af;
            font-size: 12px;
        }
        @media print {
            body {
                padding: 0;
            }
            .summary-card {
                border: 1px solid #94a3b8;
            }
            @page {
                margin: 15mm;
                size: A4;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <div class="logo-area">
                <h1>${escapeHtml(property.name)}</h1>
                ${propertyLocation ? `<p>${escapeHtml(propertyLocation)}</p>` : ''}
                ${propertyContact ? `<p>${escapeHtml(propertyContact)}</p>` : ''}
            </div>
            <div class="invoice-title">
                <h2>Resumen de Cuenta</h2>
                <p>Reserva #${bookingId}</p>
            </div>
        </div>

        <!-- Details Grid -->
        <div class="details-grid">
            <div class="details-box">
                <h3>Detalles del Cliente</h3>
                <p><strong>Nombre:</strong> ${guestName}</p>
                <p><strong>Email:</strong> ${guestEmail}</p>
                <p><strong>Teléfono:</strong> ${guestPhone}</p>
            </div>
            <div class="details-box">
                <h3>Detalles de Estadía</h3>
                <p><strong>Habitación/Unidad:</strong> ${unitName}</p>
                <p><strong>Fechas:</strong> ${checkin} al ${checkout} ${nights ? `(${nights})` : ''}</p>
                <p><strong>Cantidad de Unidades:</strong> ${qty}</p>
            </div>
        </div>

        <!-- Detalle Alojamiento y Extras -->
        <div class="section-title">Consumos Extras y Servicios</div>
        <table>
            <thead>
                <tr>
                    <th class="wbf-style-c7ee8088">Fecha</th>
                    <th class="wbf-style-63b005af">Concepto</th>
                    <th class="wbf-style-e2c33b6e">Precio Unitario</th>
                    <th class="wbf-style-13863b84">Cant.</th>
                    <th class="wbf-style-e2c33b6e">Total</th>
                </tr>
            </thead>
            <tbody>
                ${extraChargesRows}
            </tbody>
        </table>

        <!-- Historial de Pagos -->
        <div class="section-title">Historial de Pagos</div>
        <table>
            <thead>
                <tr>
                    <th class="wbf-style-c7ee8088">Fecha</th>
                    <th class="wbf-style-a294a435">Método de Pago</th>
                    <th class="wbf-style-63b005af">Referencia / Notas</th>
                    <th class="wbf-style-e2c33b6e">Monto</th>
                </tr>
            </thead>
            <tbody>
                ${paymentsRows}
            </tbody>
        </table>

        <!-- Resumen Financiero -->
        <div class="financial-summary">
            <div class="summary-card">
                <div class="summary-row">
                    <span>Alojamiento:</span>
                    <span>${formatCurrency(subtotal)}</span>
                </div>
                <div class="summary-row">
                    <span>Cargos Extras:</span>
                    <span>${formatCurrency(extras)}</span>
                </div>
                <div class="summary-row total">
                    <span>Total General:</span>
                    <span>${formatCurrency(total)}</span>
                </div>
                <div class="summary-row">
                    <span>Total Pagado:</span>
                    <span class="text-success font-bold">${formatCurrency(paid)}</span>
                </div>
                
                ${balance <= 0 ? `<div class="summary-row balance-due balance-paid">
                         <span>Estado:</span>
                         <span>Cuenta Saldada</span>
                       </div>` : `<div class="summary-row balance-due balance-unpaid">
                         <span>Saldo Pendiente:</span>
                         <span>${formatCurrency(balance)}</span>
                       </div>`}
            </div>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p>Este documento es un comprobante de estado de cuenta corriente de su estadía.</p>
            <p class="wbf-style-d0110111">¡Muchas gracias por su visita!</p>
        </div>
    </div>

</body>
</html>
`;
    printWindow.onload = function () {
      setTimeout(() => {
        printWindow.print();
      }, 500);
    };
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }
});