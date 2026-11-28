<?php
/**
 * Módulo de Shortcodes de Eventos
 *
 * Registra [booking_facil_events] (listado de eventos) y
 * [booking_facil_event id="N"] (detalle de un evento con compra de entradas).
 *
 * @package bookingfacil-reservas
 */

// Evitar acceso directo
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * Registra los assets del frontend de eventos (se encolan solo si el shortcode se usa).
 */
function booking_facil_register_events_assets() {
    wp_register_style(
        'booking-facil-frontend-events-style',
        BOOKING_FACIL_URL . 'assets/css/frontend/frontend-events.css',
        array( 'booking-facil-frontend-common-style' ),
        BOOKING_FACIL_VERSION
    );

    wp_register_script(
        'booking-facil-frontend-events',
        BOOKING_FACIL_URL . 'assets/js/frontend/frontend-events.js',
        array( 'booking-facil-frontend-common', 'booking-facil-qrcode' ),
        BOOKING_FACIL_VERSION,
        true
    );
}
add_action( 'wp_enqueue_scripts', 'booking_facil_register_events_assets' );

/**
 * Consulta GET al backend con las credenciales del owner (server-side).
 *
 * @param string $endpoint Endpoint relativo (ej: 'events-public/list').
 * @return array|null Payload decodificado o null si falló.
 */
function booking_facil_fetch_events_api( $endpoint ) {
    $api_base  = booking_facil_get_api_url();
    $response  = wp_remote_get(
        $api_base . '/' . ltrim( $endpoint, '/' ),
        array(
            'headers' => array(
                'X-Owner-Api-Key' => booking_facil_get_api_key(),
                'X-Owner-Email'   => booking_facil_get_email(),
                'X-WP-Site-URL'   => site_url(),
            ),
            'timeout' => 20,
        )
    );

    if ( is_wp_error( $response ) ) {
        booking_facil_log( '[Booking Fácil Events] Error de red: ' . $response->get_error_message() );
        return null;
    }

    $data = json_decode( wp_remote_retrieve_body( $response ), true );
    return ( is_array( $data ) && ! empty( $data['success'] ) ) ? $data : null;
}

/**
 * Formatea la fecha/hora del evento en español.
 */
function booking_facil_event_date_label( $event ) {
    if ( empty( $event['startAt'] ) ) {
        return '';
    }
    $ts = strtotime( $event['startAt'] );
    if ( ! $ts ) {
        return '';
    }
    // wp_date (y no date_i18n): la API devuelve instantes UTC ('…Z') y wp_date
    // los formatea en la zona horaria del sitio. date_i18n no convierte.
    $label = wp_date( 'l j \d\e F, H:i', $ts ) . ' hs';
    if ( ! empty( $event['endAt'] ) && strtotime( $event['endAt'] ) ) {
        $end_ts = strtotime( $event['endAt'] );
        // Mismo día: solo hora de fin. Distinto día: fecha completa.
        $label .= ( wp_date( 'Y-m-d', $ts ) === wp_date( 'Y-m-d', $end_ts ) )
            ? ' – ' . wp_date( 'H:i', $end_ts ) . ' hs'
            : ' – ' . wp_date( 'j \d\e F, H:i', $end_ts ) . ' hs';
    }
    return ucfirst( $label );
}

/**
 * Precio mínimo de las entradas del evento (null si no hay tipos).
 */
function booking_facil_event_min_price( $event ) {
    $prices = array();
    foreach ( (array) ( $event['ticketTypes'] ?? array() ) as $type ) {
        if ( isset( $type['price'] ) ) {
            $prices[] = floatval( $type['price'] );
        }
    }
    return empty( $prices ) ? null : min( $prices );
}

/**
 * Badge de estado del evento para la card/detalle.
 *
 * @return array{0:string,1:string} [clase CSS, texto] — texto vacío = sin badge.
 */
