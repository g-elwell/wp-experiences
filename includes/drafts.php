<?php
/**
 * Draft authoring service.
 *
 * @package WPExperiences
 */

namespace WPExperiences;

/**
 * Whether the current user can edit an existing draft.
 *
 * @param int $post_id Experience ID.
 * @return bool
 */
function can_edit_experience_draft( int $post_id ): bool {
	return 'wpex_experience' === get_post_type( $post_id )
		&& 'draft' === get_post_status( $post_id )
		&& current_user_can( 'edit_post', $post_id );
}

/**
 * Create or update a draft without publishing or executing source.
 *
 * @param int    $post_id Experience ID, or zero to create.
 * @param string $title   Unslashed title.
 * @param string $html    Unslashed self-contained HTML.
 * @return int|\WP_Error
 */
function save_experience_draft( int $post_id, string $title, string $html ): int|\WP_Error {
	if ( ! current_user_can( 'edit_wpex_experiences' ) || ( 0 !== $post_id && ! can_edit_experience_draft( $post_id ) ) ) {
		return new \WP_Error( 'wpex_forbidden', __( 'Cannot edit this experience.', 'wp-experiences' ) );
	}

	$title  = sanitize_text_field( $title );
	$source = array( 'index.html' => $html );

	// Do not discard files from an existing multi-file experience.
	if ( 0 !== $post_id ) {
		$existing = get_post_meta( $post_id, '_wpex_source', true );
		if ( is_array( $existing ) && array_diff_key( $existing, $source ) ) {
			return new \WP_Error( 'wpex_multi_file', __( 'Multi-file experiences cannot be edited in this editor yet.', 'wp-experiences' ) );
		}
	}

	if ( '' === $title || ! validate_experience_source( $source ) ) {
		return new \WP_Error( 'wpex_invalid_draft', __( 'A title and valid HTML source are required.', 'wp-experiences' ) );
	}

	$creating = 0 === $post_id;
	if ( $creating ) {
		$created = wp_insert_post(
			array(
				'post_type'   => 'wpex_experience',
				'post_status' => 'draft',
				'post_title'  => wp_slash( $title ),
			),
			true
		);
		if ( is_wp_error( $created ) ) {
			return $created;
		}
		if ( $created <= 0 ) {
			return new \WP_Error( 'wpex_create_failed', __( 'Could not create experience draft.', 'wp-experiences' ) );
		}
		$post_id = $created;
	}

	$saved = save_experience_source( $post_id, $source );
	if ( is_wp_error( $saved ) ) {
		if ( $creating ) {
			wp_delete_post( $post_id, true );
		}
		return $saved;
	}

	if ( ! $creating && get_post_field( 'post_title', $post_id, 'raw' ) !== $title ) {
		$updated = wp_update_post(
			array(
				'ID'         => $post_id,
				'post_title' => wp_slash( $title ),
			),
			true
		);
		if ( is_wp_error( $updated ) || $updated <= 0 ) {
			return new \WP_Error( 'wpex_title_failed', __( 'Source saved, but the title could not be updated.', 'wp-experiences' ) );
		}
	}

	return $post_id;
}
