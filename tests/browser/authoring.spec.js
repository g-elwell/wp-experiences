const { test, expect } = require( '@playwright/test' );

const editorUrl = '/wp-admin/admin.php?page=wpex-experiences';

async function logIn( page, username, password ) {
	await page.goto( '/wp-login.php' );
	await page.locator( '#user_login' ).fill( username );
	await page.locator( '#user_pass' ).fill( password );
	await page.locator( '#wp-submit' ).click();
	await expect( page ).toHaveURL( /\/wp-admin\// );
}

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
		page.getByText( 'Interactive preview is unavailable', { exact: false } )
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
