<?php
/**
 * Saved source publication and block integration through WP-CLI eval-file.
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

$sample   = "<!doctype html>\r\n<p>Published source</p><script>window.releaseProbe = true;</script>";
$draft_id = \WPExperiences\save_experience_draft( 0, 'Release fixture', $sample );
$other_id = \WPExperiences\save_experience_draft( 0, 'Inert fixture', '<p>Other HTML</p>' );
check( is_int( $draft_id ) && $draft_id > 0 && is_int( $other_id ) && $other_id > 0, 'F01-B09: draft fixtures created' );
if ( ! is_int( $draft_id ) || ! is_int( $other_id ) ) {
	throw new \RuntimeException( 'Release fixtures could not be created' );
}

$render = static function ( int $id ): string {
	return render_block(
		array(
			'blockName'    => 'wpex/experience',
			'attrs'        => array(
				'experienceId' => $id,
				'source'       => '<p>Forged attribute source</p>',
			),
			'innerBlocks'  => array(),
			'innerHTML'    => '',
			'innerContent' => array(),
		)
	);
};

try {
	check( null === \WPExperiences\get_experience_release( $draft_id ), 'F01-B09: no implicit release' );
	$unavailable = $render( $draft_id );
	check( str_contains( $unavailable, 'This interactive experience is unavailable.' ), 'F03-B01: unpublished candidate shows an unavailable status' );
	check( $unavailable === $render( PHP_INT_MAX ), 'F03-B01: missing release shows the same status' );

	wp_set_current_user( 0 );
	check( is_wp_error( \WPExperiences\publish_experience_release( $draft_id ) ), 'F01-B02: anonymous publication denied' );
	wp_set_current_user( $admins[0]->ID );

	$release_id = \WPExperiences\publish_experience_release( $draft_id );
	$release    = \WPExperiences\get_experience_release( $draft_id );
	check( is_string( $release_id ) && null !== $release && $release_id === $release['id'], 'F01-B09: explicit durable release identity' );
	check( 'draft' === get_post_status( $draft_id ), 'F01-B01: definition stays private' );
	check( $sample === $release['source'], 'F01-B06: source snapshot is canonical' );
	check( \WPExperiences\publish_experience_release( $draft_id ) === $release_id, 'F01-B09: unchanged approval is idempotent' );
	$entry = $release['history'][0];
	check( $entry['published_at'] > 0 && $entry['published_at'] <= time(), 'F01-B09: publication records the time it went live' );
	check( wp_is_post_revision( $entry['revision_id'] ) === $draft_id && get_metadata( 'post', $entry['revision_id'], '_wpex_source', true ) === $sample, 'F01-B09: publication records the matching saved revision' );
	check( \WPExperiences\get_experience_release( $draft_id ) === $release, 'F01-B09: repeated publication leaves history unchanged' );
	$choice = array(
		'id'    => $draft_id,
		'title' => 'Release fixture',
	);
	check( in_array( $choice, \WPExperiences\list_published_experiences(), true ), 'F01-B04: approved identity appears in picker' );
	check( ! in_array( $other_id, array_column( \WPExperiences\list_published_experiences(), 'id' ), true ), 'F01-B04: unapproved draft excluded' );

	check( \WPExperiences\save_experience_draft( $draft_id, 'Candidate changed', '<p>Unpublished candidate</p>' ) === $draft_id, 'F01-B06: candidate can still be edited' );
	check( \WPExperiences\get_experience_release( $draft_id ) === $release, 'F01-B06: edit does not mutate release' );
	update_post_meta( $draft_id, '_wpex_source', '' );
	check( is_wp_error( \WPExperiences\publish_experience_release( $draft_id ) ), 'F01-B09: invalid candidate cannot be published' );
	check( \WPExperiences\get_experience_release( $draft_id ) === $release, 'F01-B06: rejected publication preserves release' );
	update_post_meta( $draft_id, '_wpex_source', '<p>Unpublished candidate</p>' );

	wp_set_current_user( 0 );
	$html    = $render( $draft_id );
	$payload = wp_scripts()->get_inline_script_data( 'wpex-block-view', 'before' );
	check( str_contains( $html, '<details class="wpex-runtime-fallback" open><summary>' ), 'F03-B01: native reader help is open before JavaScript runs' );
	check( str_contains( $html, 'wpex-release-' ) && str_contains( $payload, 'Published source' ), 'F03-B01: anonymous render mounts approved source' );
	check( ! str_contains( $payload, '</script>' ) && ! str_contains( $html, 'Published source' ) && ! str_contains( $payload, 'Unpublished candidate' ) && ! str_contains( $payload, 'Forged attribute source' ), 'F01-B06: release delivery escapes script boundaries and omits candidate' );
	check( $unavailable === $render( $other_id ), 'F03-B01: no fallback to arbitrary candidate' );
	wp_set_current_user( $admins[0]->ID );

	$second_id = \WPExperiences\publish_experience_release( $draft_id );
	$second    = \WPExperiences\get_experience_release( $draft_id );
	check( is_string( $second_id ) && $second_id !== $release_id && null !== $second, 'F01-B09: publishing changed content creates a new release' );
	check( array_column( $second['history'], 'title' ) === array( 'Release fixture', 'Candidate changed' ), 'F01-B09: history keeps both published versions' );
	wp_delete_post_revision( $second['history'][1]['revision_id'] );
	check( \WPExperiences\get_experience_release( $draft_id ) === $second, 'F01-B06: pruning a revision preserves the live snapshot and publication history' );

	// Simulate a damaged snapshot; the renderer must not execute its contents.
	$damaged           = $release;
	$damaged['source'] = array( 'invalid' );
	update_post_meta( $draft_id, '_wpex_release', wp_slash( $damaged ) );
	check( null === \WPExperiences\get_experience_release( $draft_id ) && $unavailable === $render( $draft_id ), 'F02: unrecognised snapshot fails closed' );
} finally {
	wp_set_current_user( $admins[0]->ID );
	wp_delete_post( $draft_id, true );
	wp_delete_post( $other_id, true );
}
