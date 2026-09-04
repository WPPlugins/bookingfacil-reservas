<?php
/**
 * Módulo de Shortcodes del Plugin
 *
 * Registra y gestiona el shortcode [booking_facil_catalog] para mostrar propiedades.
 */

// Evitar acceso directo
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

// Registrar los scripts y estilos necesarios del plugin
function booking_facil_register_assets() {
    wp_register_style(
        'booking-facil-flatpickr-css',
        BOOKING_FACIL_URL . 'assets/css/vendor/flatpickr.min.css',
        array(),
        '4.6.13'
    );

    wp_register_style(
        'booking-facil-frontend-common-style',
        BOOKING_FACIL_URL . 'assets/css/frontend/frontend-common.css',
        array('booking-facil-flatpickr-css'),
        BOOKING_FACIL_VERSION
    );

    wp_register_style(
        'booking-facil-frontend-search-style',
        BOOKING_FACIL_URL . 'assets/css/frontend/frontend-search.css',
        array('booking-facil-frontend-common-style'),
        BOOKING_FACIL_VERSION
    );

    wp_register_style(
        'booking-facil-frontend-detail-style',
        BOOKING_FACIL_URL . 'assets/css/frontend/frontend-detail.css',
        array('booking-facil-frontend-common-style'),
        BOOKING_FACIL_VERSION
    );

    wp_register_script(
        'booking-facil-flatpickr-js',
        BOOKING_FACIL_URL . 'assets/js/vendor/flatpickr.min.js',
        array(),
        '4.6.13',
        true
    );

    wp_register_script(
        'booking-facil-flatpickr-es-js',
        BOOKING_FACIL_URL . 'assets/js/vendor/flatpickr-es.js',
        array('booking-facil-flatpickr-js'),
        '4.6.13',
        true
    );

    wp_register_script(
        'booking-facil-frontend-common',
        BOOKING_FACIL_URL . 'assets/js/frontend/frontend-common.js',
        array('booking-facil-flatpickr-es-js'),
        BOOKING_FACIL_VERSION,
        true
    );

    wp_register_script(
        'booking-facil-frontend-search',
        BOOKING_FACIL_URL . 'assets/js/frontend/frontend-search.js',
        array('booking-facil-frontend-common'),
        BOOKING_FACIL_VERSION,
        true
    );

    wp_register_script(
        'booking-facil-frontend-detail',
        BOOKING_FACIL_URL . 'assets/js/frontend/frontend-detail.js',
        array('booking-facil-frontend-common', 'booking-facil-qrcode'),
        BOOKING_FACIL_VERSION,
        true
    );

    wp_register_script(
        'booking-facil-frontend-checkout',
        BOOKING_FACIL_URL . 'assets/js/frontend/frontend-checkout.js',
        array('booking-facil-frontend-common', 'booking-facil-qrcode'),
        BOOKING_FACIL_VERSION,
        true
    );

    wp_register_script(
        'booking-facil-qrcode',
        BOOKING_FACIL_URL . 'assets/js/vendor/qrcode.min.js',
        array(),
        '1.0.0',
        true
    );

    // Encolar estilos frontend en el <head> solo en páginas que usan el shortcode.
    if ( ! is_admin() ) {
        global $post;
        $should_enqueue = false;
        if ( is_a( $post, 'WP_Post' ) ) {
            $should_enqueue = has_shortcode( $post->post_content, 'booking_facil_search' )
                || has_shortcode( $post->post_content, 'booking_facil_catalog' );
        }
        $should_enqueue = apply_filters( 'booking_facil_should_enqueue_frontend_assets', $should_enqueue, $post );

        if ( $should_enqueue ) {
            wp_enqueue_style( 'booking-facil-frontend-common-style' );
            wp_enqueue_style( 'booking-facil-frontend-search-style' );
            wp_enqueue_style( 'booking-facil-frontend-detail-style' );
        }
    }
}
add_action( 'wp_enqueue_scripts', 'booking_facil_register_assets' );

/**
 * Localiza la configuración del frontend para JavaScript de forma nativa.
 */
function booking_facil_localize_frontend_config( $saved_api_key, $status ) {
    static $localized = false;
    if ( $localized ) {
        return;
    }
    $localized = true;

    $contact_email = booking_facil_get_contact_email();
    $whatsapp_number = get_option( 'booking_facil_whatsapp_number', '' );
    $booking_steps = get_option( 'booking_facil_booking_steps', array() );

    $api_data = get_transient( 'booking_facil_api_data' );
    $turnstile_sitekey = ( is_array( $api_data ) && isset( $api_data['turnstile_sitekey'] ) && ! empty( $api_data['turnstile_sitekey'] ) ) ? $api_data['turnstile_sitekey'] : '';

    wp_localize_script(
        'booking-facil-frontend-common',
        'bookingFacilConfig',
        array(
            'status'  => $status,
            'contact_email' => $contact_email,
            'whatsapp_number' => $whatsapp_number,
            'booking_steps' => $booking_steps,
            'turnstile_sitekey' => $turnstile_sitekey,
            'placeholder_url' => BOOKING_FACIL_URL . 'assets/placeholder-unit.svg',
        )
    );

    // Encolar el widget de Turnstile desde PHP cuando el sitio tenga un sitekey configurado.
    // El servicio de Cloudflare se declara en la sección Third Party Services del readme.
    if ( ! empty( $turnstile_sitekey ) ) {
        wp_enqueue_script(
            'cloudflare-turnstile',
            'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
            array(),
            null,
            true
        );
    }
}

