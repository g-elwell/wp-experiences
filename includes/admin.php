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
	$parent = 'edit.php?post_type=wpex_experience';
	remove_submenu_page( $parent, 'post-new.php?post_type=wpex_experience' );
	add_submenu_page(
		$parent,
		__( 'Experience editor', 'wp-experiences' ),
		__( 'Add Experience', 'wp-experiences' ),
		'edit_wpex_experiences',
		'wpex-experiences',
		__NAMESPACE__ . '\render_experience_editor'
	);
}

/**
 * Route native Add New and Edit links to the custom editor.
 */
function route_experience_editor(): void {
	$screen = get_current_screen();
	if ( ! $screen ) {
		return;
	}
	// Read-only selection on the native editor route.
	// phpcs:disable WordPress.Security.NonceVerification.Recommended
	$action = isset( $_GET['action'] ) && is_string( $_GET['action'] ) ? sanitize_key( $_GET['action'] ) : 'edit';
	$id     = isset( $_GET['post'] ) && is_string( $_GET['post'] ) ? absint( $_GET['post'] ) : 0;
	// phpcs:enable WordPress.Security.NonceVerification.Recommended
	if ( 'edit' === $action && 'wpex_experience' === ( $id ? get_post_type( $id ) : $screen->post_type ) ) {
		wp_safe_redirect( experience_editor_url( $id ) );
		exit;
	}
}

/**
 * Add the release status to the native list columns.
 *
 * @param array<string,string> $columns Native columns.
 * @return array<string,string>
 */
function experience_list_columns( array $columns ): array {
	$columns['wpex_release'] = __( 'Release', 'wp-experiences' );
	return $columns;
}

/**
 * Render a release status in the native list.
 *
 * @param string $column Column key.
 * @param int    $id     Experience ID.
 */
function render_experience_list_column( string $column, int $id ): void {
	if ( 'wpex_release' !== $column ) {
		return;
	}
	if ( null === get_experience_release( $id ) ) {
		esc_html_e( 'Not published', 'wp-experiences' );
	} else {
		esc_html_e( 'Published', 'wp-experiences' );
	}
}

/**
 * Keep edits on the validated custom editor path.
 *
 * @param array<string,string> $actions Native row actions.
 * @param \WP_Post             $post    Current row.
 * @return array<string,string>
 */
function experience_row_actions( array $actions, \WP_Post $post ): array {
	if ( 'wpex_experience' === $post->post_type ) {
		unset( $actions['inline hide-if-no-js'] );
	}
	return $actions;
}

/**
 * Remove the native bulk edit action from the Experience list.
 *
 * @param array<string,string> $actions Bulk actions.
 * @return array<string,string>
 */
function experience_bulk_actions( array $actions ): array {
	unset( $actions['edit'] );
	return $actions;
}

/**
 * Enqueue the editor styles, runtime and draft preview.
 *
 * @param string $hook_suffix Current admin screen.
 * @return void
 */
