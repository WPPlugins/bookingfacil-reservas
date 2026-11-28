<?php
/**
 * Módulo de Administración del Plugin - Cargador Base Central (Bootstrap)
 *
 * Incluye todos los submódulos y controladores del panel de control de WordPress.
 *
 * @package bookingfacil-reservas
 */

// Evitar acceso directo
if (!defined('ABSPATH')) {
    exit;
}

// 1. Incluir el cliente de API y licenciamiento
require_once BOOKING_FACIL_PATH . 'includes/api-client.php';

// 2. Incluir el controlador AJAX Proxy
require_once BOOKING_FACIL_PATH . 'includes/ajax-proxy.php';
require_once BOOKING_FACIL_PATH . 'includes/ajax-reports-gate.php';

// 2b. Incluir el endpoint de test de credenciales de Mercado Pago
require_once BOOKING_FACIL_PATH . 'includes/mp-test.php';

// 2c. Incluir el módulo y pantalla de Pre-Check-in Online
require_once BOOKING_FACIL_PATH . 'includes/precheckin-template.php';

// 3. Incluir las vistas/páginas del panel de administración
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/frontdesk.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/dashboard.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/wizard.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/units.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/rates.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/services.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/integration.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/payments.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/subscription-payments.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/reservations.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/config.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/guests.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/passenger-book.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/housekeeping.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/coupons.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/support.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/emails.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/license-legal.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/camping.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/events.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/reports.php';
require_once BOOKING_FACIL_PATH . 'includes/admin-pages/checkin.php';

// 4. Incluir la definición de menús y encolador de scripts de administración
require_once BOOKING_FACIL_PATH . 'includes/admin-menu.php';

// 5. Widget del Escritorio de WordPress (Estado y Novedades)
require_once BOOKING_FACIL_PATH . 'includes/dashboard-widget.php';
