<?php
/**
 * Telemetría de activación/desactivación del plugin.
 *
 * Registra en el servidor central cuando el plugin se activa, desactiva o
 * se valida una licencia, permitiendo conocer qué sitios tienen el plugin
 * instalado/activo sin depender de que la licencia esté activa.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Obtiene o genera el UUID único de instalación del plugin.
 *
 * @return string
 */
function booking_facil_get_install_uuid() {
    $option_name = 'booking_facil_install_uuid';
    $uuid = get_option($option_name, '');

    if (empty($uuid)) {
        if (function_exists('wp_generate_uuid4')) {
            $uuid = wp_generate_uuid4();
        } else {
            $uuid = sprintf(
                '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
                wp_rand(0, 0xffff), wp_rand(0, 0xffff),
                wp_rand(0, 0xffff),
                wp_rand(0, 0x0fff) | 0x4000,
                wp_rand(0, 0x3fff) | 0x8000,
                wp_rand(0, 0xffff), wp_rand(0, 0xffff), wp_rand(0, 0xffff)
            );
        }
        update_option($option_name, $uuid, false);
    }

    return $uuid;
}

/**
 * Envía una notificación al servidor central.
 *
 * @param string $endpoint  Ruta relativa al API (p.ej. 'install' o 'deactivate').
 * @param array  $payload   Datos a enviar.
 */
function booking_facil_notify_server($endpoint, $payload = array()) {
    $api_url = booking_facil_get_api_url() . '/' . ltrim($endpoint, '/');

    $args = array(
        'body'       => wp_json_encode($payload),
        'headers'    => array(
            'Content-Type' => 'application/json',
            'Accept'       => 'application/json',
        ),
        'timeout'    => 8,
        'data_format' => 'body',
    );

    $response = wp_remote_post($api_url, $args);

    if (is_wp_error($response)) {
        booking_facil_log('[Booking Fácil Telemetry] Error enviando ' . $endpoint . ': ' . $response->get_error_message());
    } elseif (wp_remote_retrieve_response_code($response) >= 400) {
        booking_facil_log('[Booking Fácil Telemetry] Error HTTP ' . wp_remote_retrieve_response_code($response) . ' en ' . $endpoint);
    }
}

/**
 * Recolecta los datos básicos de instalación para enviar al servidor.
 *
 * @return array
 */
function booking_facil_get_telemetry_payload($include_api_credentials = false) {
    $payload = array(
        'install_uuid'    => booking_facil_get_install_uuid(),
        'site_url'        => site_url(),
        'admin_email'     => get_option('admin_email'),
        'site_name'       => get_bloginfo('name'),
        'wp_version'      => get_bloginfo('version'),
        'plugin_version'  => defined('BOOKING_FACIL_VERSION') ? BOOKING_FACIL_VERSION : 'unknown',
    );

    if ($include_api_credentials) {
        $api_key = booking_facil_get_api_key();
        $email   = booking_facil_get_email();
        if ($api_key && $email) {
            $payload['api_key'] = $api_key;
            $payload['email']   = $email;
        }
    }

    return $payload;
}

/**
 * Verifica si el administrador dio consentimiento explicito para enviar telemetria.
 *
 * @return bool
 */
function booking_facil_is_telemetry_opted_in() {
    return (bool) get_option('booking_facil_telemetry_opted_in', false);
}

/**
 * Envía telemetria solo si el usuario dio su consentimiento (opt-in).
 *
 * @param string $endpoint  Ruta relativa al API.
 * @param array  $payload   Datos a enviar.
 */
function booking_facil_send_telemetry_with_consent($endpoint, $payload = array()) {
    if (!booking_facil_is_telemetry_opted_in()) {
        return;
    }
    booking_facil_notify_server($endpoint, $payload);
}

/**
 * Acción a ejecutar cuando se activa el plugin.
 * No envía datos automaticamente; solo guarda un flag para mostrar el opt-in.
 */
function booking_facil_activate_plugin() {
    update_option('booking_facil_show_telemetry_opt_in', true);
}

/**
 * Acción a ejecutar cuando se desactiva el plugin.
 * Solo envía datos si el usuario previamente aceptó el opt-in.
 */
function booking_facil_deactivate_plugin() {
    // No se envían datos automáticamente al desactivar el plugin.
}

/**
 * Acción a ejecutar cuando se desinstala el plugin.
 * No se envian datos de seguimiento en la desinstalacion.
 */
function booking_facil_uninstall_plugin() {
    // No se realiza ningun seguimiento en la desinstalacion.
}
