<?php
/**
 * API Client & Licensing Functions
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// H9: Funciones de encriptación de API key para no almacenarla en plaintext en wp_options.
// El uso de base64_encode/base64_decode forma parte del formato de almacenamiento local
// (IV + ciphertext) y no es ofuscación. La clave real se deriva de AUTH_KEY de WordPress.

function booking_facil_encrypt_key($plaintext)
{
    if (empty($plaintext)) return '';
    $key = hash('sha256', defined('AUTH_KEY') ? AUTH_KEY : 'booking-fallback-key');
    $iv = openssl_random_pseudo_bytes(16);
    $encrypted = openssl_encrypt($plaintext, 'AES-256-CBC', $key, 0, $iv);
    if ($encrypted === false) return $plaintext;
    return 'enc:' . base64_encode($iv . '::' . $encrypted);
}

function booking_facil_decrypt_key($value)
{
    if (empty($value)) return '';
    if (strpos($value, 'enc:') !== 0) return $value;
    $payload = substr($value, 4);
    $decoded = base64_decode($payload);
    if ($decoded === false) return '';
    $parts = explode('::', $decoded, 2);
    if (count($parts) !== 2) return '';
    $key = hash('sha256', defined('AUTH_KEY') ? AUTH_KEY : 'booking-fallback-key');
    $decrypted = openssl_decrypt($parts[1], 'AES-256-CBC', $key, 0, $parts[0]);
    return $decrypted !== false ? $decrypted : '';
}

function booking_facil_get_api_key()
{
    return booking_facil_decrypt_key(get_option('booking_facil_api_key', ''));
}

function booking_facil_get_email()
{
    // Email de licencia: nunca debe salir del email de administración de WordPress
    // ni del email guardado durante la activación. Se usa para validación de la API key.
    return get_option('booking_facil_email', get_option('admin_email'));
}

function booking_facil_set_email($email)
{
    update_option('booking_facil_email', sanitize_email($email));
}

function booking_facil_get_contact_email()
{
    // Email(s) de contacto para notificaciones y comunicación con huéspedes.
    // Puede contener uno o varios correos separados por comas.
    return get_option('booking_facil_contact_email', get_option('admin_email'));
}

function booking_facil_set_contact_email($emails)
{
    if (is_array($emails)) {
        $raw_list = $emails;
    } else {
        $raw_list = preg_split('/[\r\n,;]+/', (string) $emails);
    }
    $clean_emails = array();
    foreach ($raw_list as $e) {
        $sanitized = sanitize_email(trim($e));
        if (is_email($sanitized)) {
            $clean_emails[] = $sanitized;
        }
    }
    $value_to_save = !empty($clean_emails) ? implode(', ', array_unique($clean_emails)) : '';
    update_option('booking_facil_contact_email', $value_to_save);
}

function booking_facil_get_mp_email()
{
    // Email oficial de la cuenta receptora de Mercado Pago.
    // Opcional, independiente del email de contacto y del de la licencia.
    return get_option('booking_facil_mp_email', '');
}

function booking_facil_set_mp_email($email)
{
    $sanitized = sanitize_email($email);
    update_option('booking_facil_mp_email', $sanitized);
}

function booking_facil_set_api_key($api_key)
{
    update_option('booking_facil_api_key', booking_facil_encrypt_key($api_key));
}

function booking_facil_get_gtm_id()
{
    return get_option('booking_facil_gtm_id', '');
}

function booking_facil_set_gtm_id($gtm_id)
{
    $raw = trim((string) $gtm_id);
    if (empty($raw)) {
        update_option('booking_facil_gtm_id', '');
        return;
    }
    // Si el usuario ingresó o pegó el script con GTM-XXXXXXX o G-XXXXXXX
    if (preg_match('/(GTM-[A-Za-z0-9]+)/i', $raw, $matches)) {
        $clean = strtoupper($matches[1]);
    } elseif (preg_match('/(G-[A-Za-z0-9]+)/i', $raw, $matches)) {
        $clean = strtoupper($matches[1]);
    } else {
        $clean = strtoupper(preg_replace('/[^A-Za-z0-9\-_]/', '', $raw));
    }
    update_option('booking_facil_gtm_id', $clean);
}

// H9: Migración automática - re-encriptar keys legacy en plaintext
function booking_facil_migrate_api_key_encryption()
{
    $raw = get_option('booking_facil_api_key', '');
    if (!empty($raw) && strpos($raw, 'enc:') !== 0) {
        // Está en plaintext, re-encriptar
        update_option('booking_facil_api_key', booking_facil_encrypt_key($raw));
    }
}
add_action('admin_init', 'booking_facil_migrate_api_key_encryption');

/**
 * Consultar y validar el estado de la API key con el servidor SaaS
 *
 * Utiliza transients para almacenar en caché la respuesta del servidor y no ralentizar la web.
 */
