<?php
/**
 * Experiences administration screen and form handler.
 *
 * @package WPExperiences
 */

namespace WPExperiences;

/**
 * Register the native administrator screen.
 *
 * @return void
 */
function register_experience_menu(): void {
	add_menu_page(
		__( 'Experiences', 'wp-experiences' ),
		__( 'Experiences', 'wp-experiences' ),
		'edit_wpex_experiences',
		'wpex-experiences',
		__NAMESPACE__ . '\\render_experience_editor',
		'dashicons-layout'
	);
}

/**
 * Enqueue the editor styles, runtime and draft preview.
 *
 * @param string $hook_suffix Current admin screen.
 * @return void
 */
function enqueue_experience_preview( string $hook_suffix ): void {
	if ( 'toplevel_page_wpex-experiences' !== $hook_suffix || ! current_user_can( 'edit_wpex_experiences' ) ) {
		return;
	}

	$plugin = dirname( __DIR__ ) . '/experiences.php';
	$style  = __DIR__ . '/admin-editor.css';
	if ( is_file( $style ) ) {
		wp_enqueue_style( 'wpex-admin-editor', plugins_url( 'includes/admin-editor.css', $plugin ), array(), (string) filemtime( $style ) );
	}
	$build = dirname( __DIR__ ) . '/build/index.js';
	if ( ! is_file( $build ) ) {
		return;
	}
	wp_enqueue_script( 'wpex-admin-preview', plugins_url( 'build/index.js', $plugin ), array(), (string) filemtime( $build ), true );
}

/**
 * Get the editor URL.
 *
 * @param int $post_id Experience ID or zero for a new draft.
 * @return string
 */
function experience_editor_url( int $post_id = 0 ): string {
	$url = admin_url( 'admin.php?page=wpex-experiences' );
	return $post_id ? add_query_arg( 'experience_id', $post_id, $url ) : $url;
}

/**
 * Render the draft library and editor. Source is text only.
 *
 * @return void
 */
