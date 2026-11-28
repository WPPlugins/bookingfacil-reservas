<?php
/**
 * Vista de Administración: Asistente de Configuración y Puesta en Marcha (Wizard)
 *
 * Perfil de actividades, hoja de ruta numerada con prerequisitos y diagnóstico
 * en tiempo real para comenzar a recibir reservas online.
 *
 * @package bookingfacil-reservas
 * @since   1.3.1
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function booking_facil_render_wizard_page() {
	$profile      = function_exists( 'booking_facil_get_wizard_profile' )
		? booking_facil_get_wizard_profile()
		: array(
			'accommodation' => true,
			'events'        => false,
			'camping'       => false,
			'completed_at'  => '',
		);
	$is_completed = ! empty( $profile['completed_at'] );

	// phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$requested_tab = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : '';
	if ( 'perfil' === $requested_tab || 'salud' === $requested_tab ) {
		$initial_tab = $requested_tab;
	} else {
		$initial_tab = $is_completed ? 'salud' : 'perfil';
	}
	?>
	<div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
		<!-- Encabezado limpio del Asistente -->
		<div class="wp-booking-wizard-header">
			<div>
				<h1 class="wp-booking-admin-title wp-booking-wizard-title">
					🚀 <?php esc_html_e( 'Asistente de Configuración y Puesta en Marcha', 'bookingfacil-reservas' ); ?>
				</h1>
				<p class="wp-booking-admin-subtitle wp-booking-wizard-subtitle">
					<?php esc_html_e( 'Personalizá tu guía según tu negocio y seguí en orden los pasos para empezar a operar.', 'bookingfacil-reservas' ); ?>
				</p>
			</div>
		</div>

		<!-- Pestañas de navegación -->
		<div class="wp-booking-wizard-tabs" role="tablist" aria-label="<?php esc_attr_e( 'Secciones del asistente', 'bookingfacil-reservas' ); ?>">
			<button
				id="wp-booking-wizard-tab-perfil"
				type="button"
				role="tab"
				class="wp-booking-wizard-tab"
				aria-selected="<?php echo 'perfil' === $initial_tab ? 'true' : 'false'; ?>"
				tabindex="<?php echo 'perfil' === $initial_tab ? '0' : '-1'; ?>"
				aria-controls="wp-booking-wizard-panel-perfil"
			>
				<span id="wp-booking-wizard-tab-perfil-check"><?php echo $is_completed ? '✓ ' : ''; ?></span><?php esc_html_e( '1. Perfil del negocio', 'bookingfacil-reservas' ); ?>
			</button>
			<button
				id="wp-booking-wizard-tab-salud"
				type="button"
				role="tab"
				class="wp-booking-wizard-tab"
				aria-selected="<?php echo 'salud' === $initial_tab ? 'true' : 'false'; ?>"
				tabindex="<?php echo 'salud' === $initial_tab ? '0' : '-1'; ?>"
				aria-controls="wp-booking-wizard-panel-salud"
			>
				<span><?php esc_html_e( '2. Puesta en marcha', 'bookingfacil-reservas' ); ?></span>
				<span id="wp-booking-wizard-tab-badge" class="wp-booking-wizard-tab-badge wbf-is-hidden"></span>
			</button>
		</div>

		<!-- ──────────────── TAB 1: PERFIL DEL NEGOCIO ──────────────── -->
		<section
			id="wp-booking-wizard-panel-perfil"
			role="tabpanel"
			aria-labelledby="wp-booking-wizard-tab-perfil"
			class="wp-booking-wizard-tab-panel"
			<?php echo 'perfil' === $initial_tab ? '' : 'hidden'; ?>
		>
			<form id="wp-booking-wizard-profile-form" class="wp-booking-wizard-profile-card">
				<div class="wp-booking-wizard-profile-head">
					<h2><?php esc_html_e( '¿Qué actividades gestionás en tu sitio?', 'bookingfacil-reservas' ); ?></h2>
					<p><?php esc_html_e( 'Elegí al menos una. Podés combinar varias; el asistente adapta tu guía paso a paso sin ocultar herramientas del menú de WordPress.', 'bookingfacil-reservas' ); ?></p>
				</div>

				<div class="wp-booking-wizard-profile-grid">
					<label class="wp-booking-wizard-choice-card <?php echo ! empty( $profile['accommodation'] ) ? 'is-selected' : ''; ?>" for="wp-booking-profile-accommodation">
						<span class="wp-booking-wizard-choice-top">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🛏️</span>
							<input
								id="wp-booking-profile-accommodation"
								type="checkbox"
								name="accommodation"
								value="1"
								<?php checked( ! empty( $profile['accommodation'] ) ); ?>
							/>
						</span>
						<span class="wp-booking-wizard-choice-title"><?php esc_html_e( 'Alojamiento turístico', 'bookingfacil-reservas' ); ?></span>
						<span class="wp-booking-wizard-choice-desc"><?php esc_html_e( 'Cabañas, departamentos y habitaciones. Servicios, tarifas por noche, disponibilidad y pasajeros.', 'bookingfacil-reservas' ); ?></span>
					</label>

					<label class="wp-booking-wizard-choice-card <?php echo ! empty( $profile['events'] ) ? 'is-selected' : ''; ?>" for="wp-booking-profile-events">
						<span class="wp-booking-wizard-choice-top">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🎪</span>
							<input
								id="wp-booking-profile-events"
								type="checkbox"
								name="events"
								value="1"
								<?php checked( ! empty( $profile['events'] ) ); ?>
							/>
						</span>
						<span class="wp-booking-wizard-choice-title"><?php esc_html_e( 'Eventos y entradas', 'bookingfacil-reservas' ); ?></span>
						<span class="wp-booking-wizard-choice-desc"><?php esc_html_e( 'Venta de entradas para carreras, festivales o capacitaciones y control de acceso con QR.', 'bookingfacil-reservas' ); ?></span>
					</label>

					<label class="wp-booking-wizard-choice-card <?php echo ! empty( $profile['camping'] ) ? 'is-selected' : ''; ?>" for="wp-booking-profile-camping">
						<span class="wp-booking-wizard-choice-top">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">⛺</span>
							<input
								id="wp-booking-profile-camping"
								type="checkbox"
								name="camping"
								value="1"
								<?php checked( ! empty( $profile['camping'] ) ); ?>
							/>
						</span>
						<span class="wp-booking-wizard-choice-title"><?php esc_html_e( 'Camping y parcelas', 'bookingfacil-reservas' ); ?></span>
						<span class="wp-booking-wizard-choice-desc"><?php esc_html_e( 'Ingresos de carpas y motorhomes, con tarifas por persona, vehículo y caja diaria.', 'bookingfacil-reservas' ); ?></span>
					</label>
				</div>

				<p id="wp-booking-wizard-profile-error" class="wp-booking-wizard-profile-error" role="alert" hidden></p>

				<div class="wp-booking-wizard-profile-footer">
					<p class="wp-booking-wizard-profile-note">
						<?php esc_html_e( 'Al guardar pasarás directo a la guía numerada de puesta en marcha.', 'bookingfacil-reservas' ); ?>
					</p>
					<button type="submit" class="button button-primary button-large" id="wp-booking-wizard-save-profile-btn">
						<?php
						echo esc_html(
							$is_completed
								? __( 'Guardar y ver pasos →', 'bookingfacil-reservas' )
								: __( 'Guardar y continuar →', 'bookingfacil-reservas' )
						);
						?>
					</button>
				</div>
			</form>
		</section>

		<!-- ──────────────── TAB 2: PUESTA EN MARCHA ──────────────── -->
		<section
			id="wp-booking-wizard-panel-salud"
			role="tabpanel"
			aria-labelledby="wp-booking-wizard-tab-salud"
			class="wp-booking-wizard-tab-panel"
			<?php echo 'salud' === $initial_tab ? '' : 'hidden'; ?>
		>
			<!-- Tarjeta Hero de Progreso General -->
			<div class="wp-booking-wizard-progress-card" id="wp-booking-wizard-progress-card">
				<div class="wp-booking-wizard-progress-top">
					<div class="wp-booking-wizard-progress-info">
						<span class="wp-booking-wizard-progress-label"><?php esc_html_e( 'Guía paso a paso', 'bookingfacil-reservas' ); ?></span>
						<h2 class="wp-booking-wizard-progress-status" id="wp-booking-wizard-status-title">
							<?php esc_html_e( 'Analizando configuración...', 'bookingfacil-reservas' ); ?>
						</h2>
						<p class="wp-booking-wizard-progress-desc" id="wp-booking-wizard-status-desc">
							<?php esc_html_e( 'Comprobando el estado de los pasos necesarios para tus actividades...', 'bookingfacil-reservas' ); ?>
						</p>
					</div>
					<div class="wp-booking-wizard-progress-badge-wrapper">
						<div class="wp-booking-wizard-progress-circle" id="wp-booking-wizard-progress-circle">
							<span class="wp-booking-wizard-progress-percent" id="wp-booking-wizard-percent-text">0%</span>
						</div>
					</div>
				</div>

				<!-- Barra de Progreso Visual -->
				<div class="wp-booking-wizard-progress-bar-bg">
					<div class="wp-booking-wizard-progress-bar-fill" id="wp-booking-wizard-progress-fill"></div>
				</div>

				<!-- Métricas Rápidas -->
				<div class="wp-booking-wizard-stats-row">
					<div class="wp-booking-wizard-stat-item">
						<span class="wp-booking-wizard-stat-dot wp-booking-dot-success"></span>
						<span><strong><?php esc_html_e( 'Completados:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-wizard-stat-completed">0</span>/<span id="wp-booking-wizard-stat-total">0</span></span>
					</div>
					<div class="wp-booking-wizard-stat-item">
						<span class="wp-booking-wizard-stat-dot wp-booking-dot-pending"></span>
						<span><strong><?php esc_html_e( 'Pendientes:', 'bookingfacil-reservas' ); ?></strong> <span id="wp-booking-wizard-stat-pending">0</span></span>
					</div>
				</div>

				<!-- Acciones del Hero -->
				<div class="wp-booking-wizard-hero-actions">
					<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-license' ) ); ?>" class="button button-primary wp-booking-wizard-continue-btn wbf-is-hidden" id="wp-booking-wizard-continue-btn">
						<?php esc_html_e( 'Continuar configuración →', 'bookingfacil-reservas' ); ?>
					</a>
					<span class="wbf-is-hidden" id="wp-booking-wizard-live-preview-wrapper">
						<a href="<?php echo esc_url( home_url( '/' ) ); ?>" target="_blank" rel="noopener noreferrer" class="button button-primary wp-booking-wizard-preview-link" id="wp-booking-wizard-preview-link">
							🌐 <?php esc_html_e( 'Ver Buscador en Vivo ↗', 'bookingfacil-reservas' ); ?>
						</a>
					</span>
					<a href="<?php echo esc_url( admin_url( 'admin.php?page=bookingfacil-reservas' ) ); ?>" class="button button-secondary wbf-is-hidden" id="wp-booking-wizard-go-frontdesk-btn">
						<?php esc_html_e( 'Ir a Operativa del Día →', 'bookingfacil-reservas' ); ?>
					</a>
					<button type="button" class="button button-secondary wp-booking-wizard-refresh-btn" id="wp-booking-wizard-refresh-btn">
						↻ <?php esc_html_e( 'Actualizar', 'bookingfacil-reservas' ); ?>
					</button>
				</div>
			</div>

			<!-- Lista de Pasos Pendientes -->
			<div id="wp-booking-wizard-pending-section">
				<div class="wp-booking-wizard-section-head">
					<div>
						<h2 class="wp-booking-wizard-section-title">
							<?php esc_html_e( 'Pasos pendientes', 'bookingfacil-reservas' ); ?>
						</h2>
						<p class="wp-booking-wizard-section-subtitle">
							<?php esc_html_e( 'Seguí el orden numerado. Al entrar a cada sección verás una barra superior con el siguiente paso.', 'bookingfacil-reservas' ); ?>
						</p>
					</div>
					<span class="wp-booking-wizard-pending-pill" id="wp-booking-wizard-pending-pill"></span>
				</div>

				<div class="wp-booking-wizard-checklist" id="wp-booking-wizard-pending-list">
					<!-- Paso: Licencia SaaS -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-license" data-step="license">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">1</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🔑</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Licencia SaaS y Conexión Central', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Vinculá tu sitio WordPress con tu cuenta de Booking Fácil mediante tu clave API para habilitar la sincronización.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-license' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Configurar Licencia', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Perfil del Complejo -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-property" data-step="property">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">2</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🏨</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Perfil e Información del Complejo', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Cargá el nombre del establecimiento, ubicación, teléfono/WhatsApp y correo(s) donde recibirás avisos de reservas.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-config' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Editar Perfil', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Servicios y Comodidades (siempre antes que Unidades) -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-services" data-step="services">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">3</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">✨</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Servicios y Comodidades', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Cargá primero los servicios del complejo (Wi-Fi, pileta, desayuno, cochera) para poder asignarlos al crear tus unidades.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-services' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Cargar Servicios', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Unidades Habitacionales -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-units" data-step="units">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">4</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🛏️</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Unidades Habitacionales', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Creá tus tipos de alojamiento (cabañas, habitaciones o departamentos), asignales sus servicios, capacidad e inventario.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-units' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Gestionar Unidades', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Tarifas y Disponibilidad -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-rates" data-step="rates">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">5</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🏷️</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Tarifas y Estadías Mínimas', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Definí el calendario de precios, estadías mínimas por temporada y revisá el estado de cada unidad.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
							<div class="wp-booking-wizard-rates-breakdown wbf-is-hidden" id="wp-booking-wizard-rates-breakdown"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-rates' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Ajustar Tarifas', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Camping y Parcelas (solo si perfil incluye camping) -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-camping" data-step="camping">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">6</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">⛺</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Tarifas y Gestión de Camping', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Configurá los valores por noche para adultos, menores, carpas/vehículos y comenzá a registrar estadías.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-camping' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Ir a Camping', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Eventos y Entradas (solo si perfil incluye eventos) -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-events" data-step="events">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">7</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🎪</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Eventos y Entradas QR', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Creá tu evento, definí sus tipos de entrada y publicalo para habilitar la venta online.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-events' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Gestionar Eventos', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Métodos de Pago -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-payments" data-step="payments">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">8</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">💳</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Métodos de Pago y Cobranzas', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Habilitá cómo cobrarán tus clientes: Mercado Pago, Transferencia Bancaria (CBU/Alias) o Pago en Destino.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-payments' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
								<?php esc_html_e( 'Configurar Pagos', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>

					<!-- Paso: Integración Web -->
					<div class="wp-booking-wizard-card" id="wp-booking-wizard-step-integration" data-step="integration">
						<span class="wp-booking-wizard-step-num" aria-hidden="true">9</span>
						<div class="wp-booking-wizard-card-icon">
							<span class="wp-booking-wizard-icon-box" aria-hidden="true">🌐</span>
						</div>
						<div class="wp-booking-wizard-card-body">
							<div class="wp-booking-wizard-card-header">
								<h3 class="wp-booking-wizard-card-title"><?php esc_html_e( 'Publicación del Buscador en tu Web', 'bookingfacil-reservas' ); ?></h3>
								<span class="wp-booking-wizard-badge wp-booking-badge-checking"><?php esc_html_e( 'Verificando...', 'bookingfacil-reservas' ); ?></span>
							</div>
							<p class="wp-booking-wizard-card-desc">
								<?php esc_html_e( 'Insertá el shortcode en una página pública de WordPress para que tus visitantes puedan reservar o comprar entradas.', 'bookingfacil-reservas' ); ?>
							</p>
							<div class="wp-booking-wizard-card-feedback"></div>
							<div class="wp-booking-wizard-inline-notice wbf-is-hidden" id="wp-booking-wizard-integration-feedback" role="status"></div>
						</div>
						<div class="wp-booking-wizard-card-action">
							<span class="wp-booking-wizard-blocked-note wbf-is-hidden"></span>
							<div class="wp-booking-wizard-integration-actions">
								<button type="button" class="button button-primary wp-booking-wizard-auto-create-page-btn wbf-is-hidden" id="wp-booking-wizard-auto-create-page-btn">
									✨ <?php esc_html_e( 'Crear Página en 1 Clic', 'bookingfacil-reservas' ); ?>
								</button>
								<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-integration' ) ); ?>" class="button button-secondary wp-booking-wizard-step-cta">
									<?php esc_html_e( 'Ver Shortcodes', 'bookingfacil-reservas' ); ?> →
								</a>
							</div>
						</div>
					</div>
				</div>
			</div>

			<!-- Pasos completados (acordeón colapsable) -->
			<details id="wp-booking-wizard-completed-details" class="wp-booking-wizard-details" hidden>
				<summary class="wp-booking-wizard-details-summary">
					<span>✓ <span id="wp-booking-wizard-completed-summary-text"><?php esc_html_e( 'Pasos completados', 'bookingfacil-reservas' ); ?></span></span>
					<span class="wp-booking-wizard-details-hint"><?php esc_html_e( 'Clic para revisar o modificar', 'bookingfacil-reservas' ); ?></span>
				</summary>
				<div class="wp-booking-wizard-details-list" id="wp-booking-wizard-completed-list"></div>
			</details>

			<!-- Módulos Avanzados (acordeón colapsable hasta llegar al 100%) -->
			<details id="wp-booking-wizard-advanced-details" class="wp-booking-wizard-details">
				<summary class="wp-booking-wizard-details-summary">
					<span>⚡ <?php esc_html_e( 'Módulos de Gestión Avanzada y Recomendaciones', 'bookingfacil-reservas' ); ?></span>
					<span class="wp-booking-wizard-details-hint"><?php esc_html_e( 'Limpieza, Libro de Pasajeros y Cupones', 'bookingfacil-reservas' ); ?></span>
				</summary>
				<div class="wp-booking-wizard-details-list">
					<div class="wp-booking-wizard-advanced-grid">
						<div class="wp-booking-wizard-mini-card">
							<div class="wp-booking-wizard-mini-header">
								<span class="wp-booking-wizard-mini-icon">🧹</span>
								<h4><?php esc_html_e( 'Limpieza / Housekeeping', 'bookingfacil-reservas' ); ?></h4>
							</div>
							<p><?php esc_html_e( 'Control de estado de higiene de unidades, ensuciado automático y mantenimiento de mucamas.', 'bookingfacil-reservas' ); ?></p>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-housekeeping' ) ); ?>" class="button button-small button-secondary">
								<?php esc_html_e( 'Ir a Limpieza', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>

						<div class="wp-booking-wizard-mini-card">
							<div class="wp-booking-wizard-mini-header">
								<span class="wp-booking-wizard-mini-icon">📖</span>
								<h4><?php esc_html_e( 'Libro Oficial de Pasajeros', 'bookingfacil-reservas' ); ?></h4>
							</div>
							<p><?php esc_html_e( 'Planilla nominal de ocupantes y acompañantes (Ley 18.828 / 26.061) con exportación en PDF y Excel.', 'bookingfacil-reservas' ); ?></p>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-passenger-book' ) ); ?>" class="button button-small button-secondary">
								<?php esc_html_e( 'Ir a Libro de Pasajeros', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>

						<div class="wp-booking-wizard-mini-card">
							<div class="wp-booking-wizard-mini-header">
								<span class="wp-booking-wizard-mini-icon">🏷️</span>
								<h4><?php esc_html_e( 'Cupones de Descuento', 'bookingfacil-reservas' ); ?></h4>
							</div>
							<p><?php esc_html_e( 'Creá códigos promocionales por porcentaje o monto fijo para fidelizar clientes o campañas especiales.', 'bookingfacil-reservas' ); ?></p>
							<a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-coupons' ) ); ?>" class="button button-small button-secondary">
								<?php esc_html_e( 'Gestionar Cupones', 'bookingfacil-reservas' ); ?> →
							</a>
						</div>
					</div>
				</div>
			</details>
		</section>
	</div>
	<?php
}