function booking_facil_check_api_status($api_key, $force_check = false)
{
    // Cache estático en memoria: evita múltiples llamadas dentro de la misma request
    static $static_cache = null;
    static $static_cache_key = null;

    if (empty($api_key)) {
        return array(
            'status' => 'inactive',
            'message' => __('No se ha configurado ninguna clave de API.', 'bookingfacil-reservas')
        );
    }

    // Si ya tenemos el resultado en memoria para esta api_key y no es forzado, reusarlo
    if (!$force_check && $static_cache !== null && $static_cache_key === $api_key) {
        return $static_cache;
    }

    $transient_key = 'booking_facil_api_data';
    $cached_data = get_transient($transient_key);

    if (!$force_check && false !== $cached_data) {
        $static_cache = $cached_data;
        $static_cache_key = $api_key;
        return $cached_data;
    }

    // Petición HTTP al servidor Mock o SaaS Real
    $url = booking_facil_get_api_url() . '/validate-key';
    $args = array(
        'body' => wp_json_encode(array(
            'api_key'      => $api_key,
            'email'        => booking_facil_get_email(),
            'install_uuid' => function_exists('booking_facil_get_install_uuid') ? booking_facil_get_install_uuid() : '',
        )),
        'headers' => array(
            'Content-Type'    => 'application/json',
            'X-WP-Site-URL'   => site_url(),
        ),
        'timeout' => 10, // 10 segundos máximo de espera
        'data_format' => 'body',
    );

    $response = wp_remote_post($url, $args);

    if (is_wp_error($response)) {
        $error_message = $response->get_error_message();
        booking_facil_log("[Booking Fácil] Error de conexión: " . $error_message);
        return array(
            'status' => 'error',
            'message' => sprintf( esc_html__( 'Error al conectar con el servidor SaaS: %s', 'bookingfacil-reservas' ), esc_html( $error_message ) )
        );
    }

    $response_code = wp_remote_retrieve_response_code($response);
    $body = wp_remote_retrieve_body($response);
    $data = json_decode($body, true);

    if (200 === $response_code && !empty($data)) {
        // Almacenar el resultado en transient por 3 minutos para reflejar cambios rápidos desde el Admin SaaS
        set_transient($transient_key, $data, 3 * MINUTE_IN_SECONDS);
        // Actualizar cache estático
        $static_cache = $data;
        $static_cache_key = $api_key;
        return $data;
    } else {
        // Clave inválida o error en el servidor
        delete_transient($transient_key);
        // Distinguir errores de conexión/servidor (5xx) de clave inválida (401/403/404)
        $is_server_error = ($response_code >= 500) || empty($data) || (429 === $response_code);
        $status = $is_server_error ? 'error' : 'invalid';
        $result = array(
            'status' => $status,
            'message' => isset($data['message']) ? $data['message'] : __('La clave de API es inválida o el plan está suspendido.', 'bookingfacil-reservas')
        );
        if ($status === 'error') {
            $result['message'] = isset($data['message']) ? $data['message'] : __('El servidor central no responde. Intenta nuevamente más tarde.', 'bookingfacil-reservas');
        }
        // Actualizar cache estático
        $static_cache = $result;
        $static_cache_key = $api_key;
        booking_facil_log("[Booking Fácil] Validación fallida. Código: " . $response_code . " - Estado: " . $status . " - Mensaje: " . $result['message']);
        return $result;
    }
}

