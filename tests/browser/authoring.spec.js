const { test, expect } = require( '@playwright/test' );
const { Buffer } = require( 'buffer' );

const { logIn } = require( './login' );

const editorUrl = '/wp-admin/admin.php?page=wpex-experiences';

test( 'F06-B01/F05-B01: create, reopen and edit HTML without executing it', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );

	const title = 'Browser authoring fixture';
	const source =
		'<style>p{color:red}</style></textarea><script>window.__wpexExecuted = true;</script><p>&amp; \\ literal</p>';
	await page.getByLabel( 'Title', { exact: true } ).fill( title );
	await page.getByLabel( 'HTML source' ).fill( source );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	await expect( page.getByLabel( 'HTML source' ) ).toHaveValue( source );
	expect(
		await page.evaluate( () => window.__wpexExecuted )
	).toBeUndefined();
	await expect(
		page.getByText( 'The HTML is ready to preview.', { exact: true } )
	).toBeVisible();

	await page.getByRole( 'link', { name: 'New experience' } ).click();
	await page.getByRole( 'link', { name: title } ).first().click();
	await expect( page.getByLabel( 'Title', { exact: true } ) ).toHaveValue(
		title
	);
	await expect( page.getByLabel( 'HTML source' ) ).toHaveValue( source );

	const edited = '<p>Edited source</p>';
	await page.getByLabel( 'HTML source' ).fill( edited );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page.getByLabel( 'HTML source' ) ).toHaveValue( edited );
	await page.reload();
	await expect( page.getByLabel( 'HTML source' ) ).toHaveValue( edited );
} );

test( 'F01-B02: authenticated non-manager denied screen and save', async ( {
	page,
} ) => {
	await logIn( page, 'wpex-editor', 'wpex-test-password' );
	const response = await page.goto( editorUrl );
	expect( response.status() ).toBe( 403 );
	const save = await page.request.post( '/wp-admin/admin-post.php', {
		form: {
			action: 'wpex_save_draft',
			experience_id: '0',
			wpex_title: 'Denied',
			wpex_html: '<p>Denied</p>',
		},
	} );
	expect( save.status() ).toBe( 403 );
} );

test( 'F01-B02: manager save requires a valid nonce', async ( { page } ) => {
	await logIn( page, 'admin', 'password' );
	const save = await page.request.post( '/wp-admin/admin-post.php', {
		form: {
			action: 'wpex_save_draft',
			experience_id: '0',
			wpex_title: 'Denied',
			wpex_html: '<p>Denied</p>',
		},
	} );
	expect( save.status() ).toBe( 403 );
} );

test( 'F06-B01: interactive example previews before save, reopens, and stops on edit', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );
	const source = page.getByLabel( 'HTML source' );
	const insert = page.getByRole( 'button', {
		name: 'Insert calculator example',
	} );
	const preview = page.getByRole( 'button', { name: 'Preview HTML' } );
	const close = page.getByRole( 'button', { name: 'Close preview' } );
	const viewport = page.locator( '#wpex-preview-viewport' );
	const inner = viewport.frameLocator( 'iframe' ).frameLocator( 'iframe' );

	await expect( preview ).toBeDisabled();
	await insert.click();
	const html = await source.inputValue();
	await expect( source ).toHaveValue( /Discount calculator/ );
	await expect( insert ).toBeDisabled();
	await preview.click();
	await expect(
		inner.getByRole( 'heading', { name: 'Discount calculator' } )
	).toBeVisible();
	await inner.getByLabel( 'Original price (£)' ).fill( '100' );
	await inner.getByLabel( 'Discount (%)' ).fill( '25' );
	await inner.getByRole( 'button', { name: 'Calculate' } ).click();
	await expect( inner.locator( 'output' ) ).toHaveText( '£75.00' );
	const height = page.getByLabel( 'Preview height' );
	await height.selectOption( '640' );
	await expect( viewport.locator( 'iframe' ) ).toHaveCSS( 'height', '640px' );
	await expect( inner.locator( 'output' ) ).toHaveText( '£75.00' );
	await height.selectOption( '360' );
	await expect( viewport.locator( 'iframe' ) ).toHaveCSS( 'height', '360px' );
	await expect( page ).not.toHaveURL( /experience_id=/ );
	await close.click();
	await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );
	await expect( height ).toBeHidden();

	await page
		.getByLabel( 'Title', { exact: true } )
		.fill( 'Calculator preview fixture' );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	await expect( source ).toHaveValue( html );
	await preview.click();
	await expect( inner.locator( 'output' ) ).toHaveText( '£40.00' );

	await source.fill( html + '<p>Unsaved change</p>' );
	await expect( preview ).toBeEnabled();
	await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );
	await page.reload();
	await expect( source ).toHaveValue( html );
	await expect( preview ).toBeEnabled();
} );

