<?php
/**
 * Storage integration checks executed through WP-CLI eval-file.
 *
 * @package WPExperiences
 */

namespace WPExperiences\Tests;

require_once __DIR__ . '/assertions.php';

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
	$source = array( 'index.html' => '<!doctype html><html lang="en"><head><style>p{color:red}</style></head><body><p>£</p><script>const x = "a\\b";</script></body></html>' );
	check( true === \WPExperiences\save_experience_source( $experience_id, $source ), 'F01-B03: save source' );
	check( get_post_meta( $experience_id, '_wpex_source', true ) === $source, 'F01-B03: exact source round trip' );
	check( is_wp_error( \WPExperiences\save_experience_source( $experience_id, array( '../index.html' => 'bad' ) ) ), 'F01-B03: reject invalid files' );
	check( get_post_meta( $experience_id, '_wpex_source', true ) === $source, 'F01-B03: invalid save preserves source' );
	check( ! \WPExperiences\validate_experience_source( array( 'index.html' => ' ' ) ), 'F01-B03: reject empty document' );
	check( ! \WPExperiences\validate_experience_source( array( 'index.html' => str_repeat( 'a', 2 * 1024 * 1024 + 1 ) ) ), 'F01-B03: reject oversized source' );
	check( ! \WPExperiences\validate_experience_source( array( 'index.html' => "invalid\0" ) ), 'F01-B03: reject NUL bytes' );
	check( ! \WPExperiences\validate_experience_source( array( 'index.html' => "\xff" ) ), 'F01-B03: reject invalid UTF-8' );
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