/**
 * Canjear un token de activación de un solo uso por la API key real.
 * El enlace de reactivación lleva un token efímero en lugar de la api_key
 * (que nunca debe viajar en una URL compartida).
 *
 * @return array Respuesta del servidor: success + api_key/email, o success=false + message.
 */
function booking_facil_redeem_activation_token($token)
{
    $url = booking_facil_get_api_url() . '/activate-token';
    $response = wp_remote_post($url, array(
        'body' => wp_json_encode(array(
            'token'        => $token,
            'install_uuid' => function_exists('booking_facil_get_install_uuid') ? booking_facil_get_install_uuid() : '',
        )),
        'headers' => array(
            'Content-Type'  => 'application/json',
            'X-WP-Site-URL' => site_url(),
        ),
        'timeout' => 15,
        'data_format' => 'body',
    ));

    if (is_wp_error($response)) {
        booking_facil_log('[Booking Fácil] Error canjeando token de activación: ' . $response->get_error_message());
        return array(
            'success' => false,
            'message' => sprintf( esc_html__( 'Error al conectar con el servidor SaaS: %s', 'bookingfacil-reservas' ), esc_html( $response->get_error_message() ) )
        );
    }

    $data = json_decode(wp_remote_retrieve_body($response), true);
    if (!is_array($data)) {
        booking_facil_log('[Booking Fácil] Respuesta inválida al canjear token. HTTP ' . wp_remote_retrieve_response_code($response));
        return array('success' => false, 'message' => __('Respuesta inválida del servidor.', 'bookingfacil-reservas'));
    }
    if (empty($data['success'])) {
        booking_facil_log('[Booking Fácil] Canje de token rechazado: ' . (isset($data['message']) ? $data['message'] : 'sin mensaje'));
    }
    return $data;
}

/**
 * Helper para verificar la conexión SaaS antes de permitir el acceso a submenús
 */
