/**
 * Mount the release documents delivered by the server with the view script.
 * Element IDs locate the containers and carry no executable source.
 */
const releases = window.wpexReleaseQueue ?? [];
delete window.wpexReleaseQueue;

for ( const { mountId, source, title } of releases ) {
	const container = document.getElementById( mountId );
	if ( ! container ) {
		continue;
	}

	try {
		window.wpExperiencesRuntime.mount( container, source, title );
		container.querySelector( '.wpex-runtime-fallback' )?.remove();
	} catch {
		// The native fallback remains when the runtime cannot mount.
	}
}
