const { test, expect } = require( '@playwright/test' );
const path = require( 'node:path' );
const { pathToFileURL } = require( 'node:url' );

test.beforeEach( async ( { page } ) => {
	await page.goto(
		pathToFileURL( path.join( __dirname, 'fixtures/runtime.html' ) ).href
	);
} );

test( 'F02-B01/B05: interactive independent instances', async ( { page } ) => {
	await page.evaluate( () => {
		const source = '<button id="count">0</button><script>document.querySelector("button").onclick = e => e.target.textContent = Number(e.target.textContent) + 1;</script>';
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
		window.mountFixture( '<p id="result">pending</p><script>try { parent.document.querySelector("#host-secret").textContent = "changed"; document.querySelector("#result").textContent = "accessible"; } catch (e) { document.querySelector("#result").textContent = e.name; }</script>' );
	} );
	await expect( page.frameLocator( 'iframe' ).locator( '#result' ) ).toHaveText( 'SecurityError' );
	await expect( page.locator( '#host-secret' ) ).toHaveText( 'Host sentinel' );
} );

test( 'F02-B01: custom element runs in same runtime', async ( { page } ) => {
	await page.evaluate( () => {
		window.mountFixture( '<test-counter></test-counter><script>customElements.define("test-counter", class extends HTMLElement { connectedCallback() { this.textContent = "ready"; } });</script>' );
	} );
	await expect( page.frameLocator( 'iframe' ).locator( 'test-counter' ) ).toHaveText( 'ready' );
} );
