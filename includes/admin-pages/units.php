<?php
/**
 * Accommodation Units Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_units_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    $saved_api_key = booking_facil_get_api_key();
    $api_data = booking_facil_check_api_status($saved_api_key);
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">🏠 <?php esc_html_e( 'Unidades Habitacionales', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Registra y administra las diferentes cabañas, departamentos o habitaciones físicas disponibles para alquiler.', 'bookingfacil-reservas' ); ?></p>

        <!-- Banner de Límites de Plan (Gestionado por JS) -->
        <div id="wp-booking-limits-banner" class="wbf-style-1de47d2b"></div>

        <div class="wp-booking-tab-content wbf-style-0132c7ed">
            <div class="wp-booking-admin-actions">
                <h2><?php esc_html_e( 'Mis Cabañas, Departamentos y Habitaciones', 'bookingfacil-reservas' ); ?></h2>
                <button type="button" class="button button-primary" id="wp-booking-add-prop-btn">＋ <?php esc_html_e( 'Agregar Unidad Habitacional', 'bookingfacil-reservas' ); ?></button>
            </div>

            <table class="wp-booking-admin-table widefat striped">
                <thead>
                    <tr>
                        <th class="wbf-style-588c2dd8"><?php esc_html_e( 'Foto Principal', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Nombre y Descripción', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Capacidad', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Reglas de Reserva', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Servicios', 'bookingfacil-reservas' ); ?></th>
                        <th class="wbf-style-d4150cdd"><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-accommodations-list">
                    <tr>
                        <td colspan="6"><?php esc_html_e( 'Cargando unidades habitacionales...', 'bookingfacil-reservas' ); ?></td>
                    </tr>
                </tbody>
            </table>
        </div>

    <!-- MODAL: CREAR/EDITAR UNIDAD HABITACIONAL -->
    <div id="wp-booking-prop-modal" class="wp-booking-admin-modal">
        <div class="wp-booking-admin-modal-content wbf-style-14351d14" style="max-width:1150px;width:94vw;">
            <span class="wp-booking-admin-modal-close">&times;</span>
            <h2 id="wp-booking-modal-title"><?php esc_html_e( 'Agregar Unidad Habitacional', 'bookingfacil-reservas' ); ?></h2>
            <hr>
            <br>
            <div id="wp-booking-prop-feedback" class="wbf-style-224b51a7"></div>

            <form id="wp-booking-prop-form">
                <input type="hidden" id="wp-booking-prop-id" />
                <!-- ID de la Propiedad Única asociada -->
                <input type="hidden" id="wp-booking-property-id-hidden"
                    value="<?php echo esc_attr( isset($api_data['properties']) && count($api_data['properties']) > 0 ? $api_data['properties'][0]['id'] : '1' ); ?>" />

                <div class="wbf-style-9fc9248d">
                    <!-- COLUMNA IZQUIERDA -->
                    <div class="wbf-style-2edca37f">
                        <div class="wp-booking-form-group wbf-style-b0473a88">
                            <label for="wp-booking-prop-name"><?php esc_html_e( 'Nombre de la Unidad *', 'bookingfacil-reservas' ); ?></label>
                            <input type="text" id="wp-booking-prop-name" required placeholder="<?php esc_attr_e( 'Ej: Cabaña Las Sierras Standard', 'bookingfacil-reservas' ); ?>" />
                        </div>

                        <div class="wp-booking-form-group wbf-style-b0473a88">
                            <label for="wp-booking-prop-desc"><?php esc_html_e( 'Descripción *', 'bookingfacil-reservas' ); ?></label>
                            <textarea id="wp-booking-prop-desc" rows="4" required
                                placeholder="<?php esc_attr_e( 'Describa el equipamiento, camas, etc.', 'bookingfacil-reservas' ); ?>"></textarea>
                        </div>

                        <div class="wp-booking-form-group wbf-style-b0473a88">
                            <div style="border:1px solid #3f3f46;border-radius:8px;padding:16px;margin:12px 0;background:#18181b;">
                                <label class="wbf-style-61c00a93" style="display:flex;align-items:center;gap:10px;font-weight:600;cursor:pointer;margin:0;">
                                    <input type="checkbox" id="wp-booking-prop-is-paused" style="width:18px;height:18px;cursor:pointer;" />
                                    <span style="color:#f97316;">⏸️</span>
                                    <?php esc_html_e( 'Pausar esta unidad', 'bookingfacil-reservas' ); ?>
                                </label>
                                <p class="description" style="margin:8px 0 0 28px;color:#a1a1aa;">
                                    <?php esc_html_e( 'No se mostrará en el catálogo ni en el buscador. La unidad mantiene toda su configuración.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </div>
                        </div>

                        <!-- CARGADOR MULTIMEDIA NATIVO DE WORDPRESS -->
                        <div class="wp-booking-form-group wbf-style-b0473a88">
                            <label><?php esc_html_e( 'Fotos de la Unidad (Hasta 5 imágenes, localizadas en tu WordPress) *', 'bookingfacil-reservas' ); ?></label>
                            <input type="hidden" id="wp-booking-prop-images-json" value="[]" />
                            <button type="button" class="button wbf-style-623c6f1b" id="wp-booking-select-images-btn" style="margin-bottom: 12px;">🖼️ <?php esc_html_e( 'Seleccionar / Subir imágenes', 'bookingfacil-reservas' ); ?></button>

                            <!-- Grilla de previsualización de imágenes -->
                            <div id="wp-booking-images-preview-grid" class="wbf-style-9551b6c4">
                                <!-- Previsualizaciones dinámicas por JS -->
                            </div>
                        </div>

                        <!-- URL DE VIDEO (YouTube / Vimeo) -->
                        <div class="wp-booking-form-group wbf-style-b0473a88">
                            <label for="wp-booking-prop-video"><?php esc_html_e( 'Enlace de Video (Opcional)', 'bookingfacil-reservas' ); ?></label>
                            <input type="url" id="wp-booking-prop-video" placeholder="<?php esc_attr_e( 'Ej: https://www.youtube.com/watch?v=...', 'bookingfacil-reservas' ); ?>" />
                        </div>

                        <div class="wp-booking-form-row">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-prop-adults"><?php esc_html_e( 'Capacidad Adultos *', 'bookingfacil-reservas' ); ?></label>
                                <input type="number" id="wp-booking-prop-adults" min="1" value="2" required />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-prop-children"><?php esc_html_e( 'Capacidad Niños', 'bookingfacil-reservas' ); ?></label>
                                <input type="number" id="wp-booking-prop-children" min="0" value="0" />
                            </div>
                        </div>

                        <!-- TARIFAS POR OCUPACIÓN -->
                        <div class="wbf-style-771e2caf">
                            <div class="wbf-style-753a6d19">
                                <input type="checkbox" id="wp-booking-prop-price-occupancy-enabled" class="wbf-style-0c379e10" />
                                <label for="wp-booking-prop-price-occupancy-enabled" class="wbf-style-61c00a93"><?php esc_html_e( 'Habilitar precios ajustados a la ocupación', 'bookingfacil-reservas' ); ?></label>
                            </div>
                            <p class="description wbf-style-eba530ae">
                                <?php esc_html_e( 'Permite cobrar un adicional por noche cuando la cantidad de huéspedes excede la capacidad base incluida.', 'bookingfacil-reservas' ); ?>
                            </p>
                            
                            <div id="wp-booking-prop-occupancy-details" class="wbf-style-224b51a7">
                                <div class="wp-booking-form-group wbf-style-d54b0aa9">
                                    <label for="wp-booking-prop-base-guests"><?php esc_html_e( 'Huéspedes incluidos en precio base *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-prop-base-guests" min="1" value="2" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- COLUMNA DERECHA -->
                    <div class="wbf-style-6446b52f">
                        <div class="wp-booking-form-row wbf-style-b0473a88">
                            <div class="wp-booking-form-group wbf-style-49cdf874">
                                <label for="wp-booking-prop-inventory"><?php esc_html_e( 'Cantidad de Unidades (Inventario) *', 'bookingfacil-reservas' ); ?></label>
                                <input type="number" id="wp-booking-prop-inventory" min="1" value="1" required />
                                <p id="wp-booking-inventory-limit-help" class="description wbf-style-c086131a"></p>
                            </div>
                        </div>

                        <div class="wp-booking-form-group wbf-style-3bc00dc6" id="wp-booking-prop-unit-names-wrapper">
                            <label class="wbf-style-3eaf550f"><?php esc_html_e( 'Nombres Identificatorios de cada Unidad Física', 'bookingfacil-reservas' ); ?></label>
                            <p class="description wbf-style-5c53aaa4"><?php esc_html_e( 'Asigna un nombre o número único a cada unidad física (ej: "Cabaña 101", "Cabaña 102").', 'bookingfacil-reservas' ); ?></p>
                            <div id="wp-booking-prop-unit-names-container" class="wbf-style-d7bb5fd2">
                                <!-- Inputs generados dinámicamente por JS -->
                            </div>
                        </div>

                        <!-- SERVICIOS DINÁMICOS CON PRECIO -->
                        <div class="wp-booking-form-group wbf-style-7002f9ca">
                            <label class="wbf-style-948e6d6e">
                                <span><?php esc_html_e( 'Servicios y Extras', 'bookingfacil-reservas' ); ?></span>
                                <button type="button" class="button button-small" id="wp-booking-add-service-field-btn">＋ <?php esc_html_e( 'Agregar Servicio', 'bookingfacil-reservas' ); ?></button>
                            </label>
                            <p class="description wbf-style-5c53aaa4">
                                <?php esc_html_e( 'Ingresa el nombre del servicio y el costo adicional en pesos (escribe 0 si está incluido sin cargo).', 'bookingfacil-reservas' ); ?>
                            </p>

                            <!-- Cabecera de la tabla de servicios (Gestionada por JS) -->
                            <div id="wp-booking-services-header" class="wbf-style-bac35854">
                                <span><?php esc_html_e( 'Servicio / Extra', 'bookingfacil-reservas' ); ?></span>
                                <span><?php esc_html_e( 'Lógica de Cobro', 'bookingfacil-reservas' ); ?></span>
                                <span><?php esc_html_e( 'Costo (ARS)', 'bookingfacil-reservas' ); ?></span>
                                <span></span>
                            </div>

                            <div id="wp-booking-services-list-container" class="wbf-style-d7bb5fd2">
                                <!-- Filas de servicios dinámicas por JS -->
                            </div>
                        </div>

                        <!-- REGLAS DE RESERVA Y SINCRONIZACIÓN ICAL -->
                        <div style="border:1px solid #3f3f46;border-radius:8px;padding:16px;margin:16px 0;background:#18181b;">
                            <h3 style="color:#00b4b9;margin-top:0;font-size:15px;display:flex;align-items:center;gap:8px;">
                                ⚙️ <?php esc_html_e( 'Reglas de Reserva y Sincronización iCal', 'bookingfacil-reservas' ); ?>
                            </h3>

                            <div style="display:flex;gap:12px;margin-bottom:12px;">
                                <div class="wp-booking-form-group" style="flex:1;">
                                    <label for="wp-booking-prop-min-nights" style="color:#e4e4e7;font-size:12px;"><?php esc_html_e( 'Estadía Mín. (Noches)', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-prop-min-nights" min="1" value="1" style="width:100%;" />
                                </div>
                                <div class="wp-booking-form-group" style="flex:1;">
                                    <label for="wp-booking-prop-max-nights" style="color:#e4e4e7;font-size:12px;"><?php esc_html_e( 'Estadía Máx. (Opcional)', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-prop-max-nights" min="1" placeholder="<?php esc_attr_e( 'Sin límite', 'bookingfacil-reservas' ); ?>" style="width:100%;" />
                                </div>
                                <div class="wp-booking-form-group" style="flex:1;">
                                    <label for="wp-booking-prop-buffer-days" style="color:#e4e4e7;font-size:12px;"><?php esc_html_e( 'Días Limpieza (Buffer)', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-prop-buffer-days" min="0" value="0" style="width:100%;" />
                                </div>
                            </div>

                            <div class="wp-booking-form-group" style="margin-bottom:12px;">
                                <label style="color:#e4e4e7;font-size:12px;"><?php esc_html_e( 'Días de Ingreso (Check-in) Permitidos', 'bookingfacil-reservas' ); ?></label>
                                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;color:#e4e4e7;font-size:12px;">
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="1" checked> <?php esc_html_e( 'Lun', 'bookingfacil-reservas' ); ?></label>
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="2" checked> <?php esc_html_e( 'Mar', 'bookingfacil-reservas' ); ?></label>
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="3" checked> <?php esc_html_e( 'Mié', 'bookingfacil-reservas' ); ?></label>
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="4" checked> <?php esc_html_e( 'Jue', 'bookingfacil-reservas' ); ?></label>
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="5" checked> <?php esc_html_e( 'Vie', 'bookingfacil-reservas' ); ?></label>
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="6" checked> <?php esc_html_e( 'Sáb', 'bookingfacil-reservas' ); ?></label>
                                    <label><input type="checkbox" class="wp-booking-checkin-day" value="0" checked> <?php esc_html_e( 'Dom', 'bookingfacil-reservas' ); ?></label>
                                </div>
                                <p class="description" style="margin:4px 0 0 0;color:#a1a1aa;font-size:11px;"><?php esc_html_e( 'Marca los días en que permites que los huéspedes ingresen.', 'bookingfacil-reservas' ); ?></p>
                            </div>

                            <div class="wp-booking-form-group" style="margin-bottom:0;">
                                <label for="wp-booking-prop-ical-export-url" style="color:#e4e4e7;font-size:12px;"><?php esc_html_e( 'Enlace iCal de Exportación (Para Airbnb / Booking)', 'bookingfacil-reservas' ); ?></label>
                                <div style="display:flex;gap:8px;margin-top:4px;">
                                    <input type="text" id="wp-booking-prop-ical-export-url" readonly style="background:#09090b;color:#00b4b9;font-family:monospace;font-size:11px;flex:1;" placeholder="<?php esc_attr_e( 'Se generará al guardar la unidad', 'bookingfacil-reservas' ); ?>" />
                                    <button type="button" class="button button-secondary" id="wp-booking-copy-ical-btn" style="white-space:nowrap;">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
                                </div>
                                <p class="description" style="margin:4px 0 0 0;color:#a1a1aa;font-size:11px;"><?php esc_html_e( 'Copia este enlace para pegarlo en Airbnb / Booking.com.', 'bookingfacil-reservas' ); ?></p>
                            </div>
                        </div>
                    </div>
                </div>

                <button type="submit" id="wp-booking-prop-save-btn" class="button button-primary button-large wbf-style-199b6f0e">💾 <?php esc_html_e( 'Guardar Unidad Habitacional', 'bookingfacil-reservas' ); ?></button>
            </form>
        </div>
    </div>
    </div>
    <?php
}
