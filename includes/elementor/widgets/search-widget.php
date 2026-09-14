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
                'raw'  => __('Este widget muestra el formulario de búsqueda de disponibilidad de Booking Fácil.', 'bookingfacil-reservas'),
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
                'label' => __('Fondo y Contenedor', 'bookingfacil-reservas'),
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
            'search_card_blur',
            array(
                'label'      => __('Desenfoque de fondo (Blur)', 'bookingfacil-reservas'),
                'type'       => \Elementor\Controls_Manager::SLIDER,
                'size_units' => array('px'),
                'range'      => array(
                    'px' => array(
                        'min'  => 0,
                        'max'  => 50,
                        'step' => 1,
                    ),
                ),
                'default'    => array(
                    'unit' => 'px',
                    'size' => 16,
                ),
                'selectors'  => array(
                    '{{WRAPPER}} .wp-booking-search-card' => 'backdrop-filter: blur({{SIZE}}{{UNIT}}) !important; -webkit-backdrop-filter: blur({{SIZE}}{{UNIT}}) !important;',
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

        // ----------------------------------------------------
        // Sección: Título e Icono
        // ----------------------------------------------------
        $this->start_controls_section(
            'section_style_title',
            array(
                'label' => __('Título e Icono', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->add_control(
            'search_title_color',
            array(
                'label'     => __('Color del título', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-card h3' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_title_icon_color',
            array(
                'label'     => __('Color de la lupa', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-card h3 .wp-booking-title-svg' => 'color: {{VALUE}} !important; stroke: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_section();

        // ----------------------------------------------------
        // Sección: Etiquetas (Labels)
        // ----------------------------------------------------
        $this->start_controls_section(
            'section_style_labels',
            array(
                'label' => __('Etiquetas de Campos', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->add_control(
            'search_labels_color',
            array(
                'label'     => __('Color de las etiquetas e iconos', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-field label, {{WRAPPER}} .wp-booking-search-card label' => 'color: {{VALUE}} !important;',
                    '{{WRAPPER}} .wp-booking-label-icon svg, {{WRAPPER}} .wp-booking-field-icon' => 'stroke: {{VALUE}} !important; color: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_section();

        // ----------------------------------------------------
        // Sección: Selectores (+ / -) de Adultos y Niños
        // ----------------------------------------------------
        $this->start_controls_section(
            'section_style_steppers',
            array(
                'label' => __('Selectores (+ / -) Adultos y Niños', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->add_control(
            'stepper_box_bg',
            array(
                'label'     => __('Fondo del contenedor', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-stepper' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'stepper_box_border',
            array(
                'label'     => __('Borde del contenedor', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-stepper' => 'border-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'stepper_btn_bg',
            array(
                'label'     => __('Fondo de botones (-) y (+)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-stepper-btn' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'stepper_btn_color',
            array(
                'label'     => __('Color del signo (-) y (+)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-stepper-btn' => 'color: {{VALUE}} !important; stroke: {{VALUE}} !important;',
                    '{{WRAPPER}} .wp-booking-stepper-btn svg' => 'stroke: {{VALUE}} !important; color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'stepper_val_bg',
            array(
                'label'     => __('Fondo del valor central', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-stepper-val' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'stepper_val_color',
            array(
                'label'     => __('Color del número', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-stepper-val' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_section();

        // ----------------------------------------------------
        // Sección: Botón Buscar
        // ----------------------------------------------------
        $this->start_controls_section(
            'section_style_search_btn',
            array(
                'label' => __('Botón Buscar', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->start_controls_tabs('tabs_search_btn_style');

        $this->start_controls_tab(
            'tab_search_btn_normal',
            array(
                'label' => __('Normal', 'bookingfacil-reservas'),
            )
        );

        $this->add_control(
            'search_btn_bg_color',
            array(
                'label'     => __('Color de fondo', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-field.btn-field button.wp-booking-btn-book, {{WRAPPER}} .wp-booking-btn-book' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_btn_text_color',
            array(
                'label'     => __('Color de texto e icono', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-field.btn-field button.wp-booking-btn-book, {{WRAPPER}} .wp-booking-btn-book, {{WRAPPER}} .wp-booking-btn-search-svg' => 'color: {{VALUE}} !important; stroke: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_tab();

        $this->start_controls_tab(
            'tab_search_btn_hover',
            array(
                'label' => __('Al pasar el cursor', 'bookingfacil-reservas'),
            )
        );

        $this->add_control(
            'search_btn_hover_bg_color',
            array(
                'label'     => __('Color de fondo (Hover)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-field.btn-field button.wp-booking-btn-book:hover, {{WRAPPER}} .wp-booking-btn-book:hover' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_btn_hover_text_color',
            array(
                'label'     => __('Color de texto e icono (Hover)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-search-field.btn-field button.wp-booking-btn-book:hover, {{WRAPPER}} .wp-booking-btn-book:hover, {{WRAPPER}} .wp-booking-btn-book:hover .wp-booking-btn-search-svg' => 'color: {{VALUE}} !important; stroke: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_tab();

        $this->end_controls_tabs();

        $this->end_controls_section();

        // ----------------------------------------------------
        // Sección: Botón Filtros Avanzados
        // ----------------------------------------------------
        $this->start_controls_section(
            'section_style_filters_btn',
            array(
                'label' => __('Botón Filtros Avanzados', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->start_controls_tabs('tabs_filters_btn_style');

        $this->start_controls_tab(
            'tab_filters_btn_normal',
            array(
                'label' => __('Normal', 'bookingfacil-reservas'),
            )
        );

        $this->add_control(
            'search_filters_btn_text_color',
            array(
                'label'     => __('Color de texto', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-btn-toggle-filters, {{WRAPPER}} #wp-booking-toggle-advanced-filters' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_filters_btn_bg_color',
            array(
                'label'     => __('Color de fondo', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-btn-toggle-filters, {{WRAPPER}} #wp-booking-toggle-advanced-filters' => 'background-color: {{VALUE}} !important; background: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_filters_btn_border_color',
            array(
                'label'     => __('Color del borde', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-btn-toggle-filters, {{WRAPPER}} #wp-booking-toggle-advanced-filters' => 'border-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_tab();

        $this->start_controls_tab(
            'tab_filters_btn_hover',
            array(
                'label' => __('Al pasar el cursor', 'bookingfacil-reservas'),
            )
        );

        $this->add_control(
            'search_filters_btn_hover_text_color',
            array(
                'label'     => __('Color de texto (Hover)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-btn-toggle-filters:hover, {{WRAPPER}} #wp-booking-toggle-advanced-filters:hover' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_filters_btn_hover_bg_color',
            array(
                'label'     => __('Color de fondo (Hover)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-btn-toggle-filters:hover, {{WRAPPER}} #wp-booking-toggle-advanced-filters:hover' => 'background-color: {{VALUE}} !important; background: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'search_filters_btn_hover_border_color',
            array(
                'label'     => __('Color del borde (Hover)', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} .wp-booking-btn-toggle-filters:hover, {{WRAPPER}} #wp-booking-toggle-advanced-filters:hover' => 'border-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_tab();

        $this->end_controls_tabs();

        $this->end_controls_section();

        // ----------------------------------------------------
        // Sección: Panel de Filtros Avanzados (Desplegable)
        // ----------------------------------------------------
        $this->start_controls_section(
            'section_style_advanced_filters_panel',
            array(
                'label' => __('Panel de Filtros (Desplegable)', 'bookingfacil-reservas'),
                'tab'   => \Elementor\Controls_Manager::TAB_STYLE,
            )
        );

        $this->add_control(
            'advanced_filters_panel_bg_color',
            array(
                'label'     => __('Color de fondo del panel', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel, {{WRAPPER}} .wbf-style-ca15eb58' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'advanced_filters_panel_border_color',
            array(
                'label'     => __('Color del borde del panel', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel, {{WRAPPER}} .wbf-style-ca15eb58' => 'border-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'advanced_filters_titles_heading',
            array(
                'label'     => __('Títulos y Etiquetas', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::HEADING,
                'separator' => 'before',
            )
        );

        $this->add_control(
            'advanced_filters_titles_color',
            array(
                'label'     => __('Color de títulos de sección', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel .wp-booking-filter-group > label, {{WRAPPER}} #wp-booking-advanced-filters-panel .wbf-style-55a52f7b, {{WRAPPER}} #wp-booking-advanced-filters-panel .wbf-style-cb69e5e8' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'advanced_filters_amenity_text_color',
            array(
                'label'     => __('Color de amenidades y separador', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel .wbf-style-941d2292, {{WRAPPER}} #wp-booking-advanced-filters-panel .wbf-style-941d2292 span, {{WRAPPER}} #wp-booking-advanced-filters-panel .wbf-style-2cd4800b, {{WRAPPER}} #wp-booking-advanced-filters-panel .wp-booking-filter-service-checkbox + span' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'advanced_filters_inputs_heading',
            array(
                'label'     => __('Campos de Precio Mín / Máx', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::HEADING,
                'separator' => 'before',
            )
        );

        $this->add_control(
            'advanced_filters_input_bg_color',
            array(
                'label'     => __('Fondo de los campos', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel input.wp-booking-price-input, {{WRAPPER}} #wp-booking-advanced-filters-panel #filter_price_min, {{WRAPPER}} #wp-booking-advanced-filters-panel #filter_price_max' => 'background: {{VALUE}} !important; background-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'advanced_filters_input_text_color',
            array(
                'label'     => __('Color del texto', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel input.wp-booking-price-input, {{WRAPPER}} #wp-booking-advanced-filters-panel #filter_price_min, {{WRAPPER}} #wp-booking-advanced-filters-panel #filter_price_max' => 'color: {{VALUE}} !important;',
                ),
            )
        );

        $this->add_control(
            'advanced_filters_input_border_color',
            array(
                'label'     => __('Color del borde', 'bookingfacil-reservas'),
                'type'      => \Elementor\Controls_Manager::COLOR,
                'default'   => '',
                'selectors' => array(
                    '{{WRAPPER}} #wp-booking-advanced-filters-panel input.wp-booking-price-input, {{WRAPPER}} #wp-booking-advanced-filters-panel #filter_price_min, {{WRAPPER}} #wp-booking-advanced-filters-panel #filter_price_max' => 'border-color: {{VALUE}} !important;',
                ),
            )
        );

        $this->end_controls_section();
    }

    protected function render()
    {
        $settings = $this->get_settings_for_display();
        $floating_class = (!empty($settings['search_floating']) && 'yes' === $settings['search_floating']) ? ' booking-facil-floating' : '';
        $show_branding_attr = '';
        if (!empty($settings['show_branding']) && in_array($settings['show_branding'], array('yes', 'no'), true)) {
            $show_branding_attr = ' show_branding="' . esc_attr($settings['show_branding']) . '"';
        }
        echo '<div class="booking-facil-search-widget' . esc_attr($floating_class) . '">';
        echo do_shortcode('[booking_facil_search' . $show_branding_attr . ']');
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
