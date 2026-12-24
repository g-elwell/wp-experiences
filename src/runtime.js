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
	 * Mount one isolated, bounded viewport. Caller owns its lifecycle.
	 *
	 * @param {HTMLElement} container Preview container.
	 * @param {string}      source    Browser-ready HTML.
	 * @param {string}      title     Accessible iframe title.
	 * @return {HTMLIFrameElement} Outer frame.
	 */
	function mount( container, source, title ) {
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
		outer.style.height = '360px';
		outer.style.boxSizing = 'border-box';
		outer.style.border = '1px solid #dcdcde';

		const bootstrap =
			'const inner = document.createElement("iframe");inner.title=' +
			serialize( title ) +
			';inner.setAttribute("sandbox","allow-scripts");inner.referrerPolicy="no-referrer";inner.srcdoc=' +
			serialize( documentStart + source ) +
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

	window.wpExperiencesRuntime = { mount };
} )();
