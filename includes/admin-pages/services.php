<?php
/**
 * Services Configuration Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_services_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">🛠️ <?php esc_html_e( 'Gestión de Servicios', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Define los servicios adicionales que ofrece tu establecimiento. Luego podrás asignarlos a cada unidad habitacional y definir si tienen costo adicional.', 'bookingfacil-reservas' ); ?></p>

        <div class="wp-booking-tab-content wbf-style-0132c7ed">
            <h2><?php esc_html_e( 'Servicios del Establecimiento', 'bookingfacil-reservas' ); ?></h2>
            <p class="description">
                <?php esc_html_e( 'Crea la lista de comodidades disponibles. Al configurar las unidades habitacionales, podrás activarlas fácilmente e indicar sus tarifas individuales.', 'bookingfacil-reservas' ); ?>
            </p>
            <br>

            <div id="wp-booking-global-services-feedback" class="wp-booking-admin-feedback wbf-style-15c4106a"></div>

            <form id="wp-booking-global-services-form">
                <div class="wp-booking-services-table-wrap">
                    <div class="wp-booking-services-table-header">
                        <div class="wp-booking-col-icon"><?php esc_html_e( 'Ícono', 'bookingfacil-reservas' ); ?></div>
                        <div class="wp-booking-col-name"><?php esc_html_e( 'Nombre del Servicio / Amenidad', 'bookingfacil-reservas' ); ?></div>
                        <div class="wp-booking-col-actions"><?php esc_html_e( 'Estado / Acción', 'bookingfacil-reservas' ); ?></div>
                    </div>
                    <div id="wp-booking-global-services-list" class="wp-booking-services-list-container">
                        <!-- Se renderizará por JS -->
                    </div>
                </div>
                <div style="margin-top: 15px; margin-bottom: 20px;">
                    <button type="button" class="button" id="wp-booking-add-global-service-btn">＋ <?php esc_html_e( 'Agregar Servicio a la Lista', 'bookingfacil-reservas' ); ?></button>
                </div>
                <button type="submit" class="button button-primary button-large">💾 <?php esc_html_e( 'Guardar Lista de Servicios', 'bookingfacil-reservas' ); ?></button>
            </form>
        </div>
    </div>
    <?php
}
