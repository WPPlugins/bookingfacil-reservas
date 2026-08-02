<?php
/**
 * Mercado Pago credentials test endpoint.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Test Mercado Pago credentials by calling the public API.
 */
function booking_facil_mp_test_credentials()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'Permisos insuficientes.'), 403);
    }

    if (!check_ajax_referer('booking_facil_mp_test_nonce', 'nonce', false)) {
        wp_send_json_error(array('message' => 'Token de seguridad inválido. Recargá la página.'), 403);
    }

    $public_key = isset($_POST['public_key']) ? sanitize_text_field(wp_unslash($_POST['public_key'])) : '';
    $access_token = isset($_POST['access_token']) ? sanitize_text_field(wp_unslash($_POST['access_token'])) : '';

    if (empty($access_token)) {
        wp_send_json_error(array('message' => 'El Access Token es obligatorio para probar la conexión.'), 400);
    }

    $response = wp_remote_get(
        'https://api.mercadopago.com/users/me',
        array(
            'headers' => array(
                'Authorization' => 'Bearer ' . $access_token,
            ),
            'timeout' => 20,
        )
    );

    if (is_wp_error($response)) {
        wp_send_json_error(array('message' => 'Error de conexión con Mercado Pago: ' . $response->get_error_message()), 502);
    }

    $status = wp_remote_retrieve_response_code($response);
    $body = wp_remote_retrieve_body($response);
    $data = json_decode($body, true);

    if ($status === 200 && is_array($data) && !empty($data['id'])) {
        wp_send_json_success(array(
            'message' => 'Conexión exitosa con Mercado Pago.',
            'account' => array(
                'id' => $data['id'],
                'nickname' => $data['nickname'] ?? '',
                'first_name' => $data['first_name'] ?? '',
                'last_name' => $data['last_name'] ?? '',
                'email' => $data['email'] ?? '',
                'country_id' => $data['country_id'] ?? '',
            ),
        ));
    }

    $message = 'No se pudo conectar con Mercado Pago.';
    if (isset($data['message'])) {
        $message = $data['message'];
    } elseif (isset($data['error'])) {
        $message = $data['error'];
        if (isset($data['error_description'])) {
            $message .= ': ' . $data['error_description'];
        }
    }

    if ($status === 401) {
        $message = 'Access Token inválido. Verificá que estés usando el token de producción (comienza con APP_USR-) y que sea de una aplicación con permisos de pagos.';
    }

    wp_send_json_error(array('message' => $message), $status);
}

add_action('wp_ajax_booking_facil_mp_test_credentials', 'booking_facil_mp_test_credentials');
