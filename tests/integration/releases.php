<?php
/**
 * Curated publication and block integration through WP-CLI eval-file.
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

$sample   = \WPExperiences\bundled_calculator_source();
$draft_id = \WPExperiences\save_experience_draft( 0, 'Release fixture', str_replace( "\n", "\r\n", $sample ) );
$other_id = \WPExperiences\save_experience_draft( 0, 'Inert fixture', '<p>Other HTML</p>' );
check( is_int( $draft_id ) && $draft_id > 0 && is_int( $other_id ) && $other_id > 0, 'F01-B09: draft fixtures created' );
if ( ! is_int( $draft_id ) || ! is_int( $other_id ) ) {
	throw new \RuntimeException( 'Release fixtures could not be created' );
}

$render = static function ( int $id ): string {
	return render_block(
		array(
			'blockName'    => 'wpex/experience',
			'attrs'        => array( 'experienceId' => $id ),
			'innerBlocks'  => array(),
			'innerHTML'    => '',
			'innerContent' => array(),
		)
	);
};

try {
	check( null === \WPExperiences\get_experience_release( $draft_id ), 'F01-B09: no implicit release' );
	check( '' === $render( $draft_id ), 'F03-B01: unpublished candidate renders nothing' );
	check( is_wp_error( \WPExperiences\publish_experience_release( $other_id ) ), 'F02/F01-B09: arbitrary candidate rejected' );

	wp_set_current_user( 0 );
	check( is_wp_error( \WPExperiences\publish_experience_release( $draft_id ) ), 'F01-B02: anonymous publication denied' );
	wp_set_current_user( $admins[0]->ID );

	$release_id = \WPExperiences\publish_experience_release( $draft_id );
	$release    = \WPExperiences\get_experience_release( $draft_id );
	check( is_string( $release_id ) && null !== $release && $release_id === $release['id'], 'F01-B09: explicit durable release identity' );
	check( 'draft' === get_post_status( $draft_id ), 'F01-B01: definition stays private' );
	check( $sample === $release['source'], 'F01-B06: source snapshot is canonical' );
	check( \WPExperiences\publish_experience_release( $draft_id ) === $release_id, 'F01-B09: unchanged approval is idempotent' );
	$choice = array(
		'id'    => $draft_id,
		'title' => 'Release fixture',
	);
	check( in_array( $choice, \WPExperiences\list_published_experiences(), true ), 'F01-B04: approved identity appears in picker' );
	check( ! in_array( $other_id, array_column( \WPExperiences\list_published_experiences(), 'id' ), true ), 'F01-B04: unapproved draft excluded' );

	check( \WPExperiences\save_experience_draft( $draft_id, 'Candidate changed', '<p>Unpublished candidate</p>' ) === $draft_id, 'F01-B06: candidate can still be edited' );
	check( \WPExperiences\get_experience_release( $draft_id ) === $release, 'F01-B06: edit does not mutate release' );
	check( is_wp_error( \WPExperiences\publish_experience_release( $draft_id ) ), 'F01-B09: edited candidate cannot be published' );
	check( \WPExperiences\get_experience_release( $draft_id ) === $release, 'F01-B06: rejected publication preserves release' );

	wp_set_current_user( 0 );
	$html = $render( $draft_id );
	check( str_contains( $html, 'data-wpex-example="discount-calculator-v1"' ), 'F03-B01: anonymous render mounts approved example' );
	check( str_contains( $html, '<details class="wpex-runtime-fallback" open>' ), 'F02-B06/F03-B01: reader fallback remains available without JavaScript' );
	check( str_contains( $html, 'Release fixture' ) && ! str_contains( $html, 'Unpublished candidate' ), 'F01-B06: public output is independent of candidate' );
	check( '' === $render( $other_id ), 'F03-B01: no fallback to arbitrary candidate' );
	wp_set_current_user( $admins[0]->ID );

	// Simulate a damaged snapshot; the renderer must not execute its contents.
	$damaged           = $release;
	$damaged['source'] = '<p>Unexpected snapshot</p>';
	update_post_meta( $draft_id, '_wpex_release', wp_slash( $damaged ) );
	check( null === \WPExperiences\get_experience_release( $draft_id ) && '' === $render( $draft_id ), 'F02: unrecognised snapshot fails closed' );
} finally {
	wp_set_current_user( $admins[0]->ID );
	wp_delete_post( $draft_id, true );
	wp_delete_post( $other_id, true );
}
