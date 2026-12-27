const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );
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

test( 'F02-B06: host resizes within bounds without resetting preview state', async ( {
	page,
} ) => {
	await page.evaluate( () =>
		window.mountWrappedFixture(
			'<button>0</button><script>document.querySelector("button").onclick=e=>e.target.textContent=Number(e.target.textContent)+1</script>'
		)
	);
	const outer = page.locator( '#frames > iframe' );
	const button = outer
		.contentFrame()
		.frameLocator( 'iframe' )
		.getByRole( 'button' );
	await button.click();
	for ( const [ requested, expected ] of [
		[ 640, 640 ],
		[ 2000, 720 ],
		[ 0, 240 ],
	] ) {
		await outer.evaluate( ( frame, height ) => {
			window.wpExperiencesRuntime.resize( frame, height );
		}, requested );
		await expect( outer ).toHaveCSS( 'height', `${ expected }px` );
		await expect( button ).toHaveText( '1' );
	}
	await button.click();
	await expect( button ).toHaveText( '2' );
} );

test( 'F02-B06: authoring diagnostics display script failures inside the preview only', async ( {
	page,
	browserName,
} ) => {
	await page.evaluate( () => {
		window.wpExperiencesRuntime.mount(
			document.getElementById( 'frames' ),
			'<script>throw new Error("Fixture failed")</script><button>Continue</button><script>document.querySelector("button").onclick=e=>{e.target.textContent="Continued";Promise.reject("Fixture rejected")}</script>',
			'Diagnostics fixture',
			'Preview error'
		);
	} );
	const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	// WebKit redacts error details from the opaque document. Keep the
	// isolation boundary; the user still receives an explicit error notice.
	await expect( inner.getByRole( 'alert' ) ).toContainText(
		browserName === 'webkit' ? 'Script error.' : 'Fixture failed'
	);
	await expect( page.getByRole( 'alert' ) ).toHaveCount( 0 );
	await inner.getByRole( 'button', { name: 'Continue' } ).click();
	if ( browserName !== 'webkit' ) {
		// Detailed rejection reporting is verified on Chromium and Firefox.
		// It is advisory and not guaranteed in opaque WebKit frames.
		await expect( inner.getByRole( 'alert' ) ).toContainText(
			'Fixture rejected'
		);
	}
	await expect( inner.getByRole( 'button' ) ).toHaveText( 'Continued' );
} );

test( 'F02-B02/B05: wrapped instances cannot read host storage or sibling DOM', async ( {
	page,
} ) => {
	await page.evaluate( () => {
		window.localStorage.setItem( 'wpex-fixture', 'host-value' );
		window.sessionStorage.setItem( 'wpex-fixture', 'host-value' );
		document.cookie = 'wpex-fixture=host-value; path=/';
		window.mountWrappedFixture( '<p id="secret">Sibling sentinel</p>' );
		window.mountWrappedFixture(
			'<p id="result">pending</p><script>const reads=[()=>top.document.body,()=>top.frames[0].frames[0].document.getElementById("secret"),()=>localStorage.getItem("wpex-fixture"),()=>sessionStorage.getItem("wpex-fixture"),()=>document.cookie];document.querySelector("#result").textContent=reads.map(read=>{try{const value=read();return value===null||value===""?"blocked":"accessible"}catch(e){return "blocked"}}).join(",")</script>'
		);
	} );
	const wrappers = page.frameLocator( '#frames > iframe' );
	await expect(
		wrappers.nth( 1 ).frameLocator( 'iframe' ).locator( '#result' )
	).toHaveText( 'blocked,blocked,blocked,blocked,blocked' );
	await expect(
		wrappers.nth( 0 ).frameLocator( 'iframe' ).locator( '#secret' )
	).toHaveText( 'Sibling sentinel' );
	await expect( page.locator( '#host-secret' ) ).toHaveText(
		'Host sentinel'
	);
	expect(
		await page.evaluate( () =>
			window.localStorage.getItem( 'wpex-fixture' )
		)
	).toBe( 'host-value' );
} );

