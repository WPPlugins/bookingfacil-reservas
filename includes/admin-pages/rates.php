<?php
/**
 * Rates and Inventory Page Renderer
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_rates_page()
{
    if (!booking_facil_check_connection_or_abort()) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">💰 <?php esc_html_e( 'Tarifas y Disponibilidad', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Configura precios por noche y disponibilidad de inventario para rangos de fechas específicos (ej: temporada alta, feriados).', 'bookingfacil-reservas' ); ?></p>

        <div class="wbf-style-55faa82d">
            <strong>💡 <?php esc_html_e( 'Recomendación útil:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Luego de guardar cambios en tus tarifas o disponibilidad, te aconsejamos verificar en el buscador o calendario de reservas de tu sitio web que todo se visualice tal como lo planificaste. ¡Es una excelente práctica para asegurar que la experiencia de tus huéspedes sea óptima y sin contratiempos!', 'bookingfacil-reservas' ); ?>
        </div>

        <div class="wp-booking-tab-content wbf-style-ffcd54d8">

            <div class="wp-booking-rates-toolbar">
                <!-- Selector de Unidad -->
                <div class="wp-booking-rates-selector">
                    <label for="wp-booking-rates-unit-select" class="wbf-style-c8324260">
                        <span>🚪</span> <?php esc_html_e( 'Unidad Habitacional:', 'bookingfacil-reservas' ); ?>
                    </label>
                    <select id="wp-booking-rates-unit-select" class="wp-booking-rates-select-input">
                        <option value=""><?php esc_html_e( 'Seleccione una unidad...', 'bookingfacil-reservas' ); ?></option>
                    </select>
                </div>

                <!-- Botones de Acción -->
                <div class="wp-booking-rates-actions">
                    <button type="button" class="wp-booking-rates-btn-primary wbf-style-224b51a7" id="wp-booking-add-rate-btn">
                        <span>＋</span> <?php esc_html_e( 'Definir Tarifa por Fecha', 'bookingfacil-reservas' ); ?>
                    </button>
                    <button type="button" class="wp-booking-rates-btn-secondary wbf-style-224b51a7" id="wp-booking-clone-rates-btn">
                        <span>🔀</span> <?php esc_html_e( 'Clonar Tarifas', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>
            </div>

            <!-- Banner de Alerta / Estado de Tarifas de la Unidad -->
            <div id="wp-booking-rates-unit-status-banner" style="display:none;"></div>

            <table class="wp-booking-admin-table widefat striped wbf-style-8ecca844">
                <thead>
                    <tr>
                        <th><?php esc_html_e( 'Fecha Desde', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Fecha Hasta (Última noche)', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Precio por Noche (ARS)', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Cantidad Disponible', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Supl. Adulto (Noche)', 'bookingfacil-reservas' ); ?></th>
                        <th><?php esc_html_e( 'Supl. Niño (Noche)', 'bookingfacil-reservas' ); ?></th>
                        <th class="wbf-style-21b9fcfc"><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-rates-list">
                    <tr>
                        <td colspan="7"><?php esc_html_e( 'Seleccione una unidad habitacional para ver sus tarifas temporales.', 'bookingfacil-reservas' ); ?></td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- MODAL: DEFINIR TARIFA Y DISPONIBILIDAD -->
        <div id="wp-booking-rate-modal" class="wp-booking-admin-modal">
            <div class="wp-booking-admin-modal-content wbf-style-2383b5f1">
                <span class="wp-booking-admin-modal-close" id="wp-booking-rate-modal-close">&times;</span>
                <h2><?php esc_html_e( 'Definir Rango de Tarifa y Disponibilidad', 'bookingfacil-reservas' ); ?></h2>
                <p><?php esc_html_e( 'Establece un precio y cantidad de inventario específicos para un período de tiempo.', 'bookingfacil-reservas' ); ?></p>
                <div style="background: rgba(14, 165, 233, 0.08); border-left: 3px solid #0284c7; border-radius: 4px; padding: 10px 14px; margin-top: 10px; margin-bottom: 12px; font-size: 13px; line-height: 1.45; color: #0369a1;">
                    <strong>💡 <?php esc_html_e( '¿Cómo funcionan las fechas de tarifas?', 'bookingfacil-reservas' ); ?></strong><br>
                    <?php esc_html_e( 'Las tarifas se aplican por noche de pernocte. "Fecha Hasta" corresponde a la última noche que el huésped duerme con esta tarifa (el check-out de esa estancia se realiza a la mañana siguiente).', 'bookingfacil-reservas' ); ?>
                </div>
                <hr>
                <br>
                <div id="wp-booking-rate-feedback" class="wbf-style-224b51a7"></div>
                <form id="wp-booking-rate-form">
                    <input type="hidden" id="wp-booking-rate-id" value="" />
                    <div class="wp-booking-form-row wbf-style-b0473a88">
                        <div class="wp-booking-form-group wbf-style-8218c497">
                            <label for="wp-booking-rate-start-date"><?php esc_html_e( 'Fecha Desde *', 'bookingfacil-reservas' ); ?></label>
                            <input type="date" id="wp-booking-rate-start-date" required />
                            <span class="description" style="display:block; margin-top:4px; font-size:11px; color:#64748b;">
                                <?php esc_html_e( 'Primera noche de pernocte cubierta.', 'bookingfacil-reservas' ); ?>
                            </span>
                        </div>
                        <div class="wp-booking-form-group wbf-style-49cdf874">
                            <label for="wp-booking-rate-end-date"><?php esc_html_e( 'Fecha Hasta *', 'bookingfacil-reservas' ); ?></label>
                            <input type="date" id="wp-booking-rate-end-date" required />
                            <span class="description" style="display:block; margin-top:4px; font-size:11px; color:#64748b;">
                                <?php esc_html_e( 'Última noche de pernocte cubierta (salida al día siguiente).', 'bookingfacil-reservas' ); ?>
                            </span>
                        </div>
                    </div>

                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-rate-price"><?php esc_html_e( 'Precio por Noche (ARS) *', 'bookingfacil-reservas' ); ?></label>
                        <input type="number" id="wp-booking-rate-price" min="0" required placeholder="<?php esc_attr_e( 'Ej: 25000', 'bookingfacil-reservas' ); ?>" />
                    </div>

                    <div class="wp-booking-form-group wbf-style-b0473a88">
                        <label for="wp-booking-rate-inventory"><?php esc_html_e( 'Cantidad de Unidades Disponibles *', 'bookingfacil-reservas' ); ?></label>
                        <input type="number" id="wp-booking-rate-inventory" min="1" value="2" required />
                        <p class="description wbf-style-b0473a88"><?php esc_html_e( 'Número total de cabañas/habitaciones de este tipo físicas que puedes alquilar en este rango.', 'bookingfacil-reservas' ); ?></p>
                    </div>

                    <!-- TARIFAS DE OCUPACIÓN EXTRA -->
                    <div id="wp-booking-rate-occupancy-prices" class="wbf-style-cfacb21b">
                        <h4 class="wbf-style-54c39e89">
                            👥 <?php esc_html_e( 'Suplementos Ocupación Extra', 'bookingfacil-reservas' ); ?></h4>
                        <div class="wp-booking-form-row">
                            <div class="wp-booking-form-group wbf-style-8218c497">
                                <label for="wp-booking-rate-extra-adult-price"><?php esc_html_e( 'Adulto Extra (Noche) *', 'bookingfacil-reservas' ); ?></label>
                                <input type="number" id="wp-booking-rate-extra-adult-price" min="0" value="0" step="0.01" />
                            </div>
                            <div class="wp-booking-form-group wbf-style-49cdf874">
                                <label for="wp-booking-rate-extra-child-price"><?php esc_html_e( 'Niño Extra (Noche) *', 'bookingfacil-reservas' ); ?></label>
                                <input type="number" id="wp-booking-rate-extra-child-price" min="0" value="0" step="0.01" />
                            </div>
                        </div>
                    </div>

                    <button type="submit" class="button button-primary button-large wbf-style-199b6f0e">💾 <?php esc_html_e( 'Registrar Tarifa y Disponibilidad', 'bookingfacil-reservas' ); ?></button>
                </form>
            </div>
        </div>

        <!-- MODAL: CLONAR TARIFAS -->
        <div id="wp-booking-clone-modal" class="wp-booking-admin-modal">
            <div class="wp-booking-admin-modal-content wbf-style-2383b5f1">
                <span class="wp-booking-admin-modal-close" id="wp-booking-clone-modal-close">&times;</span>
                <h2 class="wbf-style-88aa25c3">🔀 <?php esc_html_e( 'Clonar Tarifas y Disponibilidad', 'bookingfacil-reservas' ); ?></h2>
                <p><?php esc_html_e( 'Copia todos los rangos de tarifas de la unidad actual a otra unidad de destino seleccionada.', 'bookingfacil-reservas' ); ?></p>
                <div class="wbf-style-af26d24c">
                    <strong>⚠️ <?php esc_html_e( '¡Atención!', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Se eliminarán por completo las tarifas especiales existentes en la unidad de destino elegida antes de realizar la copia.', 'bookingfacil-reservas' ); ?>
                </div>
                <hr>
                <br>
                <div id="wp-booking-clone-feedback" class="wbf-style-224b51a7"></div>

                <form id="wp-booking-clone-form">
                    <div class="wp-booking-form-group wbf-style-7002f9ca">
                        <label for="wp-booking-clone-target-select" class="wbf-style-3eaf550f"><?php esc_html_e( 'Unidad Habitacional Destino *', 'bookingfacil-reservas' ); ?></label>
                        <select id="wp-booking-clone-target-select" required class="wbf-style-46d8cf51">
                            <option value=""><?php esc_html_e( 'Seleccione la unidad de destino...', 'bookingfacil-reservas' ); ?></option>
                        </select>
                    </div>

                    <button type="submit" class="button button-primary button-large wbf-style-199b6f0e">🔀 <?php esc_html_e( 'Iniciar Clonación de Tarifas', 'bookingfacil-reservas' ); ?></button>
                </form>
            </div>
        </div>
    </div>
    <?php
}
