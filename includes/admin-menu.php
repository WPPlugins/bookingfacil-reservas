<?php
if (!defined('ABSPATH')) {
    exit; // Evitar acceso directo
}

// Registrar la página de menú y submenús en el admin
function booking_facil_add_admin_menu()
{
    // Menú principal (asociado a Unidades Habitacionales por defecto)
    add_menu_page(
        __('Booking Fácil - Unidades Habitacionales', 'bookingfacil-reservas'),
        'Booking Fácil',
        'manage_options',
        'bookingfacil-reservas',
        'booking_facil_render_units_page',
        'dashicons-calendar-alt',
        56
    );

    // Submenú 1: Unidades Habitacionales (Duplica el principal para jerarquía)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Unidades Habitacionales', 'bookingfacil-reservas'),
        __('Unidades Habitacionales', 'bookingfacil-reservas'),
        'manage_options',
        'bookingfacil-reservas',
        'booking_facil_render_units_page'
    );

    // Submenú 2: Tarifas y Disponibilidad
    add_submenu_page(
        'bookingfacil-reservas',
        __('Tarifas y Disponibilidad', 'bookingfacil-reservas'),
        __('Tarifas y Disponibilidad', 'bookingfacil-reservas'),
        'manage_options',
        'booking-rates',
        'booking_facil_render_rates_page'
    );

    // Submenú 3: Servicios
    add_submenu_page(
        'bookingfacil-reservas',
        __('Gestión de Servicios', 'bookingfacil-reservas'),
        __('Servicios', 'bookingfacil-reservas'),
        'manage_options',
        'booking-services',
        'booking_facil_render_services_page'
    );

    // Submenú 4: Reservas y Bloqueos
    add_submenu_page(
        'bookingfacil-reservas',
        __('Reservas y Bloqueos', 'bookingfacil-reservas'),
        __('Reservas y Bloqueos', 'bookingfacil-reservas'),
        'manage_options',
        'booking-reservations',
        'booking_facil_render_reservations_page'
    );

    // Submenú: Huéspedes (CRM)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Huéspedes / CRM', 'bookingfacil-reservas'),
        __('Huéspedes', 'bookingfacil-reservas'),
        'manage_options',
        'booking-guests',
        'booking_facil_render_guests_page'
    );

    // Submenú: Libro de Pasajeros (Ley 18.828)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Libro de Pasajeros (Ley 18.828)', 'bookingfacil-reservas'),
        __('Libro de Pasajeros', 'bookingfacil-reservas'),
        'manage_options',
        'booking-passenger-book',
        'booking_facil_render_passenger_book_page'
    );
 
    // Submenú: Limpieza (Housekeeping)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Limpieza / Housekeeping', 'bookingfacil-reservas'),
        __('Limpieza', 'bookingfacil-reservas'),
        'manage_options',
        'booking-housekeeping',
        'booking_facil_render_housekeeping_page'
    );

    // Submenú 5: Métodos de Pago
    add_submenu_page(
        'bookingfacil-reservas',
        __('Configuración de Métodos de Pago', 'bookingfacil-reservas'),
        __('Métodos de pago', 'bookingfacil-reservas'),
        'manage_options',
        'booking-payments',
        'booking_facil_render_payments_page'
    );

    // Submenú: Mis Pagos y Facturas
    add_submenu_page(
        'bookingfacil-reservas',
        __('Mis Pagos y Facturas', 'bookingfacil-reservas'),
        __('Pagos y Facturas', 'bookingfacil-reservas'),
        'manage_options',
        'booking-subscription-payments',
        'booking_facil_render_subscription_payments_page'
    );

    // Submenú: Cupones de Descuento
    add_submenu_page(
        'bookingfacil-reservas',
        __('Cupones de Descuento', 'bookingfacil-reservas'),
        __('Cupones', 'bookingfacil-reservas'),
        'manage_options',
        'booking-coupons',
        'booking_facil_render_coupons_page'
    );

    // Submenú: Integración en el Sitio
    add_submenu_page(
        'bookingfacil-reservas',
        __('Integración en el Sitio', 'bookingfacil-reservas'),
        __('Integración', 'bookingfacil-reservas'),
        'manage_options',
        'booking-integration',
        'booking_facil_render_integration_page'
    );

    // Submenú: Ayuda y Soporte
    add_submenu_page(
        'bookingfacil-reservas',
        __('Soporte y Ayuda', 'bookingfacil-reservas'),
        __('Soporte', 'bookingfacil-reservas'),
        'manage_options',
        'booking-support',
        'booking_facil_render_support_page'
    );

    // Submenú 6: Configuración (Penúltima)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Configuración General', 'bookingfacil-reservas'),
        __('Configuración', 'bookingfacil-reservas'),
        'manage_options',
        'booking-config',
        'booking_facil_render_config_page'
    );

    // Submenú 7: Licencia (Última)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Licencia SaaS', 'bookingfacil-reservas'),
        __('Licencia', 'bookingfacil-reservas'),
        'manage_options',
        'booking-license',
        'booking_facil_render_settings_page'
    );
}
add_action('admin_menu', 'booking_facil_add_admin_menu');

