<?php
/**
 * Plugin Name: BookingFacil Reservations for Accommodations
 * Description: Accept online reservations for accommodations, campsites, and events. Manage rates, parcel occupancy, event tickets with QR check-in, payments, and confirmations from WordPress.
 * Version:     2.2.6
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * Author:      BookingFacil
 * Author URI:  https://bookingfacil.com.ar
 * License:     GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: bookingfacil-reservas
 * Domain Path: /languages
 */

// Evitar acceso directo al archivo
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// Definir constantes del plugin
define( 'BOOKING_FACIL_VERSION', '2.2.6' );
define( 'BOOKING_FACIL_PATH', plugin_dir_path( __FILE__ ) );
define( 'BOOKING_FACIL_URL', plugin_dir_url( __FILE__ ) );

// URL del backend SaaS - hardcodeada por entorno, NO configurable por el usuario.
// Si detecta entorno local (Docker/localhost) usa el backend de desarrollo.
// En cualquier otro caso asume producción.
function booking_facil_get_api_url() {
    $host = isset( $_SERVER['HTTP_HOST'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_HOST'] ) ) : '';
    $is_local = (
        'localhost' === $host
        || false !== strpos( $host, '127.0.0.1' )
        || false !== strpos( $host, '.local' )
        || false !== strpos( $host, 'host.docker.internal' )
        || false !== strpos( $host, 'localhost:' )
    );

    if ( $is_local ) {
        // En entorno local (Docker / Local WP), PHP debe conectarse al host en el puerto 3000
        return 'http://host.docker.internal:3000/api/v1';
    }

    // Producción - URL oficial del SaaS Centralizado
    return 'https://api.bookingfacil.com.ar/api/v1';
}

/**
 * Genera la URL pública iCal para el navegador del usuario y plataformas externas (Airbnb/Booking)
 */
function booking_facil_get_public_ical_url($unit_id = '') {
    $host = isset( $_SERVER['HTTP_HOST'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_HOST'] ) ) : '';
    $is_local = (
        'localhost' === $host
        || false !== strpos( $host, '127.0.0.1' )
        || false !== strpos( $host, '.local' )
        || false !== strpos( $host, 'host.docker.internal' )
        || false !== strpos( $host, 'localhost:' )
    );

    $base = $is_local
        ? 'http://localhost:3000/api/v1/ical/unit/'
        : 'https://api.bookingfacil.com.ar/api/v1/ical/unit/';

    return $unit_id ? $base . $unit_id . '.ics' : $base;
}

// Compatibilidad hacia atrás: mantener la constante global disponible
// pero como valor dinámico, no hardcodeado.
$GLOBALS['booking_facil_api_url'] = booking_facil_get_api_url();

// Cargar funciones de telemetría antes de las demás dependencias
// (debe estar disponible para los hooks de activación/desactivación).
require_once BOOKING_FACIL_PATH . 'includes/telemetry.php';

// Cargar el módulo de administración y configuración
require_once BOOKING_FACIL_PATH . 'admin-settings.php';
require_once BOOKING_FACIL_PATH . 'shortcodes.php';
require_once BOOKING_FACIL_PATH . 'shortcodes-events.php';

// Cargar integración con Elementor cuando esté disponible
function booking_facil_load_elementor_integration() {
    require_once BOOKING_FACIL_PATH . 'includes/elementor-integration.php';
}

if ( did_action( 'elementor/loaded' ) ) {
    booking_facil_load_elementor_integration();
} else {
    add_action( 'elementor/loaded', 'booking_facil_load_elementor_integration' );
}

/**
 * Formatear una fecha ISO (YYYY-MM-DD) al formato local DD/MM/YYYY
 */
function booking_facil_format_date( $date_str ) {
    if ( empty( $date_str ) ) {
        return '';
    }
    // Si ya viene formateada como DD/MM/YYYY, devolverla igual
    if ( preg_match( '/^\d{2}\/\d{2}\/\d{4}$/', $date_str ) ) {
        return $date_str;
    }
    $timestamp = strtotime( $date_str );
    if ( ! $timestamp ) {
        // Intentar separar por guión si strtotime falla por zona o timezone
        $parts = explode( '-', substr( $date_str, 0, 10 ) );
        if ( count( $parts ) === 3 ) {
            return $parts[2] . '/' . $parts[1] . '/' . $parts[0];
        }
        return $date_str;
    }
    return date( 'd/m/Y', $timestamp );
}

/**
 * Corregir URLs malformadas que retorna Mercado Pago cuando concatena query params con ? en vez de &
 * (ejemplo: admin.php?page=booking-license?preapproval_id=xxx)
 */
function booking_facil_fix_mp_return_url() {
    if ( is_admin() && isset( $_GET['page'] ) && false !== strpos( $_GET['page'], '?' ) ) {
        $raw_page = sanitize_text_field( wp_unslash( $_GET['page'] ) );
        $parts = explode( '?', $raw_page, 2 );
        $_GET['page'] = $parts[0];
        $_REQUEST['page'] = $parts[0];

        if ( ! empty( $parts[1] ) ) {
            parse_str( $parts[1], $extra_params );
            foreach ( $extra_params as $key => $val ) {
                $clean_key = sanitize_key( $key );
                if ( ! isset( $_GET[ $clean_key ] ) ) {
                    $_GET[ $clean_key ] = sanitize_text_field( $val );
                    $_REQUEST[ $clean_key ] = sanitize_text_field( $val );
                }
            }
        }
    }
}
add_action( 'plugins_loaded', 'booking_facil_fix_mp_return_url', 1 );

/**
 * Log de depuración del plugin. Solo registra cuando WP_DEBUG está habilitado.
 *
 * @param string $message Mensaje a registrar en el log.
 */
function booking_facil_log( $message ) {
    if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
        // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
        error_log( $message );
    }
}

/**
 * Inyectar contenedor de Google Tag Manager en el frontend si se configuró un ID
 */
function booking_facil_inject_gtm_head() {
    if ( is_admin() ) {
        return;
    }
    if ( function_exists( 'booking_facil_get_gtm_id' ) ) {
        $gtm_id = booking_facil_get_gtm_id();
        if ( ! empty( $gtm_id ) ) {
            ?>
<!-- Google Tag Manager (Booking Fácil) -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','<?php echo esc_js( $gtm_id ); ?>');</script>
<!-- End Google Tag Manager -->
            <?php
        }
    }
}
add_action( 'wp_head', 'booking_facil_inject_gtm_head', 1 );

function booking_facil_inject_gtm_body() {
    if ( is_admin() ) {
        return;
    }
    if ( function_exists( 'booking_facil_get_gtm_id' ) ) {
        $gtm_id = booking_facil_get_gtm_id();
        if ( ! empty( $gtm_id ) ) {
            ?>
<!-- Google Tag Manager (noscript) (Booking Fácil) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=<?php echo esc_attr( $gtm_id ); ?>"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
            <?php
        }
    }
}
add_action( 'wp_body_open', 'booking_facil_inject_gtm_body', 1 );

// Hooks de activación/desactivación/desinstalación para telemetría
register_activation_hook( __FILE__, 'booking_facil_activate_plugin' );
register_deactivation_hook( __FILE__, 'booking_facil_deactivate_plugin' );
register_uninstall_hook( __FILE__, 'booking_facil_uninstall_plugin' );
