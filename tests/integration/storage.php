<?php
/**
 * Storage integration checks executed through WP-CLI eval-file.
 *
 * @package WPExperiences
 */

namespace WPExperiences\Tests;

/**
 * Assert a storage behaviour.
 *
 * @param bool   $condition Assertion result.
 * @param string $message   Contract description.
 * @throws \RuntimeException When an assertion fails.
 * @return void
 */
function check( bool $condition, string $message ): void {
	if ( ! $condition ) {
		throw new \RuntimeException( esc_html( $message ) );
	}
}

$experience_type = get_post_type_object( 'wpex_experience' );
check( null !== $experience_type && ! $experience_type->public && ! $experience_type->show_in_rest, 'F01-B01: private definition' );
$admins = get_users(
	array(
		'role'   => 'administrator',
		'number' => 1,
	)
);
check( ! empty( $admins ), 'Administrator fixture exists' );
wp_set_current_user( $admins[0]->ID );
$experience_id = wp_insert_post(
	array(
		'post_type'   => 'wpex_experience',
		'post_status' => 'draft',
		'post_title'  => 'Storage fixture',
	),
	true
);
check( is_int( $experience_id ) && $experience_id > 0, 'Fixture created' );
if ( ! is_int( $experience_id ) || $experience_id <= 0 ) {
	throw new \RuntimeException( 'Fixture creation failed' );
}

try {
	$source = array( 'index.html' => '<script>const x = "a\\b";</script>' );
	check( true === \WPExperiences\save_experience_source( $experience_id, $source ), 'F01-B03: save source' );
	check( get_post_meta( $experience_id, '_wpex_source', true ) === $source, 'F01-B03: exact source round trip' );
	check( is_wp_error( \WPExperiences\save_experience_source( $experience_id, array( '../index.html' => 'bad' ) ) ), 'F01-B03: reject invalid files' );
	check( get_post_meta( $experience_id, '_wpex_source', true ) === $source, 'F01-B03: invalid save preserves source' );
	wp_set_current_user( 0 );
	check( is_wp_error( \WPExperiences\save_experience_source( $experience_id, array( 'index.html' => 'unauthorised' ) ) ), 'F01-B02: deny anonymous write' );
	wp_set_current_user( $admins[0]->ID );
	$next = array( 'index.html' => '<p>Second revision</p>' );
	check( true === \WPExperiences\save_experience_source( $experience_id, $next ), 'F01-B03: save second source' );
	$revisions = wp_get_post_revisions( $experience_id );
	$found     = false;
	foreach ( $revisions as $revision ) {
		if ( get_post_meta( $revision->ID, '_wpex_source', true ) === $source ) {
			$found = true;
			break;
		}
	}
	check( $found, 'F01-B03: prior source retained in revisions' );
} finally {
	wp_set_current_user( $admins[0]->ID );
	wp_delete_post( $experience_id, true );
}
