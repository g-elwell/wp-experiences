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
 * Enqueue the editor styles, runtime and example-only preview.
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
		</div>
		<form class="wpex-workspace" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="wpex_save_draft">
			<input type="hidden" name="experience_id" value="<?php echo esc_attr( (string) $post_id ); ?>">
			<?php wp_nonce_field( 'wpex_save_draft_' . $post_id ); ?>
			<div class="wpex-workspace-header">
				<h2><?php echo $post_id ? esc_html__( 'Edit draft', 'wp-experiences' ) : esc_html__( 'Create draft', 'wp-experiences' ); ?></h2>
				<?php submit_button( __( 'Save draft', 'wp-experiences' ), 'primary', 'submit', false ); ?>
			</div>
			<div class="wpex-workspace-details">
				<p class="wpex-description" id="wpex-source-description"><?php esc_html_e( 'Import or paste one standalone HTML document with embedded CSS and JavaScript. Saving a draft does not execute or publish its source.', 'wp-experiences' ); ?></p>
				<label for="wpex-title"><?php esc_html_e( 'Title', 'wp-experiences' ); ?></label>
				<input type="text" id="wpex-title" name="wpex_title" required value="<?php echo esc_attr( $title ); ?>">
			</div>
			<div class="wpex-source-toolbar">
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
						<button type="button" class="button" id="wpex-insert-example" disabled><?php esc_html_e( 'Insert calculator example', 'wp-experiences' ); ?></button>
					</div>
					<p class="wpex-description" id="wpex-file-help"><?php esc_html_e( 'Clear the source field before importing another file.', 'wp-experiences' ); ?></p>
					<p id="wpex-file-status" role="status"></p>
				</div>
			</div>
			<div class="wpex-editor-panes">
				<section class="wpex-source-pane" aria-label="<?php esc_attr_e( 'Source editor', 'wp-experiences' ); ?>">
					<div class="wpex-pane-header">
						<h3><label for="wpex-html"><?php esc_html_e( 'HTML source', 'wp-experiences' ); ?></label></h3>
					</div>
					<textarea id="wpex-html" name="wpex_html" class="code" rows="20" required aria-describedby="wpex-source-description"><?php echo esc_textarea( "\n" . $html ); ?></textarea>
				</section>
				<section class="wpex-preview-pane" aria-labelledby="wpex-preview-heading" id="wpex-preview-controls"
					data-unavailable="<?php esc_attr_e( 'Interactive preview is available only for the unmodified bundled example.', 'wp-experiences' ); ?>"
					data-ready="<?php esc_attr_e( 'The bundled example is ready to preview.', 'wp-experiences' ); ?>"
					data-open="<?php esc_attr_e( 'Previewing the example without saving your draft.', 'wp-experiences' ); ?>"
					data-error="<?php esc_attr_e( 'The example preview could not start.', 'wp-experiences' ); ?>"
					data-script-error="<?php esc_attr_e( 'Preview error', 'wp-experiences' ); ?>"
					data-frame-title="<?php esc_attr_e( 'Experience example preview', 'wp-experiences' ); ?>">
					<div class="wpex-pane-header">
						<h3 id="wpex-preview-heading"><?php esc_html_e( 'Preview', 'wp-experiences' ); ?></h3>
					</div>
					<div class="wpex-preview-stage">
						<div class="wpex-toolbar-actions">
							<button type="button" class="button" id="wpex-preview-example" aria-controls="wpex-preview-viewport" disabled><?php esc_html_e( 'Preview example', 'wp-experiences' ); ?></button>
							<button type="button" class="button" id="wpex-close-preview" aria-controls="wpex-preview-viewport" disabled><?php esc_html_e( 'Close preview', 'wp-experiences' ); ?></button>
							<div id="wpex-preview-size-controls" hidden>
								<label for="wpex-preview-height"><?php esc_html_e( 'Preview height', 'wp-experiences' ); ?></label>
								<select id="wpex-preview-height" disabled>
									<option value="360"><?php esc_html_e( 'Standard', 'wp-experiences' ); ?></option>
									<option value="640"><?php esc_html_e( 'Tall', 'wp-experiences' ); ?></option>
								</select>
							</div>
						</div>
						<div id="wpex-preview-viewport" hidden></div>
						<p id="wpex-preview-status" role="status"><?php esc_html_e( 'Interactive preview is available only for the unmodified bundled example.', 'wp-experiences' ); ?></p>
					</div>
				</section>
			</div>
		</form>
		<div class="wpex-editor-footer">
			<section class="wpex-secondary-panel" aria-labelledby="wpex-drafts-heading">
				<h2 id="wpex-drafts-heading"><?php esc_html_e( 'Recent drafts', 'wp-experiences' ); ?></h2>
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
			</section>
			<?php if ( $post_id && current_user_can( 'publish_wpex_experiences' ) ) : ?>
				<section class="wpex-secondary-panel" aria-labelledby="wpex-publication-heading">
					<h2 id="wpex-publication-heading"><?php esc_html_e( 'Publication', 'wp-experiences' ); ?></h2>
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
					<p class="wpex-description"><?php esc_html_e( 'Publish the last saved example to make it available in the Experience block. Unsaved changes and subsequent draft edits do not alter the published release.', 'wp-experiences' ); ?></p>
					<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
						<input type="hidden" name="action" value="wpex_publish_release">
						<input type="hidden" name="experience_id" value="<?php echo esc_attr( (string) $post_id ); ?>">
						<?php wp_nonce_field( 'wpex_publish_release_' . $post_id ); ?>
						<button type="submit" class="button" <?php disabled( ! is_bundled_calculator( $html ) ); ?>><?php esc_html_e( 'Publish saved example', 'wp-experiences' ); ?></button>
					</form>
				</section>
			<?php endif; ?>
		</div>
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
