/**
 * Configuración General del Hotel y Pasos de Confirmación.
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {

    // Vincular utilidades comunes (si se necesitan)
    // const bookingFacilAdminFetch = window.bookingFacilAdminFetch;

    if (document.getElementById('wp-booking-config-steps-container')) {
        initConfigurationPage();
    }

    function initConfigurationPage() {
        const container = document.getElementById('wp-booking-config-steps-container');
        const addBtn = document.getElementById('wp-booking-add-config-step-btn');
        if (!container || !addBtn) return;

        // Integración de wp.media para la imagen de portada de la configuración general
        const selectPropImageBtn = document.getElementById('wp-booking-select-property-image-btn');
        const propImageInput = document.getElementById('booking_facil_property_image');
        const propImagePreview = document.getElementById('wp-booking-property-image-preview');

        if (selectPropImageBtn && propImageInput && propImagePreview) {
            selectPropImageBtn.addEventListener('click', function (e) {
                e.preventDefault();

                const mediaUploader = wp.media({
                    title: 'Seleccionar Foto de Portada / Fachada',
                    button: {
                        text: 'Usar esta foto'
                    },
                    multiple: false,
                    library: {
                        type: 'image'
                    }
                });

                mediaUploader.on('select', function () {
                    const attachment = mediaUploader.state().get('selection').first().toJSON();
                    propImageInput.value = attachment.url;
                    propImagePreview.style.backgroundImage = `url('${attachment.url}')`;
                    propImagePreview.style.display = 'block';
                });

                mediaUploader.open();
            });

            // Si el input cambia manualmente
            propImageInput.addEventListener('input', function () {
                const val = propImageInput.value.trim();
                if (val) {
                    propImagePreview.style.backgroundImage = `url('${val}')`;
                    propImagePreview.style.display = 'block';
                } else {
                    propImagePreview.style.display = 'none';
                }
            });
        }

        // Delegación de eventos para eliminar paso
        container.addEventListener('click', function (e) {
            if (e.target.classList.contains('wp-booking-remove-config-step-btn')) {
                e.preventDefault();
                e.target.closest('.wp-booking-config-step-row').remove();
                reindexSteps();
            }
        });

        // Evento agregar paso
        addBtn.addEventListener('click', function (e) {
            e.preventDefault();
            const stepCount = container.querySelectorAll('.wp-booking-config-step-row').length;
            const newRow = document.createElement('div');
            newRow.className = 'wp-booking-config-step-row';
            newRow.style.cssText = 'background: #fff; border: 1px solid #ccd0d4; padding: 15px; border-radius: 6px; position: relative; margin-top: 15px;';
            newRow.innerHTML = `
                <button type="button" class="button wp-booking-remove-config-step-btn wbf-style-35dec26a">Eliminar Paso</button>
                <h4 class="wbf-style-f4ff178d">Paso <span class="step-number">${stepCount + 1}</span></h4>
                
                <div class="wbf-style-1a6c5e14">
                    <div>
                        <label class="wbf-style-84d4f52a">Título del Paso *</label>
                        <input type="text" name="step_title[]" value="" required class="wbf-style-8588e44d" />
                    </div>
                    <div>
                        <label class="wbf-style-84d4f52a">Enlace Opcional (URL)</label>
                        <input type="url" name="step_link[]" value="" placeholder="URL de enlace" class="wbf-style-8588e44d" />
                    </div>
                </div>
                <div>
                    <label class="wbf-style-84d4f52a">Descripción / Instrucciones *</label>
                    <textarea name="step_text[]" rows="2" required class="wbf-style-8588e44d"></textarea>
                </div>
            `;
            container.appendChild(newRow);
        });

        function reindexSteps() {
            container.querySelectorAll('.wp-booking-config-step-row').forEach((row, index) => {
                row.querySelector('.step-number').textContent = index + 1;
            });
        }
    }

    // Población dinámica de provincias/localidades en la configuración de propiedad
    const selState = document.getElementById('booking_facil_state');
    const selCity = document.getElementById('booking_facil_city');
    const locConfig = window.bookingFacilLocationsConfig || {};

    if (selState && selCity && Array.isArray(locConfig.locations)) {
        function findLocation(stateName) {
            const lower = stateName.toLowerCase().trim();
            return locConfig.locations.find(function (s) { return s.state.toLowerCase().trim() === lower; });
        }

        function populateCities(stateName, selectCity) {
            selCity.innerHTML = '<option value="">— Seleccione una localidad —</option>';
            const found = findLocation(stateName);
            if (!found) return;
            found.cities.forEach(function (c) {
                const opt = document.createElement('option');
                opt.value = c.name;
                opt.textContent = c.name;
                if (c.name === selectCity) opt.selected = true;
                selCity.appendChild(opt);
            });
        }

        if (selCity.options.length <= 1 && locConfig.savedState) {
            populateCities(locConfig.savedState, locConfig.savedCity || '');
        }

        selState.addEventListener('change', function () {
            populateCities(this.value, '');
        });
    }

    // Editor interactivo de plantillas de WhatsApp (variables, emojis, restaurar y vista previa)
    initWhatsappTemplatesEditor();

    function initWhatsappTemplatesEditor() {
        const textareas = document.querySelectorAll('.wbf-wa-textarea');
        if (!textareas.length) return;

        const waCfg = window.bookingFacilWaConfig || {};
        const defaults = waCfg.defaults || {};
        const fallbackDefaults = {
            arrival: '¡Hola {huesped}! 👋 Te esperamos hoy en {establecimiento}.\nTu unidad asignada es: {unidad}.\n¿A qué hora calculan llegar aproximadamente?',
            staying: '¡Hola {huesped}! 😊 Esperamos que estés disfrutando tu estadía en {establecimiento}.\nSi necesitás cualquier asistencia, estamos a tu disposición.',
            departure: '¡Hola {huesped}! 🙌 Muchas gracias por visitarnos en {establecimiento}.\n¡Esperamos que hayas disfrutado tu estadía y que tengas un excelente regreso! 🚗✨'
        };
        const propertyInput = document.getElementById('booking_facil_property_name');
        const maxLen = 1500;

        function getSamplePropertyName() {
            if (propertyInput && propertyInput.value && propertyInput.value.trim()) {
                return propertyInput.value.trim();
            }
            return waCfg.propertyName || 'Tu Establecimiento';
        }

        function renderPreviewInto(bubbleEl, rawText, mode) {
            if (!bubbleEl) return;
            while (bubbleEl.firstChild) bubbleEl.removeChild(bubbleEl.firstChild);

            const tpl = (rawText || '').trim() || defaults[mode] || fallbackDefaults[mode] || '';
            const rendered = tpl
                .replace(/\{huesped\}/gi, 'Juan Pérez')
                .replace(/\{establecimiento\}/gi, getSamplePropertyName())
                .replace(/\{unidad\}/gi, 'Cabaña 2');

            const parts = rendered.split(/(https?:\/\/[^\s]+)/gi);
            parts.forEach(function (part) {
                if (/^https?:\/\/\S+$/i.test(part)) {
                    const span = document.createElement('span');
                    span.className = 'wbf-wa-bubble-link';
                    span.textContent = part;
                    bubbleEl.appendChild(span);
                } else {
                    bubbleEl.appendChild(document.createTextNode(part));
                }
            });
        }

        function updateCardUI(mode) {
            const ta = document.querySelector('.wbf-wa-textarea[data-wa-mode="' + mode + '"]');
            if (!ta) return;
            const counter = document.getElementById('wbf-wa-counter-' + mode);
            const preview = document.getElementById('wbf-wa-preview-' + mode);
            if (counter) {
                counter.textContent = ta.value.length + '/' + maxLen;
            }
            renderPreviewInto(preview, ta.value, mode);
        }

        textareas.forEach(function (ta) {
            const mode = ta.getAttribute('data-wa-mode');
            updateCardUI(mode);
            ta.addEventListener('input', function () {
                updateCardUI(mode);
            });
        });

        if (propertyInput) {
            propertyInput.addEventListener('input', function () {
                textareas.forEach(function (ta) {
                    updateCardUI(ta.getAttribute('data-wa-mode'));
                });
            });
        }

        document.querySelectorAll('[data-wa-insert][data-wa-mode]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const mode = this.getAttribute('data-wa-mode');
                const insertion = this.getAttribute('data-wa-insert') || '';
                const ta = document.querySelector('.wbf-wa-textarea[data-wa-mode="' + mode + '"]');
                if (!ta) return;

                const start = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
                const end = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length;
                const next = (ta.value.slice(0, start) + insertion + ta.value.slice(end)).slice(0, maxLen);
                ta.value = next;
                const caret = Math.min(start + insertion.length, maxLen);
                ta.focus();
                if (typeof ta.setSelectionRange === 'function') {
                    ta.setSelectionRange(caret, caret);
                }
                updateCardUI(mode);
            });
        });

        document.querySelectorAll('.wbf-wa-reset-btn[data-wa-mode]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const mode = this.getAttribute('data-wa-mode');
                const ta = document.querySelector('.wbf-wa-textarea[data-wa-mode="' + mode + '"]');
                if (!ta) return;
                ta.value = defaults[mode] || fallbackDefaults[mode] || '';
                updateCardUI(mode);
            });
        });
    }
});