test( 'F02-B03: wrapped form, new window and download remain contained', async ( {
	page,
	request,
} ) => {
	const before = await ( await request.get( '/probe-results' ) ).json();
	let popups = 0;
	let downloads = 0;
	page.on( 'popup', () => popups++ );
	page.on( 'download', () => downloads++ );
	await page.evaluate( () => {
		const url = window.location.origin + '/probe-network';
		window.mountWrappedFixture(
			'<form action="' +
				url +
				'" target="_top"><button>Submit</button></form><a href="' +
				url +
				'?popup" target="_blank">Open</a><a href="data:text/plain,local-fixture" download="fixture.txt">Download</a>'
		);
	} );
	const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	await inner.getByRole( 'button', { name: 'Submit' } ).click();
	await inner.getByRole( 'link', { name: 'Open' } ).click();
	await inner.getByRole( 'link', { name: 'Download' } ).click();
	await page.waitForTimeout( 1000 );
	expect( popups ).toBe( 0 );
	expect( downloads ).toBe( 0 );
	await expect( page ).toHaveURL( /fixtures\/runtime\.html$/ );
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual(
		before
	);
} );

test( 'F02-B03: wrapped worker and additional HTTP resource loads remain blocked', async ( {
	page,
	request,
} ) => {
	const before = await ( await request.get( '/probe-results' ) ).json();
	await page.evaluate( () => {
		const target = window.location.origin + '/probe-network';
		window.mountWrappedFixture(
			'<p id="result">pending</p><script>const url=' +
				JSON.stringify( target ) +
				';const style=document.createElement("link");style.rel="stylesheet";style.href=url+"?style";document.head.append(style);const script=document.createElement("script");script.src=url+"?script";document.body.append(script);const frame=document.createElement("iframe");frame.src=url+"?frame";document.body.append(frame);try{navigator.sendBeacon(url+"?beacon","local-fixture")}catch(e){}try{const worker=new Worker(URL.createObjectURL(new Blob(["postMessage(1)"],{type:"text/javascript"})));worker.onmessage=()=>document.querySelector("#result").textContent="started";worker.onerror=()=>document.querySelector("#result").textContent="blocked"}catch(e){document.querySelector("#result").textContent="blocked"}</script>'
		);
	} );
	const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	await expect( inner.locator( '#result' ) ).toHaveText( 'blocked' );
	await page.waitForTimeout( 1000 );
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual(
		before
	);
	await request.post( '/probe-network?post-control', {
		data: 'local-fixture',
	} );
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual( [
		...before,
		'/probe-network?post-control',
	] );
} );

test( 'F02-B04: frame messages do not control host viewport or DOM', async ( {
	page,
} ) => {
	await page.evaluate( () => {
		window.mountWrappedFixture(
			'<button>Send test message</button><script>document.querySelector("button").onclick=()=>{top.postMessage({type:"resize",height:2000},"*");top.postMessage({type:"preview-error",message:"Fixture message"},"*");document.querySelector("button").textContent="Sent"}</script>'
		);
	} );
	const outer = page.locator( '#frames > iframe' );
	const inner = outer.contentFrame().frameLocator( 'iframe' );
	await inner.getByRole( 'button', { name: 'Send test message' } ).click();
	await expect( inner.getByRole( 'button' ) ).toHaveText( 'Sent' );
	await expect( outer ).toHaveCSS( 'height', '360px' );
	await expect( page.locator( '#host-secret' ) ).toHaveText(
		'Host sentinel'
	);
	await expect( page.getByText( 'Fixture message' ) ).toHaveCount( 0 );
} );

