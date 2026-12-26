const { expect } = require( '@playwright/test' );

// Establish a real WordPress user session via the shared context cookie jar.
// Login form interactions are not part of the Experience contracts.
async function logIn( page, username, password ) {
	const login = await page.request.get( '/wp-login.php' );
	await expect( login ).toBeOK();
	const response = await page.request.post( '/wp-login.php', {
		form: {
			log: username,
			pwd: password,
			testcookie: '1',
			redirect_to: '/wp-admin/',
		},
	} );
	await expect( response ).toBeOK();
	expect( response.url() ).toMatch( /\/wp-admin\// );

	// Verify that the real browser shares the authenticated session.
	await page.goto( '/wp-admin/' );
	await expect( page ).toHaveURL( /\/wp-admin\// );
}

module.exports = { logIn };
