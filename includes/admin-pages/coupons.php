<?php
/**
 * Discount Coupons Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_coupons_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    $saved_api_key = booking_facil_get_api_key();
    $api_data = booking_facil_check_api_status($saved_api_key);
    
    // Obtener el ID de la primera propiedad asociada para guardar los cupones
    $property_id = isset($api_data['properties']) && count($api_data['properties']) > 0 ? $api_data['properties'][0]['id'] : '1';
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">🎁 <?php esc_html_e( 'Cupones de Descuento', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Crea, edita y administra códigos promocionales para que tus huéspedes apliquen descuentos en sus reservas.', 'bookingfacil-reservas' ); ?></p>

        <div class="wp-booking-tab-content wbf-style-0132c7ed">
            <div class="wp-booking-admin-actions">
                <h2><?php esc_html_e( 'Mis Cupones de Descuento', 'bookingfacil-reservas' ); ?></h2>
                <button type="button" class="button button-primary" id="wp-booking-add-coupon-btn">＋ <?php esc_html_e( 'Crear Nuevo Cupón', 'bookingfacil-reservas' ); ?></button>
            </div>

            <table class="wp-booking-admin-table widefat striped">
                <thead>
                    <tr>
                        <th><?php esc_html_e( 'Código', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Tipo', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Descuento', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Mín. Reserva', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Válido Reservas', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Vence en', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Usos', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Estado', 'bookingfacil-reservas' ); ?></th>
                        <th class="wbf-style-21b9fcfc"><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-coupons-list">
                    <tr>
                        <td colspan="9"><?php esc_html_e( 'Cargando cupones de descuento...', 'bookingfacil-reservas' ); ?></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- MODAL: CREAR/EDITAR CUPÓN -->
    <div id="wp-booking-coupon-modal" class="wp-booking-admin-modal wbf-style-32380c86">
        <div class="wp-booking-admin-modal-content wbf-style-bcb4b0fa">
            <span class="wp-booking-admin-modal-close" id="wp-booking-coupon-modal-close">&times;</span>
            <h2 id="wp-booking-coupon-modal-title"><?php esc_html_e( 'Crear Nuevo Cupón', 'bookingfacil-reservas' ); ?></h2>
            <hr>
            <br>
            <div id="wp-booking-coupon-feedback" class="wbf-style-224b51a7"></div>

            <form id="wp-booking-coupon-form">
                <input type="hidden" id="wp-booking-coupon-id" />
                <input type="hidden" id="wp-booking-coupon-property-id" value="<?php echo esc_attr($property_id); ?>" />

                <div class="wp-booking-form-group wbf-style-b0473a88">
                    <label for="wp-booking-coupon-code"><?php esc_html_e( 'Código del Cupón *', 'bookingfacil-reservas' ); ?></label>
                    <input type="text" id="wp-booking-coupon-code" required placeholder="<?php esc_attr_e( 'Ej: VERANO2026', 'bookingfacil-reservas' ); ?>" class="wbf-style-90fefe9a" />
                    <p class="description wbf-style-25c33d66"><?php esc_html_e( 'El código que el huésped ingresará en el checkout. Solo letras y números.', 'bookingfacil-reservas' ); ?></p>
                </div>

                <div class="wp-booking-form-row wbf-style-726b7fb2">
                    <div class="wp-booking-form-group wbf-style-49cdf874">
                        <label for="wp-booking-coupon-type"><?php esc_html_e( 'Tipo de Descuento *', 'bookingfacil-reservas' ); ?></label>
                        <select id="wp-booking-coupon-type" required class="wbf-style-a7a15996">
                            <option value="percentage"><?php esc_html_e( 'Porcentaje (%)', 'bookingfacil-reservas' ); ?></option>
                            <option value="fixed"><?php esc_html_e( 'Monto Fijo ($)', 'bookingfacil-reservas' ); ?></option>
                        </select>
                    </div>
                    <div class="wp-booking-form-group wbf-style-49cdf874">
                        <label for="wp-booking-coupon-value"><?php esc_html_e( 'Valor del Descuento *', 'bookingfacil-reservas' ); ?></label>
                        <input type="number" id="wp-booking-coupon-value" required min="0.01" step="0.01" placeholder="<?php esc_attr_e( 'Ej: 10 o 5000', 'bookingfacil-reservas' ); ?>" />
                    </div>
                </div>

                <div class="wp-booking-form-group wbf-style-b0473a88">
                    <label for="wp-booking-coupon-min-amount"><?php esc_html_e( 'Monto Mínimo de Compra', 'bookingfacil-reservas' ); ?></label>
                    <input type="number" id="wp-booking-coupon-min-amount" min="0" step="0.01" placeholder="<?php esc_attr_e( 'Ej: 20000 (Opcional)', 'bookingfacil-reservas' ); ?>" />
                    <p class="description wbf-style-25c33d66"><?php esc_html_e( 'Monto mínimo total de la reserva requerido para aplicar el cupón.', 'bookingfacil-reservas' ); ?></p>
                </div>

                <div class="wp-booking-form-row wbf-style-726b7fb2">
                    <div class="wp-booking-form-group wbf-style-49cdf874">
                        <label for="wp-booking-coupon-start-date"><?php esc_html_e( 'Válido Desde (Checkin)', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="wp-booking-coupon-start-date" class="wp-booking-flatpickr" placeholder="<?php esc_attr_e( 'Cualquier fecha', 'bookingfacil-reservas' ); ?>" />
                    </div>
                    <div class="wp-booking-form-group wbf-style-49cdf874">
                        <label for="wp-booking-coupon-end-date"><?php esc_html_e( 'Válido Hasta (Checkout)', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="wp-booking-coupon-end-date" class="wp-booking-flatpickr" placeholder="<?php esc_attr_e( 'Cualquier fecha', 'bookingfacil-reservas' ); ?>" />
                    </div>
                </div>
                <p class="description wbf-style-d2c921ce"><?php esc_html_e( 'Define el rango de estadía en el cual se permite aplicar el cupón.', 'bookingfacil-reservas' ); ?></p>

                <div class="wp-booking-form-row wbf-style-726b7fb2">
                    <div class="wp-booking-form-group wbf-style-49cdf874">
                        <label for="wp-booking-coupon-expires"><?php esc_html_e( 'Fecha de Expiración', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="wp-booking-coupon-expires" class="wp-booking-flatpickr" placeholder="<?php esc_attr_e( 'Sin límite de tiempo', 'bookingfacil-reservas' ); ?>" />
                        <p class="description wbf-style-25c33d66"><?php esc_html_e( 'Fecha límite en la que el cupón se puede canjear.', 'bookingfacil-reservas' ); ?></p>
                    </div>
                    <div class="wp-booking-form-group wbf-style-49cdf874">
                        <label for="wp-booking-coupon-max-uses"><?php esc_html_e( 'Límite de Usos Totales', 'bookingfacil-reservas' ); ?></label>
                        <input type="number" id="wp-booking-coupon-max-uses" min="1" placeholder="<?php esc_attr_e( 'Ilimitado', 'bookingfacil-reservas' ); ?>" />
                        <p class="description wbf-style-25c33d66"><?php esc_html_e( 'Cantidad máxima de reservas que pueden usar este cupón.', 'bookingfacil-reservas' ); ?></p>
                    </div>
                </div>

                <div class="wp-booking-form-group wbf-style-d70988e6">
                    <input type="checkbox" id="wp-booking-coupon-active" checked class="wbf-style-0c379e10" />
                    <label for="wp-booking-coupon-active" class="wbf-style-33f78ce7"><?php esc_html_e( 'Cupón Activo', 'bookingfacil-reservas' ); ?></label>
                </div>

                <hr class="wbf-style-7aaa0215">

                <div class="wbf-style-4707799c">
                    <button type="button" class="button" id="wp-booking-coupon-cancel-btn"><?php esc_html_e( 'Cancelar', 'bookingfacil-reservas' ); ?></button>
                    <button type="submit" class="button button-primary" id="wp-booking-coupon-save-btn"><?php esc_html_e( 'Guardar Cupón', 'bookingfacil-reservas' ); ?></button>
                </div>
            </form>
        </div>
    </div>
    <?php
}
