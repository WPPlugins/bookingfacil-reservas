<?php
/**
 * Elementor Widget: Booking Fácil Events (listado de eventos)
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

class Booking_Facil_Events_Widget extends \Elementor\Widget_Base
{
    public function get_name()
    {
        return 'booking_facil_events';
    }

    public function get_title()
    {
        return __('Booking Fácil - Eventos', 'bookingfacil-reservas');
    }

    public function get_icon()
    {
        return 'eicon-products';
    }

    public function get_categories()
    {
        return array('bookingfacil-reservas');
    }

    public function get_keywords()
    {
        return array('booking', 'eventos', 'entradas', 'tickets', 'shows');
    }

    protected function register_controls()
    {
        $this->start_controls_section(
            'content_section',
            array(
                'label' => __('Configuración', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_CONTENT,
            )
        );

        $this->add_control(
            'description',
            array(
                'type' => \Elementor\Controls_Manager::RAW_HTML,
                'raw'  => __('Muestra la grilla de eventos publicados con compra de entradas. Si hay un solo evento publicado, muestra su detalle directamente.', 'bookingfacil-reservas'),
                'content_classes' => 'elementor-descriptor',
            )
        );

        $this->add_control(
            'columns',
            array(
                'label'   => __('Columnas', 'bookingfacil-reservas'),
                'type'    => \Elementor\Controls_Manager::SELECT,
                'default' => '3',
                'options' => array(
                    '1' => '1',
                    '2' => '2',
                    '3' => '3',
                    '4' => '4',
                ),
            )
        );

        $this->add_control(
            'show_branding',
            array(
                'label'   => __('Distintivo de marca', 'bookingfacil-reservas'),
                'type'    => \Elementor\Controls_Manager::SELECT,
                'default' => 'default',
                'options' => array(
                    'default' => __('Heredar de Configuración General', 'bookingfacil-reservas'),
                    'yes'     => __('Mostrar siempre', 'bookingfacil-reservas'),
                    'no'      => __('Ocultar siempre (Marca blanca)', 'bookingfacil-reservas'),
                ),
            )
        );

        $this->end_controls_section();

        $this->start_controls_section(
            'style_section',
            array(
                'label' => __('Estilo', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->add_control(
            'events_card_background_color',
            array(
                'label'     => __('Color de fondo de las tarjetas', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wbf-event-card' => 'background: {{VALUE}};',
                ),
            )
        );

        $this->add_control(
            'events_floating',
            array(
                'label'       => __('Efecto flotante en tarjetas', 'bookingfacil-reservas'),
                'type'        => \Elementor\Controls_Manager::SWITCHER,
                'label_on'    => __('Sí', 'bookingfacil-reservas'),
                'label_off'   => __('No', 'bookingfacil-reservas'),
                'return_value'=> 'yes',
                'default'     => 'no',
            )
        );

        $this->end_controls_section();
    }

    protected function render()
    {
        $settings = $this->get_settings_for_display();
        $floating_class = (!empty($settings['events_floating']) && 'yes' === $settings['events_floating']) ? ' booking-facil-floating' : '';

        $attrs = '';
        if (!empty($settings['columns'])) {
            $attrs .= ' columns="' . esc_attr($settings['columns']) . '"';
        }
        if (!empty($settings['show_branding']) && in_array($settings['show_branding'], array('yes', 'no'), true)) {
            $attrs .= ' show_branding="' . esc_attr($settings['show_branding']) . '"';
        }

        echo '<div class="booking-facil-events-widget' . esc_attr($floating_class) . '">';
        echo do_shortcode('[booking_facil_events' . $attrs . ']');
        echo '</div>';
    }

    protected function content_template()
    {
        ?>
        <div class="wp-booking-container">
            <div class="wbf-events-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:16px;">
                <div class="wbf-event-card" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
                    <div style="aspect-ratio:16/9;background:#e5e7eb;display:flex;align-items:center;justify-content:center;color:#9ca3af;"><?php esc_html_e('Imagen del evento', 'bookingfacil-reservas'); ?></div>
                    <div style="padding:14px 16px;">
                        <h3 style="margin:0 0 6px;font-size:16px;"><?php esc_html_e('Evento de ejemplo 1', 'bookingfacil-reservas'); ?></h3>
                        <div style="font-size:12px;color:#767676;">📅 <?php esc_html_e('Sábado 20, 21:00 hs', 'bookingfacil-reservas'); ?></div>
                        <div style="margin-top:10px;background:#008489;color:#fff;text-align:center;border-radius:8px;padding:8px;font-size:13px;font-weight:600;"><?php esc_html_e('Ver entradas', 'bookingfacil-reservas'); ?></div>
                    </div>
                </div>
                <div class="wbf-event-card" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
                    <div style="aspect-ratio:16/9;background:#e5e7eb;display:flex;align-items:center;justify-content:center;color:#9ca3af;"><?php esc_html_e('Imagen del evento', 'bookingfacil-reservas'); ?></div>
                    <div style="padding:14px 16px;">
                        <h3 style="margin:0 0 6px;font-size:16px;"><?php esc_html_e('Evento de ejemplo 2', 'bookingfacil-reservas'); ?></h3>
                        <div style="font-size:12px;color:#767676;">📅 <?php esc_html_e('Domingo 21, 20:00 hs', 'bookingfacil-reservas'); ?></div>
                        <div style="margin-top:10px;background:#008489;color:#fff;text-align:center;border-radius:8px;padding:8px;font-size:13px;font-weight:600;"><?php esc_html_e('Ver entradas', 'bookingfacil-reservas'); ?></div>
                    </div>
                </div>
            </div>
            <p style="font-size:12px;color:#767676;"><?php esc_html_e('En el sitio público este widget mostrará los eventos publicados reales.', 'bookingfacil-reservas'); ?></p>
        </div>
        <?php
    }
}
