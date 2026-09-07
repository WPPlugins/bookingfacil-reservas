/**
 * Lógica del Buscador de Disponibilidad del Frontend.
 *
 * @package bookingfacil-reservas
 */

(function () {
  function initBookingSearch() {
    // Vincular namespace global
    const f = window.bookingFacilFrontend;
    if (!f) return;

    // Inicializar Flatpickr en el buscador principal si existen los elementos
    if (typeof flatpickr !== 'undefined') {
      flatpickr.localize(flatpickr.l10ns.es);
      const searchDates = document.getElementById('search_dates');
      const searchCheckin = document.getElementById('search_checkin');
      const searchCheckout = document.getElementById('search_checkout');
      if (searchDates && searchCheckin && searchCheckout) {
        const todayVal = searchCheckin.value || new Date().toISOString().split('T')[0];
        const tomorrowVal = searchCheckout.value || new Date(Date.now() + 86400000).toISOString().split('T')[0];
        const searchDatesFp = flatpickr(searchDates, {
          mode: 'range',
          dateFormat: 'Y-m-d',
          altInput: true,
          altFormat: 'd/m/Y',
          minDate: 'today',
          defaultDate: [todayVal, tomorrowVal],
          showMonths: window.innerWidth > 768 ? 2 : 1,
          onChange: function (selectedDates) {
            if (selectedDates.length === 2) {
              const checkinVal = searchDatesFp.formatDate(selectedDates[0], 'Y-m-d');
              const checkoutVal = searchDatesFp.formatDate(selectedDates[1], 'Y-m-d');
              searchCheckin.value = checkinVal;
              searchCheckout.value = checkoutVal;
            }
          },
          onClose: function (selectedDates) {
            if (selectedDates.length === 2) {
              const checkinVal = searchDatesFp.formatDate(selectedDates[0], 'Y-m-d');
              const checkoutVal = searchDatesFp.formatDate(selectedDates[1], 'Y-m-d');
              searchCheckin.value = checkinVal;
              searchCheckout.value = checkoutVal;
            } else if (selectedDates.length === 1) {
              // Rango incompleto: forzar check-out para el día siguiente
              const checkinVal = searchDatesFp.formatDate(selectedDates[0], 'Y-m-d');
              const nextDay = new Date(selectedDates[0]);
              nextDay.setDate(nextDay.getDate() + 1);
              const checkoutVal = searchDatesFp.formatDate(nextDay, 'Y-m-d');
              searchCheckin.value = checkinVal;
              searchCheckout.value = checkoutVal;

              // Forzar visualmente el rango en Flatpickr
              searchDatesFp.setDate([selectedDates[0], nextDay], false);
            }
          }
        });

        // Asegurar valores iniciales consistentes
        if (searchDatesFp.selectedDates.length === 2) {
          searchCheckin.value = searchDatesFp.formatDate(searchDatesFp.selectedDates[0], 'Y-m-d');
          searchCheckout.value = searchDatesFp.formatDate(searchDatesFp.selectedDates[1], 'Y-m-d');
        }
      }
    } else { }
    const searchForm = document.getElementById('wp-booking-search-form');
    const searchResultsDiv = document.getElementById('wp-booking-search-results');
    const searchWrapper = document.getElementById('wp-booking-search-wrapper');
    const toggleFiltersBtn = document.getElementById('wp-booking-toggle-advanced-filters');
    const filtersPanel = document.getElementById('wp-booking-advanced-filters-panel');
    if (toggleFiltersBtn && filtersPanel) {
      toggleFiltersBtn.addEventListener('click', function () {
        const isHidden = filtersPanel.style.display === 'none';
        filtersPanel.style.display = isHidden ? 'block' : 'none';
        toggleFiltersBtn.style.backgroundColor = isHidden ? '#00b4b9' : 'transparent';
        toggleFiltersBtn.style.color = isHidden ? '#fff' : '#50575e';
        toggleFiltersBtn.style.borderColor = isHidden ? '#00b4b9' : '#dcdcde';
      });
    }

    // Función para formatear fechas a español (DD/MM/YYYY)
    function formatDate(dateStr) {
      if (!dateStr) return '';
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }

    // Función para calcular noches entre dos fechas string YYYY-MM-DD
    function calcNights(checkin, checkout) {
      const d1 = new Date(checkin);
      const d2 = new Date(checkout);
      return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    }
    if (searchForm && searchResultsDiv && searchWrapper) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();

        // Ocultar ficha de detalle si estaba visible
        const detailContainer = document.getElementById('wp-booking-unit-detail');
        if (detailContainer) detailContainer.style.display = 'none';
        const propertyId = searchWrapper.getAttribute('data-property-id');
        const propertyName = searchWrapper.getAttribute('data-property-name') || '';
        const checkin = document.getElementById('search_checkin').value;
        const checkout = document.getElementById('search_checkout').value;
        const adults = document.getElementById('search_adults').value;
        const children = document.getElementById('search_children').value;

        // Filtros avanzados
        const priceMinInput = document.getElementById('filter_price_min');
        const priceMaxInput = document.getElementById('filter_price_max');
        const priceMin = priceMinInput && priceMinInput.value ? Number(priceMinInput.value) : undefined;
        const priceMax = priceMaxInput && priceMaxInput.value ? Number(priceMaxInput.value) : undefined;
        const selectedServices = [];
        const serviceCheckboxes = document.querySelectorAll('.wp-booking-filter-service-checkbox:checked');
        serviceCheckboxes.forEach(function (cb) {
          selectedServices.push(cb.value);
        });

        // Guardar datos de búsqueda en el namespace global para compartirlos con la vista de detalle
        f.currentSearchData = {
          propertyId,
          checkin,
          checkout,
          nights: calcNights(checkin, checkout),
          checkinFormatted: formatDate(checkin),
          checkoutFormatted: formatDate(checkout),
          adults: Number(adults),
          children: Number(children)
        };
        const submitBtn = searchForm.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.dataset.origText = submitBtn.innerHTML;
          submitBtn.innerHTML = '<span>🔍 Buscando...</span>';
        }
        searchResultsDiv.innerHTML = '';
        searchResultsDiv.style.display = 'none';

        const payload = {
          checkin,
          checkout,
          adults: Number(adults),
          children: Number(children),
          priceMin: priceMin,
          priceMax: priceMax,
          services: selectedServices.length > 0 ? selectedServices : undefined
        };

        const resetSubmitBtn = () => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = submitBtn.dataset.origText || '🔍 Buscar';
          }
        };

        // Contenedor modal para resultados
        let resultsModal = document.getElementById('wp-booking-results-modal');
        if (!resultsModal) {
          resultsModal = document.createElement('div');
          resultsModal.id = 'wp-booking-results-modal';
          document.body.appendChild(resultsModal);
        } else if (resultsModal.parentElement !== document.body) {
          document.body.appendChild(resultsModal);
        }

        const closeResultsModal = () => {
          resultsModal.classList.remove('is-active');
          document.body.classList.remove('wp-booking-modal-open');
          setTimeout(() => {
            resultsModal.style.display = 'none';
          }, 300);
        };

        f.bookingFacilFetch(`properties/${propertyId}/search`, 'POST', payload).then(data => {
          resetSubmitBtn();
          const nights = f.currentSearchData.nights;
          const checkinFmt = f.currentSearchData.checkinFormatted;
          const checkoutFmt = f.currentSearchData.checkoutFormatted;

          if (!data.success || !Array.isArray(data.results) || data.results.length === 0) {
            resultsModal.innerHTML = `
              <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
                <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
                <div class="wp-booking-results-header">
                  <h2>🔍 Resultados de Disponibilidad</h2>
                  <div class="wp-booking-results-subtitle">📍 Fechas: <strong>${checkinFmt}</strong> al <strong>${checkoutFmt}</strong> · ${nights} noche(s)</div>
                </div>
                <div class="wp-booking-error-msg wbf-style-0cd47941" style="text-align: center; padding: 40px 20px;">
                  <p style="font-size: 18px; margin-bottom: 12px;">⚠️ No se encontraron unidades disponibles para las fechas y capacidad seleccionadas.</p>
                  ${data.message ? `<p class="wbf-style-2675a316" style="margin-bottom: 16px;">${f.escapeHtml(data.message)}</p>` : ''}
                  <p style="color: #6b7280; margin-bottom: 24px;">Prueba seleccionando otras fechas o reduciendo la cantidad de personas.</p>
                  <button type="button" class="wp-booking-btn wp-booking-btn-submit" id="wp-booking-modify-search-btn" style="display: inline-block; padding: 12px 28px; width: auto;">Modificar Búsqueda</button>
                </div>
              </div>
            `;
            resultsModal.style.display = 'flex';
            void resultsModal.offsetHeight;
            resultsModal.classList.add('is-active');
            document.body.classList.add('wp-booking-modal-open');

            const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
            if (cBtn) cBtn.addEventListener('click', closeResultsModal);
            const mBtn = resultsModal.querySelector('#wp-booking-modify-search-btn');
            if (mBtn) mBtn.addEventListener('click', closeResultsModal);
            return;
          }

          const allUnits = (data.results || []).filter(unit => !unit.is_paused);
          if (allUnits.length === 0) {
            resultsModal.innerHTML = `
              <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
                <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
                <div class="wp-booking-results-header">
                  <h2>🔍 Resultados de Disponibilidad</h2>
                  <div class="wp-booking-results-subtitle">📍 Fechas: <strong>${checkinFmt}</strong> al <strong>${checkoutFmt}</strong> · ${nights} noche(s)</div>
                </div>
                <div class="wp-booking-error-msg wbf-style-0cd47941" style="text-align: center; padding: 40px 20px;">
                  <p style="font-size: 18px; margin-bottom: 12px;">⚠️ No hay unidades disponibles en este momento.</p>
                  <button type="button" class="wp-booking-btn wp-booking-btn-submit" id="wp-booking-modify-search-btn" style="display: inline-block; padding: 12px 28px; width: auto;">Modificar Búsqueda</button>
                </div>
              </div>
            `;
            resultsModal.style.display = 'flex';
            void resultsModal.offsetHeight;
            resultsModal.classList.add('is-active');
            document.body.classList.add('wp-booking-modal-open');

            const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
            if (cBtn) cBtn.addEventListener('click', closeResultsModal);
            const mBtn = resultsModal.querySelector('#wp-booking-modify-search-btn');
            if (mBtn) mBtn.addEventListener('click', closeResultsModal);
            return;
          }

          const cfg = window.bookingFacilConfig || {};
          const isPaused = cfg.status === 'paused';
          const whatsappNumber = cfg.whatsapp_number || '';
          let html = '';
          allUnits.forEach(unit => {
            const placeholderUrl = cfg.placeholder_url || '';
            const thumb = unit.images && unit.images.length > 0 ? unit.images[0] : placeholderUrl;
            const hasPrice = !isPaused && Number(unit.total_price) > 0;
            const priceFormatted = hasPrice ? f.formatMoney(unit.total_price) : 'Consultar tarifa';
            const hasOptionalServices = (unit.services || []).some(s => Number(s.price) > 0);
            const unitDescription = unit.description && unit.description.length > 200 ? unit.description.substring(0, 200) + '...' : unit.description || '';
            const whatsappMessage = encodeURIComponent(`Hola, me interesa consultar la disponibilidad de la unidad "${unit.name}" en "${propertyName}".`);
            const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
            const actionButton = isPaused || !hasPrice ? `<a href="${f.escapeHtml(whatsappUrl)}" target="_blank" class="wp-booking-btn wp-booking-btn-whatsapp">💬 Consultar WhatsApp</a>` : `<button type="button" class="wp-booking-btn wp-booking-btn-book wp-booking-view-detail" data-unit-index="${allUnits.indexOf(unit)}">Ver detalle →</button>`;
            const priceMeta = hasPrice ? `<small class="wbf-style-611f81d0">Total · ${nights} noche(s) · ${checkinFmt}→${checkoutFmt}</small>` : '';
            html += `
              <div class="wp-booking-card wbf-style-58aba575" data-unit-index="${allUnits.indexOf(unit)}">
                <div class="wp-booking-card-image" data-thumb="${f.escapeHtml(thumb)}">
                  ${unit.video_url ? '<span class="wbf-style-4aef0ccf">🎥 Video</span>' : ''}
                </div>
                <div class="wp-booking-card-content">
                  <h3>${f.escapeHtml(unit.name)}</h3>
                  <p class="wp-booking-card-desc">${f.escapeHtml(unitDescription)}</p>
                  <div class="wp-booking-card-details">
                    <span>👥 ${f.escapeHtml(unit.capacity.adults)} adultos · ${f.escapeHtml(unit.capacity.children)} niños</span>
                  </div>
                  ${hasOptionalServices ? '<div class="wbf-style-40eea578">✨ Servicios opcionales disponibles</div>' : ''}
                  <div class="wp-booking-card-footer">
                    <div>
                      <span class="wp-booking-price wbf-style-e51313ca">${priceFormatted}</span>
                      ${priceMeta}
                    </div>
                    ${actionButton}
                  </div>
                </div>
              </div>
            `;
          });

          // Disparar evento de comercio electrónico GA4 en dataLayer (Paso 1: Búsqueda)
          try {
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({
              event: 'view_search_results',
              booking_search: {
                checkin: checkin,
                checkout: checkout,
                nights: nights,
                adults: Number(adults),
                children: Number(children),
                results_count: allUnits.length
              },
              ecommerce: {
                items: allUnits.map((u, idx) => ({
                  item_id: String(u.id),
                  item_name: u.name,
                  price: Number(u.total_price) || 0,
                  index: idx + 1
                }))
              }
            });
          } catch (e) {}

          const gridModifier = allUnits.length === 1 ? 'wp-booking-grid--1' : allUnits.length === 2 ? 'wp-booking-grid--2' : 'wp-booking-grid--many';

          resultsModal.innerHTML = `
            <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
              <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
              <div class="wp-booking-results-header">
                <h2>🏨 Alojamientos disponibles (${allUnits.length})</h2>
                <div class="wp-booking-results-subtitle">📍 Fechas: <strong>${checkinFmt}</strong> al <strong>${checkoutFmt}</strong> · ${nights} noche(s) · ${adults} adultos, ${children} niños</div>
              </div>
              <div class="wp-booking-grid ${gridModifier}" id="wp-booking-modal-grid">
                ${html}
              </div>
            </div>
          `;

          resultsModal.querySelectorAll('.wp-booking-card-image').forEach(el => {
            el.style.backgroundImage = "url('" + el.dataset.thumb + "')";
          });

          resultsModal.style.display = 'flex';
          void resultsModal.offsetHeight;
          resultsModal.classList.add('is-active');
          document.body.classList.add('wp-booking-modal-open');

          const dialogEl = resultsModal.querySelector('.wp-booking-results-dialog');
          if (dialogEl) dialogEl.scrollTop = 0;

          // Evento cerrar modal
          const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
          if (cBtn) cBtn.addEventListener('click', closeResultsModal);

          resultsModal.addEventListener('click', function (ev) {
            if (ev.target === resultsModal) {
              closeResultsModal();
            }
          });

          // Evento al hacer click en una tarjeta o botón de ver detalle
          resultsModal.querySelectorAll('.wp-booking-view-detail, .wp-booking-card').forEach(el => {
            el.addEventListener('click', function (ev) {
              ev.stopPropagation();
              if (isPaused) return;
              const btn = ev.currentTarget.classList.contains('wp-booking-view-detail') ? ev.currentTarget : ev.currentTarget.querySelector('.wp-booking-view-detail');
              if (!btn) return;
              const idx = Number(btn.getAttribute('data-unit-index'));
              const unit = allUnits[idx];
              if (unit && typeof window.bookingFacilRenderDetailView === 'function') {
                // Ocultar modal de resultados para mostrar el detalle
                resultsModal.classList.remove('is-active');
                resultsModal.style.display = 'none';
                window.bookingFacilRenderDetailView(unit, allUnits);
              }
            });
          });
        }).catch(err => {
          resetSubmitBtn();
          resultsModal.innerHTML = `
            <div class="wp-booking-results-dialog" role="dialog" aria-modal="true">
              <button type="button" class="wp-booking-modal-close" id="wp-booking-results-close-btn" aria-label="Cerrar">&times;</button>
              <div class="wp-booking-results-header">
                <h2>❌ Error en la búsqueda</h2>
              </div>
              <div class="wp-booking-error-msg wbf-style-73476b0b" style="text-align: center; padding: 30px 20px;">
                <p>No se pudo conectar con el servidor para consultar disponibilidad. Por favor intente nuevamente.</p>
                <button type="button" class="wp-booking-btn wp-booking-btn-submit" id="wp-booking-modify-search-btn" style="display: inline-block; padding: 12px 28px; width: auto; margin-top: 16px;">Reintentar</button>
              </div>
            </div>
          `;
          resultsModal.style.display = 'flex';
          void resultsModal.offsetHeight;
          resultsModal.classList.add('is-active');
          document.body.classList.add('wp-booking-modal-open');

          const cBtn = resultsModal.querySelector('#wp-booking-results-close-btn');
          if (cBtn) cBtn.addEventListener('click', closeResultsModal);
          const mBtn = resultsModal.querySelector('#wp-booking-modify-search-btn');
          if (mBtn) mBtn.addEventListener('click', closeResultsModal);
        });
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookingSearch);
  } else {
    initBookingSearch();
  }
})();