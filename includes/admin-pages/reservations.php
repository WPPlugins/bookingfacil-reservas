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
                    <button type="button" class="button button-primary" id="wp-booking-add-block-btn">🔒 <?php esc_html_e( 'Registrar Bloqueo Manual', 'bookingfacil-reservas' ); ?></button>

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
                        <option value="important" selected class="wbf-style-8f8111c7"><?php esc_html_e( 'Importantes', 'bookingfacil-reservas' ); ?></option>
                        <option value="future" class="wbf-style-8f8111c7"><?php esc_html_e( 'Próximas', 'bookingfacil-reservas' ); ?></option>
                        <option value="current" class="wbf-style-8f8111c7"><?php esc_html_e( 'En curso', 'bookingfacil-reservas' ); ?></option>
                        <option value="debt" class="wbf-style-8f8111c7"><?php esc_html_e( 'Con deuda', 'bookingfacil-reservas' ); ?></option>
                        <option value="history" class="wbf-style-8f8111c7"><?php esc_html_e( 'Histórico', 'bookingfacil-reservas' ); ?></option>
                        <option value="all" class="wbf-style-8f8111c7"><?php esc_html_e( 'Todas', 'bookingfacil-reservas' ); ?></option>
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
                <button type="button" class="button wbf-style-8fdc7fbe" id="wp-booking-clear-filters-btn"><?php esc_html_e( 'Limpiar', 'bookingfacil-reservas' ); ?></button>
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
                                <p class="wbf-style-e2b74ba6"><strong><?php esc_html_e( 'Alojamiento:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-assign-unit-type">-</span></p>
                            </div>

                            <!-- Inputs editables de estadía -->
                            <div class="wbf-style-6e620cc0">
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-assign-checkin" class="wbf-style-465a5a4f"><?php esc_html_e( 'Check-in *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="date" id="wp-booking-assign-checkin" required class="wbf-style-02ebd812" />
                                </div>
                                <div class="wp-booking-form-group wbf-style-81ae5464">
                                    <label for="wp-booking-assign-checkout" class="wbf-style-465a5a4f"><?php esc_html_e( 'Check-out *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="date" id="wp-booking-assign-checkout" required class="wbf-style-02ebd812" />
                                </div>
                            </div>

                            <div class="wp-booking-form-group wbf-style-684f99ad">
                                <label for="wp-booking-assign-qty" class="wbf-style-465a5a4f"><?php esc_html_e( 'Cantidad de Unidades *', 'bookingfacil-reservas' ); ?></label>
                                <input type="number" id="wp-booking-assign-qty" min="1" required class="wbf-style-2c952b56" />
                            </div>

                            <!-- Vista previa de simulación de cambios -->
                            <div id="wp-booking-change-preview" class="wbf-style-6b3fcc8e">
                            </div>

                            <div class="wp-booking-form-group wbf-style-b0473a88">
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
        </div>
    </div>
    </div>
    <?php
}
