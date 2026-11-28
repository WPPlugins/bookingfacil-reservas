<?php
if (!defined('ABSPATH')) {
    exit; // Evitar acceso directo
}

/**
 * Obtiene el perfil de actividades configurado en el Asistente (Wizard).
 *
 * @return array
 */
function booking_facil_get_wizard_profile()
{
    $saved = get_option('booking_facil_wizard_profile', array());
    if (!is_array($saved)) {
        $saved = array();
    }

    return array(
        'accommodation' => isset($saved['accommodation']) ? (bool) $saved['accommodation'] : true,
        'events'        => isset($saved['events']) ? (bool) $saved['events'] : false,
        'camping'       => isset($saved['camping']) ? (bool) $saved['camping'] : false,
        'completed_at'  => !empty($saved['completed_at']) ? sanitize_text_field($saved['completed_at']) : '',
    );
}

/**
 * Textos por defecto para mensajes rápidos de WhatsApp (Operativa y Camping).
 *
 * @return array
 */
function booking_facil_get_default_whatsapp_templates()
{
    return array(
        'arrival'   => "¡Hola {huesped}! 👋 Te esperamos hoy en {establecimiento}.\nTu unidad asignada es: {unidad}.\n¿A qué hora calculan llegar aproximadamente?",
        'staying'   => "¡Hola {huesped}! 😊 Esperamos que estés disfrutando tu estadía en {establecimiento}.\nSi necesitás cualquier asistencia, estamos a tu disposición.",
        'departure' => "¡Hola {huesped}! 🙌 Muchas gracias por visitarnos en {establecimiento}.\n¡Esperamos que hayas disfrutado tu estadía y que tengas un excelente regreso! 🚗✨",
    );
}

/**
 * Devuelve las plantillas guardadas de WhatsApp completando vacíos con los valores por defecto.
 *
 * @return array
 */
function booking_facil_get_whatsapp_templates()
{
    $defaults = booking_facil_get_default_whatsapp_templates();
    $saved    = get_option('booking_facil_whatsapp_templates', array());
    if (!is_array($saved)) {
        $saved = array();
    }

    $result = array();
    foreach ($defaults as $key => $fallback) {
        $raw = isset($saved[$key]) && is_string($saved[$key]) ? trim(str_replace(array("\r\n", "\r"), "\n", $saved[$key])) : '';
        if ('' === $raw) {
            $result[$key] = $fallback;
        } else {
            $result[$key] = function_exists('mb_substr') ? mb_substr($raw, 0, 1500) : substr($raw, 0, 1500);
        }
    }

    return $result;
}

