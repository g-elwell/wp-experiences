/**
 * Import and export a standalone document as inert editor text.
 * The save service still validates source; importing never previews or saves it.
 */
( function () {
	const editor = document.getElementById( 'wpex-html' );
	const controls = document.getElementById( 'wpex-file-controls' );
	if ( ! editor || ! controls ) {
		return;
	}

	const input = document.getElementById( 'wpex-import-html' );
	const download = document.getElementById( 'wpex-export-html' );
	const status = document.getElementById( 'wpex-file-status' );
	const maxBytes = 2 * 1024 * 1024;
	let importing = false;

	function valid( source ) {
		return (
			source.trim() !== '' &&
			! source.includes( '\u0000' ) &&
			new window.TextEncoder().encode( source ).length <= maxBytes
		);
	}

	function sync() {
		input.disabled = importing || editor.value !== '';
		download.disabled = ! valid( editor.value );
	}

	input.addEventListener( 'change', async () => {
		const file = input.files[ 0 ];
		input.value = '';
		if ( ! file || importing ) {
			return;
		}
		if ( editor.value !== '' ) {
			status.textContent = controls.dataset.notEmpty;
			return;
		}
		importing = true;
		sync();
		try {
			if ( file.size > maxBytes ) {
				throw new RangeError();
			}
			const source = new window.TextDecoder( 'utf-8', {
				fatal: true,
			} ).decode( await file.arrayBuffer() );
			if ( ! valid( source ) ) {
				throw new TypeError();
			}
			// Do not overwrite edits made while reading the file.
			if ( editor.value !== '' ) {
				status.textContent = controls.dataset.notEmpty;
				return;
			}
			editor.value = source;
			editor.dispatchEvent(
				new window.Event( 'input', { bubbles: true } )
			);
			status.textContent = controls.dataset.imported;
		} catch {
			status.textContent = controls.dataset.invalid;
		} finally {
			importing = false;
			sync();
		}
	} );

	download.addEventListener( 'click', () => {
		if ( ! valid( editor.value ) ) {
			return;
		}
		const blob = new window.Blob( [ editor.value ], {
			type: 'application/octet-stream',
		} );
		const url = window.URL.createObjectURL( blob );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = 'index.html';
		document.body.append( link );
		link.click();
		link.remove();
		window.setTimeout( () => window.URL.revokeObjectURL( url ), 1000 );
	} );

	editor.addEventListener( 'input', sync );
	sync();
} )();