function booking_facil_check_connection_or_abort($api_data = null)
{
    $saved_api_key = booking_facil_get_api_key();
    // Forzar una consulta fresca al servidor para evitar que el cache/transient
    // muestre el sitio como activo cuando el servidor central está realmente caído.
    if ($api_data === null) {
        $api_data = booking_facil_check_api_status($saved_api_key, true);
    }
    $status = isset($api_data['status']) ? $api_data['status'] : 'inactive';
    $is_connected = ('active' === $status || 'paused' === $status);

    // Actualizar los límites, estado de suscripción y datos de trial en bookingFacilConfig
    if ($is_connected && wp_script_is('booking-facil-admin-common', 'enqueued')) {
        $license_url = admin_url('admin.php?page=booking-license#wp-booking-saas-change-plan-card');
        $inline_js = 'bookingFacilConfig.subscription_status = ' . wp_json_encode($status) . ';';
        $inline_js .= 'bookingFacilConfig.license_url = ' . wp_json_encode($license_url) . ';';
        if (!empty($api_data['limits'])) {
            $inline_js .= 'bookingFacilConfig.limits = ' . wp_json_encode($api_data['limits']) . ';';
        }
        if (!empty($api_data['trial'])) {
            $inline_js .= 'bookingFacilConfig.trial = ' . wp_json_encode($api_data['trial']) . ';';
        }
        wp_add_inline_script(
            'booking-facil-admin-common',
            'if (typeof bookingFacilConfig !== "undefined") { ' . $inline_js . ' }',
            'after'
        );
    }

    if (!$is_connected) {
        $was_active_notice = ('inactive' === $status && !empty($api_data['owner_name']) && !empty($api_data['plan']));
        $target_license_url = $was_active_notice
            ? admin_url('admin.php?page=booking-license#wp-booking-saas-change-plan-card')
            : admin_url('admin.php?page=booking-license');
        ?>
        <div class="wrap wp-booking-admin-wrap wp-booking-restricted-page">
            <hr class="wp-header-end wbf-style-224b51a7">
            <div class="wp-booking-restricted-container">
                <div class="wbf-style-db5be873"><?php echo esc_html( 'error' === $status ? '⚠️' : ($was_active_notice ? '🚨' : '🔑') ); ?></div>
                <h1 class="wp-booking-restricted-title">
                    <?php
                    if ('error' === $status) {
                        echo esc_html__( 'Servidor central no disponible', 'bookingfacil-reservas' );
                    } elseif ($was_active_notice) {
                        echo esc_html__( 'Suscripción Vencida — Reactivación Requerida', 'bookingfacil-reservas' );
                    } else {
                        echo esc_html__( 'Activación Requerida', 'bookingfacil-reservas' );
                    }
                    ?>
                </h1>
                <p class="wp-booking-restricted-subtitle">
                    <?php if ('error' === $status): ?>
                        <?php esc_html_e( 'No pudimos conectar con el servidor central.', 'bookingfacil-reservas' ); ?><br>
                        La página se actualizará automáticamente en <span id="wp-booking-retry-countdown">10</span> segundos.<br>
                        <small class="wbf-style-262f8074">Si el problema persiste, verificá que el servidor SaaS esté en ejecución.</small>
                    <?php elseif ($was_active_notice): ?>
                        <?php esc_html_e( 'Tu período de prueba o abono mensual ha finalizado y la recepción de nuevas reservas online está pausada temporalmente. Tus cabañas, tarifas y reservas anteriores siguen 100% guardadas.', 'bookingfacil-reservas' ); ?>
                    <?php else: ?>
                        <?php esc_html_e( 'Para comenzar a utilizar Booking Fácil y recibir reservas directamente en tu sitio, necesitas activar tu licencia.', 'bookingfacil-reservas' ); ?>
                    <?php endif; ?>
                </p>
                
                <div class="wp-booking-restricted-grid">
                    <div class="wp-booking-restricted-col wbf-style-cb69598e">
                        <h3>🚀 <?php echo $was_active_notice ? esc_html__( '¿Cómo reactivo mi cuenta?', 'bookingfacil-reservas' ) : esc_html__( '¿Primera vez activando el plugin?', 'bookingfacil-reservas' ); ?></h3>
                        <p>
                            <?php echo $was_active_notice
                                ? esc_html__( 'Hacé clic en el botón de abajo para elegir tu plan y abonar con Mercado Pago. En cuanto se confirme el pago, tu cuenta se reactiva automáticamente sin perder ningún dato.', 'bookingfacil-reservas' )
                                : esc_html__( 'Al activar tu licencia, conectarás este WordPress con el servidor central de Booking Fácil. Esto te permitirá gestionar unidades, tarifas y cobros automáticos mediante Mercado Pago sin comisiones.', 'bookingfacil-reservas' ); ?>
                        </p>
                    </div>
                    <div class="wp-booking-restricted-col wbf-style-f2f04c27">
                        <h3>🏷️ <?php esc_html_e( '¿Activaste el Modo Catálogo?', 'bookingfacil-reservas' ); ?></h3>
                        <p>
                            <?php esc_html_e( 'Si activaste el modo catálogo en tu configuración y querés volver a recibir reservas online, podés desactivarlo en cualquier momento desde Configuración General.', 'bookingfacil-reservas' ); ?>
                        </p>
                    </div>
                </div>

                <a href="<?php echo esc_url( $target_license_url ); ?>" class="wp-booking-restricted-btn">
                    <?php echo $was_active_notice ? '💳 ' . esc_html__( 'Ir a Pagar y Reactivar Suscripción', 'bookingfacil-reservas' ) : esc_html__( 'Ir a Licencia', 'bookingfacil-reservas' ); ?>
                </a>
            </div>
        </div>
        <?php
        return false;
    }
    return true;
}
