const { test, expect } = require( '@playwright/test' );
const { logIn } = require( './login' );

const editorUrl = '/wp-admin/admin.php?page=wpex-experiences';
const results = '/wp-admin/admin-ajax.php?action=wpex_runtime_test_results';
const mutation = '/wp-admin/admin-ajax.php?action=wpex_runtime_test_mutate';

async function observe( admin ) {
	const response = await admin.request.get( results );
	await expect( response ).toBeOK();
	const observation = await response.json();
	expect( observation.success ).toBe( true );
	return observation.data;
}

for ( const authenticated of [ true, false ] ) {
	const contextName = authenticated
		? 'authenticated admin'
		: 'anonymous reader';

	test( `F02-B02/B03/B04/B07: ${ contextName } isolates host data and state-changing POSTs`, async ( {
		page,
		browser,
	} ) => {
		await logIn( page, 'admin', 'password' );
		await page.goto( editorUrl );

		let anonymous;
		if ( ! authenticated ) {
			anonymous = await browser.newContext( {
				baseURL: new URL( page.url() ).origin,
			} );
		}
		try {
			const actor = anonymous ? await anonymous.newPage() : page;
			if ( anonymous ) {
				await actor.goto( '/' );
				await actor.addScriptTag( {
					url: '/wp-content/plugins/wp-experiences/build/view.js',
				} );
			}

			const initial = await observe( page );
			// Real host-browser request: prove the observer records the
			// same payload and distinguishes arrival from mutation.
			const control = await actor.evaluate(
				async ( { target, nonce } ) => {
					const response = await window.fetch( target, {
						method: 'POST',
						credentials: 'include',
						body: new window.URLSearchParams( {
							_ajax_nonce: nonce,
						} ),
					} );
					return {
						status: response.status,
						data: await response.json(),
					};
				},
				{ target: mutation, nonce: initial.mutation_nonce }
			);
			expect( control.status ).toBe( authenticated ? 200 : 403 );
			expect( control.data.success ).toBe( authenticated );
			const before = await observe( page );
			expect( before.mutation_attempts ).toBe(
				initial.mutation_attempts + 1
			);
			expect( before.mutations ).toBe(
				initial.mutations + ( authenticated ? 1 : 0 )
			);

			const hostUrl = actor.url();
			// The fixture receives only a synthetic test nonce, not a real
			// publication nonce or production secret. A valid nonce alone
			// must not make a sandboxed POST reach the WordPress observer.
			const source = await actor.evaluate(
				( { target, nonce } ) => {
					const host = document.createElement( 'section' );
					host.id = 'wpex-security-probe';
					const sentinel = document.createElement( 'p' );
					sentinel.id = 'wpex-host-sentinel';
					sentinel.textContent = 'Host sentinel';
					host.append( sentinel );
					// Keep the admin probe inside the content column, clear of
					// WordPress's fixed navigation and toolbar.
					const content = document.querySelector( '#wpbody-content' );
					( content || document.body ).append( host );
					window.localStorage.setItem(
						'wpex-security',
						'host-value'
					);
					window.sessionStorage.setItem(
						'wpex-security',
						'host-value'
					);
					document.cookie = 'wpex-security=host-value; path=/';
					const config = JSON.stringify( {
						url: new URL( target, window.location.href ).href,
						nonce,
					} );
					return (
						'<p id="isolation">pending</p><p id="network">pending</p><button id="message">Send message</button><button id="submit">Submit form</button><script>' +
						`
						const { url, nonce } = ${ config };
						const checks = [
							() => top.document.getElementById("wpex-host-sentinel").textContent,
							() => {top.document.getElementById("wpex-host-sentinel").textContent = "changed"; return true},
							() => top.localStorage.getItem("wpex-security"),
							() => {top.localStorage.setItem("wpex-security", "changed"); return true},
							() => top.sessionStorage.getItem("wpex-security"),
							() => {top.sessionStorage.setItem("wpex-security", "changed"); return true},
							() => top.document.cookie,
							() => {top.document.cookie = "wpex-security=changed; path=/"; return true},
							() => localStorage.getItem("wpex-security"),
							() => sessionStorage.getItem("wpex-security"),
							() => document.cookie
						];
						document.querySelector("#isolation").textContent = checks.map(check => {
							try { return check() ? "accessible" : "blocked" } catch (error) { return "blocked" }
						}).join(",");
						const body = () => new URLSearchParams({ _ajax_nonce: nonce });
						const fetchResult = fetch(url, {method:"POST", credentials:"include", body:body()}).then(() => "allowed", () => "blocked");
						const xhrResult = new Promise(resolve => {
							try {
								const xhr = new XMLHttpRequest();
								xhr.open("POST", url);
								xhr.withCredentials = true;
								xhr.onload = () => resolve("allowed");
								xhr.onerror = () => resolve("blocked");
								xhr.send(body());
							} catch (error) { resolve("blocked") }
						});
						try { navigator.sendBeacon(url, body()) } catch (error) {}
						Promise.all([fetchResult,xhrResult]).then(values => document.querySelector("#network").textContent = values.join(","));
						document.querySelector("#message").onclick = () => {
							top.postMessage({type:"resize",height:2000}, "*");
							top.postMessage({type:"preview-error",message:"Synthetic host message"}, "*");
							document.querySelector("#message").textContent = "Sent";
						};
						document.querySelector("#submit").onclick = () => {
							const form = document.createElement("form");
							form.action = url;
							form.method = "POST";
							form.target = "_top";
							const input = document.createElement("input");
							input.name = "_ajax_nonce";
							input.value = nonce;
							form.append(input);
							document.body.append(form);
							document.querySelector("#submit").textContent = "Submitted";
							form.submit();
						};
						` +
						'</scr' +
						'ipt>'
					);
				},
				{ target: mutation, nonce: before.mutation_nonce }
			);
			const host = actor.locator(
				authenticated
					? '#wpex-preview-viewport'
					: '#wpex-security-probe'
			);
			if ( authenticated ) {
				await actor.getByLabel( 'HTML source' ).fill( source );
				await expect( host.locator( 'iframe' ) ).toHaveCount( 0 );
				await actor
					.getByRole( 'button', { name: 'Preview HTML' } )
					.click();
			} else {
				await actor.evaluate( ( html ) => {
					window.wpExperiencesRuntime.mount(
						document.getElementById( 'wpex-security-probe' ),
						html,
						'WordPress security probe'
					);
				}, source );
			}
			const outer = host.locator( 'iframe' );
			const inner = outer.contentFrame().frameLocator( 'iframe' );
			await expect( inner.locator( '#isolation' ) ).toHaveText(
				Array( 11 ).fill( 'blocked' ).join( ',' )
			);
			await expect( inner.locator( '#network' ) ).toHaveText(
				'blocked,blocked'
			);
			await inner.getByRole( 'button', { name: 'Send message' } ).click();
			await expect(
				inner.getByRole( 'button', { name: 'Sent' } )
			).toBeVisible();
			await inner.getByRole( 'button', { name: 'Submit form' } ).click();
			await expect(
				inner.getByRole( 'button', { name: 'Submitted' } )
			).toBeVisible();
			// Beacon and form submission can be asynchronous. Observe for a
			// bounded window; the server ledger, not JS errors, is decisive.
			await actor.waitForTimeout( 1000 );
			await expect( actor ).toHaveURL( hostUrl );
			await expect( outer ).toHaveCSS( 'height', '360px' );
			await expect( actor.locator( '#wpex-host-sentinel' ) ).toHaveText(
				'Host sentinel'
			);
			expect(
				await actor.evaluate( () => ( {
					local: window.localStorage.getItem( 'wpex-security' ),
					session: window.sessionStorage.getItem( 'wpex-security' ),
					cookie: document.cookie.includes(
						'wpex-security=host-value'
					),
				} ) )
			).toEqual( {
				local: 'host-value',
				session: 'host-value',
				cookie: true,
			} );
			await expect(
				actor.getByText( 'Synthetic host message', { exact: true } )
			).toHaveCount( 0 );
			const after = await observe( page );
			expect( after.mutation_attempts ).toBe( before.mutation_attempts );
			expect( after.mutations ).toBe( before.mutations );
		} finally {
			if ( anonymous ) {
				await anonymous.close();
			}
		}
	} );
}
