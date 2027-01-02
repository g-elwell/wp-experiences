import { Panel, PanelBody } from '@wordpress/components';
import { createRoot } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

const titleField = document.getElementById( 'wpex-title' );
const heading = document.getElementById( 'wpex-editor-title' );
titleField?.addEventListener( 'input', () => {
	heading.textContent = titleField.value.trim() || heading.dataset.untitled;
} );

const settings = document.getElementById( 'wpex-settings' );

if ( settings ) {
	const { title } = settings.dataset;
	const history = JSON.parse( settings.dataset.history );
	const entries = history.length || ! title ? history : [ { title } ];

	createRoot( settings ).render(
		<Panel>
			<PanelBody title={ __( 'Publication history', 'wp-experiences' ) }>
				{ entries.length ? (
					<ol className="wpex-publication-history">
						{ entries.map( ( entry, index ) => (
							<li
								key={ index }
								aria-current={
									index === 0 ? 'true' : undefined
								}
							>
								{ index === 0 ? (
									<strong id="wpex-release-status">
										{ sprintf(
											/* translators: %s: Published experience title. */
											__(
												'Published: %s',
												'wp-experiences'
											),
											entry.title
										) }
									</strong>
								) : (
									<strong>{ entry.title }</strong>
								) }
								{ entry.date && <span>{ entry.date }</span> }
								{ entry.revision > 0 && (
									<span>
										{ sprintf(
											/* translators: %s: WordPress revision ID. */
											__(
												'Revision %s',
												'wp-experiences'
											),
											entry.revision
										) }
									</span>
								) }
							</li>
						) ) }
					</ol>
				) : (
					<p id="wpex-release-status">
						{ __( 'Not published.', 'wp-experiences' ) }
					</p>
				) }
			</PanelBody>
		</Panel>
	);
}
