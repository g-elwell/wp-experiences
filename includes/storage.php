<?php
/**
 * Experience storage registration.
 *
 * @package WPExperiences
 */

namespace WPExperiences;

/**
 * Register the private experience library.
 *
 * Source editing and publication are deliberately not exposed until their
 * permission checks and validation are implemented.
 *
 * @return void
 */
function register_experience_post_type(): void {
	register_post_type(
		'wpex_experience',
		array(
			'labels'              => array(
				'name'          => __( 'Experiences', 'wp-experiences' ),
				'singular_name' => __( 'Experience', 'wp-experiences' ),
			),
			'public'              => false,
			'publicly_queryable'  => false,
			'exclude_from_search' => true,
			'show_ui'             => false,
			'show_in_rest'        => false,
			'rewrite'             => false,
			'query_var'           => false,
			'supports'            => array( 'title', 'revisions', 'custom-fields' ),
			'capability_type'     => array( 'wpex_experience', 'wpex_experiences' ),
			'map_meta_cap'        => true,
		)
	);
	register_post_meta(
		'wpex_experience',
		'_wpex_source',
		array(
			'type'              => 'object',
			'single'            => true,
			'show_in_rest'      => false,
			'revisions_enabled' => true,
			'auth_callback'     => static function ( $allowed, $key, $post_id ): bool {
				return current_user_can( 'edit_post', (int) $post_id );
			},
		)
	);
	register_post_meta(
		'wpex_experience',
		'_wpex_release',
		array(
			'type'              => 'object',
			'single'            => true,
			'show_in_rest'      => false,
			'revisions_enabled' => false,
			'auth_callback'     => static function ( $allowed, $key, $post_id ): bool {
				return current_user_can( 'publish_wpex_experiences' ) && current_user_can( 'edit_post', (int) $post_id );
			},
		)
	);
}

/**
 * Grant experience management capabilities to administrators on activation.
 *
 * @return void
 */
function grant_experience_capabilities(): void {
	$role = get_role( 'administrator' );
	if ( ! $role ) {
		return;
	}

	register_experience_post_type();
	$post_type = get_post_type_object( 'wpex_experience' );
	if ( ! $post_type ) {
		return;
	}

	foreach ( (array) $post_type->cap as $capability ) {
		if ( is_string( $capability ) && str_ends_with( $capability, '_wpex_experiences' ) ) {
			$role->add_cap( $capability );
		}
	}
}

/**
 * Validate browser-ready source without rewriting executable text.
 *
 * @param mixed $source Candidate single-document source map.
 * @return bool
 */
function validate_experience_source( mixed $source ): bool {
	if ( ! is_array( $source ) || 1 !== count( $source ) || ! isset( $source['index.html'] ) || ! is_string( $source['index.html'] ) || '' === trim( $source['index.html'] ) ) {
		return false;
	}

	$html = $source['index.html'];

	return strlen( $html ) <= 2 * 1024 * 1024
		&& ! str_contains( $html, "\0" )
		&& 1 === preg_match( '//u', $html );
}

/**
 * Save validated source for an authorised editor.
 *
 * @param int   $post_id Experience ID.
 * @param mixed $source  Candidate source.
 * @return true|\WP_Error
 */
function save_experience_source( int $post_id, mixed $source ): true|\WP_Error {
	if ( 'wpex_experience' !== get_post_type( $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
		return new \WP_Error( 'wpex_forbidden', __( 'Cannot edit this experience.', 'wp-experiences' ) );
	}

	if ( ! validate_experience_source( $source ) || ! is_array( $source ) ) {
		return new \WP_Error( 'wpex_invalid_source', __( 'Invalid experience source.', 'wp-experiences' ) );
	}

	$previous = get_post_meta( $post_id, '_wpex_source', true );
	// Legacy multi-file records must not lose source through a single-file write.
	if ( is_array( $previous ) && array_diff_key( $previous, array( 'index.html' => '' ) ) ) {
		return new \WP_Error( 'wpex_multi_file', __( 'Legacy multi-file experiences must be converted separately before editing.', 'wp-experiences' ) );
	}
	if ( $previous === $source ) {
		return true;
	}

	// WordPress unslashes metadata on write. Preserve original source bytes.
	if ( false === update_post_meta( $post_id, '_wpex_source', wp_slash( $source ) ) ) {
		return new \WP_Error( 'wpex_save_failed', __( 'Could not save experience source.', 'wp-experiences' ) );
	}

	wp_save_post_revision( $post_id );
	return true;
}
