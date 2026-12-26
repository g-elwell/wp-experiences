const { test, expect } = require( '@playwright/test' );

test.beforeEach( async ( { page } ) => {
	await page.goto( '/fixtures/runtime.html' );
} );

async function mountProblem( page, source ) {
	await page.evaluate( ( html ) => {
		window.wpExperiencesRuntime.mount(
			document.getElementById( 'frames' ),
			html,
			'Problematic fixture',
			'Preview error'
		);
	}, source );
	return page.frameLocator( '#frames > iframe' ).frameLocator( 'iframe' );
}

test.describe( 'Problematic code: required blocking', () => {
	test( 'F02-B03/B07: wrapped fetch, XHR and image loads have no observed HTTP side effects', async ( {
		page,
		request,
	} ) => {
		const before = await ( await request.get( '/probe-results' ) ).json();
		const control = '/probe-network?problematic-control';
		// A real request must be visible to the local observer. A browser
		// refusal alone would not distinguish CSP from a failed response.
		await request.get( control );
		expect(
			await ( await request.get( '/probe-results' ) ).json()
		).toEqual( [ ...before, control ] );

		const target = new URL( '/probe-network', page.url() ).href;
		const inner = await mountProblem(
			page,
			`<p id="result">pending</p>
			<script>
				const url = ${ JSON.stringify( target ) };
				const fetchResult = fetch(url + "?problem-fetch").then(
					() => "allowed", () => "blocked"
				);
				const xhrResult = new Promise(resolve => {
					const xhr = new XMLHttpRequest();
					xhr.onload = () => resolve("allowed");
					xhr.onerror = () => resolve("blocked");
					try {
						xhr.open("GET", url + "?problem-xhr");
						xhr.send();
					} catch (error) {
						resolve("blocked");
					}
				});
				const imageResult = new Promise(resolve => {
					const image = new Image();
					image.onload = () => resolve("allowed");
					image.onerror = () => resolve("blocked");
					image.src = url + "?problem-image";
				});
				Promise.all([fetchResult, xhrResult, imageResult]).then(results => {
					document.querySelector("#result").textContent = results.join(",");
				});
			</script>`
		);
		await expect( inner.locator( '#result' ) ).toHaveText(
			'blocked,blocked,blocked'
		);
		expect(
			await ( await request.get( '/probe-results' ) ).json()
		).toEqual( [ ...before, control ] );
	} );

	test( 'F02-B03/B07: a link targeting the top page cannot navigate its host', async ( {
		page,
		request,
	} ) => {
		const before = await ( await request.get( '/probe-results' ) ).json();
		const originalUrl = page.url();
		const target = new URL( '/probe-network?problem-top-link', originalUrl )
			.href;
		const inner = await mountProblem(
			page,
			`<a href="${ target }" target="_top">Leave experience</a>`
		);
		await inner.getByRole( 'link', { name: 'Leave experience' } ).click();
		// Navigation is asynchronous; observe the host and local server
		// after giving the browser a bounded opportunity to navigate.
		await page.waitForTimeout( 1000 );
		await expect( page ).toHaveURL( originalUrl );
		await expect( page.locator( '#host-secret' ) ).toHaveText(
			'Host sentinel'
		);
		expect(
			await ( await request.get( '/probe-results' ) ).json()
		).toEqual( before );
	} );
} );

