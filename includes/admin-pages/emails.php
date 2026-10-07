<?php
/**
 * Emails and Notifications Admin Page Renderer
 *
 * @package bookingfacil-reservas
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

function booking_facil_render_emails_page()
{
    if (!current_user_can('manage_options')) {
        return;
    }

    if (!booking_facil_check_connection_or_abort()) {
        return;
    }

    $saved_contact_email = booking_facil_get_contact_email();
    $show_branding = get_option('booking_facil_show_branding', 'yes');
    $property_image = get_option('booking_facil_property_image', '');
    $property_name = get_option('booking_facil_property_name', get_bloginfo('name'));

    // Procesar guardado de emails de contacto o logotipo
    $notice = '';
    if (isset($_POST['booking_facil_save_emails']) && check_admin_referer('booking_facil_emails_action', 'booking_facil_emails_nonce')) {
        $raw_email = isset($_POST['booking_facil_contact_email']) ? sanitize_textarea_field(wp_unslash($_POST['booking_facil_contact_email'])) : '';
        booking_facil_set_contact_email($raw_email);
        $saved_contact_email = booking_facil_get_contact_email();

        // Si se subió/cambió el logo
        if (isset($_POST['booking_facil_property_image'])) {
            $new_logo = esc_url_raw(wp_unslash($_POST['booking_facil_property_image']));
            update_option('booking_facil_property_image', $new_logo);
            $property_image = $new_logo;

            // Sincronizar imagen con el backend si hay API Key
            $api_key = booking_facil_get_api_key();
            $email = booking_facil_get_email();
            if (!empty($api_key) && !empty($email)) {
                $sync_payload = array(
                    'api_key' => $api_key,
                    'email'   => $email,
                    'image'   => !empty($new_logo) ? $new_logo : null,
                );
                wp_remote_post(booking_facil_get_api_url() . '/properties/1', array(
                    'headers' => array('Content-Type' => 'application/json'),
                    'body'    => wp_json_encode($sync_payload),
                    'timeout' => 15,
                ));
            }
        }

        $notice = '<div class="notice notice-success is-dismissible wbf-own-notice" style="margin-top:15px; background: rgba(16, 185, 129, 0.12) !important; border: 1px solid rgba(16, 185, 129, 0.3) !important; border-left: 4px solid #10b981 !important; border-radius: 8px !important;"><p style="color: #34d399 !important; font-weight: 600 !important; font-size: 14px !important; margin: 0.5em 0 !important;">✅ ' . esc_html__('Configuración guardada correctamente.', 'bookingfacil-reservas') . '</p></div>';
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">📬 <?php esc_html_e( 'Notificaciones y Correos', 'bookingfacil-reservas' ); ?></h1>
        <p style="color:#a1a1aa !important; font-size:14px; margin-bottom:20px;">
            <?php esc_html_e( 'Gestioná las comunicaciones automáticas de tu establecimiento con tus huéspedes y tu equipo de recepción. Todo se procesa de forma segura a través de nuestra infraestructura.', 'bookingfacil-reservas' ); ?>
        </p>

        <?php echo $notice; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>

        <!-- Alerta Destacada: Importancia del Email del Cliente -->
        <div style="background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 8px; padding: 16px 20px; margin-bottom: 24px; display: flex; align-items: flex-start; gap: 14px;">
            <span style="font-size: 24px; line-height: 1;">⚠️</span>
            <div>
                <strong style="color: #fbbf24 !important; font-size: 14.5px; display: block; margin-bottom: 4px;">
                    <?php esc_html_e( 'Recordatorio Importante: El correo del huésped es indispensable para los envíos', 'bookingfacil-reservas' ); ?>
                </strong>
                <p style="margin: 0; color: #fef3c7 !important; font-size: 13.5px; line-height: 1.5;">
                    <?php esc_html_e( 'Si una reserva (sea web o manual) no tiene cargado el correo electrónico del cliente, el sistema NO podrá realizar ningún envío al pasajero (ni confirmación de estadía, ni aviso de cancelación, ni el recordatorio 48 hs antes). Al tomar reservas manuales en recepción, siempre solicitá el email si deseás que el pasajero reciba estos comprobantes.', 'bookingfacil-reservas' ); ?>
                </p>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
            
            <!-- Columna Izquierda: Configuración, Logo y Prueba -->
            <div>
                <!-- Bloque 1: Logotipo de la Empresa para Correos -->
                <div class="wp-booking-tab-content" style="background:#18181b !important; border:1px solid rgba(255,255,255,0.08) !important; border-radius:10px; padding:22px; margin-bottom:24px;">
                    <h2 style="margin:0 0 8px 0; font-size:17px; font-weight:700; color:#ffffff !important; display:flex; align-items:center; gap:8px;">
                        <span>🖼️</span> <?php esc_html_e( 'Logotipo de la Empresa (Encabezado de Correos)', 'bookingfacil-reservas' ); ?>
                    </h2>
                    <p style="color:#a1a1aa !important; font-size:13px; margin:0 0 16px 0;">
                        <?php esc_html_e( 'Este logo encabezará los correos que reciben tus huéspedes (confirmaciones, vouchers y recordatorios). Podés subirlo o cambiarlo desde tu biblioteca multimedia de WordPress.', 'bookingfacil-reservas' ); ?>
                    </p>

                    <form method="post" action="">
                        <?php wp_nonce_field('booking_facil_emails_action', 'booking_facil_emails_nonce'); ?>
                        
                        <div style="display:flex; align-items:center; gap:20px; margin-bottom:16px;">
                            <!-- Previsualización del Logo -->
                            <div id="wbf-logo-preview-box" style="width:140px; height:80px; background:rgba(255,255,255,0.05); border:1px dashed rgba(255,255,255,0.2); border-radius:8px; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                                <?php if (!empty($property_image)) : ?>
                                    <img id="wbf-logo-preview-img" src="<?php echo esc_url($property_image); ?>" alt="<?php echo esc_attr($property_name); ?>" style="max-width:100%; max-height:100%; object-fit:contain;" />
                                <?php else : ?>
                                    <span id="wbf-logo-preview-placeholder" style="color:#71717a; font-size:11px; text-align:center; padding:8px;">Sin logo cargado</span>
                                    <img id="wbf-logo-preview-img" src="" style="display:none; max-width:100%; max-height:100%; object-fit:contain;" />
                                <?php endif; ?>
                            </div>

                            <!-- Botones de Acción Multimedia -->
                            <div>
                                <input type="hidden" name="booking_facil_property_image" id="booking_facil_property_image" value="<?php echo esc_attr($property_image); ?>" />
                                <input type="hidden" name="booking_facil_contact_email" value="<?php echo esc_attr($saved_contact_email); ?>" />
                                
                                <button type="button" id="wbf-btn-select-logo" class="button button-secondary" style="font-weight:600; margin-bottom:8px; display:inline-flex; align-items:center; gap:6px;">
                                    <span>📁</span> <?php esc_html_e( 'Seleccionar o Subir Logotipo', 'bookingfacil-reservas' ); ?>
                                </button>
                                <br />
                                <?php if (!empty($property_image)) : ?>
                                    <button type="button" id="wbf-btn-remove-logo" class="button button-link-delete" style="font-size:12px; color:#ef4444; text-decoration:none;">
                                        <?php esc_html_e( 'Eliminar logotipo', 'bookingfacil-reservas' ); ?>
                                    </button>
                                <?php endif; ?>
                            </div>
                        </div>

                        <button type="submit" name="booking_facil_save_emails" class="button button-primary" style="font-weight:600;">
                            💾 <?php esc_html_e( 'Guardar Logotipo', 'bookingfacil-reservas' ); ?>
                        </button>
                    </form>
                </div>

                <!-- Bloque 2: Casillas de Recepción del Complejo -->
                <div class="wp-booking-tab-content" style="background:#18181b !important; border:1px solid rgba(255,255,255,0.08) !important; border-radius:10px; padding:22px; margin-bottom:24px;">
                    <h2 style="margin:0 0 8px 0; font-size:17px; font-weight:700; color:#ffffff !important; display:flex; align-items:center; gap:8px;">
                        <span>🔔</span> <?php esc_html_e( 'Recepción de Avisos del Complejo', 'bookingfacil-reservas' ); ?>
                    </h2>
                    <p style="color:#a1a1aa !important; font-size:13px; margin:0 0 16px 0;">
                        <?php esc_html_e( 'Direcciones de correo donde la administración y recepción recibirán alertas inmediatas de cada nueva reserva o cancelación.', 'bookingfacil-reservas' ); ?>
                    </p>

                    <form method="post" action="">
                        <?php wp_nonce_field('booking_facil_emails_action', 'booking_facil_emails_nonce'); ?>
                        <div style="margin-bottom:16px;">
                            <label for="booking_facil_contact_email" style="display:block; font-weight:600; font-size:13.5px; margin-bottom:6px; color:#e4e4e7 !important;">
                                <?php esc_html_e( 'Correos Electrónicos Oficiales', 'bookingfacil-reservas' ); ?>
                            </label>
                            <textarea name="booking_facil_contact_email" id="booking_facil_contact_email" rows="3" class="large-text" style="width:100%; border-radius:6px; font-size:14px; padding:10px; background:#27272a; color:#fff; border:1px solid rgba(255,255,255,0.12);" placeholder="reservas@tudominio.com, recepcion@tudominio.com"><?php echo esc_textarea($saved_contact_email); ?></textarea>
                            <p class="description" style="margin-top:6px; font-size:12px; color:#a1a1aa !important;">
                                <?php esc_html_e( 'Podés ingresar múltiples direcciones separadas por comas. Cuando un huésped responda al email de confirmación, te responderá directamente a estas casillas.', 'bookingfacil-reservas' ); ?>
                            </p>
                        </div>
                        <button type="submit" name="booking_facil_save_emails" class="button button-primary" style="font-weight:600;">
                            💾 <?php esc_html_e( 'Guardar Correos de Contacto', 'bookingfacil-reservas' ); ?>
                        </button>
                    </form>
                </div>

                <!-- Bloque 3: Test de Envío en Tiempo Real -->
                <div class="wp-booking-tab-content" style="background:#18181b !important; border:1px solid rgba(255,255,255,0.08) !important; border-radius:10px; padding:22px;">
                    <h2 style="margin:0 0 8px 0; font-size:17px; font-weight:700; color:#ffffff !important; display:flex; align-items:center; gap:8px;">
                        <span>🧪</span> <?php esc_html_e( 'Prueba de Envío en Tiempo Real', 'bookingfacil-reservas' ); ?>
                    </h2>
                    <p style="color:#a1a1aa !important; font-size:13px; margin:0 0 16px 0;">
                        <?php esc_html_e( 'Enviá un correo de demostración a tu casilla para comprobar la recepción y ver cómo recibirán los correos tus pasajeros.', 'bookingfacil-reservas' ); ?>
                    </p>

                    <div id="wbf-test-email-feedback" style="display:none; margin-bottom:16px; padding:12px 14px; border-radius:6px; font-size:13.5px;"></div>

                    <div style="margin-bottom:14px;">
                        <label for="wbf_test_email_type" style="display:block; font-size:13px; font-weight:600; color:#e4e4e7; margin-bottom:6px;">
                            <?php esc_html_e( 'Elegí el tipo de correo a previsualizar:', 'bookingfacil-reservas' ); ?>
                        </label>
                        <select id="wbf_test_email_type" name="wbf_test_email_type" class="wbf-admin-select-input" style="width:100%; border-radius:6px; padding:8px 12px; font-size:13.5px; background:#27272a; color:#fff; border:1px solid rgba(255,255,255,0.12); cursor:pointer;">
                            <option value="guest_confirmation"><?php esc_html_e( '✉️ Confirmación de Reserva al Huésped (Voucher con código, fechas y montos)', 'bookingfacil-reservas' ); ?></option>
                            <option value="owner_new_booking"><?php esc_html_e( '🔔 Aviso de Nueva Reserva al Complejo (Alerta para recepción con datos y WhatsApp)', 'bookingfacil-reservas' ); ?></option>
                            <option value="pre_arrival"><?php esc_html_e( '⏰ Recordatorio de Pre-Llegada (48 hs antes con instrucciones de check-in)', 'bookingfacil-reservas' ); ?></option>
                            <option value="guest_cancellation"><?php esc_html_e( '🚫 Aviso de Cancelación al Huésped (Notificación formal y cortés)', 'bookingfacil-reservas' ); ?></option>
                            <option value="general_test"><?php esc_html_e( '🧪 Prueba Simple de Conectividad (Verificación técnica de entrega)', 'bookingfacil-reservas' ); ?></option>
                        </select>
                    </div>

                    <div style="display:flex; gap:10px; align-items:center;">
                        <input type="email" id="wbf_test_email_input" value="<?php echo esc_attr(explode(',', $saved_contact_email)[0]); ?>" placeholder="tu-email@dominio.com" style="flex:1; border-radius:6px; padding:8px 12px; font-size:14px; background:#27272a; color:#fff; border:1px solid rgba(255,255,255,0.12);" />
                        <button type="button" id="wbf_btn_send_test_email" class="button button-secondary" style="height:38px; line-height:36px; padding:0 18px; font-weight:600; display:flex; align-items:center; gap:6px;">
                            <span>🚀</span> <?php esc_html_e( 'Enviar Demostración', 'bookingfacil-reservas' ); ?>
                        </button>
                    </div>
                    <p class="description" style="margin-top:8px; font-size:12px; color:#a1a1aa !important;">
                        <?php esc_html_e( 'La demostración llegará con el logotipo, nombre de tu complejo, datos de contacto e instrucciones activas.', 'bookingfacil-reservas' ); ?>
                    </p>
                </div>
            </div>

            <!-- Columna Derecha: Explicación amigable + Eventos activos -->
            <div>
                <!-- Bloque 4: ¿Cómo funciona? (Explicación sin tecnicismos) -->
                <div class="wp-booking-tab-content" style="background:rgba(0, 180, 185, 0.06) !important; border:1px solid rgba(0, 180, 185, 0.25) !important; border-radius:10px; padding:22px; margin-bottom:24px;">
                    <h2 style="margin:0 0 12px 0; font-size:16px; font-weight:700; color:#22d3ee !important; display:flex; align-items:center; gap:8px;">
                        <span>💡</span> <?php esc_html_e( '¿Cómo funciona el sistema de correos?', 'bookingfacil-reservas' ); ?>
                    </h2>
                    <ul style="margin:0; padding-left:18px; color:#e4e4e7 !important; font-size:13.5px; line-height:1.7;">
                        <li style="margin-bottom:10px;">
                            <strong style="color:#ffffff !important;"><?php esc_html_e( 'Entrega garantizada sin configurar SMTP:', 'bookingfacil-reservas' ); ?></strong>
                            <?php esc_html_e( 'Los correos no salen desde tu servidor de hosting web, sino desde la infraestructura dedicada de Booking Fácil. Esto evita que los correos caigan en la carpeta de SPAM o no se entreguen.', 'bookingfacil-reservas' ); ?>
                        </li>
                        <li style="margin-bottom:10px;">
                            <strong style="color:#ffffff !important;"><?php esc_html_e( 'Respuestas directas a tu casilla (Reply-To):', 'bookingfacil-reservas' ); ?></strong>
                            <?php esc_html_e( 'Cuando un huésped responde a la confirmación de reserva, la respuesta llega directamente al email oficial de tu establecimiento configurado a la izquierda.', 'bookingfacil-reservas' ); ?>
                        </li>
                        <li>
                            <strong style="color:#ffffff !important;"><?php esc_html_e( 'Marca Blanca y Personalización:', 'bookingfacil-reservas' ); ?></strong>
                            <?php if ('no' === $show_branding) : ?>
                                <span style="background:rgba(16,185,129,0.2); color:#34d399 !important; padding:2px 8px; border-radius:4px; font-weight:700; font-size:11px;"><?php esc_html_e( 'MARCA BLANCA ACTIVA', 'bookingfacil-reservas' ); ?></span>
                                <?php esc_html_e( 'Tus correos se envían limpios, con tu nombre y logo, sin referencias a Booking Fácil.', 'bookingfacil-reservas' ); ?>
                            <?php else : ?>
                                <?php esc_html_e( 'Tus correos incluyen el logo y datos de tu complejo. Podés ocultar la firma en Ajustes > Configuración General.', 'bookingfacil-reservas' ); ?>
                            <?php endif; ?>
                        </li>
                    </ul>
                </div>

                <!-- Bloque 5: Lista de Notificaciones Automáticas (Dark Mode Puro) -->
                <div class="wp-booking-tab-content" style="background:#18181b !important; border:1px solid rgba(255,255,255,0.08) !important; border-radius:10px; padding:22px;">
                    <h2 style="margin:0 0 16px 0; font-size:17px; font-weight:700; color:#ffffff !important; display:flex; align-items:center; gap:8px;">
                        <span>📋</span> <?php esc_html_e( 'Notificaciones Automáticas Activas', 'bookingfacil-reservas' ); ?>
                    </h2>

                    <div style="display:flex; flex-direction:column; gap:12px;">
                        <!-- Evento 1 -->
                        <div style="display:flex; align-items:flex-start; gap:14px; padding:14px 16px; background:#202024; border-radius:8px; border:1px solid rgba(255,255,255,0.06);">
                            <span style="font-size:22px; line-height:1;">🔔</span>
                            <div style="flex:1;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <strong style="font-size:14px; color:#ffffff !important;"><?php esc_html_e( 'Aviso de Nueva Reserva al Complejo', 'bookingfacil-reservas' ); ?></strong>
                                    <span style="background:rgba(16,185,129,0.15); color:#34d399 !important; font-size:10.5px; font-weight:700; padding:2px 8px; border-radius:9999px; border:1px solid rgba(16,185,129,0.3);"><?php esc_html_e( 'AUTOMÁTICO', 'bookingfacil-reservas' ); ?></span>
                                </div>
                                <p style="margin:4px 0 0 0; font-size:12.5px; color:#a1a1aa !important; line-height:1.5;">
                                    <?php esc_html_e( 'Te notifica al instante con los datos del pasajero, teléfono, WhatsApp directo, fechas, montos y link directo al panel.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </div>
                        </div>

                        <!-- Evento 2 -->
                        <div style="display:flex; align-items:flex-start; gap:14px; padding:14px 16px; background:#202024; border-radius:8px; border:1px solid rgba(255,255,255,0.06);">
                            <span style="font-size:22px; line-height:1;">✉️</span>
                            <div style="flex:1;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <strong style="font-size:14px; color:#ffffff !important;"><?php esc_html_e( 'Confirmación de Reserva al Huésped', 'bookingfacil-reservas' ); ?></strong>
                                    <span style="background:rgba(16,185,129,0.15); color:#34d399 !important; font-size:10.5px; font-weight:700; padding:2px 8px; border-radius:9999px; border:1px solid rgba(16,185,129,0.3);"><?php esc_html_e( 'AUTOMÁTICO', 'bookingfacil-reservas' ); ?></span>
                                </div>
                                <p style="margin:4px 0 0 0; font-size:12.5px; color:#a1a1aa !important; line-height:1.5;">
                                    <?php esc_html_e( 'Llega al pasajero inmediatamente tras reservar. En reservas manuales podés elegir libremente si enviarlo o no con un checkbox.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </div>
                        </div>

                        <!-- Evento 3 -->
                        <div style="display:flex; align-items:flex-start; gap:14px; padding:14px 16px; background:#202024; border-radius:8px; border:1px solid rgba(255,255,255,0.06);">
                            <span style="font-size:22px; line-height:1;">🚫</span>
                            <div style="flex:1;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <strong style="font-size:14px; color:#ffffff !important;"><?php esc_html_e( 'Aviso de Cancelación al Huésped', 'bookingfacil-reservas' ); ?></strong>
                                    <span style="background:rgba(16,185,129,0.15); color:#34d399 !important; font-size:10.5px; font-weight:700; padding:2px 8px; border-radius:9999px; border:1px solid rgba(16,185,129,0.3);"><?php esc_html_e( 'AUTOMÁTICO', 'bookingfacil-reservas' ); ?></span>
                                </div>
                                <p style="margin:4px 0 0 0; font-size:12.5px; color:#a1a1aa !important; line-height:1.5;">
                                    <?php esc_html_e( 'Si cancelás una reserva desde el panel, el sistema notifica de forma clara y cortés al huésped con tus vías de contacto.', 'bookingfacil-reservas' ); ?>
                                </p>
                            </div>
                        </div>

                        <!-- Evento 4 -->
                        <div style="display:flex; align-items:flex-start; gap:14px; padding:14px 16px; background:#202024; border-radius:8px; border:1px solid rgba(255,255,255,0.06);">
                            <span style="font-size:22px; line-height:1;">⏰</span>
                            <div style="flex:1;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <strong style="font-size:14px; color:#ffffff !important;"><?php esc_html_e( 'Recordatorio de Pre-Llegada (48 hs antes)', 'bookingfacil-reservas' ); ?></strong>
                                    <span style="background:rgba(16,185,129,0.15); color:#34d399 !important; font-size:10.5px; font-weight:700; padding:2px 8px; border-radius:9999px; border:1px solid rgba(16,185,129,0.3);"><?php esc_html_e( 'AUTOMÁTICO', 'bookingfacil-reservas' ); ?></span>
                                </div>
                                <p style="margin:4px 0 0 0; font-size:12.5px; color:#a1a1aa !important; line-height:1.5;">
                                    <?php esc_html_e( 'El sistema revisa a diario las reservas confirmadas y les envía un recordatorio con las instrucciones de check-in.', 'bookingfacil-reservas' ); ?>
                                </p>
                                <div style="margin-top:10px;">
                                    <a href="<?php echo esc_url( admin_url( 'admin.php?page=booking-config#wbf-section-confirmation-steps' ) ); ?>" class="button button-small" style="font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:6px; background: rgba(0, 180, 185, 0.15); color: #22d3ee; border: 1px solid rgba(0, 180, 185, 0.35); text-decoration:none; padding:4px 10px; border-radius:4px;">
                                        <span>⚙️</span> <?php esc_html_e( 'Cargar o Editar Pasos e Instrucciones de Check-in', 'bookingfacil-reservas' ); ?> &rarr;
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Bloque 6: Estado de la Cola de Envíos (Dashboard en Tiempo Real) -->
        <div class="wp-booking-tab-content" style="background:#18181b !important; border:1px solid rgba(255,255,255,0.08) !important; border-radius:10px; padding:22px; margin-top:24px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                <h2 style="margin:0; font-size:17px; font-weight:700; color:#ffffff !important; display:flex; align-items:center; gap:8px;">
                    <span>📊</span> <?php esc_html_e( 'Estado de la Cola de Envíos', 'bookingfacil-reservas' ); ?>
                </h2>
                <button type="button" id="wbf_btn_refresh_stats" class="button button-small" style="font-size:12px; font-weight:600; display:flex; align-items:center; gap:4px;" title="Actualizar estadísticas">
                    🔄 <?php esc_html_e( 'Actualizar', 'bookingfacil-reservas' ); ?>
                </button>
            </div>
            <p style="color:#a1a1aa !important; font-size:13px; margin:0 0 16px 0;">
                <?php esc_html_e( 'Los correos se procesan a través de una cola inteligente con reintentos automáticos y control de velocidad para garantizar la máxima tasa de entrega.', 'bookingfacil-reservas' ); ?>
            </p>

            <div id="wbf-queue-stats-container" style="display:grid; grid-template-columns:repeat(6, 1fr); gap:12px;">
                <!-- Total -->
                <div style="background:#202024; border-radius:8px; padding:14px 16px; border:1px solid rgba(56, 189, 248, 0.25); text-align:center;">
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#38bdf8 !important; margin-bottom:4px; font-weight:700;"><?php esc_html_e( 'Total Histórico', 'bookingfacil-reservas' ); ?></div>
                    <div id="wbf-stat-total" style="font-size:24px; font-weight:800; color:#38bdf8 !important;">—</div>
                </div>
                <!-- Sent Today -->
                <div style="background:#202024; border-radius:8px; padding:14px 16px; border:1px solid rgba(255,255,255,0.06); text-align:center;">
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#a1a1aa !important; margin-bottom:4px; font-weight:600;"><?php esc_html_e( 'Enviados Hoy', 'bookingfacil-reservas' ); ?></div>
                    <div id="wbf-stat-sent-today" style="font-size:24px; font-weight:800; color:#34d399 !important;">—</div>
                </div>
                <!-- Sent This Hour -->
                <div style="background:#202024; border-radius:8px; padding:14px 16px; border:1px solid rgba(255,255,255,0.06); text-align:center;">
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#a1a1aa !important; margin-bottom:4px; font-weight:600;"><?php esc_html_e( 'Últ. Hora', 'bookingfacil-reservas' ); ?></div>
                    <div id="wbf-stat-sent-hour" style="font-size:24px; font-weight:800; color:#22d3ee !important;">—</div>
                </div>
                <!-- Pending -->
                <div style="background:#202024; border-radius:8px; padding:14px 16px; border:1px solid rgba(255,255,255,0.06); text-align:center;">
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#a1a1aa !important; margin-bottom:4px; font-weight:600;"><?php esc_html_e( 'En Cola', 'bookingfacil-reservas' ); ?></div>
                    <div id="wbf-stat-pending" style="font-size:24px; font-weight:800; color:#fbbf24 !important;">—</div>
                </div>
                <!-- Failed (retry pending) -->
                <div style="background:#202024; border-radius:8px; padding:14px 16px; border:1px solid rgba(255,255,255,0.06); text-align:center;">
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#a1a1aa !important; margin-bottom:4px; font-weight:600;"><?php esc_html_e( 'Reintentando', 'bookingfacil-reservas' ); ?></div>
                    <div id="wbf-stat-failed" style="font-size:24px; font-weight:800; color:#fb923c !important;">—</div>
                </div>
                <!-- Permanent Failures -->
                <div style="background:#202024; border-radius:8px; padding:14px 16px; border:1px solid rgba(255,255,255,0.06); text-align:center;">
                    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#a1a1aa !important; margin-bottom:4px; font-weight:600;"><?php esc_html_e( 'Fallos', 'bookingfacil-reservas' ); ?></div>
                    <div id="wbf-stat-permanent" style="font-size:24px; font-weight:800; color:#f87171 !important;">—</div>
                </div>
            </div>
        </div>
    </div>

    <!-- Script para Selector de Logotipo y Test de Envío AJAX -->
    <script>
    jQuery(document).ready(function($) {
        // Selector de Logotipo con wp.media
        $('#wbf-btn-select-logo').on('click', function(e) {
            e.preventDefault();

            var mediaUploader = wp.media({
                title: 'Seleccionar Logotipo del Establecimiento',
                button: {
                    text: 'Usar este logotipo'
                },
                multiple: false,
                library: {
                    type: 'image'
                }
            });

            mediaUploader.on('select', function() {
                var attachment = mediaUploader.state().get('selection').first().toJSON();
                $('#booking_facil_property_image').val(attachment.url);
                $('#wbf-logo-preview-img').attr('src', attachment.url).show();
                $('#wbf-logo-preview-placeholder').hide();
            });

            mediaUploader.open();
        });

        // Eliminar Logotipo
        $('#wbf-btn-remove-logo').on('click', function(e) {
            e.preventDefault();
            $('#booking_facil_property_image').val('');
            $('#wbf-logo-preview-img').attr('src', '').hide();
            if ($('#wbf-logo-preview-placeholder').length) {
                $('#wbf-logo-preview-placeholder').show();
            } else {
                $('#wbf-logo-preview-box').append('<span id="wbf-logo-preview-placeholder" style="color:#71717a; font-size:11px; text-align:center; padding:8px;">Sin logo cargado</span>');
            }
        });

        // Test de Envío AJAX
        $('#wbf_btn_send_test_email').on('click', function(e) {
            e.preventDefault();
            var $btn = $(this);
            var $feedback = $('#wbf-test-email-feedback');
            var targetEmail = $('#wbf_test_email_input').val().trim();

            if (!targetEmail || targetEmail.indexOf('@') === -1) {
                $feedback.css({
                    'display': 'block',
                    'background-color': 'rgba(239, 68, 68, 0.15)',
                    'color': '#fca5a5',
                    'border': '1px solid rgba(239, 68, 68, 0.3)'
                }).html('⚠️ Por favor ingresá una dirección de correo válida para la prueba.');
                return;
            }

            var testType = $('#wbf_test_email_type').val() || 'guest_confirmation';

            $btn.prop('disabled', true).html('<span>⏳</span> Enviando...');
            $feedback.hide();

            $.ajax({
                url: ajaxurl,
                type: 'POST',
                data: {
                    action: 'booking_facil_proxy',
                    endpoint: 'owner/emails/test',
                    method: 'POST',
                    target_email: targetEmail,
                    test_type: testType,
                    body: JSON.stringify({
                        target_email: targetEmail,
                        test_type: testType
                    }),
                    _wpnonce: '<?php echo esc_js(wp_create_nonce("booking_facil_proxy_nonce")); ?>'
                },
                success: function(res) {
                    $btn.prop('disabled', false).html('<span>🚀</span> Enviar Demostración');
                    if (res && res.success) {
                        $feedback.css({
                            'display': 'block',
                            'background-color': 'rgba(16, 185, 129, 0.15)',
                            'color': '#6ee7b7',
                            'border': '1px solid rgba(16, 185, 129, 0.3)'
                        }).html('✅ <strong>¡Correo enviado con éxito!</strong> Revisá la bandeja de entrada o spam de <em>' + targetEmail + '</em>.');
                        // Actualizar estadísticas de la cola tras el envío
                        setTimeout(wbfLoadQueueStats, 1500);
                        setTimeout(wbfLoadQueueStats, 6000);
                    } else {
                        var msg = (res && res.data && res.data.message) ? res.data.message : 'Error al enviar el correo de prueba.';
                        $feedback.css({
                            'display': 'block',
                            'background-color': 'rgba(239, 68, 68, 0.15)',
                            'color': '#fca5a5',
                            'border': '1px solid rgba(239, 68, 68, 0.3)'
                        }).html('❌ Error: ' + msg);
                    }
                },
                error: function(xhr) {
                    $btn.prop('disabled', false).html('<span>🚀</span> Enviar Demostración');
                    var errorMsg = 'Error de conexión con el servidor.';
                    try {
                        var parsed = JSON.parse(xhr.responseText);
                        if (parsed && parsed.data && parsed.data.message) errorMsg = parsed.data.message;
                    } catch(e) {}
                    $feedback.css({
                        'display': 'block',
                        'background-color': 'rgba(239, 68, 68, 0.15)',
                        'color': '#fca5a5',
                        'border': '1px solid rgba(239, 68, 68, 0.3)'
                    }).html('❌ ' + errorMsg);
                }
            });
        });

        // ─── Cargar estadísticas de la cola de emails ───
        function wbfLoadQueueStats() {
            console.log('[Booking Fácil] Solicitando estadísticas de la cola de emails...');
            $.ajax({
                url: ajaxurl,
                type: 'POST',
                data: {
                    action: 'booking_facil_proxy',
                    endpoint: 'owner/emails/queue-stats',
                    method: 'POST',
                    body: '{}',
                    _wpnonce: '<?php echo esc_js(wp_create_nonce("booking_facil_proxy_nonce")); ?>'
                },
                success: function(res) {
                    console.log('[Booking Fácil] Respuesta recibida de cola de emails:', res);
                    var s = (res && res.stats) || (res && res.data && res.data.stats) || null;
                    if (s) {
                        var total = s.sent !== undefined ? s.sent : (s.totalAllTime !== undefined ? s.totalAllTime : 0);
                        $('#wbf-stat-total').text(total);
                        $('#wbf-stat-sent-today').text(s.sentToday !== undefined ? s.sentToday : 0);
                        $('#wbf-stat-sent-hour').text(s.sentThisHour !== undefined ? s.sentThisHour : 0);
                        $('#wbf-stat-pending').text(s.pending !== undefined ? (s.pending + (s.processing ? '+' + s.processing : '')) : 0);
                        $('#wbf-stat-failed').text(s.failed !== undefined ? s.failed : 0);
                        $('#wbf-stat-permanent').text(s.permanentFailure !== undefined ? s.permanentFailure : 0);
                    } else {
                        console.warn('[Booking Fácil] No se encontraron datos en el campo stats:', res);
                    }
                },
                error: function(xhr, status, error) {
                    console.error('[Booking Fácil] Error al cargar estadísticas de cola:', status, error, xhr.responseText);
                }
            });
        }

        // Cargar stats al abrir la página
        wbfLoadQueueStats();

        // Botón de actualizar
        $('#wbf_btn_refresh_stats').on('click', function() {
            var $btn = $(this);
            $btn.prop('disabled', true).html('⏳ Cargando...');
            wbfLoadQueueStats();
            setTimeout(function() {
                $btn.prop('disabled', false).html('🔄 <?php esc_html_e("Actualizar", "bookingfacil-reservas"); ?>');
            }, 800);
        });
    });
    </script>
    <?php
}
