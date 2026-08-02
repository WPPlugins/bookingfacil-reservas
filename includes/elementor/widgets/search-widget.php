<?php
/**
 * Elementor Widget: Booking Fácil Search
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

class Booking_Facil_Search_Widget extends \Elementor\Widget_Base
{
    public function get_name()
    {
        return 'booking_facil_search';
    }

    public function get_title()
    {
        return __('Booking Fácil - Buscador', 'bookingfacil-reservas');
    }

    public function get_icon()
    {
        return 'eicon-search';
    }

    public function get_categories()
    {
        return array('bookingfacil-reservas');
    }

    public function get_keywords()
    {
        return array('booking', 'reservas', 'buscador', 'alojamiento', 'disponibilidad');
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
                'raw'  => __('Este widget muestra el formulario de búsqueda de disponibilidad de Booking Fácil. No requiere configuración adicional.', 'bookingfacil-reservas'),
                'content_classes' => 'elementor-descriptor',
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

        $this->add_group_control(
            \Elementor\Group_Control_Background::get_type(),
            array(
                'name'      => 'search_container_background',
                'label'     => __('Fondo del buscador', 'bookingfacil-reservas'),
                'types'     => array('classic', 'gradient'),
                'selector'  => '{{WRAPPER}}',
                'fields_options' => array(
                    'size' => array(
                        'default' => 'cover',
                    ),
                    'position' => array(
                        'default' => 'center center',
                    ),
                    'repeat' => array(
                        'default' => 'no-repeat',
                    ),
                ),
            )
        );

        $this->add_control(
            'search_card_background_color',
            array(
                'label'     => __('Color de fondo del formulario', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-card' => 'background: {{VALUE}};',
                ),
            )
        );

        $this->add_control(
            'search_floating',
            array(
                'label'       => __('Efecto flotante', 'bookingfacil-reservas'),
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
        $floating_class = (!empty($settings['search_floating']) && 'yes' === $settings['search_floating']) ? ' booking-facil-floating' : '';
        echo '<div class="booking-facil-search-widget' . esc_attr($floating_class) . '">';
        echo do_shortcode('[booking_facil_search]');
        echo '</div>';
    }

    protected function content_template()
    {
        ?>
        <div class="wp-booking-container wp-booking-search-container <# if ('yes' === settings.search_floating) { #>booking-facil-floating<# } #>">
            <div class="wbf-style-86c43506">
                <span class="wbf-style-0c925403">
                    <?php esc_html_e( 'Vista previa: Booking Fácil - Buscador', 'bookingfacil-reservas' ); ?>
                </span>
            </div>
            <div class="wp-booking-search-card wbf-style-1fce4b1a">
                <h3 class="wbf-style-629b0132">🔍 <?php esc_html_e( 'Buscar Disponibilidad', 'bookingfacil-reservas' ); ?></h3>
                <div class="wbf-style-3fc04739">
                    <div class="wbf-style-03497c36">
                        <label class="wbf-style-a6cda181"><?php esc_html_e( 'Fechas de estadía', 'bookingfacil-reservas' ); ?></label>
                        <div class="wbf-style-af8f3b55"></div>
                    </div>
                    <div class="wbf-style-588c2dd8">
                        <label class="wbf-style-a6cda181"><?php esc_html_e( 'Adultos', 'bookingfacil-reservas' ); ?></label>
                        <div class="wbf-style-af8f3b55"></div>
                    </div>
                    <div class="wbf-style-588c2dd8">
                        <label class="wbf-style-a6cda181"><?php esc_html_e( 'Niños', 'bookingfacil-reservas' ); ?></label>
                        <div class="wbf-style-af8f3b55"></div>
                    </div>
                    <div class="wbf-style-b15addac">
                        <div class="wbf-style-4be47c67"><?php esc_html_e( 'Buscar', 'bookingfacil-reservas' ); ?></div>
                    </div>
                </div>
            </div>
            <p class="wbf-style-e0add0ce"><?php esc_html_e( 'En el sitio público este widget mostrará el buscador funcional de Booking Fácil.', 'bookingfacil-reservas' ); ?></p>
        </div>
        <?php
    }
}
