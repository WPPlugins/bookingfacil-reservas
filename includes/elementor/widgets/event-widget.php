<?php
/**
 * Elementor Widget: Booking Fácil Event (evento único con compra de entradas)
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

class Booking_Facil_Event_Widget extends \Elementor\Widget_Base
{
    public function get_name()
    {
        return 'booking_facil_event';
    }

    public function get_title()
    {
        return __('Booking Fácil - Evento único', 'bookingfacil-reservas');
    }

    public function get_icon()
    {
        return 'eicon-ticket';
    }

    public function get_categories()
    {
        return array('bookingfacil-reservas');
    }

    public function get_keywords()
    {
        return array('booking', 'evento', 'entrada', 'ticket', 'show');
    }

    /**
     * Opciones del selector: eventos publicados del owner (fetch server-side).
     */
    private function get_event_options()
    {
        $options = array('' => __('— Seleccioná un evento —', 'bookingfacil-reservas'));
        if (function_exists('booking_facil_fetch_events_api')) {
            $data = booking_facil_fetch_events_api('events-public/list');
            if (is_array($data) && !empty($data['events'])) {
                foreach ($data['events'] as $event) {
                    $label = $event['name'];
                    if (!empty($event['startAt'])) {
                        $label .= ' (' . date_i18n('j/m/Y', strtotime($event['startAt'])) . ')';
                    }
                    $options[(string) $event['id']] = $label;
                }
            }
        }
        return $options;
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
            'event_id',
            array(
                'label'   => __('Evento', 'bookingfacil-reservas'),
                'type'    => \Elementor\Controls_Manager::SELECT,
                'default' => '',
                'options' => $this->get_event_options(),
                'description' => __('Solo aparecen eventos publicados. También podés escribir el ID manualmente en el shortcode [booking_facil_event id="N"].', 'bookingfacil-reservas'),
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
    }

    protected function render()
    {
        $settings = $this->get_settings_for_display();
        $event_id = !empty($settings['event_id']) ? intval($settings['event_id']) : 0;

        if (!$event_id) {
            if (\Elementor\Plugin::instance()->editor->is_edit_mode()) {
                echo '<div style="padding:20px;border:2px dashed #ccc;border-radius:8px;text-align:center;color:#767676;">' .
                    esc_html__('Booking Fácil — Evento único: seleccioná un evento en el panel.', 'bookingfacil-reservas') .
                    '</div>';
            }
            return;
        }

        $attrs = ' id="' . esc_attr($event_id) . '"';
        if (!empty($settings['show_branding']) && in_array($settings['show_branding'], array('yes', 'no'), true)) {
            $attrs .= ' show_branding="' . esc_attr($settings['show_branding']) . '"';
        }

        echo '<div class="booking-facil-event-widget">';
        echo do_shortcode('[booking_facil_event' . $attrs . ']');
        echo '</div>';
    }

    protected function content_template()
    {
        ?>
        <div class="wp-booking-container">
            <div style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
                <div style="aspect-ratio:21/9;background:#e5e7eb;display:flex;align-items:center;justify-content:center;color:#9ca3af;"><?php esc_html_e('Imagen del evento', 'bookingfacil-reservas'); ?></div>
                <div style="padding:20px;">
                    <h2 style="margin:0 0 8px;font-size:22px;"><?php esc_html_e('Nombre del evento', 'bookingfacil-reservas'); ?></h2>
                    <div style="font-size:13px;color:#767676;">📅 <?php esc_html_e('Fecha y hora', 'bookingfacil-reservas'); ?> · 📍 <?php esc_html_e('Lugar', 'bookingfacil-reservas'); ?></div>
                    <div style="margin-top:14px;background:#008489;color:#fff;text-align:center;border-radius:10px;padding:12px;font-weight:700;"><?php esc_html_e('Conseguir entradas', 'bookingfacil-reservas'); ?></div>
                </div>
            </div>
            <p style="font-size:12px;color:#767676;"><?php esc_html_e('En el sitio público este widget mostrará el evento seleccionado con su venta de entradas.', 'bookingfacil-reservas'); ?></p>
        </div>
        <?php
    }
}
