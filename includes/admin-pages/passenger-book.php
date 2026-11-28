<?php
/**
 * Vista de Administración: Libro de Pasajeros (Ley 18.828)
 *
 * Planilla oficial de registro de huéspedes y ocupantes requerida por la normativa argentina.
 * Permite filtrar entre fechas, visualizar métricas y exportar a PDF legal y CSV/Excel.
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_passenger_book_page() {
    $today = current_time( 'Y-m-d' );
    $first_day_of_month = current_time( 'Y-m-01' );
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <!-- Encabezado de la página -->
        <div class="wp-booking-pb-header">
            <div>
                <h1 class="wp-booking-admin-title wp-booking-pb-title">📖 <?php esc_html_e( 'Libro de Pasajeros (Ley N.º 18.828)', 'bookingfacil-reservas' ); ?></h1>
                <p class="wp-booking-admin-subtitle wp-booking-pb-subtitle">
                    <?php esc_html_e( 'Registro nominal obligatorio de todos los ocupantes alojados en el establecimiento. Mantenga este libro actualizado para custodia en recepción ante inspecciones de organismos de turismo, inspectores municipales o requerimientos judiciales.', 'bookingfacil-reservas' ); ?>
                </p>
            </div>
            <div class="wp-booking-pb-actions">
                <button type="button" class="button button-primary wp-booking-pb-add-btn" id="wp-booking-pb-add-btn">
                    ➕ <?php esc_html_e( 'Asentar Pasajero Manual', 'bookingfacil-reservas' ); ?>
                </button>
                <button type="button" class="button button-primary wp-booking-pb-print-btn" id="wp-booking-pb-print-btn">
                    🖨️ <?php esc_html_e( 'Imprimir Libro Oficial (PDF)', 'bookingfacil-reservas' ); ?>
                </button>
                <button type="button" class="button button-secondary wp-booking-pb-export-btn" id="wp-booking-pb-export-csv-btn">
                    📥 <?php esc_html_e( 'Exportar Excel (CSV)', 'bookingfacil-reservas' ); ?>
                </button>
            </div>
        </div>

        <!-- Tarjetas de Métricas del Período -->
        <div class="wp-booking-pb-metrics">
            <div class="wp-booking-pb-metric-card">
                <span class="wp-booking-pb-metric-label"><?php esc_html_e( 'Total Pasajeros', 'bookingfacil-reservas' ); ?></span>
                <strong id="wp-booking-pb-stat-total" class="wp-booking-pb-metric-value wp-booking-pb-metric-value-total">0</strong>
            </div>
            <div class="wp-booking-pb-metric-card">
                <span class="wp-booking-pb-metric-label"><?php esc_html_e( 'Mayores de Edad', 'bookingfacil-reservas' ); ?></span>
                <strong id="wp-booking-pb-stat-adults" class="wp-booking-pb-metric-value">0</strong>
            </div>
            <div class="wp-booking-pb-metric-card">
                <span class="wp-booking-pb-metric-label"><?php esc_html_e( 'Menores de Edad (Ley 26.061)', 'bookingfacil-reservas' ); ?></span>
                <strong id="wp-booking-pb-stat-minors" class="wp-booking-pb-metric-value wp-booking-pb-metric-value-minors">0</strong>
            </div>
            <div class="wp-booking-pb-metric-card">
                <span class="wp-booking-pb-metric-label"><?php esc_html_e( 'Reservas / Parcelas', 'bookingfacil-reservas' ); ?></span>
                <strong id="wp-booking-pb-stat-bookings" class="wp-booking-pb-metric-value">0</strong>
            </div>
        </div>

        <!-- Barra de Filtros y Rango de Fechas -->
        <div class="wp-booking-pb-filters">
            <div class="wp-booking-pb-filter-row">
                <!-- Atajos rápidos -->
                <div class="wp-booking-pb-filter-group">
                    <label class="wp-booking-pb-filter-label"><?php esc_html_e( 'Atajos de Fecha:', 'bookingfacil-reservas' ); ?></label>
                    <div class="wp-booking-pb-filter-buttons">
                        <button type="button" class="button button-small wp-booking-pb-preset" data-range="today"><?php esc_html_e( 'Hoy', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="button button-small wp-booking-pb-preset" data-range="yesterday"><?php esc_html_e( 'Ayer', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="button button-small wp-booking-pb-preset" data-range="week"><?php esc_html_e( 'Esta Semana', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="button button-small wp-booking-pb-preset" data-range="month"><?php esc_html_e( 'Este Mes', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="button button-small wp-booking-pb-preset" data-range="last_month"><?php esc_html_e( 'Mes Anterior', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>

                <!-- Fecha Desde -->
                <div class="wp-booking-pb-filter-group">
                    <label for="wp-booking-pb-date-from" class="wp-booking-pb-filter-label"><?php esc_html_e( 'Fecha Desde:', 'bookingfacil-reservas' ); ?></label>
                    <input type="date" id="wp-booking-pb-date-from" value="<?php echo esc_attr( $first_day_of_month ); ?>" class="wp-booking-pb-input" />
                </div>

                <!-- Fecha Hasta -->
                <div class="wp-booking-pb-filter-group">
                    <label for="wp-booking-pb-date-to" class="wp-booking-pb-filter-label"><?php esc_html_e( 'Fecha Hasta:', 'bookingfacil-reservas' ); ?></label>
                    <input type="date" id="wp-booking-pb-date-to" value="<?php echo esc_attr( $today ); ?>" class="wp-booking-pb-input" />
                </div>

                <!-- Criterio de Búsqueda -->
                <div class="wp-booking-pb-filter-group">
                    <label for="wp-booking-pb-filter-type" class="wp-booking-pb-filter-label"><?php esc_html_e( 'Criterio:', 'bookingfacil-reservas' ); ?></label>
                    <select id="wp-booking-pb-filter-type" class="wp-booking-pb-input">
                        <option value="checkin"><?php esc_html_e( 'Ingresos (Check-in en el período)', 'bookingfacil-reservas' ); ?></option>
                        <option value="active"><?php esc_html_e( 'Ocupación Activa (Pernoctando en el período)', 'bookingfacil-reservas' ); ?></option>
                        <option value="checkout"><?php esc_html_e( 'Egresos (Check-out en el período)', 'bookingfacil-reservas' ); ?></option>
                    </select>
                </div>

                <!-- Origen de los registros -->
                <div class="wp-booking-pb-filter-group">
                    <label for="wp-booking-pb-source" class="wp-booking-pb-filter-label"><?php esc_html_e( 'Origen:', 'bookingfacil-reservas' ); ?></label>
                    <select id="wp-booking-pb-source" class="wp-booking-pb-input">
                        <option value="all"><?php esc_html_e( 'Todos (Alojamiento + Camping)', 'bookingfacil-reservas' ); ?></option>
                        <option value="booking"><?php esc_html_e( 'Solo Alojamiento (reservas)', 'bookingfacil-reservas' ); ?></option>
                        <option value="camping"><?php esc_html_e( 'Solo Camping (parcelas)', 'bookingfacil-reservas' ); ?></option>
                    </select>
                </div>

                <!-- Búsqueda rápida de texto -->
                <div class="wp-booking-pb-filter-group wp-booking-pb-filter-group-wide">
                    <label for="wp-booking-pb-search" class="wp-booking-pb-filter-label"><?php esc_html_e( 'Buscar Pasajero / DNI / Habitación:', 'bookingfacil-reservas' ); ?></label>
                    <input type="text" id="wp-booking-pb-search" placeholder="<?php esc_attr_e( '🔍 Filtrar en vivo...', 'bookingfacil-reservas' ); ?>" class="wp-booking-pb-input" />
                </div>

                <!-- Botón de consulta -->
                <div>
                    <button type="button" class="button button-primary wp-booking-pb-filter-btn" id="wp-booking-pb-filter-btn">
                        🔍 <?php esc_html_e( 'Consultar', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>
            </div>
        </div>

        <!-- Tabla de Registros del Libro de Pasajeros -->
        <div class="wp-booking-pb-table-wrapper">
            <table class="wp-booking-admin-table wp-booking-pb-table" id="wp-booking-pb-table">
                <thead>
                    <tr class="wp-booking-pb-table-header">
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Ingreso', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Egreso', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Unidad / Parcela', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Nombre y Apellido', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Documento', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Teléfono', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Vehículo (Marca/Patente)', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Domicilio / Prov.', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Procedencia / Destino', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Ocupantes / Vínculo', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Obs.', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th wp-booking-pb-th-actions"><?php esc_html_e( 'Acciones', 'bookingfacil-reservas' ); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-pb-tbody">
                    <tr>
                        <td colspan="12" class="wp-booking-pb-empty">
                            <?php esc_html_e( 'Cargando registros del Libro de Pasajeros...', 'bookingfacil-reservas' ); ?>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Modal: Asentar / Editar Pasajero Manual (Sin Reserva) -->
        <div id="wp-booking-pb-modal" class="wp-booking-admin-modal">
            <div class="wp-booking-admin-modal-content wp-booking-pb-modal-card">
                <span class="wp-booking-admin-modal-close" id="wp-booking-pb-modal-close">&times;</span>
                <div class="wp-booking-pb-modal-header">
                    <h2 id="wp-booking-pb-modal-title">➕ <?php esc_html_e( 'Asentar Pasajero en Libro Oficial', 'bookingfacil-reservas' ); ?></h2>
                    <p class="wp-booking-pb-modal-subtitle"><?php esc_html_e( 'Planilla oficial de registro y hoja de tránsito para control hotelero y turístico.', 'bookingfacil-reservas' ); ?></p>
                </div>
                <hr class="wp-booking-pb-modal-divider">

                <form id="wp-booking-pb-modal-form">
                    <input type="hidden" id="wp-booking-pb-id" value="" />

                    <!-- BLOQUE 1: Alojamiento y Estadía -->
                    <div class="wp-booking-pb-section-box">
                        <div class="wp-booking-pb-section-title">
                            <span class="wp-booking-pb-section-badge">🏕️ <?php esc_html_e( 'Alojamiento y Estadía', 'bookingfacil-reservas' ); ?></span>
                        </div>
                        <div class="wp-booking-pb-row-2col">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-unit-name"><?php esc_html_e( 'Parcela / Habitación / Sector *', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-unit-name" required placeholder="<?php esc_attr_e( 'ej: Parcela 14 / Cabaña 3', 'bookingfacil-reservas' ); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-checkin"><?php esc_html_e( 'Fecha de Ingreso (Check-in) *', 'bookingfacil-reservas' ); ?></label>
                                <input type="date" id="wp-booking-pb-checkin" required value="<?php echo esc_attr( $today ); ?>" />
                            </div>
                        </div>
                        <div class="wp-booking-pb-row-2col wp-booking-mt-10">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-checkout"><?php esc_html_e( 'Fecha de Egreso (Check-out)', 'bookingfacil-reservas' ); ?></label>
                                <input type="date" id="wp-booking-pb-checkout" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label><?php esc_html_e( 'Ocupantes del Grupo (Mayores / Menores)', 'bookingfacil-reservas' ); ?></label>
                                <div class="wp-booking-pb-inline-duo">
                                    <div class="wp-booking-pb-duo-item">
                                        <span class="wp-booking-pb-duo-label">Mayores:</span>
                                        <input type="number" id="wp-booking-pb-adults-count" min="1" max="50" value="1" />
                                    </div>
                                    <div class="wp-booking-pb-duo-item">
                                        <span class="wp-booking-pb-duo-label">Menores:</span>
                                        <input type="number" id="wp-booking-pb-children-count" min="0" max="50" value="0" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- BLOQUE 2: Datos del Pasajero / Titular -->
                    <div class="wp-booking-pb-section-box">
                        <div class="wp-booking-pb-section-title">
                            <span class="wp-booking-pb-section-badge">👤 <?php esc_html_e( 'Datos del Pasajero / Titular del Grupo', 'bookingfacil-reservas' ); ?></span>
                        </div>
                        <div class="wp-booking-pb-row-2col">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-fullname"><?php esc_html_e( 'Nombre y Apellido Completo *', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-fullname" required placeholder="<?php esc_attr_e( 'ej: Juan Carlos Pérez', 'bookingfacil-reservas' ); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-phone"><?php esc_html_e( 'Teléfono de Contacto', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-phone" placeholder="<?php esc_attr_e( 'ej: +54 9 351 1234567', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>
                        <div class="wp-booking-pb-row-2col wp-booking-mt-10">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-doctype"><?php esc_html_e( 'Tipo de Documento', 'bookingfacil-reservas' ); ?></label>
                                <select id="wp-booking-pb-doctype" class="wp-booking-pb-select-native">
                                    <option value="DNI">DNI (Documento Nacional de Identidad)</option>
                                    <option value="Pasaporte"><?php esc_html_e( 'Pasaporte', 'bookingfacil-reservas' ); ?></option>
                                    <option value="Cédula de Identidad"><?php esc_html_e( 'Cédula de Identidad', 'bookingfacil-reservas' ); ?></option>
                                    <option value="LC">LC (Libreta Cívica)</option>
                                    <option value="LE">LE (Libreta de Enrolamiento)</option>
                                    <option value="Extranjero"><?php esc_html_e( 'Documento Extranjero', 'bookingfacil-reservas' ); ?></option>
                                    <option value="Otro"><?php esc_html_e( 'Otro', 'bookingfacil-reservas' ); ?></option>
                                </select>
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-docnumber"><?php esc_html_e( 'Número de Documento', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-docnumber" placeholder="<?php esc_attr_e( 'ej: 34567890', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>
                        <div class="wp-booking-pb-row-2col wp-booking-mt-10">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-nationality"><?php esc_html_e( 'Nacionalidad', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-nationality" value="Argentina" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-country"><?php esc_html_e( 'País de Residencia', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-country" value="Argentina" />
                            </div>
                        </div>
                    </div>

                    <!-- BLOQUE 3: Domicilio y Procedencia -->
                    <div class="wp-booking-pb-section-box">
                        <div class="wp-booking-pb-section-title">
                            <span class="wp-booking-pb-section-badge">📍 <?php esc_html_e( 'Domicilio Real y Procedencia', 'bookingfacil-reservas' ); ?></span>
                        </div>
                        <div class="wp-booking-pb-row-2col">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-address"><?php esc_html_e( 'Domicilio Real (Calle y N°)', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-address" placeholder="<?php esc_attr_e( 'ej: Av. San Martín 1234', 'bookingfacil-reservas' ); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-city"><?php esc_html_e( 'Ciudad / Localidad', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-city" placeholder="<?php esc_attr_e( 'ej: Río Cuarto', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>
                        <div class="wp-booking-pb-row-2col wp-booking-mt-10">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-province"><?php esc_html_e( 'Provincia', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-province" placeholder="<?php esc_attr_e( 'ej: Córdoba / Santa Fe / Bs. As.', 'bookingfacil-reservas' ); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-origin"><?php esc_html_e( 'Procedencia (Ciudad Origen)', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-origin" placeholder="<?php esc_attr_e( 'ej: Rosario', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>
                        <div class="wp-booking-pb-row-2col wp-booking-mt-10">
                            <div class="wp-booking-form-group" style="grid-column: span 2;">
                                <label for="wp-booking-pb-destination"><?php esc_html_e( 'Destino Posterior', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-destination" placeholder="<?php esc_attr_e( 'ej: Bariloche / Regreso al domicilio', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>
                    </div>

                    <!-- BLOQUE 4: Vehículo -->
                    <div class="wp-booking-pb-section-box">
                        <div class="wp-booking-pb-section-title">
                            <span class="wp-booking-pb-section-badge">🚗 <?php esc_html_e( 'Datos del Vehículo (Opcional)', 'bookingfacil-reservas' ); ?></span>
                        </div>
                        <div class="wp-booking-pb-row-2col">
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-vehicle-brand"><?php esc_html_e( 'Marca / Modelo del Vehículo', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-vehicle-brand" placeholder="<?php esc_attr_e( 'ej: Toyota Hilux / VW Gol', 'bookingfacil-reservas' ); ?>" />
                            </div>
                            <div class="wp-booking-form-group">
                                <label for="wp-booking-pb-vehicle-plate"><?php esc_html_e( 'Patente / Dominio', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-vehicle-plate" placeholder="<?php esc_attr_e( 'ej: AF 123 CD / AB 456 EF', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>
                    </div>

                    <!-- BLOQUE 5: Menores / Observaciones -->
                    <div class="wp-booking-pb-section-box">
                        <div class="wp-booking-pb-section-title">
                            <span class="wp-booking-pb-section-badge">📝 <?php esc_html_e( 'Menores de Edad & Observaciones', 'bookingfacil-reservas' ); ?></span>
                        </div>
                        <div class="wp-booking-pb-row-2col">
                            <div class="wp-booking-form-group wp-booking-checkbox-group" style="justify-content: center;">
                                <label for="wp-booking-pb-is-minor" class="wp-booking-checkbox-label">
                                    <input type="checkbox" id="wp-booking-pb-is-minor" value="1" />
                                    👶 <?php esc_html_e( 'Asentar como menor de edad individual (Ley 26.061)', 'bookingfacil-reservas' ); ?>
                                </label>
                            </div>
                            <div class="wp-booking-form-group" id="wp-booking-pb-relationship-group">
                                <label for="wp-booking-pb-relationship"><?php esc_html_e( 'Vínculo / Parentesco con el responsable', 'bookingfacil-reservas' ); ?></label>
                                <input type="text" id="wp-booking-pb-relationship" placeholder="<?php esc_attr_e( 'ej: Hijo / Sobrino / Tutor', 'bookingfacil-reservas' ); ?>" />
                            </div>
                        </div>

                        <div class="wp-booking-form-group wp-booking-mt-10">
                            <label for="wp-booking-pb-notes"><?php esc_html_e( 'Observaciones / Notas adicionales', 'bookingfacil-reservas' ); ?></label>
                            <textarea id="wp-booking-pb-notes" rows="2" placeholder="<?php esc_attr_e( 'Anotaciones internas o requeridas por inspección...', 'bookingfacil-reservas' ); ?>"></textarea>
                        </div>
                    </div>

                    <div class="wp-booking-modal-actions-row">
                        <button type="submit" class="button button-primary button-large wp-booking-pb-submit-btn" id="wp-booking-pb-modal-submit">💾 <?php esc_html_e( 'Guardar en Libro', 'bookingfacil-reservas' ); ?></button>
                        <button type="button" class="button button-secondary button-large" id="wp-booking-pb-modal-cancel"><?php esc_html_e( 'Cancelar', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </form>
            </div>
        </div>
    <?php
}
