const { defineConfig } = require( '@playwright/test' );

module.exports = defineConfig( {
	testDir: '.',
	testMatch: [
		'runtime.spec.js',
		'problematic.spec.js',
		'transports.spec.js',
	],
	// The local HTTP observer uses a shared ledger. Run specs serially.
	workers: 1,
	reporter: [
		[ 'list' ],
		[ 'json', { outputFile: '../../test-results/runtime-report.json' } ],
	],
	webServer: {
		command: 'python3 server.py',
		cwd: __dirname,
		url: 'http://127.0.0.1:8765/fixtures/runtime.html',
		reuseExistingServer: false,
	},
	use: { baseURL: 'http://127.0.0.1:8765' },
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium' } },
		{
			name: 'firefox',
			use: {
				browserName: 'firefox',
				// Exercise the positive control with hyperlink auditing enabled.
				launchOptions: {
					firefoxUserPrefs: { 'browser.send_pings': true },
				},
			},
		},
		{ name: 'webkit', use: { browserName: 'webkit' } },
	],
} );
