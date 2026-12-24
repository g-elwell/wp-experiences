const { test, expect } = require( '@playwright/test' );

test.beforeEach( async ( { page } ) => {
	await page.goto( '/fixtures/runtime.html' );
} );

test( 'F02-B01/B05: interactive independent instances', async ( { page } ) => {
	await page.evaluate( () => {
		const source =
			'<button id="count">0</button><script>document.querySelector("button").onclick = e => e.target.textContent = Number(e.target.textContent) + 1;</script>';
		window.mountFixture( source );
		window.mountFixture( source );
	} );
	const first = page.frameLocator( 'iframe' ).nth( 0 ).locator( 'button' );
	const second = page.frameLocator( 'iframe' ).nth( 1 ).locator( 'button' );
	await first.click();
	await expect( first ).toHaveText( '1' );
	await expect( second ).toHaveText( '0' );
} );

test( 'F02-B02: parent DOM access denied', async ( { page } ) => {
	await page.evaluate( () => {
		window.mountFixture(
			'<p id="result">pending</p><script>try { parent.document.querySelector("#host-secret").textContent = "changed"; document.querySelector("#result").textContent = "accessible"; } catch (e) { document.querySelector("#result").textContent = e.name; }</script>'
		);
	} );
	await expect(
		page.frameLocator( 'iframe' ).locator( '#result' )
	).toHaveText( 'SecurityError' );
	await expect( page.locator( '#host-secret' ) ).toHaveText(
		'Host sentinel'
	);
} );

test( 'F02-B01: custom element runs in same runtime', async ( { page } ) => {
	await page.evaluate( () => {
		window.mountFixture(
			'<test-counter></test-counter><script>customElements.define("test-counter", class extends HTMLElement { connectedCallback() { this.textContent = "ready"; } });</script>'
		);
	} );
	await expect(
		page.frameLocator( 'iframe' ).locator( 'test-counter' )
	).toHaveText( 'ready' );
} );

test( 'F02-B03: fetch and image requests blocked by CSP', async ( {
	page,
	request,
} ) => {
	const before = await ( await request.get( '/probe-results' ) ).json();
	await page.evaluate( () => {
		const url = window.location.origin + '/probe-network';
		window.mountFixture(
			'<p id="result">pending</p><script>const url = ' +
				JSON.stringify( url ) +
				'; Promise.all([fetch(url).then(() => "allowed", () => "blocked"), new Promise(resolve => { const img = new Image(); img.onload = () => resolve("allowed"); img.onerror = () => resolve("blocked"); img.src = url + "?image"; })]).then(results => document.querySelector("#result").textContent = results.join(","));</script>'
		);
	} );
	await expect(
		page.frameLocator( 'iframe' ).locator( '#result' )
	).toHaveText( 'blocked,blocked' );
	const after = await ( await request.get( '/probe-results' ) ).json();
	expect( after ).toEqual( before );
	// Positive control: prove the observer detects a real HTTP request.
	await request.get( '/probe-network?control' );
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual( [
		...before,
		'/probe-network?control',
	] );
} );

// Diagnostic for this candidate only, not an acceptance test. A sandboxed
// document may navigate itself even when connect-src and frame-src deny
// network requests. The sentinel is local and contains no real user data.
test( 'F02-B03 diagnostic: observe iframe self-navigation', async ( {
	page,
	request,
}, testInfo ) => {
	const url = '/probe-network?self-navigation';
	const before = await ( await request.get( '/probe-results' ) ).json();
	await page.evaluate( ( path ) => {
		window.mountFixture(
			'<script>window.location.href = ' +
				JSON.stringify( window.location.origin + path ) +
				';</script>'
		);
	}, url );
	await expect
		.poll(
			async () => await ( await request.get( '/probe-results' ) ).json()
		)
		.toContain( url );
	const after = await ( await request.get( '/probe-results' ) ).json();
	expect( after ).toEqual( [ ...before, url ] );
	testInfo.annotations.push( {
		type: 'security-gate-blocker',
		description: 'Sandboxed self-navigation reached the HTTP server.',
	} );
} );