test( 'F06-B01: preview example does not replace saved source', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );
	const source = page.getByLabel( 'HTML source' );
	const original = '<p>My saved experience</p>';
	await page
		.getByLabel( 'Title', { exact: true } )
		.fill( 'Unsaved preview fixture' );
	await source.fill( original );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( source ).toHaveValue( original );

	// Explicitly clear the textarea to insert the temporary example.
	await source.fill( '' );
	await page
		.getByRole( 'button', { name: 'Insert calculator example' } )
		.click();
	await page.getByRole( 'button', { name: 'Preview HTML' } ).click();
	await expect(
		page.locator( '#wpex-preview-viewport > iframe' )
	).toBeVisible();
	await page.reload();
	await expect( source ).toHaveValue( original );
	await expect(
		page.getByRole( 'button', { name: 'Preview HTML' } )
	).toBeEnabled();
} );

test( 'F02-B01: shared runtime runs a controlled fixture in a public WordPress page', async ( {
	page,
} ) => {
	await page.goto( '/' );
	await page.addScriptTag( {
		url: '/wp-content/plugins/wp-experiences/build/index.js',
	} );
	await page.evaluate( () => {
		const host = document.createElement( 'div' );
		host.id = 'public-runtime-probe';
		document.body.append( host );
		window.wpExperiencesRuntime.mount(
			host,
			'<button id="quiz">Choose answer</button><script>document.querySelector("button").onclick=e=>e.target.textContent="Correct"</script>',
			'Public runtime fixture'
		);
	} );
	const quiz = page
		.locator( '#public-runtime-probe' )
		.frameLocator( 'iframe' )
		.frameLocator( 'iframe' )
		.getByRole( 'button' );
	await quiz.click();
	await expect( quiz ).toHaveText( 'Correct' );
} );

test( 'F02-B02/B03: local WordPress observer sees no requests from the wrapped fixture', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );
	const hits = '/wp-admin/admin-ajax.php?action=wpex_runtime_test_hit';
	const results = '/wp-admin/admin-ajax.php?action=wpex_runtime_test_results';

	const control = await ( await page.request.get( hits ) ).json();
	expect( control.success ).toBe( true );
	expect( control.data.authenticated ).toBe( true );
	const before = control.data.count;

	await page.evaluate( ( hitPath ) => {
		const host = document.createElement( 'div' );
		host.id = 'authenticated-runtime-probe';
		document.getElementById( 'wpbody-content' ).prepend( host );
		const target = JSON.stringify( window.location.origin + hitPath );
		window.wpExperiencesRuntime.mount(
			host,
			'<p id="result">pending</p><button>Navigation probe</button><script>const target=' +
				target +
				';fetch(target,{credentials:"include"}).then(()=>document.querySelector("#result").textContent="allowed",()=>document.querySelector("#result").textContent="blocked");document.querySelector("button").onclick=()=>{window.location.href=target}</script>',
			'Authenticated local fixture'
		);
	}, hits );
	const inner = page
		.locator( '#authenticated-runtime-probe' )
		.frameLocator( 'iframe' )
		.frameLocator( 'iframe' );
	await expect( inner.locator( '#result' ) ).toHaveText( 'blocked' );
	await inner.getByRole( 'button', { name: 'Navigation probe' } ).click();
	await page.waitForTimeout( 1000 );
	const after = await ( await page.request.get( results ) ).json();
	expect( after.data.count ).toBe( before );
	await expect( page ).toHaveURL( /page=wpex-experiences/ );
} );