// Añadir una clase al body en las pantallas de administración del plugin.
// Esto permite ocultar avisos de terceros sin depender del formato de clases de WP.
function booking_facil_admin_body_class($classes)
{
    $is_plugin_page = false;

    // Intentar detectar por la pantalla actual.
    $screen = function_exists('get_current_screen') ? get_current_screen() : null;
    if ($screen && false !== strpos($screen->id, 'bookingfacil-reservas')) {
        $is_plugin_page = true;
    }

    // Fallbacks por si get_current_screen() no está disponible aún.
    if (!$is_plugin_page && isset($GLOBALS['plugin_page']) && false !== strpos($GLOBALS['plugin_page'], 'booking')) {
        $is_plugin_page = true;
    }
    if (!$is_plugin_page && isset($_GET['page']) && false !== strpos(sanitize_text_field(wp_unslash($_GET['page'])), 'booking')) {
        $is_plugin_page = true;
    }

    if ($is_plugin_page) {
        $classes .= ' booking-facil-admin-page';
    }
    return $classes;
}
add_filter('admin_body_class', 'booking_facil_admin_body_class');

// Encolar los estilos y scripts para el panel de administración selectivamente
function booking_facil_admin_assets($hook)
{
    // Cargar assets solo en las páginas de administración de nuestro plugin
    if (false === strpos($hook, 'bookingfacil-reservas') && false === strpos($hook, 'booking-facil_page_')) {
        return;
    }

    // Forzar recarga de assets admin cuando cambian, sin alterar la versión del plugin.
    $admin_asset_ver = BOOKING_FACIL_VERSION . '.' . filemtime(BOOKING_FACIL_PATH . 'assets/js/admin/admin-common.js');

    // Cargar librería multimedia nativa de WordPress
    wp_enqueue_media();

    // Flatpickr CSS y su tema Dark (cargados localmente)
    wp_enqueue_style(
        'booking-facil-flatpickr-css',
        BOOKING_FACIL_URL . 'assets/css/vendor/flatpickr.min.css',
        array(),
        '4.6.13'
    );
    wp_enqueue_style(
        'booking-facil-flatpickr-dark-theme',
        BOOKING_FACIL_URL . 'assets/css/vendor/flatpickr-dark.css',
        array('booking-facil-flatpickr-css'),
        '4.6.13'
    );

    // Estilos generales del panel de administración modularizados
    wp_enqueue_style(
        'booking-facil-admin-common-style',
        BOOKING_FACIL_URL . 'assets/css/admin/admin-common.css',
        array('booking-facil-flatpickr-dark-theme'),
        $admin_asset_ver
    );

    // Pantalla de acceso restringido (sin licencia o servidor caído)
    wp_enqueue_style(
        'booking-facil-admin-restricted-style',
        BOOKING_FACIL_URL . 'assets/css/admin/admin-restricted.css',
        array('booking-facil-admin-common-style'),
        $admin_asset_ver
    );

    // Cargar hojas de estilo específicas por pantalla si existen
    if (strpos($hook, 'booking-rates') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-rates-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-rates.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-reservations') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-reservations-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-reservations.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-payments') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-payments-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-payments.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-subscription-payments') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-subscription-payments-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-subscription-payments.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-support') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-support-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-support.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-license') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-license-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-license.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    }

    // Flatpickr JS y su traducción en Español (lunes primer día de la semana)
    wp_enqueue_script(
        'booking-facil-flatpickr-js',
        BOOKING_FACIL_URL . 'assets/js/vendor/flatpickr.min.js',
        array(),
        '4.6.13',
        true
    );
    wp_enqueue_script(
        'booking-facil-flatpickr-es-js',
        BOOKING_FACIL_URL . 'assets/js/vendor/flatpickr-es.js',
        array('booking-facil-flatpickr-js'),
        '4.6.13',
        true
    );

    // Script base común de administración
    wp_enqueue_script(
        'booking-facil-admin-common',
        BOOKING_FACIL_URL . 'assets/js/admin/admin-common.js',
        array('booking-facil-flatpickr-es-js'),
        $admin_asset_ver,
        true
    );

    // Countdown para reconexión automática en pantalla de error del servidor
    wp_enqueue_script(
        'booking-facil-admin-restricted',
        BOOKING_FACIL_URL . 'assets/js/admin/admin-restricted.js',
        array('booking-facil-admin-common'),
        $admin_asset_ver,
        true
    );

    $services_list = get_option('booking_facil_services_list', array());
    if (empty($services_list)) {
        $services_list = array('WiFi', 'Aire Acondicionado', 'Desayuno', 'Cochera', 'Piscina', 'Calefacción', 'Televisión', 'Servicio de limpieza');
    }

    // Valor por defecto para los límites. booking_facil_check_connection_or_abort
    // fuerza la consulta real y actualiza bookingFacilConfig.limits desde la respuesta.
    $limits = array(
        'maxUnits' => null,
        'maxTotalRooms' => null,
        'currentUnits' => 0,
        'currentTotalRooms' => 0
    );

    $hk_auto_dirty_checkin = get_option('booking_facil_hk_auto_dirty_checkin', 0);
    $hk_auto_dirty_checkout = get_option('booking_facil_hk_auto_dirty_checkout', 1);
    $hk_auto_dirty_night = get_option('booking_facil_hk_auto_dirty_night', 0);

    $property_config = array(
        'name'        => get_option('booking_facil_property_name', ''),
        'description' => get_option('booking_facil_property_description', ''),
        'address'     => get_option('booking_facil_address', ''),
        'city'        => get_option('booking_facil_city', ''),
        'state'       => get_option('booking_facil_state', ''),
        'phone'       => get_option('booking_facil_whatsapp_number', ''),
        'email'       => booking_facil_get_contact_email(),
        'image'       => get_option('booking_facil_property_image', '')
    );

    $ical_base_url = function_exists('booking_facil_get_public_ical_url') ? booking_facil_get_public_ical_url() : 'http://localhost:3000/api/v1/ical/unit/';

    wp_localize_script('booking-facil-admin-common', 'bookingFacilConfig', array(
        'ajax_url' => admin_url('admin-ajax.php'),
        'site_url' => home_url('/'),
        'proxy_nonce' => wp_create_nonce('booking_facil_proxy_nonce'),
        'mp_test_nonce' => wp_create_nonce('booking_facil_mp_test_nonce'),
        'save_global_services_nonce' => wp_create_nonce('booking_facil_save_global_services_nonce'),
        'save_api_key_nonce' => wp_create_nonce('booking_facil_save_api_key_nonce'),
        'reset_license_nonce' => wp_create_nonce('booking_facil_reset_license'),
        'global_services' => $services_list,
        'limits' => $limits,
        'property_config' => $property_config,
        'placeholder_url' => BOOKING_FACIL_URL . 'assets/placeholder-unit.svg',
        'ical_base_url' => $ical_base_url,
        'hk_settings' => array(
            'auto_dirty_checkin' => (int) $hk_auto_dirty_checkin,
            'auto_dirty_checkout' => (int) $hk_auto_dirty_checkout,
            'auto_dirty_night' => (int) $hk_auto_dirty_night,
        )
    ));

    // Cargar script específico según la pantalla del admin
    $screen_script = '';
    $screen_handle = '';
    
    if (strpos($hook, 'booking-rates') !== false) {
        $screen_script = 'assets/js/admin/admin-rates.js';
        $screen_handle = 'booking-facil-admin-rates';
    } elseif (strpos($hook, 'booking-services') !== false) {
        $screen_script = 'assets/js/admin/admin-services.js';
        $screen_handle = 'booking-facil-admin-services';
    } elseif (strpos($hook, 'booking-integration') !== false) {
        $screen_script = 'assets/js/admin/admin-integration.js';
        $screen_handle = 'booking-facil-admin-integration';
    } elseif (strpos($hook, 'booking-reservations') !== false) {
        $screen_script = 'assets/js/admin/admin-reservations.js';
        $screen_handle = 'booking-facil-admin-reservations';
    } elseif (strpos($hook, 'booking-guests') !== false) {
        $screen_script = 'assets/js/admin/admin-guests.js';
        $screen_handle = 'booking-facil-admin-guests';
        // Librería XLSX para exportar huéspedes a Excel
        wp_enqueue_script(
            'booking-facil-xlsx-mini',
            BOOKING_FACIL_URL . 'assets/js/vendor/xlsx.mini.min.js',
            array(),
            '0.18.5',
            true
        );
    } elseif (strpos($hook, 'booking-passenger-book') !== false) {
        $screen_script = 'assets/js/admin/admin-passenger-book.js';
        $screen_handle = 'booking-facil-admin-passenger-book';
        wp_enqueue_style(
            'booking-facil-admin-passenger-book-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-passenger-book.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-housekeeping') !== false) {
        $screen_script = 'assets/js/admin/admin-housekeeping.js';
        $screen_handle = 'booking-facil-admin-housekeeping';
    } elseif (strpos($hook, 'booking-payments') !== false) {
        $screen_script = 'assets/js/admin/admin-payments.js';
        $screen_handle = 'booking-facil-admin-payments';
    } elseif (strpos($hook, 'booking-subscription-payments') !== false) {
        $screen_script = 'assets/js/admin/admin-subscription-payments.js';
        $screen_handle = 'booking-facil-admin-subscription-payments';
    } elseif (strpos($hook, 'booking-coupons') !== false) {
        $screen_script = 'assets/js/admin/admin-coupons.js';
        $screen_handle = 'booking-facil-admin-coupons';
    } elseif (strpos($hook, 'booking-support') !== false) {
        $screen_script = 'assets/js/admin/admin-support.js';
        $screen_handle = 'booking-facil-admin-support';
    } elseif (strpos($hook, 'booking-config') !== false) {
        $screen_script = 'assets/js/admin/admin-config.js';
        $screen_handle = 'booking-facil-admin-config';
    } elseif (strpos($hook, 'booking-license') !== false) {
        $screen_script = 'assets/js/admin/admin-license.js';
        $screen_handle = 'booking-facil-admin-license';
    } else {
        // Por defecto, asumimos página principal (Unidades)
        $screen_script = 'assets/js/admin/admin-accommodations.js';
        $screen_handle = 'booking-facil-admin-accommodations';
    }

    if (!empty($screen_script)) {
        $deps = array('booking-facil-admin-common');
        if (strpos($hook, 'booking-guests') !== false) {
            $deps[] = 'booking-facil-xlsx-mini';
        }
        wp_enqueue_script(
            $screen_handle,
            BOOKING_FACIL_URL . $screen_script,
            $deps,
            $admin_asset_ver,
            true
        );
    }
}
add_action('admin_enqueue_scripts', 'booking_facil_admin_assets');

