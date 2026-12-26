import calculator from '../includes/examples/discount-calculator.json';

/**
 * Render approved, repository-owned artifacts. Never accept executable
 * HTML from a block attribute, DOM marker, or draft.
 */
document
	.querySelectorAll( 'div.wp-block-wpex-experience[data-wpex-example]' )
	.forEach( ( container ) => {
		if ( container.dataset.wpexExample !== calculator.id ) {
			return;
		}

		try {
			window.wpExperiencesRuntime.mount(
				container,
				calculator.source,
				container.dataset.wpexTitle || 'Experience'
			);
			// Mounting only creates the outer viewport. It cannot prove that
			// the opaque child started or that its code is working.
			const fallback = container.querySelector(
				'details.wpex-runtime-fallback'
			);
			if ( fallback ) {
				container.append( fallback );
				fallback.open = false;
			}
		} catch {
			// The native fallback remains when the runtime cannot mount.
		}
	} );
