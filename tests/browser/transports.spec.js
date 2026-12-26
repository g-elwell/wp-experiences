const { test, expect } = require( '@playwright/test' );

// Run exactly the same browser-side probe in the host and the opaque frame.
// A timeout or missing API is not treated as evidence of blocking.
function probe( { transport, url } ) {
	return new Promise( ( resolve ) => {
		let connection;
		const timer = window.setTimeout( () => finish( 'timeout' ), 5000 );
		function finish( outcome ) {
			window.clearTimeout( timer );
			resolve( outcome );
			if ( connection ) {
				connection.close();
			}
		}
		const Constructor =
			transport === 'websocket' ? window.WebSocket : window.EventSource;
		if ( typeof Constructor !== 'function' ) {
			finish( 'unavailable' );
			return;
		}
		try {
			connection = new Constructor( url );
			connection.onerror = () => finish( 'error' );
			if ( transport === 'websocket' ) {
				connection.onopen = () => finish( 'ready' );
			} else {
				connection.onmessage = ( event ) =>
					finish( event.data === 'ready' ? 'ready' : 'unexpected' );
			}
		} catch ( error ) {
			finish( 'exception' );
		}
	} );
}

for ( const [ transport, endpoint ] of [
	[ 'websocket', '/probe-websocket' ],
	[ 'eventsource', '/probe-events' ],
] ) {
	test( `F02-B03/B07: ${ transport } denied with observed host control`, async ( {
		page,
		request,
	} ) => {
		await page.goto( '/fixtures/runtime.html' );
		const origin = new URL( page.url() ).origin;
		const base =
			transport === 'websocket'
				? origin.replace( 'http:', 'ws:' )
				: origin;
		const before = await ( await request.get( '/probe-results' ) ).json();

		const control = await page.evaluate( probe, {
			transport,
			url: base + endpoint + '?control',
		} );
		expect( control ).toBe( 'ready' );
		const observed = await (
			await request.get( '/probe-results' )
		).json();
		expect( observed ).toEqual( [ ...before, endpoint + '?control' ] );

		await page.evaluate(
			( { code, options } ) => {
				window.mountWrappedFixture(
					'<p id="result">pending</p><script>(' +
						code +
						')(' +
						JSON.stringify( options ) +
						').then(result => document.querySelector("#result").textContent = result);</script>'
				);
			},
			{
				code: probe.toString(),
				options: {
					transport,
					url: base + endpoint + '?sandbox',
				},
			}
		);
		const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
		await expect( inner.locator( '#result' ) ).toHaveText(
			/^(error|exception)$/
		);
		// The observer is authoritative even if the browser reports an error.
		await page.waitForTimeout( 1000 );
		expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual(
			observed
		);
	} );
}