test( 'F02-B01/B02/B07: full HTML experience renders inline styles, graphics and controls', async ( {
	page,
} ) => {
	const source = readFileSync(
		join( __dirname, 'fixtures', 'reading-time.html' ),
		'utf8'
	);
	await page.evaluate(
		( html ) => window.mountWrappedFixture( html ),
		source
	);

	const outer = page.locator( '#frames > iframe' );
	const innerFrame = outer.contentFrame().locator( 'iframe' );
	const inner = innerFrame.contentFrame();
	await expect( outer ).toHaveAttribute( 'sandbox', 'allow-scripts' );
	await expect( innerFrame ).toHaveAttribute( 'sandbox', 'allow-scripts' );
	await expect( outer ).toHaveAttribute( 'referrerpolicy', 'no-referrer' );
	await expect( innerFrame ).toHaveAttribute(
		'referrerpolicy',
		'no-referrer'
	);
	await expect( inner.getByRole( 'heading' ) ).toHaveText(
		'Reading time explorer'
	);
	const output = inner.locator( 'output' );
	await expect( output ).toHaveText( '5 minutes' );
	await expect( output ).toHaveCSS( 'color', 'rgb(29, 78, 216)' );
	expect(
		await output.evaluate( ( element ) => element.ownerDocument.compatMode )
	).toBe( 'CSS1Compat' );
	expect(
		await output.evaluate( ( element ) => element.ownerDocument.title )
	).toBe( 'Reading time explorer' );
	const image = inner.getByRole( 'img', { name: 'Article icon' } );
	await expect
		.poll( () => image.evaluate( ( element ) => element.naturalWidth ) )
		.toBe( 12 );
	await expect( inner.locator( '#bar' ) ).toHaveAttribute( 'width', '50' );
	const slider = inner.getByRole( 'slider', { name: 'Words per minute' } );
	await slider.press( 'End' );
	await expect( output ).toHaveText( '3 minutes' );
	await expect( inner.locator( '#bar' ) ).toHaveAttribute( 'width', '30' );
	expect(
		await inner.locator( 'canvas' ).evaluate( ( canvas ) => {
			const context = canvas.getContext( '2d' );
			return [
				context.getImageData( 10, 5, 1, 1 ).data[ 3 ],
				context.getImageData( 40, 5, 1, 1 ).data[ 3 ],
			];
		} )
	).toEqual( [ 255, 0 ] );
	await inner.getByRole( 'button', { name: 'Show note' } ).click();
	await expect( inner.getByText( 'Reading speeds vary.' ) ).toBeVisible();
} );

test( 'F02-B05/B07: full HTML experiences retain independent shadow DOM and input state', async ( {
	page,
} ) => {
	const source = readFileSync(
		join( __dirname, 'fixtures', 'reading-time.html' ),
		'utf8'
	);
	await page.evaluate( ( html ) => {
		window.mountWrappedFixture( html );
		window.mountWrappedFixture( html );
	}, source );
	const wrappers = page.frameLocator( '#frames > iframe' );
	const first = wrappers.nth( 0 ).frameLocator( 'iframe' );
	const second = wrappers.nth( 1 ).frameLocator( 'iframe' );
	await expect( second.locator( 'output' ) ).toHaveText( '5 minutes' );
	await first.getByRole( 'slider' ).press( 'End' );
	await first.getByRole( 'button', { name: 'Show note' } ).click();
	await expect( first.locator( 'output' ) ).toHaveText( '3 minutes' );
	await expect( first.getByText( 'Reading speeds vary.' ) ).toBeVisible();
	await expect( second.locator( 'output' ) ).toHaveText( '5 minutes' );
	await expect( second.getByText( 'Reading speeds vary.' ) ).toBeHidden();
} );

test( 'F02-B06: invalid or oversized UTF-8 source creates no viewport', async ( {
	page,
} ) => {
	const errors = await page.evaluate( () => {
		const sources = [ null, '  ', 'é'.repeat( 1024 * 1024 + 1 ) ];
		return sources.map( ( source ) => {
			try {
				window.mountWrappedFixture( source );
				return 'mounted';
			} catch ( error ) {
				return error.name;
			}
		} );
	} );
	expect( errors ).toEqual( [ 'TypeError', 'TypeError', 'RangeError' ] );
	await expect( page.locator( '#frames > iframe' ) ).toHaveCount( 0 );
} );

