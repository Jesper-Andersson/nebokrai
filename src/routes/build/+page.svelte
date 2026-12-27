<!-- /build, "Build a sentence": ten sentences of a stage of the path are put
     together in Ukrainian, from the words given or by typing.

     Everything else in the grammar practice fills one gap in a sentence that
     is there already. A practice trains mostly what it asks for: in a review
     of studies comparing the two, learners who had to produce the language kept
     that up better in later tests than those who had only understood it (Shintani, Li
     and Ellis 2013; only its summary was read). No study of putting words in order
     was found for Ukrainian.

     Before a round: the five sets, one for each stage after the letters. A set
     practised on an earlier day offers typing first, the harder of the two. A
     missed sentence comes back at the end until it is right. Which sets were
     practised is kept in the learner's progress, and a finished round counts
     its day as practised. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { onMount, tick } from 'svelte';
	import BuildQuestion from '#lib/BuildQuestion.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { shown as whole } from '#lib/build/order.ts';
	import { SENTENCES, SET_IDS, type BuildSentence, type SetId } from '#lib/build/sentences.ts';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { returning } from '#lib/returns.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { withSets } from '#lib/review/progress.ts';
	import { bringIntoView, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	const sets = returning(SET_IDS);
	let progress = $derived(review.progress.build?.sets ?? {});
	let today = $state(0);

	onMount(() => {
		today = dayNumber(Date.now());
		void review.load();
		return () => delete document.documentElement.dataset.practising;
	});

	/** Built before today: the words are no longer needed. */
	const earlier = (id: SetId) => (progress[id]?.day ?? today) < today;

	let stage = $state<'setup' | 'round' | 'summary'>('setup');
	let set = $state<SetId>('first-words');
	let typed = $state(false);
	let queue = $state.raw<BuildSentence[]>([]);
	let total = $state(0);
	let missed = $state.raw<BuildSentence[]>([]);
	/** The one on show was not right at the first try, and is asked again. */
	let again = false;
	/** Counts the questions shown, so that each has a component of its own. */
	let shown = $state(0);
	let following = $derived(SET_IDS[SET_IDS.indexOf(set) + 1]);

	function start(id: SetId, byTyping: boolean) {
		set = id;
		typed = byTyping;
		queue = SENTENCES[id].map((sentence) => ({ sentence, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ sentence }) => sentence);
		total = queue.length;
		missed = [];
		shown += 1;
		stage = 'round';
		toTop();
	}

	let bar: HTMLElement | undefined = $state();
	/** The sets are a long list on a phone: from the lower ones, a round began with its sentence above the screen. */
	const toTop = () => void tick().then(() => bringIntoView(bar));

	function answer(right: boolean) {
		again = !right;
		if (!right && !missed.includes(queue[0])) missed = [...missed, queue[0]];
	}

	function goOn() {
		const [sentence, ...rest] = queue;
		queue = again ? [...rest, sentence] : rest;
		shown += 1;
		if (queue.length) return toTop();
		leave('summary');
		const now = Date.now();
		const after = sets.practised(progress, set, dayNumber(now));
		if (after !== progress) review.changeProgress('build', withSets(review.progress.build, after, now), false);
		sendFinished('build');
		review.finishRound(now, 'build');
	}

	function leave(to: 'setup' | 'summary') {
		stage = to;
	}

	let heading: HTMLElement | undefined = $state();

	/** Back to the sets. The button pressed is gone, so the page's title takes the focus. */
	async function toSetup() {
		leave('setup');
		await tick();
		heading?.focus();
	}
</script>

<PageMeta title="{m.meta.title.build} · {m.meta.site}" description={m.meta.build} />

<div class="ui-page page">
	<h1 class={stage === 'round' ? 'ui-sr-only' : 'ui-title'} tabindex="-1" bind:this={heading}>{m.pageTitle.build}</h1>

	{#if stage === 'setup'}
		<p class="lead">{m.build.lead}</p>
		<ul class="sets">
			{#each SET_IDS as id (id)}
				<li class="ui-card set">
					<div>
						<h2 id="set-{id}">{m.path.stage[id]}</h2>
						<p class="muted">{m.build.about[id]}</p>
						{#if progress[id]}<p class="muted done"><Icon name="check" size={16} /> {m.build.done(progress[id].times)}</p>{/if}
					</div>
					<div class="ways">
						<button type="button" class={['ui-btn', { 'ui-btn-primary': !earlier(id) }]} aria-describedby="set-{id}" onclick={() => start(id, false)}>{m.build.withWords}</button>
						<button type="button" class={['ui-btn', { 'ui-btn-primary': earlier(id) }]} aria-describedby="set-{id}" onclick={() => start(id, true)}>{m.build.byTyping}</button>
					</div>
				</li>
			{/each}
		</ul>
		<p class="kept">{m.build.order}</p>
	{:else if stage === 'round' && queue[0]}
		<div class="ui-round-bar" bind:this={bar} {@attach practising}>
			<span class="ui-badge">{m.alphabet.count(total - queue.length + 1, total)}</span>
			<button type="button" class="ui-btn" onclick={toSetup} {@attach pressedByBack}>{m.practice.stop}</button>
		</div>
		{#key shown}
			<BuildQuestion sentence={queue[0]} {typed} onanswer={answer} onnext={goOn} />
		{/key}
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="build-score" {@attach (node) => node.focus()}>{m.alphabet.done}</h2>
			<p id="build-score">{m.phrases.score(total - missed.length, total)}</p>
			{#if missed.length}
				<h3 class="ui-label">{m.build.missed}</h3>
				<ul class="missed">
					{#each missed as each (each.uk)}
						<li>
							<span class="uk" lang="uk"><Stressed text={whole(each)} /></span>
							<span class="muted" lang="en">{each.en}</span>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="muted">{m.alphabet.allRight}</p>
			{/if}
			<div class="ways">
				<button type="button" class="ui-btn" onclick={toSetup}>{m.build.back}</button>
				{#if following}
					<button type="button" class="ui-btn ui-btn-primary" onclick={() => start(following, earlier(following))}>{m.build.next(m.path.stage[following])}</button>
				{/if}
			</div>
		</section>
	{/if}
</div>

{#if stage !== 'round'}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	p,
	h2,
	h3,
	ul {
		margin: 0;
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	h1:focus,
	.end h2:focus {
		outline: none;
	}

	.lead,
	.kept {
		color: var(--on-page);
	}

	.kept,
	.muted {
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
	}

	.sets,
	.missed {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		list-style: none;
	}

	.set {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.25rem;
		padding: 0.9rem 1rem;
	}

	.set > div:first-child {
		display: grid;
		flex: 1 1 14rem;
		gap: 0.2rem;
	}

	h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	.done {
		color: var(--right);
	}

	.done :global(svg) {
		vertical-align: -0.2em;
	}

	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.ways .ui-btn {
		min-height: 2.75rem;
	}

	.end {
		display: grid;
		gap: 1rem;
		justify-items: center;
		padding: 1.25rem;
		text-align: center;
	}

	.end .ui-label {
		width: 100%;
	}

	.missed li {
		display: grid;
	}

	.uk {
		font-family: var(--font-headword);
		font-size: var(--text-lg);
		font-weight: 700;
	}

	.end .ways {
		justify-content: center;
	}

	@media (max-width: 600px) {
		.set .ways {
			width: 100%;
		}

		.set .ways .ui-btn {
			/* Each as wide as its words ask: in two equal halves the longer label broke into two lines */
			flex: 1 1 auto;
			justify-content: center;
			padding-inline: 0.75rem;
		}
	}
</style>