// Registrar la página de menú y submenús en el admin
function booking_facil_add_admin_menu()
{
    // Menú principal (asociado a Operativa del Día por defecto)
    add_menu_page(
        __('Booking Fácil - Operativa del Día', 'bookingfacil-reservas'),
        'Booking Fácil',
        'manage_options',
        'bookingfacil-reservas',
        'booking_facil_render_frontdesk_page',
        'dashicons-calendar-alt',
        56
    );

    // 1. Submenú 1: Recepción y Operativa del Día (Front Desk)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Recepción y Operativa del Día', 'bookingfacil-reservas'),
        __('🛎️ Operativa del Día', 'bookingfacil-reservas'),
        'manage_options',
        'bookingfacil-reservas',
        'booking_facil_render_frontdesk_page'
    );

    // 1b. Submenú prioritario: Asistente de Puesta en Marcha (Wizard)
    $wizard_profile = booking_facil_get_wizard_profile();
    $pending_opt    = get_option('booking_facil_wizard_pending_count', null);
    if (empty($wizard_profile['completed_at'])) {
        $badge_count = is_numeric($pending_opt) ? max(1, (int) $pending_opt) : 1;
    } else {
        $badge_count = is_numeric($pending_opt) ? max(0, (int) $pending_opt) : 0;
    }

    if ($badge_count > 0) {
        $wizard_menu_label = sprintf(
            '%s <span class="update-plugins count-%d"><span class="plugin-count">%d</span></span>',
            esc_html__('🚀 Asistente', 'bookingfacil-reservas'),
            $badge_count,
            $badge_count
        );
    } else {
        $wizard_menu_label = __('🚀 Asistente', 'bookingfacil-reservas');
    }

    add_submenu_page(
        'bookingfacil-reservas',
        __('Asistente de Puesta en Marcha', 'bookingfacil-reservas'),
        $wizard_menu_label,
        'manage_options',
        'booking-wizard',
        'booking_facil_render_wizard_page'
    );

    // Submenú oculto/alias para compatibilidad con bookmark 'booking-frontdesk'
    add_submenu_page(
        null,
        __('Recepción y Operativa del Día', 'bookingfacil-reservas'),
        __('Recepción y Operativa del Día', 'bookingfacil-reservas'),
        'manage_options',
        'booking-frontdesk',
        'booking_facil_render_frontdesk_page'
    );

    // 2. Submenú 2: Reservas y Bloqueos
    add_submenu_page(
        'bookingfacil-reservas',
        __('Reservas y Bloqueos', 'bookingfacil-reservas'),
        __('📅 Reservas', 'bookingfacil-reservas'),
        'manage_options',
        'booking-reservations',
        'booking_facil_render_reservations_page'
    );

    // 3. Submenú 3: Limpieza (Housekeeping)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Limpieza / Housekeeping', 'bookingfacil-reservas'),
        __('🧹 Limpieza', 'bookingfacil-reservas'),
        'manage_options',
        'booking-housekeeping',
        'booking_facil_render_housekeeping_page'
    );

    // 4. Submenú 4: Libro de Pasajeros (Ley 18.828)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Libro de Pasajeros (Ley 18.828)', 'bookingfacil-reservas'),
        __('📋 Libro de Pasajeros', 'bookingfacil-reservas'),
        'manage_options',
        'booking-passenger-book',
        'booking_facil_render_passenger_book_page'
    );

    // 5. Submenú 5: Huéspedes (CRM)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Huéspedes / CRM', 'bookingfacil-reservas'),
        __('👥 Huéspedes', 'bookingfacil-reservas'),
        'manage_options',
        'booking-guests',
        'booking_facil_render_guests_page'
    );

    // 6. Submenú 6: Camping y Parcelas
    add_submenu_page(
        'bookingfacil-reservas',
        __('Camping y Parcelas', 'bookingfacil-reservas'),
        __('⛺ Camping', 'bookingfacil-reservas'),
        'manage_options',
        'booking-camping',
        'booking_facil_render_camping_page'
    );

    // 7. Submenú 7: Unidades Habitacionales (Bloque Alojamiento)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Unidades Habitacionales', 'bookingfacil-reservas'),
        __('🛏️ Unidades', 'bookingfacil-reservas'),
        'manage_options',
        'booking-units',
        'booking_facil_render_units_page'
    );

    // 7. Submenú 7: Tarifas y Disponibilidad
    add_submenu_page(
        'bookingfacil-reservas',
        __('Tarifas y Disponibilidad', 'bookingfacil-reservas'),
        __('🏷️ Tarifas', 'bookingfacil-reservas'),
        'manage_options',
        'booking-rates',
        'booking_facil_render_rates_page'
    );

    // 8. Submenú 8: Cupones de Descuento
    add_submenu_page(
        'bookingfacil-reservas',
        __('Cupones de Descuento', 'bookingfacil-reservas'),
        __('🎟️ Cupones', 'bookingfacil-reservas'),
        'manage_options',
        'booking-coupons',
        'booking_facil_render_coupons_page'
    );

    // 9. Submenú 9: Gestión de Servicios
    add_submenu_page(
        'bookingfacil-reservas',
        __('Gestión de Servicios', 'bookingfacil-reservas'),
        __('✨ Servicios', 'bookingfacil-reservas'),
        'manage_options',
        'booking-services',
        'booking_facil_render_services_page'
    );

    // 9b. Submenú: Eventos y Entradas (Bloque Eventos — separado visualmente)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Eventos y Entradas', 'bookingfacil-reservas'),
        __('🎪 Eventos', 'bookingfacil-reservas'),
        'manage_options',
        'booking-events',
        'booking_facil_render_events_page'
    );

    // 9c. Submenú: Check-in de Eventos (puerta/acceso)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Check-in de Entradas', 'bookingfacil-reservas'),
        __('🎫 Check-in', 'bookingfacil-reservas'),
        'manage_options',
        'booking-checkin',
        'booking_facil_render_checkin_page'
    );

    // 10. Submenú 10: Métodos de Pago (Bloque Configuración)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Configuración de Métodos de Pago', 'bookingfacil-reservas'),
        __('💳 Métodos de pago', 'bookingfacil-reservas'),
        'manage_options',
        'booking-payments',
        'booking_facil_render_payments_page'
    );

    // 10b. Submenú: Centro de Reportes (zona financiera protegida con PIN)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Centro de Reportes', 'bookingfacil-reservas'),
        __('📊 Reportes', 'bookingfacil-reservas'),
        'manage_options',
        'booking-reports',
        'booking_facil_render_reports_page'
    );

    // 11. Submenú 11: Configuración General
    add_submenu_page(
        'bookingfacil-reservas',
        __('Configuración General', 'bookingfacil-reservas'),
        __('⚙️ Configuración', 'bookingfacil-reservas'),
        'manage_options',
        'booking-config',
        'booking_facil_render_config_page'
    );

    // 12. Submenú 12: Integración en el Sitio
    add_submenu_page(
        'bookingfacil-reservas',
        __('Integración en el Sitio', 'bookingfacil-reservas'),
        __('🌐 Integración', 'bookingfacil-reservas'),
        'manage_options',
        'booking-integration',
        'booking_facil_render_integration_page'
    );

    // 13. Submenú 13: Notificaciones y Correos
    add_submenu_page(
        'bookingfacil-reservas',
        __('Notificaciones y Correos', 'bookingfacil-reservas'),
        __('✉️ Correos', 'bookingfacil-reservas'),
        'manage_options',
        'booking-emails',
        'booking_facil_render_emails_page'
    );

    // 14. Submenú 14: Mis Pagos y Facturas (Bloque Cuenta y Soporte)
    add_submenu_page(
        'bookingfacil-reservas',
        __('Mis Pagos y Facturas', 'bookingfacil-reservas'),
        __('📄 Facturación', 'bookingfacil-reservas'),
        'manage_options',
        'booking-subscription-payments',
        'booking_facil_render_subscription_payments_page'
    );

    // 15. Submenú 15: Licencia SaaS
    add_submenu_page(
        'bookingfacil-reservas',
        __('Licencia SaaS', 'bookingfacil-reservas'),
        __('🔑 Licencia', 'bookingfacil-reservas'),
        'manage_options',
        'booking-license',
        'booking_facil_render_settings_page'
    );

    // 16. Submenú 16: Soporte y Ayuda
    add_submenu_page(
        'bookingfacil-reservas',
        __('Soporte y Ayuda', 'bookingfacil-reservas'),
        __('🎧 Soporte', 'bookingfacil-reservas'),
        'manage_options',
        'booking-support',
        'booking_facil_render_support_page'
    );
}
add_action('admin_menu', 'booking_facil_add_admin_menu');

