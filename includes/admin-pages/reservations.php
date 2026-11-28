<?php
/**
 * Reservations Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_reservations_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">📅 <?php esc_html_e( 'Reservas y Bloqueos', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Centra la gestión en reservas futuras, en curso y con deuda. Accede al histórico saldado cuando lo necesites.', 'bookingfacil-reservas' ); ?></p>

        <div class="wp-booking-tab-content wbf-style-0132c7ed">
            <div class="wp-booking-admin-actions wbf-style-0228f901">
                <h2 class="wbf-style-e2b74ba6"><?php esc_html_e( 'Panel de Reservas', 'bookingfacil-reservas' ); ?></h2>
                <div class="wbf-style-c6235d4d">
                    <button type="button" class="button button-primary wp-booking-btn-success" id="wp-booking-add-manual-booking-btn">🛎️ <?php esc_html_e( 'Nueva Reserva (Mostrador)', 'bookingfacil-reservas' ); ?></button>
                    <button type="button" class="button button-secondary" id="wp-booking-add-block-btn">🔒 <?php esc_html_e( 'Registrar Bloqueo Manual', 'bookingfacil-reservas' ); ?></button>

                    <div class="wp-booking-view-toggle wbf-style-14a875af">
                        <button type="button" class="button active-view wbf-style-da1a84b8" id="wp-booking-toggle-list">📋
                            <?php esc_html_e( 'Lista', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="button wbf-style-feac7342" id="wp-booking-toggle-calendar">📅
                            <?php esc_html_e( 'Calendario', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>
            </div>

            <!-- TARJETAS DE KPIs INTERACTIVAS -->
            <div class="wp-booking-kpi-cards wbf-style-59ac91e3">
                <div class="wp-booking-kpi-card active-kpi-card wbf-style-eb14b98f" id="wp-booking-kpi-all">
                    <div class="wbf-style-2bc2bc36"><?php esc_html_e( 'Todas las Reservas', 'bookingfacil-reservas' ); ?></div>
                    <div id="wp-booking-kpi-all-count" class="wbf-style-802e94a2">0</div>
                    <div class="wbf-style-953d993f">📋</div>
                </div>
                <div class="wp-booking-kpi-card wbf-style-eb14b98f" id="wp-booking-kpi-unassigned">
                    <div class="wbf-style-2bc2bc36">⚠️ <?php esc_html_e( 'Sin Asignar', 'bookingfacil-reservas' ); ?></div>
                    <div id="wp-booking-kpi-unassigned-count" class="wbf-style-98378377">0</div>
                    <div class="wbf-style-953d993f">🔑</div>
                </div>
                <div class="wp-booking-kpi-card wbf-style-eb14b98f" id="wp-booking-kpi-pending">
                    <div class="wbf-style-2bc2bc36">💰 <?php esc_html_e( 'Pendientes de Pago', 'bookingfacil-reservas' ); ?></div>
                    <div id="wp-booking-kpi-pending-count" class="wbf-style-26ab5de2">0</div>
                    <div class="wbf-style-953d993f">💸</div>
                </div>
                <div class="wp-booking-kpi-card wbf-style-eb14b98f" id="wp-booking-kpi-blocked">
                    <div class="wbf-style-2bc2bc36">🔒 <?php esc_html_e( 'Bloqueos Manuales', 'bookingfacil-reservas' ); ?></div>
                    <div id="wp-booking-kpi-blocked-count" class="wbf-style-30b1bdce">0</div>
                    <div class="wbf-style-953d993f">🔒</div>
                </div>
            </div>

            <!-- BARRA DE BÚSQUEDA Y FILTROS -->
            <div class="wp-booking-filters-bar wbf-style-ebcd1131">
                <div class="wbf-style-8ea1995e">
                    <input type="text" id="wp-booking-search-input"
                        placeholder="🔍 <?php esc_attr_e( 'Buscar por huésped, email, teléfono o ID...', 'bookingfacil-reservas' ); ?>" class="wbf-style-787942be" />
                </div>
                <div>
                    <select id="wp-booking-view-select" class="wbf-style-1f4a39a5">
                        <option value="important" selected class="wbf-style-8f8111c7"><?php esc_html_e( 'Activas (Próximas, en curso o con deuda)', 'bookingfacil-reservas' ); ?></option>
                        <option value="all" class="wbf-style-8f8111c7"><?php esc_html_e( 'Todas (incluye histórico)', 'bookingfacil-reservas' ); ?></option>
                        <option value="future" class="wbf-style-8f8111c7"><?php esc_html_e( 'Próximas', 'bookingfacil-reservas' ); ?></option>
                        <option value="current" class="wbf-style-8f8111c7"><?php esc_html_e( 'En curso', 'bookingfacil-reservas' ); ?></option>
                        <option value="debt" class="wbf-style-8f8111c7"><?php esc_html_e( 'Con deuda', 'bookingfacil-reservas' ); ?></option>
                        <option value="history" class="wbf-style-8f8111c7"><?php esc_html_e( 'Histórico', 'bookingfacil-reservas' ); ?></option>
                    </select>
                </div>
                <div>
                    <select id="wp-booking-filter-status-select" class="wbf-style-3d3dcfc1">
                        <option value="" class="wbf-style-8f8111c7"><?php esc_html_e( 'Todos los Estados', 'bookingfacil-reservas' ); ?></option>
                        <option value="pending_payment" class="wbf-style-8f8111c7"><?php esc_html_e( 'Pendiente de Pago', 'bookingfacil-reservas' ); ?></option>
                        <option value="confirmed" class="wbf-style-8f8111c7"><?php esc_html_e( 'Confirmadas', 'bookingfacil-reservas' ); ?></option>
                        <option value="blocked" class="wbf-style-8f8111c7"><?php esc_html_e( 'Bloqueos', 'bookingfacil-reservas' ); ?></option>
                        <option value="cancelled" class="wbf-style-8f8111c7"><?php esc_html_e( 'Canceladas', 'bookingfacil-reservas' ); ?></option>
                    </select>
                </div>
                <div>
                    <select id="wp-booking-filter-unit-select" class="wbf-style-ecc43f64">
                        <option value="" class="wbf-style-8f8111c7"><?php esc_html_e( 'Todas las Unidades', 'bookingfacil-reservas' ); ?></option>
                    </select>
                </div>
                <div class="wp-booking-date-filter-wrap">
                    <label for="wp-booking-filter-date-from" class="wp-booking-date-filter-label"><?php esc_html_e( 'Desde:', 'bookingfacil-reservas' ); ?></label>
                    <input type="date" id="wp-booking-filter-date-from" class="wp-booking-date-filter-input" title="<?php esc_attr_e( 'Fecha de ingreso desde', 'bookingfacil-reservas' ); ?>" />
                </div>
                <div class="wp-booking-date-filter-wrap">
                    <label for="wp-booking-filter-date-to" class="wp-booking-date-filter-label"><?php esc_html_e( 'Hasta:', 'bookingfacil-reservas' ); ?></label>
                    <input type="date" id="wp-booking-filter-date-to" class="wp-booking-date-filter-input" title="<?php esc_attr_e( 'Fecha de ingreso hasta', 'bookingfacil-reservas' ); ?>" />
                </div>
                <button type="button" class="button wbf-style-8fdc7fbe" id="wp-booking-clear-filters-btn"><?php esc_html_e( 'Limpiar', 'bookingfacil-reservas' ); ?></button>
                <button type="button" class="button" id="wp-booking-print-list-btn">🖨️ <?php esc_html_e( 'Imprimir / PDF', 'bookingfacil-reservas' ); ?></button>
            </div>

            <!-- VISTA LISTA -->
            <div id="wp-booking-reservations-list-view">
                <table class="wp-booking-admin-table widefat striped">
                    <thead>
                        <tr>
                            <th class="wbf-style-588c2dd8"><?php esc_html_e( 'ID Reserva', 'bookingfacil-reservas' ); ?></th>
                            <th><?php esc_html_e( 'Alojamiento', 'bookingfacil-reservas' ); ?></th>
                            <th><?php esc_html_e( 'Datos del Huésped', 'bookingfacil-reservas' ); ?></th>
                            <th><?php esc_html_e( 'Fechas (Ingreso / Egreso)', 'bookingfacil-reservas' ); ?></th>
                            <th><?php esc_html_e( 'Precio Total', 'bookingfacil-reservas' ); ?></th>
                            <th><?php esc_html_e( 'Estado y Pago', 'bookingfacil-reservas' ); ?></th>
                            <th class="wbf-style-21b9fcfc"><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                        </tr>
                    </thead>
                    <tbody id="wp-booking-bookings-list">
                        <tr>
                            <td colspan="7"><?php esc_html_e( 'Cargando historial de reservas...', 'bookingfacil-reservas' ); ?></td>
                        </tr>
                    </tbody>
                </table>
                <div id="wp-booking-reservations-pagination" class="wp-booking-reservations-pagination"></div>
            </div>

            <!-- VISTA CALENDARIO -->
            <div id="wp-booking-reservations-calendar-view" class="wbf-style-224b51a7">
                <!-- Calendario interactivo -->
                <div class="wp-booking-calendar-controls wbf-style-aa616725">
                    <div class="wbf-style-b131259d">
                        <button type="button" class="button" id="wp-booking-cal-prev-btn">◀ <?php esc_html_e( 'Anterior', 'bookingfacil-reservas' ); ?></button>
                        <span id="wp-booking-cal-month-title" class="wbf-style-6fa66aa4"><?php esc_html_e( 'Mes Año', 'bookingfacil-reservas' ); ?></span>
                        <button type="button" class="button" id="wp-booking-cal-next-btn"><?php esc_html_e( 'Siguiente', 'bookingfacil-reservas' ); ?> ▶</button>
                        <button type="button" class="button" id="wp-booking-cal-today-btn"><?php esc_html_e( 'Hoy', 'bookingfacil-reservas' ); ?></button>
                        <div class="wbf-cal-zoom-group" role="group" aria-label="<?php esc_attr_e( 'Ventana de días', 'bookingfacil-reservas' ); ?>">
                            <button type="button" class="wbf-cal-zoom-btn" data-window="7"><?php esc_html_e( '7 días', 'bookingfacil-reservas' ); ?></button>
                            <button type="button" class="wbf-cal-zoom-btn" data-window="15"><?php esc_html_e( '15 días', 'bookingfacil-reservas' ); ?></button>
                            <button type="button" class="wbf-cal-zoom-btn is-active" data-window="month"><?php esc_html_e( 'Mes', 'bookingfacil-reservas' ); ?></button>
                        </div>
                    </div>
                    <div class="wbf-style-e566b69a">
                        <span class="wbf-style-37e43dcd"><span class="wbf-style-e00f7e1c"></span>
                            <?php esc_html_e( 'Confirmadas', 'bookingfacil-reservas' ); ?></span>
                        <span class="wbf-style-37e43dcd"><span class="wbf-style-6143a74b"></span>
                            <?php esc_html_e( 'Pendientes', 'bookingfacil-reservas' ); ?></span>
                        <span class="wbf-style-37e43dcd"><span class="wbf-style-9e42df78"></span>
                            <?php esc_html_e( 'Bloqueos', 'bookingfacil-reservas' ); ?></span>
                    </div>
                </div>

                <!-- Barra de reservas pendientes de asignación física -->
                <div id="wp-booking-pending-assignment-bar" class="wbf-style-3bc00dc6">
                    <div class="wbf-style-e8d45797">
                        <strong class="wbf-style-19fa9440">⚠️ <?php esc_html_e( 'Reservas confirmadas/pendientes sin unidad física asignada:', 'bookingfacil-reservas' ); ?></strong>
                        <div id="wp-booking-pending-assignment-list" class="wbf-style-9551b6c4">
                            <!-- Dinámico -->
                        </div>
                    </div>
                </div>

                <!-- Contenedor scrollable del Grid -->
                <div class="wp-booking-scheduler-container wbf-style-e293b72f">
                    <!-- Renderizado vía JS -->
                </div>
            </div>
        </div>

    <!-- MODAL: CREAR BLOQUEO DE FECHAS -->
    <div id="wp-booking-block-modal" class="wp-booking-admin-modal">
        <div class="wp-booking-admin-modal-content wbf-style-2383b5f1">
            <span class="wp-booking-admin-modal-close">&times;</span>
            <h2><?php esc_html_e( 'Bloquear Disponibilidad', 'bookingfacil-reservas' ); ?></h2>
            <p><?php esc_html_e( 'Bloquea fechas en el calendario para inhabilitar temporalmente las reservas online.', 'bookingfacil-reservas' ); ?></p>
            <hr>
            <br>
            <div id="wp-booking-block-feedback" class="wbf-style-224b51a7"></div>

            <form id="wp-booking-block-form">
                <div class="wp-booking-form-group wbf-style-b0473a88">
                    <label for="wp-booking-block-property-id"><?php esc_html_e( 'Alojamiento a Bloquear *', 'bookingfacil-reservas' ); ?></label>
                    <select id="wp-booking-block-property-id" required>
                        <!-- Dinámico -->
                    </select>
                </div>

                <div class="wp-booking-form-group wbf-style-b0473a88">
                    <label for="wp-booking-block-quantity"><?php esc_html_e( 'Cantidad a Bloquear *', 'bookingfacil-reservas' ); ?></label>
                    <input type="number" id="wp-booking-block-quantity" min="1" value="1" required class="wbf-style-199b6f0e" />
                    <span id="wp-booking-block-quantity-help" class="wbf-style-36d239b6"></span>
                </div>

                <div class="wp-booking-form-row">
                    <div class="wp-booking-form-group">
                        <label for="wp-booking-block-checkin"><?php esc_html_e( 'Fecha Desde *', 'bookingfacil-reservas' ); ?></label>
                        <input type="date" id="wp-booking-block-checkin" required />
                    </div>
                    <div class="wp-booking-form-group">
                        <label for="wp-booking-block-checkout"><?php esc_html_e( 'Fecha Hasta *', 'bookingfacil-reservas' ); ?></label>
                        <input type="date" id="wp-booking-block-checkout" required />
                    </div>
                </div>

                <button type="submit" class="button button-primary wbf-style-199b6f0e"><?php esc_html_e( 'Crear Bloqueo', 'bookingfacil-reservas' ); ?></button>
            </form>
        </div>
    </div>

    <!-- MODAL: ASIGNAR UNIDAD FÍSICA Y GESTIÓN DE PAGO (FOLIO) -->
    <div id="wp-booking-assign-unit-modal" class="wp-booking-admin-modal">
        <div class="wp-booking-admin-modal-content wbf-style-47f3d7d8">
            <span class="wp-booking-admin-modal-close wbf-style-ed495176" id="wp-booking-assign-modal-close">&times;</span>
            <h2 class="wbf-style-fab91f70"><?php esc_html_e( 'Gestión de Reserva & Cuenta Corriente', 'bookingfacil-reservas' ); ?></h2>
            <p class="wbf-style-ddc7ee00"><?php esc_html_e( 'Administra los detalles de estadía, asignación física y transacciones financieras del folio de reserva.', 'bookingfacil-reservas' ); ?></p>
            <hr class="wbf-style-7002f9ca">
            
            <div id="wp-booking-assign-feedback" class="wbf-style-3e5d36cc"></div>

            <!-- Layout Principal de 2 Columnas para Pantallas Anchas -->
            <div class="wp-booking-assign-columns-wrap wbf-style-903f57c1">
                
                <!-- COLUMNA 1: OPERACIONES Y DETALLES (IZQUIERDA - ANCHO FIJO COMPACTO) -->
                <div class="wbf-style-9aeed927">
                    
                    <!-- Ficha: Detalles y Asignación de Unidad -->
                    <div class="wbf-style-11b6e5bc">
                        <h3 class="wbf-style-46386530">📋 <?php esc_html_e( 'Detalles de Estadía', 'bookingfacil-reservas' ); ?></h3>
                        <form id="wp-booking-assign-form">
                            <input type="hidden" id="wp-booking-assign-booking-id" value="" />

                            <div class="wbf-style-18a650e6">
                                <p class="wbf-style-94cbbe9d"><strong><?php esc_html_e( 'Huésped:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-assign-guest-name">-</span></p>
                                <p class="wbf-style-94cbbe9d"><strong><?php esc_html_e( 'Alojamiento:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-assign-unit-type">-</span></p>
                                <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Cantidad reservada:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-assign-qty-label">1 unidad</span></p>
                            </div>

                            <!-- Vista de solo lectura de fechas (Por defecto) -->
                            <div id="wp-booking-dates-view-box" class="wp-booking-dates-summary-card">
                                <div class="wp-booking-dates-summary-row">
                                    <div>
                                        <span class="wp-booking-dates-label"><?php esc_html_e( 'Check-in (Entrada):', 'bookingfacil-reservas' ); ?></span>
                                        <strong id="wp-booking-lbl-checkin" class="wp-booking-dates-val">-</strong>
                                    </div>
                                    <div>
                                        <span class="wp-booking-dates-label"><?php esc_html_e( 'Check-out (Salida):', 'bookingfacil-reservas' ); ?></span>
                                        <strong id="wp-booking-lbl-checkout" class="wp-booking-dates-val">-</strong>
                                    </div>
                                </div>
                                <div class="wp-booking-dates-summary-sub">
                                    <span id="wp-booking-lbl-nights-count">-</span>
                                    <button type="button" class="button button-small" id="wp-booking-toggle-date-change-btn">
                                        📅 <?php esc_html_e( 'Modificar Fechas / Cantidad', 'bookingfacil-reservas' ); ?>
                                    </button>
                                </div>
                            </div>

                            <!-- Panel desplegable de modificación de fechas y cantidad (Oculto por defecto) -->
                            <div id="wp-booking-dates-edit-box" class="wp-booking-dates-edit-card wp-booking-hidden">
                                <div class="wbf-style-6e620cc0">
                                    <div class="wp-booking-form-group wbf-style-81ae5464">
                                        <label for="wp-booking-assign-checkin" class="wbf-style-465a5a4f"><?php esc_html_e( 'Nuevo Check-in *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="date" id="wp-booking-assign-checkin" class="wbf-style-02ebd812" />
                                    </div>
                                    <div class="wp-booking-form-group wbf-style-81ae5464">
                                        <label for="wp-booking-assign-checkout" class="wbf-style-465a5a4f"><?php esc_html_e( 'Nuevo Check-out *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="date" id="wp-booking-assign-checkout" class="wbf-style-02ebd812" />
                                    </div>
                                </div>

                                <div class="wp-booking-form-group wbf-style-81ae5464" style="margin-top: 10px;">
                                    <label for="wp-booking-assign-qty" class="wbf-style-465a5a4f"><?php esc_html_e( 'Cantidad de Unidades *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-assign-qty" min="1" value="1" class="wbf-style-02ebd812" />
                                    <small style="display:block;margin-top:4px;font-size:11px;color:#94a3b8;"><?php esc_html_e( 'Modificá este valor si el huésped reservó unidades de más por error. El importe total se recalculará automáticamente.', 'bookingfacil-reservas' ); ?></small>
                                </div>

                                <!-- Vista previa de cotización / diferencia de precio -->
                                <div id="wp-booking-change-preview" class="wbf-style-6b3fcc8e"></div>

                                <div class="wp-booking-dates-edit-actions">
                                    <button type="button" class="button button-primary button-small" id="wp-booking-apply-date-change-btn">
                                        💾 <?php esc_html_e( 'Aplicar Cambios y Recalcular', 'bookingfacil-reservas' ); ?>
                                    </button>
                                    <button type="button" class="button button-small" id="wp-booking-cancel-date-change-btn">
                                        <?php esc_html_e( 'Cancelar', 'bookingfacil-reservas' ); ?>
                                    </button>
                                </div>
                            </div>

                            <!-- Asignar Unidad Física -->
                            <div class="wp-booking-form-group wbf-style-b0473a88 wp-booking-mt-15">
                                <label for="wp-booking-assign-physical-unit" class="wbf-style-16fa3e7d"><?php esc_html_e( 'Asignar Unidad Física *', 'bookingfacil-reservas' ); ?></label>
                                <select id="wp-booking-assign-physical-unit" required class="wbf-style-48c62ea1">
                                    <option value=""><?php esc_html_e( 'Cargando unidades disponibles...', 'bookingfacil-reservas' ); ?></option>
                                </select>
                                <p class="description wbf-style-d8ba5780"><?php esc_html_e( 'Se muestran únicamente las unidades libres en estas fechas específicas.', 'bookingfacil-reservas' ); ?></p>
                            </div>

                            <div class="wbf-style-9eec4fd3">
                                <button type="submit" class="button button-primary button-large wbf-style-99e2ea18">💾 <?php esc_html_e( 'Guardar Asignación', 'bookingfacil-reservas' ); ?></button>
                                <button type="button" id="wp-booking-cancel-booking-btn" class="button button-link-delete button-large wbf-style-77eba5f9">❌ <?php esc_html_e( 'Cancelar Reserva', 'bookingfacil-reservas' ); ?></button>
                            </div>
                        </form>
                    </div>

                    <!-- Ficha: Datos del Huésped -->
                    <div id="wp-booking-guest-details-card" class="wbf-style-747c392f">
                        <h3 class="wbf-style-3390d001">👤 <?php esc_html_e( 'Datos del Huésped', 'bookingfacil-reservas' ); ?></h3>
                        
                        <!-- Panel de visualización de datos -->
                        <div id="wp-booking-guest-view-mode" class="wbf-style-e4a68c38">
                            <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Nombre:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-guest-lbl-name">-</span></p>
                            <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Email:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-guest-lbl-email">-</span></p>
                            <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'WhatsApp:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-guest-lbl-phone">-</span></p>
                            <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Documento:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-guest-lbl-doc">-</span></p>
                            <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Notas:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-guest-lbl-notes" class="wbf-style-0497a12a">-</span></p>
                            
                            <button type="button" id="wp-booking-guest-edit-btn" class="button wbf-style-3ec0ff41">✏️ <?php esc_html_e( 'Editar Perfil', 'bookingfacil-reservas' ); ?></button>
                        </div>

                        <!-- Panel de edición de datos (oculto por defecto) -->
                        <form id="wp-booking-guest-edit-form" class="wbf-style-3b2e601f">
                            <input type="hidden" id="wp-booking-guest-edit-id" value="" />
                            
                            <div class="wp-booking-form-group wbf-style-c42e0ec4">
                                <label class="wbf-style-89c2ecda"><?php esc_html_e( 'Nombre y Apellido *', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-guest-edit-name" required class="wbf-style-f3a06284" />
                            </div>

                            <div class="wp-booking-form-group wbf-style-c42e0ec4">
                                <label class="wbf-style-89c2ecda"><?php esc_html_e( 'Correo Electrónico *', 'bookingfacil-reservas' ); ?></label>
                                <input type="email" id="wp-booking-guest-edit-email" required class="wbf-style-f3a06284" />
                            </div>

                            <div class="wp-booking-form-group wbf-style-c42e0ec4">
                                <label class="wbf-style-89c2ecda"><?php esc_html_e( 'WhatsApp / Teléfono', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-guest-edit-phone" class="wbf-style-f3a06284" />
                            </div>

                            <div class="wbf-style-13262f5a">
                                <div class="wp-booking-form-group wbf-style-c3904aeb">
                                    <label class="wbf-style-89c2ecda"><?php esc_html_e( 'Tipo Doc.', 'bookingfacil-reservas' ); ?></label>
                                    <select id="wp-booking-guest-edit-doctype" class="wbf-style-c6b797aa">
                                        <option value=""><?php esc_html_e( 'DNI (Argentina)', 'bookingfacil-reservas' ); ?></option>
                                        <option value="Pasaporte"><?php esc_html_e( 'Pasaporte', 'bookingfacil-reservas' ); ?></option>
                                        <option value="RUT"><?php esc_html_e( 'RUT', 'bookingfacil-reservas' ); ?></option>
                                        <option value="Otro"><?php esc_html_e( 'Otro', 'bookingfacil-reservas' ); ?></option>
                                    </select>
                                </div>
                                <div class="wp-booking-form-group wbf-style-6fa64c39">
                                    <label class="wbf-style-89c2ecda"><?php esc_html_e( 'Nro Documento', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-guest-edit-docnumber" class="wbf-style-f3a06284" />
                                </div>
                            </div>

                            <div class="wp-booking-form-group wbf-style-c42e0ec4">
                                <label class="wbf-style-89c2ecda"><?php esc_html_e( 'Notas Internas', 'bookingfacil-reservas' ); ?></label>
                                <textarea id="wp-booking-guest-edit-notes" rows="2" class="wbf-style-f3a06284"></textarea>
                            </div>

                            <div class="wbf-style-d2eb2db6">
                                <button type="submit" class="button button-primary wbf-style-bf416f9c">💾 <?php esc_html_e( 'Guardar', 'bookingfacil-reservas' ); ?></button>
                                <button type="button" id="wp-booking-guest-edit-cancel" class="button wbf-style-49cdf874"><?php esc_html_e( 'Cancelar', 'bookingfacil-reservas' ); ?></button>
                            </div>
                        </form>
                    </div>

                </div>

                <!-- COLUMNA 2: GESTIÓN FINANCIERA (DERECHA - COMPLETA Y DETALLADA) -->
                <div class="wbf-style-2a8361c8">
                    
                    <!-- Ficha: Saldos y Registrar Cobros -->
                    <div class="wbf-style-11b6e5bc">
                        <h3 class="wbf-style-70f82afd">💰 <?php esc_html_e( 'Registrar Cobro', 'bookingfacil-reservas' ); ?></h3>
                        
                        <!-- Panel de Saldos Financieros en Fila Horizontal -->
                        <div class="wbf-style-5dc5d583">
                            <div class="wbf-style-45bec54a">
                                <span class="wbf-style-3dd12900"><?php esc_html_e( 'Alojamiento', 'bookingfacil-reservas' ); ?></span>
                                <strong id="wp-booking-folio-subtotal" class="wbf-style-87c78a5d">-</strong>
                            </div>
                            <div class="wbf-style-45bec54a">
                                <span class="wbf-style-3dd12900"><?php esc_html_e( 'Extras', 'bookingfacil-reservas' ); ?></span>
                                <strong id="wp-booking-folio-extras" class="wbf-style-640f7135">-</strong>
                            </div>
                            <div class="wbf-style-45bec54a">
                                <span class="wbf-style-3dd12900"><?php esc_html_e( 'Total', 'bookingfacil-reservas' ); ?></span>
                                <strong id="wp-booking-folio-total" class="wbf-style-87c78a5d">-</strong>
                            </div>
                            <div class="wbf-style-45bec54a">
                                <span class="wbf-style-3dd12900"><?php esc_html_e( 'Pagado', 'bookingfacil-reservas' ); ?></span>
                                <strong id="wp-booking-folio-paid" class="wbf-style-9416e392">-</strong>
                            </div>
                            <div id="wp-booking-folio-balance-card" class="wbf-style-ec73425c">
                                <span id="wp-booking-folio-balance-title" class="wbf-style-8cc47986"><?php esc_html_e( 'Saldo', 'bookingfacil-reservas' ); ?></span>
                                <strong id="wp-booking-folio-balance" class="wbf-style-beab5831">-</strong>
                            </div>
                        </div>

                        <!-- Acciones de Exportación de Folio -->
                        <div class="wbf-style-675b7c7c">
                            <button type="button" id="wp-booking-export-whatsapp" class="button wbf-style-58e0f009">
                                <span class="wbf-style-267f6d50">💬</span> <?php esc_html_e( 'Enviar por WhatsApp', 'bookingfacil-reservas' ); ?>
                            </button>
                            <button type="button" id="wp-booking-export-print" class="button wbf-style-4914b7c4">
                                <span class="wbf-style-267f6d50">🖨️</span> <?php esc_html_e( 'Imprimir / PDF', 'bookingfacil-reservas' ); ?>
                            </button>
                        </div>

                        <!-- Formulario de Registro de Pago (Compacto en 2 columnas paralelas) -->
                        <div class="wbf-style-fa1f353e">
                            <h4 class="wbf-style-8d66a66d">➕ <?php esc_html_e( 'Cargar Pago Manual', 'bookingfacil-reservas' ); ?></h4>
                            <form id="wp-booking-add-payment-form">
                                <div class="wbf-style-d0644baa">
                                    <div class="wp-booking-form-group wbf-style-b470b341">
                                        <label for="wp-booking-payment-amount" class="wbf-style-465a5a4f"><?php esc_html_e( 'Monto *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="number" id="wp-booking-payment-amount" step="0.01" min="0.01" required class="wbf-style-2c952b56" />
                                    </div>
                                    <div class="wp-booking-form-group wbf-style-b470b341">
                                        <label for="wp-booking-payment-method" class="wbf-style-465a5a4f"><?php esc_html_e( 'Método *', 'bookingfacil-reservas' ); ?></label>
                                        <select id="wp-booking-payment-method" required class="wbf-style-63cf7cef">
                                            <option value="efectivo" class="wbf-style-558c8cf8"><?php esc_html_e( 'Efectivo', 'bookingfacil-reservas' ); ?></option>
                                            <option value="transferencia" class="wbf-style-558c8cf8"><?php esc_html_e( 'Transferencia Bancaria', 'bookingfacil-reservas' ); ?></option>
                                            <option value="tarjeta" class="wbf-style-558c8cf8"><?php esc_html_e( 'Tarjeta Crédito/Débito', 'bookingfacil-reservas' ); ?></option>
                                            <option value="mercadopago" class="wbf-style-558c8cf8"><?php esc_html_e( 'MercadoPago', 'bookingfacil-reservas' ); ?></option>
                                        </select>
                                    </div>
                                </div>
                                <div class="wbf-style-20e43040">
                                    <div class="wp-booking-form-group wbf-style-b470b341">
                                        <label for="wp-booking-payment-ref" class="wbf-style-465a5a4f"><?php esc_html_e( 'Ref/Comprobante', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-payment-ref" placeholder="<?php esc_attr_e( 'Ej: Transf #84729', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56" />
                                    </div>
                                    <div class="wp-booking-form-group wbf-style-b470b341">
                                        <label for="wp-booking-payment-notes" class="wbf-style-465a5a4f"><?php esc_html_e( 'Notas', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-payment-notes" placeholder="<?php esc_attr_e( 'WhatsApp / Obs / Quien pagó', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56" />
                                    </div>
                                </div>
                                <button type="submit" class="button button-secondary wbf-style-b924e922"><?php esc_html_e( 'Registrar Pago', 'bookingfacil-reservas' ); ?></button>
                            </form>
                        </div>
                    </div>

                    <!-- Ficha: Historial de Transacciones (Folio) -->
                    <div id="wp-booking-folio-section-history" class="wbf-style-c8c72247">
                        <h3 class="wbf-style-70f82afd">🕒 <?php esc_html_e( 'Historial de Transacciones (Folio)', 'bookingfacil-reservas' ); ?></h3>
                        
                        <div class="wbf-style-8671c72a">
                            <table class="wp-booking-admin-table wbf-style-e6b8144d" id="wp-booking-folio-payments-table">
                                <thead>
                                    <tr class="wbf-style-fa28fc2c">
                                        <th class="wbf-style-27b6938c"><?php esc_html_e( 'Fecha', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-27b6938c"><?php esc_html_e( 'Método', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-27b6938c"><?php esc_html_e( 'Ref/Notas', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-ac6c3dfb"><?php esc_html_e( 'Monto', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-f595fbae"><?php esc_html_e( 'Acción', 'bookingfacil-reservas' ); ?></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td colspan="5" class="wbf-style-2bca2cea"><?php esc_html_e( 'No hay pagos registrados para esta reserva.', 'bookingfacil-reservas' ); ?></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Ficha: Consumos y Cargos Extras (Folio) -->
                    <div id="wp-booking-folio-section-charges" class="wbf-style-c8c72247">
                        <h3 class="wbf-style-70f82afd">🍽️ <?php esc_html_e( 'Consumos / Cargos Extras', 'bookingfacil-reservas' ); ?></h3>
                        
                        <!-- Formulario para agregar consumo (Compacto horizontal) -->
                        <form id="wp-booking-add-charge-form" class="wbf-style-b6395ddd">
                            <h4 class="wbf-style-18d600d9">➕ <?php esc_html_e( 'Registrar Consumo Extra', 'bookingfacil-reservas' ); ?></h4>
                            <div class="wbf-style-f6a1aef4">
                                <div class="wp-booking-form-group wbf-style-1e6abef2">
                                    <label for="wp-booking-charge-concept" class="wbf-style-465a5a4f"><?php esc_html_e( 'Concepto *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-charge-concept" placeholder="<?php esc_attr_e( 'Ej: Consumo Frigobar', 'bookingfacil-reservas' ); ?>" required class="wbf-style-2c952b56" />
                                </div>
                                <div class="wp-booking-form-group wbf-style-434cbe21">
                                    <label for="wp-booking-charge-price" class="wbf-style-465a5a4f"><?php esc_html_e( 'Precio *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-charge-price" step="0.01" min="0.00" placeholder="0.00" required class="wbf-style-2c952b56" />
                                </div>
                                <div class="wp-booking-form-group wbf-style-ee70225e">
                                    <label for="wp-booking-charge-qty" class="wbf-style-465a5a4f"><?php esc_html_e( 'Cant. *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-charge-qty" min="1" value="1" required class="wbf-style-2c952b56" />
                                </div>
                                <button type="submit" class="button button-secondary wbf-style-5bcd14a8"><?php esc_html_e( 'Cargar', 'bookingfacil-reservas' ); ?></button>
                            </div>
                        </form>

                        <div class="wbf-style-8671c72a">
                            <table class="wp-booking-admin-table wbf-style-e6b8144d" id="wp-booking-folio-charges-table">
                                <thead>
                                    <tr class="wbf-style-fa28fc2c">
                                        <th class="wbf-style-27b6938c"><?php esc_html_e( 'Fecha', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-27b6938c"><?php esc_html_e( 'Concepto', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-ac6c3dfb"><?php esc_html_e( 'Precio', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-b8bc1923"><?php esc_html_e( 'Cant.', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-ac6c3dfb"><?php esc_html_e( 'Subtotal', 'bookingfacil-reservas' ); ?></th>
                                        <th class="wbf-style-f595fbae"><?php esc_html_e( 'Acción', 'bookingfacil-reservas' ); ?></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td colspan="6" class="wbf-style-2bca2cea"><?php esc_html_e( 'No hay consumos extras registrados para esta reserva.', 'bookingfacil-reservas' ); ?></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <!-- FILA INFERIOR 100% ANCHO: Ocupantes / Libro de Pasajeros (Ley 18.828) -->
            <div id="wp-booking-occupants-card" class="wbf-style-747c392f wp-booking-occupants-card wp-booking-occupants-card-fullwidth">
                <div class="wp-booking-occupants-header">
                    <div>
                        <h3 class="wbf-style-3390d001 wp-booking-occupants-title">👥 <?php esc_html_e( 'Ocupantes / Pasajeros (Ley 18.828)', 'bookingfacil-reservas' ); ?></h3>
                        <p id="wp-booking-occupants-counter" class="wp-booking-occupants-counter">
                            <?php esc_html_e( 'Cargando conteo de ocupantes...', 'bookingfacil-reservas' ); ?>
                        </p>
                    </div>
                    <button type="button" id="wp-booking-add-occupant-btn" class="button button-secondary button-small wp-booking-occupants-add-btn">
                        ➕ <?php esc_html_e( 'Agregar Ocupante', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>

                <!-- Banner de Pre-Check-in Online -->
                        <div id="wp-booking-precheckin-banner" class="wp-booking-precheckin-banner">
                            <div class="wp-booking-precheckin-banner-row">
                                <div>
                                    <strong class="wp-booking-precheckin-title">📲 <?php esc_html_e( 'Pre-Check-in Online:', 'bookingfacil-reservas' ); ?></strong>
                                    <span id="wp-booking-precheckin-status" class="wp-booking-precheckin-status">-</span>
                                </div>
                                <div class="wp-booking-precheckin-actions">
                                    <button type="button" id="wp-booking-copy-precheckin-btn" class="button button-small wp-booking-precheckin-copy-btn">
                                        📋 <?php esc_html_e( 'Copiar Enlace', 'bookingfacil-reservas' ); ?>
                                    </button>
                                    <a id="wp-booking-whatsapp-precheckin-btn" href="#" target="_blank" class="button button-small wp-booking-precheckin-whatsapp-btn">
                                        💬 <?php esc_html_e( 'Enviar por WhatsApp', 'bookingfacil-reservas' ); ?>
                                    </a>
                                </div>
                            </div>
                        </div>

                        <!-- Tabla de ocupantes cargados -->
                        <div class="wp-booking-occupants-table-wrapper">
                            <table id="wp-booking-occupants-table" class="wp-booking-admin-table wp-booking-occupants-table">
                                <thead>
                                    <tr>
                                        <th><?php esc_html_e( 'Nombre y Apellido', 'bookingfacil-reservas' ); ?></th>
                                        <th><?php esc_html_e( 'Documento', 'bookingfacil-reservas' ); ?></th>
                                        <th><?php esc_html_e( 'Nacionalidad / Domicilio', 'bookingfacil-reservas' ); ?></th>
                                        <th><?php esc_html_e( 'Menor / Vínculo', 'bookingfacil-reservas' ); ?></th>
                                        <th><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td colspan="5"><?php esc_html_e( 'Cargando pasajeros...', 'bookingfacil-reservas' ); ?></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <!-- Formulario interno para agregar o editar ocupante (oculto por defecto) -->
                        <div id="wp-booking-occupant-form-wrapper" class="wp-booking-occupant-form-wrapper">
                            <h4 id="wp-booking-occupant-form-title" class="wp-booking-occupant-form-title">➕ <?php esc_html_e( 'Registrar Pasajero / Ocupante', 'bookingfacil-reservas' ); ?></h4>
                            <form id="wp-booking-occupant-form" class="wp-booking-occupant-form">
                                <input type="hidden" id="wp-booking-occupant-id" value="" />

                                <!-- BLOQUE 1: Datos Personales -->
                                <div class="wp-booking-occ-section-box">
                                    <div class="wp-booking-occ-section-title">
                                        <span class="wp-booking-occ-section-badge">👤 <?php esc_html_e( 'Datos Personales', 'bookingfacil-reservas' ); ?></span>
                                    </div>
                                    <div class="wp-booking-occ-row-2col">
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-name"><?php esc_html_e( 'Nombre y Apellido *', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-name" required class="wbf-style-f3a06284" />
                                        </div>
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-phone"><?php esc_html_e( 'Teléfono de Contacto', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-phone" placeholder="<?php esc_attr_e( 'Ej: +54 9 351 1234567', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                    </div>
                                    <div class="wp-booking-occ-row-2col">
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-nationality"><?php esc_html_e( 'Nacionalidad', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-nationality" value="Argentina" class="wbf-style-f3a06284" />
                                        </div>
                                        <div class="wp-booking-occupant-form-group">
                                            <label><?php esc_html_e( 'Documento *', 'bookingfacil-reservas' ); ?></label>
                                            <div class="wp-booking-occ-doc-row">
                                                <select id="wp-booking-occ-doctype" class="wbf-style-c6b797aa wp-booking-occ-doctype-select">
                                                    <option value="DNI">DNI</option>
                                                    <option value="PASAPORTE">Pasaporte</option>
                                                    <option value="CEDULA">Cédula</option>
                                                    <option value="LC">LC</option>
                                                    <option value="LE">LE</option>
                                                    <option value="OTRO">Otro</option>
                                                </select>
                                                <input type="text" id="wp-booking-occ-docnum" required placeholder="Nº" class="wbf-style-f3a06284" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- BLOQUE 2: Domicilio -->
                                <div class="wp-booking-occ-section-box">
                                    <div class="wp-booking-occ-section-title">
                                        <span class="wp-booking-occ-section-badge">🏠 <?php esc_html_e( 'Domicilio', 'bookingfacil-reservas' ); ?></span>
                                    </div>
                                    <div class="wp-booking-occupant-form-group" style="margin-bottom:10px;">
                                        <label for="wp-booking-occ-address"><?php esc_html_e( 'Domicilio Real (Calle y Altura)', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-occ-address" placeholder="<?php esc_attr_e( 'Ej: Av. Santa Fe 1234', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                    </div>
                                    <div class="wp-booking-occ-row-2col">
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-city"><?php esc_html_e( 'Ciudad / Localidad', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-city" placeholder="<?php esc_attr_e( 'Ej: Río Cuarto', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-province"><?php esc_html_e( 'Provincia', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-province" placeholder="<?php esc_attr_e( 'Ej: Córdoba', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                    </div>
                                </div>

                                <!-- BLOQUE 3: Tránsito y Vehículo -->
                                <div class="wp-booking-occ-section-box">
                                    <div class="wp-booking-occ-section-title">
                                        <span class="wp-booking-occ-section-badge">🚗 <?php esc_html_e( 'Tránsito y Vehículo', 'bookingfacil-reservas' ); ?></span>
                                    </div>
                                    <div class="wp-booking-occ-row-2col">
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-origin"><?php esc_html_e( 'Procedencia (De dónde viene)', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-origin" placeholder="<?php esc_attr_e( 'Ej: Córdoba', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-destination"><?php esc_html_e( 'Destino Posterior', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-destination" placeholder="<?php esc_attr_e( 'Ej: Bariloche o Domicilio', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                    </div>
                                    <div class="wp-booking-occ-row-2col" style="margin-top:10px;">
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-vehicle-brand"><?php esc_html_e( 'Vehículo Marca / Modelo', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-vehicle-brand" placeholder="<?php esc_attr_e( 'Ej: Toyota Hilux', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                        <div class="wp-booking-occupant-form-group">
                                            <label for="wp-booking-occ-vehicle-plate"><?php esc_html_e( 'Patente / Dominio', 'bookingfacil-reservas' ); ?></label>
                                            <input type="text" id="wp-booking-occ-vehicle-plate" placeholder="<?php esc_attr_e( 'Ej: AF 123 CD', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                        </div>
                                    </div>
                                </div>

                                <!-- BLOQUE 4: Menores y Observaciones -->
                                <div class="wp-booking-occ-section-box">
                                    <div class="wp-booking-occ-section-title">
                                        <span class="wp-booking-occ-section-badge">📋 <?php esc_html_e( 'Otros Datos', 'bookingfacil-reservas' ); ?></span>
                                    </div>
                                    <div class="wp-booking-occupant-form-group">
                                        <label for="wp-booking-occ-is-minor" class="wp-booking-occupant-checkbox">
                                            <input type="checkbox" id="wp-booking-occ-is-minor" />
                                            <?php esc_html_e( '¿Es menor de edad? (Ley 26.061)', 'bookingfacil-reservas' ); ?>
                                        </label>
                                    </div>
                                    <div class="wp-booking-occupant-form-group" id="wp-booking-occ-relationship-group">
                                        <label for="wp-booking-occ-relationship"><?php esc_html_e( 'Vínculo / Adulto Responsable *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-occ-relationship" placeholder="<?php esc_attr_e( 'Ej: Hijo / Tutor a cargo', 'bookingfacil-reservas' ); ?>" class="wbf-style-f3a06284" />
                                    </div>
                                    <div class="wp-booking-occupant-form-group">
                                        <label for="wp-booking-occ-notes"><?php esc_html_e( 'Observaciones / Notas', 'bookingfacil-reservas' ); ?></label>
                                        <textarea id="wp-booking-occ-notes" rows="3" class="wbf-style-2c952b56 wp-booking-occupant-textarea"></textarea>
                                    </div>
                                </div>

                                <div class="wp-booking-occupant-form-actions">
                                    <button type="button" id="wp-booking-occupant-form-cancel" class="button"><?php esc_html_e( 'Cancelar', 'bookingfacil-reservas' ); ?></button>
                                    <button type="submit" id="wp-booking-occupant-form-submit" class="button button-primary">💾 <?php esc_html_e( 'Guardar Pasajero', 'bookingfacil-reservas' ); ?></button>
                                </div>
                            </form>
                        </div>
                    </div>
        </div>
    </div>
    <!-- MODAL: NUEVA RESERVA EN MOSTRADOR / MANUAL -->
    <div id="wp-booking-manual-modal" class="wp-booking-admin-modal">
        <div class="wp-booking-admin-modal-content wp-booking-manual-modal-content wbf-style-47f3d7d8">
            <span class="wp-booking-admin-modal-close wbf-style-ed495176" id="wp-booking-manual-modal-close">&times;</span>
            <h2 class="wbf-style-fab91f70">🛎️ <?php esc_html_e( 'Nueva Reserva en Mostrador / Telefónica', 'bookingfacil-reservas' ); ?></h2>
            <p class="wbf-style-ddc7ee00"><?php esc_html_e( 'Carga rápida para huéspedes presenciales o telefónicos: cotiza en tiempo real, asigna la unidad física y registra el cobro inicial o saldo pendiente.', 'bookingfacil-reservas' ); ?></p>
            <hr class="wbf-style-7002f9ca">

            <div id="wp-booking-manual-feedback" class="wbf-style-3e5d36cc"></div>

            <form id="wp-booking-manual-form">
                <input type="hidden" id="wp-booking-manual-guest-id" value="" />
                <input type="hidden" id="wp-booking-manual-property-id" value="" />

                <div class="wp-booking-manual-columns-wrap">
                    
                    <!-- COLUMNA 1: HUÉSPED & CRM (IZQUIERDA) -->
                    <div class="wp-booking-manual-col-left">
                        <div class="wbf-style-11b6e5bc">
                            <h3 class="wbf-style-46386530">👤 <?php esc_html_e( 'Datos del Huésped', 'bookingfacil-reservas' ); ?></h3>
                            
                            <!-- Búsqueda rápida en CRM -->
                            <div class="wp-booking-form-group wp-booking-guest-search-wrapper wbf-style-b0473a88">
                                <label for="wp-booking-manual-guest-search" class="wbf-style-465a5a4f">
                                    🔍 <?php esc_html_e( 'Buscar Huésped Registrado (DNI, Email o Nombre)', 'bookingfacil-reservas' ); ?>
                                </label>
                                <div class="wp-booking-guest-search-row">
                                    <input type="text" id="wp-booking-manual-guest-search" placeholder="<?php esc_attr_e( 'Escribe para buscar...', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56" />
                                    <button type="button" class="button wp-booking-hidden" id="wp-booking-manual-clear-guest-btn" title="<?php esc_attr_e( 'Limpiar y cargar nuevo', 'bookingfacil-reservas' ); ?>">✕</button>
                                </div>
                                <div id="wp-booking-manual-search-results" class="wp-booking-guest-dropdown-results wp-booking-hidden"></div>
                            </div>

                            <hr class="wbf-style-224b51a7">

                            <div class="wp-booking-form-row wbf-style-6e620cc0">
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-doc-type" class="wbf-style-465a5a4f"><?php esc_html_e( 'Tipo Doc.', 'bookingfacil-reservas' ); ?></label>
                                    <select id="wp-booking-manual-doc-type" class="wbf-style-02ebd812">
                                        <option value="DNI">DNI</option>
                                        <option value="Pasaporte"><?php esc_html_e( 'Pasaporte', 'bookingfacil-reservas' ); ?></option>
                                        <option value="CUIT/CUIL">CUIT / CUIL</option>
                                        <option value="Otro"><?php esc_html_e( 'Otro', 'bookingfacil-reservas' ); ?></option>
                                    </select>
                                </div>
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-doc-number" class="wbf-style-465a5a4f"><?php esc_html_e( 'N° Documento', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-manual-doc-number" placeholder="<?php esc_attr_e( 'Ej: 35123456', 'bookingfacil-reservas' ); ?>" class="wbf-style-02ebd812" />
                                </div>
                            </div>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
                                <label for="wp-booking-manual-guest-name" class="wbf-style-465a5a4f"><?php esc_html_e( 'Nombre y Apellido *', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-manual-guest-name" required placeholder="<?php esc_attr_e( 'Ej: Juan Pérez', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56" />
                            </div>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
                                <label for="wp-booking-manual-guest-email" class="wbf-style-465a5a4f"><?php esc_html_e( 'Correo Electrónico', 'bookingfacil-reservas' ); ?></label>
                                <input type="email" id="wp-booking-manual-guest-email" placeholder="<?php esc_attr_e( 'cliente@email.com (opcional)', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56" />
                                <div style="margin-top:6px; display:flex; align-items:center; gap:8px;">
                                    <input type="checkbox" id="wp-booking-manual-send-guest-email" value="1" checked style="margin:0;" />
                                    <label for="wp-booking-manual-send-guest-email" style="font-size:12.5px; color:#d1d5db; font-weight:normal; cursor:pointer; margin:0;">
                                        <?php esc_html_e( 'Enviar confirmación de reserva por email al huésped', 'bookingfacil-reservas' ); ?>
                                    </label>
                                </div>
                                <p class="description" style="margin-top:6px; font-size:11.5px; color:#fbbf24 !important; line-height:1.4;">
                                    ⚠️ <?php esc_html_e( 'Importante: Si no se ingresa el email, no se realizarán envíos de confirmación ni recordatorios al cliente.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </div>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
                                <label for="wp-booking-manual-guest-phone" class="wbf-style-465a5a4f"><?php esc_html_e( 'WhatsApp / Teléfono *', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-manual-guest-phone" required placeholder="<?php esc_attr_e( 'Ej: +54 9 11 1234-5678', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56" />
                            </div>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
                                <label for="wp-booking-manual-guest-notes" class="wbf-style-465a5a4f"><?php esc_html_e( 'Notas internas del Huésped', 'bookingfacil-reservas' ); ?></label>
                                <textarea id="wp-booking-manual-guest-notes" rows="7" placeholder="<?php esc_attr_e( 'Preferencias, observaciones o requerimientos especiales...', 'bookingfacil-reservas' ); ?>" class="wbf-style-2c952b56 wp-booking-manual-notes"></textarea>
                            </div>
                        </div>
                    </div>

                    <!-- COLUMNA 2: ESTADÍA, COTIZACIÓN Y COBRO (DERECHA) -->
                    <div class="wp-booking-manual-col-right">
                        
                        <!-- Bloque 1: Estadía y Unidad -->
                        <div class="wbf-style-11b6e5bc">
                            <h3 class="wbf-style-46386530">🏠 <?php esc_html_e( 'Estadía y Unidad Habitacional', 'bookingfacil-reservas' ); ?></h3>
                            
                            <div class="wp-booking-form-row wbf-style-6e620cc0">
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-checkin" class="wbf-style-465a5a4f"><?php esc_html_e( 'Check-in (Llegada) *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="date" id="wp-booking-manual-checkin" required min="<?php echo esc_attr( gmdate( 'Y-m-d' ) ); ?>" class="wbf-style-02ebd812" />
                                </div>
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-checkout" class="wbf-style-465a5a4f"><?php esc_html_e( 'Check-out (Salida) *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="date" id="wp-booking-manual-checkout" required min="<?php echo esc_attr( gmdate( 'Y-m-d', strtotime( '+1 day' ) ) ); ?>" class="wbf-style-02ebd812" />
                                </div>
                            </div>

                            <div class="wp-booking-form-row wbf-style-6e620cc0">
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-adults" class="wbf-style-465a5a4f"><?php esc_html_e( 'Adultos *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-manual-adults" min="1" value="2" required class="wbf-style-02ebd812" />
                                </div>
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-children" class="wbf-style-465a5a4f"><?php esc_html_e( 'Niños', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-manual-children" min="0" value="0" class="wbf-style-02ebd812" />
                                </div>
                            </div>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
                                <label for="wp-booking-manual-unit-id" class="wbf-style-16fa3e7d"><?php esc_html_e( 'Tipo de Unidad Habitacional *', 'bookingfacil-reservas' ); ?></label>
                                <select id="wp-booking-manual-unit-id" required class="wbf-style-48c62ea1 wp-booking-hidden" aria-hidden="true" tabindex="-1">
                                    <option value=""><?php esc_html_e( 'Seleccione una unidad...', 'bookingfacil-reservas' ); ?></option>
                                </select>
                                <div id="wp-booking-manual-unit-cards" class="wp-booking-unit-cards" role="radiogroup" aria-label="<?php esc_attr_e( 'Tipo de unidad habitacional', 'bookingfacil-reservas' ); ?>">
                                    <div class="wp-booking-quote-empty-msg"><?php esc_html_e( 'Seleccioná las fechas para ver la disponibilidad de cada unidad.', 'bookingfacil-reservas' ); ?></div>
                                </div>
                            </div>

                            <div class="wp-booking-form-row wbf-style-6e620cc0">
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-physical-unit" class="wbf-style-16fa3e7d"><?php esc_html_e( 'Asignar Unidad Física', 'bookingfacil-reservas' ); ?></label>
                                    <select id="wp-booking-manual-physical-unit" class="wbf-style-02ebd812">
                                        <option value=""><?php esc_html_e( 'Asignar más tarde (Automático)', 'bookingfacil-reservas' ); ?></option>
                                    </select>
                                </div>
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-manual-quantity" class="wbf-style-465a5a4f"><?php esc_html_e( 'Cantidad de Unidades', 'bookingfacil-reservas' ); ?></label>
                                    <input type="number" id="wp-booking-manual-quantity" min="1" value="1" required class="wbf-style-02ebd812" />
                                </div>
                            </div>

                            <!-- Servicios Extras -->
                            <div id="wp-booking-manual-services-wrapper" class="wp-booking-form-group wbf-style-b0473a88 wp-booking-hidden">
                                <label class="wbf-style-465a5a4f"><?php esc_html_e( 'Servicios Extras Disponibles', 'bookingfacil-reservas' ); ?></label>
                                <div id="wp-booking-manual-services-list" class="wp-booking-services-checkboxes-grid"></div>
                            </div>

                            <!-- Vista previa de cotización -->
                            <div id="wp-booking-manual-quote-preview" class="wbf-style-6b3fcc8e">
                                <div class="wp-booking-quote-empty-msg">
                                    <?php esc_html_e( 'Selecciona fechas y unidad habitacional para cotizar automáticamente.', 'bookingfacil-reservas' ); ?>
                                </div>
                            </div>
                        </div>

                        <!-- Bloque 2: Registro de Cobro Inicial -->
                        <div class="wbf-style-11b6e5bc wbf-style-7002f9ca">
                            <h3 class="wbf-style-46386530">💰 <?php esc_html_e( 'Cobro y Pago Inicial en Mostrador', 'bookingfacil-reservas' ); ?></h3>
                            <p style="margin: 0 0 14px 0; font-size: 13px; color: #94a3b8; line-height: 1.45;">
                                <?php esc_html_e( 'Define si recibes dinero en este momento (seña o total). Al confirmar, este pago se registrará automáticamente en el historial de transacciones (Folio) de la reserva y se descontará del saldo adeudado.', 'bookingfacil-reservas' ); ?>
                            </p>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
                                <label for="wp-booking-manual-payment-mode" class="wbf-style-465a5a4f"><?php esc_html_e( 'Modalidad de Pago Inicial *', 'bookingfacil-reservas' ); ?></label>
                                <select id="wp-booking-manual-payment-mode" class="wbf-style-48c62ea1">
                                    <option value="full"><?php esc_html_e( '💵 Pago Total (Saldar estadía completa ahora)', 'bookingfacil-reservas' ); ?></option>
                                    <option value="partial"><?php esc_html_e( '💳 Pago Parcial / Seña en mano (Dejar saldo pendiente)', 'bookingfacil-reservas' ); ?></option>
                                    <option value="none"><?php esc_html_e( '⏳ Sin Pago Ahora (Cobrar al Check-out / Cuenta Corriente)', 'bookingfacil-reservas' ); ?></option>
                                </select>
                                <div id="wp-booking-manual-mode-hint" style="margin-top: 6px; padding: 6px 10px; border-radius: 4px; background: rgba(56, 189, 248, 0.08); border-left: 3px solid #38bdf8; font-size: 12px; color: #bae6fd; line-height: 1.4;">
                                    <?php esc_html_e( '💵 Pago Total: El huésped abona el 100% de la estadía ahora. El saldo pendiente quedará en $0,00.', 'bookingfacil-reservas' ); ?>
                                </div>
                            </div>

                            <div id="wp-booking-manual-payment-details-box">
                                <div class="wp-booking-form-row wbf-style-6e620cc0">
                                    <div class="wp-booking-form-group wbf-style-81ae5464">
                                        <label for="wp-booking-manual-pay-amount" class="wbf-style-465a5a4f"><?php esc_html_e( 'Monto a Cobrar ($ ARS) *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="number" id="wp-booking-manual-pay-amount" step="0.01" min="0" placeholder="0.00" class="wbf-style-02ebd812" />
                                        <small id="wp-booking-manual-amount-hint" style="display: block; margin-top: 5px; font-size: 11.5px; color: #94a3b8; line-height: 1.35;">
                                            <?php esc_html_e( 'Dinero recibido en este acto. Si seleccionas Pago Total, se autocompleta con el valor total cotizado.', 'bookingfacil-reservas' ); ?>
                                        </small>
                                    </div>
                                    <div class="wp-booking-form-group wbf-style-81ae5464">
                                        <label for="wp-booking-manual-pay-method" class="wbf-style-465a5a4f"><?php esc_html_e( 'Medio de Pago *', 'bookingfacil-reservas' ); ?></label>
                                        <select id="wp-booking-manual-pay-method" class="wbf-style-02ebd812">
                                            <option value="efectivo"><?php esc_html_e( 'Efectivo', 'bookingfacil-reservas' ); ?></option>
                                            <option value="transferencia"><?php esc_html_e( 'Transferencia Bancaria', 'bookingfacil-reservas' ); ?></option>
                                            <option value="tarjeta"><?php esc_html_e( 'Tarjeta / Débito (POS)', 'bookingfacil-reservas' ); ?></option>
                                            <option value="mercadopago"><?php esc_html_e( 'Mercado Pago (QR/Link)', 'bookingfacil-reservas' ); ?></option>
                                        </select>
                                    </div>
                                </div>

                                <div class="wp-booking-form-row wbf-style-6e620cc0">
                                    <div class="wp-booking-form-group wbf-style-81ae5464">
                                        <label for="wp-booking-manual-pay-ref" class="wbf-style-465a5a4f"><?php esc_html_e( 'N° Comprobante / Referencia', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-manual-pay-ref" placeholder="<?php esc_attr_e( 'Ej: Recibo 0014, Cupón POS...', 'bookingfacil-reservas' ); ?>" class="wbf-style-02ebd812" />
                                    </div>
                                    <div class="wp-booking-form-group wbf-style-81ae5464">
                                        <label for="wp-booking-manual-pay-notes" class="wbf-style-465a5a4f"><?php esc_html_e( 'Notas del Cobro', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-manual-pay-notes" placeholder="<?php esc_attr_e( 'Observaciones de pago...', 'bookingfacil-reservas' ); ?>" class="wbf-style-02ebd812" />
                                    </div>
                                </div>
                            </div>

                            <!-- Resumen en tiempo real del saldo resultante -->
                            <div id="wp-booking-manual-payment-summary" style="margin-top: 14px; padding: 12px 14px; background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px;">
                                <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8; font-weight: 600; margin-bottom: 8px;">
                                    <?php esc_html_e( 'Resumen de Cuenta al Confirmar:', 'bookingfacil-reservas' ); ?>
                                </div>
                                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; text-align: center;">
                                    <div style="padding: 6px 8px; background: rgba(255, 255, 255, 0.03); border-radius: 6px;">
                                        <div style="font-size: 11px; color: #94a3b8;"><?php esc_html_e( 'Total Estadía', 'bookingfacil-reservas' ); ?></div>
                                        <strong id="wp-booking-manual-summary-total" style="font-size: 14px; color: #f8fafc;">$0,00</strong>
                                    </div>
                                    <div style="padding: 6px 8px; background: rgba(56, 189, 248, 0.06); border-radius: 6px;">
                                        <div style="font-size: 11px; color: #38bdf8;"><?php esc_html_e( 'Cobras Ahora', 'bookingfacil-reservas' ); ?></div>
                                        <strong id="wp-booking-manual-summary-pay" style="font-size: 14px; color: #38bdf8;">$0,00</strong>
                                    </div>
                                    <div id="wp-booking-manual-summary-balance-box" style="padding: 6px 8px; background: rgba(16, 185, 129, 0.06); border-radius: 6px;">
                                        <div style="font-size: 11px; color: #94a3b8;"><?php esc_html_e( 'Saldo Pendiente', 'bookingfacil-reservas' ); ?></div>
                                        <strong id="wp-booking-manual-summary-balance" style="font-size: 14px; color: #34d399;">$0,00</strong>
                                    </div>
                                </div>
                                <div id="wp-booking-manual-zero-warning" style="display: none; margin-top: 10px; padding: 6px 10px; border-radius: 4px; background: rgba(245, 158, 11, 0.12); border-left: 3px solid #f59e0b; font-size: 12px; color: #fcd34d;">
                                    ⚠️ <?php esc_html_e( 'Atención: El monto a cobrar es $0,00. No se creará ningún recibo de pago y el huésped quedará debiendo la totalidad de la estadía.', 'bookingfacil-reservas' ); ?>
                                </div>
                            </div>

                            <div class="wbf-style-9eec4fd3 wp-booking-mt-20">
                                <button type="submit" class="button button-primary button-large wp-booking-btn-success wbf-style-99e2ea18" id="wp-booking-manual-save-btn">
                                    ✅ <?php esc_html_e( 'Confirmar y Crear Reserva', 'bookingfacil-reservas' ); ?>
                                </button>
                                <button type="button" class="button button-secondary button-large" id="wp-booking-manual-cancel-btn">
                                    <?php esc_html_e( 'Cancelar', 'bookingfacil-reservas' ); ?>
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </form>
        </div>
    </div>
    </div>
    <?php
}
