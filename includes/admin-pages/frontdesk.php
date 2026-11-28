<?php
/**
 * Front Desk / Operativa del Día Page Renderer
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_frontdesk_page()
{
    if (!current_user_can('manage_options')) {
        return;
    }

    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        
        <!-- SELECTOR DE OPERATIVA: CABAÑAS VS CAMPING -->
        <div class="wp-booking-frontdesk-tabs" style="display: flex; gap: 8px; margin-bottom: 16px;">
            <a href="<?php echo esc_url(admin_url('admin.php?page=bookingfacil-reservas')); ?>" class="button button-primary" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; height: 36px; background: #00b4b9 !important; border: 1px solid #00b4b9 !important; color: #ffffff !important; box-shadow: 0 0 10px rgba(0, 180, 185, 0.35) !important;">
                🛏️ <?php esc_html_e('Cabañas y Habitaciones', 'bookingfacil-reservas'); ?>
            </a>
            <a href="<?php echo esc_url(admin_url('admin.php?page=booking-camping')); ?>" class="button" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 600; height: 36px; background: rgba(255, 255, 255, 0.05) !important; border: 1px solid rgba(255, 255, 255, 0.12) !important; color: #d4d4d8 !important;">
                ⛺ <?php esc_html_e('Camping y Parcelas', 'bookingfacil-reservas'); ?>
            </a>
        </div>

        <!-- CABECERA Y NAVEGACIÓN TEMPORAL -->
        <div class="wp-booking-frontdesk-header">
            <div>
                <h1 class="wp-booking-frontdesk-title">
                    🛎️ <?php esc_html_e('Recepción y Operativa del Día', 'bookingfacil-reservas'); ?>
                </h1>
                <p class="wp-booking-frontdesk-subtitle">
                    <?php esc_html_e('Gestiona llegadas, salidas, unidades sin asignar y limpieza en tiempo real.', 'bookingfacil-reservas'); ?>
                </p>
            </div>

            <div class="wp-booking-frontdesk-date-nav">
                <button type="button" class="button" id="wp-booking-fd-prev-day" title="<?php esc_attr_e('Ver día anterior', 'bookingfacil-reservas'); ?>">
                    ◀ <?php esc_html_e('Ayer', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="button active-date-btn" id="wp-booking-fd-today" title="<?php esc_attr_e('Ir a hoy', 'bookingfacil-reservas'); ?>">
                    <?php esc_html_e('HOY', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="button" id="wp-booking-fd-next-day" title="<?php esc_attr_e('Ver día siguiente', 'bookingfacil-reservas'); ?>">
                    <?php esc_html_e('Mañana', 'bookingfacil-reservas'); ?> ▶
                </button>

                <div class="wp-booking-frontdesk-date-picker-wrap">
                    <input type="text" id="wp-booking-fd-date-picker" readonly />
                </div>

                <button type="button" class="button button-secondary" id="wp-booking-fd-refresh-btn" title="<?php esc_attr_e('Actualizar datos', 'bookingfacil-reservas'); ?>">
                    🔄
                </button>

                <button type="button" class="button wp-booking-btn-print" id="wp-booking-print-btn">
                    🖨️ <?php esc_html_e('Imprimir Hoja Diaria', 'bookingfacil-reservas'); ?>
                </button>
            </div>
        </div>

        <!-- ⚠️ BANNER DE ALERTA: RESERVAS SIN ASIGNAR (ATENCIÓN URGENTE) -->
        <div id="wp-booking-unassigned-banner" class="wp-booking-unassigned-banner">
            <div class="wp-booking-unassigned-banner-title">
                <h3>
                    ⚠️ <?php esc_html_e('Atención Inmediata: Reservas sin Unidad Física Asignada', 'bookingfacil-reservas'); ?>
                    <span id="wp-booking-unassigned-count-badge" class="wp-booking-unassigned-badge-count">0</span>
                </h3>
                <span class="wp-booking-unassigned-desc">
                    <?php esc_html_e('Asigna una cabaña o habitación antes del ingreso del huésped', 'bookingfacil-reservas'); ?>
                </span>
            </div>
            <div id="wp-booking-unassigned-list" class="wp-booking-unassigned-list">
                <!-- Se inyecta dinámicamente vía JS -->
            </div>
        </div>

        <!-- TARJETAS DE KPIs SUPERIORES -->
        <div class="wp-booking-frontdesk-kpis">
            <div class="wp-booking-fd-kpi-card" data-section="checkins">
                <div class="wp-booking-fd-kpi-info">
                    <h4><?php esc_html_e('Llegadas Hoy', 'bookingfacil-reservas'); ?></h4>
                    <div class="wp-booking-fd-kpi-value" id="wp-booking-fd-kpi-checkins">0</div>
                </div>
                <div class="wp-booking-fd-kpi-icon">📥</div>
            </div>

            <div class="wp-booking-fd-kpi-card" data-section="checkouts">
                <div class="wp-booking-fd-kpi-info">
                    <h4><?php esc_html_e('Salidas Hoy', 'bookingfacil-reservas'); ?></h4>
                    <div class="wp-booking-fd-kpi-value" id="wp-booking-fd-kpi-checkouts">0</div>
                </div>
                <div class="wp-booking-fd-kpi-icon">📤</div>
            </div>

            <div class="wp-booking-fd-kpi-card" data-section="staying">
                <div class="wp-booking-fd-kpi-info">
                    <h4><?php esc_html_e('En Estancia', 'bookingfacil-reservas'); ?></h4>
                    <div class="wp-booking-fd-kpi-value" id="wp-booking-fd-kpi-staying">0</div>
                </div>
                <div class="wp-booking-fd-kpi-icon">🏡</div>
            </div>

            <div class="wp-booking-fd-kpi-card" data-section="checkins">
                <div class="wp-booking-fd-kpi-info">
                    <h4><?php esc_html_e('Cobros en Mostrador', 'bookingfacil-reservas'); ?></h4>
                    <div class="wp-booking-fd-kpi-value wp-booking-fd-kpi-currency" id="wp-booking-fd-kpi-pending-collect">$0</div>
                </div>
                <div class="wp-booking-fd-kpi-icon">💵</div>
            </div>
        </div>

        <!-- CONTENEDOR DE SECCIONES OPERATIVAS -->
        <div class="wp-booking-frontdesk-sections">
            
            <!-- SECCIÓN 1: LLEGADAS (CHECK-INS) -->
            <div class="wp-booking-fd-section" id="section-checkins">
                <div class="wp-booking-fd-section-header">
                    <h3>
                        📥 <?php esc_html_e('Llegadas Previstas (Check-ins)', 'bookingfacil-reservas'); ?>
                        <span id="wp-booking-fd-checkins-badge" class="wp-booking-fd-section-badge">0</span>
                    </h3>
                    <span class="wp-booking-fd-section-desc">
                        <?php esc_html_e('Verifica la preparación de la cabaña y el cobro del saldo.', 'bookingfacil-reservas'); ?>
                    </span>
                </div>
                <div class="wp-booking-fd-section-content">
                    <div id="wp-booking-fd-checkins-grid" class="wp-booking-fd-grid">
                        <p class="wp-booking-fd-placeholder-text"><?php esc_html_e('Cargando llegadas...', 'bookingfacil-reservas'); ?></p>
                    </div>
                </div>
            </div>

            <!-- SECCIÓN 2: SALIDAS (CHECK-OUTS) -->
            <div class="wp-booking-fd-section" id="section-checkouts">
                <div class="wp-booking-fd-section-header">
                    <h3>
                        📤 <?php esc_html_e('Salidas Previstas (Check-outs)', 'bookingfacil-reservas'); ?>
                        <span id="wp-booking-fd-checkouts-badge" class="wp-booking-fd-section-badge">0</span>
                    </h3>
                    <span class="wp-booking-fd-section-desc">
                        <?php esc_html_e('Al registrar egreso, la cabaña pasa automáticamente a sucia para limpieza.', 'bookingfacil-reservas'); ?>
                    </span>
                </div>
                <div class="wp-booking-fd-section-content">
                    <div id="wp-booking-fd-checkouts-grid" class="wp-booking-fd-grid">
                        <p class="wp-booking-fd-placeholder-text"><?php esc_html_e('Cargando salidas...', 'bookingfacil-reservas'); ?></p>
                    </div>
                </div>
            </div>

            <!-- SECCIÓN 3: HUÉSPEDES EN ESTANCIA -->
            <div class="wp-booking-fd-section" id="section-staying">
                <div class="wp-booking-fd-section-header">
                    <h3>
                        🏡 <?php esc_html_e('Huéspedes en Estancia (Alojados)', 'bookingfacil-reservas'); ?>
                        <span id="wp-booking-fd-staying-badge" class="wp-booking-fd-section-badge">0</span>
                    </h3>
                    <span class="wp-booking-fd-section-desc">
                        <?php esc_html_e('Pasajeros actualmente alojados en el complejo.', 'bookingfacil-reservas'); ?>
                    </span>
                </div>
                <div class="wp-booking-fd-section-content">
                    <div id="wp-booking-fd-staying-grid" class="wp-booking-fd-grid">
                        <p class="wp-booking-fd-placeholder-text"><?php esc_html_e('Cargando ocupación...', 'bookingfacil-reservas'); ?></p>
                    </div>
                </div>
            </div>

            <!-- SECCIÓN 4: HOUSEKEEPING EXPRESS (CUADRANTE RÁPIDO DE LIMPIEZA) -->
            <div class="wp-booking-fd-section" id="section-housekeeping">
                <div class="wp-booking-fd-section-header">
                    <h3>
                        🧹 <?php esc_html_e('Estado Rápido de Unidades (Housekeeping)', 'bookingfacil-reservas'); ?>
                        <span id="wp-booking-fd-hk-badge" class="wp-booking-fd-section-badge">0</span>
                    </h3>
                    <div class="wp-booking-fd-hk-counts-bar">
                        <span class="wp-booking-fd-hk-count-occ">🏡 <span id="wp-booking-hk-count-occupied">0</span> <?php esc_html_e('Ocupadas', 'bookingfacil-reservas'); ?></span>
                        <span class="wp-booking-fd-hk-count-vac">✨ <span id="wp-booking-hk-count-vacant">0</span> <?php esc_html_e('Libres', 'bookingfacil-reservas'); ?></span>
                        <span class="wp-booking-fd-hk-counts-divider">•</span>
                        <span class="wp-booking-fd-hk-count-clean">🟢 <span id="wp-booking-hk-count-clean">0</span> <?php esc_html_e('Limpias', 'bookingfacil-reservas'); ?></span>
                        <span class="wp-booking-fd-hk-count-dirty">🔴 <span id="wp-booking-hk-count-dirty">0</span> <?php esc_html_e('Sucias', 'bookingfacil-reservas'); ?></span>
                        <span class="wp-booking-fd-hk-count-cleaning">🟡 <span id="wp-booking-hk-count-cleaning">0</span> <?php esc_html_e('En limpieza', 'bookingfacil-reservas'); ?></span>
                    </div>
                </div>
                <div class="wp-booking-fd-section-content">
                    <div id="wp-booking-fd-hk-grid" class="wp-booking-fd-hk-grid">
                        <p class="wp-booking-fd-placeholder-text"><?php esc_html_e('Cargando unidades...', 'bookingfacil-reservas'); ?></p>
                    </div>
                </div>
            </div>

        </div>

        <!-- MODAL FINALIZAR ESTADÍA (CHECK-OUT / SALIDA ANTICIPADA) -->
        <div id="wp-booking-fd-finish-modal" class="wp-booking-fd-modal">
            <div class="wp-booking-fd-modal-content">
                <span class="wp-booking-fd-modal-close" id="wp-booking-fd-finish-close">&times;</span>
                <h3 class="wp-booking-fd-modal-title">🏁 <?php esc_html_e('Finalizar Estadía', 'bookingfacil-reservas'); ?></h3>
                <hr class="wp-booking-fd-modal-divider">

                <div id="wp-booking-fd-finish-details" class="wp-booking-fd-modal-details">
                    <!-- Inyectado por JS -->
                </div>

                <div id="wp-booking-fd-finish-debt-alert" class="wp-booking-fd-finish-alert wp-booking-fd-finish-alert-debt">
                    <!-- Aviso de saldo pendiente inyectado por JS -->
                </div>

                <label id="wp-booking-fd-finish-shorten-wrap" class="wp-booking-fd-finish-shorten">
                    <input type="checkbox" id="wp-booking-fd-finish-shorten" />
                    <span id="wp-booking-fd-finish-shorten-text"></span>
                </label>

                <p class="wp-booking-fd-finish-note"><?php esc_html_e('Al finalizar se registra el egreso y la unidad asignada pasa a "Sucia" para el equipo de limpieza.', 'bookingfacil-reservas'); ?></p>

                <div class="wp-booking-fd-modal-actions">
                    <button type="button" class="button" id="wp-booking-fd-finish-cancel"><?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button button-secondary" id="wp-booking-fd-finish-collect">💵 <?php esc_html_e('Cobrar Saldo', 'bookingfacil-reservas'); ?></button>
                    <button type="button" class="button button-primary wp-booking-fd-modal-submit-btn" id="wp-booking-fd-finish-confirm">🏁 <?php esc_html_e('Finalizar', 'bookingfacil-reservas'); ?></button>
                </div>
            </div>
        </div>

        <!-- MODAL RÁPIDO PARA COBRAR SALDO EN MOSTRADOR -->
        <div id="wp-booking-fd-collect-modal" class="wp-booking-fd-modal">
            <div class="wp-booking-fd-modal-content">
                <span class="wp-booking-fd-modal-close" id="wp-booking-fd-collect-close">&times;</span>
                <h3 class="wp-booking-fd-modal-title">💵 <?php esc_html_e('Registrar Pago en Mostrador', 'bookingfacil-reservas'); ?></h3>
                <hr class="wp-booking-fd-modal-divider">
                
                <div id="wp-booking-fd-collect-details" class="wp-booking-fd-modal-details">
                    <!-- Inyectado por JS -->
                </div>

                <form id="wp-booking-fd-collect-form">
                    <input type="hidden" id="wp-booking-fd-collect-booking-id" />
                    
                    <div class="wp-booking-fd-modal-group">
                        <label class="wp-booking-fd-modal-label" for="wp-booking-fd-collect-amount">
                            <?php esc_html_e('Monto a cobrar (ARS) *', 'bookingfacil-reservas'); ?>
                        </label>
                        <input type="number" id="wp-booking-fd-collect-amount" class="regular-text wp-booking-fd-modal-amount-input" step="0.01" min="1" required />
                    </div>

                    <div class="wp-booking-fd-modal-group">
                        <label class="wp-booking-fd-modal-label" for="wp-booking-fd-collect-method">
                            <?php esc_html_e('Método de Pago *', 'bookingfacil-reservas'); ?>
                        </label>
                        <select id="wp-booking-fd-collect-method" class="wp-booking-fd-modal-select" required>
                            <option value="efectivo"><?php esc_html_e('💵 Efectivo', 'bookingfacil-reservas'); ?></option>
                            <option value="transferencia"><?php esc_html_e('🏦 Transferencia Bancaria', 'bookingfacil-reservas'); ?></option>
                            <option value="tarjeta"><?php esc_html_e('💳 Tarjeta de Débito / Crédito', 'bookingfacil-reservas'); ?></option>
                        </select>
                    </div>

                    <div class="wp-booking-fd-modal-group">
                        <label class="wp-booking-fd-modal-label" for="wp-booking-fd-collect-reference">
                            <?php esc_html_e('N° de Comprobante / Referencia (Opcional)', 'bookingfacil-reservas'); ?>
                        </label>
                        <input type="text" id="wp-booking-fd-collect-reference" class="regular-text wp-booking-fd-modal-text-input" placeholder="<?php esc_attr_e('Ej: Transf. N° 981244', 'bookingfacil-reservas'); ?>" />
                    </div>

                    <div class="wp-booking-fd-modal-actions">
                        <button type="button" class="button" id="wp-booking-fd-collect-cancel"><?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?></button>
                        <button type="submit" class="button button-primary wp-booking-fd-modal-submit-btn" id="wp-booking-fd-collect-submit">
                            ✅ <?php esc_html_e('Confirmar Cobro', 'bookingfacil-reservas'); ?>
                        </button>
                    </div>
                </form>
            </div>
        </div>

    </div>
    <?php
}
