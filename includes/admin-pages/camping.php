<?php
/**
 * Vista de Administración: Registro y Control de Camping y Parcelas
 *
 * Sistema ágil de mostrador para parcelas de camping y dormis:
 * Registro de pasajeros, vehículos, pagos diarios, control de deudas y liquidación ("tachado").
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_camping_page()
{
    if (!current_user_can('manage_options')) {
        return;
    }

    if (!booking_facil_check_connection_or_abort()) {
        return;
    }

    $today = current_time('Y-m-d');
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container wp-booking-camping-wrap">
        
        <!-- SELECTOR DE OPERATIVA: CABAÑAS VS CAMPING -->
        <div class="wp-booking-frontdesk-tabs" style="display: flex; gap: 8px; margin-bottom: 16px;">
            <a href="<?php echo esc_url(admin_url('admin.php?page=bookingfacil-reservas')); ?>" class="button" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 600; height: 36px; background: rgba(255, 255, 255, 0.05) !important; border: 1px solid rgba(255, 255, 255, 0.12) !important; color: #d4d4d8 !important;">
                🛏️ <?php esc_html_e('Cabañas y Habitaciones', 'bookingfacil-reservas'); ?>
            </a>
            <a href="<?php echo esc_url(admin_url('admin.php?page=booking-camping')); ?>" class="button button-primary" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; height: 36px; background: #00b4b9 !important; border: 1px solid #00b4b9 !important; color: #ffffff !important; box-shadow: 0 0 10px rgba(0, 180, 185, 0.35) !important;">
                ⛺ <?php esc_html_e('Camping y Parcelas', 'bookingfacil-reservas'); ?>
            </a>
        </div>

        <!-- ENCABEZADO Y ACCIONES PRINCIPALES -->
        <div class="wp-booking-camping-header">
            <div>
                <h1 class="wp-booking-admin-title wp-booking-camping-title">
                    ⛺ <?php esc_html_e('Camping', 'bookingfacil-reservas'); ?>
                </h1>
                <p class="wp-booking-admin-subtitle wp-booking-camping-subtitle">
                    <?php esc_html_e('Planilla ágil de mostrador para acampantes: registro rápido de personas, vehículos, cobros diarios, saldos pendientes y liquidación.', 'bookingfacil-reservas'); ?>
                </p>
            </div>
            <div class="wp-booking-camping-header-actions">
                <button type="button" class="button button-primary wp-booking-camping-btn-add" id="wp-booking-camping-btn-add">
                    ➕ <?php esc_html_e('Nuevo Ingreso', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="button button-secondary wp-booking-camping-btn-report" id="wp-booking-camping-btn-report">
                    📊 <?php esc_html_e('Reporte de Ingresos', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="button button-secondary" id="wp-booking-camping-btn-refresh" title="<?php esc_attr_e('Actualizar datos', 'bookingfacil-reservas'); ?>">
                    🔄
                </button>
            </div>
        </div>

        <!-- TARJETAS DE KPIS DE MOSTRADOR -->
        <div class="wp-booking-camping-kpis">
            <div class="wp-booking-camping-kpi-card wp-booking-kpi-active" id="wp-booking-kpi-filter-active">
                <div class="wp-booking-camping-kpi-icon">⛺</div>
                <div class="wp-booking-camping-kpi-info">
                    <span class="wp-booking-camping-kpi-label"><?php esc_html_e('Parcelas Activas en Predio', 'bookingfacil-reservas'); ?></span>
                    <strong class="wp-booking-camping-kpi-val" id="wp-booking-kpi-active-count">0</strong>
                    <span class="wp-booking-camping-kpi-hint"><?php esc_html_e('Acampantes alojados hoy', 'bookingfacil-reservas'); ?></span>
                </div>
            </div>

            <div class="wp-booking-camping-kpi-card wp-booking-kpi-debt" id="wp-booking-kpi-filter-debt">
                <div class="wp-booking-camping-kpi-icon">⚠️</div>
                <div class="wp-booking-camping-kpi-info">
                    <span class="wp-booking-camping-kpi-label"><?php esc_html_e('Con Pago Vencido / Deuda', 'bookingfacil-reservas'); ?></span>
                    <strong class="wp-booking-camping-kpi-val wp-booking-val-danger" id="wp-booking-kpi-debt-count">0</strong>
                    <span class="wp-booking-camping-kpi-hint"><?php esc_html_e('Requieren cobro en caja', 'bookingfacil-reservas'); ?></span>
                </div>
            </div>

            <div class="wp-booking-camping-kpi-card wp-booking-kpi-balance">
                <div class="wp-booking-camping-kpi-icon">🔴</div>
                <div class="wp-booking-camping-kpi-info">
                    <span class="wp-booking-camping-kpi-label"><?php esc_html_e('Saldo Total Adeudado', 'bookingfacil-reservas'); ?></span>
                    <strong class="wp-booking-camping-kpi-val wp-booking-val-warning" id="wp-booking-kpi-total-debt">$0</strong>
                    <span class="wp-booking-camping-kpi-hint"><?php esc_html_e('Monto acumulado por cobrar', 'bookingfacil-reservas'); ?></span>
                </div>
            </div>

            <div class="wp-booking-camping-kpi-card wp-booking-kpi-today">
                <div class="wp-booking-camping-kpi-icon">💵</div>
                <div class="wp-booking-camping-kpi-info">
                    <span class="wp-booking-camping-kpi-label"><?php esc_html_e('Cobrado Hoy en Camping', 'bookingfacil-reservas'); ?></span>
                    <strong class="wp-booking-camping-kpi-val wp-booking-val-success" id="wp-booking-kpi-today-collected">$0</strong>
                    <span class="wp-booking-camping-kpi-hint"><?php esc_html_e('Ingresos de caja del día', 'bookingfacil-reservas'); ?></span>
                </div>
            </div>
        </div>

        <!-- BARRA DE FILTROS Y BÚSQUEDA -->
        <div class="wp-booking-camping-toolbar">
            <div class="wp-booking-camping-filter-tabs">
                <button type="button" class="wp-booking-tab-btn active" data-status="active">
                    ⛺ <?php esc_html_e('Activas en Predio', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="debt">
                    ⚠️ <?php esc_html_e('Solo Deudores', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="settled">
                    🏁 <?php esc_html_e('Finalizadas', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="all">
                    📋 <?php esc_html_e('Todas', 'bookingfacil-reservas'); ?>
                </button>
            </div>

            <div class="wp-booking-camping-search-wrap">
                <input type="text" id="wp-booking-camping-search" placeholder="<?php esc_attr_e('🔍 Buscar por Parcela, Nombre, DNI, Patente...', 'bookingfacil-reservas'); ?>" />
                <button type="button" class="button" id="wp-booking-camping-search-clear" title="<?php esc_attr_e('Limpiar búsqueda', 'bookingfacil-reservas'); ?>">✕</button>
            </div>
        </div>

        <!-- PLANILLA DE REGISTRO INTERACTIVA -->
        <div class="wp-booking-camping-table-wrap">
            <table class="wp-booking-admin-table widefat striped wp-booking-camping-table">
                <thead>
                    <tr>
                        <th class="wbf-col-parcela"><?php esc_html_e('Parcela', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-estado"><?php esc_html_e('Estado', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-titular"><?php esc_html_e('Titular / Contacto', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-vehiculo"><?php esc_html_e('Vehículo', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-personas"><?php esc_html_e('Personas', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-periodo"><?php esc_html_e('Ingreso / Pago Hasta', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-financiero"><?php esc_html_e('Cobros & Saldos', 'bookingfacil-reservas'); ?></th>
                        <th class="wbf-col-acciones"><?php esc_html_e('Acciones', 'bookingfacil-reservas'); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-camping-table-body">
                    <tr>
                        <td colspan="8" class="wp-booking-camping-loading">
                            <span><?php esc_html_e('Cargando registros de parcelas...', 'bookingfacil-reservas'); ?></span>
                            <span class="wp-booking-admin-spinner"></span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- PAGINACIÓN -->
        <div class="wp-booking-camping-pagination" id="wp-booking-camping-pagination"></div>

    </div>

    <!-- MODAL 1: NUEVO INGRESO / EDITAR PARCELA (ESTRUCTURA A 3 COLUMNAS) -->
    <div id="wp-booking-camping-stay-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-camping-modal-large">
            <div class="wp-booking-admin-modal-header">
                <h3 id="wp-booking-camping-modal-title">⛺ <?php esc_html_e('Registrar Ingreso de Parcela', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-camping-modal-close">&times;</button>
            </div>
            <form id="wp-booking-camping-stay-form">
                <input type="hidden" id="wp-booking-cs-id" value="" />
                
                <div class="wp-booking-camping-form-grid-3col">
                    
                    <!-- COLUMNA 1: UBICACIÓN Y VEHÍCULO -->
                    <div class="wp-booking-modal-col">
                        <div class="wp-booking-camping-form-section">
                            <h4>📍 <?php esc_html_e('Ubicación en el Predio', 'bookingfacil-reservas'); ?></h4>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-parcel"><strong><?php esc_html_e('Parcela / Identificador *', 'bookingfacil-reservas'); ?></strong></label>
                                <input type="text" id="wp-booking-cs-parcel" required placeholder="<?php esc_attr_e('Ej: 80, Dormis 6, Parcela 12', 'bookingfacil-reservas'); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-sector"><?php esc_html_e('Sector / Zona (Opcional)', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-sector" placeholder="<?php esc_attr_e('Ej: Zona Río, Sector Bosque', 'bookingfacil-reservas'); ?>" />
                            </div>
                        </div>

                        <div class="wp-booking-camping-form-section" style="margin-top: 14px;">
                            <h4>🚗 <?php esc_html_e('Vehículo y Personas', 'bookingfacil-reservas'); ?></h4>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-veh-brand"><?php esc_html_e('Marca / Modelo Vehículo', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-veh-brand" placeholder="<?php esc_attr_e('Ej: Moto Honda, Ford Ranger', 'bookingfacil-reservas'); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-veh-plate"><?php esc_html_e('Patente / Matrícula', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-veh-plate" placeholder="<?php esc_attr_e('Ej: A 124 PVS, AH 977 DW', 'bookingfacil-reservas'); ?>" />
                            </div>
                            <div class="wp-booking-form-row-2">
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-adults"><?php esc_html_e('Mayores', 'bookingfacil-reservas'); ?></label>
                                    <input type="number" id="wp-booking-cs-adults" min="1" value="1" />
                                </div>
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-children"><?php esc_html_e('Menores', 'bookingfacil-reservas'); ?></label>
                                    <input type="number" id="wp-booking-cs-children" min="0" value="0" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- COLUMNA 2: DATOS DEL PASAJERO TITULAR -->
                    <div class="wp-booking-modal-col">
                        <div class="wp-booking-camping-form-section" style="height: 100%; box-sizing: border-box;">
                            <h4>👤 <?php esc_html_e('Datos del Pasajero Titular', 'bookingfacil-reservas'); ?></h4>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-dni"><strong><?php esc_html_e('D.N.I. / Documento *', 'bookingfacil-reservas'); ?></strong></label>
                                <div class="wp-booking-autocomplete-wrapper" style="position: relative;">
                                    <input type="text" id="wp-booking-cs-dni" required placeholder="<?php esc_attr_e('Ej: 30492662', 'bookingfacil-reservas'); ?>" autocomplete="off" />
                                    <div id="wp-booking-cs-dni-results" class="wp-booking-camping-dropdown-results" style="display:none;"></div>
                                </div>
                                <span class="wp-booking-hint"><?php esc_html_e('Autocompleta si ya visitó el predio.', 'bookingfacil-reservas'); ?></span>
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-name"><strong><?php esc_html_e('Nombre y Apellido *', 'bookingfacil-reservas'); ?></strong></label>
                                <div class="wp-booking-autocomplete-wrapper" style="position: relative;">
                                    <input type="text" id="wp-booking-cs-name" required placeholder="<?php esc_attr_e('Ej: Ruben Prioti', 'bookingfacil-reservas'); ?>" autocomplete="off" />
                                    <div id="wp-booking-cs-name-results" class="wp-booking-camping-dropdown-results" style="display:none;"></div>
                                </div>
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-phone"><?php esc_html_e('Teléfono / WhatsApp', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-phone" placeholder="<?php esc_attr_e('Ej: 3534253620', 'bookingfacil-reservas'); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-city"><?php esc_html_e('Localidad / Ciudad', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-city" placeholder="<?php esc_attr_e('Ej: Villa María', 'bookingfacil-reservas'); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-province"><?php esc_html_e('Provincia', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-province" placeholder="<?php esc_attr_e('Ej: Córdoba, Buenos Aires', 'bookingfacil-reservas'); ?>" />
                            </div>
                        </div>
                    </div>

                    <!-- COLUMNA 3: FECHAS, TARIFAS Y PAGO -->
                    <div class="wp-booking-modal-col">
                        <div class="wp-booking-camping-form-section" style="height: 100%; box-sizing: border-box;">
                            <h4>💵 <?php esc_html_e('Fechas y Cobro', 'bookingfacil-reservas'); ?></h4>
                            <div class="wp-booking-form-row-2">
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-entry"><strong><?php esc_html_e('Ingreso *', 'bookingfacil-reservas'); ?></strong></label>
                                    <input type="date" id="wp-booking-cs-entry" required value="<?php echo esc_attr($today); ?>" />
                                </div>
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-paid-until"><strong><?php esc_html_e('Pago Hasta *', 'bookingfacil-reservas'); ?></strong></label>
                                    <input type="date" id="wp-booking-cs-paid-until" required value="<?php echo esc_attr($today); ?>" />
                                </div>
                            </div>
                            <div class="wp-booking-form-row-2">
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-rate"><strong><?php esc_html_e('Tarifa Diaria *', 'bookingfacil-reservas'); ?></strong></label>
                                    <input type="number" id="wp-booking-cs-rate" step="0.01" min="0" required placeholder="0.00" />
                                </div>
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-total"><?php esc_html_e('Monto Total', 'bookingfacil-reservas'); ?></label>
                                    <input type="number" id="wp-booking-cs-total" step="0.01" min="0" placeholder="0.00" />
                                </div>
                            </div>
                            <div class="wp-booking-form-row-2">
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-initial-pay"><strong><?php esc_html_e('Cobro Inicial', 'bookingfacil-reservas'); ?></strong></label>
                                    <input type="number" id="wp-booking-cs-initial-pay" step="0.01" min="0" placeholder="0.00" />
                                </div>
                                <div class="wp-booking-form-col">
                                    <label for="wp-booking-cs-method"><?php esc_html_e('Medio Pago', 'bookingfacil-reservas'); ?></label>
                                    <select id="wp-booking-cs-method">
                                        <option value="efectivo">💵 Efectivo</option>
                                        <option value="transferencia">🏦 Transferencia</option>
                                        <option value="debito">💳 Débito</option>
                                        <option value="credito">💳 Crédito</option>
                                        <option value="mercadopago">📱 Mercado Pago</option>
                                    </select>
                                </div>
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-discount"><?php esc_html_e('Descuento / Observación', 'bookingfacil-reservas'); ?></label>
                                <input type="text" id="wp-booking-cs-discount" placeholder="<?php esc_attr_e('Ej: Efect 10% OFF, Seña', 'bookingfacil-reservas'); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-cs-notes"><?php esc_html_e('Notas de la parcela', 'bookingfacil-reservas'); ?></label>
                                <textarea id="wp-booking-cs-notes" rows="2" placeholder="<?php esc_attr_e('Ej: Carpa grande, gazebo...', 'bookingfacil-reservas'); ?>"></textarea>
                            </div>
                        </div>
                    </div>

                </div>

                <div class="wp-booking-admin-modal-footer">
                    <button type="button" class="button" id="wp-booking-cs-btn-cancel"><?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?></button>
                    <button type="submit" class="button button-primary" id="wp-booking-cs-btn-submit">💾 <?php esc_html_e('Guardar Ingreso', 'bookingfacil-reservas'); ?></button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL 2: REGISTRAR PAGO / EXTENDER ESTADÍA -->
    <div id="wp-booking-camping-pay-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-camping-modal-medium">
            <div class="wp-booking-admin-modal-header">
                <h3>💵 <?php esc_html_e('Registrar Pago / Extender Estadía', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-camping-pay-close">&times;</button>
            </div>
            <form id="wp-booking-camping-pay-form">
                <input type="hidden" id="wp-booking-pay-stay-id" value="" />
                
                <div class="wp-booking-pay-summary" id="wp-booking-pay-summary">
                    <!-- Dinámico: Parcela, Titular, Total, Pagado, Deuda -->
                </div>

                <div class="wp-booking-form-group">
                    <label for="wp-booking-pay-amount"><strong><?php esc_html_e('Monto a Cobrar ($) *', 'bookingfacil-reservas'); ?></strong></label>
                    <input type="number" id="wp-booking-pay-amount" step="0.01" min="0.01" required />
                </div>

                <div class="wp-booking-form-row-2">
                    <div>
                        <label for="wp-booking-pay-method"><?php esc_html_e('Medio de Pago *', 'bookingfacil-reservas'); ?></label>
                        <select id="wp-booking-pay-method" required>
                            <option value="efectivo">💵 <?php esc_html_e('Efectivo', 'bookingfacil-reservas'); ?></option>
                            <option value="transferencia">🏦 <?php esc_html_e('Transferencia Bancaria', 'bookingfacil-reservas'); ?></option>
                            <option value="debito">💳 <?php esc_html_e('Tarjeta Débito', 'bookingfacil-reservas'); ?></option>
                            <option value="credito">💳 <?php esc_html_e('Tarjeta Crédito', 'bookingfacil-reservas'); ?></option>
                            <option value="mercadopago">📱 <?php esc_html_e('Mercado Pago', 'bookingfacil-reservas'); ?></option>
                        </select>
                    </div>
                    <div>
                        <label for="wp-booking-pay-date"><?php esc_html_e('Fecha de Cobro *', 'bookingfacil-reservas'); ?></label>
                        <input type="date" id="wp-booking-pay-date" required value="<?php echo esc_attr($today); ?>" />
                    </div>
                </div>

                <div class="wp-booking-form-group">
                    <label for="wp-booking-pay-until-date"><?php esc_html_e('Extender "Pago Hasta" (Opcional)', 'bookingfacil-reservas'); ?></label>
                    <input type="date" id="wp-booking-pay-until-date" />
                    <span class="wp-booking-hint"><?php esc_html_e('Si este pago cubre días posteriores, actualiza la fecha aquí.', 'bookingfacil-reservas'); ?></span>
                </div>

                <div class="wp-booking-form-group">
                    <label for="wp-booking-pay-notes"><?php esc_html_e('Nota o Número de Comprobante', 'bookingfacil-reservas'); ?></label>
                    <input type="text" id="wp-booking-pay-notes" placeholder="<?php esc_attr_e('Ej: Transf. Santander #4491, Seña restante', 'bookingfacil-reservas'); ?>" />
                </div>

                <!-- Historial previo de pagos -->
                <div class="wp-booking-pay-history-section">
                    <h4>📋 <?php esc_html_e('Historial de Pagos de esta Parcela', 'bookingfacil-reservas'); ?></h4>
                    <div id="wp-booking-pay-history-list"></div>
                </div>

                <div class="wp-booking-admin-modal-footer">
                    <button type="button" class="button" id="wp-booking-pay-btn-cancel"><?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?></button>
                    <button type="submit" class="button button-primary">💵 <?php esc_html_e('Registrar Pago en Caja', 'bookingfacil-reservas'); ?></button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL 3: REPORTE DE INGRESOS ENTRE FECHAS -->
    <div id="wp-booking-camping-report-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-camping-modal-large">
            <div class="wp-booking-admin-modal-header">
                <h3>📊 <?php esc_html_e('Reporte de Ingresos de Camping y Parcelas', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-camping-report-close">&times;</button>
            </div>
            
            <div class="wp-booking-report-filter-bar">
                <div class="wp-booking-form-row-3">
                    <div>
                        <label for="wp-booking-rep-date-from"><?php esc_html_e('Desde:', 'bookingfacil-reservas'); ?></label>
                        <input type="date" id="wp-booking-rep-date-from" value="<?php echo esc_attr(current_time('Y-m-01')); ?>" />
                    </div>
                    <div>
                        <label for="wp-booking-rep-date-to"><?php esc_html_e('Hasta:', 'bookingfacil-reservas'); ?></label>
                        <input type="date" id="wp-booking-rep-date-to" value="<?php echo esc_attr($today); ?>" />
                    </div>
                    <div style="display: flex; align-items: flex-end; gap: 8px;">
                        <button type="button" class="button button-primary" id="wp-booking-rep-btn-filter">
                            🔍 <?php esc_html_e('Consultar', 'bookingfacil-reservas'); ?>
                        </button>
                        <button type="button" class="button" id="wp-booking-rep-btn-print">
                            🖨️ <?php esc_html_e('Imprimir', 'bookingfacil-reservas'); ?>
                        </button>
                    </div>
                </div>
            </div>

            <!-- RESULTADOS DEL REPORTE -->
            <div id="wp-booking-report-content" class="wp-booking-report-content">
                <div class="wp-booking-report-kpis">
                    <div class="wp-booking-report-kpi-box">
                        <span><?php esc_html_e('Total Recaudado en el Período', 'bookingfacil-reservas'); ?></span>
                        <strong id="wp-booking-rep-total-revenue">$0</strong>
                    </div>
                    <div class="wp-booking-report-kpi-box">
                        <span><?php esc_html_e('Cobros Realizados', 'bookingfacil-reservas'); ?></span>
                        <strong id="wp-booking-rep-count">0</strong>
                    </div>
                </div>

                <div class="wp-booking-report-methods" id="wp-booking-rep-methods-wrap">
                    <!-- Desglose por método de pago -->
                </div>

                <h4>📋 <?php esc_html_e('Detalle de Movimientos de Caja', 'bookingfacil-reservas'); ?></h4>
                <div class="wp-booking-report-table-wrap">
                    <table class="wp-booking-admin-table wp-booking-camping-report-table">
                        <thead>
                            <tr>
                                <th><?php esc_html_e('Fecha', 'bookingfacil-reservas'); ?></th>
                                <th><?php esc_html_e('Parcela', 'bookingfacil-reservas'); ?></th>
                                <th><?php esc_html_e('Acampante', 'bookingfacil-reservas'); ?></th>
                                <th><?php esc_html_e('Medio de Pago', 'bookingfacil-reservas'); ?></th>
                                <th><?php esc_html_e('Monto', 'bookingfacil-reservas'); ?></th>
                                <th><?php esc_html_e('Comprobante / Detalle', 'bookingfacil-reservas'); ?></th>
                            </tr>
                        </thead>
                        <tbody id="wp-booking-rep-table-body">
                            <!-- Filas dinámicas -->
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    </div>

    <!-- MODAL 4: CONFIRMACIÓN PARA FINALIZAR O REACTIVAR ESTADÍA -->
    <div id="wp-booking-camping-settle-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-camping-modal-confirm">
            <div class="wp-booking-admin-modal-header">
                <h3 id="wp-booking-settle-modal-title">🏁 <?php esc_html_e('Finalizar Estadía', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-settle-modal-close">&times;</button>
            </div>
            <div class="wp-booking-confirm-body">
                <div class="wp-booking-confirm-target" id="wp-booking-settle-target-info"></div>
                
                <div class="wp-booking-confirm-explain" id="wp-booking-settle-explain">
                    <p class="wp-confirm-question" id="wp-booking-settle-question"><strong><?php esc_html_e('¿Qué significa Finalizar la estadía?', 'bookingfacil-reservas'); ?></strong></p>
                    <p id="wp-booking-settle-desc"><?php esc_html_e('Indica el check-out o salida del pasajero del predio. La parcela quedará liberada para nuevos ingresos y este registro pasará a la lista de estadías finalizadas.', 'bookingfacil-reservas'); ?></p>
                </div>

                <div class="wp-booking-confirm-debt-alert" id="wp-booking-settle-debt-alert" style="display:none;">
                    ⚠️ <strong><?php esc_html_e('Atención: Saldo Pendiente', 'bookingfacil-reservas'); ?></strong>
                    <div id="wp-booking-settle-debt-msg"></div>
                </div>

                <div class="wp-booking-confirm-reversibility" id="wp-booking-settle-reversibility">
                    <p>🔄 <strong><?php esc_html_e('¿Se puede volver atrás?', 'bookingfacil-reservas'); ?></strong> <?php esc_html_e('Sí, esta acción es 100% reversible. Podrás reactivar la estadía en cualquier momento desde la pestaña "Finalizadas".', 'bookingfacil-reservas'); ?></p>
                </div>
            </div>
            <div class="wp-booking-admin-modal-footer">
                <button type="button" class="button" id="wp-booking-settle-btn-cancel"><?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?></button>
                <button type="button" class="button button-primary" id="wp-booking-settle-btn-confirm">
                    🏁 <?php esc_html_e('Sí, Finalizar Estadía', 'bookingfacil-reservas'); ?>
                </button>
            </div>
        </div>
    </div>
    <?php
}