test( 'F05-B01/F06-B01: round-trip standalone HTML without implicit execution', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );
	const source = page.getByLabel( 'HTML source' );
	const input = page.getByLabel( 'Import HTML file' );
	const download = page.getByRole( 'button', { name: 'Download HTML' } );
	const html =
		'<!doctype html><html lang="en"><body><label>Colour <select><option>red</option><option>blue</option></select></label>' +
		'<svg width="60" height="60"><circle cx="30" cy="30" r="25" fill="red"/></svg>' +
		'<script>window.__wpexExecuted = true;document.querySelector("select").onchange = (event) => ' +
		'document.querySelector("circle").setAttribute("fill", event.target.value);</script></body></html>';

	await expect( download ).toBeDisabled();
	await input.setInputFiles( {
		name: 'experience.html',
		mimeType: 'text/html',
		buffer: Buffer.from( [ 0xff ] ),
	} );
	await expect( page.locator( '#wpex-file-status' ) ).toHaveText(
		'Choose a non-empty UTF-8 HTML file up to 2 MiB.'
	);
	await expect( source ).toHaveValue( '' );

	await input.setInputFiles( {
		name: 'experience.html',
		mimeType: 'text/html',
		buffer: Buffer.from( html ),
	} );
	await expect( source ).toHaveValue( html );
	await expect( input ).toBeDisabled();
	await expect( download ).toBeEnabled();
	await expect(
		page.getByRole( 'button', { name: 'Preview HTML' } )
	).toBeEnabled();
	expect(
		await page.evaluate( () => window.__wpexExecuted )
	).toBeUndefined();

	const downloaded = page.waitForEvent( 'download' );
	await download.click();
	const file = await downloaded;
	expect( file.suggestedFilename() ).toBe( 'index.html' );
	const stream = await file.createReadStream();
	const chunks = [];
	for await ( const chunk of stream ) {
		chunks.push( chunk );
	}
	expect( Buffer.concat( chunks ).toString( 'utf8' ) ).toBe( html );

	await page
		.getByLabel( 'Title', { exact: true } )
		.fill( 'Imported document' );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	await expect( source ).toHaveValue( html );
	await page.reload();
	await expect( source ).toHaveValue( html );
	await expect(
		page.getByRole( 'button', { name: 'Preview HTML' } )
	).toBeEnabled();
	await expect(
		page.getByRole( 'button', { name: 'Publish saved HTML' } )
	).toBeEnabled();
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Not published.'
	);
	await expect( page.locator( '#wpex-preview-viewport iframe' ) ).toHaveCount(
		0
	);
	await expect( page.getByLabel( 'Colour' ) ).toHaveCount( 0 );
	expect(
		await page.evaluate( () => window.__wpexExecuted )
	).toBeUndefined();
	await page.getByRole( 'button', { name: 'Preview HTML' } ).click();
	const preview = page
		.locator( '#wpex-preview-viewport' )
		.frameLocator( 'iframe' )
		.frameLocator( 'iframe' );
	await preview.getByLabel( 'Colour' ).selectOption( 'blue' );
	await expect( preview.locator( 'circle' ) ).toHaveAttribute(
		'fill',
		'blue'
	);
} );

