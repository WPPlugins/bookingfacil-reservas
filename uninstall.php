<?php
/**
 * Fired when the plugin is uninstalled.
 *
 * Everything in uninstall.php is run when the user deletes the plugin
 * from the WordPress admin area. This file should clean up any data
 * that the plugin created in the database or filesystem.
 *
 * @package bookingfacil-reservas
 * @since   1.2.10
 */

// If uninstall not called from WordPress, exit.
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
    exit;
}

// Remove all plugin options from wp_options.
$options_to_delete = array(
    'booking_facil_api_key',
    'booking_facil_email',
    'booking_facil_contact_email',
    'booking_facil_mp_email',
    'booking_facil_install_uuid',
    'booking_facil_services_list',
    'booking_facil_whatsapp_number',
    'booking_facil_booking_steps',
    'booking_facil_property_name',
    'booking_facil_property_description',
    'booking_facil_property_type',
    'booking_facil_state',
    'booking_facil_city',
    'booking_facil_address',
    'booking_facil_latitude',
    'booking_facil_longitude',
    'booking_facil_property_image',
    'booking_facil_hk_auto_dirty_checkin',
    'booking_facil_hk_auto_dirty_checkout',
    'booking_facil_hk_auto_dirty_night',
    'booking_facil_telemetry_opted_in',
    'booking_facil_telemetry_preference_saved',
    'booking_facil_show_telemetry_opt_in',
);

foreach ( $options_to_delete as $option ) {
    delete_option( $option );
}

// Remove all transients created by the plugin.
global $wpdb;
$wpdb->query(
    $wpdb->prepare(
        "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
        $wpdb->esc_like( '_transient_booking_facil_' ) . '%',
        $wpdb->esc_like( '_transient_timeout_booking_facil_' ) . '%'
    )
);

// Also clean up the rate-limiting transients from the proxy.
$wpdb->query(
    $wpdb->prepare(
        "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
        $wpdb->esc_like( '_transient_booking_facil_proxy_rate_' ) . '%',
        $wpdb->esc_like( '_transient_timeout_booking_facil_proxy_rate_' ) . '%'
    )
);
