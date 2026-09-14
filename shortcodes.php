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
 * Determina si el distintivo de marca "Booking Fácil" debe mostrarse.
 *
 * @param string|null $shortcode_val Valor opcional pasado por shortcode ('yes'/'no', 'true'/'false').
 * @return bool
 */
function booking_facil_is_branding_enabled( $shortcode_val = null ) {
    $global_opt = get_option( 'booking_facil_show_branding', 'yes' );
    $enabled = ( 'yes' === $global_opt || true === $global_opt || 1 === $global_opt || '1' === $global_opt );
    if ( null !== $shortcode_val && '' !== $shortcode_val ) {
        $val = strtolower( trim( (string) $shortcode_val ) );
        if ( in_array( $val, array( 'no', 'false', '0', 'off', 'hide' ), true ) ) {
            $enabled = false;
        } elseif ( in_array( $val, array( 'yes', 'true', '1', 'on', 'show' ), true ) ) {
            $enabled = true;
        }
    }
    return (bool) apply_filters( 'booking_facil_show_branding', $enabled );
}

/**
 * Localiza la configuración del frontend para JavaScript de forma nativa.
 */
function booking_facil_localize_frontend_config( $saved_api_key, $status, $show_branding = null ) {
    static $localized = false;
    if ( $localized ) {
        return;
    }
    $localized = true;

    $contact_email = booking_facil_get_contact_email();
    $whatsapp_number = get_option( 'booking_facil_whatsapp_number', '' );
    $booking_steps = get_option( 'booking_facil_booking_steps', array() );
    $is_branding_active = booking_facil_is_branding_enabled( $show_branding );

    $raw_services = get_option( 'booking_facil_services_list', array() );
    $global_services = array();
    if ( is_array( $raw_services ) ) {
        foreach ( $raw_services as $srv ) {
            if ( is_array( $srv ) && isset( $srv['name'] ) ) {
                $global_services[] = array(
                    'name' => sanitize_text_field( $srv['name'] ),
                    'icon' => sanitize_key( isset( $srv['icon'] ) ? $srv['icon'] : 'check' ),
                );
            } elseif ( is_string( $srv ) && ! empty( trim( $srv ) ) ) {
                $global_services[] = array(
                    'name' => sanitize_text_field( trim( $srv ) ),
                    'icon' => 'check',
                );
            }
        }
    }

    $api_data = get_transient( 'booking_facil_api_data' );
    $turnstile_sitekey = ( is_array( $api_data ) && isset( $api_data['turnstile_sitekey'] ) && ! empty( $api_data['turnstile_sitekey'] ) ) ? $api_data['turnstile_sitekey'] : '';

    wp_localize_script(
        'booking-facil-frontend-common',
        'bookingFacilConfig',
        array(
            'status'            => $status,
            'contact_email'     => $contact_email,
            'whatsapp_number'   => $whatsapp_number,
            'booking_steps'     => $booking_steps,
            'global_services'   => $global_services,
            'turnstile_sitekey' => $turnstile_sitekey,
            'placeholder_url'   => BOOKING_FACIL_URL . 'assets/placeholder-unit.svg',
            'show_branding'     => $is_branding_active,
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
 * Retorna el SVG correspondiente a una amenidad o servicio del alojamiento.
 *
 * @param string $service_name Nombre del servicio.
 * @return string SVG en blanco y negro (monocromático) del icono correspondiente.
 */
function booking_facil_get_amenity_icon_svg( $service_name ) {
    if ( empty( $service_name ) ) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    }

    // Catálogo completo de iconos monocromáticos simples en blanco y negro (Lucide/Feather, MIT)
    // Coincide 1 a 1 con las 7 categorías y 44 glifos del panel de administración
    $all_icons = array(
        // 1. Conectividad y Climatización
        'wifi'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>',
        'laptop'           => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"></path></svg>',
        'wind'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"></path><path d="M9.6 4.6A2 2 0 1 1 11 8H2"></path><path d="M12.6 19.4A2 2 0 1 0 14 16H2"></path></svg>',
        'flame'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>',
        'fireplace'        => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h16"></path><path d="M4 21V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"></path><path d="M9 21v-6a3 3 0 0 1 6 0v6"></path><path d="M12 11a1.5 1.5 0 0 1 1.5 1.5c0 1-1.5 2.5-1.5 2.5s-1.5-1.5-1.5-2.5A1.5 1.5 0 0 1 12 11z"></path></svg>',
        'fan'              => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z"></path><circle cx="12" cy="12" r="2"></circle></svg>',
        'shower-head'      => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 4 2.5 2.5"></path><path d="M13.5 6.5a4.95 4.95 0 0 0-7 7L11 18l7-7-4.5-4.5Z"></path><path d="m15 5 6-1-1 6"></path><path d="M4 10v.01"></path><path d="M7 13v.01"></path><path d="M10 16v.01"></path><path d="M13 19v.01"></path></svg>',
        'zap'              => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',

        // 2. Exteriores y Recreación
        'waves'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path></svg>',
        'sun'              => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>',
        'bath'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1C4.7 2.5 4 3.2 4 4v2"></path><path d="M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3a1 1 0 0 1 1-1Z"></path><path d="M6 12V8a2 2 0 0 1 2-2h1"></path></svg>',
        'grill'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c2.76 0 5-2.24 5-5H7c0 2.76 2.24 5 5 5z"></path><path d="M7 12v3a5 5 0 0 0 10 0v-3"></path><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
        'fire'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 3 4 4 4 8a6 6 0 0 1-12 0c0-4 3-5 4-8 1 2 2 3 4 0z"></path></svg>',
        'trees'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10v.2A3 3 0 0 1 8.9 16v5"></path><path d="M14 14v.2a3 3 0 0 0 1.1 5.8H16"></path><path d="M4 18v3"></path><circle cx="8" cy="8" r="5"></circle><path d="M16 16a5 5 0 0 0 3-8.8A5 5 0 0 0 13 4"></path></svg>',
        'mountain'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"></path></svg>',
        'anchor'           => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"></circle><line x1="12" y1="22" x2="12" y2="8"></line><path d="M5 12H2a10 10 0 0 0 20 0h-3"></path></svg>',
        'smile'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>',
        'activity'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>',

        // 3. Cocina y Gastronomía
        'cooking-pot'      => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"></path><path d="M20 12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6"></path><path d="M10 8h4"></path><path d="M12 2v2"></path><path d="m8 4 2 4"></path><path d="m16 4-2 4"></path></svg>',
        'flame-single'     => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="3"></circle></svg>',
        'refrigerator'     => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"></path><path d="M3 10h18"></path><path d="M7 6v1"></path><path d="M7 14v3"></path></svg>',
        'wine'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M7 10h10"></path><path d="M12 15v7"></path><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"></path></svg>',
        'microwave'        => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="15" x="2" y="4" rx="2"></rect><rect width="10" height="9" x="5" y="7" rx="1"></rect><path d="M18 8h.01"></path><path d="M18 12h.01"></path><path d="M18 16h.01"></path></svg>',
        'coffee'           => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"></path><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"></path><line x1="6" x2="6" y1="2" y2="4"></line><line x1="10" x2="10" y1="2" y2="4"></line><line x1="14" x2="14" y1="2" y2="4"></line></svg>',
        'utensils'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"></path><path d="M15 11v11"></path><path d="M5 2v14a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V2"></path><path d="M9 22V2"></path></svg>',
        'sandwich'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"></path><path d="M3 11h18"></path></svg>',
        'croissant'        => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4.6 13.4 1.8 1.8a4 4 0 0 0 5.6 0l4.6-4.6a4 4 0 0 0 0-5.6l-1.8-1.8"></path><path d="m2 16 1.4-1.4"></path><path d="m22 8-1.4 1.4"></path></svg>',

        // 4. Estacionamiento y Accesibilidad
        'car'              => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="12" x="3" y="6" rx="2"></rect><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle><path d="M5 14h14"></path></svg>',
        'parking-circle'   => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9 17V7h4a3 3 0 0 1 0 6H9"></path></svg>',
        'truck'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"></path><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"></path><circle cx="7.5" cy="17.5" r="2.5"></circle><circle cx="17.5" cy="17.5" r="2.5"></circle></svg>',
        'plug-zap'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m13 2-2 2.5h3L12 7"></path><path d="M10 14v-3"></path><path d="M14 14v-3"></path><path d="M11 19c-1.7 0-3-1.3-3-3v-2h8v2c0 1.7-1.3 3-3 3Z"></path><path d="M12 19v3"></path></svg>',
        'accessibility'    => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="4" r="1"></circle><path d="m18 19 1-7-6 1"></path><path d="m5 8 3-3 5.5 3-2.36 3.5"></path><path d="M4.24 14.5a5 5 0 0 0 6.88 6"></path><path d="M13.76 17.5a5 5 0 0 0-6.88-6"></path></svg>',
        'home'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>',

        // 5. Camping y Glamping
        'tent'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 20-7-14-7 14h14z"></path><path d="m12 6 4 14"></path><path d="M7.5 17h9"></path></svg>',
        'plug'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"></path><path d="M9 8V2"></path><path d="M15 8V2"></path><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"></path></svg>',
        'faucet'           => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h10a4 4 0 0 1 4 4v4"></path><path d="M17 17h4"></path><path d="M10 9v4"></path><path d="M7 6h6"></path><path d="M10 6V3"></path></svg>',
        'bath-shared'      => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3a1 1 0 0 1 1-1Z"></path><path d="M6 12V5a2 2 0 0 1 2-2h1"></path></svg>',
        'shirt'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path></svg>',
        'table'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"></path><path d="M4 6v12"></path><path d="M20 6v12"></path><path d="M2 14h20"></path></svg>',
        'store'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"></path><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"></path><path d="M2 7h20"></path></svg>',
        'campfire'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 19-8-6"></path><path d="m6 19 8-6"></path><path d="M12 3a4 4 0 0 0-3 6.5C10 11 12 13 12 15c0-2 2-4 3-5.5A4 4 0 0 0 12 3z"></path></svg>',

        // 6. Políticas, Bienestar y Seguridad
        'paw'              => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="17" r="3"></circle><circle cx="6" cy="11" r="2"></circle><circle cx="18" cy="11" r="2"></circle><circle cx="9" cy="6" r="1.5"></circle><circle cx="15" cy="6" r="1.5"></circle></svg>',
        'bed'              => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"></path><path d="M2 8h18a2 2 0 0 1 2 2v10"></path><path d="M2 17h20"></path><path d="M6 8v9"></path></svg>',
        'sparkles'         => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path></svg>',
        'washing-machine'  => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3"></path><path d="M17 6h.01"></path><rect width="18" height="20" x="3" y="2" rx="2"></rect><circle cx="12" cy="13" r="5"></circle><path d="M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5"></path></svg>',
        'shield-check'     => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path></svg>',
        'lock'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
        'tv'               => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="15" x="2" y="7" rx="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>',
        'briefcase'        => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>',

        // 7. Básicos y Extras
        'bell'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>',
        'bike'             => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path></svg>',
        'check'            => '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
    );

    // 1. Buscar si el servicio tiene un icono configurado en Gestión de Servicios
    static $cached_services_map = null;
    if ( null === $cached_services_map ) {
        $cached_services_map = array();
        $saved_list = get_option( 'booking_facil_services_list', array() );
        if ( is_array( $saved_list ) ) {
            foreach ( $saved_list as $item ) {
                if ( is_array( $item ) && isset( $item['name'] ) && isset( $item['icon'] ) ) {
                    $key = strtolower( remove_accents( trim( $item['name'] ) ) );
                    $cached_services_map[ $key ] = sanitize_key( $item['icon'] );
                }
            }
        }
    }

    $norm = strtolower( remove_accents( trim( $service_name ) ) );
    if ( isset( $cached_services_map[ $norm ] ) && isset( $all_icons[ $cached_services_map[ $norm ] ] ) ) {
        return $all_icons[ $cached_services_map[ $norm ] ];
    }

    // 2. Fallback heurístico inteligente por palabras clave (44 amenities)
    // Conectividad y climatización
    if ( false !== strpos( $norm, 'fibra' ) || false !== strpos( $norm, 'remoto' ) || false !== strpos( $norm, 'oficina' ) || false !== strpos( $norm, 'laptop' ) ) return $all_icons['laptop'];
    if ( false !== strpos( $norm, 'wifi' ) || false !== strpos( $norm, 'internet' ) ) return $all_icons['wifi'];
    if ( false !== strpos( $norm, 'aire' ) || false !== strpos( $norm, 'acondicionado' ) || false !== strpos( $norm, 'clima' ) ) return $all_icons['wind'];
    if ( false !== strpos( $norm, 'lena' ) || false !== strpos( $norm, 'salamandra' ) || false !== strpos( $norm, 'chimenea' ) || false !== strpos( $norm, 'hogar' ) ) return $all_icons['fireplace'];
    if ( false !== strpos( $norm, 'calefacc' ) || false !== strpos( $norm, 'radiador' ) || false !== strpos( $norm, 'estufa' ) ) return $all_icons['flame'];
    if ( false !== strpos( $norm, 'ventilador' ) ) return $all_icons['fan'];
    if ( false !== strpos( $norm, 'agua caliente' ) || false !== strpos( $norm, 'termotanque' ) || false !== strpos( $norm, 'caldera' ) ) return $all_icons['shower-head'];
    if ( false !== strpos( $norm, 'generador' ) || false !== strpos( $norm, 'electrogeno' ) ) return $all_icons['zap'];

    // Exteriores y recreación
    if ( false !== strpos( $norm, 'climatizada' ) ) return $all_icons['sun'];
    if ( false !== strpos( $norm, 'piscina' ) || false !== strpos( $norm, 'pileta' ) || false !== strpos( $norm, 'natatorio' ) ) return $all_icons['waves'];
    if ( false !== strpos( $norm, 'jacuzzi' ) || false !== strpos( $norm, 'hidromasaje' ) ) return $all_icons['bath'];
    if ( false !== strpos( $norm, 'horno de barro' ) || false !== strpos( $norm, 'asador criollo' ) ) return $all_icons['fire'];
    if ( false !== strpos( $norm, 'parrilla' ) || false !== strpos( $norm, 'asador' ) || false !== strpos( $norm, 'barbacoa' ) ) return $all_icons['grill'];
    if ( false !== strpos( $norm, 'jardin' ) || false !== strpos( $norm, 'parque' ) || false !== strpos( $norm, 'arbol' ) ) return $all_icons['trees'];
    if ( false !== strpos( $norm, 'rio' ) || false !== strpos( $norm, 'lago' ) || false !== strpos( $norm, 'bajada' ) || false !== strpos( $norm, 'costa' ) || false !== strpos( $norm, 'playa' ) ) return $all_icons['anchor'];
    if ( false !== strpos( $norm, 'vista' ) || false !== strpos( $norm, 'sierra' ) || false !== strpos( $norm, 'montana' ) || false !== strpos( $norm, 'balcon' ) || false !== strpos( $norm, 'terraza' ) ) return $all_icons['mountain'];
    if ( false !== strpos( $norm, 'juego' ) || false !== strpos( $norm, 'plaza' ) || false !== strpos( $norm, 'hamaca' ) ) return $all_icons['smile'];
    if ( false !== strpos( $norm, 'cancha' ) || false !== strpos( $norm, 'futbol' ) || false !== strpos( $norm, 'tenis' ) || false !== strpos( $norm, 'padel' ) || false !== strpos( $norm, 'deporte' ) ) return $all_icons['activity'];

    // Cocina y gastronomía
    if ( false !== strpos( $norm, 'cocina completa' ) || false !== strpos( $norm, 'horno' ) ) return $all_icons['cooking-pot'];
    if ( false !== strpos( $norm, 'anafe' ) || false !== strpos( $norm, 'hornalla' ) ) return $all_icons['flame-single'];
    if ( false !== strpos( $norm, 'frigobar' ) || false !== strpos( $norm, 'minibar' ) ) return $all_icons['wine'];
    if ( false !== strpos( $norm, 'heladera' ) || false !== strpos( $norm, 'freezer' ) ) return $all_icons['refrigerator'];
    if ( false !== strpos( $norm, 'microonda' ) ) return $all_icons['microwave'];
    if ( false !== strpos( $norm, 'pava' ) || false !== strpos( $norm, 'cafetera' ) || false !== strpos( $norm, 'cafe' ) ) return $all_icons['coffee'];
    if ( false !== strpos( $norm, 'vajilla' ) || false !== strpos( $norm, 'cubierto' ) || false !== strpos( $norm, 'olla' ) ) return $all_icons['utensils'];
    if ( false !== strpos( $norm, 'tostador' ) || false !== strpos( $norm, 'licuadora' ) ) return $all_icons['sandwich'];
    if ( false !== strpos( $norm, 'desayuno' ) ) return $all_icons['croissant'];

    // Estacionamiento y accesibilidad
    if ( false !== strpos( $norm, 'techada' ) || false !== strpos( $norm, 'cubierta' ) || false !== strpos( $norm, 'cochera' ) ) return $all_icons['car'];
    if ( false !== strpos( $norm, 'estacionamiento' ) ) return $all_icons['parking-circle'];
    if ( false !== strpos( $norm, 'motorhome' ) || false !== strpos( $norm, 'casilla' ) || false !== strpos( $norm, 'lancha' ) || false !== strpos( $norm, 'camion' ) ) return $all_icons['truck'];
    if ( false !== strpos( $norm, 'electrico' ) || false !== strpos( $norm, 'wallbox' ) || false !== strpos( $norm, 'cargador' ) ) return $all_icons['plug-zap'];
    if ( false !== strpos( $norm, 'movilidad' ) || false !== strpos( $norm, 'reducida' ) || false !== strpos( $norm, 'rampa' ) || false !== strpos( $norm, 'accesib' ) ) return $all_icons['accessibility'];
    if ( false !== strpos( $norm, 'planta baja' ) || false !== strpos( $norm, 'sin escalera' ) ) return $all_icons['home'];

    // Camping y glamping
    if ( false !== strpos( $norm, 'carpa' ) || false !== strpos( $norm, 'camping' ) || false !== strpos( $norm, 'glamping' ) || false !== strpos( $norm, 'parcela' ) ) return $all_icons['tent'];
    if ( false !== strpos( $norm, 'enchufe' ) || false !== strpos( $norm, 'tomacorriente' ) || false !== strpos( $norm, 'electricidad' ) ) return $all_icons['plug'];
    if ( false !== strpos( $norm, 'canilla' ) || false !== strpos( $norm, 'grifo' ) ) return $all_icons['faucet'];
    if ( false !== strpos( $norm, 'compartido' ) || false !== strpos( $norm, 'vestuario' ) ) return $all_icons['bath-shared'];
    if ( false !== strpos( $norm, 'fogon' ) || false !== strpos( $norm, 'fogata' ) ) return $all_icons['campfire'];
    if ( false !== strpos( $norm, 'proveeduria' ) || false !== strpos( $norm, 'kiosco' ) || false !== strpos( $norm, 'almacen' ) ) return $all_icons['store'];
    if ( false !== strpos( $norm, 'lavadero' ) || false !== strpos( $norm, 'lavarropa' ) ) return $all_icons['washing-machine'];
    if ( false !== strpos( $norm, 'mesa' ) || false !== strpos( $norm, 'banco' ) ) return $all_icons['table'];

    // Políticas, bienestar y seguridad
    if ( false !== strpos( $norm, 'mascota' ) || false !== strpos( $norm, 'pet' ) || false !== strpos( $norm, 'perro' ) || false !== strpos( $norm, 'gato' ) ) return $all_icons['paw'];
    if ( false !== strpos( $norm, 'sabana' ) || false !== strpos( $norm, 'toalla' ) || false !== strpos( $norm, 'blanca' ) || false !== strpos( $norm, 'ropa' ) ) return $all_icons['bed'];
    if ( false !== strpos( $norm, 'limpieza' ) || false !== strpos( $norm, 'mucama' ) ) return $all_icons['sparkles'];
    if ( false !== strpos( $norm, 'seguridad' ) || false !== strpos( $norm, 'vigilancia' ) || false !== strpos( $norm, 'porton' ) || false !== strpos( $norm, 'camara' ) ) return $all_icons['shield-check'];
    if ( false !== strpos( $norm, 'caja fuerte' ) || false !== strpos( $norm, 'caja de seguridad' ) ) return $all_icons['lock'];
    if ( false !== strpos( $norm, 'tv' ) || false !== strpos( $norm, 'smart' ) || false !== strpos( $norm, 'cable' ) || false !== strpos( $norm, 'streaming' ) || false !== strpos( $norm, 'televis' ) ) return $all_icons['tv'];
    if ( false !== strpos( $norm, 'escritorio' ) || false !== strpos( $norm, 'trabajo' ) ) return $all_icons['briefcase'];

    // Extras
    if ( false !== strpos( $norm, 'recepcion' ) || false !== strpos( $norm, 'atencion' ) || false !== strpos( $norm, 'conserje' ) ) return $all_icons['bell'];
    if ( false !== strpos( $norm, 'bici' ) ) return $all_icons['bike'];

    return $all_icons['check'];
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
            'show_branding'    => '',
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
    booking_facil_localize_frontend_config( $saved_api_key, $status, $atts['show_branding'] );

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
                $bedrooms = ! empty( $unit['bedrooms'] ) ? intval( $unit['bedrooms'] ) : 0;
                $bathrooms = ! empty( $unit['bathrooms'] ) ? intval( $unit['bathrooms'] ) : 0;
                $adults = ! empty( $unit['capacity']['adults'] ) ? intval( $unit['capacity']['adults'] ) : 0;
                $children = ! empty( $unit['capacity']['children'] ) ? intval( $unit['capacity']['children'] ) : 0;
                $total_guests = $adults + $children;

                $specs = array();
                if ( $bedrooms > 0 ) {
                    $specs[] = sprintf( '🛏️ %d dorm.', $bedrooms );
                }
                if ( $total_guests > 0 ) {
                    $specs[] = sprintf( '👥 Hasta %d huéspedes', $total_guests );
                }
                if ( $bathrooms > 0 ) {
                    $specs[] = sprintf( '🚿 %d baño%s', $bathrooms, $bathrooms > 1 ? 's' : '' );
                }

                $highlight = ! empty( $unit['highlight_feature'] ) ? $unit['highlight_feature'] : ( ! empty( $unit['highlightFeature'] ) ? $unit['highlightFeature'] : '' );

                $has_multiple_photos = count( $images ) > 1;

                // Servicios destacados
                $featured_services_raw = ! empty( $unit['featured_services'] ) ? $unit['featured_services'] : ( ! empty( $unit['featuredServices'] ) ? $unit['featuredServices'] : array() );
                if ( is_string( $featured_services_raw ) ) {
                    $featured_services_list = json_decode( $featured_services_raw, true );
                    if ( ! is_array( $featured_services_list ) ) {
                        $featured_services_list = array();
                    }
                } else {
                    $featured_services_list = is_array( $featured_services_raw ) ? $featured_services_raw : array();
                }

                $starred_services = array_filter( $services, function( $s ) use ( $featured_services_list ) {
                    return ! empty( $s['featured'] ) || in_array( $s['name'], $featured_services_list, true );
                } );
                $displayed_services = ! empty( $starred_services ) ? $starred_services : array_slice( $services, 0, 4 );
                $top_services = array_slice( $displayed_services, 0, 4 );
                $remaining_services_count = count( $services ) - count( $top_services );
                ?>
                <div class="wp-booking-card wp-booking-card--modern wp-booking-ic-cc3adefa"<?php if ( ! empty( $atts['card_background'] ) ) { echo ''; } ?> data-id="<?php echo esc_attr( $unit['id'] ); ?>" data-name="<?php echo esc_attr( $unit['name'] ); ?>">
                    <div class="wp-booking-card-media-slider" data-images="<?php echo esc_attr( wp_json_encode( $images ) ); ?>">
                        <div class="wp-booking-card-image" style="background-image: url('<?php echo esc_url( $thumb ); ?>');">
                            <?php if ( ! empty( $unit['video_url'] ) ) : ?>
                                <span class="wp-booking-video-badge wbf-style-0e5385e5">🎥 Video</span>
                            <?php endif; ?>
                            <?php if ( $has_multiple_photos ) : ?>
                                <button type="button" class="wp-booking-slider-btn wp-booking-slider-prev" aria-label="Foto anterior">‹</button>
                                <button type="button" class="wp-booking-slider-btn wp-booking-slider-next" aria-label="Foto siguiente">›</button>
                                <div class="wp-booking-slider-counter">📷 <span class="wp-booking-slider-cur">1</span>/<?php echo count( $images ); ?></div>
                                <div class="wp-booking-slider-dots">
                                    <?php for ( $i = 0; $i < min( 5, count( $images ) ); $i++ ) : ?>
                                        <span class="wp-booking-slider-dot <?php echo $i === 0 ? 'active' : ''; ?>" data-index="<?php echo $i; ?>"></span>
                                    <?php endfor; ?>
                                </div>
                            <?php endif; ?>
                        </div>
                    </div>
                    <div class="wp-booking-card-content">
                        <h3 class="wp-booking-card-title"><?php echo esc_html( $unit['name'] ); ?></h3>
                        <?php if ( ! empty( $specs ) ) : ?>
                            <div class="wp-booking-card-specs"><?php echo esc_html( implode( ' · ', $specs ) ); ?></div>
                        <?php endif; ?>
                        <?php if ( ! empty( $highlight ) ) : ?>
                            <div class="wp-booking-card-highlight">
                                <span class="wp-booking-card-highlight-icon">✨</span>
                                <span><?php echo esc_html( $highlight ); ?></span>
                            </div>
                        <?php endif; ?>
                        <?php
                        $unit_description = ! empty( $unit['description'] ) ? $unit['description'] : '';
                        if ( mb_strlen( $unit_description ) > 180 ) {
                            $unit_description = mb_substr( $unit_description, 0, 180 ) . '...';
                        }
                        ?>
                        <p class="wp-booking-card-desc"><?php echo esc_html( $unit_description ); ?></p>
                        
                        <?php if ( ! empty( $top_services ) ) : ?>
                            <div class="wp-booking-card-amenities">
                                <?php foreach ( $top_services as $service ) : ?>
                                    <span class="wp-booking-card-amenity-badge" title="<?php echo esc_attr( $service['name'] ); ?>">
                                        <?php echo booking_facil_get_amenity_icon_svg( $service['name'] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
                                        <span><?php echo esc_html( $service['name'] ); ?></span>
                                    </span>
                                <?php endforeach; ?>
                                <?php if ( $remaining_services_count > 0 ) : ?>
                                    <span class="wp-booking-card-amenity-badge wp-booking-card-amenity-badge--more">+<?php echo intval( $remaining_services_count ); ?> más</span>
                                <?php endif; ?>
                            </div>
                        <?php endif; ?>

                        <div class="wp-booking-card-footer">
                            <div class="wp-booking-card-price-box">
                                <span class="wp-booking-price">
                                    <?php if ( $effective_price > 0 ) : ?>
                                        $<?php echo esc_html( number_format( $effective_price, 0, ',', '.' ) ); ?> <small>ARS / <?php esc_html_e( 'noche', 'bookingfacil-reservas' ); ?></small>
                                    <?php else : ?>
                                        <span class="wbf-style-ffb7393c"><?php esc_html_e( 'Consultar tarifa', 'bookingfacil-reservas' ); ?></span>
                                    <?php endif; ?>
                                </span>
                            </div>
                            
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

        <?php if ( booking_facil_is_branding_enabled( $atts['show_branding'] ) ) : ?>
        <div class="wp-booking-powered-by wp-booking-powered-by--modal">
            <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=catalog" target="_blank" rel="nofollow noopener" title="<?php esc_attr_e( 'Conocé Booking Fácil - Software de Reservas Directas', 'bookingfacil-reservas' ); ?>" aria-label="<?php esc_attr_e( 'Conocer el software de reservas Booking Fácil (se abre en una nueva pestaña)', 'bookingfacil-reservas' ); ?>">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>
                <span><?php esc_html_e( 'Tecnología de reserva por', 'bookingfacil-reservas' ); ?> <strong>Booking Fácil</strong></span>
            </a>
        </div>
        <?php endif; ?>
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
            'show_branding'    => '',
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
    booking_facil_localize_frontend_config( $saved_api_key, $status, $atts['show_branding'] );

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

    // Detectar qué servicios están asignados y en uso en las unidades de esta propiedad
    $in_use_service_names = array();
    if ( ! empty( $data['properties'][0]['units'] ) && is_array( $data['properties'][0]['units'] ) ) {
        foreach ( $data['properties'][0]['units'] as $unit_obj ) {
            $u_services = isset( $unit_obj['services'] ) ? $unit_obj['services'] : array();
            if ( is_string( $u_services ) ) {
                $u_services = json_decode( $u_services, true );
            }
            if ( ! is_array( $u_services ) ) {
                $u_services = array();
            }
            foreach ( $u_services as $u_srv ) {
                $u_name = '';
                if ( is_array( $u_srv ) && ! empty( $u_srv['name'] ) ) {
                    $u_name = trim( $u_srv['name'] );
                } elseif ( is_string( $u_srv ) && ! empty( trim( $u_srv ) ) ) {
                    $u_name = trim( $u_srv );
                }
                if ( ! empty( $u_name ) ) {
                    $in_use_service_names[ strtolower( remove_accents( $u_name ) ) ] = $u_name;
                    $in_use_service_names[ strtolower( $u_name ) ] = $u_name;
                }
            }
        }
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
                        <label for="search_dates">
                            <span class="wp-booking-label-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-field-icon"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                            </span>
                            <?php esc_html_e( 'Fechas de Estadía', 'bookingfacil-reservas' ); ?>
                        </label>
                        <div class="wp-booking-dates-input-wrapper">
                            <span class="wp-booking-calendar-icon wp-booking-calendar-icon--left">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-calendar-svg"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                            </span>
                            <input type="text" id="search_dates" class="wp-booking-dates-input wp-booking-dates-input--with-left-icon" placeholder="<?php esc_attr_e( 'Seleccione Entrada - Salida', 'bookingfacil-reservas' ); ?>" required readonly />
                        </div>
                        <input type="hidden" id="search_checkin" name="checkin" value="<?php echo esc_attr( $today ); ?>" required />
                        <input type="hidden" id="search_checkout" name="checkout" value="<?php echo esc_attr( $tomorrow ); ?>" required />
                    </div>
                    <div class="wp-booking-search-field wp-booking-search-field--stepper">
                        <label for="search_adults">
                            <span class="wp-booking-label-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-field-icon"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                            </span>
                            <?php esc_html_e( 'Adultos', 'bookingfacil-reservas' ); ?>
                        </label>
                        <div class="wp-booking-stepper" data-target="search_adults" data-min="1" data-max="20">
                            <button type="button" class="wp-booking-stepper-btn wp-booking-stepper-btn--minus" aria-label="<?php esc_attr_e( 'Disminuir adultos', 'bookingfacil-reservas' ); ?>">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            </button>
                            <span class="wp-booking-stepper-val" id="search_adults_display">2</span>
                            <button type="button" class="wp-booking-stepper-btn wp-booking-stepper-btn--plus" aria-label="<?php esc_attr_e( 'Aumentar adultos', 'bookingfacil-reservas' ); ?>">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            </button>
                            <input type="hidden" id="search_adults" name="adults" value="2" />
                        </div>
                    </div>
                    <div class="wp-booking-search-field wp-booking-search-field--stepper">
                        <label for="search_children">
                            <span class="wp-booking-label-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-field-icon"><circle cx="12" cy="7" r="3.5"></circle><path d="M6 20a6 6 0 0 1 12 0"></path><path d="M9 13.5l-3-2"></path><path d="M15 13.5l3-2"></path></svg>
                            </span>
                            <?php esc_html_e( 'Niños', 'bookingfacil-reservas' ); ?>
                        </label>
                        <div class="wp-booking-stepper" data-target="search_children" data-min="0" data-max="15">
                            <button type="button" class="wp-booking-stepper-btn wp-booking-stepper-btn--minus" aria-label="<?php esc_attr_e( 'Disminuir niños', 'bookingfacil-reservas' ); ?>">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            </button>
                            <span class="wp-booking-stepper-val" id="search_children_display">0</span>
                            <button type="button" class="wp-booking-stepper-btn wp-booking-stepper-btn--plus" aria-label="<?php esc_attr_e( 'Aumentar niños', 'bookingfacil-reservas' ); ?>">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            </button>
                            <input type="hidden" id="search_children" name="children" value="0" />
                        </div>
                    </div>
                    <div class="wp-booking-search-field btn-field">
                        <button type="submit" class="wp-booking-btn wp-booking-btn-book">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="wp-booking-btn-search-svg"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <?php esc_html_e( 'Buscar', 'bookingfacil-reservas' ); ?>
                        </button>
                    </div>
                </div>
                
                <div class="wp-booking-advanced-filters-toggle-wrapper">
                    <button type="button" id="wp-booking-toggle-advanced-filters" class="wp-booking-btn-toggle-filters">
                        <?php esc_html_e( 'Filtros Avanzados', 'bookingfacil-reservas' ); ?>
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

                        <!-- Amenidades del Complejo (Solo las que están en uso en las unidades) -->
                        <?php
                        $raw_services_list = get_option( 'booking_facil_services_list', array() );
                        $amenities_to_display = array();
                        $seen_norm = array();

                        // Solo mostrar si hay servicios realmente en uso en las unidades
                        if ( ! empty( $in_use_service_names ) && is_array( $raw_services_list ) && ! empty( $raw_services_list ) ) {
                            foreach ( $raw_services_list as $service_item ) {
                                $service_name = '';
                                if ( is_array( $service_item ) && isset( $service_item['name'] ) ) {
                                    $service_name = trim( $service_item['name'] );
                                } elseif ( is_string( $service_item ) ) {
                                    $service_name = trim( $service_item );
                                }
                                if ( empty( $service_name ) ) {
                                    continue;
                                }

                                $norm_key1 = strtolower( remove_accents( $service_name ) );
                                $norm_key2 = strtolower( $service_name );
                                if ( ( isset( $in_use_service_names[ $norm_key1 ] ) || isset( $in_use_service_names[ $norm_key2 ] ) ) && empty( $seen_norm[ $norm_key1 ] ) ) {
                                    $amenities_to_display[] = $service_name;
                                    $seen_norm[ $norm_key1 ] = true;
                                    $seen_norm[ $norm_key2 ] = true;
                                }
                            }
                        }

                        // Agregar cualquier amenidad que esté asignada en las unidades y no esté en el catálogo guardado
                        if ( ! empty( $in_use_service_names ) ) {
                            foreach ( $in_use_service_names as $norm_key => $orig_name ) {
                                if ( empty( $seen_norm[ $norm_key ] ) ) {
                                    $amenities_to_display[] = $orig_name;
                                    $seen_norm[ $norm_key ] = true;
                                    $seen_norm[ strtolower( remove_accents( $orig_name ) ) ] = true;
                                    $seen_norm[ strtolower( $orig_name ) ] = true;
                                }
                            }
                        }

                        if ( ! empty( $amenities_to_display ) ) :
                        ?>
                        <div class="wp-booking-filter-group">
                            <label class="wbf-style-cb69e5e8"><?php esc_html_e( 'Amenidades', 'bookingfacil-reservas' ); ?></label>
                            <div class="wbf-style-81d75b44">
                                <?php foreach ( $amenities_to_display as $service_name ) : ?>
                                    <label class="wbf-style-941d2292" style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                        <input type="checkbox" name="services[]" class="wp-booking-filter-service-checkbox wp-booking-filter-checkbox" value="<?php echo esc_attr( $service_name ); ?>" />
                                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                                            <?php echo booking_facil_get_amenity_icon_svg( $service_name ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
                                            <span><?php echo esc_html( $service_name ); ?></span>
                                        </span>
                                    </label>
                                <?php endforeach; ?>
                            </div>
                        </div>
                        <?php endif; ?>
                    </div>

                </div>
            </form>
        </div>

        <?php if ( booking_facil_is_branding_enabled( $atts['show_branding'] ) ) : ?>
        <div class="wp-booking-powered-by wp-booking-powered-by--search">
            <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=search_form" target="_blank" rel="nofollow noopener" title="<?php esc_attr_e( 'Conocé Booking Fácil - Software de Reservas Directas', 'bookingfacil-reservas' ); ?>" aria-label="<?php esc_attr_e( 'Conocer el software de reservas Booking Fácil (se abre en una nueva pestaña)', 'bookingfacil-reservas' ); ?>">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>
                <span><?php esc_html_e( 'Tecnología de reserva por', 'bookingfacil-reservas' ); ?> <strong>Booking Fácil</strong></span>
            </a>
        </div>
        <?php endif; ?>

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
            <?php if ( booking_facil_is_branding_enabled() ) : ?>
            <div class="wp-booking-powered-by wp-booking-powered-by--modal">
                <a href="https://bookingfacil.com.ar/?utm_source=client_widget&amp;utm_medium=powered_by&amp;utm_campaign=classic_modal" target="_blank" rel="nofollow noopener" title="<?php esc_attr_e( 'Conocé Booking Fácil - Software de Reservas Directas', 'bookingfacil-reservas' ); ?>" aria-label="<?php esc_attr_e( 'Conocer el software de reservas Booking Fácil (se abre en una nueva pestaña)', 'bookingfacil-reservas' ); ?>">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>
                    <span><?php esc_html_e( 'Motor de reservas provisto por', 'bookingfacil-reservas' ); ?> <strong>Booking Fácil</strong></span>
                </a>
            </div>
            <?php endif; ?>
        </div>
    </div>
    <?php
}


