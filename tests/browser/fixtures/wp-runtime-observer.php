<?php
/**
 * Local wp-env observer. Installed as an MU plugin only in the CI test site.
 *
 * @package WPExperiences
 */

namespace WPExperiences\Tests;

if ( ! defined( 'ABSPATH' ) || ! defined( 'WPEX_RUNTIME_TEST_OBSERVER' ) || ! WPEX_RUNTIME_TEST_OBSERVER ) {
	return;
}

/**
 * Record the arrival of a harmless, test-only request.
 *
 * @return void
 */
function record_runtime_observer_hit(): void {
	$count = (int) get_option( 'wpex_runtime_test_hits', 0 ) + 1;
	update_option( 'wpex_runtime_test_hits', $count, false );
	wp_send_json_success(
		array(
			'count'         => $count,
			'authenticated' => is_user_logged_in(),
		)
	);
}

/**
 * Return the observed count to the local administrator test.
 *
 * @return void
 */
function read_runtime_observer_hits(): void {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_send_json_error( null, 403 );
	}
	wp_send_json_success( array( 'count' => (int) get_option( 'wpex_runtime_test_hits', 0 ) ) );
}

add_action( 'wp_ajax_wpex_runtime_test_hit', __NAMESPACE__ . '\\record_runtime_observer_hit' );
add_action( 'wp_ajax_nopriv_wpex_runtime_test_hit', __NAMESPACE__ . '\\record_runtime_observer_hit' );
add_action( 'wp_ajax_wpex_runtime_test_results', __NAMESPACE__ . '\\read_runtime_observer_hits' );
