<?php
/**
 * Elementor Integration.
 *
 * Registra widgets nativos de Booking Fácil para Elementor.
 *
 * @package bookingfacil-reservas
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Agregar categoría "Booking Fácil" al panel de widgets de Elementor.
 */
function booking_facil_elementor_add_category($elements_manager)
{
    $elements_manager->add_category(
        'bookingfacil-reservas',
        array(
            'title' => __('Booking Fácil', 'bookingfacil-reservas'),
            'icon'  => 'eicon-calendar',
        )
    );
}
add_action('elementor/elements/categories_registered', 'booking_facil_elementor_add_category');

/**
 * Registrar widgets de Booking Fácil.
 */
function booking_facil_elementor_register_widgets($widgets_manager)
{
    require_once __DIR__ . '/elementor/widgets/search-widget.php';
    require_once __DIR__ . '/elementor/widgets/catalog-widget.php';
    require_once __DIR__ . '/elementor/widgets/events-widget.php';
    require_once __DIR__ . '/elementor/widgets/event-widget.php';

    $widgets_manager->register(new \Booking_Facil_Search_Widget());
    $widgets_manager->register(new \Booking_Facil_Catalog_Widget());
    $widgets_manager->register(new \Booking_Facil_Events_Widget());
    $widgets_manager->register(new \Booking_Facil_Event_Widget());
}
add_action('elementor/widgets/register', 'booking_facil_elementor_register_widgets');

/**
 * Encolar estilos frontend en el editor y preview de Elementor.
 *
 * El preview del editor usa content_template() en lugar de render(),
 * por lo que el shortcode no encola los assets automaticamente.
 */
function booking_facil_elementor_enqueue_editor_assets()
{
    if (!class_exists('Elementor\Plugin')) {
        return;
    }

    $elementor = \Elementor\Plugin::instance();
    if (!$elementor->editor->is_edit_mode() && !$elementor->preview->is_preview_mode()) {
        return;
    }

    // Asegurar que los estilos esten registrados antes de encolarlos.
    if (function_exists('booking_facil_register_assets')) {
        booking_facil_register_assets();
    }
    if (function_exists('booking_facil_register_events_assets')) {
        booking_facil_register_events_assets();
    }

    wp_enqueue_style('booking-facil-frontend-common-style');
    wp_enqueue_style('booking-facil-frontend-search-style');
    wp_enqueue_style('booking-facil-frontend-detail-style');
    wp_enqueue_style('booking-facil-frontend-events-style');
}
add_action('elementor/frontend/after_enqueue_styles', 'booking_facil_elementor_enqueue_editor_assets');
add_action('elementor/preview/enqueue_styles', 'booking_facil_elementor_enqueue_editor_assets');
add_action('elementor/editor/after_enqueue_styles', 'booking_facil_elementor_enqueue_editor_assets');
