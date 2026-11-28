<?php
/**
 * AJAX: Zona de Reportes — puerta de acceso con PIN y proxy restringido.
 *
 * Toda la zona de Reportes pasa por un único action AJAX que:
 *  - exige manage_options + nonce propio;
 *  - verifica el PIN de reportes (hash con wp_hash_password) y lo guarda en
 *    un transient por usuario (~20 min, renovable en cada fetch);
 *  - reenvía los pedidos de datos al backend SaaS solo si el usuario está
 *    desbloqueado y el endpoint está en la whitelist de reportes.
 *
 * Esto evita que un usuario con acceso al wp-admin (recepción, mostrador)
 * consulte información financiera sensible sin la clave de la zona.
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/** Minutos que dura el desbloqueo de la zona por usuario. */
define( 'BOOKING_FACIL_REPORTS_UNLOCK_TTL', 20 * MINUTE_IN_SECONDS );

/** Intentos de PIN fallidos permitidos antes de pausar el desbloqueo. */
define( 'BOOKING_FACIL_REPORTS_MAX_ATTEMPTS', 5 );

function booking_facil_reports_unlock_key( $user_id ) {
    return 'bf_rep_unlock_' . intval( $user_id );
}

function booking_facil_reports_attempts_key( $user_id ) {
    return 'bf_rep_attempts_' . intval( $user_id );
}

function booking_facil_reports_pin_hash() {
    return get_option( 'booking_facil_reports_pin_hash', '' );
}

function booking_facil_reports_is_unlocked( $user_id ) {
    return (bool) get_transient( booking_facil_reports_unlock_key( $user_id ) );
}

/** Renueva el desbloqueo (sliding expiration). */
function booking_facil_reports_touch_unlock( $user_id ) {
    set_transient( booking_facil_reports_unlock_key( $user_id ), 1, BOOKING_FACIL_REPORTS_UNLOCK_TTL );
}

/**
 * Handler único de la zona de Reportes.
 * $_REQUEST['op']: status | unlock | lock | set_pin | fetch
 */
