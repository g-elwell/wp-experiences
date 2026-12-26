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
	wp_send_json_success(
		array(
			'count'             => (int) get_option( 'wpex_runtime_test_hits', 0 ),
			'mutation_attempts' => (int) get_option( 'wpex_runtime_test_mutation_attempts', 0 ),
			'mutations'         => (int) get_option( 'wpex_runtime_test_mutations', 0 ),
			'mutation_nonce'    => wp_create_nonce( 'wpex_runtime_test_mutate' ),
		)
	);
}

/**
 * Observe a request separately from its authorised state change.
 *
 * The attempt counter intentionally includes denied requests; the mutation
 * counter changes only for an authorised POST with a test-specific nonce.
 * Both options belong exclusively to the disposable CI WordPress site.
 *
 * @return void
 */
function observe_runtime_test_mutation(): void {
	$attempts = (int) get_option( 'wpex_runtime_test_mutation_attempts', 0 ) + 1;
	update_option( 'wpex_runtime_test_mutation_attempts', $attempts, false );

	if ( ! current_user_can( 'manage_options' ) || ! isset( $_SERVER['REQUEST_METHOD'] ) || 'POST' !== $_SERVER['REQUEST_METHOD'] ) {
		wp_send_json_error( null, 403 );
	}
	check_ajax_referer( 'wpex_runtime_test_mutate', '_ajax_nonce' );

	$mutations = (int) get_option( 'wpex_runtime_test_mutations', 0 ) + 1;
	update_option( 'wpex_runtime_test_mutations', $mutations, false );
	wp_send_json_success( array( 'mutations' => $mutations ) );
}

add_action( 'wp_ajax_wpex_runtime_test_mutate', __NAMESPACE__ . '\\observe_runtime_test_mutation' );
add_action( 'wp_ajax_nopriv_wpex_runtime_test_mutate', __NAMESPACE__ . '\\observe_runtime_test_mutation' );

add_action( 'wp_ajax_wpex_runtime_test_hit', __NAMESPACE__ . '\\record_runtime_observer_hit' );
add_action( 'wp_ajax_nopriv_wpex_runtime_test_hit', __NAMESPACE__ . '\\record_runtime_observer_hit' );
add_action( 'wp_ajax_wpex_runtime_test_results', __NAMESPACE__ . '\\read_runtime_observer_hits' );
