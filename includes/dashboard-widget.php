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

/**
 * Registrar el widget del Escritorio (solo administradores).
 */
function booking_facil_register_dashboard_widget()
{
    if (!current_user_can('manage_options')) {
        return;
    }

    wp_add_dashboard_widget(
        'booking_facil_dashboard_widget',
        esc_html__('Booking Fácil — Estado y Novedades', 'bookingfacil-reservas'),
        'booking_facil_render_dashboard_widget'
    );

    // Ubicar el widget arriba de todo en la primera columna (solo si el usuario no reordenó manualmente).
    global $wp_meta_boxes;
    if (isset($wp_meta_boxes['dashboard']['normal']['core']['booking_facil_dashboard_widget'])) {
        $normal = $wp_meta_boxes['dashboard']['normal']['core'];
        $ours   = array('booking_facil_dashboard_widget' => $normal['booking_facil_dashboard_widget']);
        unset($normal['booking_facil_dashboard_widget']);
        $wp_meta_boxes['dashboard']['normal']['core'] = array_merge($ours, $normal);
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
 * Forzar actualización manual de los datos del widget (enlace "Actualizar").
 */
function booking_facil_dashboard_widget_maybe_refresh()
{
    if (!isset($_GET['bf_widget_refresh']) || !current_user_can('manage_options')) {
        return;
    }
    check_admin_referer('booking_facil_widget_refresh');
    delete_transient(BOOKING_FACIL_WIDGET_OVERVIEW_TRANSIENT);
    delete_transient(BOOKING_FACIL_WIDGET_NEWS_TRANSIENT);
    booking_facil_log('[Booking Fácil Widget] Caché del widget del Escritorio limpiada manualmente.');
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
 * Obtener las novedades de la plataforma (caché 6 horas).
 */
function booking_facil_widget_get_news()
{
    $cached = get_transient(BOOKING_FACIL_WIDGET_NEWS_TRANSIENT);
    if (false !== $cached) {
        return $cached;
    }

    $data = booking_facil_widget_remote_get('announcements', array('limit' => '4'), false);
    $news = (!empty($data['announcements']) && is_array($data['announcements'])) ? $data['announcements'] : array();

    set_transient(BOOKING_FACIL_WIDGET_NEWS_TRANSIENT, $news, $news ? 6 * HOUR_IN_SECONDS : 15 * MINUTE_IN_SECONDS);
    return $news;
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
                <div><?php esc_html_e('No pudimos conectar con el servidor de Booking Fácil. Reintentaremos en unos minutos.', 'bookingfacil-reservas'); ?></div>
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
                <p class="bf-dw-muted bf-dw-empty"><?php esc_html_e('No se pudo cargar la operativa del día en este momento.', 'bookingfacil-reservas'); ?></p>
                <?php
            endif;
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
