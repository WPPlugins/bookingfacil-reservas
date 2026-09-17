<?php
/**
 * Payments Configuration Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_payments_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }

    $saved_api_key = booking_facil_get_api_key();
    $api_data = booking_facil_check_api_status($saved_api_key, true);
    $owner_mp_email = (!empty($api_data['mp_email'])) ? $api_data['mp_email'] : booking_facil_get_mp_email();
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container"> 
         <h1 class="wp-booking-admin-title">💳 <?php esc_html_e( 'Métodos de Pago', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Configura las opciones de cobro disponibles para tus huéspedes al reservar en línea, definiendo políticas de seña, descuentos y recargos comerciales.', 'bookingfacil-reservas' ); ?></p>
 
        <div class="wp-booking-tab-content wbf-style-dbd95bde">
            <div id="wp-booking-payment-feedback" class="wbf-style-6d940cb2"></div>
 
            <div id="wp-booking-missing-wpurl-warning" class="wbf-style-4e9bc154">
                <strong>⚠️ <?php esc_html_e( 'URL del sitio web no configurada', 'bookingfacil-reservas' ); ?></strong><br>
                <?php esc_html_e( 'Para poder cobrar con Mercado Pago o Transferencia, necesitás configurar la URL de tu WordPress en la propiedad.', 'bookingfacil-reservas' ); ?>
                <a href="<?php echo esc_url( admin_url('admin.php?page=booking-config') ); ?>" class="wp-booking-warning-link"><?php esc_html_e( 'Ir a Configuración de la propiedad', 'bookingfacil-reservas' ); ?></a>.
            </div>
 
            <?php if ( isset( $_GET['mp_connected'] ) && '1' === sanitize_text_field( wp_unslash( $_GET['mp_connected'] ) ) ) : ?>
            <div class="notice notice-success is-dismissible wbf-own-notice wbf-style-ba292da3">
                <p>✅ <strong><?php esc_html_e( 'Mercado Pago conectado exitosamente.', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Ya podés recibir pagos online con tarjetas y dinero en cuenta.', 'bookingfacil-reservas' ); ?></p>
            </div>
            <?php endif; ?>

            <?php if ( isset( $_GET['mp_error'] ) ) : ?>
                <?php $mp_error_code = sanitize_text_field( wp_unslash( $_GET['mp_error'] ) ); ?>
            <div class="notice notice-error is-dismissible wbf-own-notice wbf-style-ba292da3">
                <p>
                    ❌ <strong><?php esc_html_e( 'No se pudo conectar Mercado Pago.', 'bookingfacil-reservas' ); ?></strong>
                    <?php if ( 'invalid_client' === $mp_error_code ) : ?>
                        <?php esc_html_e( 'El client_id o client_secret de la aplicación de Mercado Pago no son válidos. Verificá las credenciales en el backend.', 'bookingfacil-reservas' ); ?>
                    <?php else : ?>
                        <?php echo esc_html( sprintf( __( 'Código de error: %s', 'bookingfacil-reservas' ), $mp_error_code ) ); ?>
                    <?php endif; ?>
                </p>
            </div>
            <?php endif; ?>
 
            <form id="wp-booking-payment-methods-form">

                <!-- 1. PAGO EN DESTINO -->
                <div class="wp-booking-payment-card wbf-style-e139e674">
                    <div class="wbf-style-948e6d6e">
                        <div>
                            <h3 class="wbf-style-3ebe526a">🏨
                                <?php esc_html_e( 'Pago en Destino', 'bookingfacil-reservas' ); ?></h3>
                            <p class="description wbf-style-e2b74ba6"><?php esc_html_e( 'Permite al huésped realizar la reserva sin abonar en línea, pagando el total en mano al ingresar al alojamiento (Habilitado por defecto).', 'bookingfacil-reservas' ); ?></p>
                        </div>
                        <label class="wp-booking-switch">
                            <input type="checkbox" id="wp-booking-pay-destino-enabled" checked />
                            <span class="wp-booking-switch-slider"></span>
                        </label>
                    </div>
                </div>

                <!-- 2. TRANSFERENCIA BANCARIA -->
                <div class="wp-booking-payment-card wbf-style-e139e674">
                    <div class="wbf-style-05cf7917">
                        <div>
                            <h3 class="wbf-style-3ebe526a">🏦
                                <?php esc_html_e( 'Transferencia Bancaria', 'bookingfacil-reservas' ); ?></h3>
                            <p class="description wbf-style-e2b74ba6"><?php esc_html_e( 'Muestra los datos de tu cuenta bancaria y permite al huésped subir el comprobante de transferencia.', 'bookingfacil-reservas' ); ?></p>
                        </div>
                        <label class="wp-booking-switch">
                            <input type="checkbox" id="wp-booking-pay-transfer-enabled" />
                            <span class="wp-booking-switch-slider"></span>
                        </label>
                    </div>

                    <!-- Panel de configuración Transferencia -->
                    <div id="wp-booking-pay-transfer-panel" class="wbf-style-224b51a7">
                        <div class="wp-booking-form-group wbf-style-7002f9ca">
                            <label for="wp-booking-pay-transfer-instructions" class="wbf-style-3eaf550f"><?php esc_html_e( 'Datos de la Cuenta e Instrucciones *', 'bookingfacil-reservas' ); ?></label>
                            <textarea id="wp-booking-pay-transfer-instructions" rows="4"
                                placeholder="<?php esc_attr_e( "Ej:\nBanco: Banco Nación\nCBU: 0110123456789012345678\nAlias: cabanas.sierras.ok\n\nPor favor, realiza la transferencia y envíanos el comprobante por WhatsApp para confirmar tu reserva.", 'bookingfacil-reservas' ); ?>" class="wbf-style-199b6f0e"></textarea>
                        </div>

                        <div class="wbf-style-0b5feda7">
                            <!-- Bloque Pago Total -->
                            <div class="wp-booking-sub-card wbf-style-9d7fbbe9">
                                <div class="wbf-style-979fb303">
                                    <h4 class="wbf-style-49f656a7">💰 <?php esc_html_e( 'Pago Completo (100%)', 'bookingfacil-reservas' ); ?></h4>
                                    <label class="wp-booking-switch wbf-style-22ddc014">
                                        <input type="checkbox" id="wp-booking-pay-transfer-total-enabled" />
                                        <span class="wp-booking-switch-slider"></span>
                                    </label>
                                </div>
                                <div id="wp-booking-pay-transfer-total-panel" class="wbf-style-224b51a7">
                                    <div class="wp-booking-form-row">
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-transfer-total-discount" class="wbf-style-262f8074"><?php esc_html_e( '% Descuento', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-transfer-total-discount" min="0" max="100"
                                                value="0" />
                                        </div>
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-transfer-total-surcharge" class="wbf-style-262f8074"><?php esc_html_e( '% Recargo', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-transfer-total-surcharge" min="0" max="100"
                                                value="0" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Bloque Pago Parcial (Seña) -->
                            <div class="wp-booking-sub-card wbf-style-9d7fbbe9">
                                <div class="wbf-style-979fb303">
                                    <h4 class="wbf-style-49f656a7">⏳ <?php esc_html_e( 'Pago Parcial (Seña)', 'bookingfacil-reservas' ); ?></h4>
                                    <label class="wp-booking-switch wbf-style-22ddc014">
                                        <input type="checkbox" id="wp-booking-pay-transfer-parcial-enabled" />
                                        <span class="wp-booking-switch-slider"></span>
                                    </label>
                                </div>
                                <div id="wp-booking-pay-transfer-parcial-panel" class="wbf-style-224b51a7">
                                    <div class="wp-booking-form-group wbf-style-3301ea9e">
                                        <label for="wp-booking-pay-transfer-parcial-percentage" class="wbf-style-262f8074"><?php esc_html_e( '% de la reserva a cobrar (Seña) *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="number" id="wp-booking-pay-transfer-parcial-percentage" min="1"
                                            max="99" value="50" />
                                    </div>
                                    <div class="wp-booking-form-row">
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-transfer-parcial-discount" class="wbf-style-262f8074"><?php esc_html_e( '% Descuento', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-transfer-parcial-discount" min="0"
                                                max="100" value="0" />
                                        </div>
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-transfer-parcial-surcharge" class="wbf-style-262f8074"><?php esc_html_e( '% Recargo', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-transfer-parcial-surcharge" min="0"
                                                max="100" value="0" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 3. MERCADO PAGO -->
                <div class="wp-booking-payment-card wbf-style-e139e674">
                    <div class="wbf-style-05cf7917">
                        <div>
                            <h3 class="wbf-style-3ebe526a">💳
                                <?php esc_html_e( 'Mercado Pago', 'bookingfacil-reservas' ); ?></h3>
                            <p class="description wbf-style-e2b74ba6"><?php esc_html_e( 'Procesa pagos online de forma automática a través de tarjetas de crédito, débito o dinero en cuenta.', 'bookingfacil-reservas' ); ?></p>
                        </div>
                        <label class="wp-booking-switch">
                            <input type="checkbox" id="wp-booking-pay-mp-enabled" />
                            <span class="wp-booking-switch-slider"></span>
                        </label>
                    </div>

                    <!-- Panel de configuración Mercado Pago -->
                    <div id="wp-booking-pay-mp-panel" class="wbf-style-224b51a7">
                        <p class="wbf-style-69dd71f1">
                            <?php esc_html_e( 'Elegí una de las dos formas de vincular tu cuenta de Mercado Pago. Ambas son seguras y solo se usan para generar los links de pago de las reservas.', 'bookingfacil-reservas' ); ?>
                        </p>

                        <div class="wbf-style-36b5aa3f">
                            <!-- Configuración manual (recomendada) -->
                            <div class="wbf-style-835a3818">
                                <div class="wbf-style-d9cf68d2">
                                    <span class="wbf-style-768e1f23">✅</span>
                                    <strong class="wbf-style-8a985c75"><?php esc_html_e( 'Configuración manual', 'bookingfacil-reservas' ); ?></strong>
                                    <span class="wbf-style-cd9c191c"><?php esc_html_e( 'RECOMENDADO', 'bookingfacil-reservas' ); ?></span>
                                </div>
                                <p class="wbf-style-9bd667c7">
                                    <?php esc_html_e( 'Copiá y pegá tus credenciales de Mercado Pago. Es la forma más rápida y no requiere autorizar permisos de terceros desde tu cuenta.', 'bookingfacil-reservas' ); ?>
                                </p>
                                <p class="wbf-style-ca9d16f9">
                                    <a href="https://www.mercadopago.com.ar/developers/panel" target="_blank" class="wbf-style-184e7b25"><?php esc_html_e( 'Mercado Pago Developers', 'bookingfacil-reservas' ); ?></a> → <?php esc_html_e( 'seleccioná tu aplicación', 'bookingfacil-reservas' ); ?> → <em><?php esc_html_e( 'Credenciales de Producción', 'bookingfacil-reservas' ); ?></em>.
                                </p>
                                <div id="wp-booking-mp-manual-connected" class="wbf-style-3bbb3985">
                                    <strong>✅ <?php esc_html_e( 'Credenciales guardadas', 'bookingfacil-reservas' ); ?></strong>
                                    <span id="wp-booking-mp-manual-expires" class="wbf-style-763852e6"></span>
                                </div>
                                <div class="wp-booking-form-row wbf-style-c42e0ec4">
                                    <div class="wp-booking-form-group wbf-style-3301ea9e">
                                        <label for="wp-booking-pay-mp-public-key" class="wbf-style-1ff20ae4"><?php esc_html_e( 'Public Key', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-pay-mp-public-key" placeholder="APP_USR-xxxxxx..." class="wbf-style-3491ec9d" />
                                        <p class="description wbf-style-e7ef9c83"><?php esc_html_e( 'Comienza con APP_USR- para producción.', 'bookingfacil-reservas' ); ?></p>
                                    </div>
                                    <div class="wp-booking-form-group wbf-style-c42e0ec4">
                                        <label for="wp-booking-pay-mp-access-token" class="wbf-style-1ff20ae4"><?php esc_html_e( 'Access Token', 'bookingfacil-reservas' ); ?></label>
                                        <input type="password" id="wp-booking-pay-mp-access-token" placeholder="APP_USR-xxxxxx-xxxxxx..." class="wbf-style-3491ec9d" />
                                        <p class="description wbf-style-e7ef9c83"><?php esc_html_e( 'Comienza con APP_USR- para producción.', 'bookingfacil-reservas' ); ?></p>
                                    </div>
                                </div>

                                <div id="wp-booking-mp-test-feedback" class="wbf-style-0322d0f1"></div>

                                <button type="button" id="wp-booking-mp-test-btn" class="button wbf-style-dbb985c2">
                                    🔌 <?php esc_html_e( 'Probar conexión', 'bookingfacil-reservas' ); ?>
                                </button>
                                <p class="description wbf-style-ddc3d273">
                                    <?php esc_html_e( 'Guardar solo almacena las credenciales. Presioná Probar conexión para verificar que Mercado Pago las acepte antes de recibir reservas.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </div>

                            <!-- OAuth Connect (alternativa) -->
                            <div class="wbf-style-a0bf7d1c">
                                <div class="wbf-style-d9cf68d2">
                                    <span class="wbf-style-768e1f23">🔗</span>
                                    <strong class="wbf-style-8a985c75"><?php esc_html_e( 'Conectar con Mercado Pago', 'bookingfacil-reservas' ); ?></strong>
                                    <span class="wbf-style-2915ddb3"><?php esc_html_e( 'ALTERNATIVA', 'bookingfacil-reservas' ); ?></span>
                                </div>
                                <p class="wbf-style-abf11323">
                                    <?php esc_html_e( 'Conectá tu cuenta con un solo clic. Mercado Pago te pedirá autorizar a Booking Fácil para cobrar en tu nombre.', 'bookingfacil-reservas' ); ?>
                                </p>
                                <p class="wbf-style-04fccd9d">
                                    <strong><?php esc_html_e( 'Permisos solicitados:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'generar y administrar pagos, consultar movimientos, gestionar devoluciones y acceso a tu perfil público.', 'bookingfacil-reservas' ); ?>
                                </p>

                                <div id="wp-booking-mp-oauth-section" class="wbf-style-07c308b0">
                                    <div id="wp-booking-mp-oauth-disconnected" class="wbf-style-224b51a7">
                                        <button type="button" id="wp-booking-mp-connect-btn" class="button button-primary wbf-style-e163c751" data-mp-email="<?php echo esc_attr( $owner_mp_email ); ?>">
                                               🔗 <?php esc_html_e( 'Conectar con Mercado Pago', 'bookingfacil-reservas' ); ?>
                                        </button>
                                        
                                        <div class="wbf-own-notice wbf-mp-contact-notice" id="wp-booking-mp-contact-email-notice">
                                            <?php if ( ! empty( $owner_mp_email ) ) : ?>
                                            <p>
                                                <?php esc_html_e( 'E-mail de Mercado Pago registrado:', 'bookingfacil-reservas' ); ?>
                                                <strong id="wp-booking-mp-contact-email-display"><?php echo esc_html( $owner_mp_email ); ?></strong>
                                            </p>
                                            <?php endif; ?>
                                            <p>
                                                <?php esc_html_e( 'Al conectar con Mercado Pago se autorizará a Booking Fácil para cobrar en tu cuenta. Podés configurar o cambiar el e-mail en Configuración.', 'bookingfacil-reservas' ); ?>
                                                <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-config' ) ); ?>"><?php esc_html_e( 'Ir a Configuración', 'bookingfacil-reservas' ); ?></a>.
                                            </p>
                                        </div>
                                    </div>
                                    <div id="wp-booking-mp-oauth-connected" class="wbf-style-fed820ac">
                                        <strong>✅ <?php esc_html_e( 'Mercado Pago conectado', 'bookingfacil-reservas' ); ?></strong>
                                        <small id="wp-booking-mp-oauth-expires" class="wbf-style-763852e6"></small>
                                    </div>
                                    <button type="button" id="wp-booking-mp-disconnect-btn" class="button button-secondary wbf-style-f43c5fbb">
                                        <?php esc_html_e( 'Desconectar cuenta OAuth', 'bookingfacil-reservas' ); ?>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div class="wbf-style-0b5feda7">
                            <!-- Bloque Pago Total -->
                            <div class="wp-booking-sub-card wbf-style-9d7fbbe9">
                                <div class="wbf-style-979fb303">
                                    <h4 class="wbf-style-49f656a7">💰 <?php esc_html_e( 'Pago Completo (100%)', 'bookingfacil-reservas' ); ?></h4>
                                    <label class="wp-booking-switch wbf-style-22ddc014">
                                        <input type="checkbox" id="wp-booking-pay-mp-total-enabled" />
                                        <span class="wp-booking-switch-slider"></span>
                                    </label>
                                </div>
                                <div id="wp-booking-pay-mp-total-panel" class="wbf-style-224b51a7">
                                    <div class="wp-booking-form-row">
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-mp-total-discount" class="wbf-style-262f8074"><?php esc_html_e( '% Descuento', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-mp-total-discount" min="0" max="100"
                                                value="0" />
                                        </div>
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-mp-total-surcharge" class="wbf-style-262f8074"><?php esc_html_e( '% Recargo', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-mp-total-surcharge" min="0" max="100"
                                                value="0" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Bloque Pago Parcial (Seña) -->
                            <div class="wp-booking-sub-card wbf-style-9d7fbbe9">
                                <div class="wbf-style-979fb303">
                                    <h4 class="wbf-style-49f656a7">⏳ <?php esc_html_e( 'Pago Parcial (Seña)', 'bookingfacil-reservas' ); ?></h4>
                                    <label class="wp-booking-switch wbf-style-22ddc014">
                                        <input type="checkbox" id="wp-booking-pay-mp-parcial-enabled" />
                                        <span class="wp-booking-switch-slider"></span>
                                    </label>
                                </div>
                                <div id="wp-booking-pay-mp-parcial-panel" class="wbf-style-224b51a7">
                                    <div class="wp-booking-form-group wbf-style-3301ea9e">
                                        <label for="wp-booking-pay-mp-parcial-percentage" class="wbf-style-262f8074"><?php esc_html_e( '% de la reserva a cobrar (Seña) *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="number" id="wp-booking-pay-mp-parcial-percentage" min="1" max="99"
                                            value="50" />
                                    </div>
                                    <div class="wp-booking-form-row">
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-mp-parcial-discount" class="wbf-style-262f8074"><?php esc_html_e( '% Descuento', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-mp-parcial-discount" min="0" max="100"
                                                value="0" />
                                        </div>
                                        <div class="wp-booking-form-group">
                                            <label for="wp-booking-pay-mp-parcial-surcharge" class="wbf-style-262f8074"><?php esc_html_e( '% Recargo', 'bookingfacil-reservas' ); ?></label>
                                            <input type="number" id="wp-booking-pay-mp-parcial-surcharge" min="0" max="100"
                                                value="0" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="wbf-style-4b18e7e4">
                    <button type="submit" class="button button-primary button-large wbf-style-9d59d219">💾 <?php esc_html_e( 'Guardar Métodos de Pago', 'bookingfacil-reservas' ); ?></button>
                </div>
            </form>
        </div>
    </div>
    <?php
}
