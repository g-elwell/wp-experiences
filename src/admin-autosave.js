( function () {
	const form = document.getElementById( 'wpex-draft-form' );
	if ( ! form ) {
		return;
	}

	const {
		wpex_title: title,
		wpex_html: editor,
		experience_id: id,
	} = form.elements;
	const status = document.getElementById( 'wpex-autosave-status' );
	let lastTitle = title.defaultValue;
	let lastSource = editor.defaultValue;
	let timer;
	let pending;
	let submitting = false;

	async function autosave() {
		const source = editor.value;
		const name = title.value;
		if (
			! name.trim() ||
			! source.trim() ||
			( name === lastTitle && source === lastSource )
		) {
			return;
		}

		try {
			const response = await window.fetch( window.ajaxurl, {
				method: 'POST',
				body: new window.URLSearchParams( {
					action: 'wpex_autosave',
					_ajax_nonce: form.dataset.autosaveNonce,
					experience_id: id.value,
					wpex_title: name,
					wpex_html: source,
				} ),
			} );
			const result = await response.json();
			if ( ! response.ok || ! result.success ) {
				throw new Error();
			}
			if ( result.data?.id ) {
				id.value = result.data.id;
				form.elements._wpnonce.value = result.data.nonce;
				window.history.replaceState( null, '', result.data.url );
			}
			lastTitle = name;
			lastSource = source;
			if ( title.value === name && editor.value === source ) {
				status.textContent = form.dataset.autosaveSaved;
			}
		} catch {
			status.textContent = form.dataset.autosaveError;
		}
	}

	function schedule() {
		status.textContent = '';
		window.clearTimeout( timer );
		if ( pending || submitting ) {
			return;
		}
		timer = window.setTimeout( async () => {
			const name = title.value;
			const source = editor.value;
			pending = autosave();
			await pending;
			pending = undefined;
			if ( title.value !== name || editor.value !== source ) {
				schedule();
			}
		}, 10000 );
	}

	title.addEventListener( 'input', schedule );
	editor.addEventListener( 'input', schedule );
	if ( title.value !== lastTitle || editor.value !== lastSource ) {
		schedule();
	}
	form.addEventListener( 'submit', async ( event ) => {
		window.clearTimeout( timer );
		if ( pending ) {
			event.preventDefault();
			if ( ! submitting ) {
				submitting = true;
				await pending;
				form.requestSubmit();
				submitting = false;
			}
		}
	} );
} )();