function enqueue_experience_preview( string $hook_suffix ): void {
	if ( ! str_ends_with( $hook_suffix, '_page_wpex-experiences' ) || ! current_user_can( 'edit_wpex_experiences' ) ) {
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
	$url = admin_url( 'edit.php?post_type=wpex_experience&page=wpex-experiences' );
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

	$release           = $post_id ? get_experience_release( $post_id ) : null;
	$can_publish_saved = validate_experience_source( $html );
	$is_saved          = 0 !== $post_id;
	$autosave          = $is_saved ? wp_get_post_autosave( $post_id, get_current_user_id() ) : false;
	$autosaved_source  = $autosave ? get_metadata( 'post', $autosave->ID, '_wpex_source', true ) : '';
	$has_recovery      = $autosave && is_string( $autosaved_source )
		&& ( $autosave->post_title !== $title || $autosaved_source !== $html );
	// Read-only switch for loading the current user's autosave.
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended
	if ( $has_recovery && isset( $_GET['recover'] ) ) {
		$title        = $autosave->post_title;
		$html         = $autosaved_source;
		$has_recovery = false;
	}
	?>
	<div class="wrap wpex-editor">
		<div class="wpex-page-header">
			<h1><?php esc_html_e( 'Experience editor', 'wp-experiences' ); ?></h1>
			<a class="button" href="<?php echo esc_url( admin_url( 'edit.php?post_type=wpex_experience' ) ); ?>"><?php esc_html_e( 'All experiences', 'wp-experiences' ); ?></a>
		</div>
		<?php if ( $has_recovery ) : ?>
			<p><a href="<?php echo esc_url( add_query_arg( 'recover', '1', experience_editor_url( $post_id ) ) ); ?>"><?php esc_html_e( 'Recover autosaved changes', 'wp-experiences' ); ?></a></p>
		<?php endif; ?>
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
						<button type="submit" class="button button-primary" aria-describedby="wpex-publish-help" <?php disabled( ! $can_publish_saved ); ?>><?php esc_html_e( 'Publish saved HTML', 'wp-experiences' ); ?></button>
					</form>
				<?php endif; ?>
			</div>
			<?php if ( $post_id && current_user_can( 'publish_wpex_experiences' ) ) : ?>
				<div class="wpex-publication">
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
		<form id="wpex-draft-form" class="wpex-workspace"
			data-autosave-nonce="<?php echo esc_attr( wp_create_nonce( 'wpex_autosave' ) ); ?>"
			data-autosave-saved="<?php esc_attr_e( 'Autosaved.', 'wp-experiences' ); ?>"
			data-autosave-error="<?php esc_attr_e( 'Autosave failed. Use Save draft to keep your changes.', 'wp-experiences' ); ?>" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="wpex_save_draft">
			<input type="hidden" name="experience_id" value="<?php echo esc_attr( (string) $post_id ); ?>">
			<?php wp_nonce_field( 'wpex_save_draft_' . $post_id ); ?>
			<p id="wpex-autosave-status" class="wpex-autosave-status" role="status"></p>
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
		<?php if ( $release && $release['history'] ) : ?>
			<section aria-labelledby="wpex-publication-history">
				<h2 id="wpex-publication-history"><?php esc_html_e( 'Publication history', 'wp-experiences' ); ?></h2>
				<ol>
					<?php foreach ( array_reverse( $release['history'] ) as $entry ) : ?>
						<li>
							<?php
							$format = get_option( 'date_format' ) . ' ' . get_option( 'time_format' );
							printf(
								/* translators: 1: Published experience title, 2: Publication date and time. */
								esc_html__( '%1$s, published %2$s', 'wp-experiences' ),
								esc_html( $entry['title'] ),
								esc_html( (string) wp_date( $format, $entry['published_at'] ) )
							);
							if ( $entry['revision_id'] && wp_is_post_revision( $entry['revision_id'] ) === $post_id ) {
								printf(
									/* translators: %s: WordPress revision ID. */
									' <span>' . esc_html__( '(revision %s)', 'wp-experiences' ) . '</span>',
									esc_html( (string) $entry['revision_id'] )
								);
							}
							?>
						</li>
					<?php endforeach; ?>
				</ol>
			</section>
		<?php endif; ?>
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

	$autosave = wp_get_post_autosave( $result, get_current_user_id() );
	if ( $autosave ) {
		wp_delete_post_revision( $autosave->ID );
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

/**
 * Store an editor autosave using WordPress's per-author autosave revision.
 */
function handle_experience_autosave(): void {
	check_ajax_referer( 'wpex_autosave' );
	if ( ! current_user_can( 'edit_wpex_experiences' ) ) {
		wp_send_json_error( null, 403 );
	}

	$id    = isset( $_POST['experience_id'] ) && is_string( $_POST['experience_id'] ) ? absint( $_POST['experience_id'] ) : 0;
	$title = isset( $_POST['wpex_title'] ) && is_string( $_POST['wpex_title'] ) ? sanitize_text_field( wp_unslash( $_POST['wpex_title'] ) ) : '';
	// Preserve executable source bytes after validation.
	// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
	$html = isset( $_POST['wpex_html'] ) && is_string( $_POST['wpex_html'] ) ? wp_unslash( $_POST['wpex_html'] ) : '';
	if ( $id && ! can_edit_experience_draft( $id ) ) {
		wp_send_json_error( null, 403 );
	}
	if ( '' === $title || ! validate_experience_source( $html ) ) {
		wp_send_json_error( null, 400 );
	}

	if ( 0 === $id ) {
		$created = save_experience_draft( 0, $title, $html );
		if ( is_wp_error( $created ) ) {
			wp_send_json_error( null, 500 );
		}
		wp_send_json_success(
			array(
				'id'    => $created,
				'nonce' => wp_create_nonce( 'wpex_save_draft_' . $created ),
				'url'   => experience_editor_url( $created ),
			)
		);
	}

	$post = get_post( $id );
	if ( ! $post ) {
		wp_send_json_error( null, 404 );
	}
	// Core keeps the existing autosave when the submitted text matches the draft.
	if ( $post->post_title === $title && get_post_meta( $id, '_wpex_source', true ) === $html ) {
		$autosave = wp_get_post_autosave( $id, get_current_user_id() );
		if ( $autosave && ! wp_delete_post_revision( $autosave->ID ) ) {
			wp_send_json_error( null, 500 );
		}
		wp_send_json_success();
	}

	$controller = new \WP_REST_Autosaves_Controller( 'wpex_experience' );
	$revision   = $controller->create_post_autosave(
		array_merge( $post->to_array(), array( 'post_title' => $title ) ),
		array( '_wpex_source' => $html )
	);
	if ( ! is_int( $revision ) || $revision <= 0 || get_metadata( 'post', $revision, '_wpex_source', true ) !== $html ) {
		wp_send_json_error( null, 500 );
	}
	wp_send_json_success();
}
