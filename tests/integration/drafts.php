<?php
/**
 * Draft service integration checks through WP-CLI eval-file.
 *
 * @package WPExperiences
 */

namespace WPExperiences\Tests;

require_once __DIR__ . '/assertions.php';

$admins = get_users(
	array(
		'role'   => 'administrator',
		'number' => 1,
	)
);
wp_set_current_user( $admins[0]->ID );

$source   = '<style>p{color:red}</style><script>const value = "a\\b";</script></textarea><p>&amp;</p>';
$draft_id = \WPExperiences\save_experience_draft( 0, 'Authoring fixture', $source );
check( is_int( $draft_id ) && $draft_id > 0, 'F06-B01: create draft' );
if ( ! is_int( $draft_id ) || $draft_id <= 0 ) {
	throw new \RuntimeException( 'Draft creation failed' );
}

try {
	check( 'draft' === get_post_status( $draft_id ), 'F06-B01: no implicit publication' );
	check( array( 'index.html' => $source ) === get_post_meta( $draft_id, '_wpex_source', true ), 'F05-B01: exact inline source' );
	check( is_wp_error( \WPExperiences\save_experience_draft( $draft_id, '', 'invalid' ) ), 'F06-B01: reject invalid draft without mutation' );
	check( array( 'index.html' => $source ) === get_post_meta( $draft_id, '_wpex_source', true ), 'F06-B01: invalid save preserves source' );

	wp_set_current_user( 0 );
	check( is_wp_error( \WPExperiences\save_experience_draft( 0, 'Unauthorised', $source ) ), 'F01-B02: reject anonymous creation' );
	check( is_wp_error( \WPExperiences\save_experience_draft( $draft_id, 'Unauthorised', $source ) ), 'F01-B02: reject anonymous edit' );
	wp_set_current_user( $admins[0]->ID );

	$next = '<p>Edited draft</p>';
	check( \WPExperiences\save_experience_draft( $draft_id, 'Updated fixture', $next ) === $draft_id, 'F06-B01: update existing draft' );
	check( array( 'index.html' => $next ) === get_post_meta( $draft_id, '_wpex_source', true ), 'F06-B01: updated source persisted' );
	check( 'Updated fixture' === get_post_field( 'post_title', $draft_id, 'raw' ), 'F06-B01: updated title persisted' );
	check( 'draft' === get_post_status( $draft_id ), 'F06-B01: remains a draft' );

	$multi = array(
		'index.html' => $next,
		'style.css'  => 'p { color: red; }',
	);
	check( is_wp_error( \WPExperiences\save_experience_source( $draft_id, $multi ) ), 'F01-B03: reject new multi-file writes' );
	check( get_post_meta( $draft_id, '_wpex_source', true ) === array( 'index.html' => $next ), 'F01-B03: rejected write preserves source' );
	// Simulate a record persisted by the previous storage contract.
	update_post_meta( $draft_id, '_wpex_source', wp_slash( $multi ) );
	check( is_wp_error( \WPExperiences\save_experience_source( $draft_id, array( 'index.html' => $source ) ) ), 'F01-B03: storage cannot overwrite legacy files' );
	check( is_wp_error( \WPExperiences\save_experience_draft( $draft_id, 'Edited', $source ) ), 'F05-B01: single-file editor rejects multi-file draft' );
	check( get_post_meta( $draft_id, '_wpex_source', true ) === $multi, 'F05-B01: other files preserved' );
} finally {
	wp_set_current_user( $admins[0]->ID );
	wp_delete_post( $draft_id, true );
}
