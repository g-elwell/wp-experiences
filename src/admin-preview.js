( function () {
	const editor = document.getElementById( 'wpex-html' );
	const controls = document.getElementById( 'wpex-preview-controls' );

	if ( ! editor || ! controls || ! window.wpExperiencesRuntime ) {
		return;
	}

	const viewport = document.getElementById( 'wpex-preview-viewport' );
	const status = document.getElementById( 'wpex-preview-status' );
	let timer;

	function render() {
		try {
			window.wpExperiencesRuntime.mount(
				viewport,
				editor.value,
				controls.dataset.frameTitle,
				controls.dataset.scriptError
			);
			viewport.hidden = false;
			status.textContent = controls.dataset.open;
		} catch {
			status.textContent = controls.dataset.error;
		}
	}

	function sync() {
		window.clearTimeout( timer );
		viewport.replaceChildren();
		viewport.hidden = true;
		if ( editor.value.trim() === '' ) {
			status.textContent = controls.dataset.unavailable;
			return;
		}
		status.textContent = controls.dataset.ready;
		timer = window.setTimeout( render, 500 );
	}

	editor.addEventListener( 'input', sync );
	sync();
} )();