// Handler AJAX para guardar los servicios
function booking_facil_save_global_services_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'No autorizado'));
    }

    check_ajax_referer('booking_facil_save_global_services_nonce', 'nonce');

    $services = isset($_POST['services']) ? map_deep(wp_unslash($_POST['services']), 'sanitize_text_field') : array();
    update_option('booking_facil_services_list', $services);

    // Borrar caché para que se actualice la página
    delete_transient('booking_facil_api_data');

    wp_send_json_success(array('message' => 'Servicios guardados con éxito'));
}
add_action('wp_ajax_booking_facil_save_global_services', 'booking_facil_save_global_services_handler');

// Handler AJAX para guardar la clave API
function booking_facil_save_api_key_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'No autorizado'));
    }

    check_ajax_referer('booking_facil_save_api_key_nonce', 'nonce');

    $api_key = isset($_POST['api_key']) ? sanitize_text_field(wp_unslash($_POST['api_key'])) : '';
    booking_facil_set_api_key($api_key);

    // Borrar caché para forzar validación inmediata
    delete_transient('booking_facil_api_data');

    wp_send_json_success(array('message' => 'Clave API guardada localmente con éxito.'));
}
add_action('wp_ajax_booking_facil_save_api_key', 'booking_facil_save_api_key_handler');

