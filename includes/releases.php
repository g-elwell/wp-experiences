<?php
/**
 * Explicit release snapshots for published Experiences.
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
 * Read the current explicit release without exposing the candidate.
 *
 * Release metadata is not revision-enabled. A corrupt or unsupported
 * snapshot fails closed.
 *
 * @param int $post_id Experience ID.
 * @return array{id:string,title:string,source:string,history:list<array{title:string,revision_id:int,published_at:int}>}|null
 */
function get_experience_release( int $post_id ): ?array {
	if ( 'wpex_experience' !== get_post_type( $post_id ) || 'draft' !== get_post_status( $post_id ) ) {
		return null;
	}

	$release = get_post_meta( $post_id, '_wpex_release', true );
	if ( ! is_array( $release )
		|| ! isset( $release['id'], $release['title'], $release['source'] )
		|| ! is_string( $release['id'] ) || '' === $release['id']
		|| ! is_string( $release['title'] ) || '' === $release['title']
		|| ! is_string( $release['source'] ) || ! validate_experience_source( $release['source'] ) ) {
		return null;
	}

	$history = array();
	foreach ( is_array( $release['history'] ?? null ) ? $release['history'] : array() as $entry ) {
		if ( is_array( $entry )
			&& is_string( $entry['title'] ?? null )
			&& is_int( $entry['revision_id'] ?? null )
			&& is_int( $entry['published_at'] ?? null )
			&& $entry['published_at'] > 0 ) {
			$history[] = array(
				'title'        => $entry['title'],
				'revision_id'  => $entry['revision_id'],
				'published_at' => $entry['published_at'],
			);
		}
	}

	return array(
		'id'      => $release['id'],
		'title'   => $release['title'],
		'source'  => $release['source'],
		'history' => $history,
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

	$source = get_post_meta( $post_id, '_wpex_source', true );
	$title  = (string) get_post_field( 'post_title', $post_id, 'raw' );
	if ( ! is_string( $source ) || ! validate_experience_source( $source ) || '' === $title ) {
		return new \WP_Error( 'wpex_not_publishable', __( 'Save valid HTML and a title before publishing.', 'wp-experiences' ) );
	}

	$previous = get_experience_release( $post_id );
	if ( null !== $previous && $previous['title'] === $title && $previous['source'] === $source ) {
		return $previous['id'];
	}

	$revision_id = 0;
	foreach ( wp_get_post_revisions( $post_id ) as $revision ) {
		if ( $revision instanceof \WP_Post && ! wp_is_post_autosave( $revision )
			&& $revision->post_title === $title
			&& get_metadata( 'post', $revision->ID, '_wpex_source', true ) === $source ) {
			$revision_id = $revision->ID;
			break;
		}
	}

	$history   = $previous['history'] ?? array();
	$history[] = array(
		'title'        => $title,
		'revision_id'  => $revision_id,
		'published_at' => time(),
	);
	$release   = array(
		'id'      => wp_generate_uuid4(),
		'title'   => $title,
		'source'  => $source,
		'history' => $history,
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
