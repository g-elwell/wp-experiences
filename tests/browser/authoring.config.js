const { defineConfig } = require( '@playwright/test' );

module.exports = defineConfig( {
	testDir: '.',
	testMatch: [
		'authoring.spec.js',
		'fallback.spec.js',
		'publication.spec.js',
		'security.spec.js',
	],
	use: { baseURL: 'http://localhost:8889' },
	workers: 1,
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium' } },
		{ name: 'firefox', use: { browserName: 'firefox' } },
		{ name: 'webkit', use: { browserName: 'webkit' } },
	],
} );
