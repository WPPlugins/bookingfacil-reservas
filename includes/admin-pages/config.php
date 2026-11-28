<?php
if (!defined('ABSPATH')) {
    exit; // Evitar acceso directo
}

function booking_facil_render_config_page()
{
    // Verificar que el usuario tenga los permisos necesarios
    if (!current_user_can('manage_options')) {
        return;
    }

    // Verificar estado del servidor central para mostrar alerta si está caído.
    // Se consulta una vez y se reutiliza la respuesta para evitar doble petición.
    $saved_api_key = booking_facil_get_api_key();
    $api_data = booking_facil_check_api_status($saved_api_key, true);
    $status = isset($api_data['status']) ? $api_data['status'] : 'inactive';
    if ('error' === $status) {
        booking_facil_check_connection_or_abort($api_data);
        return;
    }

    // Recolectar notificaciones propias para mostrar dentro del contenedor del plugin.
    $config_notices = '';

    // Procesar el envío del formulario
    if (isset($_POST['booking_facil_save_config'])) {
        // Verificar Nonce de seguridad
        $config_nonce = isset($_POST['booking_facil_config_nonce']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_config_nonce'])) : '';
        if (!wp_verify_nonce($config_nonce, 'booking_facil_save_config_action')) {
            $config_notices .= '<div class="notice notice-error wbf-own-notice"><p>' . esc_html__('Error de seguridad al procesar los datos.', 'bookingfacil-reservas') . '</p></div>';
        } else {
            $raw_contact_email = isset($_POST['booking_facil_contact_email']) ? sanitize_textarea_field(wp_unslash($_POST['booking_facil_contact_email'])) : '';
            booking_facil_set_contact_email($raw_contact_email);
            $contact_email = booking_facil_get_contact_email();

            $mp_email = isset($_POST['booking_facil_mp_email']) ? sanitize_email(wp_unslash($_POST['booking_facil_mp_email'])) : '';
            booking_facil_set_mp_email($mp_email);

            $whatsapp_number = isset($_POST['booking_facil_whatsapp_number']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_whatsapp_number'])) : '';
            $show_branding = isset($_POST['booking_facil_show_branding']) ? 'yes' : 'no';
            update_option('booking_facil_show_branding', $show_branding);

            $gtm_id = isset($_POST['booking_facil_gtm_id']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_gtm_id'])) : '';
            booking_facil_set_gtm_id($gtm_id);

            // El email de contacto y de Mercado Pago son independientes del email de licencia.
            // El email de licencia se mantiene inmutable para garantizar la validación de la API key.
            $license_email = booking_facil_get_email();

            // Ficha del Portal Airbnb
            $property_name_input = isset($_POST['booking_facil_property_name']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_property_name'])) : '';
            $property_description = isset($_POST['booking_facil_property_description']) ? sanitize_textarea_field(wp_unslash($_POST['booking_facil_property_description'])) : '';
            $property_type = isset($_POST['booking_facil_property_type']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_property_type'])) : '';
            $state = isset($_POST['booking_facil_state']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_state'])) : '';
            $city = isset($_POST['booking_facil_city']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_city'])) : '';
            $address = isset($_POST['booking_facil_address']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_address'])) : '';
            $latitude = isset($_POST['booking_facil_latitude']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_latitude'])) : '';
            $longitude = isset($_POST['booking_facil_longitude']) ? sanitize_text_field(wp_unslash($_POST['booking_facil_longitude'])) : '';
            $property_image = isset($_POST['booking_facil_property_image']) ? esc_url_raw(wp_unslash($_POST['booking_facil_property_image'])) : '';

            // Guardar los pasos de confirmación
            $steps = array();
            if (isset($_POST['step_title']) && is_array($_POST['step_title'])) {
                $titles = map_deep( wp_unslash( $_POST['step_title'] ), 'sanitize_text_field' );
                $texts = isset($_POST['step_text']) ? map_deep( wp_unslash( $_POST['step_text'] ), 'sanitize_textarea_field' ) : array();
                $links = isset($_POST['step_link']) ? map_deep( wp_unslash( $_POST['step_link'] ), 'esc_url_raw' ) : array();

                for ($i = 0; $i < count($titles); $i++) {
                    $title = isset( $titles[ $i ] ) ? $titles[ $i ] : '';
                    $text = isset( $texts[ $i ] ) ? $texts[ $i ] : '';
                    $link = isset( $links[ $i ] ) ? $links[ $i ] : '';

                    if (!empty($title) || !empty($text)) {
                        $steps[] = array(
                            'title' => $title,
                            'text' => $text,
                            'link' => $link
                        );
                    }
                }
            }

            $hk_auto_dirty_checkin = isset($_POST['booking_facil_hk_auto_dirty_checkin']) ? 1 : 0;
            $hk_auto_dirty_checkout = isset($_POST['booking_facil_hk_auto_dirty_checkout']) ? 1 : 0;
            $hk_auto_dirty_night = isset($_POST['booking_facil_hk_auto_dirty_night']) ? 1 : 0;

            update_option('booking_facil_hk_auto_dirty_checkin', $hk_auto_dirty_checkin);
            update_option('booking_facil_hk_auto_dirty_checkout', $hk_auto_dirty_checkout);
            update_option('booking_facil_hk_auto_dirty_night', $hk_auto_dirty_night);

            // Plantillas de WhatsApp (preservan saltos de línea, emojis UTF-8 y links)
            $default_wa = function_exists('booking_facil_get_default_whatsapp_templates')
                ? booking_facil_get_default_whatsapp_templates()
                : array('arrival' => '', 'staying' => '', 'departure' => '');
            $wa_templates = array();
            $wa_field_map = array(
                'arrival'   => 'booking_facil_wa_arrival',
                'staying'   => 'booking_facil_wa_staying',
                'departure' => 'booking_facil_wa_departure',
            );
            foreach ($wa_field_map as $wa_key => $post_key) {
                $raw_val = isset($_POST[$post_key]) ? sanitize_textarea_field(wp_unslash($_POST[$post_key])) : '';
                $raw_val = trim(str_replace(array("\r\n", "\r"), "\n", $raw_val));
                if ('' === $raw_val) {
                    $raw_val = isset($default_wa[$wa_key]) ? $default_wa[$wa_key] : '';
                }
                $wa_templates[$wa_key] = function_exists('mb_substr') ? mb_substr($raw_val, 0, 1500) : substr($raw_val, 0, 1500);
            }
            update_option('booking_facil_whatsapp_templates', $wa_templates, false);

            booking_facil_set_contact_email($contact_email);
            update_option('booking_facil_whatsapp_number', $whatsapp_number);
            update_option('booking_facil_booking_steps', $steps);

            // Guardar opciones de Ficha del Portal
            if (!empty($property_name_input)) {
                update_option('booking_facil_property_name', $property_name_input);
            }
            if (!empty($property_description)) {
                update_option('booking_facil_property_description', $property_description);
            }
            update_option('booking_facil_property_type', $property_type);
            update_option('booking_facil_state', $state);
            update_option('booking_facil_city', $city);
            update_option('booking_facil_address', $address);
            update_option('booking_facil_latitude', $latitude);
            update_option('booking_facil_longitude', $longitude);
            update_option('booking_facil_property_image', $property_image);

            // Sincronizar en caliente con el VPS Central (PUT /properties/:id)
            $api_key = booking_facil_get_api_key();
            $email = booking_facil_get_email();

            $sync_error = '';
            $sync_detail = '';

            if (empty($property_image)) {
                $sync_error = 'La Foto de Portada / Fachada es obligatoria. Selecciona una imagen de la biblioteca multimedia o ingresa una URL válida.';
            } else if (!empty($api_key) && !empty($email)) {
                $api_base = booking_facil_get_api_url();
                $properties_url = $api_base . '/properties';

                booking_facil_log('[WP Booking Fácil] GET properties URL: ' . $properties_url);

                $response = wp_remote_get($properties_url, array(
                    'headers' => array(
                        'X-Owner-Api-Key' => $api_key,
                        'X-Owner-Email'   => $email,
                        'X-WP-Site-URL'   => site_url(),
                    ),
                    'timeout' => 15
                ));
                if (!is_wp_error($response)) {
                    $get_status = wp_remote_retrieve_response_code($response);
                    $body = wp_remote_retrieve_body($response);
                    booking_facil_log('[WP Booking Fácil] GET status: ' . $get_status . ' body: ' . $body);
                    $data = json_decode($body, true);

                    if (!empty($data['success']) && !empty($data['properties'])) {
                        $property_id = $data['properties'][0]['id'];
                        // Usar nombre del formulario si fue ingresado, si no mantener el del servidor
                        $property_name_saved = get_option('booking_facil_property_name', '');
                        $final_name = !empty($property_name_input) ? $property_name_input : (!empty($property_name_saved) ? $property_name_saved : $data['properties'][0]['name']);

                        // Enviar el PUT para actualizar la ficha en el portal centralizado
                        $put_url = booking_facil_get_api_url() . '/properties/' . $property_id;
                        $description_saved = get_option('booking_facil_property_description', '');
                        $final_description = !empty($property_description) ? $property_description : $description_saved;

                        $instructions_text = '';
                        if (!empty($steps) && is_array($steps)) {
                            $step_lines = array();
                            foreach ($steps as $st) {
                                if (!empty($st['title']) || !empty($st['text'])) {
                                    $step_lines[] = (!empty($st['title']) ? '• ' . $st['title'] . ': ' : '') . (!empty($st['text']) ? $st['text'] : '');
                                }
                            }
                            $instructions_text = implode("\n", $step_lines);
                        }

                        $put_payload = array(
                            'name' => $final_name,
                            'description' => $final_description,
                            'propertyType' => $property_type,
                            'state' => $state,
                            'city' => $city,
                            'address' => $address,
                            'latitude' => $latitude,
                            'longitude' => $longitude,
                            'image' => !empty($property_image) ? $property_image : null,
                            'phone' => $whatsapp_number,
                            'contactEmail' => $contact_email,
                            'mpEmail' => $mp_email,
                            'contactPhone' => $whatsapp_number,
                            'checkinInstructions' => $instructions_text,
                            'whatsappTemplates' => $wa_templates
                        );

                        booking_facil_log('[WP Booking Fácil] PUT URL: ' . $put_url);
                        booking_facil_log('[WP Booking Fácil] PUT payload: ' . wp_json_encode($put_payload));

                        $put_response = wp_remote_request($put_url, array(
                            'method' => 'PUT',
                            'headers' => array(
                                'Content-Type' => 'application/json',
                                'X-Owner-Api-Key' => $api_key,
                                'X-Owner-Email'   => $email,
                                'X-WP-Site-URL'   => site_url(),
                            ),
                            'body' => wp_json_encode($put_payload),
                            'timeout' => 15
                        ));

                        if (is_wp_error($put_response)) {
                            $sync_error = ' Sincronización fallida: ' . $put_response->get_error_message();
                            booking_facil_log('[WP Booking Fácil] PUT WP_Error: ' . $put_response->get_error_message());
                        } else {
                            $put_status = wp_remote_retrieve_response_code($put_response);
                            $put_body = wp_remote_retrieve_body($put_response);
                            booking_facil_log('[WP Booking Fácil] PUT status: ' . $put_status . ' body: ' . $put_body);
                            if ($put_status >= 400) {
                                $json_err = json_decode($put_body, true);
                                if (!empty($json_err['message'])) {
                                    $sync_msg = esc_html($json_err['message']);
                                    if (!empty($json_err['errors']) && is_array($json_err['errors'])) {
                                        $field_details = array();
                                        foreach ($json_err['errors'] as $err_item) {
                                            $f_name = isset($err_item['field']) ? $err_item['field'] : '';
                                            $f_msg = isset($err_item['message']) ? $err_item['message'] : '';
                                            $field_details[] = $f_name ? "$f_name: $f_msg" : $f_msg;
                                        }
                                        $sync_msg .= ' (' . implode(', ', $field_details) . ')';
                                    }
                                    $sync_error = ' No se pudo actualizar el servidor central: ' . $sync_msg;
                                } else {
                                    $sync_error = ' Error del servidor central (código ' . $put_status . ').';
                                }
                            }
                        }
                    } else {
                        $sync_error = ' No se encontró la propiedad en el servidor central.';
                        booking_facil_log('[WP Booking Fácil] GET sin propiedades: ' . $body);
                    }
                } else {
                    $sync_error = ' No se pudo conectar al servidor central: ' . $response->get_error_message();
                    booking_facil_log('[WP Booking Fácil] GET WP_Error: ' . $response->get_error_message());
                }
            } else {
                $sync_error = ' API Key o Email no configurados. Active el plugin primero.';
                booking_facil_log('[WP Booking Fácil] Sincronización sin api_key/email.');
            }

            // Sincronizar Modo Catálogo con el servidor SaaS
            $catalog_mode_active = ! empty( $_POST['booking_facil_catalog_mode'] )
                ? (bool) sanitize_text_field( wp_unslash( $_POST['booking_facil_catalog_mode'] ) )
                : false;
            if (!empty($api_key) && !empty($email)) {
                $catalog_url = booking_facil_get_api_url() . '/owner/catalog-mode';
                $catalog_response = wp_remote_post($catalog_url, array(
                    'headers' => array(
                        'Content-Type'    => 'application/json',
                        'X-Owner-Api-Key' => $api_key,
                        'X-Owner-Email'   => $email,
                        'X-WP-Site-URL'   => site_url(),
                    ),
                    'body' => wp_json_encode(array(
                        'api_key'      => $api_key,
                        'email'        => $email,
                        'catalog_mode' => $catalog_mode_active,
                    )),
                    'timeout' => 15
                ));

                delete_transient('booking_facil_api_data');
                $api_data = booking_facil_check_api_status($api_key, true);
                $status = isset($api_data['status']) ? $api_data['status'] : 'inactive';
            }

            if (empty($sync_error)) {
                $config_notices .= '<div class="notice notice-success is-dismissible wbf-own-notice"><p>✅ ' . esc_html__('Configuración guardada y sincronizada correctamente con el Portal Central.', 'bookingfacil-reservas') . '</p></div>';
            } else {
                $config_notices .= '<div class="notice notice-warning is-dismissible wbf-own-notice"><p>⚠️ ' . esc_html__('Configuración guardada localmente.', 'bookingfacil-reservas') . '<strong>' . esc_html($sync_error) . '</strong></p><p><small>' . esc_html__('Revisá el log de errores de WordPress para más detalles (error_log).', 'bookingfacil-reservas') . '</small></p></div>';
            }
        }
    }

    $owner_contact_email = (!empty($api_data['contact_email'])) ? $api_data['contact_email'] : booking_facil_get_contact_email();
    $contact_email = $owner_contact_email;
    $owner_mp_email = (!empty($api_data['mp_email'])) ? $api_data['mp_email'] : booking_facil_get_mp_email();
    $mp_email = $owner_mp_email;
    $whatsapp_number = get_option('booking_facil_whatsapp_number', '');
    $show_branding = get_option('booking_facil_show_branding', 'yes');
    $gtm_id = booking_facil_get_gtm_id();

    // Opciones del Portal Multi-booking
    $property_name_saved = get_option('booking_facil_property_name', '');
    $property_description_saved = get_option('booking_facil_property_description', '');
    $property_type = get_option('booking_facil_property_type', 'Cabaña');

    // Cargar tipos de establecimiento y ubicaciones desde el backend (PHP-side, no browser)
    $portal_property_types = array();
    $portal_locations      = array();
    $api_base = booking_facil_get_api_url();

    $types_res = wp_remote_get($api_base . '/portal/property-types', array('timeout' => 8));
    if (!is_wp_error($types_res) && wp_remote_retrieve_response_code($types_res) === 200) {
        $types_data = json_decode(wp_remote_retrieve_body($types_res), true);
        if (!empty($types_data['success'])) {
            $portal_property_types = $types_data['propertyTypes'];
        }
    }

    $locs_res = wp_remote_get($api_base . '/portal/locations', array('timeout' => 10));
    if (!is_wp_error($locs_res) && wp_remote_retrieve_response_code($locs_res) === 200) {
        $locs_data = json_decode(wp_remote_retrieve_body($locs_res), true);
        if (!empty($locs_data['success'])) {
            $portal_locations = $locs_data['locations'];
        }
    }
    $state = get_option('booking_facil_state', '');
    $city = get_option('booking_facil_city', '');
    $address = get_option('booking_facil_address', '');
    $latitude = get_option('booking_facil_latitude', '');
    $longitude = get_option('booking_facil_longitude', '');
    $property_image = get_option('booking_facil_property_image', '');

    // Exponer localidades al script externo de configuración
    wp_localize_script(
        'booking-facil-admin-config',
        'bookingFacilLocationsConfig',
        array(
            'locations' => array_values($portal_locations),
            'savedState' => trim($state),
            'savedCity'  => trim($city),
        )
    );

    $wa_defaults = function_exists('booking_facil_get_default_whatsapp_templates')
        ? booking_facil_get_default_whatsapp_templates()
        : array('arrival' => '', 'staying' => '', 'departure' => '');
    $wa_templates_current = function_exists('booking_facil_get_whatsapp_templates')
        ? booking_facil_get_whatsapp_templates()
        : $wa_defaults;
    wp_localize_script(
        'booking-facil-admin-config',
        'bookingFacilWaConfig',
        array(
            'defaults'     => $wa_defaults,
            'propertyName' => $property_name_saved ? $property_name_saved : __('Tu Establecimiento', 'bookingfacil-reservas'),
        )
    );

    // Pasos por defecto si no hay configurados
    $default_steps = array(
        array(
            'title' => 'Revisar tu WhatsApp',
            'text' => 'Te enviaremos un mensaje de confirmación directa con los detalles de acceso, ubicación exacta del alojamiento e indicaciones para el ingreso.',
            'link' => ''
        ),
        array(
            'title' => 'Coordinar tu hora de llegada',
            'text' => 'Ponte en contacto con nuestro equipo de atención respondiendo el mensaje para informarnos tu horario estimado de llegada al establecimiento.',
            'link' => ''
        ),
        array(
            'title' => 'Check-in y disfrute',
            'text' => '¡Solo queda presentarse en el alojamiento en la fecha pactada! Realizarás el pago restante al ingresar y te daremos las llaves.',
            'link' => ''
        )
    );
    $steps = get_option('booking_facil_booking_steps', $default_steps);
    if (empty($steps)) {
        $steps = $default_steps;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <?php echo wp_kses_post( $config_notices ); ?>
        <h1 class="wp-booking-admin-title">⚙️ <?php esc_html_e( 'Configuración General', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Establece los canales de comunicación oficiales para las reservas y notificaciones.', 'bookingfacil-reservas' ); ?></p>

        <form method="post" action="">
            <?php wp_nonce_field('booking_facil_save_config_action', 'booking_facil_config_nonce'); ?>

            <!-- MODO CATÁLOGO -->
            <div class="wp-booking-catalog-mode-box">
                <h3>🏷️ <?php esc_html_e( 'Modo Catálogo', 'bookingfacil-reservas' ); ?></h3>
                <p>
                    <?php esc_html_e( 'En modo catálogo tu sitio muestra las unidades pero no permite reservas online. Los visitantes consultan disponibilidad y tarifas por WhatsApp. Útil si no querés cargar precios ni disponibilidad por un tiempo.', 'bookingfacil-reservas' ); ?>
                </p>
                <label for="booking_facil_catalog_mode">
                    <input type="checkbox" name="booking_facil_catalog_mode" id="booking_facil_catalog_mode" value="1" <?php checked( 'paused' === $status ); ?> />
                    <?php esc_html_e( 'Activar modo catálogo', 'bookingfacil-reservas' ); ?>
                </label>
            </div>

            <div class="wp-booking-tab-content wbf-style-0132c7ed">
                <h2><?php esc_html_e( 'Información de Contacto para Huéspedes', 'bookingfacil-reservas' ); ?></h2>
                <p class="description">
                    <?php esc_html_e( 'Estos datos se utilizarán para redirigir a los clientes en la confirmación de la reserva y enviar notificaciones.', 'bookingfacil-reservas' ); ?>
                </p>
                <br>

                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_contact_email"><?php esc_html_e( 'E-mail de Contacto y Notificaciones', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <textarea name="booking_facil_contact_email"
                                    id="booking_facil_contact_email"
                                    rows="3"
                                    class="large-text"
                                    placeholder="<?php esc_attr_e( 'reservas@alojamiento.com, recepcion@alojamiento.com, administracion@alojamiento.com', 'bookingfacil-reservas' ); ?>" required><?php echo esc_textarea($contact_email); ?></textarea>
                                <p class="description">
                                    <?php esc_html_e( 'Dirección(es) de correo electrónico oficial donde recibirás las notificaciones de nuevas reservas y consultas de huéspedes. Podés ingresar múltiples direcciones separadas por comas o saltos de línea. Puede ser diferente del email de la licencia.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_mp_email"><?php esc_html_e( 'E-mail de cuenta Mercado Pago', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <input name="booking_facil_mp_email" type="email"
                                    id="booking_facil_mp_email" value="<?php echo esc_attr($mp_email); ?>"
                                    class="regular-text" placeholder="<?php esc_attr_e( 'ej: pagos@tudominio.com', 'bookingfacil-reservas' ); ?>" />
                                <p class="description">
                                    <?php esc_html_e( 'Dirección de correo electrónico asociada a tu cuenta de Mercado Pago donde recibirás los cobros. Puede ser distinta al email de notificaciones y al de la licencia.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_whatsapp_number"><?php esc_html_e( 'Número de WhatsApp (con código de país)', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <input name="booking_facil_whatsapp_number" type="text"
                                    id="booking_facil_whatsapp_number" value="<?php echo esc_attr($whatsapp_number); ?>"
                                    class="regular-text" placeholder="<?php esc_attr_e( 'Ej: 5491123456789', 'bookingfacil-reservas' ); ?>" required />
                                <p class="description">
                                    <?php esc_html_e( 'Número telefónico completo enlazado al botón de WhatsApp en la pantalla de agradecimiento.', 'bookingfacil-reservas' ); ?>
                                    <br />
                                    <strong><?php esc_html_e( 'Importante:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'No incluir el signo "+", espacios, ni guiones (ej. para Argentina: 5491123456789).', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="wp-booking-tab-content wbf-style-8e790b53">
                <h2>📍 <?php esc_html_e( 'Datos de tu alojamiento', 'bookingfacil-reservas' ); ?> </h2>
                <p class="description">
                    <?php esc_html_e( 'Establece los datos descriptivos, geográficos y de contacto de tu alojamiento. Esta información se utilizará en el membrete del comprobante / resumen de estadía que recibe el huésped.', 'bookingfacil-reservas' ); ?>
                </p>
                <br>

                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_property_name"><?php esc_html_e( 'Nombre del Establecimiento *', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <input name="booking_facil_property_name" type="text"
                                    id="booking_facil_property_name"
                                    value="<?php echo esc_attr($property_name_saved); ?>"
                                    class="regular-text"
                                    placeholder="<?php esc_attr_e( 'Ej: Cabañas Río Azul, Hotel Los Pinos...', 'bookingfacil-reservas' ); ?>"
                                    required />
                                <p class="description">
                                    <?php esc_html_e( 'Nombre público de tu alojamiento tal como aparecerá en el buscador del portal centralizado.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_property_description"><?php esc_html_e( 'Descripción del Establecimiento', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <textarea name="booking_facil_property_description"
                                    id="booking_facil_property_description"
                                    class="large-text"
                                    rows="4"
                                    placeholder="<?php esc_attr_e( 'Describí brevemente tu alojamiento: entorno, características, qué lo hace especial...', 'bookingfacil-reservas' ); ?>"
                                ><?php echo esc_textarea($property_description_saved); ?></textarea>
                                <p class="description">
                                    <?php esc_html_e( 'Texto que verán los visitantes en la ficha de tu establecimiento dentro del portal de reservas.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_property_type"><?php esc_html_e( 'Tipo de Establecimiento *', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <select name="booking_facil_property_type" id="booking_facil_property_type"
                                    class="postform wbf-style-3a45c855">
                                    <?php if (empty($portal_property_types)): ?>
                                        <option value="<?php echo esc_attr($property_type); ?>"><?php echo esc_html($property_type ?: __( '— Error al cargar tipos —', 'bookingfacil-reservas' )); ?></option>
                                    <?php else: ?>
                                        <?php foreach ($portal_property_types as $pt): ?>
                                            <option value="<?php echo esc_attr($pt['value']); ?>"
                                                <?php selected($property_type, $pt['value']); ?>>
                                                <?php echo esc_html($pt['label']); ?>
                                            </option>
                                        <?php endforeach; ?>
                                    <?php endif; ?>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_state"><?php esc_html_e( 'Provincia *', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <select name="booking_facil_state" id="booking_facil_state"
                                    class="postform wbf-style-3a45c855" required>
                                    <option value=""><?php esc_html_e( '— Seleccione una provincia —', 'bookingfacil-reservas' ); ?></option>
                                    <?php foreach ($portal_locations as $loc): ?>
                                        <option value="<?php echo esc_attr($loc['state']); ?>"
                                            <?php selected($state, $loc['state']); ?>>
                                            <?php echo esc_html($loc['state']); ?>
                                        </option>
                                    <?php endforeach; ?>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_city"><?php esc_html_e( 'Ciudad / Localidad *', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <select name="booking_facil_city" id="booking_facil_city"
                                    class="postform wbf-style-3a45c855" required>
                                    <option value=""><?php esc_html_e( '— Seleccione una localidad —', 'bookingfacil-reservas' ); ?></option>
                                    <?php
                                    // Pre-renderizar las ciudades de la provincia guardada
                                    $state_trimmed = trim($state);
                                    foreach ($portal_locations as $loc) {
                                        if (mb_strtolower(trim($loc['state'])) === mb_strtolower($state_trimmed)) {
                                            foreach ($loc['cities'] as $c) {
                                                $sel = selected($city, $c['name'], false);
                                                echo '<option value="' . esc_attr($c['name']) . '"' . $sel . '>' . esc_html($c['name']) . '</option>';
                                            }
                                            break;
                                        }
                                    }
                                    ?>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_address"><?php esc_html_e( 'Dirección Física *', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <input name="booking_facil_address" type="text" id="booking_facil_address"
                                    value="<?php echo esc_attr($address); ?>" class="regular-text"
                                    placeholder="<?php esc_attr_e( 'Ej: Av. San Martín 450', 'bookingfacil-reservas' ); ?>" required />
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label><?php esc_html_e( 'Geolocalización (Coordenadas)', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <div class="wbf-style-e30fad3f">
                                    <div>
                                        <label for="booking_facil_latitude" class="wbf-style-e52e7d27"><?php esc_html_e( 'Latitud', 'bookingfacil-reservas' ); ?></label>
                                        <input name="booking_facil_latitude" type="number" step="any"
                                            id="booking_facil_latitude" value="<?php echo esc_attr($latitude); ?>"
                                            placeholder="<?php esc_attr_e( 'Ej: -31.9774', 'bookingfacil-reservas' ); ?>" class="wp-booking-coord-input" />
                                    </div>
                                    <div>
                                        <label for="booking_facil_longitude" class="wbf-style-e52e7d27"><?php esc_html_e( 'Longitud', 'bookingfacil-reservas' ); ?></label>
                                        <input name="booking_facil_longitude" type="number" step="any"
                                            id="booking_facil_longitude" value="<?php echo esc_attr($longitude); ?>"
                                            placeholder="<?php esc_attr_e( 'Ej: -64.5621', 'bookingfacil-reservas' ); ?>" class="wp-booking-coord-input" />
                                    </div>
                                </div>
                                <p class="description wbf-style-68a09f73">
                                    <?php esc_html_e( 'Introduce las coordenadas para ubicar tu establecimiento en el mapa interactivo del portal central.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_property_image"><?php esc_html_e( 'Foto de Portada / Fachada (URL) *', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <div class="wbf-style-d50fc871">
                                    <input name="booking_facil_property_image" type="url"
                                        id="booking_facil_property_image"
                                        value="<?php echo esc_attr($property_image); ?>" class="large-text"
                                        placeholder="/wp-content/uploads/portada.jpg" class="large-text wp-booking-input-full" required />
                                    <button type="button" class="button wbf-style-4d796ca2" id="wp-booking-select-property-image-btn">🖼️ <?php esc_html_e( 'Seleccionar de la Biblioteca', 'bookingfacil-reservas' ); ?></button>
                                    <div id="wp-booking-property-image-preview"
                                        class="wp-booking-prop-image-preview <?php echo empty($property_image) ? 'wp-booking-hidden' : ''; ?>"
                                        style="background-image: url('<?php echo esc_url($property_image); ?>');">
                                    </div>
                                </div>
                                <p class="description wbf-style-68a09f73">
                                    <?php esc_html_e( 'URL de la foto principal de tu complejo. Puedes escribirla directamente o elegir una de tu biblioteca multimedia de WordPress.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div id="wbf-section-confirmation-steps" class="wp-booking-tab-content wbf-style-8e790b53">
                <h2><?php esc_html_e( 'Pasos de Confirmación ("¿Qué sucede ahora?")', 'bookingfacil-reservas' ); ?></h2>
                <p class="description">
                    <?php esc_html_e( 'Configura la lista de pasos que se le presentará al huésped en la pantalla de agradecimiento una vez finalizada su reserva.', 'bookingfacil-reservas' ); ?>
                </p>
                <br>

                <div id="wp-booking-config-steps-container" class="wbf-style-8dd1f7af">
                    <?php foreach ($steps as $index => $step): ?>
                        <div class="wp-booking-config-step-row wbf-style-d7544e29">
                            <button type="button" class="button wp-booking-remove-config-step-btn wbf-style-35dec26a"><?php esc_html_e( 'Eliminar Paso', 'bookingfacil-reservas' ); ?></button>
                            <h4 class="wbf-style-f4ff178d"><?php esc_html_e( 'Paso', 'bookingfacil-reservas' ); ?> <span class="step-number"><?php echo esc_html( (int) $index + 1 ); ?></span></h4>

                            <div class="wbf-style-1a6c5e14">
                                <div>
                                    <label class="wbf-style-84d4f52a"><?php esc_html_e( 'Título del Paso *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" name="step_title[]" value="<?php echo esc_attr($step['title']); ?>"
                                        class="wp-booking-input-full" required />
                                </div>
                                <div>
                                    <label class="wbf-style-84d4f52a"><?php esc_html_e( 'Enlace Opcional (URL)', 'bookingfacil-reservas' ); ?></label>
                                    <input type="url" name="step_link[]" value="<?php echo esc_url($step['link']); ?>"
                                        class="wp-booking-input-full" placeholder="URL de enlace" />
                                </div>
                            </div>
                            <div>
                                <label class="wbf-style-84d4f52a"><?php esc_html_e( 'Descripción / Instrucciones *', 'bookingfacil-reservas' ); ?></label>
                                <textarea name="step_text[]" rows="2"
                                    required class="wbf-style-8588e44d"><?php echo esc_textarea($step['text']); ?></textarea>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>

                <button type="button" class="button" id="wp-booking-add-config-step-btn">＋ <?php esc_html_e( 'Agregar Paso a la Confirmación', 'bookingfacil-reservas' ); ?></button>
            </div>

            <!-- MENSAJES RÁPIDOS DE WHATSAPP (OPERATIVA Y CAMPING) -->
            <div class="wp-booking-tab-content wbf-style-8e790b53">
                <h2>💬 <?php esc_html_e( 'Mensajes de WhatsApp (Operativa y Camping)', 'bookingfacil-reservas' ); ?></h2>
                <p class="description">
                    <?php esc_html_e( 'Personalizá los mensajes que se abren desde Operativa del Día y Camping. Admiten saltos de línea, emojis y enlaces (Google Maps, reseñas, Instagram, etc.).', 'bookingfacil-reservas' ); ?>
                </p>

                <div class="wbf-wa-list">
                    <?php
                    $wa_cards = array(
                        'arrival'   => array(
                            'field' => 'booking_facil_wa_arrival',
                            'title' => __( 'Mensaje de Llegada', 'bookingfacil-reservas' ),
                            'badge' => __( 'Operativa · Llegadas previstas', 'bookingfacil-reservas' ),
                            'help'  => __( 'Se abre antes o el día del check-in para coordinar el horario de arribo.', 'bookingfacil-reservas' ),
                        ),
                        'staying'   => array(
                            'field' => 'booking_facil_wa_staying',
                            'title' => __( 'Mensaje En Estadía', 'bookingfacil-reservas' ),
                            'badge' => __( 'Operativa · Huéspedes alojados', 'bookingfacil-reservas' ),
                            'help'  => __( 'Ideal para saludar durante la estadía o compartir recomendaciones del lugar.', 'bookingfacil-reservas' ),
                        ),
                        'departure' => array(
                            'field' => 'booking_facil_wa_departure',
                            'title' => __( 'Mensaje de Despedida', 'bookingfacil-reservas' ),
                            'badge' => __( 'Reservas (Salidas) y Camping', 'bookingfacil-reservas' ),
                            'help'  => __( 'Agradecé la visita e incluí si querés un enlace para dejar reseña o seguir tus redes.', 'bookingfacil-reservas' ),
                        ),
                    );
                    $wa_emojis = array( '🙌', '😊', '⭐', '🚗', '💚', '🏡', '⛺', '📍', '✨', '🙏', '👋', '🔗' );
                    foreach ( $wa_cards as $wa_mode => $wa_info ) :
                        $wa_val = isset( $wa_templates_current[ $wa_mode ] ) ? $wa_templates_current[ $wa_mode ] : '';
                    ?>
                        <div class="wbf-wa-card" data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>">
                            <div class="wbf-wa-card-head">
                                <div>
                                    <div class="wbf-wa-title-row">
                                        <h3><?php echo esc_html( $wa_info['title'] ); ?></h3>
                                        <span class="wbf-wa-badge"><?php echo esc_html( $wa_info['badge'] ); ?></span>
                                    </div>
                                    <p class="description"><?php echo esc_html( $wa_info['help'] ); ?></p>
                                </div>
                                <button type="button" class="button wbf-wa-reset-btn" data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>">
                                    <?php esc_html_e( 'Restaurar por defecto', 'bookingfacil-reservas' ); ?>
                                </button>
                            </div>

                            <div class="wbf-wa-toolbar">
                                <span class="wbf-wa-toolbar-label"><?php esc_html_e( 'Insertar dato:', 'bookingfacil-reservas' ); ?></span>
                                <button type="button" class="wbf-wa-chip" data-wa-insert="{huesped}" data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>">+ <?php esc_html_e( 'Nombre del huésped', 'bookingfacil-reservas' ); ?></button>
                                <button type="button" class="wbf-wa-chip" data-wa-insert="{establecimiento}" data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>">+ <?php esc_html_e( 'Establecimiento', 'bookingfacil-reservas' ); ?></button>
                                <button type="button" class="wbf-wa-chip" data-wa-insert="{unidad}" data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>">+ <?php esc_html_e( 'Unidad / Parcela', 'bookingfacil-reservas' ); ?></button>
                            </div>

                            <div class="wbf-wa-toolbar">
                                <span class="wbf-wa-toolbar-label"><?php esc_html_e( 'Emojis:', 'bookingfacil-reservas' ); ?></span>
                                <?php foreach ( $wa_emojis as $em ) : ?>
                                    <button type="button" class="wbf-wa-emoji-btn" data-wa-insert="<?php echo esc_attr( $em ); ?>" data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>" aria-label="<?php esc_attr_e( 'Insertar emoji', 'bookingfacil-reservas' ); ?>"><?php echo esc_html( $em ); ?></button>
                                <?php endforeach; ?>
                            </div>

                            <div class="wbf-wa-field-group">
                                <label for="<?php echo esc_attr( $wa_info['field'] ); ?>" class="wbf-wa-field-label">
                                    <?php esc_html_e( 'Texto del mensaje (usá Enter para saltos de línea)', 'bookingfacil-reservas' ); ?>
                                </label>
                                <textarea
                                    id="<?php echo esc_attr( $wa_info['field'] ); ?>"
                                    name="<?php echo esc_attr( $wa_info['field'] ); ?>"
                                    class="wbf-wa-textarea"
                                    rows="4"
                                    maxlength="1500"
                                    data-wa-mode="<?php echo esc_attr( $wa_mode ); ?>"
                                ><?php echo esc_textarea( $wa_val ); ?></textarea>
                                <div class="wbf-wa-meta-row">
                                    <span class="description"><?php esc_html_e( 'Variables disponibles: {huesped}, {establecimiento}, {unidad}', 'bookingfacil-reservas' ); ?></span>
                                    <span class="wbf-wa-counter" id="wbf-wa-counter-<?php echo esc_attr( $wa_mode ); ?>"></span>
                                </div>
                            </div>

                            <div class="wbf-wa-preview">
                                <span class="wbf-wa-preview-label"><?php esc_html_e( 'Vista previa en WhatsApp', 'bookingfacil-reservas' ); ?></span>
                                <div class="wbf-wa-bubble" id="wbf-wa-preview-<?php echo esc_attr( $wa_mode ); ?>"></div>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>

            <div class="wp-booking-tab-content wbf-style-8e790b53">
                <h2>🧹 <?php esc_html_e( 'Automatización de Limpieza (Housekeeping)', 'bookingfacil-reservas' ); ?></h2>
                <p class="description">
                    <?php esc_html_e( 'Elegí en qué momentos una unidad pasa a "Sucia". Podés combinar varias reglas: por ejemplo, Check-out + Auditoría Nocturna limpia al egreso y todas las noches a las unidades ocupadas.', 'bookingfacil-reservas' ); ?>
                </p>
                <br>
                <div class="wbf-style-578b24de">
                    <label class="wbf-style-509dccb1">
                        <input type="checkbox" name="booking_facil_hk_auto_dirty_checkin" value="1" <?php checked(get_option('booking_facil_hk_auto_dirty_checkin', 0), 1); ?> />
                        <?php esc_html_e( 'Marcar como sucia el día que llega el huésped (check-in)', 'bookingfacil-reservas' ); ?>
                    </label>
                    <label class="wbf-style-509dccb1">
                        <input type="checkbox" name="booking_facil_hk_auto_dirty_checkout" value="1" <?php checked(get_option('booking_facil_hk_auto_dirty_checkout', 1), 1); ?> />
                        <?php esc_html_e( 'Marcar como sucia el día que se va el huésped (check-out)', 'bookingfacil-reservas' ); ?>
                    </label>
                    <label class="wbf-style-509dccb1">
                        <input type="checkbox" name="booking_facil_hk_auto_dirty_night" value="1" <?php checked(get_option('booking_facil_hk_auto_dirty_night', 0), 1); ?> />
                        <?php esc_html_e( 'Marcar como sucia cada noche a las unidades que siguen ocupadas (auditoría nocturna — estadías de más de una noche)', 'bookingfacil-reservas' ); ?>
                    </label>
                </div>
            </div>

            <!-- DISTINTIVO DE MARCA Y MARCA BLANCA -->
            <div class="wp-booking-tab-content wbf-style-8e790b53">
                <h2>🏷️ <?php esc_html_e( 'Distintivo de Marca (Marca Blanca)', 'bookingfacil-reservas' ); ?></h2>
                <p class="description">
                    <?php esc_html_e( 'Configura la visibilidad de la insignia de Booking Fácil en el motor de reservas y comprobantes.', 'bookingfacil-reservas' ); ?>
                </p>
                <br>
                <div class="wbf-style-578b24de">
                    <label for="booking_facil_show_branding" style="display: flex; align-items: flex-start; gap: 12px; cursor: pointer; color: #ffffff;">
                        <input type="checkbox" name="booking_facil_show_branding" id="booking_facil_show_branding" value="yes" <?php checked( 'yes', $show_branding ); ?> style="margin-top: 3px;" />
                        <span>
                            <strong style="color: #ffffff; font-size: 14px; display: block; margin-bottom: 4px;">
                                <?php esc_html_e( 'Mostrar distintivo discreto "Booking Fácil" en el motor de reservas', 'bookingfacil-reservas' ); ?>
                            </strong>
                            <span class="description" style="display: block; font-size: 13px; color: #a1a1aa; line-height: 1.45;">
                                <?php esc_html_e( 'Muestra una insignia sutil y profesional en el pie del buscador, catálogo, modal de resultados y comprobante final. Desmárcalo si prefieres una integración 100% marca blanca para tu establecimiento.', 'bookingfacil-reservas' ); ?>
                            </span>
                        </span>
                    </label>
                </div>
            </div>

            <!-- ANALÍTICA WEB Y EMBUDOS DE CONVERSIÓN (GTM / GA4 / META) -->
            <div class="wp-booking-tab-content wbf-style-8e790b53">
                <h2>📊 <?php esc_html_e( 'Medición y Embudos de Conversión (Google Tag Manager)', 'bookingfacil-reservas' ); ?></h2>
                <p class="description">
                    <?php esc_html_e( 'Mide cada paso de tus reservas (búsquedas, habitaciones vistas, inicios de reserva y reservas confirmadas) en Google Analytics 4, Meta Pixel (Facebook Ads), Google Ads y TikTok Ads.', 'bookingfacil-reservas' ); ?>
                </p>
                <br>

                <table class="form-table" role="presentation">
                    <tbody>
                        <tr>
                            <th scope="row">
                                <label for="booking_facil_gtm_id"><?php esc_html_e( 'ID de Google Tag Manager', 'bookingfacil-reservas' ); ?></label>
                            </th>
                            <td>
                                <input name="booking_facil_gtm_id" type="text"
                                    id="booking_facil_gtm_id"
                                    value="<?php echo esc_attr($gtm_id); ?>"
                                    class="regular-text"
                                    placeholder="GTM-XXXXXXX" />
                                
                                <div class="wp-booking-gtm-notice" style="margin-top: 14px; padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(245, 158, 11, 0.3); border-left: 4px solid #f59e0b; background: rgba(245, 158, 11, 0.08); max-width: 720px; box-sizing: border-box;">
                                    <div style="display: flex; align-items: flex-start; gap: 10px;">
                                        <span style="font-size: 20px; line-height: 1; flex-shrink: 0; margin-top: 2px;">⚠️</span>
                                        <div style="font-size: 13px; line-height: 1.5;">
                                            <strong style="display: block; margin-bottom: 5px; font-size: 13.5px; color: #f59e0b;">
                                                <?php esc_html_e( 'Nota importante sobre Google Tag Manager:', 'bookingfacil-reservas' ); ?>
                                            </strong>
                                            <p style="margin: 0 0 8px 0; opacity: 0.95;">
                                                <?php esc_html_e( 'Si tu sitio web ya tiene activo algún plugin de Google Tag Manager (como Site Kit by Google, GTM4WP u otro), o tu programador ya pegó el código en la plantilla, NO es necesario completar este campo (déjalo vacío).', 'bookingfacil-reservas' ); ?>
                                            </p>
                                            <p style="margin: 0; opacity: 0.88; font-size: 12.5px;">
                                                💡 <em><?php esc_html_e( 'Booking Fácil envía automáticamente todos los eventos del embudo de reservas (búsquedas, unidades vistas y compras confirmadas) al Tag Manager que ya tengas funcionando.', 'bookingfacil-reservas' ); ?></em>
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="wbf-style-194b571d">
                <?php submit_button(__('Guardar Configuración', 'bookingfacil-reservas'), 'primary', 'booking_facil_save_config'); ?>
            </div>
        </form>
    </div>
    <?php
}