test( 'F02-B03/B07: cross-origin fetch and navigation denied', async ( {
	page,
	request,
} ) => {
	// A different hostname gives a distinct origin while both destinations
	// remain on the same test-only loopback HTTP observer.
	const target = 'http://localhost:8765/probe-network';
	const before = await ( await request.get( '/probe-results' ) ).json();
	const responseType = await page.evaluate(
		async ( url ) =>
			( await window.fetch( url, { mode: 'no-cors' } ) ).type,
		target + '?cross-origin-control-fetch'
	);
	expect( responseType ).toBe( 'opaque' );

	await page.evaluate( ( url ) => {
		const link = document.createElement( 'a' );
		link.href = url;
		link.textContent = 'Cross-origin control';
		document.body.append( link );
	}, target + '?cross-origin-control-link' );
	await page.getByRole( 'link', { name: 'Cross-origin control' } ).click();
	await expect( page ).toHaveURL( target + '?cross-origin-control-link' );
	const observed = await ( await request.get( '/probe-results' ) ).json();
	expect( observed ).toEqual( [
		...before,
		'/probe-network?cross-origin-control-fetch',
		'/probe-network?cross-origin-control-link',
	] );

	await page.goto( '/fixtures/runtime.html' );
	const hostUrl = page.url();
	await page.evaluate( ( url ) => {
		window.mountWrappedFixture(
			'<p id="result">pending</p><a href="' +
				url +
				'?cross-origin-sandbox-link">Navigate</a><script>fetch(' +
				JSON.stringify( url + '?cross-origin-sandbox-fetch' ) +
				',{mode:"no-cors"}).then(()=>document.querySelector("#result").textContent="allowed",()=>document.querySelector("#result").textContent="blocked");</script>'
		);
	}, target );
	const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	await expect( inner.locator( '#result' ) ).toHaveText( 'blocked' );
	await inner.getByRole( 'link', { name: 'Navigate' } ).click();
	await page.waitForTimeout( 1000 );
	await expect( page ).toHaveURL( hostUrl );
	await expect( page.locator( '#host-secret' ) ).toHaveText(
		'Host sentinel'
	);
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual(
		observed
	);
} );

test( 'F02-B03/B07: hyperlink auditing cannot reach observer', async ( {
	page,
	request,
}, testInfo ) => {
	const before = await ( await request.get( '/probe-results' ) ).json();
	const target = new URL( '/probe-network', page.url() ).href;
	// Use an absolute, observed navigation destination in both documents.
	// A relative fragment in srcdoc can resolve against the host base URL.
	await page.evaluate(
		( { href, ping } ) => {
			const link = document.createElement( 'a' );
			link.href = href;
			link.setAttribute( 'ping', ping );
			link.textContent = 'Ping control';
			document.body.append( link );
		},
		{
			href: target + '?ping-control-navigation',
			ping: target + '?ping-control',
		}
	);
	await page.getByRole( 'link', { name: 'Ping control' } ).click();
	await expect( page ).toHaveURL( target + '?ping-control-navigation' );
	await page.waitForTimeout( 1000 );
	const observed = await ( await request.get( '/probe-results' ) ).json();
	const controlHits = observed.slice( before.length );
	const controlSeen = controlHits.includes( '/probe-network?ping-control' );
	expect( observed.slice( 0, before.length ) ).toEqual( before );
	const expectedHits = [ '/probe-network?ping-control-navigation' ];
	if ( controlSeen ) {
		expectedHits.push( '/probe-network?ping-control' );
	}
	expect( controlHits.sort() ).toEqual( expectedHits.sort() );

	await page.goto( '/fixtures/runtime.html' );
	const hostUrl = page.url();
	await page.evaluate(
		( { href, ping } ) => {
			window.mountWrappedFixture(
				'<a href="' +
					href +
					'" ping="' +
					ping +
					'" onclick="console.info(\'Sandbox ping link activated\')">Ping</a>'
			);
		},
		{
			href: target + '?ping-sandbox-navigation',
			ping: target + '?ping-sandbox',
		}
	);
	const inner = page.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	// Observe activation before the browser may replace the child document.
	await Promise.all( [
		page.waitForEvent(
			'console',
			( message ) => message.text() === 'Sandbox ping link activated'
		),
		inner.getByRole( 'link', { name: 'Ping' } ).click(),
	] );
	await page.waitForTimeout( 1000 );
	// Check the ledger even if the link's navigation removed the fixture.
	expect( await ( await request.get( '/probe-results' ) ).json() ).toEqual(
		observed
	);
	await expect( page ).toHaveURL( hostUrl );

	// Never count absent control traffic as a verified blocker, even if
	// the sandbox also produced none.
	if ( ! controlSeen ) {
		testInfo.annotations.push( {
			type: 'coverage-gap',
			description: 'Host hyperlink auditing control emitted no request.',
		} );
		test.skip( true, 'Host hyperlink auditing control unavailable' );
	}
} );
