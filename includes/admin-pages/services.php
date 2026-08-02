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
                <div id="wp-booking-global-services-list" class="wbf-style-285a0224">
                    <!-- Se renderizará por JS -->
                </div>
                <button type="button" class="button" id="wp-booking-add-global-service-btn">＋ <?php esc_html_e( 'Agregar Servicio a la Lista', 'bookingfacil-reservas' ); ?></button>
                <br><br>
                <button type="submit" class="button button-primary button-large">💾 <?php esc_html_e( 'Guardar Lista de Servicios', 'bookingfacil-reservas' ); ?></button>
            </form>
        </div>
    </div>
    <?php
}
