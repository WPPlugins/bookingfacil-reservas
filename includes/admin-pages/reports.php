<?php
/**
 * Vista de Administración: Centro de Reportes Financieros
 *
 * Zona sensible unificada con acceso por PIN:
 * ingresos de alojamientos (reservas), camping y eventos en un solo lugar.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_reports_page()
{
    if (!current_user_can('manage_options')) {
        return;
    }

    if (!booking_facil_check_connection_or_abort()) {
        return;
    }

    $today = current_time('Y-m-d');
    $month_start = date('Y-m-01', strtotime($today));
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container wp-booking-reports-wrap">

        <div class="wp-booking-reports-header">
            <div>
                <h1 class="wp-booking-admin-title wp-booking-reports-title">
                    📊 <?php esc_html_e('Centro de Reportes', 'bookingfacil-reservas'); ?>
                </h1>
                <p class="wp-booking-admin-subtitle wp-booking-reports-subtitle">
                    <?php esc_html_e('Ingresos y saldos de toda tu operativa en un solo lugar. Zona protegida con PIN.', 'bookingfacil-reservas'); ?>
                </p>
            </div>
            <div class="wp-booking-reports-header-actions" id="wp-booking-reports-header-actions" style="display:none;">
                <button type="button" class="button" id="wp-booking-reports-btn-change-pin">🔑 <?php esc_html_e('Cambiar PIN', 'bookingfacil-reservas'); ?></button>
                <button type="button" class="button" id="wp-booking-reports-btn-lock">🔒 <?php esc_html_e('Bloquear', 'bookingfacil-reservas'); ?></button>
                <button type="button" class="button button-primary" id="wp-booking-reports-btn-print">🖨️ <?php esc_html_e('Imprimir', 'bookingfacil-reservas'); ?></button>
            </div>
        </div>

        <!-- PUERTA DE ACCESO (PIN) -->
        <div id="wp-booking-reports-gate" class="wp-booking-reports-gate" style="display:none;">
            <div class="wp-booking-reports-gate-card">
                <div class="wp-booking-reports-gate-icon">🔐</div>
                <h2 id="wp-booking-reports-gate-title"><?php esc_html_e('Zona protegida', 'bookingfacil-reservas'); ?></h2>
                <p id="wp-booking-reports-gate-desc" class="wp-booking-reports-gate-desc"></p>

                <div id="wp-booking-reports-gate-unlock" style="display:none;">
                    <input type="password" id="wp-booking-reports-pin-input" class="wp-booking-reports-pin-input" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN (4-8 dígitos)" />
                    <button type="button" class="button button-primary" id="wp-booking-reports-btn-unlock"><?php esc_html_e('Desbloquear', 'bookingfacil-reservas'); ?></button>
                </div>

                <div id="wp-booking-reports-gate-setup" style="display:none;">
                    <input type="password" id="wp-booking-reports-pin-new" class="wp-booking-reports-pin-input" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Elegí un PIN (4-8 dígitos)" />
                    <input type="password" id="wp-booking-reports-pin-confirm" class="wp-booking-reports-pin-input" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Repetí el PIN" />
                    <button type="button" class="button button-primary" id="wp-booking-reports-btn-set-pin"><?php esc_html_e('Crear PIN y entrar', 'bookingfacil-reservas'); ?></button>
                    <p class="wp-booking-reports-gate-note"><?php esc_html_e('Este PIN protege la información financiera. Compartilo solo con quien corresponda.', 'bookingfacil-reservas'); ?></p>
                </div>

                <p id="wp-booking-reports-gate-error" class="wp-booking-reports-gate-error" style="display:none;"></p>
            </div>
        </div>

        <!-- CONTENIDO DE REPORTES (visible tras desbloquear) -->
        <div id="wp-booking-reports-content" style="display:none;">

            <!-- Filtros de período -->
            <div class="wp-booking-reports-filters">
                <div class="wp-booking-reports-filter-group">
                    <label for="wp-booking-reports-date-from"><?php esc_html_e('Desde', 'bookingfacil-reservas'); ?></label>
                    <input type="date" id="wp-booking-reports-date-from" value="<?php echo esc_attr($month_start); ?>" />
                </div>
                <div class="wp-booking-reports-filter-group">
                    <label for="wp-booking-reports-date-to"><?php esc_html_e('Hasta', 'bookingfacil-reservas'); ?></label>
                    <input type="date" id="wp-booking-reports-date-to" value="<?php echo esc_attr($today); ?>" />
                </div>
                <div class="wp-booking-reports-presets">
                    <button type="button" class="button wp-rep-preset" data-preset="today"><?php esc_html_e('Hoy', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button wp-rep-preset" data-preset="yesterday"><?php esc_html_e('Ayer', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button wp-rep-preset" data-preset="week"><?php esc_html_e('7 días', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button wp-rep-preset" data-preset="month"><?php esc_html_e('Este mes', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button wp-rep-preset" data-preset="last-month"><?php esc_html_e('Mes pasado', 'bookingfacil-reservas'); ?></button>
                </div>
                <button type="button" class="button button-primary" id="wp-booking-reports-btn-load">📈 <?php esc_html_e('Consultar', 'bookingfacil-reservas'); ?></button>
            </div>

            <!-- Pestañas -->
            <div class="wp-booking-reports-tabs">
                <button type="button" class="wp-rep-tab active" data-tab="summary">📊 <?php esc_html_e('Resumen', 'bookingfacil-reservas'); ?></button>
                <button type="button" class="wp-rep-tab" data-tab="accommodation">🛏️ <?php esc_html_e('Alojamientos', 'bookingfacil-reservas'); ?></button>
                <button type="button" class="wp-rep-tab" data-tab="camping">⛺ <?php esc_html_e('Camping', 'bookingfacil-reservas'); ?></button>
                <button type="button" class="wp-rep-tab" data-tab="events">🎪 <?php esc_html_e('Eventos', 'bookingfacil-reservas'); ?></button>
            </div>

            <div id="wp-booking-reports-loading" style="display:none;">
                <p>⏳ <?php esc_html_e('Generando reporte…', 'bookingfacil-reservas'); ?></p>
            </div>

            <!-- RESUMEN -->
            <div class="wp-rep-panel active" id="wp-rep-panel-summary">
                <div id="wp-rep-summary-cards" class="wp-booking-reports-kpis"></div>
                <div id="wp-rep-summary-detail"></div>
            </div>

            <!-- ALOJAMIENTOS -->
            <div class="wp-rep-panel" id="wp-rep-panel-accommodation">
                <div id="wp-rep-accommodation-body"></div>
            </div>

            <!-- CAMPING -->
            <div class="wp-rep-panel" id="wp-rep-panel-camping">
                <div id="wp-rep-camping-body"></div>
            </div>

            <!-- EVENTOS -->
            <div class="wp-rep-panel" id="wp-rep-panel-events">
                <div id="wp-rep-events-body"></div>
            </div>
        </div>

        <!-- MODAL: CAMBIAR PIN -->
        <div class="wp-booking-admin-modal" id="wp-booking-reports-pin-modal" style="display:none;">
            <div class="wp-booking-admin-modal-content wp-booking-reports-pin-modal">
                <div class="wp-booking-admin-modal-header">
                    <h3>🔑 <?php esc_html_e('Cambiar PIN de Reportes', 'bookingfacil-reservas'); ?></h3>
                    <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-reports-pin-modal-close">&times;</button>
                </div>
                <div class="wp-booking-admin-modal-body wp-booking-reports-pin-modal-body">
                    <input type="password" id="wp-booking-reports-pin-current" class="wp-booking-reports-pin-input" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN actual" />
                    <input type="password" id="wp-booking-reports-pin-new2" class="wp-booking-reports-pin-input" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Nuevo PIN (4-8 dígitos)" />
                    <input type="password" id="wp-booking-reports-pin-confirm2" class="wp-booking-reports-pin-input" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Repetí el nuevo PIN" />
                    <p id="wp-booking-reports-pin-error" class="wp-booking-reports-gate-error" style="display:none;"></p>
                </div>
                <div class="wp-booking-admin-modal-footer" style="display:flex; gap:8px; justify-content:flex-end; padding:12px 16px;">
                    <button type="button" class="button" id="wp-booking-reports-pin-cancel"><?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button button-primary" id="wp-booking-reports-pin-save"><?php esc_html_e('Guardar PIN', 'bookingfacil-reservas'); ?></button>
                </div>
            </div>
        </div>
    </div>
    <?php
}
