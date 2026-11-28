<?php
/**
 * Widget del Escritorio de WordPress: «Booking Fácil — Estado y Novedades».
 *
 * Muestra en /wp-admin/index.php:
 *  1. Alertas de la cuenta (licencia inactiva/pausada, plugin sin configurar).
 *  2. Operativa urgente del día (reservas sin asignar, llegadas, salidas, limpieza).
 *  3. Novedades y avisos publicados por la plataforma.
 *
 * Los datos remotos se cachean en transients para no ralentizar el Escritorio.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

define('BOOKING_FACIL_WIDGET_OVERVIEW_TRANSIENT', 'booking_facil_widget_overview');
define('BOOKING_FACIL_WIDGET_NEWS_TRANSIENT', 'booking_facil_widget_news');
define('BOOKING_FACIL_WIDGET_RATES_HEALTH_TRANSIENT', 'booking_facil_widget_rates_health');
define('BOOKING_FACIL_WIDGET_RADAR_TRANSIENT', 'booking_facil_widget_radar');
define('BOOKING_FACIL_WIDGET_CAMPING_TRANSIENT', 'booking_facil_widget_camping');
define('BOOKING_FACIL_WIDGET_EVENTS_TRANSIENT', 'booking_facil_widget_events');

/**
 * Registrar los widgets del Escritorio (solo administradores).
 */
function booking_facil_register_dashboard_widget()
{
    if (!current_user_can('manage_options')) {
        return;
    }

    // 1. Widget de Operativa del Día y Novedades (columna 1 / normal)
    wp_add_dashboard_widget(
        'booking_facil_dashboard_widget',
        esc_html__('Booking Fácil — Estado y Novedades', 'bookingfacil-reservas'),
        'booking_facil_render_dashboard_widget'
    );

    // 2. Widget de Salud de Tarifas y Cobertura (columna 2 / side)
    wp_add_dashboard_widget(
        'booking_facil_rates_health_widget',
        esc_html__('Booking Fácil — Salud de Tarifas y Cobertura', 'bookingfacil-reservas'),
        'booking_facil_render_rates_health_widget',
        null,
        null,
        'side',
        'core'
    );

    // 3. Widget de Radar Semanal y Cobranzas (columna 3 / column3 para fila completa de 3 columnas)
    wp_add_dashboard_widget(
        'booking_facil_radar_widget',
        esc_html__('Booking Fácil — Radar Semanal y Cobranzas', 'bookingfacil-reservas'),
        'booking_facil_render_radar_widget',
        null,
        null,
        'column3',
        'core'
    );

    // 4. Widget de Eventos y Entradas: progreso de ventas y check-in (columna 4)
    wp_add_dashboard_widget(
        'booking_facil_events_widget',
        esc_html__('Booking Fácil — Eventos y Entradas', 'bookingfacil-reservas'),
        'booking_facil_render_events_widget',
        null,
        null,
        'column4',
        'core'
    );

    // Ubicar los widgets arriba de todo en sus respectivas columnas
    global $wp_meta_boxes;
    if (isset($wp_meta_boxes['dashboard']['normal']['core']['booking_facil_dashboard_widget'])) {
        $normal = $wp_meta_boxes['dashboard']['normal']['core'];
        $ours   = array('booking_facil_dashboard_widget' => $normal['booking_facil_dashboard_widget']);
        unset($normal['booking_facil_dashboard_widget']);
        $wp_meta_boxes['dashboard']['normal']['core'] = array_merge($ours, $normal);
    }

    if (isset($wp_meta_boxes['dashboard']['side']['core']['booking_facil_rates_health_widget'])) {
        $side = $wp_meta_boxes['dashboard']['side']['core'];
        $ours_side = array('booking_facil_rates_health_widget' => $side['booking_facil_rates_health_widget']);
        unset($side['booking_facil_rates_health_widget']);
        $wp_meta_boxes['dashboard']['side']['core'] = array_merge($ours_side, $side);
    }

    if (isset($wp_meta_boxes['dashboard']['column3']['core']['booking_facil_radar_widget'])) {
        $col3 = $wp_meta_boxes['dashboard']['column3']['core'];
        $ours_col3 = array('booking_facil_radar_widget' => $col3['booking_facil_radar_widget']);
        unset($col3['booking_facil_radar_widget']);
        $wp_meta_boxes['dashboard']['column3']['core'] = array_merge($ours_col3, $col3);
    }

    if (isset($wp_meta_boxes['dashboard']['column4']['core']['booking_facil_events_widget'])) {
        $col4 = $wp_meta_boxes['dashboard']['column4']['core'];
        $ours_col4 = array('booking_facil_events_widget' => $col4['booking_facil_events_widget']);
        unset($col4['booking_facil_events_widget']);
        $wp_meta_boxes['dashboard']['column4']['core'] = array_merge($ours_col4, $col4);
    }
}
add_action('wp_dashboard_setup', 'booking_facil_register_dashboard_widget');

/**
 * Encolar la hoja de estilos del widget solo en el Escritorio.
 */
function booking_facil_dashboard_widget_assets($hook)
{
    if ('index.php' !== $hook || !current_user_can('manage_options')) {
        return;
    }
    wp_enqueue_style(
        'booking-facil-dashboard-widget-style',
        BOOKING_FACIL_URL . 'assets/css/admin/admin-dashboard-widget.css',
        array(),
        BOOKING_FACIL_VERSION
    );
}
add_action('admin_enqueue_scripts', 'booking_facil_dashboard_widget_assets');

/**
 * Forzar actualización manual de los datos de los widgets (enlace "Actualizar").
 */
function booking_facil_dashboard_widget_maybe_refresh()
{
    if (!isset($_GET['bf_widget_refresh']) || !current_user_can('manage_options')) {
        return;
    }
    check_admin_referer('booking_facil_widget_refresh');
    delete_transient(BOOKING_FACIL_WIDGET_OVERVIEW_TRANSIENT);
    delete_transient(BOOKING_FACIL_WIDGET_NEWS_TRANSIENT);
    delete_transient(BOOKING_FACIL_WIDGET_RATES_HEALTH_TRANSIENT);
    delete_transient(BOOKING_FACIL_WIDGET_RADAR_TRANSIENT);
    delete_transient(BOOKING_FACIL_WIDGET_CAMPING_TRANSIENT);
    delete_transient(BOOKING_FACIL_WIDGET_EVENTS_TRANSIENT);
    booking_facil_log('[Booking Fácil Widget] Caché de los widgets del Escritorio limpiada manualmente.');
    wp_safe_redirect(admin_url('index.php'));
    exit;
}
add_action('load-index.php', 'booking_facil_dashboard_widget_maybe_refresh');

/**
 * Petición GET autenticada al backend SaaS desde el servidor (nunca expone credenciales al navegador).
 *
 * @param string $endpoint Ruta relativa del backend.
 * @param array  $query    Parámetros de consulta.
 * @param bool   $auth     Si debe enviar las cabeceras del propietario.
 * @return array|null Respuesta decodificada o null si falló.
 */
