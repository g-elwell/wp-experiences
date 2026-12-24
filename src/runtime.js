/**
 * Containing-frame runtime candidate.
 *
 * Deliberately has no host message listener, API proxy, or source fetching.
 * Until the M02 gate passes, only repository-owned example source may be
 * mounted by the editor. Tests exercise other source in local fixtures.
 */
( function () {
	const policy =
		"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'";
	const documentStart =
		'<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
		policy +
		'">';
	const defaultHeight = 360;
	const minHeight = 240;
	const maxHeight = 720;

	/**
	 * Serialize a value inside the trusted wrapper bootstrap.
	 *
	 * @param {string} value Source or title.
	 * @return {string} Serialized string.
	 */
	function serialize( value ) {
		return JSON.stringify( value ).replaceAll( '<', '\\u003c' );
	}

	/**
	 * Resize a viewport without reloading its content. Only the trusted host
	 * chooses its size; the embedded document has no resizing API.
	 *
	 * @param {HTMLIFrameElement} frame  Runtime viewport.
	 * @param {number}            height Requested height in pixels.
	 */
	function resize( frame, height ) {
		const pixels = Number.isFinite( height ) ? height : defaultHeight;
		frame.style.height = `${ Math.min(
			maxHeight,
			Math.max( minHeight, pixels )
		) }px`;
	}

	/**
	 * In-frame, best-effort diagnostics for authoring only. Nothing is sent
	 * to the host and source cannot use the diagnostic UI as a host bridge.
	 *
	 * @param {string} label Localised diagnostic label.
	 * @return {string} Inline child document bootstrap.
	 */
	function diagnostics( label ) {
		return [
			'<script>(()=>{const label=' + serialize( label ) + ';',
			'let notice;let pending;',
			'function render(){',
			'if(!document.body||!pending)return;',
			'if(!notice){notice=document.createElement("div");notice.setAttribute("role","alert");',
			'notice.style.cssText="margin:8px;padding:12px;border:1px solid #b91c1c;background:#fff1f2;color:#881337;font:14px system-ui,sans-serif;overflow-wrap:anywhere;max-height:120px;overflow:auto";',
			'document.body.prepend(notice)}',
			'notice.textContent=label+": "+pending}',
			'function report(message){pending=(typeof message==="string"?message:label).slice(0,240);render()}',
			'window.addEventListener("error",event=>{if(event instanceof ErrorEvent)report(event.message)});',
			'window.addEventListener("unhandledrejection",event=>report(typeof event.reason==="string"?event.reason:event.reason?.message));',
			'document.addEventListener("DOMContentLoaded",render)})();</scr' +
				'ipt>',
		].join( '\n' );
	}

	/**
	 * Mount one isolated, bounded viewport. Caller owns its lifecycle.
	 *
	 * @param {HTMLElement} container    Preview container.
	 * @param {string}      source       Browser-ready HTML.
	 * @param {string}      title        Accessible iframe title.
	 * @param {string}      [errorLabel] Optional local diagnostic label.
	 * @return {HTMLIFrameElement} Outer frame.
	 */
	function mount( container, source, title, errorLabel = '' ) {
		if ( typeof source !== 'string' || ! source.trim() ) {
			throw new TypeError( 'Expected non-empty HTML source.' );
		}
		if (
			new window.TextEncoder().encode( source ).length >
			2 * 1024 * 1024
		) {
			throw new RangeError( 'HTML source exceeds the runtime limit.' );
		}

		const outer = document.createElement( 'iframe' );
		outer.title = title;
		outer.setAttribute( 'sandbox', 'allow-scripts' );
		outer.referrerPolicy = 'no-referrer';
		outer.style.display = 'block';
		outer.style.width = '100%';
		outer.style.maxWidth = '100%';
		resize( outer, defaultHeight );
		outer.style.boxSizing = 'border-box';
		outer.style.border = '1px solid #dcdcde';

		const bootstrap =
			'const inner = document.createElement("iframe");inner.title=' +
			serialize( title ) +
			';inner.setAttribute("sandbox","allow-scripts");inner.referrerPolicy="no-referrer";inner.srcdoc=' +
			serialize(
				documentStart +
					( errorLabel ? diagnostics( errorLabel ) : '' ) +
					source
			) +
			';document.body.append(inner);';

		outer.srcdoc =
			documentStart +
			'<style>html,body{margin:0;height:100%;overflow:hidden}iframe{display:block;width:100%;height:100%;border:0}</style><body><script>' +
			bootstrap +
			'</scr' +
			'ipt>';

		container.append( outer );
		return outer;
	}

	window.wpExperiencesRuntime = { mount, resize };
} )();
