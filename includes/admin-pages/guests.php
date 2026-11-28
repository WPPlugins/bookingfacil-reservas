<?php
/**
 * Guest Profile / CRM Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_guests_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">👥 <?php esc_html_e( 'Gestión de Huéspedes', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Administra la base de datos de tus clientes, consulta el historial de reservas de cada huésped y gestiona notas de preferencias o comportamiento.', 'bookingfacil-reservas' ); ?></p>

        <!-- Layout de dos columnas para CRM -->
        <div class="wbf-style-94c093c6">
            
            <!-- Columna Izquierda: Tabla y Buscador -->
            <div class="wbf-style-f1383f17">
                <div class="wp-booking-tab-content wbf-style-b4a2827e">
                    
                    <div class="wbf-style-3bbf7617">
                        <div class="wbf-style-17bd126d">
                            <input type="text" id="wp-booking-guests-search" placeholder="<?php esc_attr_e( '🔍 Buscar por nombre, email, teléfono o DNI...', 'bookingfacil-reservas' ); ?>" class="wbf-style-54c9d847" />
                            <input type="date" id="wp-booking-guests-date-from" placeholder="<?php esc_attr_e( 'Check-in desde', 'bookingfacil-reservas' ); ?>" class="wbf-style-b5943a00" />
                            <input type="date" id="wp-booking-guests-date-to" placeholder="<?php esc_attr_e( 'Check-in hasta', 'bookingfacil-reservas' ); ?>" class="wbf-style-b5943a00" />
                            <button type="button" id="wp-booking-guests-clear-btn" class="button wbf-style-8994b5d4"><?php esc_html_e( 'Limpiar', 'bookingfacil-reservas' ); ?></button>
                        </div>
                        <div class="wbf-style-13262f5a">
                            <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-passenger-book' ) ); ?>" class="button wbf-style-928e7def wp-booking-text-nodecor">
                                <span>📖</span> <?php esc_html_e( 'Libro Oficial de Pasajeros', 'bookingfacil-reservas' ); ?>
                            </a>
                            <button type="button" class="button wbf-style-928e7def" id="wp-booking-guests-export-btn">
                                <span>📊</span> <?php esc_html_e( 'Exportar a Excel', 'bookingfacil-reservas' ); ?>
                            </button>
                            <button type="button" class="button button-primary wbf-style-928e7def" id="wp-booking-guests-add-btn">
                                <span>➕</span> <?php esc_html_e( 'Nuevo Huésped', 'bookingfacil-reservas' ); ?>
                            </button>
                        </div>
                    </div>

                    <table class="wp-booking-admin-table widefat striped wbf-style-07c308b0">
                        <thead>
                            <tr>
                                <th><?php esc_html_e( 'Nombre', 'bookingfacil-reservas' ); ?></th>
                                <th><?php esc_html_e( 'Email', 'bookingfacil-reservas' ); ?></th>
                                <th><?php esc_html_e( 'Teléfono', 'bookingfacil-reservas' ); ?></th>
                                <th><?php esc_html_e( 'Documento', 'bookingfacil-reservas' ); ?></th>
                                <th class="wbf-style-4a27f7cf"><?php esc_html_e( 'Estadías', 'bookingfacil-reservas' ); ?></th>
                                <th class="wbf-style-e9eb1ce0"><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                            </tr>
                        </thead>
                        <tbody id="wp-booking-guests-table-tbody">
                            <tr>
                                <td colspan="6" class="wbf-style-fe69b506"><?php esc_html_e( 'Cargando lista de huéspedes...', 'bookingfacil-reservas' ); ?></td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- Paginación -->
                    <div id="wp-booking-guests-pagination" class="wbf-style-9c1b874d">
                        <!-- JS inyectará controles aquí -->
                    </div>
                </div>
            </div>

            <!-- Columna Derecha: Detalle / Ficha del Huésped -->
            <div id="wp-booking-guests-detail-panel" class="wbf-style-683a1a4b">
                <div class="wp-booking-tab-content wbf-style-961cf0e7">
                    <span class="wbf-style-67e4068e">👤</span>
                    <p class="wbf-style-11fd2675"><?php esc_html_e( 'Ficha Técnica del Cliente', 'bookingfacil-reservas' ); ?></p>
                    <p class="wbf-style-7f3bae9b"><?php esc_html_e( 'Selecciona un huésped de la lista de la izquierda para ver su historial, estadísticas de noches, consumos acumulados y notas de preferencia.', 'bookingfacil-reservas' ); ?></p>
                </div>
            </div>
        </div>

        <!-- MODAL: CREAR/EDITAR HUÉSPED -->
        <div id="wp-booking-guest-modal" class="wp-booking-admin-modal">
            <div class="wp-booking-admin-modal-content wbf-style-d9943435">
                <span class="wp-booking-admin-modal-close" id="wp-booking-guest-modal-close">&times;</span>
                <h2 id="wp-booking-guest-modal-title"><?php esc_html_e( 'Registrar Nuevo Huésped', 'bookingfacil-reservas' ); ?></h2>
                <hr>
                <br>
                <div id="wp-booking-guest-modal-feedback" class="wp-booking-admin-feedback wbf-style-eeaa6bc3"></div>

                <form id="wp-booking-guest-form">
                    <input type="hidden" id="wp-booking-guest-id" />

                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-guest-name"><?php esc_html_e( 'Nombre y Apellido *', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="wp-booking-guest-name" required placeholder="<?php esc_attr_e( 'Ej: Juan Pérez', 'bookingfacil-reservas' ); ?>" />
                    </div>

                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-guest-email"><?php esc_html_e( 'Correo Electrónico (opcional si cargás el documento)', 'bookingfacil-reservas' ); ?></label>
                        <input type="email" id="wp-booking-guest-email" placeholder="<?php esc_attr_e( 'Ej: juan.perez@email.com', 'bookingfacil-reservas' ); ?>" />
                    </div>

                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-guest-phone"><?php esc_html_e( 'WhatsApp / Teléfono', 'bookingfacil-reservas' ); ?></label>
                        <input type="tel" id="wp-booking-guest-phone" placeholder="<?php esc_attr_e( 'Ej: +549112345678', 'bookingfacil-reservas' ); ?>" />
                    </div>

                    <div class="wbf-style-46de6a42">
                        <div class="wp-booking-form-group wbf-style-49cdf874">
                            <label for="wp-booking-guest-doc-type"><?php esc_html_e( 'Tipo Documento', 'bookingfacil-reservas' ); ?></label>
                            <select id="wp-booking-guest-doc-type" class="wbf-style-330ad634">
                                <option value="DNI"><?php esc_html_e( 'DNI (Argentina)', 'bookingfacil-reservas' ); ?></option>
                                <option value="Pasaporte"><?php esc_html_e( 'Pasaporte', 'bookingfacil-reservas' ); ?></option>
                                <option value="CI"><?php esc_html_e( 'Cédula de Identidad', 'bookingfacil-reservas' ); ?></option>
                                <option value="Otro"><?php esc_html_e( 'Otro', 'bookingfacil-reservas' ); ?></option>
                            </select>
                        </div>
                        <div class="wp-booking-form-group wbf-style-20250cd5">
                            <label for="wp-booking-guest-doc-num"><?php esc_html_e( 'Número Documento', 'bookingfacil-reservas' ); ?></label>
                            <input type="text" id="wp-booking-guest-doc-num" placeholder="<?php esc_attr_e( 'Ej: 35123456', 'bookingfacil-reservas' ); ?>" />
                        </div>
                    </div>

                    <div class="wp-booking-form-group wbf-style-7002f9ca">
                        <label for="wp-booking-guest-notes"><?php esc_html_e( 'Notas Internas (Preferencias, alertas, comportamiento)', 'bookingfacil-reservas' ); ?></label>
                        <textarea id="wp-booking-guest-notes" rows="6" placeholder="<?php esc_attr_e( 'Ej: Prefiere cabañas en planta baja. Alérgico a las nueces. Excelente cliente.', 'bookingfacil-reservas' ); ?>" class="wbf-style-9bb84152"></textarea>
                    </div>

                    <button type="submit" class="button button-primary button-large wbf-style-70db9859" id="wp-booking-guest-submit-btn">💾 <?php esc_html_e( 'Guardar Perfil de Huésped', 'bookingfacil-reservas' ); ?></button>
                </form>
            </div>
        </div>
    </div>
    <?php
}