function booking_facil_widget_remote_get($endpoint, $query = array(), $auth = true)
{
    $headers = array(
        'Content-Type'  => 'application/json',
        'X-WP-Site-URL' => site_url(),
    );

    if ($auth) {
        $api_key = booking_facil_get_api_key();
        if (empty($api_key)) {
            return null;
        }
        $headers['X-Owner-Api-Key'] = $api_key;
        $headers['X-Owner-Email']   = booking_facil_get_email();
    }

    $url = add_query_arg(array_map('rawurlencode', $query), booking_facil_get_api_url() . '/' . ltrim($endpoint, '/'));

    $response = wp_remote_get($url, array(
        'headers' => $headers,
        'timeout' => 6,
    ));

    if (is_wp_error($response)) {
        booking_facil_log('[Booking Fácil Widget] Error de conexión en ' . $endpoint . ': ' . $response->get_error_message());
        return null;
    }

    $code = wp_remote_retrieve_response_code($response);
    $data = json_decode(wp_remote_retrieve_body($response), true);

    if ($code < 200 || $code >= 300 || !is_array($data)) {
        booking_facil_log('[Booking Fácil Widget] Respuesta inválida en ' . $endpoint . ' (HTTP ' . $code . ')');
        return null;
    }

    return $data;
}

/**
 * Obtener los KPIs de la operativa del día (caché 5 minutos).
 */
function booking_facil_widget_get_overview()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_OVERVIEW_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('frontdesk/daily-overview', array('date' => wp_date('Y-m-d')));

    if (empty($data['success'])) {
        // Cachear el fallo poco tiempo para no reintentar en cada recarga.
        set_transient(BOOKING_FACIL_WIDGET_OVERVIEW_TRANSIENT, array('success' => false), MINUTE_IN_SECONDS);
        return array('success' => false);
    }

    // Guardar solo lo necesario para el widget.
    $unassigned = isset($data['unassigned']) && is_array($data['unassigned']) ? $data['unassigned'] : array();
    $urgent     = array_values(array_filter($unassigned, function ($b) {
        return !empty($b['is_urgent']);
    }));

    $result = array(
        'success'      => true,
        'kpis'         => isset($data['kpis']) ? $data['kpis'] : array(),
        'urgent_count' => count($urgent),
        'next_unassigned' => array_slice(array_map(function ($b) {
            return array(
                'guest_name'         => isset($b['guest_name']) ? $b['guest_name'] : '',
                'unit_name'          => isset($b['unit_name']) ? $b['unit_name'] : '',
                'checkin'            => isset($b['checkin']) ? $b['checkin'] : '',
                'days_until_checkin' => isset($b['days_until_checkin']) ? (int) $b['days_until_checkin'] : 0,
                'is_urgent'          => !empty($b['is_urgent']),
            );
        }, $unassigned), 0, 3),
    );

    set_transient(BOOKING_FACIL_WIDGET_OVERVIEW_TRANSIENT, $result, 5 * MINUTE_IN_SECONDS);
    return $result;
}

/**
 * Obtener las novedades de la plataforma (caché 1 hora).
 */
function booking_facil_widget_get_news()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_NEWS_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('announcements', array('limit' => '4'), false);
    $news = (!empty($data['announcements']) && is_array($data['announcements'])) ? $data['announcements'] : array();

    set_transient(BOOKING_FACIL_WIDGET_NEWS_TRANSIENT, $news, $news ? HOUR_IN_SECONDS : 15 * MINUTE_IN_SECONDS);
    return $news;
}

/**
 * Obtener resumen de Camping y Parcelas para el Escritorio (caché 5 minutos).
 */
function booking_facil_widget_get_camping_overview()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_CAMPING_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('camping/overview', array(), true);
    $overview = (!empty($data['overview']) && is_array($data['overview'])) ? $data['overview'] : array();

    set_transient(BOOKING_FACIL_WIDGET_CAMPING_TRANSIENT, $overview, 5 * MINUTE_IN_SECONDS);
    return $overview;
}

/**
 * Resolver enlaces de avisos: "wp-admin:slug" → página del admin; URL absoluta → tal cual.
 */
function booking_facil_widget_resolve_link($link)
{
    if (empty($link)) {
        return '';
    }
    if (0 === strpos($link, 'wp-admin:')) {
        $slug = sanitize_key(substr($link, 9));
        return admin_url('admin.php?page=' . $slug);
    }
    return esc_url_raw($link);
}

/**
 * Texto relativo para la fecha de ingreso de una reserva sin asignar.
 */
function booking_facil_widget_checkin_label($days)
{
    if ($days < 0) {
        return esc_html__('Ingreso vencido', 'bookingfacil-reservas');
    }
    if (0 === $days) {
        return esc_html__('Ingresa hoy', 'bookingfacil-reservas');
    }
    if (1 === $days) {
        return esc_html__('Ingresa mañana', 'bookingfacil-reservas');
    }
    /* translators: %d: cantidad de días hasta el check-in */
    return sprintf(esc_html__('Ingresa en %d días', 'bookingfacil-reservas'), (int) $days);
}

/**
 * Renderizar el contenido del widget.
 */
