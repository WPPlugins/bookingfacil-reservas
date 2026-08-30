<?php
/**
 * Vista de Administración: Asistente de Configuración y Puesta en Marcha (Wizard)
 *
 * Diagnóstico en tiempo real del estado del alojamiento, validación progresiva
 * y guía paso a paso para comenzar a recibir reservas online.
 *
 * @package bookingfacil-reservas
 * @since   1.3.1
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_wizard_page() {
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <!-- Encabezado del Asistente -->
        <div class="wp-booking-wizard-header">
            <div>
                <h1 class="wp-booking-admin-title wp-booking-wizard-title">
                    🚀 <?php esc_html_e( 'Asistente de Configuración y Puesta en Marcha', 'bookingfacil-reservas' ); ?>
                </h1>
                <p class="wp-booking-admin-subtitle wp-booking-wizard-subtitle">
                    <?php esc_html_e( 'Monitoreá el estado de tu alojamiento, verificá qué pasos tenés completados y qué ajustes te faltan para comenzar a recibir reservas.', 'bookingfacil-reservas' ); ?>
                </p>
            </div>
            <div class="wp-booking-wizard-header-actions">
                <button type="button" class="button button-secondary wp-booking-wizard-refresh-btn" id="wp-booking-wizard-refresh-btn">
                    🔄 <?php esc_html_e( 'Actualizar Diagnóstico', 'bookingfacil-reservas' ); ?>
                </button>
            </div>
        </div>

        <!-- Tarjeta Principal de Progreso General -->
        <div class="wp-booking-wizard-progress-card">
            <div class="wp-booking-wizard-progress-top">
                <div class="wp-booking-wizard-progress-info">
                    <span class="wp-booking-wizard-progress-label"><?php esc_html_e( 'Progreso de Puesta en Marcha', 'bookingfacil-reservas' ); ?></span>
                    <h2 class="wp-booking-wizard-progress-status" id="wp-booking-wizard-status-title">
                        <?php esc_html_e( 'Analizando configuración...', 'bookingfacil-reservas' ); ?>
                    </h2>
                    <p class="wp-booking-wizard-progress-desc" id="wp-booking-wizard-status-desc">
                        <?php esc_html_e( 'Comprobando el estado de los módulos esenciales...', 'bookingfacil-reservas' ); ?>
                    </p>
                </div>
                <div class="wp-booking-wizard-progress-badge-wrapper">
                    <div class="wp-booking-wizard-progress-circle">
                        <span class="wp-booking-wizard-progress-percent" id="wp-booking-wizard-percent-text">0%</span>
                    </div>
                </div>
            </div>

            <!-- Barra de Progreso Visual -->
            <div class="wp-booking-wizard-progress-bar-bg">
                <div class="wp-booking-wizard-progress-bar-fill" id="wp-booking-wizard-progress-fill" style="width: 0%;"></div>
            </div>

            <!-- Métricas Rápidas -->
            <div class="wp-booking-wizard-stats-row">
                <div class="wp-booking-wizard-stat-item">
                    <span class="wp-booking-wizard-stat-dot wp-booking-dot-success"></span>
                    <span><strong><?php esc_html_e( 'Completados:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-wizard-stat-completed">0</span>/6</span>
                </div>
                <div class="wp-booking-wizard-stat-item">
                    <span class="wp-booking-wizard-stat-dot wp-booking-dot-pending"></span>
                    <span><strong><?php esc_html_e( 'Pendientes:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-wizard-stat-pending">6</span>/6</span>
                </div>
                <div class="wp-booking-wizard-stat-item" id="wp-booking-wizard-live-preview-wrapper" style="display: none;">
                    <a href="<?php echo esc_url( home_url( '/' ) ); ?>" target="_blank" class="button button-small button-primary wp-booking-wizard-preview-link" id="wp-booking-wizard-preview-link">
                        🌐 <?php esc_html_e( 'Ver Buscador en Vivo', 'bookingfacil-reservas' ); ?> ↗
                    </a>
                </div>
            </div>
        </div>

        <!-- Lista de Pasos Esenciales (Nivel 1 y 2) -->
        <h2 class="wp-booking-wizard-section-title">
            📋 <?php esc_html_e( 'Pasos Esenciales para Comenzar a Recibir Reservas', 'bookingfacil-reservas' ); ?>
        </h2>
        <p class="wp-booking-wizard-section-subtitle">
            <?php esc_html_e( 'Estos 6 pasos son indispensables para que tus huéspedes puedan encontrar disponibilidad, cotizar y reservar en línea.', 'bookingfacil-reservas' ); ?>
        </p>

        <div class="wp-booking-wizard-checklist" id="wp-booking-wizard-checklist">
            <!-- Paso 1: Licencia SaaS -->
            <div class="wp-booking-wizard-card" id="wp-booking-wizard-step-license" data-step="license">
                <div class="wp-booking-wizard-card-icon">
                    <span class="wp-booking-wizard-icon-box">🔑</span>
                </div>
                <div class="wp-booking-wizard-card-body">
                    <div class="wp-booking-wizard-card-header">
                        <h3 class="wp-booking-wizard-card-title"><?php esc_html_e( '1. Licencia SaaS y Conexión Central', 'bookingfacil-reservas' ); ?></h3>
                        <span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
                    </div>
                    <p class="wp-booking-wizard-card-desc">
                        <?php esc_html_e( 'Vinculá tu sitio web con tu cuenta de Booking Fácil mediante tu clave API para habilitar la sincronización en tiempo real.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wp-booking-wizard-card-feedback"></div>
                </div>
                <div class="wp-booking-wizard-card-action">
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-license' ) ); ?>" class="button button-secondary">
                        <?php esc_html_e( 'Configurar Licencia', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>
            </div>

            <!-- Paso 2: Perfil del Complejo -->
            <div class="wp-booking-wizard-card" id="wp-booking-wizard-step-property" data-step="property">
                <div class="wp-booking-wizard-card-icon">
                    <span class="wp-booking-wizard-icon-box">🏨</span>
                </div>
                <div class="wp-booking-wizard-card-body">
                    <div class="wp-booking-wizard-card-header">
                        <h3 class="wp-booking-wizard-card-title"><?php esc_html_e( '2. Perfil e Información del Complejo', 'bookingfacil-reservas' ); ?></h3>
                        <span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
                    </div>
                    <p class="wp-booking-wizard-card-desc">
                        <?php esc_html_e( 'Cargá el nombre del alojamiento, ubicación, teléfono/WhatsApp y correo(s) oficiales donde recibirás avisos de nuevas reservas.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wp-booking-wizard-card-feedback"></div>
                </div>
                <div class="wp-booking-wizard-card-action">
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-config' ) ); ?>" class="button button-secondary">
                        <?php esc_html_e( 'Editar Perfil', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>
            </div>

            <!-- Paso 3: Unidades Habitacionales -->
            <div class="wp-booking-wizard-card" id="wp-booking-wizard-step-units" data-step="units">
                <div class="wp-booking-wizard-card-icon">
                    <span class="wp-booking-wizard-icon-box">🛏️</span>
                </div>
                <div class="wp-booking-wizard-card-body">
                    <div class="wp-booking-wizard-card-header">
                        <h3 class="wp-booking-wizard-card-title"><?php esc_html_e( '3. Alojamientos y Unidades Habitacionales', 'bookingfacil-reservas' ); ?></h3>
                        <span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
                    </div>
                    <p class="wp-booking-wizard-card-desc">
                        <?php esc_html_e( 'Creá tus tipos de alojamiento (cabañas, habitaciones, parcelas o departamentos), definí su capacidad, inventario y precio base.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wp-booking-wizard-card-feedback"></div>
                </div>
                <div class="wp-booking-wizard-card-action">
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=bookingfacil-reservas' ) ); ?>" class="button button-secondary">
                        <?php esc_html_e( 'Gestionar Unidades', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>
            </div>

            <!-- Paso 4: Métodos de Pago -->
            <div class="wp-booking-wizard-card" id="wp-booking-wizard-step-payments" data-step="payments">
                <div class="wp-booking-wizard-card-icon">
                    <span class="wp-booking-wizard-icon-box">💳</span>
                </div>
                <div class="wp-booking-wizard-card-body">
                    <div class="wp-booking-wizard-card-header">
                        <h3 class="wp-booking-wizard-card-title"><?php esc_html_e( '4. Métodos de Pago y Cobranzas', 'bookingfacil-reservas' ); ?></h3>
                        <span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
                    </div>
                    <p class="wp-booking-wizard-card-desc">
                        <?php esc_html_e( 'Habilitá cómo cobrarán las señas o estadías: Efectivo en mostrador, Transferencia Bancaria (CBU/Alias) o Mercado Pago.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wp-booking-wizard-card-feedback"></div>
                </div>
                <div class="wp-booking-wizard-card-action">
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-payments' ) ); ?>" class="button button-secondary">
                        <?php esc_html_e( 'Configurar Pagos', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>
            </div>

            <!-- Paso 5: Tarifas y Disponibilidad -->
            <div class="wp-booking-wizard-card" id="wp-booking-wizard-step-rates" data-step="rates">
                <div class="wp-booking-wizard-card-icon">
                    <span class="wp-booking-wizard-icon-box">📅</span>
                </div>
                <div class="wp-booking-wizard-card-body">
                    <div class="wp-booking-wizard-card-header">
                        <h3 class="wp-booking-wizard-card-title"><?php esc_html_e( '5. Tarifas y Estadías Mínimas', 'bookingfacil-reservas' ); ?></h3>
                        <span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
                    </div>
                    <p class="wp-booking-wizard-card-desc">
                        <?php esc_html_e( 'Verificá el calendario de precios, definí estadías mínimas para fines de semana o temporadas y aplicá tarifas diferenciadas.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wp-booking-wizard-card-feedback"></div>
                    <div class="wp-booking-wizard-rates-breakdown" id="wp-booking-wizard-rates-breakdown"></div>
                </div>
                <div class="wp-booking-wizard-card-action">
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-rates' ) ); ?>" class="button button-secondary">
                        <?php esc_html_e( 'Ajustar Tarifas', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>
            </div>

            <!-- Paso 6: Integración Web -->
            <div class="wp-booking-wizard-card" id="wp-booking-wizard-step-integration" data-step="integration">
                <div class="wp-booking-wizard-card-icon">
                    <span class="wp-booking-wizard-icon-box">🌐</span>
                </div>
                <div class="wp-booking-wizard-card-body">
                    <div class="wp-booking-wizard-card-header">
                        <h3 class="wp-booking-wizard-card-title"><?php esc_html_e( '6. Publicación del Buscador en tu Web', 'bookingfacil-reservas' ); ?></h3>
                        <span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
                    </div>
                    <p class="wp-booking-wizard-card-desc">
                        <?php esc_html_e( 'Insertá el shortcode del motor de reservas en una página pública para que los visitantes puedan reservar directamente.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wp-booking-wizard-card-feedback"></div>
                </div>
                <div class="wp-booking-wizard-card-action">
                    <div class="wp-booking-wizard-integration-actions">
                        <button type="button" class="button button-primary wp-booking-wizard-auto-create-page-btn" id="wp-booking-wizard-auto-create-page-btn" style="display: none;">
                            ✨ <?php esc_html_e( 'Crear Página en 1 Clic', 'bookingfacil-reservas' ); ?>
                        </button>
                        <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-integration' ) ); ?>" class="button button-secondary">
                            <?php esc_html_e( 'Ver Shortcodes', 'bookingfacil-reservas' ); ?> ➔
                        </a>
                    </div>
                </div>
            </div>
        </div>

        <!-- Sección de Módulos Avanzados (Nivel 3) -->
        <div class="wp-booking-wizard-advanced-section">
            <h2 class="wp-booking-wizard-section-title">
                ⚡ <?php esc_html_e( 'Módulos de Gestión Avanzada y Operatividad Diaria', 'bookingfacil-reservas' ); ?>
            </h2>
            <p class="wp-booking-wizard-section-subtitle">
                <?php esc_html_e( 'Herramientas operativas recomendadas para maximizar el rendimiento y cumplir normativas legales.', 'bookingfacil-reservas' ); ?>
            </p>

            <div class="wp-booking-wizard-advanced-grid">
                <!-- Housekeeping -->
                <div class="wp-booking-wizard-mini-card">
                    <div class="wp-booking-wizard-mini-header">
                        <span class="wp-booking-wizard-mini-icon">🧹</span>
                        <h4><?php esc_html_e( 'Limpieza / Housekeeping', 'bookingfacil-reservas' ); ?></h4>
                    </div>
                    <p><?php esc_html_e( 'Control de estado de higiene de unidades, ensuciado automático y control de mantenimiento de mucamas.', 'bookingfacil-reservas' ); ?></p>
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-housekeeping' ) ); ?>" class="button button-small button-secondary">
                        <?php esc_html_e( 'Ir a Limpieza', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>

                <!-- Libro de Pasajeros -->
                <div class="wp-booking-wizard-mini-card">
                    <div class="wp-booking-wizard-mini-header">
                        <span class="wp-booking-wizard-mini-icon">📖</span>
                        <h4><?php esc_html_e( 'Libro Oficial de Pasajeros', 'bookingfacil-reservas' ); ?></h4>
                    </div>
                    <p><?php esc_html_e( 'Planilla nominal de ocupantes y acompañantes (Ley 18.828 / 26.061) con exportación oficial en PDF y Excel.', 'bookingfacil-reservas' ); ?></p>
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-passenger-book' ) ); ?>" class="button button-small button-secondary">
                        <?php esc_html_e( 'Ir a Libro de Pasajeros', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>

                <!-- Cupones -->
                <div class="wp-booking-wizard-mini-card">
                    <div class="wp-booking-wizard-mini-header">
                        <span class="wp-booking-wizard-mini-icon">🏷️</span>
                        <h4><?php esc_html_e( 'Cupones de Descuento', 'bookingfacil-reservas' ); ?></h4>
                    </div>
                    <p><?php esc_html_e( 'Creá códigos promocionales por porcentaje o monto fijo para fidelizar clientes o campañas especiales.', 'bookingfacil-reservas' ); ?></p>
                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-coupons' ) ); ?>" class="button button-small button-secondary">
                        <?php esc_html_e( 'Gestionar Cupones', 'bookingfacil-reservas' ); ?> ➔
                    </a>
                </div>
            </div>
        </div>
    </div>
    <?php
}
