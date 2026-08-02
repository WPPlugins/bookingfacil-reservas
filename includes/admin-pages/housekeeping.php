<?php
/**
 * Housekeeping Page Renderer
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_housekeeping_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">🧹 <?php esc_html_e( 'Limpieza y Housekeeping', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Controla el estado operativo e higiénico de tus unidades físicas. Registra partes de limpieza diaria, bloquea unidades por mantenimiento y añade notas de incidencias.', 'bookingfacil-reservas' ); ?></p>

        <!-- Barra de Herramientas y Filtros -->
        <div class="wbf-style-cb41031f">
            
            <div class="wbf-style-70ed9ed3">
                <!-- Buscador rápido -->
                <input type="text" id="wp-booking-hk-search" placeholder="<?php esc_attr_e( '🔍 Buscar cabaña o habitación...', 'bookingfacil-reservas' ); ?>" class="wbf-style-ae66728b" />
                
                <!-- Filtro de propiedad -->
                <select id="wp-booking-hk-property-filter" class="wbf-style-5aa278e6">
                    <option value=""><?php esc_html_e( '🏢 Todas las Propiedades', 'bookingfacil-reservas' ); ?></option>
                </select>

                <!-- Filtro de estado -->
                <select id="wp-booking-hk-status-filter" class="wbf-style-524e7c4a">
                    <option value=""><?php esc_html_e( '🧹 Todos los Estados', 'bookingfacil-reservas' ); ?></option>
                    <option value="clean"><?php esc_html_e( '🟢 Limpias', 'bookingfacil-reservas' ); ?></option>
                    <option value="dirty"><?php esc_html_e( '🔴 Sucias', 'bookingfacil-reservas' ); ?></option>
                    <option value="cleaning"><?php esc_html_e( '🟡 En Limpieza', 'bookingfacil-reservas' ); ?></option>
                    <option value="maintenance"><?php esc_html_e( '🛠️ En Mantenimiento', 'bookingfacil-reservas' ); ?></option>
                </select>
            </div>

            <div class="wbf-style-13262f5a">
                <!-- Botón de recarga -->
                <button type="button" id="wp-booking-hk-reload-btn" class="button wbf-style-ee8313ff">
                    🔄 <?php esc_html_e( 'Actualizar', 'bookingfacil-reservas' ); ?>
                </button>
                <!-- Botón de descarga PDF -->
                <button type="button" id="wp-booking-hk-pdf-btn" class="button button-primary wbf-style-2fc6457f">
                    📄 <?php esc_html_e( 'Descargar PDF', 'bookingfacil-reservas' ); ?>
                </button>
            </div>
        </div>

        <!-- Indicador de carga -->
        <div id="wp-booking-hk-loading" class="wbf-style-dfbd4899">
            <span class="wp-booking-admin-spinner wbf-style-36554995"></span>
            <p class="wbf-style-4ba17255"><?php esc_html_e( 'Cargando inventario de unidades y estados...', 'bookingfacil-reservas' ); ?></p>
        </div>

        <!-- Grilla Principal de Unidades Físicas -->
        <div id="wp-booking-hk-grid-container" class="wbf-style-224b51a7">
            <!-- El JS agrupará aquí las unidades por Propiedad / Categoría y renderizará las tarjetas -->
        </div>

        <!-- MODAL: REGISTRAR PARTE DE LIMPIEZA / MANTENIMIENTO -->
        <div id="wp-booking-hk-modal" class="wp-booking-admin-modal">
            <div class="wp-booking-admin-modal-content wbf-style-2383b5f1">
                <span class="wp-booking-admin-modal-close" id="wp-booking-hk-modal-close">&times;</span>
                <h2 id="wp-booking-hk-modal-title"><?php esc_html_e( 'Actualizar Unidad Física', 'bookingfacil-reservas' ); ?></h2>
                <hr>
                <br>
                <div id="wp-booking-hk-modal-feedback" class="wp-booking-admin-feedback wbf-style-eeaa6bc3"></div>

                <form id="wp-booking-hk-form">
                    <input type="hidden" id="wp-booking-hk-unit-id" />
                    <input type="hidden" id="wp-booking-hk-unit-name" />

                    <!-- Info informativa -->
                    <div class="wbf-style-37971297">
                        <p class="wbf-style-e5e1d024"><strong><?php esc_html_e( 'Alojamiento:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-hk-lbl-type">-</span></p>
                        <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Unidad Física:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-hk-lbl-name">-</span></p>
                    </div>

                    <!-- Estado -->
                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-hk-status"><?php esc_html_e( 'Estado de la Unidad *', 'bookingfacil-reservas' ); ?></label>
                        <select id="wp-booking-hk-status" required>
                            <option value="clean"><?php esc_html_e( '🟢 Limpia / Lista para ingreso', 'bookingfacil-reservas' ); ?></option>
                            <option value="dirty"><?php esc_html_e( '🔴 Sucia / Requiere limpieza', 'bookingfacil-reservas' ); ?></option>
                            <option value="cleaning"><?php esc_html_e( '🟡 En Limpieza / Personal trabajando', 'bookingfacil-reservas' ); ?></option>
                            <option value="maintenance"><?php esc_html_e( '🛠️ En Mantenimiento / Bloqueada', 'bookingfacil-reservas' ); ?></option>
                        </select>
                    </div>

                    <!-- Encargado -->
                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-hk-cleaner"><?php esc_html_e( 'Personal Asignado / Mucama', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="wp-booking-hk-cleaner" placeholder="<?php esc_attr_e( 'Ej: María Gómez', 'bookingfacil-reservas' ); ?>" />
                    </div>

                    <!-- Notas / Incidencias -->
                    <div class="wp-booking-form-group wbf-style-7002f9ca">
                        <label for="wp-booking-hk-notes"><?php esc_html_e( 'Novedades de la Habitación / Notas de Mantenimiento', 'bookingfacil-reservas' ); ?></label>
                        <textarea id="wp-booking-hk-notes" rows="5" placeholder="<?php esc_attr_e( 'Ej: Falta control remoto de la TV. Todo impecable. Aire acondicionado hace ruido.', 'bookingfacil-reservas' ); ?>" class="wbf-style-c98f40e5"></textarea>
                    </div>

                    <button type="submit" class="button button-primary button-large wbf-style-70db9859" id="wp-booking-hk-submit-btn">💾 <?php esc_html_e( 'Guardar Estado Operativo', 'bookingfacil-reservas' ); ?></button>
                </form>
            </div>
        </div>
    </div>
    <?php
}
