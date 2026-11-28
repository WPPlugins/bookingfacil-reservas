<?php
/**
 * Página de administración: Check-in de Entradas (puerta del evento)
 * Booking Fácil
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_checkin_page()
{
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('No tienes permisos para acceder a esta página.', 'bookingfacil-reservas'));
    }

    $api_data = null;
    if (!booking_facil_check_connection_or_abort($api_data)) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container wp-booking-checkin-wrap">

        <div class="wp-booking-events-header">
            <div>
                <h1 class="wp-booking-admin-title">🎫 <?php esc_html_e('Check-in de Entradas', 'bookingfacil-reservas'); ?></h1>
                <p class="wp-booking-admin-subtitle">
                    <?php esc_html_e('Validá entradas por código o escaneando el QR con la cámara.', 'bookingfacil-reservas'); ?>
                </p>
            </div>
        </div>

        <!-- Selector del evento que se está controlando en puerta -->
        <div class="wp-booking-checkin-event-row">
            <label for="wp-booking-checkin-event">🎪 <?php esc_html_e('Evento que estás controlando:', 'bookingfacil-reservas'); ?></label>
            <select id="wp-booking-checkin-event" class="wp-booking-checkin-event-select">
                <option value=""><?php esc_html_e('Cargando eventos…', 'bookingfacil-reservas'); ?></option>
            </select>
        </div>

        <div class="wp-booking-checkin-grid">
            <!-- Columna izquierda: entrada de código + cámara -->
            <div class="wp-booking-checkin-panel">
                <div class="wp-booking-checkin-input-row">
                    <input type="text" id="wp-booking-checkin-code" autocomplete="off"
                        placeholder="<?php esc_attr_e('Código de entrada (ej: BF-XXXXXX)', 'bookingfacil-reservas'); ?>" />
                    <button type="button" id="wp-booking-checkin-btn-lookup" class="button button-primary">
                        <?php esc_html_e('Buscar', 'bookingfacil-reservas'); ?>
                    </button>
                </div>

                <div id="wp-booking-checkin-camera-box" class="wp-booking-checkin-camera-box" style="display:none;">
                    <video id="wp-booking-checkin-video" playsinline muted></video>
                    <div class="wp-booking-checkin-scan-frame"></div>
                </div>
                <button type="button" id="wp-booking-checkin-btn-camera" class="button wp-booking-checkin-camera-btn">
                    📷 <?php esc_html_e('Activar cámara', 'bookingfacil-reservas'); ?>
                </button>
                <p id="wp-booking-checkin-camera-hint" class="wp-booking-hint" style="display:none;"></p>
            </div>

            <!-- Columna derecha: resultado actual -->
            <div class="wp-booking-checkin-panel">
                <div id="wp-booking-checkin-result" class="wp-booking-checkin-result wp-booking-checkin-idle">
                    <p class="wp-booking-checkin-idle-text">
                        <?php esc_html_e('Ingresá un código o escaneá un QR para validar la entrada.', 'bookingfacil-reservas'); ?>
                    </p>
                </div>
            </div>
        </div>

        <!-- Lista de asistentes del evento seleccionado + tasa de ingreso -->
        <div id="wp-booking-checkin-attendees" class="wp-booking-checkin-attendees" style="display:none;">
            <div class="wp-booking-checkin-attendees-head">
                <h2 class="wp-booking-checkin-recent-title"><?php esc_html_e('Asistentes', 'bookingfacil-reservas'); ?></h2>
                <button type="button" id="wp-booking-checkin-btn-export" class="button wp-booking-checkin-export-btn"
                    title="<?php esc_attr_e('Descargá la lista antes de ir a la puerta: sirve como respaldo si no hay conexión.', 'bookingfacil-reservas'); ?>">
                    ⬇ <?php esc_html_e('Exportar (Excel)', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" id="wp-booking-checkin-btn-print" class="button wp-booking-checkin-print-btn"
                    title="<?php esc_attr_e('Imprimí la lista de asistentes para usar en puerta.', 'bookingfacil-reservas'); ?>">
                    🖨️ <?php esc_html_e('Imprimir', 'bookingfacil-reservas'); ?>
                </button>
                <div class="wp-booking-checkin-occupancy">
                    <span id="wp-booking-checkin-occupancy-label" class="wp-booking-checkin-occupancy-label"></span>
                    <div class="wp-booking-checkin-progress">
                        <div id="wp-booking-checkin-progress-bar" class="wp-booking-checkin-progress-bar" style="width:0%;"></div>
                    </div>
                    <span id="wp-booking-checkin-occupancy-pct" class="wp-booking-checkin-occupancy-pct"></span>
                </div>
            </div>
            <div class="wp-booking-checkin-attendees-filters">
                <input type="search" id="wp-booking-checkin-attendee-search"
                    placeholder="<?php esc_attr_e('🔍 Buscar por nombre, DNI o código…', 'bookingfacil-reservas'); ?>" />
                <div class="wp-booking-checkin-attendee-counts" id="wp-booking-checkin-attendee-counts"></div>
            </div>
            <div class="wp-booking-events-table-wrap">
                <table class="wp-booking-admin-table widefat striped wp-booking-tt-table">
                    <thead>
                        <tr>
                            <th><?php esc_html_e('Titular', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('DNI', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Tipo', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Código', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Estado', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Acción', 'bookingfacil-reservas'); ?></th>
                        </tr>
                    </thead>
                    <tbody id="wp-booking-checkin-attendees-body">
                        <tr>
                            <td colspan="6" class="wp-booking-events-empty">
                                <?php esc_html_e('Cargando asistentes…', 'bookingfacil-reservas'); ?>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div id="wp-booking-checkin-attendees-pager" class="wp-booking-checkin-attendees-pager"></div>
        </div>
        <p id="wp-booking-checkin-attendees-hint" class="wp-booking-hint wp-booking-checkin-attendees-hint" style="display:none;">
            <?php esc_html_e('👆 Seleccioná un evento arriba para ver la lista de asistentes y la tasa de ingreso.', 'bookingfacil-reservas'); ?>
        </p>

        <!-- Últimas validaciones de la sesión -->
        <h2 class="wp-booking-checkin-recent-title"><?php esc_html_e('Últimas validaciones', 'bookingfacil-reservas'); ?></h2>
        <div class="wp-booking-events-table-wrap">
            <table class="wp-booking-admin-table widefat striped wp-booking-tt-table">
                <thead>
                    <tr>
                        <th><?php esc_html_e('Hora', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Código', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Titular', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Evento', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Resultado', 'bookingfacil-reservas'); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-checkin-recent-body">
                    <tr>
                        <td colspan="5" class="wp-booking-events-empty">
                            <?php esc_html_e('Todavía no hay validaciones en esta sesión.', 'bookingfacil-reservas'); ?>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
    <?php
}