function booking_facil_event_badge_info( $event ) {
    $sale_state = $event['saleState'] ?? 'open';
    if ( 'scheduled' === $sale_state ) {
        $opens = ! empty( $event['salesStartAt'] ) ? wp_date( 'j \d\e F, H:i', strtotime( $event['salesStartAt'] ) ) : '';
        return array( 'scheduled', $opens ? sprintf( __( 'Venta abre el %s', 'bookingfacil-reservas' ), $opens ) : __( 'Venta próximamente', 'bookingfacil-reservas' ) );
    }
    if ( 'closed' === $sale_state ) {
        if ( ! empty( $event['salesPausedByLimit'] ) ) {
            return array( 'closed', __( 'En actualización de cupo', 'bookingfacil-reservas' ) );
        }
        return array( 'closed', __( 'Venta cerrada', 'bookingfacil-reservas' ) );
    }
    $avail = $event['availableTotal'] ?? null;
    if ( null !== $avail && intval( $avail ) <= 0 ) {
        return array( 'soldout', __( 'Agotado', 'bookingfacil-reservas' ) );
    }
    $cap = $event['totalCapacity'] ?? null;
    if ( null !== $avail && $cap && intval( $avail ) <= max( 1, intval( $cap * 0.1 ) ) ) {
        return array( 'low', __( '¡Últimas entradas!', 'bookingfacil-reservas' ) );
    }
    return array( 'open', '' );
}

/**
 * Badge "Powered by Booking Fácil" según configuración/atributo.
 */
function booking_facil_render_events_branding( $atts ) {
    if ( ! booking_facil_is_branding_enabled( $atts['show_branding'] ?? '' ) ) {
        return '';
    }
    return '<div class="wp-booking-powered-by wp-booking-powered-by--events">
        <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=events" target="_blank" rel="nofollow noopener" title="Conocé Booking Fácil - Software de Reservas y Eventos" aria-label="Conocer el software Booking Fácil (se abre en una nueva pestaña)">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>
            <span>Entradas por <strong>Booking Fácil</strong></span>
        </a>
    </div>';
}

/**
 * Modal de compra de entradas (una sola vez por página, en el footer).
 * El contenido de cada paso lo renderiza frontend-events.js.
 */
function booking_facil_render_events_footer_modal() {
    static $rendered = false;
    if ( $rendered ) {
        return;
    }
    $rendered = true;
    ?>
    <div id="wbf-events-modal" class="wbf-events-modal-overlay" style="display:none;">
        <div class="wbf-events-modal" role="dialog" aria-modal="true">
            <button type="button" class="wbf-events-modal-close" aria-label="<?php esc_attr_e( 'Cerrar', 'bookingfacil-reservas' ); ?>">&times;</button>
            <div id="wbf-events-modal-body"></div>
        </div>
    </div>
    <div id="wbf-event-detail-modal" class="wbf-event-detail-overlay" style="display:none;">
        <div class="wbf-event-detail-modal" role="dialog" aria-modal="true">
            <button type="button" class="wbf-events-modal-close wbf-event-detail-close" aria-label="<?php esc_attr_e( 'Cerrar', 'bookingfacil-reservas' ); ?>">&times;</button>
            <div id="wbf-event-detail-modal-body" class="wbf-event-detail-modal-body"></div>
        </div>
    </div>
    <?php
}

/**
 * AJAX: devuelve el HTML del detalle de un evento para el modal de la lista.
 * Reutiliza booking_facil_render_event_detail_html (galería, video, mapa, tipos).
 * Endpoint público de solo lectura — usa el mismo nonce del proxy.
 */
