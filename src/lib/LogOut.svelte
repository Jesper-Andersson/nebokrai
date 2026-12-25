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

	/** The longest it is waited for: with a line that brings nothing they are kept here for the next log-in. */
	const WAIT_MS = 3000;
	let leaving = $state(false);

	async function leave(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		if (leaving) return;
		leaving = true;
		const form = event.currentTarget;
		await Promise.race([
			Promise.allSettled([review.flush(), saved.flush()]), new Promise((done) => setTimeout(done, WAIT_MS))
		]);
		form.submit();
		// Come back to with Back, or with no connection to leave by
		leaving = false;
	}
</script>

<form method="POST" action="/logout" onsubmit={leave}>
	<button type="submit" class="ui-btn">{m.account.signOut}</button>
</form>
