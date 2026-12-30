import calculator from '../includes/examples/discount-calculator.json';

( function () {
	const editor = document.getElementById( 'wpex-html' );
	const controls = document.getElementById( 'wpex-preview-controls' );

	if ( ! editor || ! controls || ! window.wpExperiencesRuntime ) {
		return;
	}

	const example = calculator.source;

	const insert = document.getElementById( 'wpex-insert-example' );
	const preview = document.getElementById( 'wpex-preview-draft' );
	const close = document.getElementById( 'wpex-close-preview' );
	const viewport = document.getElementById( 'wpex-preview-viewport' );
	const status = document.getElementById( 'wpex-preview-status' );
	const sizeControls = document.getElementById(
		'wpex-preview-size-controls'
	);
	const height = document.getElementById( 'wpex-preview-height' );
	let frame;

	function closePreview() {
		viewport.replaceChildren();
		frame = undefined;
		viewport.hidden = true;
		close.disabled = true;
		sizeControls.hidden = true;
		height.disabled = true;
	}

	function sync() {
		closePreview();
		insert.disabled = editor.value !== '';
		preview.disabled = editor.value.trim() === '';
		status.textContent = preview.disabled
			? controls.dataset.unavailable
			: controls.dataset.ready;
	}

	insert.addEventListener( 'click', () => {
		if ( editor.value !== '' ) {
			return;
		}
		editor.value = example;
		editor.dispatchEvent( new window.Event( 'input', { bubbles: true } ) );
		editor.focus();
	} );

	preview.addEventListener( 'click', () => {
		const source = editor.value;
		if ( source.trim() === '' ) {
			sync();
			return;
		}
		closePreview();
		try {
			frame = window.wpExperiencesRuntime.mount(
				viewport,
				source,
				controls.dataset.frameTitle,
				controls.dataset.scriptError
			);
			window.wpExperiencesRuntime.resize( frame, Number( height.value ) );
			viewport.hidden = false;
			close.disabled = false;
			sizeControls.hidden = false;
			height.disabled = false;
			status.textContent = controls.dataset.open;
		} catch {
			closePreview();
			status.textContent = controls.dataset.error;
		}
	} );

	close.addEventListener( 'click', () => {
		sync();
		preview.focus();
	} );
	height.addEventListener( 'change', () => {
		if ( frame ) {
			window.wpExperiencesRuntime.resize( frame, Number( height.value ) );
		}
	} );
	editor.addEventListener( 'input', sync );
	sync();
} )();
