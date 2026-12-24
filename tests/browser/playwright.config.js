const { defineConfig } = require( '@playwright/test' );

module.exports = defineConfig( {
	testDir: '.',
	testMatch: 'runtime.spec.js',
	webServer: {
		command: 'python3 server.py',
		cwd: __dirname,
		url: 'http://127.0.0.1:8765/fixtures/runtime.html',
		reuseExistingServer: false,
	},
	use: { baseURL: 'http://127.0.0.1:8765' },
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium' } },
		{ name: 'firefox', use: { browserName: 'firefox' } },
		{ name: 'webkit', use: { browserName: 'webkit' } },
	],
} );
