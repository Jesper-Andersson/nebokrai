<!-- Over the flashcards of someone not signed in, in a browser that deletes
     what a site has stored after a week without a visit (review/forget.ts):
     what they stand to lose, and the Log in button that keeps it. Shown once
     there is something to lose; "Not now" puts it away for a few days. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import LoginButton from '#lib/LoginButton.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { NOT_NOW_FOR } from '#lib/review/forget.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const NOT_NOW_KEY = 'forget-not-now';
	// Until the browser has been asked, away: it must not flash up for someone who put it away
	let away = $state(true);

	onMount(() => {
		try {
			away = Date.now() - Number(localStorage.getItem(NOT_NOW_KEY) ?? 0) < NOT_NOW_FOR;
		} catch {
			away = false; // storage blocked
		}
	});

	function notNow() {
		away = true;
		// The button goes with the note, so the keyboard's place moves to the page under it
		document.getElementById('main')?.focus({ preventScroll: true });
		try {
			localStorage.setItem(NOT_NOW_KEY, String(Date.now()));
		} catch {
			// storage blocked: away until the page is opened again
		}
	}
</script>

{#if !away}
	<section class="ui-card forget" aria-labelledby="forget-title">
		<div>
			<h2 id="forget-title">{m.account.forget.title}</h2>
			<p>{m.account.forget.text}</p>
		</div>
		<div class="buttons">
			<LoginButton primary />
			<button type="button" class="ui-btn" onclick={notNow}>{m.account.forget.notNow}</button>
		</div>
	</section>
{/if}

<style>
	.forget {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1.1rem;
	}

	.forget > div:first-child {
		flex: 1 1 20rem;
	}

	h2 {
		margin: 0 0 0.25rem;
		font-size: var(--text-md, 1rem);
	}

	p {
		margin: 0;
		max-width: 44rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
		line-height: 1.45;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
</style>
