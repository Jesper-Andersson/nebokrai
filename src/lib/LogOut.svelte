<!-- Log out, in the settings menu and on the Saved page. The last flashcard
     answered is sent only with the next one, so that it can be undone, and a
     word just saved may still be on its way: they go to the account first.
     Until 2026-12-25 that answer stayed behind in this browser, and another
     device asked the card again. Without scripts it is a plain form. -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	let m = $derived(messagesFor(settings.lang));

	/** The longest it is waited for. With a line that brings nothing, what is not on its way yet is kept here for the next log-in. */
	const WAIT_MS = 3000;
	/** An import is lost if it is cut off, and may take this long (saved.svelte.ts). */
	const IMPORT_MS = 60_000;
	let leaving = $state(false);

	async function leave(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		if (leaving) return;
		leaving = true;
		const { action } = event.currentTarget;
		const most = saved.importing ? IMPORT_MS : WAIT_MS;
		await Promise.race([
			Promise.allSettled([review.flush(), saved.flush()]), new Promise((done) => setTimeout(done, most))
		]);
		// A form of its own: the settings menu may have been closed meanwhile, and
		// this one with it, and one that is not on the page is not submitted
		const form = Object.assign(document.createElement('form'), { method: 'post', action });
		document.body.append(form);
		form.submit();
	}
</script>

<!-- Come back to with Back -->
<svelte:window onpageshow={() => (leaving = false)} />

<form method="POST" action="/logout" onsubmit={leave}>
	<button type="submit" class="ui-btn" aria-busy={leaving}>{leaving ? m.account.signingOut : m.account.signOut}</button>
	<span class="ui-sr-only" role="status">{leaving ? m.account.signingOut : ''}</span>
</form>
