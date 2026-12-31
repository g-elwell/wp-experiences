const { Buffer } = require( 'buffer' );
const { randomUUID } = require( 'crypto' );
const { test, expect } = require( '@playwright/test' );

const { logIn } = require( './login' );

const editorUrl = '/wp-admin/admin.php?page=wpex-experiences';

test( 'F01-B04/B06/B09, F02-B01, F03-B01, F05-B01 and F06-B01: author-to-reader journey', async ( {
	page,
	browser,
	browserName,
} ) => {
	test.setTimeout( 90_000 );
	await logIn( page, 'admin', 'password' );
	await page.goto( editorUrl );
	const suffix = browserName + ' ' + randomUUID();
	const title = 'Published counter ' + suffix;
	const candidateTitle = 'Unpublished candidate ' + suffix;
	await page.getByLabel( 'Title', { exact: true } ).fill( title );
	const source = page.getByLabel( 'HTML source' );
	const html =
		'<!doctype html><style>output{color:teal}</style><button type="button">Add points</button><output>0</output>' +
		'<script>window.wpexCounterRan = true; document.querySelector("button").onclick = () => {' +
		'const output = document.querySelector("output"); output.value = Number(output.value) + 1; };</script>';
	await page.getByLabel( 'Import HTML file' ).setInputFiles( {
		name: 'counter.html',
		mimeType: 'text/html',
		buffer: Buffer.from( html ),
	} );
	await expect( source ).toHaveValue( html );
	const previewButton = page.getByRole( 'button', { name: 'Preview HTML' } );
	const viewport = page.locator( '#wpex-preview-viewport' );
	const preview = viewport.frameLocator( 'iframe' ).frameLocator( 'iframe' );
	await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );
	await previewButton.click();
	await preview.getByRole( 'button', { name: 'Add points' } ).click();
	await expect( preview.locator( 'output' ) ).toHaveText( '1' );
	const editedHtml = html.replace( '+ 1;', '+ 2;' );
	await source.fill( editedHtml );
	await expect( viewport.locator( 'iframe' ) ).toHaveCount( 0 );
	await previewButton.click();
	await preview.getByRole( 'button', { name: 'Add points' } ).click();
	await expect( preview.locator( 'output' ) ).toHaveText( '2' );
	await expect( page ).not.toHaveURL( /experience_id=/ );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect( page ).toHaveURL( /experience_id=\d+/ );
	const id = new URL( page.url() ).searchParams.get( 'experience_id' );
	await page.reload();
	await expect( source ).toHaveValue( editedHtml );
	const download = page.waitForEvent( 'download' );
	await page.getByRole( 'button', { name: 'Download HTML' } ).click();
	const file = await download;
	expect( file.suggestedFilename() ).toBe( 'index.html' );
	const chunks = [];
	for await ( const chunk of await file.createReadStream() ) {
		chunks.push( chunk );
	}
	expect( Buffer.concat( chunks ).toString( 'utf8' ) ).toBe( editedHtml );

	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Not published.'
	);

	const noNonce = await page.request.post( '/wp-admin/admin-post.php', {
		form: { action: 'wpex_publish_release', experience_id: id },
	} );
	expect( noNonce.status() ).toBe( 403 );
	await page.getByLabel( 'HTML source' ).fill( '<p>Unsaved HTML</p>' );
	await page.getByRole( 'button', { name: 'Publish saved HTML' } ).click();
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Published: ' + title
	);

	await page.getByLabel( 'Title', { exact: true } ).fill( candidateTitle );
	await page
		.getByLabel( 'HTML source' )
		.fill( '<p>Unpublished candidate</p>' );
	await page.getByRole( 'button', { name: 'Save draft' } ).click();
	await expect(
		page.getByRole( 'button', { name: 'Publish saved HTML' } )
	).toBeEnabled();
	await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
		'Published: ' + title
	);

	// A normal editor can select the released identity, not manage its source.
	const editorPage = await browser.newPage( {
		baseURL: new URL( page.url() ).origin,
	} );
	let postId;
	try {
		await logIn( editorPage, 'wpex-editor', 'wpex-test-password' );
		const denied = await editorPage.request.post(
			'/wp-admin/admin-post.php',
			{
				form: { action: 'wpex_publish_release', experience_id: id },
			}
		);
		expect( denied.status() ).toBe( 403 );
		await editorPage.goto( '/wp-admin/post-new.php' );
		await editorPage.waitForFunction(
			() =>
				window.wp?.blocks?.getBlockType( 'wpex/experience' ) &&
				window.wp.data.select( 'core/block-editor' ) &&
				window.wp.data.select( 'core/editor' )?.getCurrentPost()?.id
		);
		const closeGuide = editorPage.getByRole( 'button', {
			name: 'Close',
			exact: true,
		} );
		if ( await closeGuide.first().isVisible() ) {
			await closeGuide.first().click();
		}
		// Use Gutenberg's native insertion API, then exercise the visible pickers.
		await editorPage.evaluate( async () => {
			const block = () =>
				window.wp.blocks.createBlock( 'wpex/experience' );
			await window.wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks( [ block(), block() ] );
		} );
		// Confirm the store accepted both insertions before waiting for the UI.
		await expect
			.poll( () =>
				editorPage.evaluate(
					() =>
						window.wp.data
							.select( 'core/block-editor' )
							.getBlocks()
							.filter(
								( block ) => block.name === 'wpex/experience'
							).length
				)
			)
			.toBe( 2 );

		// The canvas can be mounted or replaced while Gutenberg initialises.
		// Resolve the actual rendered controls rather than sampling iframe
		// existence once and waiting on a stale choice of document.
		let canvas = editorPage;
		await expect
			.poll( async () => {
				const count = await editorPage
					.getByLabel( 'Published Experience', { exact: true } )
					.count();
				canvas = editorPage;
				if ( count === 2 ) {
					return count;
				}
				const frame = editorPage.locator(
					'iframe[name="editor-canvas"]'
				);
				if ( await frame.count() ) {
					canvas = frame.contentFrame();
					return canvas
						.getByLabel( 'Published Experience', { exact: true } )
						.count();
				}
				return count;
			} )
			.toBe( 2 );
		const pickers = canvas.getByLabel( 'Published Experience', {
			exact: true,
		} );
		await expect(
			pickers.nth( 0 ).locator( 'option', { hasText: title } )
		).toHaveCount( 1 );
		await expect(
			pickers
				.nth( 0 )
				.getByRole( 'option', { name: candidateTitle, exact: true } )
		).toHaveCount( 0 );
		await pickers.nth( 0 ).selectOption( id );
		await pickers.nth( 1 ).selectOption( id );

		const chosen = await editorPage.evaluate( () =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.filter( ( block ) => block.name === 'wpex/experience' )
				.map( ( block ) => block.attributes.experienceId )
		);
		expect( chosen ).toEqual( [ Number( id ), Number( id ) ] );

		postId = await editorPage.evaluate( async ( name ) => {
			const editor = window.wp.data.dispatch( 'core/editor' );
			editor.editPost( { title: name, status: 'publish' } );
			await editor.savePost();
			return window.wp.data.select( 'core/editor' ).getCurrentPostId();
		}, 'Experience demo ' + browserName );
		await editorPage.waitForFunction(
			() =>
				window.wp.data.select( 'core/editor' ).getCurrentPost()
					.status === 'publish'
		);
	} finally {
		await editorPage.close();
	}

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
		await expect( first.locator( 'output' ) ).toHaveText( '0' );
		await expect( first.locator( 'output' ) ).toHaveCSS(
			'color',
			'rgb(0, 128, 128)'
		);
		await expect( second.locator( 'output' ) ).toHaveText( '0' );
		await first.getByRole( 'button', { name: 'Add points' } ).click();
		await expect( first.locator( 'output' ) ).toHaveText( '2' );
		await expect( second.locator( 'output' ) ).toHaveText( '0' );
		await expect(
			reader.getByRole( 'button', { name: 'Add points' } )
		).toHaveCount( 0 );
		expect(
			await reader.evaluate( () => window.wpexCounterRan )
		).toBeUndefined();
		await expect( reader.getByText( 'Unpublished candidate' ) ).toHaveCount(
			0
		);
		await page.goto( editorUrl + '&experience_id=' + id );
		await expect( source ).toHaveValue( '<p>Unpublished candidate</p>' );
		await page
			.getByRole( 'button', { name: 'Publish saved HTML' } )
			.click();
		await expect( page.locator( '#wpex-release-status' ) ).toHaveText(
			'Published: ' + candidateTitle
		);
		await reader.reload();
		await expect(
			first.getByText( 'Unpublished candidate' )
		).toBeVisible();
		await expect(
			second.getByText( 'Unpublished candidate' )
		).toBeVisible();
	} finally {
		await anonymous.close();
	}
} );
