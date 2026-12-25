<!-- The box on the Saved page that makes a link of the list in view
     (shared-list.ts). It says what the link shows and that it cannot be taken
     back before there is anything to press, since nothing can be said after. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';
	import { byShareSheet, passOn } from '#lib/share.ts';
	import { SHARE_MAX, sharedListPath } from '#lib/shared-list.ts';
	import { useToasts } from '#lib/toasts.ts';

	let { name, words, onclose }: {
		name: string;
		/** In the order they are to be shown. */
		words: string[];
		onclose: () => void;
	} = $props();

	const settings = useSettings();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	// The box opens at a press, so this never runs on the server
	const sheet = byShareSheet();
	let fits = $derived(words.length <= SHARE_MAX);
	let link = $derived(location.origin + sharedListPath(name, words));
	let field: HTMLInputElement | undefined = $state();

	async function pass() {
		const done = await passOn(link, `${name} · ${m.meta.site}`);
		if (done) toaster.addToast({ data: { title: m.toast[done] } });
		// Not allowed to copy: marked, for the visitor to copy it themselves
		if (done === 'notCopied') field?.select();
	}
</script>

<section class="ui-card share no-print" aria-labelledby="share-title">
	<!-- The button that opened the box is gone: the heading takes the focus -->
	<h2 id="share-title" tabindex="-1" {@attach (heading) => heading.focus()}>{m.lists.shareTitle}</h2>
	{#if fits}
		<p>{m.lists.shareAbout}</p>
		<p>{m.lists.shareCopy}</p>
		<input class="ui-field" type="text" readonly aria-label={m.lists.shareLink} value={link} bind:this={field} onfocus={() => field?.select()} />
	{:else}
		<p>{m.lists.tooLong(words.length, SHARE_MAX)}</p>
	{/if}
	<div class="buttons">
		{#if fits}
			<button type="button" class="ui-btn ui-btn-primary" onclick={pass}>
				<Icon name="share" size={16} /> {sheet ? m.lists.sendLink : m.lists.copyLink}
			</button>
		{/if}
		<button type="button" class="ui-btn" onclick={onclose}>{m.lists.shareDone}</button>
	</div>
</section>

<style>
	.share {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.6rem;
		max-width: 38rem;
		margin-bottom: 0.9rem;
		padding: 0.9rem 1.1rem;
	}

	h2,
	p {
		margin: 0;
	}

	h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	h2:focus {
		outline: none;
	}

	p {
		color: var(--ink-2);
	}

	.ui-field {
		width: 100%;
		text-overflow: ellipsis;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
</style>
