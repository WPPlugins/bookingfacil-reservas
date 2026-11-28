<?php
/**
 * Página de administración: Gestión de Eventos y Entradas
 * Booking Fácil
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_events_page()
{
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('No tienes permisos para acceder a esta página.', 'bookingfacil-reservas'));
    }

    $api_data = null;
    if (!booking_facil_check_connection_or_abort($api_data)) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container wp-booking-events-wrap">

        <!-- ENCABEZADO Y ACCIONES PRINCIPALES -->
        <div class="wp-booking-events-header">
            <div>
                <h1 class="wp-booking-admin-title">🎪 <?php esc_html_e('Eventos y Entradas', 'bookingfacil-reservas'); ?></h1>
                <p class="wp-booking-admin-subtitle">
                    <?php esc_html_e('Creá eventos, configurá tipos de entrada y revisá las órdenes de los asistentes.', 'bookingfacil-reservas'); ?>
                </p>
            </div>
            <div class="wp-booking-events-header-actions">
                <button type="button" class="button button-primary wp-booking-events-btn-add" id="wp-booking-events-btn-add">
                    ➕ <?php esc_html_e('Nuevo Evento', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="button button-secondary" id="wp-booking-events-btn-refresh"
                    title="<?php esc_attr_e('Actualizar datos', 'bookingfacil-reservas'); ?>">🔄</button>
            </div>
        </div>

        <!-- BARRA DE FILTROS Y BÚSQUEDA -->
        <div class="wp-booking-events-toolbar">
            <div class="wp-booking-events-filter-tabs">
                <button type="button" class="wp-booking-tab-btn active" data-status="">
                    📋 <?php esc_html_e('Todos', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="published">
                    🟢 <?php esc_html_e('Publicados', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="draft">
                    📝 <?php esc_html_e('Borradores', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="finished">
                    🏁 <?php esc_html_e('Finalizados', 'bookingfacil-reservas'); ?>
                </button>
                <button type="button" class="wp-booking-tab-btn" data-status="cancelled">
                    ❌ <?php esc_html_e('Cancelados', 'bookingfacil-reservas'); ?>
                </button>
            </div>

            <div class="wp-booking-events-search-wrap">
                <input type="text" id="wp-booking-events-search" autocomplete="off"
                    placeholder="<?php esc_attr_e('🔍 Buscar por nombre...', 'bookingfacil-reservas'); ?>" />
                <button type="button" class="button" id="wp-booking-events-search-clear" style="display:none;"
                    title="<?php esc_attr_e('Limpiar búsqueda', 'bookingfacil-reservas'); ?>">✕</button>
            </div>
        </div>

        <!-- TABLA DE EVENTOS -->
        <div class="wp-booking-events-table-wrap">
            <table class="wp-booking-admin-table widefat striped wp-booking-events-table">
                <thead>
                    <tr>
                        <th class="wp-booking-events-thumb-col"></th>
                        <th><?php esc_html_e('Evento', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Fecha', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Lugar', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Estado', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Vendidas / Cupo', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Recaudado', 'bookingfacil-reservas'); ?></th>
                        <th><?php esc_html_e('Acciones', 'bookingfacil-reservas'); ?></th>
                    </tr>
                </thead>
                <tbody id="wp-booking-events-table-body">
                    <tr>
                        <td colspan="8" class="wp-booking-events-loading" style="text-align:center; padding:30px;">
                            <?php esc_html_e('Cargando eventos...', 'bookingfacil-reservas'); ?>
                            <span class="wp-booking-admin-spinner"></span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- PAGINACIÓN -->
        <div class="wp-booking-events-pagination" id="wp-booking-events-pagination"></div>

    </div>

    <!-- ==================== MODAL 1: ALTA / EDICIÓN DE EVENTO ==================== -->
    <div id="wp-booking-event-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-events-modal-lg">
            <div class="wp-booking-admin-modal-header">
                <h3 id="wp-booking-event-modal-title">🎪 <?php esc_html_e('Nuevo Evento', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-event-modal-close">&times;</button>
            </div>
            <form id="wp-booking-event-form">
                <input type="hidden" id="wp-booking-event-id" value="" />

                <div class="wp-booking-form-group">
                    <label for="wp-booking-event-name"><strong><?php esc_html_e('Nombre del evento *', 'bookingfacil-reservas'); ?></strong></label>
                    <input type="text" id="wp-booking-event-name" required
                        placeholder="<?php esc_attr_e('Ej: Festival de la Cerveza 2026', 'bookingfacil-reservas'); ?>" />
                </div>
                <div class="wp-booking-form-group">
                    <label for="wp-booking-event-description"><?php esc_html_e('Descripción', 'bookingfacil-reservas'); ?></label>
                    <?php
                    // Editor enriquecido nativo de WP (TinyMCE compacto) — la
                    // descripción se renderiza como HTML seguro en el sitio público.
                    // NOTA: el ID de wp_editor NO puede tener guiones (requisito de WP).
                    wp_editor(
                        '',
                        'wpbooking_event_description',
                        array(
                            'textarea_name' => 'wpbooking_event_description',
                            'textarea_rows' => 6,
                            'media_buttons' => false,
                            'teeny'         => true,
                            'quicktags'     => array( 'buttons' => 'strong,em,ul,ol,li,link,close' ),
                        )
                    );
                    ?>
                </div>

                <!-- Multimedia: galería (wp.media) + video YouTube + coordenadas -->
                <div class="wp-booking-form-group wp-booking-event-media-sec">
                    <label>📸 <?php esc_html_e('Imágenes del evento', 'bookingfacil-reservas'); ?></label>
                    <div class="wp-booking-event-media-row">
                        <button type="button" class="button" id="wp-booking-event-select-images">
                            🖼️ <?php esc_html_e('Seleccionar imágenes (máx. 6)', 'bookingfacil-reservas'); ?>
                        </button>
                        <span class="wp-booking-hint"><?php esc_html_e('La primera imagen es la portada del evento.', 'bookingfacil-reservas'); ?></span>
                    </div>
                    <div id="wp-booking-event-images-preview" class="wp-booking-event-images-preview"></div>
                    <input type="hidden" id="wp-booking-event-gallery-json" value="[]" />
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-video-url">🎬 <?php esc_html_e('Video de YouTube (URL)', 'bookingfacil-reservas'); ?></label>
                        <input type="url" id="wp-booking-event-video-url"
                            placeholder="<?php esc_attr_e('https://youtube.com/watch?v=...', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label>🗺️ <?php esc_html_e('Ubicación en el mapa', 'bookingfacil-reservas'); ?></label>
                        <div class="wp-booking-event-coords-row">
                            <input type="number" id="wp-booking-event-latitude" step="any" placeholder="Latitud" />
                            <input type="number" id="wp-booking-event-longitude" step="any" placeholder="Longitud" />
                        </div>
                        <span class="wp-booking-hint"><?php esc_html_e('Copiá las coordenadas desde Google Maps: clic derecho en el punto → coordenadas.', 'bookingfacil-reservas'); ?></span>
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-venue-name"><?php esc_html_e('Lugar / Venue', 'bookingfacil-reservas'); ?></label>
                        <input type="text" id="wp-booking-event-venue-name"
                            placeholder="<?php esc_attr_e('Ej: Predio Ferial', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-venue-address"><?php esc_html_e('Dirección', 'bookingfacil-reservas'); ?></label>
                        <input type="text" id="wp-booking-event-venue-address"
                            placeholder="<?php esc_attr_e('Ej: Av. Siempre Viva 742', 'bookingfacil-reservas'); ?>" />
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-start-at"><strong><?php esc_html_e('Inicio del evento *', 'bookingfacil-reservas'); ?></strong></label>
                        <input type="datetime-local" id="wp-booking-event-start-at" required />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-end-at"><?php esc_html_e('Fin del evento', 'bookingfacil-reservas'); ?></label>
                        <input type="datetime-local" id="wp-booking-event-end-at" />
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-sales-start"><?php esc_html_e('Apertura de venta', 'bookingfacil-reservas'); ?></label>
                        <input type="datetime-local" id="wp-booking-event-sales-start" />
                        <span class="wp-booking-hint"><?php esc_html_e('Vacío = venta abierta desde ya. Habilita countdown en el sitio.', 'bookingfacil-reservas'); ?></span>
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-sales-end"><?php esc_html_e('Cierre de venta', 'bookingfacil-reservas'); ?></label>
                        <input type="datetime-local" id="wp-booking-event-sales-end" />
                        <span class="wp-booking-hint"><?php esc_html_e('Vacío = hasta el inicio del evento.', 'bookingfacil-reservas'); ?></span>
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-total-capacity"><?php esc_html_e('Cupo total', 'bookingfacil-reservas'); ?></label>
                        <input type="number" id="wp-booking-event-total-capacity" min="1" step="1"
                            placeholder="<?php esc_attr_e('Vacío = ilimitado', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-max-free"><?php esc_html_e('Entradas gratis por email', 'bookingfacil-reservas'); ?></label>
                        <input type="number" id="wp-booking-event-max-free" min="1" max="20" step="1" value="1" />
                        <span class="wp-booking-hint"><?php esc_html_e('Máximo de entradas gratuitas por email.', 'bookingfacil-reservas'); ?></span>
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-event-status"><?php esc_html_e('Estado', 'bookingfacil-reservas'); ?></label>
                        <select id="wp-booking-event-status">
                            <option value="draft"><?php esc_html_e('Borrador', 'bookingfacil-reservas'); ?></option>
                            <option value="published"><?php esc_html_e('Publicado', 'bookingfacil-reservas'); ?></option>
                            <option value="cancelled"><?php esc_html_e('Cancelado', 'bookingfacil-reservas'); ?></option>
                            <option value="finished"><?php esc_html_e('Finalizado', 'bookingfacil-reservas'); ?></option>
                        </select>
                    </div>
                    <div class="wp-booking-form-col wp-booking-events-check-col">
                        <label class="wp-booking-events-check-label">
                            <input type="checkbox" id="wp-booking-event-require-doc" />
                            <?php esc_html_e('Exigir DNI del titular de cada entrada', 'bookingfacil-reservas'); ?>
                        </label>
                    </div>
                </div>

                <!-- Documentos y Enlaces Descargables -->
                <div class="wp-booking-form-group wp-booking-event-attachments-sec">
                    <label>📄 <?php esc_html_e('Documentos y Enlaces Descargables (PDF, Ficha Médica, Deslinde, Enlaces)', 'bookingfacil-reservas'); ?></label>
                    <div class="wp-booking-event-media-row">
                        <button type="button" class="button" id="wp-booking-event-add-attachment-file">
                            📎 <?php esc_html_e('Subir / Seleccionar archivo (PDF o Imagen)', 'bookingfacil-reservas'); ?>
                        </button>
                        <button type="button" class="button" id="wp-booking-event-add-attachment-link">
                            🔗 <?php esc_html_e('Agregar enlace externo', 'bookingfacil-reservas'); ?>
                        </button>
                    </div>
                    <span class="wp-booking-hint"><?php esc_html_e('Archivos o enlaces que los asistentes podrán descargar o consultar al reservar sus entradas.', 'bookingfacil-reservas'); ?></span>
                    <div id="wp-booking-event-attachments-list" class="wp-booking-event-attachments-list"></div>
                    <input type="hidden" id="wp-booking-event-attachments-json" value="[]" />
                </div>

                <div id="wp-booking-event-form-error" class="wp-booking-events-form-error" style="display:none;"></div>
                <div class="wp-booking-events-modal-actions">
                    <button type="button" class="button" id="wp-booking-event-btn-cancel">
                        <?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?>
                    </button>
                    <button type="submit" class="button button-primary" id="wp-booking-event-btn-save">
                        <?php esc_html_e('Guardar Evento', 'bookingfacil-reservas'); ?>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ==================== MODAL 2: TIPOS DE ENTRADA ==================== -->
    <div id="wp-booking-ticket-types-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-events-modal-lg">
            <div class="wp-booking-admin-modal-header">
                <h3 id="wp-booking-tt-modal-title">🎟️ <?php esc_html_e('Tipos de Entrada', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-tt-modal-close">&times;</button>
            </div>
            <p class="wp-booking-tt-event-name" id="wp-booking-tt-event-name"></p>

            <!-- Barra de cupo: total del evento vs asignado a tipos -->
            <div id="wp-booking-tt-capacity-bar" class="wp-booking-tt-capacity-bar" style="display:none;"></div>

            <!-- Aviso: sin Mercado Pago conectado las entradas pagas no se venden online -->
            <div id="wp-booking-tt-mp-warning" class="wp-booking-tt-mp-warning" style="display:none;">
                ⚠️ <?php esc_html_e('Mercado Pago no está conectado: las entradas con precio mayor a $0 no se podrán vender online. Conectalo en Métodos de pago.', 'bookingfacil-reservas'); ?>
            </div>

            <div class="wp-booking-events-table-wrap">
                <table class="wp-booking-admin-table widefat striped wp-booking-tt-table">
                    <thead>
                        <tr>
                            <th><?php esc_html_e('Nombre', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Precio', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Cupo', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Máx./orden', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Activa', 'bookingfacil-reservas'); ?></th>
                            <th><?php esc_html_e('Acciones', 'bookingfacil-reservas'); ?></th>
                        </tr>
                    </thead>
                    <tbody id="wp-booking-tt-table-body"></tbody>
                </table>
            </div>

            <h4 id="wp-booking-tt-form-title" class="wp-booking-tt-form-title">
                <?php esc_html_e('Nuevo tipo de entrada', 'bookingfacil-reservas'); ?>
            </h4>
            <form id="wp-booking-tt-form" class="wp-booking-tt-form">
                <input type="hidden" id="wp-booking-tt-id" />
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-tt-name"><strong><?php esc_html_e('Nombre *', 'bookingfacil-reservas'); ?></strong></label>
                        <input type="text" id="wp-booking-tt-name" required
                            placeholder="<?php esc_attr_e('Ej: General, VIP, Early Bird', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-tt-price"><?php esc_html_e('Precio (0 = gratis)', 'bookingfacil-reservas'); ?></label>
                        <input type="number" id="wp-booking-tt-price" min="0" step="0.01" value="0" required />
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-tt-capacity"><?php esc_html_e('Cupo del tipo', 'bookingfacil-reservas'); ?></label>
                        <input type="number" id="wp-booking-tt-capacity" min="1" step="1"
                            placeholder="<?php esc_attr_e('Vacío = sin límite propio', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-tt-max-per-order"><?php esc_html_e('Máx. por orden', 'bookingfacil-reservas'); ?></label>
                        <input type="number" id="wp-booking-tt-max-per-order" min="1" max="50" step="1" value="10" />
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-tt-sort"><?php esc_html_e('Orden de visualización', 'bookingfacil-reservas'); ?></label>
                        <input type="number" id="wp-booking-tt-sort" min="0" step="1" value="0" />
                    </div>
                    <div class="wp-booking-form-col wp-booking-events-check-col">
                        <label class="wp-booking-events-check-label">
                            <input type="checkbox" id="wp-booking-tt-active" checked />
                            <?php esc_html_e('Activa (visible para la venta)', 'bookingfacil-reservas'); ?>
                        </label>
                    </div>
                </div>
                <div class="wp-booking-form-col">
                    <label for="wp-booking-tt-desc"><?php esc_html_e('Beneficios / descripción del tipo', 'bookingfacil-reservas'); ?></label>
                    <textarea id="wp-booking-tt-desc" rows="3"
                        placeholder="<?php esc_attr_e("Acceso 3 días&#10;Escenario Principal&#10;Zonas Comunes", 'bookingfacil-reservas'); ?>"></textarea>
                    <p class="wp-booking-hint" style="margin-top:4px;">
                        <?php esc_html_e('Cada línea se muestra como un punto (•) en la tarjeta pública del tipo de entrada — ideal para diferenciar categorías.', 'bookingfacil-reservas'); ?>
                    </p>
                </div>

                <!-- Entrada múltiple / grupal -->
                <div class="wp-booking-tt-extra-sec">
                    <label class="wp-booking-events-check-label" style="font-weight:600; cursor:pointer;">
                        <input type="checkbox" id="wp-booking-tt-is-multiple" />
                        👥 <?php esc_html_e('¿Es una entrada múltiple / grupal? (ej. Duplas, Tríos, Relevos, Palcos)', 'bookingfacil-reservas'); ?>
                    </label>
                    <div id="wp-booking-tt-multiple-wrap" class="wp-booking-tt-multiple-wrap" style="display:none;">
                        <div class="wp-booking-tt-multiple-row">
                            <label for="wp-booking-tt-attendees-per-ticket" style="margin:0; font-weight:600; font-size:12px; color:#e4e4e7;">
                                <?php esc_html_e('Cantidad de personas por entrada:', 'bookingfacil-reservas'); ?>
                            </label>
                            <input type="number" id="wp-booking-tt-attendees-per-ticket" min="2" max="100" step="1" value="2" />
                        </div>
                        <p class="wp-booking-hint" style="margin-top:6px; font-size:12px;">
                            💡 <?php esc_html_e('Al comprar 1 entrada se restará 1 solo cupo del stock, pero se solicitarán los datos y se emitirá una entrada con QR para cada uno de los asistentes.', 'bookingfacil-reservas'); ?>
                        </p>
                    </div>
                </div>

                <!-- Campos adicionales personalizados -->
                <div class="wp-booking-tt-extra-sec">
                    <div class="wp-booking-tt-sec-head">
                        <div>
                            <span class="wp-booking-tt-sec-title">📋 <?php esc_html_e('Campos adicionales a solicitar al comprador', 'bookingfacil-reservas'); ?></span>
                            <p class="wp-booking-hint" style="margin:2px 0 0; font-size:12px;">
                                <?php esc_html_e('Información extra requerida para cada asistente (ej: Año de nacimiento, Talle de remera, Box/Club, DNI).', 'bookingfacil-reservas'); ?>
                            </p>
                        </div>
                        <button type="button" class="button button-small" id="wp-booking-tt-add-custom-field">
                            ➕ <?php esc_html_e('Agregar campo', 'bookingfacil-reservas'); ?>
                        </button>
                    </div>
                    <div id="wp-booking-tt-custom-fields-container" class="wp-booking-tt-custom-fields-list"></div>
                </div>

                <div id="wp-booking-tt-form-error" class="wp-booking-events-form-error" style="display:none;"></div>
                <div class="wp-booking-events-modal-actions">
                    <button type="button" class="button" id="wp-booking-tt-btn-reset">
                        ➕ <?php esc_html_e('Nuevo tipo', 'bookingfacil-reservas'); ?>
                    </button>
                    <button type="submit" class="button button-primary" id="wp-booking-tt-btn-save">
                        <?php esc_html_e('Guardar Tipo', 'bookingfacil-reservas'); ?>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ==================== MODAL 3: ÓRDENES / ASISTENTES ==================== -->
    <div id="wp-booking-event-orders-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-events-modal-xl">
            <div class="wp-booking-admin-modal-header">
                <h3>📋 <?php esc_html_e('Órdenes y Asistentes', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-orders-modal-close">&times;</button>
            </div>
            <div class="wp-booking-orders-modal-top">
                <p class="wp-booking-tt-event-name" id="wp-booking-orders-event-name"></p>
                <button type="button" class="button button-primary wp-booking-manual-order-btn" id="wp-booking-btn-manual-order">
                    ➕ <?php esc_html_e('Carga manual (puerta / cortesía)', 'bookingfacil-reservas'); ?>
                </button>
            </div>

            <div class="wp-booking-orders-layout">
                <!-- Columna izquierda: listado con buscador, filtro y paginación -->
                <div class="wp-booking-orders-col-list">
                    <div class="wp-booking-orders-toolbar">
                        <input type="search" id="wp-booking-orders-search"
                            placeholder="<?php esc_attr_e('🔍 Buscar nombre o email...', 'bookingfacil-reservas'); ?>" />
                        <select id="wp-booking-orders-status">
                            <option value=""><?php esc_html_e('Todos los estados', 'bookingfacil-reservas'); ?></option>
                            <option value="paid"><?php esc_html_e('✅ Pagas', 'bookingfacil-reservas'); ?></option>
                            <option value="pending"><?php esc_html_e('⏳ Pendientes', 'bookingfacil-reservas'); ?></option>
                            <option value="cancelled"><?php esc_html_e('❌ Canceladas', 'bookingfacil-reservas'); ?></option>
                        </select>
                        <button type="button" class="button wp-booking-export-btn" id="wp-booking-btn-export-orders" title="<?php esc_attr_e('Exportar inscripciones a Excel (CSV)', 'bookingfacil-reservas'); ?>">
                            ⬇ <?php esc_html_e('Exportar', 'bookingfacil-reservas'); ?>
                        </button>
                        <button type="button" class="button wp-booking-print-btn" id="wp-booking-btn-print-orders" title="<?php esc_attr_e('Imprimir lista de asistentes (respaldo para puerta)', 'bookingfacil-reservas'); ?>">
                            🖨️ <?php esc_html_e('Imprimir', 'bookingfacil-reservas'); ?>
                        </button>
                    </div>
                    <div class="wp-booking-orders-count" id="wp-booking-orders-count"></div>

                    <div class="wp-booking-events-table-wrap wp-booking-orders-table-wrap">
                        <table class="wp-booking-admin-table widefat striped">
                            <thead>
                                <tr>
                                    <th><?php esc_html_e('#', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Comprador', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Entradas', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Total', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Estado', 'bookingfacil-reservas'); ?></th>
                                </tr>
                            </thead>
                            <tbody id="wp-booking-orders-table-body"></tbody>
                        </table>
                    </div>
                    <div id="wp-booking-orders-pagination" class="wp-booking-events-pagination"></div>
                </div>

                <!-- Columna derecha: detalle de la orden seleccionada -->
                <div class="wp-booking-orders-col-detail">
                    <div id="wp-booking-order-detail-head" class="wp-booking-order-detail-head">
                        <p class="wp-booking-events-empty"><?php esc_html_e('Seleccioná una orden para ver sus entradas.', 'bookingfacil-reservas'); ?></p>
                    </div>
                    <div class="wp-booking-events-table-wrap">
                        <table class="wp-booking-admin-table widefat striped wp-booking-tt-table">
                            <thead>
                                <tr>
                                    <th><?php esc_html_e('Código', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Tipo', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Titular', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('DNI', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Datos extras', 'bookingfacil-reservas'); ?></th>
                                    <th><?php esc_html_e('Estado', 'bookingfacil-reservas'); ?></th>
                                </tr>
                            </thead>
                            <tbody id="wp-booking-order-tickets-body"></tbody>
                        </table>
                    </div>
                </div>
            </div>
            <div class="wp-booking-events-modal-actions">
                <button type="button" class="button" id="wp-booking-orders-btn-close">
                    <?php esc_html_e('Cerrar', 'bookingfacil-reservas'); ?>
                </button>
            </div>
        </div>
    </div>

    <!-- ==================== MODAL 4: CARGA MANUAL DE ASISTENTE ==================== -->
    <div id="wp-booking-manual-order-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-events-modal-lg">
            <div class="wp-booking-admin-modal-header">
                <h3>➕ <?php esc_html_e('Carga manual de asistente', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-manual-modal-close">&times;</button>
            </div>
            <p class="wp-booking-tt-event-name" id="wp-booking-manual-event-name"></p>

            <form id="wp-booking-manual-order-form">
                <div id="wp-booking-mo-trial-alert" class="wp-booking-events-alert wp-booking-events-alert-danger" style="display:none; margin-bottom:14px; padding:12px 14px; border-radius:8px; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.4); color:#fca5a5; font-size:13px; line-height:1.5;"></div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-mo-name"><strong><?php esc_html_e('Nombre y Apellido *', 'bookingfacil-reservas'); ?></strong></label>
                        <input type="text" id="wp-booking-mo-name" required
                            placeholder="<?php esc_attr_e('Ej: Juan Pérez', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-mo-email"><strong><?php esc_html_e('Email *', 'bookingfacil-reservas'); ?></strong></label>
                        <input type="email" id="wp-booking-mo-email" required
                            placeholder="<?php esc_attr_e('Ej: juan@email.com', 'bookingfacil-reservas'); ?>" />
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-mo-phone"><?php esc_html_e('Teléfono', 'bookingfacil-reservas'); ?></label>
                        <input type="text" id="wp-booking-mo-phone"
                            placeholder="<?php esc_attr_e('Ej: 3534...', 'bookingfacil-reservas'); ?>" />
                    </div>
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-mo-document"><?php esc_html_e('DNI', 'bookingfacil-reservas'); ?></label>
                        <input type="text" id="wp-booking-mo-document"
                            placeholder="<?php esc_attr_e('Ej: 30.492.662', 'bookingfacil-reservas'); ?>" />
                    </div>
                </div>
                <div class="wp-booking-form-row-2">
                    <div class="wp-booking-form-col">
                        <label for="wp-booking-mo-payment"><strong><?php esc_html_e('Forma de pago', 'bookingfacil-reservas'); ?></strong></label>
                        <select id="wp-booking-mo-payment">
                            <option value="cash"><?php esc_html_e('💵 Efectivo', 'bookingfacil-reservas'); ?></option>
                            <option value="transfer"><?php esc_html_e('🏦 Transferencia', 'bookingfacil-reservas'); ?></option>
                            <option value="other"><?php esc_html_e('🏷️ Otro', 'bookingfacil-reservas'); ?></option>
                            <option value="courtesy"><?php esc_html_e('🎁 Cortesía (sin cargo)', 'bookingfacil-reservas'); ?></option>
                        </select>
                    </div>
                    <div class="wp-booking-form-col wp-booking-mo-total-col">
                        <label><?php esc_html_e('Total a registrar', 'bookingfacil-reservas'); ?></label>
                        <div id="wp-booking-mo-total" class="wp-booking-mo-total">$0</div>
                    </div>
                </div>

                <div class="wp-booking-form-row-2" id="wp-booking-mo-note-row" style="display:none;">
                    <div class="wp-booking-form-col" style="grid-column: 1 / -1;">
                        <label for="wp-booking-mo-note"><strong id="wp-booking-mo-note-label"><?php esc_html_e('Referencia / Comprobante de pago', 'bookingfacil-reservas'); ?></strong></label>
                        <input type="text" id="wp-booking-mo-note" placeholder="<?php esc_attr_e('Ej: Nro de comprobante, alias o detalle...', 'bookingfacil-reservas'); ?>" />
                    </div>
                </div>

                <h4 class="wp-booking-tt-form-title"><?php esc_html_e('Entradas a generar', 'bookingfacil-reservas'); ?></h4>
                <div id="wp-booking-mo-tickets"></div>
                <button type="button" class="button" id="wp-booking-mo-add-ticket">
                    ➕ <?php esc_html_e('Agregar entrada', 'bookingfacil-reservas'); ?>
                </button>

                <div id="wp-booking-mo-form-error" class="wp-booking-events-form-error" style="display:none;"></div>
                <div id="wp-booking-mo-success" class="wp-booking-mo-success" style="display:none;"></div>
                <div class="wp-booking-events-modal-actions">
                    <button type="button" class="button" id="wp-booking-mo-btn-cancel">
                        <?php esc_html_e('Cancelar', 'bookingfacil-reservas'); ?>
                    </button>
                    <button type="submit" class="button button-primary" id="wp-booking-mo-btn-save">
                        <?php esc_html_e('Registrar y generar entradas', 'bookingfacil-reservas'); ?>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ==================== MODAL 5: REPORTE DEL EVENTO ==================== -->
    <div id="wp-booking-event-report-modal" class="wp-booking-admin-modal" style="display:none;">
        <div class="wp-booking-admin-modal-content wp-booking-events-modal-xl">
            <div class="wp-booking-admin-modal-header">
                <h3>📊 <?php esc_html_e('Reporte del Evento', 'bookingfacil-reservas'); ?></h3>
                <button type="button" class="wp-booking-admin-modal-close" id="wp-booking-report-modal-close">&times;</button>
            </div>
            <p class="wp-booking-tt-event-name" id="wp-booking-report-event-name"></p>
            <div id="wp-booking-report-body">
                <p class="wp-booking-events-loading" style="text-align:center;padding:30px;">Generando reporte...</p>
            </div>
            <div class="wp-booking-events-modal-actions">
                <button type="button" class="button" id="wp-booking-report-btn-close">
                    <?php esc_html_e('Cerrar', 'bookingfacil-reservas'); ?>
                </button>
            </div>
        </div>
    </div>
    <?php
}
