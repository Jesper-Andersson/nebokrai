<!-- Draws the messages of the page's toaster (toasts.ts) in the bottom corner,
     above the radio's button when that is there. Melt shows the container as
     a `popover`, so it sits above dialogs too. -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';
	import Headword from './Headword.svelte';
	import Icon from './Icon.svelte';
	import { useToasts } from './toasts.ts';

	const settings = useSettings();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));
</script>

<div {...toaster.root} class="toasts" class:above-radio={settings.radio === 'on'}>
	{#each toaster.toasts as toast (toast.id)}
		<!-- Held open while the keyboard is on it, as it is under a pointer:
		     the message used to go with the focus still on its Undo -->
		<div {...toast.content} class="toast" onfocusin={() => toast.pause()} onfocusout={() => toast.resume()}>
			<p>
				<span {...toast.title}>
					{toast.data.title}
					{#each toast.data.lists ?? [] as list, i (list.href)}
						{#if i}{', '}{/if}<a href={list.href} onclick={() => toast.removeSelf()}>{list.name}</a>
					{/each}
				</span>
				{#if toast.data.headword}
					<span {...toast.description}><Headword text={toast.data.headword} size="sm" tag="b" /></span>
				{/if}
			</p>
			{#if toast.data.undo}
				<button
					type="button"
					class="undo"
					onclick={() => {
						toast.data.undo?.();
						toast.removeSelf();
					}}
				>
					{m.toast.undo}
				</button>
			{/if}
			<button {...toast.close} type="button" class="ui-icon-btn" aria-label={m.toast.dismiss} title={m.toast.dismiss}>
				<Icon name="x" size={16} />
			</button>
		</div>
	{/each}
</div>

<style>
	/* A popover comes with the browser's own box (centred, bordered); undo that */
	.toasts {
		position: fixed;
		inset: auto 1rem 1rem auto;
		display: grid;
		gap: 0.5rem;
		width: min(22rem, calc(100vw - 2rem));
		margin: 0;
		padding: 0;
		overflow: visible;
		border: 0;
		background: none;
	}

	.toasts:not(:popover-open) {
		display: none;
	}

	/* The radio's button (RadioPlayer.svelte) has this corner when it is
	   switched on: 1rem from the edge and 3rem tall. The messages stand on
	   top of it, at every width. */
	.toasts.above-radio {
		bottom: calc(4.75rem + env(safe-area-inset-bottom, 0px));
	}

	.toast {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.45rem 0.45rem 0.45rem 0.9rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		color: var(--ink);
		font-size: var(--text-sm);
	}

	p {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.45rem;
		min-width: 0;
		margin: 0;
	}

	/* A list the word went into: opens it on the Saved page */
	a {
		color: var(--accent);
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.undo {
		padding: 0.3rem 0.6rem;
		border: 0;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--accent);
		font-weight: 700;
		cursor: pointer;
	}

	@media (hover: hover) {
		.undo:hover {
			background: var(--accent-soft);
		}
	}

	@media (max-width: 520px) {
		.toasts {
			inset-inline: 1rem;
			width: auto;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.toast {
			animation: toast-in var(--duration) ease-out;
		}
	}

	@keyframes toast-in {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
</style>
