<?php
/**
 * Elementor Widget: Booking Fácil Catalog
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

class Booking_Facil_Catalog_Widget extends \Elementor\Widget_Base
{
    public function get_name()
    {
        return 'booking_facil_catalog';
    }

    public function get_title()
    {
        return __('Booking Fácil - Catálogo', 'bookingfacil-reservas');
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
        return array('booking', 'reservas', 'catalogo', 'alojamiento', 'unidades');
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
                'raw'  => __('Este widget muestra el catálogo de unidades de Booking Fácil.', 'bookingfacil-reservas'),
                'content_classes' => 'elementor-descriptor',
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
                'description' => __('Permite heredar el ajuste de Booking Fácil > Configuración o forzar la visibilidad para este widget.', 'bookingfacil-reservas'),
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
                'name'      => 'catalog_container_background',
                'label'     => __('Fondo del catálogo', 'bookingfacil-reservas'),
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
            'catalog_card_background_color',
            array(
                'label'     => __('Color de fondo de las tarjetas', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-card' => 'background: {{VALUE}};',
                ),
            )
        );

        $this->add_control(
            'catalog_floating',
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
        $floating_class = (!empty($settings['catalog_floating']) && 'yes' === $settings['catalog_floating']) ? ' booking-facil-floating' : '';
        $show_branding_attr = '';
        if (!empty($settings['show_branding']) && in_array($settings['show_branding'], array('yes', 'no'), true)) {
            $show_branding_attr = ' show_branding="' . esc_attr($settings['show_branding']) . '"';
        }
        echo '<div class="booking-facil-catalog-widget' . esc_attr($floating_class) . '">';
        echo do_shortcode('[booking_facil_catalog' . $show_branding_attr . ']');
        echo '</div>';
    }

    protected function content_template()
    {
        ?>
        <div class="wp-booking-container <# if ('yes' === settings.catalog_floating) { #>booking-facil-floating<# } #>">
            <div class="wbf-style-86c43506">
                <span class="wbf-style-0c925403">
                    <?php esc_html_e( 'Vista previa: Booking Fácil - Catálogo', 'bookingfacil-reservas' ); ?>
                </span>
            </div>
            <h2 class="wbf-style-f6b146f0"><?php esc_html_e( 'Nombre del Alojamiento', 'bookingfacil-reservas' ); ?></h2>
            <div class="wbf-style-e879d9ed">
                <div class="wp-booking-card wbf-style-8305f800">
                    <div class="wbf-style-20b3d2dd"><?php esc_html_e( 'Imagen de la unidad', 'bookingfacil-reservas' ); ?></div>
                    <div class="wbf-style-087bdda6">
                        <h3 class="wbf-style-2abc1d81"><?php esc_html_e( 'Unidad de ejemplo 1', 'bookingfacil-reservas' ); ?></h3>
                        <p class="wbf-style-2675a316"><?php esc_html_e( 'Descripción breve de la unidad.', 'bookingfacil-reservas' ); ?></p>
                        <div class="wbf-style-67a22ee4">👥 <?php esc_html_e( 'Capacidad: 2 adultos, 0 niños', 'bookingfacil-reservas' ); ?></div>
                        <div class="wbf-style-05d45de4">
                            <span class="wbf-style-455b7f41">$0 <small class="wbf-style-ad5f8266"><?php esc_html_e( 'ARS / noche', 'bookingfacil-reservas' ); ?></small></span>
                            <span class="wbf-style-07f7bb10"><?php esc_html_e( 'Reservar', 'bookingfacil-reservas' ); ?></span>
                        </div>
                    </div>
                </div>
                <div class="wp-booking-card wbf-style-8305f800">
                    <div class="wbf-style-20b3d2dd"><?php esc_html_e( 'Imagen de la unidad', 'bookingfacil-reservas' ); ?></div>
                    <div class="wbf-style-087bdda6">
                        <h3 class="wbf-style-2abc1d81"><?php esc_html_e( 'Unidad de ejemplo 2', 'bookingfacil-reservas' ); ?></h3>
                        <p class="wbf-style-2675a316"><?php esc_html_e( 'Descripción breve de la unidad.', 'bookingfacil-reservas' ); ?></p>
                        <div class="wbf-style-67a22ee4">👥 <?php esc_html_e( 'Capacidad: 4 adultos, 2 niños', 'bookingfacil-reservas' ); ?></div>
                        <div class="wbf-style-05d45de4">
                            <span class="wbf-style-455b7f41">$0 <small class="wbf-style-ad5f8266"><?php esc_html_e( 'ARS / noche', 'bookingfacil-reservas' ); ?></small></span>
                            <span class="wbf-style-07f7bb10"><?php esc_html_e( 'Reservar', 'bookingfacil-reservas' ); ?></span>
                        </div>
                    </div>
                </div>
            </div>
            <p class="wbf-style-e0add0ce"><?php esc_html_e( 'En el sitio público este widget mostrará el catálogo real de unidades configuradas.', 'bookingfacil-reservas' ); ?></p>
        </div>
        <?php
    }
}