/**
 * Renderiza un mensaje amigable según el estado de la conexión con el servidor SaaS.
 *
 * @param string $status Estado devuelto por booking_facil_check_api_status.
 * @return string HTML del mensaje.
 */
function booking_facil_render_status_error( $status ) {
    // En el frontend siempre mostramos un mensaje neutro y amigable para el cliente final,
    // sin importar si la licencia esta vencida, sin activar o el servidor tuvo un error.
    return booking_facil_render_unavailable_message();
}

/**
 * Renderiza un mensaje amigable cuando el sistema de reservas no esta disponible,
 * por licencia vencida, sin activar o sin propiedades configuradas.
 *
 * @return string HTML del mensaje.
 */
function booking_facil_render_unavailable_message( $admin_note = '' ) {
    $whatsapp_number = get_option( 'booking_facil_whatsapp_number', '' );
    $contact_email   = booking_facil_get_contact_email();
    $property_name   = get_option( 'booking_facil_property_name', get_bloginfo( 'name' ) );

    $message = sprintf( 'Hola, me interesa consultar disponibilidad y tarifas en %s.', sanitize_text_field( $property_name ) );
    $whatsapp_url = $whatsapp_number ? 'https://wa.me/' . $whatsapp_number . '?text=' . rawurlencode( $message ) : '';
    $clean_mailto = preg_replace( '/\s+/', '', (string) $contact_email );
    $email_url    = $clean_mailto ? 'mailto:' . $clean_mailto . '?subject=' . rawurlencode( 'Consulta de disponibilidad' ) : '';

    $html = '<div class="wp-booking-unavailable">';
    $html .= '<div class="wp-booking-unavailable__icon">🔒</div>';
    $html .= '<h3 class="wp-booking-unavailable__title">' . esc_html__( 'Reservas online no disponibles', 'bookingfacil-reservas' ) . '</h3>';
    $html .= '<p class="wp-booking-unavailable__text">' . esc_html__( 'En este momento el sistema de reservas online de Booking Facil no esta activo para este establecimiento. Para consultar disponibilidad, tarifas y realizar una reserva, te recomendamos contactarte directamente.', 'bookingfacil-reservas' ) . '</p>';

    if ( $whatsapp_number || $contact_email ) {
        $html .= '<div class="wp-booking-unavailable__actions">';
        if ( $whatsapp_number ) {
            $html .= '<a href="' . esc_url( $whatsapp_url ) . '" target="_blank" class="wp-booking-btn wp-booking-btn-whatsapp">💬 ' . esc_html__( 'Consultar por WhatsApp', 'bookingfacil-reservas' ) . '</a>';
        }
        if ( $contact_email ) {
            $html .= '<a href="' . esc_url( $email_url ) . '" class="wp-booking-btn wp-booking-btn-book">✉️ ' . esc_html__( 'Enviar email', 'bookingfacil-reservas' ) . '</a>';
        }
        $html .= '</div>';
    }

    if ( $admin_note ) {
        $html .= '<p class="wp-booking-unavailable__admin-note">' . wp_kses_post( $admin_note ) . '</p>';
    }

    $html .= '</div>';

    return $html;
}

/**
 * Devuelve el precio base efectivo de una unidad, usando base_price o el menor precio
 * de las tarifas (rates) configuradas.
 */
function booking_facil_get_unit_effective_price( $unit ) {
    if ( ! empty( $unit['base_price'] ) && $unit['base_price'] > 0 ) {
        return floatval( $unit['base_price'] );
    }

    if ( ! empty( $unit['rates'] ) && is_array( $unit['rates'] ) ) {
        $prices = array_filter( array_map( function( $rate ) {
            return isset( $rate['price'] ) ? floatval( $rate['price'] ) : 0;
        }, $unit['rates'] ) );
        if ( ! empty( $prices ) ) {
            return min( $prices );
        }
    }

    return 0;
}

/**
 * Devuelve el inventario efectivo de una unidad, usando inventory o el mayor valor
 * de las tarifas (rates) configuradas.
 */
function booking_facil_get_unit_effective_inventory( $unit ) {
    if ( isset( $unit['inventory'] ) && intval( $unit['inventory'] ) > 0 ) {
        return intval( $unit['inventory'] );
    }

    if ( ! empty( $unit['rates'] ) && is_array( $unit['rates'] ) ) {
        $inventories = array_filter( array_map( function( $rate ) {
            return isset( $rate['inventory'] ) ? intval( $rate['inventory'] ) : 0;
        }, $unit['rates'] ) );
        if ( ! empty( $inventories ) ) {
            return max( $inventories );
        }
    }

    return 0;
}

/**
 * Función callback del shortcode [booking_facil_catalog]
 */