// Estilos para el submenú de administración de Booking Fácil (encolado limpio según normas WP.org)
function booking_facil_admin_menu_styles()
{
    $css = "
    #adminmenu li.toplevel_page_bookingfacil-reservas ul.wp-submenu a[href*=\"page=booking-units\"],
    #adminmenu li.toplevel_page_bookingfacil-reservas ul.wp-submenu a[href*=\"page=booking-events\"],
    #adminmenu li.toplevel_page_bookingfacil-reservas ul.wp-submenu a[href*=\"page=booking-payments\"],
    #adminmenu li.toplevel_page_bookingfacil-reservas ul.wp-submenu a[href*=\"page=booking-subscription-payments\"] {
        border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
        margin-top: 4px !important;
        padding-top: 6px !important;
    }
    #adminmenu li.toplevel_page_bookingfacil-reservas ul.wp-submenu li a {
        font-size: 13px !important;
        line-height: 1.4 !important;
        padding: 5px 12px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
    }
    ";
    wp_add_inline_style('wp-admin', $css);
}
add_action('admin_enqueue_scripts', 'booking_facil_admin_menu_styles');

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

    // Versión de assets admin vinculada a la versión del plugin
    $admin_asset_ver = BOOKING_FACIL_VERSION;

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
    } elseif (strpos($hook, 'booking-wizard') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-wizard-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-wizard.css',
            array('booking-facil-admin-common-style'),
            $admin_asset_ver
        );
    } elseif (strpos($hook, 'booking-events') !== false || strpos($hook, 'booking-checkin') !== false) {
        $events_css_file = BOOKING_FACIL_PATH . 'assets/css/admin/admin-events.css';
        $events_css_ver  = file_exists($events_css_file) ? filemtime($events_css_file) : $admin_asset_ver;
        wp_enqueue_style(
            'booking-facil-admin-events-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-events.css',
            array('booking-facil-admin-common-style'),
            $events_css_ver
        );
    } elseif (strpos($hook, 'booking-frontdesk') !== false || strpos($hook, 'toplevel_page_bookingfacil-reservas') !== false) {
        wp_enqueue_style(
            'booking-facil-admin-frontdesk-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-frontdesk.css',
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

    $raw_services_list = get_option('booking_facil_services_list', array());
    if (empty($raw_services_list)) {
        $raw_services_list = array(
            array('name' => 'WiFi', 'icon' => 'wifi'),
            array('name' => 'Aire Acondicionado', 'icon' => 'wind'),
            array('name' => 'Desayuno', 'icon' => 'coffee'),
            array('name' => 'Cochera', 'icon' => 'car'),
            array('name' => 'Piscina', 'icon' => 'waves'),
            array('name' => 'Calefacción', 'icon' => 'thermometer'),
            array('name' => 'Televisión', 'icon' => 'tv'),
            array('name' => 'Servicio de limpieza', 'icon' => 'sparkles')
        );
    }
    // Normalizar a formato uniforme [{ name, icon }]
    $services_list = array();
    foreach ($raw_services_list as $s) {
        if (is_array($s) && isset($s['name'])) {
            $services_list[] = array(
                'name' => sanitize_text_field($s['name']),
                'icon' => !empty($s['icon']) ? sanitize_key($s['icon']) : 'check'
            );
        } elseif (is_string($s)) {
            $services_list[] = array(
                'name' => sanitize_text_field($s),
                'icon' => 'check'
            );
        }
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
        'wizard_nonce' => wp_create_nonce('booking_facil_wizard_nonce'),
        'save_global_services_nonce' => wp_create_nonce('booking_facil_save_global_services_nonce'),
        'save_api_key_nonce' => wp_create_nonce('booking_facil_save_api_key_nonce'),
        'reset_license_nonce' => wp_create_nonce('booking_facil_reset_license'),
        'global_services' => $services_list,
        'limits' => $limits,
        'property_config' => $property_config,
        'placeholder_url' => BOOKING_FACIL_URL . 'assets/placeholder-unit.svg',
        'ical_base_url' => $ical_base_url,
        'license_url' => admin_url('admin.php?page=booking-license#wp-booking-saas-change-plan-card'),
        'wizard_profile' => booking_facil_get_wizard_profile(),
        'wizard_pending_count' => get_option('booking_facil_wizard_pending_count', null),
        'has_api_key' => !empty(booking_facil_get_api_key()),
        'wizard_url' => admin_url('admin.php?page=booking-wizard'),
        'whatsapp_templates' => booking_facil_get_whatsapp_templates(),
        'admin_urls' => array(
            'wizard'      => admin_url('admin.php?page=booking-wizard'),
            'frontdesk'   => admin_url('admin.php?page=bookingfacil-reservas'),
            'license'     => admin_url('admin.php?page=booking-license'),
            'config'      => admin_url('admin.php?page=booking-config'),
            'services'    => admin_url('admin.php?page=booking-services'),
            'units'       => admin_url('admin.php?page=booking-units'),
            'rates'       => admin_url('admin.php?page=booking-rates'),
            'payments'    => admin_url('admin.php?page=booking-payments'),
            'integration' => admin_url('admin.php?page=booking-integration'),
            'events'      => admin_url('admin.php?page=booking-events'),
            'camping'     => admin_url('admin.php?page=booking-camping'),
        ),
        'admin_user' => wp_get_current_user() ? wp_get_current_user()->display_name : '',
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
    } elseif (strpos($hook, 'booking-wizard') !== false) {
        $screen_script = 'assets/js/admin/admin-wizard.js';
        $screen_handle = 'booking-facil-admin-wizard';
    } elseif (strpos($hook, 'booking-frontdesk') !== false || strpos($hook, 'toplevel_page_bookingfacil-reservas') !== false) {
        $screen_script = 'assets/js/admin/admin-frontdesk.js';
        $screen_handle = 'booking-facil-admin-frontdesk';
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
    } elseif (strpos($hook, 'booking-camping') !== false) {
        $screen_script = 'assets/js/admin/admin-camping.js';
        $screen_handle = 'booking-facil-admin-camping';
        $camping_css_file = BOOKING_FACIL_PATH . 'assets/css/admin/admin-camping.css';
        $camping_css_ver  = file_exists($camping_css_file) ? filemtime($camping_css_file) : $admin_asset_ver;
        wp_enqueue_style(
            'booking-facil-admin-camping-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-camping.css',
            array('booking-facil-admin-common-style'),
            $camping_css_ver
        );
    } elseif (strpos($hook, 'booking-reports') !== false) {
        $screen_script = 'assets/js/admin/admin-reports.js';
        $screen_handle = 'booking-facil-admin-reports';
        $reports_css_file = BOOKING_FACIL_PATH . 'assets/css/admin/admin-reports.css';
        $reports_css_ver  = file_exists($reports_css_file) ? filemtime($reports_css_file) : $admin_asset_ver;
        wp_enqueue_style(
            'booking-facil-admin-reports-style',
            BOOKING_FACIL_URL . 'assets/css/admin/admin-reports.css',
            array('booking-facil-admin-common-style'),
            $reports_css_ver
        );
    } elseif (strpos($hook, 'booking-events') !== false) {
        $screen_script = 'assets/js/admin/admin-events.js';
        $screen_handle = 'booking-facil-admin-events';
    } elseif (strpos($hook, 'booking-checkin') !== false) {
        $screen_script = 'assets/js/admin/admin-checkin.js';
        $screen_handle = 'booking-facil-admin-checkin';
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
    } elseif (strpos($hook, 'booking-units') !== false) {
        $screen_script = 'assets/js/admin/admin-accommodations.js';
        $screen_handle = 'booking-facil-admin-accommodations';
    } else {
        $screen_script = 'assets/js/admin/admin-frontdesk.js';
        $screen_handle = 'booking-facil-admin-frontdesk';
    }

    if (!empty($screen_script)) {
        $deps = array('booking-facil-admin-common');
        if (strpos($hook, 'booking-guests') !== false) {
            $deps[] = 'booking-facil-xlsx-mini';
        }
        $script_ver = file_exists(BOOKING_FACIL_PATH . $screen_script)
            ? filemtime(BOOKING_FACIL_PATH . $screen_script)
            : $admin_asset_ver;
        wp_enqueue_script(
            $screen_handle,
            BOOKING_FACIL_URL . $screen_script,
            $deps,
            $script_ver,
            true
        );

        // Centro de Reportes: nonce propio para el gate con PIN
        if ($screen_handle === 'booking-facil-admin-reports') {
            wp_localize_script($screen_handle, 'bookingFacilReports', array(
                'ajax_url' => admin_url('admin-ajax.php'),
                'nonce'    => wp_create_nonce('booking_facil_reports_nonce'),
            ));
        }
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

    $raw_services = isset($_POST['services']) ? wp_unslash($_POST['services']) : array();
    $sanitized = array();
    if (is_array($raw_services)) {
        foreach ($raw_services as $s) {
            if (is_array($s)) {
                $name = isset($s['name']) ? sanitize_text_field($s['name']) : '';
                $icon = isset($s['icon']) ? sanitize_key($s['icon']) : 'check';
                if (!empty($name)) {
                    $sanitized[] = array('name' => $name, 'icon' => $icon);
                }
            } elseif (is_string($s)) {
                $name = sanitize_text_field($s);
                if (!empty($name)) {
                    $sanitized[] = array('name' => $name, 'icon' => 'check');
                }
            }
        }
    }
    update_option('booking_facil_services_list', $sanitized);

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
    $token = isset($_GET['token']) ? sanitize_text_field(wp_unslash($_GET['token'])) : '';
    $email = isset($_GET['email']) ? sanitize_email(wp_unslash($_GET['email'])) : '';

    if (empty($api_key) && empty($token)) {
        wp_die(
            __('Parámetros de activación incompletos.', 'bookingfacil-reservas'),
            __('Error', 'bookingfacil-reservas'),
            array('response' => 400, 'back_link' => true)
        );
    }

    // Generar nonce y redirigir a la página de licencia con los parámetros
    $nonce = wp_create_nonce('booking_facil_activate_key');
    $args = array(
        'page' => 'booking-license',
        '_wpnonce' => $nonce,
    );
    if (!empty($email)) {
        $args['email'] = $email;
    }
    if (!empty($api_key)) {
        $args['api_key'] = $api_key;
    }
    if (!empty($token)) {
        $args['token'] = $token;
    }
    $redirect_url = add_query_arg($args, admin_url('admin.php'));
    wp_safe_redirect($redirect_url);
    exit;
}
add_action('admin_post_booking_facil_activate', 'booking_facil_activate_key_redirect');

/**
 * Variante para visitantes no logueados: en lugar de quedar en una respuesta
 * vacía, los mandamos al login de WP y tras autenticarse vuelven al link de
 * activación, que ya corre con sesión de administrador.
 */
function booking_facil_activate_key_login_redirect()
{
    $return = add_query_arg(
        array(
            'action'  => 'booking_facil_activate',
            'api_key' => isset($_GET['api_key']) ? sanitize_text_field(wp_unslash($_GET['api_key'])) : '',
            'token'   => isset($_GET['token']) ? sanitize_text_field(wp_unslash($_GET['token'])) : '',
            'email'   => isset($_GET['email']) ? sanitize_email(wp_unslash($_GET['email'])) : '',
        ),
        admin_url('admin-post.php')
    );
    wp_safe_redirect(wp_login_url($return));
    exit;
}
add_action('admin_post_nopriv_booking_facil_activate', 'booking_facil_activate_key_login_redirect');

/**
 * Procesa la activación de la API key que llega como GET en la página de licencia.
 * Debe correr en admin_init: el callback de render de la página corre después de
 * admin-header.php, y un wp_safe_redirect allí falla silenciosamente (headers ya
 * enviados) dejando la pantalla en blanco.
 */
function booking_facil_process_activation_link()
{
    if (!isset($_GET['page']) || 'booking-license' !== $_GET['page'] || (!isset($_GET['api_key']) && !isset($_GET['token']))) {
        return;
    }

    if (!current_user_can('manage_options')) {
        wp_die(
            __('Debes iniciar sesión en WordPress como administrador para activar tu licencia.', 'bookingfacil-reservas'),
            __('Acceso Restringido', 'bookingfacil-reservas'),
            array('response' => 403, 'back_link' => true)
        );
    }

    $nonce = isset($_GET['_wpnonce']) ? sanitize_text_field(wp_unslash($_GET['_wpnonce'])) : '';
    if (!wp_verify_nonce($nonce, 'booking_facil_activate_key')) {
        wp_die(
            __('Error de seguridad: Token de verificación inválido. Por favor, activa tu licencia desde el portal de Booking Fácil.', 'bookingfacil-reservas'),
            __('Error de Seguridad', 'bookingfacil-reservas'),
            array('response' => 403, 'back_link' => true)
        );
    }

    if (isset($_GET['token'])) {
        // Enlace de reactivación seguro: el token se canjea en el servidor
        // por la api_key real. De un solo uso, con expiración y ligado al
        // dominio del sitio cuando fue generado desde el panel admin.
        $token = sanitize_text_field(wp_unslash($_GET['token']));
        $redeem = booking_facil_redeem_activation_token($token);

        if (empty($redeem['success']) || empty($redeem['api_key'])) {
            set_transient('booking_facil_activation_result', array(
                'status'  => 'link_invalid',
                'message' => isset($redeem['message']) ? $redeem['message'] : __('No se pudo canjear el enlace de activación.', 'bookingfacil-reservas'),
            ), 60);
            wp_safe_redirect(remove_query_arg(array('api_key', 'token', 'email', '_wpnonce')));
            exit;
        }

        $api_key = sanitize_text_field($redeem['api_key']);
        booking_facil_set_api_key($api_key);
        if (!empty($redeem['email'])) {
            booking_facil_set_email(sanitize_email($redeem['email']));
        }
    } else {
        $api_key = sanitize_text_field(wp_unslash($_GET['api_key']));
        booking_facil_set_api_key($api_key);

        if (!empty($_GET['email'])) {
            booking_facil_set_email(sanitize_email(wp_unslash($_GET['email'])));
        }
    }

    delete_transient('booking_facil_api_data');

    // Test en vivo contra el servidor SaaS para informar el resultado real
    $result = booking_facil_check_api_status($api_key, true);

    // Resincronizar emails del owner que un "Reiniciar Licencia" pudo haber borrado
    if (!empty($result['contact_email'])) {
        booking_facil_set_contact_email($result['contact_email']);
    }
    if (!empty($result['mp_email'])) {
        booking_facil_set_mp_email($result['mp_email']);
    }

    set_transient('booking_facil_activation_result', $result, 60);

    wp_safe_redirect(remove_query_arg(array('api_key', 'token', 'email', '_wpnonce')));
    exit;
}
add_action('admin_init', 'booking_facil_process_activation_link');

/**
 * Handler AJAX para verificar el estado de diagnóstico local del Asistente (Wizard).
 */
function booking_facil_wizard_check_status_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'No autorizado'), 403);
    }

    check_ajax_referer('booking_facil_wizard_nonce', 'nonce');

    // 1. Datos de la propiedad locales
    $property_data = array(
        'name'        => get_option('booking_facil_property_name', ''),
        'description' => get_option('booking_facil_property_description', ''),
        'address'     => get_option('booking_facil_address', ''),
        'city'        => get_option('booking_facil_city', ''),
        'state'       => get_option('booking_facil_state', ''),
        'phone'       => get_option('booking_facil_whatsapp_number', ''),
        'email'       => booking_facil_get_contact_email(),
        'image'       => get_option('booking_facil_property_image', '')
    );

    // 1b. Servicios locales guardados explícitamente (sin fallback de ejemplos)
    $raw_saved_services = get_option('booking_facil_services_list', array());
    $saved_services_count = 0;
    if (is_array($raw_saved_services)) {
        foreach ($raw_saved_services as $srv) {
            if (is_array($srv) && !empty($srv['name']) && '' !== trim((string) $srv['name'])) {
                $saved_services_count++;
            } elseif (is_string($srv) && '' !== trim($srv)) {
                $saved_services_count++;
            }
        }
    }

    // 2. Detección de páginas con shortcode de reservas o eventos (Gutenberg, Classic y Elementor)
    global $wpdb;
    $pages_found = array();
    $booking_page_url = '';
    $has_booking_page = false;
    $has_events_page = false;
    $found_ids = array();

    // A. Búsqueda en post_content estándar
    $sql_content = "SELECT ID, post_title, post_content FROM {$wpdb->posts} 
                    WHERE post_status = 'publish' 
                    AND post_type IN ('page', 'post') 
                    AND (post_content LIKE %s OR post_content LIKE %s)
                    LIMIT 20";
    $results_content = $wpdb->get_results(
        $wpdb->prepare($sql_content, '%[booking_facil%', '%booking_facil_%')
    );

    if (!empty($results_content)) {
        foreach ($results_content as $r) {
            $found_ids[(int) $r->ID] = $r->post_title;
            if (false !== strpos((string) $r->post_content, 'booking_facil_event')) {
                $has_events_page = true;
            }
        }
    }

    // B. Búsqueda en Elementor (_elementor_data)
    $sql_meta = "SELECT p.ID, p.post_title, pm.meta_value FROM {$wpdb->posts} p
                 INNER JOIN {$wpdb->postmeta} pm ON p.ID = pm.post_id
                 WHERE p.post_status = 'publish' 
                 AND p.post_type IN ('page', 'post')
                 AND pm.meta_key = '_elementor_data'
                 AND pm.meta_value LIKE %s
                 LIMIT 20";
    $results_meta = $wpdb->get_results(
        $wpdb->prepare($sql_meta, '%booking_facil%')
    );

    if (!empty($results_meta)) {
        foreach ($results_meta as $r) {
            $found_ids[(int) $r->ID] = $r->post_title;
            if (false !== strpos((string) $r->meta_value, 'booking_facil_event')) {
                $has_events_page = true;
            }
        }
    }

    // C. Verificar si la Front Page (página de inicio) tiene el shortcode
    $front_page_id = (int) get_option('page_on_front');
    if ($front_page_id && isset($found_ids[$front_page_id])) {
        $has_booking_page = true;
        $booking_page_url = home_url('/');
        $pages_found[] = array(
            'id'    => $front_page_id,
            'title' => !empty($found_ids[$front_page_id]) ? $found_ids[$front_page_id] . ' (' . __('Inicio', 'bookingfacil-reservas') . ')' : __('Página de Inicio (Home)', 'bookingfacil-reservas'),
            'url'   => $booking_page_url,
        );
        unset($found_ids[$front_page_id]);
    }

    foreach ($found_ids as $pid => $ptitle) {
        $has_booking_page = true;
        $url = get_permalink($pid);
        if (empty($booking_page_url)) {
            $booking_page_url = $url;
        }
        $pages_found[] = array(
            'id'    => $pid,
            'title' => !empty($ptitle) ? $ptitle : __('Página de Reservas', 'bookingfacil-reservas'),
            'url'   => $url,
        );
    }

    wp_send_json_success(array(
        'property'      => $property_data,
        'servicesCount' => $saved_services_count,
        'profile'       => booking_facil_get_wizard_profile(),
        'pages'         => array(
            'hasBookingPage' => $has_booking_page,
            'hasEventsPage'  => $has_events_page,
            'bookingPageUrl' => $booking_page_url,
            'pagesFound'     => $pages_found,
        )
    ));
}
add_action('wp_ajax_booking_facil_wizard_check_status', 'booking_facil_wizard_check_status_handler');