function booking_facil_reports_gate_handler() {
    if ( ! current_user_can( 'manage_options' ) ) {
        wp_send_json_error( array( 'message' => 'Permisos insuficientes.' ), 403 );
    }

    $nonce = isset( $_REQUEST['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['_wpnonce'] ) ) : '';
    if ( ! wp_verify_nonce( $nonce, 'booking_facil_reports_nonce' ) ) {
        wp_send_json_error( array( 'message' => 'Token de seguridad inválido. Recargá la página.' ), 403 );
    }

    $user_id = get_current_user_id();
    $op = isset( $_REQUEST['op'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['op'] ) ) : 'status';
    $pin_hash = booking_facil_reports_pin_hash();
    $pin_configured = ! empty( $pin_hash );

    switch ( $op ) {
        case 'status':
            wp_send_json_success( array(
                'pinConfigured' => $pin_configured,
                'unlocked'      => $pin_configured ? booking_facil_reports_is_unlocked( $user_id ) : false,
            ) );

        case 'unlock': {
            if ( ! $pin_configured ) {
                wp_send_json_error( array( 'message' => 'Todavía no hay un PIN configurado.', 'needsSetup' => true ), 400 );
            }

            $attempts = intval( get_transient( booking_facil_reports_attempts_key( $user_id ) ) );
            if ( $attempts >= BOOKING_FACIL_REPORTS_MAX_ATTEMPTS ) {
                wp_send_json_error( array( 'message' => 'Demasiados intentos fallidos. Esperá unos minutos e intentá de nuevo.', 'blocked' => true ), 429 );
            }

            $pin = isset( $_REQUEST['pin'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['pin'] ) ) : '';
            if ( $pin === '' || ! wp_check_password( $pin, $pin_hash ) ) {
                set_transient( booking_facil_reports_attempts_key( $user_id ), $attempts + 1, 10 * MINUTE_IN_SECONDS );
                $left = max( 0, BOOKING_FACIL_REPORTS_MAX_ATTEMPTS - ( $attempts + 1 ) );
                wp_send_json_error( array(
                    'message'    => 'PIN incorrecto.' . ( $left > 0 ? " Te quedan {$left} intentos." : ' Zona bloqueada por unos minutos.' ),
                    'attemptsLeft' => $left,
                ), 403 );
            }

            delete_transient( booking_facil_reports_attempts_key( $user_id ) );
            booking_facil_reports_touch_unlock( $user_id );
            wp_send_json_success( array( 'unlocked' => true ) );
        }

        case 'lock':
            delete_transient( booking_facil_reports_unlock_key( $user_id ) );
            wp_send_json_success( array( 'unlocked' => false ) );

        case 'set_pin': {
            $new_pin = isset( $_REQUEST['pin'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['pin'] ) ) : '';
            if ( ! preg_match( '/^\d{4,8}$/', $new_pin ) ) {
                wp_send_json_error( array( 'message' => 'El PIN debe ser numérico de 4 a 8 dígitos.' ), 400 );
            }

            if ( $pin_configured ) {
                // Cambio de PIN: exige el PIN vigente o estar desbloqueado.
                $current = isset( $_REQUEST['currentPin'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['currentPin'] ) ) : '';
                $ok = booking_facil_reports_is_unlocked( $user_id ) || ( $current !== '' && wp_check_password( $current, $pin_hash ) );
                if ( ! $ok ) {
                    wp_send_json_error( array( 'message' => 'Para cambiar el PIN ingresá el PIN actual.' ), 403 );
                }
            }

            update_option( 'booking_facil_reports_pin_hash', wp_hash_password( $new_pin ), false );
            delete_transient( booking_facil_reports_attempts_key( $user_id ) );
            booking_facil_reports_touch_unlock( $user_id );
            wp_send_json_success( array( 'pinConfigured' => true, 'unlocked' => true ) );
        }

        case 'fetch': {
            if ( ! $pin_configured || ! booking_facil_reports_is_unlocked( $user_id ) ) {
                wp_send_json_error( array( 'message' => 'Zona bloqueada. Ingresá el PIN para continuar.', 'locked' => true ), 403 );
            }
            booking_facil_reports_touch_unlock( $user_id );

            $endpoint = isset( $_REQUEST['endpoint'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['endpoint'] ) ) : '';
            $allowed = array(
                'reports/accommodation-revenue',
                'reports/events-revenue',
                'camping/reports/revenue',
            );
            if ( ! in_array( $endpoint, $allowed, true ) ) {
                wp_send_json_error( array( 'message' => 'Endpoint de reporte no autorizado.' ), 403 );
            }

            $api_key = booking_facil_get_api_key();
            $email   = booking_facil_get_email();
            if ( empty( $api_key ) ) {
                wp_send_json_error( array( 'message' => 'El plugin no está configurado correctamente.' ), 500 );
            }

            $query_params = map_deep( wp_unslash( $_GET ), 'sanitize_text_field' );
            unset( $query_params['action'], $query_params['_wpnonce'], $query_params['op'], $query_params['endpoint'], $query_params['pin'], $query_params['currentPin'] );

            $target_url = booking_facil_get_api_url() . '/' . $endpoint;
            if ( ! empty( $query_params ) ) {
                $target_url = add_query_arg( map_deep( $query_params, 'rawurlencode' ), $target_url );
            }

            $headers = array(
                'Content-Type'     => 'application/json',
                'X-WP-Site-URL'    => site_url(),
                'X-Owner-Api-Key'  => $api_key,
                'X-Owner-Email'    => $email,
            );
            $wp_user = wp_get_current_user();
            if ( $wp_user && $wp_user->ID && ! empty( $wp_user->user_email ) ) {
                $headers['X-WP-User'] = $wp_user->user_email;
            }

            $response = wp_remote_get( $target_url, array( 'headers' => $headers, 'timeout' => 30 ) );
            if ( is_wp_error( $response ) ) {
                wp_send_json_error( array( 'message' => 'No se pudo contactar al servidor: ' . $response->get_error_message() ), 502 );
            }

            $code = wp_remote_retrieve_response_code( $response );
            $body = wp_remote_retrieve_body( $response );
            $data = json_decode( $body, true );
            if ( null === $data ) {
                wp_send_json_error( array( 'message' => 'Respuesta inválida del servidor (HTTP ' . intval( $code ) . ').' ), 502 );
            }
            if ( $code >= 400 ) {
                wp_send_json_error( $data, $code );
            }
            wp_send_json_success( $data );
        }
    }

    wp_send_json_error( array( 'message' => 'Operación desconocida.' ), 400 );
}

add_action( 'wp_ajax_booking_facil_reports_gate', 'booking_facil_reports_gate_handler' );
