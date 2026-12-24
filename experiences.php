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
require_once __DIR__ . '/includes/drafts.php';
require_once __DIR__ . '/includes/releases.php';
require_once __DIR__ . '/includes/blocks.php';
require_once __DIR__ . '/includes/admin.php';

add_action( 'init', 'WPExperiences\\register_experience_post_type' );
add_action( 'init', 'WPExperiences\\register_experience_block' );

register_activation_hook( __FILE__, 'WPExperiences\\grant_experience_capabilities' );

add_action( 'admin_menu', 'WPExperiences\\register_experience_menu' );
add_action( 'admin_enqueue_scripts', 'WPExperiences\\enqueue_experience_preview' );
add_action( 'admin_post_wpex_save_draft', 'WPExperiences\\handle_experience_draft_save' );
add_action( 'admin_post_wpex_publish_release', 'WPExperiences\\handle_experience_release_publish' );
add_action( 'enqueue_block_editor_assets', 'WPExperiences\\enqueue_experience_block_choices' );