function render_experience_editor(): void {
	if ( ! current_user_can( 'edit_wpex_experiences' ) ) {
		wp_die( esc_html__( 'Cannot manage experiences.', 'wp-experiences' ), '', array( 'response' => 403 ) );
	}

	// Read-only selector; there is no state change on this request.
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$post_id = isset( $_GET['experience_id'] ) && is_string( $_GET['experience_id'] ) ? absint( $_GET['experience_id'] ) : 0;
	$title   = '';
	$html    = '';
	if ( $post_id ) {
		if ( ! can_edit_experience_draft( $post_id ) ) {
			wp_die( esc_html__( 'Cannot edit this experience.', 'wp-experiences' ), '', array( 'response' => 403 ) );
		}
		$source = get_post_meta( $post_id, '_wpex_source', true );
		$title  = (string) get_post_field( 'post_title', $post_id, 'raw' );
		$html   = is_string( $source ) ? $source : '';
	}

	$drafts = get_posts(
		array(
			'post_type'      => 'wpex_experience',
			'post_status'    => 'draft',
			'posts_per_page' => 50,
			'orderby'        => 'modified',
			'order'          => 'DESC',
			'fields'         => 'ids',
		)
	);
	?>
	<div class="wrap wpex-editor">
		<div class="wpex-page-header">
			<h1><?php esc_html_e( 'Experiences', 'wp-experiences' ); ?></h1>
			<a class="button" href="<?php echo esc_url( experience_editor_url() ); ?>"><?php esc_html_e( 'New experience', 'wp-experiences' ); ?></a>
			<details class="wpex-draft-menu">
				<summary class="button"><?php esc_html_e( 'Recent drafts', 'wp-experiences' ); ?></summary>
				<div class="wpex-draft-popover">
					<?php $has_drafts = false; ?>
					<ul class="wpex-draft-list">
						<?php foreach ( $drafts as $draft_id ) : ?>
							<?php if ( can_edit_experience_draft( $draft_id ) ) : ?>
								<?php $has_drafts = true; ?>
								<li><a href="<?php echo esc_url( experience_editor_url( $draft_id ) ); ?>" aria-current="<?php echo esc_attr( $draft_id === $post_id ? 'page' : 'false' ); ?>"><?php echo esc_html( get_the_title( $draft_id ) ); ?></a></li>
							<?php endif; ?>
						<?php endforeach; ?>
					</ul>
					<?php if ( ! $has_drafts ) : ?>
						<p class="wpex-description"><?php esc_html_e( 'No drafts yet. Save an experience to find it here.', 'wp-experiences' ); ?></p>
					<?php endif; ?>
				</div>
			</details>
		</div>
		<div class="wpex-workspace-header">
			<div class="wpex-workspace-details">
				<label for="wpex-title"><?php esc_html_e( 'Title', 'wp-experiences' ); ?></label>
				<input form="wpex-draft-form" type="text" id="wpex-title" name="wpex_title" required value="<?php echo esc_attr( $title ); ?>">
			</div>
			<div class="wpex-workspace-actions">
				<button form="wpex-draft-form" type="submit" class="button <?php echo $post_id && current_user_can( 'publish_wpex_experiences' ) ? 'button-secondary' : 'button-primary'; ?>"><?php esc_html_e( 'Save draft', 'wp-experiences' ); ?></button>
				<?php if ( $post_id && current_user_can( 'publish_wpex_experiences' ) ) : ?>
					<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
						<input type="hidden" name="action" value="wpex_publish_release">
						<input type="hidden" name="experience_id" value="<?php echo esc_attr( (string) $post_id ); ?>">
						<?php wp_nonce_field( 'wpex_publish_release_' . $post_id ); ?>
						<button type="submit" class="button button-primary" aria-describedby="wpex-publish-help" <?php disabled( ! validate_experience_source( $html ) ); ?>><?php esc_html_e( 'Publish saved HTML', 'wp-experiences' ); ?></button>
					</form>
				<?php endif; ?>
			</div>
			<?php if ( $post_id && current_user_can( 'publish_wpex_experiences' ) ) : ?>
				<div class="wpex-publication">
					<?php $release = get_experience_release( $post_id ); ?>
					<p id="wpex-release-status">
						<?php
						if ( null === $release ) {
							esc_html_e( 'Not published.', 'wp-experiences' );
						} else {
							/* translators: %s is the published Experience title. */
							printf( esc_html__( 'Published: %s', 'wp-experiences' ), esc_html( $release['title'] ) );
						}
						?>
					</p>
					<p id="wpex-publish-help" class="wpex-description"><?php esc_html_e( 'Publishing uses the last saved draft.', 'wp-experiences' ); ?></p>
				</div>
			<?php endif; ?>
		</div>
		<form id="wpex-draft-form" class="wpex-workspace" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="wpex_save_draft">
			<input type="hidden" name="experience_id" value="<?php echo esc_attr( (string) $post_id ); ?>">
			<?php wp_nonce_field( 'wpex_save_draft_' . $post_id ); ?>
			<div class="wpex-editor-panes">
				<section class="wpex-source-pane" aria-label="<?php esc_attr_e( 'Source editor', 'wp-experiences' ); ?>">
					<div class="wpex-pane-header">
						<h3><label for="wpex-html"><?php esc_html_e( 'HTML source', 'wp-experiences' ); ?></label></h3>
					</div>
					<div class="wpex-source-toolbar">
						<p class="wpex-description" id="wpex-source-description"><?php esc_html_e( 'Paste a standalone HTML document with inline CSS and JavaScript, or import an HTML file.', 'wp-experiences' ); ?></p>
						<div id="wpex-file-controls"
							data-invalid="<?php esc_attr_e( 'Choose a non-empty UTF-8 HTML file up to 2 MiB.', 'wp-experiences' ); ?>"
							data-not-empty="<?php esc_attr_e( 'Clear the source field before importing another file.', 'wp-experiences' ); ?>"
							data-imported="<?php esc_attr_e( 'HTML imported into the editor. Save the draft to keep it.', 'wp-experiences' ); ?>">
							<div class="wpex-toolbar-actions">
								<div class="wpex-file-input">
									<label for="wpex-import-html"><?php esc_html_e( 'Import HTML file', 'wp-experiences' ); ?></label>
									<input id="wpex-import-html" type="file" accept=".html,.htm,text/html" aria-describedby="wpex-file-help" disabled>
								</div>
								<button type="button" class="button" id="wpex-export-html" disabled><?php esc_html_e( 'Download HTML', 'wp-experiences' ); ?></button>
							</div>
							<p class="wpex-description" id="wpex-file-help"><?php esc_html_e( 'Clear the source field before importing another file.', 'wp-experiences' ); ?></p>
							<p id="wpex-file-status" role="status"></p>
						</div>
					</div>
					<textarea id="wpex-html" name="wpex_html" class="code" rows="20" required aria-describedby="wpex-source-description"><?php echo esc_textarea( "\n" . $html ); ?></textarea>
				</section>
				<section class="wpex-preview-pane" aria-labelledby="wpex-preview-heading" id="wpex-preview-controls"
					data-unavailable="<?php esc_attr_e( 'Add HTML to preview this Experience.', 'wp-experiences' ); ?>"
					data-ready="<?php esc_attr_e( 'Updating preview…', 'wp-experiences' ); ?>"
					data-open="<?php esc_attr_e( 'Previewing the HTML without saving your draft.', 'wp-experiences' ); ?>"
					data-error="<?php esc_attr_e( 'The preview could not start.', 'wp-experiences' ); ?>"
					data-script-error="<?php esc_attr_e( 'Preview error', 'wp-experiences' ); ?>"
					data-frame-title="<?php esc_attr_e( 'Experience preview', 'wp-experiences' ); ?>">
					<div class="wpex-pane-header">
						<h3 id="wpex-preview-heading"><?php esc_html_e( 'Preview', 'wp-experiences' ); ?></h3>
					</div>
					<div class="wpex-preview-stage">
						<div id="wpex-preview-viewport" hidden></div>
						<p id="wpex-preview-status" role="status"><?php esc_html_e( 'Add HTML to preview this Experience.', 'wp-experiences' ); ?></p>
					</div>
				</section>
			</div>
		</form>
	</div>
	<?php
}

