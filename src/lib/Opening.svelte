<!-- A link was pressed and its page is slow to come. The old page stays until
     the new one is there, and a phone on a poor line showed nothing at all in the
     meantime (20 seconds were tried, 2026-12-25). After a second a bar moves along
     the top edge; people who saw a moving one waited about three times as long
     (https://nngroup.com/articles/progress-indicators). After ten the page says
     so in words, or goes to the kept copy if this browser has one (offline.ts),
     as the service worker does for a page opened by its address. -->
<script lang="ts">
	import { navigating } from '$app/state';
	import { barePath } from '#lib/address.ts';
	import { ANSWER_WAIT_MS, SLOW_MS } from '#lib/ask.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { standIn } from '#lib/offline.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let slow = $state(false);
	let late = $state(false);

	$effect(() => {
		const to = navigating.to?.url;
		if (!to) return;
		let over = false;
		const bar = setTimeout(() => (slow = true), SLOW_MS);
		const words = setTimeout(async () => {
			late = true;
			const instead = to.origin === location.origin ? standIn(barePath(to.pathname), to.search) : null;
			// Without a service worker nothing is kept, and nothing would answer
			if (!instead || !navigator.serviceWorker?.controller) return;
			const kept = await caches.match(instead.page, { ignoreVary: true }).catch(() => undefined);
			if (kept && !over) location.href = linkTo(instead.address);
		}, ANSWER_WAIT_MS);
		return () => {
			over = true;
			clearTimeout(bar);
			clearTimeout(words);
			slow = late = false;
		};
	});
</script>

{#if slow}<div class="bar" aria-hidden="true"></div>{/if}
<!-- Always in the page, so that a change in it is read out -->
<p class={late ? 'words' : 'ui-sr-only'} role="status">{late ? m.nav.stillOpening : slow ? m.nav.opening : ''}</p>

<style>
	.bar {
		position: fixed;
		z-index: 70;
		inset: env(safe-area-inset-top, 0px) 0 auto;
		height: 4px;
		overflow: hidden;
		background: var(--accent-soft);
		pointer-events: none;
	}

	.bar::after {
		display: block;
		width: 40%;
		height: 100%;
		background: var(--accent);
		content: '';
		animation: along 1.4s ease-in-out infinite;
	}

	@keyframes along {
		from {
			transform: translateX(-100%);
		}

		to {
			transform: translateX(250%);
		}
	}

	/* Standing still, a bar that fills the edge */
	@media (prefers-reduced-motion: reduce) {
		.bar::after {
			width: 100%;
			animation: none;
		}
	}

	.words {
		position: fixed;
		z-index: 70;
		/* Over the corner messages and the radio's button, and clear of the header, whose links may be pressed instead */
		bottom: calc(env(safe-area-inset-bottom, 0px) + 4.75rem);
		left: 50%;
		box-sizing: border-box;
		width: max-content;
		max-width: calc(100vw - 2rem);
		margin: 0;
		padding: 0.55rem 0.9rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		color: var(--ink);
		font-size: var(--text-sm);
		transform: translateX(-50%);
		pointer-events: none;
	}
</style>