function booking_facil_ajax_event_detail() {
    $nonce = isset( $_REQUEST['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['_wpnonce'] ) ) : '';
    if ( ! wp_verify_nonce( $nonce, 'booking_facil_proxy_nonce' ) ) {
        wp_send_json_error( array( 'message' => __( 'Token de seguridad inválido. Recarga la página.', 'bookingfacil-reservas' ) ), 403 );
    }

    $event_id = isset( $_REQUEST['event_id'] ) ? intval( $_REQUEST['event_id'] ) : 0;
    if ( ! $event_id ) {
        wp_send_json_error( array( 'message' => __( 'Evento inválido.', 'bookingfacil-reservas' ) ), 400 );
    }

    $api_data = booking_facil_check_api_status( booking_facil_get_api_key() );
    $status   = isset( $api_data['status'] ) ? $api_data['status'] : 'inactive';
    if ( 'active' !== $status && 'paused' !== $status ) {
        wp_send_json_error( array( 'message' => __( 'Evento no disponible.', 'bookingfacil-reservas' ) ), 404 );
    }

    $data  = booking_facil_fetch_events_api( 'events-public/' . $event_id );
    $event = isset( $data['event'] ) ? $data['event'] : null;
    if ( ! $event ) {
        wp_send_json_error( array( 'message' => __( 'Este evento no está disponible actualmente.', 'bookingfacil-reservas' ) ), 404 );
    }

    ob_start();
    booking_facil_render_event_detail_html( $event, array(), ( 'paused' === $status ) );
    $html = ob_get_clean();

    wp_send_json_success( array( 'html' => $html ) );
}
add_action( 'wp_ajax_booking_facil_event_detail', 'booking_facil_ajax_event_detail' );
add_action( 'wp_ajax_nopriv_booking_facil_event_detail', 'booking_facil_ajax_event_detail' );

/**
 * Extrae el ID de un video de YouTube desde formatos comunes de URL.
 * Soporta watch?v=, youtu.be/, /shorts/, /embed/, /live/.
 */
function booking_facil_youtube_embed_id( $url ) {
    if ( ! is_string( $url ) || '' === trim( $url ) ) {
        return '';
    }
    $url = trim( $url );
    // Delimitador ~ porque el patrón contiene '#' literal dentro de [^#].
    if ( preg_match( '~(?:youtube\.com/(?:watch\?[^#]*v=|shorts/|embed/|live/)|youtu\.be/)([A-Za-z0-9_-]{6,20})~', $url, $m ) ) {
        return $m[1];
    }
    return '';
}

/**
 * HTML del detalle de un evento (compartido entre el shortcode single
 * y la lista cuando hay un solo evento publicado).
 */
function booking_facil_render_event_detail_html( $event, $atts, $paused = false ) {
    $badge  = booking_facil_event_badge_info( $event );
    $min_price = booking_facil_event_min_price( $event );
    $types  = (array) ( $event['ticketTypes'] ?? array() );
    $image  = ! empty( $event['image'] ) ? $event['image'] : '';
    $card_style = ! empty( $atts['card_background'] ) ? ' style="background:' . esc_attr( $atts['card_background'] ) . ';"' : '';

    // Multimedia: galería (fallback a la portada suelta), video YouTube y coords.
    $gallery = isset( $event['gallery'] ) && is_array( $event['gallery'] ) ? array_values( array_filter( $event['gallery'], 'is_string' ) ) : array();
    if ( empty( $gallery ) && $image ) {
        $gallery = array( $image );
    }
    $youtube_id = booking_facil_youtube_embed_id( $event['videoUrl'] ?? '' );
    $lat = isset( $event['latitude'] ) && null !== $event['latitude'] ? floatval( $event['latitude'] ) : null;
    $lng = isset( $event['longitude'] ) && null !== $event['longitude'] ? floatval( $event['longitude'] ) : null;
    ?>
    <div class="wp-booking-event-detail" data-bf-event-detail data-event-id="<?php echo esc_attr( $event['id'] ); ?>"<?php echo $card_style; ?>>
        <?php if ( ! empty( $gallery ) ) : ?>
            <div class="wbf-event-gallery" data-index="0">
                <div class="wbf-event-gallery-main" style="background-image:url('<?php echo esc_url( $gallery[0] ); ?>');">
                    <?php if ( count( $gallery ) > 1 ) : ?>
                        <button type="button" class="wbf-ev-gnav wbf-ev-gprev" aria-label="<?php esc_attr_e( 'Foto anterior', 'bookingfacil-reservas' ); ?>">&#8249;</button>
                        <button type="button" class="wbf-ev-gnav wbf-ev-gnext" aria-label="<?php esc_attr_e( 'Foto siguiente', 'bookingfacil-reservas' ); ?>">&#8250;</button>
                        <div class="wbf-ev-gdots">
                            <?php foreach ( $gallery as $i => $g ) : ?>
                                <button type="button" class="wbf-ev-gdot<?php echo 0 === $i ? ' active' : ''; ?>" data-index="<?php echo esc_attr( $i ); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Ir a foto %d', 'bookingfacil-reservas' ), $i + 1 ) ); ?>"></button>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </div>
                <?php if ( count( $gallery ) > 1 ) : ?>
                    <div class="wbf-event-gallery-thumbs">
                        <?php foreach ( $gallery as $i => $g ) : ?>
                            <div class="wbf-ev-gthumb<?php echo 0 === $i ? ' active' : ''; ?>" data-index="<?php echo esc_attr( $i ); ?>" style="background-image:url('<?php echo esc_url( $g ); ?>');"></div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>
        <?php endif; ?>
        <div class="wbf-event-detail-body">
            <?php if ( '' !== $badge[1] ) : ?>
                <span class="wbf-event-badge wbf-event-badge--<?php echo esc_attr( $badge[0] ); ?>"><?php echo esc_html( $badge[1] ); ?></span>
            <?php endif; ?>
            <h2 class="wbf-event-title"><?php echo esc_html( $event['name'] ); ?></h2>
            <div class="wbf-event-meta-rows">
                <div class="wbf-event-meta-row">📅 <?php echo esc_html( booking_facil_event_date_label( $event ) ); ?></div>
                <?php if ( ! empty( $event['venueName'] ) ) : ?>
                    <div class="wbf-event-meta-row">📍 <?php echo esc_html( $event['venueName'] ); ?><?php echo ! empty( $event['venueAddress'] ) ? ' · ' . esc_html( $event['venueAddress'] ) : ''; ?></div>
                <?php endif; ?>
            </div>
            <?php if ( ! empty( $event['description'] ) ) : ?>
                <div class="wbf-event-description"><?php echo wp_kses_post( wpautop( $event['description'] ) ); ?></div>
            <?php endif; ?>

            <?php
            $attachments = isset( $event['attachments'] ) && is_array( $event['attachments'] ) ? $event['attachments'] : array();
            if ( ! empty( $attachments ) ) :
            ?>
                <div class="wbf-event-attachments" style="margin: 14px 0 16px; padding: 12px 16px; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                    <h4 class="wbf-event-attachments-title" style="margin: 0 0 10px; font-size: 14px; font-weight: 700; color: #f4f4f5;">📄 <?php esc_html_e( 'Documentos y Enlaces Descargables', 'bookingfacil-reservas' ); ?></h4>
                    <div class="wbf-event-attachments-list" style="display: flex; flex-direction: column; gap: 8px;">
                        <?php foreach ( $attachments as $att ) :
                            $att_url   = esc_url( $att['url'] ?? '' );
                            $att_title = esc_html( ! empty( $att['title'] ) ? $att['title'] : __( 'Documento adjunto', 'bookingfacil-reservas' ) );
                            $att_type  = $att['type'] ?? 'link';
                            $icon      = 'pdf' === $att_type ? '📄' : ( 'image' === $att_type ? '🖼️' : '🔗' );
                            $action    = 'link' === $att_type ? __( 'Abrir enlace ↗', 'bookingfacil-reservas' ) : __( 'Descargar ⬇', 'bookingfacil-reservas' );
                            if ( empty( $att_url ) ) continue;
                        ?>
                            <a href="<?php echo $att_url; ?>" target="_blank" rel="noopener noreferrer" class="wbf-event-attachment-item" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; text-decoration: none; color: #00b4b9; font-size: 13px; font-weight: 600;">
                                <span class="wbf-event-att-left" style="display: flex; align-items: center; gap: 8px;">
                                    <span class="wbf-event-att-icon"><?php echo $icon; ?></span>
                                    <span class="wbf-event-att-name" style="color: #e4e4e7;"><?php echo $att_title; ?></span>
                                </span>
                                <span class="wbf-event-att-action" style="font-size: 12px; text-decoration: underline;"><?php echo esc_html( $action ); ?></span>
                            </a>
                        <?php endforeach; ?>
                    </div>
                </div>
            <?php endif; ?>

            <?php if ( '' !== $youtube_id ) : ?>
                <div class="wbf-event-video">
                    <iframe src="https://www.youtube-nocookie.com/embed/<?php echo esc_attr( $youtube_id ); ?>"
                        title="<?php echo esc_attr( $event['name'] ); ?>"
                        loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowfullscreen></iframe>
                </div>
            <?php endif; ?>

            <?php if ( null !== $lat && null !== $lng ) : ?>
                <div class="wbf-event-map">
                    <iframe src="https://maps.google.com/maps?q=<?php echo esc_attr( $lat . ',' . $lng ); ?>&amp;z=15&amp;output=embed"
                        title="<?php esc_attr_e( 'Ubicación del evento', 'bookingfacil-reservas' ); ?>"
                        loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
                    <a class="wbf-event-map-link" href="https://www.google.com/maps/dir/?api=1&amp;destination=<?php echo esc_attr( $lat . ',' . $lng ); ?>"
                        target="_blank" rel="noopener noreferrer">🗺️ <?php esc_html_e( 'Cómo llegar', 'bookingfacil-reservas' ); ?></a>
                </div>
            <?php endif; ?>

            <?php if ( ! empty( $types ) ) : ?>
                <h3 class="wbf-event-section-title">🎟️ <?php esc_html_e( 'Entradas', 'bookingfacil-reservas' ); ?></h3>
                <div class="wbf-event-types">
                    <?php foreach ( $types as $type ) :
                        $price = floatval( $type['price'] ?? 0 );
                        $avail = $type['available'] ?? null;
                        $sold_out = ( null !== $avail && intval( $avail ) <= 0 );
                        $low_stock = ( null !== $avail && ! $sold_out && intval( $avail ) <= 5 );
                        ?>
                        <div class="wbf-event-type-card<?php echo $sold_out ? ' is-soldout' : ''; ?>">
                            <div class="wbf-event-type-card-head">
                                <span class="wbf-event-type-icon" aria-hidden="true">🎫</span>
                                <strong><?php echo esc_html( $type['name'] ); ?></strong>
                                <?php if ( intval( $type['attendeesPerTicket'] ?? 1 ) > 1 ) : ?>
                                    <span class="wbf-type-badge-mult" style="display:inline-block; font-size:11px; background:#dbeafe; color:#1e40af; padding:2px 6px; border-radius:4px; margin-left:6px;">
                                        👥 <?php echo sprintf( esc_html__( '%d pers./entrada', 'bookingfacil-reservas' ), intval( $type['attendeesPerTicket'] ) ); ?>
                                    </span>
                                <?php endif; ?>
                            </div>
                            <?php if ( ! empty( $type['description'] ) ) :
                                // Cada línea de la descripción = un beneficio de la categoría.
                                $type_features = array_values( array_filter( array_map( 'trim', preg_split( '/\r\n|\r|\n/', $type['description'] ) ) ) );
                                if ( count( $type_features ) > 1 ) : ?>
                                    <ul class="wbf-event-type-features">
                                        <?php foreach ( $type_features as $feat ) : ?>
                                            <li><?php echo esc_html( $feat ); ?></li>
                                        <?php endforeach; ?>
                                    </ul>
                                <?php else : ?>
                                    <p class="wbf-event-type-desc"><?php echo esc_html( $type['description'] ); ?></p>
                                <?php endif; ?>
                            <?php endif; ?>
                            <div class="wbf-event-type-card-foot">
                                <span class="wbf-event-type-price"><?php echo $price > 0 ? '$' . esc_html( number_format( $price, 0, ',', '.' ) ) : esc_html__( 'Gratis', 'bookingfacil-reservas' ); ?></span>
                                <?php if ( null !== $avail ) : ?>
                                    <span class="wbf-event-type-avail<?php echo $sold_out ? ' is-out' : ( $low_stock ? ' is-low' : '' ); ?>">
                                        <?php echo $sold_out ? esc_html__( 'Agotado', 'bookingfacil-reservas' ) : sprintf( esc_html__( 'Quedan %d', 'bookingfacil-reservas' ), intval( $avail ) ); ?>
                                    </span>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <button type="button" class="wbf-event-buy-btn" data-event-id="<?php echo esc_attr( $event['id'] ); ?>"<?php echo ( $paused || 'open' !== ( $event['saleState'] ?? 'open' ) ) ? ' disabled' : ''; ?>>
                <?php echo esc_html( $paused ? __( 'Consultar por WhatsApp', 'bookingfacil-reservas' ) : ( 'open' !== ( $event['saleState'] ?? 'open' ) ? $badge[1] : ( $min_price !== null && $min_price > 0 ? __( 'Conseguir entradas', 'bookingfacil-reservas' ) : __( 'Registrarme', 'bookingfacil-reservas' ) ) ) ); ?>
            </button>
        </div>
    </div>
    <?php
}

/**
 * Shortcode [booking_facil_event id="N"] — detalle de un evento con compra.
 */
function booking_facil_render_event_shortcode( $atts ) {
    $atts = shortcode_atts(
        array(
            'id'              => '',
            'card_background' => '',
            'floating'        => 'no',
            'show_branding'   => '',
        ),
        $atts,
        'booking_facil_event'
    );

    $event_id = intval( $atts['id'] );
    if ( ! $event_id ) {
        if ( current_user_can( 'manage_options' ) ) {
            return '<div class="wp-booking-error-msg"><p>⚠️ [booking_facil_event] falta el parámetro <code>id</code>. Ej: <code>[booking_facil_event id="5"]</code></p></div>';
        }
        return '';
    }

    wp_enqueue_style( 'booking-facil-frontend-common-style' );
    wp_enqueue_style( 'booking-facil-frontend-events-style' );
    wp_enqueue_script( 'booking-facil-frontend-events' );

    $saved_api_key = booking_facil_get_api_key();
    $api_data      = booking_facil_check_api_status( $saved_api_key );
    $status        = isset( $api_data['status'] ) ? $api_data['status'] : 'inactive';

    ob_start();

    if ( 'active' !== $status && 'paused' !== $status ) {
        echo booking_facil_render_status_error( $status );
        return ob_get_clean();
    }

    booking_facil_localize_frontend_config( $saved_api_key, $status, $atts['show_branding'] );
    $paused = ( 'paused' === $status );

    $data  = booking_facil_fetch_events_api( 'events-public/' . $event_id );
    $event = $data['event'] ?? null;

    if ( ! $event ) {
        echo '<div class="wp-booking-error-msg"><p>' . esc_html__( 'Este evento no está disponible actualmente.', 'bookingfacil-reservas' ) . '</p></div>';
        return ob_get_clean();
    }

    add_action( 'wp_footer', 'booking_facil_render_events_footer_modal' );

    $container_class = 'wp-booking-container wp-booking-events-container';
    if ( 'yes' === $atts['floating'] ) {
        $container_class .= ' booking-facil-floating';
    }
    echo '<div class="' . esc_attr( $container_class ) . '">';
    if ( $paused ) {
        echo '<div class="wp-booking-paused-notice"><p>⚠️ <strong>' . esc_html__( 'Atención:', 'bookingfacil-reservas' ) . '</strong> ' . esc_html__( 'La venta online está en pausa. Consultanos directamente por WhatsApp o email.', 'bookingfacil-reservas' ) . '</p></div>';
    }
    booking_facil_render_event_detail_html( $event, $atts, $paused );
    echo booking_facil_render_events_branding( $atts ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- HTML interno escapado
    echo '</div>';
    return ob_get_clean();
}
add_shortcode( 'booking_facil_event', 'booking_facil_render_event_shortcode' );

/**
 * Shortcode [booking_facil_events] — grilla de eventos publicados.
 * Con un solo evento publicado renderiza el detalle directamente.
 */
function booking_facil_render_events_shortcode( $atts ) {
    $atts = shortcode_atts(
        array(
            'card_background' => '',
            'floating'        => 'no',
            'show_branding'   => '',
            'columns'         => '3',
            'layout'          => 'grid',
            'hide_empty'      => 'no',
        ),
        $atts,
        'booking_facil_events'
    );

    wp_enqueue_style( 'booking-facil-frontend-common-style' );
    wp_enqueue_style( 'booking-facil-frontend-events-style' );
    wp_enqueue_script( 'booking-facil-frontend-events' );

    $saved_api_key = booking_facil_get_api_key();
    $api_data      = booking_facil_check_api_status( $saved_api_key );
    $status        = isset( $api_data['status'] ) ? $api_data['status'] : 'inactive';

    ob_start();

    if ( 'active' !== $status && 'paused' !== $status ) {
        echo booking_facil_render_status_error( $status );
        return ob_get_clean();
    }

    booking_facil_localize_frontend_config( $saved_api_key, $status, $atts['show_branding'] );
    $paused = ( 'paused' === $status );

    $data   = booking_facil_fetch_events_api( 'events-public/list' );
    $events = is_array( $data ) && isset( $data['events'] ) ? $data['events'] : null;

    $container_class = 'wp-booking-container wp-booking-events-container';
    if ( 'yes' === $atts['floating'] ) {
        $container_class .= ' booking-facil-floating';
    }

    if ( null === $events ) {
        echo booking_facil_render_status_error( 'error' );
        return ob_get_clean();
    }

    if ( empty( $events ) ) {
        if ( 'yes' === $atts['hide_empty'] ) {
            return ob_get_clean();
        }
        echo '<div class="' . esc_attr( $container_class ) . '"><div class="wbf-events-empty"><p>' . esc_html__( 'No hay eventos próximos por el momento.', 'bookingfacil-reservas' ) . '</p></div>' . booking_facil_render_events_branding( $atts ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
        return ob_get_clean();
    }

    add_action( 'wp_footer', 'booking_facil_render_events_footer_modal' );

    echo '<div class="' . esc_attr( $container_class ) . '" data-bf-events-list>';

    if ( $paused ) {
        echo '<div class="wp-booking-paused-notice"><p>⚠️ <strong>' . esc_html__( 'Atención:', 'bookingfacil-reservas' ) . '</strong> ' . esc_html__( 'La venta online está en pausa. Consultanos directamente por WhatsApp o email.', 'bookingfacil-reservas' ) . '</p></div>';
    }

    // Un solo evento publicado → detalle directo (sin grilla intermedia).
    if ( 1 === count( $events ) ) {
        booking_facil_render_event_detail_html( $events[0], $atts, $paused );
        echo booking_facil_render_events_branding( $atts ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
        echo '</div>';
        return ob_get_clean();
    }

    $columns = max( 1, min( 4, intval( $atts['columns'] ) ) );
    $layout  = 'list' === $atts['layout'] ? 'list' : 'grid';
    $card_style = ! empty( $atts['card_background'] ) ? ' style="background:' . esc_attr( $atts['card_background'] ) . ';"' : '';
    $placeholder = BOOKING_FACIL_URL . 'assets/placeholder-unit.svg';

    echo '<div class="wbf-events-' . esc_attr( $layout ) . '"' . ( 'grid' === $layout ? ' data-cols="' . esc_attr( $columns ) . '" style="--wbf-events-cols:' . esc_attr( $columns ) . ';"' : '' ) . '>';
    foreach ( $events as $event ) {
        $badge     = booking_facil_event_badge_info( $event );
        $min_price = booking_facil_event_min_price( $event );
        $image     = ! empty( $event['image'] ) ? $event['image'] : $placeholder;
        $cta_label = __( 'Ver evento', 'bookingfacil-reservas' );
        ?>
        <article class="wbf-event-card wbf-event-card--clickable" data-event-id="<?php echo esc_attr( $event['id'] ); ?>"<?php echo $card_style; ?>>
            <div class="wbf-event-card-img" style="background-image:url('<?php echo esc_url( $image ); ?>');">
                <?php if ( '' !== $badge[1] ) : ?>
                    <span class="wbf-event-badge wbf-event-badge--<?php echo esc_attr( $badge[0] ); ?>"><?php echo esc_html( $badge[1] ); ?></span>
                <?php endif; ?>
                <span class="wbf-event-price-tag">
                    <?php echo null === $min_price ? '' : ( $min_price > 0 ? esc_html( sprintf( __( 'Desde $%s', 'bookingfacil-reservas' ), number_format( $min_price, 0, ',', '.' ) ) ) : esc_html__( 'Gratis', 'bookingfacil-reservas' ) ); ?>
                </span>
            </div>
            <div class="wbf-event-card-body">
                <h3 class="wbf-event-card-title"><?php echo esc_html( $event['name'] ); ?></h3>
                <div class="wbf-event-card-meta">📅 <?php echo esc_html( booking_facil_event_date_label( $event ) ); ?></div>
                <?php if ( ! empty( $event['venueName'] ) ) : ?>
                    <div class="wbf-event-card-meta">📍 <?php echo esc_html( $event['venueName'] ); ?></div>
                <?php endif; ?>
                <button type="button" class="wbf-event-cta" data-event-id="<?php echo esc_attr( $event['id'] ); ?>">
                    <?php echo esc_html( $cta_label ); ?>
                </button>
            </div>
        </article>
        <?php
    }
    echo '</div>';
    echo booking_facil_render_events_branding( $atts ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
    echo '</div>';
    return ob_get_clean();
}
add_shortcode( 'booking_facil_events', 'booking_facil_render_events_shortcode' );
