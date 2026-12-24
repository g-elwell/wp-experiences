/**
 * Preview the repository-owned example in wp-admin.
 *
 * The equality check is an explicit temporary feature gate, not a
 * sanitization or sandbox boundary. Do not replace it with source heuristics.
 */
( function () {
	const editor = document.getElementById( 'wpex-html' );
	const controls = document.getElementById( 'wpex-preview-controls' );

	if ( ! editor || ! controls || ! window.wpExperiencesRuntime ) {
		return;
	}

	// Keep the example self-contained: this is also the source the user saves.
	const example = [
		'<!doctype html>',
		'<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
		'<style>body{font:16px system-ui,sans-serif;color:#172b4d;margin:0;padding:16px}main{max-width:420px;margin:auto;background:#f0f6fc;border-radius:12px;padding:20px;box-sizing:border-box}h2{margin:0 0 16px}label{display:block;margin:12px 0}input{display:block;box-sizing:border-box;width:100%;padding:8px;font:inherit;border:1px solid #8c9bab;border-radius:5px}button{padding:10px 16px;background:#174ea6;color:white;border:0;border-radius:5px;font:inherit;cursor:pointer}output{font-weight:700;font-size:24px;display:block;margin-top:16px}</style>',
		'</head><body><main><h2>Discount calculator</h2><label>Original price (£)<input id="price" type="number" min="0" value="50"></label><label>Discount (%)<input id="discount" type="number" min="0" max="100" value="20"></label><button id="calculate" type="button">Calculate</button><output id="result" aria-live="polite">£40.00</output></main>',
		'<script>document.getElementById("calculate").onclick=()=>{const price=Math.max(0,Number(document.getElementById("price").value)||0);const discount=Math.min(100,Math.max(0,Number(document.getElementById("discount").value)||0));document.getElementById("result").textContent="£"+(price*(1-discount/100)).toFixed(2)};</script></body></html>',
	].join( '\n' );

	const insert = document.getElementById( 'wpex-insert-example' );
	const preview = document.getElementById( 'wpex-preview-example' );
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
		preview.disabled = editor.value !== example;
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
		// Recheck on each invocation. Never execute edited or imported source.
		if ( editor.value !== example ) {
			sync();
			return;
		}
		closePreview();
		try {
			frame = window.wpExperiencesRuntime.mount(
				viewport,
				example,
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