/**
 * Handler AJAX para guardar el perfil de actividades del Asistente (Wizard).
 */
function booking_facil_wizard_save_profile_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => __('No autorizado.', 'bookingfacil-reservas')), 403);
    }

    check_ajax_referer('booking_facil_wizard_nonce', 'nonce');

    $accommodation = isset($_POST['accommodation']) && '1' === sanitize_text_field(wp_unslash($_POST['accommodation']));
    $events        = isset($_POST['events']) && '1' === sanitize_text_field(wp_unslash($_POST['events']));
    $camping       = isset($_POST['camping']) && '1' === sanitize_text_field(wp_unslash($_POST['camping']));

    if (!$accommodation && !$events && !$camping) {
        wp_send_json_error(
            array('message' => __('Seleccioná al menos una actividad: alojamiento, eventos o camping.', 'bookingfacil-reservas')),
            400
        );
    }

    $profile = array(
        'accommodation' => $accommodation,
        'events'        => $events,
        'camping'       => $camping,
        'completed_at'  => current_time('mysql'),
    );

    update_option('booking_facil_wizard_profile', $profile, false);

    wp_send_json_success(array('profile' => $profile));
}
add_action('wp_ajax_booking_facil_wizard_save_profile', 'booking_facil_wizard_save_profile_handler');

