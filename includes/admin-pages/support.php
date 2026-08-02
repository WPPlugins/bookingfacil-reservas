<?php
/**
 * Support Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_support_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">💬 <?php esc_html_e( 'Soporte y Ayuda', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( '¿Tenés dudas, detectaste un error o querés sugerir una mejora? Envianos tu consulta y te responderemos a la brevedad.', 'bookingfacil-reservas' ); ?></p>

        <div class="wbf-style-94c093c6">
            <!-- Ficha Izquierda: Formulario de Contacto -->
            <div class="wp-booking-tab-content wbf-style-e828ccc0">
                <h2 class="wbf-style-bb31ae93">📝 <?php esc_html_e( 'Enviar una Consulta', 'bookingfacil-reservas' ); ?></h2>
                <hr class="wbf-style-7aaa0215">
                
                <div id="wp-booking-support-feedback" class="wbf-style-2a3958e2"></div>

                <form id="wp-booking-support-form">
                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-support-type" class="wbf-style-a26c3c81"><?php esc_html_e( 'Tipo de Consulta *', 'bookingfacil-reservas' ); ?></label>
                        <select id="wp-booking-support-type" required class="wbf-style-a7a15996">
                            <option value="question"><?php esc_html_e( 'Consulta General / Pregunta', 'bookingfacil-reservas' ); ?></option>
                            <option value="error_report"><?php esc_html_e( 'Reporte de Error / Bug', 'bookingfacil-reservas' ); ?></option>
                            <option value="feature_request"><?php esc_html_e( 'Sugerencia de Nueva Funcionalidad', 'bookingfacil-reservas' ); ?></option>
                        </select>
                    </div>

                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-support-subject" class="wbf-style-a26c3c81"><?php esc_html_e( 'Asunto *', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="wp-booking-support-subject" required placeholder="<?php esc_attr_e( 'Ej: Error al sincronizar calendario', 'bookingfacil-reservas' ); ?>" class="wbf-style-a7a15996" />
                    </div>

                    <div class="wp-booking-form-group wbf-style-7002f9ca">
                        <label for="wp-booking-support-message" class="wbf-style-a26c3c81"><?php esc_html_e( 'Mensaje / Detalle *', 'bookingfacil-reservas' ); ?></label>
                        <textarea id="wp-booking-support-message" required rows="6" placeholder="<?php esc_attr_e( 'Describí tu consulta detalladamente. Si es un error, indicanos los pasos para reproducirlo.', 'bookingfacil-reservas' ); ?>" class="wbf-style-24921cef"></textarea>
                    </div>

                    <button type="submit" class="button button-primary wbf-style-957233b1" id="wp-booking-support-submit">
                        ✉️ <?php esc_html_e( 'Enviar Mensaje de Soporte', 'bookingfacil-reservas' ); ?>
                    </button>
                </form>
            </div>

            <!-- Ficha Derecha: Historial de Consultas -->
            <div class="wp-booking-tab-content wbf-style-efd7badc">
                <div class="wbf-style-aa616725">
                    <h2 class="wbf-style-13a6c1fe">📂 <?php esc_html_e( 'Historial de Soporte', 'bookingfacil-reservas' ); ?></h2>
                    
                    <!-- Pestañas de Filtrado Rápido -->
                    <div class="wp-booking-support-filters wbf-style-4a5d9a10">
                        <button type="button" class="wp-booking-filter-btn active" data-filter="pending"><?php esc_html_e( 'Pendientes', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="wp-booking-filter-btn" data-filter="resolved"><?php esc_html_e( 'Resueltos', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="wp-booking-filter-btn" data-filter="all"><?php esc_html_e( 'Todos', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>
                <hr class="wbf-style-7aaa0215">
                
                <div id="wp-booking-tickets-history-container" class="wbf-style-fef49867">
                    <p class="wbf-style-38b02451"><?php esc_html_e( 'Cargando historial de tickets...', 'bookingfacil-reservas' ); ?></p>
                </div>
            </div>
        </div>
    </div>

    <?php
}
