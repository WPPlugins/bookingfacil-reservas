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
                <span class="wp-booking-pb-metric-label"><?php esc_html_e( 'Reservas / Habitaciones', 'bookingfacil-reservas' ); ?></span>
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
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Unidad / Hab.', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Nombre y Apellido', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Documento', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Nacionalidad', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Domicilio Real', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Procedencia / Destino', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Menor / Vínculo', 'bookingfacil-reservas' ); ?></th>
                        <th class="wp-booking-pb-table-th"><?php esc_html_e( 'Obs.', 'bookingfacil-reservas' ); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-pb-tbody">
                    <tr>
                        <td colspan="10" class="wp-booking-pb-empty">
                            <?php esc_html_e( 'Cargando registros del Libro de Pasajeros...', 'bookingfacil-reservas' ); ?>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
    <?php
}