/**
 * Handle a nonce-protected draft save.
 *
 * @return void
 */
function handle_experience_draft_save(): void {
	if ( ! current_user_can( 'edit_wpex_experiences' ) ) {
		wp_die( esc_html__( 'Cannot manage experiences.', 'wp-experiences' ), '', array( 'response' => 403 ) );
	}

	// The ID is needed to select the nonce action; no write precedes verification.
	// phpcs:ignore WordPress.Security.NonceVerification.Missing
	$post_id = isset( $_POST['experience_id'] ) && is_string( $_POST['experience_id'] ) ? absint( $_POST['experience_id'] ) : 0;
	check_admin_referer( 'wpex_save_draft_' . $post_id );
	if ( ! isset( $_POST['wpex_title'], $_POST['wpex_html'] ) || ! is_string( $_POST['wpex_title'] ) || ! is_string( $_POST['wpex_html'] ) ) {
		wp_die( esc_html__( 'A title and HTML source are required.', 'wp-experiences' ), '', array( 'response' => 400 ) );
	}

	$title = sanitize_text_field( wp_unslash( $_POST['wpex_title'] ) );
	// Exact executable source is validated by the service and never rendered in host DOM.
	// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
	$html   = wp_unslash( $_POST['wpex_html'] );
	$result = save_experience_draft( $post_id, $title, $html );
	if ( is_wp_error( $result ) ) {
		wp_die( esc_html( $result->get_error_message() ), '', array( 'response' => 400 ) );
	}

	wp_safe_redirect( experience_editor_url( $result ) );
	exit;
}

/**
 * Explicitly publish the saved candidate, never the submitted editor text.
 *
 * @return void
 */
function handle_experience_release_publish(): void {
	if ( ! current_user_can( 'publish_wpex_experiences' ) ) {
		wp_die( esc_html__( 'Cannot publish experiences.', 'wp-experiences' ), '', array( 'response' => 403 ) );
	}

	// Read the ID to select the nonce action before performing any write.
	// phpcs:ignore WordPress.Security.NonceVerification.Missing
	$post_id = isset( $_POST['experience_id'] ) && is_string( $_POST['experience_id'] ) ? absint( $_POST['experience_id'] ) : 0;
	check_admin_referer( 'wpex_publish_release_' . $post_id );
	$result = publish_experience_release( $post_id );
	if ( is_wp_error( $result ) ) {
		wp_die( esc_html( $result->get_error_message() ), '', array( 'response' => 400 ) );
	}

	wp_safe_redirect( experience_editor_url( $post_id ) );
	exit;
}