// Handler AJAX para reiniciar/borrar datos de licencia localmente.
function booking_facil_reset_license_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'No autorizado'));
    }

    check_ajax_referer('booking_facil_reset_license', 'nonce');

    $options_to_delete = array(
        'booking_facil_api_key',
        'booking_facil_email',
        'booking_facil_contact_email',
        'booking_facil_mp_email',
    );

    foreach ($options_to_delete as $option) {
        delete_option($option);
    }

    delete_transient('booking_facil_api_data');

    wp_send_json_success(array('message' => 'Licencia reiniciada. Recargá la página para activar de nuevo.'));
}
add_action('wp_ajax_booking_facil_reset_license', 'booking_facil_reset_license_handler');

/**
 * Endpoint intermedio para activación de API key desde el portal SaaS.
 * Recibe api_key y email via GET, genera un nonce de WordPress y redirige
 * a la página de licencia con el nonce incluido. Esto evita CSRF.
 * Requiere que el usuario esté logueado como admin en WordPress.
 */
function booking_facil_activate_key_redirect()
{
    if (!current_user_can('manage_options')) {
        wp_die(
            __('Debes iniciar sesión en WordPress como administrador para activar tu licencia.', 'bookingfacil-reservas'),
            __('Acceso Restringido', 'bookingfacil-reservas'),
            array('response' => 403, 'back_link' => true)
        );
    }

    $api_key = isset($_GET['api_key']) ? sanitize_text_field(wp_unslash($_GET['api_key'])) : '';
    $email = isset($_GET['email']) ? sanitize_email(wp_unslash($_GET['email'])) : '';

    if (empty($api_key)) {
        wp_die(
            __('Parámetros de activación incompletos.', 'bookingfacil-reservas'),
            __('Error', 'bookingfacil-reservas'),
            array('response' => 400, 'back_link' => true)
        );
    }

    // Generar nonce y redirigir a la página de licencia con los parámetros
    $nonce = wp_create_nonce('booking_facil_activate_key');
    $redirect_url = add_query_arg(
        array(
            'page' => 'booking-license',
            'api_key' => $api_key,
            'email' => $email,
            '_wpnonce' => $nonce,
        ),
        admin_url('admin.php')
    );
    wp_safe_redirect($redirect_url);
    exit;
}
add_action('admin_post_booking_facil_activate', 'booking_facil_activate_key_redirect');