function booking_facil_render_dashboard_widget()
{
    $api_key  = booking_facil_get_api_key();
    $api_data = !empty($api_key) ? booking_facil_check_api_status($api_key) : array('status' => 'inactive');
    $status   = isset($api_data['status']) ? $api_data['status'] : 'inactive';

    $frontdesk_url = admin_url('admin.php?page=bookingfacil-reservas');
    $refresh_url   = wp_nonce_url(admin_url('index.php?bf_widget_refresh=1'), 'booking_facil_widget_refresh');
    ?>
    <div class="bf-dw">
        <div class="bf-dw-header">
            <span class="bf-dw-logo dashicons dashicons-calendar-alt" aria-hidden="true"></span>
            <div class="bf-dw-header-text">
                <strong class="bf-dw-brand">Booking Fácil</strong>
                <span class="bf-dw-version">
                    <?php
                    /* translators: %s: versión del plugin */
                    printf(esc_html__('v%s', 'bookingfacil-reservas'), esc_html(BOOKING_FACIL_VERSION));
                    ?>
                </span>
            </div>
            <a class="button button-primary bf-dw-cta" href="<?php echo esc_url($frontdesk_url); ?>">
                🛎️ <?php esc_html_e('Operativa del Día', 'bookingfacil-reservas'); ?>
            </a>
        </div>

        <?php
        // ---------- 1. Alertas de cuenta ----------
        if (empty($api_key)) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--warning">
                <span class="dashicons dashicons-warning" aria-hidden="true"></span>
                <div>
                    <strong><?php esc_html_e('El plugin todavía no está activado.', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=booking-license')); ?>"><?php esc_html_e('Activar licencia', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        elseif ('paused' === $status) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--warning">
                <span class="dashicons dashicons-controls-pause" aria-hidden="true"></span>
                <div>
                    <strong><?php esc_html_e('Tu suscripción está pausada: no se reciben reservas nuevas.', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=booking-license')); ?>"><?php esc_html_e('Revisar licencia', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        elseif (in_array($status, array('inactive', 'invalid'), true)) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--danger">
                <span class="dashicons dashicons-dismiss" aria-hidden="true"></span>
                <div>
                    <strong><?php esc_html_e('Tu licencia está inactiva o es inválida.', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=booking-license')); ?>"><?php esc_html_e('Solucionar ahora', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        elseif ('error' === $status) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--info">
                <span class="dashicons dashicons-cloud" aria-hidden="true"></span>
                <div>
                    <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
                    <a href="<?php echo esc_url($refresh_url); ?>"><?php esc_html_e('Reintentar ahora', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        endif;

        // ---------- 2. Operativa del día ----------
        if (!empty($api_key) && in_array($status, array('active', 'paused'), true)) :
            $overview = booking_facil_widget_get_overview();
            if (!empty($overview['success'])) :
                $kpis       = $overview['kpis'];
                $unassigned = isset($kpis['unassigned_count']) ? (int) $kpis['unassigned_count'] : 0;
                $checkins   = isset($kpis['checkins_count']) ? (int) $kpis['checkins_count'] : 0;
                $checkouts  = isset($kpis['checkouts_count']) ? (int) $kpis['checkouts_count'] : 0;
                $staying    = isset($kpis['staying_count']) ? (int) $kpis['staying_count'] : 0;
                $dirty      = isset($kpis['housekeeping']['dirty']) ? (int) $kpis['housekeeping']['dirty'] : 0;
                $to_collect = isset($kpis['pending_to_collect']) ? (float) $kpis['pending_to_collect'] : 0;
                ?>
                <?php if ($unassigned > 0) : ?>
                    <div class="bf-dw-alert <?php echo $overview['urgent_count'] > 0 ? 'bf-dw-alert--danger bf-dw-alert--pulse' : 'bf-dw-alert--warning'; ?>">
                        <span class="dashicons dashicons-bell" aria-hidden="true"></span>
                        <div class="bf-dw-alert-body">
                            <strong>
                                <?php
                                /* translators: %d: cantidad de reservas sin unidad asignada */
                                printf(esc_html(_n('Tenés %d reserva sin unidad asignada', 'Tenés %d reservas sin unidad asignada', $unassigned, 'bookingfacil-reservas')), (int) $unassigned);
                                ?>
                            </strong>
                            <ul class="bf-dw-unassigned">
                                <?php foreach ($overview['next_unassigned'] as $item) : ?>
                                    <li>
                                        <span class="bf-dw-guest"><?php echo esc_html($item['guest_name']); ?></span>
                                        <span class="bf-dw-muted">· <?php echo esc_html($item['unit_name']); ?></span>
                                        <span class="bf-dw-chip <?php echo $item['is_urgent'] ? 'bf-dw-chip--urgent' : ''; ?>"><?php echo booking_facil_widget_checkin_label($item['days_until_checkin']); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escapado en la función. ?></span>
                                    </li>
                                <?php endforeach; ?>
                            </ul>
                            <a href="<?php echo esc_url($frontdesk_url); ?>"><?php esc_html_e('Asignar ahora', 'bookingfacil-reservas'); ?> →</a>
                        </div>
                    </div>
                <?php endif; ?>

                <h3 class="bf-dw-section-title">
                    <?php
                    /* translators: %s: fecha de hoy */
                    printf(esc_html__('Hoy, %s', 'bookingfacil-reservas'), esc_html(wp_date('j \d\e F')));
                    ?>
                </h3>
                <div class="bf-dw-kpis">
                    <a class="bf-dw-kpi bf-dw-kpi--in" href="<?php echo esc_url($frontdesk_url); ?>">
                        <span class="bf-dw-kpi-value"><?php echo esc_html(number_format_i18n($checkins)); ?></span>
                        <span class="bf-dw-kpi-label"><?php esc_html_e('Llegadas', 'bookingfacil-reservas'); ?></span>
                    </a>
                    <a class="bf-dw-kpi bf-dw-kpi--out" href="<?php echo esc_url($frontdesk_url); ?>">
                        <span class="bf-dw-kpi-value"><?php echo esc_html(number_format_i18n($checkouts)); ?></span>
                        <span class="bf-dw-kpi-label"><?php esc_html_e('Salidas', 'bookingfacil-reservas'); ?></span>
                    </a>
                    <a class="bf-dw-kpi bf-dw-kpi--stay" href="<?php echo esc_url($frontdesk_url); ?>">
                        <span class="bf-dw-kpi-value"><?php echo esc_html(number_format_i18n($staying)); ?></span>
                        <span class="bf-dw-kpi-label"><?php esc_html_e('En estadía', 'bookingfacil-reservas'); ?></span>
                    </a>
                    <a class="bf-dw-kpi bf-dw-kpi--hk" href="<?php echo esc_url(admin_url('admin.php?page=booking-housekeeping')); ?>">
                        <span class="bf-dw-kpi-value"><?php echo esc_html(number_format_i18n($dirty)); ?></span>
                        <span class="bf-dw-kpi-label"><?php esc_html_e('Por limpiar', 'bookingfacil-reservas'); ?></span>
                    </a>
                </div>
                <?php if ($to_collect > 0) : ?>
                    <p class="bf-dw-collect">
                        💵
                        <?php
                        /* translators: %s: monto pendiente de cobro */
                        printf(esc_html__('Saldo a cobrar en las llegadas de hoy: %s', 'bookingfacil-reservas'), '<strong>$' . esc_html(number_format_i18n($to_collect, 0)) . '</strong>');
                        ?>
                    </p>
                <?php endif; ?>
                <?php
            else :
                ?>
                <div class="bf-dw-alert bf-dw-alert--info">
                    <span class="dashicons dashicons-cloud" aria-hidden="true"></span>
                    <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
                </div>
                <?php
            endif;
        endif;

        // ---------- 2b. Módulo Camping y Parcelas ----------
        $camping_overview = booking_facil_widget_get_camping_overview();
        if (!empty($camping_overview) && isset($camping_overview['activeCount'])) :
            $camp_active   = (int) $camping_overview['activeCount'];
            $camp_debt     = (int) $camping_overview['debtCount'];
            $camp_debt_amt = (float) $camping_overview['totalBalanceDue'];
            $camp_today    = (float) $camping_overview['todayCollected'];
            $camping_url   = admin_url('admin.php?page=booking-camping');
            ?>
            <div class="bf-dw-camping-card" style="margin: 16px 0; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <strong style="color: #0f172a; font-size: 13px;">⛺ <?php esc_html_e('Camping y Parcelas', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url($camping_url); ?>" style="font-size: 12px; font-weight: 600; text-decoration: none;">
                        <?php esc_html_e('Ver planilla', 'bookingfacil-reservas'); ?> →
                    </a>
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 10px;">
                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                        <span style="font-size: 16px; font-weight: 800; color: #0284c7; display: block;"><?php echo esc_html($camp_active); ?></span>
                        <span style="font-size: 10px; font-weight: 600; color: #64748b; text-transform: uppercase;"><?php esc_html_e('Activas', 'bookingfacil-reservas'); ?></span>
                    </div>
                    <?php if ($camp_debt > 0) : ?>
                        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 10px; text-align: center;">
                            <span style="font-size: 16px; font-weight: 800; color: #dc2626; display: block;">⚠️ <?php echo esc_html($camp_debt); ?></span>
                            <span style="font-size: 10px; font-weight: 600; color: #b91c1c; text-transform: uppercase;"><?php esc_html_e('Deudores', 'bookingfacil-reservas'); ?></span>
                        </div>
                    <?php endif; ?>
                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                        <span style="font-size: 16px; font-weight: 800; color: #16a34a; display: block;">$<?php echo esc_html(number_format_i18n($camp_today, 0)); ?></span>
                        <span style="font-size: 10px; font-weight: 600; color: #64748b; text-transform: uppercase;"><?php esc_html_e('Cobrado hoy', 'bookingfacil-reservas'); ?></span>
                    </div>
                    <?php if ($camp_debt_amt > 0) : ?>
                        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                            <span style="font-size: 16px; font-weight: 800; color: #d97706; display: block;">$<?php echo esc_html(number_format_i18n($camp_debt_amt, 0)); ?></span>
                            <span style="font-size: 10px; font-weight: 600; color: #64748b; text-transform: uppercase;"><?php esc_html_e('Por cobrar', 'bookingfacil-reservas'); ?></span>
                        </div>
                    <?php endif; ?>
                </div>
            </div>
        <?php
        endif;

        // ---------- 3. Novedades ----------
        $news = booking_facil_widget_get_news();
        if (!empty($news)) :
            $type_labels = array(
                'new'     => __('NUEVO', 'bookingfacil-reservas'),
                'tip'     => __('CONSEJO', 'bookingfacil-reservas'),
                'warning' => __('IMPORTANTE', 'bookingfacil-reservas'),
                'info'    => __('INFO', 'bookingfacil-reservas'),
            );
            ?>
            <h3 class="bf-dw-section-title"><?php esc_html_e('Novedades y avisos', 'bookingfacil-reservas'); ?></h3>
            <ul class="bf-dw-news">
                <?php foreach ($news as $item) :
                    $type  = isset($item['type'], $type_labels[$item['type']]) ? $item['type'] : 'info';
                    $link  = booking_facil_widget_resolve_link(isset($item['link']) ? $item['link'] : '');
                    $title = isset($item['title']) ? $item['title'] : '';
                    ?>
                    <li class="bf-dw-news-item">
                        <div class="bf-dw-news-head">
                            <span class="bf-dw-badge bf-dw-badge--<?php echo esc_attr($type); ?>"><?php echo esc_html($type_labels[$type]); ?></span>
                            <?php if ($link) : ?>
                                <a class="bf-dw-news-title" href="<?php echo esc_url($link); ?>"><?php echo esc_html($title); ?></a>
                            <?php else : ?>
                                <span class="bf-dw-news-title"><?php echo esc_html($title); ?></span>
                            <?php endif; ?>
                        </div>
                        <?php if (!empty($item['description'])) : ?>
                            <p class="bf-dw-news-desc"><?php echo esc_html($item['description']); ?></p>
                        <?php endif; ?>
                    </li>
                <?php endforeach; ?>
            </ul>
            <?php
        endif;
        ?>

        <div class="bf-dw-footer">
            <a href="<?php echo esc_url(admin_url('admin.php?page=booking-reservations')); ?>"><?php esc_html_e('Reservas', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url(admin_url('admin.php?page=booking-support')); ?>"><?php esc_html_e('Soporte', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url($refresh_url); ?>"><span class="dashicons dashicons-update" aria-hidden="true"></span><?php esc_html_e('Actualizar', 'bookingfacil-reservas'); ?></a>
        </div>
    </div>
    <?php
}

/**
 * Obtener el diagnóstico de salud de tarifas (caché 5 minutos).
 */
function booking_facil_widget_get_rates_health()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_RATES_HEALTH_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('frontdesk/rates-health', array('date' => wp_date('Y-m-d')));

    if (empty($data['success'])) {
        set_transient(BOOKING_FACIL_WIDGET_RATES_HEALTH_TRANSIENT, array('success' => false), MINUTE_IN_SECONDS);
        return array('success' => false);
    }

    set_transient(BOOKING_FACIL_WIDGET_RATES_HEALTH_TRANSIENT, $data, 5 * MINUTE_IN_SECONDS);
    return $data;
}

/**
 * Formatear fecha legible YYYY-MM-DD a DD/MM/AAAA.
 */
function booking_facil_format_health_date($date_str)
{
    if (empty($date_str)) {
        return '';
    }
    $parts = explode('-', $date_str);
    if (count($parts) === 3) {
        return $parts[2] . '/' . $parts[1] . '/' . $parts[0];
    }
    return $date_str;
}

/**
 * Renderizar el contenido del widget de Salud de Tarifas y Cobertura.
 */
function booking_facil_render_rates_health_widget()
{
    $api_key  = booking_facil_get_api_key();
    $api_data = !empty($api_key) ? booking_facil_check_api_status($api_key) : array('status' => 'inactive');
    $status   = isset($api_data['status']) ? $api_data['status'] : 'inactive';

    $rates_url   = admin_url('admin.php?page=booking-rates');
    $refresh_url = wp_nonce_url(admin_url('index.php?bf_widget_refresh=1'), 'booking_facil_widget_refresh');
    ?>
    <div class="bf-dw bf-rh">
        <div class="bf-dw-header bf-rh-header">
            <span class="bf-rh-logo dashicons dashicons-tag" aria-hidden="true"></span>
            <div class="bf-dw-header-text">
                <strong class="bf-dw-brand"><?php esc_html_e('Salud de Tarifas', 'bookingfacil-reservas'); ?></strong>
                <span class="bf-dw-version"><?php esc_html_e('Auditor de Venta Online', 'bookingfacil-reservas'); ?></span>
            </div>
            <a class="button button-primary bf-dw-cta" href="<?php echo esc_url($rates_url); ?>">
                📅 <?php esc_html_e('Gestionar Tarifas', 'bookingfacil-reservas'); ?>
            </a>
        </div>

        <?php
        if (empty($api_key)) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--warning">
                <span class="dashicons dashicons-warning" aria-hidden="true"></span>
                <div>
                    <strong><?php esc_html_e('El plugin todavía no está activado.', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=booking-license')); ?>"><?php esc_html_e('Activar licencia', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
            return;
        endif;

        $health_data = booking_facil_widget_get_rates_health();

        if (empty($health_data['success'])) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--info">
                <span class="dashicons dashicons-cloud" aria-hidden="true"></span>
                <div>
                    <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
                    <a href="<?php echo esc_url($refresh_url); ?>"><?php esc_html_e('Reintentar ahora', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        else :
            $kpis            = isset($health_data['kpis']) ? $health_data['kpis'] : array();
            $units           = isset($health_data['units']) && is_array($health_data['units']) ? $health_data['units'] : array();
            $coverage        = isset($kpis['coveragePercent']) ? (int) $kpis['coveragePercent'] : 0;
            $total_units     = isset($kpis['totalUnits']) ? (int) $kpis['totalUnits'] : 0;
            $active_today    = isset($kpis['activeForSaleToday']) ? (int) $kpis['activeForSaleToday'] : 0;
            $no_rate_today   = isset($kpis['noRateTodayCount']) ? (int) $kpis['noRateTodayCount'] : max(0, $total_units - $active_today);
            $critical_count  = isset($kpis['criticalCount']) ? (int) $kpis['criticalCount'] : 0;
            $expiring_soon   = isset($kpis['expiringSoonCount']) ? (int) $kpis['expiringSoonCount'] : 0;
            if (!isset($kpis['expiringSoonCount']) && $no_rate_today === 0 && $critical_count > 0) {
                $expiring_soon = $critical_count;
            }
            $warning_count   = isset($kpis['warningCount']) ? (int) $kpis['warningCount'] : 0;
            $healthy_count   = isset($kpis['healthyCount']) ? (int) $kpis['healthyCount'] : 0;
            $next_expiring   = isset($kpis['nextExpiring']) ? $kpis['nextExpiring'] : null;

            $bar_class = 'bf-rh-progress-bar-fill--high';
            if ($coverage < 50) {
                $bar_class = 'bf-rh-progress-bar-fill--low';
            } elseif ($coverage < 100) {
                $bar_class = 'bf-rh-progress-bar-fill--medium';
            }
            ?>

            <!-- Barra de Cobertura Comercial -->
            <div class="bf-rh-progress-wrapper">
                <div class="bf-rh-progress-header">
                    <span class="bf-rh-progress-title"><?php esc_html_e('Cobertura para Reservas Online Hoy', 'bookingfacil-reservas'); ?></span>
                    <span class="bf-rh-progress-percentage"><?php echo esc_html($coverage); ?>%</span>
                </div>
                <div class="bf-rh-progress-bar-bg">
                    <div class="bf-rh-progress-bar-fill <?php echo esc_attr($bar_class); ?>" style="width: <?php echo esc_attr($coverage); ?>%;"></div>
                </div>
            </div>

            <!-- KPIs de Resumen -->
            <div class="bf-rh-kpis">
                <div class="bf-rh-kpi-card">
                    <div class="bf-rh-kpi-value <?php echo ($total_units > 0 && $active_today === $total_units) ? 'bf-rh-kpi-value--success' : 'bf-rh-kpi-value--danger'; ?>">
                        <?php echo esc_html($active_today . '/' . $total_units); ?>
                    </div>
                    <div class="bf-rh-kpi-label"><?php esc_html_e('A la Venta Hoy', 'bookingfacil-reservas'); ?></div>
                </div>
                <div class="bf-rh-kpi-card">
                    <div class="bf-rh-kpi-value bf-rh-kpi-value--success">
                        <?php echo esc_html($healthy_count); ?>
                    </div>
                    <div class="bf-rh-kpi-label"><?php esc_html_e('Óptimas (+30d)', 'bookingfacil-reservas'); ?></div>
                </div>
                <div class="bf-rh-kpi-card">
                    <div class="bf-rh-kpi-value <?php echo ($critical_count + $warning_count) > 0 ? 'bf-rh-kpi-value--warning' : ''; ?>">
                        <?php echo esc_html($critical_count + $warning_count); ?>
                    </div>
                    <div class="bf-rh-kpi-label"><?php esc_html_e('Por Revisar', 'bookingfacil-reservas'); ?></div>
                </div>
            </div>

            <!-- Alerta contextual destacada -->
            <?php if ($no_rate_today > 0) : ?>
                <div class="bf-rh-alert bf-rh-alert--danger">
                    <span class="dashicons dashicons-warning" aria-hidden="true"></span>
                    <div>
                        <strong><?php printf(esc_html__('¡Atención! Tenés %d unidad(es) sin tarifa para hoy.', 'bookingfacil-reservas'), $no_rate_today); ?></strong>
                        <br />
                        <?php esc_html_e('Los pasajeros no pueden reservar estas unidades en el motor online hasta que cargues precios.', 'bookingfacil-reservas'); ?>
                    </div>
                </div>
            <?php elseif ($expiring_soon > 0) : ?>
                <div class="bf-rh-alert bf-rh-alert--warning">
                    <span class="dashicons dashicons-clock" aria-hidden="true"></span>
                    <div>
                        <strong><?php printf(esc_html__('¡Atención! Tenés %d unidad(es) con tarifa próxima a vencer (en menos de 15 días).', 'bookingfacil-reservas'), $expiring_soon); ?></strong>
                        <br />
                        <?php esc_html_e('Están a la venta hoy, pero es urgente extender las fechas para no pausar las reservas online a futuro.', 'bookingfacil-reservas'); ?>
                    </div>
                </div>
            <?php elseif ($warning_count > 0) : ?>
                <div class="bf-rh-alert bf-rh-alert--warning">
                    <span class="dashicons dashicons-clock" aria-hidden="true"></span>
                    <div>
                        <strong><?php printf(esc_html__('Tenés %d unidad(es) con vencimiento próximo o huecos de tarifa.', 'bookingfacil-reservas'), $warning_count); ?></strong>
                        <br />
                        <?php esc_html_e('Recomendamos extender los períodos de tarifas para no perder ventas a futuro.', 'bookingfacil-reservas'); ?>
                    </div>
                </div>
            <?php else : ?>
                <div class="bf-rh-alert bf-rh-alert--success">
                    <span class="dashicons dashicons-yes-alt" aria-hidden="true"></span>
                    <div>
                        <strong><?php esc_html_e('¡Excelente! Todas las unidades tienen cobertura óptima (+30 días).', 'bookingfacil-reservas'); ?></strong>
                        <br />
                        <?php
                        if ($next_expiring && !empty($next_expiring['date'])) {
                            printf(
                                esc_html__('Próximo vencimiento: %s el %s (quedan %d días).', 'bookingfacil-reservas'),
                                esc_html($next_expiring['unitName']),
                                esc_html(booking_facil_format_health_date($next_expiring['date'])),
                                (int) $next_expiring['daysLeft']
                            );
                        }
                        ?>
                    </div>
                </div>
            <?php endif; ?>

            <!-- Lista de Unidades y su Semáforo -->
            <?php if (!empty($units)) : ?>
                <div class="bf-rh-units-section">
                    <div class="bf-rh-section-title"><?php esc_html_e('Estado por Unidad Habitacional', 'bookingfacil-reservas'); ?></div>
                    <ul class="bf-rh-unit-list">
                        <?php foreach ($units as $u) :
                            $item_status = isset($u['status']) ? $u['status'] : 'critical';
                            $status_label = isset($u['statusLabel']) ? $u['statusLabel'] : esc_html__('Sin Tarifa', 'bookingfacil-reservas');
                            $badge_class = isset($u['badgeClass']) ? $u['badgeClass'] : 'bf-rh-badge--danger';
                            $unit_id = isset($u['id']) ? (int) $u['id'] : 0;
                            $unit_rates_url = admin_url('admin.php?page=booking-rates&unit_id=' . $unit_id);
                            ?>
                            <li class="bf-rh-unit-item bf-rh-unit-item--<?php echo esc_attr($item_status); ?>">
                                <div class="bf-rh-unit-main">
                                    <div class="bf-rh-unit-header">
                                        <strong class="bf-rh-unit-name"><?php echo esc_html($u['name']); ?></strong>
                                        <span class="bf-rh-badge <?php echo esc_attr($badge_class); ?>"><?php echo esc_html($status_label); ?></span>
                                    </div>
                                    <?php
                                    $unit_msg = isset($u['message']) ? $u['message'] : '';
                                    $unit_msg = preg_replace('/\b(\d{4})-(\d{2})-(\d{2})\b/', '$3/$2/$1', $unit_msg);
                                    ?>
                                    <p class="bf-rh-unit-msg"><?php echo esc_html($unit_msg); ?></p>
                                </div>
                                <a href="<?php echo esc_url($unit_rates_url); ?>" class="button button-small bf-rh-action-btn">
                                    <?php esc_html_e('Tarifas', 'bookingfacil-reservas'); ?> &rarr;
                                </a>
                            </li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>

        <?php endif; ?>

        <div class="bf-dw-footer">
            <a href="<?php echo esc_url($rates_url); ?>"><?php esc_html_e('Calendario de Tarifas', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url(admin_url('admin.php?page=booking-units')); ?>"><?php esc_html_e('Unidades', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url($refresh_url); ?>"><span class="dashicons dashicons-update" aria-hidden="true"></span><?php esc_html_e('Actualizar', 'bookingfacil-reservas'); ?></a>
        </div>
    </div>
    <?php
}

/**
 * Obtener el radar semanal y cobranzas (caché 5 minutos).
 */
function booking_facil_widget_get_radar()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_RADAR_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('frontdesk/weekly-radar', array('date' => wp_date('Y-m-d')));

    if (empty($data['success'])) {
        set_transient(BOOKING_FACIL_WIDGET_RADAR_TRANSIENT, array('success' => false), MINUTE_IN_SECONDS);
        return array('success' => false);
    }

    set_transient(BOOKING_FACIL_WIDGET_RADAR_TRANSIENT, $data, 5 * MINUTE_IN_SECONDS);
    return $data;
}

/**
 * Renderizar el contenido del widget de Radar Semanal y Cobranzas.
 */
function booking_facil_render_radar_widget()
{
    $api_key  = booking_facil_get_api_key();
    $api_data = !empty($api_key) ? booking_facil_check_api_status($api_key) : array('status' => 'inactive');
    $status   = isset($api_data['status']) ? $api_data['status'] : 'inactive';

    $reservations_url = admin_url('admin.php?page=booking-reservations');
    $refresh_url      = wp_nonce_url(admin_url('index.php?bf_widget_refresh=1'), 'booking_facil_widget_refresh');
    ?>
    <div class="bf-dw bf-wr">
        <div class="bf-dw-header bf-wr-header">
            <span class="bf-wr-logo dashicons dashicons-chart-area" aria-hidden="true"></span>
            <div class="bf-dw-header-text">
                <strong class="bf-dw-brand"><?php esc_html_e('Radar Semanal', 'bookingfacil-reservas'); ?></strong>
                <span class="bf-dw-version"><?php esc_html_e('Próximos 7 Días y Cobranzas', 'bookingfacil-reservas'); ?></span>
            </div>
            <a class="button button-primary bf-dw-cta" href="<?php echo esc_url($reservations_url); ?>">
                📋 <?php esc_html_e('Ver Reservas', 'bookingfacil-reservas'); ?>
            </a>
        </div>

        <?php
        if (empty($api_key)) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--warning">
                <span class="dashicons dashicons-warning" aria-hidden="true"></span>
                <div>
                    <strong><?php esc_html_e('El plugin todavía no está activado.', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=booking-license')); ?>"><?php esc_html_e('Activar licencia', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
            return;
        endif;

        $radar_data = booking_facil_widget_get_radar();

        if (empty($radar_data['success'])) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--info">
                <span class="dashicons dashicons-cloud" aria-hidden="true"></span>
                <div>
                    <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
                    <a href="<?php echo esc_url($refresh_url); ?>"><?php esc_html_e('Reintentar ahora', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        else :
            $kpis             = isset($radar_data['kpis']) ? $radar_data['kpis'] : array();
            $days_strip       = isset($radar_data['daysStrip']) && is_array($radar_data['daysStrip']) ? $radar_data['daysStrip'] : array();
            $bookings         = isset($radar_data['bookings']) && is_array($radar_data['bookings']) ? $radar_data['bookings'] : array();
            $total_count      = isset($radar_data['totalCount']) ? (int) $radar_data['totalCount'] : count($bookings);
            $has_more         = !empty($radar_data['hasMore']);
            $remaining_count  = isset($radar_data['remainingCount']) ? (int) $radar_data['remainingCount'] : 0;

            $total_bookings   = isset($kpis['totalBookings']) ? (int) $kpis['totalBookings'] : 0;
            $total_balance    = isset($kpis['totalBalanceToCollect']) ? (float) $kpis['totalBalanceToCollect'] : 0;
            $fully_paid_count = isset($kpis['totalFullyPaid']) ? (int) $kpis['totalFullyPaid'] : 0;
            ?>

            <!-- Strip Horizontal de los 7 Días -->
            <div class="bf-wr-strip-wrapper">
                <div class="bf-wr-strip-title"><?php esc_html_e('Llegadas por Día (Próxima Semana)', 'bookingfacil-reservas'); ?></div>
                <div class="bf-wr-strip">
                    <?php foreach ($days_strip as $day) :
                        $is_today = !empty($day['isToday']);
                        $chk_count = isset($day['checkinsCount']) ? (int) $day['checkinsCount'] : 0;
                        ?>
                        <div class="bf-wr-day-col <?php echo $is_today ? 'bf-wr-day-col--today' : ''; ?>">
                            <span class="bf-wr-day-name"><?php echo esc_html($day['dayName']); ?></span>
                            <span class="bf-wr-day-num"><?php echo esc_html($day['dayNumber']); ?></span>
                            <?php if ($chk_count > 0) : ?>
                                <span class="bf-wr-day-badge bf-wr-day-badge--active"><?php echo esc_html($chk_count); ?></span>
                            <?php else : ?>
                                <span class="bf-wr-day-badge bf-wr-day-badge--zero">&middot;</span>
                            <?php endif; ?>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>

            <!-- KPIs de Resumen -->
            <div class="bf-wr-kpis">
                <div class="bf-wr-kpi-card">
                    <div class="bf-wr-kpi-value bf-wr-kpi-value--indigo">
                        <?php echo esc_html($total_bookings); ?>
                    </div>
                    <div class="bf-wr-kpi-label"><?php esc_html_e('Llegadas 7d', 'bookingfacil-reservas'); ?></div>
                </div>
                <div class="bf-wr-kpi-card">
                    <div class="bf-wr-kpi-value <?php echo $total_balance > 0 ? 'bf-wr-kpi-value--danger' : 'bf-wr-kpi-value--success'; ?>">
                        <?php echo esc_html('$' . number_format($total_balance, 0, ',', '.')); ?>
                    </div>
                    <div class="bf-wr-kpi-label"><?php esc_html_e('Saldo en Mostrador', 'bookingfacil-reservas'); ?></div>
                </div>
                <div class="bf-wr-kpi-card">
                    <div class="bf-wr-kpi-value bf-wr-kpi-value--success">
                        <?php echo esc_html($fully_paid_count . '/' . $total_bookings); ?>
                    </div>
                    <div class="bf-wr-kpi-label"><?php esc_html_e('100% Pagadas', 'bookingfacil-reservas'); ?></div>
                </div>
            </div>

            <!-- Alerta Financiera Dinámica -->
            <?php if ($total_balance > 0) : ?>
                <div class="bf-wr-alert bf-wr-alert--warning">
                    <span class="dashicons dashicons-money-alt" aria-hidden="true"></span>
                    <div>
                        <strong><?php printf(esc_html__('Cobranzas en mano: $%s pendientes.', 'bookingfacil-reservas'), esc_html(number_format($total_balance, 0, ',', '.'))); ?></strong>
                        <br />
                        <?php esc_html_e('Saldos que recepción debe cobrar a los pasajeros al momento del check-in.', 'bookingfacil-reservas'); ?>
                    </div>
                </div>
            <?php elseif ($total_bookings > 0) : ?>
                <div class="bf-wr-alert bf-wr-alert--success">
                    <span class="dashicons dashicons-yes-alt" aria-hidden="true"></span>
                    <div>
                        <strong><?php esc_html_e('¡Cobranzas al día!', 'bookingfacil-reservas'); ?></strong>
                        <br />
                        <?php esc_html_e('Todas las reservas programadas para los próximos 7 días ya están 100% pagadas.', 'bookingfacil-reservas'); ?>
                    </div>
                </div>
            <?php endif; ?>

            <!-- Lista de Próximas Reservas (Top 10) -->
            <div class="bf-wr-bookings-section">
                <div class="bf-wr-section-title">
                    <?php
                    if ($total_count > 0) {
                        printf(esc_html__('Próximos Ingresos (%d programados)', 'bookingfacil-reservas'), $total_count);
                    } else {
                        esc_html_e('Próximos Ingresos', 'bookingfacil-reservas');
                    }
                    ?>
                </div>

                <?php if (empty($bookings)) : ?>
                    <div class="bf-wr-empty-state">
                        <span class="dashicons dashicons-calendar-alt" aria-hidden="true"></span>
                        <p><strong><?php esc_html_e('Sin llegadas previstas en los próximos 7 días.', 'bookingfacil-reservas'); ?></strong></p>
                        <p class="description"><?php esc_html_e('Tu disponibilidad está libre para captar reservas directas de última hora.', 'bookingfacil-reservas'); ?></p>
                    </div>
                <?php else : ?>
                    <ul class="bf-wr-booking-list">
                        <?php foreach ($bookings as $b) :
                            $b_id       = (int) $b['id'];
                            $b_bal      = (float) $b['balance'];
                            $is_paid    = !empty($b['is_paid']);
                            $b_url      = admin_url('admin.php?page=booking-reservations&booking_id=' . $b_id);
                            $unit_txt   = $b['unit_name'];
                            if (!empty($b['assigned_unit_name'])) {
                                $unit_txt .= ' · ' . $b['assigned_unit_name'];
                            }
                            ?>
                            <li class="bf-wr-booking-item <?php echo $is_paid ? 'bf-wr-booking-item--paid' : 'bf-wr-booking-item--debt'; ?>">
                                <div class="bf-wr-booking-main">
                                    <div class="bf-wr-booking-top">
                                        <strong class="bf-wr-booking-guest"><?php echo esc_html($b['guest_name']); ?></strong>
                                        <span class="bf-wr-unit-tag"><?php echo esc_html($unit_txt); ?></span>
                                    </div>
                                    <div class="bf-wr-booking-sub">
                                        <span><?php echo esc_html($b['relative_label']); ?></span>
                                        <span aria-hidden="true">&bull;</span>
                                        <span><?php printf(esc_html__('%d noches', 'bookingfacil-reservas'), (int) $b['nights']); ?></span>
                                        <span aria-hidden="true">&bull;</span>
                                        <span><?php printf(esc_html__('%d pax', 'bookingfacil-reservas'), (int) ($b['adults'] + $b['children'])); ?></span>
                                    </div>
                                </div>
                                <div class="bf-wr-booking-side">
                                    <?php if ($is_paid) : ?>
                                        <span class="bf-wr-badge bf-wr-badge--paid">✅ <?php esc_html_e('Pagado', 'bookingfacil-reservas'); ?></span>
                                    <?php else : ?>
                                        <span class="bf-wr-badge bf-wr-badge--debt">💰 <?php printf(esc_html__('Debe $%s', 'bookingfacil-reservas'), esc_html(number_format($b_bal, 0, ',', '.'))); ?></span>
                                    <?php endif; ?>
                                    <a href="<?php echo esc_url($b_url); ?>" class="button button-small bf-wr-btn">
                                        <?php echo $is_paid ? esc_html__('Ver', 'bookingfacil-reservas') : esc_html__('Cobrar', 'bookingfacil-reservas'); ?> &rarr;
                                    </a>
                                </div>
                            </li>
                        <?php endforeach; ?>
                    </ul>

                    <?php if ($has_more) : ?>
                        <div class="bf-wr-more-box">
                            <span><?php printf(esc_html__('Mostrando las primeras 10 de %d reservas de la semana.', 'bookingfacil-reservas'), $total_count); ?></span>
                            <a href="<?php echo esc_url($reservations_url); ?>" class="button button-secondary button-small">
                                <?php printf(esc_html__('Ver todas las reservas (+%d)', 'bookingfacil-reservas'), $remaining_count); ?> &rarr;
                            </a>
                        </div>
                    <?php endif; ?>
                <?php endif; ?>
            </div>

        <?php endif; ?>

        <div class="bf-dw-footer">
            <a href="<?php echo esc_url($reservations_url); ?>"><?php esc_html_e('Todas las Reservas', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url(admin_url('admin.php?page=booking-passenger-book')); ?>"><?php esc_html_e('Libro Pasajeros', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url($refresh_url); ?>"><span class="dashicons dashicons-update" aria-hidden="true"></span><?php esc_html_e('Actualizar', 'bookingfacil-reservas'); ?></a>
        </div>
    </div>
    <?php
}

/**
 * Obtener el resumen de eventos y entradas (caché 5 minutos).
 */
function booking_facil_widget_get_events()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_EVENTS_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('events/dashboard');

    if (empty($data['success'])) {
        set_transient(BOOKING_FACIL_WIDGET_EVENTS_TRANSIENT, array('success' => false), MINUTE_IN_SECONDS);
        return array('success' => false);
    }

    set_transient(BOOKING_FACIL_WIDGET_EVENTS_TRANSIENT, $data, 5 * MINUTE_IN_SECONDS);
    return $data;
}

/**
 * Renderizar el contenido del widget de Eventos y Entradas.
 */
function booking_facil_render_events_widget()
{
    $api_key  = booking_facil_get_api_key();
    $api_data = !empty($api_key) ? booking_facil_check_api_status($api_key) : array('status' => 'inactive');
    $status   = isset($api_data['status']) ? $api_data['status'] : 'inactive';

    $events_url  = admin_url('admin.php?page=booking-events');
    $checkin_url = admin_url('admin.php?page=booking-checkin');
    $refresh_url = wp_nonce_url(admin_url('index.php?bf_widget_refresh=1'), 'booking_facil_widget_refresh');
    ?>
    <div class="bf-dw bf-ev">
        <div class="bf-dw-header bf-ev-header">
            <span class="bf-ev-logo dashicons dashicons-tickets-alt" aria-hidden="true"></span>
            <div class="bf-dw-header-text">
                <strong class="bf-dw-brand"><?php esc_html_e('Eventos y Entradas', 'bookingfacil-reservas'); ?></strong>
                <span class="bf-dw-version"><?php esc_html_e('Ventas y Check-in', 'bookingfacil-reservas'); ?></span>
            </div>
            <a class="button button-primary bf-dw-cta" href="<?php echo esc_url($checkin_url); ?>">
                🎫 <?php esc_html_e('Check-in', 'bookingfacil-reservas'); ?>
            </a>
        </div>

        <?php
        if ('error' === $status) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--info">
                <span class="dashicons dashicons-cloud" aria-hidden="true"></span>
                <div>
                    <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
                    <a href="<?php echo esc_url($refresh_url); ?>"><?php esc_html_e('Reintentar ahora', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        elseif ('inactive' === $status || empty($api_key)) :
            ?>
            <div class="bf-dw-alert bf-dw-alert--danger">
                <span class="dashicons dashicons-dismiss" aria-hidden="true"></span>
                <div>
                    <strong><?php esc_html_e('Tu licencia está inactiva o es inválida.', 'bookingfacil-reservas'); ?></strong>
                    <a href="<?php echo esc_url(admin_url('admin.php?page=booking-license')); ?>"><?php esc_html_e('Solucionar ahora', 'bookingfacil-reservas'); ?> →</a>
                </div>
            </div>
            <?php
        else :
            $events_data = booking_facil_widget_get_events();
            if (empty($events_data['success'])) :
                ?>
                <div class="bf-dw-alert bf-dw-alert--info">
                    <span class="dashicons dashicons-cloud" aria-hidden="true"></span>
                    <div>
                        <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
                        <a href="<?php echo esc_url($refresh_url); ?>"><?php esc_html_e('Reintentar ahora', 'bookingfacil-reservas'); ?> →</a>
                    </div>
                </div>
                <?php
            else :
                $kpis         = isset($events_data['kpis']) ? $events_data['kpis'] : array();
                $upcoming     = isset($kpis['upcoming']) ? (int) $kpis['upcoming'] : 0;
                $sold_month   = isset($kpis['soldMonth']) ? (int) $kpis['soldMonth'] : 0;
                $revenue_mo   = isset($kpis['revenueMonth']) ? (float) $kpis['revenueMonth'] : 0;
                $events_list  = isset($events_data['events']) && is_array($events_data['events']) ? $events_data['events'] : array();
                ?>
                <div class="bf-wr-kpis bf-ev-kpis">
                    <div class="bf-wr-kpi-card">
                        <div class="bf-wr-kpi-value bf-wr-kpi-value--indigo"><?php echo (int) $upcoming; ?></div>
                        <div class="bf-wr-kpi-label"><?php esc_html_e('Eventos activos', 'bookingfacil-reservas'); ?></div>
                    </div>
                    <div class="bf-wr-kpi-card">
                        <div class="bf-wr-kpi-value"><?php echo (int) $sold_month; ?></div>
                        <div class="bf-wr-kpi-label"><?php esc_html_e('Entradas del mes', 'bookingfacil-reservas'); ?></div>
                    </div>
                    <div class="bf-wr-kpi-card">
                        <div class="bf-wr-kpi-value bf-wr-kpi-value--success">$<?php echo esc_html(number_format_i18n($revenue_mo, 0)); ?></div>
                        <div class="bf-wr-kpi-label"><?php esc_html_e('Recaudado del mes', 'bookingfacil-reservas'); ?></div>
                    </div>
                </div>

                <?php if (empty($events_list)) : ?>
                    <div class="bf-wr-empty-state">
                        <span class="dashicons dashicons-tickets-alt" aria-hidden="true"></span>
                        <p><?php esc_html_e('No hay eventos publicados próximos.', 'bookingfacil-reservas'); ?></p>
                        <a href="<?php echo esc_url($events_url); ?>" class="button button-secondary button-small"><?php esc_html_e('Crear evento', 'bookingfacil-reservas'); ?> →</a>
                    </div>
                <?php else : ?>
                    <div class="bf-ev-list">
                        <?php foreach ($events_list as $ev) :
                            $ev_sold     = isset($ev['sold']) ? (int) $ev['sold'] : 0;
                            $ev_used     = isset($ev['used']) ? (int) $ev['used'] : 0;
                            $ev_used_pct = isset($ev['usedPct']) ? (int) $ev['usedPct'] : 0;
                            $ev_capacity = isset($ev['capacity']) && null !== $ev['capacity'] ? (int) $ev['capacity'] : null;
                            $ev_revenue  = isset($ev['revenue']) ? (float) $ev['revenue'] : 0;
                            $ev_date     = !empty($ev['startAt']) ? date_i18n('d/m H:i', strtotime($ev['startAt'])) : '';
                            $sold_pct    = $ev_capacity ? min(100, (int) round(($ev_sold / max(1, $ev_capacity)) * 100)) : null;
                            $fill_class  = null === $sold_pct ? 'bf-rh-progress-bar-fill--high' : ($sold_pct >= 80 ? 'bf-rh-progress-bar-fill--high' : ($sold_pct >= 40 ? 'bf-rh-progress-bar-fill--medium' : 'bf-rh-progress-bar-fill--low'));
                            ?>
                            <div class="bf-ev-item<?php echo !empty($ev['inProgress']) ? ' bf-ev-item--live' : ''; ?>">
                                <div class="bf-ev-item-top">
                                    <div class="bf-ev-item-name">
                                        <?php echo esc_html($ev['name']); ?>
                                        <?php if (!empty($ev['inProgress'])) : ?>
                                            <span class="bf-ev-live">● <?php esc_html_e('En curso', 'bookingfacil-reservas'); ?></span>
                                        <?php endif; ?>
                                    </div>
                                    <div class="bf-ev-item-date"><?php echo esc_html($ev_date); ?><?php echo !empty($ev['venueName']) ? ' · ' . esc_html($ev['venueName']) : ''; ?></div>
                                </div>
                                <div class="bf-rh-progress-wrapper bf-ev-progress">
                                    <div class="bf-rh-progress-header">
                                        <span class="bf-rh-progress-title">
                                            <?php
                                            if (null !== $ev_capacity) {
                                                /* translators: 1: vendidas, 2: capacidad total */
                                                printf(esc_html__('Vendidas %1$d / %2$d', 'bookingfacil-reservas'), $ev_sold, $ev_capacity);
                                            } else {
                                                /* translators: %d: entradas vendidas */
                                                printf(esc_html__('Vendidas %d', 'bookingfacil-reservas'), $ev_sold);
                                            }
                                            ?>
                                        </span>
                                        <span class="bf-rh-progress-percentage"><?php echo null !== $sold_pct ? esc_html($sold_pct . '%') : '∞'; ?></span>
                                    </div>
                                    <div class="bf-rh-progress-bar-bg">
                                        <div class="bf-rh-progress-bar-fill <?php echo esc_attr($fill_class); ?>" style="width:<?php echo esc_attr(null !== $sold_pct ? $sold_pct : 100); ?>%"></div>
                                    </div>
                                </div>
                                <div class="bf-ev-item-meta">
                                    <span>🎫 <?php printf(esc_html__('Ingresaron %1$d (%2$d%%)', 'bookingfacil-reservas'), $ev_used, $ev_used_pct); ?></span>
                                    <span class="bf-ev-revenue">$<?php echo esc_html(number_format_i18n($ev_revenue, 0)); ?></span>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            <?php endif; ?>
        <?php endif; ?>

        <div class="bf-dw-footer">
            <a href="<?php echo esc_url($events_url); ?>"><?php esc_html_e('Gestionar Eventos', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url($checkin_url); ?>"><?php esc_html_e('Check-in Puerta', 'bookingfacil-reservas'); ?></a>
            <span aria-hidden="true">|</span>
            <a href="<?php echo esc_url($refresh_url); ?>"><span class="dashicons dashicons-update" aria-hidden="true"></span><?php esc_html_e('Actualizar', 'bookingfacil-reservas'); ?></a>
        </div>
    </div>
    <?php
}
