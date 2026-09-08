<?php
/**
 * Dashboard / Licensing Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * Renderiza el bloque de preferencias de telemetria.
 */
function booking_facil_render_telemetry_preferences() {
    ?>
    <div class="wp-booking-tab-content wbf-style-9e2a8ffc">
        <h2 class="wbf-style-111a5f0b"><?php esc_html_e('Preferencias de privacidad', 'bookingfacil-reservas'); ?></h2>
        <p class="wbf-style-716a31d7">
            <?php esc_html_e('Podes cambiar en cualquier momento si compartis estadisticas anonimas de uso (version del plugin, version de WordPress y URL del sitio) para ayudarnos a mejorar el soporte. No compartimos datos personales ni de tus huespedes.', 'bookingfacil-reservas'); ?>
        </p>
        <form method="post">
            <?php wp_nonce_field('booking_facil_telemetry_opt_in', 'booking_facil_telemetry_opt_in_nonce'); ?>
            <input type="hidden" name="booking_facil_telemetry_action" value="settings" />
            <label class="wbf-style-927e2468">
                <input type="checkbox" name="booking_facil_telemetry_opted_in" value="1" <?php checked(get_option('booking_facil_telemetry_opted_in')); ?> />
                <?php esc_html_e('Acepto compartir estadisticas de uso anonimas', 'bookingfacil-reservas'); ?>
            </label>
            <p>
                <button type="submit" class="button button-primary"><?php esc_html_e('Guardar preferencia', 'bookingfacil-reservas'); ?></button>
            </p>
        </form>
    </div>
    <?php
}

