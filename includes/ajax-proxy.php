<?php
/**
 * AJAX Proxy Handler
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * Sanitiza un valor del body conservando tipos primitivos (bool, int, float).
 * WordPress sanitize_text_field convierte booleanos a string vacío, lo cual rompe
 * validaciones del backend que esperan true/false (p. ej. is_paused, price_occupancy_enabled).
 *
 * @param mixed $value Valor a sanitizar.
 * @return mixed Valor sanitizado.
 */
function booking_facil_sanitize_proxy_value($value)
{
    if (is_null($value) || is_bool($value) || is_int($value) || is_float($value)) {
        return $value;
    }
    if (is_string($value)) {
        return sanitize_textarea_field($value);
    }
    if (is_array($value) || is_object($value)) {
        return map_deep($value, 'booking_facil_sanitize_proxy_value');
    }
    return $value;
}

/**
 * Proxy AJAX para peticiones al backend SaaS desde el frontend.
 * Elimina la necesidad de exponer api_key y email en el HTML del navegador.
 * El JS llama a admin-ajax.php con action=booking_facil_proxy y el endpoint deseado.
 * El servidor inyecta las credenciales y reenvía la petición al backend.
 */
function booking_facil_proxy_handler()
{
    // H11: Rate limiting del proxy - 60 requests por minuto por IP
    $client_ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field($_SERVER['REMOTE_ADDR']) : '0.0.0.0';
    $rate_key = 'booking_facil_proxy_rate_' . md5($client_ip);
    $rate_count = intval(get_transient($rate_key));
    if ($rate_count >= 60) {
        wp_send_json_error(array('message' => 'Demasiadas solicitudes. Intenta nuevamente en un minuto.'), 429);
    }
    set_transient($rate_key, $rate_count + 1, 60);

    // Verificar nonce (distinto para usuarios logueados vs guests)
    $nonce = isset($_REQUEST['_wpnonce']) ? sanitize_text_field(wp_unslash($_REQUEST['_wpnonce'])) : '';
    if (!wp_verify_nonce($nonce, 'booking_facil_proxy_nonce')) {
        wp_send_json_error(array('message' => 'Token de seguridad inválido. Recarga la página.'), 403);
    }

    // Obtener parámetros del proxy
    $endpoint = isset($_REQUEST['endpoint']) ? sanitize_text_field(wp_unslash($_REQUEST['endpoint'])) : '';
    $method = isset($_REQUEST['method']) ? strtoupper(sanitize_text_field(wp_unslash($_REQUEST['method']))) : 'GET';

    // S6b: Whitelist de métodos HTTP permitidos en general
    $allowed_methods = array('GET', 'POST', 'PUT', 'PATCH', 'DELETE');
    if (!in_array($method, $allowed_methods, true)) {
        wp_send_json_error(array('message' => 'Método HTTP no permitido.'), 405);
    }

    // Validar endpoint: solo permitir paths alfanuméricos con / _ - :
    if (empty($endpoint) || !preg_match('/^[a-zA-Z0-9\/_\-:]+$/', $endpoint)) {
        wp_send_json_error(array('message' => 'Endpoint inválido.'), 400);
    }

    // S7: Whitelist de endpoints permitidos para prevenir SSRF y acceso a rutas administrativas
    $allowed_endpoints = array(
        'properties',
        'bookings',
        'bookings/check-quote',
        'bookings/block',
        'units',
        'owner/payment-settings',
        'validate-key',
        'change-plan',
        'subscribe/cancel',
        'mp/oauth/status',
        'mp/oauth/disconnect',
        'mp/oauth/connect',
        'mp/test',
        'guests',
        'passengers',
        'passenger-book',
        'housekeeping',
        'owner/payments',
        'owner/invoices',
        'owner/sync-payments',
        'support/tickets',
        'plans',
        'promocodes',
        'subscribe',
        'public/precheckin',
        'owner/emails',
        'owner/emails/test',
        'owner/emails/queue-stats',
        'frontdesk',
        'camping',
        'events',
        'events-public',
    );
    $endpoint_matched = false;
    foreach ($allowed_endpoints as $allowed) {
        if ($endpoint === $allowed || strpos($endpoint, $allowed . '/') === 0) {
            $endpoint_matched = true;
            break;
        }
    }
    // Permitir endpoints dinámicos con IDs (ej: properties/123/search, bookings/456/status, units/789/rates)
    if (!$endpoint_matched) {
        wp_send_json_error(array('message' => 'Endpoint no autorizado.'), 403);
    }

    // S6: Clasificación de endpoints públicos vs administrativos para control de acceso
    $is_public = false;
    if ($method === 'GET' && ($endpoint === 'properties' || $endpoint === 'owner/payment-settings' || preg_match('/^public\/precheckin\/[a-zA-Z0-9_\-]+$/', $endpoint) || preg_match('/^events-public(\/|$)/', $endpoint))) {
        $is_public = true;
    } elseif ($method === 'POST' && (
        $endpoint === 'bookings' ||
        $endpoint === 'bookings/check-quote' ||
        preg_match('/^properties\/[0-9]+\/search$/', $endpoint) ||
        preg_match('/^public\/precheckin\/[a-zA-Z0-9_\-]+$/', $endpoint) ||
        preg_match('/^events-public\/[0-9]+\/orders$/', $endpoint)
    )) {
        $is_public = true;
    }

    // Endpoints del proceso de activación/suscripción o precheckin público que no requieren api_key todavía.
    $no_key_required = array('plans', 'promocodes/validate', 'subscribe', 'public/precheckin');

    // Obtener credenciales desde opciones (nunca del cliente)
    $api_key = booking_facil_get_api_key();
    $email = booking_facil_get_email();

    // Si el endpoint requiere autenticación, exigir api_key y usuario administrador.
    if (!in_array($endpoint, $no_key_required, true)) {
        if (empty($api_key)) {
            wp_send_json_error(array('message' => 'El plugin no está configurado correctamente.'), 500);
        }
        if (!$is_public && !current_user_can('manage_options')) {
            wp_send_json_error(array('message' => 'Permisos insuficientes para realizar esta operación.'), 403);
        }
    } elseif (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'Permisos insuficientes para realizar esta operación.'), 403);
    }

    // Construir URL del backend
    $api_url = booking_facil_get_api_url();
    $target_url = $api_url . '/' . ltrim($endpoint, '/');

    // Preparar argumentos de la petición con cabeceras de autenticación del propietario
    $headers = array(
        'Content-Type' => 'application/json',
        'X-WP-Site-URL' => site_url(),
    );
    if (!empty($api_key)) {
        $headers['X-Owner-Api-Key'] = $api_key;
        $headers['X-Owner-Email'] = $email;
    }
    // Auditoría: identificar qué usuario de WP disparó la acción (opcional, back-compatible)
    $wp_user = wp_get_current_user();
    if ($wp_user && $wp_user->ID && !empty($wp_user->user_email)) {
        $headers['X-WP-User'] = $wp_user->user_email;
    }
    $args = array(
        'headers' => $headers,
        'timeout' => 30,
        'method' => $method,
    );

    // Para peticiones GET, inyectar todos los parámetros recibidos (excepto de control).
    // Las credenciales viajan en las cabeceras HTTP (X-Owner-Api-Key / X-Owner-Email).
    if ($method === 'GET') {
        $query_params = map_deep(wp_unslash($_GET), 'sanitize_text_field');
        // Eliminar variables internas de WordPress
        unset($query_params['action']);
        unset($query_params['_wpnonce']);
        unset($query_params['endpoint']);
        unset($query_params['method']);

        if (!empty($query_params)) {
            $query_params = map_deep($query_params, 'rawurlencode');
            $target_url = add_query_arg($query_params, $target_url);
        }
    }

    // Log de depuración temporal para el flujo de Mercado Pago OAuth
    if ($endpoint === 'mp/oauth/connect') {
        booking_facil_log('[Booking Fácil Proxy] MP OAuth connect target URL: ' . $target_url);
    }

    // Para peticiones POST, PUT, PATCH, DELETE: reenviar el body JSON tal cual.
    // Las credenciales viajan en las cabeceras HTTP (X-Owner-Api-Key / X-Owner-Email)
    // y se inyectan en el body, excepto en endpoints de activación/suscripción
    // que se manejan con datos enviados por el cliente.
    if (in_array($method, array('POST', 'PUT', 'PATCH', 'DELETE'), true) && !in_array($endpoint, $no_key_required, true)) {
        $raw_body = file_get_contents('php://input');
        $body_data = json_decode($raw_body, true);
        if (!is_array($body_data)) {
            $body_data = $_POST;
            unset($body_data['action'], $body_data['_wpnonce'], $body_data['endpoint'], $body_data['method']);
            if (isset($body_data['body']) && is_string($body_data['body'])) {
                $decoded_inner = json_decode(wp_unslash($body_data['body']), true);
                if (is_array($decoded_inner)) {
                    unset($body_data['body']);
                    $body_data = array_merge($decoded_inner, $body_data);
                }
            }
            if (isset($body_data['guests']) && is_string($body_data['guests'])) {
                $decoded_guests = json_decode(wp_unslash($body_data['guests']), true);
                if (is_array($decoded_guests)) {
                    $body_data['guests'] = $decoded_guests;
                }
            }
        }
        // La descripción del evento admite HTML del editor enriquecido (wp_editor).
        // Solo en POST/PUT de 'events' y 'events/{id}' — endpoints admin que ya exigieron
        // manage_options — y con wp_kses_post para descartar scripts/iframes y otros tags peligrosos.
        // No aplica a 'events-public' ni a subrutas (tipos, órdenes) que siguen sanitizadas.
        $raw_event_description = null;
        if (isset($body_data['description']) && is_string($body_data['description'])) {
            $raw_event_description = $body_data['description'];
        }
        $body_data = booking_facil_sanitize_proxy_value($body_data);
        if (
            null !== $raw_event_description &&
            in_array($method, array('POST', 'PUT', 'PATCH'), true) &&
            preg_match('#^events(/\d+)?$#', $endpoint)
        ) {
            $body_data['description'] = wp_kses_post($raw_event_description);
        }
        if (!empty($api_key)) {
            $body_data['api_key'] = $api_key;
            $body_data['email'] = $email;
        }
        $args['body'] = wp_json_encode($body_data);
        $args['data_format'] = 'body';
    } elseif (in_array($method, array('POST', 'PUT', 'PATCH', 'DELETE'), true)) {
        // Sanitizar body para endpoints públicos o de activación/suscripción.
        $raw_body = file_get_contents('php://input');
        $body_data = json_decode($raw_body, true);
        if (!is_array($body_data)) {
            $body_data = $_POST;
            unset($body_data['action'], $body_data['_wpnonce'], $body_data['endpoint'], $body_data['method']);
            if (isset($body_data['body']) && is_string($body_data['body'])) {
                $decoded_inner = json_decode(wp_unslash($body_data['body']), true);
                if (is_array($decoded_inner)) {
                    unset($body_data['body']);
                    $body_data = array_merge($decoded_inner, $body_data);
                }
            }
            if (isset($body_data['guests']) && is_string($body_data['guests'])) {
                $decoded_guests = json_decode(wp_unslash($body_data['guests']), true);
                if (is_array($decoded_guests)) {
                    $body_data['guests'] = $decoded_guests;
                }
            }
        }
        if (is_array($body_data)) {
            $args['body'] = wp_json_encode(booking_facil_sanitize_proxy_value($body_data));
            $args['data_format'] = 'body';
        }
    }

    // Realizar la petición al backend SaaS
    $response = $method === 'GET' ? wp_remote_get($target_url, $args) : wp_remote_request($target_url, $args);

    if (is_wp_error($response)) {
        booking_facil_log('[Booking Fácil Proxy] Error de conexión: ' . $response->get_error_message());
        wp_send_json_error(array('message' => 'Error de conexión con el servidor.'), 502);
    }

    $response_code = wp_remote_retrieve_response_code($response);
    $body = wp_remote_retrieve_body($response);
    $data = json_decode($body, true);

    // Log de depuración para diagnosticar problemas de licencia/planes
    if (in_array($endpoint, array('plans', 'promocodes/validate', 'subscribe', 'mp/oauth/connect'), true)) {
        booking_facil_log('[Booking Fácil Proxy] ' . $method . ' ' . $endpoint . ' -> ' . $target_url . ' | response_code: ' . $response_code . ' | body: ' . substr($body, 0, 1000));
    }

    // Retornar la respuesta del backend tal cual
    if ($endpoint === 'mp/oauth/connect') {
        booking_facil_log('[Booking Fácil Proxy] MP OAuth connect response code: ' . $response_code . ' body: ' . $body);
    }

    if ($response_code >= 200 && $response_code < 300) {
        wp_send_json($data, 200);
    } else {
        // Pasar el código de error y el mensaje del backend
        wp_send_json($data ?: array('success' => false, 'message' => 'Error del servidor.'), $response_code);
    }
}
// Registrar para usuarios logueados y guests (frontend público)
add_action('wp_ajax_booking_facil_proxy', 'booking_facil_proxy_handler');
add_action('wp_ajax_nopriv_booking_facil_proxy', 'booking_facil_proxy_handler');

/**
 * Localizar nonce del proxy para uso en JS del frontend.
 * Se imprime como variable global segura (solo el nonce, no credenciales).
 */
function booking_facil_enqueue_proxy_nonce()
{
    // Solo en el frontend (no en admin)
    if (is_admin()) {
        return;
    }
    $nonce = wp_create_nonce('booking_facil_proxy_nonce');
    $ajax_url = admin_url('admin-ajax.php');
    wp_localize_script(
        'booking-facil-frontend-common',
        'bookingFacilProxy',
        array(
            'ajax_url' => $ajax_url,
            'nonce'    => $nonce,
        )
    );
}
add_action('wp_enqueue_scripts', 'booking_facil_enqueue_proxy_nonce', 20);
