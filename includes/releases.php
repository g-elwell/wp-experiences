<?php
/**
 * Explicit release snapshots for the curated demo.
 *
 * @package WPExperiences
 */

namespace WPExperiences;

const BUNDLED_CALCULATOR_ID = 'discount-calculator-v1';

/**
 * Read the immutable, repository-owned calculator artifact.
 *
 * @return string Empty when the bundled artifact is unavailable.
 */
function bundled_calculator_source(): string {
	$example = wp_json_file_decode( __DIR__ . '/examples/discount-calculator.json', array( 'associative' => true ) );
	if ( ! is_array( $example ) || BUNDLED_CALCULATOR_ID !== ( $example['id'] ?? null ) || ! isset( $example['source'] ) || ! is_string( $example['source'] ) ) {
		return '';
	}

	return $example['source'];
}

/**
 * Check the temporary curated-source gate, not a general source validator.
 *
 * HTML textareas normalise line endings on read and submit. No other
 * differences from the bundled artifact are permitted.
 *
 * @param mixed $source Saved source map.
 * @return bool
 */
function is_bundled_calculator( mixed $source ): bool {
	$bundled = bundled_calculator_source();
	return '' !== $bundled
		&& is_array( $source )
		&& 1 === count( $source )
		&& isset( $source['index.html'] )
		&& is_string( $source['index.html'] )
		&& str_replace( array( "\r\n", "\r" ), "\n", $source['index.html'] ) === $bundled;
}

/**
 * Read the current explicit release without exposing the candidate.
 *
 * Release metadata is not revision-enabled. A corrupt or unsupported
 * snapshot fails closed; only the versioned bundled artifact may render.
 *
 * @param int $post_id Experience ID.
 * @return array{id:string,example:string,title:string,source:array{'index.html':string}}|null
 */
function get_experience_release( int $post_id ): ?array {
	if ( 'wpex_experience' !== get_post_type( $post_id ) || 'draft' !== get_post_status( $post_id ) ) {
		return null;
	}

	$release = get_post_meta( $post_id, '_wpex_release', true );
	$source  = bundled_calculator_source();
	if ( ! is_array( $release ) || '' === $source
		|| ! isset( $release['id'], $release['title'], $release['example'], $release['source'] )
		|| ! is_string( $release['id'] ) || '' === $release['id']
		|| ! is_string( $release['title'] ) || '' === $release['title']
		|| BUNDLED_CALCULATOR_ID !== $release['example']
		|| array( 'index.html' => $source ) !== $release['source'] ) {
		return null;
	}

	return array(
		'id'      => $release['id'],
		'example' => BUNDLED_CALCULATOR_ID,
		'title'   => $release['title'],
		'source'  => array( 'index.html' => $source ),
	);
}

/**
 * Approve the saved candidate as the current stable release.
 *
 * @param int $post_id Experience ID.
 * @return string|\WP_Error Release identity or failure.
 */
function publish_experience_release( int $post_id ): string|\WP_Error {
	if ( ! current_user_can( 'publish_wpex_experiences' ) || ! can_edit_experience_draft( $post_id ) ) {
		return new \WP_Error( 'wpex_forbidden', __( 'Cannot publish this experience.', 'wp-experiences' ) );
	}

	$candidate = get_post_meta( $post_id, '_wpex_source', true );
	$source    = bundled_calculator_source();
	$title     = (string) get_post_field( 'post_title', $post_id, 'raw' );
	if ( ! is_bundled_calculator( $candidate ) || '' === $source || '' === $title ) {
		return new \WP_Error( 'wpex_not_publishable', __( 'Only the unmodified bundled example can be published in this preview.', 'wp-experiences' ) );
	}

	$previous = get_experience_release( $post_id );
	if ( null !== $previous && $previous['title'] === $title && $previous['source']['index.html'] === $source ) {
		return $previous['id'];
	}

	$release = array(
		'id'      => wp_generate_uuid4(),
		'example' => BUNDLED_CALCULATOR_ID,
		'title'   => $title,
		'source'  => array( 'index.html' => $source ),
	);
	if ( false === update_post_meta( $post_id, '_wpex_release', wp_slash( $release ) ) ) {
		return new \WP_Error( 'wpex_publish_failed', __( 'Could not publish the experience.', 'wp-experiences' ) );
	}

	return $release['id'];
}

/**
 * List approved release identities and titles for the editor picker.
 *
 * @return list<array{id:int,title:string}>
 */
function list_published_experiences(): array {
	$ids = get_posts(
		array(
			'post_type'      => 'wpex_experience',
			'post_status'    => 'draft',
			'posts_per_page' => 100,
			'meta_key'       => '_wpex_release', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- The private demo library has a bounded picker.
			'orderby'        => 'modified',
			'order'          => 'DESC',
			'fields'         => 'ids',
		)
	);

	$choices = array();
	foreach ( $ids as $id ) {
		$id      = (int) $id;
		$release = get_experience_release( $id );
		if ( null !== $release ) {
			$choices[] = array(
				'id'    => $id,
				'title' => $release['title'],
			);
		}
	}

	return $choices;
}