test( 'F06-B01: source and preview share a responsive workspace', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.setViewportSize( { width: 1440, height: 1000 } );
	await page.goto( editorUrl );

	const source = page.getByLabel( 'HTML source' );
	const preview = page.getByRole( 'region', { name: 'Preview' } );
	await expect( source ).toBeVisible();
	await expect( preview.getByRole( 'status' ) ).toBeVisible();

	const sourceBounds = await source.boundingBox();
	const previewBounds = await preview.boundingBox();
	expect( sourceBounds.x + sourceBounds.width ).toBeLessThanOrEqual(
		previewBounds.x
	);
	await page
		.getByRole( 'button', { name: 'Insert calculator example' } )
		.click();
	await preview.getByRole( 'button', { name: 'Preview HTML' } ).click();
	await expect(
		preview
			.frameLocator( 'iframe' )
			.frameLocator( 'iframe' )
			.getByRole( 'heading', { name: 'Discount calculator' } )
	).toBeVisible();

	await page.setViewportSize( { width: 390, height: 844 } );
	const narrowSource = await source.boundingBox();
	const narrowPreview = await preview.boundingBox();
	expect( narrowPreview.y ).toBeGreaterThanOrEqual(
		narrowSource.y + narrowSource.height
	);
	expect( narrowPreview.x + narrowPreview.width ).toBeLessThanOrEqual( 390 );
	await expect(
		preview.getByRole( 'button', { name: 'Close preview' } )
	).toBeEnabled();
} );

test( 'F06-B01/F02-B01: the admin previews unsaved HTML', async ( {
	page,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );

	const html =
		'<!doctype html><style>button{color:blue}</style>' +
		'<button type="button">Add points</button><output>0</output>' +
		'<script>let points = 0; document.querySelector("button").onclick = () => {' +
		'document.querySelector("output").value = points += 2; };</script>';
	const source = page.getByLabel( 'HTML source' );
	await page.getByLabel( 'Title', { exact: true } ).fill( 'Points counter' );
	await source.fill( html );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	await page.waitForFunction(
		() => typeof window.wpExperiencesRuntime?.mount === 'function'
	);
	const previewButton = page.getByRole( 'button', {
		name: 'Preview HTML',
	} );
	const viewport = page.locator( '#wpex-preview-viewport' );
	const outer = viewport.frameLocator( 'iframe' );
	const preview = outer.frameLocator( 'iframe' );

	for ( const points of [ 3, 5 ] ) {
		const editedHtml = html.replace( 'points += 2', 'points += ' + points );
		await source.evaluate( ( editor, value ) => {
			editor.value = value;
			editor.dispatchEvent(
				new window.Event( 'input', { bubbles: true } )
			);
		}, editedHtml );
		await expect( source ).toHaveValue( editedHtml );
		await expect( previewButton ).toBeEnabled();
		await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );

		await previewButton.click();
		await expect( viewport.locator( 'iframe' ) ).toHaveAttribute(
			'sandbox',
			'allow-scripts'
		);
		await expect( preview.locator( 'output' ) ).toHaveText( '0' );
		await expect( outer.locator( 'iframe' ) ).toHaveAttribute(
			'sandbox',
			'allow-scripts'
		);
		const button = preview.getByRole( 'button', { name: 'Add points' } );
		await expect( button ).toHaveCSS( 'color', 'rgb(0, 0, 255)' );
		await button.click();
		await expect( preview.locator( 'output' ) ).toHaveText(
			String( points )
		);
		await expect(
			page.getByRole( 'button', { name: 'Add points' } )
		).toHaveCount( 0 );
	}

	await source.evaluate( ( editor ) => {
		editor.value = 'a'.repeat( 2 * 1024 * 1024 + 1 );
		editor.dispatchEvent( new window.Event( 'input', { bubbles: true } ) );
	} );
	await previewButton.click();
	await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );
	await expect( page.locator( '#wpex-preview-status' ) ).toHaveText(
		'The preview could not start.'
	);

	await page.reload();
	await expect( source ).toHaveValue( html );
	await expect( previewButton ).toBeEnabled();
	await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );
	await previewButton.click();
	await preview.getByRole( 'button', { name: 'Add points' } ).click();
	await expect( preview.locator( 'output' ) ).toHaveText( '2' );
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Not published.'
	);
} );
