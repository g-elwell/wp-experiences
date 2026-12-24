const { test, expect } = require( '@playwright/test' );

const editorUrl = '/wp-admin/admin.php?page=wpex-experiences';

async function logIn( page, username, password ) {
	await page.goto( '/wp-login.php' );
	await page.locator( '#user_login' ).fill( username );
	await page.locator( '#user_pass' ).fill( password );
	await page.locator( '#wp-submit' ).click();
	await expect( page ).toHaveURL( /\/wp-admin\// );
}

test( 'F01-B04/B06/B09 and F03-B01: publish, select and render two independent instances', async ( {
	page,
	browser,
	browserName,
} ) => {
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );
	const title = 'Published calculator ' + browserName;
	await page.getByLabel( 'Title', { exact: true } ).fill( title );
	await page
		.getByRole( 'button', { name: 'Insert calculator example' } )
		.click();
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	const id = new URL( page.url() ).searchParams.get( 'experience_id' );
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Not published.'
	);

	const noNonce = await page.request.post( '/wp-admin/admin-post.php', {
		form: { action: 'wpex_publish_release', experience_id: id },
	} );
	expect( noNonce.status() ).toBe( 403 );
	await page.getByRole( 'button', { name: 'Publish saved example' } ).click();
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Published: ' + title
	);

	await page
		.getByLabel( 'Title', { exact: true } )
		.fill( 'Unpublished candidate ' + browserName );
	await page
		.getByLabel( 'HTML source' )
		.fill( '<p>Unpublished candidate</p>' );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect(
		page.getByRole( 'button', { name: 'Publish saved example' } )
	).toBeDisabled();
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Published: ' + title
	);

	// A normal editor can select the released identity, not manage its source.
	await page.context().clearCookies();
	await logIn( page, 'wpex-editor', 'wpex-test-password' );
	const denied = await page.request.post( '/wp-admin/admin-post.php', {
		form: { action: 'wpex_publish_release', experience_id: id },
	} );
	expect( denied.status() ).toBe( 403 );
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForFunction(
		() =>
			window.wp?.blocks?.getBlockType( 'wpex/experience' ) &&
			window.wp.data.select( 'core/block-editor' )
	);
	const closeGuide = page.getByRole( 'button', {
		name: 'Close',
		exact: true,
	} );
	if ( await closeGuide.first().isVisible() ) {
		await closeGuide.first().click();
	}
	// Use Gutenberg's native insertion API, then exercise the visible pickers.
	await page.evaluate( () => {
		const block = () => window.wp.blocks.createBlock( 'wpex/experience' );
		window.wp.data
			.dispatch( 'core/block-editor' )
			.insertBlocks( [ block(), block() ] );
	} );
	const canvas = ( await page
		.locator( 'iframe[name="editor-canvas"]' )
		.count() )
		? page.frameLocator( 'iframe[name="editor-canvas"]' )
		: page;
	const pickers = canvas.getByLabel( 'Published Experience', {
		exact: true,
	} );
	await expect( pickers ).toHaveCount( 2 );
	await expect(
		pickers.nth( 0 ).locator( 'option', { hasText: title } )
	).toHaveCount( 1 );
	await expect(
		pickers
			.nth( 0 )
			.locator( 'option', { hasText: 'Unpublished candidate' } )
	).toHaveCount( 0 );
	await pickers.nth( 0 ).selectOption( id );
	await pickers.nth( 1 ).selectOption( id );

	const chosen = await page.evaluate( () =>
		window.wp.data
			.select( 'core/block-editor' )
			.getBlocks()
			.filter( ( block ) => block.name === 'wpex/experience' )
			.map( ( block ) => block.attributes.experienceId )
	);
	expect( chosen ).toEqual( [ Number( id ), Number( id ) ] );

	const postId = await page.evaluate( async ( name ) => {
		const editor = window.wp.data.dispatch( 'core/editor' );
		editor.editPost( { title: name, status: 'publish' } );
		await editor.savePost();
		return window.wp.data.select( 'core/editor' ).getCurrentPostId();
	}, 'Experience demo ' + browserName );
	await page.waitForFunction(
		() =>
			window.wp.data.select( 'core/editor' ).getCurrentPost().status ===
			'publish'
	);

	const anonymous = await browser.newContext();
	try {
		const reader = await anonymous.newPage();
		await reader.goto( new URL( '/?p=' + postId, page.url() ).href );
		const published = reader.locator( '.wp-block-wpex-experience' );
		await expect( published ).toHaveCount( 2 );
		const first = published
			.nth( 0 )
			.frameLocator( 'iframe' )
			.frameLocator( 'iframe' );
		const second = published
			.nth( 1 )
			.frameLocator( 'iframe' )
			.frameLocator( 'iframe' );
		await expect( first.locator( 'output' ) ).toHaveText( '£40.00' );
		await expect( second.locator( 'output' ) ).toHaveText( '£40.00' );
		await first.getByLabel( 'Original price (£)' ).fill( '100' );
		await first.getByRole( 'button', { name: 'Calculate' } ).click();
		await expect( first.locator( 'output' ) ).toHaveText( '£80.00' );
		await expect( second.locator( 'output' ) ).toHaveText( '£40.00' );
		await expect( reader.getByText( 'Unpublished candidate' ) ).toHaveCount(
			0
		);
	} finally {
		await anonymous.close();
	}
} );