/**
 * Handler AJAX para sincronizar la cantidad de pasos pendientes del Asistente (badge del menú WP).
 */
function booking_facil_wizard_sync_state_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => __('No autorizado.', 'bookingfacil-reservas')), 403);
    }

    check_ajax_referer('booking_facil_wizard_nonce', 'nonce');

    $pending_count = isset($_POST['pending_count']) ? absint(wp_unslash($_POST['pending_count'])) : 0;
    update_option('booking_facil_wizard_pending_count', $pending_count, false);

    wp_send_json_success(array('pending_count' => $pending_count));
}
add_action('wp_ajax_booking_facil_wizard_sync_state', 'booking_facil_wizard_sync_state_handler');

/**
 * Handler AJAX para crear automáticamente una página con el shortcode de reservas en 1 clic.
 */
function booking_facil_wizard_create_page_handler()
{
    if (!current_user_can('manage_options')) {
        wp_send_json_error(array('message' => 'No autorizado'), 403);
    }

    check_ajax_referer('booking_facil_wizard_nonce', 'nonce');

    // Verificar si ya existe alguna página con el shortcode
    $existing = get_posts(array(
        'post_type'      => 'page',
        'post_status'    => 'publish',
        'posts_per_page' => 5,
        's'              => 'booking_facil_search',
    ));

    foreach ($existing as $ep) {
        if (has_shortcode($ep->post_content, 'booking_facil_search') || strpos($ep->post_content, '[booking_facil_search]') !== false) {
            wp_send_json_success(array(
                'page_id' => $ep->ID,
                'url'     => get_permalink($ep->ID),
                'message' => __('Ya existía una página de reservas publicada.', 'bookingfacil-reservas')
            ));
            return;
        }
    }

    // Crear la nueva página
    $new_page_id = wp_insert_post(array(
        'post_title'   => __('Reservas Online', 'bookingfacil-reservas'),
        'post_content' => "<!-- wp:paragraph -->\n<p>" . esc_html__('Buscá disponibilidad y reservá tu estadía en pocos pasos:', 'bookingfacil-reservas') . "</p>\n<!-- /wp:paragraph -->\n\n[booking_facil_search]",
        'post_status'  => 'publish',
        'post_type'    => 'page',
    ));

    if (is_wp_error($new_page_id) || !$new_page_id) {
        wp_send_json_error(array('message' => __('Error al crear la página en WordPress.', 'bookingfacil-reservas')));
        return;
    }

    wp_send_json_success(array(
        'page_id' => $new_page_id,
        'url'     => get_permalink($new_page_id),
        'message' => __('Página de Reservas creada y publicada exitosamente.', 'bookingfacil-reservas')
    ));
}
add_action('wp_ajax_booking_facil_wizard_create_page', 'booking_facil_wizard_create_page_handler');


