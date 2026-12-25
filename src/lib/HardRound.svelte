<!-- A round of the words a learner keeps forgetting (/review/hard): a card with
     the word, recalled in the head, then its meaning, its sentence and the way
     to its page, and "Again" or "Got it". The card and its answers look as on
     /review, without the swipe and the times over the buttons: no answer here
     moves a card's day. The keys are the visitor's own there (review/keys.ts).
     Which word is next is in review/hard.ts; the page keeps the round. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Grammar from '#lib/Grammar.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import MetIn from './MetIn.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { headwordLatin } from '#lib/latin.ts';
	import { linkTo } from '#lib/link.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import type { HardRound } from '#lib/review/hard.ts';
	import { DEFAULT_KEYS, actionFor, keyLabel, parseBindings } from '#lib/review/keys.ts';
	import { wordPlayer } from '#lib/review/sound.ts';
	import { practising } from '#lib/round-layout.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';

	let { round, info, goOn = false, onanswer }: {
		round: HardRound;
		/** What the card of the round's first word shows. */
		info: WordCard;
		/** Begun by the button at the last round's end, which is gone: the first button here takes its focus. */
		goOn?: boolean;
		onanswer: (got: boolean) => void;
	} = $props();

	const settings = useSettings();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));
	let glosses = $derived([...new Set(info.glosses)]);
	let done = $derived(round.total - round.queue.length);

	let flipped = $state(false);

	const player = wordPlayer(() => radio.duck());
	const tellSilent = useTellSilent();
	async function hear(url: string) {
		if ((await player.play(url)) === 'failed') tellSilent('failed');
	}
	onMount(() => () => player.stop());

	let keys = $state.raw(DEFAULT_KEYS);
	onMount(() => {
		try {
			keys = parseBindings(JSON.parse(localStorage.getItem('review-keys') ?? 'null'));
		} catch {
			// storage blocked, or not JSON: the usual keys
		}
	});

	// The button pressed goes, and the focus with it: the main button that comes
	// in its place takes it, if it was on one of them (as on /review)
	let refocus = untrack(() => goOn);
	const noteFocus = () => {
		refocus = document.activeElement instanceof Element && !!document.activeElement.closest('.answers');
	};
	const takeFocus = (node: HTMLElement) => {
		if (!refocus) return;
		refocus = false;
		node.focus({ preventScroll: true });
	};

	function show() {
		noteFocus();
		flipped = true;
	}

	function give(got: boolean) {
		if (!flipped) return;
		noteFocus();
		player.stop();
		flipped = false;
		onanswer(got);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, select, [role="dialog"], [role="menu"]')) return;
		const action = actionFor(keys, event.code);
		// There is nothing to undo: an answer here is kept nowhere
		if (!action || action === 'undo') return;
		// A focused button or link is pressed by Space and Enter itself
		if ((event.code === 'Space' || event.code === 'Enter') && target?.closest('button, a')) return;
		event.preventDefault(); // Space would scroll the page
		if (action === 'replay') {
			if (info.audio_url) void hear(info.audio_url);
		} else if (action === 'show' && !flipped) show();
		else give(action !== 'again');
	}
</script>

<svelte:window {onkeydown} />

