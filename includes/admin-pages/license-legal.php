<?php
/**
 * Sección Legal — Términos y Privacidad en la página de Licencia
 *
 * Muestra el contenido legal completo dentro de modales de WordPress,
 * sin necesidad de URLs externas ni de dominio configurado.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Renderiza el bloque legal al final de la página de Licencia.
 * Llamar con: booking_facil_render_legal_section()
 */
function booking_facil_render_legal_section()
{
    ?>
    <!-- ================================================================
         MODALES LEGALES — contenido embebido directamente en WordPress
         ================================================================ -->

    <!-- MODAL: Términos y Condiciones -->
    <div id="wbf-modal-terminos" class="wbf-style-23d99a92">
        <div class="wbf-style-46a51e1a">
            <!-- Header del modal -->
            <div class="wbf-style-7fe27ac3">
                <div class="wbf-style-b512c985">
                    <span class="wbf-style-249bf020">📄</span>
                    <div>
                        <h3 class="wbf-style-5dc6c383"><?php esc_html_e( 'Términos y Condiciones de Uso', 'bookingfacil-reservas' ); ?></h3>
                        <p class="wbf-style-32dc6fd3"><?php esc_html_e( 'Booking Fácil · Última actualización: Julio 2026', 'bookingfacil-reservas' ); ?></p>
                    </div>
                </div>
                <button class="wbf-modal-close wbf-style-be489fa5" data-modal="wbf-modal-terminos">✕</button>
            </div>
            <!-- Cuerpo scrollable -->
            <div class="wbf-style-b144a40b">
                <div class="wbf-style-130a9968">

                <h4 class="wbf-style-7da25868"><?php esc_html_e( '1. Objeto del Servicio', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Booking Fácil es una plataforma SaaS operada por Pablo Aronna, orientada a propietarios y administradores de alojamientos turísticos en la República Argentina. Al activar la licencia, el Propietario acepta en su totalidad los presentes Términos.', 'bookingfacil-reservas' ); ?></p>
                <p><?php esc_html_e( 'El Servicio comprende: plugin de WordPress para gestión de reservas, panel de administración centralizado, portal público de búsqueda de alojamientos y sistema de suscripción recurrente con MercadoPago.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '2. Alta, Suscripción y Planes', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'La suscripción puede ser mensual o anual, con renovación automática mediante MercadoPago. El precio está expresado en pesos argentinos (ARS). El Prestador puede modificar precios con un preaviso mínimo de 15 días corridos notificado por correo.', 'bookingfacil-reservas' ); ?></p>
                <p><?php esc_html_e( 'Los códigos promocionales otorgan días de prueba gratuita. Una vez vencido el período, el Servicio requiere suscripción paga para continuar operando.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '3. Cancelación y Suspensión', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El Propietario puede cancelar en cualquier momento desde el panel de Licencia. La cancelación tiene efecto al vencimiento del período ya abonado. Tras la cancelación, el Servicio pasa a modo "Catálogo": el sitio continúa mostrando unidades, pero no acepta nuevas reservas online.', 'bookingfacil-reservas' ); ?></p>
                <p><?php esc_html_e( 'El Prestador puede suspender el acceso en caso de: incumplimiento de los presentes Términos, uso fraudulento, o falta de pago reiterada.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '4. Uso Aceptable y Obligaciones del Propietario', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El Propietario se compromete a: proveer información veraz sobre su establecimiento, no utilizar el Servicio para actividades ilegales, mantener la confidencialidad de su API Key, no compartirla con terceros, y gestionar responsablemente los datos personales de sus huéspedes (Ley 25.326).', 'bookingfacil-reservas' ); ?></p>
                <p><?php esc_html_e( 'Queda prohibido: acceder a datos de otros Propietarios, realizar ingeniería inversa del software, o utilizar herramientas automáticas para sobrecargar el Servicio.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '5. Límites del Servicio y del Plan', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Cada plan establece un máximo de unidades habitacionales y de inventario total. Si el Propietario desea superar los límites, debe contratar un plan superior. El Servicio no garantiza disponibilidad ininterrumpida; se realizarán esfuerzos razonables para mantener un uptime del 99% mensual.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '6. Cobros a Huéspedes — MercadoPago', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Los cobros a huéspedes son procesados directamente entre el Propietario y MercadoPago mediante integración OAuth. El Prestador no interviene en dichas transacciones y no retiene ningún porcentaje. El Propietario es el único responsable de gestionar devoluciones, disputas y obligaciones fiscales.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '7. Propiedad Intelectual', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El plugin, el panel, el portal y el código fuente son propiedad intelectual del Prestador. La suscripción otorga una licencia de uso limitada, no exclusiva e intransferible. El Propietario conserva todos los derechos sobre su propio contenido (imágenes, textos, precios).', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '8. Limitación de Responsabilidad', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El Servicio se presta "tal como está" (as-is). El Prestador no será responsable por pérdidas de reservas derivadas de errores del Propietario, disputas con huéspedes, daños indirectos o pérdida de datos por causas ajenas. La responsabilidad máxima no superará el importe del último mes de suscripción abonado.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '9. Datos Personales', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El tratamiento de datos está detallado en la Política de Privacidad disponible en este mismo panel. Dicha Política forma parte integrante de los presentes Términos.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '10. Modificaciones a los Términos', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El Prestador puede modificar los Términos con al menos 10 días de anticipación, notificado por correo. El uso continuado del Servicio implica la aceptación de los nuevos Términos.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '11. Ley Aplicable y Jurisdicción', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Los presentes Términos se rigen por las leyes de la República Argentina. Para la resolución de controversias, las partes se someten a la jurisdicción de los Tribunales Ordinarios de la Ciudad de Santa Rosa de Calamuchita - Córdoba. Contacto:', 'bookingfacil-reservas' ); ?> <a href="mailto:soporte@bookingfacil.com.ar" class="wbf-style-cbc88fad">soporte@bookingfacil.com.ar</a></p>

                </div>
            </div>
            <!-- Footer del modal -->
            <div class="wbf-style-b3f6a1f9">
                <button class="wbf-modal-close wbf-style-1e82e917" data-modal="wbf-modal-terminos"><?php esc_html_e( 'Entendido, cerrar', 'bookingfacil-reservas' ); ?></button>
            </div>
        </div>
    </div>

    <!-- MODAL: Política de Privacidad -->
    <div id="wbf-modal-privacidad" class="wbf-style-23d99a92">
        <div class="wbf-style-46a51e1a">
            <!-- Header del modal -->
            <div class="wbf-style-7fe27ac3">
                <div class="wbf-style-b512c985">
                    <span class="wbf-style-249bf020">🛡️</span>
                    <div>
                        <h3 class="wbf-style-5dc6c383"><?php esc_html_e( 'Política de Privacidad', 'bookingfacil-reservas' ); ?></h3>
                        <p class="wbf-style-32dc6fd3"><?php esc_html_e( 'Booking Fácil · Ley N.º 25.326 · Última actualización: Julio 2026', 'bookingfacil-reservas' ); ?></p>
                    </div>
                </div>
                <button class="wbf-modal-close wbf-style-be489fa5" data-modal="wbf-modal-privacidad">✕</button>
            </div>
            <!-- Cuerpo scrollable -->
            <div class="wbf-style-b144a40b">
                <div class="wbf-style-130a9968">

                <!-- Aviso destacado -->
                <div class="wbf-style-14662dd3">
                    <span class="wbf-style-47a8f21c">🔒</span>
                    <p class="wbf-style-3271de36"><strong><?php esc_html_e( 'Compromiso:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'No vendemos ni compartimos sus datos con fines publicitarios. Sus datos se usan exclusivamente para brindar el Servicio.', 'bookingfacil-reservas' ); ?></p>
                </div>

                <h4 class="wbf-style-7da25868"><?php esc_html_e( '1. Responsable del Tratamiento', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Nombre: Pablo Germán Aronna · Domicilio: Santa Rosa de Calamuchita - Córdoba, Argentina', 'bookingfacil-reservas' ); ?><br>
                <?php esc_html_e( 'Correo:', 'bookingfacil-reservas' ); ?> <a href="mailto:soporte@bookingfacil.com.ar" class="wbf-style-6695120d">soporte@bookingfacil.com.ar</a><br>
                <?php esc_html_e( 'El tratamiento se realiza bajo la Ley N.º 25.326 de Protección de Datos Personales de la República Argentina.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '2. Datos Personales Recopilados', 'bookingfacil-reservas' ); ?></h4>
                <p><strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Propietarios (Owners):', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'nombre, correo, nombre del establecimiento, URL de WordPress, API Key (encriptada), tokens OAuth de MercadoPago (encriptados y enmascarados), IP y logs de actividad.', 'bookingfacil-reservas' ); ?></p>
                <p><strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Huéspedes:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'nombre, correo, teléfono, fechas de estadía, cantidad de huéspedes, unidad seleccionada, monto abonado y método de pago. El Propietario es el responsable del tratamiento de los datos de sus propios huéspedes.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '3. Finalidad del Tratamiento', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Los datos se usan exclusivamente para: prestación del Servicio (gestionar suscripción, sincronizar datos, procesar reservas), comunicaciones del Servicio (notificaciones de estado, vencimientos), soporte técnico, y seguridad (detección de uso anómalo).', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '4. Almacenamiento y Seguridad', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El Prestador implementa medidas técnicas y organizativas adecuadas para proteger los datos personales contra el acceso no autorizado, la alteración, la divulgación o la destrucción. Esto incluye cifrado de datos sensibles en reposo y en tránsito, control de acceso basado en roles, protección contra ataques automatizados y auditoría de actividad. Se realizan respaldos periódicos de la base de datos.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '5. Compartición con Terceros', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Solo se comparte información con:', 'bookingfacil-reservas' ); ?> <strong class="wbf-style-35d5b35a">MercadoPago</strong> (<?php esc_html_e( 'procesamiento de pagos, bajo su', 'bookingfacil-reservas' ); ?> <a href="https://www.mercadopago.com.ar/privacidad" target="_blank" rel="noopener noreferrer" class="wbf-style-6695120d"><?php esc_html_e( 'propia política de privacidad', 'bookingfacil-reservas' ); ?></a>) <?php esc_html_e( 'y el proveedor de hosting (infraestructura, bajo acuerdo de confidencialidad). No se venden datos a terceros.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '6. Retención de Datos', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Propietarios activos: mientras la suscripción esté activa. Propietarios inactivos: hasta 12 meses tras la cancelación. Reservas de huéspedes: mínimo', 'bookingfacil-reservas' ); ?> <strong class="wbf-style-35d5b35a"><?php esc_html_e( '10 años', 'bookingfacil-reservas' ); ?></strong> (<?php esc_html_e( 'art. 328 Código Civil y Comercial de la Nación). Logs de actividad: máximo 90 días.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '7. Derechos del Titular — Derechos ARCO (Ley 25.326)', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Usted tiene derecho a:', 'bookingfacil-reservas' ); ?> <strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Acceso', 'bookingfacil-reservas' ); ?></strong> (<?php esc_html_e( 'respuesta en 10 días corridos, art. 14),', 'bookingfacil-reservas' ); ?> <strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Rectificación y Actualización', 'bookingfacil-reservas' ); ?></strong>, <strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Supresión', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'y', 'bookingfacil-reservas' ); ?> <strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Confidencialidad', 'bookingfacil-reservas' ); ?></strong>. <?php esc_html_e( 'Adicionalmente, como práctica voluntaria del Servicio (no como obligación de la Ley 25.326), puede solicitar exportación de sus datos.', 'bookingfacil-reservas' ); ?></p>
                <p><?php esc_html_e( 'Para ejercer estos derechos, envíe un correo a', 'bookingfacil-reservas' ); ?> <a href="mailto:soporte@bookingfacil.com.ar" class="wbf-style-6695120d">soporte@bookingfacil.com.ar</a> <?php esc_html_e( 'con el asunto "Derechos de Datos Personales — Booking Fácil".', 'bookingfacil-reservas' ); ?><br>
                <?php esc_html_e( 'El organismo de control es la', 'bookingfacil-reservas' ); ?> <strong class="wbf-style-35d5b35a"><?php esc_html_e( 'Dirección Nacional de Protección de Datos Personales, dependiente de la AAIP', 'bookingfacil-reservas' ); ?></strong>. <?php esc_html_e( 'Sitio oficial:', 'bookingfacil-reservas' ); ?> <a href="https://www.argentina.gob.ar/aaip" target="_blank" rel="noopener noreferrer" class="wbf-style-6695120d">argentina.gob.ar/aaip</a></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '8. Cookies y Almacenamiento Local', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'El panel de administración utiliza almacenamiento local del navegador para mantener la sesión del usuario de forma temporal y segura. El plugin de WordPress utiliza mecanismos internos de caché de WordPress para optimizar el rendimiento. No se utilizan cookies de seguimiento ni de publicidad de terceros.', 'bookingfacil-reservas' ); ?></p>

                <h4 class="wbf-style-b15e315a"><?php esc_html_e( '9. Modificaciones a la Política', 'bookingfacil-reservas' ); ?></h4>
                <p><?php esc_html_e( 'Se notificarán cambios con al menos 10 días de anticipación por correo. El uso continuado del Servicio implica la aceptación de la nueva Política.', 'bookingfacil-reservas' ); ?></p>

                </div>
            </div>
            <!-- Footer del modal -->
            <div class="wbf-style-b3f6a1f9">
                <button class="wbf-modal-close wbf-style-8d47d8bd" data-modal="wbf-modal-privacidad"><?php esc_html_e( 'Entendido, cerrar', 'bookingfacil-reservas' ); ?></button>
            </div>
        </div>
    </div>

    <!-- ================================================================
         SECCIÓN LEGAL VISIBLE EN LA PÁGINA
         ================================================================ -->
    <div class="wp-booking-legal-section wbf-style-5456e0df">
        <h2 class="wbf-style-af178899">
            ⚖️ <?php esc_html_e( 'Información Legal y Términos del Servicio', 'bookingfacil-reservas' ); ?>
        </h2>
        <p class="wbf-style-1825efa1">
            <?php esc_html_e( 'Al activar y usar el plugin Booking Fácil, usted acepta los Términos y Condiciones del servicio y nuestra Política de Privacidad.', 'bookingfacil-reservas' ); ?>
        </p>

        <div class="wbf-style-9746ef6e">
            <!-- Tarjeta: Términos -->
            <div class="wbf-style-9c757e21">
                <div class="wbf-style-6d35ae3b">
                    <span class="wbf-style-af18eac8">📄</span>
                    <strong class="wbf-style-f88133fa"><?php esc_html_e( 'Términos y Condiciones', 'bookingfacil-reservas' ); ?></strong>
                </div>
                <p class="wbf-style-f02e8dd6">
                    <?php esc_html_e( 'Condiciones de uso, planes de suscripción, cancelación, límites del plan, propiedad intelectual y responsabilidades.', 'bookingfacil-reservas' ); ?>
                </p>
                <button class="wbf-modal-open wbf-style-862ba148" data-modal="wbf-modal-terminos">
                    📖 <?php esc_html_e( 'Leer Términos completos', 'bookingfacil-reservas' ); ?>
                </button>
            </div>

            <!-- Tarjeta: Privacidad -->
            <div class="wbf-style-ab860206">
                <div class="wbf-style-6d35ae3b">
                    <span class="wbf-style-af18eac8">🛡️</span>
                    <strong class="wbf-style-f88133fa"><?php esc_html_e( 'Política de Privacidad', 'bookingfacil-reservas' ); ?></strong>
                </div>
                <p class="wbf-style-f02e8dd6">
                    <?php esc_html_e( 'Qué datos recopilamos, cómo los protegemos y sus derechos según la Ley 25.326 (Argentina).', 'bookingfacil-reservas' ); ?>
                </p>
                <button class="wbf-modal-open wbf-style-9243051d" data-modal="wbf-modal-privacidad">
                    🔒 <?php esc_html_e( 'Leer Política completa', 'bookingfacil-reservas' ); ?>
                </button>
            </div>
        </div>

        <!-- Aviso de aceptación -->
        <div class="wbf-style-c20dadb4">
            <span class="wbf-style-d9e2edc2">ℹ️</span>
            <p class="wbf-style-8483e4be">
                <strong class="wbf-style-53e7e948"><?php esc_html_e( 'Nota de aceptación:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'Al activar su licencia, ya sea mediante suscripción con MercadoPago, código promocional o período de prueba, usted declara haber leído y aceptado los Términos y Condiciones y la Política de Privacidad vigentes.', 'bookingfacil-reservas' ); ?>
                <?php esc_html_e( 'Para consultas:', 'bookingfacil-reservas' ); ?> <a href="mailto:soporte@bookingfacil.com.ar" class="wbf-style-b07e884c">soporte@bookingfacil.com.ar</a>
            </p>
        </div>

        <!-- Marca legal -->
        <div class="wbf-style-6dca1472">
            <?php esc_html_e( 'Booking Fácil · Plugin v', 'bookingfacil-reservas' ); ?><?php echo esc_html(BOOKING_FACIL_VERSION); ?> ·
            <?php esc_html_e( 'Operado bajo las leyes de la República Argentina · Ley N.º 25.326 de Protección de Datos Personales', 'bookingfacil-reservas' ); ?>
        </div>
    </div>

    <?php
}
