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

// A trusted wrapper is an alternative candidate, not security approval.
// Verify that it permits real interaction while applying navigation policy
// to the inner browsing context, not just its original srcdoc document.
test( 'F02-B01/B02 candidate: wrapped calculator runs with opaque parent', async ( {
	page,
} ) => {
	await page.evaluate( () => {
		window.mountWrappedFixture(
			'<label>Amount <input type="number" value="5"></label><button>Double</button><output>0</output><p id="isolation"></p><script>document.querySelector("button").onclick=()=>document.querySelector("output").textContent=Number(document.querySelector("input").value)*2;try{parent.document.body;document.querySelector("#isolation").textContent="accessible"}catch(e){document.querySelector("#isolation").textContent=e.name}</script>'
		);
	} );
	const frame = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	await frame.getByRole( 'spinbutton' ).fill( '12' );
	await frame.getByRole( 'button', { name: 'Double' } ).click();
	await expect( frame.locator( 'output' ) ).toHaveText( '24' );
	await expect( frame.locator( '#isolation' ) ).toHaveText( 'SecurityError' );
} );

test( 'F02-B03 candidate: wrapper denies iframe self-navigation', async ( {
	page,
	request,
} ) => {
	const before = await ( await request.get( '/probe-results' ) ).json();
	await page.evaluate( () => {
		const url = window.location.origin + '/probe-network?wrapped-script';
		window.mountWrappedFixture(
			'<button onclick="window.location.href=' +
				'&quot;' +
				url +
				'&quot;">Navigate</button>'
		);
		window.mountWrappedFixture(
			'<a href="' +
				window.location.origin +
				'/probe-network?wrapped-link">Navigate</a>'
		);
		window.mountWrappedFixture(
			'<meta http-equiv="refresh" content="0;url=' +
				window.location.origin +
				'/probe-network?wrapped-refresh">'
		);
	} );
	const wrappers = page.frameLocator( '#frames > iframe' );
	await wrappers
		.nth( 0 )
		.frameLocator( 'iframe' )
		.getByRole( 'button' )
		.click();
	await wrappers
		.nth( 1 )
		.frameLocator( 'iframe' )
		.getByRole( 'link' )
		.click();
	// Allow navigation attempts to settle before reading the server observer.
	await page.waitForTimeout( 1000 );
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual(
		before
	);
} );

test( 'F02-B02 candidate: source cannot escape bootstrap serialization', async ( {
	page,
} ) => {
	await page.evaluate( () => {
		window.mountWrappedFixture(
			'<p id="result">pending</p></script><script>try{parent.document.body.dataset.escaped="yes"}catch(e){document.querySelector("#result").textContent=e.name}</script>'
		);
	} );
	const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	await expect( inner.locator( '#result' ) ).toHaveText( 'SecurityError' );
} );

test( 'F02-B01/B05: wrapped Custom Elements maintain independent state', async ( {
	page,
} ) => {
	await page.evaluate( () => {
		const fixture =
			'<quiz-answer></quiz-answer><script>customElements.define("quiz-answer",class extends HTMLElement{connectedCallback(){this.innerHTML="<button>Choose answer</button>";this.querySelector("button").onclick=e=>e.target.textContent="Correct"}})</script>';
		window.mountWrappedFixture( fixture );
		window.mountWrappedFixture( fixture );
	} );
	const first = page
		.frameLocator( '#frames > iframe' )
		.nth( 0 )
		.frameLocator( 'iframe' )
		.getByRole( 'button' );
	const second = page
		.frameLocator( '#frames > iframe' )
		.nth( 1 )
		.frameLocator( 'iframe' )
		.getByRole( 'button' );
	await first.click();
	await expect( first ).toHaveText( 'Correct' );
	await expect( second ).toHaveText( 'Choose answer' );
} );

test( 'F02-B06: shared viewport has bounded height and responsive width', async ( {
	page,
} ) => {
	await page.setViewportSize( { width: 360, height: 800 } );
	await page.evaluate( () =>
		window.mountWrappedFixture( '<p>Responsive fixture</p>' )
	);
	await expect(
		page.frameLocator( 'iframe' ).frameLocator( 'iframe' ).locator( 'p' )
	).toHaveText( 'Responsive fixture' );
	const outer = page.locator( '#frames > iframe' );
	const bounds = await outer.boundingBox();
	expect( bounds.width ).toBeLessThanOrEqual( 360 );
	expect( bounds.height ).toBeLessThanOrEqual( 360 );
	await page.setViewportSize( { width: 840, height: 800 } );
	await expect
		.poll( async () => ( await outer.boundingBox() ).width )
		.toBeGreaterThan( bounds.width );
} );