function booking_facil_render_catalog_shortcode( $atts ) {
    $atts = shortcode_atts(
        array(
            'background_image' => '',
            'card_background'  => '',
            'floating'         => 'no',
        ),
        $atts,
        'booking_facil_catalog'
    );

    // Encolar los estilos y scripts solo cuando el shortcode se dibuje
    wp_enqueue_style( 'booking-facil-flatpickr-css' );
    wp_enqueue_style( 'booking-facil-frontend-common-style' );
    wp_enqueue_style( 'booking-facil-frontend-search-style' );
    wp_enqueue_script( 'booking-facil-frontend-checkout' );

    $saved_api_key = booking_facil_get_api_key();
    $saved_email   = booking_facil_get_email();
    $api_data      = booking_facil_check_api_status( $saved_api_key );

    // Atributos visuales para el shortcode
    $container_class = 'wp-booking-container';
    $container_style = '';
    if ( ! empty( $atts['background_image'] ) ) {
        $container_style .= 'background-image: url(' . esc_url( $atts['background_image'] ) . '); background-size: cover; background-position: center; background-repeat: no-repeat;';
    }
    if ( 'yes' === $atts['floating'] ) {
        $container_class .= ' booking-facil-floating';
    }

    $card_style = '';
    if ( ! empty( $atts['card_background'] ) ) {
        $card_style = ' style="background: ' . esc_attr( $atts['card_background'] ) . ';"';
    }

    // Iniciar buffer para el HTML
    ob_start();

    // 1. Validar el estado de la API key
    $status = isset( $api_data['status'] ) ? $api_data['status'] : 'inactive';

    if ( 'active' !== $status && 'paused' !== $status ) {
        // Mostrar mensaje amigable según el estado real (sin conexión, sin activar, etc.)
        echo booking_facil_render_status_error( $status );
        return ob_get_clean();
    }

    // Localizar configuración del frontend para JavaScript
    booking_facil_localize_frontend_config( $saved_api_key, $status );

    // 2. Consultar alojamientos/propiedades a la API (credenciales por headers, no por query string)
    $api_base = booking_facil_get_api_url();
    $response = wp_remote_get(
        $api_base . '/properties',
        array(
            'headers' => array(
                'X-Owner-Api-Key' => $saved_api_key,
                'X-Owner-Email'   => $saved_email,
                'X-WP-Site-URL'   => site_url(),
            ),
            'timeout' => 30,
        )
    );

    if ( is_wp_error( $response ) ) {
        booking_facil_log("[Booking Fácil Catalog] Error de red al consultar propiedades: " . $response->get_error_message());
        echo booking_facil_render_status_error( 'error' );
        return ob_get_clean();
    }

    $body = wp_remote_retrieve_body( $response );
    $data = json_decode( $body, true );

    if ( ! empty( $data['subscriptionStatus'] ) ) {
        $status = $data['subscriptionStatus'];
        $transient_key = 'booking_facil_api_data';
        $cached_api = get_transient( $transient_key );
        if ( is_array( $cached_api ) ) {
            $cached_api['status'] = $status;
            set_transient( $transient_key, $cached_api, 3 * MINUTE_IN_SECONDS );
        }
    } else if ( ! empty( $data['is_paused'] ) ) {
        $status = 'paused';
    }

    if ( empty( $data['success'] ) || empty( $data['properties'] ) ) {
        $code = wp_remote_retrieve_response_code( $response );
        booking_facil_log("[Booking Fácil Catalog] Respuesta vacía o error del backend. Code: $code, Body: $body");
        echo '<div class="wp-booking-error-msg"><p>' . esc_html__( 'No hay unidades de alojamiento disponibles actualmente.', 'bookingfacil-reservas' ) . '</p></div>';
        return ob_get_clean();
    }

    $properties = $data['properties'];
    $property = $properties[0]; // Tomar el complejo/establecimiento único
    $units = isset( $property['units'] ) ? $property['units'] : array();

    booking_facil_log("[Booking Fácil Catalog] Unidades recibidas: " . count($units) . " para propiedad ID: " . (isset($property['id']) ? $property['id'] : 'N/A'));

    // Registrar renderizado del modal en el footer
    add_action( 'wp_footer', 'booking_facil_render_footer_modal' );

    // Filtrar unidades válidas y definir el layout del grid según cantidad.
    $valid_units_list = array();
    foreach ( $units as $unit ) {
        // Omitir unidades pausadas
        if ( ! empty( $unit['is_paused'] ) ) {
            booking_facil_log("[Booking Fácil Catalog] Unidad pausada omitida: " . (isset($unit['name']) ? $unit['name'] : 'ID ' . $unit['id']));
            continue;
        }

        // En modo pausa el catálogo muestra las unidades sin tarifas ni disponibilidad,
        // para que el visitante pueda consultar por WhatsApp.
        if ( 'paused' === $status ) {
            $valid_units_list[] = $unit;
            continue;
        }

        $effective_price     = booking_facil_get_unit_effective_price( $unit );
        $effective_inventory = booking_facil_get_unit_effective_inventory( $unit );

        // Regla: omitir si no hay precio ni disponibilidad efectivos
        if ( $effective_price <= 0 || $effective_inventory <= 0 ) {
            booking_facil_log("[Booking Fácil Catalog] Unidad omitida: " . (isset($unit['name']) ? $unit['name'] : 'ID ' . $unit['id']) . " - effective_price: $effective_price, effective_inventory: $effective_inventory, base_price: " . (isset($unit['base_price']) ? $unit['base_price'] : 'N/A') . ", inventory: " . (isset($unit['inventory']) ? $unit['inventory'] : 'N/A') . ", rates: " . (isset($unit['rates']) ? count($unit['rates']) : 'N/A'));
            continue;
        }
        $valid_units_list[] = $unit;
    }

    $valid_units   = count( $valid_units_list );

    // Fallback inteligente: si existen unidades registradas pero ninguna tiene precio/stock online activo
    // (típico en Modo Catálogo o cambio en caliente), forzar la visualización en Modo Catálogo derivando a WhatsApp.
    if ( 0 === $valid_units && ! empty( $units ) ) {
        $non_paused = array_filter( $units, function( $u ) {
            return empty( $u['is_paused'] );
        });
        if ( ! empty( $non_paused ) ) {
            $valid_units_list = array_values( $non_paused );
            $valid_units      = count( $valid_units_list );
            $status           = 'paused';
        }
    }

    $grid_modifier = $valid_units === 1 ? 'wp-booking-grid--1' : ( $valid_units === 2 ? 'wp-booking-grid--2' : 'wp-booking-grid--many' );
    ?>
    <div class="<?php echo esc_attr( $container_class ); ?>" style="<?php echo esc_attr( $container_style ); ?>">
        <?php if ( 'paused' === $status ) : ?>
            <div class="wp-booking-paused-notice">
                <p>⚠️ <strong><?php esc_html_e( 'Atención:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Estamos en modo catálogo. Consultá disponibilidad y tarifas directamente por WhatsApp.', 'bookingfacil-reservas' ); ?></p>
            </div>
        <?php endif; ?>

        <h2 class="wbf-style-f6b146f0">
            <?php echo esc_html( $property['name'] ); ?>
        </h2>

        <div class="wp-booking-grid <?php echo esc_attr( $grid_modifier ); ?>">
            <?php foreach ( $valid_units_list as $unit ) : 
                $effective_price = booking_facil_get_unit_effective_price( $unit );
                $effective_inventory = booking_facil_get_unit_effective_inventory( $unit );
                $images = ! empty( $unit['images'] ) ? $unit['images'] : array();
                $thumb = ! empty( $images ) ? $images[0] : BOOKING_FACIL_URL . 'assets/placeholder-unit.svg';
                $services = ! empty( $unit['services'] ) ? $unit['services'] : array();
                ?>
                <div class="wp-booking-card wp-booking-ic-cc3adefa"<?php if ( ! empty( $atts['card_background'] ) ) { echo ''; } ?> data-id="<?php echo esc_attr( $unit['id'] ); ?>" data-name="<?php echo esc_attr( $unit['name'] ); ?>">
                    <div class="wp-booking-card-image" style="background-image: url('<?php echo esc_url( $thumb ); ?>');">
                        <?php if ( ! empty( $unit['video_url'] ) ) : ?>
                            <span class="wp-booking-video-badge wbf-style-0e5385e5">🎥 Video</span>
                        <?php endif; ?>
                    </div>
                    <div class="wp-booking-card-content">
                        <h3><?php echo esc_html( $unit['name'] ); ?></h3>
                        <?php
                        $unit_description = ! empty( $unit['description'] ) ? $unit['description'] : '';
                        if ( mb_strlen( $unit_description ) > 200 ) {
                            $unit_description = mb_substr( $unit_description, 0, 200 ) . '...';
                        }
                        ?>
                        <p class="wp-booking-card-desc"><?php echo esc_html( $unit_description ); ?></p>
                        
                        <div class="wp-booking-card-details">
                            <span>👥 <?php printf( esc_html__( 'Capacidad: %d adultos, %d niños', 'bookingfacil-reservas' ), $unit['capacity']['adults'], $unit['capacity']['children'] ); ?></span>
                        </div>

                        <?php if ( ! empty( $services ) ) : ?>
                            <div class="wp-booking-services wbf-style-b1e05f13">
                                <?php foreach ( $services as $service ) :
                                    $is_free_service = (float) $service['price'] === 0.0;
                                    $service_badge_class = $is_free_service ? 'wp-booking-service-badge wp-booking-service-included wbf-style-ad1b350d' : 'wp-booking-service-badge wbf-style-ad1b350d';
                                    $price_text = $is_free_service ? '✅ ' . esc_html__( 'Incluido', 'bookingfacil-reservas' ) : '+$' . number_format( $service['price'], 0, ',', '.' );
                                    ?>
                                    <span class="<?php echo esc_attr( $service_badge_class ); ?>">
                                        <?php echo esc_html( $service['name'] ); ?> (<?php echo esc_html( $price_text ); ?>)
                                    </span>
                                <?php endforeach; ?>
                            </div>
                        <?php endif; ?>

                        <div class="wp-booking-card-footer">
                            <span class="wp-booking-price">
                                <?php if ( $effective_price > 0 ) : ?>
                                    $<?php echo esc_html( number_format( $effective_price, 0, ',', '.' ) ); ?> <small>ARS / <?php esc_html_e( 'noche', 'bookingfacil-reservas' ); ?></small>
                                <?php else : ?>
                                    <span class="wbf-style-ffb7393c"><?php esc_html_e( 'Consultar tarifa', 'bookingfacil-reservas' ); ?></span>
                                <?php endif; ?>
                            </span>
                            
                            <?php if ( 'paused' === $status ) : 
                                // Enlace de WhatsApp para modo pausa
                                $whatsapp_phone = get_option( 'booking_facil_whatsapp_number', '' );
                                if ( ! empty( $whatsapp_phone ) ) :
                                    $message = sprintf( 'Hola, me interesa consultar la disponibilidad de la unidad "%s" en "%s".', sanitize_text_field( $unit['name'] ), sanitize_text_field( $property['name'] ) );
                                    $whatsapp_url = 'https://wa.me/' . $whatsapp_phone . '?text=' . rawurlencode( $message );
                                    ?>
                                    <a href="<?php echo esc_url( $whatsapp_url ); ?>" target="_blank" rel="noopener noreferrer" class="wp-booking-btn wp-booking-btn-whatsapp">
                                        💬 <?php esc_html_e( 'Consultar WhatsApp', 'bookingfacil-reservas' ); ?>
                                    </a>
                                <?php endif; ?>
                            <?php else : ?>
                                <button type="button" class="wp-booking-btn wp-booking-btn-book wp-booking-open-modal" data-property-id="<?php echo esc_attr( $property['id'] ); ?>" data-unit-id="<?php echo esc_attr( $unit['id'] ); ?>" data-unit-name="<?php echo esc_attr( $unit['name'] ); ?>" data-unit-services="<?php echo esc_attr( wp_json_encode( $services ) ); ?>">
                                    📅 <?php esc_html_e( 'Reservar Online', 'bookingfacil-reservas' ); ?>
                                </button>
                            <?php endif; ?>
                        </div>
                    </div>
                </div>
            <?php endforeach; ?>
            <?php if ( $valid_units === 0 ) : ?>
                <div class="wbf-style-81eeea70">
                    <p class="wbf-style-dd10efcb">⚠️ <?php esc_html_e( 'No hay unidades disponibles para mostrar', 'bookingfacil-reservas' ); ?></p>
                    <p class="wbf-style-7cd1a018"><?php esc_html_e( 'Verificá que las unidades tengan un precio base mayor a cero y stock de inventario disponible. Si usás tarifas por temporada, el sistema ahora también las utiliza como fallback.', 'bookingfacil-reservas' ); ?></p>
                    <?php if ( current_user_can( 'manage_options' ) ) : ?>
                        <div class="wbf-style-a2a84705">
                            <p class="wbf-style-6ba8d324"><?php esc_html_e( 'Diagnóstico para administrador:', 'bookingfacil-reservas' ); ?></p>
                            <p class="wbf-style-6b975eb8"><?php printf( esc_html__( 'Propiedad: %s (ID: %d)', 'bookingfacil-reservas' ), esc_html( $property['name'] ), intval( $property['id'] ) ); ?></p>
                            <p class="wbf-style-6b975eb8"><?php printf( esc_html__( 'Unidades recibidas: %d', 'bookingfacil-reservas' ), count( $units ) ); ?></p>
                            <?php if ( empty( $units ) ) : ?>
                                <p class="wbf-style-626d4408"><?php esc_html_e( 'La API no devolvió unidades. Revisá la configuración del alojamiento.', 'bookingfacil-reservas' ); ?></p>
                            <?php else : ?>
                                <table class="wbf-style-0c514245">
                                    <thead>
                                        <tr class="wbf-style-e484d16b">
                                            <th class="wbf-style-9b01a965"><?php esc_html_e( 'Unidad', 'bookingfacil-reservas' ); ?></th>
                                            <th class="wbf-style-9b01a965"><?php esc_html_e( 'base_price', 'bookingfacil-reservas' ); ?></th>
                                            <th class="wbf-style-9b01a965"><?php esc_html_e( 'inventory', 'bookingfacil-reservas' ); ?></th>
                                            <th class="wbf-style-9b01a965"><?php esc_html_e( 'Tarifas', 'bookingfacil-reservas' ); ?></th>
                                            <th class="wbf-style-9b01a965"><?php esc_html_e( 'Precio efectivo', 'bookingfacil-reservas' ); ?></th>
                                            <th class="wbf-style-9b01a965"><?php esc_html_e( 'Stock efectivo', 'bookingfacil-reservas' ); ?></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <?php foreach ( $units as $debug_unit ) : 
                                            $debug_price = booking_facil_get_unit_effective_price( $debug_unit );
                                            $debug_inventory = booking_facil_get_unit_effective_inventory( $debug_unit );
                                            ?>
                                            <tr>
                                                <td class="wbf-style-29b6dd57"><?php echo esc_html( isset( $debug_unit['name'] ) ? $debug_unit['name'] : __( 'Sin nombre', 'bookingfacil-reservas' ) ); ?></td>
                                                <td class="wbf-style-29b6dd57"><?php echo isset( $debug_unit['base_price'] ) ? esc_html( $debug_unit['base_price'] ) : '-'; ?></td>
                                                <td class="wbf-style-29b6dd57"><?php echo isset( $debug_unit['inventory'] ) ? esc_html( $debug_unit['inventory'] ) : '-'; ?></td>
                                                <td class="wbf-style-29b6dd57"><?php echo esc_html( isset( $debug_unit['rates'] ) ? count( $debug_unit['rates'] ) : 0 ); ?></td>
                                                <td class="wp-booking-ic-ffdd6e48"><?php echo esc_html( $debug_price ); ?></td>
                                                <td class="wp-booking-ic-e2fbdeee"><?php echo esc_html( $debug_inventory ); ?></td>
                                            </tr>
                                        <?php endforeach; ?>
                                    </tbody>
                                </table>
                                <p class="wbf-style-a66e5475"><?php esc_html_e( 'Unidad mostrada = precio efectivo > 0 y stock efectivo > 0.', 'bookingfacil-reservas' ); ?></p>
                            <?php endif; ?>
                        </div>
                    <?php endif; ?>
                </div>
                <?php booking_facil_log("[Booking Fácil Catalog] No hay unidades válidas para mostrar. Revise precios e inventario."); ?>
            <?php endif; ?>
        </div>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode( 'booking_facil_catalog', 'booking_facil_render_catalog_shortcode' );

/**
 * Función callback del shortcode [booking_facil_search]
 */
function booking_facil_render_search_shortcode( $atts ) {
    $atts = shortcode_atts(
        array(
            'background_image' => '',
            'card_background'  => '',
            'floating'         => 'no',
        ),
        $atts,
        'booking_facil_search'
    );

    // Encolar los estilos y scripts solo cuando el shortcode se dibuje
    wp_enqueue_style( 'booking-facil-flatpickr-css' );
    wp_enqueue_style( 'booking-facil-frontend-common-style' );
    wp_enqueue_style( 'booking-facil-frontend-search-style' );
    wp_enqueue_style( 'booking-facil-frontend-detail-style' );
    wp_enqueue_script( 'booking-facil-frontend-search' );
    wp_enqueue_script( 'booking-facil-frontend-detail' );
    wp_enqueue_script( 'booking-facil-frontend-checkout' );

    $saved_api_key = booking_facil_get_api_key();
    $saved_email   = booking_facil_get_email();
    $api_data      = booking_facil_check_api_status( $saved_api_key );

    // Atributos visuales para el shortcode
    $container_class = 'wp-booking-container wp-booking-search-container';
    $container_style = '';
    if ( ! empty( $atts['background_image'] ) ) {
        $container_style .= 'background-image: url(' . esc_url( $atts['background_image'] ) . '); background-size: cover; background-position: center; background-repeat: no-repeat;';
    }
    if ( 'yes' === $atts['floating'] ) {
        $container_class .= ' booking-facil-floating';
    }

    $card_class = 'wp-booking-search-card';
    $card_style = '';
    if ( ! empty( $atts['card_background'] ) ) {
        $card_style .= 'background: ' . esc_attr( $atts['card_background'] ) . ';';
    }

    // Iniciar buffer para el HTML
    ob_start();

    // 1. Validar el estado de la API key
    $status = isset( $api_data['status'] ) ? $api_data['status'] : 'inactive';

    if ( 'active' !== $status && 'paused' !== $status ) {
        // Mostrar mensaje amigable según el estado real (sin conexión, sin activar, etc.)
        echo booking_facil_render_status_error( $status );
        return ob_get_clean();
    }

    // Localizar configuración del frontend para JavaScript
    booking_facil_localize_frontend_config( $saved_api_key, $status );

    // Para el buscador interactivo, necesitamos obtener el property_id del complejo para pasárselo al frontend.
    // Credenciales por headers, no por query string.
    $api_base = booking_facil_get_api_url();
    $response = wp_remote_get(
        $api_base . '/properties',
        array(
            'headers' => array(
                'X-Owner-Api-Key' => $saved_api_key,
                'X-Owner-Email'   => $saved_email,
                'X-WP-Site-URL'   => site_url(),
            ),
            'timeout' => 30,
        )
    );
    $property_id = '';
    $property_name = '';
    if ( is_wp_error( $response ) ) {
        booking_facil_log("[Booking Fácil Search] Error de red al inicializar propiedades: " . $response->get_error_message());
        echo booking_facil_render_status_error( 'error' );
        return ob_get_clean();
    }

    $body = wp_remote_retrieve_body( $response );
    $data = json_decode( $body, true );

    if ( ! empty( $data['subscriptionStatus'] ) ) {
        $status = $data['subscriptionStatus'];
        $transient_key = 'booking_facil_api_data';
        $cached_api = get_transient( $transient_key );
        if ( is_array( $cached_api ) ) {
            $cached_api['status'] = $status;
            set_transient( $transient_key, $cached_api, 3 * MINUTE_IN_SECONDS );
        }
    } else if ( ! empty( $data['is_paused'] ) ) {
        $status = 'paused';
    }

    $code = wp_remote_retrieve_response_code( $response );
    if ( ! empty( $data['success'] ) && ! empty( $data['properties'] ) ) {
        $property_id = $data['properties'][0]['id'];
        $property_name = $data['properties'][0]['name'];
    } else {
        booking_facil_log("[Booking Fácil Search] No se pudieron obtener propiedades. Code: $code, Body: $body");
    }

    if ( ! $property_id ) {
        echo booking_facil_render_unavailable_message();
        return ob_get_clean();
    }

    // Registrar renderizado del modal en el footer
    add_action( 'wp_footer', 'booking_facil_render_footer_modal' );
    
    $today = date('Y-m-d');
    $tomorrow = date('Y-m-d', strtotime('+1 day'));
    ?>
    <div class="<?php echo esc_attr( $container_class ); ?>" id="wp-booking-search-wrapper" style="<?php echo esc_attr( $container_style ); ?>" data-property-id="<?php echo esc_attr( $property_id ); ?>" data-property-name="<?php echo esc_attr( $property_name ); ?>">
        <?php if ( 'paused' === $status ) : ?>
            <div class="wp-booking-paused-notice">
                <p>⚠️ <strong><?php esc_html_e( 'Atención:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Estamos en modo catálogo. Consultá disponibilidad y tarifas directamente por WhatsApp.', 'bookingfacil-reservas' ); ?></p>
            </div>
        <?php endif; ?>

        <div class="<?php echo esc_attr( $card_class ); ?>" style="<?php echo esc_attr( $card_style ); ?>">
            <h3>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-title-svg"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                <?php esc_html_e( 'Buscar Disponibilidad', 'bookingfacil-reservas' ); ?>
            </h3>
            <form id="wp-booking-search-form" class="wp-booking-search-form">
                <div class="wp-booking-search-fields">
                    <div class="wp-booking-search-field dates-field">
                        <label for="search_dates"><?php esc_html_e( 'Fechas de Estadía', 'bookingfacil-reservas' ); ?></label>
                        <div class="wp-booking-dates-input-wrapper">
                            <input type="text" id="search_dates" placeholder="<?php esc_attr_e( 'Seleccione Entrada - Salida', 'bookingfacil-reservas' ); ?>" required readonly />
                            <span class="wp-booking-calendar-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-calendar-svg"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                            </span>
                        </div>
                        <input type="hidden" id="search_checkin" name="checkin" value="<?php echo esc_attr( $today ); ?>" required />
                        <input type="hidden" id="search_checkout" name="checkout" value="<?php echo esc_attr( $tomorrow ); ?>" required />
                    </div>
                    <div class="wp-booking-search-field">
                        <label for="search_adults"><?php esc_html_e( 'Adultos', 'bookingfacil-reservas' ); ?></label>
                        <select id="search_adults" name="adults">
                            <option value="1">1</option>
                            <option value="2" selected>2</option>
                            <option value="3">3</option>
                            <option value="4">4</option>
                            <option value="5">5</option>
                            <option value="6">6</option>
                            <option value="7">7</option>
                            <option value="8">8</option>
                        </select>
                    </div>
                    <div class="wp-booking-search-field">
                        <label for="search_children"><?php esc_html_e( 'Niños', 'bookingfacil-reservas' ); ?></label>
                        <select id="search_children" name="children">
                            <option value="0" selected>0</option>
                            <option value="1">1</option>
                            <option value="2">2</option>
                            <option value="3">3</option>
                            <option value="4">4</option>
                        </select>
                    </div>
                    <div class="wp-booking-search-field btn-field">
                        <button type="submit" class="wp-booking-btn wp-booking-btn-book">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-btn-search-svg"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <?php esc_html_e( 'Buscar', 'bookingfacil-reservas' ); ?>
                        </button>
                    </div>
                </div>
                
                <div class="wp-booking-advanced-filters-toggle-wrapper wbf-style-1bee2500">
                    <button type="button" id="wp-booking-toggle-advanced-filters" class="wp-booking-btn-toggle-filters wbf-style-b37668e6">
                        ⚙️ <?php esc_html_e( 'Filtros Avanzados', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>

                <div id="wp-booking-advanced-filters-panel" class="wbf-style-ca15eb58">
                    <div class="wbf-style-3c636215">
                        <!-- Rango de Precios -->
                        <div class="wp-booking-filter-group">
                            <label class="wbf-style-55a52f7b"><?php esc_html_e( 'Precio por noche (ARS)', 'bookingfacil-reservas' ); ?></label>
                            <div class="wbf-style-c6235d4d" style="display: flex !important; width: 100% !important; max-width: 100% !important; gap: 12px !important; align-items: center !important; box-sizing: border-box !important;">
                                <input type="number" id="filter_price_min" placeholder="<?php esc_attr_e( 'Min', 'bookingfacil-reservas' ); ?>" class="wp-booking-price-input" style="flex: 1 1 0% !important; width: 100% !important; min-width: 0 !important; text-align: center !important; height: 44px !important; box-sizing: border-box !important;" />
                                <span class="wbf-style-2cd4800b" style="flex-shrink: 0 !important; font-weight: bold !important;">—</span>
                                <input type="number" id="filter_price_max" placeholder="<?php esc_attr_e( 'Max', 'bookingfacil-reservas' ); ?>" class="wp-booking-price-input" style="flex: 1 1 0% !important; width: 100% !important; min-width: 0 !important; text-align: center !important; height: 44px !important; box-sizing: border-box !important;" />
                            </div>
                        </div>

                        <!-- Amenidades del Complejo -->
                        <div class="wp-booking-filter-group">
                            <label class="wbf-style-cb69e5e8"><?php esc_html_e( 'Amenidades', 'bookingfacil-reservas' ); ?></label>
                            <div class="wbf-style-81d75b44">
                                <?php
                                $services_list = get_option( 'booking_facil_services_list', array('WiFi', 'Aire Acondicionado', 'Desayuno', 'Cochera', 'Piscina', 'Calefacción', 'Televisión', 'Servicio de limpieza') );
                                foreach ( $services_list as $service ) :
                                ?>
                                    <label class="wbf-style-941d2292">
                                        <input type="checkbox" name="services[]" class="wp-booking-filter-service-checkbox wp-booking-filter-checkbox" value="<?php echo esc_attr( $service ); ?>" />
                                        <span><?php echo esc_html( $service ); ?></span>
                                    </label>
                                <?php endforeach; ?>
                            </div>
                        </div>
                    </div>

                </div>
            </form>
        </div>

        <div id="wp-booking-search-results" class="wp-booking-grid wbf-style-bc9cee5c">
            <!-- Resultados inyectados por JS -->
        </div>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode( 'booking_facil_search', 'booking_facil_render_search_shortcode' );

/**
 * Función para renderizar el modal en el footer (evita duplicidad y asegura inyección limpia)
 */
function booking_facil_render_footer_modal() {
    static $rendered = false;
    if ( $rendered ) {
        return;
    }
    $rendered = true;
    
    $saved_api_key = booking_facil_get_api_key();
    $api_data      = booking_facil_check_api_status( $saved_api_key );
    $status        = isset( $api_data['status'] ) ? $api_data['status'] : 'inactive';
    
    if ( 'paused' === $status ) {
        return;
    }
    ?>
    <div id="wp-booking-modal" class="wp-booking-modal-overlay wbf-style-224b51a7">
        <div class="wp-booking-modal wp-booking-container">
            <button type="button" class="wp-booking-modal-close">&times;</button>
            <h2><?php esc_html_e( 'Completar Reserva', 'bookingfacil-reservas' ); ?></h2>
            <h4 id="wp-booking-selected-property-name"></h4>
            
            <form id="wp-booking-form">
                <input type="hidden" name="property_id" id="wp-booking-property-id" />
                <input type="hidden" name="unit_id" id="wp-booking-unit-id" />

                <!-- PASO 1: Fechas y ocupación -->
                <div id="wp-booking-step-1">
                    <div class="wp-booking-form-row">
                        <div class="wp-booking-form-group">
                            <label for="booking_facil_checkin"><?php esc_html_e( 'Fecha de Entrada *', 'bookingfacil-reservas' ); ?></label>
                            <input type="text" id="booking_facil_checkin" name="checkin" placeholder="Seleccione fecha de entrada" autocomplete="off" required />
                        </div>
                        <div class="wp-booking-form-group">
                            <label for="wp-booking-checkout"><?php esc_html_e( 'Fecha de Salida *', 'bookingfacil-reservas' ); ?></label>
                            <input type="text" id="wp-booking-checkout" name="checkout" placeholder="Seleccione fecha de salida" autocomplete="off" required />
                        </div>
                    </div>

                    <div class="wp-booking-form-row">
                        <div class="wp-booking-form-group">
                            <label for="booking_facil_adults"><?php esc_html_e( 'Adultos *', 'bookingfacil-reservas' ); ?></label>
                            <select id="booking_facil_adults" name="adults" required class="wbf-style-199b6f0e">
                                <?php for ( $i = 1; $i <= 8; $i++ ) : ?>
                                    <option value="<?php echo esc_attr( $i ); ?>" <?php selected( $i, 2 ); ?>><?php echo esc_html( $i ); ?></option>
                                <?php endfor; ?>
                            </select>
                        </div>
                        <div class="wp-booking-form-group">
                            <label for="booking_facil_children"><?php esc_html_e( 'Niños', 'bookingfacil-reservas' ); ?></label>
                            <select id="booking_facil_children" name="children" class="wbf-style-199b6f0e">
                                <?php for ( $i = 0; $i <= 4; $i++ ) : ?>
                                    <option value="<?php echo esc_attr( $i ); ?>" <?php selected( $i, 0 ); ?>><?php echo esc_html( $i ); ?></option>
                                <?php endfor; ?>
                            </select>
                        </div>
                        <div class="wp-booking-form-group">
                            <label for="booking_facil_quantity"><?php esc_html_e( 'Unidades *', 'bookingfacil-reservas' ); ?></label>
                            <input type="number" id="booking_facil_quantity" name="quantity" min="1" value="1" required class="wbf-style-199b6f0e" />
                        </div>
                    </div>

                    <button type="button" id="wp-booking-check-availability" class="wp-booking-btn wp-booking-btn-book wbf-style-9dd5f195">
                        <?php esc_html_e( 'Consultar Disponibilidad', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>

                <div id="wp-booking-availability-result" class="wbf-style-b0473a88 wp-booking-ic-c8be1ccb">
                    <!-- Dinámico por JS -->
                </div>

                <!-- PASO 2: Resultados y confirmación (oculto inicialmente) -->
                <div id="wp-booking-step-2" class="wbf-style-224b51a7">

                    <div class="wp-booking-form-group wbf-style-224b51a7" id="wp-booking-extra-services-group">
                        <label><?php esc_html_e( 'Servicios adicionales', 'bookingfacil-reservas' ); ?></label>
                        <div id="wp-booking-extra-services-list" class="wbf-style-6c07a6ea">
                            <!-- Inyectado por JS -->
                        </div>
                    </div>

                    <div class="wp-booking-form-group">
                        <label><?php esc_html_e( 'Método de Pago *', 'bookingfacil-reservas' ); ?></label>
                        <div class="wp-booking-payment-options">
                            <div class="wbf-style-3b86319f">
                                <?php esc_html_e( 'Calculando tarifas y opciones disponibles...', 'bookingfacil-reservas' ); ?>
                            </div>
                        </div>
                    </div>

                    <div id="wp-booking-quote-summary" class="wbf-style-19e37494">
                        <!-- Dinámico por JS -->
                    </div>

                    <div class="wp-booking-form-group">
                        <label for="booking_facil_guest_name"><?php esc_html_e( 'Nombre y Apellido *', 'bookingfacil-reservas' ); ?></label>
                        <input type="text" id="booking_facil_guest_name" name="guest_name" required />
                    </div>

                    <div class="wp-booking-form-row">
                        <div class="wp-booking-form-group">
                            <label for="booking_facil_guest_email"><?php esc_html_e( 'Correo Electrónico *', 'bookingfacil-reservas' ); ?></label>
                            <input type="email" id="booking_facil_guest_email" name="guest_email" required />
                        </div>
                        <div class="wp-booking-form-group">
                            <label for="booking_facil_guest_phone"><?php esc_html_e( 'WhatsApp / Teléfono *', 'bookingfacil-reservas' ); ?></label>
                            <input type="tel" id="booking_facil_guest_phone" name="guest_phone" placeholder="Ej: +549112345678" required />
                        </div>
                    </div>

                    <div id="wp-booking-turnstile-container" class="wbf-style-20965a07"></div>
                    <div id="wp-booking-form-msg" class="wbf-style-224b51a7"></div>

                    <button type="submit" class="wp-booking-btn wp-booking-btn-submit">
                        <?php esc_html_e( 'Confirmar Reserva', 'bookingfacil-reservas' ); ?>
                    </button>

                    <button type="button" id="wp-booking-back-step-1" class="wp-booking-btn wbf-style-452948ba">
                        <?php esc_html_e( 'Volver a fechas', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>
            </form>
        </div>
    </div>
    <?php
}