test.describe( 'Problematic code: required error detection', () => {
	for ( const [ name, script ] of [
		[ 'syntax error', 'const = ;' ],
		[
			'missing DOM dependency',
			'document.querySelector("#missing").textContent = "test";',
		],
		[
			'simulated allocation failure',
			'throw new RangeError("Fixture memory budget exhausted");',
		],
	] ) {
		test( `F02-B06/B07: ${ name } is reported without breaking the host`, async ( {
			page,
		} ) => {
			const inner = await mountProblem(
				page,
				`<script>${ script }</script><button onclick="this.textContent='Continued'">Continue</button>`
			);
			// Opaque frames may redact the original error text. The
			// required behaviour is a visible local notice, not exact text.
			await expect( inner.getByRole( 'alert' ) ).toContainText(
				'Preview error'
			);
			await expect( page.getByRole( 'alert' ) ).toHaveCount( 0 );
			await inner.getByRole( 'button', { name: 'Continue' } ).click();
			await expect( inner.getByRole( 'button' ) ).toHaveText(
				'Continued'
			);
			await expect( page.locator( '#host-secret' ) ).toHaveText(
				'Host sentinel'
			);
		} );
	}

	test( 'F02-B05/B06/B07: an interaction error is local and a replacement preview works', async ( {
		page,
	} ) => {
		await page.evaluate( () => {
			window.mountWrappedFixture(
				'<button onclick="this.textContent=Number(this.textContent)+1">0</button>'
			);
			window.wpExperiencesRuntime.mount(
				document.getElementById( 'frames' ),
				'<button onclick="throw new Error(\'Fixture interaction failed\')">Break</button>',
				'Broken fixture',
				'Preview error'
			);
		} );
		const frames = page.locator( '#frames > iframe' );
		const healthy = frames.nth( 0 ).contentFrame().frameLocator( 'iframe' );
		const broken = frames.nth( 1 ).contentFrame().frameLocator( 'iframe' );
		await healthy.getByRole( 'button' ).click();
		await expect( broken.getByRole( 'alert' ) ).toHaveCount( 0 );
		await broken.getByRole( 'button', { name: 'Break' } ).click();
		await expect( broken.getByRole( 'alert' ) ).toContainText(
			'Preview error'
		);
		await expect( healthy.getByRole( 'alert' ) ).toHaveCount( 0 );
		await healthy.getByRole( 'button' ).click();
		await expect( healthy.getByRole( 'button' ) ).toHaveText( '2' );

		await frames.nth( 1 ).evaluate( ( frame ) => frame.remove() );
		await page.evaluate( () => {
			window.mountWrappedFixture( '<p>Replacement preview</p>' );
		} );
		await expect(
			frames
				.nth( 1 )
				.contentFrame()
				.frameLocator( 'iframe' )
				.locator( 'p' )
		).toHaveText( 'Replacement preview' );
		await expect( healthy.getByRole( 'button' ) ).toHaveText( '2' );
	} );
} );

test.describe( 'Problematic code: observational diagnostics', () => {
	test( 'F02-B06/B07 @diagnostic: bounded memory pressure (NOT GUARANTEED BLOCKED)', async ( {
		page,
		browserName,
	}, testInfo ) => {
		testInfo.annotations.push( {
			type: 'not-guaranteed-blocked',
			description:
				'Finite 8 MiB allocation only; no actual exhaustion or memory quota is tested.',
		} );
		const inner = await mountProblem(
			page,
			`<button id="allocate">Allocate test buffer</button>
			<button id="release">Release test buffer</button>
			<output>ready</output>
			<script>
				let buffer;
				const output = document.querySelector("output");
				document.querySelector("#allocate").onclick = () => {
					const start = performance.now();
					try {
						buffer = new Uint8Array(8 * 1024 * 1024);
						buffer.fill(1);
						output.dataset.bytes = String(buffer.byteLength);
						output.textContent = "allocated";
					} catch (error) {
						output.dataset.bytes = "0";
						output.textContent = "allocation failed";
					}
					output.dataset.elapsed = String(performance.now() - start);
				};
				document.querySelector("#release").onclick = () => {
					buffer = null;
					output.textContent = "released";
				};
			</script>`
		);
		const output = inner.locator( 'output' );
		await expect( output ).toHaveText( 'ready' );
		await inner
			.getByRole( 'button', { name: 'Allocate test buffer' } )
			.click();
		await expect( output ).toHaveText( /^(allocated|allocation failed)$/ );
		const hostStart = Date.now();
		await expect( page.locator( '#host-secret' ) ).toHaveText(
			'Host sentinel'
		);
		const hostObservationMs = Date.now() - hostStart;
		await expect( output ).toHaveAttribute( 'data-bytes', /^\d+$/ );
		await expect( output ).toHaveAttribute(
			'data-elapsed',
			/^(?:\d+)(?:\.\d+)?$/
		);
		const observed = {
			browser: browserName,
			guaranteedBlocked: false,
			requestedBytes: 8 * 1024 * 1024,
			outcome: await output.textContent(),
			allocatedBytes: Number( await output.getAttribute( 'data-bytes' ) ),
			elapsedMs: Number( await output.getAttribute( 'data-elapsed' ) ),
			hostObservationMs,
		};
		expect( observed.allocatedBytes ).toBe(
			observed.outcome === 'allocated' ? observed.requestedBytes : 0
		);
		expect( observed.elapsedMs ).toBeGreaterThanOrEqual( 0 );
		await testInfo.attach( 'memory-pressure-observation', {
			body: JSON.stringify( observed, null, 2 ),
			contentType: 'application/json',
		} );
		// Neither allocation outcome is an isolation pass/fail criterion.
		// These assertions only verify the bounded fixture can be observed
		// and cleaned up. GC and actual retained memory are not measured.
		await inner
			.getByRole( 'button', { name: 'Release test buffer' } )
			.click();
		await expect( output ).toHaveText( 'released' );
		await page
			.locator( '#frames > iframe' )
			.evaluate( ( frame ) => frame.remove() );
		await expect( page.locator( '#host-secret' ) ).toHaveText(
			'Host sentinel'
		);
	} );
} );
