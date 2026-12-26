const { test, expect } = require( '@playwright/test' );
const { logIn } = require( './login' );

test( 'F02-B06/F03-B01: published reader help remains accessible before and after mount', async ( {
	page,
	browser,
	browserName,
} ) => {
	// Create a real release and post, not a synthetic public DOM marker.
	test.setTimeout( 60000 );
	await logIn( page, 'admin', 'password' );
	await page.goto( '/wp-admin/admin.php?page=wpex-experiences' );
	const title = 'Fallback calculator ' + browserName;
	await page.getByLabel( 'Title', { exact: true } ).fill( title );
	await page
		.getByRole( 'button', { name: 'Insert calculator example' } )
		.click();
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	const id = Number(
		new URL( page.url() ).searchParams.get( 'experience_id' )
	);
	await page.getByRole( 'button', { name: 'Publish saved example' } ).click();
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Published: ' + title
	);

	// Use the real WordPress REST endpoint through the editor's API client.
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForFunction(
		() =>
			typeof window.wp?.apiFetch === 'function' &&
			window.wp.data?.select( 'core/editor' )?.getCurrentPost()?.id
	);
	const postId = await page.evaluate( async ( experienceId ) => {
		const post = await window.wp.apiFetch( {
			path: '/wp/v2/posts',
			method: 'POST',
			data: {
				title: 'Published fallback test',
				status: 'publish',
				content:
					'<!-- wp:wpex/experience ' +
					JSON.stringify( { experienceId } ) +
					' /-->',
			},
		} );
		return post.id;
	}, id );
	const url = new URL( '/?p=' + postId, page.url() ).href;

	const noJavaScript = await browser.newContext( {
		javaScriptEnabled: false,
	} );
	try {
		const reader = await noJavaScript.newPage();
		await reader.goto( url );
		const block = reader.locator( '.wp-block-wpex-experience' );
		await expect( block ).toHaveCount( 1 );
		await expect( block.locator( 'iframe' ) ).toHaveCount( 0 );
		const fallback = block.locator( 'details.wpex-runtime-fallback' );
		await expect( fallback ).toHaveAttribute( 'open', '' );
		await expect(
			fallback.getByText( /requires JavaScript/ )
		).toBeVisible();
	} finally {
		await noJavaScript.close();
	}

	const anonymous = await browser.newContext();
	try {
		const reader = await anonymous.newPage();
		await reader.goto( url );
		const block = reader.locator( '.wp-block-wpex-experience' );
		const outer = block.locator( 'iframe' );
		const inner = outer.contentFrame().frameLocator( 'iframe' );
		await expect( inner.locator( 'output' ) ).toHaveText( '£40.00' );
		const fallback = block.locator( 'details.wpex-runtime-fallback' );
		await expect( fallback ).toHaveJSProperty( 'open', false );
		await fallback.locator( 'summary' ).click();
		await expect(
			fallback.getByText( /requires JavaScript/ )
		).toBeVisible();

		// A stricter host CSP allows the external plugin bundle but blocks
		// inline bootstrap execution. The plugin must not relax host policy
		// or remove its help based on a synchronous mount result.
		const publicUrl = reader.url();
		await reader.route( publicUrl, async ( route ) => {
			const response = await route.fetch();
			await route.fulfill( {
				response,
				headers: {
					...response.headers(),
					'content-security-policy': "script-src 'self'",
				},
			} );
		} );
		await reader.reload();
		await expect( outer ).toBeVisible();
		await expect( outer.contentFrame().locator( 'body' ) ).toBeAttached();
		await reader.waitForTimeout( 1000 );
		await expect( outer.contentFrame().locator( 'iframe' ) ).toHaveCount(
			0
		);
		await expect( fallback ).toHaveJSProperty( 'open', false );
		await fallback.locator( 'summary' ).click();
		await expect(
			fallback.getByText( /requires JavaScript/ )
		).toBeVisible();
	} finally {
		await anonymous.close();
	}
} );