function booking_facil_render_settings_page()
{
    // Verificar que el usuario tenga los permisos necesarios
    if (!current_user_can('manage_options')) {
        return;
    }

    // Procesar opt-in de telemetria
    if (isset($_POST['booking_facil_telemetry_opt_in_nonce']) && wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['booking_facil_telemetry_opt_in_nonce'])), 'booking_facil_telemetry_opt_in')) {
        $opt_in = isset($_POST['booking_facil_telemetry_opted_in']) ? 1 : 0;
        update_option('booking_facil_telemetry_opted_in', $opt_in);
        update_option('booking_facil_telemetry_preference_saved', true);
        if ($opt_in) {
            $payload = booking_facil_get_telemetry_payload(true);
            booking_facil_notify_server('install', $payload);
        }
        delete_option('booking_facil_show_telemetry_opt_in');
    }

    // Detectar si viene la clave API automáticamente desde el portal SaaS
    if (isset($_GET['api_key'])) {
        // Verificar nonce para prevenir CSRF en la inyección de API key via URL
        $nonce = isset($_GET['_wpnonce']) ? sanitize_text_field(wp_unslash($_GET['_wpnonce'])) : '';
        if (!wp_verify_nonce($nonce, 'booking_facil_activate_key')) {
            // Sin nonce válido, no procesar ni guardar nada
            wp_die(
                __('Error de seguridad: Token de verificación inválido. Por favor, activa tu licencia desde el portal de Booking Fácil.', 'bookingfacil-reservas'),
                __('Error de Seguridad', 'bookingfacil-reservas'),
                array('response' => 403, 'back_link' => true)
            );
        }

        $api_key = sanitize_text_field(wp_unslash($_GET['api_key']));
        booking_facil_set_api_key($api_key);
        
        // Guardar también el email si viene en el retorno
        if (isset($_GET['email'])) {
            booking_facil_set_email(sanitize_email(wp_unslash($_GET['email'])));
        }
        
        // Borrar transient para forzar validación inmediata
        delete_transient('booking_facil_api_data');
        
        // Redirigir limpiando los query params
        wp_safe_redirect(remove_query_arg(array('api_key', 'email', '_wpnonce')));
        exit;
    }

    $saved_api_key = booking_facil_get_api_key();
    
    // Forzar la consulta real para detectar servidor caído sin depender de cache.
    $force_check = true;
    if ($force_check) {
        delete_transient('booking_facil_api_data');
    }

    $api_data = booking_facil_check_api_status($saved_api_key, $force_check);

    $status = isset($api_data['status']) ? $api_data['status'] : 'inactive';
    $is_active = ('active' === $status || 'paused' === $status);
    $has_preapproval = !empty($api_data['mp_preapproval_id']);
    $was_active = ('inactive' === $status && !empty($api_data['owner_name']) && !empty($api_data['plan']));

    // Mostrar alerta de servidor caído antes de abrir el contenedor SaaS,
    // para evitar que el min-height: 100vh del .wp-booking-saas-container
    // genere un bloque oscuro vacío que empuje la alerta fuera de la vista.
    if ('error' === $status) {
        booking_facil_check_connection_or_abort($api_data);
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <?php
        $telemetry_preference_saved = (bool) get_option('booking_facil_telemetry_preference_saved');
        ?>

        <?php if (get_option('booking_facil_show_telemetry_opt_in')): ?>
            <div class="wp-booking-tab-content wbf-style-9e2a8ffc">
                <h2 class="wbf-style-111a5f0b"><?php esc_html_e('Ayudanos a mejorar Booking Fácil', 'bookingfacil-reservas'); ?></h2>
                <p class="wbf-style-716a31d7">
                    <?php esc_html_e('Compartir estadísticas de uso anonimas (versión del plugin, versión de WordPress y URL del sitio) nos ayuda a mejorar el soporte. No compartimos datos personales ni de tus huespedes.', 'bookingfacil-reservas'); ?>
                </p>
                <form method="post">
                    <?php wp_nonce_field('booking_facil_telemetry_opt_in', 'booking_facil_telemetry_opt_in_nonce'); ?>
                    <input type="hidden" name="booking_facil_telemetry_action" value="welcome" />
                    <label class="wbf-style-927e2468">
                        <input type="checkbox" name="booking_facil_telemetry_opted_in" value="1" <?php checked(get_option('booking_facil_telemetry_opted_in')); ?> />
                        <?php esc_html_e('Acepto compartir estadísticas de uso anonimas', 'bookingfacil-reservas'); ?>
                    </label>
                    <p>
                        <button type="submit" class="button button-primary"><?php esc_html_e('Guardar preferencia', 'bookingfacil-reservas'); ?></button>
                    </p>
                </form>
            </div>
        <?php endif; ?>

        <?php if (!$telemetry_preference_saved): ?>
            <?php booking_facil_render_telemetry_preferences(); ?>
        <?php endif; ?>

        <?php if ($is_active): ?>
            <h1 class="wp-booking-admin-title">🔑 <?php esc_html_e( 'Licencia SaaS - Booking Fácil', 'bookingfacil-reservas' ); ?></h1>
            <p><?php esc_html_e( 'Vincula este WordPress con el servidor central para habilitar la sincronización de reservas e inventarios.', 'bookingfacil-reservas' ); ?></p>

            <div class="wbf-style-d001ce64">

                <!-- CONFIGURACION API KEY -->
                <div class="wp-booking-tab-content wbf-style-03edeb20">
                    <h2 class="wbf-style-957ac5c5">
                        <?php esc_html_e( 'Configuración de Conexión', 'bookingfacil-reservas' ); ?></h2>
                    <table class="form-table wbf-style-07c308b0" role="presentation">
                        <tbody>
                            <tr>
                                <th scope="row" class="wbf-style-cf2cf50e" style="color: #f4f4f5 !important; font-weight: 600; width: 140px; vertical-align: middle;">
                                    <?php esc_html_e( 'Conexión:', 'bookingfacil-reservas' ); ?>
                                </th>
                                <td class="wbf-style-9d3ce28b">
                                    🟢 <?php esc_html_e( 'Vinculación Automatizada Activa', 'bookingfacil-reservas' ); ?>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" class="wbf-style-cf2cf50e" style="color: #f4f4f5 !important; font-weight: 600; width: 140px; vertical-align: middle;">
                                    <?php esc_html_e( 'API Key:', 'bookingfacil-reservas' ); ?>
                                </th>
                                <td class="wbf-style-70026aca">
                                    ••••••••••••••••••••••••••••••••
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <p class="wbf-style-d071bc22">
                        ℹ️ <?php esc_html_e( 'Tu clave de API se gestiona y actualiza de manera 100% automática desde el portal centralizado de Booking Fácil. Esto evita errores manuales de configuración.', 'bookingfacil-reservas' ); ?>
                    </p>

                    <!-- Tarjeta de límites del plan si está conectado -->
                    <?php if ($is_active && isset($api_data['limits'])):
                        $limits = $api_data['limits'];
                        $max_units = $limits['maxUnits'];
                        $max_rooms = $limits['maxTotalRooms'];
                        $curr_units = $limits['currentUnits'];
                        $curr_rooms = $limits['currentTotalRooms'];

                        $pct_units = $max_units ? min(100, ($curr_units / $max_units) * 100) : 0;
                        $pct_rooms = $max_rooms ? min(100, ($curr_rooms / $max_rooms) * 100) : 0;
                        $bar_color_units = ($pct_units >= 90) ? '#ef4444' : '#00b4b9';
                        $bar_color_rooms = ($pct_rooms >= 90) ? '#ef4444' : '#00b4b9';
                        ?>
                        <div class="wbf-style-94db12af">
                            <h3 class="wbf-style-c071e5be">📊 <?php esc_html_e( 'Uso de Alojamiento por tu Plan:', 'bookingfacil-reservas' ); ?></h3>

                            <!-- Tipos de Unidad -->
                            <div class="wbf-style-b0473a88">
                                <div class="wbf-style-2488e391">
                                    <span><?php esc_html_e( 'Tipos de Unidad Habitacional:', 'bookingfacil-reservas' ); ?></span>
                                    <span><?php echo esc_html($curr_units); ?> /
                                        <?php echo $max_units === null ? '∞ ' . esc_html__( 'Ilimitado', 'bookingfacil-reservas' ) : esc_html($max_units); ?></span>
                                </div>
                                <?php if ($max_units !== null): ?>
                                    <div class="wbf-style-0b517b02" style="background: #27272a !important; border: 1px solid rgba(255, 255, 255, 0.08) !important; height: 10px !important; border-radius: 6px !important; margin-top: 8px !important; overflow: hidden !important;">
                                        <div class="wp-booking-ic-8cb65d2d" style="width: <?php echo esc_attr(round($pct_units)); ?>% !important; background: <?php echo esc_attr($bar_color_units); ?> !important; height: 100% !important; border-radius: 5px !important; transition: width 0.4s ease !important;">
                                        </div>
                                    </div>
                                <?php endif; ?>
                            </div>

                            <!-- Cabañas Totales (Inventario) -->
                            <div class="wbf-style-7d2d11b9">
                                <div class="wbf-style-2488e391">
                                    <span><?php esc_html_e( 'Cabañas/Habitaciones Físicas Totales:', 'bookingfacil-reservas' ); ?></span>
                                    <span><?php echo esc_html($curr_rooms); ?> /
                                        <?php echo $max_rooms === null ? '∞ ' . esc_html__( 'Ilimitado', 'bookingfacil-reservas' ) : esc_html($max_rooms); ?></span>
                                </div>
                                <?php if ($max_rooms !== null): ?>
                                    <div class="wbf-style-0b517b02" style="background: #27272a !important; border: 1px solid rgba(255, 255, 255, 0.08) !important; height: 10px !important; border-radius: 6px !important; margin-top: 8px !important; overflow: hidden !important;">
                                        <div class="wp-booking-ic-6bcd080c" style="width: <?php echo esc_attr(round($pct_rooms)); ?>% !important; background: <?php echo esc_attr($bar_color_rooms); ?> !important; height: 100% !important; border-radius: 5px !important; transition: width 0.4s ease !important;">
                                        </div>
                                    </div>
                                <?php endif; ?>
                            </div>
                            <?php if (($max_units !== null && $curr_units >= $max_units) || ($max_rooms !== null && $curr_rooms >= $max_rooms)): ?>
                                <div class="wbf-style-e2b2512a">
                                    ⚠️ <?php esc_html_e( 'Has alcanzado el límite de alojamiento de tu plan. Para seguir registrando cabañas o habitaciones, por favor mejora tu plan.', 'bookingfacil-reservas' ); ?>
                                </div>
                            <?php endif; ?>
                        </div>
                    <?php endif; ?>
                </div>

                <!-- DETALLES DE SUSCRIPCION / ADQUISICION -->
                <div class="card wbf-style-ef24ec96">
                    <h2 class="wbf-style-fc354309"><?php esc_html_e( 'Estado de Licencia', 'bookingfacil-reservas' ); ?></h2>

                    <table class="wp-list-table widefat fixed striped wbf-style-74c3e182">
                        <tbody>
                            <tr>
                                <td class="wbf-style-74dbfd69">
                                    <?php esc_html_e( 'Estado:', 'bookingfacil-reservas' ); ?></td>
                                <td class="wbf-style-394c1bc1">
                                    <?php
                                    switch ($status) {
                                        case 'active':
                                            echo wp_kses_post( '<span class="wbf-style-e4c1925a">🟢 ' . esc_html__( 'ONLINE', 'bookingfacil-reservas' ) . '</span>' );
                                            break;
                                        case 'paused':
                                            echo wp_kses_post( '<span class="wbf-style-83442338">🟡 ' . esc_html__( 'CATÁLOGO (Sólo WhatsApp)', 'bookingfacil-reservas' ) . '</span>' );
                                            break;
                                        case 'invalid':
                                            echo wp_kses_post( '<span class="wbf-style-1ed960e2">🔴 ' . esc_html__( 'INVÁLIDO / EXPIRADO', 'bookingfacil-reservas' ) . '</span>' );
                                            break;
                                        case 'error':
                                            echo wp_kses_post( '<span class="wbf-style-1ed960e2">🔴 ' . esc_html__( 'ERROR CONEXIÓN', 'bookingfacil-reservas' ) . '</span>' );
                                            break;
                                        default:
                                            echo wp_kses_post( '<span class="wbf-style-4835eb01">⚪ ' . esc_html__( 'NO CONFIGURADO', 'bookingfacil-reservas' ) . '</span>' );
                                            break;
                                    }
                                    ?>
                                </td>
                            </tr>
                            <?php if (!empty($api_data['owner_name'])): ?>
                                <tr>
                                    <td class="wbf-style-482f9b27"><?php esc_html_e( 'Titular:', 'bookingfacil-reservas' ); ?>
                                    </td>
                                    <td class="wbf-style-394c1bc1">
                                        <?php echo esc_html($api_data['owner_name']); ?>
                                    </td>
                                </tr>
                            <?php endif; ?>
                            <?php if (!empty($api_data['plan'])): ?>
                                <tr>
                                    <td class="wbf-style-482f9b27"><?php esc_html_e( 'Plan actual:', 'bookingfacil-reservas' ); ?>
                                    </td>
                                    <td class="wbf-style-394c1bc1"><strong><?php printf( esc_html__( 'Plan %s', 'bookingfacil-reservas' ), esc_html( $api_data['plan'] ) ); ?></strong></td>
                                </tr>
                            <?php endif; ?>
                            <?php if (!empty($api_data['expires_at'])):
                                $expires_at = $api_data['expires_at'];
                                $formatted_date = '';
                                $date_obj = DateTime::createFromFormat('Y-m-d', $expires_at);
                                if ($date_obj) {
                                    $formatted_date = $date_obj->format('d/m/Y');
                                } else {
                                    try {
                                        $date_obj = new DateTime($expires_at);
                                        $formatted_date = $date_obj->format('d/m/Y');
                                    } catch (Exception $e) {
                                        $formatted_date = esc_html($expires_at);
                                    }
                                }
                            ?>
                                <tr>
                                    <td class="wbf-style-482f9b27"><?php esc_html_e( 'Vencimiento:', 'bookingfacil-reservas' ); ?>
                                    </td>
                                    <td class="wbf-style-394c1bc1">
                                        <?php echo esc_html($formatted_date); ?>
                                    </td>
                                </tr>
                            <?php endif; ?>
                        </tbody>
                    </table>

                    <div class="wbf-style-194b571d">
                        <a href="<?php echo esc_url(add_query_arg('force_check', '1')); ?>" class="button wp-booking-dash-sync-btn">>
                            🔄 <?php esc_html_e( 'Actualizar Estado / Sincronizar', 'bookingfacil-reservas' ); ?>
                        </a>
                    </div>

                    <?php if ($status === 'active' && $has_preapproval): ?>
                    <!-- Gestión de Suscripción: Cancelar -->
                    <div id="wp-booking-subscription-management" class="wbf-style-e8cc43c3">
                        <h3 class="wbf-style-fe09a015">⚙️ <?php esc_html_e( 'Cancelar Suscripción', 'bookingfacil-reservas' ); ?></h3>
                        <p class="wbf-style-1fef451b">
                            <?php esc_html_e( 'Puedes cancelar tu suscripción en cualquier momento. No se realizarán más cobros recurrentes. Tu servicio seguirá activo hasta la fecha de vencimiento ya pagada. Para reactivar, deberás seleccionar un plan nuevamente.', 'bookingfacil-reservas' ); ?>
                        </p>
                        <button type="button" id="wp-booking-cancel-subscription-btn" class="button wbf-style-c4c9b0b4">
                            ❌ <?php esc_html_e( 'Cancelar Suscripción', 'bookingfacil-reservas' ); ?>
                        </button>
                        <div id="wp-booking-subscription-feedback" class="wbf-style-ea1aa16b"></div>
                    </div>
                    <?php elseif ($status === 'active' && !$has_preapproval): ?>
                    <!-- Suscripción activa por cupón/promoción: no hay preapproval para cancelar -->
                    <div id="wp-booking-subscription-management" class="wbf-style-e8cc43c3">
                        <h3 class="wbf-style-fe09a015">🎁 <?php esc_html_e( 'Suscripción de Prueba Activa', 'bookingfacil-reservas' ); ?></h3>
                        <p class="wbf-style-1fef451b">
                            <?php esc_html_e( 'Tu suscripción está activa por un período de prueba o código promocional. No hay cobros recurrentes de Mercado Pago configurados, por lo que no es necesario cancelar. Cuando finalice el período gratuito podrás contratar un plan de pago.', 'bookingfacil-reservas' ); ?>
                        </p>
                    </div>
                    <?php endif; ?>
                </div>

            </div> <!-- Cierre del grid de 2 columnas -->

            <!-- SECCION DE CAMBIO DE PLAN DESDE WORDPRESS -->
            <div class="wp-booking-tab-content wbf-style-6d998559" id="wp-booking-saas-change-plan-card">
                <div class="wbf-style-22115ae2">
                    <h2 class="wbf-style-12898f6c">
                        🔄 <?php esc_html_e( 'Cambiar o Mejorar tu Plan de Suscripción', 'bookingfacil-reservas' ); ?>
                    </h2>
                    <div class="wp-booking-saas-billing-cycle wbf-style-9b73b8dd">
                        <label class="wp-booking-saas-billing-cycle-label checked wbf-style-2b8fafe3" id="label-change-billing-monthly">
                            <input type="radio" name="saas_change_billing_cycle" value="monthly" checked class="wbf-style-224b51a7" />
                            <?php esc_html_e( 'Mensual', 'bookingfacil-reservas' ); ?>
                        </label>
                        <label class="wp-booking-saas-billing-cycle-label wbf-style-3015a0de" id="label-change-billing-annual">
                            <input type="radio" name="saas_change_billing_cycle" value="annual" class="wbf-style-224b51a7" />
                            <?php esc_html_e( 'Anual', 'bookingfacil-reservas' ); ?>
                        </label>
                    </div>
                </div>
                <p class="wbf-style-ad9c9e33">
                    <?php esc_html_e( 'Selecciona uno de los planes disponibles para realizar un upgrade o downgrade directamente. Recuerda que no es posible utilizar cupones promocionales para cambios de plan.', 'bookingfacil-reservas' ); ?>
                </p>

                <!-- Contenedor dinámico de planes cargado por JS -->
                <div class="wp-booking-saas-plans-list wbf-style-ffbeea3c" id="wp-booking-saas-change-plan-plans-container">
                    <div class="wbf-style-2ee6304a">
                        <div class="wp-booking-admin-spinner wbf-style-6769114e"></div>
                        <p><?php esc_html_e( 'Cargando planes disponibles...', 'bookingfacil-reservas' ); ?></p>
                    </div>
                </div>

                <!-- Formulario/Controles del cambio de plan -->
                <div id="wp-booking-saas-change-plan-controls" class="wbf-style-3955cf7a">
                    <div id="wp-booking-saas-change-plan-feedback" class="wbf-style-3bc00dc6"></div>

                    <button type="button" id="wp-booking-saas-confirm-change-plan-btn" class="wp-booking-saas-btn-primary wbf-style-dde204ed">
                        <?php esc_html_e( 'Activar suscripción', 'bookingfacil-reservas' ); ?>
                    </button>
                </div>
            </div>
        <?php else: ?>
            <?php if ($was_active): ?>
                <!-- AVISO DE REACTIVACION PARA SUSCRIPCIONES VENCIDAS -->
                <div class="wp-booking-saas-reactivate-notice">
                    <div class="wp-booking-saas-reactivate-notice__icon">🔄</div>
                    <h2><?php esc_html_e( 'Reactiva tu suscripcion de Booking Facil', 'bookingfacil-reservas' ); ?></h2>
                    <p><?php esc_html_e( 'Tu suscripcion a Booking Facil ha finalizado. No te preocupes: tus configuraciones, propiedades y reservas siguen guardadas. Reactiva tu suscripcion para volver a recibir reservas online y seguir usando el sistema.', 'bookingfacil-reservas' ); ?></p>
                    <div class="wp-booking-saas-reactivate-notice__details">
                        <span>👤 <?php echo esc_html($api_data['owner_name']); ?></span>
                        <span>📋 <?php printf(esc_html__('Plan anterior: %s', 'bookingfacil-reservas'), esc_html($api_data['plan'])); ?></span>
                        <?php if (!empty($api_data['expires_at'])):
                            $reactivate_date = DateTime::createFromFormat('Y-m-d', $api_data['expires_at']);
                            $reactivate_date = $reactivate_date ? $reactivate_date->format('d/m/Y') : esc_html($api_data['expires_at']);
                        ?>
                            <span>📅 <?php printf(esc_html__('Vencio el: %s', 'bookingfacil-reservas'), esc_html($reactivate_date)); ?></span>
                        <?php endif; ?>
                        <?php if (!empty($api_data['promocode_id'])): ?>
                            <span>🎁 <?php esc_html_e( 'Inicio con codigo promocional', 'bookingfacil-reservas' ); ?></span>
                        <?php elseif (!empty($api_data['mp_preapproval_id'])): ?>
                            <span>💳 <?php esc_html_e( 'Pago recurrente con Mercado Pago', 'bookingfacil-reservas' ); ?></span>
                        <?php else: ?>
                            <span>🔑 <?php esc_html_e( 'Licencia activa anteriormente', 'bookingfacil-reservas' ); ?></span>
                        <?php endif; ?>
                    </div>
                    <a href="#wp-booking-saas-activation-screen" class="button">
                        <?php esc_html_e( 'Ver planes y reactivar', 'bookingfacil-reservas' ); ?> →
                    </a>
                </div>
            <?php endif; ?>

            <!-- CONTENEDOR DARK PREMIUM DE SUSCRIPCIÓN/ACTIVACIÓN -->
            <div class="wp-booking-saas-container" id="wp-booking-saas-activation-screen">
                <div class="wp-booking-saas-hero">
                    <h1>🏆 <?php echo $was_active ? esc_html__( 'Reactiva tu Licencia de Booking Facil', 'bookingfacil-reservas' ) : esc_html__( 'Activa tu Licencia de Booking Facil', 'bookingfacil-reservas' ); ?></h1>
                    <p><?php echo $was_active ? esc_html__( 'Selecciona un plan y completa tus datos para reactivar tu cuenta. Todo sigue guardado y podras retomar donde lo dejaste.', 'bookingfacil-reservas' ) : esc_html__( 'Gestiona tus cabanas, hostel / hotel, apartamentos, casas, etc., tarifas, pagos y reservas desde tu propio sitio web.', 'bookingfacil-reservas' ); ?></p>
                    <?php
                    $has_existing_license = !empty(get_option('booking_facil_api_key'));
                    $reset_nonce = wp_create_nonce('booking_facil_reset_license');
                    ?>
                    <?php if ($has_existing_license) : ?>
                    <div class="wp-booking-saas-reset-license wp-booking-ic-b0e8f160">
                        <button type="button" id="wp-booking-saas-reset-license-btn" class="button button-secondary" data-nonce="<?php echo esc_attr($reset_nonce); ?>">
                            <?php esc_html_e('Reiniciar licencia', 'bookingfacil-reservas'); ?>
                        </button>
                        <div id="wp-booking-saas-reset-feedback" class="wp-booking-saas-feedback wp-booking-ic-f2892a2e"></div>
                    </div>
                    <?php endif; ?>
                </div>

                <div class="wp-booking-saas-notice-box">
                    <div class="wbf-style-36921c03"> 💡</div>
                    <div>
                        <h3><?php esc_html_e( 'Pago mensual o anual', 'bookingfacil-reservas' ); ?></h3>
                        <p>
                            <?php esc_html_e( 'Booking Fácil te permite pausar el pago en los momentos que tu establecimiento no está funcionando.', 'bookingfacil-reservas' ); ?>
                        </p>
                    </div>
                </div>

                <div class="wp-booking-saas-grid">
                    <!-- COLUMNA 1: SELECCION DE PLANES -->
                    <div>
                        <div class="wp-booking-saas-section-header wbf-style-9e7bfd7b">
                            <h2 class="wp-booking-saas-section-title wbf-style-e2b74ba6"><?php esc_html_e( '1. Selecciona tu plan de suscripción', 'bookingfacil-reservas' ); ?></h2>
                            <div class="wp-booking-saas-billing-cycle wbf-style-9b73b8dd">
                                <label class="wp-booking-saas-billing-cycle-label checked wbf-style-2b8fafe3" id="label-billing-monthly">
                                    <input type="radio" name="saas_billing_cycle" value="monthly" checked class="wbf-style-224b51a7" />
                                    <?php esc_html_e( 'Mensual', 'bookingfacil-reservas' ); ?>
                                </label>
                                <label class="wp-booking-saas-billing-cycle-label wbf-style-3015a0de" id="label-billing-annual">
                                    <input type="radio" name="saas_billing_cycle" value="annual" class="wbf-style-224b51a7" />
                                    <?php esc_html_e( 'Anual', 'bookingfacil-reservas' ); ?>
                                </label>
                            </div>
                        </div>
                        <div class="wp-booking-saas-plans-list" id="wp-booking-saas-plans-container">
                            <div class="wbf-style-b3aa6048">
                                <div class="wp-booking-admin-spinner wbf-style-0ec3f70d"></div>
                                <p><?php esc_html_e( 'Cargando planes actualizados...', 'bookingfacil-reservas' ); ?></p>
                            </div>
                        </div>
                    </div>

                    <!-- COLUMNA 2: FORMULARIO -->
                    <div>
                        <h2 class="wp-booking-saas-section-title"><?php esc_html_e( '2. Datos del Propietario', 'bookingfacil-reservas' ); ?></h2>
                        <div class="wp-booking-saas-form-card">
                            <form id="wp-booking-saas-subscribe-form">
                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Nombre Completo *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-saas-owner-name" required placeholder="<?php esc_attr_e( 'Ej. Juan Pérez', 'bookingfacil-reservas' ); ?>" />
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Correo Electrónico *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="email" id="wp-booking-saas-owner-email" required
                                        placeholder="<?php esc_attr_e( 'Ej. juan@gmail.com', 'bookingfacil-reservas' ); ?>"
                                        value="<?php echo esc_attr(booking_facil_get_email()); ?>"
                                        readonly
                                        class="wp-booking-readonly-input" />
                                    <p class="wbf-style-d9c9a75b">
                                        <?php esc_html_e( 'El correo de la licencia, es el que tienes actualmente por defecto en este wordpress.', 'bookingfacil-reservas' ); ?>
                                    </p>
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Correo de tu Cuenta Mercado Pago (para efectuar el cobro)', 'bookingfacil-reservas' ); ?></label>
                                    <input type="email" id="wp-booking-saas-mp-payer-email"
                                        placeholder="<?php esc_attr_e( 'Ej. tu-cuenta-mercadopago@gmail.com', 'bookingfacil-reservas' ); ?>" />
                                    <p class="wbf-style-d9c9a75b">
                                        <strong><?php esc_html_e( 'Importante:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Mercado Pago exige que este mail coincida con la cuenta de Mercado Pago con la que vas a pagar. Si usás el mismo mail que la licencia, dejalo en blanco.', 'bookingfacil-reservas' ); ?>
                                    </p>
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Teléfono de contacto', 'bookingfacil-reservas' ); ?></label>
                                    <input type="tel" id="wp-booking-saas-owner-phone"
                                        placeholder="<?php esc_attr_e( 'Ej. +54 9 11 1234-5678', 'bookingfacil-reservas' ); ?>" />
                                    <p class="wbf-style-d9c9a75b">
                                        <?php esc_html_e( 'Opcional. Nos ayuda a contactarte por WhatsApp si hay algún problema con tu facturación o suscripción.', 'bookingfacil-reservas' ); ?>
                                    </p>
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Nombre de tu Complejo / Propiedad *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-saas-property-name" required
                                        placeholder="<?php esc_attr_e( 'Ej. Cabañas del Sol', 'bookingfacil-reservas' ); ?>" />
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'URL del Sitio WordPress *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="url" id="wp-booking-saas-wp-url" required placeholder="<?php esc_attr_e( 'Ej. misitiowordpress.com', 'bookingfacil-reservas' ); ?>"
                                        value="<?php echo esc_url(get_site_url()); ?>" />
                                </div>

                                <!-- Datos de facturación para ARCA/AFIP -->
                                <div class="wp-booking-saas-form-group">
                                    <label>
                                        <input type="checkbox" id="wp-booking-saas-business-invoice" />
                                        <?php esc_html_e( 'Necesito factura con CUIT / a nombre de una empresa', 'bookingfacil-reservas' ); ?>
                                    </label>
                                    <p class="wbf-style-d9c9a75b">
                                        <?php esc_html_e( 'Si no tildás, se emitirá factura a Consumidor Final con tu DNI.', 'bookingfacil-reservas' ); ?>
                                    </p>
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Apellido y Nombre / Razón Social para facturar *', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-saas-billing-name" required
                                        placeholder="<?php esc_attr_e( 'Ej. Juan Pérez o Pérez S.A.', 'bookingfacil-reservas' ); ?>" />
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Condición frente al IVA *', 'bookingfacil-reservas' ); ?></label>
                                    <select id="wp-booking-saas-tax-condition" required>
                                        <option value="consumidor_final" selected><?php esc_html_e( 'Consumidor Final', 'bookingfacil-reservas' ); ?></option>
                                        <option value="responsable_inscripto"><?php esc_html_e( 'Responsable Inscripto', 'bookingfacil-reservas' ); ?></option>
                                        <option value="monotributo"><?php esc_html_e( 'Monotributo', 'bookingfacil-reservas' ); ?></option>
                                        <option value="exento"><?php esc_html_e( 'Exento', 'bookingfacil-reservas' ); ?></option>
                                        <option value="no_responsable"><?php esc_html_e( 'No Responsable', 'bookingfacil-reservas' ); ?></option>
                                        <option value="sujeto_no_alcanzado"><?php esc_html_e( 'Sujeto no Alcanzado', 'bookingfacil-reservas' ); ?></option>
                                    </select>
                                </div>

                                <div class="wp-booking-saas-form-row">
                                    <div class="wp-booking-saas-form-group wp-booking-ic-97445a8d">
                                        <label><?php esc_html_e( 'Tipo de documento *', 'bookingfacil-reservas' ); ?></label>
                                        <select id="wp-booking-saas-document-type" required>
                                            <option value="DNI" selected><?php esc_html_e( 'DNI', 'bookingfacil-reservas' ); ?></option>
                                            <option value="CUIT"><?php esc_html_e( 'CUIT', 'bookingfacil-reservas' ); ?></option>
                                            <option value="CUIL"><?php esc_html_e( 'CUIL', 'bookingfacil-reservas' ); ?></option>
                                        </select>
                                    </div>
                                    <div class="wp-booking-saas-form-group wp-booking-ic-4b3de78f">
                                        <label><?php esc_html_e( 'Número de documento *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-saas-document-number" required
                                            placeholder="<?php esc_attr_e( 'Ej. 30123456', 'bookingfacil-reservas' ); ?>" />
                                    </div>
                                </div>

                                <div class="wp-booking-saas-form-row">
                                    <div class="wp-booking-saas-form-group wp-booking-ic-97445a8d">
                                        <label><?php esc_html_e( 'Provincia *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-saas-billing-province" required
                                            placeholder="<?php esc_attr_e( 'Ej. Córdoba', 'bookingfacil-reservas' ); ?>" />
                                    </div>
                                    <div class="wp-booking-saas-form-group wp-booking-ic-97445a8d">
                                        <label><?php esc_html_e( 'Localidad *', 'bookingfacil-reservas' ); ?></label>
                                        <input type="text" id="wp-booking-saas-billing-city" required
                                            placeholder="<?php esc_attr_e( 'Ej. Villa Carlos Paz', 'bookingfacil-reservas' ); ?>" />
                                    </div>
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( 'Dirección fiscal (opcional)', 'bookingfacil-reservas' ); ?></label>
                                    <input type="text" id="wp-booking-saas-billing-address"
                                        placeholder="<?php esc_attr_e( 'Ej. Calle Falsa 123', 'bookingfacil-reservas' ); ?>" />
                                </div>

                                <div class="wp-booking-saas-form-group">
                                    <label><?php esc_html_e( '¿Tienes un cupón promocional?', 'bookingfacil-reservas' ); ?></label>
                                    <div class="wp-booking-saas-promo-row">
                                        <input type="text" id="wp-booking-saas-promocode" placeholder="<?php esc_attr_e( 'Ej. BIENVENIDO30', 'bookingfacil-reservas' ); ?>" class="wbf-style-90fefe9a" />
                                        <button type="button" id="wp-booking-saas-apply-promo-btn"
                                            class="wp-booking-saas-btn-secondary"><?php esc_html_e( 'Aplicar', 'bookingfacil-reservas' ); ?></button>
                                    </div>
                                    <div id="wp-booking-saas-promo-feedback"></div>
                                </div>

                                <div id="wp-booking-saas-subscribe-feedback"></div>

                                <button type="submit" id="wp-booking-saas-submit-btn" class="wp-booking-saas-btn-primary">
                                    <?php esc_html_e( 'Activar suscripción', 'bookingfacil-reservas' ); ?>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Activación completamente automatizada desde el portal -->
            </div>
        <?php endif; ?>

        <?php if ($telemetry_preference_saved): ?>
            <br /> <?php booking_facil_render_telemetry_preferences(); ?>
        <?php endif; ?>

        <?php booking_facil_render_legal_section(); ?>

    </div>
    <?php
}
