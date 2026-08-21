<?php
/**
 * Subscription Payments & Invoices Page Renderer
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_subscription_payments_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container" id="wp-booking-subscription-payments-wrap">
        <div class="wp-booking-payments-header-row">
            <div>
                <h1 class="wp-booking-admin-title">💳 <?php esc_html_e( 'Pagos y Facturas', 'bookingfacil-reservas' ); ?></h1>
                <p><?php esc_html_e( 'Acá podés ver el historial de pagos de tu suscripción y descargar o reenviar tus facturas.', 'bookingfacil-reservas' ); ?></p>
            </div>
            <button type="button" id="wp-booking-sync-payments-header-btn" class="wp-booking-saas-btn-primary wp-booking-payments-header-btn">
                🔄 <?php esc_html_e( 'Sincronizar Pagos / Emitir Factura', 'bookingfacil-reservas' ); ?>
            </button>
        </div>

        <div id="wp-booking-subscription-payments-feedback" class="wp-booking-saas-feedback"></div>

        <div class="wp-booking-saas-loading" id="wp-booking-subscription-payments-loading"><?php esc_html_e( 'Cargando pagos...', 'bookingfacil-reservas' ); ?></div>

        <div id="wp-booking-subscription-payments-table-wrap" class="wp-booking-ic-f2892a2e">
            <table class="wp-list-table widefat fixed striped" id="wp-booking-subscription-payments-table">
                <thead>
                    <tr>
                        <th><?php esc_html_e( 'Fecha', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Plan', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Monto', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Método', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Factura', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>
        </div>

        <div id="wp-booking-subscription-payments-empty" class="wp-booking-saas-empty-state wp-booking-ic-f2892a2e">
            <h3><?php esc_html_e( 'Aún no ves tus pagos registrados', 'bookingfacil-reservas' ); ?></h3>
            <p><?php esc_html_e( 'Si ya realizaste un pago en Mercado Pago, hacé clic en el botón para sincronizar tus pagos y solicitar la factura ARCA.', 'bookingfacil-reservas' ); ?></p>
            <div class="wp-booking-empty-actions">
                <button type="button" id="wp-booking-sync-payments-btn" class="wp-booking-saas-btn-primary">🔄 <?php esc_html_e( 'Sincronizar Pagos con Mercado Pago / ARCA', 'bookingfacil-reservas' ); ?></button>
                <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-support' ) ); ?>" class="button"><?php esc_html_e( 'Contactar a soporte', 'bookingfacil-reservas' ); ?></a>
            </div>
        </div>
    </div>
    <?php
}
