<?php
/**
 * Integration Page Renderer
 *
 * Muestra los shortcodes disponibles y la integración con Elementor.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

function booking_facil_render_integration_page()
{
    if (!current_user_can('manage_options')) {
        return;
    }
    ?>
    <div class="wrap wp-booking-admin-wrap wp-booking-saas-container">
        <h1 class="wp-booking-admin-title">🔌 <?php esc_html_e( 'Integración en el Sitio', 'bookingfacil-reservas' ); ?></h1>
        <p><?php esc_html_e( 'Usá los shortcodes para insertar el buscador o el catálogo en cualquier página, entrada o widget de texto. También podés usarlos dentro de Elementor.', 'bookingfacil-reservas' ); ?></p>

        <div class="wp-booking-tab-content wbf-style-0132c7ed">
            <h2><?php esc_html_e( 'Shortcodes disponibles', 'bookingfacil-reservas' ); ?></h2>
            <p class="description">
                <?php esc_html_e( 'Copiá el shortcode que necesites y pegalo en una página o entrada. El sistema se encarga de cargar los estilos y scripts necesarios automáticamente.', 'bookingfacil-reservas' ); ?>
            </p>

            <div class="wp-booking-shortcode-list wbf-style-047c9f42">

                <div class="wp-booking-shortcode-card wbf-style-0f24ae62">
                    <h3 class="wbf-style-8d176861"><?php esc_html_e( 'Buscador de disponibilidad', 'bookingfacil-reservas' ); ?></h3>
                    <p class="wbf-style-8b61933c">
                        <?php esc_html_e( 'Muestra el formulario de búsqueda con fechas, adultos y niños. Los resultados aparecen debajo sin recargar la página.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wbf-style-d101f081">
                        <code id="wp-booking-shortcode-search" class="wbf-style-56d7e64c">[booking_facil_search]</code>
                        <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-search">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>

                <div class="wp-booking-shortcode-card wbf-style-0f24ae62">
                    <h3 class="wbf-style-8d176861"><?php esc_html_e( 'Catálogo de unidades', 'bookingfacil-reservas' ); ?></h3>
                    <p class="wbf-style-8b61933c">
                        <?php esc_html_e( 'Muestra el listado de unidades disponibles con fotos, descripción y capacidad, sin el formulario de búsqueda.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wbf-style-d101f081">
                        <code id="wp-booking-shortcode-catalog" class="wbf-style-56d7e64c">[booking_facil_catalog]</code>
                        <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-catalog">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>

                <div class="wp-booking-shortcode-card wbf-style-0f24ae62">
                    <h3 class="wbf-style-8d176861"><?php esc_html_e( 'Eventos (listado)', 'bookingfacil-reservas' ); ?></h3>
                    <p class="wbf-style-8b61933c">
                        <?php esc_html_e( 'Muestra la grilla de eventos publicados con compra de entradas. Si hay un solo evento publicado, muestra su detalle directamente.', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wbf-style-d101f081">
                        <code id="wp-booking-shortcode-events" class="wbf-style-56d7e64c">[booking_facil_events]</code>
                        <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-events">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>

                <div class="wp-booking-shortcode-card wbf-style-0f24ae62">
                    <h3 class="wbf-style-8d176861"><?php esc_html_e( 'Evento único', 'bookingfacil-reservas' ); ?></h3>
                    <p class="wbf-style-8b61933c">
                        <?php esc_html_e( 'Muestra un evento puntual con su venta de entradas. Reemplazá N por el ID del evento (lo ves en Booking Fácil → Eventos, con el botón 📋 de cada fila).', 'bookingfacil-reservas' ); ?>
                    </p>
                    <div class="wbf-style-d101f081">
                        <code id="wp-booking-shortcode-event" class="wbf-style-56d7e64c">[booking_facil_event id="N"]</code>
                        <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-event">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
                    </div>
                </div>

            </div>

            <h3><?php esc_html_e( 'Personalización por shortcode', 'bookingfacil-reservas' ); ?></h3>
            <p class="description">
                <?php esc_html_e( 'Los shortcodes admiten parámetros para ajustar el fondo, el color del formulario/tarjetas y el efecto flotante. Ejemplos:', 'bookingfacil-reservas' ); ?>
            </p>

            <div class="wbf-style-d101f081">
                <code id="wp-booking-shortcode-events-advanced" class="wbf-style-56d7e64c">[booking_facil_events columns="2" card_background="rgba(255,255,255,0.9)" floating="yes"]</code>
                <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-events-advanced">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
            </div>

            <div class="wbf-style-d101f081">
                <code id="wp-booking-shortcode-search-advanced" class="wbf-style-56d7e64c">[booking_facil_search card_background="rgba(0,0,0,0.4)" floating="yes"]</code>
                <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-search-advanced">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
            </div>

            <div class="wbf-style-d101f081 wp-booking-ic-54d32d80">
                <code id="wp-booking-shortcode-catalog-advanced" class="wbf-style-56d7e64c">[booking_facil_catalog card_background="rgba(255,255,255,0.9)" floating="yes"]</code>
                <button type="button" class="button wp-booking-copy-btn" data-target="wp-booking-shortcode-catalog-advanced">📋 <?php esc_html_e( 'Copiar', 'bookingfacil-reservas' ); ?></button>
            </div>

            <ul class="wbf-style-0c48bd43 wp-booking-ic-54d32d80">
                <li><code>columns</code>: <?php esc_html_e( 'cantidad de columnas de la grilla de eventos (1 a 4, por defecto 3). Solo aplica a [booking_facil_events].', 'bookingfacil-reservas' ); ?></li>
                <li><code>layout</code>: <?php esc_html_e( '"grid" (por defecto) o "list" para el listado de eventos.', 'bookingfacil-reservas' ); ?></li>
                <li><code>hide_empty="yes"</code>: <?php esc_html_e( 'no muestra nada si no hay eventos publicados (por defecto muestra un mensaje).', 'bookingfacil-reservas' ); ?></li>
                <li><code>background_image</code>: <?php esc_html_e( 'URL de una imagen subida a la biblioteca de medios de este sitio (cover, center, no-repeat).', 'bookingfacil-reservas' ); ?></li>
                <li><code>card_background</code>: <?php esc_html_e( 'color de fondo del formulario o tarjetas. Soporta transparencia', 'bookingfacil-reservas' ); ?> <code>rgba()</code>.</li>
                <li><code>floating="yes"</code>: <?php esc_html_e( 'activa sombra y elevación en el formulario o tarjetas.', 'bookingfacil-reservas' ); ?></li>
                <li><code>show_branding="no"</code>: <?php esc_html_e( 'oculta el distintivo de marca para una integración 100% marca blanca (por defecto "yes").', 'bookingfacil-reservas' ); ?></li>
            </ul>

            <div id="wp-booking-copy-feedback" class="wp-booking-admin-feedback success wbf-style-2992ba23">
                <?php esc_html_e( '¡Shortcode copiado al portapapeles!', 'bookingfacil-reservas' ); ?>
            </div>
        </div>

        <div class="wp-booking-tab-content wbf-style-8e790b53">
            <h2><?php esc_html_e( 'Integración con Elementor', 'bookingfacil-reservas' ); ?></h2>
            <p class="description">
                <?php esc_html_e( 'Si usás Elementor en tu sitio, tenés dos formas de insertar el buscador o el catálogo:', 'bookingfacil-reservas' ); ?>
            </p>
            <ul class="wbf-style-0c48bd43">
                <li><strong><?php esc_html_e( 'Widget Shortcode de Elementor:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'buscá el widget Shortcode en el panel de Elementor y pegá', 'bookingfacil-reservas' ); ?> <code>[booking_facil_search]</code>, <code>[booking_facil_catalog]</code>, <code>[booking_facil_events]</code> <?php esc_html_e( 'o', 'bookingfacil-reservas' ); ?> <code>[booking_facil_event id="N"]</code>.</li>
                <li><strong><?php esc_html_e( 'Widgets nativos de Booking Fácil:', 'bookingfacil-reservas' ); ?></strong> <?php esc_html_e( 'si el plugin detecta Elementor, agrega widgets propios en la categoría Booking Fácil: buscador, catálogo, listado de eventos y evento único (con selector de evento).', 'bookingfacil-reservas' ); ?></li>
            </ul>
            <p class="wbf-style-4a8002cd">
                <?php esc_html_e( 'Ambos métodos funcionan en páginas, entradas y plantillas de Elementor.', 'bookingfacil-reservas' ); ?>
            </p>
        </div>
    </div>
    <?php
}
