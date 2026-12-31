<?php
/**
 * Register and render the generic Experience block.
 *
 * @package WPExperiences
 */

namespace WPExperiences;

/**
 * Register the block and its independent editor/runtime assets.
 *
 * @return void
 */
function register_experience_block(): void {
	$plugin = dirname( __DIR__ ) . '/experiences.php';
	$editor = dirname( __DIR__ ) . '/build/block-editor.js';
	$view   = dirname( __DIR__ ) . '/build/view.js';

	if ( ! is_file( $editor ) || ! is_file( $view ) ) {
		return;
	}
	$editor_url = plugins_url( 'build/block-editor.js', $plugin );
	$view_url   = plugins_url( 'build/view.js', $plugin );
	if ( '' === $editor_url || '' === $view_url ) {
		return;
	}

	wp_register_script(
		'wpex-block-editor',
		$editor_url,
		array( 'wp-blocks', 'wp-block-editor', 'wp-components', 'wp-element', 'wp-i18n' ),
		(string) filemtime( $editor ),
		true
	);
	wp_register_script( 'wpex-block-view', $view_url, array(), (string) filemtime( $view ), true );

	register_block_type( __DIR__ . '/blocks/experience', array( 'render_callback' => __NAMESPACE__ . '\\render_experience_block' ) );

	wp_set_script_translations( 'wpex-block-editor', 'wp-experiences' );
}

/**
 * Provide only published identities/titles to the authenticated editor.
 *
 * @return void
 */
function enqueue_experience_block_choices(): void {
	if ( ! current_user_can( 'edit_posts' ) && ! current_user_can( 'edit_pages' ) ) {
		return;
	}

	$choices = wp_json_encode( list_published_experiences(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );
	if ( false !== $choices ) {
		wp_add_inline_script( 'wpex-block-editor', 'window.wpexPublishedExperiences = ' . $choices . ';', 'before' );
	}
}

/**
 * Render a stable released Experience. Candidate source is never rendered.
 *
 * @param array<string,mixed> $attributes Block attributes.
 * @return string
 */
function render_experience_block( array $attributes ): string {
	$id = $attributes['experienceId'] ?? 0;
	if ( ! is_int( $id ) || $id <= 0 ) {
		return '';
	}

	$release = get_experience_release( $id );
	if ( null === $release ) {
		return render_unavailable_experience();
	}

	$mount_id = 'wpex-release-' . wp_generate_uuid4();
	$payload  = wp_json_encode(
		array(
			'mountId' => $mount_id,
			'title'   => $release['title'],
			'source'  => $release['source'],
		),
		JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
	);
	if ( false === $payload || wp_script_is( 'wpex-block-view', 'done' )
		|| ! wp_add_inline_script( 'wpex-block-view', '(window.wpexReleaseQueue ??= []).push(' . $payload . ');', 'before' ) ) {
		return render_unavailable_experience();
	}

	$wrapper = get_block_wrapper_attributes( array( 'id' => $mount_id ) );

	return sprintf(
		'<div %1$s><details class="wpex-runtime-fallback" open><summary>%2$s</summary><p>%3$s</p></details></div>',
		$wrapper,
		esc_html__( 'Experience not working?', 'wp-experiences' ),
		esc_html__( 'This interactive experience requires JavaScript. If it does not load, your browser or the site may be blocking it.', 'wp-experiences' )
	);
}

/**
 * Render a reader-facing status when a selected Experience cannot be delivered.
 *
 * @return string
 */
function render_unavailable_experience(): string {
	return sprintf(
		'<div %1$s><p>%2$s</p></div>',
		get_block_wrapper_attributes(),
		esc_html__( 'This interactive experience is unavailable.', 'wp-experiences' )
	);
}
