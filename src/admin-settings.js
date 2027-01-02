import { Panel, PanelBody } from '@wordpress/components';
import { createRoot } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

const settings = document.getElementById( 'wpex-settings' );

if ( settings ) {
	const { title } = settings.dataset;
	const history = JSON.parse( settings.dataset.history );

	createRoot( settings ).render(
		<Panel header={ __( 'Experience', 'wp-experiences' ) }>
			<PanelBody title={ __( 'Publication', 'wp-experiences' ) }>
				<p id="wpex-release-status">
					{ title
						? sprintf(
								/* translators: %s: Published experience title. */
								__( 'Published: %s', 'wp-experiences' ),
								title
						  )
						: __( 'Not published.', 'wp-experiences' ) }
				</p>
				<p id="wpex-publish-help">
					{ __(
						'Publishing uses the last saved draft.',
						'wp-experiences'
					) }
				</p>
			</PanelBody>
			{ history.length > 0 && (
				<PanelBody
					title={ __( 'Publication history', 'wp-experiences' ) }
				>
					<ol className="wpex-publication-history">
						{ history.map( ( entry, index ) => (
							<li key={ index }>
								{ sprintf(
									/* translators: 1: Published experience title, 2: Publication date and time. */
									__(
										'%1$s, published %2$s',
										'wp-experiences'
									),
									entry.title,
									entry.date
								) }
								{ entry.revision > 0 &&
									' ' +
										sprintf(
											/* translators: %s: WordPress revision ID. */
											__(
												'(revision %s)',
												'wp-experiences'
											),
											entry.revision
										) }
							</li>
						) ) }
					</ol>
				</PanelBody>
			) }
		</Panel>
	);
}