<!-- The count in the page's badge, drawn: a part for each word got -->
<div class="progress" aria-hidden="true" {@attach practising}>
	{#each { length: round.total }, i (i)}<i class:filled={i < done}></i>{/each}
</div>

{#key round}
	<article class="ui-card card">
		<div class="front"><Headword text={info.headword} size="lg" tag="span" /></div>
		{#if info.audio_url}
			{@const url = info.audio_url}
			<button type="button" class="ui-icon-btn listen" aria-label={m.word.playRecording} title={m.word.playRecording} onclick={() => hear(url)}>
				<Icon name="speaker" />
			</button>
		{/if}
		{#if flipped}
			<div class="back">
				<p class="grammar">
					<Grammar pos={info.pos} tags={info.tags} inline />
					{#if settings.roman === 'on' && headwordLatin(info.headword)}<span>{headwordLatin(info.headword)}</span>{/if}
					{#if settings.ipa === 'on' && info.ipa}<span class="ipa">{info.ipa}</span>{/if}
				</p>
				<ol class="glosses">
					{#each glosses as gloss, i (i)}<li lang="en">{gloss}</li>{/each}
				</ol>
				{#if info.example}
					<p class="example">
						<Sentence text={info.example.uk} own={new Set(info.recall?.forms ?? [plain(info.word)])} />
						<span class="muted" lang="en">{info.example.en}</span>
					</p>
				{/if}
				{#if info.met}<MetIn met={info.met} />{/if}
				<a class="more" href={linkTo(wordPath(info.word))}>{m.review.openWord}</a>
			</div>
		{/if}
	</article>
{/key}

<div class="answers">
	{#if flipped}
		<button type="button" class="ui-btn" onclick={() => give(false)}>
			<Icon name="arrow-left" size={16} />{m.review.again} <kbd class="ui-kbd">{keyLabel(keys.again)}</kbd>
		</button>
		<button type="button" class="ui-btn ui-btn-primary" onclick={() => give(true)} {@attach takeFocus}>
			{m.review.hard.got} <kbd class="ui-kbd">{keyLabel(keys.good)}</kbd><Icon name="arrow-right" size={16} />
		</button>
	{:else}
		<button type="button" class="ui-btn ui-btn-primary" onclick={show} {@attach takeFocus}>
			{m.review.show} <kbd class="ui-kbd">{keyLabel(keys.show)}</kbd>
		</button>
	{/if}
</div>

<!-- The word as a card comes and its meaning as it turns, for a screen reader:
     the same words twice running are said twice, as the region is renewed -->
<p class="ui-sr-only" aria-live="polite">
	{#key round}<span lang="uk">{plain(info.headword)}</span>{#if flipped}{': '}<span lang="en">{glosses.join('; ')}</span>{/if}{/key}
</p>

<style>
	p,
	ol {
		margin: 0;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.progress {
		display: flex;
		gap: 2px;
		height: 0.4rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
	}

	.progress i {
		flex: 1;
		background: var(--surface-2);
		transition: background-color 0.2s ease-out;
	}

	.progress i.filled {
		background: var(--accent);
	}

	.card {
		position: relative;
		display: grid;
		align-content: center;
		gap: 1.25rem;
		min-height: 16rem;
		padding: 2rem 1.25rem;
		animation: come-up 0.24s ease-out both;
	}

	@keyframes come-up {
		from {
			opacity: 0;
			transform: translateY(0.75rem) scale(0.98);
		}
	}

	/* The headword takes its size from this box's width (Headword.svelte) */
	.front {
		display: flex;
		justify-content: center;
		text-align: center;
		container-type: inline-size;
	}

	.listen {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
	}

	.back {
		display: grid;
		justify-items: center;
		gap: 0.75rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
		text-align: center;
		animation: come-up 0.2s ease-out both;
	}

	.grammar {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem 0.75rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.ipa {
		font-family: var(--font-ipa);
	}

	.glosses {
		display: grid;
		gap: 0.25rem;
		padding-left: 0;
		font-size: var(--text-lg);
		font-weight: 600;
	}

	/* One meaning needs no number */
	.glosses li:only-child {
		list-style: none;
	}

	/* Several are a list, its lines beginning together, in the card's middle */
	.glosses:has(li + li) {
		max-width: 100%;
		padding-left: 1.6em;
		text-align: left;
	}

	.glosses:has(li + li) li::marker {
		color: var(--muted);
		font-weight: 400;
	}

	.example {
		display: grid;
		gap: 0.15rem;
		justify-self: stretch;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
	}

	.example :global(b) {
		text-decoration: underline 1px var(--stress);
		text-underline-offset: 0.2em;
	}

	.more {
		padding: 0.35rem 0.9rem;
		/* Down into the card's bottom padding, level with the speaker in the corner */
		margin-bottom: -1.4rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		font-size: var(--text-sm);
	}

	.more:hover {
		text-decoration: underline;
	}

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
	}

	.answers .ui-btn {
		flex: 1;
		justify-content: center;
		max-width: 14rem;
		min-height: 3rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.card,
		.back,
		.progress i {
			animation: none;
			transition: none;
		}
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
