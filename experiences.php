<?php
/**
 * Plugin Name: WP Experiences
 * Description: Portable interactive experiences for WordPress.
 * Version: 0.1.0
 * Text Domain: wp-experiences
 *
 * @package WPExperiences
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/includes/storage.php';

add_action( 'init', 'WPExperiences\\register_experience_post_type' );

register_activation_hook( __FILE__, 'WPExperiences\\grant_experience_capabilities' );
