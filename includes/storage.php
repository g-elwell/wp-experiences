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
		'wp_experience',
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
			'capability_type'     => array( 'wp_experience', 'wp_experiences' ),
			'map_meta_cap'        => true,
		)
	);
}
