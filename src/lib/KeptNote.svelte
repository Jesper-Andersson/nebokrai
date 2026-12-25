<!-- Where progress is kept, for someone who is logged out, with the Log in
     button that moves it to an account. One note for every page that keeps
     progress: until 2026-12-22 Learn, Flashcards, the alphabet, grammar
     practice and Saved each said it in words of their own, and two of them said
     it to people who were logged in too. Logged in, there is nothing to warn of.

     `newcomer` is /learn's first question, where there is no progress to speak
     of yet: it only asks whether the visitor has an account. `warn` is a
     browser that may delete the progress after a week away (review/forget.ts):
     then that is said, before either of the others. First of all comes that the
     cards of an account were here and are in it still: a log-in runs out after
     30 days, and every deck at nought looked like all of it lost. -->
<script lang="ts">
	import { page } from '$app/state';
	import LoginButton from '#lib/LoginButton.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { Provider } from '#lib/server/users.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let { newcomer = false, warn = false }: { newcomer?: boolean; warn?: boolean } = $props();

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));
	/** None where accounts are not set up: then there is no button, and nothing asks for a log-in. */
	let providers = $derived((page.data.providers ?? []) as Provider[]);
</script>

{#if !saved.signedIn && (providers.length || !newcomer)}
	<div class="kept no-print">
		<p>
			{#if review.away && !saved.items.length && providers.length}{m.account.away}{:else if warn && providers.length}{m.account.forget.text}{:else if newcomer}{m.account.haveOne}{:else}{m.account.kept}{#if providers.length}{' '}{m.account.keptLogIn}{/if}{/if}
		</p>
		<LoginButton />
	</div>
{/if}

<style>
	/* The note with a small Log in button beside it, on one line where there
	   is room (user, 2026-11-16); in a narrow column the button wraps under */
	.kept {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.9rem;
	}

	.kept :global(.ui-btn) {
		padding-block: 0.3rem;
		font-size: var(--text-sm);
	}

	.kept p {
		flex: 1 1 14rem;
		margin: 0;
		color: var(--on-page);
		font-size: var(--text-sm);
		line-height: 1.45;
	}
</style>
